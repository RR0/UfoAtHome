import { MapBackdrops } from "../../../modules/providers/terrain/MapBackdrops.js"
import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import { freezeWoodland } from "./WoodlandSnapshot.js"
import type { Sighting } from "../../../engine/model/Sighting.js"
import { resolveObserverPoseAt } from "../../../engine/model/Sighting.js"
import type { SnapshotTerrainGroupName } from "../../../engine/model/Snapshots.js"
import { dataSourceById } from "../../../engine/source/DataSource.js"
import { TerrainReach } from "../TerrainReach.js"
import { geoToLocalMeters } from "../GeoProjection.js"
import { GroundElevation, type ElevationProvider } from "../ElevationProvider.js"
import type { RoadProvider } from "../RoadProvider.js"
import type { WaterProvider } from "../WaterProvider.js"
import type { CropProvider } from "../CropProvider.js"
import { NearRelief } from "../NearRelief.js"
import type { RailwayProvider } from "../RailwayProvider.js"
import { ASKED_GRID_SIZE, IMAGERY_RESOLUTION } from "../TerrainMeshBuilder.js"
import { IMAGERY_SOURCES } from "../../../modules/providers/terrain/terrainSources.js"
import { SnapshotPatches, type SnapshotPatch } from "./SnapshotPatches.js"
import { ReliefAnnex, type SnapshotReliefPatch } from "./ReliefAnnex.js"
import { ImageryAnnex, TileRecorder } from "./ImageryAnnex.js"
import { VectorAnnex, type SnapshotVectorPatch } from "./VectorAnnex.js"
import { ObserverPath } from "../../../engine/place/ObserverPath.js"
import { ObserverMapView } from "../../../render/ObserverMapView.js"
import type { GeoBounds } from "../GeoBounds.js"
import { SKY_EVENT_SOURCES } from "../../../modules/sky-events/skyEventSources.js"
import { SkyEventKinds } from "../../../modules/sky-events/SkyEventKind.js"

/** Where each group is taken from: the sources the scene asks live. */
/** How a network is taken: as far round each patch as the scene asks it (radiusOf), asked of its source, and kept to a square. */
interface VectorAsking<P, T> {
  radiusOf: (patchRadiusM: number) => number
  ask: (provider: P, bounds: GeoBounds) => Promise<T[]>
  within: (item: T, bounds: GeoBounds) => boolean
  contemporary?: (provider: P) => boolean
}

export interface SnapshotSources {
  elevation: ElevationProvider
  /** Its credit, as its licence words it (see ELEVATION_SOURCES): the elevation providers have none of their own. */
  elevationCredit: string
  /** An id of IMAGERY_SOURCES: the imagery is taken through a recording of its requests, which only a source built for it can be. */
  imagery: string
  roads?: RoadProvider
  water?: WaterProvider
  railways?: RailwayProvider
  crops?: CropProvider
}

/** What freezing one group gives: the annex's bytes, and what the recording says of it. */
export interface SnapshotAnnex {
  bytes: Uint8Array
  attribution: string
  takenOn: string
  /** How many of the patches the source answered for: fewer is a ground partly unanswered, frozen as it is. */
  answered: number
  patches: number
}

/**
 * The patches of ground a recording plays through, and what is laid on them taken from their sources, once: what its annexes are made of
 * (see Snapshots).
 */
export class TerrainSnapshotTaker {
  /**
   * Metres a square asked for already may fall short of the one a next patch asks, and still answer it: the centre of a witness's patches
   * drifts by a few metres as they climb (the eye moves over the ground it stands on), and a sliver this wide at 1.5 km is out of sight.
   */
  private static readonly SAME_SQUARE_M = 25

  /** `bounds` grown by `metres` on every side. */
  private static grown(bounds: GeoBounds, metres: number): GeoBounds {
    const dLat = metres / 111_320
    const dLng = metres / (111_320 * Math.cos((bounds.north + bounds.south) / 2 * Math.PI / 180))
    return { north: bounds.north + dLat, south: bounds.south - dLat, east: bounds.east + dLng, west: bounds.west - dLng }
  }

  /** The playhead's step through the recording while the patches are worked out: 100 ms is 3 m at motorway speed, nothing next to 150. */
  private static readonly STEP_MS = 100

  /**
   * Every patch a scene playing the recording from start to end builds, by the rule it builds them by (see SceneRenderer.setTerrainOrigin):
   * one round the first place, and another wherever the observer has gone the rebuild distance from the last one, or climbed enough to see
   * farther. A patch already in the list that would serve again (a drive back the same way) is not taken twice.
   */
  static plan(sighting: Sighting): SnapshotPatch[] {
    const route = TerrainSnapshotTaker.routeOf(sighting)
    const reachM = TerrainReach.decorReachFor(sighting.decor, route)
    const endMs = Math.max(sighting.observerTrack.duration, sighting.timeline.duration, 0)
    const patches: SnapshotPatch[] = []
    let current: SnapshotPatch | undefined
    // Patches built round someone flying, whose far ring the scene builds whatever the relief (see TerrainReach.patchRadiusFor).
    const flown = new Set<SnapshotPatch>()
    const serves = (patch: SnapshotPatch, lat: number, lng: number, radiusM: number) => {
      if (Math.abs(patch.radiusM - radiusM) >= radiusM * 0.1) return false
      const { x, z } = geoToLocalMeters(lat, lng, patch.lat, patch.lng)
      return Math.hypot(x, z) < TerrainReach.rebuildDistanceFor(radiusM)
    }
    for (let t = 0; ; t = Math.min(endMs, t + TerrainSnapshotTaker.STEP_MS)) {
      const pose = resolveObserverPoseAt(sighting, t)
      if (pose?.lat !== undefined && pose.lng !== undefined) {
        const groundRadiusM = TerrainReach.groundRadiusFor(pose.elevationM ?? 0)
        const patchRadiusM = TerrainReach.patchRadiusFor(groundRadiusM, pose.elevationM ?? 0)
        const radiusM = Math.max(patchRadiusM, reachM)
        if (!current || !serves(current, pose.lat, pose.lng, radiusM)) {
          current = patches.find(patch => serves(patch, pose.lat!, pose.lng!, radiusM))
          if (!current) patches.push(current = { lat: pose.lat, lng: pose.lng, radiusM, ...(TerrainReach.flying(pose.elevationM ?? 0) ? { flying: true as const } : {}) })
        }
        if (radiusM < groundRadiusM) flown.add(current)
      }
      if (t >= endMs) break
    }
    // The far ring round a patch built round someone flying: the patch is only what they read sharply, the ring the rest of what they see,
    // as far as the clearest air of the recording lets them (see TerrainReach.farRingRadiusFor).
    const visibilities = sighting.weatherTrack.allKeyframes.map(key => key.weather.visibilityKm).filter((km): km is number => km !== undefined)
    const farM = TerrainReach.farRingRadiusFor(visibilities.length > 0 ? Math.max(...visibilities) : undefined)
    for (const patch of flown) patches.push({ lat: patch.lat, lng: patch.lng, radiusM: farM, far: true })
    // And round the others, on a day clear enough to see past the usual ring.
    if (farM > TerrainReach.FAR_RING_RADIUS_M) {
      for (const patch of [...patches]) {
        if (!patch.far && !flown.has(patch) && patch.radiusM < farM) patches.push({ lat: patch.lat, lng: patch.lng, radiusM: farM, far: true })
      }
    }
    // Not here where land rises past the patch: that is known from the relief, which freeze() asks for (see risingRounds).
    // The far ring round a patch, where the beams the recording claims or its scenery go past it (see SceneRenderer.buildFarRing). Not where the
    // eye only overlooks lower ground: that is known from the relief, which is what is being frozen; a frozen scene then has the patches and no ring.
    const kinds = SKY_EVENT_SOURCES.map(source => SkyEventKinds.of(source))
      .filter(kind => kind.reachM && SkyEventKinds.eventsOf(sighting.skyEvents, kind).length > 0)
    const reference = route?.[0] ?? patches[0]
    for (const patch of [...patches]) {
      if (patch.far || flown.has(patch) || patches.some(other => other.far && other.lat === patch.lat && other.lng === patch.lng)) continue
      const reachM = Math.max(TerrainReach.farDecorReachFor(sighting.decor, reference, route, patch.radiusM),
        ...kinds.map(kind => kind.reachM!(SkyEventKinds.eventsOf(sighting.skyEvents, kind), patch)))
      if (TerrainReach.needsFarRing(patch.radiusM, 0, reachM)) patches.push({ lat: patch.lat, lng: patch.lng, radiusM: farM, far: true })
    }
    return patches
  }

  /** The way the observer goes, as the scene tells the relief (see SceneElement.routeOf): where a bridge is the ground. */
  static routeOf(sighting: Sighting): { lat: number; lng: number }[] | undefined {
    const places = sighting.observerTrack.allKeyframes.flatMap(frame =>
      frame.pose.lat !== undefined && frame.pose.lng !== undefined ? [{ lat: frame.pose.lat, lng: frame.pose.lng }] : [])
    return places.length >= 2 ? places : undefined
  }

  /**
   * The far rings of the patches that have none in the plan, and past which land rises over the witness's level (see TerrainReach.skylineDeg): the
   * mountains round a plain. A source that does not answer gives none, and the scene is frozen with its patches alone.
   */
  private static async risingRounds(sighting: Sighting, planned: readonly SnapshotPatch[], elevation: ElevationProvider): Promise<SnapshotPatch[]> {
    const visibilities = sighting.weatherTrack.allKeyframes.map(key => key.weather.visibilityKm).filter((km): km is number => km !== undefined)
    const radiusM = TerrainReach.risingRingRadiusFor(visibilities.length > 0 ? Math.max(...visibilities) : undefined)
    const rounds: SnapshotPatch[] = []
    for (const patch of planned) {
      if (patch.far || patch.radiusM >= radiusM || planned.some(other => other.far && other.lat === patch.lat && other.lng === patch.lng)) continue
      const round: SnapshotPatch = { lat: patch.lat, lng: patch.lng, radiusM, far: true }
      try {
        const grid = await elevation.getElevationGrid(SnapshotPatches.boundsOf(round), { width: ASKED_GRID_SIZE, height: ASKED_GRID_SIZE })
        const groundM = GroundElevation.centreOf(grid.heights, grid.width, grid.height)
        if (TerrainReach.skylineDeg(grid, patch.lat, patch.lng, groundM, patch.radiusM) >= TerrainReach.SKYLINE_MIN_DEG) rounds.push(round)
      } catch (error) {
        console.warn("Far relief not known for a patch:", error)
      }
    }
    return rounds
  }

  /** Takes `group` for every patch of `patches` from `sources`, asking for each exactly what the scene asks. `onPatch` is told of each done. */
  static async freeze(group: SnapshotTerrainGroupName, sighting: Sighting, planned: readonly SnapshotPatch[], sources: SnapshotSources,
                      onPatch?: (done: number, of: number) => void): Promise<SnapshotAnnex | undefined> {
    const patches = group === "relief" || group === "imagery" ? [...planned, ...await TerrainSnapshotTaker.risingRounds(sighting, planned, sources.elevation)] : planned
    const takenOn = new Date().toISOString().slice(0, 10)
    const report = (done: number) => onPatch?.(done, patches.length)
    switch (group) {
      case "relief": {
        const route = TerrainSnapshotTaker.routeOf(sighting)
        const taken: SnapshotReliefPatch[] = []
        for (const [i, patch] of patches.entries()) {
          try {
            const bounds = SnapshotPatches.boundsOf(patch)
            const size = patch.far ? TerrainReach.farRingGridFor(patch.radiusM) : ASKED_GRID_SIZE
            const grid = await sources.elevation.getElevationGrid(bounds, { width: size, height: size }, { route })
            const near = patch.far ? undefined : await NearRelief.ask(sources.elevation, grid, bounds, patch.radiusM, { route })
            taken.push({ ...patch, grid, ...(near ? { near: near.grid } : {}) })
          } catch (error) {
            console.warn("Relief not snapshots for a patch:", error)
          }
          report(i + 1)
        }
        if (taken.length === 0) return undefined
        const attribution = sources.elevationCredit
        const bytes = await ReliefAnnex.encode({ takenOn, attribution, patches: taken })
        return { bytes, attribution, takenOn, answered: taken.length, patches: patches.length }
      }
      case "imagery": {
        const recorder = new TileRecorder()
        const source = dataSourceById(IMAGERY_SOURCES, sources.imagery)
        const provider = source.create(recorder.fetch)
        let answered = 0
        for (const [i, patch] of patches.entries()) {
          try {
            await provider.getImageryTexture(SnapshotPatches.boundsOf(patch), { width: IMAGERY_RESOLUTION, height: IMAGERY_RESOLUTION })
            answered++
          } catch (error) {
            console.warn("Imagery not snapshots for a patch:", error)
          }
          report(i + 1)
        }
        if (recorder.tiles.size === 0) return undefined
        const woodland = await freezeWoodland(patches, sighting.event.time?.year, { saved: sighting.snapshots?.woodland })
        const credits = new Set(woodland.flatMap(grid => grid ? [grid.source] : []))
        const attribution = [provider.attribution, ...credits].join(" · ")
        const bytes = await ImageryAnnex.encode({ takenOn, source: source.id, attribution, patches: [...patches], tiles: recorder.tiles, woodland })
        return { bytes, attribution, takenOn, answered, patches: patches.length }
      }
      case "roads":
        // As far round each patch as the scene asks them (see TerrainReach.ROADS_SEEN_M), which finds them inside the patch.
        return TerrainSnapshotTaker.vector(sources.roads, patches, takenOn, report, {
          radiusOf: radiusM => TerrainReach.roadsRadiusFor(radiusM),
          ask: (provider, bounds) => provider.getRoads(bounds),
          within: (way, bounds) => SnapshotPatches.touches(way.points, bounds),
          contemporary: provider => provider.contemporary
        })
      // As far as the scene asks them, which is no further than a patch on the ground ever reached (see TerrainReach.networkRadiusFor).
      case "water":
        return TerrainSnapshotTaker.vector(sources.water, patches, takenOn, report, {
          radiusOf: radiusM => TerrainReach.networkRadiusFor(radiusM),
          ask: (provider, bounds) => provider.getWater(bounds),
          within: (surface, bounds) => surface.rings.some(ring => SnapshotPatches.touches(ring, bounds))
        })
      case "railways":
        return TerrainSnapshotTaker.vector(sources.railways, patches, takenOn, report, {
          radiusOf: radiusM => TerrainReach.networkRadiusFor(radiusM),
          ask: (provider, bounds) => provider.getRailways(bounds),
          within: (line, bounds) => SnapshotPatches.touches(line.points, bounds),
          contemporary: provider => provider.contemporary
        })
      // Of the year of the observation, which is what the scene asks: an undated one has none.
      case "crops": {
        const year = sighting.event.time?.year
        return TerrainSnapshotTaker.vector(sources.crops, patches, takenOn, report, {
          radiusOf: radiusM => TerrainReach.roadsRadiusFor(radiusM),
          ask: async (provider, bounds) => year === undefined ? [] : provider.getCrops(bounds, year),
          within: (field, bounds) => field.rings.some(ring => SnapshotPatches.touches(ring, bounds))
        })
      }
    }
  }

  /**
   * The ground the observer map is fitted to for the recording, as the player fits it with every trace shown (see UfoElement.updateObserverMap):
   * what the map's photograph is taken of. Undefined for a recording that states no place, which has no map.
   */
  static mapGround(sighting: Sighting): GeoBounds | undefined {
    const path = ObserverPath.of(sighting)
    return path && ObserverMapView.fitted(path, sighting.traces.flatMap(trace => trace.points))
  }

  /** How much finer than the map's own pixels a backdrop is taken: nothing sharper is asked for as the reader zooms into what was kept. */
  private static readonly BACKDROP_SHARPNESS = 2

  /**
   * Takes the observer map's photograph (see SnapshotMapImagery) from the imagery source `source` (an id of IMAGERY_SOURCES), as the map asks
   * for it, or the photograph or map of another time its author chose.
   */
  static async freezeMap(sighting: Sighting, source: string, backdrop?: SnapshotBackdrop): Promise<SnapshotAnnex | undefined> {
    const bounds = TerrainSnapshotTaker.mapGround(sighting)
    if (!bounds) return undefined
    const takenOn = new Date().toISOString().slice(0, 10)
    const recorder = new TileRecorder()
    const imagery = dataSourceById(IMAGERY_SOURCES, source)
    const provider = backdrop ? MapBackdrops.imageryOf(backdrop, recorder.fetch) : imagery.create(recorder.fetch)
    if (!provider) return undefined
    const pixels = ObserverMapView.IMAGERY_PX * (backdrop ? TerrainSnapshotTaker.BACKDROP_SHARPNESS : 1)
    try {
      await provider.getImageryTexture(bounds, { width: pixels, height: pixels })
    } catch (error) {
      console.warn("Map imagery not snapshots:", error)
      return undefined
    }
    const attribution = provider.attribution
    const bytes = await ImageryAnnex.encode({ takenOn, source: backdrop?.source ?? imagery.id, attribution, patches: [], map: { bounds, pixels }, tiles: recorder.tiles })
    return { bytes, attribution, takenOn, answered: 1, patches: 1 }
  }

  /**
   * The ways, water or tracks of each patch, as the scene would ask for them — and none for a patch too wide to draw them on, which the scene
   * does not ask for either (see TerrainReach.ROADS_MAX_RADIUS_M).
   */
  private static async vector<P extends { attribution: string }, T>(
    provider: P | undefined, patches: readonly SnapshotPatch[], takenOn: string, report: (done: number) => void,
    how: VectorAsking<P, T>
  ): Promise<SnapshotAnnex | undefined> {
    if (!provider) return undefined
    const { radiusOf, ask, within, contemporary } = how
    const taken: SnapshotVectorPatch<T>[] = []
    const answered: { bounds: GeoBounds, items: T[] }[] = []
    for (const [i, patch] of patches.entries()) {
      // On every patch the scene lays them on (see SceneRenderer.buildRoads), whatever its width: someone at a window has a patch past 5 km.
      if (SnapshotPatches.networked(patch)) {
        try {
          const bounds = SnapshotPatches.boundsOf({ ...patch, radiusM: radiusOf(patch.radiusM) })
          // A witness climbing down a ladder has a patch every few metres of height, all round the same spot: what was asked for one serves the
          // next when its square holds this one's, but for a sliver at its edge (see SAME_SQUARE_M), and the source is asked once, not eighteen times.
          const wider = answered.find(answer => SnapshotPatches.contains(TerrainSnapshotTaker.grown(answer.bounds, TerrainSnapshotTaker.SAME_SQUARE_M), bounds))
          const items = wider ? wider.items.filter(item => within(item, bounds)) : await ask(provider, bounds)
          if (!wider) answered.push({ bounds, items })
          taken.push({ ...patch, items })
        } catch (error) {
          console.warn("Not snapshots for a patch:", error)
        }
      }
      report(i + 1)
    }
    if (taken.length === 0) return undefined
    const annex = VectorAnnex.of({ takenOn, attribution: provider.attribution, contemporary: contemporary?.(provider) }, taken)
    const bytes = new TextEncoder().encode(JSON.stringify(annex))
    return { bytes, attribution: provider.attribution, takenOn, answered: taken.length, patches: patches.length }
  }
}
