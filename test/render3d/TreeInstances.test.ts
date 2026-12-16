import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Scene } from "three"
import { describe, expect, it, vi } from "vitest"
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

  it("keeps different and transparent materials separate, and leaves shared assets alive on failure", () => {
    const { scene, trees, batch, instance, geometry, material } = forest()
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
    expect(trees.every(group => group.children[0].visible)).toBe(true)
    material.transparent = true
    batch.draw(scene, trees, () => expect(instance()).toBeUndefined())
    batch.dispose()
    expect(released).not.toHaveBeenCalled()
  })
})
