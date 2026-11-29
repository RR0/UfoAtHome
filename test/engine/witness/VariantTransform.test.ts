import { describe, expect, it } from "vitest"
import { VariantTransform } from "../../../src/engine/witness/VariantTransform.js"

describe("The account as a variant reads it", () => {
  const variant = new VariantTransform({ clockMinutes: 3, headingDeg: 22, elevationFactor: 1.2, sizeFactor: 4, durationFactor: 2, dateShiftDays: -1 })

  it("turns and raises each direction, shrinks each size, slows the motion and moves the sky to the instant it says", () => {
    expect(variant.aim({ azimuthDeg: 350, altitudeDeg: 25 })).toEqual({ azimuthDeg: 12, altitudeDeg: 30 })
    expect(variant.angular({ widthDeg: 2, heightDeg: 1 })).toEqual({ widthDeg: 0.5, heightDeg: 0.25 })
    expect(variant.accountT(10_000)).toBe(5000)
    expect(variant.skyShiftMs).toBe((3 - 1440) * 60_000)
    expect(variant.identity).toBe(false)
  })

  it("mirrors the heading before turning it, and moves nothing when it invokes no bias", () => {
    expect(new VariantTransform({ clockMinutes: 0, headingDeg: 10, elevationFactor: 1, sizeFactor: 1, mirrored: true }).aim({ azimuthDeg: 90, altitudeDeg: 5 }))
      .toEqual({ azimuthDeg: 280, altitudeDeg: 5 })
    const none = new VariantTransform({ clockMinutes: 0, headingDeg: 0, elevationFactor: 1, sizeFactor: 1 })
    expect(none.identity).toBe(true)
    expect(none.accountT(1234)).toBe(1234)
  })
})
