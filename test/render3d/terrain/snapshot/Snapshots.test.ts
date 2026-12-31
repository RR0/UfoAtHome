import { afterEach, describe, expect, it, vi } from "vitest"
import { Sighting } from "../../../../src/engine/model/Sighting.js"
import { SnapshotGroups } from "../../../../src/engine/model/Snapshots.js"
import { fromSightingJson, toSightingJson } from "../../../../src/engine/persistence/sightingJson.js"
import { SnapshotAnnexes } from "../../../../src/render3d/terrain/snapshot/SnapshotAnnexes.js"
import { SnapshotPatches } from "../../../../src/render3d/terrain/snapshot/SnapshotPatches.js"
import { unzipSync } from "fflate"
import type { GeoBounds } from "../../../../src/render3d/terrain/GeoBounds.js"
import { TerrainReach } from "../../../../src/render3d/terrain/TerrainReach.js"
import { SnapshotElevationProvider, ReliefAnnex } from "../../../../src/render3d/terrain/snapshot/ReliefAnnex.js"
import { SnapshotImageryProvider, SnapshotMapImagery, ImageryAnnex, TileRecorder } from "../../../../src/render3d/terrain/snapshot/ImageryAnnex.js"
import { SnapshotCropProvider, SnapshotRoadProvider, type VectorAnnexData } from "../../../../src/render3d/terrain/snapshot/VectorAnnex.js"
import { SnapshotTerrain } from "../../../../src/render3d/terrain/snapshot/SnapshotTerrain.js"
import { TerrainSnapshotTaker } from "../../../../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import { SnapshotUpperAirProvider } from "../../../../src/engine/traffic/SnapshotUpperAirProvider.js"
import type { TerrainProviders } from "../../../../src/render3d/terrain/defaultTerrainProviders.js"
import type { RoadWay } from "../../../../src/render3d/terrain/RoadProvider.js"
import { localMetersToGeo } from "../../../../src/render3d/terrain/GeoProjection.js"
import { ObserverPath } from "../../../../src/engine/place/ObserverPath.js"
import { ObserverMapView } from "../../../../src/render/ObserverMapView.js"

const SILLY = { lat: 49.0789, lng: 2.3273 }
const PATCH = { ...SILLY, radiusM: 900 }

function standing(): Sighting {
  const sighting = Sighting.create(undefined, [SILLY])
  sighting.observerTrack.addKeyframe(0, { ...SILLY, elevationM: 0, headingDeg: 353, pitchDeg: 1, fovDeg: 40 })
  sighting.observerTrack.addKeyframe(20_000, { ...SILLY, elevationM: 0, headingDeg: 353, pitchDeg: 1, fovDeg: 40 })
  return sighting
}

/** A drive due east, `km` long, in `seconds`. */
function driving(km: number, seconds: number, back = false): Sighting {
  const sighting = Sighting.create(undefined, [SILLY])
  const end = localMetersToGeo(km * 1000, 0, SILLY.lat, SILLY.lng)
  sighting.observerTrack.addKeyframe(0, { ...SILLY, elevationM: 0, headingDeg: 90, pitchDeg: 0, fovDeg: 60 })
  sighting.observerTrack.addKeyframe(seconds * 1000, { lat: end.lat, lng: end.lng, elevationM: 0, headingDeg: 90, pitchDeg: 0, fovDeg: 60 })
  if (back) sighting.observerTrack.addKeyframe(2 * seconds * 1000, { ...SILLY, elevationM: 0, headingDeg: 270, pitchDeg: 0, fovDeg: 60 })
  return sighting
}

function grid(width: number, height: number, bounds = SnapshotPatches.boundsOf(PATCH)) {
  const heights = new Float32Array(width * height)
  for (let i = 0; i < heights.length; i++) heights[i] = 80 + i * 0.25
  return { heights, width, height, bounds }
}

afterEach(() => SnapshotAnnexes.release())

describe("SnapshotGroups", () => {
  it("reads a group from its annex unless everything is live or that group is to be refreshed", () => {
    const relief = { src: "x.relief.zip" }
    expect(SnapshotGroups.held({ relief }, "relief")).toBe(relief)
    expect(SnapshotGroups.held({ relief, live: true }, "relief")).toBeUndefined()
    expect(SnapshotGroups.held({ relief: { ...relief, refresh: true } }, "relief")).toBeUndefined()
    expect(SnapshotGroups.held(undefined, "relief")).toBeUndefined()
  })

  it("names each annex after the recording", () => {
    expect(SnapshotGroups.annexName("cussac-sighting", "relief")).toBe("cussac-sighting.relief.zip")
    expect(SnapshotGroups.annexName("cussac-sighting", "upperAir")).toBe("cussac-sighting.upper-air.json")
    expect(SnapshotGroups.annexName("cussac-sighting", "map")).toBe("cussac-sighting.map.zip")
  })

  it("travels in the recording's file", () => {
    const sighting = standing()
    sighting.snapshots = { relief: { src: "a.relief.zip", takenOn: "2026-10-20" } }
    expect(fromSightingJson(toSightingJson(sighting)).snapshots).toEqual(sighting.snapshots)
  })
})

describe("ReliefAnnex", () => {
  it("gives back every height to the bit, holes included", async () => {
    const taken = grid(5, 3)
    taken.heights[4] = Number.NaN
    taken.heights[5] = -9999
    const bytes = await ReliefAnnex.encode({ takenOn: "2026-10-20", attribution: "IGN", patches: [{ ...PATCH, grid: taken }] })
    const { unzipSync } = await import("fflate")
    const read = ReliefAnnex.decode(unzipSync(bytes))
    expect(read.attribution).toBe("IGN")
    expect(read.patches).toHaveLength(1)
    expect(Array.from(read.patches[0].grid.heights)).toEqual(Array.from(taken.heights))
    expect(read.patches[0].grid.bounds).toEqual(taken.bounds)
  })

  it("keeps the finer ground round the centre of a patch, and an annex without it says none", async () => {
    const near = grid(49, 49, { north: 49.0795, south: 49.0783, east: 2.3282, west: 2.3264 })
    const bytes = await ReliefAnnex.encode({ takenOn: "", attribution: "", patches: [{ ...PATCH, grid: grid(5, 5), near }] })
    const { unzipSync } = await import("fflate")
    const provider = new SnapshotElevationProvider(Promise.resolve(ReliefAnnex.decode(unzipSync(bytes))))
    const read = await provider.getNearGrid(near.bounds, { width: 49, height: 49 })
    expect(Array.from(read!.heights)).toEqual(Array.from(near.heights))
    const older = new SnapshotElevationProvider(Promise.resolve({ takenOn: "", attribution: "", patches: [{ ...PATCH, grid: grid(5, 5) }] }))
    expect(await older.getNearGrid(near.bounds, { width: 49, height: 49 })).toBeUndefined()
  })

  it("answers the patch it was taken for, a square inside it, and nothing else", async () => {
    const taken = grid(3, 3)
    const provider = new SnapshotElevationProvider(Promise.resolve({ takenOn: "", attribution: "", patches: [{ ...PATCH, grid: taken }] }))
    const same = await provider.getElevationGrid(SnapshotPatches.boundsOf(PATCH), { width: 65, height: 65 })
    expect(same.width).toBe(3)
    expect(Array.from(same.heights)).toEqual(Array.from(taken.heights))
    // A copy: the mesh presses river beds into what it is given.
    same.heights[0] = 0
    expect(taken.heights[0]).toBe(80)
    const b = taken.bounds
    const centre = await provider.getElevationGrid(
      { north: (b.north + b.south) / 2, south: (b.north + b.south) / 2, east: (b.east + b.west) / 2, west: (b.east + b.west) / 2 }, { width: 2, height: 2 })
    expect(centre.heights[0]).toBeCloseTo(taken.heights[4], 4)
    await expect(provider.getElevationGrid({ north: 10, south: 9, east: 10, west: 9 }, { width: 2, height: 2 })).rejects.toThrow()
  })
})

describe("ImageryAnnex", () => {
  it("records the tiles a source is served, and serves them again to the same source and nobody else", async () => {
    const live = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": "image/png" } })) as unknown as typeof fetch
    const recorder = new TileRecorder(live)
    await recorder.fetch("https://tiles.example/1/2/3")
    expect(recorder.tiles.get("https://tiles.example/1/2/3")?.type).toBe("image/png")
    const bytes = await ImageryAnnex.encode({ takenOn: "2026-10-20", source: "esri-world", attribution: "Esri", patches: [PATCH], tiles: recorder.tiles })
    const { unzipSync } = await import("fflate")
    const read = ImageryAnnex.decode(unzipSync(bytes))
    expect(read.source).toBe("esri-world")
    const replay = SnapshotImageryProvider.fetchFrom(read.tiles)
    const served = await replay("https://tiles.example/1/2/3")
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]))
    expect((await replay("https://tiles.example/9/9/9")).status).toBe(404)
  })
})

describe("SnapshotMapImagery", () => {
  it("keeps the ground the map asked its photograph for, and refuses an annex that holds no map", async () => {
    const bounds = ObserverMapView.fitted(ObserverPath.of(standing())!, [])
    const tiles = new Map([["https://tiles.example/1/2/3", { bytes: new Uint8Array([1]), type: "image/jpeg" }]])
    const bytes = await ImageryAnnex.encode({ takenOn: "2026-10-20", source: "esri-world", attribution: "Esri", patches: [], map: { bounds, pixels: 768 }, tiles })
    const { unzipSync } = await import("fflate")
    expect(ImageryAnnex.decode(unzipSync(bytes)).map).toEqual({ bounds, pixels: 768 })
    const noMap = new SnapshotMapImagery(Promise.resolve({ takenOn: "", source: "esri-world", attribution: "Esri", patches: [], tiles }), "stated")
    expect(noMap.attribution).toBe("stated")
    await expect(noMap.getImagery()).rejects.toThrow()
  })

  it("is taken of the box the map is fitted to, and of none for a recording that states no place", () => {
    const sighting = driving(1.5, 60)
    expect(TerrainSnapshotTaker.mapGround(sighting)).toEqual(ObserverMapView.fitted(ObserverPath.of(sighting)!, []))
    expect(TerrainSnapshotTaker.mapGround(Sighting.create(undefined, []))).toBeUndefined()
  })
})

describe("SnapshotRoadProvider", () => {
  it("lays the ways of the patch asked for, and none where no patch was taken", async () => {
    const way: RoadWay = { id: "a", surface: "paved", widthM: 6, points: [SILLY, { lat: SILLY.lat + 0.001, lng: SILLY.lng }] }
    const annex: VectorAnnexData<RoadWay> = { version: 1, takenOn: "2026-10-20", attribution: "IGN BD TOPO", contemporary: true, patches: [{ ...PATCH, items: [way] }] }
    const provider = new SnapshotRoadProvider(Promise.resolve(annex), "stated")
    expect(provider.attribution).toBe("stated")
    expect(await provider.getRoads(SnapshotPatches.boundsOf(PATCH))).toEqual([way])
    expect(provider.attribution).toBe("IGN BD TOPO")
    expect(await provider.getRoads(SnapshotPatches.boundsOf({ ...PATCH, lat: 40 }))).toEqual([])
  })

  it("answers a square inside a patch taken wider with the ways that reach into it: a scene asks roads only as far as they are seen", async () => {
    const near: RoadWay = { id: "near", surface: "paved", widthM: 6, points: [SILLY, { lat: SILLY.lat + 0.001, lng: SILLY.lng }] }
    const far: RoadWay = { id: "far", surface: "paved", widthM: 6, points: [{ lat: SILLY.lat + 0.03, lng: SILLY.lng }, { lat: SILLY.lat + 0.031, lng: SILLY.lng }] }
    const wide = { ...SILLY, radiusM: 4500 }
    const annex: VectorAnnexData<RoadWay> = { version: 1, takenOn: "2026-10-20", attribution: "IGN BD TOPO", contemporary: true, patches: [{ ...wide, items: [near, far] }] }
    const provider = new SnapshotRoadProvider(Promise.resolve(annex))
    expect(await provider.getRoads(SnapshotPatches.boundsOf({ ...SILLY, radiusM: 1500 }))).toEqual([near])
    expect(await provider.getRoads(SnapshotPatches.boundsOf(wide))).toEqual([near, far])
  })
})

describe("SnapshotTerrain", () => {
  const live = (): TerrainProviders => ({
    elevation: { getElevationGrid: vi.fn(async () => { throw new Error("asked live") }) },
    imagery: { attribution: "live", getImageryTexture: vi.fn(async () => { throw new Error("asked live") }) }
  })

  it("preloads only frozen playback terrain bytes and reuses them without decoding or refetching", async () => {
    const bytes = new Uint8Array([9, 8, 7])
    const network = vi.spyOn(globalThis, "fetch").mockImplementation(async () => ({ ok: true, arrayBuffer: async () => bytes.buffer } as Response))
    const unzip = vi.spyOn(SnapshotAnnexes, "zip")
    try {
      const doc = "https://example.org/preload/s.json"
      await SnapshotTerrain.preload({ relief: { src: "relief.zip" }, imagery: { src: "live.zip", live: true },
        roads: { src: "full.json", playbackSrc: "playback.json" }, crops: { src: "refresh.json", refresh: true },
        map: { src: "map.zip" }, upperAir: { src: "air.json" } }, doc)
      expect(network.mock.calls.map(([url]) => url)).toEqual(["https://example.org/preload/relief.zip", "https://example.org/preload/playback.json"])
      expect(network.mock.calls.every(([, options]) => options?.priority === "low")).toBe(true)
      expect(unzip).not.toHaveBeenCalled()
      expect(await SnapshotAnnexes.bytes("https://example.org/preload/relief.zip")).toEqual(bytes)
      expect(network).toHaveBeenCalledTimes(2)
      await SnapshotTerrain.preload({ live: true, relief: { src: "never.zip" } }, doc)
      expect(network).toHaveBeenCalledTimes(2)
    } finally { network.mockRestore(); unzip.mockRestore() }
  })

  it("keeps the normal playback-subset fallback and retries failed speculative terrain reads", async () => {
    const bytes = new Uint8Array([1])
    const network = vi.spyOn(globalThis, "fetch").mockImplementation(async url => ({ ok: !String(url).endsWith("missing.json"), status: 404, arrayBuffer: async () => bytes.buffer } as Response))
    try {
      const url = "https://example.org/preload-fallback/s.json"
      await SnapshotTerrain.preload({ roads: { src: "full.json", playbackSrc: "missing.json" } }, url)
      expect(network.mock.calls.map(([url]) => url)).toEqual(["https://example.org/preload-fallback/missing.json", "https://example.org/preload-fallback/full.json"])
      expect(await SnapshotAnnexes.bytes("https://example.org/preload-fallback/full.json")).toEqual(bytes)
      await expect(SnapshotAnnexes.bytes("https://example.org/preload-fallback/missing.json")).rejects.toThrow()
      expect(network).toHaveBeenCalledTimes(3)
    } finally { network.mockRestore() }
  })

  it("keeps a standalone survey when the imagery is live", () => {
    const sources = live()
    const woodland = { ...SILLY, cellM: 10, year: 2020, source: "survey", rows: ["64"] }
    expect(SnapshotGroups.isEmpty({ woodland })).toBe(false)
    const providers = SnapshotTerrain.providers({ woodland }, undefined, sources)
    expect(providers.woodland).toBe(woodland)
    expect(providers.imagery).toBe(sources.imagery)
    expect(providers.patches).toBeUndefined()
    expect(SnapshotTerrain.providers({ live: true, woodland }, undefined, sources)).toBe(sources)
  })

  it("is the live sources themselves when nothing of the ground is frozen", () => {
    const sources = live()
    expect(SnapshotTerrain.providers(undefined, undefined, sources)).toBe(sources)
    expect(SnapshotTerrain.providers({ live: true, relief: { src: "a.relief.zip" } }, undefined, sources)).toBe(sources)
  })

  it("reads a frozen group from its annex, asks nobody for it, and builds where the annex was taken", async () => {
    const sources = live()
    const documentUrl = "https://example.org/case/sighting.json"
    SnapshotAnnexes.hold(SnapshotAnnexes.address("s.relief.zip", documentUrl),
      await ReliefAnnex.encode({ takenOn: "2026-10-20", attribution: "IGN", patches: [{ ...PATCH, grid: grid(3, 3) }] }))
    const network = vi.spyOn(globalThis, "fetch")
    const providers = SnapshotTerrain.providers({ relief: { src: "s.relief.zip" } }, documentUrl, sources)
    const answered = await providers.elevation.getElevationGrid(SnapshotPatches.boundsOf(PATCH), { width: 65, height: 65 })
    expect(answered.width).toBe(3)
    expect(sources.elevation.getElevationGrid).not.toHaveBeenCalled()
    expect(network).not.toHaveBeenCalled()
    expect(providers.imagery).toBe(sources.imagery)
    await providers.patches!.ready
    const near = localMetersToGeo(120, 40, SILLY.lat, SILLY.lng)
    expect(providers.patches!.nearest(near.lat, near.lng)).toEqual(PATCH)
    network.mockRestore()
  })
})

describe("TerrainSnapshotTaker.plan", () => {
  it("is one patch for an observer who stays put", () => {
    expect(TerrainSnapshotTaker.plan(standing())).toEqual([PATCH])
  })

  it("follows a drive at the distance the scene builds a new patch at, and does not take the same ground twice on the way back", () => {
    const there = TerrainSnapshotTaker.plan(driving(1.5, 60))
    // 150 m between patches over 1.5 km, the first at the start.
    expect(there.length).toBeGreaterThanOrEqual(10)
    expect(there.length).toBeLessThanOrEqual(11)
    expect(TerrainSnapshotTaker.plan(driving(1.5, 60, true))).toHaveLength(there.length)
  })

  it("adds the far ring round the patch where a beam the recording claims goes past it, which the scene finds as such and not as the patch", () => {
    const sighting = standing()
    const far = localMetersToGeo(8000, 0, SILLY.lat, SILLY.lng)
    sighting.skyEvents = { beams: [{ id: "b", path: [{ ...SILLY, altitudeM: 100 }, { lat: far.lat, lng: far.lng, altitudeM: 100 }], wavelengthNm: 532, powerW: 10 }] }
    const plan = TerrainSnapshotTaker.plan(sighting)
    expect(plan).toEqual([PATCH, { ...SILLY, radiusM: 30000, far: true }])
    const index = new SnapshotPatches(Promise.resolve(plan))
    return index.ready.then(() => {
      expect(index.nearest(SILLY.lat, SILLY.lng)).toEqual(PATCH)
      expect(index.farRingOf(SILLY.lat, SILLY.lng)).toEqual({ ...SILLY, radiusM: 30000, far: true })
    })
  })

  it("adds the far ring under scenery that stands well past the patch, for a lighthouse on a far shore to stand on its own ground", () => {
    const sighting = standing()
    sighting.decor = [{ id: "lighthouse", kind: "building", eastM: 8500, northM: 0 }]
    // The patch of a witness who stays put goes out to 3 km for their scenery (see TerrainReach.decorReachFor), which is still far short of it.
    expect(TerrainSnapshotTaker.plan(sighting)).toEqual([{ ...SILLY, radiusM: 3000 }, { ...SILLY, radiusM: 30000, far: true }])
  })
})

describe("TerrainSnapshotTaker.freeze, land rising round a plain", () => {
  /** A plain at 80 m, with a mountain `summitM` high on the edge of what is asked, twenty kilometres off or more once the far relief is. */
  const source = (summitM: number) => ({
    getElevationGrid: vi.fn(async (bounds: GeoBounds, size: { width: number, height: number }) => {
      const heights = new Float32Array(size.width * size.height).fill(80)
      if (bounds.north - bounds.south > 0.1) heights[Math.floor(size.height / 2) * size.width + Math.floor(size.width / 6)] = summitM
      return { heights, ...size, bounds }
    })
  })
  const taken = async (summitM: number) => {
    const annex = await TerrainSnapshotTaker.freeze("relief", standing(), [PATCH], { elevation: source(summitM), elevationCredit: "r" } as never)
    return ReliefAnnex.decode(unzipSync(annex!.bytes)).patches.map(({ lat, lng, radiusM, far }) => ({ lat, lng, radiusM, ...(far ? { far } : {}) }))
  }

  it("keeps the far relief where mountains stand over the witness's level, which still fits the plan, and none on a plain", async () => {
    const kept = await taken(1500)
    expect(kept).toEqual([PATCH, { ...SILLY, radiusM: TerrainReach.RISING_RING_RADIUS_M, far: true }])
    expect(SnapshotPatches.fits(kept as never, [PATCH])).toBe(true)
    expect(SnapshotPatches.fits(kept as never, [{ ...PATCH, lat: PATCH.lat + 0.01 }])).toBe(false)
    expect(await taken(80)).toEqual([PATCH])
  })
})

describe("TerrainSnapshotTaker.plan, someone flying", () => {
  it("takes the sharp patch the scene builds round them, and the far ring round it", () => {
    const sighting = fromSightingJson({ version: 5, timeline: { keyframes: [] }, observerTrack: { keyframes: [{ t: 0, pose: { ...SILLY, elevationM: 3000, headingDeg: 0, pitchDeg: -30, fovDeg: 20 } }] } })
    // Marked flying: no roads, water or railways are taken for it, as the scene lays none round them.
    expect(TerrainSnapshotTaker.plan(sighting)).toEqual([{ ...SILLY, radiusM: 12000, flying: true }, { ...SILLY, radiusM: 30000, far: true }])
  })

  it("takes roads, water and railways round someone at a window, whose patch is past 5 km, each no further than the scene asks them", async () => {
    const sighting = fromSightingJson({ version: 5, timeline: { keyframes: [] }, observerTrack: { keyframes: [{ t: 0, pose: { ...SILLY, elevationM: 8, headingDeg: 0, pitchDeg: 0, fovDeg: 60 } }] } })
    const plan = TerrainSnapshotTaker.plan(sighting)
    expect(plan[0].radiusM).toBeGreaterThan(5000)
    expect(plan[0].flying).toBeUndefined()
    const asked: number[] = []
    const roads = { attribution: "r", contemporary: true, getRoads: vi.fn(async (bounds: { north: number, south: number }) => { asked.push((bounds.north - bounds.south) * 111_320 / 2); return [] }) }
    const annex = await TerrainSnapshotTaker.freeze("roads", sighting, plan.filter(patch => !patch.far), { roads } as never)
    expect(annex?.answered).toBe(1)
    expect(asked[0]).toBeCloseTo(1500, -1)
  })

  it("takes the crops of the year of the observation, and gives them back for that year only", async () => {
    const field = { crop: "wheat" as const, year: 2012, rings: [[SILLY, { lat: SILLY.lat + 0.001, lng: SILLY.lng }, { lat: SILLY.lat, lng: SILLY.lng + 0.001 }]] }
    const crops = { attribution: "RPG", getCrops: vi.fn(async () => [field]) }
    const sighting = fromSightingJson({ ...toSightingJson(standing()), time: "2012-06-29T06:06" } as never)
    const annex = await TerrainSnapshotTaker.freeze("crops", sighting, [PATCH], { crops } as never)
    expect(crops.getCrops).toHaveBeenCalledWith(expect.anything(), 2012)
    const provider = new SnapshotCropProvider(Promise.resolve(JSON.parse(new TextDecoder().decode(annex!.bytes))))
    expect(await provider.getCrops(SnapshotPatches.boundsOf(PATCH), 2012)).toEqual([field])
    expect(provider.attribution).toBe("RPG")
    expect(await provider.getCrops(SnapshotPatches.boundsOf(PATCH), 2013)).toEqual([])
  })

  it("asks the source once for patches round the same spot, each keeping the ways that reach into its own square", async () => {
    const near: RoadWay = { id: "near", surface: "paved", widthM: 6, points: [SILLY, { lat: SILLY.lat + 0.001, lng: SILLY.lng }] }
    const edge: RoadWay = { id: "edge", surface: "paved", widthM: 6, points: [{ lat: SILLY.lat + 0.012, lng: SILLY.lng }, { lat: SILLY.lat + 0.013, lng: SILLY.lng }] }
    const roads = { attribution: "r", contemporary: true, getRoads: vi.fn(async () => [near, edge]) }
    const drifted = localMetersToGeo(0, -5, SILLY.lat, SILLY.lng)
    const patches = [{ ...SILLY, radiusM: 4000 }, { lat: drifted.lat, lng: drifted.lng, radiusM: 3000 }, { ...SILLY, radiusM: 900 }]
    const annex = await TerrainSnapshotTaker.freeze("roads", standing(), patches, { roads } as never)
    expect(roads.getRoads).toHaveBeenCalledTimes(1)
    const data = JSON.parse(new TextDecoder().decode(annex!.bytes))
    expect(data.patches.map((patch: { at: number[] }) => patch.at.length)).toEqual([2, 2, 1])
  })
})

describe("SnapshotUpperAirProvider", () => {
  it("gives the answer heard for the same request, or for a window holding it, and fails otherwise", async () => {
    const answer = { status: "found" as const, samples: [], source: { id: "om", name: "Open-Meteo", url: "https://x" } }
    const provider = new SnapshotUpperAirProvider(Promise.resolve({ version: 1, takenOn: "", attribution: "", answers: [{ ...SILLY, startMs: 1000, endMs: 9000, answer }] }))
    expect(await provider.between(SILLY, 1000, 9000)).toBe(answer)
    expect(await provider.between({ lat: 0, lng: 0 }, 2000, 8000)).toBe(answer)
    expect((await provider.between(SILLY, 0, 20_000)).status).toBe("failed")
  })
})

describe("frozen ground along a drive", () => {
  const at = (x: number) => localMetersToGeo(x, 0, SILLY.lat, SILLY.lng)
  const patch = (x: number) => ({ ...at(x), radiusM: 900 })

  it("uses the same central patch in either direction, including seeks and a turn between the endpoints", async () => {
    const centre = patch(450)
    const index = new SnapshotPatches(Promise.resolve([patch(0), patch(300), centre, patch(900)]))
    await index.ready
    const route = [at(0), at(900), at(100)]
    for (const point of [at(900), at(0), at(75), at(225), at(700)]) {
      expect(index.forRoute(point.lat, point.lng, route)).toBe(centre)
    }
    const outside = at(1200)
    expect(index.forRoute(outside.lat, outside.lng, route)).toEqual(patch(900))
    expect(index.forRoute(SILLY.lat, SILLY.lng, [at(0), outside])).toEqual(patch(0))
  })

  it("keeps the nearest patch for flights, mixed scales and drives reaching the fading edge", async () => {
    for (const other of [{ ...patch(500), flying: true }, { ...patch(500), radiusM: 1200 }, patch(650), { ...patch(500), far: true }]) {
      const first = patch(0)
      const index = new SnapshotPatches(Promise.resolve([first, other]))
      await index.ready
      expect(index.forRoute(first.lat, first.lng, [at(0), at(1000)])).toBe(first)
    }
  })
})

describe("published surveys", () => {
  it("loads only the playback subset until inspection, and edits the original survey", async () => {
    const doc = "https://example.org/demo/view.json"
    const roads = { src: "full.json", playbackSrc: "view.roads.json" }
    const bounds = SnapshotPatches.boundsOf(PATCH)
    const json = vi.spyOn(SnapshotAnnexes, "json")
    const live = {} as TerrainProviders
    try {
      for (const src of [roads.src, roads.playbackSrc]) {
        SnapshotAnnexes.hold(SnapshotAnnexes.address(src, doc), new TextEncoder().encode(JSON.stringify({
          version: 1, patches: [{ ...PATCH, items: [{ id: src }] }]
        })))
      }
      const player = SnapshotTerrain.providers({ roads }, doc, live)
      expect(await player.roads!.getRoads(bounds)).toEqual([{ id: roads.playbackSrc }])
      expect(json).toHaveBeenCalledTimes(1)
      expect(await player.explore!().roads!.getRoads(bounds)).toEqual([{ id: roads.src }])
      const editing = SnapshotGroups.forEditing({ roads })
      expect(editing).toEqual({ roads: { src: roads.src } })
      expect(roads.playbackSrc).toBe("view.roads.json")
      const editor = SnapshotTerrain.providers(editing, doc, live)
      expect(editor.explore).toBeUndefined()
      expect(await editor.roads!.getRoads(bounds)).toEqual([{ id: roads.src }])
    } finally {
      json.mockRestore()
    }
  })
})
