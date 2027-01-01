import { resolveObserverPoseAt, type Sighting } from "../model/Sighting.js"

/** What a witness looks at: compass azimuth, and degrees over the horizon of its middle and of its top. */
export interface Look {
  azimuthDeg: number
  elevationDeg: number
  topDeg: number
}

/**
 * Where the eyes of a witness are. Their pose says which way the view they had was framed, and somebody does not keep looking at the middle of it:
 * of a phenomenon that is in it, they look at the phenomenon.
 */
export class WitnessLook {
  /** Degrees across of what is seen of a pose that says none. */
  private static readonly VIEW_DEG = 60
  /** How high a view is for its width, a screen's. */
  private static readonly VIEW_SHAPE = 9 / 16

  /** Where the witness of `sighting` looks at `t`, on their own clock. Undefined when their account says nothing of it. */
  static at(sighting: Sighting, t: number): Look | undefined {
    const pose = resolveObserverPoseAt(sighting, t)
    if (pose?.headingDeg === undefined) return undefined
    const seen = WitnessLook.seenAt(sighting, t, pose.headingDeg, pose.pitchDeg ?? 0, (pose.fovDeg ?? WitnessLook.VIEW_DEG) / 2)
    return seen ?? { azimuthDeg: pose.headingDeg, elevationDeg: pose.pitchDeg ?? 0, topDeg: pose.pitchDeg ?? 0 }
  }

  /** The largest phenomenon of the account in a view `reachDeg` wide either side of its middle. */
  private static seenAt(sighting: Sighting, t: number, azimuthDeg: number, pitchDeg: number, reachDeg: number): Look | undefined {
    const timeline = sighting.timeline
    let [seen, largest]: [Look | undefined, number] = [undefined, 0]
    for (const id of timeline.sourceIds) {
      const shape = timeline.getInterpolatedShapeAt(t, id)
      const heightDeg = shape?.angular?.heightDeg
      if (!shape?.aim || !heightDeg || shape.brightness === 0 || shape.transparency === 1) continue
      const { azimuthDeg: at, altitudeDeg: up } = shape.aim
      const aside = Math.abs((((at - azimuthDeg) % 360) + 540) % 360 - 180) * Math.cos(up * Math.PI / 180)
      // In it in part is enough: one does not look away from what goes over the top of the view.
      const size = heightDeg * (shape.angular?.widthDeg ?? heightDeg)
      if (aside > reachDeg || Math.abs(up - pitchDeg) - heightDeg / 2 > reachDeg * WitnessLook.VIEW_SHAPE || size <= largest) continue
      seen = { azimuthDeg: at, elevationDeg: up, topDeg: up + heightDeg / 2 }
      largest = size
    }
    return seen
  }
}
