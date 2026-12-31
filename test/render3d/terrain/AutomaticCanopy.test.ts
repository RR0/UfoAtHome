import { describe, expect, it, vi } from "vitest"
import { Mesh, PerspectiveCamera, PlaneGeometry } from "three"
import { registerCanopy, updateCanopy } from "../../../src/render3d/terrain/AutomaticCanopy.js"

function setup(value = "64") {
  const patch = new Mesh(new PlaneGeometry(40000, 40000, 16, 16).rotateX(-Math.PI / 2))
  const camera = new PerspectiveCamera(60, 1, .1, 40000)
  const trees = new Mesh()
  trees.userData.canopyFade = { value: 0 }
  const build = vi.fn(() => trees)
  const grid = { lat: 0, lng: 0, cellM: 100, year: 2025, source: "survey", rows: Array(8).fill(value.repeat(8)) }
  patch.position.z = -5000
  registerCanopy(patch, grid, 0, 0, 20000, 100, () => build)
  const draw = (height = 560) => updateCanopy(patch, camera, height)
  return { patch, camera, build, trees, draw }
}

describe("Automatic forest detail", () => {
  it("builds lazily, reacts to zoom and resolution, and reuses the mesh", () => {
    const { camera, build, trees, draw } = setup()
    draw(500)
    expect(build).not.toHaveBeenCalled()
    camera.zoom = 2
    draw()
    expect(build).toHaveBeenCalledOnce()
    expect(trees.visible).toBe(true)
    const fade = trees.userData.canopyFade
    expect(fade.value).toBeGreaterThan(0)
    expect(fade.value).toBeLessThan(.05)
    for (let frame = 0; frame < 30; frame++) draw(650)
    expect(fade.value).toBe(1)
    draw(300)
    expect(trees.visible).toBe(true)
    for (let frame = 0; frame < 30; frame++) draw(300)
    expect(trees.visible).toBe(false)
    draw(410)
    expect(fade.value).toBeGreaterThan(0)
    expect(fade.value).toBeLessThan(1)
    expect(build).toHaveBeenCalledOnce()
  })

  it("follows the camera and patch, ignoring trees behind the observer", () => {
    const { patch, camera, build, trees, draw } = setup()
    camera.fov = 10
    camera.rotation.y = Math.PI
    draw()
    expect(build).not.toHaveBeenCalled()
    camera.rotation.y = 0
    draw()
    expect(build).toHaveBeenCalledOnce()
    patch.position.z = -30000
    draw()
    expect(trees.visible).toBe(false)
  })

  it("does not build in unconfirmed cells, even under high magnification", () => {
    for (const value of ["00", "ff", "13"]) {
      const { build, draw } = setup(value)
      draw(30000)
      expect(build).not.toHaveBeenCalled()
    }
  })

  it("requires more zoom in sparse stands", () => {
    const { build, draw } = setup("19")
    draw(1600)
    expect(build).not.toHaveBeenCalled()
    draw(6500)
    expect(build).toHaveBeenCalledOnce()
  })

  it("goes by the nearest stand, whatever lies beyond it", () => {
    const { patch, camera, trees } = setup()
    // One wood five kilometres ahead, alone, then with the woods of the country beyond.
    const shown = (rows: string[]) => {
      registerCanopy(patch, { lat: 0, lng: 0, cellM: 1000, year: 2025, source: "survey", rows }, 0, 0, 20000, 100, () => () => trees)
      trees.userData.canopyFade.value = 0
      for (let frame = 0; frame < 40; frame++) updateCanopy(patch, camera, 900)
      return trees.userData.canopyFade.value
    }
    const bare = "00".repeat(30), one = "00".repeat(15) + "64" + "00".repeat(14)
    const near = Array.from({ length: 30 }, (_, r) => r === 15 ? one : bare)
    const alone = shown(near)
    expect(alone).toBeGreaterThan(.5)
    expect(shown(near.map((row, r) => r < 9 ? "64".repeat(30) : row))).toBeCloseTo(alone, 6)
  })

  it("does not change as the head turns away from the nearest stand", () => {
    const { camera, trees, draw } = setup()
    camera.zoom = 1.3
    for (let frame = 0; frame < 40; frame++) draw()
    const straight = trees.userData.canopyFade.value
    expect(straight).toBeGreaterThan(0)
    camera.rotation.y = .3
    camera.updateMatrixWorld()
    for (let frame = 0; frame < 40; frame++) draw()
    expect(trees.userData.canopyFade.value).toBeCloseTo(straight, 6)
  })
})
