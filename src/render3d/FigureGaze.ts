import { Euler, Quaternion, Vector3 } from "three"
import type { Object3D } from "three"

/** Where a figure looks, and how it is turned on its seat: compass azimuths and degrees over the horizon. */
export interface FigureLook {
  azimuthDeg: number
  upDeg: number
  /** Where the hips point, when they have turned on the seat (see DecorPlacementKeyframe.bodyAzimuthDeg). Absent: the way the chair does. */
  bodyAzimuthDeg?: number
}

/**
 * Turns a figure's body by where it looks: the joint `head` of a standing one (scripts/people/split_head.py), and the bones of MakeHuman's rig
 * for one on a chair (scripts/people/build_seated.py), whose chair is no part of the skeleton and stays put.
 *
 * On a chair the face points where the figure looks: several who follow one thing are seen to look at one thing, which they are not when each
 * leans back a little short of it, on his own side. The turn is made once, from the hips to the face, and shared between the joints as
 * fractions of that one turn about its one axis, most of it in the head, so that they add up to it exactly.
 */
export class FigureGaze {
  /** How far a standing figure's head turns, either way from where its body points, degrees: its neck has one joint for all of it. */
  static readonly HEAD_TURN_DEG = 85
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
      head.rotation.y = -Math.max(-FigureGaze.HEAD_TURN_DEG, Math.min(FigureGaze.HEAD_TURN_DEG, side)) * FigureGaze.DEG
      return
    }
    const body = look.bodyAzimuthDeg ?? headingDeg
    hips.rotation.y = -FigureGaze.between(headingDeg, body) * FigureGaze.DEG
    const turn = FigureGaze.turnTo(FigureGaze.between(body, look.azimuthDeg), look.upDeg)
    for (const part of ["back", "neck", "head"] as const) {
      const joints = FigureGaze.JOINTS[part].map(name => group.getObjectByName(name)).filter(joint => joint !== undefined)
      for (const joint of joints) joint.quaternion.identity().slerp(turn, FigureGaze.SHARES[part] / joints.length)
    }
  }

  /** Degrees from one compass azimuth to another, the short way, to the right positive. */
  private static between(fromDeg: number, toDeg: number): number {
    return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180
  }
}
