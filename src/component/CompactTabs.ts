/**
 * A strip of tabs, each a pictogram and its name, that shows only the pictograms when the names do not fit on one line, rather than wrapping
 * onto two: the open tab says what it is while there is room for it (its underline says it is the one open when there is not), and the one
 * pointed at or reached by keyboard says it then. The name folds away rather than
 * vanishing, so that a tab opened grows into its name and the one closed shrinks back, instead of the strip jumping; still read aloud. A
 * strip whose tabs space their pictogram from their name says by how much (`--compact-tabs-gap`), which a name folded takes back.
 *
 * The recording's editor's sections first did so (its `.section-chips`, styled as its own); a case's and an interview's tabs wrapped (dicté
 * 2026-11-30 : « ce menu devrait se minifier en icônes only s'il n'y a pas la place d'afficher les labels »).
 */
export class CompactTabs {
  /** Their names: the spans of a tab but a count or a badge, which stay. */
  private static readonly NAME = "span:not(.tab-badge, .count)"

  static readonly CSS = `
.compact-tabs.compact-tabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
.compact-tabs > * { flex: none; }
.compact-tabs > * > ${CompactTabs.NAME} { display: inline-block; max-width: 12em; overflow: hidden; white-space: nowrap; vertical-align: bottom;
  transition: max-width .2s ease, margin .2s ease, opacity .2s ease; }
.compact-tabs.compact > :not([aria-expanded="true"], :hover, :focus-visible) > ${CompactTabs.NAME} { max-width: 0; opacity: 0;
  margin-inline-start: calc(-1 * var(--compact-tabs-gap, 0px)); }
/* No room even for the open tab's name beside the others' pictograms (a case's tabs in 260 px): its name folds too. */
.compact-tabs.bare > :not(:hover, :focus-visible) > ${CompactTabs.NAME} { max-width: 0; opacity: 0; margin-inline-start: calc(-1 * var(--compact-tabs-gap, 0px)); }
/* Measured at once, not halfway through a fold (see fit). */
.compact-tabs.measuring > *, .compact-tabs.measuring > * > span { transition: none; }
`

  /** Folds `strip`'s names when they do not fit, and again whenever its width changes. */
  static watch(strip: HTMLElement): void {
    strip.classList.add("compact-tabs")
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => CompactTabs.fit(strip)).observe(strip)
    CompactTabs.fit(strip)
  }

  /**
   * Shows the names when the strip has room for all of them, and only the pictograms otherwise. Measured with the names shown, so that a
   * strip grown wide enough for them again gets them back; without the folds' transition, both ways: measured halfway through one, the
   * names would not fit yet, and the strip's state, put back at once, must not unfold and fold again at every resize.
   */
  static fit(strip: HTMLElement): void {
    strip.classList.add("measuring")
    strip.classList.remove("compact", "bare")
    strip.classList.toggle("compact", strip.scrollWidth > strip.clientWidth)
    if (strip.classList.contains("compact")) strip.classList.toggle("bare", strip.scrollWidth > strip.clientWidth)
    void strip.offsetWidth
    strip.classList.remove("measuring")
  }
}
