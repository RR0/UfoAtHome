import { describe, expect, it, vi } from "vitest"
import { AlwaysDepth, NeverDepth, EqualDepth, NotEqualDepth, FloatType, DepthTexture, UnsignedIntType, type WebGLRenderer, Scene, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget } from "three"
import { DepthBuffer } from "../../src/render3d/DepthBuffer.js"

describe("depth conventions", () => {
  for (const reversed of [false, true]) {
    it(`clips an oblique near plane without changing its perspective, reversed=${reversed}`, () => {
      const camera = new PerspectiveCamera(65, 1.5, 0.1, 100000)
      DepthBuffer.camera(camera, reversed)
      const original = camera.projectionMatrix.clone()
      const plane = new Plane(new Vector3(0.2, 0.1, -1), -5).normalize()
      DepthBuffer.clip(camera, plane, new Vector4(), new Vector4())
      for (const [x, y] of [[0, 0], [1, 0], [-1, 1]]) {
        const point = new Vector3(x, y, 0.2 * x + 0.1 * y - 5)
        const on = point.clone().applyMatrix4(camera.projectionMatrix)
        expect(on.z).toBeCloseTo(reversed ? 1 : -1, 10)
        const before = point.clone().applyMatrix4(original)
        expect(on.x).toBeCloseTo(before.x, 12)
        expect(on.y).toBeCloseTo(before.y, 12)
        const inside = point.clone().addScaledVector(plane.normal, 0.1).applyMatrix4(camera.projectionMatrix)
        const outside = point.clone().addScaledVector(plane.normal, -0.1).applyMatrix4(camera.projectionMatrix)
        if (reversed) {
          expect(inside.z).toBeLessThan(1)
          expect(outside.z).toBeGreaterThan(1)
        } else {
          expect(inside.z).toBeGreaterThan(-1)
          expect(outside.z).toBeLessThan(-1)
        }
        expect(on.applyMatrix4(camera.projectionMatrixInverse).distanceTo(point)).toBeLessThan(1e-10)
      }
    })
  }

  it("repairs a copied camera's depth convention before its projection is updated", () => {
    const source = new PerspectiveCamera(60, 2, 0.1, 100000)
    DepthBuffer.camera(source, true)
    const copy = new PerspectiveCamera().copy(source)
    DepthBuffer.camera(copy, source.reversedDepth)
    copy.updateProjectionMatrix()
    expect(copy.projectionMatrix.elements).toEqual(source.projectionMatrix.elements)
    const near = new Vector3(0, 0, -source.near).applyMatrix4(copy.projectionMatrix)
    const far = new Vector3(0, 0, -source.far).applyMatrix4(copy.projectionMatrix)
    expect(near.z).toBeCloseTo(1, 12)
    expect(far.z).toBeCloseTo(0, 12)
  })

  it("keeps fallback targets and MSAA coverage, and resolves only sampled depth", () => {
    const fallback = new WebGLRenderTarget(32, 24, { samples: 4, resolveDepthBuffer: false })
    DepthBuffer.target(fallback, false)
    expect(fallback.depthTexture).toBeNull()
    for (const sampled of [false, true]) {
      const target = new WebGLRenderTarget(32, 24, { samples: 4 })
      DepthBuffer.target(target, true, sampled)
      if (sampled) expect(target.depthTexture?.type).toBe(FloatType)
      else expect(target.depthTexture).toBeNull()
      expect(target.samples).toBe(4)
      expect(target.resolveDepthBuffer).toBe(true)
      const texture = target.depthTexture
      DepthBuffer.target(target, true, sampled)
      expect(target.depthTexture).toBe(texture)
      target.dispose()
    }
    fallback.dispose()
  })
})


describe("Three r185 depth adapter", () => {
  function fixture(samples = [4]) {
    let reversed = true
    const setFunc = vi.fn((_value: number) => {})
    const polygonOffset = vi.fn((_factor: number, _units: number) => {})
    const gl = { RENDERBUFFER: 1, DEPTH_COMPONENT32F: 2, SAMPLES: 3,
      getInternalformatParameter: () => new Int32Array(samples), polygonOffset }
    const native = { capabilities: { reversedDepthBuffer: true, maxSamples: 4 },
      getContext: () => gl,
      state: { buffers: { depth: { setFunc, getReversed: () => reversed, setReversed: vi.fn((value: boolean) => { reversed = value }) } } },
      domElement: document.createElement("canvas"),
      render: vi.fn(), dispose: vi.fn(), setOpaqueSort: vi.fn(), setTransparentSort: vi.fn() }
    return { native, gl, setFunc, polygonOffset, renderer: native as unknown as WebGLRenderer }
  }

  it("preserves unconditional/equality semantics and offset units in either active convention", () => {
    const { native, gl, setFunc, polygonOffset, renderer } = fixture()
    DepthBuffer.configure(renderer)
    for (const [declared, passed] of [[AlwaysDepth, NeverDepth], [NeverDepth, AlwaysDepth], [EqualDepth, NotEqualDepth], [NotEqualDepth, EqualDepth]] as const) {
      native.state.buffers.depth.setFunc(declared)
      expect(setFunc).toHaveBeenLastCalledWith(passed)
    }
    gl.polygonOffset(2, -4)
    expect(polygonOffset).toHaveBeenLastCalledWith(2, 4)
    native.state.buffers.depth.setReversed(false)
    native.state.buffers.depth.setFunc(AlwaysDepth)
    expect(setFunc).toHaveBeenLastCalledWith(AlwaysDepth)
    gl.polygonOffset(2, -4)
    expect(polygonOffset).toHaveBeenLastCalledWith(2, -4)
    renderer.dispose()
    expect(gl.polygonOffset).toBe(polygonOffset)
  })

  it("prepares the camera before culling and retains an already clipped projection", () => {
    const { native, renderer } = fixture()
    const camera = new PerspectiveCamera(60, 1, 0.1, 100000)
    native.render.mockImplementation(() => { expect(camera.reversedDepth).toBe(true) })
    DepthBuffer.configure(renderer)
    renderer.render(new Scene(), camera)
    DepthBuffer.clip(camera, new Plane(new Vector3(0, 0, -1), -5), new Vector4(), new Vector4())
    const matrix = [...camera.projectionMatrix.elements]
    renderer.render(new Scene(), camera)
    expect(camera.projectionMatrix.elements).toEqual(matrix)
    const installs = native.setOpaqueSort.mock.calls.length
    DepthBuffer.configure(renderer)
    expect(native.setOpaqueSort).toHaveBeenCalledTimes(installs)
    renderer.dispose()
    native.domElement.dispatchEvent(new Event("webglcontextrestored"))
    expect(native.setOpaqueSort).toHaveBeenCalledTimes(installs)
  })

  it("reinstalls context state without applying an offset correction twice", () => {
    const { native, gl, polygonOffset, renderer } = fixture()
    DepthBuffer.configure(renderer)
    native.state = fixture().native.state
    native.domElement.dispatchEvent(new Event("webglcontextrestored"))
    gl.polygonOffset(2, -4)
    expect(polygonOffset).toHaveBeenLastCalledWith(2, 4)
    renderer.dispose()
    expect(gl.polygonOffset).toBe(polygonOffset)
  })

  it("falls back rather than reducing four-sample coverage when Float32 cannot support it", () => {
    const { native, renderer } = fixture([2])
    DepthBuffer.configure(renderer)
    expect(renderer.capabilities.reversedDepthBuffer).toBe(false)
    expect(native.state.buffers.depth.setReversed).toHaveBeenCalledWith(false)
    expect(native.setOpaqueSort).toHaveBeenCalledWith(null)
    renderer.dispose()
  })

  it("restores the original depth resource if a restored context needs the fallback", () => {
    const old = new DepthTexture(32, 24, UnsignedIntType)
    const target = new WebGLRenderTarget(32, 24, { depthTexture: old, resolveDepthBuffer: true })
    DepthBuffer.target(target, true, true)
    target.setSize(64, 48)
    DepthBuffer.target(target, false)
    expect(target.depthTexture).toBe(old)
    expect(old.image.width).toBe(64)
    expect(old.image.height).toBe(48)
    expect(target.resolveDepthBuffer).toBe(true)
    target.dispose()
  })
})

describe("opaque depth capture", () => {
  it("keeps the separate occlusion pass when no independent multisample framebuffer exists", () => {
    const target = new WebGLRenderTarget(32, 32, { samples: 4 })
    target.depthTexture = new DepthTexture(32, 32, FloatType)
    const getContext = vi.fn()
    const renderer = { getRenderTarget: () => target, properties: { get: () => ({}) }, getContext } as unknown as WebGLRenderer
    expect(DepthBuffer.resolveOpaqueDepth(renderer, target)).toBe(false)
    expect(getContext).not.toHaveBeenCalled()
    target.depthTexture.dispose()
    target.dispose()
  })

  it("restores the drawing framebuffer even when the depth blit fails", () => {
    const target = new WebGLRenderTarget(32, 32, { samples: 4 })
    target.depthTexture = new DepthTexture(32, 32, FloatType)
    const multisampled = {}, resolved = {}
    const bindFramebuffer = vi.fn()
    const gl = { READ_FRAMEBUFFER: 1, DRAW_FRAMEBUFFER: 2, FRAMEBUFFER: 3, DEPTH_BUFFER_BIT: 4, NEAREST: 5,
      blitFramebuffer: vi.fn(() => { throw Error("Depth copy failed") }) }
    const renderer = { getRenderTarget: () => target, getContext: () => gl,
      properties: { get: () => ({ __webglMultisampledFramebuffer: multisampled, __webglFramebuffer: resolved }) },
      state: { bindFramebuffer } } as unknown as WebGLRenderer
    expect(() => DepthBuffer.resolveOpaqueDepth(renderer, target, new Vector4(2, 4, 13, 16))).toThrow("Depth copy failed")
    expect(gl.blitFramebuffer).toHaveBeenCalledWith(2, 4, 15, 20, 2, 4, 15, 20, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    expect(bindFramebuffer).toHaveBeenLastCalledWith(gl.FRAMEBUFFER, multisampled)
    target.depthTexture.dispose()
    target.dispose()
  })
})
