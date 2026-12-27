import type { SkyEventFrame } from "../SkyEventKind.js"
import type { GeoPoint, ReentryJson } from "./Reentry.js"

type Drift = { eastM: number, northM: number }
type Conditions = Pick<SkyEventFrame, "wind" | "windHistory">

/** A parcel is transported from its own release, never stepped from the previous
 * video frame. Heights are above sea level, horizontal velocities positive east/north. */
export class DustMotion {
  private static readonly RAD = Math.PI / 180

  /** Exponential decay of ascent speed due to cooling and entrainment. The
   * e-folding time is a model input rather than a universal atmospheric constant. */
  static rise(speed: number, seconds: number, cooling: number): number {
    return -speed * cooling * Math.expm1(-seconds / cooling)
  }

  /** Displacement by a stratified flow. Integrate along the rising path, using
   * the mean altitude in each linear layer. Outside the profile hold the end wind. */
  static drift(levels: ReentryJson["dustWind"], height: number, speed: number, cooling: number,
    age: number, fallback: Drift): Drift {
    if (!levels?.length) return fallback
    let east = 0, north = 0, from = 0
    const top = height + DustMotion.rise(speed, age, cooling)
    for (let i = 0; i <= levels.length && from < age; i++) {
      const a = levels[Math.max(0, i - 1)]
      const b = levels[Math.min(i, levels.length - 1)]
      if (i < levels.length && b.heightM <= height) continue
      const to = i < levels.length && b.heightM < top
        ? -cooling * Math.log1p(-(b.heightM - height) / (speed * cooling)) : age
      if (to <= from) continue
      const dt = to - from
      // Integral of v0*tau*(1-exp(-t/tau)), divided by the time in this layer.
      const mean = height + speed * cooling * (1 - Math.exp(-from / cooling) * DustMotion.rise(1, dt, cooling) / dt)
      const f = b.heightM > a.heightM ? Math.max(0, Math.min(1, (mean - a.heightM) / (b.heightM - a.heightM))) : 0
      east += dt * (a.eastMS + f * (b.eastMS - a.eastMS))
      north += dt * (a.northMS + f * (b.northMS - a.northMS))
      from = to
    }
    return { eastM: east, northM: north }
  }

  /** When no upper wind is stated, integrate the scene wind as a uniform-flow
   * approximation. Interpolate bearings over the short arc as WeatherTrack does. */
  static sceneDrift(frame: Conditions, start: number, end: number): Drift {
    const keys = frame.windHistory
    if (!keys || keys.length < 2) {
      const age = (end - start) / 1000
      return { eastM: age * (frame.wind?.eastMS ?? 0), northM: age * (frame.wind?.northMS ?? 0) }
    }
    let east = 0, north = 0
    for (let i = 0; i <= keys.length; i++) {
      const a = keys[Math.max(0, i - 1)], b = keys[Math.min(i, keys.length - 1)]
      const lo = i ? Math.max(start, a.t) : start
      const hi = i < keys.length ? Math.min(end, b.t) : end
      if (lo >= hi) continue
      const turn = ((b.weather.windDirectionDeg - a.weather.windDirectionDeg + 540) % 360) - 180
      const steps = Math.max(1, Math.ceil(Math.abs(turn) / 10))
      for (let j = 0; j < steps; j++) {
        const f = b.t > a.t ? (lo - a.t + (hi - lo) * (j + 0.5) / steps) / (b.t - a.t) : 0
        const heading = (a.weather.windDirectionDeg + f * turn) * DustMotion.RAD
        const distance = (a.weather.windSpeed + f * (b.weather.windSpeed - a.weather.windSpeed)) * (hi - lo) / steps / 1000
        east += Math.sin(heading) * distance
        north += Math.cos(heading) * distance
      }
    }
    return { eastM: east, northM: north }
  }

  /** Move on a sphere at the parcel's height, including across the antimeridian. */
  static move(point: GeoPoint, east: number, north: number, up: number): GeoPoint {
    const distance = Math.hypot(east, north)
    const heightM = point.heightM + up
    if (!distance) return { ...point, heightM }
    const arc = distance / (6371000 + heightM)
    const lat = point.lat * DustMotion.RAD
    const sin = Math.sin(lat), cos = Math.cos(lat)
    const sinArc = Math.sin(arc), cosArc = Math.cos(arc)
    const latitude = Math.asin(Math.max(-1, Math.min(1, sin * cosArc + cos * sinArc * north / distance)))
    const delta = Math.atan2(sinArc * east / distance, cos * cosArc - sin * sinArc * north / distance)
    return { lat: latitude / DustMotion.RAD, lng: (point.lng + delta / DustMotion.RAD + 540) % 360 - 180, heightM }
  }
}
