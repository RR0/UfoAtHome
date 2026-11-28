import { describe, expect, it } from "vitest"
import { Kinematics } from "../../../src/engine/video/Kinematics.js"

describe("Kinematics", () => {
  it("turns pixels into metres at a distance, and a known length into a distance", () => {
    const beta = Kinematics.radiansPerPixel(0.85, 1280)
    expect(Kinematics.atDistance(1, beta, 28000)).toBeCloseTo(0.325, 3)
    expect(Kinematics.distanceOf(175, 920, beta)).toBeCloseTo(16413, -1)
    // The ship of PR149 as a ruler: 175 m over 920 pixels.
    expect(Kinematics.metresPerPixel(175, 920)).toBeCloseTo(0.190, 3)
  })

  it("finds an MQ-9's true airspeed from its 120 knots indicated (Haqq-Misra et al.: 75.5 m/s at 4 km, 83 at 5.8)", () => {
    const indicated = 120 * Kinematics.KNOT_MS
    expect(Kinematics.trueAirspeed(indicated, 4000)).toBeCloseTo(75.5, 0)
    expect(Kinematics.trueAirspeed(indicated, 5800)).toBeCloseTo(83, 0)
  })

  it("projects PR135's crossing onto the sea as its targeting system would, and puts a still object at three quarters of the aircraft's height", () => {
    // The paper's figures: 0.32 m a pixel at the island, 12.1 degrees under the horizontal, the group 198.1 px/s down and 69 px/s across.
    const beta = 0.32 / (5800 / Math.sin(12.1 * Kinematics.DEG))
    const ground = Kinematics.groundProjected(198.1, -69, beta, 12.1, 5800)
    expect(ground.metresPerPixel).toBeCloseTo(0.32, 6)
    expect(ground.alongMs).toBeCloseTo(-302.4, 0)
    expect(ground.speedMs / Kinematics.MPH_MS).toBeGreaterThan(626)
    expect(ground.speedMs / Kinematics.MPH_MS).toBeLessThan(705)
    // Measured (665 mph) and reported (480 mph) speeds, against the aircraft's track, from 5.8 km at 83 m/s: 78% and 72% of its height.
    expect(Kinematics.heightFor(-665 * Kinematics.MPH_MS, 83, 5800)! / 5800).toBeCloseTo(0.78, 2)
    expect(Kinematics.heightFor(-480 * Kinematics.MPH_MS, 83, 5800)! / 5800).toBeCloseTo(0.72, 2)
    // A pixel at a still object there: 0.07 m.
    const height = Kinematics.heightFor(-665 * Kinematics.MPH_MS, 83, 5800)!
    expect(Kinematics.metresPerPixelAt(height, 5800, 0.32)).toBeCloseTo(0.07, 2)
    expect(Kinematics.heightFor(500, 83, 5800)).toBeUndefined()
  })

  it("gives each object at a known length, at the distances supposed, and over the ground from an aircraft, from what is known", () => {
    const measure = { label: "A", frames: 90, cleanShare: 1, rate: { xPxS: -69, yPxS: 198.1, speedPxS: Math.hypot(69, 198.1) }, sizePx: 4 }
    const world = Kinematics.world([measure], {
      fieldDeg: 0.85, reference: { lengthM: 175, lengthPx: 920 }, distancesM: [1000], camera: { knots: 120, indicated: true, heightM: 5800, depressionDeg: 12.1 }
    }, 1280)
    expect(world.radPerPx).toBeCloseTo(0.85 * Math.PI / 180 / 1280, 12)
    expect(world.trueAirspeedMs).toBeCloseTo(83, 0)
    const [a] = world.objects
    expect(a.atReference!.sizeM).toBeCloseTo(4 * 175 / 920, 6)
    expect(a.atDistances[0].sizeM).toBeCloseTo(4 * world.radPerPx! * 1000, 9)
    expect(a.airborne!.groundSpeedMs / Kinematics.MPH_MS).toBeGreaterThan(626)
    expect(a.airborne!.stillHeightM! / 5800).toBeGreaterThan(0.74)
    expect(a.airborne!.stillHeightM! / 5800).toBeLessThan(0.82)
    // Nothing known: nothing in the world.
    expect(Kinematics.world([measure], {}, 1280).objects[0]).toEqual({ label: "A", sizePx: 4, atDistances: [] })
  })
})
