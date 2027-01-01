import { describe, expect, it } from "vitest"
import { RoofDodge } from "../../../src/engine/place/RoofDodge.js"

/** The front seat and the top of the windscreen of the Buick of the Cash-Landrum case. */
const EYE = { upM: 1.14, aheadM: -0.09 }
const EDGE = { upM: 1.3, aheadM: 0.2 }

describe("RoofDodge", () => {
  it("sits back for what is under the edge of the roof", () => {
    expect(RoofDodge.leanDeg(EYE, EDGE, 20)).toBe(0)
  })

  it("leans no more than it takes to see the top of what is over it", () => {
    const lean = RoofDodge.leanDeg(EYE, EDGE, 45)
    expect(lean).toBeGreaterThan(5)
    expect(lean).toBeLessThan(20)
    const eye = RoofDodge.eyeAt(EYE, lean)
    const clear = Math.atan2(EDGE.upM - eye.upM, EDGE.aheadM - eye.aheadM) * 180 / Math.PI
    expect(clear).toBeGreaterThanOrEqual(46.9)
    expect(clear).toBeLessThan(47.5)
  })

  it("does not have those on the back seat bend for what they cannot get to see", () => {
    expect(RoofDodge.leanDeg({ upM: 1.1, aheadM: -0.95 }, EDGE, 45)).toBe(0)
  })

  it("comes forward over a moment, for what is ahead only", () => {
    const appears = (azimuthDeg: number) => (t: number) => ({ azimuthDeg, topDeg: t < 5000 ? 10 : 45 })
    const at = (t: number, azimuthDeg = 180) => RoofDodge.at(EYE, EDGE, appears(azimuthDeg), () => 181, t)
    expect(at(3000)).toBe(0)
    expect(at(5000)).toBeGreaterThan(2)
    expect(at(5000)).toBeLessThan(at(7000))
    expect(at(7000)).toBeCloseTo(RoofDodge.leanDeg(EYE, EDGE, 45), 3)
    expect(at(7000, 90)).toBe(0)
  })
})
