import type { UnitSymbol } from "./Units.js"
import { HostLocale } from "../i18n/locale.js"
import { UnitPreferences, Units } from "./Units.js"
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
    // Read before it is in a page (a cell filled, then put in its table): it says its value from now.
    element.build()
    return element
  }

  /**
   * Says a value with its unit in `target`: as a quantity element when the unit converts and the value is a number ("12.5"), with as many
   * decimals as it is written with; as the text it is otherwise ("12.5 °", "dense").
   */
  static fill(target: HTMLElement, value: string, unit: string): void {
    const number = Number(value)
    if (Units.known(unit) && /^-?\d+(\.\d+)?$/.test(value.trim()) && Number.isFinite(number)) {
      target.replaceChildren(QuantityElement.of(target.ownerDocument, number, unit, (value.split(".")[1] ?? "").length))
    } else target.textContent = unit === "" ? value : `${value} ${unit}`
  }

  /** A value stored in `unit`, said in the unit the reader chose ("1,200 ft", "366 m"), for a text nobody can click (a tooltip). */
  static say(value: number, unit: string, digits = 0, locale?: string, units?: string, step?: number): string {
    const shown = UnitPreferences.inShown(value, unit, units)
    const rounded = step ? Math.round(shown.value / step) * step : shown.value
    return `${rounded.toLocaleString(locale, { maximumFractionDigits: digits })} ${shown.unit}`
  }

  /**
   * A distance in metres as a sentence says it, in the system the reader chose for lengths: "540 m" or "1.7 km", "1,772 ft" or "1.1 mi".
   * Under ten, a decimal.
   */
  static distance(distanceM: number, locale?: string): string {
    const imperial = UnitPreferences.inShown(1, "m", "m km ft mi").unit === "ft" || UnitPreferences.inShown(1, "m", "m km ft mi").unit === "mi"
    const [small, large, threshold] = imperial ? ["ft", "mi", 1609.344] as const : ["m", "km", 1000] as const
    const value = Units.convert(distanceM, "m", distanceM >= threshold ? large : small)
    const digits = distanceM >= threshold ? 1 : value < 10 ? 1 : 0
    return `${value.toLocaleString(locale, { maximumFractionDigits: digits })} ${distanceM >= threshold ? large : small}`
  }

  constructor() {
    super()
    this.shownValue = this.ownerDocument.createElement("span")
    this.shownValue.className = "quantity-value"
    this.plainUnit = this.ownerDocument.createElement("span")
    this.plainUnit.className = "quantity-unit"
  }

  /** Makes what it shows, once: on connection, or before for an element read before it is in a page. */
  build(): void {
    if (this.shownValue.parentNode === this) return
    this.replaceChildren(this.shownValue, " ")
    this.rebuild()
  }

  connectedCallback(): void {
    UnitSwitch.styleFor(this, STYLE, QUANTITY_ELEMENT_NAME)
    this.build()
    this.switcher?.listen()
  }

  disconnectedCallback(): void {
    this.switcher?.forget()
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null): void {
    if (before === after || this.shownValue.parentNode !== this) return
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
