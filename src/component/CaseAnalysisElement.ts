import type { CaseJson, CaseEventJson } from "../engine/persistence/caseJson.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import type { InterviewJson } from "../engine/persistence/interviewJson.js"
import type { OrientationExport, OrientationOrigin, OrientationProvider, OrientationRequest, OrientationResults } from "../engine/orientation/OrientationProvider.js"
import { OrientationRequests } from "../engine/orientation/OrientationRequests.js"
import type { DataSource } from "../engine/source/DataSource.js"
import { ModuleRegistry } from "../modules/ModuleRegistry.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { UFO_SUPPORTED_LANGUAGES, type UfoLanguage } from "./messages/index.js"
import { caseAnalysisMessages, type CaseAnalysisMessages } from "./messages/CaseAnalysisMessages.js"
import { ReadingSensitivityElement } from "./ReadingSensitivityElement.js"
import { ReadingsComparisonElement, type ComparedReading } from "./ReadingsComparisonElement.js"
import { HvsElement } from "./HvsElement.js"
import { CaseExportElement } from "./CaseExportElement.js"
import type { CaseReportSource } from "./CaseReportExport.js"
import { OrientationsElement, register as registerOrientations } from "./OrientationsElement.js"

/** What the host of a case gives its analysis: the case as it stands, and how to read and open what it lists (see CaseElement, CaseEditorElement). */
export interface CaseAnalysisSource {
  caseJson(): CaseJson
  /** The case's readings, their recordings loaded when `load` (see ReadingsComparisonElement): each opens its reading where the host shows it. */
  readings(load: boolean): Promise<ComparedReading[]>
  /** The recording of the event of the case with this `id`, as it stands; undefined when it cannot be had. */
  recording(id: string): Promise<SightingRecordingJson | undefined>
  /** The transcript of an interview of the case; undefined when it cannot be read. */
  interview(event: CaseEventJson): Promise<InterviewJson | undefined>
  /** Opens the observation of an account event, where the host shows them. */
  openAccount(id: string): void
  /** What a report of the case is made from (see CaseExportElement). */
  report(): Promise<CaseReportSource>
  /** What each event of the case is called, by its `id`. */
  labels(): ReadonlyMap<string, string>
}

/** What one tool of a module made of the case, kept while the page lives: drawn again as it was when the analysis is shown again. */
interface ToolState {
  request?: OrientationRequest
  unread?: string[]
  exported?: OrientationExport
  results?: OrientationResults
  error?: string
  busy?: boolean
}

/**
 * The analysis of a case: what bears on the whole case rather than on one of its events, gathered in a page of its own instead of under its
 * history (dicté 2026-12-16 : « déplacer tout ce qui est analyse dans une page dédiée »). Its readings compared, each a link to its reading;
 * the hypotheses weighed by the HVS protocol; what the tools of the reader's modules make of the case (see OrientationProvider), apart from what
 * the simulation finds; and the case's report.
 *
 * Loaded only when it is asked for: the case's reader and editor import it then, and nothing of it before.
 */
export class CaseAnalysisElement extends HTMLElement {
  static readonly TAG = "rr0-case-analysis"

  private static readonly CSS = `
:host { display: block; font: 14px/1.45 var(--rr0-sans, var(--sans, system-ui, sans-serif)); color: inherit; }
:host([hidden]) { display: none; }
.head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 4px; }
h2 { margin: 0; font: 600 18px/1.3 var(--rr0-sans, var(--sans, system-ui, sans-serif)); }
.head rr0-case-export { margin-left: auto; }
.intro, .empty { margin: 0 0 14px; opacity: .75; }
.part { margin: 0 0 18px; }
.tool { margin: 0 0 18px; padding: 10px 12px; border: 1px solid color-mix(in srgb, currentColor 18%, transparent); border-radius: 10px; }
.tool h3 { margin: 0 0 2px; font: 600 12px/1.4 var(--rr0-sans, var(--sans, system-ui, sans-serif)); letter-spacing: .08em; text-transform: uppercase; opacity: .8; }
.credit { margin: 0 0 8px; font-size: 12px; opacity: .65; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0; }
button.pill { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 14px; border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 999px; background: transparent; color: inherit; font: 600 13px/1 inherit; cursor: pointer; }
button.pill:hover, button.pill:focus-visible { background: color-mix(in srgb, currentColor 9%, transparent); }
button.pill:disabled { opacity: .5; cursor: default; }
/* The report's export wears the same pill, its button being its own (see CaseExportElement). */
rr0-case-export::part(button) { height: 30px; gap: 6px; padding: 0 14px; border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 999px; background: transparent; color: inherit; font: 600 13px/1 var(--rr0-sans, var(--sans, system-ui, sans-serif)); cursor: pointer; }
rr0-case-export::part(button):hover { background: color-mix(in srgb, currentColor 9%, transparent); }
.note { margin: 4px 0; font-size: 13px; opacity: .8; }
.error { margin: 4px 0; font-size: 13px; color: var(--error, #d93025); }
.profile { margin: 10px 0 0; }
.profile h4 { margin: 0 0 2px; font-size: 13px; }
.episodes { margin: 0 0 4px; font-size: 12px; opacity: .75; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: 13px; }
th, td { padding: 3px 8px; border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); text-align: left; vertical-align: top; }
th { font-weight: 600; opacity: .75; white-space: nowrap; }
td.codes { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; white-space: nowrap; }
td.unknown { opacity: .55; font-style: italic; }
td[data-origin] { white-space: nowrap; }
td[data-origin="said"] { color: var(--ok, #2e8b3e); }
td[data-origin="drawn"] { color: var(--warn, #b45309); }
rr0-orientations { margin-top: 10px; }
`

  /** What the host gives: set before the element is shown. */
  source?: CaseAnalysisSource

  private messages?: CaseAnalysisMessages
  private language: UfoLanguage = "en"
  private readonly tools = new Map<string, ToolState>()
  private readonly providers = new Map<DataSource<OrientationProvider>, OrientationProvider>()
  private readonly sensitivity = document.createElement("section")
  private readonly comparison = ReadingsComparisonElement.create()
  private readonly hvs: HvsElement
  private readonly export: CaseExportElement
  private readonly toolsFrame = document.createElement("div")
  private readonly onModules = (event: Event) => {
    if ((event as CustomEvent).detail === "orientation") this.drawTools()
  }
  /** Resolved once the page is drawn in the reader's language. */
  ready: Promise<void> = Promise.resolve()

  static register(): void {
    ReadingsComparisonElement.register()
    HvsElement.register()
    CaseExportElement.register()
    registerOrientations()
    if (!customElements.get(CaseAnalysisElement.TAG)) customElements.define(CaseAnalysisElement.TAG, CaseAnalysisElement)
  }

  static create(source: CaseAnalysisSource): CaseAnalysisElement {
    CaseAnalysisElement.register()
    const element = document.createElement(CaseAnalysisElement.TAG) as CaseAnalysisElement
    element.source = source
    return element
  }

  constructor() {
    super()
    this.attachShadow({ mode: "open" })
    this.hvs = document.createElement(HvsElement.TAG) as HvsElement
    this.export = document.createElement(CaseExportElement.TAG) as CaseExportElement
    this.export.setAttribute("variant", "pill")
    this.export.source = () => this.source!.report()
    this.sensitivity.className = "tool"
    this.sensitivity.tabIndex = -1
    this.comparison.onInspect = row => this.showSensitivity(row)
    this.comparison.className = "part"
    this.hvs.className = "part"
  }

  connectedCallback(): void {
    ModuleRegistry.changes.addEventListener("change", this.onModules)
    if (!this.messages) this.ready = this.loadLocale()
    else this.refresh()
  }

  disconnectedCallback(): void {
    ModuleRegistry.changes.removeEventListener("change", this.onModules)
  }

  private async loadLocale(): Promise<void> {
    this.language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    this.messages = await caseAnalysisMessages.load(this.language)
    this.refresh()
  }

  /**
   * Draws the analysis of the case as it stands: called each time it is shown, the case having changed in between (an editor's). What a tool
   * coded is kept, and said to be stale where its recording changed since (see OrientationsElement).
   */
  refresh(): void {
    const m = this.messages
    const source = this.source
    if (!m || !source) return
    const style = document.createElement("style")
    style.textContent = CaseAnalysisElement.CSS
    const head = document.createElement("div")
    head.className = "head"
    const heading = document.createElement("h2")
    heading.textContent = m.heading
    head.append(heading, this.export)
    const intro = document.createElement("p")
    intro.className = "intro"
    intro.textContent = m.intro
    // Opened from the start: this page is asked for to be read, unlike the table under a history that most readers scrolled past.
    void source.readings(false).then(rows => {
      this.comparison.show(rows, () => source.readings(true))
      this.comparison.unfold()
      this.drawEmpty()
    })
    this.hvs.show({ caseJson: () => source.caseJson(), recording: id => source.recording(id), open: id => source.openAccount(id) })
    this.sensitivity.hidden = true
    this.sensitivity.replaceChildren()
    this.shadowRoot!.replaceChildren(style, head, intro, this.sensitivity, this.comparison, this.hvs, this.toolsFrame)
    this.drawTools()
  }

  showSensitivity(row: ComparedReading): void {
    const heading = document.createElement("h3")
    heading.textContent = [row.title, row.witness].filter(Boolean).join(" — ")
    const detail = ReadingSensitivityElement.create()
    detail.expanded = true
    detail.show(row.account, row.reading)
    this.sensitivity.replaceChildren(heading, detail)
    this.sensitivity.hidden = false
    this.sensitivity.setAttribute("aria-label", heading.textContent)
    this.sensitivity.focus({ preventScroll: true })
    this.sensitivity.scrollIntoView?.({ block: "nearest" })
  }

  /** Says so when there is nothing to show: no reading, no weighing, no tool. */
  private drawEmpty(): void {
    const m = this.messages
    if (!m) return
    const nothing = this.comparison.hidden && this.hvs.hidden && ModuleRegistry.point("orientation").sources.length === 0
    let note = this.shadowRoot!.querySelector<HTMLElement>(".empty")
    if (!nothing) {
      note?.remove()
      return
    }
    if (!note) {
      note = document.createElement("p")
      note.className = "empty"
      this.shadowRoot!.querySelector(".intro")!.after(note)
    }
    note.textContent = m.empty
  }

  private providerOf(source: DataSource<OrientationProvider>): OrientationProvider {
    let provider = this.providers.get(source)
    if (!provider) this.providers.set(source, provider = source.create())
    return provider
  }

  /** One part per tool of statistical orientation the reader's modules bring (see OrientationProvider): none is built in. */
  private drawTools(): void {
    const m = this.messages
    const host = this.source
    if (!m || !host) return
    const sources = ModuleRegistry.point("orientation").sources
    this.toolsFrame.replaceChildren(...sources.map(source => this.toolPart(source, m)))
    this.drawEmpty()
  }

  private toolPart(source: DataSource<OrientationProvider>, m: CaseAnalysisMessages): HTMLElement {
    const state = this.tools.get(source.id) ?? {}
    this.tools.set(source.id, state)
    const part = document.createElement("section")
    part.className = "tool"
    part.dataset.tool = source.id
    const title = document.createElement("h3")
    title.textContent = source.name
    const credit = document.createElement("p")
    credit.className = "credit"
    credit.textContent = source.credit
    const actions = document.createElement("div")
    actions.className = "actions"
    const code = this.pill(state.busy ? m.coding : m.code, () => void this.code(source))
    code.dataset.action = "code"
    code.disabled = state.busy === true
    actions.append(code)
    if (state.exported) {
      const exported = state.exported
      const download = this.pill(m.download, () => this.download(exported))
      download.dataset.action = "download"
      actions.append(download)
    }
    const read = this.pill(m.readResults, () => picker.click())
    read.dataset.action = "results"
    const picker = document.createElement("input")
    picker.type = "file"
    picker.accept = ".json,.csv,.txt,application/json,text/*"
    picker.hidden = true
    picker.addEventListener("change", () => {
      const file = picker.files?.[0]
      if (file) void file.text().then(text => this.readResults(source, text))
    })
    actions.append(read, picker)
    part.append(title, credit, actions)
    if (state.error) part.append(this.note(state.error, "error"))
    if (state.request && state.request.accounts.length === 0) part.append(this.note(m.noAccount))
    if (state.unread && state.unread.length > 0) part.append(this.note(m.unread.replace("{events}", state.unread.map(id => this.labelOf(id)).join(", "))))
    if (state.exported) for (const coding of state.exported.codings) part.append(this.codingTable(coding, m))
    if (state.results) {
      const shown = document.createElement(OrientationsElement.TAG) as OrientationsElement
      shown.setAttribute("lang", this.language)
      shown.labels = this.source!.labels()
      if (state.request) shown.digests = OrientationRequests.digests(state.request)
      shown.results = [state.results]
      part.append(shown)
    }
    return part
  }

  /** What was coded for one profile, value by value, with where each came from: for a person to check before anything is sent. */
  private codingTable(coding: OrientationExport["codings"][number], m: CaseAnalysisMessages): HTMLElement {
    const block = document.createElement("div")
    block.className = "profile"
    block.dataset.profile = coding.profile
    const title = document.createElement("h4")
    title.textContent = m.profile.replace("{profile}", this.labelOf(coding.profile))
    const episodes = document.createElement("p")
    episodes.className = "episodes"
    episodes.textContent = `${m.episodes} ${coding.episodes.map(episode => `${this.labelOf(episode.event)}${episode.within ? ` [${episode.within[0]} s, ${episode.within[1]} s)` : ""}`).join(", ")}`
    const table = document.createElement("table")
    const head = table.insertRow()
    for (const label of [m.field, m.codes, m.origin, m.basis]) {
      const cell = document.createElement("th")
      cell.textContent = label
      head.append(cell)
    }
    for (const value of coding.values) {
      const row = table.insertRow()
      row.dataset.field = value.field
      row.insertCell().textContent = value.field
      const codes = row.insertCell()
      const known = value.codes.filter((code): code is string => code !== null)
      codes.className = known.length > 0 ? "codes" : "codes unknown"
      codes.textContent = known.length > 0 ? known.join(" | ") : m.unknown
      const origin = row.insertCell()
      if (value.origin) origin.dataset.origin = value.origin
      origin.textContent = value.origin ? this.originText(value.origin, m) : ""
      if (value.from) origin.title = value.from
      row.insertCell().textContent = value.said ? `« ${value.said} »` : value.why ?? ""
    }
    const scroll = document.createElement("div")
    scroll.className = "scroll"
    scroll.append(table)
    block.append(title, episodes, scroll)
    return block
  }

  private originText(origin: OrientationOrigin, m: CaseAnalysisMessages): string {
    return origin === "said" ? m.originSaid : origin === "stated" ? m.originStated : m.originDrawn
  }

  private labelOf(id: string): string {
    return this.source?.labels().get(id) ?? id
  }

  /** Codes the case as it stands for the tool: its observations read where the host has them, an editor's as they are being edited. */
  private async code(source: DataSource<OrientationProvider>): Promise<void> {
    const host = this.source
    const state = this.tools.get(source.id)!
    if (!host || state.busy) return
    state.busy = true
    state.error = undefined
    this.drawTools()
    try {
      const json = host.caseJson()
      const { request, unread } = await OrientationRequests.of(json, {
        recording: async event => event.id === undefined ? undefined : host.recording(event.id),
        interview: event => host.interview(event)
      })
      state.request = request
      state.unread = unread
      state.exported = request.accounts.length > 0 ? await this.providerOf(source).exportCase(request) : undefined
    } catch (error) {
      state.error = this.messages!.codeFailed.replace("{error}", error instanceof Error ? error.message : String(error))
    } finally {
      state.busy = false
      this.drawTools()
    }
  }

  private async readResults(source: DataSource<OrientationProvider>, text: string): Promise<void> {
    const state = this.tools.get(source.id)!
    try {
      state.results = await this.providerOf(source).readResults(text)
      state.error = undefined
    } catch (error) {
      state.error = this.messages!.resultsFailed.replace("{error}", error instanceof Error ? error.message : String(error))
    }
    this.drawTools()
  }

  private download(exported: OrientationExport): void {
    const url = URL.createObjectURL(new Blob([exported.text], { type: exported.mediaType }))
    const link = document.createElement("a")
    link.href = url
    link.download = exported.fileName
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  private pill(label: string, act: () => void): HTMLButtonElement {
    const button = document.createElement("button")
    button.type = "button"
    button.className = "pill"
    button.textContent = label
    button.addEventListener("click", act)
    return button
  }

  private note(text: string, kind: "note" | "error" = "note"): HTMLElement {
    const note = document.createElement("p")
    note.className = kind
    note.textContent = text
    if (kind === "error") note.setAttribute("role", "alert")
    return note
  }
}
