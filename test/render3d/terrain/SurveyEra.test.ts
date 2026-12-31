import { describe, expect, it } from "vitest"
import { SurveyEra } from "../../../src/render3d/terrain/SurveyEra.js"
import { OverpassRailwayProvider } from "../../../src/modules/providers/terrain/OverpassRailwayProvider.js"
import { OverpassRoadProvider } from "../../../src/modules/providers/terrain/OverpassRoadProvider.js"

const day = (year: number, month = 1) => new Date(Date.UTC(year, month - 1, 1))

describe("SurveyEra", () => {
  it("draws an undated element of today's survey only from the post-war network on", () => {
    expect(SurveyEra.stood(day(1897, 4))).toBe(false)
    expect(SurveyEra.stood(day(1944))).toBe(false)
    expect(SurveyEra.stood(day(1951, 9))).toBe(true)
    expect(SurveyEra.stood(day(2024))).toBe(true)
  })

  it("draws everything for a recording with no day", () => {
    expect(SurveyEra.stood(undefined)).toBe(true)
    expect(SurveyEra.stood(undefined, "2018")).toBe(true)
  })

  it("keeps a dated element from its date, whatever the day", () => {
    // Milwaukee's lines of 1897: the Hop (2018) is not there, a main line laid in 1855 is.
    expect(SurveyEra.stood(day(1897, 4), "2018-11-02")).toBe(false)
    expect(SurveyEra.stood(day(1897, 4), "1855")).toBe(true)
    expect(SurveyEra.stood(day(1897, 4), "1897-03")).toBe(true)
    expect(SurveyEra.stood(day(1897, 4), "1897-06")).toBe(false)
  })

  it("drops what was taken up before the day, even undated", () => {
    expect(SurveyEra.stood(day(1980), "1900", "1961")).toBe(false)
    expect(SurveyEra.stood(day(1950), "1900", "1961")).toBe(true)
    expect(SurveyEra.stood(day(1990), undefined, "1970")).toBe(false)
  })

  it("reads the uncertain dates of OpenStreetMap against drawing what may not have stood", () => {
    expect(SurveyEra.yearOf("~1900", false)).toBe(1900)
    expect(SurveyEra.yearOf("before 1900", false)).toBe(1900)
    expect(SurveyEra.yearOf("1890..1900", false)).toBe(1900)
    expect(SurveyEra.yearOf("1890..1900", true)).toBe(1890)
    expect(SurveyEra.yearOf("C19", false)).toBe(1900)
    expect(SurveyEra.yearOf("C19", true)).toBe(1800)
    expect(SurveyEra.yearOf("unknown", false)).toBeUndefined()
  })
})

describe("dates read from OpenStreetMap", () => {
  const geometry = [{ lat: 43, lon: -87.9 }, { lat: 43.001, lon: -87.9 }]

  it("keeps a railway's start and end dates", () => {
    const lines = new OverpassRailwayProvider().linesFrom({
      elements: [{ type: "way", id: 1, tags: { railway: "tram", start_date: "2018-11-02" }, geometry }]
    })
    expect(lines[0].since).toBe("2018-11-02")
    expect(lines[0].until).toBeUndefined()
  })

  it("keeps a road's start and end dates", () => {
    const ways = new OverpassRoadProvider().waysFrom({
      elements: [{ type: "way", id: 1, tags: { highway: "primary", start_date: "1962", end_date: "1999" }, geometry }]
    })
    expect(ways[0].since).toBe("1962")
    expect(ways[0].until).toBe("1999")
  })

  it("has the woods of the land cover for the years its trees were already tall, and not before", () => {
    expect(SurveyEra.woodsStood(new Date("1980-12-26"))).toBe(true)
    expect(SurveyEra.woodsStood(new Date("1950-05-11"))).toBe(false)
    expect(SurveyEra.woodsStood(undefined)).toBe(true)
  })
})
