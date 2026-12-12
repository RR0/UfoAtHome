/**
 * Fields whose placeholder is never cut short where there is room for all of it.
 *
 * The fields of a form section stand in the columns of its grid (see `.form-section` in sightingEditorTemplate), one to a cell. A
 * placeholder longer than a column ("séparés par des virgules", "AAAA-MM-JJThh:mm[?~%] ou hh:mm" of a date said in text) was cut
 * there while the next column stood empty. The section's columns are made as wide as its most demanding field needs (`--placeholder-column`),
 * the section's width at most: fewer columns, but each field still in a cell of its own, level with the others. (A field taking more
 * columns than one left holes in a grid whose count of columns changes with its width: the end date went under the start date.)
 * Laid out again whenever the section is (its width, a field shown or hidden by a mode button: "précise").
 */
export class PlaceholderFields {
  private static readonly FIELDS =
    'input:is([type="text"], [type="search"], [type="url"], [type="email"], [type="number"], :not([type]))[placeholder]:not([placeholder=""])'
  /** What may stand for such a field in another mode, a date's picker. */
  private static readonly OTHERS = 'input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="range"], [type="color"])'
  private static readonly observed = new WeakSet<HTMLElement>()
  private static context?: CanvasRenderingContext2D | null

  /** Lays out the sections under `root` that hold such fields, and again whenever they change. */
  static fit(root: ParentNode): void {
    for (const section of root.querySelectorAll<HTMLElement>(".form-section")) {
      // Every section, not only those with a placeholder yet: some are given theirs after (in their language, from what is known).
      PlaceholderFields.layOut(section)
      if (PlaceholderFields.observed.has(section)) continue
      PlaceholderFields.observed.add(section)
      if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => PlaceholderFields.layOut(section)).observe(section)
      // A mode button shows one field for another without the section changing size.
      section.addEventListener("click", () => requestAnimationFrame(() => PlaceholderFields.layOut(section)))
    }
  }

  private static layOut(section: HTMLElement): void {
    if (getComputedStyle(section).display !== "grid") return
    // What each field's line takes with the field as wide as its placeholder: the widest is the least width of the section's columns.
    const fitted: [HTMLInputElement, number, HTMLElement, number][] = []
    for (const label of section.querySelectorAll<HTMLElement>(":scope > :is(label, .field)")) {
      // The field shown, as wide as the widest of the label's fields, the one of the other mode included: a date said exactly is as long
      // as one said in text, whichever is shown ("précise"/"imprécise").
      const fields = [...label.querySelectorAll<HTMLInputElement>(PlaceholderFields.FIELDS)]
      const shown = (inputs: Iterable<HTMLInputElement>) => [...inputs].find(input => input.getClientRects().length > 0)
      // Shown, a field with a placeholder; else the one standing for it, without one (a date's picker).
      const field = shown(fields) ?? (fields.length > 0 ? shown(label.querySelectorAll<HTMLInputElement>(PlaceholderFields.OTHERS)) : undefined)
      const needs = fields.map(input => PlaceholderFields.widthOf(input)).filter(need => need !== undefined)
      if (!field || needs.length === 0) continue
      const need = Math.max(...needs)
      field.style.minWidth = `${need}px`
      fitted.push([field, need, label, PlaceholderFields.lineWidth(label)])
    }
    const widest = Math.max(0, ...fitted.map(([, , , required]) => required))
    const column = widest > 0 ? `${Math.ceil(widest)}px` : ""
    if (section.style.getPropertyValue("--placeholder-column") !== column) section.style.setProperty("--placeholder-column", column)
    // Narrower by what would still not fit where the section is narrower than that.
    for (const [field, need, label, required] of fitted) {
      field.style.minWidth = `${Math.max(0, need - Math.max(0, required - label.clientWidth))}px`
    }
  }

  /** How wide the line of a label's field is, all on one line: what stands beside the field (a unit, "précise") wraps under it rather
   * than overflow, which a scrollWidth does not see. What takes a line of its own (the name above, what is said under) is left out. */
  private static lineWidth(label: HTMLElement): number {
    // The label's own line and those inside it (a date's field and its "précise"), each kept on one line while measured.
    // And none of what stands on them shrunk to fit, which would hide what is lacking as well as a wrap does.
    const all = [label, ...label.querySelectorAll<HTMLElement>("*")]
    const wrapping = all.filter(element => getComputedStyle(element).flexWrap === "wrap")
    const wraps = wrapping.map(element => element.style.flexWrap)
    const shrinks = all.map(element => element.style.flexShrink)
    for (const element of wrapping) element.style.flexWrap = "nowrap"
    for (const element of all) element.style.flexShrink = "0"
    const style = getComputedStyle(label)
    const gap = Number.parseFloat(style.columnGap) || 0
    let width = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight) || 0
    let items = 0
    for (const child of label.childNodes) {
      if (child instanceof HTMLElement) {
        const box = child.getBoundingClientRect()
        if (box.width === 0 || getComputedStyle(child).flexBasis === "100%") continue
        width += Math.max(child.scrollWidth, box.width)
        items++
      } else if (child.nodeType === Node.TEXT_NODE && child.textContent!.trim() !== "") {
        // A unit written as text ("UTC±h"): a flex item of its own all the same.
        const range = document.createRange()
        range.selectNodeContents(child)
        width += range.getBoundingClientRect().width
        items++
      }
    }
    wrapping.forEach((element, index) => (element.style.flexWrap = wraps[index]))
    all.forEach((element, index) => (element.style.flexShrink = shrinks[index]))
    return width + Math.max(0, items - 1) * gap
  }

  /** The min-width a field needs to show its whole placeholder (its padding and border in, for a border box); undefined where text cannot
   * be measured. */
  private static widthOf(field: HTMLInputElement): number | undefined {
    PlaceholderFields.context ??= typeof document !== "undefined" ? document.createElement("canvas").getContext?.("2d") ?? null : null
    const context = PlaceholderFields.context
    if (!context) return undefined
    const style = getComputedStyle(field)
    context.font = style.font
    // A number field's arrows stand inside its content box, at the end of the text.
    const arrows = field.type === "number" ? 1.4 * Number.parseFloat(style.fontSize) : 0
    const text = context.measureText(field.placeholder).width + arrows
    if (!Number.isFinite(text) || text === arrows) return undefined
    // A min-width is of the content box where the field's box is: its padding and border are then outside it already.
    if (style.boxSizing !== "border-box") return Math.ceil(text)
    const sides = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"] as const
    return Math.ceil(text + sides.reduce((sum, side) => sum + (Number.parseFloat(style[side]) || 0), 0))
  }
}
