import { Messages } from "../../../i18n/MessageCatalog.js"

/**
 * What the format says of each of its keys, by the key the generated descriptions name a text by (sightingSchema.json and the others): the
 * first sentence of the key's doc comment, in English, and its translations (see scripts/build-sighting-schema.ts).
 */
export type FormatTexts = Readonly<Record<string, string>>

const english = (): Promise<FormatTexts> => import("../../../generated/formatTexts_en.json").then(module => module.default)

/** The texts of the format, one chunk per language (see MessageCatalog). Spanish and Italian are not translated yet. */
export const FORMAT_TEXTS = Messages.catalog<FormatTexts>({
  en: english,
  fr: () => import("../../../generated/formatTexts_fr.json").then(module => module.default),
  es: english,
  it: english
})
