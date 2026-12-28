import { geometryData, geometryOf, prepareRailways } from "../../src/render3d/RailwayPreparation.js"
import { RailwaySystem } from "../../src/render3d/RailwaySystem.js"
import { heightGridOf } from "../../src/render3d/terrain/HeightGrid.js"
import { localMetersToGeo } from "../../src/render3d/terrain/GeoProjection.js"
import { bufferChecksum } from "./bufferChecksum.js"
import { BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { RailwayCuttings } from "../../src/render3d/RailwayCuttings.js"
import { RollingTerrain } from "../../src/render3d/terrain/RollingTerrain.js"
import type { RailwayFormation } from "../../src/render3d/RailwayCuttings.js"

function ground() {
  const geometry = new BufferGeometry()
  const points: number[] = []
  for (let z = -40; z <= 40; z += 5) for (let x = -40; x <= 40; x += 5) points.push(x, Math.abs(x) < 15 ? 2 : 0, z)
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3))
  const indices: number[] = []
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
    const i = r * 17 + c
    indices.push(i, i + 17, i + 1, i + 1, i + 17, i + 18)
  }
  geometry.setIndex(indices)
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(points.flatMap((_, i) => i % 3 === 0 ? [(points[i] + 40) / 80, (points[i + 2] + 40) / 80] : [])), 2))
  return new Mesh(geometry)
}
const formation: RailwayFormation = { halfWidthM: 4, centre: [
  { x: -40, y: 0, z: 0, covered: false }, { x: 40, y: 0, z: 0, covered: false }
] }

describe("RailwayCuttings", () => {
  it("preserves geometry, picking, heights and refits across the rolling worker boundary", () => {
    const a = ground(), b = ground()
    const point = (x: number, z: number) => localMetersToGeo(x, z, 49, 2)
    const lines = [{ id: "track", level: 0, tracks: 2, kind: "rail" as const, gaugeMm: 1435,
      electrification: "overhead" as const, points: [point(-38, -7), point(38, 5)] }]
    const roads = [{ id: "bridge", widthM: 6, surface: "paved" as const, points: [point(0, -30), point(0, 30)] }]
    const direct = new RailwaySystem()
    direct.setGroundSpacing(5, -40, -40)
    direct.setCrossingRoads(roads, 49, 2)
    direct.set(lines, 49, 2, heightGridOf(a.geometry.getAttribute("position"), 0).sample, 40)
    direct.fitGround(a)
    const source = b.geometry
    const request = { ground: geometryData(source), lines, roads, lat: 49, lng: 2, reach: 40, spacing: 5 }
    const result = structuredClone(prepareRailways(structuredClone(request)))
    expect(result.cut).toBeDefined()
    const copied = new RailwaySystem()
    copied.adopt(result.centres, result.formations, new Map(result.parts.map(([name, part]) => [name, geometryOf(part)])))
    const cut = { geometry: geometryOf(result.cut!), bins: result.cut!.bins }
    expect(cut.bins.size).toBeGreaterThan(0)
    expect(result.formations[0].indices?.constructor.name).toBe("Uint32Array")
    expect(result.formations[0].surface!.length).toBeLessThan(3 * result.formations[0].indices!.length)
    for (const bin of cut.bins.values()) expect(bin.constructor.name).toBe("Uint32Array")
    expect([...copied.fitGroundInSteps(b, cut)]).toEqual([])
    const buffers = (mesh: Mesh) => {
      const geometry = mesh.geometry
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      return {
        bounds: geometry.boundingSphere,
        indices: bufferChecksum(geometry.index!.array),
        attributes: Object.entries(geometry.attributes).map(([name, a]) => [name, a.itemSize, bufferChecksum(a.array)])
      }
    }
    expect(RailwayCuttings.sourceGeometry(b)).toBe(source)
    expect(buffers(b)).toEqual(buffers(a))
    const parts = (system: RailwaySystem) => system.group.children.map(o => [o.name, o.castShadow, buffers(o as Mesh)])
    expect(parts(copied)).toEqual(parts(direct))
    expect(copied.lineAt(0, -1)).toEqual(lines[0])
    for (let x = -40; x <= 40; x += 0.5) for (let z = -15; z <= 15; z += 0.5) {
      expect(copied.groundAt(b, x, z, 2)).toBe(direct.groundAt(a, x, z, 2))
    }
    copied.restoreGround(b)
    expect(b.geometry).toBe(source)
    copied.fitGround(b)
    expect(buffers(b)).toEqual(buffers(a))
  })

  it("keeps only face references and releases them on restore", () => {
    const patch = ground()
    const triangle = { centre: [], halfWidthM: 0, surface: [1, 0, 1, 6, 1, 1, 1, 0, 6] }
    RailwayCuttings.apply(patch, [triangle, { ...triangle, surface: [1, 1, 1, 6, 1, 1, 1, 1, 6] }])
    const bins = RailwayCuttings.packHeights(patch)
    expect(bins.get("0,0")).toEqual(new Uint32Array([0, 0, 1, 0]))
    expect(RailwayCuttings.heightAt(patch, 2, 2, 2)).toBeCloseTo(0.198, 9)
    RailwayCuttings.restore(patch)
    expect(RailwayCuttings.packHeights(patch).size).toBe(0)
    expect(RailwayCuttings.heightAt(patch, 2, 2, 2)).toBe(2)
  })

  it("slices the work inside a single coarse face crossed by many track segments", () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-500, 2, 100, 500, 2, 100, 0, 2, -500]), 3))
    const patch = new Mesh(geometry)
    const centre = Array.from({ length: 401 }, (_, i) => ({ x: i * 2 - 400, y: 0, z: 0, covered: false }))
    const steps = RailwayCuttings.applyInSteps(patch, [{ halfWidthM: 4, centre }])
    const ray = new Raycaster()
    let pauses = 0
    for (const _ of steps) {
      expect(patch.geometry).toBe(geometry)
      pauses++
    }
    // Three binning pauses and one source face alone would give only four.
    expect(pauses).toBeGreaterThan(4)
    // The recursive left-then-right traversal's exact triangles, including their order.
    expect(bufferChecksum(patch.geometry.getAttribute("position").array)).toBe(3727725452)
    expect(bufferChecksum(patch.geometry.index!.array)).toBe(1090082166)
    for (const x of [-390.5, 0.5, 390.5]) {
      ray.set(new Vector3(x, 10, 0), new Vector3(0, -1, 0))
      expect(ray.intersectObject(patch)).toHaveLength(0)
      ray.set(new Vector3(x, 10, 5), new Vector3(0, -1, 0))
      expect(ray.intersectObject(patch).length).toBeGreaterThan(0)
    }
    RailwayCuttings.restore(patch)
    geometry.dispose()
  })

  it("clips the railway bed without moving the coarse terrain vertices or sinking the neighbouring witness path", () => {
    const patch = ground()
    const before = Array.from(patch.geometry.getAttribute("position").array)
    RailwayCuttings.apply(patch, [formation])
    expect(RailwayCuttings.heightAt(patch, 0, 0, 2)).toBeCloseTo(-0.002)
    // The original coarse relief has 5 m triangles: the path 8 m away must stay at its real height.
    expect(RailwayCuttings.heightAt(patch, 0, 8, 2)).toBe(2)
    expect(RailwayCuttings.heightAt(patch, 0, 30, 2)).toBe(2)
    expect(Array.from(RailwayCuttings.sourcePosition(patch).array)).toEqual(before)
    ;(patch.material as import("three").Material).dispose()
  })

  it("joins the earth face exactly, with no coarse texel leaving grass or opening a hole beyond the rim", () => {
    const patch = ground()
    const source = patch.geometry
    // An oblique sloping earth face crossing the coarse terrain triangles.
    const surface = [-10, 0, 4, 10, 0, 4, -10, 2.002, 6, 10, 0, 4, 10, 2.002, 6, -10, 2.002, 6]
    RailwayCuttings.apply(patch, [{ ...formation, surface }])
    const ray = new Raycaster()
    for (const z of [4.01, 4.3, 4.77, 5.2, 5.91, 5.999]) {
      ray.set(new Vector3(0, 10, z), new Vector3(0, -1, 0))
      expect(ray.intersectObject(patch)).toHaveLength(0)
    }
    for (const z of [6.001, 6.1, 7.3, 8]) {
      ray.set(new Vector3(0, 10, z), new Vector3(0, -1, 0))
      expect(ray.intersectObject(patch).length).toBeGreaterThan(0)
    }
    const positions = patch.geometry.getAttribute("position"), uv = patch.geometry.getAttribute("uv")
    for (let i = 0; i < positions.count; i++) {
      expect(uv.getX(i)).toBeCloseTo((positions.getX(i) + 40) / 80, 5)
      expect(uv.getY(i)).toBeCloseTo((positions.getZ(i) + 40) / 80, 5)
    }
    RailwayCuttings.restore(patch)
    expect(patch.geometry).toBe(source)
    source.dispose()
  })

  it("keeps the original lattice available when joining the next moving terrain patch", () => {
    const patch = ground(), next = new Mesh(patch.geometry.clone())
    const grid = { lat: 49, lng: 2, radius: 40, elevation: 100,
      imagery: { west: 1.99, east: 2.01, north: 49.01, south: 48.99 } }
    RollingTerrain.register(patch, grid, false)
    RollingTerrain.register(next, grid, false)
    RailwayCuttings.apply(patch, [formation])
    expect(RollingTerrain.join(patch, next)).toBe(true)
    expect(next.geometry.getAttribute("position").count).toBe(17 * 17)
    RailwayCuttings.restore(patch)
    patch.geometry.dispose(); next.geometry.dispose()
  })

  it("does not fragment a triangle whose bounds overlap a cutting without actually intersecting it", () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, 2, 0, 0, 2, 10, 10, 2, 0]), 3))
    const patch = new Mesh(geometry)
    RailwayCuttings.apply(patch, [{ halfWidthM: 0, centre: [], surface: [8, 0, 8, 10, 0, 8, 8, 0, 10] }])
    expect(patch.geometry.getAttribute("position").count).toBe(3)
    expect(Array.from(patch.geometry.getAttribute("position").array)).toEqual(Array.from(geometry.getAttribute("position").array))
    RailwayCuttings.restore(patch)
    geometry.dispose()
  })

  it("restarts from the source relief and removes an old cutting without cumulative digging", () => {
    const patch = ground()
    RailwayCuttings.apply(patch, [formation])
    const cut = RailwayCuttings.heightAt(patch, 0, 0, 2)
    RailwayCuttings.restore(patch)
    expect(RailwayCuttings.heightAt(patch, 0, 0, 2)).toBe(2)
    RailwayCuttings.apply(patch, [formation])
    expect(RailwayCuttings.heightAt(patch, 0, 0, 2)).toBe(cut)
    RailwayCuttings.apply(patch, [])
    expect(RailwayCuttings.heightAt(patch, 0, 0, 2)).toBe(2)
    ;(patch.material as import("three").Material).dispose()
  })

  it("does not let a neighbouring open-air section cut into an overbridge", () => {
    const patch = ground()
    RailwayCuttings.apply(patch, [{ ...formation, centre: [
      { x: -40, y: 0, z: 0, covered: false }, { x: -5, y: 0, z: 0, covered: false },
      { x: 0, y: 0, z: 0, covered: true }, { x: 5, y: 0, z: 0, covered: false },
      { x: 40, y: 0, z: 0, covered: false }
    ] }])
    expect(RailwayCuttings.heightAt(patch, 0, 0, 2)).toBe(2)
    expect(RailwayCuttings.heightAt(patch, -20, 0, 2)).toBeCloseTo(-0.002)
    ;(patch.material as import("three").Material).dispose()
  })
  it("keeps ground imagery coordinates on the grassy shoulder even after the terrain has been clipped", () => {
    const patch = ground()
    const colours = new Float32Array(17 * 17 * 4)
    for (let i = 0; i < 17 * 17; i++) colours.set([0.3, 0.6, 0.2, 0.8], i * 4)
    patch.geometry.setAttribute("color", new BufferAttribute(colours, 4))
    RailwayCuttings.apply(patch, [formation])
    const shoulder = new BufferGeometry()
    shoulder.setAttribute("position", new BufferAttribute(new Float32Array([-7, 1, 9, 3, 2, 14, 11, 0, -8]), 3))
    RailwayCuttings.copyGroundAppearance(patch, shoulder)
    const uv = shoulder.getAttribute("uv"), color = shoulder.getAttribute("color"), points = shoulder.getAttribute("position")
    for (let i = 0; i < points.count; i++) {
      expect(uv.getX(i)).toBeCloseTo((points.getX(i) + 40) / 80)
      expect(uv.getY(i)).toBeCloseTo((points.getZ(i) + 40) / 80)
      expect(color.getW(i)).toBeCloseTo(0.8)
    }
    RailwayCuttings.restore(patch)
    patch.geometry.dispose(); shoulder.dispose()
  })

  it("keeps the previous relief while preparing, and leaves it intact when preparation is abandoned", () => {
    const patch = ground()
    RailwayCuttings.apply(patch, [formation])
    const shown = patch.geometry
    const before = RailwayCuttings.heightAt(patch, 0, 0, 2)
    const steps = RailwayCuttings.applyInSteps(patch, [{ ...formation, halfWidthM: 10 }])
    expect(steps.next().done).toBe(false)
    expect(patch.geometry).toBe(shown)
    expect(RailwayCuttings.heightAt(patch, 0, 0, 2)).toBe(before)
    steps.return(undefined)
    expect(patch.geometry).toBe(shown)
    RailwayCuttings.restore(patch)
    patch.geometry.dispose()
  })

  it("produces identical triangles, imagery and ground heights when prepared in slices", () => {
    const sync = ground(), sliced = ground()
    RailwayCuttings.apply(sync, [formation])
    const steps = RailwayCuttings.applyInSteps(sliced, [formation])
    let yields = 0
    for (const _ of steps) yields++
    expect(yields).toBeGreaterThan(1)
    for (const name of Object.keys(sync.geometry.attributes)) {
      expect(Array.from(sliced.geometry.getAttribute(name).array)).toEqual(Array.from(sync.geometry.getAttribute(name).array))
    }
    expect(Array.from(sliced.geometry.index!.array)).toEqual(Array.from(sync.geometry.index!.array))
    expect(RailwayCuttings.heightAt(sliced, 0, 0, 2)).toBe(RailwayCuttings.heightAt(sync, 0, 0, 2))
    RailwayCuttings.restore(sync); RailwayCuttings.restore(sliced)
    sync.geometry.dispose(); sliced.geometry.dispose()
  })

})
