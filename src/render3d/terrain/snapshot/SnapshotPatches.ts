import { boundsAroundObserver, type GeoBounds } from "../GeoBounds.js"
import { geoToLocalMeters } from "../GeoProjection.js"

/** One patch of ground a scene builds: centred on a place, `radiusM` to each side (see SceneRenderer.setTerrainOrigin). */
export interface SnapshotPatch {
  lat: number
  lng: number
  radiusM: number
  /** A far ring round the patch of the place at the same centre (see SceneRenderer.buildFarRing), never the patch a scene builds under the observer. */
  far?: true
  /** Built round someone flying (see TerrainReach.flying), who gets no roads, water or railways: none are taken for it. */
  flying?: true
}

/**
 * Where the scene builds its patches of ground when what they hold was frozen: on the patches that were, and nowhere else.
 *
 * A scene asks for the ground round wherever the observer is when it last moved far enough, which depends on how it was played (from the
 * start, or sought to the middle). What was frozen is the ground of the patches the recording plays through (see TerrainPatchPlan), so the
 * scene uses one frozen patch covering the route where possible, otherwise the nearest frozen patch.
 */
export interface TerrainPatchIndex {
  /** Whether the list is in hand: until it is, no patch can be chosen, and the scene waits (see `ready`). */
  readonly loaded: boolean
  /** Settles once the list is in hand, or could not be read. */
  readonly ready: Promise<void>
  /** The frozen patch nearest (lat, lng), undefined when there is none (or the list is not in hand yet). */
  nearest(lat: number, lng: number): SnapshotPatch | undefined
  /** A single patch covering the drive, if available, otherwise the nearest. */
  forRoute?(lat: number, lng: number, route: readonly Place[]): SnapshotPatch | undefined
  /** The far ring frozen round the patch centred at (lat, lng), undefined when none was. */
  farRingOf?(lat: number, lng: number): SnapshotPatch | undefined
}

type Place = { lat: number; lng: number }

/** A list of patches, and the questions asked of one. */
export class SnapshotPatches implements TerrainPatchIndex {
  /** Degrees: two bounds computed from the same patch are equal to the last bit, this only forgives a round trip through text. */
  private static readonly SAME_BOUNDS_DEG = 1e-9

  loaded = false
  readonly ready: Promise<void>
  private list: readonly SnapshotPatch[] = []

  constructor(patches: Promise<readonly SnapshotPatch[]>) {
    this.ready = patches.then(list => {
      this.list = list
    }, () => undefined).finally(() => {
      this.loaded = true
    })
  }

  nearest(lat: number, lng: number): SnapshotPatch | undefined {
    let best: SnapshotPatch | undefined
    let bestM = Infinity
    for (const patch of this.list) {
      if (patch.far) continue
      const { x, z } = geoToLocalMeters(patch.lat, patch.lng, lat, lng)
      const distanceM = Math.hypot(x, z)
      if (distanceM < bestM) {
        bestM = distanceM
        best = patch
      }
    }
    return best
  }

  private drive?: { route: readonly Place[], patch?: SnapshotPatch }

  forRoute(lat: number, lng: number, route: readonly Place[]): SnapshotPatch | undefined {
    if (!this.loaded || route.length < 2) return this.nearest(lat, lng)
    if (this.drive?.route !== route) this.drive = { route, patch: this.coveringPatch(route) }
    const patch = this.drive.patch
    // An editor can move the observer off the recorded route.
    if (patch && this.distance(patch, { lat, lng }) <= patch.radiusM * 2 / 3) return patch
    return this.nearest(lat, lng)
  }

  private distance(patch: SnapshotPatch, point: Place): number {
    const { x, z } = geoToLocalMeters(point.lat, point.lng, patch.lat, patch.lng)
    return Math.hypot(x, z)
  }

  private coveringPatch(route: readonly Place[]): SnapshotPatch | undefined {
    // Stay on the same relief grid, photograph and road network throughout playback and seeks.
    // Leave 100 m before the fade at 700 m on a 900 m patch. Never substitute a different
    // level of detail or a ground patch for a flight.
    const first = this.nearest(route[0].lat, route[0].lng)
    if (!first || first.flying) return
    let best: SnapshotPatch | undefined
    let limit = first.radiusM * 2 / 3
    for (const patch of this.list) {
      if (patch.far) continue
      if (patch.flying || patch.radiusM !== first.radiusM) return
      let reach = 0
      for (const point of route) {
        reach = Math.max(reach, this.distance(patch, point))
        if (reach > limit) break
      }
      if (reach <= limit && (!best || reach < limit)) {
        best = patch
        limit = reach
      }
    }
    return best
  }

  farRingOf(lat: number, lng: number): SnapshotPatch | undefined {
    return this.list.find(patch => patch.far && Math.abs(patch.lat - lat) <= SnapshotPatches.SAME_BOUNDS_DEG && Math.abs(patch.lng - lng) <= SnapshotPatches.SAME_BOUNDS_DEG)
  }

  /** The square of ground a patch is asked for — the same function the scene asks with, so the same numbers. */
  static boundsOf(patch: SnapshotPatch): GeoBounds {
    return boundsAroundObserver(patch.lat, patch.lng, patch.radiusM)
  }

  /** Whether the scene lays roads, water and railways on a patch, and so whether they are taken for it: not on a far ring, nor round someone flying. */
  static networked(patch: SnapshotPatch): boolean {
    return !patch.far && !patch.flying
  }

  /** Whether any point of a chain is inside a square. */
  static touches(points: readonly { lat: number, lng: number }[], bounds: GeoBounds): boolean {
    return points.some(point => point.lat >= bounds.south && point.lat <= bounds.north && point.lng >= bounds.west && point.lng <= bounds.east)
  }

  static sameBounds(a: GeoBounds, b: GeoBounds): boolean {
    const near = (x: number, y: number) => Math.abs(x - y) <= SnapshotPatches.SAME_BOUNDS_DEG
    return near(a.north, b.north) && near(a.south, b.south) && near(a.east, b.east) && near(a.west, b.west)
  }

  static contains(outer: GeoBounds, inner: GeoBounds): boolean {
    return outer.north >= inner.north && outer.south <= inner.south && outer.east >= inner.east && outer.west <= inner.west
  }

  /**
   * Whether the ground `kept` is that of `plan`: its patches the same ones, and every far ring of the plan there. A ring the plan does not name was
   * taken for the land that rises past its patch, which only the relief tells (see TerrainSnapshotTaker.freeze).
   */
  static fits(kept: readonly SnapshotPatch[], plan: readonly SnapshotPatch[]): boolean {
    const near = (patches: readonly SnapshotPatch[]) => patches.filter(patch => !patch.far)
    const has = (ring: SnapshotPatch) => kept.some(patch => patch.far && patch.lat === ring.lat && patch.lng === ring.lng && patch.radiusM === ring.radiusM)
    return SnapshotPatches.samePatches(near(kept), near(plan)) && plan.every(patch => !patch.far || has(patch))
  }

  static samePatches(a: readonly SnapshotPatch[], b: readonly SnapshotPatch[]): boolean {
    return a.length === b.length && a.every((patch, i) => patch.lat === b[i].lat && patch.lng === b[i].lng && patch.radiusM === b[i].radiusM && patch.far === b[i].far)
  }
}
