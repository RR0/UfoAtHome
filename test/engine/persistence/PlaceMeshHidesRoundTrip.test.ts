import { describe, expect, it } from "vitest"
import { fromSightingJson, toSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import { PlaceMeshHides } from "../../../src/engine/model/PlaceMeshHides.js"

describe("the surveys hidden under a mesh of the place", () => {
  it("are written as they were read, keeping only names, and not written when none is", () => {
    const read = fromSightingJson({ version: 4, timeline: { keyframes: [] }, placeMeshHides: { "google-photorealistic": ["ms-buildings", "ms-buildings", 3, ""], other: [] } } as never)
    expect(read.placeMeshHides).toEqual({ "google-photorealistic": ["ms-buildings"] })
    expect(JSON.parse(JSON.stringify(toSightingJson(read))).placeMeshHides).toEqual({ "google-photorealistic": ["ms-buildings"] })

    const none = fromSightingJson({ version: 4, timeline: { keyframes: [] }, placeMeshHides: { "google-photorealistic": [] } } as never)
    expect("placeMeshHides" in JSON.parse(JSON.stringify(toSightingJson(none)))).toBe(false)
  })

  it("are those of the mesh drawn, and none with no mesh", () => {
    const hides = { "google-photorealistic": ["osm-buildings"] }
    expect([...PlaceMeshHides.of(hides, "google-photorealistic")]).toEqual(["osm-buildings"])
    expect(PlaceMeshHides.of(hides, "another").size).toBe(0)
    expect(PlaceMeshHides.of(hides, undefined).size).toBe(0)
  })
})
