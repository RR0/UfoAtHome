import { QuantityInputElement } from "./QuantityInputElement.js"
import { Parameters } from "../engine/interpretation/Parameters.js"
import type { ChoiceParameter, NumberParameter, ParameterHolder, ParameterNote, ParameterSet, ParameterSpec, PositionParameter } from "../engine/interpretation/Parameters.js"
import type { BasisEntry, BasisSourceMessages, SourceChoices } from "./BasisInputElement.js"
import type { GeoPoint, LocalPoint, PositionFrame, SaidPosition } from "../engine/model/SaidPosition.js"
import type { SaidText } from "../engine/model/SaidText.js"
import { SaidTexts } from "../engine/model/SaidText.js"
import { NumberFields } from "./NumberFields.js"
import { register as registerPositionInput } from "./PositionInputElement.js"
import type { PositionChange, PositionInputElement, PositionInputMessages } from "./PositionInputElement.js"

/**
 * What a position field needs that the element alone cannot say (see PositionParameter): what else in the scene it can be said from and
 * where the recording is on the Earth, the words of the field, and where what the position stands on is kept (see Provenance), when
 * the host keeps it.
 */
export interface PositionPlace {
  frame(): PositionFrame
  messages(): PositionInputMessages
  /** What the position stands on, why, and what it rests on (see BasisEntry); undefined is stated, with nothing more said. */
  basis?: { read(spec: PositionParameter): BasisEntry | undefined, write(spec: PositionParameter, entry: BasisEntry | undefined): void }
  /** The words and the lists the basis window needs to say what the position rests on (see BasisInputElement): none, it says nothing of it. */
  sources?(): { messages: BasisSourceMessages, choices: SourceChoices } | undefined
}

/**
 * Where a form reads an element from and how an edit reaches it.
 *
 * A launch is edited where it stands. A decor object is not: the recording's decor is replaced by a new
 * array at every edit (see SightingEditorElement.updateDecor), so that what holds the old one — the
 * scene, a history — sees a different object. `read` gives the element as it stands now, and `edit` is
 * handed a draft of it to change, which is the form's only way to write. The element is read again at
 * every use, so that whatever else changed it meanwhile (a size typed in another field) is not
 * written over from a copy taken earlier.
 */
export class ParameterTarget {
  /**
   * `edit` is told which parameter the edit is of, since where an edit goes can depend on it (a cloud's crystal
   * alignment does not detach the weather from its records). `context` is what the element alone cannot say and
   * the descriptions' `effective`, `bounds` and `visibleWhen` need: the general darkness a layer inherits.
   */
  constructor(readonly read: () => ParameterHolder | undefined, readonly edit: (apply: (draft: ParameterHolder) => void, spec: ParameterSpec) => void,
    readonly context: () => unknown = () => undefined, readonly place?: PositionPlace) {
  }

  /** An element edited where it stands. */
  static inPlace(element: ParameterHolder): ParameterTarget {
    return new ParameterTarget(() => element, apply => apply(element))
  }
}

/**
 * The fields of an element, built from what its kind says it lets an author set (see ParameterSet)
 * and written back onto the element as they are typed.
 *
 * It knows no kind. A launch, a decor object, a cloud: each publishes a description and this draws
 * it, with the project's rules for a form field — the view follows the `input`, not the `change`;
 * the unit stands after the field; a number field takes only what its bounds allow and is as wide
 * as the values it takes (see NumberFields). A field left empty is a value the element does not
 * state: it shows what is in force instead (`effective`), as a placeholder, and clearing a field
 * goes back to it.
 *
 * The labels are read in the language of the editor, falling back to English and then to whatever
 * the description does have (see SaidTexts), so a description from outside this package that speaks
 * only French still draws.
 */
export class ParameterForm {
  private set?: ParameterSet
  private target?: ParameterTarget
  private changed: () => void = () => undefined
  private said: SaidTexts

  /**
   * `idPrefix` is put before each key to make the id of its field, so that something outside the form (a summary chip) can reach it.
   * `values` is what a text an author writes in a language needs (see SaidParameter): how this reader reads one, and the language
   * a typed text is written into.
   */
  constructor(private readonly container: HTMLElement, language: string, private readonly idPrefix = "",
    private readonly values?: { said: () => SaidTexts, writingLanguage: () => string },
    /** Lets the editor turn a field into a richer control over the same select (a window of pictures for the models): called once the field is made. */
    private readonly enhance?: (spec: ChoiceParameter, select: HTMLSelectElement) => void) {
    this.said = new SaidTexts([language, "en"])
  }

  /** Redraws in another language, keeping the element on show. */
  setLanguage(language: string): void {
    this.said = new SaidTexts([language, "en"])
    if (this.set && this.target) this.show(this.set, this.target, this.changed)
  }

  /** Draws the fields of `set` for `target`; `changed` is called after every edit that was written. */
  show(set: ParameterSet, target: ParameterHolder | ParameterTarget, changed: () => void): void {
    this.set = set
    this.target = target instanceof ParameterTarget ? target : ParameterTarget.inPlace(target)
    this.changed = changed
    this.container.replaceChildren()
    const groups = new Map<string, HTMLElement>()
    for (const spec of set.parameters) this.groupOf(groups, spec.group, spec.subgroup).append(this.fieldOf(spec))
    this.notes = (set.notes ?? []).map(note => {
      const line = document.createElement("p")
      line.className = "parameter-row parameter-note"
      line.textContent = this.read(note.text) ?? ""
      this.groupOf(groups, note.group, note.subgroup).append(line)
      return { note, line }
    })
    NumberFields.fit(this.container)
    this.sync()
  }

  /** The lines of the set's notes, as drawn (see ParameterSet.notes). */
  private notes: { note: ParameterNote, line: HTMLElement }[] = []

  /** The fieldset a field or a note goes in: its group, and within it the part it names (a building's window, in its Interior), made the first time. */
  private groupOf(groups: Map<string, HTMLElement>, groupText: SaidText | undefined, subgroupText: SaidText | undefined): HTMLElement {
    const heading = this.read(groupText) ?? ""
    let group = groups.get(heading)
    if (!group) {
      group = document.createElement("fieldset")
      group.className = "parameter-group"
      if (heading !== "") {
        const legend = document.createElement("legend")
        legend.textContent = heading
        group.append(legend)
      } else {
        // A group with no title is not a group to the reader: its fields stand in the frame around them, with no frame of their own.
        group.classList.add("parameter-group-untitled")
        group.style.border = "0"
        group.style.padding = "0"
        group.style.marginInline = "0"
      }
      groups.set(heading, group)
      this.container.append(group)
    }
    const sub = this.read(subgroupText)
    if (!sub) return group
    const key = `${heading}\u0000${sub}`
    let part = groups.get(key)
    if (!part) {
      part = document.createElement("fieldset")
      part.className = "parameter-group parameter-subgroup"
      const legend = document.createElement("legend")
      legend.textContent = sub
      part.append(legend)
      groups.set(key, part)
      group.append(part)
    }
    return part
  }

  /** Empties the form, for an element that has none to show. */
  clear(): void {
    this.set = undefined
    this.target = undefined
    this.notes = []
    this.container.replaceChildren()
  }

  /** The field for a key, for whatever needs to reach it. */
  field(key: string): HTMLInputElement | HTMLSelectElement | undefined {
    return this.container.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-key="${key}"]`) ?? undefined
  }

  /**
   * Shows what the element states now, and what is in force where it states nothing. A field being
   * typed in is left alone, as the editor's other fields are, unless `force` says the element itself changed.
   */
  sync(force = false): void {
    const element = this.target?.read()
    if (!this.set || !element) return
    const context = this.target!.context()
    // `force`: what is shown now is another element's (stepped to from the keyboard, with the focus still in a field): nothing is being typed.
    const active = force ? null : (this.container.getRootNode() as Document | ShadowRoot).activeElement
    for (const spec of this.set.parameters) {
      const field = spec.type === "position" ? this.positionOf(spec) : this.field(spec.key)
      if (!field) continue
      const row = (field.closest("label, .parameter-row") ?? field) as HTMLElement
      row.hidden = spec.visibleWhen !== undefined && !spec.visibleWhen(element, context)
      const stated = Parameters.read(element, spec.key)
      if (spec.type === "number") {
        const input = field as HTMLInputElement
        if (input !== active) input.value = typeof stated === "number" ? ParameterForm.shown(stated, spec) : ""
        const bounds = ParameterForm.boundsOf(spec, element, context)
        input.min = String(bounds.min)
        input.max = String(bounds.max)
        const effective = spec.effective?.(element, context)
        input.placeholder = effective !== undefined ? ParameterForm.shown(effective, spec) : (this.read(spec.placeholder) ?? "")
        input.classList.toggle("parameter-derived", stated === undefined)
      } else if (spec.type === "choice") {
        const select = field as HTMLSelectElement
        const choices = spec.optionsOf?.(element, context) ?? spec.choices
        // The options follow the element where they depend on it: the seats a vehicle has are not those of a building.
        if ([...select.options].filter(option => option.value !== "").map(option => option.value).join("\n") !== choices.map(choice => choice.value).join("\n")) {
          select.replaceChildren(...(spec.required ? [] : [new Option("—", "")]), ...choices.map(choice => new Option(this.read(choice.label) ?? choice.value, choice.value)))
        }
        if (select !== active) select.value = typeof stated === "string" && choices.some(choice => choice.value === stated) ? stated : (spec.required ? select.options[0]?.value ?? "" : "")
        if (!spec.required) {
          const effective = spec.effective?.(element, context)
          const choice = choices.find(candidate => candidate.value === effective)
          select.options[0].textContent = choice ? (this.read(choice.label) ?? choice.value) : (this.read(spec.empty) ?? "—")
        }
      } else if (spec.type === "boolean") {
        // A box is never being typed in: the focus it keeps after a click is no reason to leave it showing what another element said
        // (a lamp switched off, then another one picked, kept the first one's box, and took three clicks to switch).
        const input = field as HTMLInputElement
        input.checked = typeof stated === "boolean" ? stated : spec.effective?.(element, context) === true
      } else if (spec.type === "colour") {
        const input = field as HTMLInputElement
        if (input !== active) input.value = ParameterForm.swatchOf(stated, spec.effective?.(element, context) ?? spec.fallback ?? "#808080")
      } else if (spec.type === "set") {
        this.syncSet(spec, field, element, context)
      } else if (spec.type === "position") {
        this.syncPosition(spec, field as unknown as PositionInputElement, element)
      } else if (spec.type === "said") {
        const input = field as HTMLInputElement
        if (input !== active) input.value = this.values?.said().read(Parameters.read(element, spec.key) as SaidText | undefined) ?? ""
        this.markMissing(spec, input)
      } else {
        const input = field as HTMLInputElement
        if (input !== active) {
          input.value = typeof stated === "string" ? stated : ""
          input.classList.remove("invalid")
          input.removeAttribute("aria-invalid")
        }
      }
    }
    for (const { note, line } of this.notes) line.hidden = note.visibleWhen !== undefined && !note.visibleWhen(element, context)
    // A group with no field showing has no heading to show.
    // The parts within a group first: a group whose fields are all in a part is shown while that part is.
    for (const group of [...this.container.querySelectorAll<HTMLElement>("fieldset.parameter-group")].reverse()) {
      group.hidden = [...group.querySelectorAll<HTMLElement>("label, .parameter-row, fieldset.parameter-group")].filter(row => row.parentElement === group).every(row => row.hidden)
    }
  }

  private fieldOf(spec: ParameterSpec): HTMLElement {
    const label = document.createElement("label")
    const hint = this.read(spec.hint)
    if (hint) label.title = hint
    const name = document.createElement("span")
    name.textContent = this.read(spec.label) ?? spec.key
    label.append(name, " ")
    let unit: string | undefined
    if (spec.type === "choice") {
      const select = document.createElement("select")
      this.identify(select, spec)
      if (!spec.required) select.append(new Option("—", ""))
      select.append(...spec.choices.map(choice => new Option(this.read(choice.label) ?? choice.value, choice.value)))
      select.addEventListener("input", () => this.write(spec, select.value === "" ? undefined : select.value))
      label.append(select)
      this.enhance?.(spec, select)
    } else if (spec.type === "position") {
      return this.setRow(spec, this.positionFieldOf(spec))
    } else if (spec.type === "set") {
      // Ticks, as many as the list offers: a box of its own, since a label can hold one field.
      const box = document.createElement("div")
      this.identify(box, spec)
      box.className = "parameter-set"
      box.addEventListener("input", () => {
        const checked = [...box.querySelectorAll<HTMLInputElement>("input:checked")].map(check => check.value)
        this.write(spec, checked.length > 0 ? checked : undefined)
      })
      return this.setRow(spec, box)
    } else if (spec.type === "boolean") {
      const input = document.createElement("input")
      input.type = "checkbox"
      this.identify(input, spec)
      input.addEventListener("input", () => {
        // Back to what is in force: nothing stated.
        if (spec.effective) {
          const element = this.target?.read()
          const effective = element ? spec.effective(element, this.target?.context()) === true : false
          this.write(spec, input.checked === effective ? undefined : input.checked)
        } else this.write(spec, input.checked ? true : (spec.required ? false : undefined))
      })
      label.prepend(input)
      label.append(" ")
    } else {
      const input = document.createElement("input")
      this.identify(input, spec)
      input.autocomplete = "off"
      if (spec.type === "number") {
        input.type = "number"
        input.min = String(spec.min)
        input.max = String(spec.max)
        input.step = String(spec.step)
        unit = spec.unit
        input.addEventListener("input", () => {
          const typed = input.value.trim()
          // A value that cannot be absent keeps what it had when the field is emptied on the way to another number.
          if (typed === "") return spec.required ? undefined : this.write(spec, undefined)
          const value = Number(typed)
          // "-", "1." and the like are on their way to a number: nothing is written until one arrives.
          if (Number.isFinite(value)) this.write(spec, value)
        })
      } else if (spec.type === "colour") {
        input.type = "color"
        input.addEventListener("input", () => this.write(spec, input.value))
      } else if (spec.type === "said") {
        input.type = "text"
        input.placeholder = this.read(spec.placeholder) ?? ""
        // A name, as wide as it is (from 10em, up to the row): "Cirrus SR20 F-HOBS on final (night circuits)" is not "Cirrus SR20 F-HOBS or".
        input.style.setProperty("field-sizing", "content")
        input.style.minWidth = "10em"
        input.style.maxWidth = "100%"
        input.addEventListener("input", () => {
          const target = this.target?.read()
          const values = this.values
          if (!target || !values) return
          // Into this language's entry, the others kept: written from nothing, an edit took every other language away.
          this.write(spec, values.said().write(Parameters.read(target, spec.key) as SaidText | undefined, input.value, values.writingLanguage()))
          this.markMissing(spec, input)
        })
      } else {
        input.type = "text"
        input.placeholder = this.read(spec.placeholder) ?? ""
        input.addEventListener("input", () => {
          const typed = spec.required || spec.validate ? input.value.trim() : input.value
          const element = this.target?.read()
          const refused = element !== undefined && ((spec.required === true && typed === "") || (typed !== "" && spec.validate?.(typed, element, this.target!.context()) === false))
          input.classList.toggle("invalid", refused)
          if (refused) input.setAttribute("aria-invalid", "true")
          else input.removeAttribute("aria-invalid")
          if (refused) return
          this.write(spec, typed === "" ? undefined : typed)
        })
        // Leaving a field whose value was refused puts the stated one back.
        input.addEventListener("change", () => {
          if (!input.classList.contains("invalid")) return
          input.classList.remove("invalid")
          input.removeAttribute("aria-invalid")
          const element = this.target?.read()
          const stated = element === undefined ? undefined : Parameters.read(element, spec.key)
          input.value = typeof stated === "string" ? stated : ""
        })
      }
      // The unit stands AFTER the field, never in the label before it; one that converts shows the field in another once clicked.
      label.append(...QuantityInputElement.withUnit(input, unit))
    }
    return label
  }

  /** A name left out is flagged, not refused: nothing here stops it being saved blank, it is made visibly wrong so it is not by accident. */
  private markMissing(spec: ParameterSpec, input: HTMLInputElement): void {
    if (spec.type !== "said" || !spec.required) return
    input.classList.toggle("invalid", input.value === "")
    input.setAttribute("aria-invalid", String(input.value === ""))
  }

  /** The element a position is said in: its fields carry the keys, so that what reaches a field by its id or its key still does. */
  private positionFieldOf(spec: PositionParameter): PositionInputElement {
    registerPositionInput()
    const element = document.createElement("rr0-input-position") as PositionInputElement
    const base = `${this.idPrefix}${spec.key}`
    element.setAttribute("name", base)
    if (spec.native === "geo") element.setAttribute("native", "geo")
    if (spec.step !== undefined) element.setAttribute("step", String(spec.step))
    if (spec.rangeM !== undefined) element.setAttribute("range", String(spec.rangeM))
    const ids = spec.native === "geo" ? ["lat-id", "lng-id"] : ["east-id", "north-id"]
    if (this.idPrefix !== "") {
      element.setAttribute(ids[0], `${this.idPrefix}${spec.key}`)
      element.setAttribute(ids[1], `${this.idPrefix}${spec.secondKey}`)
    }
    element.dataset.position = spec.key
    element.build()
    const [first, second] = spec.native === "geo" ? [element.latInput, element.lngInput] : [element.eastInput, element.northInput]
    first.dataset.key = spec.key
    second.dataset.key = spec.secondKey
    const place = this.target?.place
    if (place) element.messages = place.messages()
    // What a position stands on is shown where the host keeps it, and only there: a choice that writes nowhere would say it was kept.
    element.basisShown = place?.basis !== undefined
    element.addEventListener("positionchange", event => {
      const { value, said } = (event as CustomEvent<PositionChange>).detail
      this.writePosition(spec, value, said)
    })
    element.addEventListener("basischange", event => this.target?.place?.basis?.write(spec, (event as CustomEvent).detail.entry))
    return element
  }

  private positionOf(spec: PositionParameter): PositionInputElement | undefined {
    return this.container.querySelector<PositionInputElement>(`rr0-input-position[data-position="${spec.key}"]`) ?? undefined
  }

  /** Shows where the element is, said the way it was, from the frame as it is now. */
  private syncPosition(spec: PositionParameter, element: PositionInputElement, holder: ParameterHolder): void {
    const place = this.target?.place
    if (place) {
      element.messages = place.messages()
      element.frame = place.frame()
    }
    const first = Parameters.read(holder, spec.key)
    const second = Parameters.read(holder, spec.secondKey)
    const stated = typeof first === "number" && typeof second === "number"
    element.value = !stated ? undefined : spec.native === "geo" ? { lat: first, lng: second } : { eastM: first, northM: second }
    // The way it is said changes only with another element, or a file read again: re-saying it at every sync would turn it back while it is being switched.
    const said = Parameters.read(holder, spec.saidKey) as SaidPosition | undefined
    const signature = JSON.stringify(said ?? null)
    if (element.dataset.said !== signature) {
      element.dataset.said = signature
      element.said = said
    }
    element.entry = place?.basis?.read(spec)
    element.sources = place?.sources?.()
  }

  private writePosition(spec: PositionParameter, value: LocalPoint | GeoPoint, said: SaidPosition | undefined): void {
    const target = this.target
    if (!target) return
    const [first, second] = "lat" in value ? [value.lat, value.lng] : [value.eastM, value.northM]
    const round = spec.native === "geo" ? (n: number) => Math.round(n * 1e7) / 1e7 : (n: number) => Math.round(n * 1000) / 1000
    this.positionOf(spec)?.setAttribute("data-said", JSON.stringify(said ?? null))
    target.edit(draft => {
      Parameters.write(draft, spec.key, round(first))
      Parameters.write(draft, spec.secondKey, round(second))
      Parameters.write(draft, spec.saidKey, said)
    }, spec)
    this.changed()
    this.sync()
  }

  /** A set's row: its name, and its ticks under it. */
  private setRow(spec: ParameterSpec, box: HTMLElement): HTMLElement {
    const row = document.createElement("div")
    row.className = "parameter-row"
    const hint = this.read(spec.hint)
    if (hint) row.title = hint
    const name = document.createElement("span")
    name.textContent = this.read(spec.label) ?? spec.key
    // A space between them as every label of the form has: a position field flows on the name's line, and read "In the worldrelative".
    row.append(name, " ", box)
    return row
  }

  /** The ticks of a set: what the list offers now, with what the element states ticked. */
  private syncSet(spec: ParameterSpec, field: HTMLElement, element: ParameterHolder, context: unknown): void {
    if (spec.type !== "set") return
    const stated = Parameters.read(element, spec.key)
    const ticked = new Set(Array.isArray(stated) ? stated as string[] : [])
    const options = spec.options(element, context)
    if (options.length === 0) {
      field.textContent = this.read(spec.empty) ?? ""
      return
    }
    const same = [...field.querySelectorAll<HTMLInputElement>("input")].map(check => check.value).join("\n") === options.map(option => option.value).join("\n")
    if (!same) {
      field.replaceChildren(...options.map(option => {
        const item = document.createElement("label")
        const check = document.createElement("input")
        check.type = "checkbox"
        check.value = option.value
        item.append(check, " ", option.label)
        return item
      }))
    }
    for (const check of field.querySelectorAll<HTMLInputElement>("input")) check.checked = ticked.has(check.value)
  }

  private identify(field: HTMLElement, spec: ParameterSpec): void {
    field.dataset.key = spec.key
    if (this.idPrefix !== "") field.id = `${this.idPrefix}${spec.key}`
  }

  private write(spec: ParameterSpec, value: unknown): void {
    const target = this.target
    if (!target) return
    // What is written is held to the bounds the field has now, whatever was typed on the way: a
    // vehicle's windscreen is never more open than the glass allows, though "5" on its way to "95"
    // goes through the field.
    let written = value
    if (spec.type === "number" && typeof value === "number") {
      const element = target.read()
      if (element) {
        const bounds = ParameterForm.boundsOf(spec, element, target.context())
        // What was typed is in the field's own unit: a coverage is typed in percent and stored from 0 to 1.
        written = Math.max(bounds.min, Math.min(bounds.max, value)) / (spec.scale ?? 1)
      }
    }
    target.edit(draft => Parameters.write(draft, spec.key, written), spec)
    this.changed()
    // What one value implies for another (a thrust for an exhaust flow) shows at once, in the fields left empty.
    this.sync()
  }

  private read(text: SaidText | undefined): string | undefined {
    return this.said.read(text)
  }

  private static boundsOf(spec: NumberParameter, element: ParameterHolder, context?: unknown): { min: number, max: number } {
    const dynamic = spec.bounds?.(element, context)
    return { min: dynamic?.min ?? spec.min, max: dynamic?.max ?? spec.max }
  }

  /**
   * A colour as a colour field can hold it: #rrggbb, with #rgb spelt out. What the field cannot show is left as its
   * fallback grey, which only stands in the swatch until the author picks a colour of their own.
   */
  static swatchOf(colour: unknown, fallback: string): string {
    if (typeof colour !== "string") return fallback
    const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(colour)
    if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase()
    return /^#[0-9a-f]{6}$/i.test(colour) ? colour.toLowerCase() : fallback
  }

  /**
   * A value as a field shows it, in the unit it is typed in: no more digits than its step has decimals, and
   * never fewer than two (a step is a notch of the arrow, not a precision), and never a trailing zero. An
   * interpolated value (89.43046058333363) is not what anyone typed, and the field is for typing.
   */
  private static shown(value: number, spec: NumberParameter): string {
    const decimals = Math.max(2, Math.min(6, (String(spec.step).split(".")[1] ?? "").length))
    return String(Number((value * (spec.scale ?? 1)).toFixed(decimals)))
  }

  /** The choices of a field, for tests and for whatever needs them. */
  static choicesOf(spec: ChoiceParameter): string[] {
    return spec.choices.map(choice => choice.value)
  }
}
