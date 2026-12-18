import { Headings } from "./Headings.js"

/**
 * The "On this page" outline of a long page: its sections, listed beside the text on a wide screen and behind a
 * button on a narrow one, the section being read marked as the reader scrolls.
 *
 * Built from the page's sections as `Headings.sections` finds them once anchored: every heading with an id, except a
 * card's title inside a link (a demo, a hub entry), which is not a part of the page one would jump to. The ids are
 * the ones every language shares, so the outline of a translation leads to the same places.
 *
 * Shown as soon as one of the sections is out of sight when the page opens, however few they are: what is further down
 * is what a reader cannot know of. Where all of them are in sight, the list would only repeat them. That depends on
 * the screen, so it is the page that decides (see SCRIPT); every page with a section carries the outline, shown until then.
 */
export class PageOutline {

  private readonly headings = new Headings()

  /**
   * Makes the outline follow the reading and fit the screen. A classic script, not a module: it is small and has
   * nothing to import, and the outline is open from the first paint on a wide screen rather than after the modules.
   *
   * - It is shown only if a section's heading is below the first screen, and decided again when the window or the page
   *   changes size. Measured without the outline, which moves the sections itself (its bar on a narrow screen, the
   *   hero's way back gone): measured as it happens to be, it could be wanted when absent and not when there.
   * - On a wide screen the outline stands open beside the text. On a narrow one it is a bar held under the site's
   *   header, at every width and every point of the page, naming the section being read; a tap opens the list below
   *   it, and the choice of a section or a tap elsewhere closes it. A button in a corner was there too, and was not
   *   seen.
   * - The section being read is the last one whose heading has come up to where a link to it lands, right under the
   *   header (and the narrow bar), and the last section at the very end of the page, where its heading may never get
   *   that high. Above the first section (the hero, the introduction) there is none. The browser's own answer
   *   (`scroll-target-group`, `:target-current`) is not used: Chrome names a section hundreds of pixels before its
   *   heading gets there, and the first one from the top of the page on.
   * - It is named in the narrow bar, said to assistive technology (`aria-current`), and the outline itself (never the
   *   page) is scrolled to keep it in sight.
   * - A heading not shown (the panel of a tab not chosen, as the editor's ten groups) is neither listed nor read.
   * - Once the page's title has gone out of sight, the outline is headed by it instead of "On this page": the
   *   reader deep in a long page still sees which page it is. Either one is a way back to the top of the page, to
   *   its title; on a narrow bar, the rest of the bar still opens the list.
   */
  static readonly SCRIPT = `<script>
  class PageOutlineReading {
    constructor(outline) {
      this.outline = outline
      this.details = outline.querySelector("details")
      this.list = outline.querySelector("ol")
      this.where = outline.querySelector(".page-outline-current")
      this.label = outline.querySelector(".page-outline-label")
      // The bar is held right under the header, whose height depends on how its links wrap; the title is out of
      // sight once it has gone up under that header, so its watch follows the same height.
      const header = document.querySelector(".site-header")
      this.title = document.querySelector("main h1")
      this.onThisPage = this.label.textContent
      if (header) {
        new ResizeObserver(() => {
          document.documentElement.style.setProperty("--site-header-height", header.offsetHeight + "px")
          this.watchTitle(header.offsetHeight)
        }).observe(header)
      } else {
        this.watchTitle(0)
      }
      this.wide = matchMedia("(min-width: 56rem)")
      this.entries = Array.from(this.list.querySelectorAll("a"), link => ({
        link, heading: document.getElementById(decodeURIComponent(link.hash.substring(1)))
      })).filter(entry => entry.heading)
      this.fit()
      this.wide.addEventListener("change", () => this.fit())
      this.label.addEventListener("click", event => {
        event.preventDefault()
        // A link in a summary does not toggle it; the narrow list, if open, is closed on the way up.
        if (!this.wide.matches) {
          this.details.open = false
        }
        scrollTo({top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"})
      })
      // On a wide screen the list stays open: its heading is a way up, not a way to fold it.
      this.details.querySelector("summary").addEventListener("click", event => {
        if (this.wide.matches) {
          event.preventDefault()
        }
      })
      this.list.addEventListener("click", event => {
        if (event.target.closest("a") && !this.wide.matches) {
          this.details.open = false
        }
      })
      document.addEventListener("click", event => {
        if (!this.wide.matches && this.details.open && !outline.contains(event.target)) {
          this.details.open = false
        }
      })
      addEventListener("scroll", () => this.schedule(), {passive: true})
      addEventListener("resize", () => this.schedule(), {passive: true})
      addEventListener("resize", () => this.showIfNeeded(), {passive: true})
      new ResizeObserver(() => this.showIfNeeded()).observe(document.querySelector("main"))
      this.showIfNeeded()
      this.update()
    }

    show(shown) {
      this.outline.hidden = !shown
      document.body.classList.toggle("has-outline", shown)
    }

    /** Whether a section's heading is further down than that, at the top of the page, where a reader starts. */
    below(height) {
      return this.entries.some(({heading}) =>
        heading.getClientRects().length > 0 && heading.getBoundingClientRect().bottom + scrollY > height)
    }

    /** Shows the outline if a section would be out of sight without it. */
    showIfNeeded() {
      // Far enough down, the outline's own room does not matter: no need to lay the page out without it.
      if (!this.outline.hidden && this.below(innerHeight + 300)) {
        return
      }
      this.show(false)
      this.show(this.below(innerHeight))
    }

    /**
     * Heads the outline with the page's title once the title has gone up under the header, "On this page" while it
     * is in sight. Decided by where the title is against the edge of what is watched (rootBounds), never against a
     * fixed line: the observer reports a crossing once, wherever a slow or fast scroll happens to have left the
     * title at that moment.
     */
    watchTitle(headerHeight) {
      if (!this.title) {
        return
      }
      this.titleWatch?.disconnect()
      const pageTitle = this.title.textContent.trim()
      this.titleWatch = new IntersectionObserver(([entry]) => {
        const gone = !entry.isIntersecting && entry.boundingClientRect.top < entry.rootBounds.top
        this.label.textContent = gone ? pageTitle : this.onThisPage
        this.label.classList.toggle("page-title", gone)
      }, {rootMargin: \`-\${headerHeight}px 0px 0px 0px\`})
      this.titleWatch.observe(this.title)
    }

    fit() {
      this.details.open = this.wide.matches
    }

    /** Updates at most once per frame, however many scroll events come. */
    schedule() {
      if (!this.pending) {
        this.pending = requestAnimationFrame(() => {
          this.pending = 0
          this.update()
        })
      }
    }

    update() {
      const shown = this.entries.filter(entry => {
        const visible = entry.heading.getClientRects().length > 0
        entry.link.parentElement.hidden = !visible
        return visible
      })
      const reading = this.measured(shown)
      if (reading === this.current) {
        return
      }
      this.current?.link.removeAttribute("aria-current")
      this.current = reading
      this.where.textContent = reading ? reading.link.textContent : ""
      if (reading) {
        reading.link.setAttribute("aria-current", "location")
        const item = reading.link.parentElement
        const top = item.offsetTop - this.list.offsetTop
        if (top < this.list.scrollTop || top + item.offsetHeight > this.list.scrollTop + this.list.clientHeight) {
          this.list.scrollTop = top - this.list.clientHeight / 3
        }
      }
    }

    /** The last section whose heading has come up to where a link to it lands; none above the first one. */
    measured(shown) {
      const page = document.documentElement
      if (scrollY > 0 && scrollY + innerHeight >= page.scrollHeight - 1) {
        return shown[shown.length - 1]
      }
      let reading
      for (const entry of shown) {
        // A pixel of slack: a link may land on a fraction of one.
        if (entry.heading.getBoundingClientRect().top > parseFloat(getComputedStyle(entry.heading).scrollMarginTop) + 1) {
          break
        }
        reading = entry
      }
      return reading
    }
  }
  for (const outline of document.querySelectorAll(".page-outline")) {
    new PageOutlineReading(outline)
  }
</script>`

  /**
   * @param html The page's content, its headings already anchored.
   * @param label What the outline is called ("On this page"), in the page's language.
   * @param back The page's way back up (its hero's crumb), put first in the outline: where the reader looks to find
   *   their way around the page is where the way out of it is too, and it stays in sight while the hero scrolls away.
   * @return The outline's markup, or undefined for a page without sections.
   */
  render(html: string, label: string, back?: string): string | undefined {
    const items = this.headings.sections(html).map(section => `<li class="${section.level}"><a href="#${section.id}">${section.text}</a></li>`)
    if (items.length === 0) {
      return undefined
    }
    // The arrow apart from the words, so that a narrow bar can show the arrow alone.
    const way = back?.replace(/>←\s*([\s\S]*?)<\/a>$/, '><span aria-hidden="true">←</span> <span class="page-outline-back-text">$1</span></a>')
    return `<nav class="page-outline" aria-label="${label}">${way ? `
  <p class="page-outline-back">${way}</p>` : ""}
  <details>
    <summary><a class="page-outline-label" href="#">${label}</a><span class="page-outline-current"></span></summary>
    <ol>
      ${items.join("\n      ")}
    </ol>
  </details>
</nav>`
  }
}
