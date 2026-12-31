import { type Locomotion, Locomotions } from "./Locomotion.js"

/** Where somebody is at an instant, metres. */
export interface FootpathPoint {
  t: number
  eastM: number
  northM: number
  /** Not on their feet from here to the next point: in the air, whatever the speed. */
  aloft?: boolean
}

/** How somebody goes at an instant. */
export interface FootState {
  /** Strides (two steps) gone since the path began; the fraction is where it is in the one being made. Negative ones are made backwards. */
  strides: number
  /** Lengths and cadences are an adult's, for the same movement made by a body of `size`: how much of each way of going it is, their shares adding up to 1 under way, and to less as one sets off and stops. None: standing. */
  ways: readonly { way: Locomotion, share: number, strideM: number, stepHz: number, onGround: number }[]
  /** The sum of those shares: 0 standing, 1 under way. */
  share: number
  /** How large a body it is, 1 an ordinary adult's (see Footpath.ADULT_M): what the lengths of `ways` are to be multiplied by. */
  size: number
  /** Where the hips point from where they face, degrees to the right: people walk the way they go, and look elsewhere. */
  turnDeg: number
}

interface Stretch { from: number, to: number, adultMPerS: number, way?: Locomotion, strideM: number, strides: number, before: number, courseDeg: number }

/**
 * The steps somebody makes along a path: from nothing but where they are and when, at any place and in any recording. How they go (see
 * Locomotion) follows from the speed of each stretch, and nothing has to state it.
 */
export class Footpath {
  static readonly STANDING: FootState = Object.freeze({ strides: 0, ways: [], share: 0, size: 1, turnDeg: 0 })
  /**
   * The height of the adult the ways of going are given for, metres. A smaller body makes the same movement with shorter and quicker steps: of
   * two that are alike, lengths go as the size and speeds as its square root (Froude's number, by which animals of any size change gait alike,
   * Alexander & Jayes 1983). So a child runs where an adult walks.
   */
  static readonly ADULT_M = 1.7
  /** The slowest that is a movement, metres per second: a path that drifts less is somebody standing. */
  private static readonly SLOWEST_M_PER_S = 0.05
  /** Milliseconds it takes to set off, stop, or change direction or way of going. */
  private static readonly CHANGE_MS = 500
  private static readonly SAMPLES = 9
  /** Degrees from the way they face past which people go backwards rather than turn round. */
  private static readonly BACKWARDS_DEG = 115
  private static readonly DEG = Math.PI / 180

  private readonly stretches: Stretch[] = []
  /** Whether a step is made anywhere on it. */
  readonly moves: boolean

  /** How large a body it is, 1 an adult's. */
  private readonly size: number

  /**
   * @param facingAt Where they face at an instant, degrees; undefined: the way they go.
   * @param heightM How tall they are.
   */
  constructor(points: readonly FootpathPoint[], private readonly facingAt: (t: number) => number | undefined, heightM = Footpath.ADULT_M) {
    this.size = heightM / Footpath.ADULT_M
    let before = 0
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]]
      if (b.t <= a.t) continue
      const [eastM, northM] = [b.eastM - a.eastM, b.northM - a.northM]
      const metres = Math.hypot(eastM, northM)
      const speedMPerS = metres * 1000 / (b.t - a.t)
      const adultMPerS = speedMPerS / Math.sqrt(this.size)
      const way = a.aloft || speedMPerS < Footpath.SLOWEST_M_PER_S ? undefined : Locomotions.at(adultMPerS)
      const courseDeg = Math.atan2(eastM, northM) / Footpath.DEG
      const strideM = way?.strideM(adultMPerS) ?? 0
      const facing = facingAt((a.t + b.t) / 2) ?? courseDeg
      const backwards = Math.abs(Footpath.signed(courseDeg - facing)) > Footpath.BACKWARDS_DEG
      const strides = way ? metres / (strideM * this.size) * (backwards ? -1 : 1) : 0
      this.stretches.push({ from: a.t, to: b.t, adultMPerS, way, strideM, strides, before, courseDeg })
      before += strides
    }
    this.moves = this.stretches.some(stretch => stretch.way)
  }

  at(t: number): FootState {
    if (!this.moves) return Footpath.STANDING
    const at = this.stretchAt(t)
    const last = this.stretches[this.stretches.length - 1]
    const strides = at ? at.before + at.strides * (t - at.from) / (at.to - at.from) : t >= last.to ? last.before + last.strides : 0
    const ways: { way: Locomotion, share: number, strideM: number, stepHz: number, onGround: number }[] = []
    let [share, turnDeg] = [0, 0]
    const each = 1 / Footpath.SAMPLES
    for (let i = 0; i < Footpath.SAMPLES; i++) {
      const s = t + Footpath.CHANGE_MS * (i / (Footpath.SAMPLES - 1) - 0.5)
      const stretch = this.stretchAt(s)
      if (!stretch?.way) continue
      const off = Footpath.signed(stretch.courseDeg - (this.facingAt(s) ?? stretch.courseDeg))
      turnDeg += (stretch.strides < 0 ? Footpath.signed(off + 180) : off) * each
      share += each
      let mine = ways.find(({ way }) => way === stretch.way)
      if (!mine) ways.push(mine = { way: stretch.way, share: 0, strideM: 0, stepHz: 0, onGround: 0 })
      mine.share += each
      mine.strideM += stretch.strideM * each
      mine.stepHz += stretch.way.stepHz(stretch.adultMPerS) * each
      mine.onGround += stretch.way.onGround(stretch.adultMPerS) * each
    }
    for (const mine of ways) {
      mine.strideM /= mine.share
      mine.stepHz /= mine.share
      mine.onGround /= mine.share
    }
    return { strides, ways, share: Math.min(1, share), size: this.size, turnDeg }
  }

  private stretchAt(t: number): Stretch | undefined {
    // By halves: a recorded path has hundreds of points.
    let low = 0, high = this.stretches.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (this.stretches[middle].from > t) high = middle - 1
      else low = middle
    }
    const found = this.stretches[low]
    return found && t >= found.from && t < found.to ? found : undefined
  }

  private static signed(deg: number): number {
    return (((deg % 360) + 540) % 360) - 180
  }
}
