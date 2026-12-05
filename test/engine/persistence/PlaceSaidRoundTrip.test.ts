import { describe, expect, it } from "vitest"
import { fromSightingJson, toSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import type { SightingRecordingJson } from "../../../src/engine/persistence/sightingJson.js"
import { IdentityGuard } from "../../../src/engine/persistence/IdentityGuard.js"

describe("what the observer said of the place", () => {
  it("is read and written beside what was worked out from it, with what each stands on", () => {
    const recording: SightingRecordingJson = {
      version: 4, timeline: { keyframes: [] },
      place: {
        said: { fr: "près de Grenoble", en: "near Grenoble" },
        name: "Grenoble, Isère, France",
        locations: [{ lat: { value: 45.19, basis: "derived", range: [45.15, 45.21], source: { tool: "Nominatim" } } as never, lng: 5.72 }]
      }
    }
    const sighting = fromSightingJson(recording)
    expect(sighting.event.placeSaid).toEqual({ fr: "près de Grenoble", en: "near Grenoble" })
    expect(sighting.event.place?.[0]).toMatchObject({ lat: 45.19, lng: 5.72, name: "Grenoble, Isère, France" })
    const written = JSON.parse(JSON.stringify(toSightingJson(sighting)))
    expect(written.place.said).toEqual({ fr: "près de Grenoble", en: "near Grenoble" })
    expect(written.place.locations[0].lat).toEqual({ value: 45.19, basis: "derived", range: [45.15, 45.21], source: { tool: "Nominatim" } })
  })

  it("is kept when nothing has located it yet", () => {
    const sighting = fromSightingJson({ version: 4, timeline: { keyframes: [] }, place: { said: "the old mill" } })
    expect(sighting.event.place).toBeUndefined()
    expect(JSON.parse(JSON.stringify(toSightingJson(sighting))).place).toEqual({ said: "the old mill" })
  })

  it("is read for an address before it is shared", () => {
    const found = IdentityGuard.inspect({ version: 4, timeline: { keyframes: [] }, place: { said: "12 rue des Alliés, Grenoble" } })
    expect(found.some(finding => finding.kind === "address")).toBe(true)
  })
})
