import { ApparentSize } from "./ApparentSize.js"

/** What the scene said about how far an object was, at one instant — see
 * SceneRenderer.decorDistancesAt, which is the only thing that can produce it. */
export interface DecorDistances {
  /** The object passed behind decor standing this far away: it was AT LEAST this far. */
  behindM?: number
  /** The object passed in front of decor standing this far away: it was AT MOST this far. */
  inFrontM?: number
  /** The decor object `behindM` is the distance of. */
  behindId?: string
  /** The decor object `inFrontM` is the distance of. */
  inFrontId?: string
}

/** What set a bound: the decor object crossed, when, and how far it stood along the line of sight then. */
export interface SizeBasis {
  decorId?: string
  t?: number
  distanceM: number
}

/** A quantity in meters that is known only within bounds — either end may be missing, which is
 * the normal case rather than a defect. */
export interface MeterRange {
  /** The largest lower bound established, if any. */
  minM?: number
  /** The smallest upper bound established, if any. */
  maxM?: number
}

/**
 * How big an object really was, accumulated from the only evidence a account can offer for it:
 * the moments it crossed something whose distance is known.
 *
 * The chain is short and each link is honest. The recording states how wide the object LOOKED at
 * an instant (BaseShape.angular). The scene states how far a piece of decor stood along that same
 * line of sight. The observer stated which of the two was in front (DecorObject.occludesSourceIds).
 * Together those give an inequality on distance at that instant, and an angle plus a distance is a
 * size — so every crossing narrows the object's real width from one side.
 *
 * A size, once narrowed, applies to the WHOLE recording: the object does not change size as it
 * flies. That is what makes this worth accumulating rather than computing per instant, and it is
 * what lets the estimate be read back as a distance at instants where nothing was crossed at all
 * (distanceRangeAt) — the object subtends less, so it must be further, in exactly that proportion.
 *
 * Most recordings will never constrain anything: a light in an empty night sky crosses nothing,
 * and the honest answer for it is that its size is unknown. `empty` says so rather than inventing
 * a plausible number, which is the entire point of not storing one in the first place.
 */
export class SizeEstimate {
  private lowerM?: number
  private upperM?: number
  private lowerBy?: SizeBasis
  private upperBy?: SizeBasis

  /**
   * Folds in one instant's crossings, given how wide the object looked at that same instant.
   *
   * Both bounds tighten monotonically and never loosen: an object seen to pass behind a 300 m
   * hangar was at least 300 m away then, and no later instant can make that untrue. Ignores an
   * angular width of zero — a shape drawn with no width states nothing about size, and dividing
   * by it would manufacture an infinity.
   */
  add(angularWidthDeg: number, distances: DecorDistances, t?: number): void {
    if (angularWidthDeg <= 0) return
    if (distances.behindM !== undefined) {
      const atLeast = ApparentSize.sizeMAt(distances.behindM, angularWidthDeg)
      if (this.lowerM === undefined || atLeast > this.lowerM) {
        this.lowerM = atLeast
        this.lowerBy = { decorId: distances.behindId, t, distanceM: distances.behindM }
      }
    }
    if (distances.inFrontM !== undefined) {
      const atMost = ApparentSize.sizeMAt(distances.inFrontM, angularWidthDeg)
      if (this.upperM === undefined || atMost < this.upperM) {
        this.upperM = atMost
        this.upperBy = { decorId: distances.inFrontId, t, distanceM: distances.inFrontM }
      }
    }
  }

  /** What set the lower bound: the decor the object passed behind, when, and how far it stood. */
  get lowerBasis(): SizeBasis | undefined {
    return this.lowerBy
  }

  /** What set the upper bound: the decor the object passed in front of, when, and how far it stood. */
  get upperBasis(): SizeBasis | undefined {
    return this.upperBy
  }

  /** Everything established so far about the object's real width. */
  get sizeRange(): MeterRange {
    return { minM: this.lowerM, maxM: this.upperM }
  }

  /** Nothing in the scene has ever constrained this object — its real size is unknown, and saying
   * so is the correct answer, not a missing feature. */
  get empty(): boolean {
    return this.lowerM === undefined && this.upperM === undefined
  }

  /**
   * The recording claims something impossible: the object was seen both behind something far and
   * in front of something nearer, at angles that cannot both be true of one rigid object.
   *
   * Surfaced rather than quietly clamped, because it is real information — it means one of the
   * stated crossings, or one of the drawn sizes, is wrong, and only the author can say which.
   */
  get contradictory(): boolean {
    return this.lowerM !== undefined && this.upperM !== undefined && this.lowerM > this.upperM
  }

  /**
   * How far the object must have been at an instant where it looked `angularWidthDeg` wide —
   * reading the accumulated size back through the same relation, in the other direction.
   *
   * This is the "dynamic estimate" a account is allowed to produce: not a distance it stated,
   * but the range of distances its own stated angles and crossings leave possible. A bigger object
   * subtending the same angle has to be further away, so the size bounds map straight onto
   * distance bounds without swapping ends.
   */
  distanceRangeAt(angularWidthDeg: number): MeterRange {
    if (angularWidthDeg <= 0) return {}
    return {
      minM: this.lowerM === undefined ? undefined : ApparentSize.distanceMAt(this.lowerM, angularWidthDeg),
      maxM: this.upperM === undefined ? undefined : ApparentSize.distanceMAt(this.upperM, angularWidthDeg)
    }
  }

  /** Starts over — for an editor that has just loaded a different recording, whose crossings have
   * nothing to do with the previous one's. */
  clear(): void {
    this.lowerM = undefined
    this.upperM = undefined
    this.lowerBy = undefined
    this.upperBy = undefined
  }
}
