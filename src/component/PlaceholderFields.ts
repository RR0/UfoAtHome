/**
 * Fields whose placeholder is never cut short where there is room for all of it.
 *
 * The fields of a form section stand in the columns of its grid (see `.form-section` in sightingEditorTemplate), each as wide as one.
 * A placeholder longer than a column ("séparés par des virgules", "AAAA-MM-JJThh:mm[?~%] ou hh:mm" of a date said in text) was cut
 * there while the next column stood empty: such a field takes as many columns as its placeholder needs, the whole line at most, and
 * is never narrower than its placeholder within that. Laid out again whenever the section is (its width, a field shown or hidden by a
 * mode button: "précise").
 */
export class PlaceholderFields {
  private static readonly FIELDS =
    'input:is([type="text"], [type="search"], [type="url"], [type="email"], [type="number"], :not([type]))[placeholder]:not([placeholder=""])'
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
    const style = getComputedStyle(section)
    const columns = style.gridTemplateColumns.split(" ").map(Number.parseFloat).filter(Number.isFinite)
    if (columns.length === 0) return
    const gap = Number.parseFloat(style.columnGap) || 0
    for (const label of section.querySelectorAll<HTMLElement>(":scope > :is(label, .field)")) {
      const field = [...label.querySelectorAll<HTMLInputElement>(PlaceholderFields.FIELDS)].find(input => input.getClientRects().length > 0)
      const need = field && PlaceholderFields.widthOf(field)
      if (!field || need === undefined) {
        if (label.dataset.placeholderSpan !== undefined) {
          label.style.gridColumn = ""
          delete label.dataset.placeholderSpan
        }
        continue
      }
      // What the label takes with its field as wide as its placeholder, beside what stands on its line (a unit, "précise").
      label.style.gridColumn = ""
      field.style.minWidth = `${need}px`
      const required = PlaceholderFields.lineWidth(label)
      let span = 1
      while (span < columns.length && span * columns[0] + (span - 1) * gap < required - 0.5) span++
      if (span > 1) {
        label.style.gridColumn = `span ${span}`
        label.dataset.placeholderSpan = String(span)
      } else {
        delete label.dataset.placeholderSpan
      }
      // In pixels, not a percentage: the field may stand in a box as wide as its content (a date's), whose 100% is no limit at all.
      // Narrower by what would still not fit on the whole line.
      const overflow = Math.max(0, required - label.clientWidth)
      field.style.minWidth = `${Math.max(0, need - overflow)}px`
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
