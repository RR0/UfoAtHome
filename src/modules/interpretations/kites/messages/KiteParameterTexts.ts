import { Messages } from "../../../../i18n/MessageCatalog.js"

/**
 * The words of KiteParameters's parameters, by the keys its specifications state in place of a label, a hint, a group (see
 * ParameterTexts.resolve), and the names of the types: one chunk per language (see MessageCatalog).
 */
export interface KiteParameterTexts {
  kites: string
  kite: string
  held: string
  air: string
  lights: string
  flight: string
  name: string
  type: string
  diamond: string
  delta: string
  box: string
  circoflex: string
  sailColour: string
  tailColour: string
  sailArea: string
  whatTheWindPushesOn: string
  weight: string
  withoutItsLine: string
  standForTheShapes: string
  noShape: string
  heldFrom: string
  heightOfTheSite: string
  aboveTheGroundOfThePlace: string
  thePlaceAboveTheSea: string
  whatSetsHowThinTheAir: string
  line: string
  lineWeight: string
  aBraidedLineOrATwine: string
  letOutAt: string
  upFromTheStart: string
  reeledInFrom: string
  stillUpAtTheEnd: string
  paidOutAt: string
  reeledInAt: string
  windTowards: string
  atTenMetres: string
  windSpeed: string
  noKiteFliesInACalm: string
  windAloftAt: string
  aboveTheSite: string
  windAloftTowards: string
  windAloftSpeed: string
  airTemperature: string
  atTheSite: string
  gustsAlong: string
  aFifthOfTheWind: string
  gustsAcross: string
  whatMakesItWeave: string
  gustLasts: string
  ledsLit: string
  alongItsSparsAndEdges: string
  ledsBrightness: string
  seenFaceOn: string
  ledsColour: string
  lanternsOnTheLine: string
  paperLanternsCandleInEach: string
  firstLanternBelow: string
  lanternsEvery: string
  lanternBrightness: string
  lanternWeight: string
  pullsTheLineDown: string
  draw: string
  whatTheGustsStartFrom: string
  computedFor: string
  fromWhenItIsLetOut: string
}

/** One chunk per language (see MessageCatalog). */
export const KITE_PARAMETER_TEXTS = Messages.catalog<KiteParameterTexts>({
  en: () => import("./KiteParameterTexts_en.js").then(m => m.kiteParameterTexts_en),
  fr: () => import("./KiteParameterTexts_fr.js").then(m => m.kiteParameterTexts_fr),
  es: () => import("./KiteParameterTexts_es.js").then(m => m.kiteParameterTexts_es),
  it: () => import("./KiteParameterTexts_it.js").then(m => m.kiteParameterTexts_it)
})
