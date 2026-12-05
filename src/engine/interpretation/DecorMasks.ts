import { resolveDecorPlacementAt, type DecorObject, type DecorSize } from "../model/Decor.js"
import type { ShapeAim } from "../shape/Shape.js"
import type { Ground, LocalPoint } from "./BodyPlacement.js"

/** What the account says hid a phenomenon at an instant: the decor object it went behind, and how far that stood along the line of sight. */
export interface MaskAlong {
  decorId: string
  /** From the eye to where the line of sight enters the object, metres: the phenomenon was at least that far. */
  distanceM: number
}

/**
 * What the account says hid each phenomenon (see DecorObject.occludesSourceIds), read as distances for an interpretation to be measured by.
 *
 * A witness who says the light went behind the church says nothing of how far it was, but the church stands somewhere: along the direction
 * they gave at that instant, the light was at least as far as the church's near wall. A body an interpretation puts nearer than that would
 * have been seen in front of it, and the interpretation is contradicted there (see BodyConfrontation), whatever its direction and its size.
 *
 * Only what the author declared: an object the line of sight crosses without being declared says nothing here. The editor reads it as
 * "passed in front" for the size it bounds (see SizeEstimate), which is a convention of drawing, not something the witness said, and would
 * reject a reading for what nobody thought to declare.
 *
 * Each object is its box: its stated size, turned by its heading, standing on the ground under it (or at its altitude, for one that flies).
 * Close enough for a wall, generous for a tree. One whose size is not known (no `sizeM`, and no `sizeOf` to give its drawn one) says nothing.
 */
export class DecorMasks {
  /** What cannot hide anything: laid on the ground, or a line. */
  private static readonly FLAT_KINDS: ReadonlySet<string> = new Set(["crop", "crossing", "terrace", "wire"])
  private static readonly DEG_TO_RAD = Math.PI / 180

  private readonly bySource = new Map<string, DecorObject[]>()

  /**
   * @param sizeOf The size an object is drawn at, its unstated axes those of its kind (see DecorSystem.sizeOf), where the caller draws it.
   */
  constructor(decor: readonly DecorObject[], private readonly ground: Ground, private readonly sizeOf?: (object: DecorObject) => Required<DecorSize>) {
    for (const object of decor) {
      // Nothing masks what is not there: a vehicle that is not drawn (see DecorObject.drawn) is no more in the way than in the picture.
      if (DecorMasks.FLAT_KINDS.has(object.kind) || object.drawn === false) continue
      for (const sourceId of object.occludesSourceIds ?? []) {
        const list = this.bySource.get(sourceId)
        if (list) list.push(object)
        else this.bySource.set(sourceId, [object])
      }
    }
  }

  /** Whether any phenomenon is declared hidden by anything: none, and an interpretation has nothing to be measured by here. */
  get empty(): boolean {
    return this.bySource.size === 0
  }

  /**
   * The furthest of the objects declared to hide `sourceId` that the line of sight from `eye` towards `aim` goes into at `t`: the
   * phenomenon was beyond it. Undefined where the line meets none of them (the phenomenon was not behind them then) or the eye is inside.
   */
  behindAt(t: number, sourceId: string, eye: LocalPoint, aim: ShapeAim): MaskAlong | undefined {
    const objects = this.bySource.get(sourceId)
    if (!objects) return undefined
    const altitude = aim.altitudeDeg * DecorMasks.DEG_TO_RAD
    const azimuth = aim.azimuthDeg * DecorMasks.DEG_TO_RAD
    const direction = { eastM: Math.cos(altitude) * Math.sin(azimuth), northM: Math.cos(altitude) * Math.cos(azimuth), upM: Math.sin(altitude) }
    let found: MaskAlong | undefined
    for (const object of objects) {
      const distanceM = this.entryOf(object, t, eye, direction)
      if (distanceM !== undefined && (!found || distanceM > found.distanceM)) found = { decorId: object.id, distanceM }
    }
    return found
  }

  /** Where the line from `eye` along `direction` enters the object's box, metres from the eye. */
  private entryOf(object: DecorObject, t: number, eye: LocalPoint, direction: LocalPoint): number | undefined {
    const size = this.sizeOf ? this.sizeOf(object) : DecorMasks.statedSize(object)
    if (!size) return undefined
    const placed = resolveDecorPlacementAt(object, t)
    const baseM = this.ground.heightAt(placed.eastM, placed.northM) + placed.altitudeM
    // Into the object's own frame: its width across (east when it heads north), its length along its heading (see DecorSystem, which turns
    // a group by -heading about the vertical).
    const heading = (placed.headingDeg ?? 0) * DecorMasks.DEG_TO_RAD
    const across = { eastM: Math.cos(heading), northM: -Math.sin(heading) }
    const along = { eastM: Math.sin(heading), northM: Math.cos(heading) }
    const fromEast = eye.eastM - placed.eastM
    const fromNorth = eye.northM - placed.northM
    const slabs: [number, number, number, number][] = [
      [fromEast * across.eastM + fromNorth * across.northM, direction.eastM * across.eastM + direction.northM * across.northM, -size.widthM / 2, size.widthM / 2],
      [fromEast * along.eastM + fromNorth * along.northM, direction.eastM * along.eastM + direction.northM * along.northM, -size.lengthM / 2, size.lengthM / 2],
      [eye.upM - baseM, direction.upM, 0, size.heightM]
    ]
    let near = -Infinity
    let far = Infinity
    for (const [origin, step, low, high] of slabs) {
      if (Math.abs(step) < 1e-12) {
        if (origin < low || origin > high) return undefined
        continue
      }
      const a = (low - origin) / step
      const b = (high - origin) / step
      near = Math.max(near, Math.min(a, b))
      far = Math.min(far, Math.max(a, b))
      if (near > far) return undefined
    }
    // Behind the eye, or the eye inside it (a witness in the building that hides it from no one).
    return near > 0 ? near : undefined
  }

  private static statedSize(object: DecorObject): Required<DecorSize> | undefined {
    const size = object.sizeM
    return size?.widthM !== undefined && size.lengthM !== undefined && size.heightM !== undefined
      ? { widthM: size.widthM, lengthM: size.lengthM, heightM: size.heightM }
      : undefined
  }
}
