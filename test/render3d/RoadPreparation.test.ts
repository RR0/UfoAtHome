import { describe, expect, it, vi } from "vitest"
import {
  BufferAttribute, BufferGeometry, DepthTexture, DirectionalLight, Float32BufferAttribute, GreaterEqualCompare, Group,
  Mesh, MeshLambertMaterial, PCFShadowMap, type Camera, PerspectiveCamera, Scene, WebGLRenderTarget, type WebGLRenderer
} from "three"
import { RoadPreparation } from "../../src/render3d/RoadPreparation.js"

function fixture() {
  const scene = new Scene(), roads = new Group(), camera = new PerspectiveCamera()
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([
    -1, 0, -2, 0, 0, -2, 1, 0, -2, -1, 0, -1, 0, 0, -1, 1, 0, -1
  ]), 3))
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(18).fill(1), 3))
  geometry.setAttribute("trackWear", new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0]), 1))
  geometry.setIndex(new BufferAttribute(new Uint32Array([3, 4, 5, 0, 1, 2]), 1))
  geometry.setDrawRange(0, 6)
  const material = new MeshLambertMaterial({ transparent: true, opacity: .45 })
  const mesh = new Mesh(geometry, material)
  mesh.receiveShadow = true
  roads.add(mesh); scene.add(roads)
  const light = new DirectionalLight()
  light.castShadow = true
  light.position.set(5, 6, 7)
  scene.add(light); scene.updateMatrixWorld(true)
  const previous = new WebGLRenderTarget(8, 8), targets: WebGLRenderTarget[] = [], preparedScenes: Scene[] = []
  const native = {
    capabilities: { reversedDepthBuffer: true },
    shadowMap: { type: PCFShadowMap, autoUpdate: true, needsUpdate: true },
    autoClear: false,
    getRenderTarget: () => previous, getActiveCubeFace: () => 2, getActiveMipmapLevel: () => 1,
    setRenderTarget: vi.fn((target: WebGLRenderTarget) => { if (target !== previous) targets.push(target) }),
    render: vi.fn((subject: Scene, _camera?: Camera) => { preparedScenes.push(subject) })
  }
  const renderer = native as unknown as WebGLRenderer, cache = new WeakMap<object, Set<string>>()
  const owner = new RoadPreparation(renderer, scene, camera, roads, cache, [4, 0])
  return { owner, native, renderer, scene, roads, camera, geometry, material, mesh, light, previous, targets, preparedScenes }
}

describe("road raster preparation", () => {
  it("uses a small owned triangle and typed temporary shadows without editing the world", () => {
    const f = fixture(), materialDispose = vi.spyOn(f.material, "dispose"), geometryDispose = vi.spyOn(f.geometry, "dispose")
    const positions = f.geometry.getAttribute("position").array.slice(), matrix = f.light.matrixWorld.clone()
    const ownDisposal = vi.fn(), depthDisposal = vi.fn()
    f.native.render.mockImplementation(subject => {
      const proxy = subject.children.find(child => child instanceof Mesh) as Mesh
      const light = subject.children.find(child => child instanceof DirectionalLight) as DirectionalLight
      expect(proxy.geometry.getAttribute("position").count).toBe(3)
      expect(proxy.geometry.getAttribute("position").array).toEqual(positions.slice(9, 18))
      expect(proxy.geometry.index!.array).toEqual(new Uint32Array([0, 1, 2]))
      expect(proxy.material).toBe(f.material)
      expect(proxy.receiveShadow).toBe(true)
      expect(light).not.toBe(f.light)
      expect(light.shadow.map!.depthTexture!.compareFunction).toBe(GreaterEqualCompare)
      expect(f.light.shadow.map).toBeNull()
      if (!ownDisposal.mock.calls.length && f.native.render.mock.calls.length === 1) {
        proxy.geometry.addEventListener("dispose", ownDisposal)
        light.shadow.map!.depthTexture!.addEventListener("dispose", depthDisposal)
      }
    })
    const program = {}
    f.owner.prepare(f.material, program)
    f.owner.prepare(f.material, program)
    expect(f.native.render).toHaveBeenCalledTimes(2)
    expect(f.targets.map(target => [target.width, target.height, target.samples])).toEqual([[1, 1, 4], [1, 1, 0]])
    expect(ownDisposal).toHaveBeenCalledOnce()
    expect(depthDisposal).toHaveBeenCalled()
    expect(geometryDispose).not.toHaveBeenCalled()
    expect(materialDispose).not.toHaveBeenCalled()
    expect(f.geometry.getAttribute("position").array).toEqual(positions)
    expect(f.geometry.drawRange).toEqual({ start: 0, count: 6 })
    expect(f.mesh.parent).toBe(f.roads)
    expect(f.light.parent).toBe(f.scene)
    expect(f.light.matrixWorld).toEqual(matrix)
    expect(f.native.autoClear).toBe(false)
    expect(f.native.shadowMap).toMatchObject({ autoUpdate: true, needsUpdate: true })
    expect(f.native.setRenderTarget).toHaveBeenLastCalledWith(f.previous, 2, 1)
  })

  it("keeps light children out of the temporary picture and preserves existing shadow maps", () => {
    const f = fixture(), map = new WebGLRenderTarget(1, 1)
    map.depthTexture = new DepthTexture(1, 1)
    map.depthTexture.compareFunction = GreaterEqualCompare
    f.light.shadow.map = map
    const child = new Mesh(f.geometry, f.material)
    f.light.add(child)
    const dispose = vi.spyOn(map, "dispose")
    f.native.render.mockImplementation(subject => {
      const light = subject.children.find(object => object instanceof DirectionalLight) as DirectionalLight
      expect(light).not.toBe(f.light)
      expect(light.children).toHaveLength(0)
      expect(light.shadow.map).toBe(map)
    })
    f.owner.prepare(f.material, {})
    expect(f.light.children).toEqual([child])
    expect(dispose).not.toHaveBeenCalled()
  })

  it("isolates camera updates made by the renderer", () => {
    const f = fixture(), projection = f.camera.projectionMatrix.clone(), world = f.camera.matrixWorld.clone()
    f.native.render.mockImplementation((_subject, camera) => {
      expect(camera).not.toBe(f.camera)
      camera!.position.set(9, 8, 7)
      camera!.updateMatrixWorld(true)
      camera!.projectionMatrix.makeScale(2, 2, 2)
    })
    f.owner.prepare(f.material, {})
    expect(f.camera.position.toArray()).toEqual([0, 0, 0])
    expect(f.camera.projectionMatrix).toEqual(projection)
    expect(f.camera.matrixWorld).toEqual(world)
  })

  it("prepares a different input layout even when it shares the linked program", () => {
    const f = fixture(), program = {}
    f.owner.prepare(f.material, program)
    f.geometry.setAttribute("trackWear", new BufferAttribute(new Uint8Array([0, 255, 0, 0, 255, 0]), 1, true))
    f.owner.prepare(f.material, program)
    expect(f.native.render).toHaveBeenCalledTimes(4)
    const subject = f.preparedScenes.at(-1)!
    const proxy = subject.children.find(child => child instanceof Mesh) as Mesh
    expect(proxy.geometry.getAttribute("trackWear").array).toBeInstanceOf(Uint8Array)
    expect(proxy.geometry.getAttribute("trackWear").normalized).toBe(true)
  })

  it("restores render state and permits a retry after a failed draw", () => {
    const f = fixture(), program = {}
    f.native.render.mockImplementationOnce(() => { throw Error("aborted draw") })
    expect(() => f.owner.prepare(f.material, program)).toThrow("aborted draw")
    expect(f.native.autoClear).toBe(false)
    expect(f.native.shadowMap).toMatchObject({ autoUpdate: true, needsUpdate: true })
    expect(f.native.setRenderTarget).toHaveBeenLastCalledWith(f.previous, 2, 1)
    expect(f.light.shadow.map).toBeNull()
    f.owner.prepare(f.material, program)
    expect(f.native.render).toHaveBeenCalledTimes(3)
  })

  it("retains normal rendering for specialised attribute classes", () => {
    const f = fixture()
    f.geometry.setAttribute("position", new Float32BufferAttribute(f.geometry.getAttribute("position").array, 3))
    f.owner.prepare(f.material, {})
    expect(f.native.render).not.toHaveBeenCalled()
    expect(f.geometry.drawRange).toEqual({ start: 0, count: 6 })
  })
})
