/// <reference types="vite/client" />
import { describe, expect, it } from "vitest"
import { RecordingValidator } from "../../../src/engine/narrative/RecordingValidator.js"
import schema from "../../../src/generated/sighting.schema.json"

/** Every demo file, read by Vite at transform time: no file system in a test the type checker sees. */
const DEMO_DATA = import.meta.glob<unknown>("../../../public/demo-data/*.json", { eager: true, import: "default" })
const validator = new RecordingValidator(schema)

describe("RecordingValidator", () => {
  it("accepts every demo recording, as the skill's validate.py does", () => {
    const recordings = Object.entries(DEMO_DATA).map(([name, json]) => ({ name, json }))
      .filter(({ json }) => typeof json === "object" && json !== null && "timeline" in json)
    expect(recordings.length).toBeGreaterThan(10)
    const refused = recordings.map(({ name, json }) => ({ name, problems: validator.problems(json) }))
      .filter(({ problems }) => problems.length > 0)
    expect(refused).toEqual([])
  })

  it("names each problem by its path: a wrong type, an unknown key, a word not in a closed list", () => {
    const problems = validator.problems({ time: 3, colour: "red", place: { locations: [{ lat: "north" }] } })
    expect(problems).toContain("/time: expected string, found number")
    expect(problems).toContain("/colour: unknown key")
    expect(problems.some(problem => problem.startsWith("/place/locations/0/lat"))).toBe(true)
  })

  it("accepts a value wrapped with its basis, and refuses a basis that does not exist", () => {
    expect(validator.problems({ time: { value: "1965-07-01", basis: "derived", rationale: "the report's date" } })).toEqual([])
    expect(validator.problems({ time: { value: "1965-07-01", basis: "guessed" } })).not.toEqual([])
  })

  it("refuses an established value that rests on what the witness said", () => {
    const problems = validator.problems({
      durationSeconds: { value: 270, basis: "established", source: { said: { interview: "itw-1", segment: 3 } } }
    })
    expect(problems.some(problem => problem.startsWith("/durationSeconds: established"))).toBe(true)
  })

  it("refuses a body with no model, which the schema cannot require and the player needs", () => {
    expect(validator.problems({ interpretation: { bodies: [{ id: "a", track: [] }, { id: "b", model: { id: "sphere" } }] } }))
      .toEqual([expect.stringMatching(/^\/interpretation\/bodies\/0\/model: missing/)])
  })
})
