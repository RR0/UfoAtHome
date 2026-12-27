import { Messages } from "../../../../i18n/MessageCatalog.js"

/** What the fireballs and re-entries are called, and what the scene's tooltip says of a piece (see REENTRY_KIND). */
export interface ReentryKindMessages {
  /** The editor's part. */
  title: string
  /** What a re-entry with no title or object is called. */
  name: string
  /** Short labels for individual parts of a re-entry. */
  fragment: string
  train: string
  dust: string
  /** With Alt: {height} and {distance} at the pointed position, and {mag} only for a head. */
  headDetail: string
  trailDetail: string
}

/** One chunk per language (see MessageCatalog). */
export const REENTRY_KIND_MESSAGES = Messages.catalog<ReentryKindMessages>({
  en: () => import("./ReentryKindMessages_en.js").then(m => m.reentryKindMessages_en),
  fr: () => import("./ReentryKindMessages_fr.js").then(m => m.reentryKindMessages_fr),
  es: () => import("./ReentryKindMessages_es.js").then(m => m.reentryKindMessages_es),
  it: () => import("./ReentryKindMessages_it.js").then(m => m.reentryKindMessages_it)
})
