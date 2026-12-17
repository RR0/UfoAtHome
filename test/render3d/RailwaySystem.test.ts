import { describe, expect, it } from "vitest"
import { Mesh, MeshLambertMaterial, PlaneGeometry, Raycaster, Vector3 } from "three"
import { RailwaySystem } from "../../src/render3d/RailwaySystem.js"
import { localMetersToGeo } from "../../src/render3d/terrain/GeoProjection.js"
import type { RailwayLine } from "../../src/render3d/terrain/RailwayProvider.js"

const ORIGIN = { lat: 48.84, lng: 2.378 }

/** A line through points in metres east and south of the origin (the patch's x and z), each with an altitude where one is given. */
function line(overrides: Partial<RailwayLine>, ...points: [number, number, number?][]): RailwayLine {
  return {
    id: "line", kind: "rail", gaugeMm: 1435, tracks: 1, level: 0, ...overrides,
    points: points.map(([x, z, altitudeM]) => ({ ...localMetersToGeo(x, z, ORIGIN.lat, ORIGIN.lng), ...(altitudeM !== undefined ? { altitudeM } : {}) }))
  }
}

function mesh(system: RailwaySystem, name: string): Mesh | undefined {
  return system.group.children.find(child => child.name === `railways ${name}`) as Mesh | undefined
}

function bounds(system: RailwaySystem, name: string) {
  const geometry = mesh(system, name)!.geometry
  geometry.computeBoundingBox()
  return geometry.boundingBox!
}

describe("RailwaySystem", () => {
  it("lays a track on the ground: ballast to the top of the sleepers, the rails on them at the gauge", () => {
    const system = new RailwaySystem()
    system.set([line({}, [-100, 0], [100, 0])], ORIGIN.lat, ORIGIN.lng, () => 30)
    expect(system.count).toBe(1)
    expect(bounds(system, "ballast").max.y).toBeCloseTo(30 + RailwaySystem.BALLAST_HEIGHT_M + RailwaySystem.LIFT_M, 2)
    const heads = bounds(system, "rail heads")
    expect(heads.max.y).toBeCloseTo(30 + RailwaySystem.BALLAST_HEIGHT_M + RailwaySystem.LIFT_M + RailwaySystem.RAIL_HEIGHT_M, 2)
    // The two heads, outer face to outer face: the gauge between the inner faces and a head on each side.
    expect(heads.max.z - heads.min.z).toBeCloseTo(1.435 + 2 * RailwaySystem.RAIL_HEAD_M, 2)
    const sleepers = bounds(system, "sleepers")
    expect(sleepers.max.z - sleepers.min.z).toBeCloseTo(RailwaySystem.SLEEPER_LENGTH_M, 2)
    // Every face of the ballast's top looks up.
    const normals = mesh(system, "ballast")!.geometry.getAttribute("normal")
    let up = 0
    for (let i = 0; i < normals.count; i++) if (normals.getY(i) > 0) up++
    expect(up).toBe(normals.count)
  })

  it("stops the ballast at its own height on an embankment, and draws the bank below it as earth", () => {
    const system = new RailwaySystem()
    // The relief falls 1.5 m from the middle of the track to 4 m out on each side, as the smoothed relief of a low embankment does.
    const bank = (_x: number, z: number): number => 30 - Math.min(1.5, Math.abs(z) * 1.5 / 4)
    system.set([line({}, [-100, 0], [100, 0])], ORIGIN.lat, ORIGIN.lng, bank)
    const ballast = bounds(system, "ballast")
    expect(ballast.max.y - ballast.min.y).toBeLessThan(RailwaySystem.BALLAST_HEIGHT_M + 0.05)
    const earth = bounds(system, "embankments")
    expect(earth.min.y).toBeLessThan(29)
    expect(earth.max.y).toBeLessThanOrEqual(ballast.min.y + 0.001)
  })

  it("draws the two tracks of a double line side by side, and nothing of a tunnel", () => {
    const system = new RailwaySystem()
    system.set([line({ tracks: 2 }, [-100, 0], [100, 0]), line({ id: "tunnel", level: -1 }, [-100, 50], [100, 50])], ORIGIN.lat, ORIGIN.lng, () => 0)
    expect(system.count).toBe(1)
    const heads = bounds(system, "rail heads")
    expect(heads.max.z - heads.min.z).toBeCloseTo(3.7 + 1.435 + 2 * RailwaySystem.RAIL_HEAD_M, 2)
  })

  it("holds a viaduct at the map's altitude against the ground the scene draws, meeting the ground where the line at grade starts", () => {
    const system = new RailwaySystem()
    // The ground is 10 m below the map's altitudes everywhere, and falls 8 m into a valley under the viaduct.
    const ground = (x: number) => x > 110 && x < 290 ? 22 : 30
    system.set([
      line({ id: "west" }, [-100, 0, 40], [0, 0, 40], [100, 0, 40]),
      line({ id: "viaduct", level: 1 }, [100, 0, 40], [200, 0, 40.5], [300, 0, 40]),
      line({ id: "east" }, [300, 0, 40], [400, 0, 40])
    ], ORIGIN.lat, ORIGIN.lng, (x: number) => ground(x))
    const ballast = mesh(system, "ballast")!.geometry
    ballast.computeBoundingBox()
    // Nothing sinks into the valley: the deck's underside is the lowest of it, under the formation at 30 m.
    expect(ballast.boundingBox!.min.y).toBeGreaterThan(30 - RailwaySystem.DECK_DEPTH_M - 0.01)
    // The hump of the map's half metre is kept.
    expect(ballast.boundingBox!.max.y).toBeCloseTo(30.5 + RailwaySystem.BALLAST_HEIGHT_M + RailwaySystem.LIFT_M, 1)
  })

  it("hangs the contact wire of an electrified main line 5.50 m over the rail, a mast every span or so", () => {
    const system = new RailwaySystem()
    system.set([line({ electrification: "overhead" }, [-270, 0], [270, 0])], ORIGIN.lat, ORIGIN.lng, () => 0)
    const railTop = RailwaySystem.BALLAST_HEIGHT_M + RailwaySystem.LIFT_M + RailwaySystem.RAIL_HEIGHT_M
    const wires = mesh(system, "catenary wires")!.geometry
    const positions = wires.getAttribute("position")
    let lowest = Infinity
    let highest = -Infinity
    for (let i = 0; i < positions.count; i++) {
      lowest = Math.min(lowest, positions.getY(i))
      highest = Math.max(highest, positions.getY(i))
    }
    expect(lowest + RailwaySystem.CONTACT_DIAMETER_M / 2).toBeCloseTo(railTop + 5.5, 2)
    // The messenger, 1.40 m over it at a mast.
    expect(highest - RailwaySystem.MESSENGER_DIAMETER_M / 2).toBeCloseTo(railTop + 5.5 + 1.4, 2)
    // Masts: 540 m in spans of 54, each a box of 24 vertices, and two arms of a cantilever each.
    const steel = mesh(system, "catenary masts")!.geometry.getAttribute("position")
    expect(steel.count / (24 * 3)).toBe(10)
  })

  it("plants no mast under a road the relief carries over a cutting, nor up the side of the cutting", () => {
    const system = new RailwaySystem()
    // A cutting 8 m deep and 6 m wide at its floor; a road over it, 16 m wide, at the ground's level.
    const ground = (x: number, z: number): number => Math.abs(x - 27) < 8 || Math.abs(z) > 3 ? 0 : -8
    system.set([line({ electrification: "overhead" }, [-270, 0, -8], [0, 0, -8], [270, 0, -8])], ORIGIN.lat, ORIGIN.lng, ground)
    const steel = mesh(system, "catenary masts")!.geometry.getAttribute("position")
    // The mast at 27 m (half a span of 54 from the start at -270) is left out: nine of ten.
    expect(steel.count / (24 * 3)).toBe(9)
    for (let i = 0; i < steel.count; i++) expect(steel.getX(i) < 19 || steel.getX(i) > 35).toBe(true)
    // Every mast stands on the floor of the cutting, not on its top 8 m higher: the foot of each is 8 m down.
    for (let mast = 0; mast < steel.count; mast += 24 * 3) {
      let foot = Infinity
      for (let i = mast; i < mast + 24; i++) foot = Math.min(foot, steel.getY(i))
      expect(foot).toBeCloseTo(-8, 1)
    }
  })

  it("gives a tram its rails in the street and a single wire, and a metro no wire at all", () => {
    const tram = new RailwaySystem()
    tram.set([line({ kind: "tram", electrification: "overhead" }, [-60, 0], [60, 0])], ORIGIN.lat, ORIGIN.lng, () => 0)
    expect(mesh(tram, "ballast")).toBeUndefined()
    expect(mesh(tram, "sleepers")).toBeUndefined()
    expect(bounds(tram, "catenary wires").max.y).toBeCloseTo(RailwaySystem.LIFT_M + RailwaySystem.TRAM_RAIL_HEIGHT_M + 6 + RailwaySystem.CONTACT_DIAMETER_M / 2, 2)
    const metro = new RailwaySystem()
    metro.set([line({ kind: "subway", electrification: "third_rail" }, [-60, 0], [60, 0])], ORIGIN.lat, ORIGIN.lng, () => 0)
    expect(mesh(metro, "catenary wires")).toBeUndefined()
    expect(mesh(metro, "rail heads")).toBeDefined()
  })

  it("tells which line is under a point near it, for its tooltip, and the height of its wire", () => {
    const system = new RailwaySystem()
    const main = line({ id: "main", electrification: "overhead", tracks: 2 }, [-200, 0], [200, 0])
    const siding = line({ id: "siding", service: true }, [-200, 60], [200, 60])
    system.set([main, siding], ORIGIN.lat, ORIGIN.lng, () => 0)
    expect(system.lineAt(10, 4)?.id).toBe("main")
    expect(system.lineAt(10, 55)?.id).toBe("siding")
    expect(system.lineAt(10, 30)).toBeUndefined()
    expect(system.contactHeightM(main)).toBe(5.5)
    expect(system.contactHeightM(siding)).toBeUndefined()
    system.clear()
    expect(system.lineAt(10, 4)).toBeUndefined()
  })

  it("leaves out the lines that do not come near the patch", () => {
    const system = new RailwaySystem()
    system.set([line({}, [5000, 0], [5100, 0])], ORIGIN.lat, ORIGIN.lng, () => 0, 900)
    expect(system.count).toBe(0)
    expect(system.group.children).toHaveLength(0)
  })
  it("tells a ray that cannot meet a line from one that may, and never misses one the triangles are met by", () => {
    const system = new RailwaySystem()
    system.set([line({ electrification: "overhead" }, [-100, 0], [100, 0])], ORIGIN.lat, ORIGIN.lng, () => 0)
    const eye = new Vector3(0, 1.6, 50)
    const flat = () => 0
    // Down at the line, up over it into the sky, and away from it.
    expect(system.mayMeet(eye, new Vector3(0, -0.03, -1).normalize(), flat, 15)).toBe(true)
    expect(system.mayMeet(eye, new Vector3(0, 0.5, -1).normalize(), flat, 15)).toBe(false)
    expect(system.mayMeet(eye, new Vector3(0, -0.03, 1).normalize(), flat, 15)).toBe(false)
    // Whatever the triangles are met by, it may meet.
    const raycaster = new Raycaster()
    let met = 0
    for (let i = 0; i < 400; i++) {
      // Aimed between the ballast and the contact wire fifty metres off, across and along the line.
      const direction = new Vector3(Math.sin(i * 2.399) * 1.2, -0.04 + 0.14 * Math.abs(Math.sin(i * 0.731)), -1).normalize()
      raycaster.set(eye, direction)
      if (raycaster.intersectObject(system.group, true).length === 0) continue
      met++
      expect(system.mayMeet(eye, direction, flat, 15)).toBe(true)
    }
    expect(met).toBeGreaterThan(10)
  })
  it("spares a surveyed road crossing, without mistaking a high DEM crown or a parallel path for an overbridge", () => {
    const system = new RailwaySystem()
    const railway = line({}, [-100, 0, 2], [100, 0, 2])
    const ground = (x: number) => Math.abs(x) < 20 ? 9.6 : 2
    system.setCrossingRoads([{ id: "parallel", surface: "dirt", widthM: 2,
      points: line({}, [-100, 8], [100, 8]).points }], ORIGIN.lat, ORIGIN.lng)
    system.set([railway], ORIGIN.lat, ORIGIN.lng, ground)
    expect(system.formations[0].centre.every(p => !p.covered)).toBe(true)
    system.setCrossingRoads([{ id: "crossing", surface: "paved", widthM: 8,
      points: line({}, [0, -50], [0, 50]).points }], ORIGIN.lat, ORIGIN.lng)
    system.set([railway], ORIGIN.lat, ORIGIN.lng, ground)
    const at = (x: number) => system.formations[0].centre.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b)
    expect(at(0).covered).toBe(true)
    expect(at(17).covered).toBe(false)
    const ray = new Raycaster(new Vector3(0, 20, 10), new Vector3(0, -1, 0))
    expect(ray.intersectObject(mesh(system, "bank rims")!)).toHaveLength(0)
    system.dispose()
  })

  it("rounds the bank crest without moving the rail profile when the neighbouring land has short ripples", () => {
    const railway = line({}, [-200, 0, 0], [200, 0, 0])
    const smooth = new RailwaySystem(), rippled = new RailwaySystem()
    const field = (x: number, z: number) => 8 * (1 - Math.exp(-z * z / 2)) + 2 * Math.sin(x / 8) * Math.min(1, Math.abs(z) / 4)
    smooth.set([railway], ORIGIN.lat, ORIGIN.lng, (_x, z) => 8 * (1 - Math.exp(-z * z / 2)))
    rippled.set([railway], ORIGIN.lat, ORIGIN.lng, field)
    expect(Array.from(mesh(rippled, "rail heads")!.geometry.getAttribute("position").array))
      .toEqual(Array.from(mesh(smooth, "rail heads")!.geometry.getAttribute("position").array))
    const points = mesh(rippled, "embankments")!.geometry.getAttribute("position")
    const crest = new Map<number, { z: number, y: number }>()
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i)
      if (Math.abs(x) > 100 || z <= 0) continue
      if (!crest.has(x) || z > crest.get(x)!.z) crest.set(x, { z, y: points.getY(i) })
    }
    const heights = [...crest.values()].map(point => point.y)
    // The source ripples span 4 m peak-to-peak; the exposed crest must not copy them.
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1.5)
    expect(mesh(rippled, "bank rims")).toBeDefined()
    smooth.dispose(); rippled.dispose()
  })

  it("uses the terrain material on the shoulder without taking ownership of it", () => {
    const material = new MeshLambertMaterial()
    let disposed = false
    material.addEventListener("dispose", () => { disposed = true })
    const patch = new Mesh(new PlaneGeometry(200, 200, 10, 10).rotateX(-Math.PI / 2), material)
    const system = new RailwaySystem()
    system.set([line({}, [-80, 0], [80, 0])], ORIGIN.lat, ORIGIN.lng, () => 0)
    system.fitGround(patch)
    const rim = mesh(system, "bank rims")!
    expect(rim.material).toBe(material)
    expect(rim.geometry.getAttribute("uv").count).toBe(rim.geometry.getAttribute("position").count)
    system.dispose()
    expect(disposed).toBe(false)
    system.restoreGround(patch)
    patch.geometry.dispose(); material.dispose()
  })

})
