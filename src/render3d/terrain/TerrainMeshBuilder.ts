// Named imports only — see SceneRenderer.ts's own top-of-file comment on why (tree-shaking).
import { SeaState } from "../../engine/place/SeaState.js"
import { TerrainCoverage } from "./TerrainCoverage.js"
import { computeTerrainNormals } from "./TerrainNormals.js"
import { NearRelief } from "./NearRelief.js"
import { RollingTerrain } from "./RollingTerrain.js"
import { registerGrass } from "./GrassTufts.js"
import { GrassDetail } from "./GrassDetail.js"
import { addMicrorelief } from "./TerrainMicrorelief.js"
import { woodlandAt, type WoodlandGrid } from "./Woodland.js"
import { registerCanopy } from "./AutomaticCanopy.js"
import { addRidgeCanopy, buildCanopySteps, prepareRidgeCanopy } from "./RidgeCanopy.js"
import { type GroundCover, installGroundCover, installTerrainSurfaceDetail } from "./TerrainSurfaceDetail.js"
import { AerialFog } from "../AerialFog.js"
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Mesh, MeshLambertMaterial, SRGBColorSpace } from "three"
import type { ElevationHints, ElevationProvider } from "./ElevationProvider.js"
import type { ImageryProvider } from "./ImageryProvider.js"
import { boundsAroundObserver } from "./GeoBounds.js"
import { geoToLocalMeters } from "./GeoProjection.js"
import { fractionWithinBounds } from "./TileMath.js"
import type { WaterProvider, WaterSurface } from "./WaterProvider.js"
import { WaterBeds } from "./WaterBeds.js"
import { TerrainReach } from "./TerrainReach.js"

/**
 * How many quads across the patch, and so how far apart its vertices stand: 900 m of radius over
 * 64 of them is one every 28 metres.
 *
 * This was briefly raised to 256 on the strength of a bad measurement. What had been counted was
 * how many screen columns in a row the horizon stayed on the same pixel ROW, which a smooth,
 * nearly level skyline does for hundreds of columns whatever the mesh — it said nothing about the
 * mesh at all. The source was then measured properly: on the Terrarium tiles around Socorro, a
 * posting differs from the straight line between its neighbours 7.9 m away by 2.7 CENTIMETRES, and
 * by 23 cm at 28 m. So a vertex every 28 metres loses about a fifth of a metre of relief, which is
 * nothing at the hundreds of metres a observer is looking across — while four times the postings is
 * sixteen times the triangles, in the shadow map as well as in the frame.
 *
 * Going finer is worth doing where a finer SOURCE exists (USGS 3DEP publishes 1 m for the United
 * States), not by interpolating this one more densely.
 *
 * Which is how it is done: this is only what the mesh ASKS FOR. A source that holds a finer ground (the IGN's laser, a metre to the pixel, in France)
 * answers with a finer grid, and the mesh is as fine as the grid it gets, whatever its size (square, with an odd number of vertices a side).
 * A road on an embankment is thirty metres across, and a vertex every 28 m put the observer's road 2 m under its real height on average, buckling along it.
 */
const TERRAIN_SEGMENTS = 64
/** What the mesh asks its source for: odd, so the center vertex lands exactly on the observer. A source with a finer ground answers with a finer grid (see below). */
export const ASKED_GRID_SIZE = TERRAIN_SEGMENTS + 1 // 65
/**
 * The most texels the ground photograph may hold on a side — a ceiling, not an order: the provider
 * gives what its tiles really carry and no more (see fetchImageryRaster).
 *
 * It was 512 over an 1800 m patch, so six metres to the texel: a road is six metres wide, and the
 * ground under the scene was a smear in which neither the highway nor the track a car turned off
 * onto could be made out. At 2048 the same patch is under a metre, which is what the survey holds.
 */
export const IMAGERY_RESOLUTION = 2048

/** Full color out to this radius, fading to fully transparent by FADE_END — both kept well inside
 * the guaranteed provider coverage (a 3x3 tile grid sized so a single tile covers half the
 * requested span — see TileMath.chooseZoomForTileEdge — guarantees the whole requested span from
 * center even with the worst tile alignment, and the UVs now follow the grid's real bounds rather
 * than assuming they are the requested ones), so the patch always blends into
 * SceneRenderer's existing flat haze disc rather than showing a hard edge or running past real data.
 * FADE_END matches GROUND_RADIUS (SceneRenderer.ts) deliberately, not a smaller "safe" value: an
 * earlier, much smaller radius left most of a typical camera's *visible* ground area — especially
 * with an upward-pitched gaze, where most of the frame's ground band is actually far away, not
 * close underfoot — showing the flat disc instead of real terrain far more than the data shortage
 * alone required. */
const DEFAULT_RADIUS_M = 900
/** Where the patch starts fading out, as a fraction of its own radius — the 700/900 this always
 * used, kept proportional so a patch built for an observer high enough to see 30 km blends the
 * same way a 900 m one does. */
const FULL_OPACITY_FRACTION = TerrainCoverage.FULL_SHARE

/** Must match SceneRenderer's own flat groundMesh.position.y — real ground level, world y=0 (see
 * buildGround's own doc comment) — so the terrain patch meets the existing disc at the same height
 * right where they overlap (at the observer's own position, where the patch's own elevation offset
 * is exactly 0 — see the `y = TERRAIN_BASE_Y + ...` below). */
const TERRAIN_BASE_Y = 0
/** A small nudge above the flat disc, so the patch is never numerically exactly coplanar with it.
 * What actually keeps the two from z-fighting is that the disc stops writing depth while a patch
 * exists (see SceneRenderer.setTerrainOrigin) — this only makes the patch unambiguously the upper
 * of the two surfaces for anything that does compare them. */
const TERRAIN_Y_OFFSET = 0.01

export interface TerrainBuildResult {
  mesh: Mesh
  attribution: string
  /** The ground's height above sea level at the patch's centre, which the patch itself subtracts out
   * — undefined if the elevation source had nothing there. */
  originElevationM?: number
  /**
   * Whether the place is on the open sea (see SeaState.isAtSea): the relief is then the seabed under it, and the patch's zero, as its
   * originElevationM, the sea's level and not the bed's, which is where someone there is.
   */
  overSea?: boolean
  /**
   * The water the patch's relief was pressed down to (see WaterBeds), for the scene to draw on it: undefined when there was no water provider or it did
   * not answer in WATER_WAIT_MS, and the relief is then the bare earth's.
   */
  water?: WaterSurface[]
  /** The water still on its way when the relief stopped waiting for it, to be drawn when it comes: never asked twice. */
  waterLater?: Promise<WaterSurface[]>
}

/**
 * How long the relief waits for the water, ms, once the ground itself is in hand: the IGN's map answers in a tenth of a second, OpenStreetMap's
 * Overpass in tens of them, and the ground is not held for that. Water that comes later is still drawn (see SceneRenderer.buildWater), on a bed the
 * relief did not flatten.
 */
const WATER_WAIT_MS = 1500

/** How long a patch waits for the fine ground round its centre, ms, once its own is in hand: past it the patch is the ground every patch was. */
const NEAR_WAIT_MS = 2500

/**
 * What makes a patch the far ring round another (see SceneRenderer.buildFarRing): open in its middle, where the patch of the place is, and
 * standing on the same zero, so that the two meet.
 */
export interface FarRingOptions {
  /** Inside this (box distance from the centre, metres) the ring is not drawn: the patch of the place is, finer. */
  innerM: number
  /** The height above sea level the ring's zero stands for: the patch of the place's own (see TerrainBuildResult.originElevationM), not the ring's
   * own centre, which a grid hundreds of metres to the posting reads differently. */
  referenceElevationM?: number
  /** The grid it asks for, vertices a side (odd): a finer one than a patch's for a ring that reaches far (see TerrainReach.farRingGridFor). */
  gridSize?: number
}

/** The widest patch whose slopes are looked at for woods. */
const CANOPY_MAX_RADIUS_M = 1500
/** How far apart the trees of the edge of a wood stand on level ground, metres: on the patch of the place, and on the ring round it. */
const WOOD_CELL_M = 14
const RING_WOOD_CELL_M = 40
/** How many of them a wide patch has from its middle to its side, at most. */
const WOOD_CELLS = 150

/**
 * Builds a location-accurate, relief-displaced, photo-textured ground patch around
 * (observerLat, observerLng) — see SceneRenderer.setTerrainOrigin(), which swaps this in place of
 * (on top of) the existing flat haze disc once built. Depends only on the ElevationProvider/
 * ImageryProvider interfaces, never a concrete provider class — see defaultTerrainProviders.ts for
 * the single place that picks which ones are actually used.
 */
export async function buildTerrainMesh(
  observerLat: number,
  observerLng: number,
  providers: {
    elevation: ElevationProvider
    imagery: ImageryProvider
    water?: WaterProvider
    woodland?: WoodlandGrid
    /** True only for a fully documented wooded footprint in local metres around this observer. */
    confirmedWoodland?: (east: number, south: number, radius: number) => boolean
  },
  radiusM: number = DEFAULT_RADIUS_M,
  hints?: ElevationHints,
  ring?: FarRingOptions,
  groundCover?: GroundCover,
  /** Whether whoever is there would be on the sea if it is one, on a ship or in the water (not flying over it, who sees its photograph), or whether the patch a ring goes round was. */
  onSurface = false
): Promise<TerrainBuildResult> {
  const fadeEndM = radiusM
  const fullOpacityM = radiusM * FULL_OPACITY_FRACTION
  const bounds = boundsAroundObserver(observerLat, observerLng, fadeEndM)
  const asked = ring?.gridSize ?? ASKED_GRID_SIZE
  const resolution = { width: asked, height: asked }
  // Asked at once, with the ground: a refusal is no water, and never a failed patch. Not for a patch past ROADS_MAX_RADIUS_M (someone flying):
  // at its tens of metres a pixel a bed is not worth pressing, and the scene's snapshots hold no water for it either (see TerrainSnapshotTaker).
  const waterAsked = ring || radiusM > TerrainReach.ROADS_MAX_RADIUS_M ? undefined : providers.water?.getWater(bounds).catch((error: unknown) => {
    console.warn("Water unavailable, drawing none:", error)
    return [] as WaterSurface[]
  })
  // Asked as soon as the patch's own lattice is known, while the photograph is still on its way.
  const elevationAsked = providers.elevation.getElevationGrid(bounds, resolution, hints)
  const nearAsked = ring ? undefined : elevationAsked.then(grid => NearRelief.ask(providers.elevation, grid, bounds, radiusM, hints, NEAR_WAIT_MS))
  nearAsked?.catch(() => undefined)
  const [elevationGrid, imageryTexture] = await Promise.all([
    elevationAsked,
    providers.imagery.getImageryTexture(bounds, { width: IMAGERY_RESOLUTION, height: IMAGERY_RESOLUTION })
  ])
  let waitTimer: ReturnType<typeof setTimeout> | undefined
  const water = waterAsked
    ? await Promise.race([waterAsked, new Promise<undefined>(resolve => { waitTimer = setTimeout(() => resolve(undefined), WATER_WAIT_MS) })])
    : undefined
  clearTimeout(waitTimer)
  const near = await nearAsked

  // The grid the source answered with, which is the one it asked for unless the source holds a finer ground.
  if (elevationGrid.width !== elevationGrid.height || elevationGrid.width < 3 || elevationGrid.heights.length !== elevationGrid.width * elevationGrid.height) {
    throw new Error("The ground came as a grid that is not square")
  }
  const middle = elevationGrid.heights[Math.floor(elevationGrid.heights.length / 2)]
  const overSea = onSurface && (ring !== undefined || (middle > ElevationGaps.NO_GROUND_M && SeaState.isAtSea(middle, observerLat, observerLng)))
  if (overSea) ElevationGaps.keepSeabed(elevationGrid.heights)
  ElevationGaps.fill(elevationGrid.heights, elevationGrid.width)
  if (water && water.length > 0) {
    WaterBeds.flatten(elevationGrid, water, hints?.route)
    if (near) WaterBeds.flatten(near.grid, water, hints?.route)
  }
  const gridSize = elevationGrid.width
  const segments = gridSize - 1
  const centerIndex = Math.floor(gridSize / 2)
  const centreElevation = overSea && !ring ? 0 : elevationGrid.heights[centerIndex * gridSize + centerIndex]
  const observerElevation = ring?.referenceElevationM ?? centreElevation

  const curved = ring !== undefined || radiusM > TerrainReach.ROADS_MAX_RADIUS_M
  const positions = new Float32Array(gridSize * gridSize * 3)
  const uvs = new Float32Array(gridSize * gridSize * 2)
  const colors = new Float32Array(gridSize * gridSize * 4)

  // Both projections are separable. Compute the east coordinate and image u
  // once per column, the south coordinate and Mercator v once per row.
  const coordinates = Array.from({ length: gridSize }, (_, i) => {
    const t = i / (gridSize - 1)
    const lat = bounds.north + (bounds.south - bounds.north) * t
    const lng = bounds.west + (bounds.east - bounds.west) * t
    const { x, z } = geoToLocalMeters(lat, lng, observerLat, observerLng)
    const uv = fractionWithinBounds(imageryTexture.bounds, lng, lat)
    return { x, z, u: uv.x, v: uv.y }
  })
  for (let row = 0; row < gridSize; row++) {
    const { z, v } = coordinates[row]
    for (let col = 0; col < gridSize; col++) {
      const { x, u } = coordinates[col]
      const elevation = elevationGrid.heights[row * gridSize + col]
      const distance = Math.max(Math.abs(x), Math.abs(z))
      // A ring is open where the patch of the place is: nothing inside, all of it from the first posting outside.
      const alpha = ring && distance < ring.innerM ? 0 : 1 - clamp((distance - fullOpacityM) / (fadeEndM - fullOpacityM), 0, 1)
      // The ground curves away under the line of sight (see TerrainReach.curvatureDropM): the height of a mountain's shoulder at a far ring's
      // ninety kilometres, ten metres at the edge of a patch of 12 km round someone flying, and left out of a patch on the ground, where it
      // is six centimetres at 900 m.
      const y = TERRAIN_BASE_Y + TERRAIN_Y_OFFSET + (elevation - observerElevation) - (curved ? TerrainReach.curvatureDropM(Math.hypot(x, z)) : 0)

      const i = row * gridSize + col
      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      // Where this vertex's real coordinates fall on the image that actually came back, which is
      // not the image that was asked for (see ImageryTexture.bounds). Reading tCol/tRow straight
      // into the UVs, as this did, silently assumed the two were the same box: the photograph was
      // stretched from the tile grid's span down to the patch's, so the ground under the observer
      // was a piece of country several times too large, shrunk to fit and offset by however far
      // they stood from the centre of their own tile. Nothing about it LOOKED broken — it is
      // plausible ground either way — which is why it stood until a map asked to put a dot on it.
      uvs[i * 2] = u
      uvs[i * 2 + 1] = v

      // Chebyshev (box) distance, not Euclidean: the patch is a SQUARE of real, successfully-
      // fetched data out to fadeEndM on every side (see boundsAroundObserver) — a radial
      // (circular) fade would needlessly hide the ~21% of that square outside its inscribed circle
      // (the four corners), which is exactly what a viewer sees as random flat-disc patches poking
      // through valid terrain depending on camera heading. Box distance fades uniformly right up to
      // the patch's own true edge on all four sides instead, using data that was already fetched.
      colors[i * 4] = 1
      colors[i * 4 + 1] = 1
      colors[i * 4 + 2] = 1
      colors[i * 4 + 3] = alpha
    }
  }

  // Sixteen bits reach 65535 vertices, which a grid of 257 a side passes.
  const indices = gridSize * gridSize > 65535 ? new Uint32Array(segments * segments * 6) : new Uint16Array(segments * segments * 6)
  let idx = 0
  for (let row = 0; row < segments; row++) {
    for (let col = 0; col < segments; col++) {
      const a = row * gridSize + col
      const b = a + 1
      const c = a + gridSize
      const d = c + 1
      indices[idx++] = a
      indices[idx++] = c
      indices[idx++] = b
      indices[idx++] = b
      indices[idx++] = c
      indices[idx++] = d
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2))
  geometry.setAttribute("color", new BufferAttribute(colors, 4))
  geometry.setIndex(new BufferAttribute(indices, 1))
  // A hand-built BufferGeometry carries no normal attribute unless asked — unlike every Three.js
  // primitive geometry elsewhere in this renderer, which already includes one. Required for real
  // per-pixel shading/shadows now that this is lit (see the material below), and a nice side
  // effect for free: the real relief now visibly self-shades (a slope facing the Sun reads
  // brighter than one facing away), not just flat-colored by its own photo texture.
  computeTerrainNormals(geometry)

  const texture = new CanvasTexture(imageryTexture.source)
  texture.flipY = false // our uv.v=0 is already the raster's own top (north) row — see the loop above
  // A photograph's pixels are sRGB, not light: read as they are, a field's green of 0.35 was an
  // albedo of 0.35 where it is 0.1, and every ground came out three times too light and washed of
  // its colour — which the old hand-set lights happened to hide, and a scene lit by the Sun's own
  // lux did not.
  texture.colorSpace = SRGBColorSpace
  // The ground is looked at almost edge-on: a observer stands ON it, so a texel a metre across is
  // many metres deep in the frame. Without this, the mipmap chosen for that compression is the one
  // that suits the DEEP direction, and a road a reader could now make out is blurred away in the
  // one direction it runs. Three clamps this to what the card allows.
  texture.anisotropy = 8

  const material = new MeshLambertMaterial({
    map: texture,
    // Neutral (not day/night-tinted) — color grading now comes entirely from SceneRenderer's real
    // lights actually lighting this material, see updateCelestialLight's own doc comment on why
    // baking the same tint into both the material and the light would double-darken every night
    // scene.
    color: new Color(1, 1, 1),
    vertexColors: true,
    transparent: true,
    fog: true
    // Depth-tested like any other ground surface — this patch is REAL geometry standing between the
    // camera and whatever is behind it, and the scenery standing ON it (a car eight meters away, a
    // shack ninety) has to be able to win that test. It used to carry depthTest:false, so it
    // repainted every decor object the moment the two overlapped on screen: a patrol car came out
    // as a featureless slab with only its roof clearing the terrain's own silhouette, and a shack
    // further out vanished outright. See SceneRenderer.setTerrainOrigin for the other half — the
    // flat haze disc this patch is laid over stops writing depth while the patch exists, which is
    // what depthTest:false was really working around (two coplanar ground surfaces at hundreds of
    // meters, where the depth buffer cannot tell "patch, offset by a few meters of relief" from
    // "disc, exactly flat", and the terrain lost in large clean-edged holes). The disc is fully
    // covered by this patch anyway, so its depth was pure redundancy — and the only thing it was
    // actually hiding was the scenery.
  })

  // The ring cuts its opening from vertex alpha, not from the photo.
  // CutoutCoverage must not amplify this mask at grazing angles.
  material.defines = { ...material.defines, TERRAIN_COVERAGE: "" }

  // The grass is a grain seen within metres; the ring is kilometres off.
  if (!ring) GrassDetail.install(material)
  installTerrainSurfaceDetail(material)
  if (groundCover) installGroundCover(material, groundCover, "terrain")
  // Seen from above, the air lays over this ground mostly the light of the ground round it (see AerialFog.ground).
  const imageryWestEast = geoToLocalMeters(observerLat, imageryTexture.bounds.east, observerLat, imageryTexture.bounds.west).x
  AerialFog.ground(material, Math.abs(imageryWestEast) / IMAGERY_RESOLUTION)

  const mesh = new Mesh(geometry, material)
  if (!ring) registerGrass(mesh, imageryTexture, observerLat, observerLng)
  if (near && Number.isFinite(centreElevation)) {
    if (overSea) ElevationGaps.keepSeabed(near.grid.heights)
    ElevationGaps.fill(near.grid.heights, near.grid.width)
    NearRelief.install(mesh, near.window, near.grid, centreElevation, TERRAIN_BASE_Y + TERRAIN_Y_OFFSET)
  }
  // A ring is too far for a shadow of the scene to fall on it, and too coarse to cast one worth its map.
  TerrainCoverage.register(mesh, radiusM)
  mesh.receiveShadow = !ring
  mesh.castShadow = !ring
  const prepareCanopy = async (moving = false): Promise<void> => {
    const grid = providers.woodland ?? imageryTexture.woodland
    if ((!grid && !providers.confirmedWoodland) || typeof location === "undefined") return
    const params = new URLSearchParams(location.search)
    const mode = params.get("ridge")
    if (mode === "0") return
    const slopes = params.get("slopes") !== "0" && (mode !== "1" || params.get("slopes") === "1")
    if (ring && (!grid || !slopes)) return
    const distant = ring && grid ? {
      ...geoToLocalMeters(grid.lat, grid.lng, observerLat, observerLng),
      half: grid.cellM * grid.rows.length / 2, inner: ring.innerM, texelM: Math.abs(imageryWestEast) / IMAGERY_RESOLUTION
    } : undefined
    const confirmed = () => grid ? woodlandAt(grid, observerLat, observerLng) : providers.confirmedWoodland
    // Not for someone flying: from above, a wood is no line of trees.
    const edges = grid && slopes && hints?.sight ? {
      lat: observerLat, lng: observerLng, radiusM, innerM: ring?.innerM ?? 0, cellM: Math.max(grid.cellM, ring ? RING_WOOD_CELL_M : Math.max(WOOD_CELL_M, radiusM / WOOD_CELLS)), route: hints.sight.route, lamps: hints.sight.lamps
    } : undefined
    if (moving) {
      // Built with the patch: it takes over from another on the way, whose trees must not go out meanwhile.
      if (!edges || !grid || radiusM < 200) return
      const steps = buildCanopySteps(mesh, radiusM, confirmed(), slopes, undefined, undefined, edges, true)
      let step = steps.next()
      for (let since = performance.now(); !step.done; step = steps.next()) {
        if (performance.now() - since < 4) continue
        await new Promise(resolve => setTimeout(resolve))
        since = performance.now()
      }
      if (step.value) registerCanopy(mesh, grid, observerLat, observerLng, radiusM, 0, () => () => undefined, step.value)
    } else if (mode === "1") {
      addRidgeCanopy(mesh, radiusM, confirmed(), slopes, distant, undefined, edges)
    } else if (grid && radiusM >= 200 && (distant || edges || radiusM <= CANOPY_MAX_RADIUS_M)) {
      registerCanopy(mesh, grid, observerLat, observerLng, radiusM, ring?.innerM ?? 0, () => {
        const trees = prepareRidgeCanopy(mesh, distant?.texelM)
        return () => buildCanopySteps(mesh, radiusM, confirmed(), slopes, distant, trees, edges)
      })
    }
  }
  if (ring) await prepareCanopy()
  if (!curved && Number.isFinite(centreElevation)) {
    const moving = hints?.route?.some(point => {
      const { x, z } = geoToLocalMeters(point.lat, point.lng, observerLat, observerLng)
      return Math.hypot(x, z) > radiusM * 2 / 3
    }) ?? false
    if (!ring) await prepareCanopy(moving)
    if (!moving && !ring && typeof location !== "undefined" && new URLSearchParams(location.search).get("microrelief") === "1") {
      addMicrorelief(mesh, imageryTexture.source, radiusM)
    }
    RollingTerrain.register(mesh, {
      lat: observerLat, lng: observerLng, radius: radiusM, elevation: centreElevation, imagery: imageryTexture.bounds
    }, moving)
  }
  return {
    mesh,
    attribution: providers.imagery.attribution,
    originElevationM: Number.isFinite(centreElevation) ? centreElevation : undefined,
    ...(overSea ? { overSea } : {}),
    ...(water ? { water } : waterAsked ? { waterLater: waterAsked } : {})
  }
}

/**
 * The postings a source had no ground for, filled from those round them. A source says it has none with a value no ground has (the IGN's −9999,
 * or nothing at all), and taken as a height, one such posting was a well eight kilometres deep in the middle of the ground: the far ring round
 * Meudon had a fiftieth of its postings so, on the water and at the edge of what the survey covers.
 */
export class ElevationGaps {
  /** Lower than any dry ground on Earth (the shore of the Dead Sea is at −430 m): a value below it is no ground. */
  static readonly LOWEST_GROUND_M = -500
  /** A height this low says there is no ground: the IGN's −9999, deeper than any seabed save the bottom of a few trenches. */
  static readonly NO_GROUND_M = -9990
  private static readonly MAX_PASSES = 64

  /** Keeps the bed of a deep sea as ground, at LOWEST_GROUND_M: under a sea that is drawn over it, how far down it is does not show. */
  static keepSeabed(heights: Float32Array | number[]): void {
    for (let i = 0; i < heights.length; i++) if (heights[i] < ElevationGaps.LOWEST_GROUND_M && heights[i] > ElevationGaps.NO_GROUND_M) heights[i] = ElevationGaps.LOWEST_GROUND_M
  }

  /** Fills in place every posting of a square grid `size` a side that holds no ground, with the mean of its neighbours that do, from the edge of each gap in. */
  static fill(heights: Float32Array | number[], size: number): void {
    const missing = (value: number) => !Number.isFinite(value) || value < ElevationGaps.LOWEST_GROUND_M
    let left = 0
    for (let i = 0; i < heights.length; i++) if (missing(heights[i])) left++
    for (let pass = 0; left > 0 && pass < ElevationGaps.MAX_PASSES; pass++) {
      const filled: [number, number][] = []
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          const i = row * size + col
          if (!missing(heights[i])) continue
          let sum = 0
          let count = 0
          for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const r = row + dr, c = col + dc
            if (r < 0 || c < 0 || r >= size || c >= size) continue
            const value = heights[r * size + c]
            if (!missing(value)) { sum += value; count++ }
          }
          if (count > 0) filled.push([i, sum / count])
        }
      }
      // Set after the pass, so that a gap fills from its edges inwards and not along the order it is read in.
      for (const [i, value] of filled) heights[i] = value
      left -= filled.length
      if (filled.length === 0) break
    }
    // A grid with no ground at all: the sea's level.
    if (left > 0) for (let i = 0; i < heights.length; i++) if (missing(heights[i])) heights[i] = 0
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
