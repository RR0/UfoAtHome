import { Box3, Group, Matrix4, Mesh, Object3D, type Raycaster, Vector3 } from "three"

/** A fitted tree without moving parts. Walking translates every part by the same
 * amount. Keep its exact world bounds for the rays to lights and phenomena. */
export class TreeGroup extends Group {
  private parts?: { node: Object3D, offset: Vector3 }[]
  private readonly basis = new Matrix4()
  private readonly bounds = new Box3()
  private readonly world = new Box3()
  private readonly delta = new Vector3()

  /** Called after fitting or replacing the model, including its shadow trunk. */
  fitted(): void {
    this.parts = undefined
    if (this.children.length !== 1) return
    const parts: NonNullable<TreeGroup["parts"]> = []
    let rigid = true
    this.traverse(node => {
      if (node === this) return
      if (node instanceof Mesh) {
        if (Object.getPrototypeOf(node) !== Mesh.prototype || node.morphTargetInfluences || node.raycast !== Mesh.prototype.raycast) rigid = false
      } else if (Object.getPrototypeOf(node) !== Group.prototype && Object.getPrototypeOf(node) !== Object3D.prototype) rigid = false
      parts.push({ node, offset: new Vector3() })
    })
    if (!rigid) return
    this.parts = parts
    this.refit()
  }

  private refit(): void {
    super.updateMatrixWorld(true)
    this.basis.copy(this.matrixWorld)
    this.delta.set(0, 0, 0)
    this.world.setFromObject(this)
    this.bounds.copy(this.world)
    for (const { node, offset } of this.parts!) offset.setFromMatrixPosition(node.matrixWorld)
  }

  override updateMatrixWorld(force?: boolean): void {
    if (!this.parts) return super.updateMatrixWorld(force)
    this.updateWorldMatrix(false, false)
    const m = this.matrixWorld.elements, b = this.basis.elements
    for (let i = 0; i < 12; i++) if (m[i] !== b[i]) return this.refit()
    // Always translate from the fitted pose so repeated seeks cannot accumulate drift.
    const x = m[12] - b[12], y = m[13] - b[13], z = m[14] - b[14]
    if (x === this.delta.x && y === this.delta.y && z === this.delta.z) return
    const delta = this.delta.set(x, y, z)
    this.world.copy(this.bounds).translate(delta)
    for (const { node, offset } of this.parts) {
      const e = node.matrixWorld.elements
      e[12] = offset.x + delta.x
      e[13] = offset.y + delta.y
      e[14] = offset.z + delta.z
    }
  }

  override updateWorldMatrix(parents?: boolean, children?: boolean, force?: boolean): boolean {
    if (!children || !this.parts) return super.updateWorldMatrix(parents, children, force)
    if (parents) this.parent?.updateWorldMatrix(true, false)
    this.updateMatrixWorld(force)
    return true
  }

  /** A false return stops Three's recursive raycast before it visits the model. */
  override raycast(caster: Raycaster): boolean {
    return !this.parts || caster.ray.intersectsBox(this.world)
  }

  static occluder(object: Object3D): { object: Object3D, box: Box3 } {
    if (object instanceof TreeGroup && object.parts) {
      object.updateMatrixWorld()
      return { object, box: object.world }
    }
    return { object, box: new Box3().setFromObject(object) }
  }
}
