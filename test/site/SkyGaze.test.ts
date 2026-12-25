import { describe, expect, it } from "vitest"
import { SkyGaze } from "../../site/SkyGaze.js"
import type { PageMeta } from "../../site/SitePage.js"

describe("SkyGaze", () => {

  const of = (slug: string) => SkyGaze.of({ slug } as PageMeta)

  it("turns from one end of the panorama to the other along the menu", () => {
    expect(["", "play", "edit", "demos", "docs", "faq"].map(of)).toEqual(["0%", "20%", "40%", "60%", "80%", "100%"])
  })

  it("keeps a section's gaze on the pages under it", () => {
    expect(of("docs/format/timeline")).toBe(of("docs"))
  })

  it("looks half way on a page out of the menu", () => {
    expect(of("privacy")).toBe("50%")
  })
})
