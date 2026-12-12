import type { Sighting } from "./Sighting.js"
import { resolveObserverPoseAt } from "./Sighting.js"
import type { DecorObject, DecorPlacementKeyframe } from "./Decor.js"
import { SightingPositions } from "../persistence/SightingPositions.js"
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
  /** Metres of height between two witnesses that are said, a floor's tenth: under it they stand on the same ground. */
  private static readonly SAME_LEVEL_M = 0.5

  /**
   * Where the witness of `other` stands in the scene of `sighting`: at each of their own poses, at the instant it is in this scene's time (both
   * start times read as instants, so two accounts of different hours keep their order), in this scene's frame. Undefined when either has no
   * place on the Earth.
   */
  static placementOf(sighting: Sighting, other: Sighting): WitnessPlacement | undefined {
    const origin = SightingPositions.originOf(sighting)
    const otherOrigin = SightingPositions.originOf(other)
    if (!origin || !otherOrigin) return undefined
    // Their instant t is this scene's t + (their start - this start): an account begun 10 s later has its first step at 10 s here.
    const ownStart = WitnessLinks.startOf(sighting, origin.lng)
    const otherStart = WitnessLinks.startOf(other, otherOrigin.lng)
    const shiftMs = ownStart !== undefined && otherStart !== undefined ? otherStart - ownStart : 0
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
        ...(pose?.headingDeg !== undefined ? { headingDeg: pose.headingDeg } : {}),
        ...(Math.abs(altitudeM) >= WitnessLinks.SAME_LEVEL_M ? { altitudeM: WitnessLinks.cm(altitudeM) } : {})
      })
    }
    const first = placed[0]
    const standing = placed.every(at => Math.hypot(at.eastM - first.eastM, at.northM - first.northM) < WitnessLinks.STANDING_M
      && WitnessLinks.turn(at.headingDeg, first.headingDeg) < WitnessLinks.SAME_LOOK_DEG && at.altitudeM === undefined)
    const still: WitnessPlacement = { eastM: first.eastM, northM: first.northM, ...(first.headingDeg !== undefined ? { headingDeg: first.headingDeg } : {}) }
    return standing ? still : { ...still, track: placed }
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
      if (!other || other === sighting) return object
      const placement = WitnessLinks.placementOf(sighting, other)
      if (!placement) return object
      const placed: DecorObject = { ...object, ...placement }
      if (!placement.track) delete placed.track
      if (placement.headingDeg === undefined) delete placed.headingDeg
      const title = WitnessLinks.titleOf(other)
      for (const key of ["eastM", "northM", "headingDeg", "track"] as const) {
        const path = `decor.${i}.${key}`
        if (placed[key] === undefined) sighting.provenance.clear(path)
        else sighting.provenance.set(path, { basis: "derived", rationale: `from ${title}'s own observation (${object.sighting})` })
      }
      if (JSON.stringify(placed) !== JSON.stringify(object)) changed = true
      return placed
    })
    return changed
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
