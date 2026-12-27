import { SnapshotRoadProvider } from "../../src/render3d/terrain/snapshot/VectorAnnex.js"
import { Vector3 } from "three"
import { describe, expect, it, vi } from "vitest"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"
import { RoadSystem } from "../../src/render3d/RoadSystem.js"
import type { GeoBounds } from "../../src/render3d/terrain/GeoBounds.js"
import type { RoadProvider, RoadWay } from "../../src/render3d/terrain/RoadProvider.js"

const LUBBOCK = { lat: 33.5689, lng: -101.8706 }

/** A road survey that counts what it is asked for. */
function survey(): RoadProvider & { asked: GeoBounds[] } {
  const asked: GeoBounds[] = []
  return {
    asked, attribution: "test", contemporary: true,
    getRoads: vi.fn(async (bounds: GeoBounds): Promise<RoadWay[]> => {
      asked.push(bounds)
      return []
    })
  }
}

/** A renderer reduced to what laying roads reads: no patch, so the ground seen is all of it. */
function renderer(roads: RoadProvider) {
  const r = Object.assign(Object.create(SceneRenderer.prototype), {
    terrainProviders: { roads }, observerElevationM: 0, roadSystem: new RoadSystem(), lampNudges: new Map(), decorObjects: [],
    terrainOrigin: { ...LUBBOCK }, adoptedWays: new Set(), roadsHeld: false
  })
  r.awaitArrival = (arrival: Promise<unknown>) => arrival
  return r
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0))

describe("SceneRenderer's roads", () => {
  it("keeps the replacement crossing geometry in the original road arrival", async () => {
    const r = renderer(survey())
    r.railwayLines = { lines: [], radiusM: 900 }
    let complete!: () => void
    r.drapeRailways = vi.fn(() => new Promise<void>(resolve => { complete = resolve }))
    const ready = vi.fn()
    r.awaitArrival = (arrival: Promise<unknown>) => arrival.then(ready)
    r.buildRoads(LUBBOCK.lat, LUBBOCK.lng, 900)
    await settle()
    expect(r.drapeRailways).toHaveBeenCalledOnce()
    expect(ready).not.toHaveBeenCalled()
    complete()
    await settle()
    expect(ready).toHaveBeenCalledOnce()
  })

  it("asks the survey once for a witness whose patch is rebuilt every few centimetres of height round the same spot", async () => {
    const roads = survey()
    const r = renderer(roads)
    // Lubbock's Hart, climbing down from his window: from 5 km down to 900 m, a few metres apart.
    for (const [i, radiusM] of [5048, 4161, 3118, 2100, 1371, 990, 900].entries()) {
      const place = { lat: LUBBOCK.lat + i * 0.00001, lng: LUBBOCK.lng }
      r.terrainOrigin = place
      r.buildRoads(place.lat, place.lng, radiusM)
      await settle()
    }
    expect(roads.asked).toHaveLength(1)
    // Somewhere else, the survey is asked again.
    r.terrainOrigin = { lat: LUBBOCK.lat + 0.01, lng: LUBBOCK.lng }
    r.buildRoads(LUBBOCK.lat + 0.01, LUBBOCK.lng, 900)
    await settle()
    expect(roads.asked).toHaveLength(2)
  })

  it("asks nothing while the buildings of the place are on their way, and asks once they have come", async () => {
    const roads = survey()
    const r = renderer(roads)
    r.holdRoads(true)
    r.buildRoads(LUBBOCK.lat, LUBBOCK.lng, 900)
    await settle()
    expect(roads.asked).toHaveLength(0)
    r.holdRoads(false)
    await settle()
    expect(roads.asked).toHaveLength(1)
    // Let go with nothing waiting, nothing is asked.
    r.holdRoads(true)
    r.holdRoads(false)
    expect(roads.asked).toHaveLength(1)
  })
})

it("reads the archived carriageway even when the moving eye has left the patch centre", async () => {
  const way: RoadWay = { id: "RN2", kind: "motorway", lanes: 2, direction: "forward", widthM: 10,
    surface: "paved", points: [LUBBOCK, { ...LUBBOCK, lng: LUBBOCK.lng + 0.001 }] }
  const roads = new SnapshotRoadProvider(Promise.resolve({
    version: 2, attribution: "test", takenOn: "2026-10-20", items: [way],
    patches: [{ ...LUBBOCK, radiusM: 900, at: [0] }]
  }))
  const r = renderer(roads)
  r.roadsSeenAround = () => ({ eye: { x: 3, z: -1 }, seen: { whole: true, minorM: 100,
    extent: () => ({ north: 900, south: 900, east: 900, west: 900 }) } })
  r.drapeRoads = vi.fn()
  r.buildRoads(LUBBOCK.lat, LUBBOCK.lng, 900)
  await settle()
  expect(r.drapeRoads).toHaveBeenCalledWith([way], LUBBOCK.lat, LUBBOCK.lng, true)
})

it("mixes impact surfaces around the moving witness and lets cover intercept the drops", () => {
  const r = renderer(survey())
  r.groundCover = { value: { x: 0, y: 0, z: 0 } }
  r.roadSystem.setStated([{ id: "lane", surface: "paved", widthM: 6,
    path: [{ eastM: -20, northM: 0 }, { eastM: 20, northM: 0 }] }], () => 0)
  r.setRecordingTime(0)
  const lane = r.impactSurface()
  expect(lane.rebound).toBe(1)
  r.roadSystem.group.position.z = 3
  r.setRecordingTime(16)
  expect(r.impactSurface()).toBe(lane)
  r.setRecordingTime(150)
  expect(r.impactSurface().rebound).toBeCloseTo(.75 + .25 * .32)
  r.roadSystem.group.position.z = 10
  r.setRecordingTime(300)
  expect(r.impactSurface().rebound).toBeCloseTo(.32)
  r.groundCover.value.z = 1
  r.setRecordingTime(450)
  expect(r.impactSurface().rebound).toBe(0)
  r.decorObjects = [{ kind: "tree", id: "oak", sizeM: { widthM: 8, lengthM: 8, heightM: 10 } }]
  r.decorGroups = new Map([["oak", { visible: true, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }]])
  r.setRecordingTime(600)
  expect(r.impactSurface().rebound).toBeCloseTo(.15)
  r.decorObjects = [{ kind: "vehicle", observerSide: "front" }]
  r.setRecordingTime(0)
  expect(r.impactSurface().rebound).toBeCloseTo((2 + .87) / 3)
})

it("draws a stated road under the observer who follows it, on a patch centred elsewhere", () => {
  const r = renderer(survey())
  r.terrainMesh = { position: new Vector3() }
  r.patchSpacingM = () => 5
  r.groundYOfPatch = () => 0
  // The relief of a whole drive, centred a hundredth of a degree north of where it starts.
  r.terrainMeshOrigin = { lat: LUBBOCK.lat + 0.01, lng: LUBBOCK.lng }
  r.decorReferencePose = LUBBOCK
  const laid = vi.spyOn(r.roadSystem, "setStated")
  r.statedRoads = [{ id: "lane", surface: "dirt", widthM: 4, path: [{ eastM: 0, northM: 0 }, { eastM: 50, northM: 0 }] }]
  r.drapeStatedRoads()
  const start = laid.mock.calls[0][2] as { x: number, z: number }
  expect(start.x).toBeCloseTo(0, 3)
  expect(start.z).toBeCloseTo(1113, -1)
})
