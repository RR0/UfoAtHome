import { describe, expect, it } from "vitest"
import { Boarding } from "../../../src/engine/place/Boarding.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"

const car = { id: "car", kind: "vehicle", eastM: 0, northM: 0, observerKeyframes: [
  { t: 0, side: "front-left", facing: "front" }, { t: 10_000 }, { t: 20_000, side: "front-left", facing: "front" }
] } as DecorObject

describe("Boarding, how a witness gets out of a car and back in", () => {
  it("takes them from the seat to their feet, and back, with no jump", () => {
    expect(Boarding.crossingAt(car, 10_000)).toBeUndefined()
    expect(Boarding.crossingAt(car, 10_800)?.share).toBeCloseTo(0.5)
    expect(Boarding.crossingAt(car, 11_600)).toBeUndefined()
    // Back in the seat at the instant the recording says.
    expect(Boarding.crossingAt(car, 18_400)).toBeUndefined()
    expect(Boarding.crossingAt(car, 19_200)?.share).toBeCloseTo(0.5)
    expect(Boarding.crossingAt(car, 20_000)).toBeUndefined()
    const shares = Array.from({ length: 200 }, (_, i) => Boarding.crossingAt(car, 10_001 + i * 8)?.share ?? 1)
    shares.slice(1).forEach((share, i) => expect(Math.abs(share - shares[i])).toBeLessThan(0.01))
  })

  it("keeps the inside round them until they are through the doorway", () => {
    expect(Boarding.seatAt(car, 10_700)).toEqual({ side: "front-left", facing: "front" })
    expect(Boarding.seatAt(car, 10_900)).toEqual({ side: undefined, facing: undefined })
    expect(Boarding.seatAt(car, 15_000).side).toBeUndefined()
    expect(Boarding.seatAt(car, 19_100).side).toBeUndefined()
    expect(Boarding.seatAt(car, 19_300).side).toBe("front-left")
  })

  it("opens their door for them and shuts it behind them, and leaves the others", () => {
    expect(Boarding.doorAt(car, "front-left", 9_000)).toBe(0)
    expect(Boarding.doorAt(car, "front-left", 10_800)).toBe(1)
    expect(Boarding.doorAt(car, "front-left", 15_000)).toBe(0)
    expect(Boarding.doorAt(car, "front-left", 19_200)).toBe(1)
    expect(Boarding.doorAt(car, "front-left", 21_000)).toBe(0)
    expect(Boarding.doorAt(car, "front-right", 10_800)).toBe(0)
  })

  it("leaves a door as the recording says it was", () => {
    const left = { ...car, doorKeyframes: [{ t: 9_500, side: "front-left", open: true }, { t: 20_100, side: "front-left", open: false }] } as DecorObject
    expect(Boarding.doorAt(left, "front-left", 15_000)).toBe(1)
    expect(Boarding.doorAt(left, "front-left", 21_000)).toBe(0)
  })

  it("moves the eye inside, for one who slides down to the floor", () => {
    const child = { ...car, observerKeyframes: [{ t: 0, side: "front-right" }, { t: 5_000, side: "front-right", eyeOffsetM: { x: 0, y: -0.4, z: 0.2 } }] } as DecorObject
    expect(Boarding.crossingAt(child, 5_500)).toBeUndefined()
    expect(Boarding.eyeOffsetAt(child, 4_000).y).toBe(0)
    expect(Boarding.eyeOffsetAt(child, 5_500).y).toBeCloseTo(-0.2)
    expect(Boarding.eyeOffsetAt(child, 9_000)).toEqual({ x: 0, y: -0.4, z: 0.2 })
  })

  it("has nothing to say of a window of a house, nor of a seat kept all along", () => {
    expect(Boarding.crossingAt({ ...car, kind: "building" } as DecorObject, 10_800)).toBeUndefined()
    expect(Boarding.seatAt({ id: "c", kind: "vehicle", eastM: 0, northM: 0, observerKeyframes: [{ t: 0, side: "front-left" }] } as DecorObject, 5).side).toBe("front-left")
  })
})
