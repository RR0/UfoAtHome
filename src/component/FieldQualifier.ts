/**
 * What qualifies how a field is said ("précise"/"imprécise" for a date or a duration), put right after the field's name, as a word of
 * its label, rather than after the field.
 *
 * The name and its qualifier stand in a `.label-line` of their own: the name keeps its node, whose text a host words again in another
 * language (textContent), without taking the qualifier away; and a basis mark put under the name later takes the whole line with it
 * (see BasisInputElement.labelled, which wraps the label's first element).
 */
export class FieldQualifier {
  static readonly CSS = `
/* A word of the label: its line's height, never a button's. */
.label-line > .field-qualifier { margin-left: .35em; font-weight: 400; min-height: 0; min-width: 0; height: auto; line-height: inherit; vertical-align: baseline; }
`

  /** Puts `qualifier` after the name of the label `control` stands in (as its child); where there is no such name, leaves it where it is. */
  static place(control: Element, qualifier: HTMLElement): void {
    const label = control.parentElement?.tagName === "LABEL" ? control.parentElement : undefined
    let name = label?.firstElementChild
    if (!label || !name || name.contains(control)) return
    if (name.classList.contains("basis-label")) name = name.firstElementChild
    if (!name) return
    let line = name.classList.contains("label-line") ? name : undefined
    if (!line) {
      line = name.ownerDocument.createElement("span")
      line.className = "label-line"
      name.replaceWith(line)
      line.append(name)
    }
    qualifier.classList.add("field-qualifier")
    if (qualifier.parentElement !== line) line.append(qualifier)
  }

  /** The name of the label `element` stands in, without its qualifier. */
  static nameOf(label: Element | null | undefined): string {
    const name = label?.querySelector(".label-line > :first-child") ?? label?.querySelector(".basis-label")?.firstChild ?? label?.firstElementChild
    return name?.textContent?.trim() ?? ""
  }
}
