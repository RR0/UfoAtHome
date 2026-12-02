/**
 * Gives every section heading an id, so any part of a page can be linked to directly.
 *
 * Done here rather than by hand in each page because it has to hold for ALL of them, including the
 * ones written next year: a heading somebody wants to point at is not knowable in advance, and an
 * id added only where somebody happened to think of it is a link that works on four pages out of
 * ten. The id is derived from a heading's own words, so it is readable in the address bar and
 * survives a page being reordered — but not a heading being reworded, which is the price of not
 * inventing opaque ones.
 *
 * WHOSE words, though, is the whole point, and the answer is decided by what a link is for: one
 * reader sending it to another. An anchor therefore obeys the same rule as a path (see `Layout`) —
 * `#interpret-nothing` is that section for everybody, and the reader who opens it gets it in their
 * own language. Slug the translated heading instead and the id becomes `#ne-pas-interpreter` in
 * French: an English reader's link then drops a French one at the top of the page, a French
 * reader's link is a dead fragment for an English one, and neither can name a section to the other
 * at all.
 *
 * So the ids come from the FALLBACK language's headings and every translation is given the same
 * ones, position by position: `ids` reads them off the reference copy, `withAnchors` spends them.
 * Which also means a page's translations must have the same headings in the same order — they are
 * translations of each other, so a mismatch is a bug, and the caller is expected to say so rather
 * than quietly letting the two drift apart.
 *
 * A heading that already carries an id keeps it: an id written by hand is a promise made to
 * whatever links to it, and generated text must not break it. A heading INSIDE a link keeps its
 * id and loses the visible anchor — see withAnchors for what nesting one costs.
 */
export class Headings {

  private static readonly HEADING = /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/g

  /** What sections lists: an <h4> too, where it has an id, which only a hand gives it (see HEADING). */
  private static readonly SECTION = /<(h[234])([^>]*)>([\s\S]*?)<\/\1>/g

  /** Named entities this site's headings actually contain — the markup is generated, so the set is
   * small and known rather than open-ended. */
  private static readonly ENTITIES: ReadonlyArray<readonly [RegExp, string]> = [
    [/&lt;/g, "<"], [/&gt;/g, ">"], [/&amp;/g, "&"], [/&quot;/g, '"'], [/&#39;/g, "'"], [/&nbsp;/g, " "]
  ]

  /**
   * The ids this page's headings would be given, in order — including the hand-written ones, so
   * that a translation lines up on position and not on how many ids happened to be generated.
   *
   * Read off the fallback language's copy and handed back to `withAnchors` for the others.
   */
  ids(html: string): string[] {
    const taken = new Set<string>()
    const found: string[] = []
    for (const [, , attributes, text] of html.matchAll(Headings.HEADING)) {
      const written = /\bid\s*=\s*["']([^"']*)["']/.exec(attributes)
      found.push(written ? written[1] : this.unique(this.slug(text), taken))
    }
    return found
  }

  /**
   * @param reference The ids to use, in heading order — the fallback language's, from `ids`. Left
   * out for the fallback language itself, which is where they come from.
   */
  withAnchors(html: string, anchorLabel: string, reference?: readonly string[]): string {
    const taken = new Set<string>()
    const links = this.linkSpans(html)
    let position = -1
    return html.replace(Headings.HEADING, (whole, tag: string, attributes: string, text: string, offset: number) => {
      position++
      if (/\bid\s*=/.test(attributes)) {
        return whole
      }
      const id = reference ? reference[position] ?? "" : this.unique(this.slug(text), taken)
      if (!id) {
        return whole
      }
      // The id still goes on — it costs nothing and the heading stays linkable — but the visible
      // anchor does not: an <a> inside an <a> is not valid HTML, and a parser resolves it by
      // closing the OUTER one at that point, which leaves the rest of the card outside the link
      // it was meant to be. That is how the documentation hub's three cards came apart.
      const inLink = links.some(([from, to]) => offset > from && offset < to)
      const anchor = inLink ? "" : `<a class="heading-anchor" href="#${id}" aria-label="${anchorLabel}">#</a>`
      return `<${tag}${attributes} id="${id}">${text}${anchor}</${tag}>`
    })
  }

  /**
   * The page's sections, in order: every <h2>, <h3> and <h4> that has an id, whether generated or written by hand, except a card's title, inside a
   * link (see withAnchors) or a figure's caption (a demo card), which is not a part of the page one would go to. Read on the anchored page, for its outline (PageOutline).
   *
   * @return Each section's heading level, id, and text as markup-free (but still escaped) HTML.
   */
  sections(html: string): Array<{ level: "h2" | "h3" | "h4", id: string, text: string }> {
    const outside = [...this.linkSpans(html), ...this.spans(html, "figure")]
    const found: Array<{ level: "h2" | "h3" | "h4", id: string, text: string }> = []
    for (const match of html.matchAll(Headings.SECTION)) {
      const [, tag, attributes, inner] = match
      const id = /\bid\s*=\s*["']([^"']*)["']/.exec(attributes)?.[1]
      const offset = match.index
      if (!id || outside.some(([from, to]) => offset > from && offset < to)) {
        continue
      }
      const text = inner.replace(/<a class="heading-anchor"[^>]*>[\s\S]*?<\/a>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
      if (text) {
        found.push({ level: tag as "h2" | "h3" | "h4", id, text })
      }
    }
    return found
  }

  /** Where a link is open, as [start, end] offsets — the outermost one only, which is all a
   * containment test needs. */
  private linkSpans(html: string): Array<[number, number]> {
    return this.spans(html, "a")
  }

  /** Where an element named `tag` is open, as [start, end] offsets — the outermost one only. */
  private spans(html: string, tag: string): Array<[number, number]> {
    const spans: Array<[number, number]> = []
    let depth = 0
    let start = 0
    for (const match of html.matchAll(new RegExp(`<${tag}\\b[^>]*>|<\\/${tag}\\s*>`, "gi"))) {
      if (match[0].startsWith("</")) {
        depth = Math.max(0, depth - 1)
        if (depth === 0) {
          spans.push([start, match.index + match[0].length])
        }
      } else {
        if (depth === 0) {
          start = match.index
        }
        depth++
      }
    }
    return spans
  }

  /** The heading's words, as an address bar can carry them. */
  private slug(text: string): string {
    let plain = text.replace(/<[^>]+>/g, "")
    for (const [entity, character] of Headings.ENTITIES) {
      plain = plain.replace(entity, character)
    }
    return plain
      .toLowerCase()
      // Accents are stripped rather than encoded: "phénomène" in a URL is either percent-escaped
      // into noise or left to a copy-paste that may not survive the trip.
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/g, "")
  }

  /** Two headings on a page can genuinely say the same thing; the first one keeps the plain id. */
  private unique(slug: string, taken: Set<string>): string {
    if (!slug) {
      return ""
    }
    let candidate = slug
    for (let n = 2; taken.has(candidate); n++) {
      candidate = `${slug}-${n}`
    }
    taken.add(candidate)
    return candidate
  }
}
