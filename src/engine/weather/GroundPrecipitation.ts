import { DEFAULT_HAIL_ACCUMULATION, DEFAULT_PRECIPITATION_SIZE, DEFAULT_SNOW_ACCUMULATION } from "../model/Weather.js"
import type { PrecipitationType, Weather } from "../model/Weather.js"

/** The same volume, velocities, projected diameters and recycling periods as the particle shader. */
export const FIELD_WIDTH = 32
export const FALL_HEIGHT = 14
export const FALL = {
  rain: { count: 15500, speed: 8, drift: 1, rest: .32, diameter: .0048 },
  hail: { count: 3400, speed: 15, drift: .33, rest: .85, diameter: .043 },
  snow: { count: 12500, speed: 1.35, drift: 1, rest: .65, diameter: .059 }
}

// Integrate over the particle seeds once. Large grains fall faster, so the mean of area / period
// differs from dividing two means. Count only the dense centre of a soft snow sprite.
function impactBudget(kind: "snow" | "hail"): number {
  const fall = FALL[kind]
  let areaPerSecond = 0
  for (let i = 0; i < 64; i++) {
    const grain = ((i + .5) / 64) ** 2
    const diameter = fall.diameter * (.55 + 1.05 * grain) * (kind === "snow" ? .68 : 1)
    const period = FALL_HEIGHT / (fall.speed * (.68 + .60 * grain)) + fall.rest
    areaPerSecond += Math.PI * diameter ** 2 / (4 * period)
  }
  return areaPerSecond / 64 * fall.count / FIELD_WIDTH ** 2 * 6000
}

const budget = { snow: impactBudget("snow"), hail: impactBudget("hail") }

/** Percentage points of cover per minute at full intensity. Retention can only reduce the flux. */
function depositRate(kind: "snow" | "hail", weather: Weather, onset?: Weather, size = DEFAULT_PRECIPITATION_SIZE): number {
  const requested = kind === "snow"
    ? weather.snowAccumulation ?? onset?.snowAccumulation ?? DEFAULT_SNOW_ACCUMULATION
    : weather.hailAccumulation ?? onset?.hailAccumulation ?? DEFAULT_HAIL_ACCUMULATION
  return Math.min(requested, budget[kind] * (.5 + size) ** 2)
}

/** Runtime only. Shares of the standing water still attributable to each melted deposit. */
export interface SurfaceWeather extends Weather {
  snowWater?: number
  hailWater?: number
}

export interface Ground {
  snowWater: number
  hailWater: number
  snow: number
  hail: number
  water: number
}

export const fraction = (value: number) => Math.min(1, Math.max(0, value))

/** Integral of a linear net rate, split at a sign change so dry time cannot create an evaporation debt. */
function integrate(value: number, dt: number, a: number, b: number): number {
  if (a * b < 0) {
    const turn = dt * (a / (a - b))
    return fraction(fraction(value + a * turn * .5) + b * (dt - turn) * .5)
  }
  return fraction(value + (a + b) * dt * .5)
}

/** A solid melts at the requested rate while it lasts. Once bare, only incoming material can melt.
 * Split at depletion (solve a quadratic) and at changes of sign, never into simulation ticks.
 * Only one kind can fall in a phase, so the two net rates cannot both turn. */
function transfer(g: Ground, dt: number, snow: number, hail: number, slope: number, snowMelt: number,
  hailMelt: number, waterRate: number, falling: PrecipitationType): void {
  const s = snow - snowMelt, h = hail - hailMelt
  const ds = falling === "snow" ? slope : 0, dh = falling === "hail" ? slope : 0
  const turnSnow = s * (s + ds * dt) < 0 ? -s / ds : Infinity
  const turnHail = h * (h + dh * dt) < 0 ? -h / dh : Infinity
  let end = Math.min(dt, turnSnow, turnHail)
  const emptySnow = depletion(g.snow, s, ds, end)
  const emptyHail = depletion(g.hail, h, dh, end)
  end = Math.min(end, emptySnow, emptyHail)
  const bareSnow = !g.snow && s + ds * end * .5 < 0
  const bareHail = !g.hail && h + dh * end * .5 < 0
  const flow = waterRate + (bareSnow ? snow : snowMelt) + (bareHail ? hail : hailMelt)
  const change = (bareSnow ? ds : 0) + (bareHail ? dh : 0)
  const snowInput = (bareSnow ? snow + ds * end * .5 : snowMelt) * end
  const hailInput = (bareHail ? hail + dh * end * .5 : hailMelt) * end
  retainWater(g, integrate(g.water, end, flow, flow + end * change), snowInput, hailInput, waterRate * end)
  g.snow = end === emptySnow || bareSnow ? 0 : fraction(g.snow + end * (s + ds * end * .5))
  g.hail = end === emptyHail || bareHail ? 0 : fraction(g.hail + end * (h + dh * end * .5))
  if (dt - end > 1e-10) {
    // Snap to the exact crossing, so roundoff cannot split the same phase again.
    transfer(g, dt - end, end === turnSnow ? snowMelt : snow + ds * end,
      end === turnHail ? hailMelt : hail + dh * end, slope, snowMelt, hailMelt, waterRate, falling)
  }
}

// Drainage, evaporation and overflow take a proportional share of each source. A dry
// patch forgets its old footprints. A later rain cannot bring the old snow back.
function retainWater(g: Ground, remaining: number, snow: number, hail: number, external: number): void {
  const available = g.water + snow + hail + Math.max(0, external)
  const keep = available > 0 ? Math.min(1, remaining / available) : 0
  g.snowWater = (g.snowWater + snow) * keep
  g.hailWater = (g.hailWater + hail) * keep
  g.water = remaining
}

function depletion(cover: number, rate: number, slope: number, dt: number): number {
  if (!cover || cover + dt * (rate + slope * dt * .5) > 0) return Infinity
  return 2 * cover / (Math.sqrt(Math.max(0, rate * rate - 2 * slope * cover)) - rate)
}

/** dt is measured in minutes divided by 100 since the authored rates use percentage points/min. */
export function advanceGround(g: Ground, weather: Weather, kind: PrecipitationType, seconds: number,
  a: number, b: number, onset?: Weather, waterRate = 0, size = weather.precipitationSize): void {
  if (seconds <= 0) return
  const rate = kind === "snow" || kind === "hail" ? depositRate(kind, weather, onset, size) : 0
  const dt = seconds / 6000
  if (!weather.snowMelt && !weather.hailMelt) {
    if (kind === "snow" || kind === "hail") g[kind] = fraction(g[kind] + rate * (a + b) * dt * .5)
    if (waterRate || weather.puddleEvaporation) {
      retainWater(g, fraction(g.water + dt * (waterRate - (weather.puddleEvaporation ?? 0))), 0, 0, dt * waterRate)
    }
    return
  }
  transfer(g, dt, kind === "snow" ? rate * a : 0, kind === "hail" ? rate * a : 0, rate * (b - a) / dt,
    weather.snowMelt ?? 0, weather.hailMelt ?? 0, waterRate - (weather.puddleEvaporation ?? 0), kind)
}
