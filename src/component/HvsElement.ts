import { EditorTheme } from "./EditorTheme.js"
import { Hvs, type HvsHypothesisResult, type HvsReading, type HvsResult, type HvsScore } from "../engine/assessment/hvs/Hvs.js"
import { Iqi, type IqiRating } from "../engine/assessment/hvs/Iqi.js"
import type { CaseElementJson, HvsHypothesisJson } from "../engine/assessment/hvs/HvsJson.js"
import { SaidTexts, type SaidText } from "../engine/model/SaidText.js"
import { CaseFile, type CaseEventJson, type CaseJson } from "../engine/persistence/caseJson.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import { Provenance } from "../engine/persistence/Provenance.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { InterpretationKinds } from "../modules/interpretations/InterpretationKind.js"
import { InterpretationRegistry } from "../modules/interpretations/interpretationSources.js"
import { HintElement } from "./HintElement.js"
import { ReadingSensitivityElement } from "./ReadingSensitivityElement.js"
import type { HvsMessages } from "./messages/HvsMessages.js"
import { HVS_MESSAGES, UFO_SUPPORTED_LANGUAGES, type UfoLanguage } from "./messages/index.js"

/** What the HVS table is given of a case: the case, how to load the recordings of its events, and what it is shown for. */
export interface HvsInput {
  caseJson: () => CaseJson
  /** The recording of the event of the case with this `id`, as written; undefined when it cannot be had. */
  recording: (eventId: string) => Promise<SightingRecordingJson | undefined>
  /**
   * The `id` of the account event of the observation to evaluate. Absent, the table is the case's: one line per observation, what
   * dominates there, each opening that observation (see `open`).
   */
  account?: string
  /** Opens the observation of an account event, from the case's table. */
  open?: (account: string) => void
  /**
   * Chooses by hand the readings that test a hypothesis (undefined: back to those its phenomenon finds), in an editor: the table then
   * offers to. The host writes it in the case (see HvsHypothesisJson.readings) and shows the table again.
   */
  choose?: (hypothesis: string, readings: string[] | undefined) => void
}

/** A reading of the observation, as the table shows and weighs it. */
interface LoadedReading extends HvsReading {
  label: string
}

/**
 * A case's hypotheses weighed by Stéphane Baron's HVS protocol (see Hvs), for one observation: the rating of its account (IQI), its
 * elements and which hypothesis explains each, then each hypothesis's readings, coverage, plausibility and score with their envelopes.
 * Shown beside the candidates of the observation (see CandidatesView), which are Poher's: two ways of weighing the same hypotheses,
 * where the observation is. For the case as a whole, one line per observation.
 *
 * Folded until it is asked for: the recordings of the account and its readings are loaded then (a direction or a size a reading
 * reconstructs is settled by its confrontation with the account).
 */
export class HvsElement extends HTMLElement {
  static readonly TAG = "rr0-hvs"

  private static readonly CSS = `${EditorTheme.CHOICE_LABELS}
:host { display: block; font-size: 13px; line-height: 1.4; }
:host([hidden]) { display: none; }
summary { cursor: pointer; list-style-position: inside; font: 600 12px/1.4 var(--rr0-sans, system-ui, sans-serif); letter-spacing: .08em; text-transform: uppercase; opacity: .8; }
h4 { margin: 10px 0 4px; font-size: 12px; font-weight: 600; opacity: .8; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; width: max-content; min-width: 100%; }
/* What a row is stays where it is, the hypotheses scroll beside it: as many as there are, each a column of the elements' table and a row
   of the hypotheses'. Opaque, on the panel's own ground, so that what scrolls under them does not show through. */
table.elements th:nth-child(-n+3), table.elements td:nth-child(-n+3),
table.hypotheses th:nth-child(-n+2), table.hypotheses td:nth-child(-n+2) {
  position: sticky; z-index: 1; box-sizing: border-box; background: var(--rr0-hvs-ground, var(--ground-raised, Canvas));
}
table.elements :is(th, td):nth-child(1) { left: 0; width: 3em; min-width: 3em; }
table.elements :is(th, td):nth-child(2) { left: 3em; width: 12em; min-width: 12em; max-width: 12em; }
table.elements :is(th, td):nth-child(3) { left: 15em; width: 7.5em; min-width: 7.5em; box-shadow: inset -1px 0 color-mix(in srgb, currentColor 25%, transparent); }
table.elements :is(th, td):nth-child(n+4) { min-width: 5em; }
table.hypotheses :is(th, td):nth-child(1) { left: 0; width: 4em; min-width: 4em; }
table.hypotheses :is(th, td):nth-child(2) { left: 4em; width: 11em; min-width: 11em; max-width: 11em; box-shadow: inset -1px 0 color-mix(in srgb, currentColor 25%, transparent); }
th, td { padding: 4px 8px; border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); text-align: left; vertical-align: top; }
th { font-weight: 600; color: color-mix(in srgb, currentColor 75%, transparent); white-space: nowrap; }
td.number, td.mark { text-align: center; white-space: nowrap; font-variant-numeric: tabular-nums; }
td.number { text-align: right; }
td.mark[data-explained="true"] { color: var(--ok, #2e8b3e); }
td.mark[data-explained="false"] { color: color-mix(in srgb, currentColor 60%, transparent); }
td.mark[data-by="confrontation"] { font-weight: 700; }
td.mark[data-fitted] { color: var(--warn, #d9822b); }
tr[data-discriminating] td:first-child::after { content: " ◆"; font-size: 10px; opacity: .7; }
tr[data-counted="false"] td { color: color-mix(in srgb, currentColor 55%, transparent); }
tr[data-dominant] td { font-weight: 600; }
td.readings { min-width: 8em; }
td.readings .how { opacity: .65; font-size: 12px; }
.iqi { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; padding: 0; list-style: none; }
.iqi [data-suggested] .level { font-style: italic; }
.iqi .level { opacity: .85; }
.note { margin: 6px 0 0; opacity: .8; }
.note.warn { color: var(--warn, #d9822b); opacity: 1; }
.credit { margin: 8px 0 0; font-size: 12px; opacity: .7; }
.credit a { color: inherit; }
button.link { padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.choose { position: relative; display: inline-block; margin-top: 2px; }
.choose [popover] { margin: 0; padding: 8px 10px; border: 1px solid color-mix(in srgb, currentColor 25%, transparent); border-radius: 6px; background: Canvas; color: CanvasText; font: inherit; }
.choose label { display: block; white-space: nowrap; }
.choose .actions { margin-top: 6px; display: flex; gap: 8px; }
${HintElement.CSS}
`

  /**
   * The section of a host that folds it, and its title: in the observation editor, a sub-section like every other, folded by the
   * editor's own title (see SectionFolds), the table then drawing no fold of its own. It is hidden with the table, and titled in the
   * table's words.
   */
  frame?: { section: HTMLElement, title: HTMLElement }

  private frameWatch?: MutationObserver

  /** Draws the table again when its host's section is unfolded: what it loads, it loads then. */
  private watchFrame(): void {
    if (this.frameWatch || !this.frame) return
    this.frameWatch = new MutationObserver(() => {
      if (this.frame?.section.hasAttribute("data-unfolded") && this.loaded.size === 0) void this.loadRecordings()
    })
    this.frameWatch.observe(this.frame.section, { attributes: true, attributeFilter: ["data-unfolded"] })
  }

  private messages?: HvsMessages
  private language: UfoLanguage = "en"
  private said = new SaidTexts(["en"])
  private input?: HvsInput
  private opened = false
  /**
   * Shown only when asked for (see unfold), in the player: the chip of the observation states the weighing, and the table is its detail,
   * opened from the chip rather than standing under every observation beside it (dicté : « Ouverte par le chip »).
   */
  onDemand = false
  private asked = false

  /** Shows the table unfolded, where it is shown on demand, and brings it into view. */
  unfold(): void {
    this.asked = true
    this.opened = true
    this.draw()
    void this.loadRecordings()
    this.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }
  /** The observation's account and readings, once loaded, by the account's event id. */
  private loaded = new Map<string, { account?: SightingRecordingJson, readings: LoadedReading[] }>()

  static register(): void {
    if (!customElements.get(HvsElement.TAG)) customElements.define(HvsElement.TAG, HvsElement)
  }

  constructor() {
    super()
    this.attachShadow({ mode: "open" })
  }

  connectedCallback(): void {
    if (!this.messages) void this.loadLocale()
  }

  /** What to weigh. Called again when the case changes: what was loaded is loaded again when the table is open. */
  show(input: HvsInput | undefined): void {
    this.input = input
    this.loaded.clear()
    // A loading of the input before is left to end on its own, finding the input changed; the next ask starts its own.
    this.loadingNow = undefined
    this.draw()
    if (this.opened) void this.loadRecordings()
  }

  /** Draws the table again from what is loaded: after the case's text changed (a choice of readings, say), with nothing to load anew. */
  redraw(): void {
    this.draw()
  }

  private async loadLocale(): Promise<void> {
    const preferences = HostLocale.preferencesFor(this)
    const language = selectLocale(preferences, UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    this.messages = await HVS_MESSAGES.load(language)
    this.language = language
    this.said = new SaidTexts(preferences)
    this.draw()
  }

  /** The accounts of the case that have an id: what an observation is named by. */
  private static accounts(json: CaseJson): CaseEventJson[] {
    return (json.events ?? []).filter(event => event.eventType === CaseFile.SIGHTING_EVENT && event.interpretationOf === undefined && event.id !== undefined)
  }

  /** The reading events of the case that read the account `account`. */
  private static readingEvents(json: CaseJson, account: string): CaseEventJson[] {
    return (json.events ?? []).filter(event => event.eventType === CaseFile.SIGHTING_EVENT && event.id !== undefined
      && [event.interpretationOf].flat().includes(account))
  }

  /**
   * The weighing of the observation shown, loading what it needs if that is not done yet: what a host states elsewhere (the chips of the
   * observation, see SightingHypotheses), the table then drawn from the same loading when it is unfolded. Undefined for the case's table, or
   * a case that gives the protocol no hypothesis.
   */
  async weigh(): Promise<{ result: HvsResult, title: (id: string) => string } | undefined> {
    const input = this.input
    if (!input?.account || (input.caseJson().hvs?.hypotheses ?? []).length === 0) return undefined
    await this.loadRecordings()
    if (this.input !== input || !this.loaded.has(input.account)) return undefined
    const json = input.caseJson()
    const titles = new Map((json.hvs?.hypotheses ?? []).map(hypothesis => [hypothesis.id, this.titleOf(hypothesis)]))
    return { result: this.resultOf(json, input.account), title: id => titles.get(id) ?? id }
  }

  /** The loading under way, which a second ask waits for rather than starting another or returning before it is done. */
  private loadingNow?: Promise<void>

  /** The account and the readings of each observation shown, each reading with its phenomena and the confrontation it was put to. */
  private loadRecordings(): Promise<void> {
    if (this.loadingNow) return this.loadingNow
    const loading = this.loadOnce().finally(() => {
      if (this.loadingNow === loading) this.loadingNow = undefined
    })
    this.loadingNow = loading
    return loading
  }

  private async loadOnce(): Promise<void> {
    const input = this.input
    if (!input || this.loaded.size > 0) return
    const json = input.caseJson()
    const accounts = input.account !== undefined ? [input.account] : HvsElement.accounts(json).map(event => event.id!)
    const kinds = InterpretationRegistry.kinds()
    for (const id of accounts) {
      const account = await input.recording(id)
      const readings: LoadedReading[] = []
      for (const event of HvsElement.readingEvents(json, id)) {
        const recording = await input.recording(event.id!)
        if (!recording) continue
        // With the bodies its kinds compute (lanterns, balloons, drones…), from its plain values: a reading of them states none of its
        // own to confront.
        const interpretation = Provenance.strip(recording).recording.interpretation
        await InterpretationKinds.load(interpretation, kinds)
        const expanded = InterpretationKinds.expand(interpretation, kinds)
        const result = account ? ReadingSensitivityElement.resultOf(account, InterpretationKinds.computes(interpretation, kinds) ? { ...recording, interpretation: expanded } : recording) : undefined
        readings.push({
          id: event.id!,
          label: this.said.read(event.title as SaidText | undefined) ?? event.id!,
          phenomena: InterpretationKinds.phenomena(interpretation, kinds),
          ...(result ? { outcomes: result.outcomes } : {}),
          fitted: HvsElement.fittedOf(recording)
        })
      }
      if (this.input !== input) return
      this.loaded.set(id, { ...(account ? { account } : {}), readings })
    }
    this.draw()
  }

  /** The paths of a reading's values marked "fitted" (see HvsReading.fitted). */
  private static fittedOf(recording: unknown): string[] {
    const { provenance } = Provenance.strip(recording as never)
    return provenance.paths().filter(path => provenance.at(path)?.basis === "fitted")
  }

  private draw(): void {
    const m = this.messages
    const json = this.input?.caseJson()
    const elements = json?.elements ?? []
    const hypotheses = json?.hvs?.hypotheses ?? []
    this.hidden = !json || (elements.length === 0 && hypotheses.length === 0) || (this.onDemand && !this.asked)
    if (this.frame) this.frame.section.hidden = this.hidden
    if (!m || !json || this.hidden) {
      this.shadowRoot!.replaceChildren()
      return
    }
    const style = document.createElement("style")
    style.textContent = HvsElement.CSS
    if (this.frame) {
      // Folded by its host's title: its recordings are asked for the first time it is unfolded (see SectionFolds), not before.
      this.frame.title.replaceChildren(m.heading, HintElement.of(this.input?.account === undefined ? m.hintCase : m.hint))
      this.watchFrame()
      if (this.loaded.size === 0 && this.frame.section.hasAttribute("data-unfolded")) void this.loadRecordings()
      const body = document.createElement("div")
      body.append(...(this.loaded.size === 0 ? [this.paragraph(m.loading, "note")]
        : this.input!.account !== undefined ? this.observation(json, this.input!.account, m) : this.caseLines(json, m)), this.credit(json, m))
      this.shadowRoot!.replaceChildren(style, body)
      return
    }
    const details = document.createElement("details")
    details.open = this.opened
    details.addEventListener("toggle", () => {
      if (this.opened === details.open) return
      this.opened = details.open
      // Folded, a table shown on demand goes back to its chip.
      if (!details.open && this.onDemand) this.asked = false
      // Drawn at once from what is loaded: the chips of the observation may have loaded it all already (see weigh), and then the loading
      // asked for below has nothing to draw again; an open table stayed empty under its title.
      this.draw()
      if (details.open) void this.loadRecordings()
    })
    const summary = document.createElement("summary")
    summary.append(m.heading, HintElement.of(this.input?.account === undefined ? m.hintCase : m.hint))
    details.append(summary)
    if (this.opened) {
      const ready = this.loaded.size > 0
      details.append(...(!ready ? [this.paragraph(m.loading, "note")]
        : this.input!.account !== undefined ? this.observation(json, this.input!.account, m) : this.caseLines(json, m)))
      details.append(this.credit(json, m))
    }
    this.shadowRoot!.replaceChildren(style, details)
  }

  /** The weighing of the hypotheses against the observation `account`. */
  private resultOf(json: CaseJson, account: string): HvsResult {
    const single = HvsElement.accounts(json).length <= 1
    return Hvs.of(json.elements ?? [], json.hvs, account, this.loaded.get(account)?.readings ?? [], single)
  }

  /** One observation: its IQI, its elements and which hypothesis explains each, and the hypotheses weighed. */
  private observation(json: CaseJson, account: string, m: HvsMessages): HTMLElement[] {
    const single = HvsElement.accounts(json).length <= 1
    const elements = Hvs.elementsOf(json.elements ?? [], account, single)
    const hypotheses = json.hvs?.hypotheses ?? []
    const result = this.resultOf(json, account)
    const loaded = this.loaded.get(account)
    const interviewed = (json.events ?? []).some(event => event.eventType === CaseFile.INTERVIEW_EVENT && [event.interviewOf].flat().includes(account))
    const parts: HTMLElement[] = [this.heading(m.iqi.heading),
      this.iqiList(Iqi.of(json.hvs?.observations?.[account]?.iqi, loaded?.account ? [loaded.account] : [], interviewed), m)]
    parts.push(this.heading(m.elements.heading))
    if (elements.length === 0) {
      parts.push(this.paragraph(m.noElements, "note"))
    } else {
      if (!json.elementsSealed) parts.push(this.paragraph(m.notSealed, "note warn"))
      parts.push(this.elementsTable(elements, hypotheses, result, m))
    }
    const unassigned = Hvs.unassigned(json.elements ?? [], single)
    if (unassigned.length > 0) parts.push(this.paragraph(m.unassigned.replace("{ids}", unassigned.map(element => element.id).join(", ")), "note warn"))
    parts.push(this.heading(m.hypotheses.heading))
    parts.push(hypotheses.length === 0 ? this.paragraph(m.noHypotheses, "note") : this.hypothesesTable(hypotheses, result, loaded?.readings ?? [], m))
    return parts
  }

  /** The case: one line per observation, what dominates there and its score, each opening the observation. */
  private caseLines(json: CaseJson, m: HvsMessages): HTMLElement[] {
    const hypotheses = json.hvs?.hypotheses ?? []
    const list = document.createElement("ul")
    list.className = "observations"
    for (const event of HvsElement.accounts(json)) {
      const result = this.resultOf(json, event.id!)
      const item = document.createElement("li")
      const name = this.said.read(event.title as SaidText | undefined) ?? event.id!
      if (this.input?.open) {
        const link = document.createElement("button")
        link.type = "button"
        link.className = "link"
        link.textContent = name
        link.addEventListener("click", () => this.input?.open?.(event.id!))
        item.append(link)
      } else {
        item.append(name)
      }
      const dominant = result.hypotheses.find(found => found.dominant)
      const hypothesis = dominant ? hypotheses.find(candidate => candidate.id === dominant.id) : undefined
      const number = new Intl.NumberFormat(this.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      const verdict = !dominant || !hypothesis ? m.caseLine.none
        : m.caseLine.dominant.replace("{hypothesis}", hypothesis.code ? `${hypothesis.code} ${this.titleOf(hypothesis)}` : this.titleOf(hypothesis))
          .replace("{hvs}", dominant.hvs ? number.format(dominant.hvs.preferred) : "–")
      const [before, after = ""] = m.caseLine.item.replace("{verdict}", verdict).split("{observation}")
      const named = item.firstChild!
      item.replaceChildren(before, named, after)
      list.append(item)
    }
    return [this.paragraph(m.caseLine.intro, "note"), list]
  }

  private credit(json: CaseJson, m: HvsMessages): HTMLElement {
    const credit = document.createElement("p")
    credit.className = "credit"
    // Named without a link for now: the reference of the protocol on HAL said in November 2026 (hal-05662047) leads nowhere, and its
    // author has been asked for the right one.
    credit.append(m.credit.replace("{protocol}", json.hvs?.protocol ?? ""), json.hvs?.taxonomy ? ` · ${m.taxonomy.replace("{taxonomy}", json.hvs.taxonomy)}` : "")
    return credit
  }

  private iqiList(ratings: IqiRating[], m: HvsMessages): HTMLElement {
    const list = document.createElement("ul")
    list.className = "iqi"
    for (const rating of ratings) {
      const item = document.createElement("li")
      const level = document.createElement("span")
      level.className = "level"
      level.textContent = rating.level ? m.iqi.levels[rating.level] : m.iqi.unrated
      if (rating.suggested) {
        item.dataset.suggested = ""
        level.title = m.iqi.suggested
      }
      const [before, after = ""] = m.iqi.item.replace("{group}", m.iqi.groups[rating.group]).split("{level}")
      item.append(before, level, after)
      list.append(item)
    }
    const total = Iqi.total(ratings)
    if (total.of > 0) {
      const item = document.createElement("li")
      const number = new Intl.NumberFormat(this.language, { maximumFractionDigits: 1 })
      item.textContent = `IQI ${m.iqi.total.replace("{sum}", number.format(total.sum)).replace("{of}", String(total.of))}`
      list.append(item)
    }
    return list
  }

  private elementsTable(elements: CaseElementJson[], hypotheses: HvsHypothesisJson[], result: HvsResult, m: HvsMessages): HTMLElement {
    const e = m.elements
    const table = document.createElement("table")
    table.className = "elements"
    const head = table.createTHead().insertRow()
    for (const label of [e.id, e.element, e.status, ...hypotheses.map(hypothesis => hypothesis.code ?? this.titleOf(hypothesis))]) {
      const cell = document.createElement("th")
      cell.scope = "col"
      cell.textContent = label
      head.append(cell)
    }
    const body = table.createTBody()
    for (const element of elements) {
      const row = body.insertRow()
      const counted = result.counted.includes(element.id)
      row.dataset.counted = String(counted)
      if (result.discriminating.includes(element.id)) {
        row.dataset.discriminating = ""
        row.title = e.discriminating
      }
      row.insertCell().textContent = element.id
      row.insertCell().textContent = this.said.read(element.title) ?? ""
      row.insertCell().textContent = e.statuses[element.status]
      for (const found of result.hypotheses) {
        const cell = row.insertCell()
        cell.className = "mark"
        const explanation = found.explanations[element.id]
        if (!explanation) continue
        cell.dataset.explained = String(explanation.explained)
        cell.dataset.by = explanation.by
        if (explanation.fitted) cell.dataset.fitted = ""
        cell.textContent = explanation.explained ? "✓" : explanation.fitted ? "≈" : "✗"
        const how = explanation.by === "confrontation"
          ? explanation.explained ? e.explainedByReading : explanation.fitted ? e.fittedOnly : e.notExplainedByReading
          : explanation.explained ? e.explainedDeclared : e.notExplainedDeclared
        cell.title = explanation.readings ? `${how} · ${e.variants.replace("{n}", String(explanation.readings))}` : how
      }
    }
    return this.scrolling(table)
  }

  private hypothesesTable(hypotheses: HvsHypothesisJson[], result: HvsResult, readings: LoadedReading[], m: HvsMessages): HTMLElement {
    const h = m.hypotheses
    const table = document.createElement("table")
    table.className = "hypotheses"
    const head = table.createTHead().insertRow()
    for (const label of [h.code, h.hypothesis, h.readings, h.csRaw, h.csDiscriminating, h.ps, h.hvs, h.standing]) {
      const cell = document.createElement("th")
      cell.scope = "col"
      cell.textContent = label
      if (label === h.standing) cell.title = h.admissibleHint
      head.append(cell)
    }
    const body = table.createTBody()
    hypotheses.forEach((hypothesis, index) => {
      const found = result.hypotheses[index]
      const row = body.insertRow()
      if (found.dominant) row.dataset.dominant = ""
      row.insertCell().textContent = hypothesis.code ?? ""
      row.insertCell().textContent = this.titleOf(hypothesis)
      this.readingsCell(row.insertCell(), hypothesis, found, readings, m)
      this.scoreCell(row, found.csRaw, m)
      this.scoreCell(row, found.csDiscriminating, m)
      const ps = this.scoreCell(row, found.ps, m)
      const notes = [
        ...(found.geometric ? [h.geometric] : []),
        ...(found.missing ? [h.missing.replace("{names}", found.missing.map(name => h.ratings[name as keyof typeof h.ratings] ?? name).join(", "))] : [])
      ]
      if (notes.length) ps.title = notes.join(" · ")
      this.scoreCell(row, found.hvs, m)
      const standing = row.insertCell()
      standing.textContent = this.standingOf(found, m)
      standing.title = h.admissibleHint
    })
    return this.scrolling(table)
  }

  /** The readings that test a hypothesis there, how they were found, and, in an editor, the way to choose them. */
  private readingsCell(cell: HTMLTableCellElement, hypothesis: HvsHypothesisJson, found: HvsHypothesisResult, readings: LoadedReading[], m: HvsMessages): void {
    const h = m.hypotheses
    cell.className = "readings"
    const names = found.readings.map(id => readings.find(reading => reading.id === id)?.label ?? id)
    cell.append(names.length > 0 ? names.join(", ") : h.noReading)
    const how = document.createElement("div")
    how.className = "how"
    const phenomena = [hypothesis.phenomenon ?? []].flat()
    how.textContent = found.linkedBy === "chosen" ? h.chosen : phenomena.length > 0 ? h.byPhenomenon.replace("{phenomenon}", phenomena.join(" + ")) : h.noPhenomenon
    cell.append(how)
    const choose = this.input?.choose
    if (!choose || readings.length === 0) return
    const wrap = document.createElement("span")
    wrap.className = "choose"
    const button = document.createElement("button")
    button.type = "button"
    button.className = "link"
    button.textContent = h.choose
    const popover = document.createElement("div")
    popover.popover = "auto"
    const boxes = readings.map(reading => {
      const label = document.createElement("label")
      const box = document.createElement("input")
      box.type = "checkbox"
      box.value = reading.id
      box.checked = found.readings.includes(reading.id)
      label.append(box, " ", reading.label)
      popover.append(label)
      return box
    })
    const actions = document.createElement("div")
    actions.className = "actions"
    const keep = document.createElement("button")
    keep.type = "button"
    keep.textContent = h.keepChoice
    keep.addEventListener("click", () => {
      popover.hidePopover()
      choose(hypothesis.id, boxes.filter(box => box.checked).map(box => box.value))
    })
    actions.append(keep)
    if (hypothesis.readings !== undefined) {
      const automatic = document.createElement("button")
      automatic.type = "button"
      automatic.textContent = h.automatic
      automatic.addEventListener("click", () => {
        popover.hidePopover()
        choose(hypothesis.id, undefined)
      })
      actions.append(automatic)
    }
    popover.append(actions)
    button.addEventListener("click", () => popover.togglePopover())
    wrap.append(button, popover)
    cell.append(wrap)
  }

  private scoreCell(row: HTMLTableRowElement, score: HvsScore | undefined, m: HvsMessages): HTMLTableCellElement {
    const cell = row.insertCell()
    cell.className = "number"
    if (!score) {
      cell.textContent = "–"
      return cell
    }
    const number = new Intl.NumberFormat(this.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const [low, high] = score.envelope
    cell.textContent = low === high && low === score.preferred ? number.format(score.preferred)
      : m.hypotheses.score.replace("{preferred}", number.format(score.preferred)).replace("{low}", number.format(low)).replace("{high}", number.format(high))
    return cell
  }

  private standingOf(found: HvsHypothesisResult, m: HvsMessages): string {
    const h = m.hypotheses
    const words = [found.admissible ? h.admissible : h.notAdmissible]
    if (found.dominant) words.push(h.dominant)
    if (found.milestone) words.push(h[found.milestone])
    return words.join(", ")
  }

  private titleOf(hypothesis: HvsHypothesisJson): string {
    return this.said.read(hypothesis.title as SaidText | undefined) ?? hypothesis.id
  }

  private heading(text: string): HTMLElement {
    const heading = document.createElement("h4")
    heading.textContent = text
    return heading
  }

  private paragraph(text: string, className: string): HTMLElement {
    const paragraph = document.createElement("p")
    paragraph.className = className
    paragraph.textContent = text
    return paragraph
  }

  private scrolling(table: HTMLTableElement): HTMLElement {
    const scroll = document.createElement("div")
    scroll.className = "scroll"
    scroll.append(table)
    return scroll
  }
}
