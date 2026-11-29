import type { UnitDimension, UnitShower, UnitSymbol } from "./Units.js"
import type { QuantityMessages } from "./messages/QuantityMessages.js"
import { UnitPreferences, Units } from "./Units.js"
import { HostLocale } from "../i18n/locale.js"
import { quantityMessages } from "./messages/QuantityMessages.js"

/**
 * The unit after a quantity, which shows it in the next unit of its cycle once clicked: as a date says whether it is precise (see
 * DateInputElement), it reads as the text it is, in the font around it, underlined as a link is, and stays a button for the keyboard and
 * for what reads the page. A unit with nothing to switch to (a cycle of one) is plain text.
 *
 * What it switches is the unit of its dimension (see UnitPreferences): every quantity of the same dimension follows.
 */
export class UnitSwitch implements UnitShower {
  /** What every quantity's unit looks like, wherever its element stands (light DOM, so that the styles of the page it is in reach it). */
  static readonly CSS = `
.quantity-unit { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-decoration: underline; text-decoration-style: dotted; text-underline-offset: .15em; white-space: nowrap; }
.quantity-unit:hover { text-decoration-style: solid; }
.quantity-unit:focus-visible { outline: 2px solid #4af; outline-offset: 2px; border-radius: 2px; }
span.quantity-unit { cursor: inherit; text-decoration: none; }
`

  /**
   * Puts the units' style where `host` stands, once for each page or shadow root: in the element itself, it would be part of the text the
   * quantity reads as.
   */
  static styleFor(host: HTMLElement, css: string, id: string): void {
    const root = host.getRootNode()
    const holder = root instanceof ShadowRoot ? root : host.ownerDocument.head
    if (!holder || holder.querySelector(`style[data-rr0-style="${id}"]`)) return
    const style = host.ownerDocument.createElement("style")
    style.dataset.rr0Style = id
    style.textContent = css
    holder.append(style)
  }

  readonly element: HTMLElement
  private cycle: readonly UnitSymbol[]
  private shownUnit: UnitSymbol
  private words?: QuantityMessages

  /**
   * @param stored the unit the value is kept in.
   * @param listed the units it may be shown in, space-separated, if not the stored unit's own (see Units.cycleOf).
   * @param host the element it stands in, whose language its tooltip speaks.
   * @param shown called once it shows another unit, with the unit it showed before.
   * @param difference whether the quantity is a difference of two (see Units.convert).
   */
  constructor(host: HTMLElement, stored: UnitSymbol, listed: string | null, private readonly shown: (before: UnitSymbol) => void,
              private readonly difference = false) {
    this.cycle = Units.cycleOf(stored, listed, difference)
    this.shownUnit = UnitPreferences.shownOf(this.cycle)
    const doc = host.ownerDocument
    const switchable = this.cycle.length > 1
    const element = this.element = doc.createElement(switchable ? "button" : "span")
    element.className = "quantity-unit"
    if (element instanceof HTMLButtonElement) {
      element.type = "button"
      element.addEventListener("click", event => {
        // Inside a label, a click goes on to the field it labels: switching the unit is not typing in it.
        event.preventDefault()
        // Nor is it a click on what holds it: a chip that leads to its panel stays where it is.
        event.stopPropagation()
        this.next()
      })
    }
    this.render()
    void quantityMessages.load(HostLocale.preferencesFor(host)[0] ?? "en").then(words => {
      this.words = words
      this.render()
    })
  }

  get dimension(): UnitDimension {
    return Units.dimensionOf(this.cycle[0])
  }

  /** The unit the value is kept in. */
  get stored(): UnitSymbol {
    return this.cycle[0]
  }

  /** The unit it is shown in now. */
  get unit(): UnitSymbol {
    return this.shownUnit
  }

  /** Shows the next unit of its cycle, and every quantity of the same dimension in it. */
  next(): void {
    const index = this.cycle.indexOf(this.shownUnit)
    UnitPreferences.choose(this.cycle[(index + 1) % this.cycle.length])
  }

  /** Another stored unit (or units), the value being kept in that one from now on: shown as the reader chose for its dimension. */
  restore(stored: UnitSymbol, listed: string | null): void {
    const before = this.shownUnit
    this.cycle = Units.cycleOf(stored, listed, this.difference)
    this.shownUnit = UnitPreferences.shownOf(this.cycle)
    this.render()
    if (before !== this.shownUnit) this.shown(before)
  }

  unitChosen(): void {
    const before = this.shownUnit
    this.shownUnit = UnitPreferences.shownOf(this.cycle)
    if (before === this.shownUnit) return
    this.render()
    this.shown(before)
  }

  listen(): void {
    UnitPreferences.listen(this)
    // Chosen elsewhere while it was out of the page.
    this.unitChosen()
  }

  forget(): void {
    UnitPreferences.forget(this)
  }

  private render(): void {
    this.element.textContent = this.shownUnit
    const words = this.words
    if (!words || this.cycle.length < 2) return
    const next = this.cycle[(this.cycle.indexOf(this.shownUnit) + 1) % this.cycle.length]
    this.element.title = words.unitHint.replace("{unit}", words.names[this.shownUnit]).replace("{next}", words.names[next])
  }
}
