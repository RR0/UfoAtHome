/**
 * Builds the Cash-Landrum case (road from New Caney to Huffman, Texas, 29 December 1980) as Betty Cash, who drove, Vickie Landrum, beside
 * her, and Colby Landrum, 7, Vickie's grandson, told it. Each recording is an account: they agree on the phenomenon and differ on where each was and on
 * the helicopters.
 *
 * Sources:
 * - Allan Hendry, "A preliminary report on the Cash/Landrum New Caney CEII case", CUFOS, April 1981 (telephone interviews of Betty Cash and Vickie
 *   Landrum, 2 April 1981; the distances estimated on the spot, by day, with Alan Holt of MUFON).
 * - The interview at Bergstrom Air Force Base, 17 August 1981 (transcript: CUFON).
 * - The investigators' photograph of the site (Holt and Vickie Landrum) and the drawing published with it: a straight road, wide verges, a
 *   wall of trees on both sides, a 45 mph sign; the proportions of the phenomenon and of the gap under it.
 * - The interview of Colby Landrum by M. Willis, C. Lambright and C. Collins, Podcast UFO, 2013 (https://www.youtube.com/watch?v=pguNgh2F924): his own words,
 *   33 years after. C. Collins, "The 4th Witness: Betty Cash's Car", Blue Blurry Lines, 2014: him under the dashboard, a caption and not his words.
 * - ERA5 (Open-Meteo) for the weather of the hour.
 *
 * LEFT OUT, because it is first told later or under hypnosis: the row of blue lights round the middle of the phenomenon.
 * CONTRADICTIONS, told and not settled here: whether the engine died or was stopped (Hendry, p. 9); the way it left, which the witnesses give as
 * towards Houston Intercontinental Airport, while they believed the road, which runs south, to go east.
 * DERIVED: the place (the search made with Vickie Landrum in February 1981 was near Inland Road; the exact spot was never fixed); the size, on
 * the drawing (see scripts/build-cash-landrum-craft.ts).
 * AND of the child: that it came from the left (2013); that his grandmother stayed inside (2013) when she and Betty Cash say she got out; a size of 50 feet by
 * 100 (2013), twice what the drawing gives, which is kept.
 * ASSUMED: the pace. Ten to seventeen minutes are told in 150 s, with four bursts of flame; the trees one by one; the luminances.
 *
 * Writes public/demo-data/observer-cash-landrum-{betty,vickie,colby}.json and case-cash-landrum.json, keeping the snapshots they have.
 * Run with: node --import tsx scripts/data/cases/cash-landrum-1980/build_cash_landrum.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { SmoothPath } from "../../../../src/engine/movement/SmoothPath.js"

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "public", "demo-data")
const DEG = Math.PI / 180

type Text = { en: string, fr: string, es?: string, it?: string }
interface ValueSource { document: Text, at?: string, url: string }
const said = (value: unknown, basis: string, en: string, fr: string, source?: ValueSource) => ({ value, basis, rationale: { en, fr }, ...(source ? { source } : {}) })
const round = (value: number, digits = 2) => Number(value.toFixed(digits))

const DOSSIER = "https://rr0.org/science/crypto/ufo/enquete/dossier/CashLandrum/"
const HENDRY: ValueSource = {
  document: { en: "A. Hendry, A preliminary report on the Cash/Landrum New Caney CEII case, CUFOS, April 1981", fr: "A. Hendry, A preliminary report on the Cash/Landrum New Caney CEII case, CUFOS, avril 1981" },
  url: DOSSIER
}
const BERGSTROM: ValueSource = {
  document: { en: "Interview at Bergstrom Air Force Base, 17 August 1981 (transcript: CUFON)", fr: "Entretien à la base aérienne de Bergstrom, 17 août 1981 (transcription : CUFON)" },
  url: "https://www.cufon.org/cufon/cashlani.htm"
}
/** Told 33 years after: his own words, but a late memory. */
const PODCAST = (at: string): ValueSource => ({
  document: { en: "Interview of Colby Landrum, Podcast UFO, 2013 (video)", fr: "Interview de Colby Landrum, Podcast UFO, 2013 (vidéo)" }, at, url: "https://www.youtube.com/watch?v=pguNgh2F924"
})
const DRAWING: ValueSource = { document: { en: "Drawing and photograph of the site, from the investigation", fr: "Dessin et photographie du lieu, issus de l'enquête" }, url: DOSSIER }

/** East and north, metres. */
interface Point { e: number, n: number }

/** The road, as OpenStreetMap has it (Huffman Cleveland Road, then FM 1485), in metres from where the car is first seen. */
class Road {
  static readonly START = { lat: 30.09507, lng: -95.1108829 }
  private static readonly WAY = [[30.0970743, -95.1108642], [30.0957547, -95.1108765], [30.0933474, -95.1108988], [30.0921981, -95.1109209], [30.0908555, -95.1109255], [30.0900644, -95.1109282], [30.0875575, -95.1109367]]
  private static readonly M_PER_LAT = 110850
  private static readonly M_PER_LNG = 111320 * Math.cos(Road.START.lat * DEG)
  /** The middle of the lane the car is in, right of the middle of the road. ASSUMED: a road 6.8 m wide. */
  static readonly LANE_M = 1.7

  static point(lat: number, lng: number): Point {
    return { e: (lng - Road.START.lng) * Road.M_PER_LNG, n: (lat - Road.START.lat) * Road.M_PER_LAT }
  }

  static place(point: Point): { lat: number, lng: number } {
    return { lat: round(Road.START.lat + point.n / Road.M_PER_LAT, 7), lng: round(Road.START.lng + point.e / Road.M_PER_LNG, 7) }
  }

  /** How far east the middle of the road is, so far north. */
  static middle(n: number): number {
    const way = Road.WAY.map(([lat, lng]) => Road.point(lat!, lng!))
    for (let i = 0; i + 1 < way.length; i++) {
      const [a, b] = [way[i]!, way[i + 1]!]
      if (n <= a.n && n >= b.n) return a.e + (b.e - a.e) * (n - a.n) / (b.n - a.n)
    }
    return way.at(-1)!.e
  }

  /** Where the road's middle is where they stop to watch it leave. */
  static get stop(): Point {
    return { e: Road.middle(STOP_2_N), n: STOP_2_N }
  }

  /** Where the car's middle is, `n` metres north, driving south: the lane on the right is the western one. */
  static lane(n: number): Point {
    return { e: Road.middle(n) - Road.LANE_M, n }
  }
}

/** Where the junction with Inland Road is: no tree stands across it. */
const INLAND = Road.point(30.0933474, -95.1108988)
/** Where the car stops, and where the phenomenon hangs: 130 feet ahead. */
const STOP_N = -340
const AHEAD_M = 40
const HOVER: Point = { e: Road.middle(STOP_N - AHEAD_M), n: STOP_N - AHEAD_M }
const HOVER_M = 21
const CRAFT = { widthM: 11.1, lengthM: 4.44, heightM: 15.5 }
const FLAME = { lengthM: 17, widthM: 3.2 }
/**
 * The way it leaves: the south-southwest, one of the two that are told, the other being towards Houston Intercontinental Airport, 241 degrees from
 * there. They say they saw it again from further south along the road: gone at 241, the pines beside them would have hidden it.
 */
const LEAVES_DEG = 202
const DURATION_S = 150
/** Where they stop again, and how far the ground is open there, west of the road. */
const STOP_2_N = -690
const OPENING_M = 170

/** When the flame burns, s: at its arrival, three times over the road, and the last, which it leaves on. */
const BURSTS = [[0, 23], [34, 40], [54, 60], [74, 80], [96, 112]] as const

/** The phenomenon: metres from the start of the recording, its lowest point's height over the ground. */
class Phenomenon {
  static readonly WAY: { s: number, e: number, n: number, up: number }[] = [
    { s: 0, ...Phenomenon.off(HOVER, 200, 620), up: 230 },
    { s: 10, ...Phenomenon.off(HOVER, 205, 160), up: 75 },
    { s: 17, ...HOVER, up: HOVER_M },
    { s: 23, ...HOVER, up: 27 }, { s: 29, ...HOVER, up: HOVER_M },
    { s: 34, ...HOVER, up: HOVER_M }, { s: 40, ...HOVER, up: 28 }, { s: 47, ...HOVER, up: HOVER_M },
    { s: 54, ...HOVER, up: HOVER_M }, { s: 60, ...HOVER, up: 27 }, { s: 67, ...HOVER, up: HOVER_M },
    { s: 74, ...HOVER, up: HOVER_M }, { s: 80, ...HOVER, up: 28 }, { s: 87, ...HOVER, up: HOVER_M },
    { s: 96, ...HOVER, up: HOVER_M },
    { s: 104, ...Phenomenon.off(HOVER, LEAVES_DEG, 20), up: 45 },
    { s: 112, ...Phenomenon.off(HOVER, LEAVES_DEG, 110), up: 80 },
    { s: 120, ...Phenomenon.off(HOVER, LEAVES_DEG, 330), up: 105 },
    { s: 135, ...Phenomenon.off(HOVER, LEAVES_DEG, 800), up: 125 },
    { s: 150, ...Phenomenon.off(HOVER, LEAVES_DEG, 1400), up: 190 }
  ]

  static off(from: Point, bearingDeg: number, m: number): Point {
    return { e: from.e + Math.sin(bearingDeg * DEG) * m, n: from.n + Math.cos(bearingDeg * DEG) * m }
  }

  static at(s: number): { e: number, n: number, up: number } {
    const way = Phenomenon.WAY
    const next = way.findIndex(point => point.s >= s)
    if (next <= 0) return way[next === 0 ? 0 : way.length - 1]!
    const [a, b] = [way[next - 1]!, way[next]!]
    const f = (s - a.s) / (b.s - a.s)
    return { e: a.e + (b.e - a.e) * f, n: a.n + (b.n - a.n) * f, up: a.up + (b.up - a.up) * f }
  }

  /** Where it is at `s` as it is played, braking and gathering speed (see SmoothPath). */
  static played(s: number): { e: number, n: number, up: number } {
    const way = Phenomenon.WAY
    const index = way.findIndex(point => point.s > s) - 1
    const { e, n, up } = Phenomenon.at(s)
    const start = Math.max(0, index - 1)
    const around = way.slice(start, index + 3)
    const off = SmoothPath.offsetAt({ times: around.map(point => point.s * 1000), values: around.map(point => [point.e, point.n, point.up]) }, index - start, s * 1000)
    return { e: e + (off?.[0] ?? 0), n: n + (off?.[1] ?? 0), up: up + (off?.[2] ?? 0) }
  }

  static burns(s: number): boolean {
    return BURSTS.some(([from, to]) => s >= from && s < to)
  }
}

/** Where a witness is, and which way they look. `inCar` while they sit in it. */
interface Stand { s: number, at: Point, headingDeg: number, pitchDeg: number }
interface Witness {
  key: "betty" | "vickie" | "colby"
  id: string
  title: Text
  /** From the car's middle to their eyes, m: to the right of it, and ahead. */
  seat: { rightM: number, aheadM: number, side: string }
  /** When they are out of the car: never, for the child. */
  outS: number
  inS: number
  walk: Stand[]
  helicopters: number
}

/** The car's middle as it goes: metres north, along its lane. */
const CAR = [[0, 0], [13, -260], [16, -310], [19, STOP_N], [106, STOP_N], [110, -365], [115, -440], [124, -602], [129, -672], [133, STOP_2_N], [DURATION_S, STOP_2_N]] as const

class Car {
  static middle(s: number): Point {
    const next = CAR.findIndex(([at]) => at >= s)
    if (next <= 0) return Road.lane(CAR[0][1])
    const [[a, an], [b, bn]] = [CAR[next - 1]!, CAR[next]!]
    return Road.lane(an + (bn - an) * (s - a) / (b - a))
  }

  /** A place `rightM` to the right of the car's middle and `aheadM` ahead of it. It heads south: its right is the west. */
  static beside(s: number, rightM: number, aheadM: number): Point {
    const middle = Car.middle(s)
    return { e: middle.e - rightM, n: middle.n - aheadM }
  }
}

const BETTY: Witness = {
  key: "betty", id: "CashBetty", title: { en: "Betty Cash, 51, driving", fr: "Betty Cash, 51 ans, au volant", es: "Betty Cash, 51 años, al volante", it: "Betty Cash, 51 anni, al volante" },
  seat: { rightM: -0.37, aheadM: -0.09, side: "front-left" }, outS: 32, inS: 95, helicopters: 23,
  // Out by her door, round its edge, which she shuts, and ahead; back the same way, looking where she goes, then at the handle.
  walk: [
    { s: 33.6, at: Car.beside(33.6, -1.45, 0), headingDeg: 180, pitchDeg: 22 },
    { s: 35, at: Car.beside(35, -2.15, -0.75), headingDeg: 178, pitchDeg: 20 },
    { s: 37.5, at: Car.beside(37.5, -2, 1.8), headingDeg: 180, pitchDeg: 32 },
    { s: 41, at: Car.beside(41, -0.6, 5.2), headingDeg: 180, pitchDeg: 38 },
    { s: 86, at: Car.beside(86, -0.6, 5.2), headingDeg: 180, pitchDeg: 38 },
    { s: 87.2, at: Car.beside(87.2, -1, 4.4), headingDeg: 60, pitchDeg: 4 },
    { s: 89.4, at: Car.beside(89.4, -1.8, 1.8), headingDeg: 350, pitchDeg: -8 },
    { s: 91.2, at: Car.beside(91.2, -1.6, -0.45), headingDeg: 290, pitchDeg: -28 },
    { s: 92.2, at: Car.beside(92.2, -1.6, -0.45), headingDeg: 270, pitchDeg: -25 },
    { s: 93.2, at: Car.beside(93.2, -1.35, -0.35), headingDeg: 205, pitchDeg: 5 }
  ]
}
const VICKIE: Witness = {
  key: "vickie", id: "LandrumVickie", title: { en: "Vickie Landrum, 57, front passenger", fr: "Vickie Landrum, 57 ans, passagère avant", es: "Vickie Landrum, 57 años, pasajera delantera", it: "Vickie Landrum, 57 anni, passeggera anteriore" },
  seat: { rightM: 0.37, aheadM: -0.09, side: "front-right" }, outS: 32, inS: 58, helicopters: 12,
  walk: [
    { s: 33.6, at: Car.beside(33.6, 1.45, 0), headingDeg: 180, pitchDeg: 24 },
    { s: 56.2, at: Car.beside(56.2, 1.45, 0), headingDeg: 180, pitchDeg: 24 }
  ]
}
/**
 * Never out of the car. He stands behind the front seats at first, then slides to the floor in front and peeks out, he told in 2013; that this floor is
 * the front one is ASSUMED: his grandmother, at the open right-hand door, held him in with one arm, and C. Collins has him under the dashboard.
 * When he peeks is ASSUMED.
 */
const COLBY: Witness = {
  key: "colby", id: "LandrumColby", title: { en: "Colby Landrum, 7, in the car", fr: "Colby Landrum, 7 ans, dans la voiture", es: "Colby Landrum, 7 años, en el coche", it: "Colby Landrum, 7 anni, nell'auto" },
  seat: { rightM: 0, aheadM: -0.05, side: "front-right" }, outS: Infinity, inS: Infinity, helicopters: 23, walk: []
}
/** Where his eye is off the front passenger's, metres: standing behind and leaning in between the two front seats (upright behind them, the
 * roof would hide the phenomenon he says he saw best from there), hidden on the floor, and peeking from there. */
const CHILD = { standing: { x: -0.2, y: -0.12, z: 0.16 }, hidden: { x: -0.28, y: -0.5, z: 0.15 }, peeking: { x: -0.28, y: -0.27, z: 0.2 } }
type Posture = keyof typeof CHILD
const POSTURES: [number, Posture][] = [[0, "standing"], [25, "hidden"], [36, "peeking"], [41, "hidden"], [46, "peeking"], [56, "hidden"], [70, "peeking"], [78, "hidden"], [88, "peeking"], [108, "standing"]]
const postureAt = (s: number): Posture => POSTURES.findLast(([from]) => s >= from)![1]

/**
 * Each woman's figure, on her feet and on her seat: Betty Cash 51, dark-haired, in the leather jacket she says she took the hot handle with;
 * Vickie Landrum 57, shorter, grey-haired. Their hair and builds follow photographs of 1981; their heights, colours and other clothes are ASSUMED.
 * The seated model's figures are its own: how high its eyes are over its feet, and how far they are behind its middle.
 */
const FIGURES: Record<string, { standing: string, heightM: number, seated: string, seatedM: number, eyeM: number, eyeAheadM: number, costumeColor: string }> = {
  betty: { standing: "makehuman-walking-woman-50s", heightM: 1.68, seated: "makehuman-seated-woman-50s-driving", seatedM: 1.039, eyeM: 0.912, eyeAheadM: -0.31, costumeColor: "#a8784e" },
  vickie: { standing: "makehuman-walking-woman-60s", heightM: 1.58, seated: "makehuman-seated-woman-60s-car", seatedM: 0.961, eyeM: 0.841, eyeAheadM: -0.326, costumeColor: "#b9c4d6" }
}

/** The car's front doors: Betty Cash shuts hers and finds its handle hot; Vickie Landrum stands behind hers, open. */
const DOORS = [
  { t: 31500, side: "front-left", open: true }, { t: 31500, side: "front-right", open: true }, { t: 35000, side: "front-left", open: false },
  { t: 58100, side: "front-right", open: false }, { t: 91300, side: "front-left", open: true }, { t: 95100, side: "front-left", open: false }
]

const OUTLINE = [[0.5, 0], [1, 0.4], [0.61, 1], [0.39, 1], [0, 0.4]]
/** The child's words: a diamond. */
const DIAMOND = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]
const TONGUE = [[0.38, 0], [0.62, 0], [1, 0.4], [0.7, 0.75], [0.5, 1], [0.3, 0.75], [0, 0.4]]
const PHENOMENON_TITLE: Text = { en: "The luminous phenomenon over the road", fr: "Le phénomène lumineux au-dessus de la route", es: "El fenómeno luminoso sobre la carretera", it: "Il fenomeno luminoso sopra la strada" }
const FLAME_TITLE: Text = { en: "The flame underneath", fr: "La flamme en dessous", es: "La llama de debajo", it: "La fiamma sottostante" }

/** An interview: how it was held, and short excerpts of it, not its transcript, which is others' work and is at its address. */
interface Excerpt { of: Witness["key"], text: string, atS: number, startS?: number }
class Interview {
  constructor(
    readonly held: { id: string, interviewOf: string | string[], time: string, medium: string, title: Text, summary: Partial<Text> },
    private readonly transcription: Record<string, string>,
    /** Where the whole of it is, and what RR0 holds of it. */
    private readonly sources: readonly object[],
    private readonly excerpts: readonly Excerpt[]
  ) {}

  event() { return { type: "event", eventType: "interview", ...this.held, url: `${this.held.id}.json` } }

  json() {
    const witnesses = [BETTY, VICKIE, COLBY].filter(({ key }) => this.excerpts.some(({ of }) => of === key))
    return {
      version: 1, language: "en", ...this.held,
      speakers: Object.fromEntries(witnesses.map(({ key }) => [key, { role: "witness", title: Interview.NAMES[key], of: key }])),
      sources: this.sources,
      transcription: this.transcription,
      segments: this.excerpts.map(({ of, text, atS, startS }) => ({ speaker: of, ...(startS === undefined ? {} : { start: startS }), text, refs: [{ at: atS }] }))
    }
  }

  private static readonly NAMES: Record<string, string> = { betty: "Betty Cash", vickie: "Vickie Landrum", colby: "Colby Landrum" }
}

/** `atS` is the second of the observation that is told of. */
const INTERVIEWS = [
  new Interview({
    id: "interview-vickie-nuforc-1981", interviewOf: "vickie", time: "1981-02-02", medium: "phone",
    title: { en: "Vickie Landrum's call to NUFORC", fr: "Appel de Vickie Landrum au NUFORC", es: "Llamada de Vickie Landrum al NUFORC", it: "Telefonata di Vickie Landrum al NUFORC" },
    summary: {
      en: "Five weeks after, she calls the National UFO Reporting Center in Seattle to find help for Betty Cash, in hospital again; Robert Gribble answers. She tells of fire, of heat, of a form come down almost to the treetops, and of 23 helicopters or more. She says nothing yet of the door handle, of the marks on the dashboard, nor of the engine stopping.",
      fr: "Cinq semaines après, elle appelle le centre de signalement NUFORC à Seattle pour trouver de l'aide pour Betty Cash, de nouveau hospitalisée ; Robert Gribble répond. Elle parle de feu, de chaleur, d'une forme descendue presque à la cime des arbres, et de 23 hélicoptères ou plus. Elle ne dit rien encore de la poignée de porte, des marques sur le tableau de bord, ni de l'arrêt du moteur."
    }
  }, { method: "manual", note: "Excerpts only, of the recording released by Wendy Connors and transcribed by Curt Collins: https://www.blueblurrylines.com/2012/01/cash-landrum-phone-report-of-ufo.html" }, [
    {"title": "Cash-Landrum: Phone report of UFO to NUFORC", "authors": ["Collins, Curt"], "publication": {"publisher": "Blue Blurry Lines", "time": "2012-01"}, "url": "https://www.blueblurrylines.com/2012/01/cash-landrum-phone-report-of-ufo.html"},
    {"title": {"en": "The call summed up (in French)", "fr": "Résumé de l'appel", "es": "Resumen de la llamada (en francés)", "it": "Riassunto della telefonata (in francese)"}, "publication": {"publisher": "rr0.org"}, "url": "https://rr0.org/time/1/9/8/1/02/02/Landrum_NuforcCall/"},
  ], [
    { of: "vickie", text: "it was like fire was coming from it", atS: 25 },
    { of: "vickie", text: "we were close enough to it that we felt a fire from it", atS: 45 },
    { of: "vickie", text: "It lit up the whole element", atS: 20 },
    { of: "vickie", text: "It come down almost to the treetops, and then it went back up", atS: 50 },
    { of: "vickie", text: "And we counted 23 helicopters. It might have been more.", atS: 135 }
  ]),
  new Interview({
    id: "interview-bergstrom-1981", interviewOf: ["betty", "vickie", "colby"], time: "1981-08-17", medium: "in-person",
    title: { en: "Interview at Bergstrom Air Force Base", fr: "Entretien à la base aérienne de Bergstrom", es: "Entrevista en la base aérea de Bergstrom", it: "Intervista alla base aerea di Bergstrom" },
    summary: {
      en: "Officers of the Air Force question all three in the base's law library. Betty Cash draws a diamond, which she and Vickie Landrum sign. The two women differ on the helicopters: Betty Cash saw an Air Force marking on them, Vickie Landrum none.",
      fr: "Des officiers de l'armée de l'air les interrogent tous les trois dans la bibliothèque juridique de la base. Betty Cash dessine un losange, qu'elle signe avec Vickie Landrum. Les deux femmes divergent sur les hélicoptères : Betty Cash y a vu une marque de l'armée de l'air, Vickie Landrum aucune."
    }
  }, { method: "manual", note: `Excerpts only, of the transcript of the tape Betty Cash supplied, published by CUFON: ${BERGSTROM.url}` }, [
    {"title": {"en": "Transcript of the interview", "fr": "Transcription de l'interview", "es": "Transcripción de la entrevista", "it": "Trascrizione dell'intervista"}, "publication": {"publisher": "CUFON"}, "url": "https://www.cufon.org/cufon/cashlani.htm"},
    {"title": {"en": "The whole interview, in English and French", "fr": "L'interview entière, en anglais et en français", "es": "La entrevista completa, en inglés y francés", "it": "L'intervista completa, in inglese e francese"}, "publication": {"publisher": "rr0.org"}, "url": "https://rr0.org/time/1/9/8/1/08/17/Bergstrom_CashLandrum/"},
  ], [
    { of: "betty", text: "it was as large, if not larger than a water tower.", atS: 45 },
    { of: "betty", text: "it was hanging down over the pine trees.", atS: 48 },
    { of: "betty", text: "I walked toward the front of the car, and the light was so bright", atS: 41 },
    { of: "betty", text: "fire would shoot out of it and then it would let up", atS: 60 },
    { of: "betty", text: "the door handle was so hot I couldn't stand it with my bare hand", atS: 91 },
    { of: "betty", text: "I got the pocket of my leather jacket to open the car door and get back in.", atS: 92 },
    { of: "betty", text: "The radio was playing on low, but the car completely went dead.", atS: 20 },
    { of: "betty", text: "the helicopters were on both sides of it", atS: 118 },
    { of: "betty", text: "We drove on up the road and pulled over and stopped, and I counted twenty three.", atS: 135 },
    { of: "vickie", text: "I got out for just a few minutes and burned my arm on top of the car", atS: 45 },
    { of: "vickie", text: "I was holding him in and had my arm up on the car", atS: 50 },
    { of: "vickie", text: "I was telling him to look right inside if he saw a big man it'd be Jesus.", atS: 65 },
    { of: "vickie", text: "when the fire'd come down, it would lift up", atS: 70 },
    { of: "vickie", text: "I'd say a BIG water tower", atS: 45 },
    { of: "vickie", text: "what caught our eyes was the ones that had the double rotaries up there.", atS: 135 }
  ]),
  new Interview({
    id: "interview-colby-2013", interviewOf: "colby", time: "2013", medium: "video",
    title: { en: "Colby Landrum on Podcast UFO", fr: "Colby Landrum dans Podcast UFO", es: "Colby Landrum en Podcast UFO", it: "Colby Landrum a Podcast UFO" },
    summary: {
      en: "33 years after, he tells it in his own words: standing behind the seats as they came near, then on the floor, peeking out; a bright orange diamond, more glowing than on fire; 23 helicopters with two rotors, there from the start. Differs from what the two women told: his grandmother stays in the car, and the phenomenon comes from the left of the road.",
      fr: "33 ans après, il raconte avec ses propres mots : debout derrière les sièges à l'approche, puis au plancher, à jeter des coups d'œil ; un losange d'un orangé vif, plus luisant qu'en feu ; 23 hélicoptères à deux rotors, là dès le début. Ce qui diffère du récit des deux femmes : sa grand-mère reste dans la voiture, et le phénomène vient de la gauche de la route."
    }
  }, { method: "automatic", engine: "YouTube", note: `Excerpts only, of the interview by Martin Willis, Chris Lambright and Curt Collins: ${PODCAST("").url}` }, [
    {"title": "Rare Live Interview with Colby Landrum, Cash-Landrum UFO Incident", "publication": {"publisher": "YouTube"}, "url": "https://www.youtube.com/watch?v=pguNgh2F924"},
  ], [
    { of: "colby", text: "a bright object coming from the left side of the road", atS: 5, startS: 645 },
    { of: "colby", text: "I crawled in the floorboard", atS: 25, startS: 682 },
    { of: "colby", text: "it was like a diamond shape with flames coming out the bottom", atS: 50, startS: 822 },
    { of: "colby", text: "it was more glowing than on fire", atS: 50, startS: 835 },
    { of: "colby", text: "I'd peek out every now and then", atS: 46, startS: 1004 },
    { of: "colby", text: "we stood up in back of the seats", atS: 15, startS: 1043 },
    { of: "colby", text: "I come up out the seat once we got some distance", atS: 108, startS: 1121 },
    { of: "colby", text: "you could feel the heat off of it even inside the car", atS: 60, startS: 1129 },
    { of: "colby", text: "there was 23 Shinook helicopters", atS: 135, startS: 1902 }
  ])
]

/** The tree cover of 1985 round there (USFS NLCD TCC, 30 m a cell, in percent), as the recording's own snapshot of the ground holds it. */
class Survey {
  private static readonly GRID = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "woodland-1985.json"), "utf8")) as { lat: number, lng: number, cellM: number, rows: string[] }

  static coverAt(at: Point): number {
    const { lat, lng, cellM, rows } = Survey.GRID
    const middle = Road.point(lat, lng)
    const col = Math.floor((at.e - middle.e) / cellM + rows.length / 2), row = Math.floor((middle.n - at.n) / cellM + rows.length / 2)
    const cover = parseInt(rows[row]?.slice(col * 2, col * 2 + 2) || "0", 16)
    return cover <= 100 ? cover : 0
  }
}

class CashLandrumCase {
  /** A random sequence that is always the same one: the trees must stand where they stood at each build. */
  private static random(seed: number): () => number {
    let state = seed
    return () => {
      state = (state * 1664525 + 1013904223) % 4294967296
      return state / 4294967296
    }
  }

  private readonly origin: Point

  constructor(private readonly witness: Witness) {
    this.origin = this.eyes(0)
  }

  /** Where the witness is at `s`: in their seat, or on foot. */
  private eyes(s: number): Point {
    const { seat, outS, inS, walk } = this.witness
    if (s < outS || s >= inS) return Car.beside(s, seat.rightM, seat.aheadM)
    const next = walk.findIndex(stand => stand.s >= s)
    if (next === 0) return walk[0]!.at
    if (next < 0) return walk.at(-1)!.at
    const [a, b] = [walk[next - 1]!, walk[next]!]
    const f = (s - a.s) / (b.s - a.s)
    return { e: a.at.e + (b.at.e - a.at.e) * f, n: a.at.n + (b.at.n - a.at.n) * f }
  }

  /** The scene's own frame: metres from the recording's first instant. */
  private local(point: Point): { eastM: number, northM: number } {
    return { eastM: round(point.e - this.origin.e), northM: round(point.n - this.origin.n) }
  }

  /** What a thing `widthM` by `heightM`, its lowest point `up` over the ground, looks like from the witness's eyes. */
  private seen(s: number, thing: { e: number, n: number, up: number }, widthM: number, heightM: number) {
    const eye = this.eyes(s)
    const child = this.witness.key === "colby" ? CHILD[postureAt(s)].y : 0
    const eyeM = s < this.witness.outS || s >= this.witness.inS ? 1.15 + child : 1.55
    const away = Math.hypot(thing.e - eye.e, thing.n - eye.n)
    const low = Math.atan2(Math.max(0, thing.up) - eyeM, away) / DEG
    const high = Math.atan2(thing.up + heightM - eyeM, away) / DEG
    return {
      aim: { azimuthDeg: round((Math.atan2(thing.e - eye.e, thing.n - eye.n) / DEG + 360) % 360), altitudeDeg: round((low + high) / 2) },
      angular: { widthDeg: round(2 * Math.atan(widthM / 2 / Math.hypot(away, thing.up + heightM / 2 - eyeM)) / DEG), heightDeg: round(high - low) }
    }
  }

  private polygon(sourceId: string, title: Text, points: number[][], color: string, look: Record<string, unknown>) {
    return { sourceId, shape: { kind: "polygon", points: points.map(([x, y]) => ({ x: x! * 10, y: y! * 10 })), bounds: { x: 0, y: 0, width: 10, height: 10 }, color, angle: 0, selected: false, title, ...look } }
  }

  private timeline() {
    const instants = [...new Set([...Phenomenon.WAY.map(point => point.s), ...BURSTS.flat(), ...CAR.map(([s]) => s), ...this.witness.walk.map(stand => stand.s), this.witness.outS, this.witness.inS])].filter(Number.isFinite).sort((a, b) => a - b)
    const keyframes = instants.map(s => {
      const body = Phenomenon.at(s)
      const look = this.seen(s, body, CRAFT.widthM, CRAFT.heightM)
      const lengthM = Math.min(FLAME.lengthM, body.up)
      const flame = this.seen(s, { ...body, up: body.up - lengthM }, FLAME.widthM, lengthM)
      const lit = Phenomenon.burns(s)
      const stated = s === 19 ? {
        aim: said(look.aim, "derived", "130 feet away, 60 to 80 feet over the road, estimated on the spot by day with the witnesses: 70 feet taken", "à 130 pieds, de 60 à 80 pieds au-dessus de la route, estimés sur place de jour avec les témoins : 70 pieds retenus", HENDRY),
        angular: said(look.angular, "derived", "a hand held out at arm's length \"would not begin\" to match it: more than some 17 degrees. The height is taken from the drawing, where it is 0.74 of the gap under it", "une main tendue à bout de bras était loin de suffire : plus de 17 degrés environ. La hauteur est prise sur le dessin, où elle fait 0,74 fois l'espace en dessous", DRAWING)
      } : s === 135 ? {
        ...look, aim: said(look.aim, "assumed", "it leaves to the south-southwest here; Betty Cash and Vickie Landrum also said towards Houston Intercontinental Airport, west-southwest, which the pines beside the road would have hidden from them. No height is told", "il part ici vers le sud-sud-ouest ; Betty Cash et Vickie Landrum ont dit aussi vers l'aéroport intercontinental de Houston, à l'ouest-sud-ouest, que les pins au bord de la route leur auraient caché. Aucune hauteur n'est dite", HENDRY)
      } : look
      return { t: s * 1000, shapes: [
        this.polygon("ufo-1", PHENOMENON_TITLE, this.witness.key === "colby" ? DIAMOND : OUTLINE, this.witness.key === "colby" ? "#ffa54a" : "#fff3d6", { haloScale: 1.5, brightness: 1, blur: 0.12, ...stated }),
        this.polygon("flame", FLAME_TITLE, TONGUE, "#ff9a3c", { haloScale: lit ? 1 : 0, brightness: lit ? 1 : 0, transparency: lit ? 0 : 1, blur: 0.35, ...flame })
      ] }
    })
    return { keyframes, order: ["flame", "ufo-1"] }
  }

  private observerTrack() {
    const pose = (s: number, headingDeg: number, pitchDeg: number, at = this.eyes(s)) =>
      ({ t: s * 1000, pose: { ...Road.place(at), elevationM: 0, headingDeg, pitchDeg, fovDeg: 75 } })
    const driving = (s: number, pitchDeg = 6, headingDeg = 181) => pose(s, headingDeg, pitchDeg)
    const { outS, inS, walk } = this.witness
    if (this.witness.key === "colby") return { keyframes: [
      driving(0), driving(13, 8), driving(16, 12), driving(19, 28), driving(24.7, 32),
      // Down and up again, his eyes a second after him.
      ...POSTURES.slice(1, -1).flatMap(([s, posture], i) => {
        const pitchDeg = posture === "hidden" ? 2 : 32
        return [driving(s + 0.9, pitchDeg, 180), driving(POSTURES[i + 2]![0] - 0.1, pitchDeg, 180)]
      }), driving(109, 14, 184),
      driving(112, 8), driving(115, 6), driving(124, 6), driving(129, 6), driving(133, 9, 188), driving(137, 10, 196), driving(DURATION_S, 9, 198)
    ] }
    const door = this.witness.seat.rightM > 0 ? 1 : -1
    // Stopped under it, leaning forward to see it past the roof (see RoofDodge).
    const UP = 30
    return { keyframes: [
      driving(0), driving(13, 8), driving(16, 10), driving(19, 14),
      // The engine dies: the driver looks down at the instruments, her hands on the wheel. ASSUMED.
      ...(this.witness.key === "betty" ? [driving(20, 14), driving(20.8, -22), driving(22.4, -22), driving(23.4, UP)] : [driving(20.5, UP)]), driving(outS - 0.7, UP),
      // To the handle, then to the ground they step on, and up again.
      pose(outS, 180 + door * 75, -16, walk[0]!.at), pose(outS + 0.8, 180 + door * 55, -12, walk[0]!.at),
      ...walk.map(stand => pose(stand.s, stand.headingDeg, stand.pitchDeg, stand.at)),
      pose(inS - 1.2, 180 + door * 30, -14, walk.at(-1)!.at), driving(inS - 0.2, 4), driving(inS + 0.8, UP), // To the driver, as she gets back in beside her: ASSUMED.
      ...(inS < 90 ? [driving(91.6, UP), driving(92.6, 6, 100), driving(96, 6, 100), driving(97.4, UP)] : []), driving(103, UP, 184),
      // The driver looks at the road again, her passenger at what goes away. ASSUMED.
      ...(this.witness.key === "betty" ? [driving(106, 10, 184), driving(110, 6), driving(115, 6), driving(124, 6), driving(129, 6)]
        : [driving(106, UP, 187), driving(110, 27, 193), driving(115, 25, 204), driving(120, 20, 211), driving(124, 16, 213), driving(129, 12, 212)]), driving(133, 9, 188), driving(137, 10, 196), driving(DURATION_S, 9, 198)
    ] }
  }

  private body() {
    const flame = (s: number) => ({ lengthM: FLAME.lengthM, widthM: FLAME.widthM, color: "#ffb84d", tipColor: "#ff4a10", raisesDust: false, luminanceCdM2: Phenomenon.burns(s) ? 20000 : 0 })
    const keys = Phenomenon.WAY.map(({ s, up, ...at }) => ({ t: s * 1000, ...this.local(at), altitudeAboveGroundM: up }) as Record<string, unknown>)
    keys[0]!.sizeM = { widthM: CRAFT.widthM, lengthM: CRAFT.lengthM, heightM: CRAFT.heightM }
    keys[0]!.attitude = { headingDeg: 0 }
    const orange = this.witness.key === "colby" ? { color: said("#ff8a2a", "stated", "\"bright orange yellowish\", more glowing than on fire (2013); \"kinda yellowish-red\" (1981)", "d'un orangé vif, jaunâtre, plus luisant qu'en feu (2013) ; plutôt d'un rouge jaunâtre (1981)", PODCAST("14:41")) } : {}
    keys[0]!.appearance = { ...orange, luminanceCdM2: said(this.witness.key === "colby" ? 3000 : 8000, "assumed", "nobody measured it: a light that blinds at night, of the order of a fluorescent tube's surface", "personne ne l'a mesurée : une lumière qui aveugle de nuit, de l'ordre de la surface d'un tube fluorescent"), haloScale: 1 }
    keys[0]!.flame = { ...flame(0), luminanceCdM2: said(20000, "assumed", "nobody measured it: that of a bright gas flame", "personne ne l'a mesurée : celle d'une vive flamme de gaz") }
    const at = (s: number) => {
      const found = keys.find(key => key.t === s * 1000)
      if (found) return found
      const key: Record<string, unknown> = { t: s * 1000 }
      keys.push(key)
      return key
    }
    for (const [from, to] of BURSTS) {
      for (const s of [from, to]) {
        if (s === 0) continue
        at(s).flame = flame(s)
        // A flame's luminance is blended between keyframes: said again just before, so that it is lit or put out in a third of a second.
        // It says where the craft is too: a keyframe that does not has it stay where the one before left it, and it then leapt to the next.
        const before = Phenomenon.played(s - 0.3)
        Object.assign(at(round(s - 0.3)), { ...this.local(before), altitudeAboveGroundM: round(before.up, 2), flame: flame(s - 0.3) })
      }
    }
    return {
      id: "craft", title: PHENOMENON_TITLE, explains: ["ufo-1", "flame"], model: { id: "ufoathome-cash-landrum-craft" }, outlineNode: "hull",
      track: keys.sort((a, b) => (a.t as number) - (b.t as number))
    }
  }

  /** One of the two conifers, pines mostly, and how wide it is for its height. */
  private static conifer(draw: number): { id: string, spread: number } {
    return draw < 0.6 ? { id: "dari-tree-pine-edge", spread: 0.72 } : { id: "dari-tree-fir-edge", spread: 0.6 }
  }

  /**
   * The wood on both sides: the photographs of the road taken for the inquiry (MUFON's figure 7, and the one of the road between its trees) show no trunk
   * nor any light under the crowns, whose branches go down to the grass verge. ASSUMED: each tree's place and size.
   */
  private trees() {
    const random = CashLandrumCase.random(1980)
    const trees = []
    for (const side of [-1, 1]) {
      for (const [row, awayM] of [15.5, 23].entries()) {
        for (let n = 45; n > -950; n -= row ? 16 : 9) {
          const at = { n: n - row * 4.5 + (random() - 0.5) * 5, e: 0 }
          at.e = Road.middle(at.n) + side * (awayM + (random() - 0.3) * 4)
          const heightM = 17 + random() * 7
          const [headingDeg, model] = [Math.floor(random() * 360), CashLandrumCase.conifer(random())]
          if (Math.abs(at.n - INLAND.n) < 11 || this.open(at)) continue
          const widthM = round(heightM * model.spread * (0.9 + random() * 0.25), 1)
          trees.push({ id: `pine-${side < 0 ? "w" : "e"}${row + 1}-${trees.length + 1}`, kind: "tree", ...this.local(at), headingDeg, sizeM: { widthM, lengthM: widthM, heightM: round(heightM, 1) }, model: { id: model.id } })
        }
      }
    }
    return [...trees, ...this.forest()]
  }

  /** Whether a place is in the opening from which they watch it leave (see forest). */
  private open(at: Point) {
    return at.e < Road.middle(at.n) && Math.hypot(at.e - Road.stop.e, at.n - Road.stop.n) < OPENING_M
  }

  /**
   * The forest further south, where they stop to watch it leave: pines where the tree cover survey of 1985 has some, one deep on each
   * line of sight from there, those behind being hidden by them. ASSUMED: each tree's place, and the opening west of the road where they stop, since they
   * told that they saw it go from there, all twenty-three helicopters round it, which pines beside the road would have hidden.
   */
  private forest() {
    const random = CashLandrumCase.random(1985)
    const stop = Road.stop
    const wooded = (at: Point) => !this.open(at) && Math.abs(at.e - Road.middle(at.n)) > 30 && Survey.coverAt(at) > 30 + random() * 25
    const trees: { at: Point, tree: object }[] = []
    const places: Point[] = []
    for (let n = -575; n > -1150; n -= 7) for (let e = -260; e < 200; e += 7) places.push({ n: n + (random() - 0.5) * 5, e: stop.e + e + (random() - 0.5) * 5 })
    const awayOf = (at: Point) => Math.hypot(at.e - stop.e, at.n - stop.n)
    for (const at of places.sort((a, b) => awayOf(a) - awayOf(b))) {
      if (!wooded(at)) continue
      const away = awayOf(at)
      const [east, south] = [(at.e - stop.e) / away, (at.n - stop.n) / away]
      // Hidden by those nearer to them: one already on the same line of sight, whose crown is some ten metres wide.
      const hidden = trees.some(({ at: other }) => {
        const [e, n] = [other.e - stop.e, other.n - stop.n]
        return e * east + n * south < away && e * east + n * south > 0 && Math.abs(e * south - n * east) < 3
      })
      const tooNear = trees.some(({ at: other }) => Math.hypot(other.e - at.e, other.n - at.n) < 6.5)
      if (tooNear || hidden) continue
      const heightM = round(17 + random() * 7, 1)
      const model = CashLandrumCase.conifer(random())
      const widthM = round(heightM * model.spread * (0.9 + random() * 0.25), 1)
      trees.push({ at, tree: { id: `pine-s-${trees.length + 1}`, kind: "tree", ...this.local(at), headingDeg: Math.floor(random() * 360), sizeM: { widthM, lengthM: widthM, heightM }, model: { id: model.id } } })
    }
    return trees.map(({ tree }) => tree)
  }

  /**
   * The helicopters: from 5 km off, they close in from all sides while it leaves, reach their places round it and go with it. How they flew is ASSUMED;
   * that they surrounded it, on both sides, and were of one and of two rotors, is told.
   */
  private helicopters() {
    const random = CashLandrumCase.random(23)
    const count = this.witness.helicopters
    const colby = this.witness.key === "colby"
    return Array.from({ length: count }, (_, i) => {
      const bearing = i * 360 / count + random() * 10
      // The child: all round it, 200 or 300 feet to 100 yards off, "one or two" far above, none below; all with two rotors.
      const [ringM, upM] = colby ? [70 + random() * 45, i % 11 === 5 ? 130 : 62 + random() * 25] : [130 + random() * 190, 20 + random() * 130]
      const tandem = colby || i % 5 !== 4
      // He says that they were with it from the first instant to the last; the two women speak of them once it leaves.
      const way = colby ? Phenomenon.WAY.map(({ s }) => {
        const middle = Phenomenon.at(s)
        return { s, up: Math.max(middle.up, 40) + upM - 60, ...Phenomenon.off(middle, bearing + s * 0.4, ringM) }
      }) : ([[0, 5400], [96, 1250], [120, 0], [135, 0], [150, 0]] as const).map(([s, outM]) => {
        const middle = Phenomenon.at(Math.max(s, 96))
        return { s, up: (s < 120 ? 190 : middle.up) + upM - 60, ...Phenomenon.off(middle, bearing, ringM + outM) }
      })
      const track = way.map((point, k) => {
        const [from, to] = k < way.length - 1 ? [point, way[k + 1]!] : [way[k - 1]!, point]
        return { t: point.s * 1000, ...this.local(point), altitudeM: round(point.up, 1), headingDeg: round((Math.atan2(to.e - from.e, to.n - from.n) / DEG + 360) % 360, 1) }
      })
      return {
        id: `helicopter-${i + 1}`, kind: "aircraft",
        title: tandem ? { en: `Helicopter with two rotors (${i + 1})`, fr: `Hélicoptère à deux rotors (${i + 1})`, es: `Helicóptero de dos rotores (${i + 1})`, it: `Elicottero a due rotori (${i + 1})` }
          : { en: `Helicopter with one rotor (${i + 1})`, fr: `Hélicoptère à un rotor (${i + 1})`, es: `Helicóptero de un rotor (${i + 1})`, it: `Elicottero a un rotore (${i + 1})` },
        note: tandem ? { en: "Its type is not established: drawn at the size of a CH-47. Its path is assumed.", fr: "Son type n'est pas établi : dessiné à la taille d'un CH-47. Son trajet est supposé.", es: "Su tipo no está establecido: dibujado con el tamaño de un CH-47. Su trayecto es supuesto.", it: "Il suo tipo non è stabilito: disegnato alle dimensioni di un CH-47. Il suo percorso è supposto." }
          : { en: "Its type is not known: drawn as a Bell UH-1, the most common of the American forces' then. Its path is assumed.", fr: "Son type n'est pas connu : dessiné comme un Bell UH-1, le plus répandu dans les forces américaines de l'époque. Son trajet est supposé.", es: "Su tipo no se conoce: dibujado como un Bell UH-1, el más común en las fuerzas estadounidenses de entonces. Su trayecto es supuesto.", it: "Il suo tipo non è noto: disegnato come un Bell UH-1, il più diffuso nelle forze americane di allora. Il suo percorso è supposto." },
        eastM: track[0]!.eastM, northM: track[0]!.northM, headingDeg: track[0]!.headingDeg,
        sizeM: tandem ? { widthM: 18.3, lengthM: 30.2, heightM: 6.27 } : { widthM: 13.41, lengthM: 15.77, heightM: 4.01 },
        model: { id: tandem ? "artjomka81-ch47-chinook" : "duanesmind-bell-huey" },
        aircraftSound: tandem ? "helicopter-heavy" : "helicopter-light", track
      }
    })
  }

  /** Where the witness sits, and when. */
  private seats() {
    const { seat: { side }, outS, inS } = this.witness
    const seat = { side, facing: "front" }
    if (this.witness.key !== "colby") return [{ t: 0, ...seat }, { t: outS * 1000 }, { t: inS * 1000, ...seat }]
    return POSTURES.map(([s, posture]) => ({ t: s * 1000, ...seat, eyeOffsetM: CHILD[posture] }))
  }

  /**
   * Those in the car, on their seats: the two women while they are in it, and the child, behind the front seats, then on the floor in front, between
   * them. Their figures are set by their eyes, which are where each one's own recording has them.
   */
  private aboard() {
    const women = [BETTY, VICKIE].map(({ key, title, seat, outS, inS }) => ({
      id: `${key}-seated`, kind: "observer", title, sighting: key, ...this.local(Car.beside(0, seat.rightM, seat.aheadM)),
      aboard: { id: "car", acrossM: seat.rightM, forwardM: round(seat.aheadM - FIGURES[key]!.eyeAheadM, 3), heightM: round(1.14 - FIGURES[key]!.eyeM, 3) },
      sizeM: { heightM: FIGURES[key]!.seatedM }, model: { id: FIGURES[key]!.seated }, modelParameters: { costumeColor: FIGURES[key]!.costumeColor },
      // Her own body stays with her eye, which leaves the seat at once; the others see her there until she is through the door.
      insideKeyframes: [0.9].map(s => key === this.witness.key ? 0 : s).flatMap(s => [{ t: 0, inside: true }, { t: (outS + s) * 1000, inside: false }, { t: (inS - s) * 1000, inside: true }])
    }))
    const [down, up] = [25000, 108000]
    const child = ([
      ["colby-behind", { acrossM: 0, forwardM: -0.62, heightM: 0.5 }, [{ t: 0, inside: true }, { t: down, inside: false }, { t: up, inside: true }]],
      ["colby-floor", { acrossM: 0.09, forwardM: 0.2, heightM: 0.31 }, [{ t: 0, inside: false }, { t: down, inside: true }, { t: up, inside: false }]]
    ] as const).map(([id, at, insideKeyframes]) => ({
      id, kind: "observer", title: COLBY.title, sighting: "colby", ...this.local(Car.beside(0, at.acrossM, at.forwardM)), aboard: { id: "car", ...at },
      sizeM: { heightM: 0.688 }, model: { id: "makehuman-seated-boy-heels" }, modelParameters: { costumeColor: "#46536b" }, insideKeyframes
    }))
    return [...women, ...child].filter(({ id }) => !id.startsWith("colby") || this.witness.key !== "colby")
  }

  /** The two women, seen by the others once they are out of the car: each where her own account has her. */
  private others() {
    return [BETTY, VICKIE].filter(({ key }) => key !== this.witness.key).map(({ key, title, seat, outS, inS, walk }) => ({
      id: key, kind: "observer", title, sighting: key, ...this.local(Car.beside(0, seat.rightM, seat.aheadM)), headingDeg: 180,
      sizeM: { heightM: FIGURES[key]!.heightM }, model: { id: FIGURES[key]!.standing }, modelParameters: { costumeColor: FIGURES[key]!.costumeColor },
      insideKeyframes: [{ t: 0, inside: true }, { t: (outS + 0.9) * 1000, inside: false }, { t: (inS - 0.9) * 1000, inside: true }],
      track: walk.map(stand => ({ t: stand.s * 1000, ...this.local(stand.at), headingDeg: stand.headingDeg }))
    }))
  }

  private decor() {
    const car = {
      id: "car", kind: "vehicle",
      title: { en: "Betty Cash's Oldsmobile Cutlass Supreme", fr: "L'Oldsmobile Cutlass Supreme de Betty Cash", es: "El Oldsmobile Cutlass Supreme de Betty Cash", it: "La Oldsmobile Cutlass Supreme di Betty Cash" },
      note: { en: "A 1981 Buick Regal, built on the same platform, stands in for her 1980 Cutlass Supreme.", fr: "Une Buick Regal de 1981, construite sur la même plate-forme, tient lieu de sa Cutlass Supreme de 1980.", es: "Un Buick Regal de 1981, construido sobre la misma plataforma, ocupa el lugar de su Cutlass Supreme de 1980.", it: "Una Buick Regal del 1981, costruita sulla stessa piattaforma, fa le veci della sua Cutlass Supreme del 1980." },
      ...this.local(Car.middle(0)), headingDeg: 181, lit: true, headlights: "dipped",
      sizeM: { widthM: 2.126, lengthM: 5.107, heightM: 1.385 }, model: { id: "hasslehaas-buick-regal-1981" }, modelParameters: { paintColor: "#1c2a44" },
      windows: { front: 12, behind: 12, "front-left": 12, "front-right": 12, "behind-left": 12, "behind-right": 12 },
      engine: { kind: "car", keyframes: [{ t: 0, running: true }, { t: 19500, running: false }, { t: 104000, running: true }] },
      track: CAR.map(([s]) => ({ t: s * 1000, ...this.local(Car.middle(s)), altitudeM: 0, headingDeg: 181 })),
      observerFacing: "front",
      observerKeyframes: this.seats(),
      doorKeyframes: DOORS
    }
    const sign = {
      id: "speed-limit", kind: "roadsign", title: { en: "Speed limit 45 mph", fr: "Limitation à 45 mph (72 km/h)", es: "Límite de 45 mph (72 km/h)", it: "Limite di 45 mph (72 km/h)" },
      note: { en: "On the investigators' photograph of the site. Its place along the road is assumed.", fr: "Sur la photographie du lieu prise par les enquêteurs. Sa place le long de la route est supposée.", es: "En la fotografía del lugar tomada por los investigadores. Su posición en la carretera es supuesta.", it: "Nella fotografia del luogo scattata dagli inquirenti. La sua posizione lungo la strada è supposta." },
      ...this.local({ e: Road.middle(-300) - 6, n: -300 }), headingDeg: 0, sign: { face: "other", code: "US:R2-1[45]" }
    }
    return [car, sign, ...this.others(), ...this.aboard(), ...this.trees(), ...this.helicopters()]
  }

  private soundTrack() {
    const roar = { kind: "rumble", volume: 0.9, pitchHz: 110 }
    const beep = { kind: "whistle", volume: 0.4, pitchHz: 2200 }
    return { keyframes: [
      { t: 0, sound: { kind: "none", volume: 0, pitchHz: 110 } }, { t: 12000, sound: { ...roar, volume: 0.5 } }, { t: 17000, sound: roar },
      ...BURSTS.slice(1).flatMap(([from, to], i) => [{ t: BURSTS[i]![1] * 1000, sound: beep }, { t: from * 1000, sound: roar }, ...(i === 3 ? [{ t: 100000, sound: { ...beep, volume: 0.9 } }, { t: to * 1000, sound: { ...beep, volume: 0.3 } }] : [])]),
      { t: 122000, sound: { kind: "none", volume: 0, pitchHz: 2200 } }
    ] }
  }

  json(): Record<string, unknown> {
    const { key, id, title, outS, inS } = this.witness
    const betty = key === "betty"
    const colby = key === "colby"
    const cloud = "ERA5 at 21:00: 93 % of cloud, none of it low, no rain. J. Schuessler has drizzle earlier in the evening and about 40 °F"
    const nuage = "ERA5 à 21 h : 93 % de nuages, aucun bas, pas de pluie. J. Schuessler parle de bruine plus tôt dans la soirée et d'environ 4 °C"
    return {
      version: 5, id: `1980-12-29-${id}`,
      time: said("1980-12-29T21:05:00", "stated", "\"around 9-9:15 PM\": the middle is not said, five past is taken", "« vers 21 h à 21 h 15 » : 21 h 05 est retenu", HENDRY),
      utcOffsetHours: -6, timeZone: "America/Chicago",
      durationSeconds: said(DURATION_S, "assumed", "told in 150 s: the pace of the scenes and the number of flames are supposed", "raconté en 150 s : le rythme des scènes et le nombre de flammes sont supposés"),
      durationText: colby ? said("PT15M/PT20M", "stated", "\"about 15 to 20 minutes\"", "« environ 15 à 20 minutes »", BERGSTROM) : said("PT10M/PT17M", "stated", "10 to 17 minutes in all, of which 5 to 10 watching it leave", "de 10 à 17 minutes en tout, dont 5 à 10 à le regarder partir", HENDRY),
      place: said({ name: "Cash-Landrum", locations: [Road.place(Road.lane(STOP_N))] }, "derived",
        "on the road from New Caney to Huffman, Texas (FM 1485), closer to New Caney (Hendry); near Inland Road, where the investigators searched with Vickie Landrum on 28 February 1981. The exact spot was never fixed",
        "sur la route de New Caney à Huffman, au Texas (FM 1485), plus près de New Caney (Hendry) ; près d'Inland Road, où les enquêteurs ont cherché avec Vickie Landrum le 28 février 1981. L'endroit exact n'a jamais été fixé", HENDRY),
      observer: { id, title },
      description: colby ? {
        en: "Colby Landrum, 7, stands behind the front seats, where his grandmother Vickie and Betty Cash, who drives, are. A diamond, a bright yellowish orange that glows more than it burns, comes down over the road, flames out of its bottom, with helicopters all round it. He slides down to the floor, terrified, and peeks out now and then. His grandmother speaks of the return of Christ; Betty gets out. The heat is felt inside the car. He counts 23 helicopters, which stay with it as it goes off towards Lake Houston. Part of this he told in 1981, part 33 years after.",
        fr: "Colby Landrum, 7 ans, se tient debout derrière les sièges avant, où sont sa grand-mère Vickie et Betty Cash, qui conduit. Un losange d'un orangé vif et jaunâtre, qui luit plus qu'il ne brûle, descend au-dessus de la route, des flammes sortant du bas, entouré d'hélicoptères. Il se glisse au plancher, terrifié, et jette un coup d'œil de temps en temps. Sa grand-mère parle du retour du Christ ; Betty sort. La chaleur se sent jusque dans la voiture. Il compte 23 hélicoptères, qui restent avec le phénomène quand il s'éloigne vers le lac Houston. Il en a raconté une partie en 1981, une autre 33 ans après.",
        es: "Colby Landrum, de 7 años, está de pie detrás de los asientos delanteros, donde van su abuela Vickie y Betty Cash, que conduce. Un rombo de un naranja vivo y amarillento, que brilla más que arde, baja sobre la carretera, con llamas saliendo de abajo y helicópteros alrededor. Se desliza al suelo, aterrorizado, y se asoma de vez en cuando. Su abuela habla del regreso de Cristo; Betty sale. El calor se siente dentro del coche. Cuenta 23 helicópteros, que siguen con el fenómeno cuando se aleja hacia el lago Houston. Una parte la contó en 1981, otra 33 años después.",
        it: "Colby Landrum, 7 anni, sta in piedi dietro i sedili anteriori, dove sono la nonna Vickie e Betty Cash, che guida. Un rombo di un arancione vivo e giallastro, che riluce più che bruciare, scende sopra la strada, con fiamme dal basso ed elicotteri tutto intorno. Scivola sul pavimento, terrorizzato, e sbircia di tanto in tanto. La nonna parla del ritorno di Cristo; Betty scende. Il calore si sente anche in auto. Conta 23 elicotteri, che restano con il fenomeno mentre va verso il lago Houston. Una parte l'ha raccontata nel 1981, un'altra 33 anni dopo."
      } : betty ? {
        en: "Betty Cash drives home to Dayton with Vickie Landrum and her grandson Colby, 7. The whole sky is bright ahead, somewhat to the right. A form higher than it is wide, blinding, hangs over the road at treetop height and throws flames down towards it. She stops some 130 feet away. She gets out and walks a few paces ahead: the heat is strong, there is a roar and a beeping. When it leaves she comes back, and takes hold of the door handle, too hot to touch, through her leather jacket. The car starts again. Helicopters, 23 by her count, are all round the phenomenon and go away with it.",
        fr: "Betty Cash rentre à Dayton avec Vickie Landrum et son petit-fils Colby, 7 ans. Tout le ciel est clair devant eux, un peu à droite. Une forme plus haute que large, aveuglante, est suspendue au-dessus de la route à la hauteur des cimes et lance des flammes vers le bas. Elle s'arrête à une quarantaine de mètres. Elle sort et fait quelques pas : la chaleur est forte, elle entend un rugissement et un bip. Quand le phénomène s'en va, elle revient et prend la poignée de la portière, trop chaude pour être touchée, à travers son blouson de cuir. La voiture redémarre. Des hélicoptères, elle en compte 23, entourent le phénomène et s'éloignent avec lui.",
        es: "Betty Cash vuelve a Dayton con Vickie Landrum y su nieto Colby, de 7 años. Todo el cielo está claro delante, algo a la derecha. Una forma más alta que ancha, cegadora, está suspendida sobre la carretera a la altura de las copas y lanza llamas hacia abajo. Se detiene a unos cuarenta metros. Sale y da unos pasos: el calor es fuerte, oye un rugido y un pitido. Cuando el fenómeno se va, vuelve y agarra la manilla de la puerta, demasiado caliente, con su chaqueta de cuero. El coche arranca de nuevo. Unos helicópteros, cuenta 23, rodean el fenómeno y se alejan con él.",
        it: "Betty Cash torna a Dayton con Vickie Landrum e il nipote Colby, 7 anni. Tutto il cielo è chiaro davanti a loro, un po' a destra. Una forma più alta che larga, accecante, è sospesa sopra la strada all'altezza delle cime e lancia fiamme verso il basso. Si ferma a una quarantina di metri. Esce e fa qualche passo: il calore è forte, sente un rombo e un bip. Quando il fenomeno se ne va, torna e afferra la maniglia della portiera, troppo calda, con il giubbotto di pelle. L'auto riparte. Degli elicotteri, ne conta 23, circondano il fenomeno e si allontanano con esso."
      } : {
        en: "Vickie Landrum sits beside Betty Cash, her grandson Colby against her. A blinding form, oblong, its bottom pointed, hangs over the road and throws flames down. She stands behind the open right-hand door for two or three minutes, one hand on the roof, then gets back in because the child is screaming. She thinks the world is ending. The heat is strong. It rises and goes off to the right; at least ten to twelve helicopters go with it.",
        fr: "Vickie Landrum est assise à côté de Betty Cash, son petit-fils Colby contre elle. Une forme aveuglante, oblongue, au bas pointu, est suspendue au-dessus de la route et lance des flammes vers le bas. Elle se tient deux ou trois minutes derrière la portière droite ouverte, une main sur le toit, puis remonte parce que l'enfant hurle. Elle croit à la fin du monde. La chaleur est forte. Le phénomène monte et part vers la droite ; au moins dix à douze hélicoptères l'accompagnent.",
        es: "Vickie Landrum va sentada junto a Betty Cash, con su nieto Colby pegado a ella. Una forma cegadora, oblonga, con la parte inferior en punta, está suspendida sobre la carretera y lanza llamas hacia abajo. Permanece dos o tres minutos tras la puerta derecha abierta, con una mano en el techo, y vuelve a entrar porque el niño grita. Cree que es el fin del mundo. El calor es fuerte. El fenómeno sube y se va hacia la derecha; al menos diez o doce helicópteros lo acompañan.",
        it: "Vickie Landrum siede accanto a Betty Cash, con il nipote Colby stretto a lei. Una forma accecante, oblunga, con il fondo appuntito, è sospesa sopra la strada e lancia fiamme verso il basso. Resta due o tre minuti dietro la portiera destra aperta, una mano sul tetto, poi risale perché il bambino urla. Crede che sia la fine del mondo. Il calore è forte. Il fenomeno sale e se ne va verso destra; almeno dieci o dodici elicotteri lo accompagnano."
      },
      tags: ["close encounter", "aircraft", "electromagnetic effect", "trace"],
      sources: [
        { title: "A preliminary report on the Cash/Landrum New Caney CEII case", url: HENDRY.url, authors: ["Allan Hendry"], publication: { publisher: "CUFOS", time: "1981-04" } },
        ...(colby ? [{ title: "Rare Live Interview with Colby Landrum, Cash-Landrum UFO Incident", url: PODCAST("").url, authors: ["Martin Willis", "Chris Lambright", "Curt Collins"], publication: { publisher: "Podcast UFO", time: "2013" } },
          { title: "The 4th Witness: Betty Cash's Car", url: "https://www.blueblurrylines.com/2014/03/the-4th-witness-betty-cashs-car.html", authors: ["Curt Collins"], publication: { publisher: "Blue Blurry Lines", time: "2014-03" } }] : []),
        { title: "Bergstrom AFB Interview of Betty Cash, Vickie & Colby Landrum", url: BERGSTROM.url, publication: { publisher: "CUFON", time: "1981-08-17" } }
      ],
      instrument: "eye", summaryTime: betty ? 58 : colby ? 50 : 56,
      weatherSource: { id: "era5", name: "ERA5 (Open-Meteo)", url: "https://archive-api.open-meteo.com/v1/archive?latitude=30.092&longitude=-95.111&start_date=1980-12-30&end_date=1980-12-30&hourly=cloud_cover%2Ccloud_cover_low%2Ccloud_cover_mid%2Ccloud_cover_high%2Cprecipitation%2Cwind_speed_10m%2Cwind_direction_10m%2Ctemperature_2m%2Crelative_humidity_2m&timezone=UTC" },
      weatherTrack: { keyframes: [{ t: 0, weather: {
        cloudCover: said(0.93, "established", cloud, nuage), lowerCloudCover: 0.9, highCloudCover: 0.86, cloudDarkness: 0.3, cloudBaseM: 3000, relativeHumidity: 0.69, temperatureC: 12.7,
        precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: 160, windSpeed: 4.5, storm: false
      } }] },
      account: { observerAgeYears: betty ? 51 : colby ? 7 : 57, physicalTraces: [] },
      observerTrack: this.observerTrack(), timeline: this.timeline(), soundTrack: this.soundTrack(),
      milestones: [
        { t: 0, label: "A", note: colby ? { en: "A bright phenomenon above the pines, with helicopters round it. He said in 2013 that it came from the left of the road; Betty Cash saw it ahead, somewhat to the right.", fr: "Un phénomène brillant au-dessus des pins, entouré d'hélicoptères. Il a dit en 2013 qu'il venait de la gauche de la route ; Betty Cash l'a vu devant, un peu à droite.", es: "Un fenómeno brillante sobre los pinos, con helicópteros alrededor. Dijo en 2013 que venía de la izquierda de la carretera; Betty Cash lo vio delante, algo a la derecha.", it: "Un fenomeno brillante sopra i pini, con elicotteri intorno. Nel 2013 ha detto che veniva dalla sinistra della strada; Betty Cash lo vide davanti, un po' a destra." } : { en: "The whole sky is bright ahead, somewhat to the right.", fr: "Tout le ciel est clair devant eux, un peu à droite.", es: "Todo el cielo está claro delante, algo a la derecha.", it: "Tutto il cielo è chiaro davanti a loro, un po' a destra." } },
        { t: 19000, label: "B", note: { en: "The car stops some 130 feet away. The engine dies, she tells A. Hendry; she had told others that she stopped it.", fr: "La voiture s'arrête à une quarantaine de mètres. Le moteur cale, dit Betty Cash à A. Hendry ; elle avait dit à d'autres l'avoir arrêtée.", es: "El coche se detiene a unos cuarenta metros. El motor se cala, dice Betty Cash a A. Hendry; a otros les había dicho que lo detuvo ella.", it: "L'auto si ferma a una quarantina di metri. Il motore si spegne, dice Betty Cash ad A. Hendry; ad altri aveva detto di averla fermata lei." } },
        ...(colby ? [
          { t: 25000, label: "C", note: { en: "Terrified, he slides down to the floor. He peeks out now and then.", fr: "Terrifié, il se glisse au plancher. Il jette un coup d'œil de temps en temps.", es: "Aterrorizado, se desliza al suelo. Se asoma de vez en cuando.", it: "Terrorizzato, scivola sul pavimento. Sbircia di tanto in tanto." } },
          { t: 58000, label: "D", note: { en: "His grandmother, who had got out, sits back beside him: he was screaming, she says. He tells of her as having stayed inside.", fr: "Sa grand-mère, qui était sortie, se rassied près de lui : il hurlait, dit-elle. Lui la raconte restée à l'intérieur.", es: "Su abuela, que había salido, vuelve a sentarse a su lado: él gritaba, dice ella. Él cuenta que se quedó dentro.", it: "La nonna, che era scesa, si risiede accanto a lui: urlava, dice lei. Lui racconta che era rimasta dentro." } }
        ] : [
        { t: outS * 1000, label: "C", note: betty ? { en: "She gets out and walks a few paces ahead. She stays there 5 to 7 minutes.", fr: "Elle sort et fait quelques pas vers l'avant. Elle y reste de 5 à 7 minutes.", es: "Sale y da unos pasos hacia delante. Se queda allí de 5 a 7 minutos.", it: "Esce e fa qualche passo in avanti. Vi resta da 5 a 7 minuti." }
          : { en: "She stands behind the open right-hand door, one hand on the roof.", fr: "Elle se tient derrière la portière droite ouverte, une main sur le toit.", es: "Se queda tras la puerta derecha abierta, con una mano en el techo.", it: "Sta dietro la portiera destra aperta, una mano sul tetto." } },
        { t: inS * 1000, label: "D", note: betty ? { en: "She gets back in: the door handle is too hot, she takes hold of it through her leather jacket.", fr: "Elle remonte : la poignée est trop chaude, elle la prend à travers son blouson de cuir.", es: "Vuelve a entrar: la manilla está demasiado caliente, la agarra con su chaqueta de cuero.", it: "Risale: la maniglia è troppo calda, la afferra con il giubbotto di pelle." }
          : { en: "She gets back in, 2 or 3 minutes later: the child is screaming.", fr: "Elle remonte, 2 ou 3 minutes plus tard : l'enfant hurle.", es: "Vuelve a entrar, 2 o 3 minutos después: el niño grita.", it: "Risale, 2 o 3 minuti dopo: il bambino urla." } },
        ]),
        { t: 104000, label: "E", note: { en: "It has begun to leave. The car starts again.", fr: "Le phénomène a commencé à s'éloigner. La voiture redémarre.", es: "El fenómeno ha empezado a alejarse. El coche arranca de nuevo.", it: "Il fenomeno ha cominciato ad allontanarsi. L'auto riparte." } },
        { t: 133000, label: "F", note: colby ? { en: "Up again, he watches it go with the helicopters: he counts 23.", fr: "Relevé, il regarde le phénomène partir avec les hélicoptères : il en compte 23.", es: "De nuevo en pie, lo ve alejarse con los helicópteros: cuenta 23.", it: "Di nuovo in piedi, lo guarda andarsene con gli elicotteri: ne conta 23." }
          : { en: `Further down the road, they watch it go with the helicopters: ${betty ? "she counts 23" : "at least 10 to 12, she says"}.`, fr: `Plus loin sur la route, elles le regardent partir avec les hélicoptères : ${betty ? "elle en compte 23" : "au moins 10 à 12, dit-elle"}.`, es: `Más adelante en la carretera, lo ven alejarse con los helicópteros: ${betty ? "ella cuenta 23" : "al menos 10 o 12, dice"}.`, it: `Più avanti sulla strada, lo guardano andarsene con gli elicotteri: ${betty ? "lei ne conta 23" : "almeno 10 o 12, dice"}.` } }
      ],
      decor: this.decor(),
      witnessReading: {
        title: { en: "A luminous craft that hangs over the road on its flame, then leaves among helicopters", fr: "Un engin lumineux suspendu au-dessus de la route sur sa flamme, qui repart parmi des hélicoptères", es: "Una nave luminosa suspendida sobre la carretera sobre su llama, que se va entre helicópteros", it: "Un velivolo luminoso sospeso sopra la strada sulla sua fiamma, che riparte tra elicotteri" },
        bodies: [this.body()]
      }
    }
  }

  static write(): void {
    for (const witness of [BETTY, VICKIE, COLBY]) {
      const file = path.join(OUT, `observer-cash-landrum-${witness.key}.json`)
      const kept = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
      const json = new CashLandrumCase(witness).json()
      writeFileSync(file, JSON.stringify({ ...json, ...(kept.image ? { image: kept.image } : {}), ...(kept.snapshots ? { snapshots: kept.snapshots } : {}) }, null, 1) + "\n")
    }
    for (const interview of INTERVIEWS) writeFileSync(path.join(OUT, `${interview.held.id}.json`), JSON.stringify(interview.json(), null, 1) + "\n")
    writeFileSync(path.join(OUT, "case-cash-landrum.json"), JSON.stringify({
      id: "CashLandrum", title: "Cash-Landrum", time: "1980-12-29 21:05",
      summary: {
        en: "Night of 29 December 1980, a road through the pines between New Caney and Huffman, Texas. Two women and a child stop before a blinding form that throws flames down onto the road, then leaves surrounded by helicopters. In the hours that follow they fall ill. No armed service acknowledged the helicopters. The cause of their illness, and what they saw, are disputed to this day.",
        fr: "Nuit du 29 décembre 1980, une route à travers les pins entre New Caney et Huffman, au Texas. Deux femmes et un enfant s'arrêtent devant une forme aveuglante qui lance des flammes vers la route, puis repart entourée d'hélicoptères. Dans les heures qui suivent, ils tombent malades. Aucune armée n'a reconnu les hélicoptères. La cause de leur maladie, et ce qu'ils ont vu, sont encore discutés.",
        es: "Noche del 29 de diciembre de 1980, una carretera entre pinos de New Caney a Huffman, Texas. Dos mujeres y un niño se detienen ante una forma cegadora que lanza llamas hacia la carretera y luego se va rodeada de helicópteros. En las horas siguientes enferman. Ningún ejército reconoció los helicópteros. La causa de su enfermedad, y lo que vieron, siguen discutiéndose.",
        it: "Notte del 29 dicembre 1980, una strada tra i pini da New Caney a Huffman, Texas. Due donne e un bambino si fermano davanti a una forma accecante che lancia fiamme verso la strada, poi riparte circondata da elicotteri. Nelle ore seguenti si ammalano. Nessuna forza armata ha riconosciuto gli elicotteri. La causa della loro malattia, e ciò che videro, sono tuttora discussi."
      },
      events: [...[BETTY, VICKIE, COLBY].map(({ key, title }) => ({ type: "event", eventType: "sighting", id: key, time: "1980-12-29 21:05", title, url: `observer-cash-landrum-${key}.json` })), ...INTERVIEWS.map(interview => interview.event())]
    }, null, 2) + "\n")
  }
}

CashLandrumCase.write()
