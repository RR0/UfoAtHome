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

it("uses the same site in both readings and keeps each structure within its stated dimensions", () => {
  const read = (name: string): SightingRecordingJson => JSON.parse(readFileSync("public/demo-data/" + name + ".json", "utf8"))
  const witness = read("observer-trans-en-provence")
  const gepan = read("interpretation-trans-en-provence-gepan")
  expect(gepan.decor).toEqual(witness.decor)
  const models = JSON.parse(readFileSync("public/models/index.json", "utf8")).models
  for (const id of ["cabin", "house", "steps", "doorstep"]) {
    const building = witness.decor!.find(object => object.id === id)!
    const entry = models.find((model: { id: string }) => model.id === building.model?.id)
    expect(entry?.sizeM).toEqual(building.sizeM)
    const file = JSON.parse(readFileSync("public/models/" + entry.file, "utf8"))
    const { attributes } = file.meshes[0].primitives[0]
    const positions = file.accessors[attributes.POSITION]
    for (const [axis, dimension] of (["widthM", "heightM", "lengthM"] as const).entries()) {
      expect(positions.max[axis] - positions.min[axis]).toBeCloseTo(entry.sizeM[dimension], 2)
    }
    for (const attribute of ["COLOR_0", "NORMAL", "TEXCOORD_0"]) {
      expect(file.accessors[attributes[attribute]].count).toBe(positions.count)
    }
  }
})
