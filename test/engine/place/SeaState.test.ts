import { describe, expect, it } from "vitest"
import { SeaState } from "../../../src/engine/place/SeaState.js"

describe("SeaState", () => {
  it("raises the waves a sailor sees in that wind", () => {
    // Pierson and Moskowitz: 0.21 U²/g once the sea is fully grown, some 2.3 m for the 20 knots of a force 5.
    expect(new SeaState(10.3, 200).significantHeightM).toBeGreaterThan(2)
    expect(new SeaState(10.3, 200).significantHeightM).toBeLessThan(2.7)
    expect(new SeaState(20, 0).significantHeightM / new SeaState(10, 0).significantHeightM).toBeCloseTo(4, 0)
  })

  it("is flat with no wind, but for the ripples", () => {
    const calm = new SeaState(0, 0)
    expect(calm.trains).toHaveLength(0)
    expect(calm.significantHeightM).toBe(0)
    expect(calm.meanSquareSlope).toBeCloseTo(0.003, 6)
  })

  it("runs with the wind, each train at the pace gravity gives its length", () => {
    // Towards the east: x east, z south.
    const trains = new SeaState(8, 90).trains
    expect(trains).toHaveLength(SeaState.TRAINS)
    for (const train of trains) {
      expect(train.kx).toBeGreaterThan(0)
      expect(train.omega ** 2 / 9.80665).toBeCloseTo(Math.hypot(train.kx, train.kz), 6)
    }
    expect(Math.abs(trains.reduce((sum, train) => sum + train.kz / Math.hypot(train.kx, train.kz), 0) / trains.length)).toBeLessThan(0.15)
  })

  it("never has more slope in the waves it draws than Cox and Munk measured in all", () => {
    for (const wind of [2, 5, 10, 20]) {
      const state = new SeaState(wind, 0)
      const drawn = state.trains.reduce((sum, train) => sum + (train.amplitudeM ** 2) * (train.kx ** 2 + train.kz ** 2) / 2, 0)
      expect(drawn).toBeLessThan(state.meanSquareSlope)
    }
  })

  it("tells the sea from a polder, and from the land under the sea's level", () => {
    expect(SeaState.isAtSea(-3700, 24.42, -17.15)).toBe(true)
    expect(SeaState.isAtSea(-6, 52.6, 4.8)).toBe(false)
    expect(SeaState.isAtSea(-430, 31.5, 35.45)).toBe(false)
    expect(SeaState.isAtSea(12, 28.2, -13.9)).toBe(false)
  })
})
