import type { LumaFrame } from "./MovingPoints.js"

/**
 * The scene a camera holds, as a running average of the frames before, kept lined up with it: what is taken away from each frame so that only
 * what moves across it is left. The textured ground under a crossing (Qaruh Island under the six points of DOW-UAP-PR135) otherwise hides
 * all but the brightest of them, as the island's averaged picture let Haqq-Misra et al. (2026) find them.
 *
 * A held scene still slides a little (a turret holding a point drifts a few pixels a second): at each frame the shift that best lines the
 * average up with the frame is looked for, whole pixels within a few, on a grid of its pixels, and the average is moved by it before the
 * frame is let in. What moves fast (a point crossing at tens of pixels a second) is let into the average too, but at `rate` and spread along
 * its path, so that it leaves at most a faint trail in it.
 */
export class HeldBackground {
  /** The share of each frame let into the average: about the last second at thirty frames a second (ASSUMED). */
  static readonly RATE = 1 / 30
  /** How far the scene is looked for between two frames, pixels. */
  static readonly SEARCH_PX = 3
  /** Every how many pixels the alignment is measured. */
  static readonly STEP_PX = 6
  /** What a residual of nought is written as, a byte being unsigned. */
  static readonly ZERO = 128

  private average?: Float32Array
  private width = 0
  private height = 0
  private seen = 0

  constructor(private readonly rate = HeldBackground.RATE) {}

  /** How many frames the average holds yet: until a few dozen, it is still mostly the first. */
  get frames(): number {
    return this.seen
  }

  /**
   * Lets `frame` into the average, after lining the average up with it, and returns the frame less the average as it was before (ZERO for
   * nought, clamped to a byte), as MovingPoints reads it. Pixels at exactly 0 (a redaction box) stay 0. The first frame has nothing to be
   * less: it is returned as ZERO everywhere but its boxes.
   */
  update(frame: LumaFrame): LumaFrame {
    const { width, height, data } = frame
    if (!this.average || this.width !== width || this.height !== height) {
      this.average = Float32Array.from(data)
      this.width = width
      this.height = height
      this.seen = 1
      return { width, height, data: data.map(v => v === 0 ? 0 : HeldBackground.ZERO) }
    }
    const [dx, dy] = this.shiftTo(frame)
    if (dx !== 0 || dy !== 0) this.average = this.shifted(this.average, dx, dy)
    const average = this.average
    const residual = new Uint8Array(width * height)
    for (let i = 0; i < data.length; i++) {
      const v = data[i]
      if (v === 0) continue
      residual[i] = Math.max(1, Math.min(255, Math.round(HeldBackground.ZERO + v - average[i])))
      average[i] += this.rate * (v - average[i])
    }
    this.seen++
    return { width, height, data: residual }
  }

  /** The whole-pixel shift (dx, dy) by which the average, moved, best matches `frame`: the least sum of absolute differences on a grid. */
  private shiftTo(frame: LumaFrame): [number, number] {
    const { width, height, data } = frame
    const average = this.average!
    const search = HeldBackground.SEARCH_PX
    const step = HeldBackground.STEP_PX
    const margin = search + 1
    let best: [number, number] = [0, 0]
    let bestCost = Infinity
    for (let dy = -search; dy <= search; dy++) {
      for (let dx = -search; dx <= search; dx++) {
        let cost = 0
        let n = 0
        for (let y = margin; y < height - margin; y += step) {
          for (let x = margin; x < width - margin; x += step) {
            const v = data[y * width + x]
            const a = average[(y - dy) * width + x - dx]
            if (v === 0 || a === 0) continue
            cost += Math.abs(v - a)
            n++
          }
        }
        const mean = n ? cost / n : Infinity
        if (mean < bestCost - 1e-9) {
          bestCost = mean
          best = [dx, dy]
        }
      }
    }
    return best
  }

  /** `image` moved by (dx, dy): what was at (x, y) is now at (x + dx, y + dy), the edges uncovered held from the nearest pixel. */
  private shifted(image: Float32Array, dx: number, dy: number): Float32Array {
    const { width, height } = this
    const out = new Float32Array(image.length)
    for (let y = 0; y < height; y++) {
      const sy = Math.min(height - 1, Math.max(0, y - dy))
      for (let x = 0; x < width; x++) {
        const sx = Math.min(width - 1, Math.max(0, x - dx))
        out[y * width + x] = image[sy * width + sx]
      }
    }
    return out
  }
}
