import { describe, expect, it } from "vitest"
import { ColourReport } from "../../../src/engine/witness/ColourReport.js"

describe("What a colour a witness gives to a light at night says of its true colour", () => {
  it("names the category of a drawn colour", () => {
    expect(["#ffffff", "#ff2010", "#ff9900", "#ffee00", "#20ff40", "#2040ff", "#a020ff", "#e0e8ff"].map(ColourReport.category))
      .toEqual(["white", "red", "orange", "yellow", "green", "blue", "violet", "white"])
    expect(ColourReport.category("red")).toBeUndefined()
  })

  it("takes a light called blue for one that may have been green, and a white one for one of any colour, never red for green", () => {
    expect(ColourReport.truthOf("blue")).toContain("green")
    expect(ColourReport.truthOf("green")).toEqual(["green", "blue"])
    expect(ColourReport.truthOf("white")).toHaveLength(7)
    expect(ColourReport.truthOf("red")).not.toContain("green")
    expect(ColourReport.truthOf("green")).not.toContain("red")
  })

  it("is firm in a class scheme only when every colour it may truly have had falls in the same class", () => {
    const classOf = (category: string) => category === "red" || category === "orange" ? "warm" : category === "green" ? "green" : undefined
    expect(ColourReport.firmIn("red", classOf)).toBe(true)
    expect(ColourReport.firmIn("green", classOf)).toBe(false)
    expect(ColourReport.firmIn("violet", classOf)).toBe(false)
  })
})
