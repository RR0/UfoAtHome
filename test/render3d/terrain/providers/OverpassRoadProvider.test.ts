import { describe, expect, it, vi } from "vitest"
import { OverpassRoadProvider } from "../../../../src/modules/providers/terrain/OverpassRoadProvider.js"
import { OverpassClient } from "../../../../src/modules/providers/terrain/OverpassClient.js"

const BOUNDS = { north: 34.059, south: 34.043, east: -106.882, west: -106.902 }
/** One instance, so a test is not at the mercy of which of several answered. */
const ENDPOINT = "https://overpass.test/api/interpreter"

function answering(body: unknown): typeof fetch {
  return vi.fn(async () => ({ ok: true, status: 200, json: async () => body }) as Response) as unknown as typeof fetch
}

function way(id: number, tags: Record<string, string>) {
  return { type: "way", id, tags, geometry: [{ lat: 34.05, lon: -106.89 }, { lat: 34.051, lon: -106.889 }] }
}

describe("OverpassRoadProvider", () => {
  it("asks only for ways somebody could drive", async () => {
    const fetchImpl = answering({ elements: [] })
    await new OverpassRoadProvider({ fetchImpl, endpoints: [ENDPOINT] }).getRoads(BOUNDS)
    const url = decodeURIComponent(String((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]))
    // A town's footways outnumber its roads five to one, and none of them is what a reader asking
    // where the road went is looking for.
    expect(url).toContain("motorway")
    expect(url).toContain("track")
    expect(url).not.toContain("footway")
    expect(url).toContain("34.043,-106.902,34.059,-106.882")
  })

  it("asks the main ways of the ground seen only, and the minor ones of the block, when the scene says what it sees", () => {
    const seen = [{ lat: 34.05, lng: -106.9 }, { lat: 34.052, lng: -106.89 }, { lat: 34.048, lng: -106.888 }]
    const near = { north: 34.052, south: 34.048, east: -106.888, west: -106.896 }
    const query = OverpassRoadProvider.queryFor(BOUNDS, { seen, minorWithin: near })
    expect(query).toContain('poly:"34.05000 -106.90000 34.05200 -106.89000 34.04800 -106.88800"')
    // The main ways of the whole square seen, without the minor ones; those only round the eye.
    expect(query).toMatch(/way\["highway"~"\^\([^)]*residential[^)]*\)\$"\]\(34\.043,-106\.902,34\.059,-106\.882\)\(poly/)
    expect(query).not.toMatch(/residential[^;]*service|service[^;]*residential/)
    expect(query).toContain('way["highway"~"^(service)$"](34.048,-106.896,34.052,-106.888)(poly')
    // The square first: it is what tells the instances to ask (see OverpassClient.endpointsFor).
    expect(OverpassClient.endpointsFor(query)).toEqual(OverpassClient.endpointsFor(OverpassRoadProvider.queryFor(BOUNDS)))
    expect(OverpassRoadProvider.queryFor(BOUNDS)).not.toContain("poly")
  })

  it("says which ways are minor", async () => {
    const provider = new OverpassRoadProvider({ endpoints: [ENDPOINT], fetchImpl: answering({ elements: [way(1, { highway: "service", service: "driveway" }), way(2, { highway: "residential" })] }) })
    const ways = await provider.getRoads(BOUNDS)
    expect(ways.map(each => each.minor)).toEqual([true, undefined])
  })

  it("says plainly that its roads are today's, not the recording's", () => {
    const provider = new OverpassRoadProvider()
    expect(provider.contemporary).toBe(true)
    expect(provider.attribution).toContain("OpenStreetMap")
  })

  it("takes a stated width over a counted one, and a counted one over the class's own", async () => {
    const provider = new OverpassRoadProvider({
      endpoints: [ENDPOINT],
      fetchImpl: answering({ elements: [
        way(1, { highway: "residential", width: "6.5" }),
        way(2, { highway: "residential", lanes: "4" }),
        way(3, { highway: "residential" })
      ] })
    })
    expect((await provider.getRoads(BOUNDS)).map(road => road.widthM)).toEqual([6.5, 14, 5.5])
  })

  it("reads how a road is used, for its paint: its kind, lanes, direction and speed, only where OSM says", async () => {
    const provider = new OverpassRoadProvider({
      endpoints: [ENDPOINT],
      fetchImpl: answering({ elements: [
        way(1, { highway: "motorway", lanes: "3", maxspeed: "130" }),
        way(2, { highway: "motorway", oneway: "-1", lanes: "2" }),
        way(3, { highway: "primary", lanes: "2", oneway: "no", maxspeed: "80" }),
        way(4, { highway: "trunk", lanes: "2", oneway: "yes" }),
        way(5, { highway: "residential", junction: "roundabout" }),
        way(6, { highway: "motorway_link" }),
        way(7, { highway: "residential" })
      ] })
    })
    const roads = await provider.getRoads(BOUNDS)
    // A motorway is one-way where it does not say, and one-way against the points where it says -1.
    expect(roads[0]).toMatchObject({ kind: "motorway", lanes: 3, direction: "forward", speedKmh: 130 })
    expect(roads[1]).toMatchObject({ kind: "motorway", lanes: 2, direction: "backward" })
    expect(roads[2]).toMatchObject({ kind: "road", lanes: 2, direction: "both", speedKmh: 80 })
    expect(roads[3]).toMatchObject({ kind: "dual", lanes: 2, direction: "forward" })
    expect(roads[4]).toMatchObject({ kind: "roundabout", direction: "forward" })
    expect(roads[5].kind).toBe("slip")
    // A street that says nothing of its use has a kind and no more: it is painted as any wide road.
    expect(roads[6]).toMatchObject({ kind: "road" })
    expect(roads[6].lanes).toBeUndefined()
    expect(roads[6].direction).toBeUndefined()
    expect(roads[6].speedKmh).toBeUndefined()
  })

  it("reads a track as unsealed even when nothing says so — which is the road Zamora turned onto", async () => {
    const provider = new OverpassRoadProvider({
      endpoints: [ENDPOINT],
      fetchImpl: answering({ elements: [
        way(1, { highway: "track" }),
        way(2, { highway: "residential" }),
        way(3, { highway: "service", surface: "dirt" }),
        way(4, { highway: "unclassified", surface: "compacted" })
      ] })
    })
    expect((await provider.getRoads(BOUNDS)).map(road => road.surface)).toEqual(["gravel", "paved", "dirt", "gravel"])
  })

  it("drops what cannot be drawn rather than drawing it wrong", async () => {
    const provider = new OverpassRoadProvider({
      endpoints: [ENDPOINT],
      fetchImpl: answering({ elements: [
        { type: "way", id: 1, tags: { highway: "residential" }, geometry: [{ lat: 34.05, lon: -106.89 }] },
        { type: "way", id: 2, tags: { highway: "residential" } },
        way(3, { highway: "residential", name: "A Street" })
      ] })
    })
    const roads = await provider.getRoads(BOUNDS)
    expect(roads).toHaveLength(1)
    expect(roads[0].name).toBe("A Street")
  })

  it("throws on a refusal, so the caller can decide that no roads is not an error", async () => {
    // A real refusal, not a busy one: 429 and 504 are waited out instead (see the politeness tests).
    const provider = new OverpassRoadProvider({
      endpoints: [ENDPOINT],
      fetchImpl: (async () => ({ ok: false, status: 403, json: async () => ({}) }) as Response) as unknown as typeof fetch
    })
    await expect(provider.getRoads(BOUNDS)).rejects.toThrow("403")
  })
})

describe("OverpassRoadProvider politeness", () => {
  it("waits and asks once more when the service says it is busy", async () => {
    vi.useFakeTimers()
    try {
      let call = 0
      const fetchImpl = vi.fn(async () => {
        call++
        return call === 1
          ? ({ ok: false, status: 504, json: async () => ({}) } as Response)
          : ({ ok: true, status: 200, json: async () => ({ elements: [way(1, { highway: "residential" })] }) } as Response)
      }) as unknown as typeof fetch
      const roads = new OverpassRoadProvider({ fetchImpl, endpoints: [ENDPOINT] }).getRoads(BOUNDS)
      await vi.advanceTimersByTimeAsync(OverpassClient["RETRY_MS"] + 100)
      expect(await roads).toHaveLength(1)
      expect(call).toBe(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it("gives up after that one retry rather than hammering a donated service", async () => {
    vi.useFakeTimers()
    try {
      const fetchImpl = vi.fn(async () => ({ ok: false, status: 429, json: async () => ({}) }) as Response) as unknown as typeof fetch
      const roads = new OverpassRoadProvider({ fetchImpl, endpoints: [ENDPOINT] }).getRoads(BOUNDS)
      const caught = roads.catch(error => String(error))
      await vi.advanceTimersByTimeAsync(OverpassClient["RETRY_MS"] * 3)
      expect(await caught).toContain("429")
      expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it("asks for one square of ground at a time, however many scenes a page holds", async () => {
    // A page with several scenes fired one query each the moment it loaded, and Overpass answered
    // 429 and 504 — rightly. The politeness is owed by the page, so the queue is shared.
    let inFlight = 0
    let most = 0
    const fetchImpl = (async () => {
      inFlight++
      most = Math.max(most, inFlight)
      await Promise.resolve()
      inFlight--
      return { ok: true, status: 200, json: async () => ({ elements: [] }) } as Response
    }) as unknown as typeof fetch
    await Promise.all([1, 2, 3, 4].map(() => new OverpassRoadProvider({ fetchImpl, endpoints: [ENDPOINT] }).getRoads(BOUNDS)))
    expect(most).toBe(1)
  })
})

describe("OverpassRoadProvider mirrors", () => {
  it("asks the next instance when the first will not answer at all", async () => {
    // The main instance stopped accepting connections from one address partway through a day of
    // asking, and every scene lost its roads at once. They are independent servers over the same
    // data, so the second answers what the first will not.
    const asked: string[] = []
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input)
      asked.push(new URL(url).host)
      if (asked.length === 1) throw new TypeError("fetch failed")
      return { ok: true, status: 200, json: async () => ({ elements: [way(1, { highway: "residential" })] }) } as Response
    }) as unknown as typeof fetch
    const provider = new OverpassRoadProvider({ fetchImpl, endpoints: ["https://first.test/api", "https://second.test/api"] })
    expect(await provider.getRoads(BOUNDS)).toHaveLength(1)
    expect(asked).toEqual(["first.test", "second.test"])
  })

  it("says which instance refused and why, rather than printing the query back", async () => {
    const fetchImpl = (async () => ({ ok: false, status: 403, json: async () => ({}) }) as Response) as unknown as typeof fetch
    const provider = new OverpassRoadProvider({ fetchImpl, endpoints: ["https://only.test/api"] })
    await expect(provider.getRoads(BOUNDS)).rejects.toThrow("only.test refused (403)")
  })
})
