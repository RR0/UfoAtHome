import { describe, expect, it } from "vitest"
import english from "../../src/generated/formatTexts_en.json"
import french from "../../src/generated/formatTexts_fr.json"
import schema from "../../src/generated/sightingSchema.json"
import translations_fr from "../../scripts/formatTexts/fr.json"
import { FORMAT_TEXTS } from "../../src/engine/persistence/messages/FormatTexts.js"

/**
 * What the editors say of the format's keys, in the reader's language. The English is generated from the model's doc comments, the rest is
 * written from it: a comment that changes leaves its translation behind, which is what this says, with the text to translate.
 */
describe("the texts of the format", () => {
  const texts = Object.values(english)

  it("are all translated into French (scripts/formatTexts/fr.json), from what the model says today", () => {
    expect(texts.filter(text => !(text in translations_fr))).toEqual([])
  })

  it("have no French left of a text the model no longer says", () => {
    const said = new Set(texts)
    expect(Object.keys(translations_fr).filter(text => !said.has(text))).toEqual([])
  })

  it("keep the code they quote, in French", () => {
    const quoted = (text: string): string[] => [...new Set([...text.matchAll(/`([\w.]+)`/g)].map(match => match[1]))].sort()
    const differing = Object.entries(translations_fr).filter(([text, translation]) => quoted(text).join() !== quoted(translation).join())
    expect(differing).toEqual([])
  })

  it("are named by keys the descriptions use, the same in each language", () => {
    expect(Object.keys(french)).toEqual(Object.keys(english))
    const key = (schema as Record<string, { doc?: string }>).version.doc!
    expect(english).toHaveProperty(key)
  })

  it("are read in the reader's language, or in English where it has none yet", async () => {
    const key = (schema as Record<string, { doc?: string }>).place.doc as keyof typeof english
    expect((await FORMAT_TEXTS.load("fr"))[key]).toBe(french[key])
    expect((await FORMAT_TEXTS.load("es"))[key]).toBe(english[key])
  })
})
