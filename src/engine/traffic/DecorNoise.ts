import type { DecorObject } from "../model/Decor.js"
import { resolveDecorPlacementAt } from "../model/Decor.js"
import { DecorRoads, type RoadPoint } from "../model/DecorRoads.js"
import { AroundNoise } from "./AroundNoise.js"
import { HeardNoises, type HeardNoise } from "./HeardNoise.js"

/**
 * What the witness hears of what the decor gives off by itself (see DecorObject.emits), where they are and when: the noise of the place does not
 * follow the witness, nor is it the same everywhere in the scene. A witness who walks away from a road hears less of it.
 *
 * Each object is a black box: what it says it gives off is heard from where it is, a point, or the line of a road.
 *
 * - A LINE of power W' a metre, laid on the ground, is heard over a half sphere: from a stretch seen under the angle Δα (radians) from a distance
 *   d off its line, W' Δα / (π² d). An endless line (Δα = π) is W' / (π d), as AroundNoise always took a road to be.
 * - A POINT of power W on the ground is heard over a half sphere: W / (2π r²).
 *
 * What the ground and the air do on the way, and the buildings between, are not worked out, as AroundNoise does not: over a few hundred metres
 * the first two are a few decibels.
 */
export class DecorNoise {
  /** The nearest a source is taken to be, m: the witness is not in the middle of a lane, nor inside a generator. */
  private static readonly NEAREST_M = 3

  /** What is heard at a place (metres east and north of the observer's place at t=0) at `t`, of every object of the decor that gives off a sound. */
  static at(decor: readonly DecorObject[], listener: RoadPoint, t: number): HeardNoise {
    return HeardNoises.sum(...decor.map(object => DecorNoise.of(object, listener, t)))
  }

  /** What is heard of one object. */
  static of(object: DecorObject, listener: RoadPoint, t: number): HeardNoise {
    const sound = object.emits?.sound
    if (!sound) return HeardNoises.NONE
    if (DecorRoads.isRoad(object)) {
      // Its traffic, and any power said of it, per metre of its line.
      const traffic = sound.traffic ? AroundNoise.trafficPerMetre(sound.traffic) : { light: 0, heavy: 0 }
      const other = sound.powerDbA !== undefined ? HeardNoises.energy(sound.powerDbA) : 0
      const heard = DecorNoise.alongLine(DecorRoads.pathOf(object), listener)
      return { light: traffic.light * heard, heavy: traffic.heavy * heard, voices: 0, other: other * heard }
    }
    // Anything else is a point, where it is at that instant: a generator, a crowd taken as one.
    if (sound.powerDbA === undefined) return HeardNoises.NONE
    const at = resolveDecorPlacementAt(object, t)
    const r = Math.max(Math.hypot(at.eastM - listener.eastM, at.northM - listener.northM, at.altitudeM), DecorNoise.NEAREST_M)
    return { light: 0, heavy: 0, voices: 0, other: HeardNoises.energy(sound.powerDbA) / (2 * Math.PI * r * r) }
  }

  /** What a line of unit power per metre brings at a place: the sum over its stretches of Δα / (π² d) (see the class). */
  static alongLine(path: readonly RoadPoint[], listener: RoadPoint): number {
    let sum = 0
    for (let i = 1; i < path.length; i++) sum += DecorNoise.alongStretch(path[i - 1], path[i], listener)
    return sum
  }

  /** What a straight stretch from `a` to `b` of unit power per metre brings at `p`. */
  private static alongStretch(a: RoadPoint, b: RoadPoint, p: RoadPoint): number {
    const dx = b.eastM - a.eastM
    const dy = b.northM - a.northM
    const length = Math.hypot(dx, dy)
    if (length === 0) return 0
    const ux = dx / length
    const uy = dy / length
    // Where the listener stands along the stretch's line, and how far off it.
    const along = (p.eastM - a.eastM) * ux + (p.northM - a.northM) * uy
    const d = Math.max(Math.abs((p.eastM - a.eastM) * uy - (p.northM - a.northM) * ux), DecorNoise.NEAREST_M)
    const angle = Math.atan((length - along) / d) + Math.atan(along / d)
    return angle / (Math.PI * Math.PI * d)
  }
}
