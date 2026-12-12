import { Messages } from "../../../../i18n/MessageCatalog.js"

/** What the Kites part of the Sky group says: see KiteEditor. */
export interface KiteEditorMessages {
  intro: string
  none: string
  kite: string
  deleteKite: string
  addKite: string
  addNowhere: string
  windsNote: string
  colorsNote: string
  derivedNote: string
}

/** One chunk per language (see MessageCatalog). */
export const KITE_EDITOR_MESSAGES = Messages.catalog<KiteEditorMessages>({
  en: () => import("./KiteEditorMessages_en.js").then(m => m.kiteEditorMessages_en),
  fr: () => import("./KiteEditorMessages_fr.js").then(m => m.kiteEditorMessages_fr),
  es: () => import("./KiteEditorMessages_es.js").then(m => m.kiteEditorMessages_es),
  it: () => import("./KiteEditorMessages_it.js").then(m => m.kiteEditorMessages_it)
})
