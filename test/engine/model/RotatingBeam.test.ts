import { describe, expect, it } from "vitest"
import { RotatingBeam, type RotatingPattern } from "../../../src/engine/model/RotatingBeam.js"
import { lightShareAt, type DecorLight } from "../../../src/engine/model/Decor.js"

describe("A light that turns", () => {
  /** Three lenses, a turn in fifteen seconds. */
  const optic: RotatingPattern = { kind: "rotating", turnsPerMinute: 4, beams: 3, widthDeg: 2.4 }

  it("flashes as each beam goes by", () => {
    for (const t of [0, 5000, 10000, 15000]) expect(RotatingBeam.shareAt(optic, t)).toBeCloseTo(1, 6)
    expect(RotatingBeam.shareAt(optic, 2500)).toBeLessThan(1e-6)
  })

  it("rises and falls in the time a beam takes: 2.4 degrees at 24 degrees a second", () => {
    expect(RotatingBeam.shareAt(optic, 4950)).toBeCloseTo(.5, 3)
    expect(RotatingBeam.shareAt(optic, 5050)).toBeCloseTo(.5, 3)
    expect(RotatingBeam.shareAt(optic, 4900)).toBeLessThan(.1)
  })

  it("reaches whoever stands further round later", () => {
    expect(RotatingBeam.shareAt(optic, 0, 24)).toBeLessThan(1e-6)
    expect(RotatingBeam.shareAt(optic, 1000, 24)).toBeCloseTo(1, 6)
  })

  it("keeps the glow of its lantern between two beams", () => {
    const glowing = { ...optic, glow: 1e-4 }
    expect(RotatingBeam.shareAt(glowing, 2500)).toBeCloseTo(1e-4, 8)
    expect(RotatingBeam.shareAt(glowing, 0)).toBeCloseTo(1, 6)
  })

  it("has the same light in an exposure however it is cut", () => {
    let sum = 0
    for (let t = 4000; t < 6000; t++) sum += RotatingBeam.shareAt(optic, t + .5) / 2000
    expect(RotatingBeam.meanBetween(optic, 4000, 6000)).toBeCloseTo(sum, 5)
    expect((RotatingBeam.meanBetween(optic, 4000, 5010) * 1010 + RotatingBeam.meanBetween(optic, 5010, 6000) * 990) / 2000).toBeCloseTo(sum, 5)
  })

  it("is dark when it is switched off", () => {
    const light: DecorLight = { id: "lamp", offsetM: { x: 0, y: 0, z: 0 }, color: "#ffffff", pattern: optic, keyframes: [{ t: 3000, intensity: 0 }] }
    expect(lightShareAt(light, 0)).toBeCloseTo(1, 6)
    expect(lightShareAt(light, 5000)).toBe(0)
  })
})
