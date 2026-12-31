import { Mesh, Quaternion, Vector3 } from "three"
import type { Object3D } from "three"
import { type DecorObject, resolveDecorPlacementAt } from "../engine/model/Decor.js"
import { Gait } from "../engine/place/Gait.js"

/** How a figure walks at an instant. */
export interface WalkState {
  /** Strides (two steps) gone since its track began; the fraction is where it is in the one it is making. Negative strides are made backwards. */
  strides: number
  /** Metres of the stride it is making. */
  strideM: number
  /** How much of a walk it is: 0 standing, 1 walking, between as it starts and stops. */
  share: number
  /** Where its hips point from where its track has it face, degrees to the right: people walk the way they go, and look elsewhere. */
  turnDeg: number
}

/** A stretch of a figure's track, as a walk. */
interface Stretch { from: number, to: number, strideM: number, strides: number, before: number, courseDeg: number, moves: boolean }

/**
 * Walks a standing figure whose model has the joints of a body (scripts/people/build_walkers.py) along its track, and sits it down in a vehicle.
 *
 * Its legs go by how far it has gone, not by the clock, so that any instant can be shown by itself, and a foot on the ground stays where it is:
 * the ankle's path is drawn first, still under a body that moves on, and the thigh and the shin are set to reach it. The length of a step at a
 * pace is the walking witness's own (see Gait.stepLengthM). ASSUMED: the rest of the movement, an ordinary walk's.
 */
export class FigureWalk {
  /** The slowest that is a walk, metres per second: a track that drifts less is somebody standing. */
  private static readonly SLOWEST_M_PER_S = 0.15
  /** The longest stride, metres: past it a real person would run, which these joints do not do. */
  private static readonly LONGEST_STRIDE_M = 1.7
  /** The share of a stride a foot is on the ground (an ordinary walk's, 60 %). */
  private static readonly ON_GROUND = 0.6
  /** The share of that time after which the heel leaves the ground. */
  private static readonly HEEL_OFF = 0.65
  /** What the ankle rises by as the heel leaves the ground, and by more as the foot is carried forward, metres. */
  private static readonly HEEL_RISE_M = 0.08
  private static readonly CARRIED_RISE_M = 0.05
  private static readonly TOE_DOWN_RAD = 0.6
  private static readonly TOE_UP_RAD = 0.25
  private static readonly ARM_SWING_RAD = 0.4
  private static readonly ELBOW_RAD = 0.25
  /** Of the length of a leg, the most it is stretched. */
  private static readonly REACH = 0.995
  /** Milliseconds a walk takes to start, stop or change direction. */
  private static readonly CHANGE_MS = 500
  private static readonly SAMPLES = 9
  /** Degrees from the way they face past which people go backwards rather than turn round. */
  private static readonly BACKWARDS_DEG = 115
  private static readonly HEAD_TURN_DEG = 85
  /** Milliseconds from standing by a seat to sitting on it. ASSUMED. */
  static readonly SITTING_MS = 900
  /** The joints of someone seated in a car, radians about the left-right axis: build_seated.py's own posture (CAR), hands ahead. */
  private static readonly SEATED: Record<string, number> = {
    thigh_L: -1.815, thigh_R: -1.815, shin_L: 0.977, shin_R: 0.977, spine05: -0.349, neck01: 0.349, arm_L: -0.7, arm_R: -0.7, forearm_L: -0.6, forearm_R: -0.6
  }
  private static readonly DEG = Math.PI / 180
  private static readonly walks = new WeakMap<object, Stretch[]>()

  /** Whether the figure of `group` has the joints of a walk. */
  private static pelvisOf(group: Object3D): Object3D | undefined {
    const known = group.userData.pelvis as Object3D | undefined
    if (known?.parent) return known
    const pelvis = group.getObjectByName("pelvis")
    if (!pelvis) return undefined
    group.userData.pelvis = pelvis
    pelvis.userData.rest ??= pelvis.position.clone()
    // Its hips leave the place it is measured at, to a seat: what is culled by that place would vanish on the way.
    group.traverse(child => { if (child instanceof Mesh) child.frustumCulled = false })
    return pelvis
  }

  /** The stretches of a figure's track, worked out once. */
  private static stretchesOf(object: DecorObject): Stretch[] {
    const track = object.track ?? []
    const known = FigureWalk.walks.get(track)
    if (known) return known
    const stretches: Stretch[] = []
    let before = 0
    for (let i = 0; i + 1 < track.length; i++) {
      const [a, b] = [track[i], track[i + 1]]
      const [eastM, northM] = [b.eastM - a.eastM, b.northM - a.northM]
      const metres = Math.hypot(eastM, northM)
      const speed = b.t > a.t ? metres * 1000 / (b.t - a.t) : 0
      const moves = speed >= FigureWalk.SLOWEST_M_PER_S
      const courseDeg = Math.atan2(eastM, northM) / FigureWalk.DEG
      const strideM = moves ? Math.min(FigureWalk.LONGEST_STRIDE_M, 2 * Gait.stepLengthM(speed)) : 0
      const facing = resolveDecorPlacementAt(object, (a.t + b.t) / 2).headingDeg ?? courseDeg
      const strides = moves ? metres / strideM * (FigureWalk.isBackwards(courseDeg - facing) ? -1 : 1) : 0
      stretches.push({ from: a.t, to: b.t, strideM, strides, before, courseDeg, moves })
      before += strides
    }
    if (object.track) FigureWalk.walks.set(track, stretches)
    return stretches
  }

  /** How the figure walks at `t`, by its track. */
  static stateAt(object: DecorObject, t: number): WalkState {
    const stretches = FigureWalk.stretchesOf(object)
    const at = stretches.find(stretch => t >= stretch.from && t < stretch.to)
    const last = stretches[stretches.length - 1]
    const strides = at ? at.before + at.strides * (t - at.from) / (at.to - at.from) : last && t >= last.to ? last.before + last.strides : 0
    let [share, turnDeg, strideM] = [0, 0, 0]
    for (let i = 0; i < FigureWalk.SAMPLES; i++) {
      const s = t + FigureWalk.CHANGE_MS * (i / (FigureWalk.SAMPLES - 1) - 0.5)
      const stretch = stretches.find(({ from, to }) => s >= from && s < to)
      if (!stretch?.moves) continue
      const off = FigureWalk.signed(stretch.courseDeg - (resolveDecorPlacementAt(object, s).headingDeg ?? stretch.courseDeg))
      share += 1 / FigureWalk.SAMPLES
      strideM += stretch.strideM
      turnDeg += (stretch.strides < 0 ? FigureWalk.signed(off + 180) : off) / FigureWalk.SAMPLES
    }
    return { strides, strideM: share > 0 ? strideM / (share * FigureWalk.SAMPLES) : 0, share, turnDeg }
  }

  /** Where an ankle is at `stride` (0 to 1, from its heel's strike): metres ahead of where it stands at rest, metres over it, and the foot's pitch. */
  static ankleAt(stride: number, strideM: number): { aheadM: number, upM: number, toeDownRad: number } {
    const ground = FigureWalk.ON_GROUND
    const half = ground * strideM / 2
    if (stride < ground) {
      const on = stride / ground
      const off = Math.max(0, (on - FigureWalk.HEEL_OFF) / (1 - FigureWalk.HEEL_OFF))
      const strike = Math.max(0, 1 - on / 0.15)
      return {
        aheadM: half - stride * strideM, upM: FigureWalk.HEEL_RISE_M * off * off,
        toeDownRad: FigureWalk.TOE_DOWN_RAD * off * off - FigureWalk.TOE_UP_RAD * strike
      }
    }
    const carried = (stride - ground) / (1 - ground)
    const ease = carried * carried * (3 - 2 * carried)
    return {
      aheadM: -half + 2 * half * ease, upM: FigureWalk.HEEL_RISE_M * (1 - ease) + FigureWalk.CARRIED_RISE_M * Math.sin(Math.PI * carried),
      toeDownRad: FigureWalk.TOE_DOWN_RAD * (1 - ease) - FigureWalk.TOE_UP_RAD * ease
    }
  }

  /** Has the figure of `group` walk, or stand, as its track says at `t`. A model without the joints is left as it is. */
  static apply(group: Object3D, object: DecorObject, t: number): void {
    const pelvis = FigureWalk.pelvisOf(group)
    if (!pelvis?.parent) return
    const joint = (name: string) => group.getObjectByName(name)
    const walk = FigureWalk.stateAt(object, t)
    for (const name of Object.keys(FigureWalk.SEATED)) joint(name)?.rotation.set(0, 0, 0)
    pelvis.position.copy(pelvis.userData.rest as Vector3)
    pelvis.rotation.set(0, -walk.turnDeg * FigureWalk.DEG, 0)
    // The face stays where they look while the hips go the way they go.
    const head = joint("head")
    if (head) {
      const looked = object.track?.some(key => key.gazeAzimuthDeg !== undefined) ? head.rotation.y : 0
      const most = FigureWalk.HEAD_TURN_DEG * FigureWalk.DEG
      head.rotation.y = Math.max(-most, Math.min(most, looked + walk.turnDeg * FigureWalk.DEG))
    }
    const perMetre = 1 / (pelvis.parent.getWorldScale(new Vector3()).y || 1)
    const legs = (["L", "R"] as const).map((side, i) => {
      const [thigh, shin, foot] = [joint(`thigh_${side}`), joint(`shin_${side}`), joint(`foot_${side}`)]
      const stride = walk.strides + i / 2
      const ankle = FigureWalk.ankleAt(stride - Math.floor(stride), walk.strideM * perMetre)
      return thigh && shin && foot ? { side, thigh, shin, foot, ankle, stride } : undefined
    }).filter(leg => leg !== undefined)
    if (walk.share === 0) return
    // The hips come down as far as the longer reach asks, then each leg is set to its ankle.
    let drop = 0
    const reaches = legs.map(leg => {
      const [a, b] = [leg.shin.position, leg.foot.position]
      const [thighM, shinM] = [Math.hypot(a.y, a.z), Math.hypot(b.y, b.z)]
      const aheadM = a.z + b.z + leg.ankle.aheadM * walk.share
      const upM = a.y + b.y + leg.ankle.upM * perMetre * walk.share
      const most = (thighM + shinM) * FigureWalk.REACH
      drop = Math.max(drop, -upM - Math.sqrt(Math.max(0, most * most - aheadM * aheadM)))
      return { leg, thighM, shinM, aheadM, upM }
    })
    pelvis.position.y -= drop
    for (const { leg, thighM, shinM, aheadM, upM } of reaches) {
      const downM = -(upM + drop)
      const reach = Math.min((thighM + shinM) * 0.9999, Math.hypot(aheadM, downM))
      const bend = Math.acos(Math.max(-1, Math.min(1, (thighM * thighM + reach * reach - shinM * shinM) / (2 * thighM * reach))))
      const thighAt = Math.atan2(aheadM, downM) + bend
      const shinAt = Math.atan2(aheadM - thighM * Math.sin(thighAt), downM - thighM * Math.cos(thighAt))
      // About the left-right axis a leg goes forward by a negative turn.
      const thigh = Math.atan2(leg.shin.position.z, -leg.shin.position.y) - thighAt
      const shin = Math.atan2(leg.foot.position.z, -leg.foot.position.y) - shinAt
      leg.thigh.rotation.x = thigh
      leg.shin.rotation.x = shin - thigh
      leg.foot.rotation.x = leg.ankle.toeDownRad * walk.share - shin
      const swing = Math.cos(2 * Math.PI * leg.stride) * Math.min(1, walk.strideM / 1.4) * walk.share
      const arm = joint(`arm_${leg.side}`), forearm = joint(`forearm_${leg.side}`)
      if (arm) arm.rotation.x = FigureWalk.ARM_SWING_RAD * swing
      if (forearm) forearm.rotation.x = -FigureWalk.ELBOW_RAD * walk.share
    }
  }

  /**
   * How much of the way to its seat somebody is at `t`, 0 on their feet to 1 seated, in the moment before they are inside and after they no
   * longer are (see DecorObject.insideKeyframes).
   */
  static seatedShareAt(object: DecorObject, t: number): number {
    const keyframes = object.insideKeyframes ?? []
    let share = 0
    for (let i = 1; i < keyframes.length; i++) {
      if (keyframes[i].inside === keyframes[i - 1].inside) continue
      const left = keyframes[i].inside ? keyframes[i].t - t : t - keyframes[i].t
      if (left >= 0 && left < FigureWalk.SITTING_MS) share = Math.max(share, 1 - left / FigureWalk.SITTING_MS)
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
    const pelvis = FigureWalk.pelvisOf(group)
    const hips = seat.getObjectByName("hips")
    if (!pelvis?.parent || !hips) return
    pelvis.parent.updateWorldMatrix(true, false)
    hips.updateWorldMatrix(true, false)
    pelvis.position.lerp(pelvis.parent.worldToLocal(hips.getWorldPosition(new Vector3())), share)
    const turned = pelvis.parent.getWorldQuaternion(new Quaternion()).invert().multiply(hips.getWorldQuaternion(new Quaternion()))
    pelvis.quaternion.slerp(turned, share)
    for (const [name, angle] of Object.entries(FigureWalk.SEATED)) {
      const joint = group.getObjectByName(name)
      if (joint) joint.rotation.x += (angle - joint.rotation.x) * share
    }
    const head = group.getObjectByName("head")
    if (head) head.rotation.y *= 1 - share
  }

  private static isBackwards(offDeg: number): boolean {
    return Math.abs(FigureWalk.signed(offDeg)) > FigureWalk.BACKWARDS_DEG
  }

  private static signed(deg: number): number {
    return (((deg % 360) + 540) % 360) - 180
  }
}
