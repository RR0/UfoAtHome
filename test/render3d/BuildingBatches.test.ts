import { BatchedMesh, BoxGeometry, Color, Matrix4, Mesh, MeshLambertMaterial, Scene } from "three"
import { expect, it, vi } from "vitest"
import { BuildingBatches } from "../../src/render3d/BuildingBatches.js"

it("reuses the probe geometry with current transforms and colours, restoring the originals on failure", () => {
  const scene = new Scene()
  const buildings = new BuildingBatches()
  const roofs = Array.from({ length: 10 }, (_, i) => {
    const roof = new Mesh(new BoxGeometry(), new MeshLambertMaterial({ color: new Color(i / 10, .2, .4) }))
    roof.name = "decor-roof"
    roof.castShadow = roof.receiveShadow = true
    roof.position.x = i
    scene.add(roof)
    return roof
  })
  roofs[8].visible = false
  roofs[9].material.transparent = true
  const batch = () => scene.children.find(o => o instanceof BatchedMesh) as BatchedMesh
  const released = vi.fn()
  scene.updateMatrixWorld()
  let first: BatchedMesh
  buildings.draw(scene, roofs, () => {
    first = batch()
    first.geometry.addEventListener("dispose", released)
    expect(first.instanceCount).toBe(8)
    expect(roofs[3].visible).toBe(false)
    expect(roofs[9].visible).toBe(true)
    const colour = new Color()
    first.getColorAt(3, colour)
    expect(colour.r).toBeCloseTo(.3)
    expect(colour.b).toBeCloseTo(.4)
  })
  roofs[2].position.z = -4
  scene.updateMatrixWorld()
  expect(() => buildings.draw(scene, roofs, () => {
    expect(batch()).toBe(first)
    const matrix = new Matrix4()
    batch().getMatrixAt(2, matrix)
    expect(matrix).toEqual(roofs[2].matrixWorld)
    throw Error("interrupted")
  })).toThrow("interrupted")
  expect(batch()).toBeUndefined()
  expect(roofs.every((roof, i) => roof.visible === (i !== 8))).toBe(true)
  buildings.dispose()
  expect(released).toHaveBeenCalledOnce()
})
