import { FieldQualifier } from "./FieldQualifier.js"
import type { SightingTime } from "../engine/model/Sighting.js"
import type { DateBounds } from "./EdtfDateField.js"
import { HostLocale } from "../i18n/locale.js"
import { EdtfDateField } from "./EdtfDateField.js"
import { HelpPopover } from "./HelpPopover.js"
import type { EdtfDateFieldMessages } from "./EdtfDateField.js"

export const DATE_INPUT_ELEMENT_NAME = "rr0-date-input"

const STYLE = `
rr0-date-input { position: relative; display: inline-flex; align-items: center; gap: .3em; }
rr0-date-input .edtf-field { position: relative; display: inline-flex; align-items: center; }
/* As wide as what it says, a date, a time and its doubt (~) at least, with room for the (?) at its end: narrower, the doubt was cut off. */
rr0-date-input .edtf-field input[type="text"] { padding-right: 2.1em; field-sizing: content; width: auto; min-width: calc(18ch + 3.2em); }
rr0-date-input .edtf-help { position: absolute; right: .6em; top: 50%; transform: translateY(-50%); box-sizing: border-box; width: 1.2em; height: 1.2em; min-height: 0; min-width: 0; padding: 0; border: 1px solid currentColor; border-radius: 50%; background: none; color: inherit; font-size: .75em; line-height: 1; cursor: help; opacity: .7; }
rr0-date-input .edtf-helppop { position: absolute; left: 0; bottom: calc(100% + .35em); z-index: 5; max-width: 26em; padding: .35em .6em; border-radius: 4px; background: rgba(0, 0, 0, .88); color: #fff; font-size: .8rem; line-height: 1.35; white-space: normal; pointer-events: none; }
rr0-date-input .edtf-helppop { pointer-events: auto; min-width: 16em; }
rr0-date-input .edtf-helppop p { margin: 0 0 .3em; font-weight: 600; }
rr0-date-input .edtf-helppop ul { margin: 0; padding-left: 1.1em; }
/* What says how the date is said (precise, imprecise): the same font as the label, a link's underline and nothing of a button, and after the
   field, as a position's absolute or relative (see PositionInputElement), so that the label and what its value stands on (see
   BasisInputElement.labelled) are against the field, and every field with a way of saying it reads "label, field, how". It stays a button, for
   the keyboard and for what reads the page. */
.edtf-mode { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-decoration: underline; text-decoration-style: dotted; text-underline-offset: .15em; }
.edtf-mode:hover { text-decoration-style: solid; }
.edtf-mode:focus-visible { outline: 2px solid #4af; outline-offset: 2px; border-radius: 2px; }
rr0-date-input [hidden] { display: none !important; }
${HelpPopover.css("rr0-date-input .edtf-helppop")}
`

/**
 * A date as the project says it: precise (a picker for a full instant) or in EDTF (a text, for a bare year, a
 * month, a time with no date, or any date with a doubt) — see EdtfDateField, which does the work this element stands on.
 *
 * `<rr0-date-input name="obs-time">` (or `date-only`, for a day with no time of day: a birth) makes, in its own light DOM so that the page's styles reach them, a
 * datetime-local (`obs-time-native`), a text (`obs-time`) and a button that says which of the two the date is said
 * in («precise» or «EDTF») and swaps them. The text's tooltip says what is deduced from it ("→ May 1950 — uncertain"); in
 * it, a (?) opens the syntax the text takes. The ids derive from `name`,
 * which is how an editor that holds several finds the control it means.
 *
 * It says what the date now is by a `datechange` event, whose `detail.time` is a SightingTime or `undefined` once
 * cleared — never for a text that does not read yet. `time` sets what it shows, telling nobody.
 *
 * The controls are made when the element is connected, or at once by `build()`: an element in a template that is not
 * yet in a page is not upgraded until it is, and an editor has to reach the controls before that.
 */
export class DateInputElement extends HTMLElement {
  private dateField?: EdtfDateField
  private shown?: SightingTime
  /** Its words, given by the editor it stands in (see messages): none before, in no language. */
  private wording?: EdtfDateFieldMessages
  private helpPopup?: HTMLElement

  /** Makes the controls, once. */
  build(): void {
    if (this.dateField) return
    const name = this.getAttribute("name")
    const doc = this.ownerDocument
    const style = doc.createElement("style")
    style.textContent = STYLE
    const field = doc.createElement("span")
    field.className = "edtf-field"
    const picker = doc.createElement("input")
    // A date of birth has no time of day: a datetime-local would stay half entered, and so say nothing, until
    // an hour nobody has is typed (see EdtfDateField.writeFromPicker).
    picker.type = this.hasAttribute("date-only") ? "date" : "datetime-local"
    if (picker.type !== "date") picker.step = "60"
    const text = doc.createElement("input")
    text.type = "text"
    text.hidden = true
    const help = doc.createElement("button")
    help.type = "button"
    help.className = "edtf-help"
    help.textContent = "?"
    help.hidden = true
    const popup = doc.createElement("div")
    popup.className = "edtf-helppop"
    HelpPopover.attach(help, popup)
    this.helpPopup = popup
    if (name) {
      picker.id = `${name}-native`
      text.id = name
    }
    field.append(picker, text, help, popup)
    const mode = doc.createElement("button")
    mode.type = "button"
    mode.className = "edtf-mode"
    this.modeButton = mode
    this.append(style, field, mode)
    this.dateField = new EdtfDateField({ picker, text, mode, help }, this.wording,
      time => this.dispatchEvent(new CustomEvent("datechange", { detail: { time }, bubbles: true, composed: true })),
      HostLocale.preferencesFor(this)[0] ?? "en")
    help.addEventListener("click", () => this.toggleHelp())
    // How the date is said is part of its label (see .edtf-mode): saying it another way goes on to the field that says it so.
    mode.addEventListener("click", () => this.focus())
    // Said once the field has changed its way (its own listener, set before): what depends on a date being imprecise follows (an
    // observation's uncertain dates, see SightingEditorElement.uncertainParts).
    mode.addEventListener("click", () => this.dispatchEvent(new CustomEvent("datemodechange", { detail: { precise: this.precise }, bubbles: true, composed: true })))
    this.shown = undefined
    this.fillHelp()
  }

  /** "précise"/"imprécise": its own until it is put in the label (see FieldQualifier). */
  private modeButton?: HTMLButtonElement

  connectedCallback(): void {
    this.build()
    // "précise"/"imprécise" qualifies the label: said right after its name (unscoped, its style follows it there).
    if (this.modeButton) FieldQualifier.place(this, this.modeButton)
    // Its label, beside it in the row that holds them, is not a <label> (a click on one went to the hidden picker, or nowhere): a click
    // on its words goes to the field all the same (dicté 2026-11-21).
    this.holder = this.parentElement?.tagName === "LABEL" ? undefined : this.parentElement ?? undefined
    this.holder?.addEventListener("click", this.focusFromLabel)
    document.addEventListener("pointerdown", this.closeHelpOutside, true)
    document.addEventListener("keydown", this.closeHelpOnEscape, true)
  }

  disconnectedCallback(): void {
    this.holder?.removeEventListener("click", this.focusFromLabel)
    this.holder = undefined
    document.removeEventListener("pointerdown", this.closeHelpOutside, true)
    document.removeEventListener("keydown", this.closeHelpOnEscape, true)
  }

  /** The row it is in with its label, listened to while it is in it. */
  private holder?: HTMLElement

  private readonly focusFromLabel = (event: Event): void => {
    const target = event.target as Element | null
    if (!target || this.contains(target) || target.closest("input, select, textarea, button, a, [tabindex], rr0-date-input") !== null) return
    this.focus()
  }

  /** Puts the focus in the field that says the date as it is said now: the picker for a precise one, the text for one in EDTF. */
  override focus(options?: FocusOptions): void {
    const field = this.querySelector<HTMLInputElement>(".edtf-field > input:not([hidden])")
    field?.focus(options)
  }

  private readonly closeHelpOutside = (event: Event): void => {
    if (this.helpPopup && !this.helpPopup.hidden && !event.composedPath().includes(this)) HelpPopover.show(this.helpPopup, false)
  }

  private readonly closeHelpOnEscape = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.helpPopup) HelpPopover.show(this.helpPopup, false)
  }

  private toggleHelp(): void {
    if (this.helpPopup) HelpPopover.show(this.helpPopup, this.helpPopup.hidden)
  }

  /** The syntax the text takes, one line to a line of the message. */
  private fillHelp(): void {
    const popup = this.helpPopup
    if (!popup || !this.wording) return
    const title = this.ownerDocument.createElement("p")
    title.textContent = this.wording.dateHelpTitle
    const list = this.ownerDocument.createElement("ul")
    for (const line of this.wording.dateHelpLines.split("\n")) {
      const item = this.ownerDocument.createElement("li")
      item.textContent = line
      list.append(item)
    }
    popup.replaceChildren(title, list)
  }

  /** What the text's tooltip says when there is nothing to deduce from it. */
  set hint(hint: string) {
    this.field.setHint(hint)
  }

  /** The field this element is made of, for whoever needs the detail of it. */
  get field(): EdtfDateField {
    this.build()
    return this.dateField!
  }

  /** What the date shows. Setting it writes nothing and tells nobody. */
  get time(): SightingTime | undefined {
    return this.shown
  }

  set time(time: SightingTime | undefined) {
    this.shown = time
    this.field.set(time)
  }

  /** How far the date may go (see EdtfDateField.setBounds): none, any date. */
  setBounds(bounds: DateBounds | undefined): void {
    this.field.setBounds(bounds)
  }

  /** Whether the date is said as a precise instant, in the picker, rather than in EDTF. */
  get precise(): boolean {
    return this.field.isPrecise
  }

  /** Shows the picker (a precise date) or the text (EDTF). A mode is a way of saying a date, not a statement of it: nothing is written. */
  setPrecise(precise: boolean): void {
    this.field.setPrecise(precise)
  }

  /** Words the date again: its button, its placeholder, its help. */
  set messages(messages: EdtfDateFieldMessages) {
    this.wording = messages
    if (this.dateField) {
      this.dateField.setMessages(messages, HostLocale.preferencesFor(this)[0] ?? "en")
      this.fillHelp()
    }
  }
}

export function register(): void {
  if (!customElements.get(DATE_INPUT_ELEMENT_NAME)) customElements.define(DATE_INPUT_ELEMENT_NAME, DateInputElement)
}
