/** The light of an optic that turns: what LightPattern calls "rotating". */
export interface RotatingPattern {
  kind: "rotating"
  /** Turns of the optic a minute: four, with three lenses, are a flash every five seconds. */
  turnsPerMinute: number
  /** How many beams it throws, evenly round it: one for each lens. Absent is one. */
  beams?: number
  /** How wide each beam is, degrees, between the directions at which it gives half its light. */
  widthDeg: number
  /** What share of the beam's light is given in every direction at all times: the glow of the lantern between two beams. Absent is none. */
  glow?: number
  /** Where the optic is at the start, a share of a turn clockwise from the object's front. Absent is a beam on the front. */
  phase?: number
}

/**
 * The beams of a lighthouse sweep round it: whoever stands in the way of one sees its light rise, culminate and fall, in the time the beam takes to go by, and
 * each at an instant of their own by where they stand. So it is no lamp switched on and off. A beam's light across its width is taken as a Gaussian.
 */
export class RotatingBeam {
  /** The widths of a Gaussian: from half to half, in standard deviations. */
  private static readonly HALF_TO_HALF = 2 * Math.sqrt(2 * Math.LN2)

  /** The share of its full light the optic sends towards a bearing (degrees clockwise from the object's front) at `t`. */
  static shareAt(pattern: RotatingPattern, t: number, bearingDeg = 0): number {
    const offset = RotatingBeam.passagesAt(pattern, t, bearingDeg)
    return RotatingBeam.withGlow(pattern, Math.exp(-0.5 * ((offset - Math.round(offset)) / RotatingBeam.sigma(pattern)) ** 2))
  }

  /** The mean of that share over an interval, exact however short the flash is against it. */
  static meanBetween(pattern: RotatingPattern, t0: number, t1: number, bearingDeg = 0): number {
    const from = RotatingBeam.passagesAt(pattern, t0, bearingDeg), to = RotatingBeam.passagesAt(pattern, t1, bearingDeg)
    if (Math.abs(to - from) < 1e-9) return RotatingBeam.shareAt(pattern, t0, bearingDeg)
    const sigma = RotatingBeam.sigma(pattern)
    // How many beams have gone by, each counted as it goes.
    const gone = (at: number) => Math.round(at) + RotatingBeam.normal((at - Math.round(at)) / sigma)
    return RotatingBeam.withGlow(pattern, Math.min(1, sigma * Math.sqrt(2 * Math.PI) * (gone(to) - gone(from)) / (to - from)))
  }

  /** How many beams have gone by a bearing at `t`: whole when one is right on it. */
  private static passagesAt({ turnsPerMinute, beams = 1, phase = 0 }: RotatingPattern, t: number, bearingDeg: number): number {
    return (t / 60_000 * turnsPerMinute + phase - bearingDeg / 360) * beams
  }

  /** The beam's standard deviation, as a share of what separates two beams. */
  private static sigma({ beams = 1, widthDeg }: RotatingPattern): number {
    return Math.max(widthDeg, 1e-3) / RotatingBeam.HALF_TO_HALF * beams / 360
  }

  private static withGlow({ glow = 0 }: RotatingPattern, share: number): number {
    return glow + (1 - glow) * share
  }

  /** The normal distribution up to `x` standard deviations (Abramowitz and Stegun, 7.1.26). */
  private static normal(x: number): number {
    const z = Math.abs(x) / Math.SQRT2, k = 1 / (1 + 0.3275911 * z)
    const tail = 0.5 * Math.exp(-z * z) * k * (0.254829592 + k * (-0.284496736 + k * (1.421413741 + k * (-1.453152027 + k * 1.061405429))))
    return x >= 0 ? 1 - tail : tail
  }
}
