import { KITE_KIND_MESSAGES } from "./messages/KiteKindMessages.js"
import type { InterpretationKind } from "../InterpretationKind.js"
import type { KiteFlightJson } from "./KiteFlight.js"
import { KiteTypes } from "./KiteType.js"
import { Winds } from "../../../engine/scenario/WindProfiles.js"

const rounded = Winds.rounded

/**
 * Kites, each held on its line where its lift, its drag, its weight and its line's pull balance in the wind (see KiteFlightJson,
 * KiteFlight), with the lanterns hung on its line. Each is assessed as RR0's column of Poher's matrix for kites.
 */
export const KITE_KIND: InterpretationKind<KiteFlightJson> = {
  key: "kites",
  messages: KITE_KIND_MESSAGES,
  phenomenon: flight => (KiteTypes.byId(typeof flight.kite === "string" ? flight.kite : flight.kite?.id) ?? KiteTypes.ALL[0]).phenomenon,
  // The wind at 10 m, and aloft at every height above the site the wind is known at, up to the highest a kite's line reaches.
  inWind: (flight, wind) => {
    const site = flight.site.altitudeM ?? 0
    return {
      ...flight, wind: rounded(wind.at(10)),
      windsAloft: wind.levels.filter(level => level > site + 10 && level < site + 1000).map(level => ({ ...rounded(wind.at(level)), atM: Math.round(level - site) }))
    }
  },
  compute: () => import("./KiteFlight.js").then(({ KiteFlight }) => (flight, context) => KiteFlight.bodiesOf(flight, context?.wind)),
  editor: () => import("./KiteEditor.js").then(({ KiteEditor }) => (container, host, language) => new KiteEditor(container, host, language))
}
