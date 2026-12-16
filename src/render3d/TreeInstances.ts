import { DynamicDrawUsage, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Scene } from "three"

type Batch = {
  source: Mesh[]
  mesh?: InstancedMesh
}

/** Group repeated opaque parts for a draw. Keep the originals in the decor hierarchy for
 * picking, visibility tests, editing and model disposal. Only instance buffers belong here. */
export class TreeInstances {
  private readonly batches = new Map<string, Batch>()
  private readonly active: Batch[] = []

  private readonly collect = (part: Object3D) => {
    if (!(part instanceof Mesh) || !part.userData.sharedModel || Object.getPrototypeOf(part) !== Mesh.prototype ||
      part.children.length || part.morphTargetInfluences || part.customDepthMaterial || part.customDistanceMaterial ||
      part.onBeforeRender !== Object3D.prototype.onBeforeRender || part.onBeforeShadow !== Object3D.prototype.onBeforeShadow) return
    const material = part.material
    if (!(material instanceof MeshStandardMaterial || material instanceof MeshBasicMaterial) ||
      material.transparent || part.matrixWorld.determinant() <= 0) return
    const key = [part.geometry.id, material.uuid, part.castShadow, part.receiveShadow, part.renderOrder, part.layers.mask].join("/")
    let batch = this.batches.get(key)
    if (!batch) this.batches.set(key, batch = { source: [] })
    batch.source.push(part)
  }

  draw(scene: Scene, trees: Object3D[], draw: () => void): void {
    if (trees.length < 2 && !this.batches.size) return draw()
    for (const tree of trees) {
      if (!tree.visible || tree.parent !== scene) continue
      tree.updateMatrixWorld(true)
      tree.traverseVisible(this.collect)
    }
    try {
      for (const [key, batch] of this.batches) {
        const { source } = batch
        if (source.length < 2) {
          batch.mesh?.dispose()
          this.batches.delete(key)
          continue
        }
        const first = source[0]
        if (!batch.mesh || batch.mesh.instanceMatrix.count < source.length) {
          batch.mesh?.dispose()
          const mesh = batch.mesh = new InstancedMesh(first.geometry, first.material, 2 ** Math.ceil(Math.log2(source.length)))
          mesh.instanceMatrix.setUsage(DynamicDrawUsage)
          mesh.castShadow = first.castShadow
          mesh.receiveShadow = first.receiveShadow
          mesh.renderOrder = first.renderOrder
          mesh.frustumCulled = false
        }
        const mesh = batch.mesh
        mesh.layers.mask = first.layers.mask
        mesh.count = source.length
        this.active.push(batch)
        for (let i = 0; i < source.length; i++) {
          mesh.setMatrixAt(i, source[i].matrixWorld)
          source[i].visible = false
        }
        mesh.instanceMatrix.needsUpdate = true
        scene.add(mesh)
      }
      draw()
    } finally {
      for (const { source, mesh } of this.active) {
        mesh!.removeFromParent()
        for (const part of source) part.visible = true
        source.length = 0
      }
      this.active.length = 0
    }
  }

  dispose(): void {
    for (const batch of this.batches.values()) batch.mesh?.dispose()
    this.batches.clear()
  }
}
