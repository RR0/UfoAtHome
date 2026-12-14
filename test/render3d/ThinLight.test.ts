import { describe, expect, test } from "vitest"
import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial } from "three"
import { ThinLight } from "../../src/render3d/ThinLight.js"

/** A flat rectangle `lengthM` along x and `widthM` along z, as two triangles. */
const panel = (lengthM: number, widthM: number): Mesh => {
  const geometry = new BufferGeometry()
  const [l, w] = [lengthM / 2, widthM / 2]
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-l, 0, -w, l, 0, -w, l, 0, w, -l, 0, -w, l, 0, w, -l, 0, w]), 3))
  const mesh = new Mesh(geometry, new MeshStandardMaterial())
  mesh.updateMatrixWorld(true)
  return mesh
}

describe("ThinLight", () => {
  test("knows a strip of LEDs by its width, not by the area it shows", () => {
    const thin = ThinLight.of([panel(15, 0.015)])
    expect(thin.widthM).toBeCloseTo(0.015, 4)
  })

  test("knows a panel by its side", () => {
    const thin = ThinLight.of([panel(2, 2)])
    expect(thin.widthM).toBeGreaterThan(1)
  })

  test("spreads its points all along a strip, evenly", () => {
    const thin = ThinLight.of([panel(15, 0.015)])
    const xs = thin.points.map(point => point.local.x).sort((a, b) => a - b)
    expect(xs[0]).toBeLessThan(-7)
    expect(xs[xs.length - 1]).toBeGreaterThan(7)
    const gaps = xs.slice(1).map((x, i) => x - xs[i])
    expect(Math.max(...gaps)).toBeLessThan(15 / xs.length * 3)
    // A stride through them still covers it.
    const few = ThinLight.every(thin.points, 10).map(point => point.local.x).sort((a, b) => a - b)
    expect(few[0]).toBeLessThan(-5)
    expect(few[few.length - 1]).toBeGreaterThan(5)
  })

  test("scales its width as the mesh is stretched, by its least stretch", () => {
    const mesh = panel(15, 0.015)
    mesh.scale.set(2, 3, 2)
    mesh.updateMatrixWorld(true)
    expect(ThinLight.widthInWorld(0.015, mesh)).toBeCloseTo(0.03, 6)
  })
})
