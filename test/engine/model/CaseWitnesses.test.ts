import { describe, expect, it } from "vitest"
import bettyJson from "../../../public/demo-data/observer-cash-landrum-betty.json"
import vickieJson from "../../../public/demo-data/observer-cash-landrum-vickie.json"
import colbyJson from "../../../public/demo-data/observer-cash-landrum-colby.json"
import pennistonJson from "../../../public/demo-data/observer-rendlesham-penniston.json"
import burroughsJson from "../../../public/demo-data/observer-rendlesham-burroughs.json"
import cabansagJson from "../../../public/demo-data/observer-rendlesham-cabansag.json"
import haltJson from "../../../public/demo-data/observer-rendlesham-halt.json"
import haltSkyJson from "../../../public/demo-data/observer-rendlesham-halt-sky.json"
import { fromSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import { CaseWitnesses, type WitnessAccount } from "../../../src/engine/model/CaseWitnesses.js"

/** The accounts of a case of the demos, as its player holds them. */
function accounts(files: Record<string, unknown>): WitnessAccount[] {
  return Object.entries(files).map(([id, json]) => {
    const sighting = fromSightingJson(json as never)
    return { key: `${id}.json`, observer: sighting.observer, ids: [id], sighting: () => sighting }
  })
}

const cash = accounts({ betty: bettyJson, vickie: vickieJson, colby: colbyJson })
const rendlesham = accounts({
  penniston: pennistonJson, burroughs: burroughsJson, cabansag: cabansagJson,
  halt: haltJson, "halt-sky": haltSkyJson
})
const presentIn = (list: WitnessAccount[], at: number, t: number) =>
  CaseWitnesses.presentAt(list[at].sighting()!, t, new CaseWitnesses(list, list[at].key))

describe("CaseWitnesses", () => {
  it("has each passenger once, aboard or out of the car, with their account, and never the witness themselves", () => {
    for (const t of [5_000, 45_000, 120_000]) {
      const present = presentIn(cash, 0, t)
      expect(present.map(witness => witness.account?.ids[0]).sort(), `at ${t}`).toEqual(["colby", "vickie"])
    }
  })

  it("carries who is aboard with the car", () => {
    const [vickie] = presentIn(cash, 0, 120_000).filter(witness => witness.account?.ids[0] === "vickie")
    expect(vickie.northM).toBeLessThan(-400)
  })

  it("tells of a witness of the same moment the scene does not draw, and not of one of another night", () => {
    const present = presentIn(rendlesham, 0, 10_000)
    expect(present.map(witness => witness.account?.ids[0]).sort()).toEqual(["burroughs", "cabansag"])
    const cabansag = present.find(witness => witness.account?.ids[0] === "cabansag")!
    // Two minutes into his own account by then, which starts at 3:08 where this one starts at 3:10.
    expect(cabansag.eastM).toBeGreaterThan(100)
  })

  it("has Halt's companions, who gave no account, and not Halt again for his second one", () => {
    const present = presentIn(rendlesham, 3, 10_000)
    expect(present).toHaveLength(3)
    expect(present.every(witness => witness.account === undefined)).toBe(true)
  })

  it("does without a case: the figures of the scene, and no account", () => {
    const present = CaseWitnesses.presentAt(cash[0].sighting()!, 5_000)
    expect(present).toHaveLength(2)
    expect(present.every(witness => witness.account === undefined)).toBe(true)
  })
})
