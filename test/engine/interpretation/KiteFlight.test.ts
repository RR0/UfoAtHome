import { describe, expect, test } from "vitest"
import { KiteFlight } from "../../../src/modules/interpretations/kites/KiteFlight.js"
import type { KiteFlightJson, KiteSample } from "../../../src/modules/interpretations/kites/KiteFlight.js"
import type { KiteTypeId } from "../../../src/modules/interpretations/kites/KiteType.js"

const STEADY = { alongMS: 0, acrossMS: 0, timescaleS: 8 }
const flight = (kite: KiteTypeId, more: Partial<KiteFlightJson> = {}): KiteFlightJson =>
  ({ id: "k", kite, site: { eastM: 0, northM: 0 }, wind: { towardDeg: 90, speedMS: 5 }, turbulence: STEADY, durationS: 60, ...more })
const last = (samples: KiteSample[]) => samples[samples.length - 1]
/** The angle the kite stands at above the hand, degrees, as seen from it. */
const elevation = (sample: KiteSample) => Math.atan2(sample.z - KiteFlight.HAND_M, Math.hypot(sample.x, sample.y)) * 180 / Math.PI

describe("KiteFlight", () => {
  test("flies each kite at the angle such kites are seen at, in a 5 m/s wind on 60 m of line", () => {
    const diamond = elevation(last(KiteFlight.trajectory(flight("diamond"))))
    const delta = elevation(last(KiteFlight.trajectory(flight("delta"))))
    const box = elevation(last(KiteFlight.trajectory(flight("box"))))
    expect(diamond).toBeGreaterThan(45)
    expect(diamond).toBeLessThan(62)
    expect(delta).toBeGreaterThan(60)
    expect(delta).toBeLessThan(72)
    expect(box).toBeGreaterThan(38)
    expect(box).toBeLessThan(50)
  })

  test("flies downwind of the hand, its nose into the wind", () => {
    const end = last(KiteFlight.trajectory(flight("diamond")))
    // The wind blows towards the east: the kite is east of the hand, facing west.
    expect(end.x).toBeGreaterThan(30)
    expect(Math.abs(end.y)).toBeLessThan(1)
    expect(end.headingDeg).toBeCloseTo(270, 0)
  })

  test("comes down when the wind no longer lifts its weight", () => {
    const calm = last(KiteFlight.trajectory(flight("box", { wind: { towardDeg: 90, speedMS: 1.5 } })))
    expect(calm.flying).toBe(false)
    expect(calm.z).toBeCloseTo(0, 5)
    const breeze = last(KiteFlight.trajectory(flight("box", { wind: { towardDeg: 90, speedMS: 4 } })))
    expect(breeze.flying).toBe(true)
  })

  test("sinks slowly in a lull instead of dropping to the ground and leaping back up", () => {
    // A big box kite with lanterns on 1200 m of line, at the edge of what a 3.4 m/s wind holds up: its lulls take it out of balance.
    const samples = KiteFlight.trajectory(flight("box", {
      kite: { id: "box", spanM: 1.5, lengthM: 2, depthM: 1.5, areaM2: 4, massKg: 1.5 }, lineM: 1200, lineMassKgM: 0.0008,
      wind: { towardDeg: 263, speedMS: 3.4 }, windsAloft: [{ atM: 230, towardDeg: 275, speedMS: 5.8 }, { atM: 650, towardDeg: 297, speedMS: 4.7 }],
      turbulence: undefined, lanterns: { count: 2, fromKiteM: 3, spacingM: 2, massKg: 0.2 }, durationS: 600, seed: 3
    }))
    const aloft = samples.slice(Math.round(60 / KiteFlight.STEP_S))
    expect(aloft.some(s => !s.flying)).toBe(true)
    for (let i = 1; i < aloft.length; i++) {
      if (!aloft[i].flying) expect(aloft[i - 1].z - aloft[i].z).toBeLessThanOrEqual(KiteFlight.SINK_MS * KiteFlight.STEP_S + 1e-9)
    }
    expect(Math.min(...aloft.map(s => s.z))).toBeGreaterThan(200)
  })

  test("climbs as its line is let out and is gone once it is reeled back in", () => {
    const samples = KiteFlight.trajectory(flight("delta", { flown: { fromT: 0, untilT: 60000 }, durationS: 200 }))
    const at = (s: number) => samples.find(sample => sample.t >= s * 1000)!
    expect(at(10).z).toBeLessThan(at(30).z)
    expect(at(30).z).toBeLessThan(at(50).z)
    expect(at(50).z).toBeGreaterThan(40)
    const end = last(samples)
    expect(end.t).toBeLessThan(140000)
    expect(end.flying).toBe(false)
    const bodies = KiteFlight.bodiesOf(flight("delta", { flown: { fromT: 0, untilT: 60000 }, durationS: 200 }))
    expect(bodies[0].track[bodies[0].track.length - 1].present).toBe(false)
  })

  test("hangs its lanterns on the line under it, their weight bringing it lower", () => {
    const bare = last(KiteFlight.trajectory(flight("diamond", { wind: { towardDeg: 90, speedMS: 6 } })))
    const laden = last(KiteFlight.trajectory(flight("diamond", { wind: { towardDeg: 90, speedMS: 6 }, lanterns: { count: 3, massKg: 0.05 } })))
    expect(elevation(laden)).toBeLessThan(elevation(bare))
    expect(laden.lanterns).toHaveLength(3)
    for (let i = 0; i < 3; i++) {
      expect(laden.lanterns[i].z).toBeLessThan(i === 0 ? laden.z : laden.lanterns[i - 1].z)
      expect(laden.lanterns[i].x).toBeLessThan(i === 0 ? laden.x : laden.lanterns[i - 1].x)
    }
  })

  test("keeps its lanterns on the line from the hand to the kite where it is, which turns about the hand as the kite strays", () => {
    const samples = KiteFlight.trajectory(flight("diamond", {
      wind: { towardDeg: 90, speedMS: 6 }, turbulence: { alongMS: 1.2, acrossMS: 1.2, timescaleS: 8 }, lanterns: { count: 3, massKg: 0.05 }, seed: 7
    }))
    const azimuth = (p: { x: number, y: number }) => Math.atan2(p.x, p.y) * 180 / Math.PI
    for (const sample of samples.filter(s => s.flying)) {
      for (const lantern of sample.lanterns) expect(azimuth(lantern)).toBeCloseTo(azimuth(sample), 6)
    }
    // The kite strays to either side of downwind: the line, lanterns and all, turns with it.
    const turned = samples.filter(s => s.flying).map(s => azimuth(s.lanterns[2]))
    expect(Math.max(...turned) - Math.min(...turned)).toBeGreaterThan(5)
  })

  test("follows the scene's wind as it changes: a gust that veers it swings the line round the hand, and a steady one changes nothing", () => {
    const stated = flight("diamond", { wind: { towardDeg: 90, speedMS: 6 }, durationS: 40 })
    const steady = { at: () => ({ towardDeg: 30, speedMS: 4 }) }
    expect(KiteFlight.trajectory(stated, steady)).toEqual(KiteFlight.trajectory(stated))
    const gust = { at: (t: number) => t < 20000 ? { towardDeg: 30, speedMS: 4 } : { towardDeg: 55, speedMS: 6 } }
    const samples = KiteFlight.trajectory(stated, gust)
    const azimuth = (s: KiteSample) => Math.atan2(s.x, s.y) * 180 / Math.PI
    const before = samples.find(s => s.t === 19000)!, after = samples.find(s => s.t === 30000)!
    // Turned by the 25 degrees the scene's wind turned, give or take its own stray; its lanterns, had it any, with it.
    expect(azimuth(after) - azimuth(before)).toBeGreaterThan(15)
    expect(azimuth(after) - azimuth(before)).toBeLessThan(35)
  })

  test("draws the kite and each lantern as a body, lit as stated", () => {
    const bodies = KiteFlight.bodiesOf(flight("diamond", {
      leds: { candela: 30, color: "#40c0ff" }, lanterns: { count: 2, colors: ["#d0302a", "#30a050"] }, explains: ["light"]
    }))
    expect(bodies.map(body => body.id)).toEqual(["k-kite", "k-lantern-1", "k-lantern-2"])
    expect(bodies[0].track[0].lights?.["light-led"]).toBeGreaterThan(0)
    expect(bodies[0].modelParameters?.ledColor).toBe("#40c0ff")
    expect(bodies[1].modelParameters?.paperColor).toBe("#d0302a")
    expect(bodies[2].modelParameters?.paperColor).toBe("#30a050")
    // A lantern glows whole: its light is the body's own too, what draws it as a point once it is under a pixel.
    expect(bodies[1].track[0].appearance?.luminanceCdM2).toBe(bodies[1].track[0].lights?.["light-paper"])
    expect(bodies[1].track[0].appearance?.luminanceCdM2).toBeGreaterThan(0)
    expect(bodies.every(body => body.ensemble === "k")).toBe(true)
  })

  test("wanders in its gusts the same way for the same seed", () => {
    const gusty = { alongMS: 1, acrossMS: 1, timescaleS: 8 }
    const a = KiteFlight.trajectory(flight("delta", { turbulence: gusty, seed: 7 }))
    const b = KiteFlight.trajectory(flight("delta", { turbulence: gusty, seed: 7 }))
    expect(last(a)).toEqual(last(b))
    const ys = a.map(sample => sample.y)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(3)
  })
})
