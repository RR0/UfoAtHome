import { describe, expect, it } from "vitest"
import type { FoundPoint } from "../../../src/engine/video/MovingPoints.js"
import { PointTracks, type PointsFrame } from "../../../src/engine/video/PointTracks.js"

const at = (x: number, y: number): FoundPoint => ({ x, y, peak: 255, area: 9, background: 140, flux: 500 })

/** Frames of objects moving straight, each `[x0, y0, vx, vy]`, every frame; `drop(i, k)` says whether object k is unseen in frame i. */
function frames(objects: number[][], count: number, drop: (i: number, k: number) => boolean = () => false, extra: (i: number) => FoundPoint[] = () => []): PointsFrame[] {
  return Array.from({ length: count }, (_, i) => ({
    index: i,
    t: i / 30,
    points: [...objects.flatMap(([x, y, vx, vy], k) => drop(i, k) ? [] : [at(Math.round(x + vx * i), Math.round(y + vy * i))]), ...extra(i)]
  }))
}

describe("PointTracks", () => {
  it("gives each point of a frame to the object expected nearest, all in all", () => {
    expect(PointTracks.assign([[1, 2], [1, 10]], 2)).toEqual([1, 0])
    expect(PointTracks.assign([[Infinity], [3]], 1)).toEqual([-1, 0])
    expect(PointTracks.assign([[4, 1, 3], [2, 0, 5], [3, 2, 2]], 3)).toEqual([1, 0, 2])
  })

  it("follows two objects through the frames where they merge into one spot, and keeps them apart after", () => {
    // Two objects crossing: they meet at frame 20, where one spot stands for both, for two frames.
    const crossing = frames([[10, 50, 4, 0], [170, 54, 4 - 8, 0]], 40, (i, k) => k === 1 && (i === 20 || i === 21))
    const tracks = PointTracks.follow(crossing)
    expect(tracks).toHaveLength(2)
    const a = tracks.find(track => track.samples[0].x === 10)!
    expect(a.samples).toHaveLength(40)
    expect(a.samples[39].x).toBe(10 + 4 * 39)
    const b = tracks.find(track => track.samples[0].x === 170)!
    expect(b.seen).toBe(38)
    expect(b.samples[39].x).toBe(170 - 4 * 39)
  })

  it("drops what is caught a few times only, and keeps as many objects as are looked for, the longest", () => {
    const withGlyph = frames([[20, 20, 1, 0], [20, 60, 1, 0], [20, 90, 1, 1]], 30, (i, k) => k === 2 && i > 12, i => i % 9 === 0 ? [at(100, 10)] : [])
    expect(PointTracks.follow(withGlyph).map(track => track.label)).toEqual(["A", "B", "C"])
    expect(PointTracks.follow(withGlyph, { objects: 2 }).map(track => track.seen)).toEqual([30, 30])
  })

  it("names objects A to Z, then AA", () => {
    expect([0, 25, 26, 27].map(PointTracks.letter)).toEqual(["A", "Z", "AA", "AB"])
  })
})
