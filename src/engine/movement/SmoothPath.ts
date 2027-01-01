/** A few keyframes round an instant: when each is, and what it states, as as many numbers each. */
export interface PathWindow {
  times: readonly number[]
  values: readonly (readonly number[])[]
  /** Whether it stood still before the first of them, or stands after the last: absent, it was already going, or went on. */
  stillBefore?: boolean
  stillAfter?: boolean
}

/**
 * How what is seen in the sky goes between the instants a recording states: nothing that moves sets off, stops or turns at once. Its speed has no
 * jump: it is lost before a halt, gathered after one, and carried from one direction into the next.
 *
 * Every keyframe is met exactly, and nothing is ever further than the keyframes on either side: a swing past a halt would be a place nobody
 * reported. What goes at a constant speed through several keyframes still does. A jump (see CUT_MS) is what was reported of it, and stays one.
 *
 * Applied to every recording, with nothing to state, as HumanMotion is to a witness and VehicleMotion to a vehicle.
 */
export class SmoothPath {

  /** How long it takes to come to the speed of a stretch, or to leave it, ms: half the stretch when that is shorter. */
  static readonly EASE_MS = 1500
  /** A stretch shorter than this, gone through far faster than those around it, is a jump from one place to another and not a movement, ms. */
  private static readonly CUT_MS = 100
  private static readonly CUT_RATIO = 10

  /**
   * How far it is at `t`, between the keyframes `index` and `index + 1` of the window, from where a constant speed from one to the other would
   * have it, for each of its numbers: undefined when it is nowhere else.
   */
  static offsetAt(path: PathWindow, index: number, t: number): number[] | undefined {
    const [t0, t1] = [path.times[index], path.times[index + 1]]
    const h = t1 - t0
    if (!(h > 0) || t <= t0 || t >= t1 || SmoothPath.cut(path, index)) return undefined
    const ease = Math.min(h / 2, SmoothPath.EASE_MS)
    const s = t - t0
    let moved = false
    const offset = path.values[index].map((from, channel) => {
      const mean = (path.values[index + 1][channel] - from) / h
      const first = SmoothPath.speedAt(path, index, channel)
      const last = SmoothPath.speedAt(path, index + 1, channel)
      if (first === mean && last === mean) return 0
      // The speed held between the two changes, which makes up the distance.
      const held = (mean * h - (first + last) * ease / 2) / (h - ease)
      let gone: number
      if (s <= ease) gone = first * s + (held - first) * s * s / (2 * ease)
      else if (s <= h - ease) gone = (first + held) * ease / 2 + held * (s - ease)
      else gone = mean * h - (last * (h - s) + (held - last) * (h - s) * (h - s) / (2 * ease))
      moved = true
      return gone - mean * s
    })
    return moved ? offset : undefined
  }

  /** The speed it passes keyframe `k` at, per ms: none where it halts or turns back, else between those of the two stretches. */
  private static speedAt(path: PathWindow, k: number, channel: number): number {
    const last = path.times.length - 1
    const came = k > 0 && !SmoothPath.cut(path, k - 1) ? SmoothPath.mean(path, k - 1, channel) : undefined
    const goes = k < last && !SmoothPath.cut(path, k) ? SmoothPath.mean(path, k, channel) : undefined
    if (came === undefined && goes === undefined) return 0
    if (came === undefined) return k === 0 && path.stillBefore ? 0 : goes!
    if (goes === undefined) return k === last && path.stillAfter ? 0 : came
    if (came === goes) return came
    if (came * goes <= 0) return 0
    const [before, after] = [path.times[k] - path.times[k - 1], path.times[k + 1] - path.times[k]]
    // What a steady change of speed over both would have it pass at, and at most twice the slower one: it then never goes past a keyframe.
    const passing = (came * after + goes * before) / (before + after)
    return Math.sign(came) * Math.min(Math.abs(passing), 2 * Math.abs(came), 2 * Math.abs(goes))
  }

  private static mean(path: PathWindow, k: number, channel: number): number {
    return (path.values[k + 1][channel] - path.values[k][channel]) / (path.times[k + 1] - path.times[k])
  }

  /** Whether the stretch from keyframe `k` is a jump (see CUT_MS). */
  private static cut(path: PathWindow, k: number): boolean {
    const h = path.times[k + 1] - path.times[k]
    if (h <= 0) return true
    if (h >= SmoothPath.CUT_MS) return false
    const speed = (i: number) => i < 0 || i + 1 >= path.times.length || path.times[i + 1] <= path.times[i] ? 0
      : Math.hypot(...path.values[i].map((_, channel) => SmoothPath.mean(path, i, channel)))
    const own = speed(k)
    return own > 0 && own >= SmoothPath.CUT_RATIO * Math.max(speed(k - 1), speed(k + 1))
  }
}
