/**
 * Builds the Rendlesham Forest case (Suffolk, 26 and 28 December 1980): the three airmen who walked into the forest on the first night, each as he
 * wrote it in the days that followed, and Lieutenant Colonel Halt two nights later, as his tape recorder has it.
 *
 * Sources:
 * - The statements of J. Penniston, J. Burroughs and E. Cabansag, with their drawings (January 1981; found by J. Easton in 1997; scans: I. Ridpath).
 * - The tape of C. Halt, 28 December 1980, and his memorandum of 13 January 1981.
 * - I. Ridpath: the airmen's route, the plots of the forest and the age of their trees, the lighthouse of Orfordness (Trinity House's figures for 1980:
 *   a white flash every 5 s, 5 million candelas), the photographs of November 1983.
 * - The map of the RR0 case file (the gate, the farmhouse, the marks, Halt's route). ERA5 for the weather. AWS Terrain Tiles for the ground.
 *
 * LEFT OUT, because first told years later: that Penniston walked round a landed craft and touched it, its symbols, the notebook, the missing time, the
 * light that explodes, the beams on the weapons store, the object that stops a few metres from Halt. His statement says 50 m, the closest he came.
 * CONTRADICTIONS, told and not settled here: the date (27 and 29 December in the memorandum, 26 and 28 by the statements, the police log and the
 * call to Eastern Radar); a glow "above the trees" and lights on the ground; Halt's "directly south" for what he later puts over the base.
 * DERIVED: every direction, from the places and the ground. ASSUMED: the pace; the sizes, but for the memorandum's 2 to 3 m; the luminances; each tree.
 *
 * Writes public/demo-data/observer-rendlesham-*.json, interpretation-rendlesham-*.json and case-rendlesham.json, keeping the snapshots and
 * the image they have. Run with: node --import tsx scripts/data/cases/rendlesham-1980/build_rendlesham.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { RotatingBeam, type RotatingPattern } from "../../../../src/engine/model/RotatingBeam.js"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(HERE, "..", "..", "..", "..", "public", "demo-data")
const DEG = Math.PI / 180

type Text = { en: string, fr: string, es: string, it: string }
type Why = { en: string, fr: string }
interface ValueSource { document: Why, url: string }
const round = (value: number, digits = 2) => Number(value.toFixed(digits))
const said = (value: unknown, basis: string, en: string, fr: string, source?: ValueSource) => ({ value, basis, rationale: { en, fr }, ...(source ? { source } : {}) })

const RIDPATH = "http://www.ianridpath.com/ufo/"
const DOSSIER = "https://rr0.org/science/crypto/ufo/enquete/dossier/Bentwaters/"
const STATEMENT = (name: string): ValueSource => ({ document: { en: `Statement of ${name}, January 1981 (scan: I. Ridpath)`, fr: `Déposition de ${name}, janvier 1981 (numérisation : I. Ridpath)` }, url: `${RIDPATH}rendlesham2c.html` })
const TAPE: ValueSource = { document: { en: "C. Halt's tape, 28 December 1980 (transcript)", fr: "Bande de C. Halt, 28 décembre 1980 (transcription)" }, url: "https://rr0.org/time/1/9/8/0/12/27/Halt_Transcript/" }
const MEMO: ValueSource = { document: { en: "C. Halt, Unexplained Lights, memorandum of 13 January 1981", fr: "C. Halt, Unexplained Lights, mémo du 13 janvier 1981" }, url: "https://rr0.org/time/1/9/8/3/01/13/Halt_Memo/" }
const ROUTE: ValueSource = { document: { en: "I. Ridpath, The route into the forest", fr: "I. Ridpath, The route into the forest" }, url: `${RIDPATH}rendlesham2d.html` }
const TRINITY: ValueSource = { document: { en: "Trinity House, figures of the Orfordness lighthouse, December 1980 (I. Ridpath)", fr: "Trinity House, caractéristiques du phare d'Orfordness, décembre 1980 (I. Ridpath)" }, url: `${RIDPATH}lighthouse.html` }
const MAP: ValueSource = { document: { en: "Map of the RR0 case file", fr: "Carte du dossier RR0" }, url: DOSSIER }

/** East and north of the East Gate of RAF Woodbridge, metres. */
interface Point { e: number, n: number }

class Site {
  static readonly GATE = { lat: 52.090096, lng: 1.427525 }
  private static readonly M_PER_DEG = 111320
  private static readonly RELIEF = JSON.parse(readFileSync(path.join(HERE, "relief.json"), "utf8")) as { stepM: number, fromE: number, fromN: number, rows: number[][] }

  static point(lat: number, lng: number): Point {
    return { e: (lng - Site.GATE.lng) * Site.M_PER_DEG * Math.cos(Site.GATE.lat * DEG), n: (lat - Site.GATE.lat) * Site.M_PER_DEG }
  }

  static place({ e, n }: Point): { lat: number, lng: number } {
    return { lat: round(Site.GATE.lat + n / Site.M_PER_DEG, 7), lng: round(Site.GATE.lng + e / (Site.M_PER_DEG * Math.cos(Site.GATE.lat * DEG)), 7) }
  }

  /** The height of the ground, metres above the sea; the lighthouse's own beyond the grid. */
  static ground({ e, n }: Point): number {
    const { stepM, fromE, fromN, rows } = Site.RELIEF
    const [x, y] = [(e - fromE) / stepM, (n - fromN) / stepM]
    const [c, r] = [Math.floor(x), Math.floor(y)]
    if (r < 0 || c < 0 || r + 1 >= rows.length || c + 1 >= rows[0]!.length) return LIGHTHOUSE.groundM
    const [fx, fy] = [x - c, y - r]
    return (rows[r]![c]! * (1 - fx) + rows[r]![c + 1]! * fx) * (1 - fy) + (rows[r + 1]![c]! * (1 - fx) + rows[r + 1]![c + 1]! * fx) * fy
  }

  static off(from: Point, bearingDeg: number, m: number): Point {
    return { e: from.e + Math.sin(bearingDeg * DEG) * m, n: from.n + Math.cos(bearingDeg * DEG) * m }
  }

  static bearing(from: Point, to: Point): number {
    return (Math.atan2(to.e - from.e, to.n - from.n) / DEG + 360) % 360
  }

  /** Straight from the end of the logging road to the marks, and on to the edge of the field: Ridpath's reconstruction of their walk. */
  static onRoute(e: number, leftM = 0): Point {
    const [road, marks] = [{ e: 859, n: -80 }, MARKS]
    return { e, n: road.n + (marks.n - road.n) * (e - road.e) / (marks.e - road.e) + leftM }
  }
}

/** Its lamp is 28 m above mean high water (Trinity House): some 25 m above the ground it stands on. */
const LIGHTHOUSE = { ...Site.point(52.083858, 1.574242), groundM: 4.7, lampM: 25, heightM: 30 }
/** Where three marks were found the morning after. */
const MARKS = Site.point(52.088551, 1.449358)
const FARM = Site.point(52.088802, 1.454487)
/** The edges of the plots, by Ridpath's annotated aerial view, its scale set by the gate and the marks: young pines, then grown ones, then the field. */
const GROWN_FROM_E = 1120
const FIELD_FROM_E = 1519
/** The end of Halt's walk on the case file's map: the far side of the second field. */
const SECOND_FIELD = Site.point(52.09, 1.46165)
/** Magnetic north was some 5.5 degrees west of true north there in 1980: the lighthouse, 93.5 true, read 99 (Ridpath). */
const DECLINATION_DEG = -5.5
const LIGHT_TRUE_DEG = 110 + DECLINATION_DEG

type Look = { s: number, at: Point, up: number }
type Primitive = "sphere" | "ellipsoid" | "disc" | "cone" | "box"

/** One light of an account: where it is in the world as the account puts it, how large, and when it is lit. */
interface Light {
  id: string
  title: Text
  model: Primitive
  color: string
  widthM: number
  heightM: number
  cdM2: number
  /** Its lowest point over the ground, metres, along its way. */
  way: Look[]
  /** From when to when it shows, s; blinking within. */
  shows: [number, number]
  blink?: { onS: number, offS: number, fromS?: number }
  haloScale?: number
  blur?: number
  brightness?: number
  /** A polygon's points as shares of its box; an oval without. */
  outline?: number[][]
  /** What is said of its first aim and size, instead of bare values. */
  aimWhy?: Why
  sizeWhy: Why
  source: ValueSource
}

interface Stand { s: number, at: Point, eyeM?: number }

interface Account {
  key: string
  id: string
  observer: Text
  time: string
  timeWhy: Why
  timeSource: ValueSource
  durationS: number
  durationText?: unknown
  place: Text
  placeWhy: Why
  description: Text
  walk: Stand[]
  /** Where they look, s by s: at a light, or a direction. */
  gaze: { s: number, to: string | { azimuthDeg: number, altitudeDeg: number } }[]
  fovDeg: number
  lights: Light[]
  reading?: Text
  milestones: { s: number, note: Text }[]
  summaryS: number
  /** When the lights are to be seen without a tree in the way: the moments told of, s. */
  clearAtS: number[]
  night: 1 | 2
  ageYears?: number
  sources: object[]
  others: { id: string, title: Text, walk: Stand[], sighting?: string }[]
  trees: { fromE: number, sideM: number, young?: boolean }
  sound: { t: number, kind: string, volume: number, pitchHz: number }[] | undefined
}

/** Interpolates along a walk or a way. */
class Way {
  static at<T extends { s: number, at: Point }>(way: T[], s: number): { from: T, to: T, f: number, at: Point } {
    const next = way.findIndex(step => step.s >= s)
    if (next <= 0) {
      const only = next === 0 ? way[0]! : way.at(-1)!
      return { from: only, to: only, f: 0, at: only.at }
    }
    const [from, to] = [way[next - 1]!, way[next]!]
    const f = (s - from.s) / (to.s - from.s)
    return { from, to, f, at: { e: from.at.e + (to.at.e - from.at.e) * f, n: from.at.n + (to.at.n - from.at.n) * f } }
  }

  static up(way: Look[], s: number): number {
    const { from, to, f } = Way.at(way, s)
    return from.up + (to.up - from.up) * f
  }
}

/** The trees: the same at each build, so that they stand where they stood. */
class Wood {
  private state = 1980

  private next(): number {
    this.state = (this.state * 1664525 + 1013904223) % 4294967296
    return this.state / 4294967296
  }

  /**
   * The wood they cross: planted in rows, bare trunks under high crowns, as the stand left at its edge in 1983 shows. ASSUMED: each tree's place and
   * size, seven metres apart; only those near the walk are drawn. None within reach of where someone walks or of a light on the ground.
   */
  static of(account: Account, local: (at: Point) => object): object[] {
    const wood = new Wood()
    const kept = [...account.walk, ...account.others.flatMap(other => other.walk)]
    const lights = account.lights.flatMap(light => light.way.filter(step => step.up < 4).map(step => step.at))
    // What they say they saw, they saw: nothing stands between them and the lights at the moments they describe.
    const views = account.clearAtS.flatMap(s => account.lights.filter(light => s >= light.shows[0] && s < light.shows[1])
      .map((light): [Point, Point] => [Way.at(account.walk, s).at, Way.at(light.way, s).at]))
    const clear = (at: Point, m: number) => !kept.some((step, i) => {
      const from = kept[i - 1] ?? step
      return Wood.away(at, from.at, step.at) < m && Math.hypot(step.at.e - from.at.e, step.at.n - from.at.n) < 600
    }) && !views.some(([eye, light]) => Wood.away(at, eye, light) < 1) && !lights.some(light => Math.hypot(light.e - at.e, light.n - at.n) < 3.5)
    const trees: object[] = []
    const { fromE, sideM, young } = account.trees
    const plant = (e0: number, e1: number, stepM: number, small: boolean, sideM: number) => {
      for (let e = e0; e < e1; e += stepM) {
        const middle = Site.onRoute(e).n
        for (let n = middle - sideM; n < middle + sideM; n += stepM) {
          const at = { e: e + (wood.next() - 0.5) * 2.4, n: n + (wood.next() - 0.5) * 2.4 }
          const [heightDraw, turn, kind] = [wood.next(), wood.next(), wood.next()]
          if (!clear(at, small ? 0.9 : 1.6)) continue
          const heightM = round(small ? 1.2 + heightDraw * 0.5 : 16 + heightDraw * 4, 1)
          trees.push({
            id: `${small ? "young-pine" : "pine"}-${trees.length + 1}`, kind: "tree", ...local(at), headingDeg: Math.floor(turn * 360),
            sizeM: { heightM }, model: { id: small ? "dari-tree-pine-edge" : `maksim-batyrev-pine-scots-${"abcd"[Math.floor(kind * 4)]}` }
          })
        }
      }
    }
    if (young) {
      plant(fromE, GROWN_FROM_E - 4, 5, true, sideM)
      // From the young pines the wood is a wall across the view, not the strip they are about to walk: its front rows run on both sides.
      plant(GROWN_FROM_E, GROWN_FROM_E + 14, 7, false, 170)
    }
    plant(young ? GROWN_FROM_E + 14 : Math.max(fromE, GROWN_FROM_E), FIELD_FROM_E, 7, false, sideM)
    return trees
  }

  private static away(at: Point, a: Point, b: Point): number {
    const [dx, dy] = [b.e - a.e, b.n - a.n]
    const f = Math.max(0, Math.min(1, ((at.e - a.e) * dx + (at.n - a.n) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(at.e - a.e - dx * f, at.n - a.n - dy * f)
  }
}

const MEMO_SIZE: Why = {
  en: "the memorandum gives 2 to 3 m across the base and 2 m high; seen from where this account has them. The parts' own sizes are taken from the drawing's proportions",
  fr: "le mémo donne 2 à 3 m à la base et 2 m de haut ; vu d'où ce récit les place. La taille de chaque partie vient des proportions du dessin"
}
const BEACON_SIZE: Why = { en: "a point of light: the size is only what lets it show", fr: "un point lumineux : la taille est seulement ce qui permet de le voir" }

const BEACON = (title: Text, color: string, shows: [number, number], source: ValueSource): Light => ({
  id: "beacon", title, model: "sphere", color, widthM: 28, heightM: 28, cdM2: 20000, way: [{ s: 0, at: LIGHTHOUSE, up: LIGHTHOUSE.lampM - 14 }], shows,
  blink: { onS: 0.3, offS: 4.7 }, haloScale: 1.4, brightness: 0.6, sizeWhy: BEACON_SIZE, source,
  aimWhy: { en: "towards the lighthouse of Orfordness, which they say it turned out to be", fr: "vers le phare d'Orfordness, ce que c'était finalement d'après eux" }
})

const RED: Text = { en: "The red light", fr: "La lumière rouge", es: "La luz roja", it: "La luce rossa" }
const BLUE: Text = { en: "The blue light", fr: "La lumière bleue", es: "La luz azul", it: "La luce blu" }
const WHITE: Text = { en: "The white light", fr: "La lumière blanche", es: "La luz blanca", it: "La luce bianca" }

const PENNISTON_WALK: Stand[] = [{ s: 0, at: Site.onRoute(1262) }, { s: 4, at: Site.onRoute(1266) }, { s: 82, at: Site.onRoute(MARKS.e - 50) }, { s: 110, at: Site.onRoute(MARKS.e - 50) },
  { s: 134, at: Site.onRoute(1510) }, { s: 146, at: Site.onRoute(1512) }, { s: 150, at: Site.onRoute(1509) }, { s: 178, at: Site.onRoute(1446) }]
const BURROUGHS_WALK: Stand[] = [{ s: 0, at: Site.onRoute(1262, 17) }, { s: 4, at: Site.onRoute(1266, 17) }, { s: 74, at: Site.onRoute(1430, 17) }, { s: 76, at: Site.onRoute(1431, 17), eyeM: 0.45 },
  { s: 94, at: Site.onRoute(1431, 17), eyeM: 0.45 }, { s: 97, at: Site.onRoute(1432, 17) }, { s: 126, at: Site.onRoute(1517, 8) }, { s: 131, at: Site.onRoute(1520, 8) },
  { s: 214, at: { e: FARM.e - 62, n: FARM.n - 26 } }, { s: 230, at: { e: FARM.e - 52, n: FARM.n - 28 } }]
const CABANSAG_WALK: Stand[] = [{ s: 0, at: Site.onRoute(1008, -9) }, { s: 20, at: Site.onRoute(1040, -9) }, { s: 50, at: Site.onRoute(1112, -9) }, { s: 150, at: Site.onRoute(1517, -9) }, { s: 156, at: Site.onRoute(1521, -9) },
  { s: 176, at: Site.onRoute(1575, -9) }, { s: 190, at: Site.onRoute(1580, -9) }]

const MOVES_OFF: Point[] = [{ e: MARKS.e, n: MARKS.n }, { e: MARKS.e + 12, n: MARKS.n + 11 }, { e: MARKS.e + 25, n: MARKS.n - 13 }, { e: MARKS.e + 42, n: MARKS.n + 12 }, { e: MARKS.e + 70, n: MARKS.n - 6 }]
/** The way of the lights of the first night: still at the marks, then zigzagging back; the seconds are those of the account. */
const zigzag = (up: number, fromS: number, stepS: number): Look[] => [{ s: 0, at: MARKS, up }, ...MOVES_OFF.map((at, i) => ({ s: fromS + i * stepS, at, up: up + (i ? 0.4 : 0) }))]
const toTheFarm = (up: number): Look[] => [{ s: 0, at: MARKS, up }, { s: 76, at: MARKS, up }, { s: 92, at: { e: 1532, n: -182 }, up: up + 0.4 }, { s: 120, at: { e: FARM.e - 38, n: FARM.n - 20 }, up }]

const NIGHT_1_TIME: Why = {
  en: "the first lights are seen at about 03:00 (Burroughs, Chandler, Buran), and Buran ends the search at 03:43: ten past three, for the walk, is chosen between the two",
  fr: "les premières lumières sont vues vers 3 h (Burroughs, Chandler, Buran), et Buran arrête la recherche à 3 h 43 : 3 h 10, pour la marche, est choisi entre les deux"
}
const PENNISTON_SOURCES = [
  { title: "Rendlesham Forest UFO: the witness statements", url: `${RIDPATH}rendlesham2c.html`, authors: ["Ian Ridpath"], publication: { publisher: "ianridpath.com", time: "2023-01" } },
  { title: "Rendlesham Forest UFO chase: the route into the forest", url: `${RIDPATH}rendlesham2d.html`, authors: ["Ian Ridpath"], publication: { publisher: "ianridpath.com", time: "2021-03" } },
  { title: "L'incident de Rendlesham", url: DOSSIER, publication: { publisher: "RR0" } }
]
const HALT_SOURCES = [
  { title: "Transcription (\"You Can't Tell The People\")", url: TAPE.url, authors: ["Charles I. Halt"], publication: { publisher: "RR0", time: "1980-12-28" } },
  { title: "Unexplained Lights", url: MEMO.url, authors: ["Charles I. Halt"], publication: { publisher: "USAF", time: "1981-01-13" } },
  { title: "What were the other lights seen by Colonel Halt?", url: `${RIDPATH}rendlesham3.html`, authors: ["Ian Ridpath"], publication: { publisher: "ianridpath.com", time: "2023-07" } }
]
const PENNISTON_NAME: Text = { en: "Jim Penniston, security police", fr: "Jim Penniston, police de sécurité", es: "Jim Penniston, policía de seguridad", it: "Jim Penniston, polizia di sicurezza" }
const BURROUGHS_NAME: Text = { en: "John Burroughs, 19, law enforcement patrol", fr: "John Burroughs, 19 ans, patrouille", es: "John Burroughs, 19 años, patrulla", it: "John Burroughs, 19 anni, pattuglia" }
const CABANSAG_NAME: Text = { en: "Edward Cabansag, security police", fr: "Edward Cabansag, police de sécurité", es: "Edward Cabansag, policía de seguridad", it: "Edward Cabansag, polizia di sicurezza" }
const HALT_NAME: Text = { en: "Charles Halt, deputy base commander", fr: "Charles Halt, commandant adjoint de la base", es: "Charles Halt, subcomandante de la base", it: "Charles Halt, vicecomandante della base" }
const FOREST: Text = { en: "Rendlesham Forest", fr: "Forêt de Rendlesham", es: "Bosque de Rendlesham", it: "Foresta di Rendlesham" }

const PENNISTON: Account = {
  key: "penniston", id: "PennistonJames", observer: PENNISTON_NAME, night: 1, time: "1980-12-26T03:10:00~", timeWhy: NIGHT_1_TIME, timeSource: STATEMENT("J. Burroughs"), durationS: 178,
  durationText: said("PT45M", "stated", "\"after a 45 min walk arrived at our vehicle\": the way back alone, or all of it; told here in three minutes", "« après 45 min de marche » jusqu'au véhicule : le retour seul, ou le tout ; raconté ici en trois minutes", STATEMENT("J. Penniston")),
  place: FOREST, placeWhy: { en: "in the grown pines, on the straight line from the end of the logging road to the marks found the next morning, which his own map shows", fr: "dans les pins adultes, sur la ligne droite entre le bout du chemin forestier et les marques trouvées le lendemain, que montre son propre plan" },
  description: {
    en: "Sent to the East Gate, Jim Penniston sees a large yellow glow above the trees, with a red light in its middle, at ground level, going on and off every 5 to 10 seconds, and a blue light, mostly steady. With Burroughs, 15 to 20 metres from him, he walks due east through the wood. The area ahead is lit over some 30 metres. Within 50 metres he takes it for something mechanical: red light above, blue light under it, spreading a metre or two. It is the closest he comes. It moves off zigzagging through the wood, and he loses sight of it. On the way back a blue light streaks by on the left for a few seconds. In later years he told of walking round it and touching it, which his statement does not say.",
    fr: "Envoyé au portail Est, Jim Penniston voit une grande lueur jaune au-dessus des arbres, avec au centre, au niveau du sol, une lumière rouge qui s'allume et s'éteint toutes les 5 à 10 secondes, et une lumière bleue, stable la plupart du temps. Avec Burroughs, à 15 ou 20 mètres de lui, il marche plein est à travers le bois. Devant eux, une zone d'une trentaine de mètres est éclairée. À moins de 50 mètres, il y voit quelque chose de mécanique : lumière rouge au-dessus, lumière bleue en dessous, qui se répand sur un mètre ou deux. C'est le plus près qu'il s'en soit trouvé. Le phénomène s'éloigne en zigzag dans le bois, et il le perd de vue. Au retour, une lumière bleue file sur la gauche pendant quelques secondes. Des années plus tard, il a raconté en avoir fait le tour et l'avoir touché, ce que sa déposition ne dit pas.",
    es: "Enviado a la puerta Este, Jim Penniston ve un gran resplandor amarillo sobre los árboles, con una luz roja en el centro, a ras de suelo, que se enciende y se apaga cada 5 a 10 segundos, y una luz azul, casi siempre fija. Con Burroughs, a 15 o 20 metros de él, camina hacia el este por el bosque. Delante, una zona de unos 30 metros está iluminada. A menos de 50 metros ve algo mecánico: luz roja arriba, luz azul debajo, que se extiende un metro o dos. Es lo más cerca que estuvo. El fenómeno se aleja en zigzag por el bosque y lo pierde de vista. A la vuelta, una luz azul pasa a la izquierda durante unos segundos. Años después contó que lo había rodeado y tocado, lo que su declaración no dice.",
    it: "Mandato al cancello Est, Jim Penniston vede un grande bagliore giallo sopra gli alberi, con al centro, a livello del suolo, una luce rossa che si accende e si spegne ogni 5-10 secondi, e una luce blu, per lo più fissa. Con Burroughs, a 15 o 20 metri da lui, cammina verso est nel bosco. Davanti, una zona di una trentina di metri è illuminata. A meno di 50 metri vi vede qualcosa di meccanico: luce rossa sopra, luce blu sotto, che si allarga di un metro o due. È il punto più vicino a cui arrivò. Il fenomeno si allontana a zigzag nel bosco, e lui lo perde di vista. Al ritorno, una luce blu sfreccia a sinistra per pochi secondi. Anni dopo raccontò di averci girato intorno e di averlo toccato, cosa che la sua deposizione non dice."
  },
  walk: PENNISTON_WALK, fovDeg: 60, summaryS: 91, clearAtS: [0, 82, 162],
  gaze: [{ s: 0, to: "craft" }, { s: 142, to: "craft" }, { s: 147, to: { azimuthDeg: 200, altitudeDeg: 0 } }, { s: 150, to: { azimuthDeg: 276, altitudeDeg: -3 } }, { s: 158.5, to: { azimuthDeg: 274, altitudeDeg: -2 } }, { s: 160, to: "streak" }, { s: 164, to: "streak" }, { s: 168, to: { azimuthDeg: 262, altitudeDeg: -2 } }, { s: 178, to: { azimuthDeg: 277, altitudeDeg: -3 } }],
  lights: [
    { id: "craft", title: { en: "The lit phenomenon among the trees", fr: "Le phénomène éclairé entre les arbres", es: "El fenómeno iluminado entre los árboles", it: "Il fenomeno illuminato tra gli alberi" }, model: "box", color: "#ffd860", widthM: 2.5, heightM: 0.8, cdM2: 12, way: zigzag(0.8, 112, 7), shows: [0, 141], haloScale: 2.2, brightness: 0.35, blur: 0.1,
      outline: [[0, 0], [1, 0], [1, 1], [0, 1]], sizeWhy: MEMO_SIZE, source: MEMO, aimWhy: { en: "at the marks found the next morning; he puts it straight ahead, due east", fr: "à l'endroit des marques trouvées le lendemain ; il le place droit devant, plein est" } },
    { id: "red", title: RED, model: "sphere", color: "#ff3018", widthM: 0.4, heightM: 0.4, cdM2: 130, way: zigzag(1.6, 112, 7), shows: [0, 141], blink: { onS: 3.5, offS: 4 }, haloScale: 1.4, brightness: 0.5, sizeWhy: MEMO_SIZE, source: STATEMENT("J. Penniston"),
      aimWhy: { en: "on top of it in his sketch; on and off \"5 to 10 sec intervals\": 7.5 s taken", fr: "au sommet sur son croquis ; allumée et éteinte à « 5 à 10 s » d'intervalle : 7,5 s retenues" } },
    { id: "blue", title: BLUE, model: "disc", color: "#3c78ff", widthM: 4, heightM: 0.35, cdM2: 8, way: zigzag(0.35, 112, 7), shows: [0, 141], haloScale: 1.2, brightness: 0.3, blur: 0.4, sizeWhy: { en: "under it, \"extending a meter or two out\"", fr: "en dessous, « s'étendant sur 1 ou 2 m »" }, source: STATEMENT("J. Penniston"),
      aimWhy: { en: "\"steady and projecting under the object\"", fr: "« stable », projetée en dessous" } },
    { id: "streak", title: { en: "The blue light that streaks by", fr: "La lumière bleue qui file", es: "La luz azul que pasa", it: "La luce blu che sfreccia" }, model: "ellipsoid", color: "#5a90ff", widthM: 1.5, heightM: 0.4, cdM2: 60,
      way: [{ s: 160, at: { e: 1440, n: -232 }, up: 3 }, { s: 164, at: { e: 1395, n: -262 }, up: 5 }], shows: [160, 164], haloScale: 1.4, brightness: 0.5, blur: 0.4, sizeWhy: { en: "not told: assumed", fr: "non dite : supposée" }, source: STATEMENT("J. Penniston"),
      aimWhy: { en: "\"to left lasting only a few seconds\", on the way back: south of him. Its distance and height are not told", fr: "« sur la gauche », quelques secondes, au retour : au sud de lui. Sa distance et sa hauteur ne sont pas dites" } }
  ],
  reading: { en: "Something mechanical with a red light above and a blue light under it, between the trees", fr: "Un engin mécanique, lumière rouge au-dessus et lumière bleue en dessous, entre les arbres", es: "Algo mecánico con una luz roja arriba y una luz azul debajo, entre los árboles", it: "Qualcosa di meccanico con una luce rossa sopra e una luce blu sotto, tra gli alberi" },
  milestones: [
    { s: 0, note: { en: "He walks due east with Burroughs. A red light, on and off, in the middle of a yellow glow; a steady blue one.", fr: "Il marche plein est avec Burroughs. Une lumière rouge, par intermittence, au milieu d'une lueur jaune ; une bleue, stable.", es: "Camina hacia el este con Burroughs. Una luz roja, intermitente, en medio de un resplandor amarillo; una azul, fija.", it: "Cammina verso est con Burroughs. Una luce rossa, a intermittenza, in mezzo a un bagliore giallo; una blu, fissa." } },
    { s: 82, note: { en: "50 metres: \"definitely mechanical in nature\". The closest he comes.", fr: "50 mètres : « résolument de nature mécanique ». Le plus près qu'il s'en soit trouvé.", es: "50 metros: «definitivamente de naturaleza mecánica». Lo más cerca que estuvo.", it: "50 metri: «decisamente di natura meccanica». Il punto più vicino." } },
    { s: 112, note: { en: "It moves off zigzagging back through the wood; he follows, then loses sight of it.", fr: "Le phénomène recule en zigzag dans le bois ; il le suit, puis le perd de vue.", es: "Se aleja en zigzag por el bosque; lo sigue y luego lo pierde de vista.", it: "Si allontana a zigzag nel bosco; lo segue, poi lo perde di vista." } },
    { s: 160, note: { en: "On the way back, a blue light streaks by on the left.", fr: "Au retour, une lumière bleue file sur la gauche.", es: "A la vuelta, una luz azul pasa a la izquierda.", it: "Al ritorno, una luce blu sfreccia a sinistra." } }
  ],
  sources: PENNISTON_SOURCES, others: [{ id: "burroughs", title: BURROUGHS_NAME, walk: PENNISTON_WALK.map(({ s, at }) => ({ s, at: { e: at.e, n: at.n + 17 } })), sighting: "burroughs" }], trees: { fromE: 1246, sideM: 38 }, sound: undefined
}

const BURROUGHS: Account = {
  key: "burroughs", id: "BurroughsJohn", observer: BURROUGHS_NAME, night: 1, time: "1980-12-26T03:10:00~", timeWhy: NIGHT_1_TIME, timeSource: STATEMENT("J. Burroughs"), durationS: 230, ageYears: 19,
  place: FOREST, placeWhy: { en: "in the grown pines, 15 to 20 m from Penniston, who gives that distance; on which side is assumed", fr: "dans les pins adultes, à 15 ou 20 m de Penniston, qui donne cette distance ; le côté est supposé" },
  description: {
    en: "From the East Gate, John Burroughs sees lights in the woods, a red one over a blue one, going on and off, then a white light shining into the trees. On foot, among strange noises, \"like a woman screaming\", and those of the farm's animals, the wood lights up; the three men hit the ground, and the lights start to move back towards the open field. At the fence they see them down by a farmer's house. They climb over and walk towards the red and blue lights, which just disappear. Once at the farmer's house they see a beacon going round, go towards it, and see some two miles on that it comes from a lighthouse. On the way back, a blue light on their left in the trees, for a minute only.",
    fr: "Depuis le portail Est, John Burroughs voit des lumières dans les bois, une rouge au-dessus d'une bleue, qui s'allument et s'éteignent, puis une lumière blanche qui éclaire les arbres. À pied, au milieu de bruits étranges, « comme une femme qui crie », et de ceux des animaux de la ferme, le bois s'éclaire ; les trois hommes se jettent au sol, et les lumières commencent à reculer vers le champ. À la clôture, ils les voient du côté de la maison d'un fermier. Ils passent par-dessus et marchent vers les lumières rouge et bleue, qui disparaissent simplement. Arrivés à la maison du fermier, ils voient un faisceau qui tourne, vont vers lui, et constatent environ deux miles plus loin qu'il vient d'un phare. Au retour, une lumière bleue sur leur gauche, dans les arbres, pendant une minute seulement.",
    es: "Desde la puerta Este, John Burroughs ve luces en el bosque, una roja sobre una azul, que se encienden y se apagan, y luego una luz blanca que ilumina los árboles. A pie, entre ruidos extraños, «como una mujer gritando», y los de los animales de la granja, el bosque se ilumina; los tres hombres se echan al suelo y las luces empiezan a retroceder hacia el campo. En la valla las ven junto a la casa de un granjero. La saltan y caminan hacia las luces roja y azul, que simplemente desaparecen. Al llegar a la casa ven un haz que gira, van hacia él y comprueban unas dos millas después que viene de un faro. A la vuelta, una luz azul a su izquierda, entre los árboles, solo un minuto.",
    it: "Dal cancello Est, John Burroughs vede delle luci nel bosco, una rossa sopra una blu, che si accendono e si spengono, poi una luce bianca che illumina gli alberi. A piedi, tra strani rumori, «come una donna che urla», e quelli degli animali della fattoria, il bosco si illumina; i tre uomini si gettano a terra, e le luci cominciano a indietreggiare verso il campo. Al recinto le vedono presso la casa di un contadino. Lo scavalcano e camminano verso le luci rossa e blu, che semplicemente spariscono. Giunti alla casa vedono un fascio che gira, gli vanno incontro e constatano circa due miglia dopo che viene da un faro. Al ritorno, una luce blu alla loro sinistra, tra gli alberi, solo per un minuto."
  },
  walk: BURROUGHS_WALK, fovDeg: 60, summaryS: 70, clearAtS: [0, 40, 74],
  gaze: [{ s: 0, to: "beam" }, { s: 172, to: "beam" }, { s: 184, to: { azimuthDeg: 92, altitudeDeg: -3 } }, { s: 193, to: "beacon" }, { s: 230, to: "beacon" }],
  lights: [
    { id: "white", title: WHITE, model: "disc", color: "#f4f6ff", widthM: 5, heightM: 0.5, cdM2: 12, way: toTheFarm(0.1), shows: [0, 100], haloScale: 2, brightness: 0.4, blur: 0.4, outline: [[0, 0.1], [1, 0], [0.8, 1], [0.2, 1]], sizeWhy: MEMO_SIZE, source: MEMO,
      aimWhy: { en: "\"a white light would come out below the beam in the trees\" (his drawing)", fr: "une lumière blanche sortait sous le faisceau, dans les arbres (son dessin)" } },
    { id: "beam", title: { en: "The red and orange beam", fr: "Le faisceau rouge et orange", es: "El haz rojo y naranja", it: "Il fascio rosso e arancione" }, model: "cone", color: "#ff8038", widthM: 2.5, heightM: 1.3, cdM2: 16, way: toTheFarm(0.7), shows: [0, 170], haloScale: 1, brightness: 0.15, blur: 0.3, outline: [[0.38, 0], [0.62, 0], [1, 1], [0, 1]], sizeWhy: MEMO_SIZE, source: MEMO,
      aimWhy: { en: "at the marks found the next morning, then \"down by a farmer's house\"", fr: "à l'endroit des marques trouvées le lendemain, puis « du côté de la maison d'un fermier »" } },
    { id: "blue-left", title: { ...BLUE, en: "Blue light, left", fr: "Lumière bleue, à gauche" }, model: "sphere", color: "#3c78ff", widthM: 0.35, heightM: 0.35, cdM2: 200, way: toTheFarm(1.1).map(step => ({ ...step, at: { e: step.at.e, n: step.at.n + 0.45 } })), shows: [0, 170], blink: { onS: 2, offS: 2 }, haloScale: 1.2, brightness: 0.4, sizeWhy: MEMO_SIZE, source: STATEMENT("J. Burroughs"),
      aimWhy: { en: "\"blue lights would blink on and off inside the beam\" (his drawing); two are kept", fr: "des lumières bleues clignotaient dans le faisceau (son dessin) ; deux sont gardées" } },
    { id: "blue-right", title: { ...BLUE, en: "Blue light, right", fr: "Lumière bleue, à droite" }, model: "sphere", color: "#3c78ff", widthM: 0.35, heightM: 0.35, cdM2: 200, way: toTheFarm(1.1).map(step => ({ ...step, at: { e: step.at.e, n: step.at.n - 0.45 } })), shows: [0, 170], blink: { onS: 2, offS: 2, fromS: 2 }, haloScale: 1.2, brightness: 0.4, sizeWhy: MEMO_SIZE, source: STATEMENT("J. Burroughs") },
    { id: "red", title: { en: "The red and orange light on top", fr: "La lumière rouge et orange au sommet", es: "La luz roja y naranja de arriba", it: "La luce rossa e arancione in cima" }, model: "ellipsoid", color: "#ff4a20", widthM: 0.7, heightM: 0.8, cdM2: 160, way: toTheFarm(1.9), shows: [0, 170], blink: { onS: 2.5, offS: 1.5 }, haloScale: 1.4, brightness: 0.45, blur: 0.1, sizeWhy: MEMO_SIZE, source: STATEMENT("J. Burroughs"),
      aimWhy: { en: "\"the red one above the blue one\", on and off; the pace is assumed", fr: "« la rouge au-dessus de la bleue », par intermittence ; la cadence est supposée" } },
    BEACON({ en: "The beacon going round", fr: "Le faisceau qui tourne", es: "El haz que gira", it: "Il fascio che gira" }, "#fff6dc", [190, 230], STATEMENT("J. Burroughs"))
  ],
  reading: { en: "Red and blue lights over a white one, which go off to a farmhouse; then the beacon of a lighthouse", fr: "Des lumières rouge et bleues au-dessus d'une blanche, qui s'en vont vers une ferme ; puis le faisceau d'un phare", es: "Luces roja y azules sobre una blanca, que se van hacia una granja; luego el haz de un faro", it: "Luci rossa e blu sopra una bianca, che vanno verso una fattoria; poi il fascio di un faro" },
  milestones: [
    { s: 0, note: { en: "A red light over a blue one, on and off, and a white light shining into the trees.", fr: "Une lumière rouge au-dessus d'une bleue, par intermittence, et une blanche qui éclaire les arbres.", es: "Una luz roja sobre una azul, intermitentes, y una blanca que ilumina los árboles.", it: "Una luce rossa sopra una blu, a intermittenza, e una bianca che illumina gli alberi." } },
    { s: 74, note: { en: "The wood lights up: the three men hit the ground. The lights move back towards the open field.", fr: "Le bois s'éclaire : les trois hommes se jettent au sol. Les lumières reculent vers le champ.", es: "El bosque se ilumina: los tres hombres se echan al suelo. Las luces retroceden hacia el campo.", it: "Il bosco si illumina: i tre uomini si gettano a terra. Le luci indietreggiano verso il campo." } },
    { s: 126, note: { en: "At the fence: the lights are down by a farmer's house.", fr: "À la clôture : les lumières sont du côté de la maison d'un fermier.", es: "En la valla: las luces están junto a la casa de un granjero.", it: "Al recinto: le luci sono presso la casa di un contadino." } },
    { s: 170, note: { en: "\"They just disappeared.\"", fr: "« Elles disparurent tout simplement. »", es: "«Simplemente desaparecieron.»", it: "«Sono semplicemente sparite.»" } },
    { s: 190, note: { en: "Near the house, a beacon going round: a lighthouse, they see further on.", fr: "Près de la maison, un faisceau qui tourne : un phare, constatent-ils plus loin.", es: "Cerca de la casa, un haz que gira: un faro, comprueban más adelante.", it: "Vicino alla casa, un fascio che gira: un faro, constatano più avanti." } }
  ],
  sources: PENNISTON_SOURCES, others: [{ id: "penniston", title: PENNISTON_NAME, walk: BURROUGHS_WALK.map(({ s, at }) => ({ s, at: { e: at.e, n: at.n - 17 } })), sighting: "penniston" }], trees: { fromE: 1246, sideM: 38 },
  sound: [{ t: 0, kind: "none", volume: 0, pitchHz: 900 }, { t: 58, kind: "whistle", volume: 0.25, pitchHz: 1100 }, { t: 60, kind: "whistle", volume: 0.3, pitchHz: 850 }, { t: 61, kind: "none", volume: 0, pitchHz: 850 }]
}

const EDGE_LIGHT: Point = Site.onRoute(GROWN_FROM_E + 14, -9)
const pivot = (up: number, aside = 0): Look[] => [{ s: 0, at: { e: EDGE_LIGHT.e, n: EDGE_LIGHT.n + aside }, up }, { s: 24, at: { e: EDGE_LIGHT.e, n: EDGE_LIGHT.n + aside }, up }, { s: 25.6, at: { e: EDGE_LIGHT.e + 14, n: EDGE_LIGHT.n + 26 + aside }, up: up + 0.6 }]
const CABANSAG: Account = {
  key: "cabansag", id: "CabansagEdward", observer: CABANSAG_NAME, night: 1, time: "1980-12-26T03:08:00~", timeWhy: NIGHT_1_TIME, timeSource: STATEMENT("J. Burroughs"), durationS: 190,
  place: FOREST, placeWhy: { en: "among the pines planted five years before, shoulder high, some 100 m from the grown wood: the distance he gives", fr: "parmi des pins plantés cinq ans plus tôt, à hauteur d'épaule, à une centaine de mètres du bois adulte : la distance qu'il donne" },
  description: {
    en: "Edward Cabansag walks with Penniston and Burroughs. Each of them sees the lights: blue, red, white and yellow; the yellow one turned out to be the beacon. They seem to be at the edge of the forest. Some 100 metres from it he sees a quick movement, visible for a moment: it seems to spin left a quarter of a turn, then it is gone. Once in the forest the blue and red lights are no longer visible; only the beacon still blinks. Beyond the wood, a glow near it proves to be a lit farmhouse. They run and walk a good two miles, until they can tell that what they were chasing was only a beacon in the distance.",
    fr: "Edward Cabansag marche avec Penniston et Burroughs. Chacun d'eux voit les lumières : bleue, rouge, blanche et jaune ; la jaune se révéla être celle du phare. Elles semblent à la lisière de la forêt. À une centaine de mètres de celle-ci, il voit un mouvement rapide, visible un instant : cela semble pivoter à gauche d'un quart de tour, puis plus rien. Une fois dans la forêt, les lumières bleue et rouge ne sont plus visibles ; seule celle du phare clignote encore. Au-delà du bois, une lueur près d'elle se révèle être une ferme éclairée. Ils courent et marchent sur deux bons miles, jusqu'à pouvoir constater que ce qu'ils poursuivaient n'était qu'un phare au loin.",
    es: "Edward Cabansag camina con Penniston y Burroughs. Cada uno ve las luces: azul, roja, blanca y amarilla; la amarilla resultó ser la del faro. Parecen estar en el lindero del bosque. A unos 100 metros de él ve un movimiento rápido, visible un instante: parece girar a la izquierda un cuarto de vuelta y desaparece. Dentro del bosque ya no se ven las luces azul y roja; solo la del faro sigue parpadeando. Pasado el bosque, un resplandor cerca de ella resulta ser una granja iluminada. Corren y caminan dos buenas millas, hasta poder comprobar que lo que perseguían no era más que un faro a lo lejos.",
    it: "Edward Cabansag cammina con Penniston e Burroughs. Ciascuno vede le luci: blu, rossa, bianca e gialla; quella gialla si rivelò essere quella del faro. Sembrano al margine della foresta. A un centinaio di metri da esso vede un movimento rapido, visibile per un attimo: sembra ruotare a sinistra di un quarto di giro, poi più nulla. Entrati nella foresta, le luci blu e rossa non sono più visibili; solo quella del faro lampeggia ancora. Oltre il bosco, un bagliore vicino a essa si rivela una fattoria illuminata. Corrono e camminano per due buone miglia, finché possono constatare che ciò che inseguivano era solo un faro in lontananza."
  },
  walk: CABANSAG_WALK, fovDeg: 60, summaryS: 10, clearAtS: [0, 5, 10, 15, 20, 50, 75, 100, 125],
  gaze: [{ s: 0, to: "red" }, { s: 26, to: "red" }, { s: 30, to: "beacon" }, { s: 190, to: "beacon" }],
  lights: [
    { id: "white", title: WHITE, model: "sphere", color: "#f4f6ff", widthM: 0.5, heightM: 0.5, cdM2: 60, way: pivot(0.9, -1.3), shows: [0, 25.6], haloScale: 1.4, brightness: 0.4, sizeWhy: { en: "not told: assumed", fr: "non dite : supposée" }, source: STATEMENT("E. Cabansag") },
    { id: "blue", title: BLUE, model: "sphere", color: "#3c78ff", widthM: 0.5, heightM: 0.5, cdM2: 120, way: pivot(0.9, 1.3), shows: [0, 25.6], haloScale: 1.3, brightness: 0.4, sizeWhy: { en: "not told: assumed", fr: "non dite : supposée" }, source: STATEMENT("E. Cabansag") },
    { id: "red", title: RED, model: "sphere", color: "#ff3018", widthM: 0.5, heightM: 0.5, cdM2: 120, way: pivot(2), shows: [0, 25.6], haloScale: 1.3, brightness: 0.4, sizeWhy: { en: "not told: assumed", fr: "non dite : supposée" }, source: STATEMENT("E. Cabansag"),
      aimWhy: { en: "\"at the edge of the forest\", straight on their way; how the lights stood to each other is not told", fr: "« à la lisière de la forêt », droit sur leur chemin ; leur disposition entre elles n'est pas dite" } },
    BEACON({ en: "The yellow light: the beacon", fr: "La lumière jaune : celle du phare", es: "La luz amarilla: la del faro", it: "La luce gialla: quella del faro" }, "#ffdc78", [0, 190], STATEMENT("E. Cabansag"))
  ],
  reading: { en: "Coloured lights at the edge of the wood, and the beacon of a lighthouse beyond it", fr: "Des lumières colorées à la lisière, et le phare au-delà du bois", es: "Luces de colores en el lindero, y el faro más allá del bosque", it: "Luci colorate al margine del bosco, e il faro al di là" },
  milestones: [
    { s: 0, note: { en: "Blue, red, white and yellow lights, at the edge of the forest it seems.", fr: "Des lumières bleue, rouge, blanche et jaune, à la lisière de la forêt semble-t-il.", es: "Luces azul, roja, blanca y amarilla, al parecer en el lindero del bosque.", it: "Luci blu, rossa, bianca e gialla, al margine della foresta a quanto pare." } },
    { s: 24, note: { en: "A quick movement, a quarter of a turn to the left, then it is gone.", fr: "Un mouvement rapide, un quart de tour à gauche, puis plus rien.", es: "Un movimiento rápido, un cuarto de vuelta a la izquierda, y desaparece.", it: "Un movimento rapido, un quarto di giro a sinistra, poi più nulla." } },
    { s: 50, note: { en: "In the forest: only the beacon still blinks.", fr: "Dans la forêt : seule la lumière du phare clignote encore.", es: "En el bosque: solo la luz del faro sigue parpadeando.", it: "Nella foresta: solo la luce del faro lampeggia ancora." } },
    { s: 150, note: { en: "Beyond the wood, the glow near the beacon is a lit farmhouse.", fr: "Au-delà du bois, la lueur près du phare est une ferme éclairée.", es: "Pasado el bosque, el resplandor junto al faro es una granja iluminada.", it: "Oltre il bosco, il bagliore vicino al faro è una fattoria illuminata." } }
  ],
  sources: PENNISTON_SOURCES, others: [
    { id: "penniston", title: PENNISTON_NAME, walk: CABANSAG_WALK.map(({ s, at }) => ({ s, at: { e: at.e + 1, n: at.n + 9 } })), sighting: "penniston" },
    { id: "burroughs", title: BURROUGHS_NAME, walk: CABANSAG_WALK.map(({ s, at }) => ({ s, at: { e: at.e + 2, n: at.n + 26 } })), sighting: "burroughs" }
  ], trees: { fromE: 1012, sideM: 26, young: true }, sound: undefined
}

const HALT_START: Point = { e: MARKS.e - 3, n: MARKS.n + 1 }
const HALT_EDGE: Point = { e: FIELD_FROM_E + 1, n: -186 }
/** Two to three hundred yards from the edge of the wood (his words), along the compass bearing: 230 m taken. */
const RED_LIGHT: Point = Site.off(HALT_EDGE, LIGHT_TRUE_DEG, 230)
const HALT_WALK: Stand[] = [{ s: 0, at: HALT_START }, { s: 22, at: HALT_START }, { s: 46, at: { e: HALT_EDGE.e - 3, n: HALT_EDGE.n + 1 } }, { s: 74, at: { e: HALT_EDGE.e - 3, n: HALT_EDGE.n + 1 } }, { s: 80, at: HALT_EDGE }, { s: 130, at: HALT_EDGE }]
const HALT_WAY: Look[] = [{ s: 0, at: RED_LIGHT, up: 0.7 }, { s: 50, at: RED_LIGHT, up: 0.7 }, { s: 60, at: Site.off(RED_LIGHT, LIGHT_TRUE_DEG + 180, 45), up: 0.9 }, { s: 70, at: Site.off(RED_LIGHT, LIGHT_TRUE_DEG + 180, 45), up: 0.9 },
  { s: 76, at: Site.off(RED_LIGHT, 195, 22), up: 0.9 }, { s: 84, at: Site.off(RED_LIGHT, 15, 8), up: 0.9 }, { s: 96, at: Site.off(RED_LIGHT, 195, 8), up: 0.9 }, { s: 108, at: Site.off(RED_LIGHT, 15, 8), up: 0.9 }, { s: 122, at: RED_LIGHT, up: 0.9 }, { s: 130, at: RED_LIGHT, up: 0.9 }]
const TAPE_SIZE: Why = { en: "\"a strange small red light\": its size is not told, one metre is assumed where he puts it", fr: "« une étrange petite lumière rouge » : sa taille n'est pas dite, un mètre est supposé là où il la place" }
const piece = (i: number, s: number, side: number): Light => ({
  id: `piece-${i}`, title: { en: "A piece that comes off", fr: "Un morceau qui s'en détache", es: "Un trozo que se desprende", it: "Un pezzo che si stacca" }, model: "sphere", color: "#ffb060", widthM: 0.4, heightM: 0.4, cdM2: 80,
  way: [{ s, at: Way.at(HALT_WAY, s).at, up: 1.1 }, { s: s + 1.6, at: Site.off(Way.at(HALT_WAY, s).at, side > 0 ? 195 : 15, 5), up: 0.1 }], shows: [s, s + 1.6], haloScale: 1, brightness: 0.3, sizeWhy: { en: "not told: assumed", fr: "non dite : supposée" }, source: TAPE,
  aimWhy: { en: "\"pieces of it are shooting off\", \"at about 11 o'clock\"; how many and where to is assumed", fr: "« des morceaux s'en détachent », vers 11 heures ; leur nombre et leur direction sont supposés" }
})
const MEN: [string, Text][] = [
  ["nevels", { en: "Sergeant Nevels, with the Geiger counter", fr: "Le sergent Nevels, au compteur Geiger", es: "El sargento Nevels, con el contador Geiger", it: "Il sergente Nevels, al contatore Geiger" }],
  ["englund", { en: "Lieutenant Englund", fr: "Le lieutenant Englund", es: "El teniente Englund", it: "Il tenente Englund" }],
  ["ball", { en: "Master Sergeant Ball", fr: "Le sergent-chef Ball", es: "El sargento Ball", it: "Il sergente maggiore Ball" }]
]
const men = (walk: Stand[], [east, north] = [[-1.5, -0.3, 0.9], [3.2, -3.4, 5.6]]) => MEN.map(([id, title], i) => ({ id, title, walk: walk.map(({ s, at }) => ({ s, at: { e: at.e + east![i]!, n: at.n + north![i]! } })) }))

const HALT: Account = {
  key: "halt", id: "HaltCharlesI", observer: HALT_NAME, night: 2, time: "1980-12-28T01:48:00", timeWhy: { en: "\"01.48\" on the tape, just before the light is seen. His memorandum dates that night 29 December; the call logged by Eastern Radar, the 28th", fr: "« 01.48 » sur la bande, juste avant que la lumière soit vue. Son mémo date cette nuit du 29 décembre ; l'appel consigné par Eastern Radar, du 28" }, timeSource: TAPE, durationS: 130,
  place: FOREST, placeWhy: { en: "at the three marks, near the eastern edge of the wood, which his party was measuring", fr: "aux trois marques, près de la lisière est du bois, que son groupe était en train de mesurer" },
  description: {
    en: "Lieutenant Colonel Halt is having the marks found two days before measured with a Geiger counter. The farm animals make a lot of noise. A light is seen between the trees, straight ahead: small, red, a quarter to half a mile off or more. It goes out and comes back. From the edge of the clearing the compass gives 110 degrees, 4 feet off the ground. It has a yellow tinge and seems to come their way; pieces shoot off it; there are two lights, one goes off to the right. Two or three hundred yards away, it looks like an eye winking: through the starscope it has a dark centre, like a pupil, and a flash that almost burns the eye.",
    fr: "Le lieutenant-colonel Halt fait mesurer au compteur Geiger les marques trouvées deux jours plus tôt. Les animaux de la ferme font beaucoup de bruit. Une lumière est vue entre les arbres, droit devant : petite, rouge, à un quart ou un demi-mile, ou davantage. Elle s'éteint et revient. Depuis le bord de la clairière, la boussole donne 110 degrés, à 4 pieds du sol. Elle a une nuance jaune et semble venir vers eux ; des morceaux s'en détachent ; il y a deux lumières, l'une part vers la droite. À deux ou trois cents yards, elle ressemble à un œil qui cligne : dans l'intensificateur de lumière, elle a un centre sombre, comme une pupille, et un éclat qui brûle presque l'œil.",
    es: "El teniente coronel Halt hace medir con un contador Geiger las marcas encontradas dos días antes. Los animales de la granja hacen mucho ruido. Se ve una luz entre los árboles, justo delante: pequeña, roja, a un cuarto o media milla, o más. Se apaga y vuelve. Desde el borde del claro la brújula da 110 grados, a 4 pies del suelo. Tiene un tinte amarillo y parece venir hacia ellos; se desprenden trozos; hay dos luces, una se va a la derecha. A doscientas o trescientas yardas parece un ojo que guiña: con el intensificador de luz tiene un centro oscuro, como una pupila, y un destello que casi quema el ojo.",
    it: "Il tenente colonnello Halt fa misurare con un contatore Geiger i segni trovati due giorni prima. Gli animali della fattoria fanno molto rumore. Si vede una luce tra gli alberi, dritto davanti: piccola, rossa, a un quarto o mezzo miglio, o più. Si spegne e ritorna. Dal margine della radura la bussola dà 110 gradi, a 4 piedi da terra. Ha una sfumatura gialla e sembra venire verso di loro; ne schizzano via dei pezzi; ci sono due luci, una va a destra. A due o trecento iarde sembra un occhio che ammicca: con l'intensificatore di luce ha un centro scuro, come una pupilla, e un lampo che quasi brucia l'occhio."
  },
  walk: HALT_WALK, fovDeg: 50, summaryS: 66, clearAtS: [0, 46],
  gaze: [{ s: 0, to: "light" }, { s: 130, to: "light" }],
  lights: [
    { id: "light", title: { en: "The red light, winking", fr: "La lumière rouge qui cligne", es: "La luz roja que guiña", it: "La luce rossa che ammicca" }, model: "sphere", color: "#ff3a1c", widthM: 1, heightM: 1, cdM2: 200, way: HALT_WAY, shows: [0, 130], blink: { onS: 2.2, offS: 2.8 }, haloScale: 1.6, brightness: 0.5, sizeWhy: TAPE_SIZE, source: TAPE,
      aimWhy: { en: "\"about 110 degrees\" by the compass, which pointed 5.5 degrees west of north there in 1980: 104.5 from true north; 4 feet off the ground", fr: "« environ 110 degrés » à la boussole, qui pointait alors là-bas 5,5 degrés à l'ouest du nord : 104,5 depuis le nord vrai ; à 4 pieds du sol" } },
    piece(1, 60.4, 1), piece(2, 62.2, -1), piece(3, 70.6, 1)
  ],
  reading: { en: "A red light over the field, a few hundred yards away, winking like an eye", fr: "Une lumière rouge au-dessus du champ, à quelques centaines de mètres, qui cligne comme un œil", es: "Una luz roja sobre el campo, a unos cientos de metros, que guiña como un ojo", it: "Una luce rossa sopra il campo, a qualche centinaio di metri, che ammicca come un occhio" },
  milestones: [
    { s: 0, note: { en: "\"A strange small red light\" straight ahead between the trees.", fr: "« Une étrange petite lumière rouge », droit devant entre les arbres.", es: "«Una extraña lucecita roja», justo delante entre los árboles.", it: "«Una strana piccola luce rossa», dritto davanti tra gli alberi." } },
    { s: 46, note: { en: "From the edge of the clearing: 110 degrees by the compass, 4 feet off the ground.", fr: "Du bord de la clairière : 110 degrés à la boussole, à 4 pieds du sol.", es: "Desde el borde del claro: 110 grados con la brújula, a 4 pies del suelo.", it: "Dal margine della radura: 110 gradi alla bussola, a 4 piedi da terra." } },
    { s: 60, note: { en: "\"It's definitely coming this way.\" Pieces shoot off it.", fr: "« Elle vient vers nous, c'est certain. » Des morceaux s'en détachent.", es: "«Viene hacia aquí, sin duda.» Se desprenden trozos.", it: "«Viene decisamente da questa parte.» Ne schizzano via dei pezzi." } },
    { s: 84, note: { en: "Like \"an eye winking at you\", moving from side to side.", fr: "Comme « un œil qui vous fait un clin d'œil », allant d'un côté à l'autre.", es: "Como «un ojo que te guiña», moviéndose de un lado a otro.", it: "Come «un occhio che ti ammicca», muovendosi da un lato all'altro." } }
  ],
  sources: HALT_SOURCES, others: men(HALT_WALK), trees: { fromE: 1440, sideM: 62 }, sound: undefined
}

/**
 * The end of Woodbridge's runway, just inside the East Gate, where Kevin Conde drove his car round. ASSUMED: how far from the gate, "out of sight from the
 * gatehouse". From the second field it is 2.6 km away, nearly due west.
 */
const RUNWAY_END: Point = { e: -300, n: -60 }
/** The bearing of that near end of the base from the second field, degrees. */
const BASE_DEG = 268.9
const BASE_FROM_S = 128
/** A track of the wood south-west of the airmen's way back, from today's OpenStreetMap: ASSUMED to be the one the police car took, and there in 1980. */
const POLICE_TRACK: Point[] = [{ e: 1273, n: -518 }, { e: 1175, n: -382 }, { e: 1110, n: -290 }]
const SKY_WALK: Stand[] = [0, 53, 58, 120, 160].map(s => ({ s, at: SECOND_FIELD }))
const HALT_SKY: Account = {
  key: "halt-sky", id: "HaltCharlesI", observer: HALT_NAME, night: 2, time: "1980-12-28T03:05:00", timeWhy: { en: "\"3:05\" on the tape for the lights in the north, \"3:15\" for the one in the south, a minute later here, and four o'clock for the one over the base, two minutes later", fr: "« 3:05 » sur la bande pour les lumières au nord, « 3:15 » pour celle au sud, une minute après ici, et 4 h pour celle au-dessus de la base, deux minutes après" }, timeSource: TAPE, durationS: 160,
  durationText: said("PT2H/PT3H", "stated", "in the memorandum: the one in the south visible for two to three hours, those in the north for an hour or more", "dans le mémo : celle du sud visible deux à trois heures, celles du nord une heure ou plus", MEMO),
  place: FOREST, placeWhy: { en: "on the far side of the second farmer's field, east of the wood: the end of their walk on the case file's map", fr: "de l'autre côté du champ du second fermier, à l'est du bois : le bout de leur marche sur la carte du dossier" },
  description: {
    en: "Beyond the second farmer's field, Halt's party sees strobe-like flashes, then, 10 degrees above the horizon, directly north, two strange objects in the shape of half moons, dancing about with coloured lights on them, 5 to 10 miles out, maybe less. They turn into full circles. At 03:15 there is one directly south, 10 degrees off the horizon; those in the north are moving away. The one in the south comes in towards them, and what appears to be a beam comes down to the ground. \"This is unreal.\" At 03:30 they are still in the sky, and the party heads back. At 04:00 one still hovers over the base, at 5 to 10 degrees.",
    fr: "Au-delà du champ du second fermier, le groupe de Halt voit des éclats semblables à ceux d'un stroboscope, puis, à 10 degrés au-dessus de l'horizon, plein nord, deux objets étranges en forme de demi-lune, qui dansent avec des lumières colorées dessus, à 5 ou 10 miles, peut-être moins. Ils deviennent des cercles pleins. À 3 h 15, il y en a un plein sud, à 10 degrés de l'horizon ; ceux du nord s'éloignent. Celui du sud vient vers eux, et ce qui semble être un faisceau descend jusqu'au sol. « C'est irréel. » À 3 h 30, ils sont toujours dans le ciel, et le groupe rentre. À 4 h, l'un plane encore au-dessus de la base, à 5 ou 10 degrés.",
    es: "Más allá del campo del segundo granjero, el grupo de Halt ve destellos como de estroboscopio y luego, a 10 grados sobre el horizonte, justo al norte, dos objetos extraños en forma de media luna, que bailan con luces de colores, a 5 o 10 millas, quizá menos. Se convierten en círculos completos. A las 3:15 hay uno justo al sur, a 10 grados del horizonte; los del norte se alejan. El del sur viene hacia ellos, y lo que parece un haz baja hasta el suelo. «Esto es irreal.» A las 3:30 siguen en el cielo y el grupo regresa. A las 4:00 uno sigue suspendido sobre la base, a 5 o 10 grados.",
    it: "Oltre il campo del secondo contadino, il gruppo di Halt vede lampi come di uno stroboscopio, poi, a 10 gradi sopra l'orizzonte, dritto a nord, due strani oggetti a forma di mezzaluna, che danzano con luci colorate, a 5 o 10 miglia, forse meno. Diventano cerchi pieni. Alle 3:15 ce n'è uno dritto a sud, a 10 gradi dall'orizzonte; quelli a nord si allontanano. Quello a sud viene verso di loro, e quello che sembra un fascio scende fino a terra. «È irreale.» Alle 3:30 sono ancora in cielo, e il gruppo rientra. Alle 4:00 uno è ancora sospeso sopra la base, a 5 o 10 gradi."
  },
  walk: SKY_WALK, fovDeg: 55, summaryS: 84, clearAtS: [],
  gaze: [{ s: 0, to: { azimuthDeg: 0, altitudeDeg: 9 } }, { s: 53, to: { azimuthDeg: 0, altitudeDeg: 9 } }, { s: 58, to: { azimuthDeg: 180, altitudeDeg: 8 } }, { s: 100, to: { azimuthDeg: 180, altitudeDeg: 8 } }, { s: 108, to: { azimuthDeg: 200, altitudeDeg: 9 } }, { s: 120, to: { azimuthDeg: 222, altitudeDeg: 9 } }, { s: BASE_FROM_S, to: { azimuthDeg: BASE_DEG, altitudeDeg: 6 } }, { s: 160, to: { azimuthDeg: BASE_DEG, altitudeDeg: 6 } }],
  lights: [],
  milestones: [
    { s: 0, note: { en: "03:05. Directly north, two half moons 10 degrees up, dancing about. Deneb and Vega, both bright, stand 8 and 9 degrees up, 10 and 34 degrees east of north.", fr: "3 h 05. Plein nord, deux demi-lunes à 10 degrés de hauteur, qui dansent. Deneb et Véga, toutes deux brillantes, sont à 8 et 9 degrés de hauteur, à 10 et 34 degrés à l'est du nord.", es: "3:05. Justo al norte, dos medias lunas a 10 grados de altura, que bailan. Deneb y Vega, ambas brillantes, están a 8 y 9 grados de altura, a 10 y 34 grados al este del norte.", it: "3:05. Dritto a nord, due mezzelune a 10 gradi di altezza, che danzano. Deneb e Vega, entrambe brillanti, sono a 8 e 9 gradi di altezza, a 10 e 34 gradi a est del nord." } },
    { s: 24, note: { en: "They have turned into full circles.", fr: "Elles sont devenues des cercles pleins.", es: "Se han convertido en círculos completos.", it: "Sono diventate cerchi pieni." } },
    { s: 58, note: { en: "03:15. One directly south, 10 degrees up.", fr: "3 h 15. Une autre plein sud, à 10 degrés de hauteur.", es: "3:15. Otra justo al sur, a 10 grados de altura.", it: "3:15. Un'altra dritto a sud, a 10 gradi di altezza." } },
    { s: 76, note: { en: "It comes towards them; what appears to be a beam comes down to the ground.", fr: "Elle vient vers eux ; ce qui semble être un faisceau descend jusqu'au sol.", es: "Viene hacia ellos; lo que parece un haz baja hasta el suelo.", it: "Viene verso di loro; quello che sembra un fascio scende fino a terra." } },
    { s: 112, note: { en: "To the south-west, Sirius, the brightest star, is setting, 11 degrees up: the explanation proposed by Ian Ridpath, 44 degrees from the south Halt gives.", fr: "Au sud-ouest, Sirius, l'étoile la plus brillante, se couche, à 11 degrés de hauteur : l'explication proposée par Ian Ridpath, à 44 degrés du sud que donne Halt.", es: "Al suroeste, Sirio, la estrella más brillante, se pone, a 11 grados de altura: la explicación propuesta por Ian Ridpath, a 44 grados del sur que da Halt.", it: "A sud-ovest, Sirio, la stella più brillante, sta tramontando, a 11 gradi di altezza: la spiegazione proposta da Ian Ridpath, a 44 gradi dal sud che dà Halt." } },
    { s: BASE_FROM_S, note: { en: "04:00. One still hovers over Woodbridge base, 5 to 10 degrees up. Played from the same field, though his party was heading back.", fr: "4 h. L'une plane encore au-dessus de la base de Woodbridge, à 5 ou 10 degrés de hauteur. Jouée depuis le même champ, alors que son groupe rentrait.", es: "4:00. Una sigue suspendida sobre la base de Woodbridge, a 5 o 10 grados de altura. Representada desde el mismo campo, aunque su grupo regresaba.", it: "4:00. Una è ancora sospesa sopra la base di Woodbridge, a 5 o 10 gradi di altezza. Rappresentata dallo stesso campo, benché il suo gruppo rientrasse." } }
  ],
  sources: HALT_SOURCES, others: men(SKY_WALK, [[-2.4, 2.8, -2.2], [3.4, 0.6, -2.9]]), trees: { fromE: FIELD_FROM_E, sideM: 0 }, sound: undefined
}

class RendleshamRecording {
  /** The windows of the farm lit on the first night: which is assumed. */
  private static readonly LIT = ([["left", 1, 1], ["left", 1, 2], ["left", 0, 1], ["behind", 0, 1], ["behind", 0, 2], ["behind", 0, 3]] as const)
    .map(([face, floor, bay]) => ({ face, floor, bay, lit: true, curtains: "sheer", light: { level: "bright", tint: "warm" } }))

  private readonly origin: Point

  constructor(private readonly account: Account) {
    this.origin = account.walk[0]!.at
  }

  private readonly local = (at: Point): { eastM: number, northM: number } => ({ eastM: round(at.e - this.origin.e), northM: round(at.n - this.origin.n) })

  private eye(s: number): { at: Point, eyeM: number, z: number } {
    const { from, to, f, at } = Way.at(this.account.walk, s)
    const eyeM = (from.eyeM ?? 1.6) + ((to.eyeM ?? 1.6) - (from.eyeM ?? 1.6)) * f
    return { at, eyeM, z: Site.ground(at) + eyeM }
  }

  private seen(light: Light, s: number) {
    const { at: eye, z } = this.eye(s)
    const at = Way.at(light.way, s).at
    const away = Math.hypot(at.e - eye.e, at.n - eye.n)
    // The sag of the Earth's surface, less the refraction of the air: 4.4 m at the lighthouse.
    const height = Site.ground(at) + Way.up(light.way, s) + light.heightM / 2 - z - away * away * 0.87 / (2 * 6371000)
    const range = Math.hypot(away, height)
    return {
      aim: { azimuthDeg: round(Site.bearing(eye, at)), altitudeDeg: round(Math.atan2(height, away) / DEG) },
      angular: { widthDeg: round(2 * Math.atan(light.widthM / 2 / range) / DEG, 3), heightDeg: round(2 * Math.atan(light.heightM / 2 / range) / DEG, 3) }
    }
  }

  private static lit({ shows: [from, to], blink }: Light, s: number): boolean {
    if (s < from || s >= to) return false
    return !blink || (s - from + (blink.fromS ?? 0)) % (blink.onS + blink.offS) < blink.onS
  }

  /** The instants a light goes on or off. */
  private switches({ shows: [from, to], blink }: Light): number[] {
    const out = [from, Math.min(to, this.account.durationS)]
    if (blink) for (let s = from - (blink.fromS ?? 0); s < to; s += blink.onS + blink.offS) out.push(s, s + blink.onS)
    return out.filter(s => s >= from && s <= to && s <= this.account.durationS).map(s => round(s, 3))
  }

  private timeline() {
    const { lights, durationS } = this.account
    if (lights.length === 0) return RendleshamRecording.inTheSky()
    const regular = Array.from({ length: Math.floor(durationS / 2) + 1 }, (_, i) => i * 2)
    // A switch is two keyframes a millisecond apart: a light is on or off, never half lit.
    const instants = [...new Set([...regular, ...lights.flatMap(light => [...light.way.map(step => step.s), ...this.switches(light).flatMap(s => s > 0 ? [round(s - 0.001, 3), s] : [s])]), durationS])]
      .filter(s => s <= durationS).sort((a, b) => a - b)
    const keyframes = instants.map(s => ({
      t: Math.round(s * 1000),
      shapes: lights.map(light => {
        const look = this.seen(light, s)
        const lit = RendleshamRecording.lit(light, s)
        const first = s === 0
        const kind = light.outline ? { kind: "polygon", points: light.outline.map(([x, y]) => ({ x: x! * 10, y: y! * 10 })) } : { kind: "oval" }
        return { sourceId: light.id, shape: {
          ...kind, bounds: { x: 0, y: 0, width: 10, height: 10 }, color: light.color, angle: 0, selected: false, title: light.title,
          transparency: lit ? 0 : 1, haloScale: lit ? light.haloScale ?? 1 : 0, brightness: lit ? light.brightness ?? 0 : 0, blur: light.blur ?? 0,
          aim: first && light.aimWhy ? said(look.aim, "derived", light.aimWhy.en, light.aimWhy.fr, light.source) : look.aim,
          angular: first ? said(look.angular, light.sizeWhy === MEMO_SIZE ? "derived" : "assumed", light.sizeWhy.en, light.sizeWhy.fr) : look.angular
        } }
      })
    }))
    return { keyframes, order: lights.map(light => light.id) }
  }

  /** Halt's lights in the sky: directions and nothing else, since what he says of their distance is a guess at night. */
  private static inTheSky() {
    const HALF = [[0, 0.5], [0.07, 0.24], [0.25, 0.06], [0.5, 0], [0.75, 0.06], [0.93, 0.24], [1, 0.5]]
    const FULL = [...HALF, [0.93, 0.76], [0.75, 0.94], [0.5, 1], [0.25, 0.94], [0.07, 0.76]]
    const COLOURS = ["#ffd9d0", "#ff5a48", "#d8ffe0", "#58e07a", "#d6e2ff", "#5c8cff"]
    const north: Text = { en: "A light in the north", fr: "Une lumière au nord", es: "Una luz al norte", it: "Una luce a nord" }
    const south: Text = { en: "The light in the south", fr: "La lumière au sud", es: "La luz al sur", it: "La luce a sud" }
    const overBase: Text = { en: "The light over the base", fr: "La lumière au-dessus de la base", es: "La luz sobre la base", it: "La luce sopra la base" }
    const ray: Text = { en: "What appears to be a beam", fr: "Ce qui semble être un faisceau", es: "Lo que parece un haz", it: "Quello che sembra un fascio" }
    const instants = Array.from({ length: 321 }, (_, i) => i / 2)
    const keyframes = instants.map((s, i) => {
      const shape = (id: string, title: Text, points: number[][], color: string, azimuthDeg: number, altitudeDeg: number, widthDeg: number, heightDeg: number, on: boolean, why?: Why, sizeWhy?: Why) => ({ sourceId: id, shape: {
        kind: "polygon", points: points.map(([x, y]) => ({ x: x! * 10, y: y! * 10 })), bounds: { x: 0, y: 0, width: 10, height: 10 }, color, angle: 0, selected: false, title,
        transparency: on ? id === "beam" ? 0.5 : 0 : 1, haloScale: on && id !== "beam" ? 1.2 : 0, brightness: on && id !== "beam" ? 0.35 : 0, blur: id === "beam" ? 0.5 : 0.1,
        aim: s === 0 && why ? said({ azimuthDeg, altitudeDeg }, "stated", why.en, why.fr, TAPE) : { azimuthDeg: round(azimuthDeg), altitudeDeg: round(altitudeDeg) },
        angular: s === 0 && sizeWhy ? said({ widthDeg, heightDeg }, "assumed", sizeWhy.en, sizeWhy.fr) : { widthDeg: round(widthDeg, 3), heightDeg: round(heightDeg, 3) }
      } })
      // "Dancing about", "sharp, angular movements": a new place every second and a half, held for a while. ASSUMED: how far.
      const dance = (seed: number) => {
        const step = Math.floor(s / 1.5) + seed
        const [x, y] = [Math.sin(step * 12.9898) * 43758.5453, Math.sin(step * 78.233) * 12543.123]
        return s === 0 ? [0, 0] : [(x - Math.floor(x) - 0.5) * 1.6, (y - Math.floor(y) - 0.5) * 0.9]
      }
      const [a, b] = [dance(3), dance(41)]
      const full = s >= 24
      const leaving = s < 40 ? 1 : Math.max(0.45, 1 - (s - 40) / 30)
      const points = full ? FULL : HALF.concat([[0.75, 0.5], [0.5, 0.5], [0.25, 0.5]], [[0.12, 0.5], [0.06, 0.5]])
      const near = s < 68 ? 0 : s < 78 ? (s - 68) / 10 : s < 98 ? 1 : Math.max(0, 1 - (s - 98) / 10)
      const beam = s >= 78 && s < 96
      const size = 0.35 + near * 0.55
      const why: Why = { en: "\"about 10 degrees horizon, directly north\"; how far apart is not told", fr: "« à environ 10 degrés de l'horizon, plein nord » ; leur écart n'est pas dit" }
      const assumed: Why = { en: "seen through a lens of 8 to 10 power (memorandum): a third of a degree to the naked eye is assumed, for their shape to show", fr: "vues dans une optique grossissant 8 à 10 fois (mémo) : un tiers de degré à l'œil nu est supposé, pour que leur forme se voie" }
      return { t: s * 1000, shapes: [
        shape("beam", ray, [[0.35, 0], [0.65, 0], [1, 1], [0, 1]], "#e8f0ff", 180, 4.6, 0.5, 9.2, beam),
        shape("north-1", north, points, COLOURS[i % 6]!, 355 + a[0]!, 10 + a[1]!, 0.35 * leaving, 0.35 * leaving, true, why, assumed),
        shape("north-2", { ...north, en: "The other light in the north", fr: "L'autre lumière au nord", es: "La otra luz al norte", it: "L'altra luce a nord" }, points, COLOURS[(i + 3) % 6]!, 5 + b[0]!, 10 + b[1]!, 0.35 * leaving, 0.35 * leaving, true, why, assumed),
        shape("south", south, FULL, COLOURS[(i * 5 + 1) % 6]!, 180, 10 - near * 0.4, size, size, s >= 50),
        shape("base", overBase, FULL, COLOURS[(i * 5 + 2) % 6]!, BASE_DEG + a[0]!, 7.5 + a[1]!, 0.35, 0.35, s >= BASE_FROM_S,
          { en: "\"over the Woodbridge base at about 5-10 degrees off the horizon\"; the bearing is that of the base's near end from this field", fr: "« au-dessus de la base de Woodbridge, à environ 5-10 degrés de l'horizon » ; la direction est celle de l'extrémité la plus proche de la base depuis ce champ" }, assumed)
      ] }
    })
    return { keyframes, order: ["beam", "north-1", "north-2", "south", "base"] }
  }

  private look(target: Account["gaze"][number]["to"], s: number) {
    if (typeof target !== "string") return target
    return this.seen(this.account.lights.find(light => light.id === target)!, s).aim
  }

  private observerTrack() {
    const { walk, gaze, durationS, fovDeg } = this.account
    const instants = [...new Set([...walk.map(stand => stand.s), ...gaze.map(({ s }) => s), ...Array.from({ length: Math.floor(durationS / 2) + 1 }, (_, i) => i * 2)])].sort((a, b) => a - b)
    return { keyframes: instants.map(s => {
      const next = Math.max(1, gaze.findIndex(look => look.s >= s))
      const [from, to] = [gaze[next - 1]!, gaze[next]!]
      const f = Math.min(1, Math.max(0, (s - from.s) / (to.s - from.s)))
      const [a, b] = [this.look(from.to, s), this.look(to.to, s)]
      const turn = ((b.azimuthDeg - a.azimuthDeg + 540) % 360) - 180
      const { at, eyeM } = this.eye(s)
      return { t: s * 1000, pose: { ...Site.place(at), elevationM: round(eyeM - 1.6), headingDeg: round((a.azimuthDeg + turn * f + 360) % 360), pitchDeg: round(a.altitudeDeg + (b.altitudeDeg - a.altitudeDeg) * f + 1), fovDeg } }
    }) }
  }

  private bodies() {
    return this.account.lights.map(light => {
      const keys: Record<string, unknown>[] = []
      const instants = [...new Set([0, ...light.way.map(step => step.s), ...this.switches(light).flatMap(s => s > 0 ? [round(s - 0.001, 3), s] : [s])])].sort((a, b) => a - b)
      for (const s of instants) {
        const lit = RendleshamRecording.lit(light, s)
        keys.push({ t: Math.round(s * 1000), present: lit, ...this.local(Way.at(light.way, s).at), altitudeAboveGroundM: round(Way.up(light.way, s)) })
      }
      const { widthM, heightM } = light
      keys[0]!.sizeM = { widthM, lengthM: widthM, heightM }
      keys[0]!.appearance = { color: light.color, haloScale: light.haloScale ?? 1, luminanceCdM2: said(light.cdM2, "assumed", "nobody measured it: a lamp's, by night", "personne ne l'a mesurée : celle d'une lampe, de nuit") }
      return { id: `${light.id}-body`, title: light.title, explains: [light.id], model: { id: light.model }, track: keys }
    })
  }

  private decor() {
    const { others, walk, night } = this.account
    const people = others.map(({ id, title, walk: way, sighting }) => ({
      id, kind: "observer", title, ...(sighting ? { sighting } : {}), ...this.local(way[0]!.at), headingDeg: 95, sizeM: { heightM: 1.83 }, model: { id: "makehuman-man-jacket" },
      track: way.map(({ s, at }, i) => {
        const to = way[i + 1] ?? way[i]!
        const moves = Math.hypot(to.at.e - at.e, to.at.n - at.n) > 0.5
        return { t: s * 1000, ...this.local(at), headingDeg: round(moves ? Site.bearing(at, to.at) : this.account === HALT_SKY ? s < 55 ? 0 : 180 : 95, 1) }
      })
    }))
    // The middle of the model, 2 m east and 3.3 m north of where the map's plan of the farm was read from; its walls run 1.8 degrees west of north.
    const farm = {
      id: "farm", kind: "building", title: { en: "Farmhouse, Capel Green", fr: "Ferme, Capel Green", es: "Granja, Capel Green", it: "Fattoria, Capel Green" },
      note: {
        en: "Rebuilt from its plan on OpenStreetMap and from a photograph Ian Ridpath took of it from the edge of the wood, years after 1980. The windows of the sides it does not show are assumed. Lit on the first night: \"a lit up farm house\" (Cabansag); which windows is not said: here those of the gable and the glazed door, seen from the wood, and the ground floor on the south. Nothing is said of it on Halt's night.",
        fr: "Reconstruite d'après son plan sur OpenStreetMap et une photographie prise par Ian Ridpath depuis la lisière, des années après 1980. Les fenêtres des côtés qu'elle ne montre pas sont supposées. Éclairée la première nuit : « une ferme éclairée » (Cabansag) ; quelles fenêtres n'est pas dit : ici celles du pignon et la porte vitrée, vues du bois, et le rez-de-chaussée au sud. Rien n'en est dit la nuit de Halt.",
        es: "Reconstruida según su plano en OpenStreetMap y una fotografía tomada por Ian Ridpath desde el lindero, años después de 1980. Las ventanas de los lados que no muestra son supuestas. Iluminada la primera noche: «una granja iluminada» (Cabansag); no se dice qué ventanas: aquí las del hastial y la puerta acristalada, vistas desde el bosque, y la planta baja al sur. Nada se dice de ella la noche de Halt.",
        it: "Ricostruita dalla sua pianta su OpenStreetMap e da una fotografia scattata da Ian Ridpath dal margine del bosco, anni dopo il 1980. Le finestre dei lati che non mostra sono supposte. Illuminata la prima notte: «una fattoria illuminata» (Cabansag); quali finestre non è detto: qui quelle del frontone e la porta a vetri, viste dal bosco, e il piano terra a sud. Nulla se ne dice la notte di Halt."
      },
      ...this.local({ e: FARM.e + 2, n: FARM.n + 3.3 }), headingDeg: 358.2, sizeM: { widthM: 18.9, lengthM: 13.51, heightM: 7.93 },
      model: { id: "ufoathome-capel-green-farm" }, ...(night === 1 ? { facade: { windows: RendleshamRecording.LIT } } : {})
    }
    const lighthouse = {
      id: "orfordness", kind: "building", title: { en: "Lighthouse of Orfordness", fr: "Phare d'Orfordness", es: "Faro de Orfordness", it: "Faro di Orfordness" },
      note: {
        en: "Lit on both nights: a white flash every 5 s, 5 million candelas (Trinity House, December 1980). 30 m high, 8.6 km from the edge of the wood. Its outline and its two red bands are those of photographs; its lamp is 28 m above mean high water. Its three lenses turn, once in 15 s: each beam goes by in about a tenth of a second, from the width that its power and its 3 kW lamp give it. The faint glow between two flashes is assumed.",
        fr: "Allumé les deux nuits : un éclat blanc toutes les 5 s, 5 millions de candelas (Trinity House, décembre 1980). 30 m de haut, à 8,6 km de la lisière. Sa silhouette et ses deux bandes rouges sont celles de photographies ; sa lampe est à 28 m au-dessus de la pleine mer moyenne. Ses trois lentilles tournent, en 15 s : chaque faisceau passe en un dixième de seconde environ, d'après la largeur que lui donnent sa puissance et sa lampe de 3 kW. La faible lueur entre deux éclats est supposée.",
        es: "Encendido las dos noches: un destello blanco cada 5 s, 5 millones de candelas (Trinity House, diciembre de 1980). 30 m de altura, a 8,6 km del lindero. Su silueta y sus dos franjas rojas son las de fotografías; su lámpara está a 28 m sobre la pleamar media. Sus tres lentes giran, en 15 s: cada haz pasa en una décima de segundo más o menos, según la anchura que le dan su potencia y su lámpara de 3 kW. El débil resplandor entre dos destellos es supuesto.",
        it: "Acceso entrambe le notti: un lampo bianco ogni 5 s, 5 milioni di candele (Trinity House, dicembre 1980). Alto 30 m, a 8,6 km dal margine del bosco. La sagoma e le due fasce rosse sono quelle di fotografie; la lampada è a 28 m sopra l'alta marea media. Le sue tre lenti girano, in 15 s: ogni fascio passa in circa un decimo di secondo, secondo la larghezza che gli danno la sua potenza e la sua lampada da 3 kW. Il debole chiarore tra due lampi è supposto."
      },
      ...this.local(LIGHTHOUSE), headingDeg: 274, sizeM: { heightM: LIGHTHOUSE.heightM }, model: { id: "dylanheyes-lighthouse-orfordness" }, lights: [RendleshamRecording.lamp()]
    }
    return [lighthouse, farm, ...people, ...(walk.length > 0 ? Wood.of(this.account, this.local) : [])]
  }

  /** The lamp of the lighthouse: 5 million candelas over the 100 of an ordinary navigation light. */
  /**
   * Three giant rotating Fresnel lenses (Ridpath, who photographed them), and a flash every 5 s: a turn in 15 s. How wide their beams were is DERIVED: the
   * light of a filament lamp of 3 kW (some 60 000 lm, of which the lenses are taken to gather half), shared by three beams of 5 million candelas, fills
   * 2.4 degrees each way. At 24 degrees a second a flash rises and falls in 0.1 s, between its halves. The glow between two flashes is
   * ASSUMED: the lenses' glass is taken to send back some 8% of the light, half of which leaves scattered all round, some 200 candelas.
   */
  static lamp() {
    return { id: "lamp", offsetM: { x: 0, y: LIGHTHOUSE.lampM - LIGHTHOUSE.heightM / 2, z: 2.8 }, color: "#fff6e4", intensity: 50000, radiusM: 0.9, pattern: { kind: "rotating", turnsPerMinute: 4, beams: 3, widthDeg: 2.4, glow: 0.00004 } as RotatingPattern }
  }

  private weather() {
    const first = this.account.night === 1
    const sky = this.account === HALT_SKY
    const [cover, low, high, dir, speed, temperatureC, humidity] = first ? [0.99, 0, 0.97, 262, 7.1, 2.7, 0.79] : sky ? [0.19, 0, 0, 254, 4.7, 1.1, 0.86] : [0.03, 0.02, 0, 260, 4.6, 1.2, 0.87]
    return { keyframes: [{ t: 0, weather: {
      cloudCover: said(cover, "established", first ? "ERA5 at 03:00: 99 % of cloud, high and middle, none low, no rain" : `ERA5 at ${sky ? "03" : "02"}:00: ${sky ? 19 : 3} % of cloud, no rain`, first ? "ERA5 à 3 h : 99 % de nuages, hauts et moyens, aucun bas, pas de pluie" : `ERA5 à ${sky ? 3 : 2} h : ${sky ? 19 : 3} % de nuages, pas de pluie`),
      lowerCloudCover: low, highCloudCover: high, cloudDarkness: 0.15, cloudBaseM: first ? 7000 : 3500, relativeHumidity: humidity, temperatureC, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: dir, windSpeed: speed, storm: false
    } }] }
  }

  base(): Record<string, unknown> {
    const { time, night, timeWhy, timeSource, durationS, place, placeWhy } = this.account
    const day = night === 1 ? "1980-12-26" : "1980-12-28"
    return {
      version: 5, time: said(time, night === 1 ? "derived" : "stated", timeWhy.en, timeWhy.fr, timeSource), utcOffsetHours: 0, timeZone: "Europe/London",
      durationSeconds: said(durationS, "assumed", "told in a few minutes: the pace of the scenes is supposed", "raconté en quelques minutes : le rythme des scènes est supposé"),
      place: said({ name: "Rendlesham", locations: [Site.place(this.origin)] }, "derived", placeWhy.en, placeWhy.fr, night === 1 ? ROUTE : MAP),
      instrument: "eye",
      weatherSource: { id: "era5", name: "ERA5 (Open-Meteo)", url: `https://archive-api.open-meteo.com/v1/archive?latitude=52.089&longitude=1.448&start_date=${day}&end_date=${day}&hourly=cloud_cover%2Ccloud_cover_low%2Ccloud_cover_mid%2Ccloud_cover_high%2Cprecipitation%2Cwind_speed_10m%2Cwind_direction_10m%2Ctemperature_2m%2Crelative_humidity_2m&wind_speed_unit=ms&timezone=UTC` },
      weatherTrack: this.weather(), observerTrack: this.observerTrack(), timeline: this.timeline(), decor: this.decor()
    }
  }

  json(): Record<string, unknown> {
    const { key, id, observer, description, summaryS, milestones, sources, reading, durationText, ageYears, sound, night } = this.account
    return {
      ...this.base(), id: `${night === 1 ? "1980-12-26" : "1980-12-28"}-${id}${key === "halt-sky" ? "-sky" : ""}`,
      ...(durationText ? { durationText } : {}), observer: { id, title: observer }, description, summaryTime: summaryS,
      tags: ["military", ...(night === 1 ? ["close encounter", "trace"] : key === "halt" ? ["trace"] : ["light beam"])],
      sources, account: { ...(ageYears ? { observerAgeYears: ageYears } : {}), observerOccupation: "United States Air Force", physicalTraces: [] },
      ...(sound ? { soundTrack: { keyframes: sound.map(({ t, ...rest }) => ({ t: t * 1000, sound: rest })) } } : {}),
      milestones: milestones.map(({ s, note }, i) => ({ t: s * 1000, label: "ABCDEF"[i], note })),
      ...(reading ? { witnessReading: { title: reading, bodies: this.bodies() } } : {})
    }
  }

  /** The lighthouse for a light of an account: Vince Thurkettle's and Ian Ridpath's reading (1983), and Philip Klass's. */
  static lighthouseReading(account: Account, explains: string, en: string, fr: string): Record<string, unknown> {
    const recording = new RendleshamRecording(account)
    // Its five million candelas over the disc of its lantern: a body that states its luminance dazzles as it did.
    const luminanceCdM2 = Math.round(5e6 / (Math.PI * 1.5 * 1.5))
    // On the side of the tower they see it from: inside its walls, the tower would hide it.
    const place = { ...recording.local({ e: LIGHTHOUSE.e - 6, n: LIGHTHOUSE.n }), altitudeAboveGroundM: LIGHTHOUSE.lampM - 1.5 }
    // Each beam as it goes by, as the lamp of the scenery turns (see RotatingBeam): the tower's front faces them, so one is on them every 5 s from the start.
    const beam = RendleshamRecording.lamp().pattern
    const keys = Array.from({ length: Math.ceil(account.durationS / 5) + 1 }, (_, i) => [-200, -120, -80, -50, -25, 0, 25, 50, 80, 120, 200].map(ms => i * 5000 + ms)).flat()
    const track = keys.filter(t => t >= 0 && t <= account.durationS * 1000).map((t, i) => ({
      t, ...place, present: true, ...(i === 0 ? { sizeM: { widthM: 3, lengthM: 3, heightM: 3 } } : {}),
      appearance: { color: "#fff6e4", luminanceCdM2: round(luminanceCdM2 * RotatingBeam.shareAt(beam, t), 1) }
    }))
    return recording.reading("lighthouse", { en: "The lighthouse of Orfordness, 8.6 km away", fr: "Le phare d'Orfordness, à 8,6 km", es: "El faro de Orfordness, a 8,6 km", it: "Il faro di Orfordness, a 8,6 km" }, [{
      id: "lighthouse", title: { en: "Lantern of the lighthouse", fr: "Lanterne du phare", es: "Linterna del faro", it: "Lanterna del faro" }, explains: [explains], model: { id: "sphere" },
      track: said(track, "established", en, fr, TRINITY)
    }])
  }

  /** The stars for Halt's lights in the sky: Ian Ridpath's reading. Where each stood that night at that hour, and as bright as it is. */
  static starsReading(): Record<string, unknown> {
    const recording = new RendleshamRecording(HALT_SKY)
    const DISTANCE_M = 20000
    const star = (id: string, explains: string, title: Text, azimuthDeg: number, altitudeDeg: number, magnitude: number, color: string) => {
      // The illuminance of its magnitude (zero point -14.18, lux), less a magnitude and a half for the air so near the horizon, given by a 2 m sphere.
      const candela = Math.pow(10, -0.4 * (magnitude + 1.5 + 14.18)) * DISTANCE_M * DISTANCE_M
      return { id, title, explains: [explains], model: { id: "sphere" }, track: said(
        [{ t: 0, azimuthDeg, altitudeDeg, distanceM: DISTANCE_M, sizeM: { widthM: 2, lengthM: 2, heightM: 2 }, appearance: { color, luminanceCdM2: round(candela / Math.PI, 1) } }], "established",
        "Its place in the sky at 03:05, computed. A star has no distance: 20 km only stands for \"very far\", its size and luminance for its brightness. Its colours and its movements would be the twinkling of a low star and the wandering of a still light watched in the dark (I. Ridpath).",
        "Sa place dans le ciel à 3 h 05, calculée. Une étoile n'a pas de distance ici : 20 km tient lieu de « très loin », sa taille et sa luminance, de son éclat. Ses couleurs et ses mouvements seraient la scintillation d'une étoile basse et l'errance d'une lumière fixe regardée dans le noir (I. Ridpath).",
        { document: { en: "I. Ridpath, What were the other lights seen by Colonel Halt?", fr: "I. Ridpath, What were the other lights seen by Colonel Halt?" }, url: `${RIDPATH}rendlesham3.html` }) }
    }
    const same = (name: string): Text => ({ en: name, fr: name, es: name, it: name })
    return recording.reading("stars", { en: "Three bright stars: Deneb, Vega and Sirius", fr: "Trois étoiles brillantes : Deneb, Véga et Sirius", es: "Tres estrellas brillantes: Deneb, Vega y Sirio", it: "Tre stelle brillanti: Deneb, Vega e Sirio" }, [
      star("deneb", "north-1", same("Deneb"), 10, 8, 1.25, "#f2f4ff"), star("vega", "north-2", { ...same("Vega"), fr: "Véga" }, 34, 9, 0.03, "#dfe8ff"),
      star("sirius", "south", { ...same("Sirius"), es: "Sirio", it: "Sirio" }, 222, 12, -1.46, "#dce8ff")
    ])
  }

  /**
   * The patrol car of Kevin Conde's prank, for the light over the base: where the BBC sets it (Inside Out, 30 June 2003). Its lights are where a car's are, at
   * the height of its roof, and whatever stands between hides them. ASSUMED: how bright each was.
   */
  static carReading(): Record<string, unknown> {
    const recording = new RendleshamRecording(HALT_SKY)
    const [from, to] = [BASE_FROM_S * 1000, HALT_SKY.durationS * 1000]
    const en = "Kevin Conde, security policeman of the base, said in 2003 that he had driven a 1979 Plymouth Volaré in circles near the East Gate, out of the guard's sight, its red and blue emergency lights on and white lamps pointed up through the mist, as a prank on that guard. The BBC sets it at 03:30 that night and matches it to red, white and blue lights Halt would have named over Woodbridge, words the transcript of the tape does not have. Against it: a car stands on the ground, behind the wood, not 5 to 10 degrees up; no fog is recorded that night; his versions differ (coloured lenses on a spotlight, a drive through the forest); it explains neither the lights in the north nor the one in the south; and he later wrote that his prank had probably been played during an exercise, so not at Christmas, a strong sign that it is not the source of this incident."
    const fr = "Kevin Conde, policier de sécurité de la base, a dit en 2003 avoir roulé en cercles dans une Plymouth Volaré de 1979 près de la porte Est, hors de vue de la sentinelle, feux d'urgence rouges et bleus allumés et lampes blanches pointées en l'air dans la brume, pour lui faire une farce. La BBC la place à 3 h 30 cette nuit-là et la rapproche de lumières rouge, blanche et bleue que Halt aurait dites au-dessus de Woodbridge, mots que la transcription de la bande n'a pas. Contre elle : une voiture est au sol, derrière le bois, pas à 5 ou 10 degrés de hauteur ; aucun brouillard n'est relevé cette nuit-là ; ses versions diffèrent (lentilles de couleur sur un projecteur, trajet à travers la forêt) ; elle n'explique ni les lumières du nord ni celle du sud ; et il a écrit plus tard que sa farce avait sans doute eu lieu pendant un exercice, donc pas à Noël, forte indication qu'elle n'est pas la source de cet incident."
    const source: ValueSource = { document: { en: "BBC Inside Out, Rendlesham: UFO hoax, 30 June 2003; RR0 case file", fr: "BBC Inside Out, Rendlesham: UFO hoax, 30 juin 2003 ; dossier RR0" }, url: "https://www.bbc.co.uk/insideout/east/series3/rendlesham_ufos.shtml" }
    // Round and round, a circle of 12 m in 10 s. A revolving lamp shows a quarter of each second, the red and the blue in turn; the white one is held.
    const lamp = (id: string, title: Text, color: string, candela: number, quarter?: number) => {
      const place = { ...recording.local(RUNWAY_END), altitudeAboveGroundM: 1.5 }
      const keys: Record<string, unknown>[] = [{ t: 0, present: false, ...place, sizeM: { widthM: 0.2, lengthM: 0.2, heightM: 0.2 }, appearance: { color, luminanceCdM2: Math.round(candela / (Math.PI * 0.01)) } }]
      for (let i = 0; from + i * 250 <= to; i++) {
        const turn = i / 40 * 2 * Math.PI
        const at = recording.local({ e: RUNWAY_END.e + 12 * Math.cos(turn), n: RUNWAY_END.n + 12 * Math.sin(turn) })
        keys.push({ t: from + i * 250, present: quarter === undefined || i % 4 === quarter, ...at, altitudeAboveGroundM: 1.5 })
      }
      return { id, title, explains: ["base"], model: { id: "sphere" }, track: said(keys, "assumed", en, fr, source) }
    }
    return recording.reading("patrol-car", { en: "The lights of a patrol car on the base, a prank", fr: "Les feux d'une voiture de patrouille sur la base, une farce", es: "Las luces de un coche patrulla en la base, una broma", it: "Le luci di un'auto di pattuglia sulla base, uno scherzo" }, [
      lamp("car-red", { en: "Red emergency light", fr: "Feu d'urgence rouge", es: "Luz de emergencia roja", it: "Lampeggiante rosso" }, "#ff2a1c", 3000, 0),
      lamp("car-blue", { en: "Blue emergency light", fr: "Feu d'urgence bleu", es: "Luz de emergencia azul", it: "Lampeggiante blu" }, "#3a62ff", 1000, 2),
      lamp("car-white", { en: "White lamp", fr: "Lampe blanche", es: "Lámpara blanca", it: "Lampada bianca" }, "#fff4e0", 2000)
    ])
  }

  /**
   * The police car of the first night, for the blue light of Penniston's way back: James McGaha's reading, and Ian Ridpath's. It goes along a track of the
   * wood during all of that way back, at 10 m/s, and what stands between hides it. ASSUMED: all of its way, and how bright its lights were.
   */
  static policeReading(): Record<string, unknown> {
    const recording = new RendleshamRecording(PENNISTON)
    const [fromS, toS, speedMPerS] = [150, PENNISTON.durationS, 10]
    const along = (m: number): Point => {
      for (let i = 1; i < POLICE_TRACK.length; i++) {
        const [a, b] = [POLICE_TRACK[i - 1]!, POLICE_TRACK[i]!]
        const length = Math.hypot(b.e - a.e, b.n - a.n)
        if (m <= length) return { e: a.e + (b.e - a.e) * m / length, n: a.n + (b.n - a.n) * m / length }
        m -= length
      }
      return POLICE_TRACK[POLICE_TRACK.length - 1]!
    }
    const en = "James McGaha, who went over the ground and spoke to people there, recalls that a police car, a blue light on its roof and others at the back, drove the dirt roads of the wood that night. Ian Ridpath too gives a police car for the blue light of the way back. Its log has the airmen's call at 04:11, then 04:17, 04:39 and 05:13 for the patrol: 04:11 is the call, not the car in the wood. So it can only stand for the blue light seen on the left on the way back, not for the lights they had walked towards since three o'clock, before anybody called; and only if they came back late enough, an hour nobody wrote down. It was some 350 m off, behind the trees, where he says a streak of a few seconds. The two policemen reported no light but the lighthouse's, and none of the airmen's statements speaks of a police car. ASSUMED: the track, the speed, the moment, how bright the lights were and that the rear ones were red."
    const fr = "James McGaha, qui a parcouru les lieux et interrogé des gens sur place, rappelle qu'une voiture de police, gyrophare bleu sur le toit et d'autres feux à l'arrière, a roulé cette nuit-là sur les pistes du bois. Ian Ridpath propose lui aussi une voiture de police pour la lumière bleue du retour. Le registre de la police porte l'appel des militaires à 4 h 11, puis 4 h 17, 4 h 39 et 5 h 13 pour la patrouille : 4 h 11 est l'appel, pas la voiture dans le bois. Elle ne peut donc valoir que pour la lumière bleue vue à gauche au retour, pas pour celles vers lesquelles ils marchaient depuis trois heures, avant tout appel ; et seulement s'ils sont rentrés assez tard, à une heure que personne n'a notée. Elle était à quelque 350 m, derrière les arbres, là où il dit un passage de quelques secondes. Les deux policiers n'ont signalé d'autre lumière que celle du phare, et aucune déposition des militaires ne parle d'une voiture de police. SUPPOSÉS : la piste, la vitesse, le moment, l'intensité des feux et le rouge de ceux de l'arrière."
    const source: ValueSource = { document: { en: "Suffolk Constabulary, station record of 26 December 1980 (I. Ridpath); James McGaha, RR0 case file", fr: "Suffolk Constabulary, registre du 26 décembre 1980 (I. Ridpath) ; James McGaha, dossier RR0" }, url: `${RIDPATH}download/unusuallights.pdf` }
    // A revolving blue lamp of the time, seen twice a second; the rear lamps are held.
    const lamp = (id: string, title: Text, color: string, candela: number, up: number, turns: boolean) => {
      const keys: Record<string, unknown>[] = [{ t: 0, present: false, ...recording.local(POLICE_TRACK[0]!), altitudeAboveGroundM: up, sizeM: { widthM: 0.2, lengthM: 0.2, heightM: 0.2 }, appearance: { color, luminanceCdM2: Math.round(candela / (Math.PI * 0.01)) } }]
      for (let i = 0; fromS + i / 8 <= toS; i++) keys.push({ t: (fromS + i / 8) * 1000, present: !turns || i % 4 === 0, ...recording.local(along(i / 8 * speedMPerS)), altitudeAboveGroundM: up })
      return { id, title, explains: ["streak"], model: { id: "sphere" }, track: said(keys, "assumed", en, fr, source) }
    }
    return recording.reading("police-car", { en: "The blue light of a police car in the wood", fr: "Le gyrophare bleu d'une voiture de police dans le bois", es: "La luz azul de un coche de policía en el bosque", it: "Il lampeggiante blu di un'auto della polizia nel bosco" }, [
      lamp("police-blue", { en: "Blue light on the roof", fr: "Gyrophare bleu sur le toit", es: "Luz azul en el techo", it: "Lampeggiante blu sul tetto" }, "#3a62ff", 1000, 1.5, true),
      lamp("police-rear", { en: "Rear lights", fr: "Feux arrière", es: "Luces traseras", it: "Luci posteriori" }, "#ff2a1c", 10, 0.8, false)
    ])
  }

  private reading(id: string, title: Text, bodies: object[]): Record<string, unknown> {
    return { ...this.base(), id: `${this.json().id}-interpretation-${id}`, interpretation: { title, bodies } }
  }
}

/** An interview held years after, told in the third person: its words belong to who published them. Each passage is set against the moment of the scene it is about. */
interface LaterInterview { id: string, of: string | string[], time: string, medium: string, witness: string, page: string, title: Text, summary: Text, basis: string, sources: object[], passages: { of?: string, at: number, text: string }[] }

class RendleshamInterviews {
  static readonly ALL: LaterInterview[] = [
    {
      id: "halt-omni-1994", of: ["halt", "halt-sky"], time: "1994-04", medium: "other", witness: "Charles Halt", page: "time/1/9/9/4/04/Rayl_BaffledAtBentwaters/",
      title: { en: "Charles Halt to Salley Rayl, Omni", fr: "Charles Halt à Salley Rayl, Omni", es: "Charles Halt a Salley Rayl, Omni", it: "Charles Halt a Salley Rayl, Omni" },
      summary: {
        en: "Retired, over thirteen years after. The red light becomes oval, dripping like molten metal, and bursts into five white objects; there are three objects in the north, about 20 degrees up, where the tape says two, at 10 degrees; the beam comes down at their feet.",
        fr: "À la retraite, plus de treize ans après. La lumière rouge devient ovale, laisse couler comme du métal en fusion et éclate en cinq objets blancs ; il y a trois objets au nord, à environ 20 degrés de hauteur, là où la bande en dit deux, à 10 degrés ; le faisceau descend à leurs pieds.",
        es: "Ya retirado, más de trece años después. La luz roja se vuelve ovalada, gotea como metal fundido y estalla en cinco objetos blancos; hay tres objetos al norte, a unos 20 grados de altura, donde la cinta dice dos, a 10 grados; el haz baja hasta sus pies.",
        it: "In pensione, oltre tredici anni dopo. La luce rossa diventa ovale, gocciola come metallo fuso e scoppia in cinque oggetti bianchi; ci sono tre oggetti a nord, a circa 20 gradi di altezza, dove il nastro ne dice due, a 10 gradi; il fascio scende ai loro piedi."
      },
      basis: "from the French translation held by rr0.org",
      sources: [
        {"title": "Baffled at Bentwaters", "authors": ["Rayl, A. J. S."], "publication": {"publisher": "Omni", "time": "1994-04"}},
        { title: { en: "French translation of the interview", fr: "Traduction française de l'interview", es: "Traducción francesa de la entrevista", it: "Traduzione francese dell'intervista" }, publication: { publisher: "rr0.org" }, url: "https://rr0.org/science/crypto/ufo/enquete/dossier/Bentwaters/" },
        { title: { en: "Summary and comparison with 1980-1981 (in French)", fr: "Résumé et comparaison avec 1980-1981", es: "Resumen y comparación con 1980-1981 (en francés)", it: "Riassunto e confronto con il 1980-1981 (in francese)" }, publication: { publisher: "rr0.org" }, url: "https://rr0.org/time/1/9/9/4/04/Rayl_BaffledAtBentwaters/" }
      ],
      passages: [
        { of: "halt", at: 0, text: "He says they knew where the lighthouse's beam came from: the south-east. The red light appears to the east, oval, with a dark centre." },
        { of: "halt", at: 60, text: "It seems to drip like molten metal, then parts into five white objects." },
        { of: "halt-sky", at: 0, text: "Three white elliptical objects in the north, about 20 degrees up." },
        { of: "halt-sky", at: 24, text: "They turn from elliptical to round." },
        { of: "halt-sky", at: 76, text: "The one from the south stops and sends a narrow beam down at their feet." }
      ]
    },
    {
      id: "halt-msn-1997", of: ["halt", "halt-sky"], time: "1997-05-13", medium: "chat", witness: "Charles Halt", page: "time/1/9/9/7/05/13/Halt_RaylInterview/",
      title: { en: "Charles Halt to Salley Rayl, Microsoft Network", fr: "Charles Halt à Salley Rayl, Microsoft Network", es: "Charles Halt a Salley Rayl, Microsoft Network", it: "Charles Halt a Salley Rayl, Microsoft Network" },
      summary: {
        en: "Online. He sets the red light nearly in line with a farmhouse, straight ahead: Ian Ridpath found from it where he stood, and the lighthouse in that same line. Three objects in the north, and beams near the weapons store, which the man on duty there says he never saw or heard of.",
        fr: "En ligne. Il situe la lumière rouge presque dans l'alignement d'une ferme, droit devant : Ian Ridpath en a retrouvé l'endroit où il se tenait, et le phare dans ce même alignement. Trois objets au nord, et des faisceaux près du dépôt d'armes, dont l'homme de service là-bas dit n'avoir rien vu ni entendu.",
        es: "En línea. Sitúa la luz roja casi alineada con una granja, justo delante: Ian Ridpath halló a partir de ello dónde estaba, y el faro en esa misma línea. Tres objetos al norte, y haces cerca del depósito de armas, de los que el hombre de servicio allí dice no haber visto ni oído nada.",
        it: "In linea. Colloca la luce rossa quasi allineata con una fattoria, dritto davanti: Ian Ridpath ne ha ricavato dove si trovava, e il faro su quella stessa linea. Tre oggetti a nord, e fasci vicino al deposito di armi, di cui l'uomo in servizio laggiù dice di non aver visto né sentito nulla."
      },
      basis: "from the passages quoted by Ian Ridpath, The Skeptic and Usenet, the page itself being lost",
      sources: [
        {"title": "The Rendlesham Forest UFO case", "authors": ["Ridpath, Ian"], "url": "https://www.ianridpath.com/ufo/rendlesham2.html"},
        {"title": "From the archive: The Truth about Rendlesham", "publication": {"publisher": "The Skeptic", "time": "2023-01"}, "url": "https://www.skeptic.org.uk/2023/01/from-the-archive-the-truth-about-rendlesham/"},
        {"title": "Rendlesham", "publication": {"publisher": "alt.alien.visitors"}, "url": "https://groups.google.com/g/alt.alien.visitors/c/oEWjHHRklQ4"},
        { title: { en: "Summary and comparison with 1980-1981 (in French)", fr: "Résumé et comparaison avec 1980-1981", es: "Resumen y comparación con 1980-1981 (en francés)", it: "Riassunto e confronto con il 1980-1981 (in francese)" }, publication: { publisher: "rr0.org" }, url: "https://rr0.org/time/1/9/9/7/05/13/Halt_RaylInterview/" }
      ],
      passages: [
        { of: "halt", at: 46, text: "The light is nearly in line with a farmhouse, straight ahead." },
        { of: "halt-sky", at: 0, text: "Three objects in the north, with lights of several colours: still at first, then fast, at sharp angles." },
        { of: "halt-sky", at: 58, text: "A round one comes from the south at high speed." },
        { of: "halt-sky", at: 76, text: "It stops overhead; its thin beam, the same width all along, lights the ground some ten feet from them, then goes out at once." }
      ]
    },
    {
      id: "penniston-msn-1997", of: "penniston", time: "1997", medium: "other", witness: "Jim Penniston", page: "time/1/9/9/7/Penniston_RaylInterview/",
      title: { en: "Jim Penniston to Salley Rayl, Project Watchfire", fr: "Jim Penniston à Salley Rayl, Project Watchfire", es: "Jim Penniston a Salley Rayl, Project Watchfire", it: "Jim Penniston a Salley Rayl, Project Watchfire" },
      summary: {
        en: "Sixteen years after, he tells of a triangular craft three metres across in a clearing, which he walks up to and touches, with notes and 36 photographs. His statement of January 1981 brings him no nearer than about 50 metres and says none of this: the scene played here keeps to the statement.",
        fr: "Seize ans après, il parle d'un engin triangulaire de trois mètres dans une clairière, dont il s'approche et qu'il touche, avec des notes et 36 photographies. Sa déposition de janvier 1981 ne l'amène pas à moins de 50 mètres environ et n'en dit rien : la scène jouée ici s'en tient à la déposition.",
        es: "Dieciséis años después, habla de un aparato triangular de tres metros en un claro, al que se acerca y que toca, con notas y 36 fotografías. Su declaración de enero de 1981 no lo lleva a menos de unos 50 metros y no dice nada de esto: la escena se atiene a la declaración.",
        it: "Sedici anni dopo, parla di un velivolo triangolare di tre metri in una radura, a cui si avvicina e che tocca, con appunti e 36 fotografie. La sua deposizione del gennaio 1981 non lo porta a meno di 50 metri circa e non ne dice nulla: la scena si attiene alla deposizione."
      },
      basis: "from the text published by The Rendlesham Forest Incident Official Blog",
      sources: [
        {"title": "Salley Rayl interviewed Jim Penniston for MSN’s “Project Watchfire” in 1997", "authors": ["Rayl, A. J. S."], "publication": {"publisher": "The Rendlesham Forest Incident Official Blog", "time": "2022-04"}, "url": "https://www.therendleshamforestincident.com/2022/04/salley-ajs-rayl-interviewed-jim.html"},
        { title: { en: "Summary and comparison with 1980-1981 (in French)", fr: "Résumé et comparaison avec 1980-1981", es: "Resumen y comparación con 1980-1981 (en francés)", it: "Riassunto e confronto con il 1980-1981 (in francese)" }, publication: { publisher: "rr0.org" }, url: "https://rr0.org/time/1/9/9/7/Penniston_RaylInterview/" }
      ],
      passages: [
        { at: 0, text: "From the gate he takes the lights for an aircraft on fire: orange, red and bluish." },
        { at: 82, text: "He tells of walking up to a triangular craft some 3 m wide and 3 m high, dark and smooth like glass, and of touching symbols engraved on it." },
        { at: 112, text: "It rises without a sound and moves slowly back between the trees, then is gone in an instant." }
      ]
    },
    {
      id: "penniston-stewart-2002", of: "penniston", time: "2002-12-08", medium: "other", witness: "Jim Penniston", page: "time/2/0/0/2/12/08/Penniston_StewartInterview/",
      title: { en: "Jim Penniston to Eric Stewart", fr: "Jim Penniston à Eric Stewart", es: "Jim Penniston a Eric Stewart", it: "Jim Penniston a Eric Stewart" },
      summary: {
        en: "Days after the Ministry of Defence released its file. The craft now stays some 45 minutes on the ground, and its surface is warmer than the air. Asked whether touching the symbols brought him images, he says no: the binary message he later told of came out in 2010.",
        fr: "Quelques jours après la publication du dossier du ministère de la Défense. L'engin reste désormais environ 45 minutes au sol, et sa surface est plus chaude que l'air. À la question de savoir si toucher les symboles lui a donné des images, il répond que non : le message binaire dont il parlera plus tard est rendu public en 2010.",
        es: "Días después de que el Ministerio de Defensa publicara su expediente. El aparato permanece ahora unos 45 minutos en tierra, y su superficie está más caliente que el aire. Preguntado si tocar los símbolos le trajo imágenes, dice que no: el mensaje binario del que hablará más tarde se hizo público en 2010.",
        it: "Pochi giorni dopo la pubblicazione del fascicolo del Ministero della Difesa. Il velivolo resta ora circa 45 minuti a terra, e la sua superficie è più calda dell'aria. Alla domanda se toccare i simboli gli abbia dato immagini, risponde di no: il messaggio binario di cui parlerà in seguito è reso pubblico nel 2010."
      },
      basis: "from the text published by The Rendlesham Forest Incident Official Blog, which names the interviewer",
      sources: [
        {"title": "A Triangle-Shaped Aerial Craft", "authors": ["Stewart, Eric"], "publication": {"publisher": "The Rendlesham Forest Incident Official Blog", "time": "2022-05"}, "url": "https://www.therendleshamforestincident.com/2022/05/rendlesham-file-triangle-shaped-aerial.html"},
        { title: { en: "Summary and comparison with 1980-1981 (in French)", fr: "Résumé et comparaison avec 1980-1981", es: "Resumen y comparación con 1980-1981 (en francés)", it: "Riassunto e confronto con il 1980-1981 (in francese)" }, publication: { publisher: "rr0.org" }, url: "https://rr0.org/time/2/0/0/2/12/08/Penniston_StewartInterview/" }
      ],
      passages: [
        { at: 82, text: "A triangle with straight sides, on the ground for some 45 minutes; he tells of walking all round it and touching it." },
        { at: 112, text: "The white light grows brighter; it lifts, goes 25 to 30 m through the wood, hovers, rises over the trees and is gone, without a sound." }
      ]
    },
    {
      id: "burroughs-paracast-2009", of: "burroughs", time: "2009-06-21", medium: "other", witness: "John Burroughs", page: "time/2/0/0/9/06/21/Burroughs_Paracast/",
      title: { en: "John Burroughs on The Paracast", fr: "John Burroughs dans The Paracast", es: "John Burroughs en The Paracast", it: "John Burroughs a The Paracast" },
      summary: {
        en: "On the radio, over 28 years after. None of the three had known that wood, he says. What he saw went up, then back towards the coast; his statement of 1981 only says the lights disappeared.",
        fr: "À la radio, plus de 28 ans après. Aucun des trois, dit-il, ne connaissait ce bois. Ce qu'il a vu est monté, puis reparti vers la côte ; sa déposition de 1981 dit seulement que les lumières disparurent.",
        es: "En la radio, más de 28 años después. Ninguno de los tres, dice, conocía ese bosque. Lo que vio subió y volvió hacia la costa; su declaración de 1981 solo dice que las luces desaparecieron.",
        it: "Alla radio, oltre 28 anni dopo. Nessuno dei tre, dice, conosceva quel bosco. Ciò che vide salì, poi tornò verso la costa; la sua deposizione del 1981 dice solo che le luci sparirono."
      },
      basis: "from the passages Ian Ridpath reports; the recording itself has not been transcribed",
      sources: [
        {"title": "The witness statements", "authors": ["Ridpath, Ian"], "url": "https://www.ianridpath.com/ufo/rendlesham2b.html"},
        { title: { en: "Recording of the programme", fr: "Enregistrement de l'émission", es: "Grabación del programa", it: "Registrazione della trasmissione" }, publication: { publisher: "The Paracast", time: "2009-06-21" }, url: "https://www.theparacast.com/podcasts/paracast_090621.mp3" },
        { title: { en: "Summary and comparison with 1980-1981 (in French)", fr: "Résumé et comparaison avec 1980-1981", es: "Resumen y comparación con 1980-1981 (en francés)", it: "Riassunto e confronto con il 1980-1981 (in francese)" }, publication: { publisher: "rr0.org" }, url: "https://rr0.org/time/2/0/0/9/06/21/Burroughs_Paracast/" }
      ],
      passages: [
        { at: 0, text: "He had never been in that wood before, he says, and the two others knew it no better." },
        { at: 170, text: "It went up, then back towards the coast." }
      ]
    }
  ]

  static file(interview: LaterInterview): string { return `interview-rendlesham-${interview.id}.json` }

  static event(interview: LaterInterview) {
    const { of, time, medium, title, summary } = interview
    return { type: "event", eventType: "interview", id: `interview-${interview.id}`, interviewOf: of, time, medium, title, summary, url: RendleshamInterviews.file(interview) }
  }

  static json(interview: LaterInterview) {
    const { of, time, medium, title, summary, witness, page, basis, sources, passages } = interview
    return {
      version: 1, language: "en", id: `interview-${interview.id}`, interviewOf: of, time, medium, title, summary, sources,
      speakers: { account: { role: "note", title: { en: `${witness}, in substance`, fr: `${witness}, en substance`, es: `${witness}, en sustancia`, it: `${witness}, in sostanza` } } },
      transcription: { method: "manual", note: `A summary in our own words, not a transcript, ${basis}: https://rr0.org/${page}` },
      segments: passages.map(({ of: sighting, at, text }) => ({ speaker: "account", text, refs: [{ ...(sighting ? { sighting } : {}), at }] }))
    }
  }
}

class RendleshamCase {
  static write(): void {
    for (const account of [PENNISTON, BURROUGHS, CABANSAG, HALT, HALT_SKY]) RendleshamCase.save(`observer-rendlesham-${account.key}.json`, new RendleshamRecording(account).json())
    RendleshamCase.save("interpretation-rendlesham-halt-lighthouse.json", RendleshamRecording.lighthouseReading(HALT, "light",
      "It stood 93.5 degrees from true north as seen from the edge of the wood, 11 degrees left of what the compass gave (110 magnetic, 104.5 true). It flashed every 5 s: the time between \"there it is again\" and \"there it is\" on the tape (P. Klass, I. Ridpath). It was white, and Halt says red with a yellow tinge; he has since held that he saw both at once.",
      "Il se trouvait à 93,5 degrés du nord vrai depuis la lisière, 11 degrés à gauche de ce que donnait la boussole (110 magnétiques, 104,5 vrais). Il donnait un éclat toutes les 5 s : le temps qui sépare « la revoilà » de « la voilà » sur la bande (P. Klass, I. Ridpath). Il était blanc, et Halt dit rouge avec une nuance jaune ; il a soutenu depuis avoir vu les deux à la fois."), "observer-rendlesham-halt.json")
    RendleshamCase.save("interpretation-rendlesham-penniston-lighthouse.json", RendleshamRecording.lighthouseReading(PENNISTON, "red",
      "Straight ahead of the walkers, nearly due east, and coming back every 5 s, where he says every 5 to 10. It was white, not red, and this explains neither the blue light nor a shape 50 m away. The two men with him end up identifying a lighthouse.",
      "Droit devant les marcheurs, presque plein est, et revenant toutes les 5 s, là où il dit toutes les 5 à 10. Il était blanc, pas rouge, et ceci n'explique ni la lumière bleue ni une forme à 50 m. Les deux hommes qui l'accompagnent finissent par identifier un phare."), "observer-rendlesham-penniston.json")
    RendleshamCase.save("interpretation-rendlesham-halt-sky-stars.json", RendleshamRecording.starsReading(), "observer-rendlesham-halt-sky.json")
    RendleshamCase.save("interpretation-rendlesham-halt-sky-patrol-car.json", RendleshamRecording.carReading(), "observer-rendlesham-halt-sky.json")
    RendleshamCase.save("interpretation-rendlesham-penniston-police-car.json", RendleshamRecording.policeReading(), "observer-rendlesham-penniston.json")
    for (const interview of RendleshamInterviews.ALL) writeFileSync(path.join(OUT, RendleshamInterviews.file(interview)), JSON.stringify(RendleshamInterviews.json(interview), null, 1) + "\n")
    const event = (id: string, time: string, title: Text) => ({ type: "event", eventType: "sighting", id, time, title, url: `observer-rendlesham-${id}.json` })
    writeFileSync(path.join(OUT, "case-rendlesham.json"), JSON.stringify({
      id: "Rendlesham", title: "Rendlesham / Bentwaters", time: "1980-12-26 03:10",
      summary: {
        en: "Suffolk, December 1980, a pine forest beside two bases leased to the US Air Force. On the night of the 26th, minutes after a bright fireball crossed southern England, three airmen walk towards coloured lights among the trees; two of them end up identifying a lighthouse. Two nights later the deputy base commander goes to see for himself, a tape recorder in his hand. Each account is played as given at the time, in the statements of January 1981 and on the tape, without what was added years later. The lighthouse of Orfordness and the stars are where they were.",
        fr: "Suffolk, décembre 1980, une forêt de pins près de deux bases prêtées à l'US Air Force. La nuit du 26, quelques minutes après le passage d'un bolide très brillant sur le sud de l'Angleterre, trois militaires marchent vers des lumières colorées entre les arbres ; deux d'entre eux finissent par identifier un phare. Deux nuits plus tard, le commandant adjoint de la base va voir par lui-même, un magnétophone à la main. Chaque récit est joué tel qu'il a été donné à l'époque, dans les dépositions de janvier 1981 et sur la bande, sans ce qui y a été ajouté des années après. Le phare d'Orfordness et les étoiles sont là où ils étaient.",
        es: "Suffolk, diciembre de 1980, un bosque de pinos junto a dos bases cedidas a la Fuerza Aérea de Estados Unidos. La noche del 26, minutos después de que un bólido muy brillante cruzara el sur de Inglaterra, tres militares caminan hacia luces de colores entre los árboles; dos de ellos acaban identificando un faro. Dos noches después, el subcomandante de la base va a verlo por sí mismo, con una grabadora en la mano. Cada relato se reproduce como se dio entonces, en las declaraciones de enero de 1981 y en la cinta, sin lo añadido años después. El faro de Orfordness y las estrellas están donde estaban.",
        it: "Suffolk, dicembre 1980, una pineta accanto a due basi in uso all'aeronautica statunitense. La notte del 26, pochi minuti dopo il passaggio di un bolide molto luminoso sul sud dell'Inghilterra, tre militari camminano verso luci colorate tra gli alberi; due di loro finiscono per identificare un faro. Due notti dopo, il vicecomandante della base va a vedere di persona, un registratore in mano. Ogni racconto è riprodotto come fu dato allora, nelle deposizioni del gennaio 1981 e sul nastro, senza ciò che vi fu aggiunto anni dopo. Il faro di Orfordness e le stelle sono dov'erano."
      },
      events: [
        event("penniston", "1980-12-26 03:10", PENNISTON_NAME), event("burroughs", "1980-12-26 03:10", BURROUGHS_NAME), event("cabansag", "1980-12-26 03:08", CABANSAG_NAME),
        event("halt", "1980-12-28 01:48", { en: "Charles Halt: the red light", fr: "Charles Halt : la lumière rouge", es: "Charles Halt: la luz roja", it: "Charles Halt: la luce rossa" }),
        event("halt-sky", "1980-12-28 03:05", { en: "Charles Halt: the lights in the sky", fr: "Charles Halt : les lumières dans le ciel", es: "Charles Halt: las luces en el cielo", it: "Charles Halt: le luci nel cielo" }),
        ...([["penniston", "lighthouse", "1983"], ["halt", "lighthouse", "1983"], ["halt-sky", "stars", "2023-07"]] as const).map(([of, reading, time]) => ({
          type: "event", eventType: "sighting", id: `${of}-${reading}`, interpretationOf: of, time, by: [{ title: "Ian Ridpath" }],
          title: reading === "stars" ? { en: "Deneb, Vega and Sirius", fr: "Deneb, Véga et Sirius", es: "Deneb, Vega y Sirio", it: "Deneb, Vega e Sirio" }
            : { en: "The lighthouse of Orfordness", fr: "Le phare d'Orfordness", es: "El faro de Orfordness", it: "Il faro di Orfordness" },
          url: `interpretation-rendlesham-${of}-${reading}.json`
        })),
        {
          type: "event", eventType: "sighting", id: "penniston-police-car", interpretationOf: "penniston", by: [{ title: "James McGaha" }],
          title: { en: "A police car in the wood", fr: "Une voiture de police dans le bois", es: "Un coche de policía en el bosque", it: "Un'auto della polizia nel bosco" },
          url: "interpretation-rendlesham-penniston-police-car.json"
        },
        {
          type: "event", eventType: "sighting", id: "halt-sky-patrol-car", interpretationOf: "halt-sky", time: "2003-06-30", by: [{ title: "Kevin Conde" }],
          title: { en: "A patrol car's lights, a prank", fr: "Les feux d'une voiture de patrouille, une farce", es: "Las luces de un coche patrulla, una broma", it: "Le luci di un'auto di pattuglia, uno scherzo" },
          url: "interpretation-rendlesham-halt-sky-patrol-car.json"
        },
        ...RendleshamInterviews.ALL.map(RendleshamInterviews.event)
      ]
    }, null, 2) + "\n")
  }

  /** Writes a recording, keeping its image and its snapshots, or those of the recording it reads. */
  private static save(name: string, json: Record<string, unknown>, from = name): void {
    const kept = existsSync(path.join(OUT, from)) ? JSON.parse(readFileSync(path.join(OUT, from), "utf8")) : {}
    writeFileSync(path.join(OUT, name), JSON.stringify({ ...json, ...(kept.image && from === name ? { image: kept.image } : {}), ...(kept.snapshots ? { snapshots: kept.snapshots } : {}) }, null, 1) + "\n")
  }
}

RendleshamCase.write()
