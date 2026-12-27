import {
  BufferAttribute, BufferGeometry, CubeDepthTexture, DepthTexture, GreaterEqualCompare, HalfFloatType,
  LessEqualCompare, LinearFilter, Mesh, PCFShadowMap, Scene, UnsignedIntType, WebGLCubeRenderTarget,
  WebGLRenderTarget, type Camera, type Light, type Material, type Object3D, type TypedArray, type WebGLRenderer
} from "three"

type ShadowLight = Light & { shadow?: { map: WebGLRenderTarget | null }, target?: Object3D }

/** Prepare already loaded road layouts as their initial programs become ready.
 * Three's program completion does not mean that the first raster draw is cheap.
 * These owned, three-vertex pictures can overlap other initial program linking.
 * Temporary shadow resources belong only to cloned lights, never to the world.
 */
export class RoadPreparation {
  private readonly meshes = new Map<Material, Mesh[]>()
  private readonly camera: Camera

  constructor(private readonly renderer: WebGLRenderer, private readonly scene: Scene, camera: Camera,
    roads: Object3D, private readonly prepared: WeakMap<object, Set<string>>, private readonly samples: readonly number[]) {
    // Renderer adapters initialise projection/depth state on their camera. Keep
    // that work separate from the observer's camera and its pre-draw consumers.
    const source = Object.create(camera) as Camera
    source.children = []
    this.camera = source.clone()
    roads.traverseVisible(object => {
      if (!(object instanceof Mesh) || Object.getPrototypeOf(object) !== Mesh.prototype || Array.isArray(object.material)
        || !object.material.visible || object.morphTargetInfluences || object.material.wireframe) return
      const found = this.meshes.get(object.material)
      if (found) found.push(object)
      else this.meshes.set(object.material, [object])
    })
  }

  prepare(material: Material, program: object): void {
    const meshes = this.meshes.get(material)
    if (!meshes || this.camera.layers.mask !== 1 || this.renderer.shadowMap.type !== PCFShadowMap) return
    for (const mesh of meshes) {
      const geometry = mesh.geometry
      const attributes = Object.entries(geometry.attributes)
      if (!attributes.length || Object.keys(geometry.morphAttributes).length || geometry.drawRange.count < 3
        || attributes.some(([, a]) => !(a instanceof BufferAttribute)
          || Object.getPrototypeOf(a) !== BufferAttribute.prototype)) continue
      const signature = JSON.stringify([
        attributes.map(([name, a]) => [name, a.array.constructor.name, a.itemSize, a.normalized, (a as BufferAttribute).gpuType]),
        geometry.index?.array.constructor.name, mesh.receiveShadow, this.samples,
        material.transparent, material.side, material.blending, material.blendSrc, material.blendDst,
        material.blendSrcAlpha, material.blendDstAlpha, material.blendEquation, material.blendEquationAlpha,
        material.premultipliedAlpha, material.alphaToCoverage, material.colorWrite, material.depthTest,
        material.depthWrite, material.depthFunc, material.stencilWrite
      ])
      const seen = this.prepared.get(program)
      if (seen?.has(signature)) continue
      const small = RoadPreparation.triangle(geometry)
      if (!small) continue
      try {
        this.draw(new Mesh(small, material), mesh.receiveShadow)
        if (seen) seen.add(signature)
        else this.prepared.set(program, new Set([signature]))
      } finally { small.dispose() }
    }
  }

  private static triangle(source: BufferGeometry): BufferGeometry | undefined {
    const start = source.drawRange.start, position = source.getAttribute("position")
    if (!position || start < 0 || !Number.isSafeInteger(start) || (source.index?.count ?? position.count) < start + 3) return
    const vertices = [0, 1, 2].map(i => source.index ? source.index.getX(start + i) : start + i)
    if (vertices.some(i => !Number.isSafeInteger(i) || i < 0)
      || Object.values(source.attributes).some(a => vertices.some(i => i >= a.count))) return
    const small = new BufferGeometry()
    for (const [name, original] of Object.entries(source.attributes)) {
      const attribute = original as BufferAttribute
      const array = attribute.array.slice(0, attribute.itemSize * 3)
      for (let i = 0; i < 3; i++) for (let c = 0; c < attribute.itemSize; c++) {
        array[i * attribute.itemSize + c] = attribute.array[vertices[i] * attribute.itemSize + c]
      }
      const copy = new BufferAttribute(array, attribute.itemSize, attribute.normalized)
      copy.gpuType = attribute.gpuType
      small.setAttribute(name, copy)
    }
    if (source.index) {
      const array = source.index.array.slice(0, 3) as TypedArray
      array[0] = 0; array[1] = 1; array[2] = 2
      small.setIndex(new BufferAttribute(array, 1))
    }
    return small
  }

  private draw(proxy: Mesh, receiveShadow: boolean): void {
    const renderer = this.renderer, scene = new Scene(), owned: { dispose(): void }[] = []
    scene.name = "road program preparation"
    scene.fog = this.scene.fog
    scene.environment = this.scene.environment
    scene.matrixWorldAutoUpdate = false
    const previous = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel()
    const auto = renderer.autoClear, shadowAuto = renderer.shadowMap.autoUpdate, shadowNeeds = renderer.shadowMap.needsUpdate
    try {
      this.scene.traverseVisible(object => {
        if (!(object as Light).isLight) return
        let light = object as ShadowLight
        const needsShadow = light.castShadow && light.shadow && !light.shadow.map
        if (needsShadow || light.children.length) {
          const original = light
          // Several Three light subclasses ignore copy(recursive=false). Use a childless
          // source view so preparation never clones or draws a light's visible children.
          const source = Object.create(original) as ShadowLight
          source.children = []
          if (original.target) {
            source.target = Object.create(original.target) as Object3D
            source.target.children = []
          }
          light = source.clone(false) as ShadowLight
          light.matrix.copy(original.matrix); light.matrixWorld.copy(original.matrixWorld)
          light.matrixAutoUpdate = light.matrixWorldAutoUpdate = false
          if (light.target && original.target) {
            light.target.matrix.copy(original.target.matrix)
            light.target.matrixWorld.copy(original.target.matrixWorld)
            light.target.matrixAutoUpdate = light.target.matrixWorldAutoUpdate = false
          }
          if (light.shadow && original.shadow) light.shadow.map = original.shadow.map
          if (needsShadow) {
            const cube = "isPointLight" in original
            const depth = cube ? new CubeDepthTexture(1, UnsignedIntType) : new DepthTexture(1, 1, UnsignedIntType)
            depth.compareFunction = renderer.capabilities.reversedDepthBuffer ? GreaterEqualCompare : LessEqualCompare
            depth.minFilter = depth.magFilter = LinearFilter
            depth.needsUpdate = true
            const target = cube ? new WebGLCubeRenderTarget(1) : new WebGLRenderTarget(1, 1)
            // Three supports cube depth here; its target declaration still specifies the planar image type.
            target.depthTexture = depth as DepthTexture
            light.shadow!.map = target
            owned.push(target, depth)
          }
        }
        // A traversal list: keep the original lights in their own hierarchy.
        scene.children.push(light)
      })
      proxy.frustumCulled = false
      proxy.receiveShadow = receiveShadow
      scene.children.push(proxy)
      renderer.autoClear = true
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false
      for (const samples of this.samples) {
        const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples })
        try {
          renderer.setRenderTarget(target)
          renderer.render(scene, this.camera)
        } finally { renderer.setRenderTarget(previous, face, level); target.dispose() }
      }
    } finally {
      renderer.autoClear = auto
      renderer.shadowMap.autoUpdate = shadowAuto; renderer.shadowMap.needsUpdate = shadowNeeds
      for (const resource of owned) resource.dispose()
    }
  }
}
