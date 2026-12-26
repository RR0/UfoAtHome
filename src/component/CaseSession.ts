import type { SealRecipient } from "../engine/questionnaire/QuestionnaireSeal.js"
import { FormatVersion } from "../engine/persistence/FormatVersion.js"
import { Provenance } from "../engine/persistence/Provenance.js"
import type { CaseEventJson, CaseJson } from "../engine/persistence/caseJson.js"
import { CaseFile } from "../engine/persistence/caseJson.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import type { AgentRef } from "../engine/interpretation/Interpretation.js"
import type { SaidText } from "../engine/model/SaidText.js"
import type { QuestionnaireTemplate } from "../engine/questionnaire/QuestionnaireTemplate.js"
import { QuestionnaireTemplates } from "../engine/questionnaire/QuestionnaireTemplate.js"
import type { InterviewJson, InterviewMedium } from "../engine/persistence/interviewJson.js"
import { InterviewAttachments } from "../engine/persistence/InterviewAttachments.js"
import { fromSightingJson } from "../engine/persistence/sightingJson.js"
import { sightingDurationMs } from "../engine/model/Sighting.js"

/** One recording a case lists: an observer's account, or a reading of one. */
export interface CaseTrack {
  /** The event of the case that lists it — the one place its title, its date and its author live. */
  event: CaseEventJson & { by?: AgentRef[] }
  /** Where the recording is, absolute. */
  url: string
  kind: "observer" | "reading"
  /** The recording as loaded or as edited since, once it has been fetched. */
  recording?: SightingRecordingJson
  /** The recording as it was when loaded, to tell what was changed. Absent for one added here. */
  loaded?: string
  /**
   * Whether the recording is not yet where the case lists it, so that it is written with the case even unchanged: one the case was made around
   * (blank, picked from the disk, or opened alone at an address) until the case and it are first exported together.
   */
  aside?: boolean
}

/**
 * A case being edited: the recordings it lists, the ones fetched so far and what was changed in them.
 *
 * The case is what the editor opens when it is given a `case.json`, since a reading of a sighting is
 * another observation (see InterpretationEventJson) and the case is where they are all listed. Each
 * track is a recording the editor edits as any other; this keeps them between visits, adds a reading
 * (a recording of its own, with the place, the time and the pose of the account it reads), deletes
 * one, and says what has to be written back.
 */
export class CaseSession {
  readonly tracks: CaseTrack[]
  /** Whether the case itself was changed since it was opened or exported: a recording added or deleted, a field edited. */
  private caseChanged = false
  /**
   * The transcripts of interviews the author edited or loaded, as the text of their file, by the event that lists them. `loaded` is the text last
   * written by an export: a transcript is written once it differs from it, as a recording is once it differs from what was loaded.
   */
  private readonly transcripts = new Map<CaseEventJson, { text: string, loaded?: string }>()

  constructor(public json: CaseJson, readonly url: string) {
    this.tracks = (json.events ?? [])
      .filter(event => event.eventType === CaseFile.SIGHTING_EVENT && typeof event.url === "string" && event.url !== "")
      .map(event => ({
        event,
        url: new URL(event.url!, url).href,
        kind: event.interpretationOf === undefined ? "observer" : "reading"
      }))
  }

  /**
   * A case made around a recording that is already open: one event of type `sighting` listing it, in a `case.json` that does not exist yet.
   * Everything is in a case, a single observation too: this is how one opened alone, or started blank, comes to be in one.
   *
   * A recording that came from an address stays there, under its own name, and the case stands beside it: its relative addresses (a model,
   * a picture, its annexes) keep meaning what they meant, in the editor, in a reader and in what is saved. One with no address (blank, or
   * picked from the disk) is listed under a name of its own beside `here`.
   *
   * Nothing was changed yet: the case is not dirty until something is edited, so that opening another file over it asks nothing. Its
   * recording is still written with it (see CaseTrack.aside).
   *
   * @param from Where the recording came from, if it came from an address.
   */
  static around(recording: SightingRecordingJson, time: string | undefined, title: SaidText | undefined, from: string | undefined, here: string): CaseSession {
    const stem = (recording.observer?.id ?? recording.id ?? "observation").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "observation"
    const name = from !== undefined ? new URL(from, here).pathname.split("/").pop() : undefined
    const json: CaseJson = {
      // None made up: an id is an identifier, said as the author gives it; untitled, the case's head says what to give it.
      ...(recording.id !== undefined ? { id: recording.id } : {}),
      ...(time !== undefined ? { time } : {}),
      events: [{
        type: "event",
        eventType: CaseFile.SIGHTING_EVENT,
        ...(time !== undefined ? { time } : {}),
        ...(title !== undefined ? { title } : {}),
        url: name || `observer-${stem}.json`
      }]
    }
    const session = new CaseSession(json, new URL("case.json", name ? new URL(from!, here).href : here).href)
    const track = session.tracks[0]
    session.keep(track, recording, true)
    track.aside = true
    track.event.id = session.proposedId(track)
    return session
  }

  /**
   * The account a reading reads: the first observer's track it names, by the `id` of its event in the case or (the older form) by the `id`
   * its recording states. None when it names nothing the case lists: that is a fault of the case (see problems), not a reason to read
   * some other account.
   */
  accountOf(track: CaseTrack): CaseTrack | undefined {
    if (track.kind !== "reading") return undefined
    const references = [track.event.interpretationOf].flat()
    const observers = this.tracks.filter(other => other.kind === "observer")
    return observers.find(other => other.event.id !== undefined && references.includes(other.event.id))
      ?? observers.find(other => other.recording?.id !== undefined && references.includes(other.recording.id))
  }

  /**
   * The interviews the case holds: its events of type `interview`, which are not recordings and so are not tracks. They are read from the
   * case each time, since the element that edits one writes into its event in place.
   */
  get interviews(): (CaseEventJson & { by?: AgentRef[] })[] {
    return (this.json.events ?? []).filter(event => event.eventType === CaseFile.INTERVIEW_EVENT)
  }

  /** The observer's track an interview was held with: the first the event names by its id, else by the id its recording states. */
  intervieweeOf(interview: CaseEventJson): CaseTrack | undefined {
    return this.intervieweesOf(interview)[0]
  }

  /** The observers' accounts an interview was held with: one or several, in the order it names them. */
  intervieweesOf(interview: CaseEventJson): CaseTrack[] {
    const observers = this.tracks.filter(track => track.kind === "observer")
    return [interview.interviewOf].flat().filter((id): id is string => typeof id === "string").flatMap(reference => {
      const track = observers.find(candidate => candidate.event.id === reference) ?? observers.find(candidate => candidate.recording?.id === reference)
      return track ? [track] : []
    })
  }

  /**
   * Adds an interview to the case: an event of type `interview`, held with an observer's account (`interviewOf`, which gives that account the id it
   * lacks), at a time, by whom, with a title. It has no transcript yet: its `url` is for whoever has one to write.
   */
  addInterview(witness: CaseTrack | undefined, when: string, title?: SaidText, by?: AgentRef[], medium?: InterviewMedium): CaseEventJson & { by?: AgentRef[] } {
    const taken = this.eventIds()
    const stem = witness ? (witness.event.id ?? this.proposedId(witness)) : "case"
    let n = 1
    while (taken.has(`interview-${stem}-${n}`)) n++
    const event: CaseEventJson & { by?: AgentRef[] } = {
      type: "event",
      eventType: CaseFile.INTERVIEW_EVENT,
      id: `interview-${stem}-${n}`,
      ...(witness ? { interviewOf: this.ensureId(witness) } : {}),
      time: when,
      ...(medium !== undefined ? { medium } : {}),
      ...(by !== undefined && by.length > 0 ? { by } : {}),
      ...(title !== undefined ? { title } : {})
    }
    this.json.events = [...(this.json.events ?? []), event]
    this.caseChanged = true
    return event
  }

  /**
   * Adds a questionnaire for a witness to fill in: an interview held through it (see QuestionnaireTemplates.interview), its transcript the questions
   * with no answer yet, in a file of its own beside the case.
   */
  addQuestionnaire(witness: CaseTrack | undefined, when: string, template: QuestionnaireTemplate, recipient?: SealRecipient): CaseEventJson & { by?: AgentRef[] } {
    const event = this.addInterview(witness, when, template.title, undefined, "questionnaire")
    event.url = `${event.id}.json`
    const held = [event.interviewOf].flat().filter((id): id is string => typeof id === "string")
    const json = QuestionnaireTemplates.interview(template, { witnesses: held.map(id => ({ id, label: id })) }, recipient)
    // The witness is named by the case, not by an id written as a name.
    delete json.speakers.witness.title
    this.keepTranscript(event, `${JSON.stringify({ ...json, id: event.id, time: when }, null, 2)}\n`)
    return event
  }

  /**
   * Adds an interview to show the witness a reconstruction of theirs and hear their feedback: the observation, or a reading of it, is frozen,
   * since what they say about it must stay about what they saw; the interview is held with the witness of that observation, and its transcript
   * starts with the turn that shows it (see InterviewSegment.shows), for what they then say to follow it.
   */
  /**
   * How long a reconstruction's replay lasts, in seconds, when it says: what a turn showing it whole lasts. Nothing for one not read yet, or that
   * says no duration.
   */
  static replaySeconds(track: CaseTrack): number | undefined {
    if (!track.recording) return undefined
    try {
      const sighting = fromSightingJson(track.recording)
      const ms = sightingDurationMs(sighting.event) ?? sighting.timeline.duration
      return ms > 0 ? ms / 1000 : undefined
    } catch {
      return undefined
    }
  }

  addPresentation(shown: CaseTrack, when: string, title?: SaidText, language?: string): CaseEventJson & { by?: AgentRef[] } {
    const witness = shown.kind === "reading" ? this.accountOf(shown) : shown
    this.seal(shown, true)
    const id = this.ensureId(shown)
    const event = this.addInterview(witness, when, title)
    event.url = `${event.id}.json`
    event.shows = id
    const of = [event.interviewOf].flat().find((held): held is string => typeof held === "string")
    const json: InterviewJson = {
      version: 1,
      ...(language ? { language } : {}),
      speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness", ...(of ? { of } : {}) } },
      // Shown whole: the turn lasts what its replay does, when that is known, for the interview to play it along.
      segments: [{ speaker: "interviewer", start: 0, end: CaseSession.replaySeconds(shown) ?? 0, shows: { event: id } }]
    } as InterviewJson
    this.keepTranscript(event, `${JSON.stringify({ ...json, id: event.id, time: when, ...(of ? { interviewOf: of } : {}) }, null, 2)}\n`)
    return event
  }

  /** The transcript of an interview as edited or loaded since the case was opened; undefined when it was not, and the file at its address is the transcript. */
  transcriptText(interview: CaseEventJson): string | undefined {
    return this.transcripts.get(interview)?.text
  }

  /** Whether the transcript of an interview was edited since it was read, or made here and never written. */
  transcriptEdited(interview: CaseEventJson): boolean {
    const entry = this.transcripts.get(interview)
    return entry !== undefined && this.transcriptChanged(entry)
  }

  /** Keeps the transcript of an interview as the author has it now: to be shown again, and written with the case. */
  keepTranscript(interview: CaseEventJson, text: string): void {
    this.transcripts.set(interview, { text, loaded: this.transcripts.get(interview)?.loaded })
  }

  private transcriptChanged(entry: { text: string, loaded?: string }): boolean {
    return entry.loaded !== entry.text
  }

  /** Removes an interview from the case. Nothing refers to one, so none is refused. */
  deleteInterview(interview: CaseEventJson): boolean {
    if (!this.interviews.includes(interview)) return false
    this.json.events = (this.json.events ?? []).filter(event => event !== interview)
    this.transcripts.delete(interview)
    this.caseChanged = true
    return true
  }

  /** Whether what an event lists is frozen: it is not edited any more, so that work resting on it stays true (see CaseEventJson.sealed). */
  static sealed(event: CaseEventJson): boolean {
    return event.sealed === true
  }

  /** The interviews in which a reconstruction was shown to the witness (see CaseEventJson.shows). */
  showingInterviews(track: CaseTrack): (CaseEventJson & { by?: AgentRef[] })[] {
    const id = track.event.id
    return id === undefined ? [] : this.interviews.filter(interview => [interview.shows].flat().includes(id))
  }

  /**
   * Freezes what an event lists, or thaws it: the author's own doing, both ways, but for a reconstruction shown to the witness, which stays
   * frozen for as long as an interview says so: the feedback heard in it is about that very state. Whether it was done.
   */
  seal(track: CaseTrack, sealed: boolean): boolean {
    if (!sealed && this.showingInterviews(track).length > 0) return false
    if (sealed) track.event.sealed = true
    else delete track.event.sealed
    this.caseChanged = true
    return true
  }

  /**
   * Copies what an event lists into an event of its own: the same recording under a new id and a file of its own, a reading still reading
   * the account its original read. The copy is what is edited next, the original being frozen; nothing is copied of a recording not
   * fetched yet, and nothing of an interview (a feedback interview is held, not copied).
   */
  clone(track: CaseTrack, title?: SaidText): CaseTrack | undefined {
    if (!track.recording) return undefined
    const account = track.kind === "reading" ? this.accountOf(track) : undefined
    if (track.kind === "reading" && !account) return undefined
    const named = title ?? (track.event.title as SaidText | undefined)
    return this.addObservation(structuredClone(track.recording), track.event.time, named,
      account ? { account, by: track.event.by } : undefined)
  }

  /** Remembers what a track's recording is now, as loaded or as edited. */
  keep(track: CaseTrack, recording: SightingRecordingJson, fresh = false): void {
    // A frozen event keeps what it was frozen on: an edit reaching here is refused, not written (see CaseEventJson.sealed). What was just
    // loaded still goes through, since that IS what it holds.
    if (!fresh && CaseSession.sealed(track.event)) return
    // In the one version of the format this reads, or refused (see FormatVersion).
    recording = FormatVersion.recording(recording)
    const useRecordingTitle = track.event.title === undefined || (!fresh && !track.recording)
    track.recording = recording
    if (fresh) track.loaded = JSON.stringify(recording)
    // The inline case title takes precedence over the title embedded in an existing recording.
    // As a reader of the file has it: the interpretation may say on what it rests as a whole, its title then being under `value`.
    const title = track.kind === "reading" && recording.interpretation !== undefined ? Provenance.strip(Provenance.within(recording.interpretation).title).recording : undefined
    if (useRecordingTitle && title !== undefined) track.event.title = title
  }

  /**
   * Puts in the case the text of its file as the author edited it: the events are those of `next`, the tracks follow them. A recording the
   * case still lists by the same address keeps what was loaded or edited of it, and its event is the new one; one it no longer lists is
   * dropped from the tracks, one it newly lists is a track not loaded yet. The recordings themselves are not touched.
   */
  replaceJson(next: CaseJson): void {
    const wanted = (next.events ?? []).filter(event => event.eventType === CaseFile.SIGHTING_EVENT && typeof event.url === "string" && event.url !== "")
    const tracks: CaseTrack[] = wanted.map(event => {
      const url = new URL(event.url!, this.url).href
      const kind = event.interpretationOf === undefined ? "observer" : "reading"
      const existing = this.tracks.find(track => track.url === url)
      if (!existing) return { event, url, kind }
      existing.event = event
      existing.kind = kind
      return existing
    })
    this.tracks.splice(0, this.tracks.length, ...tracks)
    // The transcripts follow the interviews of the new text: by their id, else by the address they are written at.
    const moved = new Map<CaseEventJson, { text: string, loaded?: string }>()
    for (const [old, entry] of this.transcripts) {
      const same = (next.events ?? []).find(event => event.eventType === CaseFile.INTERVIEW_EVENT
        && ((old.id !== undefined && event.id === old.id) || (old.url !== undefined && event.url === old.url)))
      if (same) moved.set(same, entry)
    }
    this.transcripts.clear()
    for (const [event, entry] of moved) this.transcripts.set(event, entry)
    this.json = next
    this.caseChanged = true
  }

  /** Says the case itself was edited — a field of it, which the session cannot see being written. */
  touch(): void {
    this.caseChanged = true
  }

  /** Whether anything would be lost by leaving: the case was changed, or a recording of it added or edited, and not exported. */
  get dirty(): boolean {
    return this.caseChanged || this.tracks.some(track => this.changed(track)) || [...this.transcripts.values()].some(entry => this.transcriptChanged(entry))
  }

  /**
   * Says what an export wrote: the case, and, when `withRecordings`, the recordings that were added or changed — which are then
   * what they were exported as. A recording not exported is still changed, and leaving would still lose it.
   */
  markExported(withRecordings: boolean): void {
    this.caseChanged = false
    if (!withRecordings) return
    for (const track of this.tracks) {
      if (!track.recording) continue
      track.loaded = JSON.stringify(track.recording)
      delete track.aside
    }
    for (const entry of this.transcripts.values()) entry.loaded = entry.text
  }

  /** Whether a track has to be written: added here, or changed since it was loaded. */
  changed(track: CaseTrack): boolean {
    return track.recording !== undefined && (track.loaded === undefined || JSON.stringify(track.recording) !== track.loaded)
  }

  /** What an event's id may be: letters, digits, hyphens and underscores, starting with a letter or a digit, so that it can be read anywhere. */
  static readonly ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

  private eventIds(except?: CaseTrack): Set<string> {
    return new Set((this.json.events ?? []).filter(event => event !== except?.event).map(event => event.id).filter((id): id is string => id !== undefined))
  }

  /**
   * The id an event of the case is given when the case gives it none (dicté 2026-11-21 : « généré d'après le titre si non spécifié », and
   * edited in the case's file only): the id its recording states for its witness (`csg2-nassau`), which is one specified; else its title
   * as a slug, the event's as the case words it, else its witness's (`observateur-a-nassau`); else the observer's family name; else
   * `sighting-1`, `sighting-2`. Suffixed (`trent-2`) when the case already has it.
   */
  proposedId(track: CaseTrack): string {
    const slug = (text: string | undefined): string => (text ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    // A title said in several languages gives its first.
    const said = (text: unknown): string | undefined => typeof text === "string" ? text
      : text && typeof text === "object" ? Object.values(text as Record<string, unknown>).find((value): value is string => typeof value === "string") : undefined
    const base = slug(track.recording?.observer?.id) || slug(said(track.event.title)) || slug(said(track.recording?.observer?.title))
      || slug(track.recording?.observer?.lastName)
    const taken = this.eventIds(track)
    if (base !== "") {
      let id = base
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
      return id
    }
    let n = 1
    while (taken.has(`sighting-${n}`)) n++
    return `sighting-${n}`
  }

  /** The id of an event, given the proposed one when it has none: what a reading that names it needs the case to say. */
  ensureId(track: CaseTrack): string {
    if (track.event.id === undefined) {
      track.event.id = this.proposedId(track)
      this.caseChanged = true
    }
    return track.event.id
  }

  /**
   * Gives an event the id typed for it. Refused when empty while a reading names it, when it is not a plain id, or when another event of
   * the case has it. A reading that named the event by its old id, or by the id its recording states, now names it by the new one.
   */
  setId(track: CaseTrack, id: string): "ok" | "empty" | "invalid" | "taken" {
    const previous = track.event.id
    const named = (reference: string): boolean => reference === previous || reference === track.recording?.id
    const readers = (this.json.events ?? []).filter(event => event.eventType === CaseFile.SIGHTING_EVENT && event.interpretationOf !== undefined
      && [event.interpretationOf].flat().some(reference => reference !== undefined && named(reference)))
    // The interviews held with this observer name it as a reading does.
    const interviewers = this.interviews.filter(event => [event.interviewOf].flat().some(reference => reference !== undefined && named(reference)))
    if (id === "") {
      if (previous === undefined) return "ok"
      if (readers.length > 0 || interviewers.length > 0) return "empty"
      delete track.event.id
      this.caseChanged = true
      return "ok"
    }
    if (!CaseSession.ID_PATTERN.test(id)) return "invalid"
    if (this.eventIds(track).has(id)) return "taken"
    if (id === previous) return "ok"
    for (const reader of readers) {
      const references = [reader.interpretationOf!].flat().map(reference => named(reference) ? id : reference)
      reader.interpretationOf = Array.isArray(reader.interpretationOf) ? references : references[0]
    }
    for (const interviewer of interviewers) {
      const references = [interviewer.interviewOf!].flat().map(reference => reference !== undefined && named(reference) ? id : reference)
      interviewer.interviewOf = Array.isArray(interviewer.interviewOf) ? references : references[0]
    }
    track.event.id = id
    this.caseChanged = true
    return "ok"
  }

  /** What the case gets wrong about its own references (see CaseFile.problems), over the recordings loaded so far. */
  problems(): ReturnType<typeof CaseFile.problems> {
    return CaseFile.problems(this.json, this.tracks.map(track => track.recording?.id).filter((id): id is string => id !== undefined))
  }

  /** Prefer the time stated in the case, falling back to the observation's own scene time. */
  static observationTime(account: CaseTrack): string | undefined {
    const time = account.recording?.time
    const value = time && Provenance.within(time)
    return account.event.time || (typeof value === "string" ? value.replace(/^(\d{4}-\d\d-\d\d)T/, "$1 ") : undefined)
  }

  /** Unpack a portable witness reading once, retaining the entire claim including its provenance. */
  separateWitnessReading(account: CaseTrack): CaseTrack | undefined {
    const base = account.recording
    if (!base || account.kind !== "observer" || CaseSession.sealed(account.event) || base.tags?.includes("interpretation")) return
    const claim = base.witnessReading ?? base.interpretation
    if (!claim || (!base.witnessReading && !Provenance.within(claim).bodies?.length)) return
    const observation = { ...base }
    // A body's actions and the actions of its model parts belong with it. The reading
    // also needs the original scene events to reproduce the gaze, lighting and timing.
    const ids = new Set(Provenance.strip(claim).recording.bodies.map(body => body.id))
    const events = base.events?.filter(event => !event.who || !ids.has(event.who.split("/")[0]))
    if (events && events.length !== base.events?.length) observation.events = events
    if (base.witnessReading) delete observation.witnessReading
    else delete observation.interpretation
    const changed = this.caseChanged
    const edited = this.changed(account)
    account.recording = observation
    const reading = this.addReading(account, CaseSession.observationTime(account), Provenance.strip(Provenance.within(claim).title).recording ?? CaseSession.witnessTitle,
      base.observer ? [base.observer] : undefined)
    reading.recording!.interpretation = claim
    if (base.events) {
      reading.recording!.events = structuredClone(base.events)
      if (base.observer?.id) reading.recording!.observer = { id: base.observer.id }
    }
    // A follow event can depend on a departing 3D body. Preserve the resulting gaze in the
    // account before the two recordings go their separate ways. The reading keeps its events.
    if (!base.observerTrack?.keyframes.length && events?.some(event =>
      event.eventType === "follow" && ids.has(String(Provenance.within(event.params?.target))))) {
      observation.observerTrack = fromSightingJson(base).observerTrack.toJSON()
    }
    // Opening a file is not an edit. Both parts still have to be written on the first export.
    this.caseChanged = changed
    if (!edited) account.loaded = JSON.stringify(observation)
    reading.loaded = JSON.stringify(reading.recording)
    account.aside = reading.aside = true
    return reading
  }

  static readonly witnessTitle = { fr: "Lecture du témoin", en: "Witness interpretation", it: "Interpretazione del testimone", es: "Interpretación del testigo" }

  /**
   * Adds a reading of an account: an event of type `sighting` marked `interpretationOf`, and a recording
   * of its own that shares the account's whole scene (place, time, pose, instrument, weather, decor, pictures)
   * and holds no body yet.
   */
  addReading(account: CaseTrack, when: string | undefined, title?: SaidText, by?: AgentRef[]): CaseTrack {
    const base = account.recording
    if (!base) throw new Error("A reading is added to an account that has been loaded")
    const stem = account.event.url!.replace(/^.*\//, "").replace(/^observer-/, "").replace(/\.json$/, "")
    const files = new Set(this.tracks.map(track => track.event.url?.split("/").pop()))
    const ids = new Set(this.tracks.map(track => track.recording?.id))
    // After the readings the case already has, and past any file or id that is taken.
    let number = this.tracks.filter(track => track.kind === "reading").length + 1
    while (files.has(`interpretation-${stem}-${number}.json`) || ids.has(`${base.id ?? stem}-interpretation-${number}`)) number++
    const file = `interpretation-${stem}-${number}.json`
    const directory = account.event.url!.includes("/") ? account.event.url!.replace(/[^/]*$/, "") : ""
    // The scene the account is in, whole: its place, time, pose, instrument, weather, decor, pictures.
    // A reading edited without them shows bodies over bare ground, and a reading is a recording of its own.
    const { id: _id, version: _version, observer: _observer, account: _account, description: _description, sources: _sources,
      tags: _tags, timeline: _timeline, milestones: _milestones, interpretation: _interpretation, witnessReading: _witnessReading, ...scene } = structuredClone(base)
    void [_id, _version, _observer, _account, _description, _sources, _tags, _timeline, _milestones, _interpretation, _witnessReading]
    const recording = {
      version: 5,
      id: `${base.id ?? stem}-interpretation-${number}`,
      ...scene,
      tags: ["interpretation"],
      timeline: { keyframes: [], order: [], groups: [] },
      interpretation: { ...(title !== undefined ? { title } : {}), bodies: [] }
    } as SightingRecordingJson
    const event: CaseTrack["event"] = {
      type: "event",
      eventType: "sighting",
      interpretationOf: this.ensureId(account),
      ...(when ? { time: when } : {}),
      ...(by !== undefined && by.length > 0 ? { by } : {}),
      ...(title !== undefined ? { title } : {}),
      url: directory + file
    }
    this.json.events = [...(this.json.events ?? []), event]
    this.caseChanged = true
    const track: CaseTrack = { event, url: new URL(event.url!, this.url).href, kind: "reading", recording }
    this.tracks.push(track)
    return track
  }

  /** The ids a reading may name an account by: its event's own, and its recording's once loaded (the older form). */
  private idsOf(account: CaseTrack): string[] {
    return [account.event.id, account.recording?.id].filter((id): id is string => id !== undefined)
  }

  /** Whether `reading` is `account`'s own witness's: the one who made it is the one who saw. */
  static isWitnessReading(reading: CaseTrack, account: CaseTrack): boolean {
    const observer = account.recording?.observer?.id
    return observer !== undefined && (reading.event.by ?? []).some(by => ("people" in by ? by.people : "id" in by ? by.id : undefined) === observer)
  }

  /** The readings that interpret an account. */
  readingsOf(account: CaseTrack): CaseTrack[] {
    const ids = this.idsOf(account)
    return this.tracks.filter(track => track.kind === "reading" && [track.event.interpretationOf].flat().some(id => id !== undefined && ids.includes(id)))
  }

  /**
   * Adds an observer's account to the case — a recording of its own and an event of type `sighting`
   * listing it, as the case's others are. Its file and its id are made unique among the case's.
   */
  addObservation(recording: SightingRecordingJson, when?: string, title?: SaidText, reads?: { account: CaseTrack, by?: AgentRef[] }): CaseTrack {
    const names = new Set(this.tracks.map(track => track.event.url))
    const ids = new Set(this.tracks.map(track => track.recording?.id))
    const slug = (recording.id ?? "observation").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "observation"
    const prefix = reads ? "interpretation" : "observer"
    let file = `${prefix}-${slug}.json`
    let id = recording.id ?? slug
    for (let n = 2; names.has(file) || ids.has(id); n++) {
      file = `${prefix}-${slug}-${n}.json`
      id = `${recording.id ?? slug}-${n}`
    }
    const stated = { ...recording, id }
    const directory = this.tracks[0]?.event.url?.includes("/") ? this.tracks[0].event.url.replace(/[^/]*$/, "") : ""
    const event: CaseTrack["event"] = {
      type: "event",
      eventType: "sighting",
      ...(reads ? { interpretationOf: this.ensureId(reads.account) } : {}),
      ...(when !== undefined ? { time: when } : {}),
      ...(reads?.by && reads.by.length > 0 ? { by: reads.by } : {}),
      ...(title !== undefined ? { title } : {}),
      url: directory + file
    }
    this.json.events = [...(this.json.events ?? []), event]
    this.caseChanged = true
    const track: CaseTrack = { event, url: new URL(event.url!, this.url).href, kind: reads ? "reading" : "observer", recording: stated }
    this.tracks.push(track)
    if (!reads) event.id = this.proposedId(track)
    return track
  }

  /**
   * Removes an observer's account from the case — unless a reading still interprets it, which would
   * be left reading nothing. Says how many do, so that they can be deleted first.
   */
  deleteObservation(track: CaseTrack): { deleted: true } | { deleted: false, readings: number } {
    if (track.kind !== "observer") return { deleted: false, readings: 0 }
    if (CaseSession.sealed(track.event)) return { deleted: false, readings: 0 }
    const readings = this.readingsOf(track).length
    if (readings > 0) return { deleted: false, readings }
    const index = this.tracks.indexOf(track)
    if (index < 0) return { deleted: false, readings: 0 }
    this.tracks.splice(index, 1)
    this.json.events = (this.json.events ?? []).filter(event => event !== track.event)
    this.caseChanged = true
    return { deleted: true }
  }

  /** Removes a reading from the case. An account is not removed: a case is its sightings. */
  deleteReading(track: CaseTrack): boolean {
    if (track.kind !== "reading") return false
    if (CaseSession.sealed(track.event)) return false
    const index = this.tracks.indexOf(track)
    if (index < 0) return false
    this.tracks.splice(index, 1)
    this.json.events = (this.json.events ?? []).filter(event => event !== track.event)
    this.caseChanged = true
    return true
  }

  /** What has to be written: the case, and (unless asked not to) every recording added or changed. Paths are relative to the case. */
  files(withRecordings = true, every = false): { path: string, content: string }[] {
    const directory = this.url.replace(/[^/]*$/, "")
    const relative = (url: string): string => url.startsWith(directory) ? url.slice(directory.length) : url
    // Every recording the case lists once asked for, or just the ones added or changed: the others are already where the case is.
    const written = this.tracks.filter(track => withRecordings && track.recording !== undefined && (every || this.changed(track) || track.aside))
      .map(track => ({ path: relative(track.url), content: JSON.stringify(track.recording, null, 2) + "\n" }))
    const name = decodeURIComponent(this.url.replace(/[?#].*$/, "").replace(/^.*\//, "")) || "case.json"
    // The transcripts of the interviews, at the address each is listed at.
    const transcribed = [...this.transcripts].filter(([event, entry]) => withRecordings && event.url !== undefined && (every || this.transcriptChanged(entry)))
      .map(([event, entry]) => ({ path: relative(new URL(event.url!, this.url).href), content: entry.text }))
    return [{ path: name, content: JSON.stringify(this.json, null, 2) + "\n" }, ...written, ...transcribed]
  }

  /**
   * The files the witnesses gave in this page to the interviews of the case (a map, a sketch, a photo: see InterviewSegment.files), by their path from
   * the case: what is written beside their interview with it. Those at an address of their own, or already beside the case, are not.
   */
  attachments(): { path: string, blob: Blob }[] {
    const directory = this.url.replace(/[^/]*$/, "")
    const found = new Map<string, Blob>()
    for (const [event, entry] of this.transcripts) {
      if (event.url === undefined) continue
      let json: InterviewJson
      try {
        json = JSON.parse(entry.text) as InterviewJson
      } catch {
        continue
      }
      const interviewUrl = new URL(event.url, this.url).href
      for (const file of (json.segments ?? []).flatMap(segment => segment.files ?? [])) {
        const url = InterviewAttachments.url(file, interviewUrl)
        const blob = InterviewAttachments.blob(url)
        if (blob && url.startsWith(directory)) found.set(decodeURIComponent(url.slice(directory.length)), blob)
      }
    }
    return [...found].map(([path, blob]) => ({ path, blob }))
  }
}
