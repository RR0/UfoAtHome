import { Vector3 } from "three"
import type { Object3D } from "three"

/**
 * The witness's own body, seen by themself: the figure whose head the eye is in. Its head is not drawn, which would be seen from the inside; what is
 * under it is, so that a driver sees their own hands on the wheel. Nothing in a recording says which figure it is: an eye inside somebody's head is
 * theirs.
 */
export class OwnFigure {
  /** How far the eye is from the joint the head turns on, at most, across and ahead, then above it, metres. */
  private static readonly ASIDE_M = 0.15
  private static readonly ABOVE_M = 0.3
  /** What the joints above the collar are shrunk to: a figure's skin closes there on a point. */
  private static readonly GONE = 1e-4

  /** Takes the head off the figure drawn under `group` if `eye`, in the scene, is in it, and puts it back otherwise. */
  static behead(group: Object3D, eye: Vector3 | undefined): boolean {
    const head = group.getObjectByName("head")
    if (!head) return false
    let own = false
    if (eye) {
      head.updateWorldMatrix(true, false)
      const at = new Vector3().setFromMatrixPosition(head.matrixWorld)
      const above = eye.y - at.y
      own = Math.hypot(eye.x - at.x, eye.z - at.z) < OwnFigure.ASIDE_M && above > -0.05 && above < OwnFigure.ABOVE_M
    }
    if (own !== !!group.userData.headless) {
      (group.getObjectByName("neck02") ?? head).scale.setScalar(own ? OwnFigure.GONE : 1)
      group.userData.headless = own
    }
    return own
  }
}
