import { describe, expect, it } from "vitest"
import { StarsBetweenWords } from "../../src/component/StarsBetweenWords.js"
import { SceneNaming } from "../../src/component/messages/SceneNames.js"
import { sightingLabels_en } from "../../src/component/messages/SightingLabels_en.js"
import type { StarsBetweenResult } from "../../src/engine/witness/StarsBetween.js"

const words = new StarsBetweenWords(sightingLabels_en.starsBetween, new SceneNaming({ stars: {} } as never), "en")
const weak: StarsBetweenResult = {
  said: "none", verdict: "weak", noticeable: 2, areaDeg2: 12.3, seconds: 30, limit: 5,
  stars: [{ name: "Vega", mag: 0.03, seconds: 10, noticeable: true }, { mag: 3.3, seconds: 5, noticeable: true }, { mag: 4.8, seconds: 5, noticeable: false }]
}

describe("The words of the stars between the lights", () => {
  it("says the verdict in a few words on the reader's chip, and the whole of it, with the noticeable stars, in the sentence", () => {
    expect(words.chip("the formation", weak)).toEqual({ label: "Stars between the lights (the formation)", value: "slight hint" })
    expect(words.verdict(weak)).toBe("\"no stars\" is a slight hint; between them passed: Vega (magnitude 0) and a star of magnitude 3.3")
    expect(words.sky("the formation", weak)).toBe(`between the lights of the formation: ${words.verdict(weak)}`)
  })

  it("lists every star that passed when stars were said to be seen, noticeable or not", () => {
    expect(words.verdict({ ...weak, said: "seen", verdict: "consistent" })).toContain("a star of magnitude 4.8")
  })
})
