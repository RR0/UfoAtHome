import type { Sighting } from "../model/Sighting.js"
import type { GeoBounds } from "../../render3d/terrain/GeoBounds.js"
import { geoToLocalMeters, localMetersToGeo } from "../../render3d/terrain/GeoProjection.js"

/** One recorded position along the observer's own path, with the direction they faced there when
 * the recording says (see ObserverPose.headingDeg — undefined is "nobody wrote it down", never
 * north). */
export interface ObserverPathPoint {
  t: number
  lat: number
  lng: number
  headingDeg?: number
}

/**
 * Where the observer stood, over the whole recording, as ground truth rather than as a camera.
 *
 * The same `observerTrack` the scene reads to place its camera, asked a different question: not
 * "what does the observer see now" but "where were they, and where had they been". A observer who
 * walked, drove, or ran is the ordinary case in a real file — Zamora covered eleven hundred metres
 * of Socorro road in the eighty seconds he was reporting on — and until this, a recording that knew
 * all of it could only ever show one instant of it, from the inside.
 *
 * Coordinates ONLY, no invented positions: a recording that states no place has none (`of` returns
 * undefined), and a keyframe missing lat/lng is skipped rather than carried forward from the one
 * before, since holding a position is a claim that the observer stayed put and the file did not
 * make it.
 */
export class ObserverPath {
  /** Under this, the observer is standing still as far as any map at this scale can show — a GPS fix
   * is not better than this, and neither is a observer pointing at a spot on a map decades later. */
  private static readonly STATIONARY_M = 5

  /** Arrival at the destination, if the track records a halt there. A turn in place counts as
   * a halt. A drive past the destination or a track ending in full flight does not. */
  readonly arrivalMs?: number

  private constructor(readonly points: ReadonlyArray<ObserverPathPoint>) {
    const end = points[points.length - 1]
    // Keep the map for intermediate stops. Small movements after arrival (walking around the
    // site, then back to the car) fit in one area narrower than a journey worth mapping.
    for (let i = points.length - 2; i >= 0; i--) {
      const point = points[i]
      const offset = geoToLocalMeters(point.lat, point.lng, end.lat, end.lng)
      const distance = Math.hypot(offset.x, offset.z)
      if (distance > ObserverPath.TRAVEL_M / 2) break
      const next = points[i + 1]
      // Getting out of the vehicle is already at the same spot as standing beside it.
      if ((point.lat === next.lat && point.lng === next.lng) || (this.arrivalMs !== undefined && distance <= ObserverPath.STATIONARY_M)) {
        this.arrivalMs = point.t
      }
    }
  }

  /**
   * The path a recording states, or undefined when it states no coordinates at all — which is most
   * recordings, and the reason the map is offered rather than always shown.
   *
   * Falls back to the static `place[0]` exactly the way resolveObserverPoseAt does, so a recording
   * that names a spot but keyframes no track still gets a map with one point on it. That single
   * point is worth showing: where a sighting happened is half of what a reader wants to check.
   */
  static of(sighting: Sighting): ObserverPath | undefined {
    const points: ObserverPathPoint[] = []
    for (const keyframe of sighting.observerTrack.allKeyframes) {
      const { lat, lng, headingDeg } = keyframe.pose
      if (lat === undefined || lng === undefined) continue
      points.push({ t: keyframe.t, lat, lng, headingDeg })
    }
    if (points.length === 0) {
      const location = sighting.event.place?.[0]
      if (!location) return undefined
      points.push({ t: 0, lat: location.lat, lng: location.lng })
    }
    return new ObserverPath(points)
  }

  /** Under this, a map has nothing to show that the scene does not: a few steps on the spot. */
  private static readonly TRAVEL_M = 50

  /** Whether the observer went far enough for a map of it to be worth opening by default — a walk
   * across a field, a drive, a flight; not a few steps and a stop (see OBSERVER_MAP_ATTRIBUTE). */
  get travels(): boolean {
    return this.spanM > ObserverPath.TRAVEL_M
  }

  /** Whether the observer actually went anywhere — a path whose points all fall within a few metres
   * of each other is one place recorded repeatedly, not a journey, and the map says so by not
   * drawing a line through it. */
  get moved(): boolean {
    return this.spanM > ObserverPath.STATIONARY_M
  }

  /** The longer side of the smallest north-up box containing every point, metres. */
  get spanM(): number {
    const box = this.box
    const centerLat = (box.south + box.north) / 2
    const centerLng = (box.west + box.east) / 2
    return Math.max(
      Math.abs(geoToLocalMeters(centerLat, box.east, centerLat, box.west).x),
      Math.abs(geoToLocalMeters(box.north, centerLng, box.south, centerLng).z)
    )
  }

  /** The midpoint of that box — where the map is centred, so a observer who walked across it stays
   * on it from the first frame to the last instead of the map chasing them. */
  get center(): { lat: number; lng: number } {
    const box = this.box
    return { lat: (box.south + box.north) / 2, lng: (box.west + box.east) / 2 }
  }

  /**
   * A square area around the path, `marginFraction` wider than the path itself and never narrower
   * than `minSpanM`.
   *
   * SQUARE IN METRES, not in degrees: a degree of longitude is shorter than a degree of latitude
   * everywhere but the equator, so a square-in-degrees box drawn on a square canvas stretches the
   * ground east-west by 1/cos(latitude) — 21% at Socorro, and enough further north to make a
   * straight road look like it bends.
   *
   * The floor matters as much as the margin. A observer who never moved has a span of zero, and a
   * map zoomed to a zero-metre box is a map of one blade of grass; a observer who covered eleven
   * hundred metres wants those and their surroundings. Both are the same request — "the place this
   * happened, with enough around it to recognise it".
   */
  boundsAround(minSpanM: number, marginFraction: number): GeoBounds {
    const { lat, lng } = this.center
    const half = Math.max(this.spanM * (1 + marginFraction), minSpanM) / 2
    return {
      north: localMetersToGeo(0, -half, lat, lng).lat,
      south: localMetersToGeo(0, half, lat, lng).lat,
      east: localMetersToGeo(half, 0, lat, lng).lng,
      west: localMetersToGeo(-half, 0, lat, lng).lng
    }
  }

  /** The smallest north-up box containing every point — degrees, so it says nothing yet about how
   * the ground it stands for is shaped. See boundsAround, which is where that is settled. */
  private get box(): GeoBounds {
    const lats = this.points.map(point => point.lat)
    const lngs = this.points.map(point => point.lng)
    return { south: Math.min(...lats), north: Math.max(...lats), west: Math.min(...lngs), east: Math.max(...lngs) }
  }
}
