import { Messages } from "../../../i18n/MessageCatalog.js"

/**
 * What the format says of each of its keys, by the key the generated descriptions name a text by (sightingSchema.json and the others): the
 * first sentence of the key's doc comment, in English, and its translations (see scripts/build-sighting-schema.ts).
 */
export type FormatTexts = Readonly<Record<string, string>>

/** The texts of the format, one chunk per language (see MessageCatalog). */
export const FORMAT_TEXTS = Messages.catalog<FormatTexts>({
  en: () => import("../../../generated/formatTexts_en.json").then(module => module.default),
  fr: () => import("../../../generated/formatTexts_fr.json").then(module => module.default),
  es: () => import("../../../generated/formatTexts_es.json").then(module => module.default),
  it: () => import("../../../generated/formatTexts_it.json").then(module => module.default)
})
