import { BatchedMesh, type BufferGeometry, Mesh, MeshLambertMaterial, Object3D, type Scene } from "three"

type Part = Mesh<BufferGeometry, MeshLambertMaterial>

/** Only the six views of a probe. Keep the pickable originals for the main picture. */
export class BuildingBatches {
  private readonly groups = new Map<string, { parts: Part[], ids: number[], mesh?: BatchedMesh }>()

  // Only the two static, opaque geometries produced by DecorSystem.buildFacade
  // and addRoof. Stone roofs have their own surface maps. Instance colour
  // carries the plaster or tile tint, and the window attributes stay per vertex.
  private readonly collect = (object: Object3D) => {
    if (!(object instanceof Mesh) || !object.layers.isEnabled(0)) return
    if (Object.getPrototypeOf(object) !== Mesh.prototype || object.onBeforeRender !== Object3D.prototype.onBeforeRender ||
      object.morphTargetInfluences || object.customDepthMaterial || object.customDistanceMaterial ||
      object.geometry.drawRange.start !== 0 || object.geometry.drawRange.count !== Infinity) return
    const m = object.material
    if (!(m instanceof MeshLambertMaterial) || !m.visible || m.transparent || m.opacity !== 1 || object.children.length ||
      m.vertexColors || m.alphaMap || m.bumpMap || m.normalMap || m.clippingPlanes || m.wireframe ||
      !object.castShadow || !object.receiveShadow || object.matrixWorld.determinant() <= 0) return
    const facade = object.userData.facade && m.customProgramCacheKey() === "facade-lit-windows"
    if (!facade && !(object.name === "decor-roof" && !m.map && !m.emissiveMap && m.emissive.getHex() === 0)) return
    const key = [facade ? "wall" : "roof", m.side, !!object.geometry.index, object.renderOrder,
      m.map?.id, m.emissiveMap?.id, m.emissive.getHex(), m.emissiveIntensity, m.fog, m.toneMapped].join("/")
    let group = this.groups.get(key)
    if (!group) this.groups.set(key, group = { parts: [], ids: [] })
    group.parts.push(object as Part)
  }

  private build(parts: Part[]): BatchedMesh {
    const first = parts[0].material
    const material = first.clone()
    material.color.setRGB(1, 1, 1)
    material.onBeforeCompile = first.onBeforeCompile
    material.customProgramCacheKey = first.customProgramCacheKey
    const vertices = parts.reduce((n, p) => n + p.geometry.attributes.position.count, 0)
    const indices = parts.reduce((n, p) => n + (p.geometry.index?.count ?? 0), 0)
    const mesh = new BatchedMesh(parts.length, vertices, indices, material)
    mesh.frustumCulled = false
    mesh.sortObjects = false
    mesh.castShadow = mesh.receiveShadow = true
    mesh.renderOrder = parts[0].renderOrder
    for (const part of parts) mesh.addInstance(mesh.addGeometry(part.geometry))
    return mesh
  }

  draw(scene: Scene, decor: readonly Object3D[], draw: () => void): void {
    try {
      for (const root of decor) if (root.parent === scene) root.traverseVisible(this.collect)
      for (const [key, group] of this.groups) {
        const { parts, ids } = group
        if (group.mesh && (parts.length !== ids.length || parts.some((p, i) => ids[i] !== p.geometry.id))) {
          this.release(group.mesh)
          group.mesh = undefined
        }
        if (parts.length < 8) {
          this.groups.delete(key)
          continue
        }
        if (!group.mesh) {
          group.mesh = this.build(parts)
          group.ids = parts.map(p => p.geometry.id)
        }
        const mesh = group.mesh
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i]
          mesh.setMatrixAt(i, p.matrixWorld)
          mesh.setColorAt(i, p.material.color)
          p.visible = false
        }
        scene.add(mesh)
      }
      draw()
    } finally {
      for (const { mesh, parts } of this.groups.values()) {
        mesh?.removeFromParent()
        for (const p of parts) p.visible = true
        parts.length = 0
      }
    }
  }

  private release(mesh: BatchedMesh): void {
    const material = mesh.material as MeshLambertMaterial
    mesh.dispose()
    material.dispose()
  }

  dispose(): void {
    for (const { mesh } of this.groups.values()) if (mesh) this.release(mesh)
    this.groups.clear()
  }
}
