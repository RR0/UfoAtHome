import { describe, expect, test } from "vitest"
import type { DecorObject } from "../../../src/engine/model/Decor.js"
import { resolveDecorPlacementAt } from "../../../src/engine/model/Decor.js"
import { VehicleMotion } from "../../../src/engine/movement/VehicleMotion.js"

const going = (track: DecorObject["track"], kind: DecorObject["kind"] = "vehicle") =>
  ({ id: "car", kind, eastM: 0, northM: 0, track }) as unknown as DecorObject
/** Comes at 20 m/s, slows to a stop 220 m on, waits, and goes off. */
const stopping = going([
  { t: 0, eastM: 0, northM: 0 }, { t: 10_000, eastM: 0, northM: 200 }, { t: 13_000, eastM: 0, northM: 230 },
  { t: 30_000, eastM: 0, northM: 230 }, { t: 34_000, eastM: 0, northM: 255 }, { t: 40_000, eastM: 0, northM: 330 }
])
const speedAt = (decor: DecorObject, t: number) =>
  (resolveDecorPlacementAt(decor, t + 5).northM - resolveDecorPlacementAt(decor, t - 5).northM) / 0.01

describe("VehicleMotion", () => {
  test("is where the recording says at each instant it says", () => {
    for (const keyframe of stopping.track!) expect(resolveDecorPlacementAt(stopping, keyframe.t).northM).toBeCloseTo(keyframe.northM, 6)
  })

  test("never changes speed at once, nor goes back", () => {
    for (let t = 20; t < 39_980; t += 10) {
      expect(speedAt(stopping, t)).toBeGreaterThanOrEqual(-1e-6)
      expect(Math.abs(speedAt(stopping, t + 10) - speedAt(stopping, t))).toBeLessThan(0.15)
    }
    expect(speedAt(stopping, 12_950)).toBeLessThan(1)
    expect(speedAt(stopping, 30_050)).toBeLessThan(1)
  })

  test("keeps a steady speed steady, and its body level", () => {
    const steady = going([{ t: 0, eastM: 0, northM: 0 }, { t: 3000, eastM: 0, northM: 60 }, { t: 10_000, eastM: 0, northM: 200 }])
    for (let t = 500; t < 9500; t += 500) {
      expect(speedAt(steady, t)).toBeCloseTo(20, 4)
      expect(VehicleMotion.pitchDegAt(steady, t)).toBeCloseTo(0, 6)
    }
  })

  test("dives as it brakes, comes back past level once stopped, and settles", () => {
    expect(VehicleMotion.pitchDegAt(stopping, 12_800)).toBeLessThan(-1.5)
    expect(VehicleMotion.swayM(stopping, 12_800)).toBeGreaterThan(0.02)
    const after = Array.from({ length: 100 }, (_, i) => VehicleMotion.pitchDegAt(stopping, 13_000 + i * 10))
    expect(Math.max(...after)).toBeGreaterThan(0.5)
    expect(Math.abs(VehicleMotion.pitchDegAt(stopping, 16_500))).toBeLessThan(0.02)
    expect(VehicleMotion.pitchDegAt(stopping, 30_800)).toBeGreaterThan(0.5)
  })

  test("does not rock while it is driven, whatever speed it changes to", () => {
    const driven = going([
      { t: 0, eastM: 0, northM: 0 }, { t: 10_000, eastM: 0, northM: 200 }, { t: 16_000, eastM: 0, northM: 290 }, { t: 30_000, eastM: 0, northM: 500 }
    ])
    // It only slows down: its nose is never lifted, and dips once.
    const pitches = Array.from({ length: 1600 }, (_, i) => VehicleMotion.pitchDegAt(driven, i * 10))
    expect(Math.max(...pitches)).toBeLessThan(0.1)
    expect(Math.min(...pitches)).toBeGreaterThan(-0.8)
  })

  test("lifts its nose as it brakes backing up", () => {
    const backing = going(stopping.track!.map(keyframe => ({ ...keyframe, headingDeg: 180 })))
    expect(VehicleMotion.pitchDegAt(backing, 12_800)).toBeCloseTo(-VehicleMotion.pitchDegAt(going(stopping.track!.map(k => ({ ...k, headingDeg: 0 }))), 12_800), 6)
    expect(VehicleMotion.pitchDegAt(backing, 12_800)).toBeGreaterThan(1.5)
  })

  test("rocks without a jump", () => {
    for (let t = 0; t < 40_000; t += 10) {
      expect(Math.abs(VehicleMotion.pitchDegAt(stopping, t + 10) - VehicleMotion.pitchDegAt(stopping, t))).toBeLessThan(0.35)
    }
  })

  test("leaves everything else going from place to place at a constant speed", () => {
    const aircraft = going(stopping.track, "aircraft")
    expect(resolveDecorPlacementAt(aircraft, 11_500).northM).toBeCloseTo(215, 6)
    expect(VehicleMotion.pitchDegAt(aircraft, 12_800)).toBe(0)
  })
})
