import { SmoothPath } from "../movement/SmoothPath.js"
import type { Shape } from "./Shape.js"

/** A shape a keyframe states, and when. */
interface ShapeKey {
  t: number
  shape: Shape
}

/** How what was seen moves, grows and turns between the keyframes that state it (see SmoothPath): gathering speed, and losing it before a halt. */
export class ShapePath {

  private static readonly DEG = Math.PI / 180

  /**
   * `linear`, the shape a constant speed gives at `t` between `from` and `to`, put where it was: its place, its size and its tilt. What it looks
   * like (its colour, its light, its outline) is not a movement, and stays.
   */
  static eased(linear: Shape, keys: { before?: ShapeKey, from: ShapeKey, to: ShapeKey, after?: ShapeKey }, t: number, stillBefore: boolean,
    stillAfter: boolean): Shape {
    const around = [keys.before, keys.from, keys.to, keys.after].filter(key => key !== undefined)
    const index = keys.before ? 1 : 0
    const offset = (read: (shape: Shape) => number[] | undefined): number[] | undefined => {
      const values = around.map(key => read(key.shape))
      if (!values[index] || !values[index + 1]) return undefined
      // A keyframe that does not say it is not one of this path.
      const first = values[0] ? 0 : 1
      const end = values[values.length - 1] ? values.length : values.length - 1
      return SmoothPath.offsetAt({
        times: around.slice(first, end).map(key => key.t), values: values.slice(first, end) as number[][], stillBefore, stillAfter
      }, index - first, t)
    }
    const box = offset(({ bounds }) => [bounds.x, bounds.y, bounds.width, bounds.height])
    const tilt = offset(({ angle }) => [angle ?? 0])
    const size = linear.angular && offset(({ angular }) => angular && [angular.widthDeg, angular.heightDeg])
    const way = linear.aim && offset(({ aim }) => aim && ShapePath.vector(aim))
    if (!box && !tilt && !size && !way) return linear
    return {
      ...linear,
      ...(box ? { bounds: { x: linear.bounds.x + box[0], y: linear.bounds.y + box[1], width: linear.bounds.width + box[2], height: linear.bounds.height + box[3] } } : {}),
      ...(tilt ? { angle: linear.angle + tilt[0] } : {}),
      ...(size ? { angular: { widthDeg: linear.angular!.widthDeg + size[0], heightDeg: linear.angular!.heightDeg + size[1] } } : {}),
      ...(way ? { aim: ShapePath.moved(linear.aim!, way) } : {})
    }
  }

  private static moved(aim: NonNullable<Shape["aim"]>, by: number[]): NonNullable<Shape["aim"]> {
    const [east, north, up] = ShapePath.vector(aim).map((value, axis) => value + by[axis])
    const level = Math.hypot(east, north)
    return {
      ...aim,
      azimuthDeg: level < 1e-12 ? aim.azimuthDeg : (Math.atan2(east, north) / ShapePath.DEG + 360) % 360,
      altitudeDeg: Math.atan2(up, level) / ShapePath.DEG
    }
  }

  private static vector({ azimuthDeg, altitudeDeg }: NonNullable<Shape["aim"]>): number[] {
    const [azimuth, altitude] = [azimuthDeg * ShapePath.DEG, altitudeDeg * ShapePath.DEG]
    return [Math.sin(azimuth) * Math.cos(altitude), Math.cos(azimuth) * Math.cos(altitude), Math.sin(altitude)]
  }
}
