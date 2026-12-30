import { afterEach, describe, expect, it, vi } from "vitest"
import { Color, Mesh, MeshLambertMaterial, Vector3, type InstancedBufferGeometry, type InterleavedBufferAttribute } from "three"
import { terraceY, type TerraceGround } from "../../src/render3d/terrain/TerraceGround.js"
import { GrassDetail } from "../../src/render3d/terrain/GrassDetail.js"
import { GrassTufts, registerGrass } from "../../src/render3d/terrain/GrassTufts.js"
import { RoadSystem } from "../../src/render3d/RoadSystem.js"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function garden() {
  const grass = new GrassTufts()
  const roads = new RoadSystem()
  const eye = new Vector3(0, 1.6, 0)
  const patch = new Mesh(undefined, new MeshLambertMaterial())
  GrassDetail.install(patch.material)
  const photo = document.createElement("canvas")
  registerGrass(patch, { source: photo, width: 256, height: 256, bounds: { west: -.01, east: .01, north: .01, south: -.01 } }, 0, 0)
  // jsdom has no rasterizer. Supply the result of reading a patch: the eastern
  // half is bare earth, the western half grass. Alpha holes are excluded surfaces.
  let masked = false
  const read = vi.fn((_x: number, _y: number, width: number, height: number) => {
    const data = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < width * height; i++) {
      const green = i % width < width / 2
      data[4*i] = green ? 60 : 141
      data[4*i+1] = green ? 115 : 104
      data[4*i+2] = 60
      data[4*i+3] = masked ? 0 : 255
    }
    return { data }
  })
  const lineTo = vi.fn()
  const context = {
    drawImage() { masked = false }, setTransform() {}, beginPath() {}, moveTo() {}, closePath() {}, stroke() {},
    lineTo, fill() { masked = true }, getImageData: read
  }
  vi.stubGlobal("CanvasRenderingContext2D", class {})
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never)
  const height = (x: number, z: number) => .1*x + .2*z
  const update = (snow = 0, levels: TerraceGround[] = []) => {
    grass.update(patch, eye, snow, roads, undefined, undefined, undefined, () => height, levels)
    return patch.getObjectByName("grass tufts") as Mesh<InstancedBufferGeometry>
  }
  return { grass, roads, eye, patch, update, height, read, lineTo }
}

describe("GrassTufts", () => {
  it("keeps the same roots on a slope as the eye moves, with no new upload for small movements", () => {
    const { update, eye, height, read, grass } = garden()
    const mesh = update()
    const geometry = mesh.geometry
    const roots = geometry.getAttribute("root") as InterleavedBufferAttribute
    const version = roots.data.version
    expect(geometry.instanceCount).toBeGreaterThan(1000)
    const near = () => {
      const points: number[] = []
      for (let i = 0; i < geometry.instanceCount; i++) {
        const x = roots.getX(i), z = roots.getZ(i)
        if (x >= 0 || Math.abs(roots.getY(i) - height(x,z)) > .011) throw Error("Root outside the grassy slope")
        if (Math.hypot(x,z) < 3) points.push(x,z,roots.getW(i))
      }
      return points
    }
    const before = near()
    expect(before.length).toBeGreaterThan(0)
    eye.z = .5
    expect(update()).toBe(mesh)
    expect(roots.data.version).toBe(version)
    eye.z = 3
    expect(update()).toBe(mesh)
    expect(roots.data.version).toBeGreaterThan(version)
    expect(near()).toEqual(before)
    expect(read).toHaveBeenCalledOnce()
    grass.dispose()
    expect(mesh.parent).toBeNull()
  })

  it("uses the highest exposed terrace, even over a brown photograph, and keeps earth platforms bare", () => {
    const { update, patch, eye, read, grass } = garden()
    patch.position.set(13, 2, -17)
    eye.add(patch.position)
    const field = { x: 13, z: -17, cos: 0, sin: 1, halfWidthM: 8, halfLengthM: 7, levelY: 5, bankM: 2, color: new Color(.14, .17, .08) }
    const platform = { ...field, halfLengthM: 2, levelY: 6, color: new Color("#5c5846") }
    const geometry = update(0, [platform, field]).geometry
    const roots = geometry.getAttribute("root") as InterleavedBufferAttribute
    const count = (from: number, to: number) => {
      let n = 0
      for (let i = 0; i < geometry.instanceCount; i++) {
        const x = roots.getX(i)
        if (x < from || x > to || Math.abs(roots.getZ(i)) > 5) continue
        if (Math.abs(roots.getY(i) - 2.991) > .001) throw Error("Root off the visible terrace")
        n++
      }
      return n
    }
    expect(count(3, 5)).toBeGreaterThan(100)
    expect(count(-1, 1)).toBe(0)
    expect(terraceY(field, 13, -10, 1)).toBeCloseTo(3)
    update(0, [field])
    expect(count(-1, 1)).toBeGreaterThan(100)
    // An edit can change the cover without changing the level or its paint.
    update(0, [{ ...field, ground: "concrete" }])
    expect(count(-1, 1)).toBe(0)
    update(0, [{ ...field, color: platform.color, ground: "grass" }])
    expect(count(-1, 1)).toBeGreaterThan(100)
    expect(read).toHaveBeenCalledOnce()
    grass.dispose()
  })

  it("updates the mask for a late road and its pavements and restores the grass when cleared", () => {
    const { update, roads, read, lineTo, grass } = garden()
    const mesh = update()
    roads.set([{ id: "lane", urban: true, surface: "paved", widthM: 6, points: [{ lat: 0, lng: -.0002 }, { lat: 0, lng: .0002 }] }], 0, 0, () => 0, false)
    expect(update().visible).toBe(false)
    expect(read).toHaveBeenCalledTimes(2)
    expect(lineTo.mock.calls.some(([,z]) => Math.abs(z) > 4.7)).toBe(true)
    roads.clear()
    expect(update()).toBe(mesh)
    expect(mesh.visible).toBe(true)
    grass.dispose()
    roads.dispose()
  })

  it.each(["dirt", "gravel"] as const)("keeps the worn centre of a %s track bare and leaves space for tufts at the sides", surface => {
    const { update, roads, grass } = garden()
    roads.set([{ id: "track", surface, widthM: 3, points: [{ lat: 0, lng: -.0002 }, { lat: 0, lng: .0002 }] }], 0, 0, () => 0, false)
    const track = roads.group.getObjectByName(`roads ${surface}`) as Mesh
    const core = track.userData.trackCore
    const wear = track.geometry.getAttribute("trackWear")
    expect(Math.abs(core.getZ(0))).toBeCloseTo(.96, 2)
    expect(wear.getX(0)).toBe(0)
    expect(wear.getX(1)).toBeCloseTo(1 / .36, 3)
    const shader = { uniforms: {}, vertexShader: "#include <common>", fragmentShader: "#include <common>\n#include <map_fragment>" }
    ;(track.material as MeshLambertMaterial).onBeforeCompile(shader as never, undefined as never)
    expect(shader.fragmentShader).toContain("vWear")
    expect(shader.fragmentShader).not.toContain("discard")
    expect(update()).toBeUndefined()
    grass.dispose()
    roads.dispose()
  })

  it("skips snow and high views and falls back to the ground grain for unreadable imagery", () => {
    const { update, eye, read, grass } = garden()
    expect(update(1)).toBeUndefined()
    eye.y = 25
    expect(update()).toBeUndefined()
    expect(read).not.toHaveBeenCalled()
    eye.y = 1.6
    read.mockImplementation(() => { throw new DOMException("Tainted canvas", "SecurityError") })
    expect(update()).toBeUndefined()
    expect(update()).toBeUndefined()
    expect(read).toHaveBeenCalledOnce()
    grass.dispose()
  })
})
