import { Bone, BoxGeometry, Float32BufferAttribute, Group, MeshBasicMaterial, Raycaster, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { PosedPicking } from "../../src/render3d/PosedPicking.js"

describe("PosedPicking", () => {
  const figure = () => {
    const geometry = new BoxGeometry(0.4, 1.8, 0.4).translate(0, 0.9, 0)
    const count = geometry.attributes.position.count
    geometry.setAttribute("skinIndex", new Uint16BufferAttribute(new Array(count * 4).fill(0), 4))
    geometry.setAttribute("skinWeight", new Float32BufferAttribute(Array.from({ length: count * 4 }, (_, i) => i % 4 === 0 ? 1 : 0), 4))
    const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial())
    const hips = new Bone()
    mesh.add(hips)
    mesh.bind(new Skeleton([hips]))
    const root = new Group().add(mesh)
    root.updateMatrixWorld(true)
    return { root, mesh, hips }
  }
  const hit = (root: Group, x: number, y: number) => {
    const raycaster = new Raycaster(new Vector3(x, y, 5), new Vector3(0, 0, -1))
    PosedPicking.pointWith(raycaster)
    return raycaster.intersectObject(root, true).length > 0
  }

  it("finds someone where their bones have taken them, and no longer where they were measured", () => {
    const { root, mesh, hips } = figure()
    // Measured at rest, as sizing a model does.
    mesh.computeBoundingBox()
    const measured = mesh.boundingBox!.clone()
    PosedPicking.follow(root)
    expect(hit(root, 0, 1.6)).toBe(true)
    hips.position.set(2, 0.5, 0)
    root.updateMatrixWorld(true)
    expect(hit(root, 2, 2.1)).toBe(true)
    expect(hit(root, 0, 1.6)).toBe(false)
    // Lying down, the head is a whole height away on the side.
    hips.rotation.z = Math.PI / 2
    root.updateMatrixWorld(true)
    expect(hit(root, 0.3, 0.5)).toBe(true)
    // What sizes are read from is as it was.
    expect(mesh.boundingBox!.equals(measured)).toBe(true)
  })

  it("is found at the size the figure is drawn", () => {
    const { root, hips } = figure()
    PosedPicking.follow(root)
    root.scale.setScalar(3)
    hips.position.x = 1
    root.updateMatrixWorld(true)
    expect(hit(root, 3, 5)).toBe(true)
    expect(hit(root, 1, 5)).toBe(false)
  })
})
