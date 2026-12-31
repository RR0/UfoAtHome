import { Quaternion, Vector3 } from "three"
import type { Object3D } from "three"
import type { DecorObject } from "../engine/model/Decor.js"
import { FigureSkeleton, type JointName } from "./FigureSkeleton.js"

/** Sits a standing figure down where the same person, seated aboard a vehicle, is drawn, and stands it up from there. */
export class FigureSitting {
  /** Milliseconds from standing by a seat to sitting on it. ASSUMED. */
  static readonly LASTS_MS = 900
  /** The joints of someone seated in a car, radians about the left-right axis: build_seated.py's own posture (CAR), hands ahead. */
  private static readonly SEATED: readonly (readonly [JointName, number])[] = [
    ["thigh_L", -1.815], ["thigh_R", -1.815], ["shin_L", 0.977], ["shin_R", 0.977], ["back", -0.349],
    ["arm_L", -0.7], ["arm_R", -0.7], ["forearm_L", -0.6], ["forearm_R", -0.6], ["foot_L", 0], ["foot_R", 0], ["head", 0.349]
  ]
  private static readonly X = new Vector3(1, 0, 0)

  /**
   * How much of the way to its seat somebody is at `t`, 0 on their feet to 1 seated, in the moment before they are inside and after they no
   * longer are (see DecorObject.insideKeyframes).
   */
  static shareAt(object: DecorObject, t: number): number {
    const keyframes = object.insideKeyframes ?? []
    let share = 0
    for (let i = 1; i < keyframes.length; i++) {
      if (keyframes[i].inside === keyframes[i - 1].inside) continue
      const left = keyframes[i].inside ? keyframes[i].t - t : t - keyframes[i].t
      if (left >= 0 && left < FigureSitting.LASTS_MS) share = Math.max(share, 1 - left / FigureSitting.LASTS_MS)
    }
    return share * share * (3 - 2 * share)
  }

  /** The figure that sits aboard when `object` does not stand: the same person, who is on the one or the other by the same keyframes. */
  static seatedOf(object: DecorObject, decor: readonly DecorObject[]): DecorObject | undefined {
    const inside = JSON.stringify(object.insideKeyframes)
    return decor.find(other => other !== object && other.aboard && other.kind === object.kind && JSON.stringify(other.insideKeyframes) === inside)
  }

  /** Puts a standing figure `share` of the way from its feet to the seat where `seat`, the same person seated, is drawn. */
  static sit(group: Object3D, seat: Object3D, share: number): void {
    const skeleton = FigureSkeleton.of(group)
    const pelvis = skeleton?.node("pelvis")
    const hips = seat.getObjectByName("hips")
    if (!skeleton || !pelvis?.parent || !hips) return
    pelvis.parent.updateWorldMatrix(true, false)
    hips.updateWorldMatrix(true, false)
    pelvis.position.lerp(pelvis.parent.worldToLocal(hips.getWorldPosition(new Vector3())), share)
    const turned = pelvis.parent.getWorldQuaternion(new Quaternion()).invert().multiply(hips.getWorldQuaternion(new Quaternion()))
    pelvis.quaternion.slerp(turned.multiply(skeleton.turnedAtRest("pelvis")), share)
    for (const [name, angle] of FigureSitting.SEATED) skeleton.toward(name, new Quaternion().setFromAxisAngle(FigureSitting.X, angle), share)
  }
}
