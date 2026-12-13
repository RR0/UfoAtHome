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
