import { Box3, Frustum, OrthographicCamera, BoxGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderTarget, type WebGLRenderer } from "three"
import { describe, expect, it, vi } from "vitest"
import { MirrorSystem } from "../../src/render3d/MirrorSystem.js"
import { TreeInstances } from "../../src/render3d/TreeInstances.js"

function forest() {
  const scene = new Scene()
  const geometry = new BoxGeometry()
  const material = new MeshBasicMaterial()
  const trees = [1, 2, 3].map(x => {
    const group = new Group()
    const mesh = new Mesh(geometry, material)
    mesh.userData.sharedModel = true
    mesh.castShadow = true
    mesh.layers.enable(6)
    group.add(mesh)
    group.position.x = x
    scene.add(group)
    return group
  })
  const batch = new TreeInstances()
  const instance = () => scene.children.find(child => child instanceof InstancedMesh) as InstancedMesh
  return { scene, trees, batch, instance, geometry, material }
}

describe("TreeInstances", () => {
  it("draws the same visible parts at their world transforms, including shadows and occlusion", () => {
    const { scene, trees, batch, instance } = forest()
    trees[1].visible = false
    trees[0].children[0].position.y = 5
    batch.draw(scene, trees, () => {
      const mesh = instance()
      expect(mesh.count).toBe(2)
      expect(mesh.castShadow).toBe(true)
      expect(mesh.layers.isEnabled(6)).toBe(true)
      const matrix = new Matrix4()
      mesh.getMatrixAt(0, matrix)
      expect(matrix).toEqual(new Matrix4().makeTranslation(1, 5, 0))
      mesh.getMatrixAt(1, matrix)
      expect(matrix).toEqual(new Matrix4().makeTranslation(3, 0, 0))
      expect(trees[0].children[0].visible).toBe(false)
    })
    expect(instance()).toBeUndefined()
    expect(trees[1].visible).toBe(false)
    expect(trees[0].children[0].visible).toBe(true)
    trees[1].visible = true
    trees[2].position.x = 7
    batch.draw(scene, trees, () => {
      const matrix = new Matrix4()
      instance().getMatrixAt(2, matrix)
      expect(matrix.elements[12]).toBe(7)
    })
  })

  it("draws trees behind the eye in the mirror and restores the original scene", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const eye = new PerspectiveCamera(65, 1, .1, 100)
    const mirrors = new MirrorSystem()
    const glass = new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ name: MirrorSystem.MATERIAL_NAME }))
    glass.position.z = -2
    scene.add(glass)
    mirrors.adopt(glass)
    trees[0].position.set(0, 0, 8)
    trees[1].position.set(0, 0, -8)
    trees[2].position.set(30, 0, 8)
    const sun = new DirectionalLight()
    sun.castShadow = true
    scene.add(sun)
    const updates: boolean[] = []
    const render = vi.fn((world: Scene, camera: PerspectiveCamera) => {
      updates.push(renderer.shadowMap.autoUpdate)
      world.onBeforeRender(renderer, world, camera, geometry, material, trees[0])
      const mesh = instance()
      mesh.onBeforeRender(renderer, world, camera, geometry, material, trees[0])
      expect(mesh.count).toBe(1)
      const matrix = new Matrix4()
      mesh.getMatrixAt(0, matrix)
      expect(matrix).toEqual(trees[0].matrixWorld)
    })
    const renderer = { render, getRenderTarget: () => null, setRenderTarget: vi.fn(),
      capabilities: { reversedDepthBuffer: false },
      shadowMap: { autoUpdate: true }, state: { buffers: { depth: { setMask: vi.fn() } } } } as unknown as WebGLRenderer
    const group = vi.fn((draw: () => void) => batch.draw(scene, trees, draw, eye))
    mirrors.render(renderer, scene, eye, [], false, group)
    expect(render).toHaveBeenCalledOnce()
    expect(instance()).toBeUndefined()
    expect(trees.every(tree => tree.visible && tree.children[0].visible)).toBe(true)
    sun.shadow.map = new WebGLRenderTarget()
    mirrors.render(renderer, scene, eye, [], false, group)
    expect(updates).toEqual([true, false])
    expect(renderer.shadowMap.autoUpdate).toBe(true)
    glass.visible = false
    mirrors.render(renderer, scene, eye, [], false, group)
    expect(group).toHaveBeenCalledTimes(2)
  })

  it("selects different instances on opposite cube faces, retaining offscreen shadow casters", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const before = scene.onBeforeRender = vi.fn()
    const camera = new PerspectiveCamera(80, 1, .1, 100)
    const renderer = {} as WebGLRenderer
    trees[0].position.z = 10
    trees[1].position.z = -10
    trees[2].position.z = -20
    // The light sees all three, even when the eye turns away.
    const light = camera.clone()
    light.position.z = 30
    light.updateMatrixWorld()
    const render = () => {
      scene.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      const mesh = instance()
      mesh.onBeforeShadow(renderer, scene, camera, light, geometry, material, trees[0])
      expect(mesh.count).toBe(3)
      mesh.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      return mesh.count
    }
    batch.draw(scene, trees, () => {
      expect(scene.matrixWorldAutoUpdate).toBe(false)
      expect(render()).toBe(2)
      camera.rotation.y = Math.PI
      camera.updateMatrixWorld()
      expect(render()).toBe(1)
      const matrix = new Matrix4()
      instance().getMatrixAt(0, matrix)
      expect(matrix.elements[14]).toBe(10)
      camera.layers.set(1)
      expect(render()).toBe(0)
      trees[0].children[0].layers.enable(1)
      expect(render()).toBe(1)
    })
    expect(before).toHaveBeenCalledTimes(4)
    expect(scene.onBeforeRender).toBe(before)
    expect(scene.matrixWorldAutoUpdate).toBe(true)
    expect(trees.every(tree => tree.visible)).toBe(true)
  })

  it("culls trees outside a cube face's scissor without cropping their shadows", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const camera = new PerspectiveCamera(-90, 1, .1, 100)
    const target = new WebGLRenderTarget(120, 120)
    target.viewport.set(10, 10, 100, 100)
    target.scissor.set(60, 60, 50, 50)
    target.scissorTest = true
    const renderer = { getRenderTarget: () => target } as WebGLRenderer
    trees[0].position.set(-5, -5, -10)
    trees[1].position.set(5, -5, -10)
    trees[2].position.set(-5, 5, -10)
    batch.draw(scene, trees, () => {
      const mesh = instance()
      scene.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      mesh.onBeforeShadow(renderer, scene, camera, camera, geometry, material, trees[0])
      expect(mesh.count).toBe(3)
      mesh.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      expect(mesh.count).toBe(1)
      const matrix = new Matrix4()
      mesh.getMatrixAt(0, matrix)
      expect(matrix).toEqual(trees[0].matrixWorld)
      target.scissorTest = false
      scene.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      mesh.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      expect(mesh.count).toBe(3)
    })
  })

  it("trims only the tail outside each light, never rewriting the eye's instance buffer", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const eye = new PerspectiveCamera(80, 1, .1, 100)
    const light = new PerspectiveCamera(60, 1, .1, 15)
    const renderer = {} as WebGLRenderer
    trees[0].position.set(0, 0, -10)
    trees[1].position.set(0, 0, -20)
    trees[2].position.set(0, 0, 10)
    batch.draw(scene, trees, () => {
      scene.onBeforeRender(renderer, scene, eye, geometry, material, trees[0])
      const mesh = instance()
      const uploaded = mesh.instanceMatrix.array.slice()
      const count = () => {
        light.updateMatrixWorld()
        mesh.onBeforeShadow(renderer, scene, eye, light, geometry, material, trees[0])
        return mesh.count
      }
      expect(count()).toBe(1)
      light.rotation.y = Math.PI
      expect(count()).toBe(3)
      light.rotation.y = Math.PI / 2
      expect(count()).toBe(0)
      mesh.onBeforeRender(renderer, scene, eye, geometry, material, trees[0])
      expect(mesh.count).toBe(2)
      expect(mesh.instanceMatrix.array).toEqual(uploaded)
      trees[2].children[0].frustumCulled = false
      expect(count()).toBe(3)
    })
  })

  it("skips empty reflection batches only when the shadow pass can reuse its maps", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const face = new PerspectiveCamera(90, 1, .1, 100)
    for (const tree of trees) tree.position.z = 10
    const shadows = { autoUpdate: false, needsUpdate: false }
    const renderer = { shadowMap: shadows, getRenderTarget: () => ({ isWebGLCubeRenderTarget: true }) } as unknown as WebGLRenderer
    batch.draw(scene, trees, () => {
      const mesh = instance()
      const renderFace = (yaw: number) => {
        face.rotation.y = yaw
        face.updateMatrixWorld()
        scene.onBeforeRender(renderer, scene, face, geometry, material, trees[0])
      }
      const version = mesh.instanceMatrix.version
      renderFace(0)
      expect(mesh.visible).toBe(false)
      expect(mesh.instanceMatrix.version).toBe(version)
      renderFace(Math.PI)
      expect(mesh.visible).toBe(true)
      mesh.onBeforeRender(renderer, scene, face, geometry, material, trees[0])
      expect(mesh.count).toBe(3)
      renderFace(0)
      expect(mesh.visible).toBe(false)
      shadows.needsUpdate = true
      renderFace(0)
      expect(mesh.visible).toBe(true)
      mesh.onBeforeShadow(renderer, scene, face, new PerspectiveCamera(90, 1, .1, 100), geometry, material, trees[0])
      expect(mesh.count).toBe(0)
    })
  })

  it("clusters offscreen shadow casters without trusting an old light direction", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const eye = new PerspectiveCamera(80, 1, .1, 100)
    const light = new OrthographicCamera(-12, 12, 12, -12, .1, 100)
    const renderer = {} as WebGLRenderer
    trees[0].position.z = -10
    trees[1].position.z = 10
    trees[2].position.set(100, 0, 10)
    const render = (x: number) => {
      let count = 0
      light.position.set(x, 0, 30)
      light.updateMatrixWorld()
      batch.draw(scene, trees, () => {
        scene.onBeforeRender(renderer, scene, eye, geometry, material, trees[0])
        const mesh = instance()
        mesh.onBeforeShadow(renderer, scene, eye, light, geometry, material, trees[0])
        count = mesh.count
        const matrix = new Matrix4()
        mesh.getMatrixAt(count - 1, matrix)
        expect(matrix).toEqual(trees[x ? 2 : 1].matrixWorld)
        mesh.onBeforeRender(renderer, scene, eye, geometry, material, trees[0])
        expect(mesh.count).toBe(1)
        mesh.getMatrixAt(0, matrix)
        expect(matrix).toEqual(trees[0].matrixWorld)
      })
      return count
    }
    render(0)
    expect(render(0)).toBe(2)
    expect(render(100)).toBe(3)
    expect(render(100)).toBe(2)
  })

  it("clips only unused margins of the eye and keeps depth selection per instance", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const eye = new PerspectiveCamera(60, 1, .1, 200)
    const probe = eye.clone()
    const renderer = {} as WebGLRenderer
    trees[0].position.set(0, 0, -100)
    trees[1].position.set(0, 45, -100)
    trees[2].position.set(0, 36.9, -100)
    trees[2].rotation.z = Math.PI / 4 // A corner just inside the 20 degree edge.
    trees[0].children[0].layers.enable(1)
    const count = (camera: PerspectiveCamera) => {
      scene.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      const mesh = instance()
      mesh.onBeforeShadow(renderer, scene, camera, camera, geometry, material, trees[0])
      expect(mesh.count).toBe(3)
      mesh.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      return mesh.count
    }
    batch.draw(scene, trees, () => {
      expect(count(eye)).toBe(2)
      expect(count(probe)).toBe(3)
      eye.layers.set(1)
      expect(count(eye)).toBe(1)
      trees[2].children[0].layers.enable(1)
      expect(count(eye)).toBe(2)
    }, eye, Math.PI / 9)
  })

  it("keeps shadow and layer variants separate and skips batches hidden by the current pass", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const camera = new PerspectiveCamera()
    const renderer = {} as WebGLRenderer
    const part = trees[1].children[0]
    part.castShadow = false
    const check = () => batch.draw(scene, trees, () => {
      const mesh = instance()
      expect(mesh.count).toBe(2)
      expect(part.visible).toBe(true)
      mesh.visible = false
      const version = mesh.instanceMatrix.version
      scene.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      expect(mesh.instanceMatrix.version).toBe(version)
      mesh.visible = true
      scene.onBeforeRender(renderer, scene, camera, geometry, material, trees[0])
      expect(mesh.instanceMatrix.version).toBeGreaterThan(version)
    })
    check()
    part.castShadow = true
    part.layers.enable(2)
    check()
  })

  it("keeps different and transparent materials separate, and leaves shared assets alive on failure", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
    const before = scene.onBeforeRender
    const released = vi.fn()
    geometry.addEventListener("dispose", released)
    material.addEventListener("dispose", released)
    ;(trees[0].children[0] as Mesh).material = material.clone()
    expect(() => batch.draw(scene, trees, () => {
      expect(instance().count).toBe(2)
      expect(trees[0].children[0].visible).toBe(true)
      throw Error("interrupted")
    })).toThrow("interrupted")
    expect(instance()).toBeUndefined()
    expect(trees.every(group => group.visible && group.children[0].visible)).toBe(true)
    expect(scene.onBeforeRender).toBe(before)
    expect(scene.matrixWorldAutoUpdate).toBe(true)
    material.transparent = true
    batch.draw(scene, trees, () => expect(instance()).toBeUndefined())
    batch.dispose()
    expect(released).not.toHaveBeenCalled()
  })
})


it("retains the original shadow-prefix selection under affine instance transforms", () => {
  const geometry = new BoxGeometry(3, 5, 7)
  geometry.translate(2, -1, 3)
  geometry.computeBoundingBox()
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial(), 16)
  const batch = new TreeInstances() as unknown as { shadowCount(mesh: InstancedMesh, n: number, camera: OrthographicCamera): number }
  const camera = new OrthographicCamera(-12, 12, 12, -12, .1, 100)
  const matrix = new Matrix4(), world = new Matrix4(), box = new Box3(), frustum = new Frustum()
  for (let trial = 0; trial < 80; trial++) {
    camera.position.set(Math.sin(trial) * 25, 20, Math.cos(trial) * 25)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    mesh.position.set(Math.sin(trial * .3), 0, 2)
    mesh.rotation.set(.2, trial * .01, -.1)
    mesh.updateMatrixWorld()
    for (let i = 0; i < 16; i++) {
      matrix.makeRotationFromEuler(mesh.rotation)
      matrix.elements[4] += Math.sin(i + trial) * .3
      matrix.scale(mesh.scale.set(1 + i * .1, .2 + (i % 3), 1.7))
      matrix.setPosition((i - 8) * 4, Math.sin(i + trial) * 8, Math.cos(i * trial) * 25)
      mesh.setMatrixAt(i, matrix)
    }
    frustum.setFromProjectionMatrix(world.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth)
    let expected = 16
    while (expected) {
      mesh.getMatrixAt(expected - 1, matrix)
      matrix.premultiply(mesh.matrixWorld)
      box.copy(geometry.boundingBox!).applyMatrix4(matrix).expandByScalar(.01)
      if (frustum.intersectsBox(box)) break
      expected--
    }
    expect(batch.shadowCount(mesh, 16, camera)).toBe(expected)
  }
  mesh.dispose()
  geometry.dispose()
})
