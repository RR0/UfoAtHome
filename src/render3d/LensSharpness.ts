import { Vector2 } from "three"
import type { Instrument } from "../engine/instrument/Instrument.js"

/**
 * Extra spread of an in-focus point off the optical axis. The catalogue's corner values
 * are estimates, not measured MTF charts. Only the difference from the centre belongs
 * here: the film, sensor and depth of field already have their own resolution.
 *
 * Model the spread by a circular kernel whose sigma grows with squared image height.
 * This averages radial and tangential response and does not simulate colour fringing.
 * For the dependence of MTF on image height, aperture and zoom see
 * https://www.usa.canon.com/learning/training-articles/training-articles-list/reading-and-understanding-lens-mtf-charts
 */
export class LensSharpness {
  readonly uniforms = { uEdgeSigma: { value: new Vector2() } }

  /** Approximate extra standard deviation in micrometres at the frame corner. */
  static cornerUm(instrument: Instrument, focalMm: number, fNumber: number): number {
    const { frame, cornerSigmaUm: profile } = instrument
    if (!frame || !profile || focalMm <= 0 || fNumber <= 0) return 0
    const range = frame.focalRangeMm
    let sigma: number
    if (typeof profile === "number") sigma = profile
    else {
      if (!range || range.maxMm <= range.minMm) return 0
      const t = Math.min(1, Math.max(0, (focalMm - range.minMm) / (range.maxMm - range.minMm)))
      const [wide, middle, long] = profile
      sigma = t <= 0.5 ? wide + (middle - wide) * (2 * t) : middle + (long - middle) * (2 * t - 1)
    }
    // Approximation: a quarter remains on stopping down, the rest scales with pupil diameter.
    const open = instrument.fNumberRange?.min ?? instrument.fNumber ?? fNumber
    return sigma * (0.25 + 0.75 * Math.min(1, open / fNumber))
  }

  /** Convert to pixels on the current render target. Equal physical radii have equal
   * spread, even for a portrait frame. Beyond optical zoom a crop reduces the field
   * radius by k and enlarges the sampled spot by 1/k, leaving a net factor k. */
  set(instrument: Instrument, optics: { focalLengthMm: number, fNumber: number } | undefined, heightPx: number): void {
    const edge = this.uniforms.uEdgeSigma.value
    const frame = instrument.frame
    if (!frame || !optics || !instrument.cornerSigmaUm) {
      edge.set(0, 0)
      return
    }
    const { widthMm: w, heightMm: h } = frame
    const crop = Math.min(1, (frame.focalRangeMm?.maxMm ?? frame.focalLengthMm) / optics.focalLengthMm)
    const sigma = LensSharpness.cornerUm(instrument, optics.focalLengthMm, optics.fNumber) * heightPx * crop / (1000 * h)
    edge.set(w * w, h * h).multiplyScalar(sigma / (w * w + h * h))
  }

  static readonly GLSL = `
    uniform vec2 uEdgeSigma;
    float lensSigma(vec2 ndc) {
      return dot(ndc * ndc, uEdgeSigma);
    }

    // Four bilinear reads at (+/-v, +/-v) give a separable three-pixel kernel
    // of variance v along each axis. Add a wider ring only for larger spots.
    vec4 lensSample(sampler2D layer, vec2 uv, vec2 dx, vec2 dy, float sigma) {
      float variance = sigma * sigma;
      vec2 a = (dx + dy) * min(variance, 0.5);
      vec2 b = (dx - dy) * min(variance, 0.5);
      vec4 inner = 0.25 * (texture2D(layer, uv + a) + texture2D(layer, uv - a)
                         + texture2D(layer, uv + b) + texture2D(layer, uv - b));
      if (variance <= 0.5) return inner;
      float radius = 2.0 * sigma;
      vec4 outer = 0.25 * (texture2D(layer, uv + radius * dx) + texture2D(layer, uv - radius * dx)
                         + texture2D(layer, uv + radius * dy) + texture2D(layer, uv - radius * dy));
      return mix(inner, outer, (variance - 0.5) / (2.0 * variance - 0.5));
    }
  `
}
