import * as Astronomy from "astronomy-engine"
import { computeBodyPosition, computeMoonPhase, type CelestialBody, type ObserverGeo } from "./CelestialPositions.js"
import { LunarDisc } from "./LunarDisc.js"

/** The eight phases of the Moon as they are named, from new round to new again. */
export type MoonPhaseName = "new" | "waxingCrescent" | "firstQuarter" | "waxingGibbous" | "full" | "waningGibbous" | "lastQuarter" | "waningCrescent"

/** How a body of the sky looks from a place at an instant: where it stands, how big its disc is, and how much of that disc the Sun lights. */
export interface SkyBodyAspect {
  /** Above the horizon, degrees, refracted as it is seen (negative below). */
  altitudeDeg: number
  /** From north through east, degrees. */
  azimuthDeg: number
  /** The angle its disc spans, degrees. */
  diameterDeg: number
  /** Share of its disc lit as seen from here, 0 to 1. Absent for the Sun, which is the light. */
  illuminatedFraction?: number
  /** For the Moon: which of its eight phases it is in. */
  moonPhase?: MoonPhaseName
  /**
   * Which way its lit side faces, as the observer sees it: degrees clockwise from the top of the disc (the side towards the zenith), 90 its
   * right. Absent for the Sun, and for a disc lit whole or nearly (see FULL_DISC), which has no lit side to tell.
   */
  litSideDeg?: number
}

/**
 * What a reader pointing at the Sun, the Moon or a planet wants to know of it: where it is (height and azimuth), how big it looks, and for
 * a body whose look changes with the angle the Sun lights it from, how much of it is lit (the Moon's phase, Venus's crescent, Mars's gibbous
 * disc). Asked for when the pointer is on it, Alt held: one ephemeris call, nothing per frame.
 */
export class SkyBodyAspects {
  /** Equatorial radii, km (IAU). Saturn's is its globe's: the rings are not its disc. */
  private static readonly RADIUS_KM: Readonly<Record<Exclude<CelestialBody, "Moon">, number>> = {
    Sun: 695_700,
    Venus: 6_051.8,
    Mars: 3_396.2,
    Jupiter: 71_492,
    Saturn: 60_268
  }
  private static readonly AU_KM = 149_597_870.7
  /** Lit this much, a disc shows no side lit more than another to the eye. */
  static readonly FULL_DISC = 0.99
  private static readonly DEG = Math.PI / 180
  private static readonly PHASES: readonly MoonPhaseName[] = ["new", "waxingCrescent", "firstQuarter", "waxingGibbous", "full", "waningGibbous", "lastQuarter", "waningCrescent"]

  /** How `body` looks from `observer` at `date`. */
  static of(body: CelestialBody, date: Date, observer: ObserverGeo): SkyBodyAspect {
    const position = computeBodyPosition(body, date, observer)
    if (body === "Moon") {
      const phase = computeMoonPhase(date)
      return {
        ...position,
        // From where the observer stands, not the centre of the Earth: a degree's sixtieth closer overhead.
        diameterDeg: 2 * LunarDisc.apparentRadiusDeg(date, observer),
        illuminatedFraction: phase.illuminatedFraction,
        moonPhase: SkyBodyAspects.moonPhaseName(phase.phaseFraction),
        ...SkyBodyAspects.litSide(body, phase.illuminatedFraction, date, observer)
      }
    }
    const illumination = Astronomy.Illumination(Astronomy.Body[body], date)
    const distanceKm = illumination.geo_dist * SkyBodyAspects.AU_KM
    const diameterDeg = 2 * Math.asin(SkyBodyAspects.RADIUS_KM[body] / distanceKm) * 180 / Math.PI
    if (body === "Sun") return { ...position, diameterDeg }
    return { ...position, diameterDeg, illuminatedFraction: illumination.phase_fraction, ...SkyBodyAspects.litSide(body, illumination.phase_fraction, date, observer) }
  }

  /**
   * The side of `body` the Sun lights, turned to the observer's vertical: the position angle of the bright limb (the direction of the Sun
   * from the body on the sky, from celestial north through east, Meeus 48.5) less the parallactic angle (how far celestial north at the body
   * leans from the zenith, Meeus 14.1). Seen facing the body, east is to the left, so an angle from the top towards east is anticlockwise:
   * the clockwise angle is its opposite. Why an evening crescent at the tropics lies on its back and one at Paris leans on its side.
   */
  private static litSide(body: CelestialBody, lit: number, date: Date, observer: ObserverGeo): { litSideDeg?: number } {
    if (lit >= SkyBodyAspects.FULL_DISC) return {}
    const where = new Astronomy.Observer(observer.lat, observer.lng, observer.elevationM)
    const it = Astronomy.Equator(Astronomy.Body[body], date, where, true, true)
    const sun = Astronomy.Equator(Astronomy.Body.Sun, date, where, true, true)
    const d = SkyBodyAspects.DEG
    const [ra, dec, sunRa, sunDec] = [it.ra * 15 * d, it.dec * d, sun.ra * 15 * d, sun.dec * d]
    const brightLimb = Math.atan2(Math.cos(sunDec) * Math.sin(sunRa - ra), Math.sin(sunDec) * Math.cos(dec) - Math.cos(sunDec) * Math.sin(dec) * Math.cos(sunRa - ra))
    const hourAngle = (Astronomy.SiderealTime(date) + observer.lng / 15) * 15 * d - ra
    const latitude = observer.lat * d
    const parallactic = Math.atan2(Math.sin(hourAngle), Math.tan(latitude) * Math.cos(dec) - Math.sin(dec) * Math.cos(hourAngle))
    const clockwise = -(brightLimb - parallactic) / d
    return { litSideDeg: ((clockwise % 360) + 360) % 360 }
  }

  /**
   * The phase named for how far the Moon has gone round from the Sun (0 new, 0.5 full, see MoonPhase.phaseFraction): eight equal arcs, each
   * centred on its name, so the quarters are the 45° round the half Moon, as almanacs and phone apps round them.
   */
  static moonPhaseName(phaseFraction: number): MoonPhaseName {
    const turned = ((phaseFraction % 1) + 1) % 1
    return SkyBodyAspects.PHASES[Math.floor(turned * 8 + 0.5) % 8]!
  }
}
