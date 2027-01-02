import { Icons } from "./Icons.js"

/** A moment of an observation that a passage of an interview tells of. */
export interface CitedMoment {
  /** In seconds since the recording's beginning. */
  at: number
  /** What was said, in full. */
  quote?: string
  /** Who said it, in which interview, and when in it: "Q. B.: Video interview with Q. B., 2:16". */
  source?: string
  /** The language it was said in. */
  language?: string
  /** Told in substance, not in the witness's own words: shown without quotation marks. */
  reported?: boolean
  /** Shows the passage, when the host can. */
  open?: () => void
}

/**
 * The marks of the moments a case's interviews tell of, on a seek bar, and what each says: pointed at or reached by keyboard, a mark
 * shows its quotation above the bar, where the bar elsewhere shows the picture of the instant under the pointer.
 *
 * Common to the player (UfoElement) and the editor (SightingEditorElement), which each have a bar of their own.
 */
export class CitedMarks {
  /** The quotation above the bar: it goes with the marks, in the bar's own box, and lets the pointer through. */
  static readonly CSS = `
.cited-preview { position: absolute; z-index: 2; bottom: 100%; left: 0; box-sizing: border-box; width: max-content; max-width: min(340px, 100%);
  margin-bottom: 0.6em; padding: 0.6em 0.9em; border: 2px solid #fff; border-radius: 10px; background: #0b0b0b; color: #fff; pointer-events: none;
  font-size: 0.85em; line-height: 1.4; text-align: start; text-shadow: none; text-transform: none; letter-spacing: normal; white-space: normal; }
.cited-preview[hidden] { display: none; }
/* A speech balloon's tail, aimed at the mark (see reveal): a square on its corner, whose two lower sides carry on the balloon's border,
   and whose upper half hides the stretch of border it comes out of. */
.cited-preview::after { content: ""; position: absolute; left: var(--tail, 50%); bottom: -8px; box-sizing: border-box; width: 13px; height: 13px;
  transform: translateX(-50%) rotate(45deg); border: solid #fff; border-width: 0 2px 2px 0; background: inherit; }
.cited-quote { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 6; overflow: hidden; margin: 0; overflow-wrap: anywhere; }
.cited-quote::before { content: "“"; }
.cited-quote::after { content: "”"; }
.cited-quote:is(:lang(fr), :lang(es), :lang(it))::before { content: "«"; }
.cited-quote:is(:lang(fr), :lang(es), :lang(it))::after { content: "»"; }
.cited-quote:lang(fr)::before { content: "«\\a0"; }
.cited-quote:lang(fr)::after { content: "\\a0»"; }
.cited-quote.reported:is(.cited-quote)::before, .cited-quote.reported:is(.cited-quote)::after { content: none; }
.cited-quote[hidden] { display: none; }
.cited-source { margin-top: 0.3em; text-align: end; opacity: 0.8; font-variant-numeric: tabular-nums; }
.cited-quote[hidden] + .cited-source { margin-top: 0; }
`

  /** How near the balloon's end its tail may come, in pixels: past its rounded corner. */
  private static readonly TAIL_INSET_PX = 16

  private readonly preview = document.createElement("div")
  private readonly quote = document.createElement("blockquote")
  private readonly source = document.createElement("div")
  private moments: readonly CitedMoment[] = []
  /** What is drawn, so that a host refreshing often rebuilds nothing, nor takes away the quotation being read, when nothing changed. */
  private drawn = ""

  /**
   * @param layer What the marks are drawn in, over the bar; the quotation is put after it, in the same box.
   * @param press What a mark pressed does.
   */
  constructor(private readonly layer: HTMLElement, private readonly press: (moment: CitedMoment) => void) {
    this.preview.className = "cited-preview"
    this.preview.hidden = true
    // The mark's own name already says it to a screen reader.
    this.preview.setAttribute("aria-hidden", "true")
    this.quote.className = "cited-quote"
    this.source.className = "cited-source"
    this.preview.append(this.quote, this.source)
    layer.after(this.preview)
  }

  /** Marks `moments` on a bar of `duration` milliseconds; `nameAt` is what the recording itself calls an instant, if anything. */
  show(moments: readonly CitedMoment[], duration: number, nameAt: (seconds: number) => string | undefined): void {
    const shown = duration > 0 ? moments : []
    const names = shown.map(moment => nameAt(moment.at))
    this.moments = shown
    const drawn = JSON.stringify([duration, shown.map((moment, index) => [moment.at, moment.quote, moment.source, moment.language, moment.reported, names[index]])])
    if (drawn === this.drawn) return
    this.drawn = drawn
    this.hide()
    this.layer.replaceChildren(...shown.map((moment, index) => this.mark(moment, index, duration, names[index])))
  }

  private mark(moment: CitedMoment, index: number, duration: number, name: string | undefined): HTMLButtonElement {
    const mark = document.createElement("button")
    mark.type = "button"
    mark.className = "cited-mark"
    // What points at it is an interview: its icon, the one the case gives interviews everywhere else, not a keyframe's diamond.
    mark.innerHTML = Icons.INTERVIEW
    mark.style.left = `${Math.min(Math.max((moment.at * 1000) / duration, 0), 1) * 100}%`
    // No `title`: the browser's own tooltip would come over the quotation and say it twice.
    mark.setAttribute("aria-label", [name, moment.source, moment.quote].filter(Boolean).join(" · "))
    const reveal = () => this.reveal(mark, moment)
    mark.addEventListener("pointerenter", reveal)
    mark.addEventListener("focus", reveal)
    mark.addEventListener("pointerleave", () => this.hide())
    mark.addEventListener("blur", () => this.hide())
    // Read when pressed: marks left as they were drawn may have been given again with another way to open them.
    mark.addEventListener("click", () => {
      this.hide()
      this.press(this.moments[index] ?? moment)
    })
    return mark
  }

  private reveal(mark: HTMLElement, moment: CitedMoment): void {
    this.quote.textContent = moment.quote ?? ""
    this.quote.hidden = !moment.quote
    this.quote.classList.toggle("reported", moment.reported === true)
    if (moment.language) this.quote.lang = moment.language
    else this.quote.removeAttribute("lang")
    this.source.textContent = moment.source ?? ""
    this.preview.hidden = false
    // Centred on the mark, and kept within the bar, but for what its tail needs to come down on a mark at the very end of it.
    const bar = this.layer.getBoundingClientRect()
    const own = mark.getBoundingClientRect()
    const width = this.preview.offsetWidth
    const centre = own.left + own.width / 2 - bar.left
    const inBar = Math.min(Math.max(centre - width / 2, 0), Math.max(bar.width - width, 0))
    const left = Math.max(Math.min(inBar, centre - CitedMarks.TAIL_INSET_PX), centre - width + CitedMarks.TAIL_INSET_PX)
    this.preview.style.left = `${left}px`
    // From inside the border, where what is positioned in the balloon is measured from.
    this.preview.style.setProperty("--tail", `${centre - left - this.preview.clientLeft}px`)
  }

  private hide(): void {
    this.preview.hidden = true
  }
}
