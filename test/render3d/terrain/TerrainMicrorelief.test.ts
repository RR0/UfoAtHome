import { afterEach, describe, expect, it, vi } from "vitest"
import { Mesh, MeshLambertMaterial, PlaneGeometry, Raycaster, Vector3 } from "three"
import { addMicrorelief } from "../../../src/render3d/terrain/TerrainMicrorelief.js"

function ground(slope: number, segments = 32) {
  const geometry = new PlaneGeometry(800, 800, segments, segments)
  geometry.rotateX(-Math.PI / 2)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getX(i) * slope)
  geometry.computeVertexNormals()
  return new Mesh(geometry, new MeshLambertMaterial())
}

function photo() {
  vi.stubGlobal("CanvasRenderingContext2D", class {})
  const data = new Uint8ClampedArray(512 * 512 * 4)
  for (let i = 0; i < data.length; i += 4) data.set([40, 78, 35, 255], i)
  const context = { drawImage: () => {}, getImageData: () => ({ data }) }
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D)
  return document.createElement("canvas")
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("Visual microrelief", () => {
  it("leaves flat, detailed and distant patches alone", () => {
    const image = photo()
    for (const [slope, divisions, radius] of [[0, 32, 400], [.3, 128, 400], [.3, 32, 30000]]) {
      const patch = ground(slope, divisions)
      addMicrorelief(patch, image, radius)
      expect(patch.children).toHaveLength(0)
    }
    expect(HTMLCanvasElement.prototype.getContext).not.toHaveBeenCalled()
  })

  it("refines slopes continuously without changing the survey or line of sight", () => {
    const patch = ground(.25)
    const source = patch.geometry.attributes.position
    const original = source.array.slice()
    const ray = new Raycaster(new Vector3(130, 110, 22), new Vector3(0, -1, 0))
    const hits = () => ray.intersectObject(patch).map(hit => hit.distance)
    const before = hits()
    expect(before).toHaveLength(1)
    addMicrorelief(patch, photo(), 400)
    expect(source.array).toEqual(original)
    expect(hits()).toEqual(before)
    const skin = patch.children[0] as Mesh
    expect(skin.material).toBe(patch.material)
    expect(skin.geometry.index!.count).toBeGreaterThan(patch.geometry.index!.count)
    const p = skin.geometry.attributes.position
    let peak = 0
    for (let i = 0; i < p.count; i++) {
      const lift = p.getY(i) - .25 * p.getX(i)
      peak = Math.max(peak, lift)
      if (Math.hypot(p.getX(i), p.getZ(i)) < 45 && lift > 0) throw Error("raised the viewpoint")
    }
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThan(9)
    const disposed = vi.spyOn(skin.geometry, "dispose")
    patch.material.dispose()
    expect(disposed).toHaveBeenCalledOnce()
    expect(patch.children).toHaveLength(0)
  })
})
