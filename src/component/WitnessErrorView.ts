import { EditorTheme } from "./EditorTheme.js"
import { HintElement } from "./HintElement.js"
import { BasisInputElement, register as registerBasisInput, type BasisEntry, type BasisSourceMessages, type SourceChoices } from "./BasisInputElement.js"
import type { WitnessErrorMessages } from "./messages/WitnessErrorMessages.js"
import type { Sighting } from "../engine/model/Sighting.js"
import type { WitnessConditions, WitnessExposure, WitnessWord } from "../engine/model/Account.js"
import { Provenance, type Basis } from "../engine/persistence/Provenance.js"
import { WitnessError } from "../engine/witness/WitnessError.js"
import type { ErrorKind, ErrorLaw, ErrorModel } from "../engine/witness/WitnessError.js"
import { computeBodyPosition, sightingTimeToDate } from "../engine/astronomy/CelestialPositions.js"

/** What the view needs of the editor that holds it. */
export interface WitnessErrorHost {
  readonly sighting: Sighting
  /** The view's words, none before the editor's have come: nothing is drawn until then. */
  messages(): WitnessErrorMessages | undefined
  /** Something the author did changed the recording: it is touched, and goes into the history. */
  changed(): void
  /** The observer's conditions were edited: the account is to keep them (see Account.conditions). */
  conditionsChanged(conditions: WitnessConditions | undefined): void
  /** The recording as it would be written, for the value a basis is said about. */
  recordingJson(): unknown
  /** The model or the observer's conditions changed: whatever reads the laws reads them again (the confrontation, the candidates). */
  lawsChanged(): void
  /** The words and the lists the basis window needs to say what a value RESTS on (see BasisInputElement): none before the editor's words
   * have come, and no interviews outside a case. */
  valueSources?(): { messages: BasisSourceMessages, choices: SourceChoices } | undefined
}

/** A field whose value an observer gave: its basis is said, and its error too when the studies measured one of its kind. */
export interface WitnessField {
  /** The kind of its error, for the law under it: none for a value whose error nobody measured (a colour, a halo), which has its basis only. */
  kind?: ErrorKind
  /** The element its label and value stand in (see the form-section labels of sightingEditorTemplate). */
  label: HTMLElement
  /** What fires when the author types in it, for the basis to expire. */
  input: HTMLElement
  /** Where its provenance is kept (see Provenance), or undefined while it has no value to keep one about. */
  path(): string | undefined
  /** Its value, in the unit of its kind: none asked of a field without a kind. */
  value?(): number | undefined
  /**
   * What the value shown stands on when it is not all at its path: worked out of it and of something else (an altitude above the sea,
   * the ground's height under the observer from a relief model plus their height above it, which is what the path holds). Shown in
   * place of what the path says when that is stronger, since a value is no stronger than what it was worked out from; a change of basis
   * is still said at the path.
   */
  derived?(): BasisEntry | undefined
  /** Whether its name is masculine, for its basis to agree with it (see BasisInputElement.masculine). */
  masculine?: boolean
}

/**
 * The error model of the witness in the editor (see the design handoff, §6, and docs/witness-error-model.md):
 *
 * - on each value an observer gave, a mark of its basis — hidden at rest, shown on hover or while the field is the one edited, and
 *   always when the basis is not "stated" — which opens a window where it is said how the value was obtained (its basis, `how`, the
 *   reason); a value typed again goes back to "stated", and says so;
 * - under each, the law of its error, read-only, in the field's unit, with the status of the lead it comes from: no "±" is ever typed;
 * - for the observer, the conditions of their account and of their seeing, the Moon gauge and the parameters tying their errors.
 */
export class WitnessErrorView {
  static readonly CSS = `${BasisInputElement.CSS}${HintElement.CSS}${EditorTheme.CHOICE_LABELS}
:is(label, .field)[data-basis="assumed"] :is(input, .edtf-field input) { font-style: italic; }
/* A field with its basis: its name and its pill, on a line of their own above the value and its unit, as every other field's
   name is (see BasisInputElement.labelled), and what is said of the value under them all, the law or an output ("0.1× the Moon").
   Left of the value, as they once were, the fields of a row no longer stood level with those without a basis (the Duration beside the
   time zone, a start date under a name squeezed onto two lines beside the end date). */
.app .form-section > :is(label, .field):has(> .basis-label > rr0-input-basis) > .basis-label { flex: 1 0 100%; min-width: 0; }
/* Its pill right after the name, as a word qualifying it ("Altitude déduite"), not on a line of its own under it: under it, it put the
   field a line lower than those of its row without one. */
.app .form-section > :is(label, .field) > .basis-label:has(> rr0-input-basis) { flex-direction: row; flex-wrap: wrap; align-items: baseline; column-gap: .35em; }
.app .form-section > :is(label, .field):has(> .basis-label > rr0-input-basis) > :is(.law, output) { flex: 1 0 100%; }
.law:empty { display: none; }
.law { flex: 1 0 100%; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; font: 400 12px/1.4 var(--sans); color: var(--ink-dim); }
.law-symbol { color: var(--glow-dim); font-weight: 700; }
.law-reset { color: var(--glow); }
.lead-status { user-select: none; padding: 0 7px; border-radius: 6px; font: 600 11px/1.6 var(--sans); color: var(--ink); background: var(--neutral-bg); }
.lead-status[data-status="individual"] { background: light-dark(rgba(31, 122, 68, .14), rgba(143, 215, 164, .16)); }
.lead-status:is([data-status="argued"], [data-status="single"]) { background: var(--warn-bg); }
.lead-status[data-status="contested"] { background: var(--error-bg); }
.moon-gauge { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 16px; align-items: start; grid-column: 1 / -1; }
.moon-picture { position: relative; width: 150px; height: 150px; border-radius: 10px; background: #0b1020; }
.moon-picture svg { display: block; }
.moon-picture span { position: absolute; left: 8px; bottom: 6px; font: 500 10px/1 var(--mono); color: #a3adc2; }
.moon-side { display: flex; flex-direction: column; gap: 8px; }
.moon-side .note { margin: 0; padding: 8px 10px; border-radius: 8px; background: var(--neutral-bg); font-size: 13px; color: var(--ink-dim); }
.section-head { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.section-head .model-pick { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.3 var(--sans); color: var(--ink-dim); }
.section-intro { grid-column: 1 / -1; margin: 0; font-size: 13px; color: var(--ink-dim); }
.parameter-rows { grid-column: 1 / -1; display: grid; gap: 6px; }
/* Its own rows only: a ParameterForm names its rows the same, and these, laid on them, crushed a set's label under its ticks (a body's
   "Stands for the shapes"). */
.parameter-rows > .parameter-row { display: grid; grid-template-columns: minmax(10em, auto) minmax(0, 1fr) auto; gap: 4px 14px; align-items: baseline; padding: 10px 14px;
  border: 1px solid var(--line-strong); border-radius: 10px; background: var(--ground); }
.parameter-rows > .parameter-row strong { font-size: 14px; }
.parameter-rows > .parameter-row .scope { color: var(--ink-faint); font-size: 13px; }
.extrapolation { grid-column: 1 / -1; margin: 0; padding: 8px 10px; border-radius: 8px; background: var(--warn-bg); font-size: 13px; color: var(--ink); }
@container (max-width: 640px) { .moon-gauge { grid-template-columns: minmax(0, 1fr); } .parameter-rows > .parameter-row { grid-template-columns: minmax(0, 1fr) auto; } }
`

  private readonly fields: WitnessField[] = []
  private model: ErrorModel = WitnessError.MODELS[0]
  private readonly sections: HTMLElement[] = []
  /** What the observer's sections were last made from (see renderObserver). */
  private observerShown?: { messages: unknown, model: unknown, conditions: string }

  constructor(private readonly host: WitnessErrorHost) {
    registerBasisInput()
  }

  // -- Fields -----------------------------------------------------------------------------------------------------------------------

  /** Puts the basis mark and the law on `field`. */
  attach(field: WitnessField): void {
    this.fields.push(field)
    const mark = document.createElement(BasisInputElement.TAG) as BasisInputElement
    mark.masculine = field.masculine === true
    mark.addEventListener("basischange", event => this.said(field, (event as CustomEvent<{ entry?: BasisEntry }>).detail.entry))
    // Its name with the pill under it, the two left of the value: the one way a field with a basis is laid out.
    const name = field.label.firstElementChild
    if (name) {
      const after = name.nextSibling
      field.label.insertBefore(BasisInputElement.labelled(name, mark), after)
    } else field.label.prepend(mark)
    // Under it, the law of its error, or, for a field without one, only the word that its basis went back to "stated".
    const law = document.createElement("span")
    law.className = "law"
    field.label.append(law)
    // A value typed again is the author's: what was said of the one before no longer holds, and the mark says so.
    field.input.addEventListener("input", () => this.retyped(field))
    field.input.addEventListener("change", () => this.retyped(field))
  }

  /** Says again, on every field, what its basis is and the law of its error, and the observer's own sections. */
  refresh(): void {
    this.refreshFields()
    this.renderObserver()
    this.host.lawsChanged()
  }

  /** The error model picked (see WitnessError.MODELS). */
  get errorModel(): ErrorModel {
    return this.model
  }

  /** Says again, on every field, what its basis is and the law of its error: what follows the playhead. */
  refreshFields(): void {
    for (const field of this.fields) this.refreshField(field)
  }

  private entryOf(field: WitnessField) {
    const path = field.path()
    return path === undefined ? undefined : this.host.sighting.provenance.at(path)
  }

  private refreshField(field: WitnessField, reset?: Basis): void {
    const m = this.host.messages()
    if (!m) return
    const said = this.entryOf(field)
    const derived = field.derived?.()
    const entry = derived && Provenance.weaker(derived.basis, said?.basis ?? "stated") ? derived : said
    const basis: Basis = entry?.basis ?? "stated"
    const mark = field.label.querySelector<BasisInputElement>(BasisInputElement.TAG)!
    // Said again in the words of the moment, as the rest of the mark is.
    mark.hows = (field.kind ? WitnessError.HOW[field.kind] : []).map(value => ({ value, label: m.how[value] ?? value }))
    mark.messages = { title: m.basisTitle, basis: m.basis, basisMasculine: m.basisMasculine, basisField: m.basisField, howField: m.howField, rationaleField: m.rationaleField }
    const sources = this.host.valueSources?.()
    mark.sourceMessages = sources?.messages
    mark.choices = sources?.choices ?? {}
    mark.entry = entry
    mark.hidden = field.path() === undefined
    field.label.dataset.basis = basis
    const kind = field.kind
    const law = field.label.querySelector<HTMLElement>(":scope > .law")!
    if (reset) {
      this.showLaw(law, [Object.assign(document.createElement("span"), { className: "law-reset", textContent: m.basisReset.replace("{basis}", m.basis[reset]) })])
      return
    }
    const value = kind ? field.value?.() : undefined
    const resolutionDeg = kind === "angularSize" ? this.resolutionAt(field.path()) : undefined
    const extra = resolutionDeg !== undefined ? { resolutionDeg } : {}
    this.showLaw(law, value === undefined || !kind ? [] : this.lawNodes(WitnessError.law(this.model, { kind, value, basis, how: entry?.how, ...(said?.range !== undefined && entry === said ? { range: said.range } : {}), ...extra }, this.conditions), kind))
  }

  /** The finest detail the instrument kept at the keyframe a field's path is in (see Sighting.resolutionDegAt): what a size measured then is known to within. */
  private resolutionAt(path: string | undefined): number | undefined {
    const k = path?.match(/^timeline\.keyframes\.(\d+)\./)?.[1]
    const key = k === undefined ? undefined : this.host.sighting.timeline.allKeyframes[Number(k)]
    return key ? this.host.sighting.resolutionDegAt(key.t) : undefined
  }

  /** Puts `nodes` under a field, unless what is there already says the same. */
  private showLaw(law: HTMLElement, nodes: Node[]): void {
    const said = nodes.map(node => node instanceof HTMLElement ? `${node.className}|${node.textContent}|${node.title}|${node.dataset.status ?? ""}` : node.textContent).join("\n")
    if (law.dataset.said === said) return
    law.dataset.said = said
    law.replaceChildren(...nodes)
  }

  /** A law as it reads under its field: ≈ or ∅, what it says in the field's unit, and the status of its lead. */
  private lawNodes(law: ErrorLaw, kind: ErrorKind): Node[] {
    const m = this.host.messages()!
    const symbol = Object.assign(document.createElement("span"), { className: "law-symbol", textContent: law.shape === "uninformative" ? "∅" : "≈" })
    let text = m.laws[law.note]
    for (const [name, figure] of Object.entries(law.params ?? {})) text = text.replaceAll(`{${name}}`, this.number(WitnessError.rounded(figure)))
    if (law.low !== undefined) text = text.replaceAll("{low}", this.withUnit(law.low, kind))
    if (law.high !== undefined) text = text.replaceAll("{high}", this.withUnit(law.high, kind))
    const said = Object.assign(document.createElement("span"), { textContent: text })
    if (law.sources.length > 0) said.title = m.lawSources.replace("{sources}", law.sources.join(", "))
    const status = Object.assign(document.createElement("span"), { className: "lead-status", textContent: m.status[law.status] })
    status.dataset.status = law.status
    return [symbol, said, status]
  }

  /**
   * A figure as WitnessError.rounded left it, two significant digits: below 1 those can lie past the second decimal, which cut them off
   * and read a small angle's bounds as "0.02° to 0.02°" (0.015 and 0.02).
   */
  private number(value: number): string {
    return value.toLocaleString(document.documentElement.lang || undefined, { maximumFractionDigits: Math.abs(value) < 1 ? 6 : 2 })
  }

  /** A figure of a law in the unit of its kind: seconds or minutes for a duration, degrees for an angle. */
  private withUnit(value: number, kind: ErrorKind): string {
    const rounded = WitnessError.rounded(value)
    switch (kind) {
      case "duration": return rounded >= 90 ? `${this.number(WitnessError.rounded(rounded / 60))} min` : `${this.number(rounded)} s`
      case "time": return `${this.number(rounded)} min`
      case "distance": return `${this.number(rounded)} m`
      default: return `${this.number(rounded)}°`
    }
  }

  private retyped(field: WitnessField): void {
    const path = field.path()
    const entry = path === undefined ? undefined : this.host.sighting.provenance.at(path)
    if (!path || !entry || (entry.basis === "stated" && entry.how === undefined)) {
      this.refreshField(field)
      return
    }
    this.host.sighting.provenance.clear(path)
    this.refreshField(field, entry.basis === "stated" ? undefined : entry.basis)
    // Said for a moment, then the law of the value as it now stands.
    setTimeout(() => this.refreshField(field), 4000)
  }

  /** What `field`'s value stands on was said (see BasisInputElement): kept, about the value as it is, for it to expire when it changes. */
  private said(field: WitnessField, entry: BasisEntry | undefined): void {
    const path = field.path()
    if (path === undefined) return
    if (!entry) this.host.sighting.provenance.clear(path)
    else {
      const of = this.valueAt(path)
      this.host.sighting.provenance.set(path, { ...entry, ...(of !== undefined ? { of } : {}) })
    }
    this.host.changed()
    this.refreshField(field)
  }

  /** The value at `path` as the recording holds it, for its provenance to expire when it changes (see ProvenanceEntry.of). */
  private valueAt(path: string): unknown {
    // A value already said about is written as { value, basis }: what is compared is the value.
    const plain = (held: unknown) => held && typeof held === "object" && !Array.isArray(held) && "value" in held ? (held as { value: unknown }).value : held
    let at: unknown = this.host.recordingJson()
    for (const step of path.split(".")) at = at && typeof at === "object" ? plain((at as Record<string, unknown>)[step]) : undefined
    return plain(at)
  }

  // -- The observer -----------------------------------------------------------------------------------------------------------------

  /** The observer's conditions, as the account holds them. */
  get conditions(): WitnessConditions | undefined {
    return this.host.sighting.account?.conditions
  }

  private setConditions(patch: Partial<WitnessConditions>): void {
    const next: Record<string, unknown> = { ...(this.conditions ?? {}), ...patch }
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key]
    this.host.conditionsChanged(Object.keys(next).length > 0 ? next as WitnessConditions : undefined)
    this.host.changed()
    this.refresh()
  }

  /** Puts the observer's four sections after `after`: the conditions of the account and of seeing, the Moon gauge, the error parameters. */
  placeObserverSections(after: HTMLElement): void {
    const make = () => {
      const section = document.createElement("div")
      section.className = "form-section witness-error"
      this.sections.push(section)
      return section
    }
    const sections = [make(), make(), make(), make()]
    // What each is pictured by in the index of the sections (see Icons.section).
    sections.forEach((section, at) => { section.dataset.icon = ["witness-conditions", "viewing-conditions", "moon-gauge", "error-parameters"][at] })
    after.after(...sections)
    this.renderObserver()
  }

  private renderObserver(): void {
    if (this.sections.length === 0) return
    const m = this.host.messages()
    if (!m) return
    const c = this.conditions ?? {}
    // Made again only when what they show changed: rebuilt at every refresh, the four sections were most of what a refresh cost.
    const shown = { messages: m, model: this.model, conditions: JSON.stringify([c, this.host.sighting.provenance.at("time")?.how, this.daylight()]) }
    const before = this.observerShown
    if (before && before.messages === shown.messages && before.model === shown.model && before.conditions === shown.conditions) return
    this.observerShown = shown
    const [account, viewing, moon, parameters] = this.sections
    const title = (text: string) => Object.assign(document.createElement("h3"), { className: "section-title", textContent: text })
    const field = (text: string, control: HTMLElement, unit?: string) => {
      const label = document.createElement("label")
      label.append(Object.assign(document.createElement("span"), { textContent: text }), control)
      if (unit) label.append(` ${unit}`)
      return label
    }
    const number = (value: number | undefined, write: (value: number | undefined) => void, step = "1") => {
      const input = document.createElement("input")
      input.type = "number"
      input.min = "0"
      input.step = step
      input.value = value === undefined ? "" : String(value)
      input.addEventListener("change", () => write(input.value.trim() === "" || !Number.isFinite(Number(input.value)) ? undefined : Number(input.value)))
      return input
    }
    const choice = <T extends string>(value: T | undefined, options: [T, string][], write: (value: T | undefined) => void) => {
      const select = document.createElement("select")
      select.append(new Option(m.unknownChoice, ""), ...options.map(([key, label]) => new Option(label, key)))
      select.value = value ?? ""
      select.addEventListener("change", () => write(select.value === "" ? undefined : select.value as T))
      return select
    }
    const box = (text: string, checked: boolean | undefined, write: (value: boolean | undefined) => void, hint?: string) => {
      const label = document.createElement("label")
      const input = document.createElement("input")
      input.type = "checkbox"
      input.checked = checked === true
      input.addEventListener("change", () => write(input.checked ? true : undefined))
      label.append(input, ` ${text}`)
      if (hint) label.append(HintElement.of(hint))
      return label
    }
    const independence = document.createElement("select")
    independence.append(new Option(m.unknownChoice, ""), new Option(m.independentYes, "yes"), new Option(m.independentNo, "no"))
    independence.value = c.independent === undefined ? "" : c.independent ? "yes" : "no"
    independence.addEventListener("change", () => this.setConditions({ independent: independence.value === "" ? undefined : independence.value === "yes" }))
    account.replaceChildren(title(m.sectionAccountConditions),
      field(m.delayField, number(c.delayDays, value => this.setConditions({ delayDays: value })), m.delayUnit),
      field(m.versionField, number(c.version, value => this.setConditions({ version: value }))),
      field(m.wordField, choice<WitnessWord>(c.word, Object.entries(m.words) as [WitnessWord, string][], value => this.setConditions({ word: value }))),
      field(m.exposureField, choice<WitnessExposure>(c.exposure, Object.entries(m.exposures) as [WitnessExposure, string][], value => this.setConditions({ exposure: value }))),
      field(m.independenceField, independence))
    viewing.replaceChildren(title(m.sectionViewing),
      box(m.darkAdapted, c.darkAdapted, value => this.setConditions({ darkAdapted: value })),
      box(m.correctedVision, c.correctedVision, value => this.setConditions({ correctedVision: value }), m.correctedVisionHint),
      box(m.glare, c.glare, value => this.setConditions({ glare: value })),
      Object.assign(document.createElement("p"), { className: "section-intro", textContent: m.viewingNote }))
    moon.replaceChildren(title(m.sectionMoon), Object.assign(document.createElement("p"), { className: "section-intro", textContent: m.moonIntro }), this.moonGauge(c))
    this.renderParameters(parameters, c)
  }

  /** The real full Moon beside the Moon as the observer showed it, the field to say how wide they showed it, and what it makes of their sizes. */
  private moonGauge(c: WitnessConditions): HTMLElement {
    const m = this.host.messages()!
    const k = WitnessError.moonFactor(c)
    const gauge = document.createElement("div")
    gauge.className = "moon-gauge"
    const picture = document.createElement("div")
    picture.className = "moon-picture"
    const real = 12
    const shown = k === undefined ? undefined : Math.min(70, real * k)
    picture.innerHTML = `<svg viewBox="0 0 150 150" width="150" height="150" aria-hidden="true"><circle cx="75" cy="72" r="${real}" fill="#efe9d6"/>${shown !== undefined ? `<circle cx="75" cy="72" r="${shown}" fill="none" stroke="#f5c451" stroke-width="1.5" stroke-dasharray="4 3"/>` : ""}</svg>`
    picture.append(Object.assign(document.createElement("span"), { textContent: m.moonReal }))
    const side = document.createElement("div")
    side.className = "moon-side"
    const label = document.createElement("label")
    const input = document.createElement("input")
    input.type = "number"
    input.min = "0"
    input.step = "0.1"
    input.placeholder = "1,7"
    input.value = c.moonShownDeg === undefined ? "" : String(c.moonShownDeg)
    input.addEventListener("change", () => this.setConditions({ moonShownDeg: input.value.trim() === "" || !(Number(input.value) > 0) ? undefined : Number(input.value) }))
    label.append(Object.assign(document.createElement("span"), { textContent: m.moonField }), input, " °")
    const hint = Object.assign(document.createElement("span"), { className: "section-intro", textContent: m.moonHint })
    const general = this.model.parameters().find(parameter => parameter.id === "size")!
    let generalText = m.parameters[general.note]
    for (const [name, figure] of Object.entries(general.params ?? {})) generalText = generalText.replaceAll(`{${name}}`, this.number(figure))
    const note = Object.assign(document.createElement("p"), {
      className: "note",
      textContent: k === undefined ? m.moonNone.replace("{law}", `${generalText}, ${m.status[general.status]}`) : m.moonFactor.replace("{k}", this.number(WitnessError.rounded(k)))
    })
    side.append(label, hint, note)
    gauge.append(picture, side)
    return gauge
  }

  /** The parameters that tie the observer's errors, as the model picked reads them, and whether the laws are stretched to a daylight sighting. */
  private renderParameters(section: HTMLElement, c: WitnessConditions): void {
    const m = this.host.messages()!
    const head = document.createElement("div")
    head.className = "section-head"
    const pick = document.createElement("label")
    pick.className = "model-pick"
    const select = document.createElement("select")
    for (const model of WitnessError.MODELS) select.append(new Option(m.models[model.id] ?? model.title, model.id))
    select.value = this.model.id
    select.addEventListener("change", () => {
      this.model = WitnessError.byId(select.value)
      this.refresh()
    })
    pick.append(m.errorModelField, select)
    head.append(Object.assign(document.createElement("h3"), { className: "section-title", textContent: m.sectionErrorParameters }), pick)
    const timeHow = this.host.sighting.provenance.at("time")?.how
    const rows = document.createElement("div")
    rows.className = "parameter-rows"
    for (const parameter of this.model.parameters(c, timeHow)) {
      const row = document.createElement("div")
      row.className = "parameter-row"
      let text = m.parameters[parameter.note]
      for (const [name, figure] of Object.entries(parameter.params ?? {})) text = text.replaceAll(`{${name}}`, this.number(WitnessError.rounded(figure)))
      const status = Object.assign(document.createElement("span"), { className: "lead-status", textContent: m.status[parameter.status] })
      status.dataset.status = parameter.status
      const law = document.createElement("span")
      law.append(text, Object.assign(document.createElement("span"), { className: "scope", textContent: ` · ${m.parameterScopes[parameter.id]}` }))
      row.append(Object.assign(document.createElement("strong"), { textContent: m.parameterNames[parameter.id] }), law, status)
      rows.append(row)
    }
    const nodes: Node[] = [head, Object.assign(document.createElement("p"), { className: "section-intro", textContent: m.parametersIntro }), rows]
    if (this.daylight()) nodes.push(Object.assign(document.createElement("p"), { className: "extrapolation", textContent: m.extrapolation }))
    section.replaceChildren(...nodes)
  }

  /** Whether the Sun was up at the sighting: the laws were measured at night. */
  private daylight(): boolean {
    const event = this.host.sighting.event
    const place = event.place?.[0]
    if (!place || !event.time) return false
    const date = sightingTimeToDate(event.time, place.lng, event.utcOffsetHours)
    return date !== undefined && computeBodyPosition("Sun", date, { lat: place.lat, lng: place.lng, elevationM: 0 }).altitudeDeg > 0
  }
}
