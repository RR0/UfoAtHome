import { expect, it, vi } from "vitest"
import { Mesh, MeshLambertMaterial, PlaneGeometry, Texture } from "three"
import { addRidgeCanopy } from "../../../src/render3d/terrain/RidgeCanopy.js"

it("keeps distant crowns on mapped slopes outside the opening and shares terrain imagery", () => {
  const geo = new PlaneGeometry(60000, 60000, 64, 64)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, .25 * p.getX(i))
  geo.computeVertexNormals()
  const map = new Texture()
  const patch = new Mesh(geo, new MeshLambertMaterial({ map }))
  const footprint = { x: 3000, z: 0, half: 600, inner: 2900, texelM: 30 }
  const noop = () => {}
  const ctx = { fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, fill: noop }
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  try {
    addRidgeCanopy(patch, 30000, () => false, true, footprint)
    expect(patch.children).toHaveLength(0)
    addRidgeCanopy(patch, 30000, (x, z, r) => x + r < 3300 && z + r < 0, true, footprint)
    expect(patch.children).toHaveLength(1)
    const trees = patch.children[0] as Mesh<PlaneGeometry, MeshLambertMaterial>
    expect(trees.material.map).toBe(map)
    expect(trees.material.alphaMap?.channel).toBe(1)
    const { position, uv, uv1 } = trees.geometry.attributes
    expect(uv1.count).toBe(uv.count)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      expect(x).toBeGreaterThan(2900)
      expect(x).toBeLessThan(3300)
      expect(position.getZ(i)).toBeLessThan(0)
      expect(uv.getX(i)).toBeCloseTo(.5 + x / 60000, 5)
    }
    const disposed = vi.spyOn(map, "dispose")
    patch.material.dispose()
    expect(disposed).not.toHaveBeenCalled()
  } finally {
    canvas.mockRestore()
  }
})
