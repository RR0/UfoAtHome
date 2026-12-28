import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { DecorMasks } from "../../src/engine/interpretation/DecorMasks.js"
import { RecordingSections } from "../../src/engine/model/Snapshots.js"
import { fromSightingJson, type SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"

const read = (file: string) => JSON.parse(readFileSync("public/demo-data/" + file, "utf8"))

it.each([29, 30])("masks the Montclair light only where it crosses the house on November %i", night => {
  for (const view of ["road", "photo"]) {
    const data = read(`observer-montclair-2024-11-${night}-${view}.json`)
    const file: SightingRecordingJson = data
    RecordingSections.put("decor", data, read(file.snapshots!.decor!.src!))
    const account = fromSightingJson({ ...file, witnessReading: undefined, interpretation: undefined })
    const masks = new DecorMasks(account.decor, { heightAt: () => 0 })
    const eye = { eastM: 0, northM: 0, upM: 1.6 }
    const [start, end] = file.timeline.keyframes
    const maskAt = (t: number) => masks.behindAt(t, "light", eye, account.timeline.getSeenShapeAt(t, "light")!.aim!)
    expect(maskAt(start.t)).toBeUndefined()
    const middle = maskAt((start.t + end.t) / 2)
    if (view === "road") {
      expect(middle).toBeDefined()
      expect(account.decor.find(object => object.id === middle!.decorId)).toMatchObject({ kind: "building", occludesSourceIds: ["light"] })
      expect(maskAt(end.t)?.decorId).toBe(middle!.decorId)
    } else {
      expect(middle).toBeUndefined()
      expect(maskAt(end.t)).toBeUndefined()
    }
  }
})
