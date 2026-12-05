import { describe, expect, it } from "vitest"
import { Indicators } from "../../../src/engine/model/Indicators.js"
import { lightOnFractionBetween, lightStateAt } from "../../../src/engine/model/Decor.js"

describe("Indicators", () => {
  it("blinks nothing when nothing is said, or when the indicators stay off", () => {
    expect(Indicators.lamps({})).toEqual([])
    expect(Indicators.lamps({ indicators: "off", indicatorKeyframes: [{ t: 0, mode: "off" }] })).toEqual([])
  })

  it("blinks the lamps of the side the stalk is pushed to, front and rear, and all four for the hazard warning", () => {
    const lamps = Indicators.lamps({ indicatorKeyframes: [{ t: 0, mode: "left" }, { t: 4000, mode: "hazard" }, { t: 8000, mode: "off" }] })
    const lit = (t: number) => lamps.filter(lamp => lightStateAt(lamp, t).intensity > 0).map(lamp => lamp.id).sort()

    expect(lit(1000)).toEqual(["indicator-front-left", "indicator-rear-left"])
    expect(lit(5000)).toHaveLength(4)
    expect(lit(9000)).toEqual([])
  })

  it("blinks amber at the rate the regulations ask, half lit, from the instant it is switched on", () => {
    const [lamp] = Indicators.lamps({ indicatorKeyframes: [{ t: 1234, mode: "right" }] }).filter(candidate => candidate.id === "indicator-front-right")
    const periodMs = 60_000 / Indicators.PER_MINUTE

    expect(Indicators.PER_MINUTE).toBeGreaterThanOrEqual(60)
    expect(Indicators.PER_MINUTE).toBeLessThanOrEqual(120)
    expect(lamp.color).toBe("#ffa500")
    expect(lightOnFractionBetween(lamp, 1234, 1234 + periodMs / 2)).toBeCloseTo(1, 6)
    expect(lightOnFractionBetween(lamp, 1234 + periodMs / 2, 1234 + periodMs)).toBeCloseTo(0, 6)
    expect(lightOnFractionBetween(lamp, 0, 1234)).toBe(0)
  })

  it("puts its lamps at the corners, the front ones forward (+z, see DecorLight.offsetM)", () => {
    const lamps = Indicators.lamps({ indicators: "hazard" })
    const front = lamps.find(lamp => lamp.id === "indicator-front-left")!
    const rear = lamps.find(lamp => lamp.id === "indicator-rear-right")!

    expect(front.offsetM.z).toBeGreaterThan(0)
    expect(front.offsetM.x).toBeLessThan(0)
    expect(rear.offsetM.z).toBeLessThan(0)
    expect(rear.offsetM.x).toBeGreaterThan(0)
    expect(lamps.every(lamp => Indicators.isLamp(lamp.id))).toBe(true)
  })

  it("reads the setting at an instant hold-last, the stated one until the first change", () => {
    const vehicle = { indicators: "off" as const, indicatorKeyframes: [{ t: 2000, mode: "right" as const }] }
    expect(Indicators.at(vehicle, 0)).toBe("off")
    expect(Indicators.at(vehicle, 2000)).toBe("right")
    expect(Indicators.at({ indicators: "left" }, 500)).toBe("left")
    expect(Indicators.at({}, 500)).toBe("off")
  })
})
