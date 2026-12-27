import { AlwaysDepth, NeverDepth, EqualDepth, NotEqualDepth, DepthTexture, FloatType, ShaderChunk, Vector4, type PerspectiveCamera, type OrthographicCamera, type Plane, type Camera, type WebGLRenderer, type WebGLRenderTarget } from "three"

interface DepthRenderItem {
  groupOrder: number
  renderOrder: number
  material: { id: number }
  materialVariant: number
  z: number
  id: number
}

/** Conventions shared by explicit depth writers, sampled depth and reflection cameras. */
export class DepthBuffer {
  /** Three r185 changes this flag on first program use, after culling and our oblique projection.
   * Keep the version-specific access here, and establish the convention before either operation. */
  static camera(camera: PerspectiveCamera | OrthographicCamera, reversed: boolean): void {
    if (camera.reversedDepth === reversed) return
    ;(camera as unknown as { _reversedDepth: boolean })._reversedDepth = reversed
    camera.updateProjectionMatrix()
  }

  /** r185 reverses entire render lists, including explicit layer order and material groups.
   * Pre-compensate those keys, so only geometric depth changes direction after its reversal. */
  private static opaque(a: DepthRenderItem, b: DepthRenderItem): number {
    return b.groupOrder - a.groupOrder || b.renderOrder - a.renderOrder || b.material.id - a.material.id
      || b.materialVariant - a.materialVariant || a.z - b.z || b.id - a.id
  }

  private static transparent(a: DepthRenderItem, b: DepthRenderItem): number {
    return b.groupOrder - a.groupOrder || b.renderOrder - a.renderOrder || b.z - a.z || b.id - a.id
  }

  private static readonly renderers = new WeakSet<WebGLRenderer>()
  private static readonly states = new WeakSet<object>()

  /** r185 reverses inequalities, but also complements Always/Never and Equal/NotEqual,
   * and leaves polygon-offset units unchanged (the slope factor is already reversed). Preserve the material's declared semantics.
   * Correct numeric state calls without modifying shared material declarations. */
  static configure(renderer: WebGLRenderer): void {
    if (DepthBuffer.renderers.has(renderer)) return
    DepthBuffer.renderers.add(renderer)
    const render = renderer.render
    renderer.render = (scene, camera: Camera) => {
      if ("updateProjectionMatrix" in camera) DepthBuffer.camera(camera as PerspectiveCamera, renderer.capabilities.reversedDepthBuffer)
      render.call(renderer, scene, camera)
    }
    let restoreOffset: (() => void) | undefined
    const adapt = () => {
      if (renderer.capabilities.reversedDepthBuffer) {
        const gl = renderer.getContext() as WebGL2RenderingContext
        const coverage = Math.min(4, renderer.capabilities.maxSamples)
        const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, gl.SAMPLES) as Int32Array
        if (!Array.from(samples).some(n => n >= coverage)) {
          // Keep the original coverage on hardware without multisampled Float32 depth.
          renderer.state.buffers.depth.setReversed(false)
          renderer.capabilities.reversedDepthBuffer = false
        }
      }
      renderer.setOpaqueSort(renderer.capabilities.reversedDepthBuffer ? DepthBuffer.opaque : null)
      renderer.setTransparentSort(renderer.capabilities.reversedDepthBuffer ? DepthBuffer.transparent : null)
      const state = renderer.state
      if (!renderer.capabilities.reversedDepthBuffer) { restoreOffset?.(); return }
      if (DepthBuffer.states.has(state)) return
      DepthBuffer.states.add(state)
      const depth = state.buffers.depth
      const setFunc = depth.setFunc
      depth.setFunc = value => {
        if (depth.getReversed()) {
          if (value === AlwaysDepth) value = NeverDepth
          else if (value === NeverDepth) value = AlwaysDepth
          else if (value === EqualDepth) value = NotEqualDepth
          else if (value === NotEqualDepth) value = EqualDepth
        }
        setFunc.call(depth, value)
      }
      // Offset is changed only when raster state changes, rather than wrapping every material draw.
      // This context belongs to the renderer; leave material declarations untouched.
      restoreOffset?.()
      const gl = renderer.getContext()
      const polygonOffset = gl.polygonOffset
      const correctedOffset = (factor: number, units: number) => polygonOffset.call(gl, factor, depth.getReversed() ? -units : units)
      gl.polygonOffset = correctedOffset
      restoreOffset = () => { if (gl.polygonOffset === correctedOffset) gl.polygonOffset = polygonOffset }
    }
    adapt()
    renderer.domElement.addEventListener("webglcontextrestored", adapt)
    const dispose = renderer.dispose.bind(renderer)
    renderer.dispose = () => {
      renderer.domElement.removeEventListener("webglcontextrestored", adapt)
      restoreOffset?.()
      dispose()
    }
  }

  private static readonly originals = new WeakMap<WebGLRenderTarget, { texture: DepthTexture | null, resolve: boolean }>()

  /** Allocate Float32 only for sampled depth. Unread targets keep their original format and
   * resolve policy (their depth may still be used by a later draw into that same target).
   * A Float32 depth texture also selects Float32 for Three's multisample depth renderbuffer. */
  static target(target: WebGLRenderTarget, reversed: boolean, sampled = false): void {
    if (reversed && !sampled) return
    if (!reversed) {
      const original = DepthBuffer.originals.get(target)
      if (original) {
        target.dispose()
        target.depthTexture?.dispose()
        target.depthTexture = original.texture
        if (original.texture) {
          original.texture.image.width = target.width
          original.texture.image.height = target.height
          original.texture.needsUpdate = true
        }
        target.resolveDepthBuffer = original.resolve
        DepthBuffer.originals.delete(target)
      }
      return
    }
    if (!target.depthBuffer || target.depthTexture?.type === FloatType) return
    DepthBuffer.originals.set(target, { texture: target.depthTexture, resolve: target.resolveDepthBuffer })
    target.dispose()
    target.depthTexture?.dispose()
    target.depthTexture = new DepthTexture(target.width, target.height, FloatType)
    target.resolveDepthBuffer = sampled
  }

  /** Resolve depth during an opaque draw without resolving or discarding its multisampled colour.
   * The caller owns the current 2D target and resumes drawing into it after taking its depth.
   * Unsupported framebuffer layouts keep the existing separate occlusion draw. */
  static resolveOpaqueDepth(renderer: WebGLRenderer, target: WebGLRenderTarget, area?: Vector4): boolean {
    if (renderer.getRenderTarget() !== target || target.samples <= 0 || target.stencilBuffer ||
      target.textures.length !== 1 || target.depthTexture?.type !== FloatType) return false
    const properties = renderer.properties.get(target) as {
      __webglMultisampledFramebuffer?: WebGLFramebuffer
      __webglFramebuffer?: WebGLFramebuffer | WebGLFramebuffer[]
    }
    const multisampled = properties.__webglMultisampledFramebuffer
    const resolved = properties.__webglFramebuffer
    if (!multisampled || !resolved || Array.isArray(resolved) || multisampled === resolved) return false
    const gl = renderer.getContext() as WebGL2RenderingContext
    try {
      renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, multisampled)
      renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved)
      // Multisample resolve requires identical pixel coordinates in both framebuffers.
      const x = area?.x ?? 0, y = area?.y ?? 0
      const right = x + (area?.z ?? target.width), top = y + (area?.w ?? target.height)
      gl.blitFramebuffer(x, y, right, top, x, y, right, top, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    } finally {
      renderer.state.bindFramebuffer(gl.FRAMEBUFFER, multisampled)
    }
    return true
  }

  /** Lengyel's oblique near plane. Reversed clip space has near z=w, far z=0.
   * The far corner q remains on the original far plane, so the new row is row4 - plane/dot(plane,q).
   * Conventional OpenGL has near z=-w, far z=w and retains its original formula. */
  static clip(camera: PerspectiveCamera, plane: Plane, clip: Vector4, q: Vector4): void {
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const m = camera.projectionMatrix.elements
    if (camera.reversedDepth) {
      q.set(Math.sign(clip.x), Math.sign(clip.y), 0, 1).applyMatrix4(camera.projectionMatrixInverse)
      clip.multiplyScalar(1 / clip.dot(q))
      m[2] = m[3] - clip.x
      m[6] = m[7] - clip.y
      m[10] = m[11] - clip.z
      m[14] = m[15] - clip.w
    } else {
      q.set((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14])
      clip.multiplyScalar(2 / clip.dot(q))
      m[2] = clip.x
      m[6] = clip.y
      m[10] = clip.z + 1
      m[14] = clip.w
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }

  /** r185's hardware PCF branch misses the reversed bias/frustum handling present in its other
   * shadow branches. Install before any program is compiled; both variants use the same chunk,
   * selected by Three's existing USE_REVERSED_DEPTH_BUFFER program key. Idempotent across scenes. */
  static install(): void {
    const chunk = ShaderChunk.shadowmap_pars_fragment
    if (chunk.includes("RR0_REVERSED_PCF")) return
    ShaderChunk.shadowmap_pars_fragment = chunk.replace(
      "shadowCoord.z += shadowBias;",
      `// RR0_REVERSED_PCF
      #ifdef USE_REVERSED_DEPTH_BUFFER
        shadowCoord.z -= shadowBias;
      #else
        shadowCoord.z += shadowBias;
      #endif`
    ).replace(
      "bool frustumTest = inFrustum && shadowCoord.z <= 1.0;",
      `#ifdef USE_REVERSED_DEPTH_BUFFER
        bool frustumTest = inFrustum && shadowCoord.z >= 0.0;
      #else
        bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
      #endif`
    )
  }
}
