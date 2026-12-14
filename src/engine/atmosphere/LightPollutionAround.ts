import { NightSkyBrightness } from "./NightSkyBrightness.js"

/**
 * The night sky's figure round the observer's place, as the atlas gives it at distances along directions (see
 * Sighting.lightPollutionAround): what says WHICH WAY the towns lie, which the place's one figure cannot.
 *
 * `sqm[k][i]` is the zenith of a moonless night (mag/arcsec², the atlas's figure, as Sighting.lightPollution) at `radiiM[i]` metres from the
 * place towards the azimuth `k × 360 / azimuths` degrees, clockwise from north.
 */
export interface LightPollutionAroundJson {
  azimuths: number
  radiiM: number[]
  sqm: number[][]
}

/**
 * How the towns' glow is spread over the sky and under the clouds by where the towns are, from the atlas round the place.
 *
 * The atlas gives, cell by cell, the zenith brightness that the towns' light scattered by the air puts over that cell: the light of the
 * column of air above it. A line of sight leaving the eye at altitude α towards azimuth φ crosses the columns of the cells that way, lower
 * near the eye and higher further off, and gathers the light of each from the height where it passes over it. Taking that light as spread
 * up its column the way the air thins (a scale height H), and dimmed on its way back to the eye (an extinction length ℓ), what the line
 * gathers from the cell at ground distance r weighs as exp(−r κ), κ = tan α / H + 1 / (ℓ cos α): the sky that way is the atlas's figure
 * AVERAGED along the azimuth with that weight, against the same average over a sky as bright everywhere as over the place.
 *
 * So the factor (see glowFactor) is 1 at the zenith, where κ is infinite and only the place's own column is seen, and 1 everywhere for an
 * atlas as bright all round as over the place: the stated figure and NightSkyBrightness.artificialShape's 3.7-fold horizon are kept exactly,
 * and only what the map says of the directions is added. Towards a city 8 km off, a low line of sight that reaches it is lit by its
 * columns, and the sky is brighter there and darker the other way. Above a few tens of degrees the line leaves the low air within a
 * kilometre or two and sees the place's own sky.
 *
 * The base of a cloud deck is lit by the light sent up from under it, which the atlas's figure there stands for (see cloudRatio): the deck
 * over a city is brighter than over the woods, seen from anywhere.
 */
export class LightPollutionAround {
  /** The directions read round the place, every 15 degrees. */
  static readonly AZIMUTHS = 24
  /**
   * The distances read along each: closer than the atlas's cell (some 900 m) tells nothing more, and the last one is where a line along the
   * horizon has lost all but a hundredth of what it gathers (see EXTINCTION_LENGTH_M).
   */
  static readonly RADII_M: readonly number[] = [500, 1000, 2000, 3000, 5000, 8000, 12000, 18000, 25000, 35000]
  /**
   * The extinction length of the low air on a clear night (assumed): 7.7 km, a visibility of 30 km by Koschmieder's 3.912. How far along
   * the horizon the sky still gathers the towns' columns.
   */
  static readonly EXTINCTION_LENGTH_M = 7700
  /**
   * The height over which the towns' scattered light is spread up the air (H), fixed by the shape the sky already has: a layer of that
   * height under that extinction is (1 + H/ℓ)/(H/ℓ) times brighter at the horizon than at the zenith, which is
   * NightSkyBrightness.artificialShape's ratio. Some 2.8 km, between the aerosol's 1.2 and the air's 8.
   */
  static get SCALE_HEIGHT_M(): number {
    return LightPollutionAround.EXTINCTION_LENGTH_M / (NightSkyBrightness.artificialShape(0) - 1)
  }
  /** The altitudes the sky's factors are given at to a shader, the zenith's being 1. */
  static readonly ALTITUDES_DEG: readonly number[] = [0, 5, 15, 35, 60]

  private static readonly STEP_M = 100

  /** The towns' artificial share of the sky over each cell read, divided by that over the place: [azimuth][radius]. */
  private readonly ratios: number[][]

  private constructor(readonly around: LightPollutionAroundJson, ratios: number[][]) {
    this.ratios = ratios
  }

  /**
   * The map round a place whose own figure is `lightPollution`, undefined when there is nothing to spread: no map, or no artificial light
   * over the place (the scene's whole glow is then nothing, see NightSkyBrightness.artificialZenithNanolamberts, and a ratio has no base).
   */
  static of(around: LightPollutionAroundJson | undefined, lightPollution: number | undefined): LightPollutionAround | undefined {
    if (!around || around.azimuths <= 0 || around.radiiM.length === 0 || around.sqm.length !== around.azimuths) return undefined
    const place = NightSkyBrightness.artificialZenithNanolamberts(lightPollution)
    if (place <= 0) return undefined
    const ratios = around.sqm.map(row => row.map(figure => NightSkyBrightness.artificialZenithNanolamberts(figure) / place))
    return new LightPollutionAround(around, ratios)
  }

  /** The ratio over the cell at `distanceM` towards the k-th azimuth: 1 at the place, linear between the radii read, the last one beyond. */
  private along(k: number, distanceM: number): number {
    const radii = this.around.radiiM
    const row = this.ratios[k]
    if (distanceM <= radii[0]) return 1 + (row[0] - 1) * Math.max(0, distanceM) / radii[0]
    for (let i = 1; i < radii.length; i++) {
      if (distanceM <= radii[i]) return row[i - 1] + (row[i] - row[i - 1]) * (distanceM - radii[i - 1]) / (radii[i] - radii[i - 1])
    }
    return row[row.length - 1]
  }

  /** Between two azimuths read, linearly, round the circle. */
  private atAzimuth(azimuthDeg: number, of: (k: number) => number): number {
    const n = this.around.azimuths
    const at = ((((azimuthDeg % 360) + 360) % 360) / 360) * n
    const below = Math.floor(at) % n
    const above = (below + 1) % n
    const f = at - Math.floor(at)
    return of(below) * (1 - f) + of(above) * f
  }

  /** How much brighter the towns' glow is that way than over a sky as bright all round as the place: see the class's comment. */
  glowFactor(altitudeDeg: number, azimuthDeg: number): number {
    return this.atAzimuth(azimuthDeg, k => this.glowFactorAlong(k, altitudeDeg))
  }

  private glowFactorAlong(k: number, altitudeDeg: number): number {
    if (altitudeDeg >= 90) return 1
    const alpha = (Math.max(0, altitudeDeg) * Math.PI) / 180
    const kappa = Math.tan(alpha) / LightPollutionAround.SCALE_HEIGHT_M + 1 / (LightPollutionAround.EXTINCTION_LENGTH_M * Math.cos(alpha))
    // Out to where the weight is a ten-thousandth: the integral of exp(−rκ) alone, against the same weighted by the map.
    const reach = 9.2 / kappa
    let weighted = 0
    let total = 0
    for (let r = LightPollutionAround.STEP_M / 2; r < reach; r += LightPollutionAround.STEP_M) {
      const w = Math.exp(-r * kappa)
      weighted += w * this.along(k, r)
      total += w
    }
    return total > 0 ? weighted / total : 1
  }

  /**
   * The factors for a shader: [azimuth][altitude of ALTITUDES_DEG], flat, AZIMUTHS of them clockwise from north whatever the map's own count.
   * Between the last altitude and the zenith the shader goes to 1 (see shownGlowFactor). Worked out once.
   */
  glowTable(): Float32Array {
    if (this.glow) return this.glow
    const altitudes = LightPollutionAround.ALTITUDES_DEG
    const n = LightPollutionAround.AZIMUTHS
    const table = new Float32Array(n * altitudes.length)
    for (let k = 0; k < n; k++) {
      altitudes.forEach((altitude, j) => { table[k * altitudes.length + j] = this.glowFactor(altitude, (k * 360) / n) })
    }
    this.glow = table
    return table
  }

  private glow?: Float32Array

  /** The factor as the sky's shader draws it, from glowTable: what the eye's adaptation must be worked out from, to match what is drawn. */
  shownGlowFactor(altitudeDeg: number, azimuthDeg: number): number {
    const table = this.glowTable()
    const altitudes = LightPollutionAround.ALTITUDES_DEG
    const rows = altitudes.length
    const n = LightPollutionAround.AZIMUTHS
    const at = ((((azimuthDeg % 360) + 360) % 360) / 360) * n
    const below = Math.floor(at) % n
    const above = (below + 1) % n
    const f = at - Math.floor(at)
    const column = (k: number): number => {
      const altitude = Math.max(0, Math.min(90, altitudeDeg))
      for (let j = 1; j < rows; j++) {
        if (altitude <= altitudes[j]) {
          const u = (altitude - altitudes[j - 1]) / (altitudes[j] - altitudes[j - 1])
          return table[k * rows + j - 1] * (1 - u) + table[k * rows + j] * u
        }
      }
      const u = (altitude - altitudes[rows - 1]) / (90 - altitudes[rows - 1])
      return table[k * rows + rows - 1] * (1 - u) + u
    }
    return column(below) * (1 - f) + column(above) * f
  }

  /** The light sent up under the point at `distanceM` that way, against that under the place: what lights the base of a cloud there. */
  cloudRatio(azimuthDeg: number, distanceM: number): number {
    return this.atAzimuth(azimuthDeg, k => this.along(k, distanceM))
  }

  /** The ratios for a shader: [azimuth][radius of RADII_M], flat, AZIMUTHS of them clockwise from north, beyond the last radius the last. */
  cloudTable(): Float32Array {
    const n = LightPollutionAround.AZIMUTHS
    const radii = LightPollutionAround.RADII_M
    const table = new Float32Array(n * radii.length)
    for (let k = 0; k < n; k++) radii.forEach((r, i) => { table[k * radii.length + i] = this.cloudRatio((k * 360) / n, r) })
    return table
  }
}
