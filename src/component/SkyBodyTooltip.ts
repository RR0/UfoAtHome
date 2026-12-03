import type { SkyBodyAspect } from "../engine/astronomy/SkyBodyAspect.js"
import type { SkyBodyTexts } from "./messages/SceneNames.js"

/**
 * What the Sun, the Moon or a planet pointed at says with Alt held: its state where it has one (the Moon's phase, the share of a planet's
 * disc the Sun lights, and which way its lit side faces, as a clock's hour), then how high it stands, towards which point of the compass, and how big it looks.
 *
 * WHY: "a big orange Moon low in the east" is what an account often describes without naming it; the reader checking it wants the Moon's
 * phase, height, direction and size side by side with what the witness said.
 */
export class SkyBodyTooltip {
  /** A planet lit at least this much is a full disc to anyone: Jupiter and Saturn always are, their share said only where it says something. */
  private static readonly FULL_DISC = 0.99

  /** The tooltip with Alt held: `name` with its state, then where it is and its size. `point` names the compass point of an azimuth. */
  static detail(name: string, aspect: SkyBodyAspect, texts: SkyBodyTexts, point: (azimuthDeg: number) => string, locale?: string): string {
    const lit = aspect.illuminatedFraction === undefined ? undefined : String(Math.round(aspect.illuminatedFraction * 100))
    const side = aspect.litSideDeg === undefined ? "" : `, ${texts.litSide.replace("{clock}", String(SkyBodyTooltip.clock(aspect.litSideDeg)))}`
    const stated = aspect.moonPhase && lit !== undefined
      ? texts.moon.replace("{name}", name).replace("{phase}", texts.phases[aspect.moonPhase]).replace("{lit}", lit) + side
      : lit !== undefined && aspect.illuminatedFraction! < SkyBodyTooltip.FULL_DISC ? texts.lit.replace("{name}", name).replace("{lit}", lit) + side : name
    const azimuthDeg = ((Math.round(aspect.azimuthDeg) % 360) + 360) % 360
    return (aspect.altitudeDeg < 0 ? texts.below : texts.above)
      .replace("{name}", stated)
      .replace("{alt}", Math.abs(aspect.altitudeDeg).toLocaleString(locale, { maximumFractionDigits: Math.abs(aspect.altitudeDeg) < 10 ? 1 : 0 }))
      .replace("{az}", String(azimuthDeg))
      .replace("{point}", point(aspect.azimuthDeg))
      .replace("{size}", SkyBodyTooltip.angle(aspect.diameterDeg, locale))
  }

  /** An angle clockwise from the top as the hour a clock's hand points to: 0° is 12, 90° is 3, 200° is 7. */
  static clock(clockwiseDeg: number): number {
    const hour = Math.round((((clockwiseDeg % 360) + 360) % 360) / 30) % 12
    return hour === 0 ? 12 : hour
  }

  /** An apparent size as an astronomer writes it: "0,52°" for a disc the eye resolves, "45″" for a planet's. */
  static angle(degrees: number, locale?: string): string {
    if (degrees >= 0.1) return `${degrees.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}°`
    return `${Math.round(degrees * 3600).toLocaleString(locale)}″`
  }
}
