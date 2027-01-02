import type { CitedMoment } from "./CitedMarks.js"
import { CaseSession } from "./CaseSession.js"
import { CaseFile } from "../engine/persistence/caseJson.js"
import type { ComparedReading } from "./ReadingsComparisonElement.js"
import { HvsElement } from "./HvsElement.js"
import type { CaseAnalysisElement, CaseAnalysisSource } from "./CaseAnalysisElement.js"
import type { InterviewJson } from "../engine/persistence/interviewJson.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import type { CaseEventJson, CaseJson } from "../engine/persistence/caseJson.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"
import { SaidTexts } from "../engine/model/SaidText.js"
import type { SaidText } from "../engine/model/SaidText.js"
import type { AgentRef } from "../engine/interpretation/Interpretation.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { loadCaseMessages, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import type { UfoLanguage } from "./messages/index.js"
import type { CaseMessages } from "./messages/CaseMessages.js"
import { Icons } from "./Icons.js"
import { WITNESS_OPEN_EVENT, type WitnessOpenDetail } from "./WitnessMenu.js"
import { INTERVIEW_SEEK_EVENT } from "./interviewEvents.js"
import { TIME_CHANGE_EVENT } from "./UfoElement.js"
import { CASE_NAMED_ATTRIBUTE, HIDE_PICKERS_ATTRIBUTE, INTERPRETATION_ATTRIBUTE, INTERPRETATION_CHANGE_EVENT, OBSERVER_ATTRIBUTE, OBSERVER_CHANGE_EVENT, SHOW_INFO_ATTRIBUTE, SIGHTING_ELEMENT_NAME, START_CLOCK_ATTRIBUTE, START_TIME_ATTRIBUTE, registerSighting } from "./SightingElement.js"
import type { ShownReplay } from "./InterviewElement.js"
import type { SightingElement } from "./SightingElement.js"
import { caseHtml, caseCss } from "./caseTemplate.js"
import { EDIT_EVENT, ReadEdit } from "./ReadEditEvents.js"
import { OpenFiles } from "../engine/net/OpenFiles.js"
import type { ShareMessages } from "./messages/ShareMessages.js"
import { ShareDialogElement, type ShareSubject } from "./ShareDialogElement.js"
import { PlayerIcons } from "./PlayerIcons.js"
import { AppLocation } from "./AppLocation.js"
import { CaseKindFilter, CaseTimeline, type CaseTimelineCard } from "./CaseTimeline.js"
import { ColumnResize } from "./ColumnResize.js"

export const CASE_ELEMENT_NAME = "rr0-case"
/** Whether the chronology is shown from the start: on unless the page says `show-timeline="false"`. What is open stays open either way. */
export const SHOW_TIMELINE_ATTRIBUTE = "show-timeline"
/**
 * What a page wants open from the start: `all`, every event the case holds, or some of them, by the id of their event in the case, else by
 * their file's name (`interpretation-mont-rainier-aaf`, with or without `.json`: most of a case's readings have no id), separated by commas.
 * Absent, or naming nothing the case holds, the case opens on its first observation. What a shared link says is open (see shareSubject).
 */
export const OPEN_EVENTS_ATTRIBUTE = "open-events"
/** Whether the case opens on its analysis (see CaseAnalysisElement) rather than on what is open: what a link to it says, `analysis=1`. */
export const SHOW_ANALYSIS_ATTRIBUTE = "show-analysis"

/** `show-render="false"` puts away what is open, its rendering, the history (or the analysis) staying (see showRender). */
export const SHOW_RENDER_ATTRIBUTE = "show-render"

/** Fired by `<rr0-case>` when what is open changes, by the reader's doing: an event opened or shut, another witness or another reading picked
 * in a player. `detail.events` is what OPEN_EVENTS_ATTRIBUTE would say of it, empty when it is what the case opens on anyway (see openKeys):
 * what a page puts in its own address, so that the address in the bar is the one the share dialog gives. `detail.analysis` says whether the
 * analysis is shown in place of what is open (see SHOW_ANALYSIS_ATTRIBUTE). */
export const OPEN_CHANGE_EVENT = "openchange"

/** One event of the case, as the reader shows it: what the case says of it, and nothing fetched. */
interface CaseEntry {
  event: CaseEventJson
  kind: "observation" | "reading" | "interview"
  /** Where its own file is, absolute: a recording for an observation or a reading, a transcript for an interview. */
  url?: string
  title: string
  witness?: AgentRef
  /** When it was, as the case writes it. */
  when: string
}

/**
 * A case, read.
 *
 * The reader's half of the pair the editor already had: `<rr0-case>` is to `<rr0-case-editor>` what
 * `<rr0-sighting>` is to `<rr0-sighting-editor>`. It shows what the case holds — its name, and its
 * events in the order of time — and whichever one is being read: an observation or a reading in the
 * player it wraps, an interview in the dialogue reader. Nothing here writes: what a reader cannot
 * change is not shown greyed out, it is not shown at all, and the way to change it is the one button
 * that leads to the editor on the very event being read.
 *
 * It owns the case; the player it wraps owns one observation. That boundary is why this element
 * exists: `<rr0-sighting>` reads a case.json too (an older, published way of showing all of a case's
 * witnesses, which still works), but a case's chronology, its interviews and its readings are the
 * case's own matter.
 */
export class CaseElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["src", "show-labels", SHOW_INFO_ATTRIBUTE, SHOW_TIMELINE_ATTRIBUTE, OPEN_EVENTS_ATTRIBUTE, OBSERVER_ATTRIBUTE, SHOW_ANALYSIS_ATTRIBUTE, SHOW_RENDER_ATTRIBUTE]
  }

  /**
   * The options a page sets on this element and that its players wear too: what to show from the start. Not `show-info`: it opens what the
   * CASE says of itself, and a demo linked with `info=1` would otherwise open every observation's own panel over its picture as well.
   */
  private static readonly PASSED_ON = ["show-labels"] as const

  /** Where a link to the case opens it (`d=`, `t=`): said of the first recording it opens, not of those picked in it afterwards. */
  private static readonly START = [START_TIME_ATTRIBUTE, START_CLOCK_ATTRIBUTE] as const
  private startPending = true

  private readonly shadow: ShadowRoot
  private readonly openEvents: HTMLElement
  /** The chronology, drawn as the editor draws its own (see CaseTimeline): its title opens an event or shuts it, a renvoi opens one. */
  private readonly timeline: CaseTimeline
  private readonly kindFilter = new CaseKindFilter()
  /** What is open, by the event's place in `entries`: the element showing it, a player or a dialogue reader. */
  private readonly shown = new Map<number, HTMLElement>()
  private messages?: CaseMessages
  private said = new SaidTexts(["en"])
  private json?: CaseJson
  private url?: string
  private shareMessages?: ShareMessages
  private entries: CaseEntry[] = []
  /** Whether the history sets each reading under the observation it reads (see CaseTimeline.grouped), rather than in the order of time. */
  private grouping = false
  /** What the history's search field holds: only the events whose words hold it are listed (see CaseTimeline.search). */
  private query = ""
  /** The observations whose readings are folded away while grouped, by their place in `entries`: none until the reader folds one. */
  private readonly folded = new Set<number>()
  /** The grip between the history and what is open beside it. */
  private readonly columns: ColumnResize
  /** The analysis of the case, made the first time it is asked for (see showAnalysis). */
  private analysis?: CaseAnalysisElement
  constructor() {
    super()
    this.shadow = this.attachShadow({ mode: "open" })
    const style = document.createElement("style")
    style.textContent = caseCss
    const frame = document.createElement("div")
    frame.innerHTML = caseHtml
    this.shadow.append(style, frame)
    registerSighting()
    this.timeline = new CaseTimeline(this.byId("case-events"), (at, event) => void this.selectCard(at, event), undefined,
      at => {
        if (!this.folded.delete(at)) this.folded.add(at)
        this.draw()
      })
    this.grouping = CaseTimeline.groupingRemembered()
    this.columns = new ColumnResize(this.byId("column-resize"), this.shadow.querySelector<HTMLElement>(".case-layout")!,
      () => this.byId("case-timeline"), ColumnResize.CASE_HISTORY_KEY, ColumnResize.PROPERTY, 44)
    // Typed in, the history keeps only the events that hold it, the readings folded away included (see draw).
    this.byId("events-search").addEventListener("input", event => {
      this.query = (event.target as HTMLInputElement).value
      this.draw()
    })
    this.byId("group-readings").addEventListener("click", () => {
      this.grouping = !this.grouping
      CaseTimeline.rememberGrouping(this.grouping)
      this.order()
      this.draw()
    })
    HvsElement.register()
    this.openEvents = this.byId("open-events")
    // A passage of a dialogue that tells of a moment of an observation takes that observation there, opening it if it was shut.
    this.openEvents.addEventListener(INTERVIEW_SEEK_EVENT, event => {
      const { at, sighting } = (event as CustomEvent<{ at: number, sighting?: string }>).detail
      void this.seekObservation(at, sighting)
    })
    // The other way round: while a replay runs, the dialogues open beside it follow it, each showing the passage that tells of where it
    // stands. Only when that passage changes, so that reading one is not a scroll that never settles.
    this.openEvents.addEventListener(TIME_CHANGE_EVENT, event => {
      const block = (event.target as HTMLElement | null)?.closest?.(".open-event") as HTMLElement | null
      this.followReplay(block ?? undefined)
    })
    // The case is shared from here, its observations from their players: two things, each where it is shown.
    ShareDialogElement.register()
    const share = this.byId("share")
    share.innerHTML = PlayerIcons.SHARE
    const dialog = this.byId("share-dialog") as ShareDialogElement
    dialog.subject = this.shareSubject
    share.addEventListener("click", () => {
      if (!this.url) return
      // What is shared is the case at its address: said so when what is on show is an editor's, changed since (see OpenFiles).
      dialog.note = OpenFiles.changed(this.url, ...this.entries.map(entry => entry.url)) ? this.shareMessages?.unsaved : undefined
      dialog.open()
    })
    this.byId("edit").addEventListener("click", () => {
      // A page that switches in place takes it (see ReadEditSwitch); otherwise the editor opens on the case, in a tab of its own.
      if (this.url && ReadEdit.ask(this, EDIT_EVENT, { src: this.url })) return
      const where = this.editorUrl()
      if (where) window.open(where, "_blank", "noopener")
    })
    const info = this.byId("info")
    info.addEventListener("click", () => this.showSummary(this.byId("case-summary").hidden))
    this.byId("timeline-button").addEventListener("click", () => {
      this.showTimeline(!this.timelineShown())
    })
    this.byId("analysis-button").addEventListener("click", () => void this.showAnalysis(!this.analysisShown()))
    this.byId("render-button").addEventListener("click", () => {
      // A demo can start with the list hidden. Leave the cards available when hiding the replay.
      const show = !this.renderShown()
      if (!show && !this.timelineShown()) this.showTimeline(true)
      this.showRender(show)
    })
  }

  /**
   * What the case's share dialog shares: the case, read whole. The link opens the site's player on its case.json, which mounts this very
   * element; the embed is this element on the case's absolute address. The player loads it: the case reader comes in its bundle.
   */
  private readonly shareSubject: ShareSubject = {
    module: "rr0-sighting",
    link: () => {
      const open = this.openKeys()
      return `${AppLocation.home()}/play/?file=${encodeURIComponent(this.url ?? "")}${open ? `&events=${encodeURIComponent(open)}` : ""}`
        + (this.timelineShown() ? "" : "&timeline=0") + (this.analysisShown() ? "&analysis=1" : "")
        + (this.renderShown() || this.analysisShown() ? "" : "&render=0")
    },
    element: () => {
      const open = this.openKeys()
      return `<${CASE_ELEMENT_NAME} src="${this.url ?? ""}"${open ? ` ${OPEN_EVENTS_ATTRIBUTE}="${open}"` : ""}`
        + `${this.timelineShown() ? "" : ` ${SHOW_TIMELINE_ATTRIBUTE}="false"`}${this.analysisShown() ? ` ${SHOW_ANALYSIS_ATTRIBUTE}` : ""}`
        + `${this.renderShown() || this.analysisShown() ? "" : ` ${SHOW_RENDER_ATTRIBUTE}="false"`}></${CASE_ELEMENT_NAME}>`
    }
  }

  /** Whether what is open is on show, its rendering. */
  private renderShown(): boolean {
    return !this.openEvents.hidden
  }

  /**
   * Shows what is open, or puts it away (dicté 2026-12-16 : « un bouton œil, activé par défaut, pour activer/désactiver le rendu »). It takes
   * the place of the analysis, as the analysis takes its: one of the two, or neither, the history then alone.
   */
  private showRender(shown: boolean): void {
    if (shown) {
      this.leaveAnalysis()
      this.openEvents.hidden = false
    } else this.openEvents.hidden = true
    this.byId("render-button").setAttribute("aria-pressed", String(shown))
    this.announceOpen()
  }

  /** Whether the analysis is on show, in place of what is open. */
  private analysisShown(): boolean {
    return !this.byId("analysis").hidden
  }

  /**
   * Shows the analysis of the case where what is open was, or puts it away and shows what is open again (dicté 2026-12-16 : « déplacer tout
   * ce qui est analyse dans une page dédiée »). Its code is loaded the first time it is asked for: most readers never ask (see CaseAnalysisElement).
   */
  private async showAnalysis(shown: boolean): Promise<void> {
    if (!shown) {
      this.leaveAnalysis()
      return
    }
    const frame = this.byId("analysis")
    this.byId("analysis-button").setAttribute("aria-pressed", "true")
    frame.hidden = false
    this.openEvents.hidden = true
    this.byId("render-button").setAttribute("aria-pressed", "false")
    if (!this.analysis) {
      const { CaseAnalysisElement } = await import("./CaseAnalysisElement.js")
      this.analysis = CaseAnalysisElement.create(this.analysisSource)
      frame.append(this.analysis)
    } else this.analysis.refresh()
    // One column (a phone, a narrow page), the analysis is under the whole history: brought into view, it is not to be looked for at the bottom.
    if (frame.getBoundingClientRect().top > window.innerHeight) frame.scrollIntoView?.({ block: "start", behavior: "smooth" })
    this.announceOpen()
  }

  /** Puts the analysis away, if it is on show, and shows what is open again: at once, as an event opened from the history is. */
  private leaveAnalysis(): void {
    const frame = this.byId("analysis")
    this.byId("analysis-button").setAttribute("aria-pressed", "false")
    if (frame.hidden && !this.openEvents.hidden) return
    frame.hidden = true
    this.openEvents.hidden = false
    this.byId("render-button").setAttribute("aria-pressed", "true")
    this.announceOpen()
  }

  /** What the analysis reads the case through: the recordings read once each (see recordingAt), a reading opened where the case shows it. */
  private readonly analysisSource: CaseAnalysisSource = {
    caseJson: () => this.json!,
    readings: load => Promise.all(this.entries.flatMap((entry, at) => {
      if (entry.kind !== "reading") return []
      const account = this.accountOf(entry)
      const row = async (): Promise<ComparedReading> => ({
        key: entry, title: entry.title, witness: account?.title ?? "",
        ...(load && account?.url && entry.url ? { account: await this.recordingAt(account.url), reading: await this.recordingAt(entry.url) } : {}),
        // A reading's link leaves the analysis for the reading itself, open alone.
        open: () => void this.only(at).then(() => this.shown.get(at)?.scrollIntoView?.({ block: "start", behavior: "smooth" }))
      })
      return [row()]
    })),
    recording: id => this.recordingOfEvent(id),
    interview: async event => {
      if (typeof event.url !== "string" || event.url === "") return undefined
      const { InterviewFile } = await import("../engine/persistence/interviewJson.js")
      return InterviewFile.read(await SightingFetch.json(new URL(event.url, this.url ?? location.href).href)) as InterviewJson
    },
    openAccount: id => {
      const at = this.entries.findIndex(candidate => candidate.event.id === id)
      if (at >= 0) void this.only(at).then(() => this.shown.get(at)?.scrollIntoView?.({ block: "start", behavior: "smooth" }))
    },
    report: async () => {
      const recordings = new Map<string, SightingRecordingJson>()
      await Promise.all(this.entries.filter(entry => entry.kind !== "interview" && entry.url).map(async entry => {
        try {
          const recording = await this.recordingAt(entry.url!)
          if (recording) recordings.set(entry.url!, recording)
        } catch {
          // One that cannot be read leaves out what needed it: the report is on what could be read.
        }
      }))
      return { caseJson: this.json!, caseUrl: this.url!, recordings }
    },
    labels: () => new Map(this.entries.filter(entry => entry.event.id !== undefined).map(entry => [entry.event.id!, entry.title]))
  }

  /** Whether the history is on show: a case shared with it put away opens with it put away, on what is open alone. */
  private timelineShown(): boolean {
    return !this.byId("case-timeline").hidden
  }

  /**
   * What is open, as OPEN_EVENTS_ATTRIBUTE says it, for a link to open the case as it is looked at: a reading chosen, an interview beside
   * its observation. Nothing when it is what the case opens on anyway (its first observation alone), so that the plain case keeps its
   * plain address.
   */
  private openKeys(): string {
    const open = [...this.shown.keys()].sort((a, b) => a - b)
    if (open.length === 1 && open[0] === this.firstObservation()) return ""
    return open.map(at => CaseElement.keyOf(this.entries[at])).join(",")
  }

  /** How a link names an event of the case: the id of its event, else its file's name (see OPEN_EVENTS_ATTRIBUTE). */
  private static keyOf(entry: CaseEntry): string {
    return entry.event.id ?? CaseElement.fileNameOf(entry)
  }

  /** Its file's name, without `.json`: what a link may name it by whether it has an id or not. */
  private static fileNameOf(entry: CaseEntry): string {
    return (entry.url ?? "").split("/").pop()!.replace(/[.]json$/i, "")
  }

  /** The events OPEN_EVENTS_ATTRIBUTE names, in the order of time: every one for `all`, none for an attribute naming nothing. */
  private asked(value: string | null): number[] {
    if (value === null) return []
    if (value.trim() === "all") return this.entries.map((_, at) => at)
    const keys = value.split(",").map(key => key.trim().replace(/[.]json$/i, "")).filter(key => key !== "")
    return this.entries.map((entry, at) => ({ entry, at }))
      .filter(({ entry }) => keys.some(key => key === entry.event.id || key === CaseElement.fileNameOf(entry)))
      .map(({ at }) => at)
  }

  /** Where the case opens when nothing is asked: its first observation, or reading. */
  private firstObservation(): number {
    return this.entries.findIndex(entry => entry.kind !== "interview")
  }

  private byId(id: string): HTMLElement {
    return this.shadow.getElementById(id)!
  }

  /** Shows what the case says of itself, or hides it: what the i asks for, and what `show-info` asks for from the start. */
  private showSummary(shown: boolean): void {
    this.byId("case-summary").hidden = !shown
    this.byId("info").setAttribute("aria-expanded", String(shown))
  }

  /**
   * Shows the history, or hides it: what is open stays open and visible, the list of what could be opened is what goes.
   *
   * The players follow: while the history is there, it is the way through the case, and a player repeating it in its own toolbar — the
   * picker of witnesses, the picker of readings — would offer the same choice twice. Hidden, they are the only way left, so they come back.
   */
  private showTimeline(shown: boolean): void {
    this.byId("case-timeline").hidden = !shown
    this.byId("timeline-button").setAttribute("aria-pressed", String(shown))
    for (const player of this.players()) player.toggleAttribute(HIDE_PICKERS_ATTRIBUTE, shown)
  }

  connectedCallback(): void {
    void this.loadMessages()
    this.showTimeline(this.getAttribute(SHOW_TIMELINE_ATTRIBUTE) !== "false")
    this.showSummary(this.hasAttribute(SHOW_INFO_ATTRIBUTE))
    if (this.getAttribute(SHOW_RENDER_ATTRIBUTE) === "false") this.showRender(false)
    const src = this.getAttribute("src")
    // Said on the console rather than swallowed: a case that cannot be read leaves an empty frame, which says nothing by itself.
    if (src) void this.load(src).catch(error => console.warn(`<${CASE_ELEMENT_NAME}> could not read ${src}:`, error))
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (!this.isConnected || value === old) return
    if (name === "src" && value) void this.load(value)
    else if (name === SHOW_TIMELINE_ATTRIBUTE) this.showTimeline(value !== "false")
    else if (name === SHOW_ANALYSIS_ATTRIBUTE) void this.showAnalysis(value !== null)
    else if (name === SHOW_RENDER_ATTRIBUTE) this.showRender(value !== "false")
    else if (name === OPEN_EVENTS_ATTRIBUTE) {
      for (const at of this.asked(value)) void this.open(at)
    }
    // Passed on to every player open, and to the next one opened (see open): the host says it of the case, not of one recording.
    else for (const player of this.players()) {
      if (value === null) player.removeAttribute(name)
      else player.setAttribute(name, value)
    }
  }

  private async loadMessages(): Promise<void> {
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    this.said = new SaidTexts([language, "en"])
    this.messages = await loadCaseMessages(language)
    this.shareMessages = await (this.byId("share-dialog") as ShareDialogElement).useLanguage(language)
    this.draw()
  }

  /** The case at `url`, and the player pointed at the same file: it lists the case's recordings itself. */
  async load(url: string): Promise<void> {
    const address = new URL(url, location.href).href
    this.url = address
    this.startPending = true
    // By its full address, as the recordings it lists will be: the same case works read from its dossier's page and from anywhere else.
    const json = await SightingFetch.recording(this.url) as CaseJson
    if (address !== this.url) return
    if (!CaseFile.isCase(json)) throw new Error(`${url} is not a case: <${CASE_ELEMENT_NAME}> reads a case.json`)
    // Read again from the case as it is now: a case read anew (from its editor, say) may list recordings that changed.
    this.fetched.clear()
    // The standalone file carries the witness reading. Give it the same place in
    // the list, analysis and report as in the editor, without changing the source.
    // A folder picked from disk has only the files supplied with it. A missing sibling
    // must not become the player's default reading. Keep inline and remote readings.
    const folder = OpenFiles.local(address) ? new URL(".", address).href : undefined
    const events = json.events?.filter(event => {
      if (!folder || !event.url || "bodies" in event) return true
      if (event.interpretationOf === undefined && event.eventType !== CaseFile.INTERPRETATION_EVENT) return true
      const url = new URL(event.url, address).href
      return !url.startsWith(folder) || OpenFiles.local(url)
    })
    const session = new CaseSession({ ...json, events: events?.map(event => ({ ...event })) }, this.url)
    const accounts = session.tracks.filter(track => track.kind === "observer")
    const recordings = await Promise.all(accounts.map(track => this.recordingAt(track.url)))
    if (session.url !== this.url) return
    const witnesses = new Map(accounts.map((track, i) => [track.event, recordings[i]?.observer]))
    accounts.forEach((track, i) => {
      const recording = recordings[i]
      if (!recording?.witnessReading && !recording?.interpretation) return
      track.recording = recording
      const reading = session.separateWitnessReading(track)
      if (!reading) return
      this.fetched.set(track.url, Promise.resolve(track.recording))
      this.fetched.set(reading.url, Promise.resolve(reading.recording))
    })
    this.kindFilter.reset()
    this.anchor = undefined
    this.json = session.json
    // A case an editor holds with no address of its own has none to give: nothing to share (see OpenFiles.local).
    this.byId("share").hidden = OpenFiles.local(this.url)
    this.entries = CaseElement.inTime((session.json.events ?? []).map(event => this.entryOf(event, witnesses.get(event))).filter((entry): entry is CaseEntry => entry !== undefined))
    this.shown.clear()
    this.folded.clear()
    this.openEvents.replaceChildren()
    this.draw()
    // The analysis already shown is of the case now read; asked for by the page, it is shown in place of what is open.
    if (this.analysisShown() || this.hasAttribute(SHOW_ANALYSIS_ATTRIBUTE)) void this.showAnalysis(true)
    // Everything at once where the page asked for it (a demo of a case shows all of it), else the first observation, as the editor opens
    // on one: a case shown with nothing in it says nothing.
    const asked = this.asked(this.getAttribute(OPEN_EVENTS_ATTRIBUTE))
    if (asked.length > 0) {
      for (const at of asked) await this.open(at)
      return
    }
    const first = this.firstObservation()
    if (first >= 0) void this.open(first)
  }

  /** The events in the order of time, as the case editor lists them (see CaseTimeline.inTime). */
  private static inTime(entries: CaseEntry[]): CaseEntry[] {
    const byId = new Map(entries.filter(entry => entry.event.id !== undefined).map(entry => [entry.event.id, entry]))
    return CaseTimeline.inTime(entries, {
      when: entry => entry.when,
      kind: entry => entry.kind,
      read: entry => [entry.event.interpretationOf].flat().map(id => id === undefined ? undefined : byId.get(id))
        .filter((account): account is CaseEntry => account !== undefined)
    }).map(({ item }) => item)
  }

  private entryOf(event: CaseEventJson, witness?: AgentRef): CaseEntry | undefined {
    if (typeof event.url !== "string" || event.url === "") return undefined
    const kind = event.eventType === CaseFile.INTERVIEW_EVENT ? "interview"
      : event.eventType === CaseFile.SIGHTING_EVENT ? (event.interpretationOf === undefined ? "observation" : "reading")
        : undefined
    if (!kind) return undefined
    return {
      event, kind, witness,
      url: new URL(event.url, this.url ?? location.href).href,
      title: this.said.read(event.title as SaidText | undefined) ?? event.id ?? "",
      when: String(event.time ?? "")
    }
  }

  /** The recordings of the case read so far, by address: each read once, whatever asks for it. */
  private readonly fetched = new Map<string, Promise<SightingRecordingJson | undefined>>()

  private readonly readRecording = async (url: string): Promise<unknown> => {
    if (url === this.url) return this.json
    return (await this.fetched.get(url)) ?? SightingFetch.recording(url)
  }

  private recordingAt(url: string): Promise<SightingRecordingJson | undefined> {
    let known = this.fetched.get(url)
    if (!known) {
      known = SightingFetch.recording(url).then(json => json as SightingRecordingJson, () => undefined)
      this.fetched.set(url, known)
    }
    return known
  }

  /** The recording of the event of the case with the `id`. */
  private recordingOfEvent(id: string): Promise<SightingRecordingJson | undefined> {
    const entry = this.entries.find(candidate => candidate.event.id === id)
    return entry?.url ? this.recordingAt(entry.url) : Promise.resolve(undefined)
  }

  /** The account a reading reads, among the case's events: what the player has to be pointed at to replay that reading. */
  private accountOf(entry: CaseEntry): CaseEntry | undefined {
    return this.accountsOf(entry)[0]
  }

  /** Every account a reading reads, among the case's events, in the order of time. */
  private accountsOf(entry: CaseEntry): CaseEntry[] {
    // A reading, of the observation it reads; an interview, of whom it was held with (see CaseTimeline.grouped).
    const ids = [entry.kind === "interview" ? entry.event.interviewOf : entry.event.interpretationOf].flat().filter((id): id is string => id !== undefined)
    return this.entries.filter(other => other.kind === "observation" && ids.includes(other.event.id ?? ""))
  }


  /**
   * The editor on the case itself, its events listed: the pencil of the case edits the case. What is open below has a pencil of its own,
   * on its player, for that observation or that reading.
   */
  private editorUrl(): string | undefined {
    if (!this.url) return undefined
    const editor = new URL("/edit/", location.href)
    editor.searchParams.set("file", this.url)
    return editor.href
  }

  /** Opens the event at `at` alone: whatever else was open is put away. */
  private async only(at: number): Promise<void> {
    this.anchor = at
    this.leaveAnalysis()
    const kept = this.turn(at)
    for (const other of [...this.shown.keys()]) if (other !== at) this.shut(other)
    if (!kept) await this.open(at)
  }

  /**
   * Turns the player already open to the recording at `at` (a witness's, or a reading of one), rather than building another: going from one
   * reading to the next put a blank player in the page, flashing white, while the new one made its scene from nothing. Whether one was turned.
   */
  private turn(at: number): boolean {
    const entry = this.entries[at]
    if (!entry?.url || this.shown.has(at) || (entry.kind !== "observation" && entry.kind !== "reading")) return false
    const [was, block] = [...this.shown.entries()].find(([index, other]) => {
      const kind = this.entries[index]?.kind
      return (kind === "observation" || kind === "reading") && other.querySelector(SIGHTING_ELEMENT_NAME)
    }) ?? []
    const player = block?.querySelector(SIGHTING_ELEMENT_NAME) as SightingElement | null | undefined
    if (was === undefined || !block || !player) return false
    this.shown.delete(was)
    this.shown.set(at, block)
    block.dataset.at = String(at)
    // A reading before the account it reads: asked while the account on show is another, the reading is not among its own and changes
    // nothing; the account then opens on it (see SightingElement.selectObserver). A witness's recording before the reading is let go, for
    // the same reason: let go first, the account on show would come back for a moment.
    if (entry.kind === "reading") {
      player.setAttribute(INTERPRETATION_ATTRIBUTE, entry.url)
      player.setAttribute(OBSERVER_ATTRIBUTE, this.accountOf(entry)?.url ?? entry.url)
    } else {
      player.setAttribute(OBSERVER_ATTRIBUTE, entry.url)
      player.removeAttribute(INTERPRETATION_ATTRIBUTE)
    }
    this.order()
    this.draw()
    window.setTimeout(() => this.markCitedMoments(), 300)
    this.announceOpen()
    return true
  }

  private anchor?: number

  /** The visible order includes grouping, folds, kind filters and search. Keep the
   * original anchor while Shift extends or contracts the range in either direction. */
  private async selectCard(at: number, event?: MouseEvent): Promise<void> {
    const additive = event?.ctrlKey || event?.metaKey
    if (!additive && !event?.shiftKey) return this.only(at)
    this.leaveAnalysis()
    if (!event?.shiftKey) {
      this.anchor = at
      if (this.shown.has(at)) {
        this.shut(at)
        if (!this.shown.size) this.showRender(false)
      } else await this.open(at)
      return
    }
    const visible = [...this.byId("case-events").querySelectorAll<HTMLElement>(":scope > .event-card:not([hidden])")]
      .map(card => Number(card.dataset.at))
    if (this.anchor === undefined || !visible.includes(this.anchor)) {
      this.anchor = visible.find(index => this.shown.has(index)) ?? at
    }
    const start = visible.indexOf(this.anchor)
    const end = visible.indexOf(at)
    if (end < 0) return
    const range = new Set(visible.slice(Math.min(start, end), Math.max(start, end) + 1))
    if (!additive) for (const index of this.shown.keys()) {
      if (!range.has(index)) this.shut(index, false)
    }
    await Promise.all([...range].map(index => this.open(index, false)))
    this.order()
    this.draw()
    this.markCitedMoments()
    this.announceOpen()
  }

  /**
   * Shows the event at `at` under the chronology: a recording in a player of its own, an interview in the dialogue reader, which is
   * fetched only now. Several events stay open together — an observation beside the interview it was given in is the whole point.
   */
  private async open(at: number, refresh = true): Promise<void> {
    const entry = this.entries[at]
    if (!entry || !entry.url || this.shown.has(at)) return
    const block = document.createElement("section")
    block.className = "open-event"
    block.dataset.at = String(at)
    // A player names its own observation on its toolbar; the dialogue reader names nothing, so the block says which interview it is.
    if (entry.kind === "interview") {
      const title = document.createElement("p")
      title.className = "open-title"
      title.textContent = entry.title
      block.append(title)
    }
    if (entry.kind === "interview") {
      const { register, PLAYABLE_ATTRIBUTE, INTERVIEW_PLAYING_EVENT } = await import("./InterviewElement.js")
      register()
      const reader = document.createElement("rr0-interview") as HTMLElement & { revealAt?: (s: number, of?: string) => number | undefined,
        shownName?: (id: string) => string | undefined,
        shownPlayer?: (id: string) => ShownReplay | undefined }
      // What a turn shows the witness is named as the case names it, not by its id: the transcript does not hold the case's titles.
      reader.shownName = id => this.entries.find(candidate => candidate.event.id === id)?.title
      // And replayed in its turn as the interview plays, as the case's player would replay it.
      reader.shownPlayer = id => {
        const shown = this.entries.find(candidate => candidate.event.id === id)
        if (!shown?.url) return undefined
        const replay = new (customElements.get(SIGHTING_ELEMENT_NAME) as typeof SightingElement)()
        replay.readRecording = this.readRecording
        replay.setAttribute(CASE_NAMED_ATTRIBUTE, "")
        replay.setAttribute(HIDE_PICKERS_ATTRIBUTE, "")
        replay.setAttribute("src", this.url ?? "")
        replay.setAttribute(OBSERVER_ATTRIBUTE, ((shown.kind === "reading" ? this.accountOf(shown) : undefined) ?? shown).url ?? "")
        if (shown.kind === "reading") replay.setAttribute(INTERPRETATION_ATTRIBUTE, shown.url)
        return replay
      }
      // Heard, not only read: its recording, or without one its transcript read aloud by a voice of the device's.
      reader.setAttribute(PLAYABLE_ATTRIBUTE, "")
      // Its Play beside its title, which stays in view while its dialogue scrolls: what plays can be stopped from wherever the reader is.
      const title = block.querySelector<HTMLElement>(".open-title")
      if (title) {
        const play = document.createElement("button")
        play.type = "button"
        play.className = "open-play"
        play.hidden = true
        play.addEventListener("click", () => (reader as unknown as { togglePlay(): void }).togglePlay())
        reader.addEventListener(INTERVIEW_PLAYING_EVENT, event => {
          const playing = (event as CustomEvent<{ playing: boolean }>).detail.playing
          play.hidden = !(reader as unknown as { canPlay: boolean }).canPlay
          play.innerHTML = playing ? PlayerIcons.PAUSE : PlayerIcons.PLAY
          const label = playing ? this.messages?.interviewPause ?? "Pause" : this.messages?.interviewPlay ?? "Play"
          play.title = label
          play.setAttribute("aria-label", label)
        })
        const name = document.createElement("span")
        name.textContent = title.textContent
        name.className = "open-name"
        // Its sources at the right of its title, beside its Play: at hand without taking the dialogue's place.
        title.replaceChildren(name, (reader as unknown as { sourcesButton: HTMLElement }).sourcesButton, play)
      }
      reader.setAttribute("src", entry.url)
      block.append(reader)
      // Opened while a replay is under way, it starts where that replay stands rather than at the top of the transcript.
      window.setTimeout(() => {
        this.followReplay()
        this.markCitedMoments()
      }, 300)
    } else {
      const player = new (customElements.get(SIGHTING_ELEMENT_NAME) as typeof SightingElement)()
      // Pointed at the case, not at the file alone: a recording read from its case carries the case's readings and its other witnesses.
      player.readRecording = this.readRecording
      player.setAttribute(CASE_NAMED_ATTRIBUTE, "")
      // While the history is on show, it is the way through the case: this player's own pickers would say it a second time.
      player.toggleAttribute(HIDE_PICKERS_ATTRIBUTE, this.timelineShown())
      if (this.startPending) {
        this.startPending = false
        for (const option of CaseElement.START) {
          const asked = this.getAttribute(option)
          if (asked !== null) player.setAttribute(option, asked)
        }
      }
      player.setAttribute("src", this.url ?? "")
      // By its address: the id of an event of the case is not what the player looked for (it reads the witness's own id, a file name or a
      // rank), so two recordings of one witness both opened on the first.
      //
      // A reading is not one of the player's entries — those are the case's accounts — it is an interpretation OF one. So it opens the
      // account it reads and asks for itself among that account's readings; otherwise opening a reading showed an account instead.
      const read = entry.kind === "reading" ? this.accountOf(entry) : undefined
      player.setAttribute(OBSERVER_ATTRIBUTE, (read ?? entry).url ?? "")
      if (entry.kind === "reading") player.setAttribute(INTERPRETATION_ATTRIBUTE, entry.url)
      // After it is in the document, not before: an option that opens something (the information panel is a popover) cannot act on an
      // element nobody has inserted yet, and threw where it tried.
      queueMicrotask(() => {
        for (const option of CaseElement.PASSED_ON) {
          const asked = this.getAttribute(option)
          if (asked !== null) player.setAttribute(option, asked)
        }
      })
      // What a page around this element listens for, as it would on the player itself: the wrapper is not a wall.
      player.addEventListener(OBSERVER_CHANGE_EVENT, event => {
        this.dispatchEvent(new CustomEvent(OBSERVER_CHANGE_EVENT, { detail: (event as CustomEvent).detail }))
        this.follow(block, player)
      })
      // Another reading picked in the player is another event of the case open: the share dialog and the page's address have to say it.
      player.addEventListener(INTERPRETATION_CHANGE_EVENT, () => this.follow(block, player))
      // Picked from the menu of a witness: brought into view when it is already open beside, else the player turns to it itself (see follow).
      player.addEventListener(WITNESS_OPEN_EVENT, event => {
        const { url } = (event as CustomEvent<WitnessOpenDetail>).detail
        const beside = [...this.shown].find(([at, other]) => other !== block && this.entries[at]?.url === url)?.[1]
        if (!beside) return
        event.preventDefault()
        beside.scrollIntoView?.({ block: "nearest", behavior: "smooth" })
      })
      const item = document.createElement("div")
      item.slot = "case-item-title"
      item.className = "open-item"
      const title = document.createElement("span")
      title.className = "crumb-title"
      item.append(title)
      player.append(item)
      block.append(player)
      // The hypotheses weighed for this observation by the HVS protocol, under it (see HvsElement): an evaluation is an observation's.
      const json = this.json
      if (entry.kind === "observation" && entry.event.id !== undefined && json && ((json.elements?.length ?? 0) > 0 || (json.hvs?.hypotheses?.length ?? 0) > 0)) {
        const weighing = document.createElement(HvsElement.TAG) as HvsElement
        weighing.className = "open-hvs"
        weighing.onDemand = true
        block.append(weighing)
        weighing.show({ caseJson: () => json, recording: id => this.recordingOfEvent(id), account: entry.event.id })
        // Its detail, element by element, opened from its chip (given first: giving `hvs` draws the chips).
        player.hvsDetail = () => weighing.unfold()
        // Its headline on the player's strip, beside the matrix's (see SightingHypotheses), from the same loading as the table.
        player.hvs = () => weighing.weigh()
      }
    }
    const bar = document.createElement("div")
    bar.className = "open-heading"
    const meta = document.createElement("span")
    meta.className = "crumb-meta"
    const pill = document.createElement("span")
    pill.className = "kind-pill"
    const author = document.createElement("span")
    author.className = "crumb-by"
    meta.append(pill, author)
    bar.append(meta)
    // On the player's own row, beside its buttons; an interview has no such row.
    ;(block.querySelector(".open-item") ?? block).prepend(bar)
    this.shown.set(at, block)
    if (!refresh) return
    this.order()
    this.draw()
    if (entry.kind !== "interview") window.setTimeout(() => this.markCitedMoments(), 300)
    this.announceOpen()
  }

  /**
   * Files the player of `block` under the event it shows now: the reading picked in its menu, else the witness's recording. A player opened on
   * one reading and turned to another by its own menu went on being shared, and its event marked in the history, as the one it opened on.
   */
  private follow(block: HTMLElement, player: SightingElement): void {
    const was = Number(block.dataset.at)
    const reading = player.shownReadingUrl
    const account = player.shownRecordingUrl
    const same = (url: string | undefined, other: string | undefined) => url !== undefined && other !== undefined
      && new URL(url, this.url ?? location.href).href === new URL(other, this.url ?? location.href).href
    const at = reading
      ? this.entries.findIndex(entry => entry.kind === "reading" && same(entry.url, reading))
      : this.entries.findIndex(entry => entry.kind === "observation" && same(entry.url, account))
    if (at < 0 || at === was || this.shown.get(was) !== block || this.shown.has(at)) return
    this.shown.delete(was)
    this.shown.set(at, block)
    block.dataset.at = String(at)
    // What the player was asked to open on follows what it shows: asked again (by being moved in the page, say), it would put back the
    // reading it was opened on, which wins over what is chosen (see SightingElement.offerInterpretations).
    const entry = this.entries[at]!
    if (entry.kind === "reading") player.setAttribute(INTERPRETATION_ATTRIBUTE, entry.url!)
    else {
      player.removeAttribute(INTERPRETATION_ATTRIBUTE)
      if (entry.url) player.setAttribute(OBSERVER_ATTRIBUTE, entry.url)
    }
    this.order()
    this.draw()
    this.announceOpen()
  }

  /** Tells the page around what is open now (see OPEN_CHANGE_EVENT). */
  private announceOpen(): void {
    this.dispatchEvent(new CustomEvent(OPEN_CHANGE_EVENT, { detail: { events: this.openKeys(), analysis: this.analysisShown(), render: this.renderShown() || this.analysisShown() } }))
  }

  /**
   * Shows, in every dialogue open, the passage that tells of where a replay stands. `block` is the one that moved; with none, the first
   * player open is taken, which is what an interview opened in the middle of a replay needs to catch up with it.
   */
  private followReplay(block?: HTMLElement): HTMLElement | undefined {
    const moved = block ?? [...this.shown.values()].find(other => other.querySelector(SIGHTING_ELEMENT_NAME))
    const at = moved ? Number(moved.dataset.at) : NaN
    const entry = Number.isNaN(at) ? undefined : this.entries[at]
    const player = moved?.querySelector(SIGHTING_ELEMENT_NAME) as SightingElement | null
    if (!entry || !player) return undefined
    for (const [index, other] of this.shown) {
      if (this.entries[index]?.kind !== "interview") continue
      const reader = other.querySelector("rr0-interview") as (HTMLElement & { revealAt?: (s: number, of?: string) => number | undefined }) | null
      // The reader shows a passage once and stays there while the replay is still inside it (see InterviewElement.revealAt).
      reader?.revealAt?.(player.playedSeconds, entry.event.id)
    }
    return moved
  }

  /**
   * Puts on each player's bar the moments its observation is cited at, from every interview of the case: a reader sees from the bar alone
   * where the witness said something about, and goes there in one click. Not only from the dialogues open beside it, as they first were:
   * an observation opened alone (Saint-Lô's, its interview shut) showed none.
   */
  private markCitedMoments(): void {
    void this.markCitedMomentsOf(++this.citedToken)
  }

  private citedToken = 0
  /** The transcripts of the case's interviews, by their address, each read once (see markCitedMoments). */
  private readonly transcripts = new Map<string, Promise<{ interviewOf?: string | string[], segments?: unknown[] } | undefined>>()

  private transcriptOf(entry: CaseEntry): Promise<{ interviewOf?: string | string[], segments?: unknown[] } | undefined> {
    const url = entry.url
    if (!url) return Promise.resolve(undefined)
    let read = this.transcripts.get(url)
    if (!read) {
      // Whatever goes wrong reading it, a fetch that fails before it even starts included, is a transcript not read: no marks from it.
      read = (async () => {
        try {
          const response = await fetch(url)
          return response.ok ? await response.json() as { interviewOf?: string | string[], segments?: unknown[] } : undefined
        } catch {
          return undefined
        }
      })()
      this.transcripts.set(url, read)
    }
    return read
  }

  private async markCitedMomentsOf(token: number): Promise<void> {
    // Asked a moment after an event opened: a reader taken off the page since has no bar to mark.
    if (!this.isConnected) return
    const interviews = this.entries.filter(entry => entry.kind === "interview")
    const observed = [...this.shown.keys()].some(index => this.entries[index]?.kind !== "interview")
    if (interviews.length === 0 || !observed) {
      for (const block of this.shown.values()) {
        const player = block.querySelector(SIGHTING_ELEMENT_NAME) as SightingElement | null
        if (player) player.citedMoments = []
      }
      return
    }
    const [{ InterviewFile }, transcripts] = await Promise.all([
      import("../engine/persistence/interviewJson.js"),
      Promise.all(interviews.map(interview => this.transcriptOf(interview)))
    ])
    if (token !== this.citedToken) return
    for (const [index, block] of this.shown) {
      const entry = this.entries[index]
      const player = block.querySelector(SIGHTING_ELEMENT_NAME) as SightingElement | null
      if (!entry || !player) continue
      const id = entry.event.id
      const moments: CitedMoment[] = []
      if (id !== undefined) interviews.forEach((interview, at) => {
        const json = transcripts[at]
        if (!json || !Array.isArray(json.segments)) return
        // An interview's file may not say whom it was held with: the case's event does.
        const held = { ...json, interviewOf: json.interviewOf ?? interview.event.interviewOf } as Parameters<typeof InterviewFile.passagesAbout>[0]
        // Pressed, the mark opens the interview beside the replay, which it then follows to the passage (see followReplay), the replay put
        // back at the moment once the interview is open.
        const index = this.entries.indexOf(interview)
        for (const passage of InterviewFile.passagesAbout(held, id)) {
          const open = () => void (async () => {
            if (!this.shown.has(index)) await this.open(index)
            // This very player, without naming its account: named, the player loads it again (see SightingElement.seekTo), back at 0.
            player.seekTo(passage.at)
            // Its transcript may still be on its way: followed again once it has come.
            for (const after of [300, 1200]) window.setTimeout(() => this.followReplay(), after)
          })()
          moments.push({ at: passage.at, ...InterviewFile.cited(held, passage, title => this.said.read(title), interview.title, this.messages?.colon ?? ": "), open })
        }
      })
      player.citedMoments = moments.sort((a, b) => a.at - b.at)
    }
  }

  private shut(at: number, refresh = true): void {
    this.shown.get(at)?.remove()
    this.shown.delete(at)
    if (!refresh) return
    this.markCitedMoments()
    this.draw()
    this.announceOpen()
  }

  /**
   * What is open, in the history's order: the order they were opened in is the reader's doing, not the case's. Moved only when that
   * order changes: put back in the page, a player is read again.
   */
  private order(): void {
    const rank = new Map(this.listed().map(({ index }, place) => [index, place]))
    const blocks = [...this.shown.entries()].sort(([a], [b]) => (rank.get(a) ?? a) - (rank.get(b) ?? b)).map(([, block]) => block)
    if (blocks.length === this.openEvents.children.length && blocks.every((block, place) => this.openEvents.children[place] === block)) return
    // Only what is out of place is moved, the rest left where it is: laid out all again, a player taken out and put back started its
    // replay over (an interview opened beside it from a mark of its bar put it back at 0). Moved without being taken out where the
    // browser can (moveBefore), the replay it holds then going on.
    const list = this.openEvents as HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void }
    for (const child of [...list.children]) if (!blocks.includes(child as HTMLElement)) child.remove()
    blocks.forEach((block, place) => {
      const there = list.children[place] ?? null
      if (there === block) return
      if (typeof list.moveBefore === "function" && block.isConnected && block.parentNode === list) list.moveBefore(block, there)
      else list.insertBefore(block, there)
    })
  }

  /** The events as the history lists them: in the order of time, or each reading under the observation it reads (see grouping). */
  private listed(filtered = false): { item: CaseEntry, index: number, under?: CaseEntry }[] {
    const inTime = this.entries.map((item, index) => ({ item, index })).filter(({ item }) => !filtered || this.kindFilter.has(item.kind))
    if (!this.grouping) return inTime
    return CaseTimeline.grouped(inTime, { kind: entry => entry.kind, read: entry => this.accountsOf(entry) })
  }

  /** Takes the observation `sighting` names to `at` seconds, opening it when it was shut: what a passage of an interview leads to. */
  private async seekObservation(at: number, sighting?: string): Promise<void> {
    const index = this.entries.findIndex(entry => entry.kind !== "interview"
      && (entry.event.id === sighting || (sighting !== undefined && entry.url?.endsWith(`/${sighting}.json`))))
    const shown = index >= 0 ? index : this.entries.findIndex(entry => entry.kind !== "interview")
    if (shown < 0) return
    this.leaveAnalysis()
    if (!this.shown.has(shown)) await this.open(shown)
    const player = this.shown.get(shown)?.querySelector(SIGHTING_ELEMENT_NAME) as SightingElement | null
    player?.seekTo(at, sighting)
    this.shown.get(shown)?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }

  /** The names an event's authors go by, the last two joined by the language's own word. */
  private entryAuthor(entry: CaseEntry): string {
    return (entry.witness && this.authors([entry.witness])) || this.authors(entry.event.by)
  }

  private authors(by: AgentRef[] | undefined): string {
    const m = this.messages
    const names = (by ?? []).map(agent => "people" in agent ? agent.people : "org" in agent ? agent.org
      : (this.said.read((agent as { title?: unknown }).title as SaidText | undefined) ?? "")).filter(name => name !== "")
    if (names.length < 2 || !m) return names.join(", ")
    return `${names.slice(0, -1).join(", ")} ${m.linkAnd} ${names[names.length - 1]}`
  }

  /** The events the entry at `at` names: what a reading reads, what an observation was told in. */
  private linkedTo(entry: CaseEntry): { heading: string, to: number[] } | undefined {
    const m = this.messages
    if (!m) return undefined
    if (entry.kind === "reading") {
      const ids = [entry.event.interpretationOf].flat().filter((id): id is string => id !== undefined)
      const to = this.entries.map((other, index) => ids.includes(other.event.id ?? "") ? index : -1).filter(index => index >= 0)
      return to.length > 0 ? { heading: m.readingOf, to } : undefined
    }
    if (entry.kind === "observation") {
      const to = this.entries.map((other, index) => other.kind === "interview"
        && [other.event.interviewOf].flat().includes(entry.event.id) ? index : -1).filter(index => index >= 0)
      return to.length > 0 ? { heading: m.passagesHeading, to } : undefined
    }
    return undefined
  }

  private draw(): void {
    const m = this.messages
    const json = this.json
    if (!m || !json) return
    for (const [at, block] of this.shown) {
      const entry = this.entries[at]
      const heading = block.querySelector<HTMLElement>(".open-heading")
      if (!heading || !entry) continue
      const pill = heading.querySelector<HTMLElement>(".kind-pill")!
      pill.dataset.kind = entry.kind
      pill.textContent = CaseTimeline.kindLabel(entry.kind, m)
      const author = heading.querySelector<HTMLElement>(".crumb-by")!
      const by = this.entryAuthor(entry)
      author.hidden = !by
      author.textContent = by ? [m.byAuthor, by].join(" ") : ""
      const title = block.querySelector<HTMLElement>(".crumb-title")
      if (title) title.textContent = entry.title === by ? "" : entry.title
    }
    this.byId("case-kind").textContent = m.caseHeading
    this.byId("case-id").textContent = json.id ?? ""
    this.byId("case-title").textContent = this.said.read(json.title as SaidText | undefined) ?? ""
    // What the case says of itself is behind the i, as a recording's is behind the player's own: a reader who wants it asks for it.
    const summary = this.said.read((json as { summary?: unknown }).summary as SaidText | undefined) ?? ""
    const summaryElement = this.byId("case-summary")
    summaryElement.textContent = summary
    const info = this.byId("info")
    info.hidden = summary === ""
    info.title = m.caseSummary
    info.setAttribute("aria-label", m.caseSummary)
    if (summary === "") this.showSummary(false)
    this.byId("events-heading").textContent = m.eventsHeading
    // What is open is a simulation (an observation, a reading) or a transcript; both open together, the rule alone parts them from the list.
    const transcripts = new Set([...this.shown.keys()].map(at => this.entries[at]?.kind === "interview"))
    this.byId("render-heading").textContent = transcripts.size !== 1 ? "" : transcripts.has(true) ? m.transcriptHeading : m.renderHeading
    this.byId("events-icon").innerHTML = Icons.FOLDER
    const history = this.byId("timeline-button")
    history.title = m.showHistory
    history.setAttribute("aria-label", m.showHistory)
    const render = this.byId("render-button")
    render.title = m.showRender
    render.setAttribute("aria-label", m.showRender)
    const analysis = this.byId("analysis-button")
    analysis.title = m.analysis
    analysis.setAttribute("aria-label", m.analysis)
    const share = this.byId("share")
    share.title = m.shareCase
    share.setAttribute("aria-label", m.shareCase)
    const edit = this.byId("edit")
    edit.title = m.editCase
    edit.setAttribute("aria-label", m.editCase)
    const group = this.byId("group-readings")
    group.title = m.groupReadings
    group.setAttribute("aria-label", m.groupReadings)
    this.columns.label(m.resizeColumns)
    group.setAttribute("aria-pressed", String(this.grouping))
    group.hidden = !this.entries.some(entry => entry.kind === "reading" || (entry.kind === "interview" && this.accountsOf(entry).length > 0))
    this.kindFilter.render(this.byId("event-filter"), this.entries.map(entry => entry.kind), m, () => this.draw())
    const listed = this.listed(true)
    const readingsOf = (account: CaseEntry) => listed.filter(({ under }) => under === account).length
    const accountAt = new Map(this.entries.map((entry, at) => [entry, at]))
    this.timeline.render(listed
      // Folded, an observation still shows those of its readings that are open: what is looked at stays in the history, lit. And none is
      // folded away while the history is searched: a reading that holds what is looked for is found where it is.
      .filter(({ index, under }) => under === undefined || this.query.trim() !== "" || !this.folded.has(accountAt.get(under)!) || this.shown.has(index))
      .map(({ item, index, under }) => {
        const card = this.card(item, index, under, new Set(listed.filter(other => other.under === item).map(other => other.index)))
        const count = this.grouping && item.kind === "observation" ? readingsOf(item) : 0
        return count > 0 ? { ...card, readings: { count, folded: this.folded.has(index) } } : card
      }), m)
    const search = this.byId("events-search") as HTMLInputElement
    search.placeholder = m.searchEvents
    search.setAttribute("aria-label", m.searchEvents)
    search.hidden = false
    const found = this.timeline.search(this.query)
    const none = this.byId("events-none")
    none.textContent = m.noEventFound
    none.hidden = this.query.trim() === "" || found > 0
  }

  /**
   * What the card of the entry at `index` says: its kind, its name, its date, what it names and who made it. Set under the observation
   * `under` whose data it replays, it no longer names that one, where it stands says it; the others it compares it with are what it is
   * "also about", not what it is a reading of.
   */
  private card(entry: CaseEntry, index: number, under?: CaseEntry, grouped?: ReadonlySet<number>): CaseTimelineCard {
    const linked = this.linkedTo(entry)
    // Nor, of an observation, the interviews set under it (`grouped`): where they stand says it.
    const to = (linked?.to ?? []).filter(other => this.entries[other] !== under && !grouped?.has(other))
    const heading = under ? this.messages!.alsoAbout : linked?.heading ?? ""
    return {
      at: index, kind: entry.kind, title: entry.title, meta: entry.when.replace("T", " "), open: this.shown.has(index),
      ...(to.length > 0 ? { links: { heading, to: to.map(other => ({ at: other, title: this.entries[other].title })) } } : {}),
      by: this.entryAuthor(entry),
      ...(under ? { nested: true } : {})
    }
  }

  /** The door a page uses, the same the player offers: fetch this case and show it. */
  async loadFromSrc(url: string): Promise<void> {
    await this.load(url)
    // Its first player read too, as a player's own loadFromSrc is: the page plays it next, and a player with no recording yet does not.
    await this.player?.loaded
  }

  /** The scene of the first player open, for a page that starts the replay itself. */
  get scene(): unknown {
    return (this.players()[0] as unknown as { scene?: unknown })?.scene
  }

  /** Every player open, in the order of time. */
  private players(): SightingElement[] {
    return [...this.shown.entries()].sort(([a], [b]) => a - b)
      .map(([, block]) => block.querySelector(SIGHTING_ELEMENT_NAME) as SightingElement | null)
      .filter((player): player is SightingElement => player !== null)
  }

  /** The recording the first player open is showing: what a page around this element reads, as it would off a player. */
  get sightingData(): unknown {
    return this.players()[0]?.sightingData
  }

  /** What is open, as OPEN_EVENTS_ATTRIBUTE says it (see openKeys): for the case to be read again as it is looked at (see ReadEditSwitch.reread). */
  get openedKeys(): string {
    return this.openKeys()
  }

  /** The first player open, for a page that has to reach one (the share dialog, a start time). */
  get player(): SightingElement | undefined {
    return this.players()[0]
  }
}

export function register(): void {
  if (!customElements.get(CASE_ELEMENT_NAME)) customElements.define(CASE_ELEMENT_NAME, CaseElement)
}
