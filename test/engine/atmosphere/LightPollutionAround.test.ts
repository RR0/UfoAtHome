import { describe, expect, it } from "vitest"
import { LightPollutionAround, type LightPollutionAroundJson } from "../../../src/engine/atmosphere/LightPollutionAround.js"
import { NightSkyBrightness } from "../../../src/engine/atmosphere/NightSkyBrightness.js"

/** A map as bright everywhere as `figure`, but `city` in the directions `cityAzimuths` (indices) from `fromM` on. */
function map(figure: number, city?: { figure: number, azimuths: number[], fromM: number }): LightPollutionAroundJson {
  const radiiM = [...LightPollutionAround.RADII_M]
  return {
    azimuths: LightPollutionAround.AZIMUTHS,
    radiiM,
    sqm: Array.from({ length: LightPollutionAround.AZIMUTHS }, (_, k) =>
      radiiM.map(r => city && city.azimuths.includes(k) && r >= city.fromM ? city.figure : figure))
  }
}

describe("LightPollutionAround", () => {
  it("spreads nothing without a map, or without artificial light over the place", () => {
    expect(LightPollutionAround.of(undefined, 18.3)).toBeUndefined()
    expect(LightPollutionAround.of(map(18), undefined)).toBeUndefined()
    expect(LightPollutionAround.of(map(18), 22.5)).toBeUndefined()
  })

  it("keeps the place's sky as it was where the atlas is as bright all round: 1 at every altitude and azimuth", () => {
    const around = LightPollutionAround.of(map(18.3), 18.3)!
    for (const altitude of [0, 5, 20, 60, 90]) {
      for (const azimuth of [0, 47, 180, 359]) expect(around.glowFactor(altitude, azimuth)).toBeCloseTo(1, 6)
    }
  })

  it("brightens the low sky towards a city and leaves the zenith on the stated figure", () => {
    // Paris from Meudon: 17.6 from 5 km on towards the north-east (45°, the 3rd azimuth), 18.3 over the place and elsewhere.
    const around = LightPollutionAround.of(map(18.3, { figure: 17.6, azimuths: [3], fromM: 5000 }), 18.3)!
    const ratio = NightSkyBrightness.artificialZenithNanolamberts(17.6) / NightSkyBrightness.artificialZenithNanolamberts(18.3)
    const horizon = around.glowFactor(0, 45)
    expect(horizon).toBeGreaterThan(1.2)
    expect(horizon).toBeLessThan(ratio)
    expect(around.glowFactor(0, 225)).toBeCloseTo(1, 6)
    // Higher up, the line leaves the low air before it reaches the city.
    expect(around.glowFactor(20, 45)).toBeLessThan(horizon)
    expect(around.glowFactor(60, 45)).toBeLessThan(1.05)
    expect(around.glowFactor(90, 45)).toBe(1)
  })

  it("lights the base of a cloud by what is under it", () => {
    const around = LightPollutionAround.of(map(18.3, { figure: 17.6, azimuths: [3], fromM: 5000 }), 18.3)!
    const ratio = NightSkyBrightness.artificialZenithNanolamberts(17.6) / NightSkyBrightness.artificialZenithNanolamberts(18.3)
    expect(around.cloudRatio(45, 0)).toBe(1)
    expect(around.cloudRatio(45, 10_000)).toBeCloseTo(ratio, 6)
    expect(around.cloudRatio(45, 50_000)).toBeCloseTo(ratio, 6)
    expect(around.cloudRatio(225, 10_000)).toBeCloseTo(1, 6)
  })

  it("gives a shader its tables in the order it reads them", () => {
    const around = LightPollutionAround.of(map(18.3), 18.3)!
    expect(around.glowTable()).toHaveLength(LightPollutionAround.AZIMUTHS * LightPollutionAround.ALTITUDES_DEG.length)
    expect(around.cloudTable()).toHaveLength(LightPollutionAround.AZIMUTHS * LightPollutionAround.RADII_M.length)
  })
})

describe("LightPollutionAround as drawn", () => {
  it("follows the exact factor within a few hundredths from its table", () => {
    const around = LightPollutionAround.of(map(18.3, { figure: 17.6, azimuths: [3], fromM: 5000 }), 18.3)!
    for (const altitude of [0, 3, 10, 25, 50, 75, 90]) {
      for (const azimuth of [30, 45, 52, 200]) expect(Math.abs(around.shownGlowFactor(altitude, azimuth) - around.glowFactor(altitude, azimuth))).toBeLessThan(0.04)
    }
  })
})
