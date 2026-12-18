import { readFileSync, readdirSync } from "node:fs"
import { it, expect } from "vitest"
import { RecordingSections } from "../../src/engine/model/Snapshots.js"
import { fromSightingJson, toSightingJson } from "../../src/engine/persistence/sightingJson.js"
import { SurveyedDecor } from "../../src/render3d/terrain/SurveyedDecor.js"
import { Scene } from "../render3d/terrain/Scene.js"

const dir = "public/demo-data/"
const read = (file: string) => JSON.parse(readFileSync(dir + file, "utf8"))
const recordings = readdirSync(dir).filter(name => /^[^.]+[.]json$/.test(name))
for (const name of readdirSync(dir + "hvs-fictif")) if (name.endsWith(".json")) recordings.push("hvs-fictif/" + name)
for (const file of recordings) {
  const json = read(file)
  if (!Array.isArray(json.decor) || !JSON.stringify(json.decor).includes('"localEdit":')) continue
  it(file + " keeps local objects through repeated surveys and snapshot reloads", () => {
    const src = json.snapshots?.decor?.src
    const annex = src ? read(src) : { decor: [] }
    const before = fromSightingJson(json).decor.filter(o => o.localEdit)
    for (let pass = 0; pass < 2; pass++) RecordingSections.put("decor", json, annex)
    const sighting = fromSightingJson(json)
    const ids = sighting.decor.map(o => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(sighting.decor.filter(o => o.localEdit)).toEqual(before)
    expect(sighting.decor.length).toBe(before.length + annex.decor.length + sighting.decor.filter(o => o.kind === "observer").length)
    const restored = fromSightingJson(JSON.parse(JSON.stringify(toSightingJson(sighting))))
    const kept = restored.decor.filter(o => !SurveyedDecor.replaceable(o))
    expect(kept.filter(o => o.localEdit).map(o => o.id)).toEqual(before.map(o => o.id))
    const found = Scene.of()
    const neighbour = { eastM: 12345, northM: 9876, heightM: 8, widthM: 4 }
    found.trees.push(neighbour)
    for (const o of kept) {
      if (!o.localEdit?.matchSurvey) continue
      const measurement = { ...neighbour, eastM: o.eastM + 0.1, northM: o.northM, headingDeg: 0, lengthM: 10 }
      switch (o.kind) {
        case "tree": found.trees.push(measurement); break
        case "building": found.buildings.push(measurement); break
        case "wire": found.lines.push({ ...measurement, acrossM: [0], poleHeightM: 9, voltage: "230 V" }); break
        case "streetlight": (found.lamps ??= []).push(measurement); break
        case "trafficlight": (found.signals ??= []).push({ ...measurement, for: "vehicles", phase: 0 }); break
        default: throw Error(o.kind)
      }
    }
    // A replacement annex may use entirely new identifiers, even for the same measurements.
    const raw = SurveyedDecor.of("different", found, { kept: [], kindName: kind => kind }).planted
    const copy = structuredClone(json)
    for (let pass = 0; pass < 2; pass++) RecordingSections.put("decor", copy, { decor: raw })
    expect(copy.decor.map((o: { id: string }) => o.id)).toEqual([...kept.map(o => o.id), raw[0].id])
    let decor = kept
    for (const provider of ["first", "second"]) {
      const local = decor.filter(o => !SurveyedDecor.replaceable(o))
      const { planted } = SurveyedDecor.of(provider, found, { kept: local, kindName: kind => kind })
      expect(planted).toMatchObject([{ kind: "tree", eastM: neighbour.eastM }])
      decor = [...local, ...planted]
    }
  })
}
