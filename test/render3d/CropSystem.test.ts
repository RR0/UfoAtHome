import { describe, expect, it } from "vitest"
import { InstancedMesh, Mesh, Vector3 } from "three"
import { CropSystem, type CropGround } from "../../src/render3d/CropSystem.js"
import type { CropField } from "../../src/render3d/terrain/CropProvider.js"
import { localMetersToGeo } from "../../src/render3d/terrain/GeoProjection.js"

const ORIGIN = { lat: 49.0789, lng: 2.3274 }
const JUNE = new Date("2012-06-29T04:06:00Z")
const LATTICE = { spacingM: 17, x: -850, z: -850 }
const ring = (...points: [number, number][]) => points.map(([x, z]) => localMetersToGeo(x, z, ORIGIN.lat, ORIGIN.lng))
const wheat = (...rings: CropField["rings"]): CropField => ({ crop: "wheat", year: 2012, rings })
const FIELD = wheat(ring([40, -100], [200, -100], [200, 100], [40, 100]))

function laid(fields: CropField[], options: { date?: Date, eyeM?: number, lattice?: CropGround["lattice"], ground?: (x: number, z: number) => number } = {}) {
  const system = new CropSystem()
  system.set(fields, { date: options.date ?? JUNE, ...ORIGIN, eyeM: options.eyeM ?? 1.6 }, { heightAt: options.ground ?? (() => 5), radiusM: 500, lattice: options.lattice ?? LATTICE })
  return system
}

/** The area of the surface seen from above, every triangle of it facing up. */
function surface(points: { x: number, z: number }[]): number {
  let area = 0
  for (let i = 0; i < points.length; i += 3) {
    const [a, b, c] = [points[i], points[i + 1], points[i + 2]].map(p => new Vector3(p.x, 0, p.z))
    const up = b.clone().sub(a).cross(c.clone().sub(a)).y
    expect(up).toBeGreaterThanOrEqual(-1e-9)
    area += up / 2
  }
  return area
}

describe("CropSystem", () => {
  it("stands a field at its crop's height over the ground, sloping or not", () => {
    // Away from the witness, where its surface is the whole of it: nearer, it slopes down to the foot of the stalks that stand at its edge.
    const system = laid([wheat(ring([100, -100], [200, -100], [200, 100], [100, 100]))], { ground: x => x / 10 })
    expect(system.count).toBe(1)
    const geometry = (system.group.children.find(child => !(child instanceof InstancedMesh)) as Mesh).geometry
    const position = geometry.getAttribute("position")
    const at = geometry.getAttribute("cropAt")
    for (let i = 0; i < position.count; i++) if (at.getY(i) < 0) expect(position.getY(i) - position.getX(i) / 10).toBeCloseTo(0.85, 2)
  })

  it("covers its field and no more, holes left out, on the smaller squares round the witness as on the others", () => {
    const rings = [[{ x: -60, z: -80 }, { x: 130, z: -70 }, { x: 110, z: 90 }, { x: -70, z: 60 }], [{ x: -5, z: -5 }, { x: 15, z: -5 }, { x: 15, z: 15 }, { x: -5, z: 15 }]]
    const area = (points: { x: number, z: number }[]) => Math.abs(points.reduce((sum, p, i) => sum + p.x * points[(i + 1) % points.length].z - points[(i + 1) % points.length].x * p.z, 0)) / 2
    const expected = area(rings[0]) - area(rings[1])
    expect(surface([...CropSystem.top(rings, LATTICE)].flat())).toBeCloseTo(expected, 3)
    const near = { west: -51, east: 51, north: -51, south: 51, spacingM: 102 / 48 }
    expect(surface([...CropSystem.top(rings, { ...LATTICE, near })].flat())).toBeCloseTo(expected, 3)
  })

  it("rechecks the field after each hole, even across a window of finer relief", () => {
    const rect = (w: number, n: number, e: number, s: number) =>
      [{ x: w, z: n }, { x: e, z: n }, { x: e, z: s }, { x: w, z: s }]
    const rings = [rect(-25, -99, 25, 99), rect(-13, -72, 13, -43), rect(-18, -15, 18, 30)]
    const near = { west: -20, east: 20, north: -40, south: 40, spacingM: 2 }
    const points = [...CropSystem.top(rings, { x: -100, z: -100, spacingM: 10, near })].flat()
    expect(surface(points)).toBeCloseTo(50 * 198 - 26 * 29 - 36 * 45, 5)
    for (let i = 0; i < points.length; i += 3) {
      const [a, b, c] = points.slice(i, i + 3)
      expect(CropSystem.inside(rings, (a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3)).toBe(true)
    }
  })

  it("draws nothing for another year than the register's, nor a crop the witness could not see over where they stand", () => {
    expect(laid([FIELD], { date: new Date("2013-06-29T04:06:00Z") }).count).toBe(0)
    const round = ring([-50, -50], [50, -50], [50, 50], [-50, 50])
    expect(laid([wheat(round)]).count).toBe(1)
    expect(laid([{ crop: "maize", year: 2012, rings: [round] }], { date: new Date("2012-08-15T10:00:00Z") }).count).toBe(0)
  })

  it("keeps the fields of the last patch standing until those of the next are all worked out", () => {
    const system = laid([FIELD])
    const before = system.group.children[0]
    system.shift(-150, 2, 0)
    expect(before.position.toArray()).toEqual([-150, 2, 0])
    const steps = system.laying([FIELD, FIELD], { date: JUNE, ...ORIGIN, eyeM: 1.6 }, { heightAt: () => 5, radiusM: 500, lattice: LATTICE })
    let count = 0
    while (!steps.next().done) {
      count++
      expect(system.group.children[0]).toBe(before)
    }
    expect(count).toBeGreaterThan(10)
    expect(system.count).toBe(2)
    expect(system.group.children[0]).not.toBe(before)
    expect(system.group.children[0].position.x).toBe(0)
  })

  it("prepares a single detached instance only for distant headed fields", () => {
    const away = wheat(ring([100, -100], [200, -100], [200, 100], [100, 100]))
    const system = laid([away])
    const sample = system.sampleStalk()!
    expect(sample.count).toBe(1)
    expect(sample.parent).toBeNull()
    expect(sample.instanceColor?.count).toBe(1)
    sample.dispose()
    system.set([FIELD], { date: JUNE, ...ORIGIN, eyeM: 1.6 }, { heightAt: () => 0, radiusM: 500, lattice: LATTICE })
    const near = system.group.children.find(child => child instanceof InstancedMesh) as InstancedMesh
    expect(near.material).toBe(sample.material)
    expect(near.geometry).toBe(sample.geometry)
    expect(system.sampleStalk()).toBeUndefined()
    system.clear()
    expect(system.sampleStalk()).toBeUndefined()
    expect(laid([{ ...away, crop: "maize" }]).sampleStalk()).toBeUndefined()
  })

  it("offers new stalks for compilation before replacing the visible field, even if cancelled", () => {
    const system = laid([wheat(ring([100, -100], [200, -100], [200, 100], [100, 100]))])
    const previous = system.group.children[0]
    const near = wheat(ring([2, -50], [50, -50], [50, 50], [2, 50]))
    const replace = () => system.laying([near], { date: JUNE, ...ORIGIN, eyeM: 1.6 }, { heightAt: () => 5, radiusM: 500, lattice: LATTICE })
    for (const mesh of replace()) {
      if (!mesh) continue
      expect(mesh.parent).toBeNull()
      break
    }
    expect(system.group.children).toEqual([previous])
    let prepared
    for (const mesh of replace()) {
      expect(system.group.children[0]).toBe(previous)
      if (mesh) prepared = mesh
    }
    expect(prepared).toBeInstanceOf(InstancedMesh)
    expect(system.group.children[1]).toBe(prepared)
    expect([...replace()].filter(Boolean)).toHaveLength(0)
  })

  it("has no wall at the edge of a field near the witness: its surface comes down to the ground there, behind rows of stalks", () => {
    const system = laid([wheat(ring([2, -100], [200, -100], [200, 100], [2, 100]))], { ground: () => 0 })
    const position = (system.group.children[0] as Mesh).geometry.getAttribute("position")
    let highest = 0
    for (let i = 0; i < position.count; i++) if (position.getX(i) < 2.01 && Math.abs(position.getZ(i)) < 25) highest = Math.max(highest, position.getY(i))
    expect(highest).toBeLessThan(0.15)
    const stalks = system.group.children.find(child => child instanceof InstancedMesh) as InstancedMesh
    const along = Array.from({ length: stalks.count }, (_, i) => [stalks.instanceMatrix.array[i * 16 + 12], stalks.instanceMatrix.array[i * 16 + 14]])
      .filter(([x, z]) => x < 3 && Math.abs(z) < 9)
    expect(along.length).toBeGreaterThan(200)
  })

  it("stands no head over the stubble of a field the recording says harvested", () => {
    const system = new CropSystem()
    system.set([wheat(ring([2, -50], [50, -50], [50, 50], [2, 50]))], { date: JUNE, ...ORIGIN, eyeM: 1.6, stage: "harvested" }, { heightAt: () => 0, radiusM: 500, lattice: LATTICE })
    expect(system.count).toBe(1)
    expect(system.group.children.some(child => child instanceof InstancedMesh)).toBe(false)
  })

  it("stands stalks near the witness only, all of them in the field", () => {
    const away = wheat(ring([100, -100], [200, -100], [200, 100], [100, 100]))
    expect(laid([away]).group.children.some(child => child instanceof InstancedMesh)).toBe(false)
    const system = laid([wheat(ring([2, -50], [50, -50], [50, 50], [2, 50]))])
    const stalks = system.group.children.find(child => child instanceof InstancedMesh) as InstancedMesh
    expect(stalks.count).toBeGreaterThan(500)
    for (let i = 0; i < stalks.count; i++) expect(stalks.instanceMatrix.array[i * 16 + 12]).toBeGreaterThan(1.8)
    system.clear()
    expect(system.group.children).toHaveLength(0)
    expect(system.count).toBe(0)
  })
})
