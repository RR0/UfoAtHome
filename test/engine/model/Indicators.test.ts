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

    expect(lit(1000)).toEqual(["indicator-front-left", "indicator-rear-left", "indicator-telltale-left"])
    expect(lit(5000)).toHaveLength(6)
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

  it("blinks a green arrow on the dashboard with the lamps of its side, thousands of times fainter", () => {
    const lamps = Indicators.lamps({ indicators: "right" })
    const arrow = lamps.find(lamp => lamp.id === "indicator-telltale-right")!
    const outside = lamps.find(lamp => lamp.id === "indicator-front-right")!

    expect(arrow.color).toBe("#33ff66")
    expect(arrow.intensity).toBeLessThan(outside.intensity! / 100)
    expect(arrow.pattern).toEqual(outside.pattern)
    expect(lamps.find(lamp => lamp.id === "indicator-telltale-left")!.intensity).toBe(0)
  })

  it("places the arrows from the driver's eye, ahead of it and under its line of sight, whatever the vehicle", () => {
    const arrows = Indicators.lamps({ indicators: "hazard" }).filter(lamp => Indicators.isTelltale(lamp.id))

    expect(arrows).toHaveLength(2)
    for (const arrow of arrows) {
      expect(arrow.offsetM.z).toBeGreaterThan(0.4)
      expect(arrow.offsetM.y).toBeLessThan(0)
    }
  })

  it("clicks the relay as the lamps light and as they go out, in time with them", () => {
    const vehicle = { indicatorKeyframes: [{ t: 1000, mode: "left" as const }] }
    const [lamp] = Indicators.lamps(vehicle)
    const clicks = Indicators.clicks(vehicle, 0, 3000)
    const halfMs = 30_000 / Indicators.PER_MINUTE

    expect(clicks[0]).toEqual({ t: 1000, on: true })
    expect(clicks[1]).toEqual({ t: 1000 + halfMs, on: false })
    for (const click of clicks) {
      expect(lightStateAt(lamp, click.t).intensity > 0 && lightOnFractionBetween(lamp, click.t, click.t + 1) > 0).toBe(click.on)
    }
  })

  it("clicks once more as the stalk comes back while the lamps are lit, and no more", () => {
    const halfMs = 30_000 / Indicators.PER_MINUTE
    const off = 1000 + halfMs * 2 + 50
    const clicks = Indicators.clicks({ indicatorKeyframes: [{ t: 1000, mode: "hazard" }, { t: off, mode: "off" }] }, 0, 10_000)

    expect(clicks.map(click => click.on)).toEqual([true, false, true, false])
    expect(clicks[3].t).toBe(off)
  })

  it("gives only the clicks of the span asked for, which a player schedules as it goes", () => {
    const clicks = Indicators.clicks({ indicators: "left" }, 2100, 2400)
    expect(clicks.every(click => click.t >= 2100 && click.t < 2400)).toBe(true)
    expect(clicks).toHaveLength(1)
  })
})
