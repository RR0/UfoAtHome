import { describe, expect, it } from "vitest"
import { DecorInterest } from "../../../src/engine/model/DecorInterest.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"

const object = (extra: Partial<DecorObject>): DecorObject => ({ id: "d", kind: "building", eastM: 0, northM: 0, ...extra })

describe("DecorInterest", () => {
  it("takes what somebody placed as of interest, and the vegetation around it as the setting", () => {
    expect(DecorInterest.of(object({}))).toBe(true)
    expect(DecorInterest.of(object({ kind: "vehicle" }))).toBe(true)
    expect(DecorInterest.of(object({ kind: "tree" }))).toBe(false)
    expect(DecorInterest.of(object({ kind: "streetlight" }))).toBe(false)
  })

  it("takes what a survey brought as the setting, but for what the witness is in", () => {
    expect(DecorInterest.of(object({ origin: "osm-buildings" }))).toBe(false)
    expect(DecorInterest.of(object({ origin: "osm-buildings", observerSide: "front" }))).toBe(true)
  })

  it("goes by what the recording says, either way", () => {
    expect(DecorInterest.of(object({ kind: "tree", ofInterest: true }))).toBe(true)
    expect(DecorInterest.of(object({ ofInterest: false }))).toBe(false)
  })
})
