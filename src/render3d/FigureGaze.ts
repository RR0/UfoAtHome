import { Euler, Quaternion, Vector3 } from "three"
import type { Object3D } from "three"

/** Where a figure looks, and how it is turned on its seat: compass azimuths and degrees over the horizon. */
export interface FigureLook {
  azimuthDeg: number
  upDeg: number
  /** Where the hips point, when they have turned on the seat (see DecorPlacementKeyframe.bodyAzimuthDeg). Absent: the way the chair does. */
  bodyAzimuthDeg?: number
  /** How far the back bends forward from the seat, degrees (see RoofDodge), the hands staying where they are. */
  leanDeg?: number
}

/**
 * Turns a figure's body by where it looks: the head of a standing one, and its neck when it has one, to the side and up; and the bones of MakeHuman's rig
 * for one on a chair (scripts/people/build_seated.py), whose chair is no part of the skeleton and stays put.
 *
 * On a chair the face points where the figure looks: several who follow one thing are seen to look at one thing, which they are not when each
 * leans back a little short of it, on his own side. The turn is made once, from the hips to the face, and shared between the joints as
 * fractions of that one turn about its one axis, most of it in the head, so that they add up to it exactly.
 */
export class FigureGaze {
  /** How far a standing figure's head turns, either way from where its body points, degrees: its neck has one joint for all of it. */
  static readonly HEAD_TURN_DEG = 85
  /** How far it goes back and down, degrees: past it, the eyes do the rest. */
  private static readonly HEAD_UP_DEG = 55
  private static readonly HEAD_DOWN_DEG = 45
  /** What the neck of a standing figure takes of that, when it has one. ASSUMED. */
  private static readonly NECK_SHARE = 0.4
  /** The farthest the face goes from where the hips point, degrees: past it, the eyes do the rest. */
  static readonly SEATED_REACH_DEG = 90
  /** What each part takes of the turn. ASSUMED: the head first of all, the neck and the back coming along. */
  static readonly SHARES = { back: 0.2, neck: 0.25, head: 0.55 }
  /** Degrees over the horizon from which the head leans back towards what it looks at rather than turning to it, and where it only leans:
   * overhead, an azimuth means nothing, and turning by it would spin the head as something passes the zenith. */
  private static readonly LEAN_FROM_DEG = 50
  private static readonly LEAN_ONLY_DEG = 80
  private static readonly DEG = Math.PI / 180
  /** The joints of each part, from the seat up. */
  private static readonly JOINTS = { back: ["spine04", "spine03", "spine02", "spine01"], neck: ["neck01", "neck02", "neck03"], head: ["head"] }
  /** The joint the back bends forward at. */
  private static readonly BASE = "spine05"
  /** The models face +Z. */
  private static readonly FORWARD = new Vector3(0, 0, 1)

  /** The turn, from the hips' own axes, that brings the face to `sideDeg` on the right and `upDeg` over the horizon, as far as a body goes. */
  static turnTo(sideDeg: number, upDeg: number): Quaternion {
    const side = -sideDeg * FigureGaze.DEG
    const up = upDeg * FigureGaze.DEG
    const aim = new Vector3(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up))
    const turned = new Quaternion().setFromEuler(new Euler(-up, side, 0, "YXZ"))
    const leaned = new Quaternion().setFromUnitVectors(FigureGaze.FORWARD, aim)
    const f = Math.max(0, Math.min(1, (upDeg - FigureGaze.LEAN_FROM_DEG) / (FigureGaze.LEAN_ONLY_DEG - FigureGaze.LEAN_FROM_DEG)))
    const turn = turned.slerp(leaned, f * f * (3 - 2 * f))
    // Between the two the face strays a little from the aim: brought back.
    turn.premultiply(new Quaternion().setFromUnitVectors(FigureGaze.FORWARD.clone().applyQuaternion(turn), aim))
    if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w)
    const angleDeg = 2 * Math.acos(Math.min(1, turn.w)) / FigureGaze.DEG
    return angleDeg > FigureGaze.SEATED_REACH_DEG ? new Quaternion().slerp(turn, FigureGaze.SEATED_REACH_DEG / angleDeg) : turn
  }

  /** Has the figure of `group`, whose own heading is `headingDeg`, look as `look` says. */
  static apply(group: Object3D, headingDeg: number, look: FigureLook): void {
    const head = group.getObjectByName("head")
    if (!head) return
    const hips = group.getObjectByName("hips")
    if (!hips) {
      const side = FigureGaze.between(headingDeg, look.azimuthDeg)
      const turn = -Math.max(-FigureGaze.HEAD_TURN_DEG, Math.min(FigureGaze.HEAD_TURN_DEG, side)) * FigureGaze.DEG
      const up = -Math.max(-FigureGaze.HEAD_DOWN_DEG, Math.min(FigureGaze.HEAD_UP_DEG, look.upDeg)) * FigureGaze.DEG
      const neck = FigureGaze.JOINTS.neck.map(name => group.getObjectByName(name)).filter(joint => joint !== undefined)
      for (const joint of neck) joint.rotation.set(up * FigureGaze.NECK_SHARE / neck.length, 0, 0)
      // To the side first, then back: whoever looks up over their shoulder does not tip their head towards it.
      head.rotation.set(neck.length ? up * (1 - FigureGaze.NECK_SHARE) : up, turn, 0, "YXZ")
      return
    }
    const body = look.bodyAzimuthDeg ?? headingDeg
    hips.rotation.y = -FigureGaze.between(headingDeg, body) * FigureGaze.DEG
    const turn = FigureGaze.turnTo(FigureGaze.between(body, look.azimuthDeg), look.upDeg)
    const base = group.getObjectByName(FigureGaze.BASE)
    if (base) {
      base.rotation.set((look.leanDeg ?? 0) * FigureGaze.DEG, 0, 0)
      turn.premultiply(base.quaternion.clone().invert())
    }
    for (const part of ["back", "neck", "head"] as const) {
      const joints = FigureGaze.JOINTS[part].map(name => group.getObjectByName(name)).filter(joint => joint !== undefined)
      for (const joint of joints) joint.quaternion.identity().slerp(turn, FigureGaze.SHARES[part] / joints.length)
    }
    for (const side of ["L", "R"]) FigureGaze.holdHand(group, hips, side)
  }

  /** Keeps a hand where it is at rest, on the wheel or on the lap, while the back moves: the elbow bends for it. For a figure whose arms have joints. */
  private static holdHand(group: Object3D, hips: Object3D, side: string): void {
    const [arm, forearm, hand] = ["arm", "forearm", "hand"].map(name => group.getObjectByName(`${name}_${side}`))
    if (!arm || !forearm || !hand) return
    // In the axes of the hips, as it was modelled and as the back has it now. The joints are all upright at rest.
    const rest = new Vector3()
    const shoulder = arm.position.clone()
    const held = new Quaternion()
    for (let above = arm.parent; above && above !== hips; above = above.parent) {
      rest.add(above.position)
      shoulder.applyQuaternion(above.quaternion).add(above.position)
      held.premultiply(above.quaternion)
    }
    rest.add(arm.position)
    const elbowAtRest = rest.clone().add(forearm.position)
    const wrist = elbowAtRest.clone().add(hand.position)
    const [upper, lower] = [forearm.position.length(), hand.position.length()]
    const way = wrist.clone().sub(shoulder)
    const reach = Math.max(Math.abs(upper - lower) * 1.001, Math.min((upper + lower) * 0.999, way.length()))
    way.normalize()
    const along = (upper * upper - lower * lower + reach * reach) / (2 * reach)
    const out = elbowAtRest.sub(shoulder)
    out.addScaledVector(way, -out.dot(way)).normalize()
    const elbow = way.clone().multiplyScalar(along).addScaledVector(out, Math.sqrt(Math.max(0, upper * upper - along * along)))
    const armTurn = new Quaternion().setFromUnitVectors(forearm.position.clone().normalize(), elbow.clone().normalize())
    const forearmTurn = new Quaternion().setFromUnitVectors(hand.position.clone().normalize(), way.multiplyScalar(reach).sub(elbow).normalize())
    arm.quaternion.copy(held.invert()).multiply(armTurn)
    forearm.quaternion.copy(armTurn.invert()).multiply(forearmTurn)
    hand.quaternion.copy(forearmTurn.invert())
  }

  /** Degrees from one compass azimuth to another, the short way, to the right positive. */
  private static between(fromDeg: number, toDeg: number): number {
    return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180
  }
}
