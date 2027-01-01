/** A point of a vehicle, in its own axes: how high, and how far ahead, metres. */
export interface SidePoint {
  upM: number
  aheadM: number
}

/**
 * Somebody seated in front leans forward to see what the edge of the roof hides: something close and high is over the top of the windscreen for who
 * sits back. They bend at the hips, no more than it takes.
 */
export class RoofDodge {
  /** From the eye of someone seated down to where their back bends. ASSUMED, an adult's. */
  static readonly BACK_M = 0.55
  /** As far as somebody bends with a dashboard or a wheel before them, degrees. ASSUMED. */
  static readonly MOST_DEG = 32
  /** Farther than this behind the edge, no bending brings the eye under it: those on the back seat stay back. */
  private static readonly REACH_M = 0.6
  /** What is kept clear between the edge and the top of what is looked at, degrees. */
  private static readonly CLEAR_DEG = 2
  /** To the side of the vehicle's way, where the windscreen is no longer what one looks through, degrees. */
  private static readonly ASIDE_DEG = 50
  /** How long the back takes to come forward: the width of the bell it is smoothed by, milliseconds. ASSUMED. */
  private static readonly SMOOTHING_MS = 350

  /** How far to lean, degrees, for an eye at `eye` to see `topDeg` over the horizon under a roof that ends at `edge`. */
  static leanDeg(eye: SidePoint, edge: SidePoint, topDeg: number): number {
    const behindM = edge.aheadM - eye.aheadM
    if (behindM <= 0 || behindM > RoofDodge.REACH_M || edge.upM <= eye.upM) return 0
    const wanted = Math.min(88, topDeg + RoofDodge.CLEAR_DEG) * Math.PI / 180
    const sees = (deg: number) => {
      const at = RoofDodge.eyeAt(eye, deg)
      return at.aheadM >= edge.aheadM || Math.atan2(edge.upM - at.upM, edge.aheadM - at.aheadM) >= wanted
    }
    if (sees(0)) return 0
    if (!sees(RoofDodge.MOST_DEG)) return RoofDodge.MOST_DEG
    let [low, high] = [0, RoofDodge.MOST_DEG]
    for (let i = 0; i < 10; i++) {
      const middle = (low + high) / 2
      if (sees(middle)) high = middle
      else low = middle
    }
    return high
  }

  /** Where the eye is once its owner has leaned `deg` forward. */
  static eyeAt(eye: SidePoint, deg: number): SidePoint {
    const lean = deg * Math.PI / 180
    return { upM: eye.upM - RoofDodge.BACK_M * (1 - Math.cos(lean)), aheadM: eye.aheadM + RoofDodge.BACK_M * Math.sin(lean) }
  }

  /** How far they lean at `t`, degrees, coming forward and going back without haste. `lookAt` says what they look at, `headingAt` the way the vehicle points. */
  static at(eye: SidePoint, edge: SidePoint, lookAt: (t: number) => { azimuthDeg: number, topDeg: number } | undefined, headingAt: (t: number) => number, t: number): number {
    let [sum, weight] = [0, 0]
    for (let k = -4; k <= 4; k++) {
      const at = t + k / 2 * RoofDodge.SMOOTHING_MS
      const look = lookAt(at)
      const bell = Math.exp(-0.5 * (k / 2) ** 2)
      weight += bell
      if (!look) continue
      const aside = Math.abs((((look.azimuthDeg - headingAt(at)) % 360) + 540) % 360 - 180)
      if (aside <= RoofDodge.ASIDE_DEG) sum += bell * RoofDodge.leanDeg(eye, edge, look.topDeg)
    }
    return sum / weight
  }
}
