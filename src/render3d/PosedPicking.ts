import { Matrix4, SkinnedMesh, Sphere, Vector3, type BufferGeometry, type Object3D, type Raycaster } from "three"

/**
 * Lets the pointer find the meshes of a skeleton where their bones have taken them.
 *
 * three measures such a mesh once, as it is then, and refuses at once any ray that misses that box: someone measured standing and then walking,
 * turned or seated was only found where they had stood, and the pointer went through their head. That box is left as it is, since sizes are
 * read from it; what is asked of a ray instead is to come near the bones as they are now, each with all the skin it may carry.
 *
 * The pointer's ray alone (see pointWith): the rays of light and distance cast at every frame start inside the witness's own body, whose skin
 * is long to read, and halved the frame rate.
 */
export class PosedPicking {
  /** How far from each bone its skin goes, in the bone's own axes: the same whatever the pose, so measured once for all the copies of a model. */
  private static readonly reaches = new WeakMap<BufferGeometry, Float32Array>()
  private static readonly anywhere = new Sphere(new Vector3(), Infinity)
  private static readonly pointers = new WeakSet<Raycaster>()
  private static readonly near = new Sphere()
  private static readonly SHARED = 1.1

  /** Says that `raycaster` is the pointer's. */
  static pointWith(raycaster: Raycaster): Raycaster {
    PosedPicking.pointers.add(raycaster)
    return raycaster
  }

  /** Makes every mesh of a skeleton under `root` answer the pointer as it is posed. To be said of each copy: a clone does not keep it. */
  static follow(root: Object3D): void {
    root.traverse(node => {
      if (node instanceof SkinnedMesh) node.raycast = (raycaster, hits) => PosedPicking.raycast(node, raycaster, hits)
    })
  }

  private static raycast(mesh: SkinnedMesh, raycaster: Raycaster, hits: Parameters<SkinnedMesh["raycast"]>[1]): void {
    if (!PosedPicking.pointers.has(raycaster)) {
      SkinnedMesh.prototype.raycast.call(mesh, raycaster, hits)
      return
    }
    if (!PosedPicking.mayMeet(mesh, raycaster)) return
    const { boundingBox, boundingSphere } = mesh
    mesh.boundingBox = null!
    mesh.boundingSphere = PosedPicking.anywhere
    SkinnedMesh.prototype.raycast.call(mesh, raycaster, hits)
    mesh.boundingBox = boundingBox
    mesh.boundingSphere = boundingSphere
  }

  /**
   * Whether the ray comes near enough to a bone to meet its skin: bone by bone, since reading the skin itself, every vertex where its bones
   * take it, is what costs. Skin shared by several bones lies between where each would take it, which a little more than their reach holds.
   */
  private static mayMeet(mesh: SkinnedMesh, { ray }: Raycaster): boolean {
    const reaches = PosedPicking.reachesOf(mesh)
    return mesh.skeleton.bones.some(({ matrixWorld }, index) => {
      if (reaches[index] < 0) return false
      const { near } = PosedPicking
      near.center.setFromMatrixPosition(matrixWorld)
      near.radius = reaches[index] * matrixWorld.getMaxScaleOnAxis() * PosedPicking.SHARED
      return ray.intersectsSphere(near)
    })
  }

  private static reachesOf(mesh: SkinnedMesh): Float32Array {
    const { geometry, skeleton, bindMatrix } = mesh
    const known = PosedPicking.reaches.get(geometry)
    if (known) return known
    const reaches = new Float32Array(skeleton.bones.length).fill(-1)
    const toBone = skeleton.boneInverses.map(inverse => new Matrix4().multiplyMatrices(inverse, bindMatrix))
    const { position, skinIndex, skinWeight } = geometry.attributes
    const vertex = new Vector3(), inBone = new Vector3()
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i)
      for (let k = 0; k < 4; k++) {
        if (skinWeight.getComponent(i, k) === 0) continue
        const index = skinIndex.getComponent(i, k)
        if (toBone[index]) reaches[index] = Math.max(reaches[index], inBone.copy(vertex).applyMatrix4(toBone[index]).length())
      }
    }
    PosedPicking.reaches.set(geometry, reaches)
    return reaches
  }
}
