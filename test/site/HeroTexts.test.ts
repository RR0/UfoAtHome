import { describe, expect, it } from "vitest"
import { DemoCatalogue } from "../../site/content/DemoCatalogue.js"
import { DemosPage } from "../../site/content/DemosPage.js"
import { DocsPage } from "../../site/content/DocsPage.js"
import { EditorPage } from "../../site/content/EditorPage.js"
import { FaqPage } from "../../site/content/FaqPage.js"
import { HomePage } from "../../site/content/HomePage.js"
import { PlayerPage } from "../../site/content/PlayerPage.js"

/**
 * The heads of the menu's sections are one height, whatever the language, for the horizon to stay where it is from one to the next
 * (`.hero` in style.css): two lines of title, and three of lede on the narrowest phone. These are the lengths that hold in them.
 */
describe("The texts of the sections' heads", () => {

  const TITLE = 42
  const LEDE = 104

  const pages = { home: new HomePage(new DemoCatalogue()), play: new PlayerPage(), edit: new EditorPage(), demos: new DemosPage(), docs: new DocsPage(), faq: new FaqPage() }

  const textOf = (html: string, tag: RegExp) =>
    (tag.exec(html)?.[1] ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()

  for (const [name, page] of Object.entries(pages)) {
    for (const language of ["en", "fr", "es", "it"] as const) {
      it(`${name}, ${language}: fit the room they have`, () => {
        const html = page.render(language)
        const head = html.slice(html.indexOf(`<section class="band hero">`), html.indexOf("</section>"))
        const title = textOf(head, /<h1[^>]*>([\s\S]*?)<\/h1>/), lede = textOf(head, /<p class="lede"[^>]*>([\s\S]*?)<\/p>/)
        expect(title).not.toBe("")
        expect(lede).not.toBe("")
        expect(title.length, title).toBeLessThanOrEqual(TITLE)
        expect(lede.length, lede).toBeLessThanOrEqual(LEDE)
        expect(head).not.toContain("hero-actions")
        expect(head).not.toMatch(/<(strong|b)\b/)
      })
    }
  }
})
