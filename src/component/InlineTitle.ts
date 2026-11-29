/**
 * A title edited where it is shown, rather than shown once and typed again in a field of its own under it (dicté 2026-11-29 :
 * « éditer les titres inline »). The heading is itself the field: hovered, it is outlined and marked with a pencil, so that it reads
 * as something to click; clicked, it takes the caret. Enter keeps what was typed, Escape takes it back; a title emptied shows its
 * placeholder, and holds no line break.
 */
export class InlineTitle {

  /** The look of an inline title, in the editors' tokens (see EditorTheme): nothing until hovered, a field once focused. */
  static readonly CSS = `
  .inline-title { cursor: text; width: fit-content; min-width: 4em; max-width: 100%; box-sizing: border-box; margin-inline: -6px; padding: 0 6px; border-radius: 6px; outline: 1px dashed transparent; outline-offset: 0;
    transition: outline-color .15s, background-color .15s; overflow-wrap: anywhere; }
  .inline-title:hover:not(:focus) { outline-color: var(--line-strong); background: var(--neutral-bg); }
  .inline-title:focus { outline: 2px solid var(--glow-solid); background: none; }
  .inline-title:empty::before { content: attr(data-placeholder); color: var(--ink-dim); font-weight: 400; }
  /* The pencil, while hovered only: what says that the title is one to write. */
  .inline-title:hover:not(:focus)::after { content: "\\270E"; display: inline-block; margin-left: .4em; font: 400 .8em/1 var(--sans, system-ui); color: var(--ink-dim); }
  `

  /** What was there when the title took the caret, which Escape gives back. */
  private before = ""

  /**
   * @param element The heading shown, made editable.
   * @param write Called with the title at every keystroke, and when Escape takes it back.
   */
  constructor(readonly element: HTMLElement, private readonly write: (title: string) => void) {
    element.classList.add("inline-title")
    element.setAttribute("contenteditable", "plaintext-only")
    element.spellcheck = true
    element.setAttribute("role", "textbox")
    element.setAttribute("aria-multiline", "false")
    element.addEventListener("focus", () => this.before = this.text)
    element.addEventListener("input", () => this.write(this.text))
    element.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault()
        element.blur()
      } else if (event.key === "Escape") {
        event.preventDefault()
        element.textContent = this.before
        this.write(this.before)
        element.blur()
      }
    })
    // What a browser leaves in an emptied editable (a line break) would keep the placeholder away.
    element.addEventListener("blur", () => {
      if (element.textContent !== this.text) element.textContent = this.text
    })
  }

  /** Whether the title takes the caret: one that is only read (a frozen event's) shows as any heading does. */
  set editable(editable: boolean) {
    this.element.setAttribute("contenteditable", editable ? "plaintext-only" : "false")
    this.element.classList.toggle("inline-title", editable)
  }

  /** The title as typed, on one line. */
  get text(): string {
    return (this.element.textContent ?? "").replace(/\s+/g, " ").trim()
  }

  /** Shows a title, unless it is being typed; and what an empty one says, and what hovering it tells. */
  show(title: string, placeholder: string, hint: string): void {
    const element = this.element
    element.dataset.placeholder = placeholder
    element.title = hint
    element.setAttribute("aria-label", hint)
    if ((element.getRootNode() as Document | ShadowRoot).activeElement === element) return
    if (element.textContent !== title) element.textContent = title
  }
}
