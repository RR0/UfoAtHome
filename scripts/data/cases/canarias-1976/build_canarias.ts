/**
 * Builds the Canary Islands case of 22 June 1976, as two ships and a physician of Gran Canaria saw it: the container ship Osaka Bay, 400 km south of La Gomera, whose officers
 * measured it, and the Spanish Navy corvette Atrevida, off Fuerteventura; and the reading of it as two Poseidon C-3 missiles.
 *
 * Sources:
 * - R. Moore (master), "Unidentified phenomenon", The Marine Observer, vol. 47, no. 256, April 1977, pp. 66-68 (Met Office Digital Library and
 *   Archive, MarObs_1977_04): the times (GMT), bearing, altitudes, sketches at 2115, 2120, 2125, 2130 and 2135, the weather, the position.
 * - The commander of the Atrevida, Spanish Air Force file 760622, p. 66, as quoted by Ricardo Campo Pérez (Naukas, 22 June 2016).
 * - Dr F. J. Padrón León, the same file, pp. 32-36, quoted by Campo and translated on P. Gross's site.
 * - Jonathan McDowell, GCAT launch list: 1976-S207 and S208, Poseidon C3, SSBN-632, Eastern Test Range, 22 June 1976, 2016 and 2017. Campo holds
 *   the hour to be a compilation error, an hour short: every sighting is at 21:13 to 21:30 UTC, when the Sun was right for it. The ship's glow
 *   at 2113 is three minutes before even the corrected hour, so the firing is put where the ship's clock wants it.
 *
 * ASSUMED: the place of the firing, which no source gives: where the direction of the glow on the Osaka Bay's sketch (some 13 degrees right of the
 * disc, which bore 290) crosses due west of the islands (left of the Teide seen from Gáldar). The path: a Poseidon's full range, 4 600 km, on the
 * least-energy ellipse, flown west. Nothing in it is fitted to the disc's bearing, 290.
 * FITTED: the instant of the firing, the instant the gas is let out and its speed, on the altitudes of the globe from 2115 to 2130.
 *
 * Writes public/demo-data/{observer,interpretation}-canarias-{osaka-bay,atrevida,padron}.json and case-canarias-1976.json.
 * Run with: node --import tsx scripts/data/cases/canarias-1976/build_canarias.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "public", "demo-data")
const DEG = Math.PI / 180

type Text = { en: string, fr: string }
type Vector = [number, number, number]
interface ValueSource { document: Text, at?: string, url: string }
const said = (value: unknown, basis: string, en: string, fr: string, source?: ValueSource) => ({ value, basis, rationale: { en, fr }, ...(source ? { source } : {}) })
const PADRON: ValueSource = {
  document: { en: "Dr F. J. Padrón León, Spanish Air Force file 760622, quoted by R. Campo Pérez", fr: "Dr F. J. Padrón León, dossier 760622 de l'armée de l'Air espagnole, cité par R. Campo Pérez" },
  at: "pp. 32-36", url: "https://naukas.com/2016/06/22/dos-gigantes-rojos-cabalgando-un-misil/"
}
const PADRON_EN: ValueSource = {
  document: { en: "Dr F. J. Padrón León, file 760622, as translated on P. Gross's site", fr: "Dr F. J. Padrón León, dossier 760622, traduit sur le site de P. Gross" },
  url: "https://ufologie.patrickgross.org/htm/canaries.htm"
}
const LA_TARDE: ValueSource = {
  document: { en: "La Tarde, 23 June 1976, quoted by R. Campo Pérez", fr: "La Tarde, 23 juin 1976, cité par R. Campo Pérez" },
  url: "https://naukas.com/2016/06/22/dos-gigantes-rojos-cabalgando-un-misil/"
}
const round = (value: number, digits: number) => Number(value.toFixed(digits))

const MARINE_OBSERVER: ValueSource = {
  document: { en: "R. Moore, \"Unidentified phenomenon\", The Marine Observer, vol. 47, April 1977", fr: "R. Moore, « Unidentified phenomenon », The Marine Observer, vol. 47, avril 1977" },
  at: "pp. 66-68", url: "https://digital.nmla.metoffice.gov.uk/IO_fd829588-f436-4f3e-a74b-bbc5d68a251d/"
}
const FILE_760622: ValueSource = {
  document: { en: "Commander of the Atrevida, Spanish Air Force file 760622, quoted by R. Campo Pérez", fr: "Commandant de l'Atrevida, dossier 760622 de l'armée de l'Air espagnole, cité par R. Campo Pérez" },
  at: "p. 66", url: "https://naukas.com/2016/06/22/dos-gigantes-rojos-cabalgando-un-misil/"
}
const GCAT: ValueSource = {
  document: { en: "J. McDowell, General Catalog of Artificial Space Objects, launch list, 1976-S207 and S208", fr: "J. McDowell, General Catalog of Artificial Space Objects, liste des lancements, 1976-S207 et S208" },
  url: "https://planet4589.org/space/gcat/tsv/launch/launch.tsv"
}

/** The flight of a missile over a turning, spherical Earth. */
class MissileFlight {
  static readonly RADIUS_KM = 6371
  private static readonly MU = 398600.44
  private static readonly SPIN = 7.2921159e-5
  /** Seconds after the motor lights, km downrange, km up, to burnout: ASSUMED, a two-stage solid missile's typical boost. */
  static readonly BOOST = [[0, 0, 0], [15, 1, 4], [30, 6, 14], [45, 18, 30], [60, 40, 52], [75, 72, 80], [90, 112, 112], [105, 155, 142], [120, 190, 164], [125, 200, 170]] as const
  static readonly STAGE_TWO_S = 62
  static readonly BURNOUT_S = 125
  /** Speed over the ground and its angle over the horizontal at burnout, for 4 600 km on the least-energy ellipse. */
  static readonly BURNOUT_KM_PER_S = 5.75
  static readonly BURNOUT_ANGLE_DEG = 35

  constructor(private readonly site: { lat: number, lng: number }, private readonly headingDeg: number) {
  }

  /** Where it is every so many seconds until `untilS` after its motor lit: finely in the boost, every 20 s after. */
  track(untilS: number): { s: number, lat: number, lng: number, altitudeKm: number }[] {
    const points: { s: number, lat: number, lng: number, altitudeKm: number }[] = MissileFlight.BOOST.map(([s, downrange, up]) => ({ s, ...this.along(downrange), altitudeKm: up }))
    const burnout = this.along(200)
    const [la, lo] = [burnout.lat * DEG, burnout.lng * DEG]
    const r = MissileFlight.RADIUS_KM + 170
    let position: Vector = [r * Math.cos(la) * Math.cos(lo), r * Math.cos(la) * Math.sin(lo), r * Math.sin(la)]
    const flat = MissileFlight.BURNOUT_KM_PER_S * Math.cos(MissileFlight.BURNOUT_ANGLE_DEG * DEG)
    const [east, north, up] = [flat * Math.sin(this.headingDeg * DEG), flat * Math.cos(this.headingDeg * DEG), MissileFlight.BURNOUT_KM_PER_S * Math.sin(MissileFlight.BURNOUT_ANGLE_DEG * DEG)]
    let velocity: Vector = [
      -Math.sin(lo) * east - Math.sin(la) * Math.cos(lo) * north + Math.cos(la) * Math.cos(lo) * up,
      Math.cos(lo) * east - Math.sin(la) * Math.sin(lo) * north + Math.cos(la) * Math.sin(lo) * up,
      Math.cos(la) * north + Math.sin(la) * up
    ]
    for (let s = MissileFlight.BURNOUT_S + 1; s <= untilS; s++) {
      ;[position, velocity] = MissileFlight.step(position, velocity, 1)
      if ((s - MissileFlight.BURNOUT_S) % 20 !== 0) continue
      const radius = Math.hypot(...position)
      if (radius < MissileFlight.RADIUS_KM + 80) break
      points.push({ s, lat: Math.asin(position[2] / radius) / DEG, lng: Math.atan2(position[1], position[0]) / DEG, altitudeKm: radius - MissileFlight.RADIUS_KM })
    }
    return points
  }

  private along(km: number): { lat: number, lng: number } {
    const a = km / MissileFlight.RADIUS_KM, la = this.site.lat * DEG, heading = this.headingDeg * DEG
    const lat = Math.asin(Math.sin(la) * Math.cos(a) + Math.cos(la) * Math.sin(a) * Math.cos(heading))
    return { lat: lat / DEG, lng: this.site.lng + Math.atan2(Math.sin(heading) * Math.sin(a) * Math.cos(la), Math.cos(a) - Math.sin(la) * Math.sin(lat)) / DEG }
  }

  private static acceleration(p: Vector, v: Vector): Vector {
    const g = -MissileFlight.MU / Math.hypot(...p) ** 3, w = MissileFlight.SPIN
    return [g * p[0] + 2 * w * v[1] + w * w * p[0], g * p[1] - 2 * w * v[0] + w * w * p[1], g * p[2]]
  }

  /** One step of the velocity Verlet scheme's midpoint form, good to metres over the hour of a flight at one second a step. */
  private static step(p: Vector, v: Vector, h: number): [Vector, Vector] {
    const add = (a: Vector, b: Vector, k: number): Vector => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
    const a = MissileFlight.acceleration(p, v)
    const middleV = add(v, a, h / 2)
    const middleA = MissileFlight.acceleration(add(p, v, h / 2), middleV)
    return [add(p, middleV, h), add(v, middleA, h)]
  }
}

/** The engine stands a witness by their feet, and puts their eyes this much higher. */
const EYE_OVER_FEET_M = 1.6

/** What each ship is, where it was and how it went. */
interface Ship {
  lat: number
  lng: number
  headingDeg: number
  speedMPerS: number
  /** The witness's eyes over the water, m, and where on board they are: m to starboard of her middle line, m forward of her middle. */
  eyeM: number
  starboardM: number
  forwardM: number
}
const OSAKA_BAY: Ship = { lat: 24 + 25 / 60, lng: -(17 + 9 / 60), headingDeg: 10, speedMPerS: 11.3, eyeM: 30, starboardM: -10.6, forwardM: -79 }
const ATREVIDA: Ship = { lat: 28.19, lng: -13.9, headingDeg: 230, speedMPerS: 6, eyeM: 9, starboardM: 0, forwardM: 7.5 }

/** The recordings' first instants, UTC, and how long they run. */
const START = Date.UTC(1976, 5, 22, 21, 13, 0)
const OSAKA_S = 32 * 60
const ATREVIDA_START = Date.UTC(1976, 5, 22, 21, 13, 0)
const ATREVIDA_S = 32 * 60
const at = (hour: number, minute: number, start = START) => Date.UTC(1976, 5, 22, hour, minute, 0) - start

/** Dr Padrón's: he gives the hour, 22:30 there, and no duration. */
const GALDAR_START = Date.UTC(1976, 5, 22, 21, 30, 0)
const GALDAR_S = 240
/** The scenario of a rounded hour: 22:20 there, when La Tarde has the ferry Villa de Agaete see it. */
const GALDAR_ROUNDED_START = Date.UTC(1976, 5, 22, 21, 20, 0)
/** The last climb of the road into Las Rosas from Gáldar (GC-293, from 183 to 188 m up, westwards): the car as its headlights catch the sphere, then stopped. */
const LAS_ROSAS = [{ s: 0, lat: 28.111066, lng: -15.680493 }, { s: 12, lat: 28.111093, lng: -15.680773 }, { s: 20, lat: 28.111109, lng: -15.680900 }, { s: 240, lat: 28.111109, lng: -15.680900 }]

/** The firing: see the head of this file. The first motor lights so that its glow is over the horizon at 2113. */
const SITE = { lat: 27.75, lng: -24.3 }
const HEADING_DEG = 270
const FIRED = [Date.UTC(1976, 5, 22, 21, 11, 12), Date.UTC(1976, 5, 22, 21, 12, 12)]
/**
 * How long after the second stage's burnout its gas is let out, s, and how fast it goes, km/s, FITTED together with the instant of the firing on the
 * altitudes the ship measured at 2115, 2120, 2125 and 2130. Not at burnout: 170 km up, half a tonne of gas has swept its own mass of air within a few
 * kilometres, and no globe opens.
 */
const RELEASE_AFTER_BURNOUT_S = 60
const GLOBE_KM_PER_S = 2.8

class CanariasCase {
  private static local(ms: number, offsetHours: number): string {
    return new Date(ms + offsetHours * 3600000).toISOString().slice(0, 19)
  }

  /** The ship's place after `s` seconds of its way, `passesAtS` being when it is where the source puts it. */
  private static placeOf(ship: Ship, s: number, passesAtS: number): { lat: number, lng: number, eastM: number, northM: number } {
    const run = (seconds: number) => ship.speedMPerS * (seconds - passesAtS)
    const [sin, cos] = [Math.sin(ship.headingDeg * DEG), Math.cos(ship.headingDeg * DEG)]
    // The metres the scene lays its scenery in (see GeoProjection), for the ship to stay under the witness all the way.
    const metresPerDegree = 111320
    return {
      lat: round(ship.lat + run(s) * cos / metresPerDegree, 6), lng: round(ship.lng + run(s) * sin / (metresPerDegree * Math.cos(ship.lat * DEG)), 6),
      eastM: round(ship.speedMPerS * s * sin, 1), northM: round(ship.speedMPerS * s * cos, 1)
    }
  }

  private static observerTrack(ship: Ship, durationS: number, passesAtS: number, gaze: { headingDeg: number, pitchDeg: number, fovDeg: number }) {
    return {
      keyframes: [0, durationS].map(s => {
        const { lat, lng } = CanariasCase.placeOf(ship, s, passesAtS)
        return { t: s * 1000, pose: { lat, lng, elevationM: round(ship.eyeM - EYE_OVER_FEET_M, 2), ...gaze } }
      })
    }
  }

  /** The ship under the witness, going as they go. */
  private static hull(ship: Ship, durationS: number, model: string, title: Text, why: Text) {
    const [sin, cos] = [Math.sin(ship.headingDeg * DEG), Math.cos(ship.headingDeg * DEG)]
    // Her middle, from the witness: back along where they stand on board.
    const [east, north] = [-(ship.starboardM * cos + ship.forwardM * sin), -(ship.forwardM * cos - ship.starboardM * sin)]
    const at = (s: number) => ({ eastM: round(east + ship.speedMPerS * s * sin, 2), northM: round(north + ship.speedMPerS * s * cos, 2), headingDeg: ship.headingDeg })
    const size = model === "ufoathome-ship-container" ? { widthM: 32.36, lengthM: 289.5, heightM: 50 } : { widthM: 10.2, lengthM: 75.5, heightM: 22 }
    return [{
      id: "ship", kind: "ship", title, ...at(0), sizeM: { value: size, basis: "derived", rationale: why }, model: { id: model },
      track: [{ t: 0, ...at(0) }, { t: durationS * 1000, ...at(durationS) }]
    }]
  }

  private static launches(start: number, durationS: number) {
    const why = (what: Text) => ({ en: `ASSUMED: ${what.en}`, fr: `SUPPOSÉ : ${what.fr}` })
    const path = why({
      en: "no source gives the place or the path. The place is where the glow's direction on the Osaka Bay's sketch crosses due west of the islands; the path is a Poseidon's full range, 4 600 km, on the least-energy ellipse, flown west",
      fr: "aucune source ne donne le lieu ni la trajectoire. Le lieu est là où la direction de la lueur sur le croquis de l'Osaka Bay croise le plein ouest des îles ; la trajectoire est la portée entière d'un Poseidon, 4 600 km, sur l'ellipse de moindre énergie, vers l'ouest"
    })
    const flight = new MissileFlight(SITE, HEADING_DEG)
    return FIRED.map((fired, index) => {
      const t0 = fired - start
      // The path is one assumption, stated where it starts.
      const assumed = (value: number, s: number) => s === 0 ? { value, basis: "assumed", rationale: path } : value
      return {
        id: `poseidon-${index + 1}`,
        title: { en: `Poseidon C-3 missile, no. ${index + 1} of the two`, fr: `Missile Poseidon C-3, n° ${index + 1} des deux` },
        vehicle: { name: "Poseidon C-3", mission: "SSBN-632, Eastern Test Range", engine: { propellant: said("solid", "stated", "both stages of a Poseidon burn solid propellant", "les deux étages d'un Poseidon brûlent un propergol solide", GCAT) } },
        track: flight.track(durationS - t0 / 1000 + 20).map(point => ({
          t: t0 + point.s * 1000, lat: assumed(round(point.lat, 4), point.s), lng: assumed(round(point.lng, 4), point.s), altitudeKm: assumed(round(point.altitudeKm, 1), point.s)
        })),
        burnFromT: t0, burnUntilT: t0 + MissileFlight.BURNOUT_S * 1000,
        jets: [{
          id: "globe", kind: "burst", fromT: t0 + (MissileFlight.BURNOUT_S + RELEASE_AFTER_BURNOUT_S) * 1000, untilT: t0 + (MissileFlight.BURNOUT_S + RELEASE_AFTER_BURNOUT_S + 2) * 1000,
          massKgPerS: said(250, "assumed", "gas let out all round once the motors are spent: half a tonne, which leaves the globe visible until about 2135, as said", "du gaz lâché tout autour une fois les moteurs éteints : une demi-tonne, qui laisse le globe visible jusque vers 21 h 35, comme dit"),
          condensedShare: 0.27, particleRadiusUm: 0.8, initialRadiusKm: 1, lifetimeS: 1620,
          speedKmPerS: { value: GLOBE_KM_PER_S, basis: "fitted", rationale: {
            en: "fitted on the upper limb's altitudes measured from the Osaka Bay from 2120 to 2135, which it does not meet everywhere: taken where the light falls to a third of its brightest, the computed limb is some 17 degrees up at 2125, for 24.5 measured, and 23 at 2130. A solid motor's exhaust leaves at about that speed",
            fr: "ajusté sur les hauteurs du bord supérieur mesurées de l'Osaka Bay de 21 h 20 à 21 h 35, sans les rejoindre partout : pris là où la lumière tombe au tiers de son maximum, le bord calculé est vers 17° à 21 h 25, pour 24,5° mesurés, et vers 23° à 21 h 30. Les gaz d'un moteur à propergol solide sortent à peu près à cette vitesse"
          } }
        }]
      }
    })
  }

  private static oval(sourceId: string, title: Text | undefined, color: string | undefined, look: Record<string, unknown>) {
    return { sourceId, shape: { ...(title ? { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color, angle: 0, selected: false, haloScale: 0, title } : {}), ...look } }
  }

  /**
   * A source holds its first shape before its first keyframe and its last one after its last: each that comes later than the recording's start is
   * unseen until the keyframe before, and each that goes is unseen from the first keyframe that leaves it out.
   */
  private static appearing<K extends { t: number, shapes: { sourceId: string, shape: Record<string, unknown> }[] }>(keyframes: K[]): K[] {
    const sources = new Set(keyframes.flatMap(keyframe => keyframe.shapes.map(({ sourceId }) => sourceId)))
    const bare = (value: unknown) => value && typeof value === "object" && "basis" in value ? (value as unknown as { value: unknown }).value : value
    for (const sourceId of sources) {
      const has = (keyframe: K) => keyframe.shapes.find(entry => entry.sourceId === sourceId)
      const unseen = (shape: Record<string, unknown>) => ({ sourceId, shape: { ...Object.fromEntries(Object.entries(shape).map(([key, value]) => [key, bare(value)])), transparency: 1 } })
      const first = keyframes.findIndex(has), last = keyframes.findLastIndex(has)
      if (first > 0) keyframes[first - 1]!.shapes.push(unseen(has(keyframes[first]!)!.shape))
      if (last < keyframes.length - 1) keyframes[last + 1]!.shapes.push(unseen(has(keyframes[last]!)!.shape))
    }
    return keyframes
  }

  osakaBay() {
    const sketch = (en: string, fr: string) => ({ basis: "derived", rationale: { en, fr }, source: MARINE_OBSERVER })
    const stated = (value: unknown, en: string, fr: string) => said(value, "stated", en, fr, MARINE_OBSERVER)
    const disc = { en: "The \"ghostly white disc\"", fr: "Le « disque blanc fantomatique »" }
    const glow = { en: "The pale orange glow, then \"beam\"", fr: "La lueur orange pâle, puis le « faisceau »" }
    const size = (widthDeg: number, heightDeg: number) => ({ widthDeg, heightDeg })
    const glowSketch = { en: "\"to the west\"; on the sketches, some 13 degrees to the right of the disc, at the scale of its altitude", fr: "« à l'ouest » ; sur les croquis, quelque 13° à droite du disque, à l'échelle de sa hauteur" }
    const aimGlow = (altitudeDeg: number) => ({ value: { azimuthDeg: 303, altitudeDeg }, ...sketch(glowSketch.en, glowSketch.fr) })
    const oval = CanariasCase.oval
    const keyframes = [
      { t: at(21, 13), shapes: [oval("glow", glow, "#ff9a4d", { transparency: 0.7, brightness: 0.35, blur: 0.9, aim: aimGlow(3), angular: size(10, 5) })] },
      { t: at(21, 15), shapes: [
        oval("glow", undefined, undefined, { aim: { azimuthDeg: 303, altitudeDeg: 3 }, angular: size(10, 6) }),
        oval("disc", disc, "#eef2f6", { transparency: 0.72, brightness: 0.35, blur: 0.12,
          aim: stated({ azimuthDeg: 290, altitudeDeg: 10 }, "\"an approximate altitude of 10° and bearing 290°\"", "« une hauteur approximative de 10° et un relèvement de 290° »"),
          angular: { value: size(7.6, 7.6), ...sketch("measured on the sketch of 2115, at the scale of the disc's altitude", "mesuré sur le croquis de 21 h 15, à l'échelle de la hauteur du disque") } })] },
      { t: at(21, 20), shapes: [
        oval("glow", undefined, undefined, { aim: { azimuthDeg: 303, altitudeDeg: 4 }, angular: size(10, 7) }),
        oval("disc", undefined, undefined, { aim: { azimuthDeg: 290, altitudeDeg: 11.5 }, angular: { value: size(16, 16), ...sketch("the sketch of 2120", "le croquis de 21 h 20") } })] },
      { t: at(21, 25), shapes: [
        oval("glow", undefined, undefined, { aim: { azimuthDeg: 303, altitudeDeg: 5 }, angular: size(12, 6) }),
        oval("disc", undefined, undefined, { aim: { azimuthDeg: 290, altitudeDeg: 12.25 }, blur: 0.05,
          angular: stated(size(24.5, 24.5), "\"the lower limb was touching the horizon and the upper limb had reached an altitude of 24° 30'\"", "« le bord inférieur touchait l'horizon et le bord supérieur avait atteint une hauteur de 24° 30' »") })] },
      { t: at(21, 30), shapes: [
        oval("glow", undefined, undefined, { aim: { azimuthDeg: 304, altitudeDeg: 7 }, angular: size(13, 2.5), angle: -30 }),
        oval("disc", undefined, undefined, { aim: { azimuthDeg: 290, altitudeDeg: 0 },
          angular: stated(size(49, 49), "\"half of the enlarged disc was below the horizon although its upper limb was still at an altitude of 24° 30'\"", "« la moitié du disque agrandi était sous l'horizon, bien que son bord supérieur fût toujours à 24° 30' de hauteur »") })] },
      { t: at(21, 35), shapes: [
        oval("glow", undefined, undefined, { aim: { azimuthDeg: 305, altitudeDeg: 8 }, angular: size(18, 2.5), angle: -30 }),
        oval("disc", undefined, undefined, { transparency: 0.88, aim: { azimuthDeg: 290, altitudeDeg: -8 }, angular: size(65, 65) })] },
      { t: at(21, 40), shapes: [oval("glow", undefined, undefined, { aim: { azimuthDeg: 305, altitudeDeg: 8 }, angular: size(18, 2.5) })] },
      { t: at(21, 45), shapes: [] }
    ]
    const passes = (Date.UTC(1976, 5, 22, 21, 15) - START) / 1000
    return {
      version: 5, id: "1976-06-22-OsakaBay",
      time: CanariasCase.local(START, 0), utcOffsetHours: stated(0, "the times are given in GMT", "les heures sont données en GMT"),
      durationSeconds: OSAKA_S,
      place: { value: { name: "Atlantic Ocean, 24° 25' N, 17° 09' W", locations: [{ lat: OSAKA_BAY.lat, lng: round(OSAKA_BAY.lng, 5) }] }, ...stated(0, "\"Position of ship at 2115: 24° 25'N, 17° 09'W\"", "« Position du navire à 21 h 15 : 24° 25' N, 17° 09' O »"), ...{ value: { name: "Atlantic Ocean, 24° 25' N, 17° 09' W", locations: [{ lat: round(OSAKA_BAY.lat, 5), lng: round(OSAKA_BAY.lng, 5) }] } } },
      observer: { id: "MooreR", title: { en: "Captain R. Moore, s.s. Osaka Bay", fr: "Le capitaine R. Moore, s.s. Osaka Bay" } },
      description: {
        en: "On the way from Cape Town to Southampton, Captain Moore, Mr Illingworth, second officer, and Mr Smullen see a pale orange glow behind a bank of towering cumulus to the west at 2113 GMT. At 2115 a \"ghostly white disc\" stands 10° up at a bearing of 290°. It grows for ten minutes until it touches the horizon, its upper limb 24° 30' up, then goes on growing as it sinks, the stars visible through it all the time. The glow lengthens \"like a searchlight beam\". By 2140 the disc is gone; the beam lasts five minutes more.",
        fr: "En route du Cap à Southampton, le capitaine Moore, M. Illingworth, second officier, et M. Smullen voient à 21 h 13 GMT une lueur orange pâle derrière un banc de cumulus bourgeonnants à l'ouest. À 21 h 15, un « disque blanc fantomatique » se tient à 10° de hauteur, au relèvement 290°. Il grandit pendant dix minutes jusqu'à toucher l'horizon, son bord supérieur à 24° 30', puis continue de grandir en s'enfonçant, les étoiles restant visibles au travers. La lueur s'allonge « comme un faisceau de projecteur ». À 21 h 40 le disque a disparu ; le faisceau dure cinq minutes de plus."
      },
      tags: ["at sea", "ship", "missile", "twilight phenomenon"],
      sources: [{ title: "Unidentified phenomenon", url: MARINE_OBSERVER.url, publication: { publisher: "The Marine Observer, Met Office", time: "1977-04" } }],
      instrument: "eye", summaryTime: 720,
      weatherTrack: { keyframes: [{ t: 0, weather: {
        cloudCover: stated(0.08, "\"no cloud apart from the cumulus could be seen at the time of the observation\", a bank of it to the west", "« aucun nuage autre que les cumulus n'était visible au moment de l'observation », un banc à l'ouest"),
        lowerCloudCover: 0.08, highCloudCover: 0, cloudDarkness: 0, cloudBaseM: 700,
        temperatureC: stated(20.2, "\"dry bulb 20.2°C\"", "« thermomètre sec 20,2 °C »"),
        relativeHumidity: said(0.89, "derived", "from the dry and wet bulbs, 20.2 and 19.0 °C", "d'après les thermomètres sec et mouillé, 20,2 et 19,0 °C", MARINE_OBSERVER),
        visibilityKm: stated(22.2, "\"visibility was about 12 n. mile\"", "« la visibilité était d'environ 12 milles »"),
        windDirectionDeg: stated(200, "\"wind 020° 20 knots\": from 020, towards 200", "« vent 020° 20 nœuds » : venant du 020, vers le 200"),
        windSpeed: stated(10.3, "\"wind 020° 20 knots\"", "« vent 020° 20 nœuds »"),
        precipitationType: "none", precipitationIntensity: 0, storm: false
      } }] },
      observerTrack: CanariasCase.observerTrack(OSAKA_BAY, OSAKA_S, passes, { headingDeg: 293, pitchDeg: 9, fovDeg: 60 }),
      timeline: { keyframes: CanariasCase.appearing(keyframes), order: ["disc", "glow"], groups: [] },
      soundTrack: { keyframes: [] },
      decor: CanariasCase.hull(OSAKA_BAY, OSAKA_S, "ufoathome-ship-container", { en: "The container ship Osaka Bay", fr: "Le porte-conteneurs Osaka Bay" }, {
        en: "289.5 m by 32.3 m, as the five ships of her class (P&O Nedlloyd's fleet list); her masthead's height assumed",
        fr: "289,5 m sur 32,3 m, comme les cinq navires de sa classe (liste de la flotte P&O Nedlloyd) ; la hauteur de son mât est supposée"
      })
    }
  }

  atrevida() {
    const quoted = (value: unknown, es: string, fr: string) => said(value, "stated", `"${es}"`, `« ${fr} »`, FILE_760622)
    const oval = CanariasCase.oval
    const west = { en: "He gives no bearing, only \"coming out of the land\": the island lies from the south-west to the north of the ship, and every other sighting puts it west", fr: "Il ne donne pas de relèvement, seulement « sortant de terre » : l'île s'étend du sud-ouest au nord du navire, et toutes les autres observations le placent à l'ouest" }
    const aim = (altitudeDeg: number) => ({ azimuthDeg: 272, altitudeDeg })
    const T = (s: number) => at(21, 27, ATREVIDA_START - 0) - 14 * 60000 + s * 1000
    const focus = { en: "The \"focus\" of intense yellow-blue light", fr: "Le « foyer » de lumière jaune-bleu intense" }
    const halo = { en: "The great yellow-blue halo", fr: "Le grand halo jaune-bleu" }
    const small = { en: "The smaller part, a bluish cloud", fr: "La partie plus petite, un nuage bleuté" }
    const altitude = quoted(aim(16.5), "Una vez tomada cierta altura (15º-18º) quedó quieto", "Ayant pris une certaine hauteur (15°-18°), il resta immobile")
    const keyframes = [
      { t: T(0), shapes: [oval("focus", focus, "#f4f0c8", { transparency: 0, brightness: 1, haloScale: 1, blur: 0.4, aim: { value: aim(1), basis: "assumed", rationale: west, source: FILE_760622 }, angular: { widthDeg: 0.5, heightDeg: 0.5 } })] },
      { t: T(60), shapes: [oval("focus", undefined, undefined, { aim: altitude, angular: { widthDeg: 0.7, heightDeg: 0.7 } })] },
      { t: T(180), shapes: [
        oval("focus", undefined, undefined, { aim: aim(16.5) }),
        oval("halo", halo, "#e6ecd8", { transparency: 0.75, brightness: 0.35, blur: 0.15, aim: aim(16.5), angular: { widthDeg: 6, heightDeg: 6 } })] },
      { t: T(300), shapes: [
        oval("focus", undefined, undefined, { aim: aim(18) }),
        oval("small", small, "#a9c8ff", { transparency: 0.4, brightness: 0.5, blur: 0.6, aim: aim(16), angular: { widthDeg: 1.5, heightDeg: 1.2 } }),
        oval("halo", undefined, undefined, { aim: aim(16.5), angular: { widthDeg: 24, heightDeg: 24 } })] },
      { t: T(345), shapes: [
        oval("focus", undefined, undefined, { aim: { azimuthDeg: 268, altitudeDeg: 26 }, angular: { widthDeg: 0.3, heightDeg: 0.3 } }),
        oval("small", undefined, undefined, { aim: aim(16) }),
        oval("halo", undefined, undefined, { aim: aim(16.5), angular: { widthDeg: 24, heightDeg: 24 } })] },
      { t: T(360), shapes: [oval("small", undefined, undefined, {}), oval("halo", undefined, undefined, {})] }
    ]
    return {
      version: 5, id: "1976-06-22-Atrevida",
      time: said(CanariasCase.local(ATREVIDA_START, 1), "assumed",
        "\"A las 21:27Z (22:27 hora local)\". The Osaka Bay, whose officers timed it, saw it from 2113: the recording starts there, the corvette's clock being taken as some fourteen minutes late or its hour as that of the entry",
        "« À 21:27Z (22:27 heure locale) ». L'Osaka Bay, dont les officiers ont minuté l'observation, l'a vu dès 21 h 13 : l'enregistrement commence là, l'heure de la corvette étant prise pour en retard de quelque quatorze minutes, ou pour celle de la consignation", FILE_760622),
      utcOffsetHours: quoted(1, "21:27Z (22:27 hora local)", "21:27Z (22:27 heure locale)"), durationSeconds: ATREVIDA_S,
      place: { value: { name: "3 nautical miles off Punta Lantailla, Fuerteventura", locations: [{ lat: ATREVIDA.lat, lng: ATREVIDA.lng }] }, basis: "derived",
        rationale: { en: "3 nautical miles off Punta Lantailla (the file's final report), taken to the south-east, the side of the open sea", fr: "à 3 milles nautiques de Punta Lantailla (rapport final du dossier), pris au sud-est, du côté du large" },
        source: { document: { en: "Investigating officer's report, file 760622, as translated by P. Gross's site", fr: "Rapport de l'officier enquêteur, dossier 760622, traduit sur le site de P. Gross" }, url: "https://ufologie.patrickgross.org/htm/canaries.htm" } },
      observer: { id: "AtrevidaCommander", title: { en: "The commander of the corvette Atrevida", fr: "Le commandant de la corvette Atrevida" } },
      description: {
        en: "The crew of the Spanish Navy corvette Atrevida, off the coast of Fuerteventura, sees an intense yellow-blue light come out of the land and rise towards the ship. It stops 15 to 18 degrees up. For some two minutes it turns its beam, then a great halo forms and stays for forty minutes. The light splits: the smaller part becomes a bluish cloud in the middle of the halo, the upper climbs in a fast, irregular spiral and is gone. The commander infers from the light on land and sea that it was near.",
        fr: "L'équipage de la corvette Atrevida de la marine espagnole, au large de Fuerteventura, voit une intense lumière jaune-bleu sortir de terre et s'élever vers le navire. Elle s'arrête à 15 à 18° de hauteur. Pendant deux minutes environ elle fait tourner son faisceau, puis un grand halo se forme et demeure quarante minutes. La lumière se divise : la partie la plus petite devient un nuage bleuté au centre du halo, la supérieure monte en une spirale rapide et irrégulière et disparaît. Le commandant déduit de la lumière sur la terre et la mer qu'il était proche."
      },
      tags: ["at sea", "ship", "navy", "missile", "twilight phenomenon"],
      sources: [
        { title: "Dos gigantes rojos cabalgando un misil", url: FILE_760622.url, publication: { publisher: "Naukas", time: "2016-06-22" } },
        { title: "Canary Islands, June 22, 1976", url: "https://ufologie.patrickgross.org/htm/canaries.htm", publication: { publisher: "Patrick Gross" } }
      ],
      instrument: "eye", summaryTime: 540,
      weatherTrack: { keyframes: [{ t: 0, weather: {
        cloudCover: said(0, "assumed", "no source states the sky; stars were seen through the globe from Gáldar", "aucune source ne dit l'état du ciel ; de Gáldar, on voyait les étoiles à travers le globe"),
        lowerCloudCover: 0, highCloudCover: 0, cloudDarkness: 0, precipitationType: "none", precipitationIntensity: 0, storm: false, windDirectionDeg: 200, windSpeed: 6
      } }] },
      observerTrack: CanariasCase.observerTrack(ATREVIDA, ATREVIDA_S, T(0) / 1000, { headingDeg: 272, pitchDeg: 10, fovDeg: 60 }),
      timeline: { keyframes: CanariasCase.appearing(keyframes), order: ["focus", "small", "halo"], groups: [] },
      soundTrack: { keyframes: [] },
      decor: CanariasCase.hull(ATREVIDA, ATREVIDA_S, "ufoathome-ship-corvette", { en: "The corvette Atrevida", fr: "La corvette Atrevida" }, {
        en: "75.5 m by 10.2 m (Hispanopedia, Navypedia); her masthead's height assumed",
        fr: "75,5 m sur 10,2 m (Hispanopedia, Navypedia) ; la hauteur de son mât est supposée"
      })
    }
  }

  /**
   * Dr Padrón's sphere, in angles. He gives metres and no distance: Campo, after Borraz, has it 15 to 20 m away. He also gives a radius of some
   * 30 m before it grows, and "a 20-story house" after, which is that same size: 30 m is taken as its width at first, as Campo does, close to
   * the 20 by 25 m of the taxi driver.
   */
  padron() {
    const oval = CanariasCase.oval
    const polygon = (sourceId: string, title: Text, color: string, points: [number, number][], look: Record<string, unknown>) =>
      ({ sourceId, shape: { kind: "polygon", points: points.map(([x, y]) => ({ x, y })), bounds: { x: 0, y: 0, width: Math.max(...points.map(([x]) => x)), height: Math.max(...points.map(([, y]) => y)) }, color, angle: 0, selected: false, haloScale: 0, title, ...look } })
    const quoted = (value: unknown, es: string, fr: string) => said(value, "stated", `"${es}"`, `« ${fr} »`, PADRON)
    const AZIMUTH = 272, DISTANCE_M = 32.5, EYE_M = 1.2
    // What a thing `widthM` by `heightM`, its middle `upM` over the ground and `acrossM` to the right of the sphere's, looks like from the car.
    const seen = (widthM: number, heightM: number, upM: number, acrossM = 0, awayM = DISTANCE_M) => {
      const slant = Math.hypot(awayM, upM - EYE_M)
      const angle = (sizeM: number) => round(2 * Math.atan(sizeM / 2 / slant) / DEG, 2)
      return { aim: { azimuthDeg: round(AZIMUTH + Math.atan(acrossM / awayM) / DEG, 2), altitudeDeg: round(Math.atan((upM - EYE_M) / awayM) / DEG, 2) }, angular: { widthDeg: angle(widthM), heightDeg: angle(heightM) } }
    }
    // A ball is seen by its tangents, wider than its diameter at that distance.
    const ball = (radiusM: number, upM: number, awayM = DISTANCE_M) => {
      const slant = Math.hypot(awayM, upM - EYE_M), widthDeg = round(2 * Math.asin(Math.min(0.99, radiusM / slant)) / DEG, 1)
      return { aim: seen(1, 1, upM, 0, awayM).aim, angular: { widthDeg, heightDeg: widthDeg } }
    }
    const sizeWhy = {
      en: "\"su radio era como de 30m\", then \"huge like a 20-story house\", which is the same size: 30 m is taken as its width before it grew, as Campo does, near the 25 by 20 m of the taxi driver. He gives no distance: 15 to 20 m to its nearest side, as Campo puts it",
      fr: "« son rayon était d'environ 30 m », puis « énorme comme une maison de 20 étages », ce qui est la même taille : 30 m est pris pour sa largeur avant qu'elle grossisse, comme le fait Campo, près des 25 m sur 20 du chauffeur. Il ne donne pas de distance : de 15 à 20 m jusqu'à son bord le plus proche, comme l'écrit Campo"
    }
    const aimWhy = {
      en: "no direction is given for the first sight; the file's sketch (p. 89) puts the great sphere towards Tenerife, to the left of the Teide, which bears 281 from here",
      fr: "aucune direction n'est donnée pour la première vue ; le croquis du dossier (p. 89) met la grande sphère vers Tenerife, à gauche du Teide, qui est au 281 d'ici"
    }
    const measured = (look: { aim: unknown, angular: unknown }) => ({
      aim: { value: look.aim, basis: "derived", rationale: aimWhy, source: PADRON }, angular: { value: look.angular, basis: "derived", rationale: sizeWhy, source: PADRON }
    })
    const sphere = { en: "The transparent sphere, electric blue", fr: "La sphère transparente, bleu électrique" }
    // Facing right, in profile: head with its headgear, chest, arm forward, legs.
    const PROFILE: [number, number][] = [[3, 0], [6, 0], [7.4, 1], [7.2, 2.6], [6, 3.2], [7.6, 4.6], [9.8, 6.8], [9.2, 7.6], [7.2, 6.4], [7, 10], [7.2, 15], [7, 19], [9, 20], [3.4, 20], [3.8, 15], [3, 10], [2.4, 6], [3.2, 3.6], [2.4, 1.4]].map(([x, y]) => [x! - 2.4, y!])
    const mirrored = PROFILE.map(([x, y]): [number, number] => [7.4 - x, y])
    const console: [number, number][] = [[1, 0], [9, 0], [10, 3], [8.6, 4], [8.6, 10], [1.4, 10], [1.4, 4], [0, 3]]
    const PLATFORM_M = 10
    const inside = (awayM = DISTANCE_M) => [
      ...([-5, 0, 5] as const).map((acrossM, index) => polygon(`console-${index + 1}`, { en: `Console ${index + 1} of three`, fr: `Console ${index + 1} sur trois` }, "#8d949b", console,
        { brightness: 0.35, transparency: 0, blur: 0.05, ...seen(2.2, 1.6, PLATFORM_M + 0.9, acrossM, awayM) })),
      polygon("figure-left", { en: "Figure in red, on the left, in profile", fr: "Personnage en rouge, à gauche, de profil" }, "#c8101c", PROFILE, { brightness: 0.45, transparency: 0, blur: 0.03, ...seen(1.1, 2.75, PLATFORM_M + 1.5, -2.6, awayM) }),
      polygon("figure-right", { en: "Figure in red, on the right, in profile", fr: "Personnage en rouge, à droite, de profil" }, "#c8101c", mirrored, { brightness: 0.45, transparency: 0, blur: 0.03, ...seen(1.1, 2.75, PLATFORM_M + 1.5, 2.6, awayM) })
    ]
    const platform = (look: Record<string, unknown> = {}) => oval("platform", { en: "The aluminium-coloured platform", fr: "La plate-forme couleur aluminium" }, "#b4bac0", { brightness: 0.35, transparency: 0.1, blur: 0.05, ...seen(28, 1.2, PLATFORM_M), ...look })
    const tube = (look: Record<string, unknown> = {}) => oval("tube", { en: "The semi-transparent central tube", fr: "Le tube central semi-transparent" }, "#9cc4e8", { brightness: 0.3, transparency: 0.75, blur: 0.1, ...seen(1.6, 14, PLATFORM_M + 8), ...look })
    const smoke = (look: Record<string, unknown>) => oval("smoke", { en: "The bluish smoke, spreading along the inside of the sphere", fr: "La fumée bleutée, qui gagne le pourtour intérieur de la sphère" }, "#7fb0e6", { brightness: 0.35, blur: 0.7, ...look })
    const body = (look: Record<string, unknown>) => oval("sphere", sphere, "#2f7dff", { brightness: 0.35, transparency: 0.85, blur: 0.04, haloScale: 0, ...look })
    const ORDER = ["sphere", "smoke", "blue-halo", "white-halo", "red", "spindle", "tube", "platform", "console-1", "console-2", "console-3", "figure-left", "figure-right"]
    /** East and north, m, of where the recording starts. */
    const way = (point: { lat: number, lng: number }) => ({
      eastM: round((point.lng - LAS_ROSAS[0]!.lng) * 111320 * Math.cos(LAS_ROSAS[0]!.lat * DEG), 2), northM: round((point.lat - LAS_ROSAS[0]!.lat) * 111320, 2)
    })
    const gone = { transparency: 1, brightness: 0 }
    const S = (s: number) => s * 1000
    const [first, grown] = [ball(15, 15.5), ball(30, 31)]
    const high = ball(30, 150, 160), away = ball(30, 420, 2400)
    const [spindle, white, blue] = [
      (look: Record<string, unknown>) => oval("spindle", { en: "The bluish spindle", fr: "Le fuseau bleuté" }, "#8ab6f2", { brightness: 0.8, transparency: 0, blur: 0.25, ...look }),
      (look: Record<string, unknown>) => oval("white-halo", { en: "The brilliant white halo", fr: "Le halo blanc brillant" }, "#f2f5fb", { brightness: 0.35, transparency: 0.82, blur: 0.5, ...look }),
      (look: Record<string, unknown>) => oval("blue-halo", { en: "The second halo, brilliant blue", fr: "Le second halo, bleu très brillant" }, "#5c93ff", { brightness: 0.4, transparency: 0.82, blur: 0.5, ...look })
    ]
    const red = (look: Record<string, unknown>) => oval("red", { en: "The red underneath", fr: "Le rouge en dessous" }, "#e2482e", { brightness: 0.7, transparency: 0, blur: 0.3, ...look })
    const at = (altitudeDeg: number, widthDeg: number, heightDeg = widthDeg) => ({ aim: { azimuthDeg: 281, altitudeDeg }, angular: { widthDeg, heightDeg } })
    const keyframes = [
      ...[[0, 72.5], [12, 45], [20, DISTANCE_M]].map(([s, awayM]) => ({ t: S(s), shapes: [
        body(s === 0 ? measured(ball(15, 15.5, awayM)) : ball(15, 15.5, awayM)), platform(seen(28, 1.2, PLATFORM_M, 0, awayM)), tube(seen(1.6, 14, PLATFORM_M + 8, 0, awayM)), ...inside(awayM)
      ] })),
      { t: S(30), shapes: [body(first), platform(), tube(), smoke({ ...seen(1.6, 1.6, PLATFORM_M + 15), transparency: 0.9 }), ...inside()] },
      { t: S(50), shapes: [body(first), platform(), tube(), smoke({ ...first, transparency: 0.9 }), ...inside()] },
      { t: S(80), shapes: [body({ ...grown }), platform(), tube(), smoke({ ...grown, transparency: 0.9 }), ...inside()] },
      { t: S(125), shapes: [body(high), platform({ ...seen(28, 1.2, 145, 0, 160) }), tube({ ...seen(1.6, 14, 153, 0, 160) }), smoke({ ...high, transparency: 0.9 }),
        ...inside().map((entry, index) => ({ ...entry, shape: { ...entry.shape, ...(index < 3 ? seen(2.2, 1.6, 146, [-5, 0, 5][index], 160) : seen(1.1, 2.75, 146.5, index === 3 ? -2.6 : 2.6, 160)) } }))] },
      { t: S(160), shapes: [body({ ...away, aim: { azimuthDeg: 281, altitudeDeg: 14 }, transparency: 0.5 })] },
      { t: S(166), shapes: [body({ ...at(12, 1.2), ...gone }), spindle(at(12, 1, 3)), red(at(10.2, 0.8, 1)), white({ ...at(12, 2), transparency: 0.95 })] },
      { t: S(185), shapes: [spindle(at(11, 1, 3)), red(at(9.2, 0.8, 1)), white(at(11, 7)), blue({ ...at(11, 7), transparency: 0.95 })] },
      { t: S(215), shapes: [spindle(at(9, 0.4, 1.2)), red(at(8.4, 0.3, 0.4)), white(at(9, 9)), blue(at(9, 14))] },
      { t: S(235), shapes: [spindle({ ...at(8, 0.2, 0.6), ...gone }), red({ ...at(7.7, 0.2, 0.2), ...gone }), white({ ...at(8, 10), ...gone }), blue({ ...at(8, 16), ...gone })] }
    ]
    return {
      version: 5, id: "1976-06-22-Padron",
      time: quoted(CanariasCase.local(GALDAR_START, 1), "eran las 22:30 horas", "il était 22 h 30"),
      utcOffsetHours: said(1, "stated", "local time, as in the same file: \"21:27Z (22:27 hora local)\"", "heure locale, comme dans le même dossier : « 21:27Z (22:27 heure locale) »", FILE_760622),
      durationSeconds: said(GALDAR_S, "assumed", "no duration is given for any part of his account: the pace of the scenes is supposed", "aucune durée n'est donnée pour aucune partie de son récit : le rythme des scènes est supposé"),
      place: { value: { name: "Las Rosas, Gáldar, Gran Canaria", locations: [{ lat: LAS_ROSAS.at(-1)!.lat, lng: LAS_ROSAS.at(-1)!.lng }] }, basis: "derived",
        rationale: { en: "Las Rosas, Gáldar, \"al remontar el último repecho fuerte del camino\": the road into the hamlet; the house is not located", fr: "Las Rosas, Gáldar, « en gravissant la dernière forte côte du chemin » : la route qui entre dans le hameau ; la maison n'est pas située" }, source: PADRON },
      observer: { id: "PadronLeonFranciscoJulio", title: { en: "Dr Francisco Julio Padrón León, physician", fr: "Dr Francisco Julio Padrón León, médecin" } },
      description: {
        en: "Called to a sick woman in Las Rosas, the physician of Guía rides in a taxi with the driver and one of her sons. On the last steep climb the headlights catch a slightly luminous sphere, still and very close to the ground, so transparent that the stars show through, of a faint electric blue. In its lower third he sees an aluminium-coloured platform, three large consoles and two huge figures, 2.5 to 3 m tall, all in red, facing each other, always in profile. The driver sees it too. As the car reaches the house a bluish smoke comes out of a central tube and spreads inside the sphere, which grows as huge as a 20-storey house, the platform and the figures keeping their size, and rises slowly with, it seems to him, a very faint whistling. High up, it moves slowly towards Tenerife, then at enormous speed, dissolves into a bluish spindle with red underneath, a white halo then a blue one, and is gone.",
        fr: "Appelé auprès d'une malade à Las Rosas, le médecin de Guía est dans un taxi avec le chauffeur et l'un des fils de celle-ci. Dans la dernière forte côte, les phares éclairent une sphère un peu lumineuse, immobile et très près du sol, si transparente que les étoiles se voient au travers, d'un bleu électrique ténu. Dans son tiers inférieur, il voit une plate-forme couleur aluminium, trois grandes consoles et deux personnages énormes, de 2,50 à 3 m, tout en rouge, face à face, toujours de profil. Le chauffeur la voit aussi. Quand la voiture atteint la maison, une fumée bleutée sort d'un tube central et se répand dans la sphère, qui grossit jusqu'à la taille d'une maison de 20 étages, la plate-forme et les personnages gardant la leur, et s'élève lentement avec, lui semble-t-il, un sifflement très ténu. Une fois haute, elle va lentement vers Tenerife, puis à une vitesse énorme, se dissout en un fuseau bleuté, rouge en dessous, avec un halo blanc puis un bleu, et disparaît."
      },
      tags: ["entities", "taxi", "sphere", "missile", "twilight phenomenon"],
      sources: [
        { title: "Dos gigantes rojos cabalgando un misil", url: PADRON.url, publication: { publisher: "Naukas", time: "2016-06-22" } },
        { title: "Canary Islands, June 22, 1976", url: PADRON_EN.url, publication: { publisher: "Patrick Gross" } }
      ],
      instrument: "eye", summaryTime: 40,
      weatherTrack: { keyframes: [{ t: 0, weather: {
        cloudCover: quoted(0, "a través de ella se podía ver las estrellas del cielo", "à travers elle on pouvait voir les étoiles du ciel"),
        lowerCloudCover: 0, highCloudCover: 0, cloudDarkness: 0, precipitationType: "none", precipitationIntensity: 0, storm: false, windDirectionDeg: 20, windSpeed: 4
      } }] },
      // In the car up the climb, then out beside it ("the doctor got out of the car", the driver told El Eco de Canarias), his eyes on the sphere.
      observerTrack: { keyframes: [
        ...LAS_ROSAS.slice(0, 3).map(({ s, lat, lng }) => ({ t: S(s), pose: { lat, lng, elevationM: 0, headingDeg: AZIMUTH, pitchDeg: 9, fovDeg: 75 } })),
        ...([[23, 1.7, AZIMUTH, 16], [30, 2.6, AZIMUTH, 20], [55, 2.6, AZIMUTH, 20], [80, 2.6, AZIMUTH, 27], [125, 2.6, AZIMUTH, 38], [160, 2.6, 281, 14], [240, 2.6, 281, 10]] as const).map(([s, northM, headingDeg, pitchDeg]) => ({
          t: S(s), pose: { lat: round(LAS_ROSAS.at(-1)!.lat + northM / 111320, 6), lng: LAS_ROSAS.at(-1)!.lng, elevationM: 0, headingDeg, pitchDeg, fovDeg: 75 }
        }))
      ] },
      timeline: { keyframes: CanariasCase.appearing(keyframes), order: ORDER, groups: [] },
      soundTrack: { keyframes: [
        { t: 0, sound: { kind: "none", volume: 0, pitchHz: 0 } },
        { t: S(85), sound: { kind: "whistle", volume: 0.12, pitchHz: 2000 } },
        { t: S(125), sound: { kind: "none", volume: 0, pitchHz: 0 } }
      ] },
      decor: [{
        id: "taxi", kind: "vehicle", title: { en: "The taxi (its make is not given)", fr: "Le taxi (sa marque n'est pas donnée)" }, ...way(LAS_ROSAS[0]!), headingDeg: AZIMUTH, lit: false,
        track: LAS_ROSAS.map(point => ({ t: S(point.s), ...way(point), headingDeg: AZIMUTH })),
        occludesSourceIds: ORDER,
        sizeM: said({ widthM: 1.8, lengthM: 4.6, heightM: 1.45 }, "assumed", "a saloon of the time; no source gives the car", "une berline de l'époque ; aucune source ne donne la voiture"),
        observerFacing: "front", observerKeyframes: [{ t: 0, side: "front-right", facing: "front" }, { t: S(23) }], engine: { kind: "car", noise: 1 }, headlights: "auto",
        // ASSUMED: put out once the car has stopped. On, what they light in the air is in front of what he looks at.
        headlightKeyframes: [{ t: 0, mode: "auto" }, { t: S(23), mode: "off" }],
        windows: { front: 10, "front-left": 10, "front-right": 10, "behind-left": 10, "behind-right": 10 }
      }]
    }
  }

  /** The same place, sky and ship, with the missiles in it and the witness's drawing left out. */
  static reading(account: Record<string, unknown>, start: number, durationS: number) {
    const { description: _description, image: _image, ...rest } = account
    return {
      ...rest, id: `${account.id as string}-poseidon`, timeline: { keyframes: [], order: [], groups: [] },
      skyEvents: { launches: CanariasCase.launches(start, durationS) }
    }
  }

  /** The surroundings taken once beside a ship's account, which its reading shares: whichever of the annexes are there. */
  private static snapshots(name: string): Record<string, unknown> {
    const account = name.replace("interpretation", "observer").replace(/-poseidon.*$/, "")
    const imagery = "Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community"
    const groups: [string, string, string][] = [
      ["relief", "zip", "© AWS Open Data (SRTM, ETOPO1)"], ["imagery", "zip", imagery], ["map", "zip", imagery],
      ...["roads", "water", "railways", "crops"].map((group): [string, string, string] => [group, "json", ""])
    ]
    return Object.fromEntries(groups.map(([group, extension, attribution]) => [group, `${account}.${group}.${extension}`, attribution])
      .filter(([, src]) => existsSync(path.join(OUT, src)))
      // A survey states its own credit; an archive of pictures does not.
      .map(([group, src, attribution]) => [group, { src, takenOn: "2026-12-25", attribution: attribution || JSON.parse(readFileSync(path.join(OUT, src), "utf8")).attribution, ...(group === "imagery" ? { observationYear: 1976 } : {}) }]))
  }

  /** Writes a recording, keeping the snapshots of the surroundings a previous one was given. */
  static write(name: string, recording: Record<string, unknown>): void {
    const file = path.join(OUT, `${name}.json`)
    const before = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {}
    const snapshots = CanariasCase.snapshots(name)
    if (Object.keys(snapshots).length > 0) recording = { ...recording, snapshots }
    else if (before.snapshots) recording = { ...recording, snapshots: before.snapshots }
    writeFileSync(file, JSON.stringify(recording, undefined, 1) + "\n")
  }

  build(): void {
    const osaka = this.osakaBay(), atrevida = this.atrevida(), padron = this.padron()
    CanariasCase.write("observer-canarias-osaka-bay", osaka)
    CanariasCase.write("observer-canarias-atrevida", atrevida)
    CanariasCase.write("interpretation-canarias-osaka-bay-poseidon", CanariasCase.reading(osaka, START, OSAKA_S))
    CanariasCase.write("interpretation-canarias-atrevida-poseidon", CanariasCase.reading(atrevida, ATREVIDA_START, ATREVIDA_S))
    CanariasCase.write("observer-canarias-padron", padron)
    // Without his sphere, its whistling goes too.
    CanariasCase.write("interpretation-canarias-padron-poseidon", { ...CanariasCase.reading(padron, GALDAR_START, GALDAR_S), soundTrack: { keyframes: [] } })
    CanariasCase.write("interpretation-canarias-padron-poseidon-2220", {
      ...CanariasCase.reading(padron, GALDAR_ROUNDED_START, GALDAR_S), id: `${padron.id}-poseidon-2220`, soundTrack: { keyframes: [] },
      time: said(CanariasCase.local(GALDAR_ROUNDED_START, 1), "assumed",
        "a scenario, not what he said: he says 22:30, taken here as a rounded hour. La Tarde has the same phenomenon seen at 22:14 from Los Llanos de Aridane and at 22:20 from the ferry Villa de Agaete",
        "un scénario, pas ce qu'il a dit : il dit 22 h 30, pris ici pour une heure arrondie. La Tarde fait voir le même phénomène à 22 h 14 de Los Llanos de Aridane et à 22 h 20 du ferry Villa de Agaete", LA_TARDE)
    })
    const scenario = { en: "Scenario: the same two missiles, if it was 22:20 and not 22:30", fr: "Scénario : les deux mêmes missiles, s'il était 22 h 20 et non 22 h 30",
      es: "Escenario: los dos mismos misiles, si eran las 22:20 y no las 22:30", it: "Scenario: gli stessi due missili, se erano le 22:20 e non le 22:30" }
    const poseidon = { en: "Two Poseidon C-3 missiles fired from a submarine 800 to 1,000 km to the west, their gas still in the Sun", fr: "Deux missiles Poseidon C-3 tirés d'un sous-marin de 800 à 1 000 km à l'ouest, leurs gaz encore au soleil",
      es: "Dos misiles Poseidon C-3 lanzados desde un submarino entre 800 y 1.000 km al oeste, su gas todavía al sol", it: "Due missili Poseidon C-3 lanciati da un sottomarino da 800 a 1.000 km a ovest, il loro gas ancora al sole" }
    CanariasCase.write("case-canarias-1976", {
      id: "Canarias1976", title: "Canarias", time: "1976-06-22 21:13",
      summary: {
        en: "Evening of 22 June 1976. A light rises in the west and swells into a huge transparent globe, seen from all the Canary Islands and from two ships: the Osaka Bay, 400 km to the south, whose officers take its bearing and altitude every five minutes, and the corvette Atrevida, whose commander judges it near. In Gáldar, a physician in a taxi describes a sphere close to the ground, with two tall figures in red. Two Poseidon missiles were being tested that evening.",
        fr: "Soir du 22 juin 1976. Une lumière monte à l'ouest et enfle en un immense globe transparent, vu de toutes les Canaries et de deux navires : l'Osaka Bay, à 400 km au sud, dont les officiers relèvent la direction et la hauteur toutes les cinq minutes, et la corvette Atrevida, dont le commandant le juge proche. À Gáldar, un médecin en taxi décrit une sphère au ras du sol, avec deux grands personnages en rouge. Deux missiles Poseidon étaient essayés ce soir-là.",
        es: "Atardecer del 22 de junio de 1976. Una luz sube por el oeste y crece hasta ser un inmenso globo transparente, visto desde todas las Canarias y desde dos barcos: el Osaka Bay, 400 km al sur, cuyos oficiales miden su dirección y su altura cada cinco minutos, y la corbeta Atrevida, cuyo comandante lo cree cercano. En Gáldar, un médico que va en taxi describe una esfera a ras del suelo, con dos grandes figuras vestidas de rojo. Aquella noche se ensayaban dos misiles Poseidon.",
        it: "Sera del 22 giugno 1976. Una luce sale a ovest e cresce fino a diventare un immenso globo trasparente, visto da tutte le Canarie e da due navi: la Osaka Bay, 400 km a sud, i cui ufficiali ne rilevano direzione e altezza ogni cinque minuti, e la corvetta Atrevida, il cui comandante lo giudica vicino. A Gáldar, un medico in taxi descrive una sfera a filo del suolo, con due grandi figure in rosso. Quella sera si provavano due missili Poseidon."
      },
      events: [
        { type: "event", eventType: "sighting", id: "osaka-bay", time: "1976-06-22 21:13", title: osaka.observer.title, url: "observer-canarias-osaka-bay.json" },
        { type: "event", eventType: "sighting", interpretationOf: "osaka-bay", title: poseidon, url: "interpretation-canarias-osaka-bay-poseidon.json" },
        { type: "event", eventType: "sighting", id: "atrevida", time: "1976-06-22 21:27", title: atrevida.observer.title, url: "observer-canarias-atrevida.json" },
        { type: "event", eventType: "sighting", interpretationOf: "atrevida", title: poseidon, url: "interpretation-canarias-atrevida-poseidon.json" },
        { type: "event", eventType: "sighting", id: "padron", time: "1976-06-22 21:30", title: padron.observer.title, url: "observer-canarias-padron.json" },
        { type: "event", eventType: "sighting", interpretationOf: "padron", title: poseidon, url: "interpretation-canarias-padron-poseidon.json" },
        { type: "event", eventType: "sighting", interpretationOf: "padron", title: scenario, url: "interpretation-canarias-padron-poseidon-2220.json" }
      ]
    })
  }
}

new CanariasCase().build()
