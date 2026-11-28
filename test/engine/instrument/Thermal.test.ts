import { describe, expect, it } from "vitest"
import { Thermal } from "../../../src/engine/instrument/Thermal.js"

describe("Thermal", () => {
  it("reads back the temperature it gives a radiance for", () => {
    for (const band of ["mwir", "lwir"] as const) {
      const lambda = Thermal.BANDS[band].wavelengthUm
      for (const t of [220, 273.15, 306.45]) expect(Thermal.brightnessTemperature(lambda, Thermal.radiance(lambda, t))).toBeCloseTo(t, 6)
    }
  })

  it("gives a black body at 300 K the radiance Planck's law does at 4 and 10 µm", () => {
    expect(Thermal.radiance(4, 300)).toBeCloseTo(0.719, 2)
    expect(Thermal.radiance(10, 300)).toBeCloseTo(9.92, 1)
  })

  it("cools the air by 6.5 K a kilometre, up to the tropopause", () => {
    expect(Thermal.airTemperatureK(311, 4600)).toBeCloseTo(311 - 29.9, 6)
    expect(Thermal.airTemperatureK(311, 20000)).toBeCloseTo(311 - 71.5, 6)
  })

  it("finds the water vapour of Kuwait's air on 29 July 2025 (38 °C, dew point 7 °C)", () => {
    const rh = Thermal.vapourDensity(7, 1) / Thermal.vapourDensity(38, 1)
    expect(Thermal.vapourDensity(38, rh)).toBeCloseTo(7.7, 0)
  })

  it("integrates an exponential absorber along a slanted path as along a level one when the heights meet", () => {
    const level = Thermal.opticalDepth(1e-4, 2000, 10000, 1000, 1000)
    const slanted = Thermal.opticalDepth(1e-4, 2000, 10000, 999.9, 1000.1)
    expect(slanted).toBeCloseTo(level, 4)
    // From the sea to a great height, the whole column: k0·H over the path's sine.
    expect(Thermal.opticalDepth(1e-4, 2000, 100000, 0, 100000)).toBeCloseTo(1e-4 * 2000, 6)
  })

  it("makes water nearly black from above and a mirror at grazing angles", () => {
    expect(Thermal.waterEmissivity(0)).toBeCloseTo(0.98, 6)
    expect(Thermal.waterEmissivity(Math.PI / 2 * 0.999)).toBeLessThan(0.05)
  })

  it("leaves each display setting a recording does not state to the device, the level to the surface air", () => {
    const medium = { band: "mwir", polarity: "black-hot", gain: "auto", blurFwhmPx: 3.9, widthPx: 1280, netdK: 0.025 } as const
    expect(Thermal.displayOf(medium, undefined, 38)).toEqual({ gain: "auto", levelC: 38, spanK: Thermal.DEFAULT_SPAN_K, polarity: "black-hot" })
    expect(Thermal.displayOf(medium, { gain: "manual", spanK: 6, polarity: "white-hot" }, 38))
      .toEqual({ gain: "manual", levelC: 38, spanK: 6, polarity: "white-hot" })
  })

  it("finds a clear sky's emissivity from its dew point, and a cloud closing it", () => {
    expect(Thermal.skyEmissivity(7, 0)).toBeCloseTo(0.754, 3)
    expect(Thermal.skyEmissivity(7, 1)).toBeGreaterThan(0.95)
    const saturation = (c: number) => 6.112 * Math.exp(17.62 * c / (243.12 + c))
    expect(Thermal.dewPointC(38, saturation(7) / saturation(38))).toBeCloseTo(7, 6)
  })

  it("cools a roof under a clear night sky below the air by a few kelvins, a wall less, and warms a face in the Sun", () => {
    const air = 311
    const sky = Thermal.skyEmissivity(7, 0)
    const wind = Thermal.convection(5)
    const roof = Thermal.surfaceExcessK(Thermal.MATERIALS.metal, 1, 0, 0, sky, air, wind)
    const wall = Thermal.surfaceExcessK(Thermal.MATERIALS.metal, 0, 0, 0, sky, air, wind)
    expect(roof).toBeLessThan(-3)
    expect(roof).toBeGreaterThan(-5)
    expect(wall).toBeCloseTo(roof / 2, 6)
    const sun = Thermal.sunIrradiance(50, 0)
    expect(sun).toBeGreaterThan(800)
    expect(Thermal.surfaceExcessK(Thermal.MATERIALS.asphalt, 1, sun * Math.sin(50 * Math.PI / 180), sun, sky, air, wind)).toBeGreaterThan(5)
  })

  it("puts the Sun's light nowhere under the horizon, and spreads its glint with the wind", () => {
    expect(Thermal.sunIrradiance(-1, 0)).toBe(0)
    expect(Thermal.seaSlopeVariance(10)).toBeGreaterThan(Thermal.seaSlopeVariance(2))
  })
})
