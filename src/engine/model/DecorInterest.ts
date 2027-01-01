import type { DecorKind, DecorObject } from "./Decor.js"

/**
 * Which objects of the decor the account is about, and which are only the setting it happened in.
 *
 * The scene needs both, since a wood without its trees is not the wood. The map does not: four hundred trees drawn like the one patrol car
 * hide the patrol car. So it draws what is of interest plainly, and the rest faintly, to who edits it only (see ObserverMapRenderer.paintDecor).
 */
export class DecorInterest {

  /** What a place is made of rather than what is said of it: vegetation, and the furniture of streets and rooms. */
  private static readonly SETTING: ReadonlySet<DecorKind> = new Set<DecorKind>([
    "tree", "shrub", "crop", "terrace", "wire", "streetlight", "lamp", "trafficlight", "roadsign", "crossing", "animal"
  ])

  /** What the recording says of it (see DecorObject.ofInterest), or else what is assumed of an object like it. */
  static of(object: DecorObject): boolean {
    return object.ofInterest ?? DecorInterest.assumed(object)
  }

  /**
   * What is assumed of an object nobody marked: of interest when somebody placed it by hand and it is not of a kind that only makes up the
   * setting. What a survey brought was put there by the hundred, whatever its kind; what the witness is in counts wherever it came from.
   */
  static assumed(object: DecorObject): boolean {
    if (object.observerSide !== undefined || object.observerKeyframes?.some(keyframe => keyframe.side !== undefined)) return true
    return object.origin === undefined && !DecorInterest.SETTING.has(object.kind)
  }
}
