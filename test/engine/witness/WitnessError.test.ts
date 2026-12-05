import { describe, expect, it } from "vitest"
import { WitnessError } from "../../../src/engine/witness/WitnessError.js"

const consolidated = WitnessError.byId("consolidated")
const keul = WitnessError.byId("keul")

describe("WitnessError", () => {
  it("reads a time within 6 minutes, 2 when anchored, 1 on a clock", () => {
    expect(consolidated.law({ kind: "time", value: 0 })).toMatchObject({ low: -6, high: 6, status: "single" })
    expect(consolidated.law({ kind: "time", value: 0, how: "anchored" })).toMatchObject({ low: -2, high: 2, status: "argued" })
    expect(consolidated.law({ kind: "time", value: 0, how: "clock" })).toMatchObject({ low: -1, high: 1 })
  })

  it("leaves a measurement to the error of its reading, whichever model is picked", () => {
    for (const model of WitnessError.MODELS) {
      expect(WitnessError.law(model, { kind: "time", value: 0, basis: "measured" })).toMatchObject({ low: -0.5, high: 0.5, sources: ["JCGM 100:2008"] })
      expect(WitnessError.law(model, { kind: "angularSize", value: 4, basis: "measured" }).note).toBe("sizeMeasured")
    }
    // A measured elevation is no longer the model's: perception says it is overestimated, which says nothing of a clinometer.
    expect(consolidated.law({ kind: "elevation", value: 30, basis: "measured" }).note).toBe("elevationOver")
  })

  it("holds a measured angle to what its instrument is read to, the widest of its kind when none is named", () => {
    const law = (kind: "elevation" | "heading", how?: string) => WitnessError.law(consolidated, { kind, value: 30, basis: "measured", ...(how ? { how } : {}) })
    expect(law("elevation", "clinometer")).toMatchObject({ low: 29.75, high: 30.25, note: "measuredClinometer", status: "specified", sources: ["Suunto PM-5"] })
    expect(law("elevation", "phone")).toMatchObject({ low: 28.3, high: 31.7, note: "measuredPhone", sources: ["Lee 2013"] })
    expect(law("heading", "compass")).toMatchObject({ low: 29, high: 31, note: "measuredCompass" })
    expect(law("heading", "phone")).toMatchObject({ low: 18, high: 42, note: "measuredPhone" })
    // Not knowing which instrument it was is knowing no better than the worst of them.
    expect(law("elevation")).toMatchObject({ low: 28.3, high: 31.7, note: "measuredUnknown" })
    expect(law("heading", "instrument")).toMatchObject({ low: 18, high: 42, note: "measuredUnknown" })
    // A witness who says they read it on a compass: their report of a reading, held to the compass at least.
    expect(consolidated.law({ kind: "heading", value: 30, how: "compass" })).toMatchObject({ low: 29, high: 31, note: "measuredCompass" })
  })

  it("takes the range a measurement is given over its instrument", () => {
    expect(WitnessError.law(consolidated, { kind: "heading", value: 120, basis: "measured", how: "phone", range: [119.5, 120.5] }))
      .toMatchObject({ low: 119.5, high: 120.5, note: "measuredRange", status: "given" })
    // Open on a side: nothing bounds it there, so the instrument's holds.
    expect(WitnessError.law(consolidated, { kind: "heading", value: 120, basis: "measured", how: "compass", range: [100, null] }).note).toBe("measuredCompass")
    // A stated value's range is not a measurement's: the witness's law stays.
    expect(WitnessError.law(consolidated, { kind: "heading", value: 120, range: [119, 121] }).note).toBe("headingCross")
  })

  it("reads a duration ×/÷3, log-normal", () => {
    expect(consolidated.law({ kind: "duration", value: 120 })).toMatchObject({ low: 40, high: 360, status: "consolidated" })
  })

  it("reads an elevation as overestimated, never as underestimated", () => {
    const law = consolidated.law({ kind: "elevation", value: 30 })
    expect(law.high).toBe(30)
    expect(law.low).toBeLessThan(30)
  })

  it("makes a distance no data unless anchored", () => {
    expect(consolidated.law({ kind: "distance", value: 300 }).shape).toBe("uninformative")
    expect(consolidated.law({ kind: "distance", value: 300, how: "occlusion" }).shape).toBe("anchored")
  })

  it("sizes by the observer's own factor once the Moon gauge is taken, whatever the model", () => {
    const conditions = { moonShownDeg: 1.56 }
    expect(WitnessError.moonFactor(conditions)).toBeCloseTo(3)
    for (const model of [consolidated, keul]) {
      const law = model.law({ kind: "angularSize", value: 6 }, conditions)
      expect(law.status).toBe("individual")
      expect((law.low! + law.high!) / 2).toBeCloseTo(2, 1)
    }
  })

  it("lets the models disagree on an angular size given without the gauge", () => {
    expect(consolidated.law({ kind: "angularSize", value: 4 })).toMatchObject({ low: 1, high: 4 / 3, note: "sizeArm" })
    expect(keul.law({ kind: "angularSize", value: 4 }).note).toBe("sizeShown")
    expect(keul.parameters().find(parameter => parameter.id === "size")!.note).toBe("sizeShown")
  })

  it("ties an observer's errors with six parameters, the clock's from how the time was given", () => {
    const parameters = consolidated.parameters(undefined, "anchored")
    expect(parameters.map(parameter => parameter.id)).toEqual(["clock", "date", "heading", "elevation", "size", "duration"])
    expect(parameters[0].note).toBe("clockAnchored")
  })

  it("rounds a law's figures to 2 significant figures", () => {
    expect(WitnessError.rounded(1234)).toBe(1200)
    expect(WitnessError.rounded(0.04567)).toBe(0.046)
  })
})

describe("an angular size measured on a picture", () => {
  const model = WitnessError.MODELS[0]

  it("is held to the instrument's resolution, not to how witnesses estimate one", () => {
    // 0.01° measured through an instrument that keeps 0.002°: within one resolution element either way, nothing of an arm's length.
    const law = WitnessError.law(model, { kind: "angularSize", value: 0.01, basis: "measured", resolutionDeg: 0.002 })
    expect(law.note).toBe("sizeResolved")
    expect(law.low).toBeCloseTo(0.008)
    expect(law.high).toBeCloseTo(0.012)
  })

  it("says only that the thing was no larger when it is under the resolution", () => {
    // 2.8 pixels of a turret whose blur is 3.9 (DOW-UAP-PR135): anything smaller makes the same image.
    const law = WitnessError.law(model, { kind: "angularSize", value: 0.0018, basis: "measured", resolutionDeg: 0.0026 })
    expect(law.note).toBe("sizeUnresolved")
    expect(law.low).toBe(0)
    expect(law.high).toBe(0.0026)
  })

  it("is within a fifth when the resolution is not known, and is not the Moon gauge's either", () => {
    const law = WitnessError.law(model, { kind: "angularSize", value: 0.5, basis: "measured" }, { moonShownDeg: 1.56 })
    expect(law.note).toBe("sizeMeasured")
    expect(law.low).toBeCloseTo(0.5 / 1.2)
    expect(law.high).toBeCloseTo(0.6)
  })
})

describe("BodyConfrontation with an error model", () => {
  it("contradicts a direction only outside the laws, not merely beside the account", async () => {
    const { BodyConfrontation } = await import("../../../src/engine/interpretation/BodyConfrontation.js")
    const laws = BodyConfrontation.lawsOf(consolidated)
    const stated = { aim: { azimuthDeg: 200, altitudeDeg: 20 }, angular: { widthDeg: 1, heightDeg: 1 } }
    const at = (azimuthDeg: number, altitudeDeg: number, widthDeg = 0.3) => ({ aim: { azimuthDeg, altitudeDeg }, angular: { widthDeg, heightDeg: widthDeg } })
    // 20° off and lower: wrong to the fixed tolerances, within the laws.
    expect(BodyConfrontation.compare("s", "b", stated, at(220, 12)).disagreements).toContain("direction")
    expect(BodyConfrontation.compare("s", "b", stated, at(220, 12), laws).disagreements).not.toContain("direction")
    // Higher than said: elevation is overestimated, never under, so this is contradicted.
    expect(BodyConfrontation.compare("s", "b", stated, at(200, 35), laws).disagreements).toContain("direction")
    // A third of the stated size is what an arm's-length overestimate makes of it.
    expect(BodyConfrontation.compare("s", "b", stated, at(200, 15, 0.3), laws).disagreements).not.toContain("width")
  })
})
