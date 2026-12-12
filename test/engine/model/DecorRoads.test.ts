import { describe, expect, test } from "vitest"
import { DecorRoads } from "../../../src/engine/model/DecorRoads.js"
import { fromSightingJson, toSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"

describe("roads of the decor", () => {
  test("a road without a path is the straight stretch its place, heading and length say, centred on its place", () => {
    const road: DecorObject = { id: "r", kind: "road", eastM: 10, northM: 20, headingDeg: 0, sizeM: { lengthM: 100 } }
    const [a, b] = DecorRoads.pathOf(road)
    expect(a.eastM).toBeCloseTo(10, 9)
    expect(a.northM).toBeCloseTo(-30, 9)
    expect(b.northM).toBeCloseTo(70, 9)
    expect(DecorRoads.stated([road])[0]).toMatchObject({ id: "r", surface: "paved", widthM: DecorRoads.DEFAULT_WIDTH_M })
  })

  test("the older list of stated roads is read into the decor, and written there, never back as a list", () => {
    const sighting = fromSightingJson({
      version: 5, timeline: { keyframes: [] },
      roads: [{ id: "main", surface: "gravel", widthM: 4, path: [{ eastM: 0, northM: 5 }, { eastM: 40, northM: 5 }] }]
    })
    const road = sighting.decor.find(object => object.id === "main")!
    expect(road).toMatchObject({ kind: "road", surface: "gravel", sizeM: { widthM: 4 }, eastM: 0, northM: 5 })
    expect(DecorRoads.stated(sighting.decor)[0].path).toEqual([{ eastM: 0, northM: 5 }, { eastM: 40, northM: 5 }])
    const written = JSON.parse(JSON.stringify(toSightingJson(sighting)))
    expect(written.roads).toBeUndefined()
    expect(written.decor.find((object: DecorObject) => object.id === "main").kind).toBe("road")
  })

  test("a road heard around the observer is a road of the decor that gives off its traffic, its figures keeping what they rest on", () => {
    const sighting = fromSightingJson({
      version: 5, timeline: { keyframes: [] },
      around: { cars: 2, roads: [{ distanceM: { value: 200, basis: "assumed", rationale: "a guess" }, vehiclesPerMinute: { value: 10, basis: "assumed" }, trucksPerMinute: 1 }] }
    } as never)
    expect(sighting.around).toEqual({ cars: 2 })
    const road = sighting.decor.find(object => object.kind === "road")!
    expect(road).toMatchObject({ eastM: 0, northM: 200, headingDeg: 90, emits: { sound: { traffic: { vehiclesPerMinute: 10, trucksPerMinute: 1 } } } })
    const index = sighting.decor.indexOf(road)
    expect(sighting.provenance.at(`decor.${index}.northM`)).toMatchObject({ basis: "assumed", rationale: "a guess" })
    // The place the distance gives rests on it, east as north: the field of the position says so of both.
    expect(sighting.provenance.at(`decor.${index}.eastM`)).toMatchObject({ basis: "assumed", rationale: "a guess" })
    expect(sighting.provenance.at(`decor.${index}.headingDeg`)?.basis).toBe("assumed")
    const written = JSON.parse(JSON.stringify(toSightingJson(sighting)))
    expect(written.around).toEqual({ cars: 2 })
    expect(written.decor[index].northM).toMatchObject({ value: 200, basis: "assumed" })
  })

  test("a road that bends goes with its place, moved and turned", () => {
    const road: DecorObject = { id: "r", kind: "road", eastM: 0, northM: 0, headingDeg: 0, path: [{ eastM: 0, northM: 0 }, { eastM: 0, northM: 10 }] }
    const path = DecorRoads.carried(road.path!, road, { eastM: 5, northM: 0, headingDeg: 90 })
    expect(path[0]).toEqual({ eastM: 5, northM: 0 })
    expect(path[1].eastM).toBeCloseTo(15, 9)
    expect(path[1].northM).toBeCloseTo(0, 9)
  })

  test("a surveyed way adopted is a road of the decor along its line, named and credited as the survey has it, and no longer the survey's to draw", () => {
    const origin = { lat: 48, lng: 2 }
    const way = { id: "osm-7", name: "Rue Haute", surface: "gravel" as const, widthM: 4, points: [{ lat: 48, lng: 2 }, { lat: 48.001, lng: 2 }] }
    const adopted = DecorRoads.fromSurveyed(way, origin, "Roads © OpenStreetMap")
    expect(adopted).toMatchObject({ wayId: "osm-7", title: "Rue Haute", surface: "gravel", sizeM: { widthM: 4 }, source: "Roads © OpenStreetMap", eastM: 0, northM: 0 })
    expect(adopted.path![1].northM).toBeCloseTo(111.2, 0)
    const decor: DecorObject[] = [{ id: "r", kind: "road", ...adopted } as DecorObject, { id: "t", kind: "tree", eastM: 0, northM: 0 }]
    expect([...DecorRoads.adopted(decor)]).toEqual(["osm-7"])
    expect(DecorRoads.distance(adopted.path!, { eastM: 30, northM: 50 })).toBeCloseTo(30, 6)
  })
})

