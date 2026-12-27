import { describe, expect, it } from "vitest"
import { ObserverMapsStated, type ObserverMaps } from "../../src/engine/model/ObserverMaps.js"
import { Sighting } from "../../src/engine/model/Sighting.js"
import { fromSightingJson, toSightingJson } from "../../src/engine/persistence/sightingJson.js"

const maps: ObserverMaps = {
  sources: [{ id: "plan", name: "Plan", tiles: "https://x.example/{z}/{x}/{y}", credit: "© X" }], shown: "plan",
  images: [{ id: "image-1", src: "plan.jpg", lat: 43.8, lng: 5.9, widthM: 120, headingDeg: 12 }]
}

describe("ObserverMaps", () => {
  it("is written when it says something, `shown` only of a source there is", () => {
    expect(ObserverMapsStated.written(undefined)).toBeUndefined()
    expect(ObserverMapsStated.written({ sources: [], images: [], shown: "plan" })).toBeUndefined()
    expect(ObserverMapsStated.written(maps)).toEqual(maps)
    expect(ObserverMapsStated.written({ ...maps, shown: "gone" })).toEqual({ sources: maps.sources, images: maps.images })
  })

  it("gives an id nobody has", () => {
    expect(ObserverMapsStated.freeId("map", [{ id: "map-1" }, { id: "map-3" }])).toBe("map-2")
  })

  it("goes to the recording's file and back", () => {
    const sighting = Sighting.create(undefined, [{ lat: 43.8, lng: 5.9 }])
    sighting.maps = maps
    expect(fromSightingJson(toSightingJson(sighting)).maps).toEqual(maps)
    sighting.maps = undefined
    expect("maps" in JSON.parse(JSON.stringify(toSightingJson(sighting)))).toBe(false)
  })
})
