import type { Assessment, Assessor } from "../../engine/assessment/Assessor.js"
import type { Sighting } from "../../engine/model/Sighting.js"
import { computeBodyPosition, sightingTimeToDate } from "../../engine/astronomy/CelestialPositions.js"
import { NearestApproach } from "../../engine/shape/NearestApproach.js"
import { ReportedBeings } from "../../engine/interpretation/ReportedBeings.js"
import { CoverageAssessor } from "./CoverageAssessor.js"

/** How far the Sun may be below the horizon and the sighting still count as made by daylight.
 * Civil twilight: the Sun is down, and there is still enough light to see a shape as a shape rather
 * than as a glow — which is exactly the distinction Hynek's last two classes turn on. */
const DAYLIGHT_SUN_ALTITUDE_DEG = -6

/** Hynek's own line between a close encounter and a distant sighting: about 500 feet. Under it a
 * observer sees a thing rather than a light, and optical misperception stops being the question. */
const CLOSE_ENCOUNTER_M = 150

/**
 * Classifies a recording the way J. Allen Hynek's own scheme does — as far as a recording can be
 * classified at all, which today is five of his six classes.
 *
 * The six, in the order they outrank each other: CE3 with entities, CE2 with a physical trace, CE1
 * close enough for detail, RV radar-visual, DD a daylight disc, NL a nocturnal light.
 *
 * All but radar-visual are decided here. It reads the DATA, and for that one the data has nowhere to
 * say it: no instrument in the registry is a radar.
 *
 * A physical trace counts as soon as one is reported (see PhysicalTrace), explained since or not:
 * Hynek classifies reports, where Poher and Ballester-Guasp rate what remains of them.
 *
 * An earlier version read four of them off the recording's TAGS, which was wrong twice over: a tag is a
 * non-authoritative note that helps somebody search, never an assertion the file makes, and taking
 * one as a classification's ground would have this scheme conclude from a comment. So radar comes
 * back marked unsupported — a statement about the format, and one worth making, rather than a
 * silent absence.
 */
export class HynekAssessor implements Assessor {

  /** What it can decide turns on when and where the sighting happened, so a reader is sent to the
   * moment rather than to the observer — see Assessor.about. */
  readonly about = "temporal"

  async assess(sighting: Sighting): Promise<Assessment> {
    const daylight = HynekAssessor.daylight(sighting)
    // Beings the observer reported — the account's own statement that there were any, which is
    // exactly what this tier turns on. A decor "observer" is a companion who was there and does not
    // count: same silhouette, opposite claim (see DecorKind's "entity").
    const entities = ReportedBeings.paths(sighting)
    const traces = (sighting.account?.physicalTraces ?? []).map((_, index) => `account.physicalTraces.${index}`)
    const approach = NearestApproach.of(sighting)
    const close = approach !== undefined && approach.m <= CLOSE_ENCOUNTER_M
    return {
      verdict: entities.length > 0
        ? "ce3"
        : traces.length > 0
          ? "ce2"
          : close
            ? "ce1"
            : daylight === undefined ? undefined : daylight ? "dd" : "nl",
      criteria: [
        {
          id: "entities",
          // Stated: a being placed in the scene is the recording asserting one was seen.
          basis: entities.length > 0 ? "stated" : undefined,
          paths: entities
        },
        {
          id: "traces",
          basis: traces.length > 0 ? CoverageAssessor.basisAt(traces[0], sighting) ?? "stated" : undefined,
          paths: traces
        },
        {
          id: "proximity",
          // Never stated: no observer measured a distance. It comes out of their own walk against the
          // object's growing apparent size (derived, see ShapeDistance), or else out of where the
          // interpretation stands its bodies (assumed): see NearestApproach.
          basis: approach?.basis,
          paths: approach?.paths ?? []
        },
        // Marked unsupported and not merely unanswered: an author cannot fill it in, because there is
        // nowhere in the format to put it. See the class comment.
        { id: "radar", paths: [], unsupported: true },
        {
          id: "daylight",
          // Worked out, never stated: nobody writes "it was daylight" into a recording. The Sun's
          // altitude comes from the moment and the place the file already carries, through the
          // same astronomy the sky is drawn from — so the class agrees with the render.
          basis: daylight === undefined ? undefined : "derived",
          paths: daylight === undefined ? [] : ["time", "place"]
        }
      ]
    }
  }

  /** Whether the Sun stood high enough for a shape to be seen as a shape, or undefined when the
   * recording does not say when or where — see DAYLIGHT_SUN_ALTITUDE_DEG. */
  private static daylight(sighting: Sighting): boolean | undefined {
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    if (!place || !time) {
      return undefined
    }
    const date = sightingTimeToDate(time, place.lng, sighting.event.utcOffsetHours)
    if (!date) {
      return undefined
    }
    return computeBodyPosition("Sun", date, { lat: place.lat, lng: place.lng, elevationM: 0 })
      .altitudeDeg > DAYLIGHT_SUN_ALTITUDE_DEG
  }
}
