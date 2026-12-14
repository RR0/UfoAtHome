import { EditorTheme } from "./EditorTheme.js"
import type { CandidatePlaceJson, ScenarioKeep, SweepMode, UncertainConditionsJson } from "../engine/scenario/UncertainConditions.js"
import { HintElement } from "./HintElement.js"
import { NumberFields } from "./NumberFields.js"
import { QuantityInputElement } from "./QuantityInputElement.js"
import type { ScenarioSweepFormMessages } from "./messages/ScenarioSweepMessages.js"

/** A part of the form, shown where it belongs (see UncertainConditionsForm's constructor). */
export type UncertainConditionsPart = "time" | "places" | "keep"

/** What the form edits, and what it says it with. */
export interface UncertainConditionsFormHost {
  /** The conditions as the case states them now. */
  conditions(): UncertainConditionsJson | undefined
  /** Writes them in the case: undefined when nothing is left open. */
  set(conditions: UncertainConditionsJson | undefined): void
  /** The accounts of the case a candidate place may be for: their event id and what they are called. */
  accounts(): { id: string, title: string }[]
  messages(): ScenarioSweepFormMessages
}

/**
 * The uncertain conditions of a case, as a form (see UncertainConditionsJson, docs/uncertain-conditions.md): the dates left open, between two
 * instants, and the places, as candidates each with its reasons and the accounts it is a candidate for; how each is gone through (their
 * bounds, a step, the points named, or deltas around each account's own); and which scenarios are offered as readings once judged.
 *
 * Nothing is sampled: only what is stated is played. A field emptied removes what it said; the whole block goes when nothing is left open.
 * What the form does not show (sources of a place, say) is kept as the file has it.
 */
export class UncertainConditionsForm {

  static readonly CSS = `${EditorTheme.CHOICE_LABELS}
.conditions-form { display: grid; gap: 10px; margin: 8px 0 12px; }
.conditions-form fieldset { display: grid; gap: 8px; margin: 0; padding: 8px 10px 10px; border: 1px solid color-mix(in srgb, currentColor 18%, transparent); border-radius: 8px; }
.conditions-form legend { padding: 0 4px; font-weight: 600; }
.conditions-form .row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
.conditions-form .row.add-row { justify-content: flex-end; }
.conditions-form label { display: inline-flex; align-items: center; gap: 6px; }
.conditions-form label.wide { display: grid; gap: 4px; width: 100%; }
.conditions-form :is(input:not([type="checkbox"]), textarea) { box-sizing: border-box; padding: .3em .5em; border: 1px solid var(--line-strong, color-mix(in srgb, currentColor 40%, transparent));
  border-radius: var(--rr0-field-radius, 4px); background: var(--ground, Field); color: var(--ink, FieldText); color-scheme: light dark; }
.conditions-form textarea { width: 100%; min-height: 3.2em; resize: vertical; }
.conditions-form input[type="number"] { width: 7em; }
.conditions-form input.coordinate { width: 10em; }
.conditions-form input.name { width: 26em; max-width: 100%; }
.conditions-form input.list { width: 22em; max-width: 100%; }
.conditions-form .candidate { display: grid; gap: 6px; padding: 8px 10px; border-left: 3px solid color-mix(in srgb, currentColor 25%, transparent); }
.conditions-form .for { display: flex; flex-wrap: wrap; gap: 4px 12px; }
.conditions-form [hidden] { display: none !important; }
.conditions-form button.small { min-height: 26px; padding: 0 10px; border: 1px solid currentColor; border-radius: 999px; background: none; color: inherit; font: inherit; cursor: pointer; }
`

  private static readonly TIME_MODES: SweepMode[] = ["bounds", "step", "points", "deltas"]
  private static readonly KEEPS: ScenarioKeep[] = ["telling", "robust", "conditional", "all", "none"]

  private readonly root = document.createElement("div")

  /**
   * @param part The part of the form drawn: the dates in an observation's Date, the places in its Place, what is kept with the scenarios'
   * results in the case (see ScenarioSweepElement.conditionsPart); all of it when none.
   */
  constructor(private readonly host: UncertainConditionsFormHost, private readonly part?: UncertainConditionsPart) {
    this.root.className = "conditions-form"
  }

  /** The form, drawn as the case states its conditions now. */
  element(): HTMLElement {
    this.draw()
    return this.root
  }

  private draw(): void {
    const m = this.host.messages()
    const c = this.host.conditions() ?? {}
    const part = this.part
    this.root.replaceChildren(...part === "time" ? [this.timeSet(c, m)]
      : part === "places" ? [this.placesSet(c, m)]
      : part === "keep" ? [this.keepRow(c, m)]
      : [Object.assign(document.createElement("p"), { className: "note", textContent: m.intro }), this.timeSet(c, m), this.placesSet(c, m), this.keepRow(c, m)])
  }

  private timeSet(c: UncertainConditionsJson, m: ScenarioSweepFormMessages): HTMLElement {
    const time = c.time
    const set = this.fieldset(m.dates)
    const from = this.input("datetime-local", time?.from ?? "")
    const to = this.input("datetime-local", time?.to ?? "")
    const each = this.select([["instant", m.eachInstant], ["day", m.eachDay]], time?.each ?? "instant")
    const mode = this.select(UncertainConditionsForm.TIME_MODES.map(key => [key, m.modes[key]]), time?.sweep ?? "bounds")
    const step = this.number(time?.stepMinutes, 1, 1440 * 31)
    const points = this.input("text", (time?.points ?? []).join(", "), "list")
    const deltas = this.input("text", (time?.deltasMinutes ?? []).join(", "), "list")
    const rationale = this.textarea(time?.rationale ?? "")
    const stepLabel = this.label(m.stepMinutes, step, "min")
    const pointsLabel = this.label(m.points, points, undefined, m.pointsHint)
    const deltasLabel = this.label(m.deltasMinutes, deltas, "min", m.deltasMinutesHint)
    const shown = () => {
      stepLabel.hidden = mode.value !== "step"
      pointsLabel.hidden = mode.value !== "points"
      deltasLabel.hidden = mode.value !== "deltas"
    }
    shown()
    const write = () => {
      shown()
      const out = { ...this.host.conditions() }
      if (!from.value || !to.value) delete out.time
      else {
        out.time = {
          ...out.time, from: from.value, to: to.value,
          ...(each.value === "day" ? { each: "day" as const } : { each: undefined }),
          ...(mode.value === "bounds" ? { sweep: undefined } : { sweep: mode.value as SweepMode }),
          stepMinutes: mode.value === "step" && step.value ? Number(step.value) : undefined,
          points: mode.value === "points" ? UncertainConditionsForm.list(points.value) : undefined,
          deltasMinutes: mode.value === "deltas" ? UncertainConditionsForm.list(deltas.value).map(Number).filter(Number.isFinite) : undefined,
          rationale: rationale.value.trim() || undefined
        }
        out.time = UncertainConditionsForm.defined(out.time)
      }
      this.set(out)
    }
    for (const field of [from, to, each, mode, step, points, deltas, rationale]) field.addEventListener("input", write)
    set.append(
      this.row(this.label(m.from, from), this.label(m.to, to), this.label(m.each, each)),
      this.row(this.label(m.sweep, mode), stepLabel, pointsLabel, deltasLabel),
      this.wide(m.rationale, rationale))
    return set
  }

  private placesSet(c: UncertainConditionsJson, m: ScenarioSweepFormMessages): HTMLElement {
    const places = c.places
    const set = this.fieldset(m.places)
    const accounts = this.host.accounts()
    for (const [index, candidate] of (places?.candidates ?? []).entries()) set.append(this.candidateBox(candidate, index, accounts, m))
    const add = Object.assign(document.createElement("button"), { type: "button", className: "small", textContent: m.add })
    add.addEventListener("click", () => {
      const out = { ...this.host.conditions() }
      const candidates = [...out.places?.candidates ?? []]
      candidates.push({ id: UncertainConditionsForm.uniqueId("place", candidates), place: { locations: [] } } as unknown as CandidatePlaceJson)
      out.places = { ...out.places, candidates }
      this.set(out)
      this.draw()
    })
    const own = Object.assign(this.input("checkbox", ""), { checked: places?.own !== false })
    const mode = this.select(UncertainConditionsForm.TIME_MODES.map(key => [key, m.placeModes[key]]), places?.sweep ?? "bounds")
    const step = this.number(places?.stepKm, 0.1, 500, 0.1)
    const stepField = QuantityInputElement.withUnit(step, "km")
    const named = new Set(places?.points ?? [])
    const points = (places?.candidates ?? []).map(candidate => {
      const tick = Object.assign(this.input("checkbox", ""), { checked: named.has(candidate.id) })
      tick.dataset.candidate = candidate.id
      return tick
    })
    const deltas = this.input("text", (places?.deltasKm ?? []).map(d => `${d.eastKm},${d.northKm}`).join("; "), "list")
    const stepLabel = this.labelOf(m.stepKm, ...stepField)
    const pointsLabel = document.createElement("span")
    pointsLabel.className = "for"
    pointsLabel.append(Object.assign(document.createElement("span"), { textContent: m.placePoints }),
      ...points.map((tick, i) => this.labelOf(places?.candidates?.[i].place.name || tick.dataset.candidate!, tick)), HintElement.of(m.placePointsHint))
    const deltasLabel = this.label(m.deltasKm, deltas, "km", m.deltasKmHint)
    const shown = () => {
      stepLabel.hidden = mode.value !== "step"
      pointsLabel.hidden = mode.value !== "points"
      deltasLabel.hidden = mode.value !== "deltas"
    }
    shown()
    const write = () => {
      shown()
      const out = { ...this.host.conditions() }
      const placesOut = UncertainConditionsForm.defined({
        ...out.places,
        own: own.checked ? undefined : false,
        sweep: mode.value === "bounds" ? undefined : mode.value as SweepMode,
        stepKm: mode.value === "step" && step.value ? Number(step.value) : undefined,
        points: mode.value === "points" ? points.filter(tick => tick.checked).map(tick => tick.dataset.candidate!) : undefined,
        deltasKm: mode.value === "deltas" ? deltas.value.split(";").map(pair => pair.split(",").map(Number))
          .filter(pair => pair.length === 2 && pair.every(Number.isFinite)).map(([eastKm, northKm]) => ({ eastKm, northKm })) : undefined
      })
      if (Object.keys(placesOut).length === 0) delete out.places
      else out.places = placesOut
      this.set(out)
    }
    for (const field of [mode, step, deltas]) field.addEventListener("input", write)
    for (const tick of [own, ...points]) tick.addEventListener("change", write)
    // Right, as every "+" of the editors is, under the candidates it adds to.
    const addRow = this.row(add)
    addRow.classList.add("add-row")
    set.append(addRow, this.row(this.labelOf(m.own, own), this.label(m.sweep, mode), stepLabel, pointsLabel, deltasLabel))
    return set
  }

  /** One candidate place: its name, where it is, why, and the accounts it is a candidate for (every one when none is ticked). */
  private candidateBox(candidate: CandidatePlaceJson, index: number, accounts: { id: string, title: string }[], m: ScenarioSweepFormMessages): HTMLElement {
    const box = document.createElement("div")
    box.className = "candidate"
    const at = candidate.place.locations?.[0]
    const name = this.input("text", candidate.place.name ?? "", "name")
    const lat = this.number(at?.lat, -90, 90, 0.000001, "coordinate")
    const lng = this.number(at?.lng, -180, 180, 0.000001, "coordinate")
    const rationale = this.textarea(candidate.rationale ?? "")
    const ticks = accounts.map(account => {
      const tick = Object.assign(this.input("checkbox", ""), { checked: candidate.for?.includes(account.id) ?? false })
      tick.dataset.account = account.id
      return { tick, label: this.labelOf(account.title, tick) }
    })
    const write = () => {
      const out = { ...this.host.conditions() }
      const candidates = [...out.places?.candidates ?? []]
      const ticked = ticks.filter(({ tick }) => tick.checked).map(({ tick }) => tick.dataset.account!)
      const location = lat.value && lng.value ? [{ ...candidate.place.locations?.[0], lat: Number(lat.value), lng: Number(lng.value) }] : []
      candidates[index] = UncertainConditionsForm.defined({
        ...candidates[index],
        place: UncertainConditionsForm.defined({ ...candidates[index].place, name: name.value.trim() || undefined, locations: location }),
        rationale: rationale.value.trim() || undefined,
        for: ticked.length > 0 ? ticked : undefined
      })
      out.places = { ...out.places, candidates }
      this.set(out)
    }
    for (const field of [name, lat, lng, rationale]) field.addEventListener("input", write)
    for (const { tick } of ticks) tick.addEventListener("change", write)
    const remove = Object.assign(document.createElement("button"), { type: "button", className: "small", textContent: m.remove })
    remove.addEventListener("click", () => {
      const out = { ...this.host.conditions() }
      const candidates = (out.places?.candidates ?? []).filter((_, i) => i !== index)
      const placesOut = UncertainConditionsForm.defined({ ...out.places, candidates: candidates.length > 0 ? candidates : undefined })
      if (Object.keys(placesOut).length === 0) delete out.places
      else out.places = placesOut
      this.set(out)
      this.draw()
    })
    const forRow = document.createElement("div")
    forRow.className = "for"
    forRow.append(Object.assign(document.createElement("span"), { textContent: m.for }), ...ticks.map(({ label }) => label),
      HintElement.of(m.forHint))
    box.append(this.row(this.label(m.name, name), remove), this.row(this.label(m.lat, lat, "°"), this.label(m.lng, lng, "°")),
      this.wide(m.rationale, rationale), forRow)
    return box
  }

  private keepRow(c: UncertainConditionsJson, m: ScenarioSweepFormMessages): HTMLElement {
    const keep = this.select(UncertainConditionsForm.KEEPS.map(key => [key, m.keeps[key]]), c.keep ?? "telling")
    keep.addEventListener("input", () => {
      const out = { ...this.host.conditions() }
      if (keep.value === "telling") delete out.keep
      else out.keep = keep.value as ScenarioKeep
      this.set(out)
    })
    return this.row(this.label(m.keep, keep, undefined, m.keepHint))
  }

  /** Writes `out`, or nothing when it leaves nothing open: a keep alone says nothing. */
  private set(out: UncertainConditionsJson): void {
    const open = out.time !== undefined || out.places !== undefined
    this.host.set(open ? out : undefined)
  }

  /** `value` without its undefined keys, which the file would otherwise not have. */
  static defined<T extends object>(value: T): T {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T
  }

  /** The items of a list typed with commas. */
  static list(text: string): string[] {
    return text.split(",").map(item => item.trim()).filter(item => item.length > 0)
  }

  /** An id no candidate has yet: `base`, then `base-2`… */
  static uniqueId(base: string, candidates: readonly CandidatePlaceJson[]): string {
    const taken = new Set(candidates.map(candidate => candidate.id))
    if (!taken.has(base)) return base
    let n = 2
    while (taken.has(`${base}-${n}`)) n++
    return `${base}-${n}`
  }

  private fieldset(legend: string): HTMLFieldSetElement {
    const set = document.createElement("fieldset")
    set.append(Object.assign(document.createElement("legend"), { textContent: legend }))
    return set
  }

  private input(type: string, value: string, className?: string): HTMLInputElement {
    const input = Object.assign(document.createElement("input"), { type, value })
    if (className) input.className = className
    return input
  }

  private number(value: number | undefined, min: number, max: number, step = 1, className?: string): HTMLInputElement {
    const input = Object.assign(this.input("number", value === undefined ? "" : String(value), className), { min: String(min), max: String(max), step: String(step) })
    NumberFields.fit(input)
    return input
  }

  private textarea(value: string): HTMLTextAreaElement {
    return Object.assign(document.createElement("textarea"), { value, rows: 2 })
  }

  private select(options: [string, string][], value: string): HTMLSelectElement {
    const select = document.createElement("select")
    for (const [key, text] of options) select.append(new Option(text, key))
    select.value = value
    return select
  }

  /** A field after its name, its unit after it (see the form rules), and a hint when it needs one. */
  private label(text: string, field: HTMLElement, unit?: string, hint?: string): HTMLLabelElement {
    const label = this.labelOf(text, field)
    if (unit) label.append(unit)
    if (hint) label.append(HintElement.of(hint))
    return label
  }

  private labelOf(text: string, ...field: Node[]): HTMLLabelElement {
    const label = document.createElement("label")
    const name = Object.assign(document.createElement("span"), { textContent: text })
    if (field[0] instanceof HTMLInputElement && field[0].type === "checkbox") label.append(...field, name)
    else label.append(name, ...field)
    return label
  }

  private wide(text: string, field: HTMLElement): HTMLLabelElement {
    const label = this.labelOf(text, field)
    label.className = "wide"
    return label
  }

  private row(...nodes: Node[]): HTMLElement {
    const row = document.createElement("div")
    row.className = "row"
    row.append(...nodes)
    return row
  }
}
