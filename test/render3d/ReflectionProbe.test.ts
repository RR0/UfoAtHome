import { CubeCamera, Group, type PMREMGenerator, Scene, Vector3, type WebGLRenderer } from "three"
import { expect, it, vi } from "vitest"
import { ReflectionProbe } from "../../src/render3d/ReflectionProbe.js"

it("shares current world matrices across cube faces and restores scene state even if the capture fails", () => {
  const scene = new Scene()
  const held = new Group()
  held.position.x = 7
  scene.add(held)
  const update = vi.spyOn(scene, "updateMatrixWorld")
  const renderer = { shadowMap: { autoUpdate: true } } as WebGLRenderer
  const probe = new ReflectionProbe({} as PMREMGenerator)
  const capture = vi.spyOn(CubeCamera.prototype, "update").mockImplementation(() => {
    expect(held.matrixWorld.elements[12]).toBe(7)
    expect(held.visible).toBe(false)
    expect(scene.matrixWorldAutoUpdate).toBe(false)
    throw Error("lost context")
  })
  try {
    expect(() => probe.capture(renderer, scene, new Vector3(), [held])).toThrow("lost context")
    expect(update).toHaveBeenCalledTimes(1)
    expect(held.visible).toBe(true)
    expect(scene.matrixWorldAutoUpdate).toBe(true)
    expect(renderer.shadowMap.autoUpdate).toBe(true)
  } finally {
    capture.mockRestore()
    probe.dispose()
  }
})
