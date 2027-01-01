import type { Sighting } from "./Sighting.js"
import { resolveObserverPoseAt } from "./Sighting.js"
import type { DecorObject, DecorPlacementKeyframe } from "./Decor.js"
import { SightingPositions } from "../persistence/SightingPositions.js"
import { WitnessLook } from "../place/WitnessLook.js"
import { SaidPositions } from "./SaidPosition.js"
import { sightingTimeToDate } from "../astronomy/CelestialPositions.js"

/** Where a witness of the case stands in another one's scene, as their own observation has them. */
export interface WitnessPlacement {
  eastM: number
  northM: number
  headingDeg?: number
  /** Where they go, when their own observation has them move, or stand above or below the observer of the scene (a window, a bank): only a
   * keyframe says a height over the observer (see DecorPlacementKeyframe.altitudeM). */
  track?: DecorPlacementKeyframe[]
}

/** The observations of the case, by the id of the event that lists each (see CaseEventJson.id). */
export type CaseObservations = (eventId: string) => Sighting | undefined

/**
 * Another witness of the case, seen in a scene (a decor object of kind "observer"), linked to their own observation by the id of the event that
 * lists it in the case (DecorObject.sighting): their own account says where they were, which way they looked and where they went, and it is what
 * is believed. Cussac: Anne-Marie is the figure at the hedge in François's scene and the witness of her own; the two used to be stated twice,
 * and could tell two stories.
 *
 * Derived when the case is at hand (the editor, a player of the case), and kept in the decor object as "derived", so that the recording played
 * alone, or by a player that never reads the case, still shows them where their account puts them. Their look (a model, a height) stays the
 * decor object's own.
 */
export class WitnessLinks {
  /** Metres a witness may shift between their poses and still be one standing: less than a step, which a pose's rounding gives. */
  private static readonly STANDING_M = 0.5
  /** Degrees their look may turn and still be one look. */
  private static readonly SAME_LOOK_DEG = 1
  /** How quick a body and a head are to follow a look, the width of the bell their moves are smoothed by, milliseconds: the hips turn on a seat in
   * about a second and a half, the head goes with the eyes. ASSUMED. */
  private static readonly BODY_SMOOTHING_MS = 450
  private static readonly HEAD_SMOOTHING_MS = 120
  /** Milliseconds between two places of a smoothed turn. */
  private static readonly TURN_STEP_MS = 100
  /** Degrees to the side that someone looks without turning on their seat. ASSUMED. */
  private static readonly SITTING_STRAIGHT_DEG = 70
  /** Degrees a look takes a body round from the front of its chair: under half a turn, so that it never comes back by the other side. */
  private static readonly MOST_ROUND_DEG = 170
  /** Degrees a head may be off without anyone seeing it. */
  private static readonly SEEN_TURN_DEG = 0.5
  /** Degrees from straight ahead under which a head is not seen to be turned. */
  private static readonly LEVEL_DEG = 5
  /** Metres of height between two witnesses that are said, a floor's tenth: under it they stand on the same ground. */
  private static readonly SAME_LEVEL_M = 0.5

  /**
   * Where the witness of `other` stands in the scene of `sighting`: at each of their own poses, at the instant it is in this scene's time (both
   * start times read as instants, so two accounts of different hours keep their order), in this scene's frame. Undefined when either has no
   * place on the Earth.
   */
  static placementOf(sighting: Sighting, other: Sighting): WitnessPlacement | undefined {
    const shiftMs = WitnessLinks.shiftMs(sighting, other) ?? 0
    const placed = WitnessLinks.looksOf(sighting, other).map(({ gazeAzimuthDeg, gazeElevationDeg, ...at }): DecorPlacementKeyframe => {
      if (gazeAzimuthDeg === undefined) return at
      // Their body faces the way of their pose, their head what they look at.
      const look = WitnessLook.at(other, at.t - shiftMs)
      return { ...at, headingDeg: gazeAzimuthDeg, gazeAzimuthDeg: WitnessLinks.tenth(look?.azimuthDeg ?? gazeAzimuthDeg), gazeElevationDeg: WitnessLinks.tenth(look?.elevationDeg ?? gazeElevationDeg ?? 0) }
    })
    if (placed.length === 0) return undefined
    // A head held straight says nothing.
    if (placed.every(at => Math.abs(at.gazeElevationDeg ?? 0) < WitnessLinks.LEVEL_DEG && WitnessLinks.turn(at.gazeAzimuthDeg, at.headingDeg) < WitnessLinks.LEVEL_DEG))
      for (const at of placed) {
        delete at.gazeAzimuthDeg
        delete at.gazeElevationDeg
      }
    const first = placed[0]
    const standing = placed.every(at => Math.hypot(at.eastM - first.eastM, at.northM - first.northM) < WitnessLinks.STANDING_M
      && WitnessLinks.turn(at.headingDeg, first.headingDeg) < WitnessLinks.SAME_LOOK_DEG && at.altitudeM === undefined && at.gazeAzimuthDeg === undefined)
    const still: WitnessPlacement = { eastM: first.eastM, northM: first.northM, ...(first.headingDeg !== undefined ? { headingDeg: first.headingDeg } : {}) }
    return standing ? still : { ...still, track: placed }
  }

  /** Where the witness of `other` is and looks at each of their own poses, in the scene of `sighting` and on its clock. None when either has no place. */
  private static looksOf(sighting: Sighting, other: Sighting): DecorPlacementKeyframe[] {
    const origin = SightingPositions.originOf(sighting)
    const otherOrigin = SightingPositions.originOf(other)
    if (!origin || !otherOrigin) return []
    // Their instant t is this scene's t + (their start - this start): an account begun 10 s later has its first step at 10 s here.
    const shiftMs = WitnessLinks.shiftMs(sighting, other) ?? 0
    const keyframeTimes = other.observerTrack.allKeyframes.map(keyframe => keyframe.t)
    const times = keyframeTimes.length > 0 ? keyframeTimes : [0]
    const ownElevation = resolveObserverPoseAt(sighting, 0)?.elevationM ?? 0
    const placed: DecorPlacementKeyframe[] = []
    for (const otherT of times) {
      const pose = resolveObserverPoseAt(other, otherT)
      const lat = pose?.lat ?? otherOrigin.lat
      const lng = pose?.lng ?? otherOrigin.lng
      const { eastM, northM } = SaidPositions.toLocal({ lat, lng }, origin)
      const altitudeM = (pose?.elevationM ?? 0) - ownElevation
      placed.push({
        t: Math.max(0, otherT + shiftMs), eastM: WitnessLinks.cm(eastM), northM: WitnessLinks.cm(northM),
        ...(pose?.headingDeg !== undefined ? { gazeAzimuthDeg: pose.headingDeg } : {}),
        ...(pose?.pitchDeg !== undefined ? { gazeElevationDeg: pose.pitchDeg } : {}),
        ...(Math.abs(altitudeM) >= WitnessLinks.SAME_LEVEL_M ? { altitudeM: WitnessLinks.cm(altitudeM) } : {})
      })
    }
    return placed
  }

  /** How long after `sighting` starts `other` does, milliseconds. Undefined when either gives no hour, or no place to read it at. */
  static shiftMs(sighting: Sighting, other: Sighting): number | undefined {
    const [start, otherStart] = [sighting, other].map(each => {
      const origin = SightingPositions.originOf(each)
      return origin && WitnessLinks.startOf(each, origin.lng)
    })
    return start !== undefined && otherStart !== undefined ? otherStart - start : undefined
  }

  /**
   * Puts every witness `sighting` links to where their own observation, given by `observations`, has them, and says so in its provenance. Returns
   * whether anything changed. A link to an observation the case does not give leaves the object as the file has it.
   */
  static apply(sighting: Sighting, observations: CaseObservations): boolean {
    let changed = false
    sighting.decor = sighting.decor.map((object, i) => {
      if (object.kind !== "observer" || !object.sighting) return object
      const other = observations(object.sighting)
      if (object.aboard) {
        // Their seat is the vehicle's to say; what they look at is their account's, the witness's own included.
        const looked = other && WitnessLinks.lookingAboard(sighting, object, other)
        if (!looked) return object
        sighting.provenance.set(`decor.${i}.track`, { basis: "derived", rationale: `from ${WitnessLinks.titleOf(other)}'s own observation (${object.sighting})` })
        if (JSON.stringify(looked) !== JSON.stringify(object.track)) changed = true
        return { ...object, track: looked }
      }
      if (!other || other === sighting) return object
      const looking = WitnessLinks.placementOf(sighting, other)
      if (!looking) return object
      const placement = WitnessLinks.isSeated(object) ? WitnessLinks.seated(looking, WitnessLinks.looksOf(sighting, other), object.headingDeg) : looking
      const placed: DecorObject = { ...object, ...placement }
      if (!placement.track) delete placed.track
      if (placement.headingDeg === undefined) delete placed.headingDeg
      const title = WitnessLinks.titleOf(other)
      for (const key of ["eastM", "northM", "headingDeg", "track"] as const) {
        const path = `decor.${i}.${key}`
        // Their chair's way is the scene's to say, not their account's.
        if (key === "headingDeg" && WitnessLinks.isSeated(object)) continue
        if (placed[key] === undefined) sighting.provenance.clear(path)
        else sighting.provenance.set(path, { basis: "derived", rationale: `from ${title}'s own observation (${object.sighting})` })
      }
      if (JSON.stringify(placed) !== JSON.stringify(object)) changed = true
      return placed
    })
    return changed
  }

  /** Where somebody aboard a vehicle looks all along, in the scene of `sighting` and on its clock: of a track, only the look is read for them. */
  private static lookingAboard(sighting: Sighting, { eastM, northM }: DecorObject, other: Sighting): DecorPlacementKeyframe[] | undefined {
    const shiftMs = WitnessLinks.shiftMs(sighting, other) ?? 0
    const ends = [other.event.durationSeconds ?? 0, ...[other.observerTrack.allKeyframes.at(-1)?.t ?? 0].map(t => t / 1000)]
    const count = Math.ceil(Math.max(...ends) * 1000 / WitnessLinks.TURN_STEP_MS) + 1
    const ways = Array.from({ length: count }, (_, k) => {
      const look = WitnessLook.at(other, k * WitnessLinks.TURN_STEP_MS)
      return look && WitnessLinks.directionOf(look.azimuthDeg, look.elevationDeg)
    })
    if (ways.some(way => !way)) return undefined
    const track = ways.map((_, k): DecorPlacementKeyframe => {
      const [east, north, up] = [0, 1, 2].map(axis => WitnessLinks.smoothed(at => ways[Math.max(0, Math.min(count - 1, Math.round(at / WitnessLinks.TURN_STEP_MS)))]![axis],
        k * WitnessLinks.TURN_STEP_MS, WitnessLinks.HEAD_SMOOTHING_MS))
      return {
        t: k * WitnessLinks.TURN_STEP_MS + shiftMs, eastM, northM,
        gazeAzimuthDeg: WitnessLinks.tenth((Math.atan2(east, north) * 180 / Math.PI + 360) % 360),
        gazeElevationDeg: WitnessLinks.tenth(Math.atan2(up, Math.hypot(east, north)) * 180 / Math.PI)
      }
    }).filter(at => at.t >= 0)
    return WitnessLinks.thinned(track)
  }

  /** The keyframes of a look without those that a straight turn between two others gives to within SEEN_TURN_DEG: it is read many times a frame. */
  private static thinned(track: DecorPlacementKeyframe[]): DecorPlacementKeyframe[] {
    const keep = new Set([0, track.length - 1])
    const spans = [[0, track.length - 1]]
    while (spans.length > 0) {
      const [from, to] = spans.pop()!
      const [a, b] = [track[from], track[to]]
      const turn = WitnessLinks.signedTurn(b.gazeAzimuthDeg! - a.gazeAzimuthDeg!)
      let [worst, farthest] = [0, WitnessLinks.SEEN_TURN_DEG]
      for (let i = from + 1; i < to; i++) {
        const share = (track[i].t - a.t) / (b.t - a.t)
        const off = Math.max(Math.abs(WitnessLinks.signedTurn(track[i].gazeAzimuthDeg! - a.gazeAzimuthDeg! - turn * share)),
          Math.abs(track[i].gazeElevationDeg! - a.gazeElevationDeg! - (b.gazeElevationDeg! - a.gazeElevationDeg!) * share))
        if (off > farthest) [worst, farthest] = [i, off]
      }
      if (!worst) continue
      keep.add(worst)
      spans.push([from, worst], [worst, to])
    }
    return track.filter((_, i) => keep.has(i))
  }

  /** What stays the same between two others says nothing: a long account mostly sits still. */
  private static withoutRepeats(track: DecorPlacementKeyframe[]): DecorPlacementKeyframe[] {
    const same = (a: DecorPlacementKeyframe, b: DecorPlacementKeyframe) => JSON.stringify({ ...a, t: 0 }) === JSON.stringify({ ...b, t: 0 })
    return track.filter((at, i) => i === 0 || i === track.length - 1 || !same(at, track[i - 1]) || !same(at, track[i + 1]))
  }

  /** Whether a witness is drawn sitting on their chair: the models of the catalogue that are say so in their id. */
  static isSeated(object: Pick<DecorObject, "model">): boolean {
    return /(^|-)seated(-|$)/.test(object.model?.id ?? "")
  }

  /**
   * The placement of someone sitting: where they are, their chair facing the way the scene has it (`chairDeg`, else the way they first look), and
   * them turning on it after their look (see FigureGaze). Turning the figure by the look spun the four professors of Lubbock round, chairs and
   * all, in the half second the lights took to pass over them. The head goes with the look; the
   * hips turn only for what it cannot reach, slowly, and go round one side of the chair, never through the back of it.
   */
  private static seated(looking: WitnessPlacement, looks: DecorPlacementKeyframe[], chairDeg: number | undefined): WitnessPlacement {
    const headingDeg = chairDeg ?? looking.headingDeg
    const still: WitnessPlacement = { eastM: looking.eastM, northM: looking.northM, ...(headingDeg !== undefined ? { headingDeg } : {}) }
    const stated = looks.filter(look => look.gazeAzimuthDeg !== undefined)
    if (headingDeg === undefined || stated.length === 0) return still
    // How far the look goes round from the chair, kept going the way it went rather than taken modulo a turn, and what of it the hips must do.
    let turned = 0
    const hips = stated.map(look => {
      turned += WitnessLinks.signedTurn(look.gazeAzimuthDeg! - headingDeg - turned)
      const round = Math.min(WitnessLinks.MOST_ROUND_DEG, Math.abs(turned))
      return { t: look.t, deg: Math.sign(turned) * Math.max(0, round - WitnessLinks.SITTING_STRAIGHT_DEG) }
    })
    const azimuths: { t: number, deg: number }[] = []
    for (const look of stated) {
      const last = azimuths[azimuths.length - 1]?.deg ?? look.gazeAzimuthDeg!
      azimuths.push({ t: look.t, deg: last + WitnessLinks.signedTurn(look.gazeAzimuthDeg! - last) })
    }
    const heights = stated.map(look => ({ t: look.t, deg: look.gazeElevationDeg ?? 0 }))
    const [from, to] = [stated[0].t, stated[stated.length - 1].t]
    const track: DecorPlacementKeyframe[] = []
    for (let k = 0; k <= Math.ceil((to - from) / WitnessLinks.TURN_STEP_MS); k++) {
      const t = Math.min(to, from + k * WitnessLinks.TURN_STEP_MS)
      const [east, north, up] = [0, 1, 2].map(axis => WitnessLinks.smoothed(at => WitnessLinks.directionOf(
        WitnessLinks.valueAt(azimuths, at), WitnessLinks.valueAt(heights, at))[axis], t, WitnessLinks.HEAD_SMOOTHING_MS))
      const body = WitnessLinks.smoothed(at => WitnessLinks.valueAt(hips, at), t, WitnessLinks.BODY_SMOOTHING_MS)
      track.push({
        t, ...WitnessLinks.placeAt(looks, t), headingDeg,
        gazeAzimuthDeg: WitnessLinks.tenth((Math.atan2(east, north) * 180 / Math.PI + 360) % 360),
        gazeElevationDeg: WitnessLinks.tenth(Math.atan2(up, Math.hypot(east, north)) * 180 / Math.PI),
        bodyAzimuthDeg: WitnessLinks.tenth((headingDeg + body + 360) % 360)
      })
    }
    return { ...still, track: WitnessLinks.withoutRepeats(track) }
  }

  /** The last place stated at or before `t`: who sits does not slide from one to the next. */
  private static placeAt(looks: DecorPlacementKeyframe[], t: number): Pick<DecorPlacementKeyframe, "eastM" | "northM" | "altitudeM"> {
    const { eastM, northM, altitudeM } = looks.filter(look => look.t <= t).pop() ?? looks[0]
    return { eastM, northM, ...(altitudeM !== undefined ? { altitudeM } : {}) }
  }

  /** `valueAt` averaged round `t` with a bell of `widthMs`. */
  private static smoothed(valueAt: (t: number) => number, t: number, widthMs: number): number {
    let sum = 0
    let weight = 0
    for (let k = -12; k <= 12; k++) {
      const bell = Math.exp(-0.5 * (k / 4) ** 2)
      sum += bell * valueAt(t + k / 4 * widthMs)
      weight += bell
    }
    return sum / weight
  }

  /** The way a look goes, east, north and up: averaged as such, a look that passes overhead goes straight over, where its azimuth would jump. */
  private static directionOf(azimuthDeg: number, elevationDeg: number): [number, number, number] {
    const [azimuth, elevation] = [azimuthDeg * Math.PI / 180, elevationDeg * Math.PI / 180]
    return [Math.sin(azimuth) * Math.cos(elevation), Math.cos(azimuth) * Math.cos(elevation), Math.sin(elevation)]
  }

  /** The value at `t` of a line through `points`, held before the first and after the last. */
  private static valueAt(points: { t: number, deg: number }[], t: number): number {
    const after = points.findIndex(point => point.t >= t)
    if (after === 0) return points[0].deg
    if (after < 0) return points[points.length - 1].deg
    const [a, b] = [points[after - 1], points[after]]
    return a.deg + (b.deg - a.deg) * (t - a.t) / (b.t - a.t)
  }

  private static signedTurn(deg: number): number {
    return ((deg % 360) + 540) % 360 - 180
  }

  private static tenth(value: number): number {
    return Math.round(value * 10) / 10
  }

  private static startOf(sighting: Sighting, lng: number): number | undefined {
    const time = sighting.event.time
    return time ? sightingTimeToDate(time, lng, sighting.event.utcOffsetHours)?.getTime() : undefined
  }

  private static titleOf(sighting: Sighting): string {
    const title = sighting.observer?.title
    return typeof title === "string" ? title : sighting.observer?.id ?? "the witness"
  }

  private static turn(a: number | undefined, b: number | undefined): number {
    if (a === undefined || b === undefined) return a === b ? 0 : 180
    return Math.abs(((a - b) % 360 + 540) % 360 - 180)
  }

  private static cm(metres: number): number {
    return Math.round(metres * 100) / 100
  }
}
