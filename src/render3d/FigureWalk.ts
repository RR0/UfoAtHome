import { Euler, Quaternion, Vector3 } from "three"
import type { Object3D } from "three"
import { type DecorObject, resolveDecorPlacementAt } from "../engine/model/Decor.js"
import { Footpath, type FootState } from "../engine/movement/Footpath.js"
import { FigureSkeleton } from "./FigureSkeleton.js"

/**
 * Has any figure that goes somewhere go there on its legs: it walks or runs as its speed has it (see Footpath, Locomotion), with nothing to state
 * in a recording. Its model only has to have the joints of a body (see FigureSkeleton).
 *
 * The ankle's path is drawn first, still under a body that moves on, and the thigh and the shin are set to reach it. ASSUMED: the arms and the
 * back, an ordinary walker's and runner's.
 */
export class FigureWalk {
  /** Of the length of a leg, the most it is stretched. */
  private static readonly REACH = 0.995
  private static readonly HEAD_TURN_DEG = 85
  private static readonly DEG = Math.PI / 180
  private static readonly Y = new Vector3(0, 1, 0)
  private static readonly paths = new WeakMap<object, Footpath>()
  private static readonly SCALE = new Vector3()
  private static readonly TURN = new Quaternion()

  /** The steps of a figure of the decor along its track, worked out once. */
  static pathOf(object: DecorObject): Footpath | undefined {
    const track = object.track
    if (!track || track.length < 2) return undefined
    let path = FigureWalk.paths.get(track)
    if (!path) FigureWalk.paths.set(track, path = new Footpath(track, t => resolveDecorPlacementAt(object, t).headingDeg, object.sizeM?.heightM))
    return path
  }

  /** Has a figure of the decor stand or go as its track says at `t`. A model without the joints is left as it is. */
  static apply(group: Object3D, object: DecorObject, t: number): void {
    const skeleton = FigureSkeleton.of(group)
    if (!skeleton) return
    const path = FigureWalk.pathOf(object)
    if (!path?.moves && !object.insideKeyframes) return skeleton.rest()
    const looks = object.track?.some(key => key.gazeAzimuthDeg !== undefined)
    // Set just before by where it looks (see FigureGaze), and given back once the hips have turned.
    const head = looks ? skeleton.node("head") : undefined
    const [lookedRad, upRad] = head ? [head.rotation.y, head.rotation.x] : [0, 0]
    skeleton.rest()
    if (looks) skeleton.turn("head", FigureWalk.looking(lookedRad, upRad))
    if (path) FigureWalk.pose(skeleton, path.at(t), lookedRad, upRad)
  }

  /** Poses a figure at rest as somebody who goes as `state` says. */
  static pose(skeleton: FigureSkeleton, state: FootState, lookedRad = 0, upRad = 0): void {
    if (state.share === 0) return
    const turnRad = state.turnDeg * FigureWalk.DEG
    skeleton.turn("pelvis", FigureWalk.about(-turnRad))
    // The face stays where they look while the hips go the way they go.
    const most = FigureWalk.HEAD_TURN_DEG * FigureWalk.DEG
    skeleton.turn("head", FigureWalk.looking(Math.max(-most, Math.min(most, lookedRad + turnRad)), upRad))
    const drawn = skeleton.figure.getWorldScale(FigureWalk.SCALE)
    const [aheadUnits, upUnits] = [state.size / (drawn.z || 1), state.size / (drawn.y || 1)]
    let [hipsM, leanRad, elbowRad] = [0, 0, 0]
    const left = state.strides - Math.floor(state.strides)
    for (const { way, share, stepHz, onGround } of state.ways) {
      hipsM += way.hipsAt(left, stepHz, onGround) * share
      leanRad += way.carriage.leanRad * share
      elbowRad += way.carriage.elbowRad * share
    }
    // The hips come down as far as the longer reach asks, then each leg is set to its ankle.
    let drop = -hipsM * upUnits
    const legs = (["L", "R"] as const).map((side, i) => {
      const stride = state.strides + i / 2
      const at = stride - Math.floor(stride)
      let [aheadM, upM, toeDownRad, swingRad] = [0, 0, 0, 0]
      for (const { way, share, strideM, onGround } of state.ways) {
        const ankle = way.ankleAt(at, strideM, onGround)
        aheadM += ankle.aheadM * share
        upM += ankle.upM * share
        toeDownRad += ankle.toeDownRad * share
        swingRad += way.carriage.armSwingRad * Math.cos(2 * Math.PI * stride) * Math.min(1, strideM / 1.4) * share
      }
      const a = new Vector3().subVectors(skeleton.at(`shin_${side}`), skeleton.at(`thigh_${side}`))
      const b = new Vector3().subVectors(skeleton.at(`foot_${side}`), skeleton.at(`shin_${side}`))
      const [thighL, shinL] = [Math.hypot(a.y, a.z), Math.hypot(b.y, b.z)]
      const ahead = a.z + b.z + aheadM * aheadUnits
      const up = a.y + b.y + upM * upUnits
      const longest = (thighL + shinL) * FigureWalk.REACH
      drop = Math.max(drop, -up - Math.sqrt(Math.max(0, longest * longest - ahead * ahead)))
      return { side, a, b, thighL, shinL, ahead, up, toeDownRad, swingRad }
    })
    skeleton.shift(new Vector3(0, -drop, 0))
    for (const { side, a, b, thighL, shinL, ahead, up, toeDownRad, swingRad } of legs) {
      const down = -(up + drop)
      const reach = Math.max(Math.abs(thighL - shinL) * 1.0001, Math.min((thighL + shinL) * 0.9999, Math.hypot(ahead, down)))
      const bend = Math.acos(Math.max(-1, Math.min(1, (thighL * thighL + reach * reach - shinL * shinL) / (2 * thighL * reach))))
      const thighAt = Math.atan2(ahead, down) + bend
      const shinAt = Math.atan2(ahead - thighL * Math.sin(thighAt), down - thighL * Math.cos(thighAt))
      // About the left-right axis a leg goes forward by a negative turn.
      const thigh = Math.atan2(a.z, -a.y) - thighAt
      const shin = Math.atan2(b.z, -b.y) - shinAt
      skeleton.bend(`thigh_${side}`, thigh)
      skeleton.bend(`shin_${side}`, shin - thigh)
      skeleton.bend(`foot_${side}`, toeDownRad - shin)
      skeleton.bend(`arm_${side}`, swingRad)
      skeleton.bend(`forearm_${side}`, -elbowRad)
    }
    skeleton.bend("back", leanRad)
  }

  /** To the side, then back or down. */
  private static looking(sideRad: number, upRad: number): Quaternion {
    return FigureWalk.TURN.setFromEuler(new Euler(upRad, sideRad, 0, "YXZ"))
  }

  private static about(angleRad: number): Quaternion {
    return FigureWalk.TURN.setFromAxisAngle(FigureWalk.Y, angleRad)
  }
}
