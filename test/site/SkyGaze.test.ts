import { describe, expect, it } from "vitest"
import { SkyGaze } from "../../site/SkyGaze.js"
import type { PageMeta } from "../../site/SitePage.js"

describe("SkyGaze", () => {

  const of = (slug: string) => SkyGaze.of({ slug } as PageMeta)

  it("turns from one end of the panorama to the other along the menu", () => {
    expect(["", "play", "edit", "demos", "docs", "faq"].map(of)).toEqual(["0", "0.2", "0.4", "0.6", "0.8", "1"])
  })

  it("keeps a section's gaze on the pages under it", () => {
    expect(of("docs/format/timeline")).toBe(of("docs"))
  })

  it("looks half way on a page out of the menu", () => {
    expect(of("privacy")).toBe("0.5")
  })

  it("puts the sky in the head of a page, and leaves a page without one as it is", () => {
    expect(SkyGaze.behind(`<section class="band hero"><h1>FAQ</h1></section>`)).toMatch(/^<section class="band hero"><div class="sky"[\s\S]*<h1>FAQ/)
    expect(SkyGaze.behind("<p>app</p>")).toBe("<p>app</p>")
  })

  it("lets the sky be drawn to every section of the menu, in its order", () => {
    expect(SkyGaze.SCRIPT).toContain('var sections = ["","play","edit","demos","docs","faq"]')
    expect(() => new Function(SkyGaze.SCRIPT.replace(/<\/?script>/g, ""))).not.toThrow()
  })

  it("draws in a section's text without what would run in it", () => {
    expect(SkyGaze.SCRIPT).toContain(`main.querySelectorAll("script, dialog, .sky")`)
    expect(SkyGaze.SCRIPT).toContain("layer.inert = true")
  })
})
