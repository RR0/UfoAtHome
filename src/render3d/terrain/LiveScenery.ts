import type { DecorObject } from "../../engine/model/Decor.js"
import type { Sighting } from "../../engine/model/Sighting.js"
import type { DecorSurvey } from "../../engine/model/Snapshots.js"
import { RecordingActors } from "../../engine/events/RecordingActors.js"
import type { Surroundings, SurroundingsProvider } from "./SurroundingsProvider.js"
import { SurroundingsCorridor } from "./SurroundingsCorridor.js"
import { SurveyedDecor, type SurveyedKind } from "./SurveyedDecor.js"

/** How the survey a recording names is found for its place: by the registry of surveys, loaded only for a recording that asks one. */
export type LiveSurveyLoader = (source: string, lat: number, lng: number) => Promise<SurroundingsProvider | undefined>

/** An id a recording names that nothing of it has: where (as RecordingIssue.path writes it), and which. */
export interface MissingDecor {
  path: string
  id: string
}

/** What asking a recording's scenery of its survey gave. */
export interface LiveSceneryResult {
  /** The objects the survey gave, added to the recording's decor. */
  planted: number
  /** The ids the recording names (an event's subject, a vehicle) that nothing of it has any more, and where it names them. */
  missing: MissingDecor[]
  /** What the survey is called ("IGN LiDAR HD + BD TOPO"), once it was found. */
  sourceName?: string
  /** The survey could not be asked: nothing was added. */
  failed?: boolean
  /** What the survey said would come late (the furniture of the streets), added once it comes. */
  late?: Promise<number>
}

/**
 * The scenery of a recording that asks its survey for it at every play (see Snapshots.decor, DecorSurvey), rather than holding the objects
 * the survey gave: asked again round the witness's path as the recording is loaded, and put in its decor after what the recording states.
 * An object the author changed is held by the recording, and stands in for the survey's of the same id (see SurveyedDecor's ids, which
 * follow what an object is and where it stands).
 *
 * WHY: a light file that gains what the survey gains is its author's choice, and so is its risk. A survey that no longer gives an object
 * the recording names leaves that name unresolved: it is said (see missing), never silently given to another object.
 *
 * Also what the editor saves of such a recording: the surveyed objects it holds as the survey gave them are left out (see unchanged).
 */
export class LiveScenery {
  /**
   * The surveyed objects as the survey gave them, by id, as JSON: what tells an object the author changed. Not by recording: an undo or an
   * edit of the recording's text makes another Sighting of the same recording, and an id says what an object is and where (see SurveyedDecor).
   */
  private static readonly given = new Map<string, string>()

  /** The survey a recording asks its scenery of at every play, if it does. */
  static surveyOf(sighting: Sighting): DecorSurvey | undefined {
    const decor = sighting.snapshots?.decor
    return decor?.live === true && decor.survey ? decor.survey : undefined
  }

  /** Where the decor of a recording is measured from: where its witness sets off, else its first place. */
  static centreOf(sighting: Sighting): { lat: number, lng: number } | undefined {
    // As the editor measured it from when it surveyed the place (see SightingEditorElement.plantingCentre).
    const pose = sighting.observerTrack.getInterpolatedPoseAt(0)
    const place = sighting.event.place?.[0]
    const lat = pose?.lat ?? place?.lat
    const lng = pose?.lng ?? place?.lng
    return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : undefined
  }

  /**
   * Asks the survey `sighting` names for its scenery and puts what it gives in its decor, after what the recording holds: of each kind
   * nothing where the recording states some of its own (as the editor's survey did), and nothing of an id the recording holds already.
   * `kindName` names the objects the survey does not ("Tree 12").
   */
  static async plant(sighting: Sighting, load: LiveSurveyLoader, kindName: (kind: SurveyedKind) => string): Promise<LiveSceneryResult> {
    const survey = LiveScenery.surveyOf(sighting)
    const centre = LiveScenery.centreOf(sighting)
    if (!survey || !centre) return { planted: 0, missing: [] }
    let provider: SurroundingsProvider | undefined
    let found: Surroundings
    const path = sighting.observerTrack.allKeyframes
      .map(keyframe => ({ lat: keyframe.pose.lat, lng: keyframe.pose.lng }))
      .filter((point): point is { lat: number, lng: number } => typeof point.lat === "number" && typeof point.lng === "number")
    const stops = SurroundingsCorridor.stops([centre, ...path], survey.radiusM)
    try {
      provider = await load(survey.source, centre.lat, centre.lng)
      if (!provider) return { planted: 0, missing: LiveScenery.missing(sighting), failed: true }
      found = stops.length > 1 ? await SurroundingsCorridor.fetch(provider, stops, survey.radiusM) : await provider.getSurroundings(centre, survey.radiusM)
    } catch {
      return { planted: 0, missing: LiveScenery.missing(sighting), failed: true, ...(provider ? { sourceName: provider.name } : {}) }
    }
    const planted = LiveScenery.add(sighting, provider, found, kindName)
    const asked = found.incomplete ? (stops.length > 1 ? SurroundingsCorridor.later(provider, stops, survey.radiusM) : provider.later?.(centre, survey.radiusM)) : undefined
    const late = asked?.then(more => LiveScenery.add(sighting, provider!, { trees: [], buildings: [], bridges: [], lines: [], ...more }, kindName), () => 0)
    return { planted, missing: LiveScenery.missing(sighting), sourceName: provider.name, ...(late ? { late } : {}) }
  }

  /** What `found` gives that the recording has not, added to its decor and remembered as the survey gave it. */
  private static add(sighting: Sighting, provider: SurroundingsProvider, found: Surroundings, kindName: (kind: SurveyedKind) => string): number {
    const decor = sighting.decor
    const kept = decor.filter(object => !SurveyedDecor.replaceable(object))
    const held = new Set(decor.map(object => object.id))
    const { planted } = SurveyedDecor.of(provider.id, found, { kept, removed: sighting.decorRemovals, kindName })
    const fresh = planted.filter(object => !held.has(object.id))
    if (fresh.length === 0) return 0
    sighting.decor = [...decor, ...fresh]
    LiveScenery.remember(fresh)
    return fresh.length
  }

  /** Remembers `objects` as the survey gave them, those not remembered already: changed later, they are the author's. */
  static remember(objects: readonly DecorObject[]): void {
    for (const object of objects) if (SurveyedDecor.replaceable(object) && !LiveScenery.given.has(object.id)) LiveScenery.given.set(object.id, JSON.stringify(object))
  }

  /** The surveyed objects of `sighting` still as the survey gave them: what a recording asking its scenery live does not hold. */
  static unchanged(sighting: Sighting): Set<string> {
    const ids = new Set<string>()
    for (const object of sighting.decor) if (SurveyedDecor.replaceable(object) && LiveScenery.given.get(object.id) === JSON.stringify(object)) ids.add(object.id)
    return ids
  }

  /** Takes out of a recording (as its JSON) the decor objects of `ids`, as a recording asking its scenery live is saved. */
  static strip(json: Record<string, unknown>, ids: ReadonlySet<string>): void {
    if (!Array.isArray(json.decor) || ids.size === 0) return
    const own = json.decor.filter(object => !ids.has((object as { id?: string }).id ?? ""))
    if (own.length > 0) json.decor = own
    else delete json.decor
  }

  /** The ids the recording names that nothing of it has: the subject of an event, the vehicle a drive takes. */
  static missing(sighting: Sighting): MissingDecor[] {
    const ids = RecordingActors.ids(sighting)
    const missing: MissingDecor[] = RecordingActors.issues(sighting)
      .filter(issue => issue.kind === "unknown-who" && issue.id !== "")
      .map(issue => ({ path: issue.path, id: issue.id }))
    ;(sighting.events ?? []).forEach((event, index) => {
      const vehicle = (event.params as { vehicle?: unknown } | undefined)?.vehicle
      if (typeof vehicle === "string" && !ids.has(vehicle)) missing.push({ path: `events.${index}.params.vehicle`, id: vehicle })
    })
    return missing
  }
}
