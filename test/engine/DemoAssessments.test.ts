import { describe, expect, it } from "vitest"
import { ASSESSMENT_SOURCES } from "../../src/modules/assessors/assessmentSources.js"
import type { Assessment } from "../../src/engine/assessment/Assessor.js"
import socorro from "../../public/demo-data/observer-socorro.json"
import valensole from "../../public/demo-data/observer-valensole.json"
import valensolePv from "../../public/demo-data/observer-valensole-pv-1965-07-02.json"
import cussac from "../../public/demo-data/observer-cussac.json"
import anneMarie from "../../public/demo-data/observer-cussac-anne-marie.json"
import wilcox from "../../public/demo-data/observer-wilcox.json"
import trans from "../../public/demo-data/observer-trans-en-provence.json"
import ballon from "../../public/demo-data/interpretation-cussac-ballon.json"
import alouette from "../../public/demo-data/interpretation-cussac-alouette.json"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import { fromSightingJson, toSightingJson } from "../../src/engine/persistence/sightingJson.js"

const RECORDINGS: Record<string, unknown> = {
  "observer-socorro": socorro,
  "observer-valensole": valensole,
  "observer-valensole-pv-1965-07-02": valensolePv,
  "observer-cussac": cussac,
  "observer-cussac-anne-marie": anneMarie,
  "observer-wilcox": wilcox,
  "observer-trans-en-provence": trans,
  "interpretation-cussac-ballon": ballon,
  "interpretation-cussac-alouette": alouette
}
const read = (name: string) => fromSightingJson(structuredClone(RECORDINGS[name]) as SightingRecordingJson)
const assess = (name: string, method: string): Promise<Assessment> =>
  ASSESSMENT_SOURCES.find(source => source.id === method)!.create().assess(read(name))

/** What the evaluation methods make of the published recordings: where these state something is what the methods have to read. */
describe("the evaluation of the demos", () => {
  it.each([
    ["observer-socorro", "ce3", "5", 2],
    ["observer-valensole", "ce3", "5", 3],
    ["observer-valensole-pv-1965-07-02", "ce3", "5", 1],
    ["observer-cussac", "ce3", "5", 1],
    ["observer-cussac-anne-marie", "ce3", "5", 1],
    ["observer-wilcox", "ce3", "0", 0],
    ["observer-trans-en-provence", "ce2", "3", 1],
    // The technicians and the crew of a hypothesis are not beings somebody reported.
    ["interpretation-cussac-ballon", "ce1", undefined, 0],
    ["interpretation-cussac-alouette", "ce1", undefined, 0]
  ])("%s is %s for Hynek and %s for Poher, with %i traces", async (name, hynek, poher, traces) => {
    const classified = await assess(name, "hynek")
    expect(classified.verdict).toBe(hynek)
    expect(classified.criteria.find(criterion => criterion.id === "traces")!.paths).toHaveLength(traces)
    if (poher !== undefined) expect((await assess(name, "poher")).verdict).toBe(poher)
    const beings = (await assess(name, "ballester-guasp")).criteria.find(criterion => criterion.id === "bg-beings")!
    expect(beings.basis === "stated").toBe(hynek === "ce3")
  })

  it("keeps a trace, and who found it, when written back", () => {
    const written = JSON.stringify(toSightingJson(read("observer-valensole")).account)
    expect(written).toContain("trace-lavender")
    expect(written).toContain("Flying Saucer Review")
  })
})
