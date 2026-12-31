import { Quaternion, SkinnedMesh, Vector3 } from "three"
import type { Object3D } from "three"

/** A joint of a body, as the scene moves it. */
export type JointName = "pelvis" | "back" | "head" | `${"thigh" | "shin" | "foot" | "arm" | "forearm"}_${"L" | "R"}`

interface Joint {
  node: Object3D
  /** At rest, in the figure's own axes: how it is turned and what holds it, and where it is. */
  turned: Quaternion
  holderInverse: Quaternion
  at: Vector3
  /** How it was, in its holder's axes, when it was last taken over from its model or a movement of the model's own (see rest). */
  left: Quaternion
}

/**
 * The joints of a figure, whatever its model calls them and however its bones are turned: told apart by the names the usual skeletons give
 * them, and each turned about the FIGURE's own axes (X to its left, Y up, Z ahead of it), which no two skeletons agree on for their bones.
 */
export class FigureSkeleton {
  private static readonly X = new Vector3(1, 0, 0)
  private static readonly Y = new Vector3(0, 1, 0)
  /** The names of each joint: this project's own, MakeHuman's, then those of the skeletons of games and motion capture. The side goes before or after. */
  private static readonly NAMES: Record<string, readonly string[]> = {
    pelvis: ["pelvis", "hips", "root"], back: ["spine05", "spine", "spine01"], head: ["head"],
    thigh: ["thigh", "upperleg01", "upperleg", "upleg"], shin: ["shin", "lowerleg01", "lowerleg", "calf", "leg"], foot: ["foot"],
    arm: ["arm", "upperarm01", "upperarm"], forearm: ["forearm", "lowerarm01", "lowerarm"]
  }
  private static readonly known = new WeakMap<Object3D, FigureSkeleton>()

  private readonly joints = new Map<JointName, Joint>()
  private readonly leftAt = new Vector3()
  private posed = false

  /** @param ahead What turns the model so that it faces +Z. */
  private constructor(readonly figure: Object3D, private readonly ahead: Quaternion) {}

  /**
   * Finds the joints of `model`, a model as it was loaded and not posed yet, which is drawn under `root`: a hip, and two legs of a thigh, a
   * shin and a foot. `headingOffsetDeg` says where it faces (see DecorModelRef.headingOffsetDeg): 180, the usual one of people, is +Z. A model without them has no skeleton, and is moved as one piece.
   */
  static read(root: Object3D, model: Object3D, headingOffsetDeg = 180): FigureSkeleton | undefined {
    const skeleton = FigureSkeleton.find(model, headingOffsetDeg)
    if (skeleton) FigureSkeleton.known.set(root, skeleton)
    else FigureSkeleton.known.delete(root)
    return skeleton
  }

  /** The skeleton read for what is drawn under `root`, if it has one. */
  static of(root: Object3D): FigureSkeleton | undefined {
    return FigureSkeleton.known.get(root)
  }

  private static find(figure: Object3D, headingOffsetDeg: number): FigureSkeleton | undefined {
    const named = new Map<string, Object3D>()
    figure.traverse(node => {
      if (node instanceof SkinnedMesh) return
      const name = FigureSkeleton.plain(node.name)
      if (name && !named.has(name)) named.set(name, node)
    })
    const find = (part: string, side?: "L" | "R"): Object3D | undefined => {
      for (const name of FigureSkeleton.NAMES[part]) {
        const sides = side === "L" ? ["l", "left"] : ["r", "right"]
        const found = side ? sides.flatMap(s => [named.get(name + s), named.get(s + name)]).find(node => node) : named.get(name)
        if (found) return found
      }
      return undefined
    }
    const pelvis = find("pelvis")
    if (!pelvis || pelvis === figure) return undefined
    const nodes = new Map<JointName, Object3D | undefined>([["pelvis", pelvis], ["back", find("back")], ["head", find("head")]])
    for (const side of ["L", "R"] as const)
      for (const part of ["thigh", "shin", "foot", "arm", "forearm"] as const) nodes.set(`${part}_${side}`, find(part, side))
    if ((["thigh_L", "shin_L", "foot_L", "thigh_R", "shin_R", "foot_R"] as const).some(name => !nodes.get(name))) return undefined
    const skeleton = new FigureSkeleton(figure, new Quaternion().setFromAxisAngle(FigureSkeleton.Y, (180 - headingOffsetDeg) * Math.PI / 180))
    for (const [name, node] of nodes) if (node) skeleton.joints.set(name, FigureSkeleton.jointOf(node, figure, skeleton.ahead))
    // Its hips leave the place it is measured at, to a seat or a step: what is culled by that place would vanish on the way.
    figure.traverse(node => { if (node instanceof SkinnedMesh) node.frustumCulled = false })
    return skeleton
  }

  private static jointOf(node: Object3D, figure: Object3D, ahead: Quaternion): Joint {
    // Up to the figure, in its axes: neither how it stands in the scene nor how it is stretched to its size changes these.
    const holder = new Quaternion()
    const at = node.position.clone()
    for (let above = node.parent; above && above !== figure; above = above.parent) {
      holder.premultiply(above.quaternion)
      at.multiply(above.scale).applyQuaternion(above.quaternion).add(above.position)
    }
    holder.premultiply(ahead)
    at.applyQuaternion(ahead)
    return { node, at, left: node.quaternion.clone(), turned: holder.clone().multiply(node.quaternion), holderInverse: holder.invert() }
  }

  /** "mixamorig:LeftUpLeg", "upperleg01.L" and "thigh_L" as they are looked for: "leftupleg", "upperleg01l", "thighl". */
  private static plain(name: string): string {
    return name.replace(/^mixamorig\d*:?|^bip0*1/i, "").replace(/[^a-z0-9]/gi, "").toLowerCase()
  }

  /** Where a joint is at rest, in the figure's own axes and its model's units. */
  at(name: JointName): Vector3 {
    return this.joints.get(name)!.at
  }

  node(name: JointName): Object3D | undefined {
    return this.joints.get(name)?.node
  }

  /** Brings a joint `share` of the way from how it is to `turn` (see turn). */
  toward(name: JointName, turn: Quaternion, share: number): void {
    const joint = this.joints.get(name)
    if (!joint) return
    this.take()
    const now = joint.node.quaternion.clone()
    this.turn(name, turn)
    joint.node.quaternion.copy(now.slerp(joint.node.quaternion, share))
  }

  /** How a joint is turned at rest, in the figure's own axes. */
  turnedAtRest(name: JointName): Quaternion {
    return this.joints.get(name)!.turned
  }

  /** Turns a joint, and all it holds, by `turn` about the figure's own axes, from how it is at rest. */
  turn(name: JointName, turn: Quaternion): void {
    const joint = this.joints.get(name)
    if (!joint) return
    this.take()
    joint.node.quaternion.copy(joint.holderInverse).multiply(turn).multiply(joint.turned)
  }

  /** Bends a joint about the left-right axis, radians: what it holds goes back by a positive turn. */
  bend(name: JointName, angleRad: number): void {
    this.turn(name, FigureSkeleton.BEND.setFromAxisAngle(FigureSkeleton.X, angleRad))
  }

  /** Moves the hips from where they are at rest, in the figure's own axes and its model's units. */
  shift(by: Vector3): void {
    this.take()
    const { node, at } = this.joints.get("pelvis")!
    let above = node.parent
    const holders: Object3D[] = []
    while (above && above !== this.figure) {
      holders.unshift(above)
      above = above.parent
    }
    const point = at.clone().add(by).applyQuaternion(this.ahead.clone().invert())
    for (const holder of holders) point.sub(holder.position).applyQuaternion(holder.quaternion.clone().invert()).divide(holder.scale)
    node.position.copy(point)
  }

  /** Keeps how every joint is before the first of them is moved. */
  private take(): void {
    if (this.posed) return
    for (const joint of this.joints.values()) joint.left.copy(joint.node.quaternion)
    this.leftAt.copy(this.joints.get("pelvis")!.node.position)
    this.posed = true
  }

  /**
   * Puts back every joint this has moved as it found it: as its model has it, or where a movement of the model's own had put it, which three.js
   * does not write again while it is unchanged. Nothing to do for a figure that never went anywhere.
   */
  rest(): void {
    if (!this.posed) return
    for (const joint of this.joints.values()) joint.node.quaternion.copy(joint.left)
    this.joints.get("pelvis")!.node.position.copy(this.leftAt)
    this.posed = false
  }

  private static readonly BEND = new Quaternion()
}
