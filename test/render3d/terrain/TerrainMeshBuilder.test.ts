import { RollingTerrain } from "../../../src/render3d/terrain/RollingTerrain.js"
import { localMetersToGeo } from "../../../src/render3d/terrain/GeoProjection.js"
import { describe, expect, it } from "vitest"
import { ShaderChunk, type MeshLambertMaterial } from "three"
import { CutoutCoverage } from "../../../src/render3d/CutoutCoverage.js"
import { buildTerrainMesh } from "../../../src/render3d/terrain/TerrainMeshBuilder.js"
import type { ElevationGrid, ElevationProvider } from "../../../src/render3d/terrain/ElevationProvider.js"
import type { ImageryProvider, ImageryTexture } from "../../../src/render3d/terrain/ImageryProvider.js"
import type { GeoBounds } from "../../../src/render3d/terrain/GeoBounds.js"
import type { WaterProvider } from "../../../src/render3d/terrain/WaterProvider.js"

const OBSERVER_LAT = 34.058
const OBSERVER_LNG = -106.891
/** Socorro's real ground is some 1400 m above the sea, and the patch is built RELATIVE to whatever
 * the observer stands on — a flat plateau at this height must still come out at y≈0 around them. */
const PLATEAU_M = 1400

class FlatElevation implements ElevationProvider {
  async getElevationGrid(bounds: GeoBounds, resolution: { width: number; height: number }): Promise<ElevationGrid> {
    return {
      heights: new Float32Array(resolution.width * resolution.height).fill(PLATEAU_M),
      width: resolution.width,
      height: resolution.height,
      bounds
    }
  }
}

class BlankImagery implements ImageryProvider {
  readonly attribution = "test imagery"

  async getImageryTexture(bounds: GeoBounds, resolution: { width: number; height: number }): Promise<ImageryTexture> {
    const canvas = document.createElement("canvas")
    canvas.width = resolution.width
    canvas.height = resolution.height
    // The whole tile grid a real provider would have had to fetch to contain `bounds` — three
    // times its span here, standing in for the fact that what comes back is never the box asked
    // for (see ImageryTexture.bounds).
    const latSpan = bounds.north - bounds.south
    const lngSpan = bounds.east - bounds.west
    return {
      source: canvas,
      width: resolution.width,
      height: resolution.height,
      bounds: {
        south: bounds.south - latSpan,
        north: bounds.north + latSpan,
        west: bounds.west - lngSpan,
        east: bounds.east + lngSpan
      }
    }
  }
}

const providers = { elevation: new FlatElevation(), imagery: new BlankImagery() }

describe("buildTerrainMesh", () => {
  it("keeps the far ring opening independent of foliage mip coverage", async () => {
    CutoutCoverage.install()
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, providers, 30000, undefined, { innerM: 600 })
    const material = mesh.material as MeshLambertMaterial
    expect(material.defines).toHaveProperty("TERRAIN_COVERAGE")
    expect(ShaderChunk.alphatest_fragment).toContain("! defined( TERRAIN_COVERAGE )")
    expect(ShaderChunk.alphatest_fragment).toContain("diffuseColor.a = min( 1.0,")
    const colors = mesh.geometry.getAttribute("color")
    expect(colors.getW(Math.floor(colors.count / 2))).toBe(0)
    expect(colors.getW(Math.floor(colors.count / 2) + 10)).toBe(1)
  })

  it("stands someone at sea on the sea, over its bed however deep, and leaves them on land where there is any", async () => {
    const depth = (heights: number): ElevationProvider => ({
      getElevationGrid: async (bounds, resolution) => ({ heights: new Float32Array(resolution.width * resolution.height).fill(heights), ...resolution, bounds })
    })
    const at = (heights: number, onSurface = true) =>
      buildTerrainMesh(24.42, -17.15, { elevation: depth(heights), imagery: new BlankImagery() }, 5000, undefined, undefined, undefined, onSurface)
    const deep = await at(-3700)
    expect(deep.overSea).toBe(true)
    // The bed is ground, far under the sea's level at y = 0, not a gap filled up to it.
    const heights = deep.mesh.geometry.getAttribute("position")
    expect(heights.getY(Math.floor(heights.count / 2))).toBeLessThan(-400)
    expect((await at(12)).overSea).toBeFalsy()
    expect((await at(-3700, false)).overSea).toBeFalsy()
  })

  it("reads the photograph at the coordinates each vertex really has, not across whatever came back", async () => {
    // BlankImagery returns three times the span it was asked for, which is what a tiled provider
    // does. The patch must therefore use the middle third of the image and leave the rest alone:
    // the centre vertex at u=v=0.5, the west edge a third of the way in, the east edge two thirds.
    // Before ImageryTexture carried its own bounds this stretched the full image across the patch
    // (0 and 1 at the edges), which put every pixel of real ground about three times too far out
    // from the observer — and looked perfectly convincing, since one piece of desert resembles the
    // next.
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, providers)
    const uv = mesh.geometry.getAttribute("uv")
    const gridSize = Math.round(Math.sqrt(uv.count))
    const middle = (gridSize - 1) / 2
    expect(uv.getX(middle * gridSize + middle)).toBeCloseTo(0.5, 5)
    // Looser than u, and that slack is itself the point: the rows are laid out evenly in LATITUDE
    // while the image is even in mercator y, so v is off by ~7e-5 here — the two would agree
    // exactly if this used a linear mapping, which is the bug being avoided. It grows with the
    // span and with tan(latitude); Socorro at 34 degrees over 1.8 km is where it is negligible.
    expect(uv.getY(middle * gridSize + middle)).toBeCloseTo(0.5, 3)
    expect(uv.getX(0)).toBeCloseTo(1 / 3, 5)
    expect(uv.getX(gridSize - 1)).toBeCloseTo(2 / 3, 5)
    // North edge first (row 0), so v runs the same way the rows do.
    expect(uv.getY(0)).toBeCloseTo(1 / 3, 3)
    expect(uv.getY((gridSize - 1) * gridSize)).toBeCloseTo(2 / 3, 3)
  })

  it("is depth-tested, so the scenery standing on it can occlude it", async () => {
    // The regression this guards: the patch used to carry depthTest:false and a renderOrder above
    // every decor group's, so it repainted whatever stood on it. A patrol car eight meters from the
    // observer came out as a featureless slab with only its roof clearing the terrain's silhouette,
    // and a shack ninety meters out disappeared altogether — which is exactly the ground a observer
    // reports things happening ON. See SceneRenderer.applyGroundDepthWrite for the other half: the
    // flat haze disc underneath stops writing depth while this patch exists, which is what
    // depthTest:false was really working around.
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, providers, 900)
    expect((mesh.material as MeshLambertMaterial).depthTest).toBe(true)
  })

  it("puts the observer's own ground at y=0, whatever its height above the sea", async () => {
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, providers, 900)
    const positions = mesh.geometry.getAttribute("position")
    for (let i = 0; i < positions.count; i++) {
      expect(positions.getY(i)).toBeCloseTo(0, 1)
    }
  })

  it("reports the imagery provider's own attribution", async () => {
    const { attribution } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, providers, 900)
    expect(attribution).toBe("test imagery")
  })
})

describe("buildTerrainMesh and a source with a finer ground", () => {
  /** A source that answers with the grid it prefers, whatever size it was asked for: a slope rising 1 m for every vertex, east. */
  class FinerElevation implements ElevationProvider {
    asked?: { width: number, height: number }

    constructor(private readonly side: number) {}

    async getElevationGrid(bounds: GeoBounds, resolution: { width: number; height: number }): Promise<ElevationGrid> {
      this.asked = resolution
      const heights = new Float32Array(this.side * this.side)
      for (let row = 0; row < this.side; row++) for (let col = 0; col < this.side; col++) heights[row * this.side + col] = PLATEAU_M + col
      return { heights, width: this.side, height: this.side, bounds }
    }
  }

  it("asks for the mesh it always did, and is as fine as the grid it is given", async () => {
    const source = new FinerElevation(129)
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: source, imagery: new BlankImagery() })
    expect(source.asked).toEqual({ width: 65, height: 65 })
    expect(mesh.geometry.getAttribute("position").count).toBe(129 * 129)
    expect(mesh.geometry.getIndex()!.count).toBe(128 * 128 * 6)
  })

  it("keeps the centre vertex on the observer whatever the size of the grid", async () => {
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: new FinerElevation(129), imagery: new BlankImagery() })
    const position = mesh.geometry.getAttribute("position")
    const centre = 64 * 129 + 64
    expect(position.getX(centre)).toBeCloseTo(0, 3)
    expect(position.getZ(centre)).toBeCloseTo(0, 3)
    // The ground is taken relative to the observer's: its centre vertex is at the base, the slope rising to the east.
    expect(position.getY(centre)).toBeCloseTo(0.01, 3)
    expect(position.getY(centre + 10)).toBeCloseTo(0.01 + 10, 3)
  })

  it("indexes a grid of more than 65535 vertices with 32 bits, which sixteen cannot reach", async () => {
    const { mesh } = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: new FinerElevation(257), imagery: new BlankImagery() })
    const index = mesh.geometry.getIndex()!
    expect(index.array).toBeInstanceOf(Uint32Array)
    // The last triangle reaches the last vertex of the grid.
    expect(Math.max(...Array.from(index.array.slice(-6)))).toBe(257 * 257 - 1)
  })

  it("refuses a grid that is not square rather than draw it skewed", async () => {
    const lopsided: ElevationProvider = { getElevationGrid: async (bounds) => ({ heights: new Float32Array(65 * 33), width: 65, height: 33, bounds }) }
    await expect(buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: lopsided, imagery: new BlankImagery() })).rejects.toThrow(/square/)
  })

  it("asks for no water for a patch built round someone flying, which no snapshot holds either", async () => {
    let asked = 0
    const water: WaterProvider = { attribution: "test water", getWater: async () => { asked++; return [] } }
    await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: new FlatElevation(), imagery: new BlankImagery(), water }, 12000)
    expect(asked).toBe(0)
    await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: new FlatElevation(), imagery: new BlankImagery(), water }, 900)
    expect(asked).toBe(1)
  })

  it("presses the ground inside the water a map draws down to its level, and hands the water on to be drawn", async () => {
    // A pond east of the observer, 200 m to 400 m out, on ground that dips to 3 m below the plateau in its middle.
    const pond = (east: number, north: number) => ({ lat: OBSERVER_LAT + north / 111320, lng: OBSERVER_LNG + east / (111320 * Math.cos(OBSERVER_LAT * Math.PI / 180)) })
    const water: WaterProvider = { attribution: "test water", getWater: async () => [{ id: "pond", rings: [[pond(200, -100), pond(400, -100), pond(400, 100), pond(200, 100)]] }] }
    const dipping: ElevationProvider = {
      async getElevationGrid(bounds, resolution) {
        const grid = await new FlatElevation().getElevationGrid(bounds, resolution)
        for (let row = 0; row < resolution.height; row++) {
          for (let col = 0; col < resolution.width; col++) {
            const east = (col / (resolution.width - 1) - 0.5) * 1800
            if (east > 240 && east < 360) grid.heights[row * resolution.width + col] = PLATEAU_M - 3
          }
        }
        return grid
      }
    }
    const result = await buildTerrainMesh(OBSERVER_LAT, OBSERVER_LNG, { elevation: dipping, imagery: new BlankImagery(), water }, 900)
    expect(result.water?.map(surface => surface.id)).toEqual(["pond"])
    const position = result.mesh.geometry.getAttribute("position")
    let inPond = 0
    for (let i = 0; i < position.count; i++) {
      const [x, z] = [position.getX(i), position.getZ(i)]
      if (x > 205 && x < 395 && Math.abs(z) < 95) {
        inPond++
        expect(position.getY(i)).toBeCloseTo(-3 + 0.01, 3)
      } else if (Math.abs(x) < 150) {
        expect(position.getY(i)).toBeCloseTo(0.01, 3)
      }
    }
    expect(inPond).toBeGreaterThan(0)
  })
})

describe("rolling ground", () => {
  const origin = { lat: OBSERVER_LAT, lng: OBSERVER_LNG }
  const route = [origin, localMetersToGeo(4800, 0, origin.lat, origin.lng)]
  async function ground(x: number, z: number, radius = 900) {
    const p = localMetersToGeo(x, z, origin.lat, origin.lng)
    return (await buildTerrainMesh(p.lat, p.lng, providers, radius, { route })).mesh
  }

  it("preserves shared triangles across a long drive, turns and reversals", async () => {
    let previous = await ground(0, 0)
    let lastX = 0
    for (const x of [...Array.from({ length: 32 }, (_, i) => (i + 1) * 150), 4650, 4500]) {
      const next = await ground(x, 0)
      const old = previous.geometry.getAttribute("position")
      const pos = next.geometry.getAttribute("position")
      const side = Math.sqrt(pos.count)
      const centre = Math.floor(pos.count / 2)
      const step = old.getX(1) - old.getX(0)
      const dx = x - lastX
      const shift = Math.round((dx - 900 - old.getX(0)) / step)
      for (const i of [centre, centre + 1, centre + side, centre + side + 1]) {
        old.setY(i, i % 7)
      }
      expect(RollingTerrain.join(previous, next)).toBe(true)
      for (const i of [centre, centre + 1, centre + side, centre + side + 1]) {
        expect(pos.getX(i - shift) + dx).toBeCloseTo(old.getX(i), 3)
        expect(pos.getY(i - shift)).toBe(old.getY(i))
        expect(pos.getZ(i - shift)).toBeCloseTo(old.getZ(i), 4)
      }
      expect(Math.abs(pos.getX(0) + 900)).toBeLessThanOrEqual(step / 2 + 0.001)
      lastX = x
      previous = next
    }
    expect(RollingTerrain.join(previous, await ground(lastX, 155))).toBe(true)
  })

  it("keeps the absolute height under the wheels when the next survey has a different zero", async () => {
    const first = await ground(0, 0)
    first.position.y = 12
    const elevation: ElevationProvider = {
      async getElevationGrid(bounds, resolution) {
        const grid = await providers.elevation.getElevationGrid(bounds, resolution)
        grid.heights.fill(PLATEAU_M + 8)
        return grid
      }
    }
    const p = localMetersToGeo(-130, 95, origin.lat, origin.lng)
    const { mesh } = await buildTerrainMesh(p.lat, p.lng, { ...providers, elevation }, 900, { route })
    expect(RollingTerrain.join(first, mesh)).toBe(true)
    const pos = mesh.geometry.getAttribute("position")
    expect(mesh.position.y + pos.getY(Math.floor(pos.count / 2))).toBeCloseTo(12.01, 4)
    expect(mesh.position.y + pos.getY(pos.count - Math.sqrt(pos.count))).toBeCloseTo(20.01, 4)
  })

  it("leaves a different scale or a distant seek alone", async () => {
    const first = await ground(0, 0)
    expect(RollingTerrain.join(first, await ground(0, 150, 1000))).toBe(false)
    expect(RollingTerrain.join(first, await ground(1100, 0))).toBe(false)
  })
})
