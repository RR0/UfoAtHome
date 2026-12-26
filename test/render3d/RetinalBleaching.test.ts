import { describe, expect, it } from "vitest"
import { RetinalBleaching } from "../../src/render3d/RetinalBleaching.js"

const FIELD = { width: 107, height: 60 }
const middle = (retina: RetinalBleaching) => (retina as unknown as { left: Float32Array }).left[45 * RetinalBleaching.WIDTH + 80]

describe("RetinalBleaching", () => {
  it("bleaches where a light brighter than the Sun falls, in a fraction of a second, and leaves the rest", () => {
    const retina = new RetinalBleaching()
    retina.advance(0, [], FIELD)
    // Chelyabinsk at its peak: some 850 000 lux at the eye, in the middle of the picture.
    const bolide = [{ ndcX: 0.0, ndcY: 0.0, lux: 8.5e5 }]
    for (let t = 20; t <= 300; t += 20) retina.advance(t, bolide, FIELD)
    expect(retina.any).toBe(true)
    expect(middle(retina)).toBeLessThan(0.3)
    const corner = (retina as unknown as { left: Float32Array }).left[0]
    expect(corner).toBe(1)
  })

  it("leaves nothing for a light no brighter than a bright meteor", () => {
    const retina = new RetinalBleaching()
    retina.advance(0, [], FIELD)
    for (let t = 20; t <= 2000; t += 20) retina.advance(t, [{ ndcX: 0, ndcY: 0, lux: 0.1 }], FIELD)
    expect(retina.any).toBe(false)
  })

  it("regenerates over minutes, a factor e in 110 s, and forgets everything on a jump", () => {
    const retina = new RetinalBleaching()
    retina.advance(0, [], FIELD)
    for (let t = 20; t <= 300; t += 20) retina.advance(t, [{ ndcX: 0, ndcY: 0, lux: 8.5e5 }], FIELD)
    const bleached = 1 - middle(retina)
    for (let t = 1300; t <= 110300; t += 1000) retina.advance(t, [], FIELD)
    expect(1 - middle(retina)).toBeCloseTo(bleached / Math.E, 2)
    retina.advance(500000, [], FIELD)
    expect(retina.any).toBe(false)
  })

  it("draws a sweeping light as a trail, not as the dots of the instants it was drawn at", () => {
    const retina = new RetinalBleaching()
    retina.advance(0, [{ ndcX: -0.5, ndcY: 0, lux: 8.5e5 }], FIELD)
    // One instant a second later, the light 27 degrees further: between them, the cells it crossed are bleached too.
    retina.advance(1000, [{ ndcX: 0, ndcY: 0, lux: 8.5e5 }], FIELD)
    const left = (retina as unknown as { left: Float32Array }).left
    const row = 45 * RetinalBleaching.WIDTH
    const along = Array.from({ length: 41 }, (_, i) => left[row + 40 + i])
    expect(Math.max(...along)).toBeLessThan(0.9)
  })

  it("glows where the light was for the first seconds, white then coloured, before it is only dark", () => {
    const retina = new RetinalBleaching()
    const glow = () => (retina as unknown as { glow: Float32Array }).glow[45 * RetinalBleaching.WIDTH + 80]
    retina.advance(0, [], FIELD)
    for (let t = 20; t <= 300; t += 20) retina.advance(t, [{ ndcX: 0, ndcY: 0, lux: 8.5e5 }], FIELD)
    // Bright at once: brighter than what the eye is adapted to.
    expect(glow()).toBeGreaterThan(1)
    for (let t = 400; t <= 1300; t += 100) retina.advance(t, [], FIELD)
    const atOne = glow()
    for (let t = 1400; t <= 5300; t += 100) retina.advance(t, [], FIELD)
    // A few hundredths of it left at five seconds, the dark one still there.
    expect(glow()).toBeLessThan(0.1 * atOne)
    expect(retina.any).toBe(true)
    expect(RetinalBleaching.flightAt(0)).toEqual([1, 1, 1])
    const indigo = RetinalBleaching.flightAt(1.4)
    expect(indigo[2]).toBeGreaterThan(indigo[0])
  })

  it("brings a jump in the recording to the retina the recording made, rather than a fresh one", () => {
    // A light that crosses the picture between 1 and 2 s, brighter than the Sun.
    const sourcesAt = (t: number) => t >= 1000 && t <= 2000 ? [{ ndcX: -0.5 + (t - 1000) / 1000, ndcY: 0, lux: 8.5e5 }] : []
    const played = new RetinalBleaching()
    played.advance(0, [], FIELD)
    for (let t = 100; t <= 60000; t += 100) played.advance(t, sourcesAt(t), FIELD)
    const replayed = new RetinalBleaching()
    replayed.replay(0, 60000, sourcesAt, FIELD)
    const left = (retina: RetinalBleaching) => (retina as unknown as { left: Float32Array }).left
    const a = left(played), b = left(replayed)
    let worst = 0
    for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]))
    expect(worst).toBeLessThan(0.01)
    expect(replayed.any).toBe(true)
    expect(replayed.atMs).toBe(60000)
  })

  it("starts a later replay from the retina it kept nearest before, with the same result", () => {
    const sourcesAt = (t: number) => t >= 1000 && t <= 2000 ? [{ ndcX: -0.5 + (t - 1000) / 1000, ndcY: 0, lux: 8.5e5 }] : []
    const history = {}
    const kept = new RetinalBleaching()
    kept.replay(0, 60000, sourcesAt, FIELD, history)
    kept.replay(0, 42300, sourcesAt, FIELD, history)
    const fresh = new RetinalBleaching()
    fresh.replay(0, 42300, sourcesAt, FIELD)
    const left = (retina: RetinalBleaching) => (retina as unknown as { left: Float32Array }).left
    const a = left(kept), b = left(fresh)
    let worst = 0
    for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]))
    expect(worst).toBeLessThan(1e-4)
    expect((kept as unknown as { snapshots: Map<number, unknown> }).snapshots.has(40000)).toBe(true)
  })

  it("replays the same moving flash through zooms, partial frames, short seeks and cached boundaries", () => {
    const history = {}
    const zoom = { width: 10.7, height: 6 }
    const frame = (t: number) => ({
      sources: t > 600 && t <= 1600 ? [{ ndcX: (t - 1100) / 2000, ndcY: 0, lux: 8.5e5 }] : [],
      fieldDeg: t < 1800 ? FIELD : zoom
    })
    const retina = new RetinalBleaching()
    const bytes = (eye: RetinalBleaching) => eye.texture.image.data as Uint16Array
    for (const t of [55000, 1275, 1390, 1050, 1100, 1375, 0, 1970, 55000, 1275]) {
      retina.replay(0, t, frame, zoom, history, 1600)
      const direct = new RetinalBleaching()
      direct.replay(0, t, at => frame(at).sources, FIELD, history, 1600)
      expect(bytes(retina).every((v, i) => v === bytes(direct)[i])).toBe(true)
      expect(retina.atMs).toBe(t)
    }
    retina.replay(0, 1275, () => [], FIELD, {})
    expect(retina.any).toBe(false)
  })
})
