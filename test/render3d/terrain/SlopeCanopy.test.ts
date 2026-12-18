import { afterEach, expect, it, vi } from "vitest"
import { Mesh, MeshLambertMaterial, PlaneGeometry } from "three"
import { addRidgeCanopy } from "../../../src/render3d/terrain/RidgeCanopy.js"

afterEach(() => { vi.restoreAllMocks() })

it("extends the same ridge batch only on confirmed woodland", () => {
  const noop = () => {}
  const context = {
    fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, fill: noop
  }
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D)
  function build(cover?: (x: number, z: number, radius: number) => boolean, slopes = true) {
    const geo = new PlaneGeometry(800, 800, 32, 32)
    geo.rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, .25 * p.getX(i))
    geo.computeVertexNormals()
    const patch = new Mesh(geo, new MeshLambertMaterial())
    addRidgeCanopy(patch, 400, cover, slopes)
    return patch.children.map(child => (child as Mesh).geometry.attributes.position)
  }
  expect(build()).toHaveLength(0)
  expect(build(() => false)).toHaveLength(0)
  const cover = (x: number, z: number, radius: number) => x - radius > 150 && z + radius < 0
  const [ridge] = build(cover, false)
  const forest = build(cover)
  expect(forest).toHaveLength(1)
  const p = forest[0]
  expect(p.count).toBeGreaterThan(ridge.count)
  expect(p.array.slice(0, ridge.array.length)).toEqual(ridge.array)
  for (let i = 0; i < p.count; i++) {
    expect(p.getX(i)).toBeGreaterThan(150)
    expect(p.getZ(i)).toBeLessThan(0)
  }
})
