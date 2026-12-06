import type { SiteLanguage } from "../SitePage.js"
import { SightingTags, type TagNames } from "../../src/component/messages/TagNames.js"
import { tagNames_fr } from "../../src/component/messages/TagNames_fr.js"
import { tagNames_es } from "../../src/component/messages/TagNames_es.js"
import { tagNames_it } from "../../src/component/messages/TagNames_it.js"

/**
 * A demo's tags as a reader of the catalogue sees them: chips at the end of its description, each in the reader's language (see TagNames:
 * the recording holds the English, technical word), and each a link to the demos that share it, as the search's own chips filter.
 */
export class DemoTags {

  private static readonly NAMES: Record<SiteLanguage, TagNames> = { en: {}, fr: tagNames_fr, es: tagNames_es, it: tagNames_it }

  /** What the reader calls a stored tag: their word where the dictionary has one, else the tag as stored. */
  static name(tag: string, language: SiteLanguage): string {
    return new SightingTags(DemoTags.NAMES[language]).name(tag)
  }

  /** The tags' names, by the stored tag, for a page's script. */
  static names(tags: Iterable<string>, language: SiteLanguage): Record<string, string> {
    return Object.fromEntries([...new Set(tags)].map(tag => [tag, DemoTags.name(tag, language)]))
  }

  /** The chips, for the end of a description; nothing when the demo has no tag. `page` is where a chip leads, filtered on its tag. */
  static chips(tags: readonly string[], language: SiteLanguage, page = ""): string {
    if (tags.length === 0) return ""
    const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    return ` <span class="demo-card-tags">${tags.map(tag =>
      `<a class="tag-chip" href="${page}?tag=${encodeURIComponent(tag)}" data-tag="${escape(tag)}">${escape(DemoTags.name(tag, language))}</a>`).join(" ")}</span>`
  }
}
