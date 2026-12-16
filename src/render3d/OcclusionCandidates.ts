import { Mesh, Object3D, Ray, Sphere } from "three"

/**
 * All rays to the lights in a frame see the same scenery. Enclose each decor group once
 * in the union of the world spheres used by Mesh.raycast. Keep custom raycasts (lines,
 * sprites, skinned meshes, etc.) on the full path, even if a sibling has a small sphere.
 */
export class OcclusionCandidates {
  private readonly bounds = new WeakMap<Object3D, Sphere>()
  private readonly part = new Sphere()
  private readonly hits: Object3D[] = []
  private groups?: Object3D[]

  reset(): void {
    this.groups = undefined
    this.hits.length = 0
  }

  private enclose(object: Object3D, sphere: Sphere): boolean {
    if (object instanceof Mesh && object.constructor === Mesh && object.raycast === Mesh.prototype.raycast) {
      const geometry = object.geometry
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      const bound = this.part.copy(geometry.boundingSphere!).applyMatrix4(object.matrixWorld)
      if (bound.isEmpty() || !Number.isFinite(bound.radius)) return false
      sphere.union(bound)
    } else if (object.raycast !== Object3D.prototype.raycast) return false
    for (const child of object.children) if (!this.enclose(child, sphere)) return false
    return true
  }

  along(groups: Object3D[], ray: Ray): Object3D[] {
    if (groups !== this.groups) {
      this.groups = groups
      for (const group of groups) {
        let bound = this.bounds.get(group)
        if (!bound) this.bounds.set(group, bound = new Sphere())
        if (!this.enclose(group, bound.makeEmpty())) bound.makeEmpty()
      }
    }
    const hits = this.hits
    hits.length = 0
    for (const group of groups) {
      const bound = this.bounds.get(group)!
      if (bound.isEmpty() || ray.intersectsSphere(bound)) hits.push(group)
    }
    return hits
  }
}
