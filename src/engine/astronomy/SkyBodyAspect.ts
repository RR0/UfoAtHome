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
        moonPhase: SkyBodyAspects.moonPhaseName(phase.phaseFraction)
      }
    }
    const illumination = Astronomy.Illumination(Astronomy.Body[body], date)
    const distanceKm = illumination.geo_dist * SkyBodyAspects.AU_KM
    const diameterDeg = 2 * Math.asin(SkyBodyAspects.RADIUS_KM[body] / distanceKm) * 180 / Math.PI
    return body === "Sun" ? { ...position, diameterDeg } : { ...position, diameterDeg, illuminatedFraction: illumination.phase_fraction }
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
