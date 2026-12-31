import type { AgentRef, InterpretationEventJson, InterpretationJson } from "../interpretation/Interpretation.js"
import type { SightingRecordingJson } from "./sightingJson.js"
import type { SkyEventsJson } from "../model/SkyEvents.js"
import type { InterviewMedium } from "./interviewJson.js"
import { Provenance } from "./Provenance.js"
import { BodyPlaces } from "../interpretation/BodyPlaces.js"
import type { UncertainConditionsJson } from "../scenario/UncertainConditions.js"
import { FormatVersion } from "./FormatVersion.js"
import type { SaidText } from "../model/SaidText.js"
import type { CaseElementJson, HvsJson } from "../assessment/hvs/HvsJson.js"
import { InterpretationKinds } from "../../modules/interpretations/InterpretationKind.js"
import { InterpretationRegistry } from "../../modules/interpretations/interpretationSources.js"

/**
 * A case, as RR0 writes it: the `case.json` of a dossier.
 *
 * Only what UFO@home reads is declared. A case holds far more (its classification, its place, an
 * image, sources) and is RR0's to define; those fields pass through here unread. What matters here
 * is its EVENTS: a case is a chronology — the sightings, then the analyses, the articles and films,
 * the confessions — and the accounts a reconstruction replays are its events of type `sighting`,
 * each pointing at one observer's recording.
 */
export interface CaseJson {
  /** The schema this file was written against, for an editor to check it with: https://ufoathome.org/schema/1/case.schema.json. Not read. */
  $schema?: string
  /** The version of the format this file is written in (see FormatVersion): 1 when left out, as RR0 writes it. A file of a newer version is refused, not misread. */
  version?: 1
  /** The case's identifier. On rr0.org it is the dossier's directory name and may be left out; a
   * case file standing alone states it. No recording carries it: a case names its accounts, a
   * account does not name its case (see Sighting.id). */
  id?: string
  title?: string
  /** What a link to this case says of it where it is shared as a card (see the Player's share card): a sentence or
   * two, translatable. Absent, the card says the date and what can be replayed, which is all a case file states. */
  summary?: SaidText
  /** A picture standing for the case where it is only linked to — see SightingEvent.image. */
  image?: string
  /** When it happened, as RR0 writes a time ("1948-07-24 02:45", "1954"). */
  time?: string
  events?: CaseEventJson[]
  /** The dates and places the case leaves open, each candidate with what supports it: what its readings are played over to say how their
   * verdicts depend on them (see UncertainConditionsJson, ScenarioSweep). Absent, every account is played where and when it says. */
  conditions?: UncertainConditionsJson
  /** What its accounts say happened, each to be explained or not by a hypothesis: drawn up before any is weighed (see CaseElementJson). */
  elements?: CaseElementJson[]
  /** Whether the list of elements is frozen: once hypotheses are weighed against it, it is no longer to be cut to fit them. */
  elementsSealed?: boolean
  /** Its hypotheses weighed by Stéphane Baron's HVS protocol, and the rating of its file (see HvsJson). */
  hvs?: HvsJson
}

/** One event of a case. A `sighting` points at a observer's recording by `url`; an
 * `interpretation` names the recording it interprets by its `id` (see InterpretationEventJson). */
export interface CaseEventJson {
  type?: "event"
  /**
   * What kind of event it is. A case may have kinds of its own: those UFO@home reads are `sighting` (an observer's account, or a reading of
   * one), and `interview` (see CaseFile.INTERVIEW_EVENT).
   *
   * @suggest sighting, interview, interpretation, article, image, book
   */
  eventType: string
  /**
   * What a reading names an account by (`interpretationOf`), local to the case: it has to be unique among the case's events
   * and nowhere else, so that a reference can be read in the file that writes it. Only an event that is referred to needs one.
   * A reference that no event of the case bears is read as the `id` of a recording the case lists (the older form).
   */
  id?: string
  url?: string
  time?: string
  /** Where it happened, as RR0 names a place. */
  place?: string
  /** Who did it: who held an interview, who made a reading. */
  by?: AgentRef[]
  /** An interview's: what it was held through (see InterviewMedium). */
  medium?: InterviewMedium
  title?: unknown
  /** An interpretation's, in the older form: the `id` of the recording it interprets. */
  sighting?: string
  /** An interpretation's: the `id`, or the ids, of the sightings this one is a reading of. Set on an
   * event of type `sighting` whose recording is a reading and not an observer's account. */
  interpretationOf?: string | string[]
  /** An interview's: the `id`, or the ids, of the sighting events of the witnesses it was held with (see CaseFile.INTERVIEW_EVENT). */
  interviewOf?: string | string[]
  /**
   * An interview's: the `id`, or the ids, of the reconstructions (a sighting or a reading of one) shown to the witness during it, to hear
   * what they make of it. Showing one is not a mark on it but an interview of its own: what the witness says of it, free remarks as much as
   * corrections, is kept as any interview is, apart from what they said before seeing it, which a picture shown can no longer leave alone.
   * What was shown has to be frozen (`sealed`): an edit after it would make the witness's feedback about something they never saw.
   */
  shows?: string | string[]
  /**
   * Whether what this event lists is frozen: once someone has worked ON a reconstruction — an interview held to hear what the witness makes
   * of it, a hypothesis set against it — a later edit would quietly invalidate that work, so the author freezes the event and clones it to
   * carry on. Nothing freezes itself: a reconstruction is edited for as long as it is being built, and versions nobody asked for are noise.
   *
   * It is `sealed` and not `frozen` in the file because a recording's `frozen` was the data copied from third parties, now `snapshots`
   * (see Snapshots): that one copies data and leaves the original alone, this one stops the original from changing.
   */
  sealed?: boolean
  /** What an event says of itself where its title is not enough: an interview's, what it established. Translatable. */
  summary?: SaidText
}

/**
 * A reading as its own recording gives it to the account it is laid over: its interpretation and, beside it, the events of the sky its recording
 * states (a launch, a re-entry): facts of that evening the reading brings, shown while it is.
 */
export interface LinkedReading extends InterpretationJson {
  skyEvents?: SkyEventsJson
  /**
   * The instant its recording starts at, UTC, in ms, when it brings events of the sky: they run on its clock, which may not be the account's (a
   * reading that supposes another hour), and are lit by the Sun of that hour.
   */
  startsAtMs?: number
}

/** Reading a case file for what UFO@home replays of it. */
export class CaseFile {

  static readonly SIGHTING_EVENT = "sighting"
  static readonly INTERPRETATION_EVENT = "interpretation"
  /**
   * An interview about the case, held with the witness of one of its sightings: the first event of a case that is neither a
   * sighting nor a reading of one. It points at the sighting by `interviewOf`, as a reading does by `interpretationOf`, and says
   * what it established in its `summary`. UFO@home replays nothing of it: a recording is only a sighting's.
   */
  static readonly INTERVIEW_EVENT = "interview"

  /** Throws a FormatVersionError unless `json`, a case, is in a version this engine reads (see FormatVersion). */
  static check(json: CaseJson): CaseJson {
    return FormatVersion.check(json, "case")
  }

  /**
   * Whether a fetched JSON is a case rather than one observer's recording: an object with events,
   * and no timeline (which every recording has, and a case never does).
   */
  static isCase(json: unknown): json is CaseJson {
    return typeof json === "object" && json !== null && !Array.isArray(json)
      && Array.isArray((json as CaseJson).events) && !("timeline" in json)
  }

  /**
   * The addresses of the recordings a case holds, in the order its events list them, read relative
   * to the case file's own address: a case lists the recordings beside it, so "observer-chiles.json"
   * means the file next to it wherever the case is served from. An absolute address is untouched.
   */
  static sightingUrls(json: CaseJson, caseUrl: string): string[] {
    return (json.events ?? [])
      // An event that is a reading of a sighting has a recording too, which is not an observer's.
      .filter(event => event.eventType === CaseFile.SIGHTING_EVENT && !event.interpretationOf && typeof event.url === "string" && event.url !== "")
      .map(event => new URL(event.url!, caseUrl).href)
  }

  /**
   * The ids one recording of a case goes by: its event's own `id` in the case, and the `id` its recording states (the older
   * form of a reference). Whichever is absent is left out.
   *
   * @param recordingUrl The address the recording was read from, resolved, to tell which event lists it.
   */
  static accountIds(json: CaseJson, caseUrl: string, recordingUrl: string | undefined, recordingId: string | undefined): string[] {
    const ids = (json.events ?? [])
      .filter(event => event.eventType === CaseFile.SIGHTING_EVENT && event.id !== undefined && typeof event.url === "string"
        && recordingUrl !== undefined && new URL(event.url, caseUrl).href === recordingUrl)
      .map(event => event.id!)
    if (recordingId !== undefined) ids.push(recordingId)
    return ids
  }

  /** Match the sole author against the account witness, preferring identifiers over names. */
  static isWitness(observer: SightingRecordingJson["observer"], by: AgentRef[] = [], nameOf: (agent: AgentRef) => string): boolean {
    return by.length === 1 && !!observer && by.every(agent => {
      if ("org" in agent) return false
      const id = "people" in agent ? agent.people : agent.id
      if (id && observer.id) return id === observer.id
      const name = nameOf(agent).trim()
      return !!name && name === nameOf(observer).trim()
    })
  }

  /** The interpretations of one recording, in the order the case lists them: its events of type
   * `sighting` that name it in `interpretationOf` (by any of its ids, see accountIds), and (the older form) its events of type
   * `interpretation` naming it in `sighting`. A recording with no id is named by none. */
  static interpretationEvents(json: CaseJson, sightingIds: string | string[] | undefined): InterpretationEventJson[] {
    const ids = [sightingIds].flat().filter((id): id is string => !!id)
    if (ids.length === 0) return []
    return (json.events ?? [])
      .filter(event => {
        if (event.eventType === CaseFile.INTERPRETATION_EVENT) return event.sighting !== undefined && ids.includes(event.sighting)
        if (event.eventType !== CaseFile.SIGHTING_EVENT || event.interpretationOf === undefined) return false
        return [event.interpretationOf].flat().some(id => ids.includes(id))
      })
      .map(event => event as unknown as InterpretationEventJson)
  }

  /**
   * What a case says wrongly about its own references: the ids more than one event bears, the `interpretationOf`, `interviewOf` and
   * `shows` that name nothing (neither an event's `id` nor, among `recordingIds`, those of the recordings read so far, a recording's), and
   * the reconstructions an interview `shows` that are not frozen, about which the witness's feedback can no longer be trusted to be.
   */
  static problems(json: CaseJson, recordingIds: string[]): { duplicateIds: string[], unresolved: { reading: string, reference: string }[], unsealedShown: { interview: string, reference: string }[] } {
    const events = json.events ?? []
    const seen = new Set<string>()
    const duplicateIds = new Set<string>()
    for (const event of events) {
      if (event.id === undefined) continue
      if (seen.has(event.id)) duplicateIds.add(event.id)
      seen.add(event.id)
    }
    const unresolved: { reading: string, reference: string }[] = []
    for (const event of events) {
      const references = event.eventType === CaseFile.SIGHTING_EVENT ? [event.interpretationOf]
        : event.eventType === CaseFile.INTERVIEW_EVENT ? [event.interviewOf, event.shows] : []
      for (const reference of references.flat()) {
        if (reference === undefined) continue
        if (!seen.has(reference) && !recordingIds.includes(reference)) unresolved.push({ reading: event.url ?? event.id ?? "", reference })
      }
    }
    const unsealedShown: { interview: string, reference: string }[] = []
    for (const event of events) {
      if (event.eventType !== CaseFile.INTERVIEW_EVENT) continue
      for (const reference of [event.shows].flat()) {
        const shown = reference === undefined ? undefined : events.find(other => other.id === reference)
        if (shown && shown.sealed !== true) unsealedShown.push({ interview: event.id ?? event.url ?? "", reference: reference! })
      }
    }
    return { duplicateIds: [...duplicateIds], unresolved, unsealedShown }
  }

  /**
   * What an interpretation claims. Its event's title is what the case calls it.
   *
   * Newer form: the recording at the event's `url`, read relative to the case file's own address as
   * a sighting's is, whose `interpretation` holds the bodies. Older form: the bodies stated in the
   * event itself, or in a file at `url` that holds them directly.
   */
  static async interpretationOf(event: InterpretationEventJson, caseUrl: string, fetchJson: (url: string) => Promise<unknown>): Promise<LinkedReading> {
    // Any value may be written with its provenance beside it, as in a recording (see Provenance);
    // what the scene reads is the bare value.
    if (event.bodies) {
      const { recording, provenance } = Provenance.strip({ title: event.title, bodies: event.bodies ?? [], smoke: event.smoke, findings: event.findings as InterpretationJson["findings"], ...InterpretationKinds.computedPart(event as unknown as InterpretationJson, InterpretationRegistry.kinds()) })
      const reading = CaseFile.withModelsFrom(recording, caseUrl)
      BodyPlaces.know(reading.bodies, recording.bodies, provenance)
      return reading
    }
    if (!event.url) return { title: event.title, bodies: [] }
    const fileUrl = new URL(event.url, caseUrl).href
    const file = await fetchJson(fileUrl) as InterpretationJson & { interpretation?: InterpretationJson }
    // A recording keeps its bodies in its own `interpretation`; an older file is the interpretation.
    // Bare before it is read: the interpretation itself may be written with its provenance (said(...)), its bodies then under `value`.
    const { recording: written, provenance } = Provenance.strip("timeline" in file && file.interpretation ? file.interpretation : file)
    let stated: InterpretationJson = written
    // A linked reading can animate bodies through events as well as keyframes. Resolve these
    // in the reading's own scene before overlaying the bodies on the account.
    if ("timeline" in file && file.interpretation && Array.isArray(file.events) && file.events.length) {
      const { fromSightingJson } = await import("./sightingJson.js")
      stated = fromSightingJson(file as unknown as SightingRecordingJson).interpretation ?? stated
    }
    const reading = CaseFile.withModelsFrom({ title: event.title ?? stated.title, bodies: stated.bodies ?? [], smoke: stated.smoke, findings: stated.findings, ...InterpretationKinds.computedPart(stated, InterpretationRegistry.kinds()) }, fileUrl)
    BodyPlaces.know(reading.bodies, written.bodies ?? [], provenance)
    if (!("timeline" in file) || !(file as { skyEvents?: unknown }).skyEvents) return reading
    const { fromSightingJson } = await import("./sightingJson.js")
    const { sightingTimeToDate } = await import("../astronomy/CelestialPositions.js")
    const { skyEvents, event: recorded } = fromSightingJson(file as unknown as SightingRecordingJson)
    const lng = recorded.place?.[0]?.lng
    const startsAtMs = recorded.time && lng !== undefined ? sightingTimeToDate(recorded.time, lng, recorded.utcOffsetHours)?.getTime() : undefined
    return { ...reading, skyEvents, ...(startsAtMs === undefined ? {} : { startsAtMs }) }
  }

  /** An interpretation with its bodies' model addresses made absolute against the file that states
   * them: the case, or the interpretation's own file. The scene resolves the rest against the
   * recording's address, which is not where these were written. */
  private static withModelsFrom(interpretation: InterpretationJson, fileUrl: string): InterpretationJson {
    return {
      ...interpretation,
      bodies: interpretation.bodies.map(body => body.model?.url
        ? { ...body, model: { ...body.model, url: new URL(body.model.url, fileUrl).href } }
        : body)
    }
  }
}
