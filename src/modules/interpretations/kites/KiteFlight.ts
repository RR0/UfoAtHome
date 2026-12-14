import type { SaidPosition } from "../../../engine/model/SaidPosition.js"
import type { SaidText } from "../../../engine/model/SaidText.js"
import type { BodyJson, BodyKeyframe } from "../../../engine/interpretation/Interpretation.js"
import type { SceneWind } from "../Obstacles.js"
import { KiteTypes } from "./KiteType.js"
import type { KiteType, KiteTypeId } from "./KiteType.js"

/**
 * A kite an interpretation claims was what the observer saw: a delta weaving high over a beach at dusk, a kite lit with LEDs at night,
 * paper lanterns hung on a kite's line, the hoax of 1897 when lights over Lake Michigan were "the airship".
 *
 * Stated as an analyst would: what kite (see KiteType), held where, on how much line, from when it is let out until it is reeled in, in what
 * wind, and what lights it carries. Where it flies is COMPUTED, not drawn: at every instant, where its lift, its drag, its weight and the
 * pull of its line balance (see KiteFlight.balance), in the wind of the height it is at, gusts and all, so that it climbs as its line is
 * let out, rises and sinks as the wind freshens and drops, strays to either side, and comes down when the wind no longer holds it up.
 *
 * The kite and each lantern on its line become ordinary bodies (see KiteFlight.bodiesOf), drawn, lit and confronted as every other is. Its
 * line, a millimetre across, is not drawn: nobody sees it past a few tens of metres.
 */
export interface KiteFlightJson {
  id: string
  title?: SaidText
  /** What kite: one of KiteTypes.ALL, or one whose figures are changed (any field left out is the type's). */
  kite: KiteTypeId | (Partial<Omit<KiteType, "id">> & { id: KiteTypeId })
  /** Where it is held from: the hand of whoever flies it, in the recording's own frame (see BodyKeyframe). */
  site: KiteSite
  /** How much line it is flown on, m, once let out. 60 when absent. */
  lineM?: number
  /**
   * What its line weighs, kg per metre: a braided line of 20 to 25 kg's strength some 0.3 g a metre, a cotton twine of 1897 about a gram.
   * 0.0003 when absent.
   */
  lineMassKgM?: number
  /**
   * When it is flown, ms of the recording: let out at `fromT` from the hand (paid out at `payOutMS`), reeled in from `untilT` (at `reelInMS`)
   * until it is back in the hand, gone then. Absent, it is up on its whole line from the recording's start, and still up at its end.
   */
  flown?: { fromT?: number, untilT?: number }
  /** How fast its line is let out, m/s. 1.5 when absent. */
  payOutMS?: number
  /** How fast its line is reeled in, m/s. 1 when absent. */
  reelInMS?: number
  /** The wind at 10 m above the ground: where it blows TOWARDS, degrees, and its speed. A calm, which no kite flies in, when absent. */
  wind?: KiteWind
  /**
   * The wind higher up, at `atM` metres above the site, each blended with the one below and the last held above. Absent, the wind at 10 m
   * grows with height as over open ground (see KiteFlight.windAt).
   */
  windsAloft?: (KiteWind & { atM: number })[]
  /** The air temperature at the site, °C: what sets, with the height, how dense the air is. 15 when absent. */
  airTemperatureC?: number
  /**
   * How the wind strays from its mean, m/s: along it and across it, and how long a gust lasts, s. A fifth of the wind's speed along and
   * across, 8 s, when absent (the turbulence of the air some tens of metres over open ground, SUPPOSED); all zero for a steady wind.
   */
  turbulence?: { alongMS: number, acrossMS: number, timescaleS: number }
  /** Its sail's colour instead of its type's. */
  color?: string
  /** Its tail's colour instead of its type's, for a type that has one. */
  tailColor?: string
  /** LEDs strung along its spars and edges, lit (see KiteLeds). */
  leds?: KiteLeds
  /** Paper lanterns hung on its line under it (see KiteLanterns). */
  lanterns?: KiteLanterns
  /** How long it is computed for from when it is let out (or from the recording's start), s: 900 when absent. */
  durationS?: number
  /** The seed its gusts and its strays are drawn from: the same seed, the same flight. */
  seed?: number
  /** The phenomena of the account it claims to be, the kite and its lanterns together (see BodyJson.ensemble). */
  explains?: string[]
  /** The phenomenon of the account each claims to be, the kite first, then each lantern from the kite down, instead of `explains`. */
  explainsEach?: string[]
}

/** Where a kite is held from: metres east and north of the recording's origin, and the height of the ground there (see BodyKeyframe.altitudeM). */
export interface KiteSite {
  eastM: number
  northM: number
  /** How it was said, when not as metres from the observer (see SaidPosition). */
  saidPosition?: SaidPosition
  /** Metres between the ground where it is held and the ground at the recording's origin. 0 when absent. */
  altitudeM?: number
  /** The height above sea level of the ground at the recording's origin, m: what sets how thin the air is. 0 when absent. */
  originElevationM?: number
}

export interface KiteWind {
  towardDeg: number
  speedMS: number
}

/**
 * LEDs along a kite's spars and edges, a strip a centimetre and a half wide: how bright the whole is, candela seen face on, and its colour.
 * A string of a few hundred small LEDs on batteries, sold for night flying, gives some tens of candela (SUPPOSED).
 */
export interface KiteLeds {
  candela: number
  color: string
}

/**
 * Paper lanterns hung on a kite's line, a candle in each: how many, the first at `fromKiteM` metres down the line from the kite and the
 * others every `spacingM` after it, their colours in order (repeated), how bright each is, candela, and what each weighs, which pulls the
 * line down where it hangs.
 */
export interface KiteLanterns {
  count: number
  /** Metres of line between the kite and the first lantern. 5 when absent. */
  fromKiteM?: number
  /** Metres of line between one lantern and the next. 5 when absent. */
  spacingM?: number
  /** The colours of their paper, in order, repeated: what tints their light. White when absent. */
  colors?: string[]
  /** How bright each is, candela: a candle's 1 cd through paper, some 0.6 (SUPPOSED). */
  candela?: number
  /** What each weighs, kg, candle and frame included: 0.1 when absent (SUPPOSED). */
  massKg?: number
  /** How wide each is, m: 0.3 when absent. */
  widthM?: number
}

/** One sample of a kite's flight: where it is, its sail's heading and roll, and where each lantern hangs. */
export interface KiteSample {
  t: number
  x: number
  y: number
  z: number
  /** Where its nose points, degrees from north: into the wind, towards its line. */
  headingDeg: number
  /** How far it banks, degrees, as it strays to a side. */
  rollDeg: number
  /** Whether it is in the air rather than lying on the ground. */
  flying: boolean
  /** Each lantern's place, metres. */
  lanterns: { x: number, y: number, z: number }[]
}

/** Where the kite stands at one instant, its forces balanced on its line (see KiteFlight.balance). */
export interface KiteBalance {
  /** Metres downwind of the hand, and above it. */
  downwindM: number
  upM: number
  /** Each lantern's metres downwind of the hand, and above it. */
  lanterns: { downwindM: number, upM: number }[]
  flying: boolean
}

export class KiteFlight {
  static readonly G = 9.80665
  /** The height of the hand that holds the line, m above the ground. */
  static readonly HAND_M = 1.3
  static readonly LINE_M = 60
  static readonly LINE_MASS_KG_M = 0.0003
  static readonly PAY_OUT_MS = 1.5
  static readonly REEL_IN_MS = 1
  static readonly DURATION_S = 900
  /** The Hellmann exponent of the wind's growth with height over open ground (1/7, the textbook value): see windAt. */
  static readonly HELLMANN = 1 / 7
  /** How long the kite takes to settle where its forces balance after the wind changes, s (SUPPOSED): a kite answers a gust in a second or two. */
  static readonly SETTLE_S = 1.5
  /**
   * How fast a kite the wind no longer holds comes down, m/s (SUPPOSED): its sail, slack and flat to the air, sinks like a leaf, at a metre or
   * two a second, and a lull of some seconds costs it some metres, not its whole height.
   */
  static readonly SINK_MS = 2
  /** The step its flight is computed at, s, and the one its keyframes are written at. */
  static readonly STEP_S = 0.25
  static readonly KEY_S = 0.5
  /** How many steps its line is followed in, from the kite to the hand (see balance). */
  static readonly LINE_STEPS = 120
  static readonly LANTERN_CD = 0.6
  static readonly LANTERN_KG = 0.1
  static readonly LANTERN_WIDTH_M = 0.3
  /** How wide an LED strip is, m (see KiteLeds), and how long its strips are on each model at its own size, m (see scripts/build-kites.ts). */
  static readonly LED_STRIP_M = 0.015
  static readonly LED_LENGTH_M: Record<KiteTypeId, number> = { diamond: 3.99, delta: 5.16, box: 10.0, circoflex: 15.73 }

  static readonly TITLES: Record<KiteTypeId, SaidText> = {
    diamond: { en: "Diamond kite", fr: "Cerf-volant losange", es: "Cometa de rombo", it: "Aquilone a rombo" },
    delta: { en: "Delta kite", fr: "Cerf-volant delta", es: "Cometa delta", it: "Aquilone delta" },
    box: { en: "Box kite", fr: "Cerf-volant cellulaire", es: "Cometa de caja", it: "Aquilone a scatola" },
    circoflex: { en: "Circoflex kite", fr: "Cerf-volant Circoflex", es: "Cometa Circoflex", it: "Aquilone Circoflex" }
  }
  static readonly LANTERN_TITLE: SaidText = { en: "Lantern on a kite's line", fr: "Lanterne sur la ligne d'un cerf-volant", es: "Farol en el hilo de una cometa", it: "Lanterna sul filo di un aquilone" }

  /** The type the flight names, with the figures it changes. */
  static typeOf(flight: Pick<KiteFlightJson, "kite">): KiteType {
    const stated = flight.kite
    const id = typeof stated === "string" ? stated : stated.id
    const type = KiteTypes.byId(id) ?? KiteTypes.ALL[0]
    return typeof stated === "string" ? type : { ...type, ...stated, id: type.id }
  }

  /** The air's density at `aboveSeaM` metres above the sea, kg/m³, the ground at `temperatureC`: the standard atmosphere's pressure, the site's temperature. */
  static densityAt(aboveSeaM: number, temperatureC = 15): number {
    const pressure = 101325 * Math.pow(1 - 2.25577e-5 * aboveSeaM, 5.25588)
    const temperature = temperatureC + 273.15 - 0.0065 * Math.max(0, aboveSeaM)
    return pressure / (287.05 * temperature)
  }

  /**
   * The wind `aboveM` metres above the ground, as a vector: where it goes, m/s east and north. Between the stated heights, blended; below the
   * first and with none stated, the wind at 10 m grown with height as over open ground, (h / 10)^(1/7) (the Hellmann power law), never below
   * 2 m (the line's own height).
   */
  static windAt(flight: Pick<KiteFlightJson, "wind" | "windsAloft">, aboveM: number): { x: number, y: number } {
    const of = (wind: KiteWind) => ({ x: Math.sin(wind.towardDeg * Math.PI / 180) * wind.speedMS, y: Math.cos(wind.towardDeg * Math.PI / 180) * wind.speedMS })
    const ground = of(flight.wind ?? { towardDeg: 0, speedMS: 0 })
    const aloft = [...(flight.windsAloft ?? [])].filter(level => level.atM > 10).sort((a, b) => a.atM - b.atM)
    const grown = (h: number) => Math.pow(Math.max(2, h) / 10, KiteFlight.HELLMANN)
    if (aloft.length === 0 || aboveM <= 10) return { x: ground.x * grown(aboveM), y: ground.y * grown(aboveM) }
    const levels = [{ atM: 10, ...ground }, ...aloft.map(level => ({ atM: level.atM, ...of(level) }))]
    for (let i = 1; i < levels.length; i++) {
      if (aboveM > levels[i].atM) continue
      const a = levels[i - 1], b = levels[i]
      const share = (aboveM - a.atM) / (b.atM - a.atM)
      return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share }
    }
    const last = levels[levels.length - 1]
    return { x: last.x, y: last.y }
  }

  /**
   * Where a kite flies, in the vertical plane of the wind, on `lineM` of line: the wind of `speedAt` (m/s, at a height above the hand) lifts
   * it by L = ½ρV²·A·CL and pushes it by D = ½ρV²·A·CD, its weight pulls it down. Its line, whose horizontal pull is D all along, takes up
   * at the kite the lift it has left over (L − W), and loses at each metre down to the hand the weight of that metre, and at each lantern
   * the lantern's: so it sags, a catenary broken where a lantern hangs. Followed from the kite down to the hand, step by step, its sum is
   * where the kite stands from the hand. The wind is taken at the height this finds, again, until both agree.
   *
   * A kite whose line, so followed, would end below the ground does not fly: it lies on the ground downwind, as far as its line reaches.
   */
  static balance(type: KiteType, lineM: number, lineMassKgM: number, density: number, speedAt: (upM: number) => number,
                 lanterns: { atM: number, massKg: number }[] = [], guessUpM = lineM / 2): KiteBalance {
    let upM = guessUpM
    let result: KiteBalance = { downwindM: lineM, upM: -KiteFlight.HAND_M, lanterns: lanterns.map(() => ({ downwindM: 0, upM: -KiteFlight.HAND_M })), flying: false }
    for (let iteration = 0; iteration < 4; iteration++) {
      const speed = Math.max(0, speedAt(Math.max(0, upM)))
      const q = 0.5 * density * speed * speed * type.areaM2
      const lift = q * type.liftCoefficient, drag = q * type.dragCoefficient
      const weight = type.massKg * KiteFlight.G
      const horizontal = Math.max(drag, 1e-6)
      let vertical = lift - weight
      const step = lineM / KiteFlight.LINE_STEPS
      let downwind = 0, up = 0
      const along: { s: number, downwind: number, up: number }[] = [{ s: 0, downwind: 0, up: 0 }]
      const hanging = [...lanterns].sort((a, b) => a.atM - b.atM)
      let next = 0
      for (let i = 0; i < KiteFlight.LINE_STEPS; i++) {
        const s = i * step
        while (next < hanging.length && hanging[next].atM <= s + step / 2) vertical -= hanging[next++].massKg * KiteFlight.G
        const tension = Math.hypot(horizontal, vertical)
        // From the kite towards the hand: upwind, and down where the line still holds the kite up.
        downwind -= horizontal / tension * step
        up -= vertical / tension * step
        vertical -= lineMassKgM * KiteFlight.G * step
        along.push({ s: s + step, downwind, up })
      }
      // The kite is where the hand is minus the line's sum: as far downwind and as high as the line went upwind and down.
      const kiteDownwind = -downwind, kiteUp = -up
      const placed = (atM: number) => {
        const k = Math.min(along.length - 1, Math.max(0, Math.round(atM / step)))
        return { downwindM: kiteDownwind + along[k].downwind, upM: kiteUp + along[k].up }
      }
      result = { downwindM: kiteDownwind, upM: kiteUp, lanterns: lanterns.map(lantern => placed(lantern.atM)), flying: lift > weight && kiteUp > -KiteFlight.HAND_M }
      if (Math.abs(kiteUp - upM) < 0.05) break
      upM = kiteUp
    }
    if (!result.flying) {
      // Down: lying on the ground downwind, its line along the ground.
      const reach = Math.max(0, lineM - 1)
      return { downwindM: reach, upM: -KiteFlight.HAND_M, lanterns: lanterns.map(lantern => ({ downwindM: Math.max(0, reach - lantern.atM), upM: -KiteFlight.HAND_M })), flying: false }
    }
    return result
  }

  /** How much line is out `t` ms into the recording: let out from the hand at `fromT`, reeled in from `untilT`. */
  static lineAt(flight: KiteFlightJson, t: number): number {
    const lineM = flight.lineM ?? KiteFlight.LINE_M
    const from = flight.flown?.fromT
    const until = flight.flown?.untilT
    let out = from === undefined ? lineM : Math.min(lineM, Math.max(0, (t - from) / 1000 * (flight.payOutMS ?? KiteFlight.PAY_OUT_MS)))
    if (until !== undefined && t > until) out = Math.max(0, out - (t - until) / 1000 * (flight.reelInMS ?? KiteFlight.REEL_IN_MS))
    return out
  }

  /** The kite's flight, sampled every STEP_S, from when it is let out (or the recording's start) until it is back in the hand or its time is up. */
  static trajectory(flight: KiteFlightJson, scene?: SceneWind): KiteSample[] {
    const type = KiteFlight.typeOf(flight)
    const site = flight.site
    const ground = site.altitudeM ?? 0
    const density = KiteFlight.densityAt((site.originElevationM ?? 0) + ground + KiteFlight.HAND_M, flight.airTemperatureC)
    const lineMass = flight.lineMassKgM ?? KiteFlight.LINE_MASS_KG_M
    const lanternsOf = flight.lanterns
    const lanterns = Array.from({ length: lanternsOf?.count ?? 0 }, (_, i) => ({
      atM: (lanternsOf?.fromKiteM ?? 5) + i * (lanternsOf?.spacingM ?? 5),
      massKg: lanternsOf?.massKg ?? KiteFlight.LANTERN_KG
    }))
    const start = flight.flown?.fromT ?? 0
    const end = start + (flight.durationS ?? KiteFlight.DURATION_S) * 1000
    const random = KiteFlight.randomFrom(flight.seed ?? KiteFlight.seedOf(flight))
    const normal = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, random()))) * Math.cos(2 * Math.PI * random())
    // The wind it is stated in is the scene's when it is let out; as the scene's changes (a gust, a veer), so does its own, by as much: what
    // blows on one kite on a beach blows on all of them, and on the clouds over it.
    const change = { scale: 1, turn: 0 }
    const reference = scene?.at(start)
    const stated = (upM: number) => KiteFlight.windAt(flight, upM)
    const meanWind = (upM: number) => {
      const { x, y } = stated(upM)
      const cos = Math.cos(change.turn), sin = Math.sin(change.turn)
      return { x: (x * cos + y * sin) * change.scale, y: (y * cos - x * sin) * change.scale }
    }
    const mean10 = Math.hypot(stated(10).x, stated(10).y)
    const turbulence = flight.turbulence ?? { alongMS: mean10 / 5, acrossMS: mean10 / 5, timescaleS: 8 }
    const step = KiteFlight.STEP_S
    const keep = (timescale: number) => timescale > 0 ? Math.exp(-step / timescale) : 0
    const gust = { along: turbulence.alongMS * normal(), across: turbulence.acrossMS * normal() }
    const wander = { deg: type.wanderDeg * normal() }
    const samples: KiteSample[] = []
    let x = site.eastM, y = site.northM, z = ground + KiteFlight.HAND_M
    // The height the wind is first looked for at: half its line up, as balance guesses, for a kite already flying when the recording starts.
    let upGuess: number | undefined
    let held: KiteBalance | undefined
    for (let t = start; t <= end; t += step * 1000) {
      const now = reference && reference.speedMS > 0 ? scene!.at(t) : undefined
      if (now) {
        change.scale = now.speedMS / reference!.speedMS
        change.turn = (((now.towardDeg - reference!.towardDeg) % 360 + 540) % 360 - 180) * Math.PI / 180
      }
      const keepGust = keep(turbulence.timescaleS), pushGust = Math.sqrt(1 - keepGust * keepGust)
      // Its turbulence as strong beside the wind as it is: a fifth of it (see turbulence), in a gust as in the lull.
      gust.along = keepGust * gust.along + pushGust * turbulence.alongMS * change.scale * normal()
      gust.across = keepGust * gust.across + pushGust * turbulence.acrossMS * change.scale * normal()
      const keepWander = keep(type.wanderS)
      wander.deg = keepWander * wander.deg + Math.sqrt(1 - keepWander * keepWander) * type.wanderDeg * normal()
      const lineM = KiteFlight.lineAt(flight, t)
      if (flight.flown?.untilT !== undefined && t > flight.flown.untilT && lineM <= 0.5) {
        samples.push({ t, x: site.eastM, y: site.northM, z: ground + KiteFlight.HAND_M, headingDeg: samples[samples.length - 1]?.headingDeg ?? 0, rollDeg: 0, flying: false, lanterns: [] })
        break
      }
      // The wind it meets: the mean wind of its height, its gust along it and across it.
      const mean = meanWind(Math.max(0, z - ground))
      const speed = Math.hypot(mean.x, mean.y)
      const ux = speed > 0 ? mean.x / speed : 0, uy = speed > 0 ? mean.y / speed : 1
      const along = speed + gust.along, across = gust.across
      const gusted = Math.hypot(along, across)
      const turned = Math.atan2(across, Math.max(1e-6, along)) + wander.deg * Math.PI / 180
      const growth = (upM: number) => {
        const at = Math.hypot(meanWind(upM + KiteFlight.HAND_M).x, meanWind(upM + KiteFlight.HAND_M).y)
        return speed > 0 ? gusted * at / speed : 0
      }
      const hanging = lanterns.filter(lantern => lantern.atM < lineM)
      const balance = KiteFlight.balance(type, Math.max(0.5, lineM), lineMass, density, growth, hanging, upGuess)
      if (balance.flying) held = balance
      // Not held up any more, it sinks, at SINK_MS, its line keeping the shape it last had, until it lies on the ground.
      const handZ = ground + KiteFlight.HAND_M
      const sinking = !balance.flying && held !== undefined && z > handZ + 0.01
      const shape = sinking ? held! : balance
      // Downwind turned by the gust's direction and the kite's own stray, and as far out as the line reaches.
      const dx = ux * Math.cos(turned) + uy * Math.sin(turned), dy = uy * Math.cos(turned) - ux * Math.sin(turned)
      const aimX = site.eastM + dx * balance.downwindM, aimY = site.northM + dy * balance.downwindM
      const aimZ = ground + KiteFlight.HAND_M + balance.upM
      // It goes there in a second or two, not at once.
      const follow = samples.length === 0 ? 1 : 1 - Math.exp(-step / KiteFlight.SETTLE_S)
      if (sinking) {
        z = Math.max(aimZ, z - KiteFlight.SINK_MS * step)
      } else {
        x += (aimX - x) * follow
        y += (aimY - y) * follow
        z += (aimZ - z) * follow
      }
      // The wind it will feel next is the one of where it is: still high up while it sinks, so that a gust there can hold it again.
      upGuess = balance.flying ? Math.max(0, balance.upM) : Math.max(0, z - handZ)
      const headingDeg = ((Math.atan2(-dx, -dy) * 180 / Math.PI) % 360 + 360) % 360
      // The lanterns hang on the line from the hand to where the kite IS, not to where it is going: the line pivots about the hand as the
      // kite strays and lags, its shape (the sag the balance found) stretched to reach the kite where it stands.
      const outX = x - site.eastM, outY = y - site.northM, outM = Math.hypot(outX, outY)
      const toX = outM > 1e-6 ? outX / outM : dx, toY = outM > 1e-6 ? outY / outM : dy
      const stretchOut = shape.downwindM > 1e-6 ? outM / shape.downwindM : 1
      const stretchUp = shape.upM > 1e-6 ? (z - handZ) / shape.upM : 1
      const placed = shape.lanterns.map(lantern => ({
        x: site.eastM + toX * lantern.downwindM * stretchOut, y: site.northM + toY * lantern.downwindM * stretchOut,
        z: Math.max(ground, handZ + lantern.upM * stretchUp)
      }))
      // Lanterns past the line out are still in the hand, at its height.
      const lanternPlaces = lanterns.map((lantern, i) => {
        const k = hanging.indexOf(lantern)
        return k >= 0 && placed[k] ? placed[k] : { x: site.eastM, y: site.northM, z: ground + KiteFlight.HAND_M - 0.3 * (i + 1) }
      })
      samples.push({ t, x, y, z: Math.max(ground, z), headingDeg, rollDeg: -wander.deg * 0.6, flying: balance.flying, lanterns: lanternPlaces })
    }
    return samples
  }

  /** The kite as a body, and each lantern on its line as one. */
  static bodiesOf(flight: KiteFlightJson, scene?: SceneWind): BodyJson[] {
    const type = KiteFlight.typeOf(flight)
    const samples = KiteFlight.trajectory(flight, scene)
    if (samples.length === 0) return []
    const every = Math.max(1, Math.round(KiteFlight.KEY_S / KiteFlight.STEP_S))
    const keys = samples.filter((_, i) => i % every === 0 || i === samples.length - 1)
    const count = 1 + (flight.lanterns?.count ?? 0)
    const explainsOf = (index: number) => flight.explainsEach
      ? (flight.explainsEach[index] !== undefined ? { explains: [flight.explainsEach[index]] } : {})
      : { ...(flight.explains ? { explains: flight.explains } : {}), ...(count > 1 ? { ensemble: flight.id } : {}) }
    const color = flight.color ?? type.color
    const leds = flight.leds
    const ledsCdM2 = leds ? KiteFlight.round(leds.candela / (KiteFlight.LED_LENGTH_M[type.id] * Math.max(type.spanM / KiteTypes.byId(type.id)!.spanM, 0.1) * KiteFlight.LED_STRIP_M), 10) : 0
    const size = { widthM: type.spanM, lengthM: type.lengthM + (type.tailM ?? 0), heightM: type.depthM }
    const gone = (last: KiteSample) => flight.flown?.untilT !== undefined && !last.flying && last.z <= (flight.site.altitudeM ?? 0) + KiteFlight.HAND_M + 0.01
    const kiteTrack: BodyKeyframe[] = keys.map((sample, i) => ({
      t: Math.round(sample.t),
      eastM: KiteFlight.round(sample.x), northM: KiteFlight.round(sample.y), altitudeM: KiteFlight.round(sample.z),
      attitude: { headingDeg: KiteFlight.round(sample.headingDeg, 10), pitchDeg: sample.flying ? type.angleOfAttackDeg : 0, rollDeg: KiteFlight.round(sample.rollDeg, 10) },
      ...(i === 0 ? { present: true, sizeM: size, appearance: { color, albedo: type.albedo, ...(type.finish ? { finish: type.finish } : {}) } } : {}),
      ...(i === 0 && leds ? { lights: { "light-led": ledsCdM2 } } : {})
    }))
    const last = samples[samples.length - 1]
    if (gone(last)) kiteTrack.push({ t: Math.round(last.t) + 1, present: false })
    const colours: Record<string, string> = { sailColor: color }
    if (type.tailM) colours.tailColor = flight.tailColor ?? type.tailColor ?? color
    if (leds) colours.ledColor = leds.color
    const kite: BodyJson = {
      id: count > 1 ? `${flight.id}-kite` : flight.id,
      title: flight.title ?? KiteFlight.TITLES[type.id], ...explainsOf(0),
      model: { id: type.modelId }, modelParameters: colours,
      track: kiteTrack
    }
    const lanterns = flight.lanterns
    if (!lanterns || lanterns.count <= 0) return [kite]
    const widthM = lanterns.widthM ?? KiteFlight.LANTERN_WIDTH_M
    const heightM = widthM * 1.2
    // A candle's light through the paper over the ellipse the lantern shows (see build-kites.ts's lantern). The model glows whole (see
    // BodySystem.GLOWS_WHOLE), so its light is the body's own luminance too: without it a lantern under a pixel, a few kilometres off, was
    // drawn as no point at all, its paper alone lit, and lost.
    const paperCdM2 = KiteFlight.round((lanterns.candela ?? KiteFlight.LANTERN_CD) / (Math.PI * widthM / 2 * heightM / 2), 100)
    const bodies = Array.from({ length: lanterns.count }, (_, i): BodyJson => {
      const paper = lanterns.colors?.length ? lanterns.colors[i % lanterns.colors.length] : "#fff4e0"
      const track: BodyKeyframe[] = keys.map((sample, k) => ({
        t: Math.round(sample.t),
        eastM: KiteFlight.round(sample.lanterns[i].x), northM: KiteFlight.round(sample.lanterns[i].y), altitudeM: KiteFlight.round(sample.lanterns[i].z),
        ...(k === 0 ? { present: true, sizeM: { widthM, lengthM: widthM, heightM }, appearance: { color: paper, albedo: 0.5, luminanceCdM2: paperCdM2, haloScale: 1 }, lights: { "light-paper": paperCdM2 } } : {})
      }))
      if (gone(last)) track.push({ t: Math.round(last.t) + 1, present: false })
      return {
        id: `${flight.id}-lantern-${i + 1}`, title: KiteFlight.LANTERN_TITLE, ...explainsOf(1 + i),
        model: { id: "ufoathome-kite-lantern" }, modelParameters: { paperColor: paper },
        flicker: 0.1,
        track
      }
    })
    return [kite, ...bodies]
  }

  /** A flight's own seed, drawn from where it is held and when it is let out. */
  static seedOf(flight: Pick<KiteFlightJson, "flown" | "site">): number {
    return (Math.round(flight.flown?.fromT ?? 0) * 2654435761 + Math.round(flight.site.eastM * 100) * 40503 + Math.round(flight.site.northM * 100)) >>> 0
  }

  /** A generator of numbers from 0 to 1 that gives the same ones for the same seed (mulberry32). */
  static randomFrom(seed: number): () => number {
    let state = seed >>> 0
    return () => {
      state = (state + 0x6d2b79f5) >>> 0
      let z = state
      z = Math.imul(z ^ (z >>> 15), z | 1)
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61)
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296
    }
  }

  private static round(value: number, per = 100): number {
    return Math.round(value * per) / per
  }
}
