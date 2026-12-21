import { describe, expect, it } from "vitest"
import { Sighting } from "../../src/engine/model/Sighting.js"
import { localMetersToGeo } from "../../src/render3d/terrain/GeoProjection.js"
import type { RoadWay } from "../../src/render3d/terrain/RoadProvider.js"
import type { RailwayLine } from "../../src/render3d/terrain/RailwayProvider.js"
import { PlaybackNetwork } from "../../src/render3d/terrain/snapshot/PlaybackNetwork.js"
import { VectorAnnex } from "../../src/render3d/terrain/snapshot/VectorAnnex.js"

const patch = { lat: 48, lng: 2, radiusM: 1500 }
const head = { takenOn: "2026-01-01", attribution: "survey", contemporary: true }
const at = (x: number, z: number) => localMetersToGeo(x, z, patch.lat, patch.lng)
const way = (id: string, x: number, z: number, end = x + 5): RoadWay =>
  ({ id, surface: "paved", widthM: 6, points: [at(x, z), at(end, z)] })
const line = (id: string, x: number, z: number, endZ: number): RailwayLine =>
  ({ id, kind: "rail", tracks: 1, gaugeMm: 1435, level: 0, points: [at(x, z), at(x, endZ)] })

function network(...views: [number | undefined, number?][]) {
  const sighting = Sighting.create({ year: 2000 }, [patch])
  views.forEach(([headingDeg, x], i) => sighting.observerTrack.addKeyframe(i * 1000, {
    ...at(x ?? 0, 0), elevationM: 0, headingDeg, pitchDeg: 0, fovDeg: 20
  }))
  return new PlaybackNetwork(sighting)
}

describe("PlaybackNetwork", () => {
  it("keeps the short sweep through north, long crossing segments, and later views", () => {
    const items = [way("north", 0, -600), way("east", 600, 0), way("south", 0, 600), way("cross", -700, -100, 700)]
    const source = VectorAnnex.of(head, [{ ...patch, items }])
    const result = network([300], [60], [90]).roads(source, [])
    expect(result.items.map(item => item.id)).toEqual(["north", "east", "cross"])
    expect(source.items).toHaveLength(4)
    expect(network([undefined]).roads(source, []).items).toEqual(items)
  })

  it("preserves patch membership and the minor ways near any part of a drive, including a seek", () => {
    const near = { ...way("near", 900, -50), minor: true }
    const items = [near, { ...way("far", 900, -700), minor: true }, { ...way("future", 900, -100), since: "2020" }]
    const source = { version: 1 as const, ...head, patches: [{ ...patch, items }, { ...patch, radiusM: 900, items: [near] }] }
    const result = network([0, 0], [0, 450], [0, 900]).roads(source, [])
    expect(result.items).toEqual([near])
    expect(result.patches.map(p => p.at)).toEqual([[0], [0]])
    expect(result.attribution).toBe(head.attribution)
  })

  it("retains a railway's connected approaches and crossing roads even outside the camera field", () => {
    const items = [line("visible", 0, -400, 500), line("approach", 0, 500, 600), line("other", 800, 500, 600),
      { ...line("tunnel", 0, -400, -500), level: -1 }]
    const view = network([0])
    const tracks = view.railways(VectorAnnex.of(head, [{ ...patch, items }]))
    expect(tracks.items.map(item => item.id)).toEqual(["visible", "approach"])
    const bridge = { ...way("bridge", -10, 550, 10), minor: true }
    expect(view.roads(VectorAnnex.of(head, [{ ...patch, items: [bridge] }]), tracks.items).items).toEqual([bridge])
  })
})
