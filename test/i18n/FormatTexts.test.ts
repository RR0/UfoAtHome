import { describe, expect, it } from "vitest"
import english from "../../src/generated/formatTexts_en.json"
import french from "../../src/generated/formatTexts_fr.json"
import spanish from "../../src/generated/formatTexts_es.json"
import italian from "../../src/generated/formatTexts_it.json"
import schema from "../../src/generated/sightingSchema.json"
import translations_fr from "../../scripts/formatTexts/fr.json"
import translations_es from "../../scripts/formatTexts/es.json"
import translations_it from "../../scripts/formatTexts/it.json"
import { FORMAT_TEXTS } from "../../src/engine/persistence/messages/FormatTexts.js"

const LANGUAGES = [
  { language: "fr", generated: french, translations: translations_fr },
  { language: "es", generated: spanish, translations: translations_es },
  { language: "it", generated: italian, translations: translations_it }
] as const

/**
 * What the editors say of the format's keys, in the reader's language. The English is generated from the model's doc comments, the rest is
 * written from it: a comment that changes leaves its translations behind, which is what this says, with the text to translate.
 */
describe.each(LANGUAGES)("the texts of the format in $language (scripts/formatTexts/$language.json)", ({ language, generated, translations }) => {
  const texts = Object.values(english)

  it("are all translated, from what the model says today", () => {
    expect(texts.filter(text => !(text in translations))).toEqual([])
  })

  it("have none left of a text the model no longer says", () => {
    const said = new Set(texts)
    expect(Object.keys(translations).filter(text => !said.has(text))).toEqual([])
  })

  it("keep the code they quote", () => {
    const quoted = (text: string): string[] => [...new Set([...text.matchAll(/`([\w.]+)`/g)].map(match => match[1]))].sort()
    const differing = Object.entries(translations).filter(([text, translation]) => quoted(text).join() !== quoted(translation).join())
    expect(differing).toEqual([])
  })

  it("are named by keys the descriptions use, the same as in English", () => {
    expect(Object.keys(generated)).toEqual(Object.keys(english))
    const key = (schema as Record<string, { doc?: string }>).version.doc!
    expect(english).toHaveProperty(key)
  })

  it("are those its reader gets", async () => {
    const key = (schema as Record<string, { doc?: string }>).place.doc as keyof typeof english
    expect((await FORMAT_TEXTS.load(language))[key]).toBe(generated[key])
    expect(generated[key]).not.toBe(english[key])
  })
})
