import { describe, expect, it } from "vitest"
import type { FoundPoint } from "../../../src/engine/video/MovingPoints.js"
import type { PointTrack } from "../../../src/engine/video/PointTracks.js"
import { TrackMeasures } from "../../../src/engine/video/TrackMeasures.js"

const FPS = 30000 / 1001

/** A track crossing at (vx, vy) px/s whose light beats at `hz` by `depth` about 1000, its position wobbling by `wobble` px at the beat. */
function track(label: string, y0: number, hz: number, depth: number, wobble = 0, phase = 0, frames = 151, vx = 30, vy = 5): PointTrack {
  const samples = Array.from({ length: frames }, (_, i) => {
    const t = i / FPS
    const beat = Math.sin(2 * Math.PI * hz * t + phase)
    const x = 100 + vx * t + wobble * beat
    const y = y0 + vy * t
    const point: FoundPoint = { x, y, peak: 255, area: Math.round(20 * (1 + depth * beat)), background: 140, flux: 1000 * (1 + depth * beat) }
    return { index: i, t, x, y, point }
  })
  return { label, samples, seen: frames }
}

describe("TrackMeasures", () => {
  it("finds the beat of each object's light, its amplitude and how far it stands out, over five seconds", () => {
    const measures = TrackMeasures.of([track("A", 100, 7.85, 0.2), track("B", 140, 7.11, 0.12, 0, 1.3), track("C", 180, 3.9, 0.15)], FPS)
    expect(measures.map(m => +m.brightness!.hz.toFixed(2))).toEqual([7.85, 7.11, 3.9])
    expect(measures[0].brightness!.amplitude).toBeCloseTo(0.2, 1)
    expect(measures[0].brightness!.prominence).toBeGreaterThan(100)
    expect(measures[0].brightness!.halfShare).toBeLessThan(0.05)
    expect(measures[1].size!.hz).toBeCloseTo(7.11, 1)
  })

  it("measures the rate across the picture", () => {
    const [a] = TrackMeasures.of([track("A", 100, 7, 0.2, 0, 0, 151, 69, 198)], FPS)
    expect(a.rate.xPxS).toBeCloseTo(69, 6)
    expect(a.rate.yPxS).toBeCloseTo(198, 6)
  })

  it("finds the position cycling at the beat against the others, not at its half", () => {
    const measures = TrackMeasures.of([track("A", 100, 7.6, 0.2, 0.6), track("B", 140, 7.1, 0.2), track("C", 180, 7.3, 0.2)], FPS)
    expect(measures[0].position!.atBeatPx).toBeGreaterThan(0.4)
    expect(measures[0].position!.atHalfPx).toBeLessThan(0.1)
  })

  it("leaves out a frame merged with another, rather than counting both objects' light in it", () => {
    const a = track("A", 100, 7.85, 0.2)
    const b = track("B", 100, 7.11, 0.2, 0, 0, 151, 30, 5)
    // B a hundred pixels off, but in frames 60 to 63 right on A.
    b.samples.forEach((s, i) => { if (i < 60 || i > 63) s.x += 100 })
    const [ma] = TrackMeasures.of([a, b], FPS)
    expect(ma.cleanShare).toBeCloseTo(147 / 151, 6)
  })
})
