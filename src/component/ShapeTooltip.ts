import type { ShapeAim } from "../engine/shape/Shape.js"
import type { ShapeTooltipTexts } from "./messages/SceneNames.js"
import { SkyBodyTooltip } from "./SkyBodyTooltip.js"

/** What a shape pointed at is known by, at the instant on show (see SceneElement.shapeDetail). */
export interface ShapeView {
  /** Where its centre stands in the witness's sky. */
  aim: ShapeAim
  /** How wide and how high it looks, degrees. */
  widthDeg: number
  heightDeg: number
  /** How far the scene has established it was then, from what it passed behind or in front of (see SizeEstimate), in metres. */
  distance?: { minM?: number, maxM?: number }
}

/**
 * What a shape pointed at says with Alt held: its name, then where it stands in the witness's sky, how big it looks, and how far it was
 * where the scene could establish it — the same depths a star, a body of the sky or a decor object has.
 *
 * WHY: a reader comparing an account with the sky beside it (the Moon, a planet, a star) wants the phenomenon's height, direction and
 * size said in the same words as theirs.
 */
export class ShapeTooltip {
  /** `name` and what is known of it. `point` names the compass point of an azimuth, `distance` writes a distance as the page does. */
  static detail(name: string, view: ShapeView, texts: ShapeTooltipTexts, point: (azimuthDeg: number) => string, distance: (metres: number) => string,
                locale?: string): string {
    const { aim } = view
    const azimuthDeg = ((Math.round(aim.azimuthDeg) % 360) + 360) % 360
    const size = Math.abs(view.widthDeg - view.heightDeg) < 0.005 * Math.max(view.widthDeg, view.heightDeg)
      ? SkyBodyTooltip.angle(view.widthDeg, locale)
      : texts.size.replace("{width}", SkyBodyTooltip.angle(view.widthDeg, locale)).replace("{height}", SkyBodyTooltip.angle(view.heightDeg, locale))
    const text = (aim.altitudeDeg < 0 ? texts.below : texts.above)
      .replace("{name}", name)
      .replace("{alt}", Math.abs(aim.altitudeDeg).toLocaleString(locale, { maximumFractionDigits: Math.abs(aim.altitudeDeg) < 10 ? 1 : 0 }))
      .replace("{az}", String(azimuthDeg))
      .replace("{point}", point(aim.azimuthDeg))
      .replace("{size}", size)
    const { minM, maxM } = view.distance ?? {}
    const far = minM !== undefined && maxM !== undefined ? texts.between.replace("{min}", distance(minM)).replace("{max}", distance(maxM))
      : minM !== undefined ? texts.atLeast.replace("{min}", distance(minM))
        : maxM !== undefined ? texts.atMost.replace("{max}", distance(maxM)) : undefined
    return far ? `${text}, ${far}` : text
  }
}
