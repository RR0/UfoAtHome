import type { Sighting } from "../model/Sighting.js"
import { resolveObserverPoseAt } from "../model/Sighting.js"
import { geoToLocalMeters } from "../../render3d/terrain/GeoProjection.js"
import { ObserverRide } from "./ObserverRide.js"

/**
 * Where somebody in a vehicle on the move looks: a little ahead of where the vehicle is heading, at the place it is about to reach. The look
 * enters a bend before the car does. Drivers look at the road one to two seconds ahead of them, and their eyes lead the wheel by nearly a
 * second (Land & Lee, "Where we look when we steer", 1994).
 *
 * DERIVED, NEVER RECORDED, like the gait (see Gait): a recording that says "he looked down the road" gives the heading of the car, and this is
 * the turn a person adds to it. What a recording states of a look elsewhere (at the phenomenon, in a mirror, out of a side window) is
 * kept: the further from the way the car goes, the less is added, and nothing beyond ELSEWHERE_DEG.
 *
 * An eye only: a camera points where its picture shows it did.
 */
export class DriverLook {
  /** How far ahead the look rests, ms of the road to come. */
  private static readonly LEAD_MS = 1800
  /** The way the vehicle goes is read between this long before and after, ms, so that a path drawn as straight segments does not jerk the look. */
  private static readonly COURSE_MS = 500
  /** Nearer than the first, the place to come says nothing of a direction (a vehicle stopping, skidding on the spot); from the second on, all of it. */
  private static readonly NEAR_M = 3
  private static readonly FAR_M = 8
  /** Up to the first, a stated look follows the road; from the second on, it is a look elsewhere. */
  private static readonly ROAD_DEG = 12
  private static readonly ELSEWHERE_DEG = 25
  /** A place to come more than this off the course is not a bend but a manoeuvre (backing down, turning round): faded out between the two. */
  private static readonly BEND_DEG = 50
  private static readonly MANOEUVRE_DEG = 80

  /** How far the look is turned from the one stated at `tMs`, degrees, clockwise: 0 outside a road vehicle, or where nothing is to be added. */
  static yawAt(sighting: Sighting, tMs: number): number {
    const ride = ObserverRide.of(sighting, tMs)
    if (!ride || !ObserverRide.isRoad(ride.kind)) return 0
    const instrument = sighting.instrumentAt(tMs)
    if (instrument.mounted || instrument.detailUm !== undefined || sighting.event.tags?.includes("paralysis")) return 0
    // Once out of the vehicle, where they went on foot is not where the car was going.
    if (!ObserverRide.of(sighting, tMs + DriverLook.LEAD_MS)) return 0
    const here = resolveObserverPoseAt(sighting, tMs)
    if (here?.headingDeg === undefined) return 0
    const ahead = DriverLook.between(sighting, tMs, tMs + DriverLook.LEAD_MS)
    if (!ahead || ahead.metres <= DriverLook.NEAR_M) return 0
    const course = DriverLook.between(sighting, Math.max(0, tMs - DriverLook.COURSE_MS), tMs + DriverLook.COURSE_MS)
    if (!course || course.metres === 0) return 0
    const turn = DriverLook.signed(ahead.bearingDeg - course.bearingDeg)
    return turn
      * DriverLook.rise(ahead.metres, DriverLook.NEAR_M, DriverLook.FAR_M)
      * (1 - DriverLook.rise(Math.abs(DriverLook.signed(here.headingDeg - course.bearingDeg)), DriverLook.ROAD_DEG, DriverLook.ELSEWHERE_DEG))
      * (1 - DriverLook.rise(Math.abs(turn), DriverLook.BEND_DEG, DriverLook.MANOEUVRE_DEG))
  }

  /** The way and the distance from where the witness is at one instant to where they are at another. */
  private static between(sighting: Sighting, fromMs: number, toMs: number): { bearingDeg: number, metres: number } | undefined {
    const from = resolveObserverPoseAt(sighting, fromMs)
    const to = resolveObserverPoseAt(sighting, toMs)
    if (from?.lat === undefined || from.lng === undefined || to?.lat === undefined || to.lng === undefined) return undefined
    const local = geoToLocalMeters(to.lat, to.lng, from.lat, from.lng)
    return { bearingDeg: Math.atan2(local.x, -local.z) * 180 / Math.PI, metres: Math.hypot(local.x, local.z) }
  }

  /** 0 up to `from`, 1 from `to` on, smoothly between. */
  private static rise(value: number, from: number, to: number): number {
    const x = Math.min(1, Math.max(0, (value - from) / (to - from)))
    return x * x * (3 - 2 * x)
  }

  private static signed(deg: number): number {
    return ((deg + 540) % 360 + 360) % 360 - 180
  }
}
