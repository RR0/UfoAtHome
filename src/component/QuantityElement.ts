import type { UnitSymbol } from "./Units.js"
import { HostLocale } from "../i18n/locale.js"
import { Units } from "./Units.js"
import { UnitSwitch } from "./UnitSwitch.js"

export const QUANTITY_ELEMENT_NAME = "rr0-quantity"

const STYLE = `
rr0-quantity { white-space: nowrap; }
${UnitSwitch.CSS}
`

/**
 * A quantity as text, its unit after it, which shows it in another unit once the unit is clicked, as a quantity field does (see
 * QuantityInputElement): a wind of 3.2 m/s read in knots, an aircraft's altitude in feet read in metres.
 *
 * `<rr0-quantity unit="m/s" value="3.2" digits="1"></rr0-quantity>`: `value` in the unit it is stated in (`unit`), `digits` the most
 * decimals it is shown with (none by default), `units` the units it may be shown in if not its unit's own (see Units.cycleOf),
 * `difference` for a difference of two temperatures. A unit it does not know how to convert is shown as it is, with nothing to click.
 *
 * The unit chosen is the reader's for its whole dimension (see UnitPreferences).
 */
export class QuantityElement extends HTMLElement {
  static observedAttributes = ["value", "unit", "units", "digits"]

  private switcher?: UnitSwitch
  private readonly shownValue: HTMLSpanElement
  private readonly plainUnit: HTMLSpanElement

  static register(): void {
    if (!customElements.get(QUANTITY_ELEMENT_NAME)) customElements.define(QUANTITY_ELEMENT_NAME, QuantityElement)
  }

  /** A quantity element for a value, ready to be put where it is read. */
  static of(doc: Document, value: number, unit: string, digits = 0, units?: string): QuantityElement {
    QuantityElement.register()
    const element = doc.createElement(QUANTITY_ELEMENT_NAME) as QuantityElement
    element.setAttribute("unit", unit)
    if (units) element.setAttribute("units", units)
    element.setAttribute("digits", String(digits))
    element.setAttribute("value", String(value))
    return element
  }

  constructor() {
    super()
    this.shownValue = this.ownerDocument.createElement("span")
    this.shownValue.className = "quantity-value"
    this.plainUnit = this.ownerDocument.createElement("span")
    this.plainUnit.className = "quantity-unit"
  }

  connectedCallback(): void {
    UnitSwitch.styleFor(this, STYLE, QUANTITY_ELEMENT_NAME)
    if (!this.shownValue.isConnected) this.replaceChildren(this.shownValue, "\u00a0")
    this.rebuild()
    this.switcher?.listen()
  }

  disconnectedCallback(): void {
    this.switcher?.forget()
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after || !this.isConnected) return
    if (name === "unit" || name === "units") this.rebuild()
    else this.render()
  }

  /** The value, in its unit. */
  get value(): number | undefined {
    const value = this.getAttribute("value")
    return value === null || value.trim() === "" || !Number.isFinite(Number(value)) ? undefined : Number(value)
  }

  set value(value: number | undefined) {
    if (value === undefined) this.removeAttribute("value")
    else this.setAttribute("value", String(value))
  }

  /** The unit it is shown in now. */
  get shownUnit(): string {
    return this.switcher?.unit ?? this.getAttribute("unit") ?? ""
  }

  /** What it reads as, value and unit ("10.5 kn"). */
  get text(): string {
    return this.shownValue.textContent === "" ? "" : `${this.shownValue.textContent} ${this.shownUnit}`
  }

  /** Shows the next unit of its cycle, as a click on the unit does. */
  nextUnit(): void {
    this.switcher?.next()
  }

  private rebuild(): void {
    const unit = this.getAttribute("unit") ?? ""
    const units = this.getAttribute("units")
    if (Units.known(unit)) {
      if (this.switcher) this.switcher.restore(unit, units)
      else {
        this.switcher = new UnitSwitch(this, unit, units, () => this.render(), this.hasAttribute("difference"))
        if (this.isConnected) this.switcher.listen()
      }
      this.plainUnit.remove()
      this.append(this.switcher.element)
    } else {
      this.switcher?.forget()
      this.switcher?.element.remove()
      this.switcher = undefined
      this.plainUnit.textContent = unit
      this.append(this.plainUnit)
    }
    this.render()
  }

  private render(): void {
    const value = this.value
    if (value === undefined) {
      this.shownValue.textContent = ""
      return
    }
    const digits = Math.max(0, Math.min(6, Number(this.getAttribute("digits") ?? 0) || 0))
    const stored = this.getAttribute("unit") as UnitSymbol
    const shown = this.switcher ? Units.convert(value, stored, this.switcher.unit, this.hasAttribute("difference")) : value
    const format = new Intl.NumberFormat(HostLocale.preferencesFor(this)[0] ?? "en", { maximumFractionDigits: digits })
    this.shownValue.textContent = format.format(shown)
  }
}
