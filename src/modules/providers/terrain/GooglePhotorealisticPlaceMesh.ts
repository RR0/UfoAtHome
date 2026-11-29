import { Material, Matrix4, Mesh, MeshLambertMaterial, Raycaster, Texture, Vector3 } from "three"
import type { Camera, Object3D, WebGLRenderer } from "three"
import { TilesRenderer, WGS84_ELLIPSOID } from "3d-tiles-renderer"
import { GLTFExtensionsPlugin, GoogleCloudAuthPlugin } from "3d-tiles-renderer/plugins"
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js"
import { geoToLocalMeters } from "../../../render3d/terrain/GeoProjection.js"
import type { PlaceMesh } from "../../../render3d/terrain/PlaceMeshProvider.js"

const DEG_TO_RAD = Math.PI / 180

/**
 * Google's Photorealistic 3D Tiles: the photogrammetry of Google Earth, ground, buildings and trees in one textured surface, streamed
 * by the Map Tiles API on the reader's own key (see placeMeshSources), the way Sitrec2 draws a place.
 *
 * Read by NASA-AMMOS's 3d-tiles-renderer, which chooses the tiles the camera needs and loads them; everything else is this scene's:
 *
 * - The frame. The tiles are in Earth-centred coordinates; the scene keeps the observer at its origin, east +X, north -Z, up +Y (see
 *   GeoProjection). The mesh is turned into the tangent frame of an anchor near the observer and moved by the observer's drift from
 *   it, as the relief patch is (see SceneRenderer.placeTerrain), so that a walk or a drive does not rebuild anything.
 * - The height. The tiles' heights are over the ellipsoid, the scene's over the geoid (some fifty metres apart in France), and a
 *   reading of either at the observer is never exact: the mesh is laid so that its ground under the observer is the scene's ground
 *   there (see groundUnderObserver), which is what the eye, the decor and the bodies already stand on.
 * - The light. The photographs carry the light of the day they were taken in; drawn as they are (unlit, as three's glTF loader gives
 *   them) a night scene would show a sunlit town. Their colours are taken as the albedo of the surface instead, lit by the scene's own
 *   Sun, Moon and sky like the relief's imagery (see TerrainMeshBuilder), with normals computed for them since the tiles have none.
 */
export class GooglePhotorealisticPlaceMesh implements PlaceMesh {
  /** Re-anchored beyond this, where the tangent frame of the anchor would start to lean from the observer's own (0,05° at 5 km). */
  private static readonly REANCHOR_M = 5_000
  /** The ground under the observer is the lowest hit within this of them: a roof or a crown over them is not their ground. */
  private static readonly GROUND_SEARCH_M = 12

  readonly group: Object3D
  private readonly tiles: TilesRenderer
  private readonly changeListeners: (() => void)[] = []
  private readonly errorListeners: ((error: Error) => void)[] = []
  private anchor?: { lat: number, lng: number }
  private observer?: { lat: number, lng: number }
  private offsetM = 0
  private failed = false
  private readonly raycaster = new Raycaster()

  constructor(apiToken: string, dracoPath: string) {
    const tiles = this.tiles = new TilesRenderer()
    tiles.registerPlugin(new GoogleCloudAuthPlugin({ apiToken, autoRefreshToken: true }))
    const draco = new DRACOLoader().setDecoderPath(dracoPath)
    tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }))
    this.group = tiles.group
    this.group.matrixAutoUpdate = false
    this.group.name = "place-mesh"
    tiles.addEventListener("load-model", ({ scene }) => this.relight(scene as Object3D))
    tiles.addEventListener("needs-update", () => this.changed())
    tiles.addEventListener("load-model", () => this.changed())
    tiles.addEventListener("tiles-load-end", () => this.changed())
    tiles.addEventListener("load-error", ({ tile, error }) => {
      // The root refused is the key refused (or the quota spent): nothing else will load. A tile refused is only that tile.
      if (tile !== null && tile !== tiles.root || this.failed) return
      this.failed = true
      for (const listener of this.errorListeners) listener(error)
    })
  }

  attribution(): string {
    const said = this.tiles.getAttributions().filter(entry => entry.type === "string").map(entry => String(entry.value)).filter(Boolean)
    return ["Google", ...said].join(", ")
  }

  placeAt(latDeg: number, lngDeg: number): void {
    this.observer = { lat: latDeg, lng: lngDeg }
    const anchor = this.anchor
    if (!anchor || this.driftOf(anchor).length > GooglePhotorealisticPlaceMesh.REANCHOR_M) {
      this.anchor = { lat: latDeg, lng: lngDeg }
    }
    this.compose()
  }

  groundUnderObserver(expectedM: number, toleranceM: number): number | undefined {
    if (!this.observer || this.tiles.visibleTiles.size === 0) return undefined
    this.group.updateMatrixWorld(true)
    const reach = GooglePhotorealisticPlaceMesh.GROUND_SEARCH_M
    const diagonal = reach * Math.SQRT1_2
    const feet: [number, number][] = [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach], [diagonal, diagonal], [-diagonal, diagonal], [diagonal, -diagonal], [-diagonal, -diagonal]]
    const down = new Vector3(0, -1, 0)
    let lowest: number | undefined
    for (const [x, z] of feet) {
      this.raycaster.set(new Vector3(x, this.offsetM + expectedM + toleranceM, z), down)
      for (const hit of this.raycaster.intersectObject(this.group, true)) {
        const height = hit.point.y - this.offsetM
        if (Math.abs(height - expectedM) > toleranceM) continue
        if (lowest === undefined || height < lowest) lowest = height
        break
      }
    }
    return lowest
  }

  get loading(): boolean {
    return this.tiles.loadProgress < 1
  }

  alignTo(offsetM: number): void {
    if (offsetM === this.offsetM) return
    this.offsetM = offsetM
    this.compose()
  }

  update(camera: Camera, renderer: WebGLRenderer): void {
    if (this.failed) return
    this.tiles.setCamera(camera)
    this.tiles.setResolutionFromRenderer(camera, renderer)
    camera.updateMatrixWorld()
    this.tiles.update()
  }

  onChange(listener: () => void): void {
    this.changeListeners.push(listener)
  }

  onError(listener: (error: Error) => void): void {
    this.errorListeners.push(listener)
  }

  dispose(): void {
    this.changeListeners.length = 0
    this.errorListeners.length = 0
    this.tiles.dispose()
  }

  /** The anchor's position in the scene: where it is from the observer now. */
  private driftOf(anchor: { lat: number, lng: number }): { x: number, z: number, length: number } {
    const observer = this.observer ?? anchor
    const { x, z } = geoToLocalMeters(anchor.lat, anchor.lng, observer.lat, observer.lng)
    return { x, z, length: Math.hypot(x, z) }
  }

  /** Earth-centred → the anchor's east-north-up → the scene's axes → moved by the drift and the alignment. */
  private compose(): void {
    const anchor = this.anchor
    if (!anchor) return
    const toEcef = WGS84_ELLIPSOID.getEastNorthUpFrame(anchor.lat * DEG_TO_RAD, anchor.lng * DEG_TO_RAD, 0, new Matrix4())
    const fromEcef = toEcef.invert()
    // East-north-up to the scene's east, up, south: a quarter turn about east.
    const toScene = new Matrix4().makeRotationX(-Math.PI / 2)
    const drift = this.driftOf(anchor)
    const placed = new Matrix4().makeTranslation(drift.x, this.offsetM, drift.z)
    this.group.matrix.copy(placed.multiply(toScene).multiply(fromEcef))
    this.group.matrixWorldNeedsUpdate = true
    this.changed()
  }

  /** The photograph as an albedo, lit by the scene (see the class's comment). */
  private relight(scene: Object3D): void {
    scene.traverse(object => {
      const mesh = object as Mesh
      if (!mesh.isMesh) return
      const before = mesh.material as Material & { map?: Texture | null }
      // The tiles carry no normals: computed once, as each tile arrives (0.3 ms for a tile of Montclair), rather than each facet lit on
      // its own, which turned every crown and wall into dark shards.
      if (!mesh.geometry.getAttribute("normal")) mesh.geometry.computeVertexNormals()
      mesh.material = new MeshLambertMaterial({ map: before.map ?? null, fog: true })
      before.dispose()
    })
  }

  private changed(): void {
    for (const listener of this.changeListeners) listener()
  }
}
