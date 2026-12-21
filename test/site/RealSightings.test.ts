/// <reference types="vite/client" />
import { describe, expect, it } from "vitest"
import { DemoCatalogue } from "../../site/content/DemoCatalogue.js"
import { CaseSession } from "../../src/component/CaseSession.js"
import { CaseFile, type CaseJson } from "../../src/engine/persistence/caseJson.js"
import { fromSightingJson, type SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"

const files = import.meta.glob<CaseJson | SightingRecordingJson>("../../public/demo-data/**/*.json", { import: "default" })
const load = (url: string) => files["../../public" + new URL(url).pathname]()
const demos = new DemoCatalogue().groups.filter(group => group.section === "sightings").flatMap(group => group.demos)

describe("Real sightings", () => {
  it.each(demos)("$id has a visible 2D observation for every recording independent of the readings", async demo => {
    const url = new URL(demo.playSrc ?? demo.editSrc ?? demo.src, "https://ufoathome.org").href
    const file = await load(url)
    const session = new CaseSession(CaseFile.isCase(file) ? structuredClone(file) : {
      events: [{ eventType: "sighting", url }]
    }, url)
    const observations = session.tracks.filter(track => track.kind === "observer")
    expect(observations.length).toBeGreaterThan(0)
    for (const track of observations) {
      track.recording = structuredClone(await load(track.url)) as SightingRecordingJson
      session.separateWitnessReading(track)
      // Some recordings draw their shapes through events, with no shapes in the stored keyframes.
      const sighting = fromSightingJson(track.recording)
      expect(sighting.timeline.hasVisibleShapes, track.url).toBe(true)
    }
  })
})
