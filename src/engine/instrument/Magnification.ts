import type { ProjectionKind } from "./Instrument.js"

const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI

/**
 * How much a reader inspecting the scene has magnified the picture (issue 2): the focal length multiplied, the field narrowed with it.
 *
 * A display setting, never a fact of the account, as the viewing is (see Sighting.magnification): an investigator looking closer at the
 * Moon's phase, or at a detail of a picture of the place, sees more than the witness could, and nothing of it is ever written in a file.
 */
export class Magnification {
  /** The narrowest vertical field an inspection goes down to, degrees: the Moon's disc, half a degree, then fills half the picture. */
  static readonly MIN_FIELD_DEG = 1

  /**
   * The vertical field a picture drawn through `projection` at `fovDeg` takes in once its focal length is `factor` times longer. Evenly
   * drawn in angle (an eye's), the field is simply divided; through a pinhole upwards (a lens, a window, a curved screen), it is its
   * tangent that is.
   */
  static fieldDeg(fovDeg: number, factor: number, projection: ProjectionKind): number {
    if (factor === 1) return fovDeg
    if (projection === "equidistant") return fovDeg / factor
    return 2 * Math.atan(Math.tan(fovDeg / 2 * DEG_TO_RAD) / factor) * RAD_TO_DEG
  }

  /** The factor that narrows a field of `fovDeg` down to `fieldDeg`, through `projection` (the inverse of fieldDeg). */
  static factorFor(fovDeg: number, fieldDeg: number, projection: ProjectionKind): number {
    if (projection === "equidistant") return fovDeg / fieldDeg
    return Math.tan(fovDeg / 2 * DEG_TO_RAD) / Math.tan(fieldDeg / 2 * DEG_TO_RAD)
  }
}
