import {
  BufferGeometry,
  OrthographicCamera,
  PlaneGeometry,
  ShaderMaterial,
  NoBlending,
  RedFormat,
  type Material,
  DoubleSide,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  Matrix4,
  Vector3,
  Points,
  Scene,
  WebGLRenderTarget,
  AdditiveBlending,
  type Object3D,
  type PerspectiveCamera,
  type PointsMaterial,
  type WebGLRenderer
} from "three"
import { DepthBuffer } from "./DepthBuffer.js"
import { PointSources } from "./PointSources.js"
import { SkyRibbons } from "./SkyRibbons.js"
import { EquidistantProjectionPass } from "./EquidistantProjectionPass.js"
import { layerView, RenderLayers } from "./RenderLayers.js"
import { PictureMapping, type ResampledKind } from "./PictureMapping.js"

/** What the layer needs to know about the scene it draws for. */
export interface PointLayerHost {
  /** Every point source (see PointSources.track) and ribbon (see SkyRibbons.track) of the scene. */
  points(): (Points | Mesh)[]
  /** The meshes of the sky that hide what is behind them by covering it: the cloud decks. */
  clouds(): Object3D[]
  /** The sky and everything in it, which is never a foreground. */
  sky: Object3D
}

/**
 * Draws the scene's point sources — stars, planets, satellites — and the ribbons of its meteors, comet
 * tails and re-entries into the eye's picture at the picture's own pixels, and tells the resampling what they add.
 *
 * WHY. The eye's picture is resampled from a render that carries about two fifths of its pixels per
 * radian at the centre (a 70 degree field; see EquidistantProjectionPass), so a star drawn into that
 * render is a point magnified two and a half times, and a bright one, flattened by the eye's response,
 * is a block with a stair at its rim. A point source has no shape of its own to lose: drawn at the
 * picture's pixels (see PointSources.outputMaterial) it is exactly as fine as the picture.
 *
 * THE COST OF DOING IT APART is that the stars are no longer drawn among the rest, where the ground
 * hid them by being in front and the clouds hid them by being drawn over them. Both are given back
 * from the source view. When compatible opaque depth is available, a full-resolution single-channel
 * picture preserves its coverage, and a separate half-resolution picture carries cloud opacity.
 * Their transmissions are combined at each source direction, avoiding another coarse filtering of
 * the solid edge. Cabin back faces and eligible transparent foreground retain the existing policy.
 * Unsupported views and finite sources without an explicit visibility policy keep the combined
 * half-resolution foreground/cloud picture. A sky mask cannot determine finite-distance visibility.
 *
 * Not used for a field too wide for one source (the cube path), nor for a pinhole picture, which
 * already draws its stars at its own pixels.
 */
export class PointLayerPass {
  /** The layers the foreground and the clouds are put on for the small picture of them. */
  static readonly OCCLUDER_LAYER = RenderLayers.pointOccluder
  static readonly CLOUD_LAYER = RenderLayers.pointCloud
  /** The opacity from which a transparent surface that writes its depth is a foreground (see markForeground). */
  private static readonly SOLID_OPACITY = 0.5
  /** Pixels of that picture, as a share of the source's, on each side. */
  private static readonly OCCLUSION_SCALE = 0.5

  readonly target: WebGLRenderTarget
  private readonly occlusion: WebGLRenderTarget
  private readonly scene = new Scene()
  /** What stands in for each point source in this layer's own scene: the same geometry, drawn with
   * the output material, at the source's own place. */
  private readonly proxies = new Map<Points | Mesh, Points | Mesh>()
  /** Both sides: from inside a cabin (the van the observer drives), its roof and its pillars are the backs of a shell modelled to be seen
   * from outside, and drawn one-sided they hid no star. */
  readonly foreground = new MeshBasicMaterial({ color: 0xffffff, fog: false, side: DoubleSide, toneMapped: false })
  private hidden: (Points | Mesh)[] = []
  private capturedOpaque = false
  private separatedOcclusion = false
  private solidOcclusion?: WebGLRenderTarget
  private cloudOcclusion?: WebGLRenderTarget
  private coverage?: { scene: Scene, camera: OrthographicCamera, quad: Mesh<PlaneGeometry, ShaderMaterial> }

  /** Called inside the live tree batches, after widening the source camera. */
  captureOpaqueBeforeTransparency(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera,
    source: WebGLRenderTarget, host: PointLayerHost): () => void {
    this.capturedOpaque = false
    if (!renderer.capabilities.reversedDepthBuffer || scene.overrideMaterial || camera.layers.mask !== 1 ||
      camera.zoom !== 1 || camera.filmOffset || camera.view?.enabled || !source.depthBuffer ||
      source.samples <= 0 || source.stencilBuffer || source.textures.length !== 1) return () => {}
    // A sky mask is not a finite-distance visibility test. Owners must declare handled geometry.
    for (const source of this.hidden) {
      if (PointSources.occlusionOf(source) !== "full") continue
      let celestial = false
      for (let parent: Object3D | null = source; parent; parent = parent.parent) if (parent === host.sky) celestial = true
      if (!celestial) return () => {}
    }
    let compatible = true
    const restored: [Object3D, Object3D["onBeforeRender"]][] = []
    const inspect = (object: Object3D, inSky: boolean): void => {
      if (!object.visible) return
      inSky ||= object === host.sky
      const part = object as Object3D & { material?: Material | Material[] }
      if (part.material && part.layers.test(camera.layers)) {
        let transparent = false
        const primary = Array.isArray(part.material) ? part.material[0] : part.material
        for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
          if (!material.visible) continue
          if (material.transparent) { transparent = true; continue }
          if (!material.depthWrite) continue
          // The existing mask classifies a multi-material object from its first material.
          if (material !== primary && !PointLayerPass.isForeground(primary)) compatible = false
          if (!(part instanceof Mesh) || inSky || material.blending === AdditiveBlending || material.stencilWrite || material.alphaHash) compatible = false
        }
        if (transparent) restored.push([object, object.onBeforeRender])
      }
      for (const child of object.children) inspect(child, inSky)
    }
    inspect(scene, false)
    if (!compatible || !restored.length) return () => {}
    DepthBuffer.target(source, true, true)
    source.resolveDepthBuffer = false
    let attempted = false
    const capture = () => {
      if (attempted) return
      attempted = true
      this.solidOcclusion ??= new WebGLRenderTarget(source.width, source.height, { format: RedFormat, depthBuffer: false })
      if (this.solidOcclusion.width !== source.width || this.solidOcclusion.height !== source.height) this.solidOcclusion.setSize(source.width, source.height)
      this.cropMask(this.solidOcclusion)
      if (!DepthBuffer.resolveOpaqueDepth(renderer, source, this.solidOcclusion.scissor)) return
      this.coverage ??= this.createCoverage()
      this.coverage.quad.material.uniforms.uDepth.value = source.depthTexture
      const previous = renderer.getRenderTarget(), auto = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate
      try {
        renderer.autoClear = false
        renderer.shadowMap.autoUpdate = false
        renderer.setRenderTarget(this.solidOcclusion)
        renderer.render(this.coverage.scene, this.coverage.camera)
        this.capturedOpaque = true
      } finally {
        renderer.setRenderTarget(previous)
        renderer.autoClear = auto
        renderer.shadowMap.autoUpdate = shadows
      }
    }
    for (const [object, before] of restored) {
      object.onBeforeRender = function(...args) {
        if (args[2] === camera && args[4].transparent && renderer.getRenderTarget() === source) capture()
        before.apply(this, args)
      }
    }
    return () => {
      // The end of render may invalidate multisample depth: an uncaptured frame uses the old pass.
      for (const [object, before] of restored) object.onBeforeRender = before
    }
  }

  private createCoverage(): NonNullable<PointLayerPass["coverage"]> {
    const scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      uniforms: { uDepth: { value: null } }, blending: NoBlending, depthTest: false, depthWrite: false,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform sampler2D uDepth;varying vec2 v;
        void main(){float a=texture2D(uDepth,v).r>0.?1.:0.;gl_FragColor=vec4(a);}`
    }))
    scene.add(quad)
    return { scene, camera, quad }
  }

  constructor(private width: number, private height: number) {
    // PointSources pads each sprite by at least half a pixel beyond its Gaussian cutoff.
    // Every contributing fragment covers the whole pixel. Ribbons have actual edges (see take).
    // Both output shaders use the occlusion texture and have depth testing disabled.
    this.target = new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: false })
    this.occlusion = new WebGLRenderTarget(...PointLayerPass.occlusionSize(width, height))
  }

  private static occlusionSize(width: number, height: number): [number, number] {
    return [Math.max(1, Math.round(width * PointLayerPass.OCCLUSION_SCALE)), Math.max(1, Math.round(height * PointLayerPass.OCCLUSION_SCALE))]
  }

  resize(width: number, height: number): void {
    this.width = width
    this.height = height
    this.target.setSize(width, height)
    this.occlusion.setSize(...PointLayerPass.occlusionSize(width, height))
    this.cloudOcclusion?.setSize(...PointLayerPass.occlusionSize(width, height))
  }

  /**
   * Takes the point sources that are showing out of the render the picture is resampled from, and
   * says whether there are any. Call `restore` once that render is done.
   */
  take(host: PointLayerHost): boolean {
    this.maskBounds = undefined
    const sources = host.points()
    // A ribbon can still have a parent inside a group detached from the sky. Check actual
    // membership, even on an empty frame when placeProxies won't run. Keep hidden sources
    // that are still registered, so they can be shown again without rebuilding their proxies.
    for (const [points, proxy] of this.proxies) {
      proxy.visible = false
      if (sources.includes(points)) continue
      this.scene.remove(proxy)
      this.proxies.delete(points)
    }
    this.hidden = sources.filter(points => PointLayerPass.shown(points) && PointLayerPass.holdsPoints(points.geometry))
    // Once a ribbon needs subpixel coverage, keep the multisample buffer even if it
    // leaves and re-enters the view. Never reallocate on each change of visibility.
    if (!this.target.samples && this.hidden.some(object => object instanceof Mesh)) {
      this.target.dispose()
      this.target.samples = 4
    }
    for (const points of this.hidden) points.visible = false
    return this.hidden.length > 0
  }

  restore(): void {
    for (const points of this.hidden) points.visible = true
  }

  private readonly modelView = new Matrix4()
  private readonly point = new Vector3()
  private maskBounds?: { left: number, bottom: number, right: number, top: number }

  /** Each point samples coverage once at its centre in the widened source (PointSources.COVER_GLSL).
   * Leave the viewport intact and include the linear filter footprint and a margin for float rounding. */
  private cropMask(target: WebGLRenderTarget): void {
    const { width, height } = target
    const bounds = this.maskBounds
    if (!bounds) {
      target.scissorTest = false
      target.scissor.set(0, 0, width, height)
      return
    }
    const left = Math.max(0, Math.floor(bounds.left * width) - 2)
    const bottom = Math.max(0, Math.floor(bounds.bottom * height) - 2)
    const right = Math.min(width, Math.ceil(bounds.right * width) + 2)
    const top = Math.min(height, Math.ceil(bounds.top * height) + 2)
    target.scissor.set(left, bottom, right - left, top - bottom)
    target.scissorTest = true
  }

  /** The widened pinhole view contains the entire resampled picture. If even that view
   * misses every point, no foreground or cloud needs drawing for the points. Ignore
   * near/far: the output shader projects directions, not distances. */
  inView(camera: PerspectiveCamera): boolean {
    camera.updateWorldMatrix(true, false)
    this.maskBounds = undefined
    const tanY = Math.tan(camera.fov * Math.PI / 360)
    const tanX = tanY * camera.aspect
    let left = 1, bottom = 1, right = 0, top = 0
    for (const source of this.hidden) {
      // A ribbon can cross the picture even with both ends outside. Keep dense skies
      // on the GPU rather than walking a star catalogue on every frame.
      if (!(source instanceof Points)) return true
      const position = source.geometry.getAttribute("position")
      if (position.count > 128 || source.morphTargetInfluences) return true
      source.updateWorldMatrix(true, false)
      this.modelView.multiplyMatrices(camera.matrixWorldInverse, source.matrixWorld)
      for (let i = 0; i < position.count; i++) {
        const p = this.point.fromBufferAttribute(position, i).applyMatrix4(this.modelView)
        if (Math.abs(p.x) > -p.z * tanX * 1.01 || Math.abs(p.y) > -p.z * tanY * 1.01) continue
        if (!(p.z < 0)) return true
        const u = Math.min(1, Math.max(0, 0.5 - 0.5 * p.x / p.z / tanX))
        const v = Math.min(1, Math.max(0, 0.5 - 0.5 * p.y / p.z / tanY))
        left = Math.min(left, u)
        right = Math.max(right, u)
        bottom = Math.min(bottom, v)
        top = Math.max(top, v)
      }
    }
    if (left > right) return false
    // Output uses the target aspect. Keep the whole mask if a different camera was supplied.
    if (Math.abs(camera.aspect * this.height - this.width) < 1) this.maskBounds = { left, bottom, right, top }
    return true
  }

  /** Whether it is drawn at all: itself and everything it hangs from. */
  private static shown(object: Object3D): boolean {
    for (let at: Object3D | null = object; at; at = at.parent) if (!at.visible) return false
    return true
  }

  private static holdsPoints(geometry: BufferGeometry): boolean {
    return (geometry.getAttribute("position")?.count ?? 0) > 0 && geometry.drawRange.count > 0
  }

  /**
   * Draws what `take` took, into `target`, through the widened camera the source was rendered with.
   * Leaves the render target as it found it.
   */
  draw(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, host: PointLayerHost, halfFovRad: number, srcTanHalfFovY: number,
    kind: ResampledKind = "equidistant"): void {
    const originalTarget = renderer.getRenderTarget()
    const autoClear = renderer.autoClear
    const shadows = renderer.shadowMap.autoUpdate
    renderer.autoClear = false
    renderer.shadowMap.autoUpdate = false
    this.drawOcclusion(renderer, scene, camera, host)

    const aspect = this.width / this.height
    const uniforms = PointSources.output
    uniforms.uOutputHalfFovRad.value = halfFovRad
    uniforms.uOutputAspect.value = aspect
    uniforms.uOutputProjection.value = PictureMapping.shaderCode(kind)
    uniforms.uOutputPixelAngle.value = (2 * PictureMapping.centreHalfHeight(kind, halfFovRad)) / this.height
    uniforms.uSrcTanHalfFovY.value = srcTanHalfFovY
    uniforms.uOcclusion.value = this.separatedOcclusion ? this.cloudOcclusion!.texture : this.occlusion.texture
    uniforms.uSolidOcclusion.value = this.solidOcclusion?.texture ?? null
    uniforms.uSeparateSolidOcclusion.value = this.separatedOcclusion ? 1 : 0
    this.placeProxies()
    EquidistantProjectionPass.beginTransparent(renderer, this.target)
    renderer.render(this.scene, camera)
    renderer.autoClear = autoClear
    renderer.shadowMap.autoUpdate = shadows
    renderer.setRenderTarget(originalTarget)
  }

  /** The small picture of what stands in front of the sky: its alpha is the cover. */
  private drawOcclusion(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, host: PointLayerHost): void {
    PointLayerPass.markForeground(scene, host.sky)
    for (const cloud of host.clouds()) cloud.layers.enable(PointLayerPass.CLOUD_LAYER)
    const captured = this.capturedOpaque && !!this.solidOcclusion
    this.capturedOpaque = false
    this.separatedOcclusion = captured
    if (captured) {
      this.cloudOcclusion ??= new WebGLRenderTarget(...PointLayerPass.occlusionSize(this.width, this.height), { depthBuffer: false })
    }
    const mask = captured ? this.cloudOcclusion! : this.occlusion
    this.cropMask(mask)
    EquidistantProjectionPass.clearTransparent(renderer, mask)
    renderer.setRenderTarget(captured ? this.solidOcclusion! : this.occlusion)
    const background = scene.background
    scene.background = null
    // The fallback writes solid coverage and the depth against which clouds are tested.
    // Captured depth needs only the foreground missing from the source's opaque draw.
    camera.layers.set(PointLayerPass.OCCLUDER_LAYER)
    scene.overrideMaterial = this.foreground
    const hidden: Mesh[] = []
    if (captured) {
      scene.traverseVisible(object => {
        if (!(object instanceof Mesh) || !object.layers.isEnabled(PointLayerPass.OCCLUDER_LAYER)) return
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        if (materials.every(material => !material.transparent && material.side === DoubleSide && material.depthWrite && material.depthTest)) {
          hidden.push(object)
          object.visible = false
        }
      })
      this.foreground.depthTest = this.foreground.depthWrite = false
    }
    try { renderer.render(layerView(scene), camera) }
    finally {
      for (const object of hidden) object.visible = true
      this.foreground.depthTest = this.foreground.depthWrite = true
      scene.overrideMaterial = null
    }
    // Keep cloud transmission separate: filtering an already averaged solid mask blurs a point's flux.
    if (captured) renderer.setRenderTarget(this.cloudOcclusion!)
    camera.layers.set(PointLayerPass.CLOUD_LAYER)
    // The preceding solid pass already placed the clouds. Only the camera layer changed.
    const cloudStates = new Map<Material, [boolean, boolean]>()
    if (captured) for (const cloud of host.clouds()) cloud.traverse(object => {
      if (!(object instanceof Mesh)) return
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (cloudStates.has(material)) continue
        cloudStates.set(material, [material.depthTest, material.depthWrite])
        material.depthTest = material.depthWrite = false
      }
    })
    const auto = scene.matrixWorldAutoUpdate
    try {
      scene.matrixWorldAutoUpdate = false
      renderer.render(layerView(scene), camera)
    } finally {
      scene.matrixWorldAutoUpdate = auto
      for (const [material, [test, write]] of cloudStates) { material.depthTest = test; material.depthWrite = write }
      camera.layers.set(0)
      scene.background = background
    }
  }

  private static isForeground(material: Material): boolean {
    return material.depthWrite !== false && material.blending !== AdditiveBlending && (!material.transparent || material.opacity >= PointLayerPass.SOLID_OPACITY)
  }

  /** Puts the solid meshes of the scene, outside the sky, on the foreground layer. Walked every
   * frame: models arrive under groups that were built before them. */
  private static markForeground(object: Object3D, sky: Object3D): void {
    for (const child of object.children) {
      // Instancing hides the source trees; only their visible batches need marking.
      // A group that returns is revisited before its next occlusion draw.
      if (child === sky || !child.visible) continue
      // Only what is part of the world: the observer's phenomena and the pictures of the place are on
      // layers of their own, and do not hide a star.
      if (child instanceof Mesh && child.layers.isEnabled(0)) {
        const material = Array.isArray(child.material) ? child.material[0] : child.material
        // A surface that writes its depth hides what is behind it, transparent or not: the ground is (it fades into the haze at the edge of its patch),
        // and taken for see-through it let the stars shine through every hill and bank over the horizon (the RN2's embankment at Silly-le-Long).
        // Not what is mostly see-through, nor added light.
        const solid = PointLayerPass.isForeground(material)
        if (solid) child.layers.enable(PointLayerPass.OCCLUDER_LAYER)
        else child.layers.disable(PointLayerPass.OCCLUDER_LAYER)
      }
      PointLayerPass.markForeground(child, sky)
    }
  }

  /** One stand-in per point source, following it: its geometry as it stands, its place in the world. */
  private placeProxies(): void {
    for (const points of this.hidden) {
      const material = points instanceof Points
        ? PointSources.outputMaterial(points.material as PointsMaterial, PointSources.occlusionOf(points))
        : SkyRibbons.outputMaterial(points.material as MeshBasicMaterial)
      let proxy = this.proxies.get(points)
      if (!proxy) {
        proxy = points instanceof Points ? new Points(points.geometry, material) : new Mesh(points.geometry, material)
        proxy.matrixAutoUpdate = false
        proxy.frustumCulled = false
        this.proxies.set(points, proxy)
        this.scene.add(proxy)
      }
      proxy.geometry = points.geometry
      proxy.material = material
      // Into `matrix`, not `matrixWorld`: three works the world matrix out again from `matrix` when it
      // renders this scene, and would put every star back at the origin — which is exactly right for
      // an observer on the ground under an unscaled sky, and wrong for one at fifteen hundred metres
      // under a sky scaled to thirty thousand.
      points.updateWorldMatrix(true, false)
      proxy.matrix.copy(points.matrixWorld)
      proxy.matrixWorldNeedsUpdate = true
      proxy.visible = true
    }
  }

  dispose(): void {
    this.hidden = []
    this.proxies.clear()
    this.scene.clear()
    this.target.dispose()
    this.occlusion.dispose()
    this.solidOcclusion?.dispose()
    this.cloudOcclusion?.dispose()
    this.foreground.dispose()
    this.coverage?.quad.geometry.dispose()
    this.coverage?.quad.material.dispose()
  }
}
