import { describe, expect, it } from "vitest"
import { ReliefHorizon } from "../../../src/engine/scenario/ReliefHorizon.js"
import { TestRelief } from "./TestRelief.js"

describe("The skyline the relief draws around a place", () => {
  it("stands as high as a ridge seen from the eye, and as low as the Earth's curve leaves flat ground", async () => {
    const horizon = await ReliefHorizon.around(TestRelief.provider(TestRelief.ridgeEast(5000, 500)), 37.3, -115.5)
    expect(horizon.groundM).toBeCloseTo(100, 0)
    // Its near edge, within the grid's postings, some 470 m apart.
    expect(Math.abs(horizon.altitudeAt(90) - Math.atan2(500 - 1.7, 5000) * 180 / Math.PI)).toBeLessThan(0.6)
    // Westwards, flat ground dips below the horizontal with the curve.
    expect(horizon.altitudeAt(270)).toBeLessThan(0)
    expect(horizon.altitudeAt(270)).toBeGreaterThan(-0.5)
  })

  it("hides a body of the sky below it, and a body farther than the ridge, but neither a body nearer nor one standing on the summit", async () => {
    const horizon = await ReliefHorizon.around(TestRelief.provider(TestRelief.ridgeEast(5000, 500)), 37.3, -115.5)
    expect(horizon.hides(90, 3)).toBe(true)
    expect(horizon.hides(90.5, 3)).toBe(true)
    expect(horizon.hides(90, 8)).toBe(false)
    expect(horizon.hides(270, 3)).toBe(false)
    expect(horizon.hides(90, 3, 20_000)).toBe(true)
    expect(horizon.hides(90, 3, 2000)).toBe(false)
    expect(horizon.hides(90, Math.atan2(500, 5500) * 180 / Math.PI, 5500)).toBe(false)
  })
})
