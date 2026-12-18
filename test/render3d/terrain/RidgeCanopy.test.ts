import { afterEach, describe, expect, it, vi } from "vitest"
import { Mesh, MeshLambertMaterial, PlaneGeometry } from "three"
import { addRidgeCanopy } from "../../../src/render3d/terrain/RidgeCanopy.js"

function ground(slope: number) {
  const geo = new PlaneGeometry(1800, 1800, 64, 64)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, slope * Math.max(0, 120 - Math.abs(p.getX(i) - 450)))
  return new Mesh(geo, new MeshLambertMaterial())
}

afterEach(() => { vi.restoreAllMocks() })

describe("Ridge canopy", () => {
  it("skips flat terrain and distant patches", () => {
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    const plain = ground(0), mountain = ground(1)
    addRidgeCanopy(plain, 900, () => true)
    addRidgeCanopy(mountain, 3000, () => true)
    addRidgeCanopy(mountain, 900)
    expect(plain.children).toHaveLength(0)
    expect(mountain.children).toHaveLength(0)
    expect(canvas).not.toHaveBeenCalled()
  })

  it("batches cutouts along the visible ridge and releases their atlas", () => {
    const noop = () => {}
    const context = { fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, fill: noop }
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D)
    const patch = ground(.6)
    addRidgeCanopy(patch, 900, () => true)
    expect(patch.children).toHaveLength(1)
    const trees = patch.children[0] as Mesh<PlaneGeometry, MeshLambertMaterial>
    const p = trees.geometry.attributes.position
    expect(p.count).toBeLessThanOrEqual(1200)
    for (let i = 0; i < p.count; i += 4) {
      const centre = (p.getX(i) + p.getX(i + 2)) / 2
      expect(centre).toBeGreaterThan(330)
      expect(centre).toBeLessThan(456)
    }
    // Transparent edges must blend over the more distant trees already drawn.
    const index = trees.geometry.index!
    let previous = Infinity
    for (let k = 0; k < index.count; k += 6) {
      const i = index.getX(k)
      const distance = Math.hypot(p.getX(i) + p.getX(i + 2), p.getZ(i) + p.getZ(i + 2)) / 2
      expect(distance).toBeLessThanOrEqual(previous + .001)
      previous = distance
    }
    const dispose = vi.spyOn(trees.material.map!, "dispose")
    patch.material.dispose()
    expect(dispose).toHaveBeenCalledOnce()
    expect(patch.children).toHaveLength(0)
  })
})
