import { QuantityInputElement } from "./QuantityInputElement.js"
import { Arounds, type Around } from "../engine/model/Around.js"
import { AroundNoise } from "../engine/traffic/AroundNoise.js"
import { BasisInputElement, type BasisInputMessages } from "./BasisInputElement.js"
import { ValueBasis, type ValuePanelHost } from "./ValueBasis.js"
import { HintElement } from "./HintElement.js"
import { NumberFields } from "./NumberFields.js"
import type { AroundMessages } from "./messages/AroundMessages.js"

/** A count's field: its key in Around, the most it takes, and its unit. */
const COUNTS: { key: "cars" | "trucks" | "people" | "talking" | "withinM", max: number, unit?: string }[] = [
  { key: "cars", max: 999 },
  { key: "trucks", max: 999 },
  { key: "people", max: 9999 },
  { key: "talking", max: 9999 },
  { key: "withinM", max: 9999, unit: "m" }
]
/**
 * The section of the editor that says what was around the observer (see Around): the cars, trucks and people there at once within a
 * radius, each figure with what it rests on beside it (a road is a road of the decor, which gives off its traffic: see DecorNoise); and what that sounds like where the observer stands
 * (see AroundNoise), which is what an aircraft is heard against. Blank fields say nothing; the section empty, the recording says nothing.
 */
export class AroundPanel {
  private messages?: AroundMessages
  private basisMessages?: BasisInputMessages

  constructor(private readonly root: HTMLElement, private readonly host: ValuePanelHost) {}

  /** Its words, and those of the basis window it shares with the other values of the editor. */
  localize(messages: AroundMessages, basis: BasisInputMessages): void {
    this.messages = messages
    this.basisMessages = basis
    this.render()
  }

  /** Draws it again from the recording: a recording read, an undo. */
  render(): void {
    const messages = this.messages
    if (!messages) return
    const title = this.root.querySelector(".section-title")
    if (title) title.replaceChildren(document.createTextNode(messages.title), " ", HintElement.of(messages.hint))
    const body = this.root.querySelector(".around-body") ?? this.root
    const around = this.host.sighting().around ?? {}
    const counted = document.createElement("div")
    counted.className = "around-counted"
    counted.append(this.heading(messages.counted))
    for (const field of COUNTS) {
      const label = messages[field.key === "withinM" ? "within" : field.key]
      counted.append(this.field(label, `around.${field.key}`, around[field.key], field.max, "1", field.unit ?? "", value => this.edit(next => {
        if (value === undefined) delete next[field.key]
        else next[field.key] = value
      }), field.key === "withinM" ? String(Arounds.DEFAULT_WITHIN_M) : undefined))
    }
    const heard = document.createElement("output")
    heard.className = "place-status around-heard"
    const level = AroundNoise.dbA(this.host.sighting().around)
    heard.textContent = Number.isFinite(level) ? messages.heard.replace("{level}", level.toFixed(0)) : messages.quiet
    body.replaceChildren(counted, heard)
    NumberFields.fit(body)
  }

  private heading(text: string): HTMLElement {
    const heading = document.createElement("h4")
    heading.className = "around-heading"
    heading.textContent = text
    return heading
  }

  /** A figure's field: its label, its basis, the field, its unit after it. Blank says nothing. */
  private field(text: string, path: string, value: number | undefined, max: number, step: string, unit: string, set: (value: number | undefined) => void, placeholder?: string): HTMLElement {
    const label = document.createElement("label")
    const name = document.createElement("span")
    name.textContent = text
    const input = document.createElement("input")
    input.type = "number"
    input.min = "0"
    input.max = String(max)
    input.step = step
    input.dataset.path = path
    if (placeholder) input.placeholder = placeholder
    input.value = value === undefined ? "" : String(value)
    // What a figure rests on is said of a figure: a blank field has none to say it of.
    const basis = ValueBasis.of(path, this.host, this.basisMessages)
    basis.hidden = value === undefined
    input.addEventListener("input", () => {
      const typed = Number(input.value)
      const next = input.value === "" || !Number.isFinite(typed) ? undefined : typed
      basis.hidden = next === undefined
      set(next)
    })
    label.append(BasisInputElement.labelled(name, basis), ...QuantityInputElement.withUnit(input, unit, unit === "m" ? "m km ft mi" : undefined))
    return label
  }

  /**
   * Changes what is around and says so. Typed into, the panel is not drawn again (the caret stays where it is), only what it sounds like.
   */
  private edit(change: (next: Around) => void): void {
    const sighting = this.host.sighting()
    this.host.editing()
    const next: Around = { ...(sighting.around ?? {}) }
    change(next)
    sighting.around = Arounds.read(next)
    this.host.changed()
    this.refreshHeard()
  }

  private refreshHeard(): void {
    const heard = this.root.querySelector(".around-heard")
    const messages = this.messages
    if (!heard || !messages) return
    const level = AroundNoise.dbA(this.host.sighting().around)
    heard.textContent = Number.isFinite(level) ? messages.heard.replace("{level}", level.toFixed(0)) : messages.quiet
  }
}
