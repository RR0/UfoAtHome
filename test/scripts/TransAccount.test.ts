import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { fromSightingJson, type SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"

it("replays the Trans account through descent, landing and departure without a 3D reading", () => {
  const file: SightingRecordingJson = JSON.parse(readFileSync("public/demo-data/observer-trans-en-provence.json", "utf8"))
  const account = fromSightingJson({ ...file, witnessReading: undefined, interpretation: undefined })
  expect(account.loadIssues).toEqual([])
  expect(account.interpretation?.bodies ?? []).toHaveLength(0)
  const silhouette = (t: number) => account.timeline.getInterpolatedShapeAt(t, "silhouette")
  for (const t of [3500, 10000, 22000, 32000]) {
    const shape = silhouette(t)
    expect(shape?.kind).toBe("polygon")
    expect(shape?.transparency).toBeLessThan(1)
    expect(shape?.angular?.widthDeg).toBeGreaterThan(0)
    expect(shape?.angular?.heightDeg).toBeGreaterThan(0)
  }
  expect(silhouette(32000)!.aim!.altitudeDeg).toBeGreaterThan(silhouette(22000)!.aim!.altitudeDeg)
  expect(silhouette(36000)?.transparency ?? 1).toBe(1)
})
