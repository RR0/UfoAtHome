import { afterEach, describe, expect, it } from "vitest"
import { RecordingTitle } from "../../site/content/RecordingTitle.js"

/** The code the Player and the editor pages carry, run as it is, with no demo of this site's own. */
const titleOf = new Function("demoTitles", `${RecordingTitle.SCRIPT}; return titleOf`)({}) as (sighting: unknown, source?: string) => string | undefined

describe("What the Player and the editor call the observation they show", () => {
  afterEach(() => document.documentElement.removeAttribute("lang"))

  it("names a case said in several languages in the page's, then in English", () => {
    const aCase = {
      id: "Airships1896-1897-Betelgeuse", events: [],
      title: { en: "Phantom airships and Betelgeuse (1896-1897)", fr: "Les dirigeables fantômes et Bételgeuse (1896-1897)" }
    }
    document.documentElement.lang = "fr"
    expect(titleOf(aCase, "https://ufoathome.org/demo-data/airships-1897/case.json")).toBe("Les dirigeables fantômes et Bételgeuse (1896-1897)")
    document.documentElement.lang = "es"
    expect(titleOf(aCase)).toBe("Phantom airships and Betelgeuse (1896-1897)")
  })

  it("names an account by its observer said in several languages too, and a plain title as it is", () => {
    document.documentElement.lang = "fr"
    expect(titleOf({ observer: { title: { en: "The crowd of Davis Street", fr: "La foule de Davis Street" } } })).toBe("La foule de Davis Street")
    expect(titleOf({ observer: { title: "G. C. Snyder" } })).toBe("G. C. Snyder")
    expect(titleOf({ title: "Socorro", events: [] })).toBe("Socorro")
  })
})
