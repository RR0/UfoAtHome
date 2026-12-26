import { describe, expect, test } from "vitest"
import { Instruments } from "../../src/engine/instrument/Instrument.js"
import { LimitingMagnitude } from "../../src/engine/instrument/LimitingMagnitude.js"
import { SkyDetection, type SkyTracking } from "../../src/render3d/SkyDetection.js"

describe("Moving points and extended sky sources", () => {
  const sky = (alt: number) => alt < 20 ? 0.002 : 0.0002
  const eye = (tracking?: SkyTracking) => new SkyDetection(Instruments.default, 70, undefined, undefined, 6.5, sky, tracking)
  const camera = (seconds: number, id = "slr-35mm-50") => {
    const device = Instruments.byId(id)
    const field = Instruments.fieldOfViewDeg(device)
    const gain = LimitingMagnitude.gainFor(device, { fieldOfViewDeg: field, exposureSeconds: seconds })
    return new SkyDetection(device, field, undefined, seconds, 6.5 + gain, sky)
  }

  test("panning across north cancels angular motion and a turn at the zenith has no azimuthal effect", () => {
    const now = { altitudeDeg: 0, azimuthDeg: 0.1 }, past = { altitudeDeg: 0, azimuthDeg: 359.9 }
    const pose = (headingDeg: number) => ({ headingDeg, pitchDeg: 0, fovDeg: 50, elevationM: 0 })
    const tracked = eye({ from: pose(359.9), to: pose(0.1), seconds: 0.02 })
    expect(eye().speed(now, past, 0.02)).toBeCloseTo(Math.PI / 18, 5)
    expect(tracked.speed(now, past, 0.02)).toBeLessThan(1e-5)
    expect(eye().speed({ ...now, altitudeDeg: 90 }, { ...past, altitudeDeg: 90 }, 0.02)).toBeLessThan(1e-10)
  })

  test("each medium loses sensitivity to motion according to the actual integration time", () => {
    for (const device of [eye(), camera(0.1), camera(1 / 48, "cine-35mm-broadcast"), camera(1 / 60, "dashcam")]) {
      const limit = device.headLimitLux(50, 0)
      expect(device.headLimitLux(50, 0.3)).toBeGreaterThan(limit)
      expect(device.headLimitLux(10, 0)).toBeGreaterThan(limit)
      expect(SkyDetection.visibility(limit, limit)).toBeCloseTo(0.5)
      expect(SkyDetection.visibility(100 * limit, device.headLimitLux(50, 0.3))).toBe(1)
    }
    const loss = (s: number) => camera(s).headLimitLux(50, 0.1) / camera(s).headLimitLux(50, 0)
    expect(loss(1)).toBeGreaterThan(loss(0.01))
    // The limit for a rapidly moving object levels off instead of gaining like a stationary star.
    expect(camera(20).headLimitLux(50, 0.1) / camera(1).headLimitLux(50, 0.1)).toBeCloseTo(1, 2)
  })

  test("an extended source needs more total flux against a bright sky or over a wider patch", () => {
    for (const device of [eye(), camera(0.02), camera(1 / 48, "cine-35mm-broadcast")]) {
      const area = 1e-5
      const threshold = device.trainLimitCdM2(50, area)
      expect(device.trainLimitCdM2(10, area)).toBeGreaterThan(threshold)
      expect(device.trainLimitCdM2(50, 10 * area) * 10).toBeGreaterThan(threshold)
      expect(Number.isFinite(device.trainLimitCdM2(50, 0))).toBe(true)
    }
    expect(camera(0.1).trainLimitCdM2(50, 1e-5)).toBeLessThan(camera(0.01).trainLimitCdM2(50, 1e-5))
  })
})
