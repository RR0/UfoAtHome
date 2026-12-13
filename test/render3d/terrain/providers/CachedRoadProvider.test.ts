import { beforeEach, describe, expect, it } from "vitest"
import { CachedRoadProvider } from "../../../../src/modules/providers/terrain/CachedRoadProvider.js"
import type { RoadProvider, RoadsAsked, RoadWay } from "../../../../src/render3d/terrain/RoadProvider.js"

const STREET: RoadWay = { id: "street", surface: "paved", widthM: 6, points: [{ lat: 33.57, lng: -101.87 }, { lat: 33.571, lng: -101.87 }] }
const BOX = { north: 33.58, south: 33.56, east: -101.86, west: -101.88 }

/** A live source that counts how often it is asked, and fails while `failing` says so. */
class Counting implements RoadProvider {
  readonly attribution = "live"
  readonly contemporary = true
  asked: (RoadsAsked | undefined)[] = []
  failing = false
  async getRoads(_bounds: unknown, asked?: RoadsAsked): Promise<RoadWay[]> {
    this.asked.push(asked)
    if (this.failing) throw new Error("down")
    return [structuredClone(STREET)]
  }
}

describe("CachedRoadProvider", () => {
  beforeEach(() => CachedRoadProvider.forget())

  it("asks the live source once for what it was already asked, even by another scene, and gives a copy", async () => {
    const live = new Counting()
    const first = await new CachedRoadProvider(live).getRoads(BOX)
    first[0].id = "changed"
    expect(await new CachedRoadProvider(live).getRoads({ ...BOX, north: BOX.north + 0.000001 })).toEqual([STREET])
    expect(live.asked).toHaveLength(1)
  })

  it("asks again for other ground seen in the same square, and passes on what is asked", async () => {
    const live = new Counting()
    const seen = { seen: [{ lat: 33.57, lng: -101.87 }, { lat: 33.571, lng: -101.869 }, { lat: 33.569, lng: -101.869 }] }
    await new CachedRoadProvider(live).getRoads(BOX, seen)
    await new CachedRoadProvider(live).getRoads(BOX, seen)
    await new CachedRoadProvider(live).getRoads(BOX)
    expect(live.asked).toEqual([seen, undefined])
  })

  it("does not keep a failure", async () => {
    const live = new Counting()
    live.failing = true
    await expect(new CachedRoadProvider(live).getRoads(BOX)).rejects.toThrow("down")
    live.failing = false
    expect(await new CachedRoadProvider(live).getRoads(BOX)).toEqual([STREET])
    expect(live.asked).toHaveLength(2)
  })
})
