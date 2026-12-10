import type { Instrument, ProjectionKind } from "./Instrument.js"

const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI

/**
 * How a reader looks at the picture of an eye's account, when they say under what angle they see their screen: the screen becomes a
 * WINDOW onto the witness's sky (issue 1).
 *
 * An eye's picture is drawn evenly in angle (see ProjectionKind "equidistant"), since nobody can say from where the picture will be looked
 * at. A reader who says it can be shown more: a flat screen seen under its own angle is exactly a pinhole picture of that angle, straight
 * lines kept straight, and a degree of the sky then covers a degree of the reader's own view. The picture is then drawn RECTILINEAR, its
 * field being the angle under which the reader sees it, whatever the field the account was drawn at. A curved screen, seen from its
 * centre of curvature, is a band of a cylinder around the reader's eye: the picture is then drawn CYLINDRICAL.
 *
 * A display setting, never a fact of the account: nothing of it is written in a file (see Sighting.viewing), and it applies only to what
 * was seen with the eyes. A device's frame is what it recorded, and stays what it was.
 */
export class Viewing {
  /** The narrowest and widest angle a reader may say they see their screen under, degrees: past the widest, a pinhole picture stretches
   * its edges more than any screen is seen under. */
  static readonly MIN_SCREEN_DEG = 10
  static readonly MAX_SCREEN_DEG = 150

  /**
   * @param fovDeg The vertical field the picture's own frame (ApparentSize.CANVAS_HEIGHT_PX high) is drawn at, degrees.
   */
  constructor(readonly projection: ProjectionKind, readonly fovDeg: number) {
  }

  /** Whether it changes the way an instrument draws: only an eye's, which has no frame. */
  static appliesTo(instrument: Instrument): boolean {
    return !instrument.frame
  }

  /**
   * The angle across under which a reader sees a part of their screen that is `fraction` of its width, around the middle, when they see
   * the whole width under `screenDeg`: a flat screen seen from in front of its middle, or a curved one from its centre of curvature,
   * under which every part of it is seen under its share of the angle.
   */
  static widthDeg(screenDeg: number, fraction: number, curved = false): number {
    const screen = Math.min(Math.max(screenDeg, this.MIN_SCREEN_DEG), this.MAX_SCREEN_DEG)
    const part = Math.min(Math.max(fraction, 0), 1)
    if (curved) return screen * part
    return 2 * Math.atan(Math.tan(screen / 2 * DEG_TO_RAD) * part) * RAD_TO_DEG
  }

  /**
   * The window a picture `widthPx` wide makes, seen `widthDeg` across: rectilinear on a flat screen, cylindrical on a curved one, its
   * frame's height (`frameHeightPx`, the middle band every shape is drawn in) taking in the vertical field the projection gives it at
   * that scale. Both are pinholes upwards: a curved screen is straight from bottom to top.
   */
  static window(widthDeg: number, widthPx: number, frameHeightPx: number, curved = false): Viewing {
    const widthRad = widthDeg * DEG_TO_RAD
    const focalPx = curved ? widthPx / widthRad : widthPx / 2 / Math.tan(widthRad / 2)
    return new Viewing(curved ? "cylindrical" : "rectilinear", 2 * Math.atan(frameHeightPx / 2 / focalPx) * RAD_TO_DEG)
  }

  /** Whether another viewing draws the same picture, within what a pixel can tell. */
  same(other: Viewing | undefined): boolean {
    return other !== undefined && other.projection === this.projection && Math.abs(other.fovDeg - this.fovDeg) < 1e-3
  }
}
