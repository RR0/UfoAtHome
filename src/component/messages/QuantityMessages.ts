import { Messages } from "../../i18n/MessageCatalog.js"
import type { UnitSymbol } from "../Units.js"

/** What a quantity's unit says of itself (see QuantityInputElement, QuantityElement), in the reader's language. */
export interface QuantityMessages {
  /** The tooltip of a unit that can be shown in another: `{unit}` it is shown in, `{next}` it would be shown in once clicked. */
  unitHint: string
  /** Each unit's name, for its tooltip ("feet" for ft). */
  names: Record<UnitSymbol, string>
}

export const quantityMessages = Messages.catalog<QuantityMessages>({
  en: () => import("./QuantityMessages_en.js").then(module => module.quantityMessages_en),
  fr: () => import("./QuantityMessages_fr.js").then(module => module.quantityMessages_fr),
  es: () => import("./QuantityMessages_es.js").then(module => module.quantityMessages_es),
  it: () => import("./QuantityMessages_it.js").then(module => module.quantityMessages_it)
})
