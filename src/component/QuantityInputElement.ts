import type { ShownNumber } from "./NumberFields.js"
import type { UnitSymbol } from "./Units.js"
import { NumberFields } from "./NumberFields.js"
import { Units } from "./Units.js"
import { UnitSwitch } from "./UnitSwitch.js"

export const QUANTITY_INPUT_ELEMENT_NAME = "rr0-input-quantity"

const STYLE = `
rr0-input-quantity { display: inline-flex; align-items: center; white-space: nowrap; }
${UnitSwitch.CSS}
`

/** An input's own `value`, `min`, `max` and `step`, under what this element makes of them. */
const NATIVE = {
  value: Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!,
  valueAsNumber: Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "valueAsNumber")!
}

/**
 * A number field with its unit after it (see NumberFields: the unit after the field, never in its label), which shows and takes the
 * value in another unit once the unit is clicked: a speed stored in metres a second typed in knots, an altitude in metres read in feet.
 *
 * `<rr0-input-quantity unit="m"><input id="elevation" type="number" min="-500" max="9000" step="1"/></rr0-input-quantity>`: the field is
 * the one in it, with its id, its listeners and its bounds, all in the unit the value is STORED in (`unit`). `units` lists those it may be
 * shown in, space-separated, when the stored unit's own (see Units.cycleOf) are not the right ones; `difference` says the value is a
 * difference of two (a span of temperatures, which has no zero to shift).
 *
 * The field's `value` (and `valueAsNumber`, `min`, `max`, `step`) go on saying the value in its stored unit, whichever it is shown in:
 * what reads it, sets it or listens to its `input` events is unchanged, and never converts anything. Only what the field shows is in the
 * unit chosen, its bounds and its step with it. A value set while it is typed in, that only rounds what is being typed, leaves it as typed.
 *
 * The unit chosen is the reader's for its whole dimension (see UnitPreferences): every other quantity of it follows, field or text
 * (QuantityElement).
 *
 * The switch is made when the element is connected, or at once by `build()`.
 */
export class QuantityInputElement extends HTMLElement {
  private input?: HTMLInputElement
  private switcher?: UnitSwitch
  /** The bounds in the stored unit, which the field's own attributes say in the unit shown. */
  private readonly bounds = { min: "", max: "", step: "", placeholder: "" }
  /** The last value set, in the stored unit, and what it was shown as: read back as it was set, not as converted twice. */
  private written?: { stored: string, shown: string }

  static register(): void {
    if (!customElements.get(QUANTITY_INPUT_ELEMENT_NAME)) customElements.define(QUANTITY_INPUT_ELEMENT_NAME, QuantityInputElement)
  }

  /**
   * A field with its unit after it, as a form puts it in a label: in a quantity element when its unit converts, the field then the unit as
   * text when it does not, the field alone when it has none.
   */
  static withUnit(input: HTMLInputElement, unit: string | undefined, units?: string): Node[] {
    if (!unit) return [input]
    if (!Units.known(unit)) return [input, input.ownerDocument.createTextNode(` ${unit}`)]
    QuantityInputElement.register()
    const quantity = input.ownerDocument.createElement(QUANTITY_INPUT_ELEMENT_NAME)
    quantity.setAttribute("unit", unit)
    if (units) quantity.setAttribute("units", units)
    quantity.append(input)
    return [quantity]
  }

  /** Makes the switch, once, around the field it holds. */
  build(): void {
    if (this.switcher) return
    const input = this.querySelector<HTMLInputElement>("input")
    const stored = this.getAttribute("unit") ?? ""
    if (!input || !Units.known(stored)) return
    this.input = input
    for (const bound of ["min", "max", "step", "placeholder"] as const) this.bounds[bound] = input.getAttribute(bound) ?? ""
    const value = NATIVE.value.get!.call(input) as string
    this.switcher = new UnitSwitch(this, stored, this.getAttribute("units"), before => this.reshow(before), this.hasAttribute("difference"))
    this.intercept(input)
    this.append(" ", this.switcher.element)
    if (this.isConnected) UnitSwitch.styleFor(this, STYLE, QUANTITY_INPUT_ELEMENT_NAME)
    NumberFields.showsOwn(input, this.shownNumber(input))
    // What it held before it was built was in the stored unit.
    this.showBounds()
    this.setStored(value)
  }

  connectedCallback(): void {
    this.build()
    UnitSwitch.styleFor(this, STYLE, QUANTITY_INPUT_ELEMENT_NAME)
    this.switcher?.listen()
  }

  disconnectedCallback(): void {
    this.switcher?.forget()
  }

  /** The field it is made of. */
  get field(): HTMLInputElement | undefined {
    this.build()
    return this.input
  }

  /** The unit the value is shown in now. */
  get shownUnit(): UnitSymbol | undefined {
    return this.switcher?.unit
  }

  /** Shows the next unit of the cycle, as a click on the unit does. */
  nextUnit(): void {
    this.switcher?.next()
  }

  /** Another unit to store the value in, the field's value and bounds being in it from now on (a focal length that is a field of view). */
  setUnit(stored: UnitSymbol, units?: string): void {
    this.setAttribute("unit", stored)
    if (units === undefined) this.removeAttribute("units")
    else this.setAttribute("units", units)
    if (!this.switcher) return
    const value = this.storedValue()
    this.switcher.restore(stored, units ?? null)
    this.showBounds()
    this.setStored(value)
  }

  private get difference(): boolean {
    return this.hasAttribute("difference")
  }

  private get converting(): boolean {
    return this.switcher !== undefined && this.switcher.unit !== this.switcher.stored
  }

  /** `value` in the stored unit, in the unit shown, or back (`back`). */
  private convert(value: number, back = false): number {
    const { stored, unit } = this.switcher!
    return Units.clean(back ? Units.convert(value, unit, stored, this.difference) : Units.convert(value, stored, unit, this.difference))
  }

  private nativeValue(): string {
    return NATIVE.value.get!.call(this.input) as string
  }

  private setNative(value: string): void {
    NATIVE.value.set!.call(this.input, value)
  }

  /** The value in its stored unit, from what the field shows. */
  private storedValue(): string {
    const shown = this.nativeValue()
    if (!this.converting) return shown
    if (this.written && this.written.shown === shown) return this.written.stored
    const value = Number(shown)
    // "", "-", "1." are on their way to a number: they say what they say in any unit.
    if (shown.trim() === "" || !Number.isFinite(value) || !/^-?\d*\.?\d+$/.test(shown.trim())) return shown
    return String(this.convert(value, true))
  }

  /** Shows a value given in the stored unit. */
  private setStored(value: string): void {
    this.written = undefined
    if (!this.converting) {
      this.setNative(value)
      return
    }
    const number = Number(value)
    if (value.trim() === "" || !Number.isFinite(number)) {
      this.setNative(value)
      return
    }
    // Typed in, and only the rounding of what is typed (in the stored unit's decimals): what is typed stays as it is typed.
    const root = this.input!.getRootNode() as Document | ShadowRoot
    if (root.activeElement === this.input) {
      const typed = Number(this.storedValue())
      const decimals = (value.split(".")[1] ?? "").length
      if (Number.isFinite(typed) && Math.abs(typed - number) <= 0.5 * 10 ** -decimals + 1e-12) return
    }
    const shown = Units.shown(this.convert(number), Units.decimalsOf(this.shownStep()))
    this.setNative(shown)
    this.written = { stored: value, shown }
  }

  /** The step in the unit shown. */
  private shownStep(): string {
    const step = this.bounds.step
    if (!this.converting || step === "" || step === "any" || !Number.isFinite(Number(step))) return step
    return String(Units.stepIn(Number(step), this.switcher!.stored, this.switcher!.unit))
  }

  /** The bounds in the unit shown, on the field's own attributes, which the browser reads. */
  private showBounds(): void {
    const input = this.input!
    for (const bound of ["min", "max"] as const) {
      const value = this.bounds[bound]
      const number = Number(value)
      const shown = value === "" || !Number.isFinite(number) || !this.converting ? value
        : String(bound === "min" ? Math.floor(this.convert(number)) : Math.ceil(this.convert(number)))
      if (shown === "") input.removeAttribute(bound)
      else input.setAttribute(bound, shown)
    }
    const step = this.shownStep()
    if (step === "") input.removeAttribute("step")
    else input.setAttribute("step", step)
    // What stands in an empty field, when it is a value (a cloud base of 1000 m), is one too.
    const placeholder = this.bounds.placeholder
    const number = Number(placeholder)
    if (placeholder === "") input.removeAttribute("placeholder")
    else {
      input.setAttribute("placeholder", !this.converting || placeholder.trim() === "" || !Number.isFinite(number) ? placeholder
        : Units.shown(this.convert(number), Units.decimalsOf(step)))
    }
  }

  /** Shown in another unit than before: the same value, said in it, its bounds with it. */
  private reshow(before: UnitSymbol): void {
    if (!this.input) return
    const shown = this.nativeValue()
    const number = Number(shown)
    let stored = shown
    if (this.written && this.written.shown === shown) stored = this.written.stored
    else if (shown.trim() !== "" && Number.isFinite(number)) {
      stored = String(Units.clean(Units.convert(number, before, this.switcher!.stored, this.difference)))
    }
    this.showBounds()
    this.setStoredUnfocused(stored)
    // Its width follows what it may now hold (29,528 ft where 9,000 m stood).
    NumberFields.fit(this)
  }

  private setStoredUnfocused(value: string): void {
    this.written = undefined
    if (!this.converting) {
      this.setNative(value)
      return
    }
    const number = Number(value)
    if (value.trim() === "" || !Number.isFinite(number)) {
      this.setNative(value)
      return
    }
    const shown = Units.shown(this.convert(number), Units.decimalsOf(this.shownStep()))
    this.setNative(shown)
    this.written = { stored: value, shown }
  }

  /** What NumberFields sizes and holds the field by: what it shows, with the bounds it shows. */
  private shownNumber(input: HTMLInputElement): ShownNumber {
    const element = this
    return {
      get value() {
        return element.nativeValue()
      },
      set value(value: string) {
        element.written = undefined
        element.setNative(value)
      },
      get min() {
        return input.getAttribute("min") ?? ""
      },
      get max() {
        return input.getAttribute("max") ?? ""
      },
      get step() {
        return input.getAttribute("step") ?? ""
      }
    }
  }

  /** The field's value and bounds, in the stored unit for whatever reads or sets them. */
  private intercept(input: HTMLInputElement): void {
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => this.storedValue(),
      set: (value: unknown) => this.setStored(value === null || value === undefined ? "" : String(value))
    })
    Object.defineProperty(input, "valueAsNumber", {
      configurable: true,
      get: () => {
        if (!this.converting) return NATIVE.valueAsNumber.get!.call(input) as number
        const stored = this.storedValue()
        return stored.trim() === "" ? NaN : Number(stored)
      },
      set: (value: number) => this.setStored(Number.isFinite(value) ? String(value) : "")
    })
    for (const bound of ["min", "max", "step", "placeholder"] as const) {
      Object.defineProperty(input, bound, {
        configurable: true,
        get: () => this.bounds[bound],
        set: (value: unknown) => {
          this.bounds[bound] = value === null || value === undefined ? "" : String(value)
          this.showBounds()
        }
      })
    }
  }
}
