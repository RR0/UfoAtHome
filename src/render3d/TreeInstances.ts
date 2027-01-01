import { Box3, type Camera, DynamicDrawUsage, Frustum, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, Scene, type WebGLRenderTarget } from "three"
import { RenderLayers } from "./RenderLayers.js"

type Batch = {
  shown: number
  hiddenByProbe?: boolean
  source: Mesh[]
  mesh?: InstancedMesh
}

/** Group repeated opaque parts for a draw. Keep the originals in the decor hierarchy for
 * picking, visibility tests, editing and model disposal. Only instance buffers belong here. */
export class TreeInstances {
  private readonly batches = new Map<string, Batch>()
  private readonly byGeometry = new Map<number, Batch>()
  private readonly active: Batch[] = []
  private readonly hidden: Object3D[] = []

  // Skip whole branches on subsequent passes only if every drawable was batched.
  private static empty(group: Object3D): boolean {
    if (group.type !== "Group" && group.type !== "Object3D") return false
    for (const child of group.children) if (child.visible && !TreeInstances.empty(child)) return false
    return true
  }

  private readonly collect = (part: Object3D) => {
    if (!(part instanceof Mesh) || !part.userData.sharedModel || Object.getPrototypeOf(part) !== Mesh.prototype ||
      part.children.length || part.morphTargetInfluences || part.customDepthMaterial || part.customDistanceMaterial ||
      part.onBeforeRender !== Object3D.prototype.onBeforeRender || part.onBeforeShadow !== Object3D.prototype.onBeforeShadow) return
    const material = part.material
    if (!(material instanceof MeshStandardMaterial || material instanceof MeshBasicMaterial) ||
      material.transparent || part.matrixWorld.determinant() <= 0) return
    // Occluders change as the camera turns. select() already tests their depth
    // layer per instance. Splitting them out here creates transient singletons
    // and can compile a non-instanced shader in the middle of a pan.
    const layers = part.layers.mask & ~(1 << RenderLayers.decorDepth)
    // A wood repeats a few geometries. Check this draw's first matching part
    // directly instead of building and hashing a string for every copy.
    const recent = this.byGeometry.get(part.geometry.id)
    if (recent) {
      const first = recent.source[0]
      if (first.material === material && first.castShadow === part.castShadow && first.receiveShadow === part.receiveShadow &&
        first.renderOrder === part.renderOrder && (first.layers.mask & ~(1 << RenderLayers.decorDepth)) === layers) {
        recent.source.push(part)
        return
      }
    }
    const key = [part.geometry.id, material.uuid, part.castShadow, part.receiveShadow, part.renderOrder, layers].join("/")
    let batch = this.batches.get(key)
    if (!batch) this.batches.set(key, batch = { source: [], shown: 0 })
    this.byGeometry.set(part.geometry.id, batch)
    batch.source.push(part)
  }

  private readonly modelView = new Matrix4()

  /** The pinhole render contains unused margins above and below the resampled
   * picture. Bound each part by its oriented box, including tilted trees.
   * In equidistant coordinates (u,v), r = hypot(u,v) and y/-z = v tan(r)/r.
   * |u| <= atan(|x|/-z), so the box's widest possible horizontal angle and
   * the picture's half-height bound r. tan(r)/r increases up to pi/2. */
  private reachesPicture(part: Mesh, camera: Camera, halfY: number): boolean {
    const geometry = part.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const box = geometry.boundingBox
    if (!box || box.isEmpty()) return true
    const { min, max } = box
    const a = this.modelView.multiplyMatrices(camera.matrixWorldInverse, part.matrixWorld).elements
    const x = (max.x + min.x) / 2, y = (max.y + min.y) / 2, z = (max.z + min.z) / 2
    const dx = (max.x - min.x) / 2, dy = (max.y - min.y) / 2, dz = (max.z - min.z) / 2
    const cy = a[1] * x + a[5] * y + a[9] * z + a[13]
    const cz = a[2] * x + a[6] * y + a[10] * z + a[14]
    if (Math.abs(cy) <= -cz * halfY) return true
    const nearest = -cz - Math.abs(a[2]) * dx - Math.abs(a[6]) * dy - Math.abs(a[10]) * dz
    if (nearest <= 0) return true
    const farX = Math.abs(a[0] * x + a[4] * y + a[8] * z + a[12]) +
      Math.abs(a[0]) * dx + Math.abs(a[4]) * dy + Math.abs(a[8]) * dz
    const angleX = Math.atan(farX / nearest)
    const r = Math.sqrt(angleX * angleX + halfY * halfY)
    if (r >= Math.PI / 2) return true
    // Reject only if every corner lies beyond the same top or bottom plane.
    const slope = halfY * Math.tan(r) / r
    const sign = cy > 0 ? 1 : -1
    const extent = dx * Math.abs(sign * a[1] + slope * a[2]) +
      dy * Math.abs(sign * a[5] + slope * a[6]) + dz * Math.abs(sign * a[9] + slope * a[10])
    return !(Math.abs(cy) + slope * cz > extent)
  }

  private readonly crop = new Matrix4()
  private readonly view = new Matrix4()
  private readonly frustum = new Frustum()
  private readonly bounds = new Box3()
  private shadowHint?: Frustum
  private readonly offscreenCasters: Mesh[] = []

  /** Three has already uploaded the matrices by the time it supplies the
   * light's camera. Only shorten the draw, never change the buffer. A tree
   * outside the picture can still cast a shadow, so start from ALL parts
   * for every light and every face. Keep the whole intersecting prefix. */
  private shadowCount(mesh: InstancedMesh, count: number, light: Camera): number {
    const geometry = mesh.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const box = geometry.boundingBox
    if (!box || box.isEmpty()) return count
    this.view.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.view, light.coordinateSystem, light.reversedDepth)
    if (light instanceof OrthographicCamera) (this.shadowHint ??= new Frustum()).copy(this.frustum)
    const cx = (box.min.x + box.max.x) / 2, cy = (box.min.y + box.max.y) / 2, cz = (box.min.z + box.max.z) / 2
    const hx = (box.max.x - box.min.x) / 2, hy = (box.max.y - box.min.y) / 2, hz = (box.max.z - box.min.z) / 2
    while (count > 0) {
      mesh.getMatrixAt(count - 1, this.modelView)
      // Use the uploaded Float32 transforms and enclose even tilted,
      // non-uniformly scaled crowns. Leave a centimetre for rounding.
      this.modelView.premultiply(mesh.matrixWorld)
      const m = this.modelView.elements
      // For an affine transform, |M| times the half extents encloses
      // the same eight corners. Keep the existing rounding margin.
      const x = m[0] * cx + m[4] * cy + m[8] * cz + m[12]
      const y = m[1] * cx + m[5] * cy + m[9] * cz + m[13]
      const z = m[2] * cx + m[6] * cy + m[10] * cz + m[14]
      const ex = Math.abs(m[0]) * hx + Math.abs(m[4]) * hy + Math.abs(m[8]) * hz + .01
      const ey = Math.abs(m[1]) * hx + Math.abs(m[5]) * hy + Math.abs(m[9]) * hz + .01
      const ez = Math.abs(m[2]) * hx + Math.abs(m[6]) * hy + Math.abs(m[10]) * hz + .01
      this.bounds.min.set(x - ex, y - ey, z - ez)
      this.bounds.max.set(x + ex, y + ey, z + ez)
      if (this.frustum.intersectsBox(this.bounds)) break
      count--
    }
    return count
  }

  /** Each pass has its own projection (including the widened picture and each face of a cube).
   * Put its visible trees first before three uploads the matrices. The shadow pass still gets
   * the full set: a tree outside the picture can cast a shadow across it. */
  private select(camera: Camera, halfY: number, probe: boolean, target?: WebGLRenderTarget | null): void {
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    // A wide picture can see only a strip of a cube face. Map its scissor
    // rectangle to the full clip square for culling alone. Keep a pixel of
    // margin for rounding and leave the light's frustum untouched.
    if (target?.scissorTest) {
      const { viewport, scissor } = target
      const w = scissor.z + 2, h = scissor.w + 2
      this.view.premultiply(this.crop.set(
        viewport.z / w, 0, 0, (viewport.z + 2 * (viewport.x - scissor.x) - scissor.z) / w,
        0, viewport.w / h, 0, (viewport.w + 2 * (viewport.y - scissor.y) - scissor.w) / h,
        0, 0, 1, 0,
        0, 0, 0, 1
      ))
    }
    this.frustum.setFromProjectionMatrix(this.view, camera.coordinateSystem, camera.reversedDepth)
    // SceneRenderer chooses the decor that can hide a phenomenon after the main
    // view, on the original parts. Recheck that layer for each view of the cube.
    const depth = camera.layers.mask === 1 << RenderLayers.decorDepth
    for (const batch of this.active) {
      const mesh = batch.mesh!
      // The solid occlusion pass hides batches already in its depth texture.
      // Only a batch we hid ourselves may need reviving on a later cube face.
      if (!mesh.visible && !batch.hiddenByProbe) continue
      if (depth) mesh.layers.enable(RenderLayers.decorDepth)
      else if (!camera.layers.test(mesh.layers)) continue
      // Keep visible instances in their original order. Put offscreen trees
      // likely to cast a shadow just behind them, so shadowCount can trim a
      // longer tail. The previous directional light only predicts the order.
      // Every light still tests the uploaded matrices against its own frustum.
      const hint = !probe && !depth && mesh.castShadow ? this.shadowHint : undefined
      let front = 0, back = batch.source.length
      for (const part of batch.source) {
        const shown = (!depth || camera.layers.test(part.layers)) && (!part.frustumCulled ||
          (this.frustum.intersectsObject(part) && (!halfY || this.reachesPicture(part, camera, halfY))))
        if (shown) mesh.setMatrixAt(front++, part.matrixWorld)
        else if (probe) continue
        else if (hint?.intersectsObject(part)) this.offscreenCasters.push(part)
        else mesh.setMatrixAt(--back, part.matrixWorld)
      }
      for (const part of this.offscreenCasters) mesh.setMatrixAt(--back, part.matrixWorld)
      this.offscreenCasters.length = 0
      batch.shown = front
      // Probe faces reusing existing shadows read only the visible
      // prefix. Skip empty batches before Three uploads their buffers.
      if (probe || batch.hiddenByProbe) {
        batch.hiddenByProbe = probe && front === 0
        mesh.visible = !batch.hiddenByProbe
      }
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
  }

  draw(scene: Scene, trees: Object3D[], draw: () => void, eye?: Camera, halfY = 0): void {
    if (trees.length < 2 && !this.batches.size) return draw()
    // All passes share this instant. A reflection probe already placed the scene
    // before asking us to batch it. The batch matrices themselves are in world space.
    const auto = scene.matrixWorldAutoUpdate
    if (auto) scene.updateMatrixWorld()
    for (const tree of trees) {
      if (!tree.visible || tree.parent !== scene) continue
      tree.traverseVisible(this.collect)
    }
    this.byGeometry.clear()
    const before = scene.onBeforeRender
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
          mesh.onBeforeShadow = (_renderer, _scene, _camera, light) => {
            const displaced = mesh.material instanceof MeshStandardMaterial && mesh.material.displacementMap
            mesh.count = displaced || source.some(part => !part.frustumCulled)
              ? source.length : this.shadowCount(mesh, source.length, light)
          }
          mesh.onBeforeRender = () => { mesh.count = batch.shown }
        }
        const mesh = batch.mesh
        batch.hiddenByProbe = false
        mesh.visible = true
        mesh.layers.mask = first.layers.mask
        mesh.count = batch.shown = source.length
        this.active.push(batch)
        for (let i = 0; i < source.length; i++) {
          mesh.setMatrixAt(i, source[i].matrixWorld)
          source[i].visible = false
        }
        mesh.instanceMatrix.needsUpdate = true
        scene.add(mesh)
      }
      if (this.active.length) {
        for (const tree of trees) {
          if (tree.visible && tree.parent === scene && TreeInstances.empty(tree)) {
            this.hidden.push(tree)
            tree.visible = false
          }
        }
        scene.matrixWorldAutoUpdate = false
        scene.onBeforeRender = (...args) => {
          before.apply(scene, args)
          const renderer = args[0]
          const target = renderer.getRenderTarget?.()
          const probe = !!target && "isWebGLCubeRenderTarget" in target &&
            !renderer.shadowMap.autoUpdate && !renderer.shadowMap.needsUpdate
          this.select(args[2], args[2] === eye ? halfY : 0, probe, target)
        }
      }
      draw()
    } finally {
      scene.onBeforeRender = before
      scene.matrixWorldAutoUpdate = auto
      for (const tree of this.hidden) tree.visible = true
      this.hidden.length = 0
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
