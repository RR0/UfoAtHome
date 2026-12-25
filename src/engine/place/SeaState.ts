/** One train of waves: its wave vector towards which it runs (rad/m, x east and z south), its height above the level, m, its pace and its phase, rad. */
export interface WaveTrain {
  kx: number
  kz: number
  amplitudeM: number
  omega: number
  phase: number
}

/**
 * The waves a wind raises on the open sea, once it has blown long enough over enough water for them to grow no more, which is what an account that
 * gives a wind at sea and nothing of the waves lets one assume.
 *
 * The heights are the spectrum of Pierson and Moskowitz (1964), shared among TRAINS of deep-water waves, each running within sixty degrees or so of the
 * wind (a squared cosine), at the pace gravity gives its length. The slopes, small ripples included, are those Cox and Munk (1954) measured on the
 * Sun's glitter: a mean square of 0.003 + 0.00512 per metre a second of wind.
 *
 * The same wind always makes the same sea: a recording played twice shows the same waves.
 */
export class SeaState {
  static readonly TRAINS = 24
  private static readonly G = 9.80665
  /** The shortest wave drawn as one, m: anything shorter is a ripple, counted in the slopes. */
  private static readonly SHORTEST_M = 1.2
  /** The spectrum is given for the wind 19.5 m up, some 3 % more than at the 10 m winds are stated for. */
  private static readonly WIND_AT_19_5 = 1.026
  /** Below this wind, m/s, there is no wave to draw. */
  private static readonly CALM_MS = 0.5

  readonly trains: readonly WaveTrain[]

  constructor(readonly windMs: number, readonly windTowardsDeg: number) {
    this.trains = SeaState.trainsOf(windMs, windTowardsDeg)
  }

  /** The mean square slope of the surface, up and across the wind together (Cox and Munk). */
  get meanSquareSlope(): number {
    return 0.003 + 0.00512 * this.windMs
  }

  /** The height of the third highest of the waves, crest to trough, m: what a sailor states. */
  get significantHeightM(): number {
    return 4 * Math.sqrt(this.trains.reduce((sum, train) => sum + train.amplitudeM ** 2 / 2, 0))
  }

  /** The energy of the waves slower than `omega`, m²: the integral of the spectrum, which it has in closed form. */
  private static energyUnder(omega: number, windMs: number): number {
    const { G } = SeaState
    const wind = windMs * SeaState.WIND_AT_19_5
    const [alpha, beta] = [0.0081, 0.74]
    return alpha * wind ** 4 / (4 * beta * G * G) * Math.exp(-beta * (G / (wind * omega)) ** 4)
  }

  private static trainsOf(windMs: number, towardsDeg: number): WaveTrain[] {
    const { G, TRAINS } = SeaState
    if (windMs < SeaState.CALM_MS) return []
    const wind = windMs * SeaState.WIND_AT_19_5
    const fastest = Math.sqrt(2 * Math.PI * G / SeaState.SHORTEST_M)
    // From the longest swell of any height (a third under the peak's pace) to the shortest wave drawn.
    const slowest = Math.min(0.58 * G / wind, fastest / 2)
    const trains: WaveTrain[] = []
    for (let i = 0; i < TRAINS; i++) {
      const edge = (share: number) => slowest * (fastest / slowest) ** share
      const [from, to] = [edge(i / TRAINS), edge((i + 1) / TRAINS)]
      // Anywhere in its band, so that no two trains are in a simple ratio and the sea never repeats.
      const omega = from + (to - from) * SeaState.fraction(i * 0.754877666 + 0.31)
      const k = omega * omega / G
      // The squared cosine's own quantile, near enough: most run with the wind, the last few at sixty degrees from it.
      const aside = Math.asin(2 * SeaState.fraction(i * 0.569840291 + 0.5) - 1) * 0.7
      const heading = towardsDeg * Math.PI / 180 + aside
      const energy = SeaState.energyUnder(to, windMs) - SeaState.energyUnder(from, windMs)
      trains.push({
        kx: k * Math.sin(heading), kz: -k * Math.cos(heading), amplitudeM: Math.sqrt(2 * energy), omega, phase: 2 * Math.PI * SeaState.fraction(i * 0.618033989)
      })
    }
    return trains
  }

  private static fraction(value: number): number {
    return value - Math.floor(value)
  }

  /**
   * Land under the level of the sea, dry or round a lake of its own: where a ground under it is no sea. Boxes round the depressions deeper than
   * SHALLOWEST_M: the Dead Sea and the Jordan, the Qattara and the Fayum, the Danakil and Assal, Turpan, the Caspian, the chotts Melrhir and Gharsa,
   * Death Valley, the Salton trough, Enriquillo, San Julián, the Salinas Chicas, Eyre.
   */
  private static readonly DEPRESSIONS: readonly [south: number, west: number, north: number, east: number][] = [
    [29.8, 35, 33.2, 35.8], [28.3, 26, 30.7, 31.2], [11.3, 39.8, 15, 42.8], [42, 88, 43.3, 91], [36, 46, 48.5, 55.5], [33.4, 5.8, 34.8, 8.4],
    [35.6, -117.4, 37, -116.4], [32.4, -116.4, 33.8, -115.2], [18.3, -72, 18.7, -71.3], [-49.9, -68.7, -49.1, -67.9], [-39.2, -63.6, -38.4, -62.5],
    [-29.6, 136.4, -27.6, 138.4]
  ]
  /** How deep the ground must be under the sea to be its bed, m: a polder is down to 7. */
  static readonly SHALLOWEST_M = 8

  /** Whether ground at this altitude (m above the sea's level, the seabed's being below it) is the bed of the open sea at that place. */
  static isAtSea(groundAltitudeM: number, lat: number, lng: number): boolean {
    return groundAltitudeM < -SeaState.SHALLOWEST_M
      && !SeaState.DEPRESSIONS.some(([south, west, north, east]) => lat >= south && lat <= north && lng >= west && lng <= east)
  }
}
