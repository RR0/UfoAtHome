import { Messages } from "../../../../i18n/MessageCatalog.js"

/** What the kites are called (see KITE_KIND). */
export interface KiteKindMessages {
  /** The editor's part. */
  title: string
  /** What one of them is called under the pointer, when it has no name of its own (see InterpretationKind.messages). */
  name: string
}

/** One chunk per language (see MessageCatalog). */
export const KITE_KIND_MESSAGES = Messages.catalog<KiteKindMessages>({
  en: () => import("./KiteKindMessages_en.js").then(m => m.kiteKindMessages_en),
  fr: () => import("./KiteKindMessages_fr.js").then(m => m.kiteKindMessages_fr),
  es: () => import("./KiteKindMessages_es.js").then(m => m.kiteKindMessages_es),
  it: () => import("./KiteKindMessages_it.js").then(m => m.kiteKindMessages_it)
})
