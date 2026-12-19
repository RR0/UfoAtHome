import { describe, expect, it } from "vitest"
import { CropCalendar } from "../../../src/engine/place/CropCalendar.js"

const day = (date: string) => new Date(`${date}T06:00:00Z`)

describe("CropCalendar", () => {
  it("has wheat tall and turning at the end of June in the Paris basin, gold in mid-July, and cut in August", () => {
    const june = CropCalendar.look("wheat", day("2012-06-29"), 49.08)!
    const july = CropCalendar.look("wheat", day("2012-07-18"), 49.08)!
    const august = CropCalendar.look("wheat", day("2012-08-10"), 49.08)!
    expect(june.heightM).toBeGreaterThan(0.7)
    // Red has caught up with the green it was half of in spring, and passes it once ripe.
    expect(june.albedo[0] / june.albedo[1]).toBeGreaterThan(0.7)
    expect(july.albedo[0]).toBeGreaterThan(july.albedo[1])
    expect(august.heightM).toBeLessThan(0.2)
  })

  it("is earlier in the south, by the same date", () => {
    const north = CropCalendar.look("wheat", day("2012-06-29"), 50)!
    const south = CropCalendar.look("wheat", day("2012-06-29"), 45)!
    expect(south.albedo[0]).toBeGreaterThan(north.albedo[0])
  })

  it("takes the state the recording says rather than the date's, but for maize, which keeps its own", () => {
    const june = day("2012-06-29")
    expect(CropCalendar.look("wheat", june, 49, "ripe")!.albedo).toEqual(CropCalendar.look("wheat", day("2012-07-18"), 49)!.albedo)
    expect(CropCalendar.look("wheat", june, 49, "harvested")!.heightM).toBeLessThan(0.2)
    // Said green in April, it is green, and no taller than in April.
    expect(CropCalendar.look("wheat", day("2012-04-20"), 49, "green")!.heightM).toBeLessThan(0.5)
    // A field said ripe on a day the calendar says nothing of is ripe all the same.
    expect(CropCalendar.look("wheat", day("2012-01-10"), 49, "ripe")).toBeDefined()
    expect(CropCalendar.look("maize", june, 49, "harvested")).toEqual(CropCalendar.look("maize", june, 49))
  })

  it("says nothing of a winter field, nor of the southern hemisphere, whose seasons are the other way round", () => {
    expect(CropCalendar.look("wheat", day("2012-01-10"), 49)).toBeUndefined()
    expect(CropCalendar.look("maize", day("2012-12-01"), 49)).toBeUndefined()
    expect(CropCalendar.look("wheat", day("2012-06-29"), -35)).toBeUndefined()
  })
})
