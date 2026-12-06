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

  describe("of a recording read from an account", () => {
    const shape = (azimuthDeg: number, altitudeDeg: number) =>
      ({ sourceId: "pan", shape: { kind: "oval", aim: { azimuthDeg, altitudeDeg } } })
    const read = (body: Record<string, unknown>) => ({
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 42.7, lng: 0.02, elevationM: 0, headingDeg: 318, pitchDeg: 10, fovDeg: 60 } }] },
      timeline: { keyframes: [{ t: 0, shapes: [shape(318, 10)] }] },
      interpretation: { bodies: [{ id: "b", explains: ["pan"], model: { id: "ellipsoid" }, track: [{ t: 0, ...body }] }] }
    })

    it("refuses a body the observer would not see where they said the shape was", () => {
      // 150 m up and 150 m off: 45 degrees high, for a shape said to be 10 degrees high.
      const problems = validator.readingProblems(read({ eastM: -100, northM: 111, altitudeM: 150 }))
      expect(problems).toEqual([expect.stringMatching(/^\/interpretation\/bodies\/0\/track\/0: seen from the observer at azimuth 318°, altitude 45°/)])
    })

    it("accepts it along the shape's direction, and one given by its direction", () => {
      // 10 degrees up at 850 m: about 150 m above the eye.
      expect(validator.readingProblems(read({ eastM: -563, northM: 625, altitudeM: 150 }))).toEqual([])
      expect(validator.readingProblems(read({ azimuthDeg: 318, altitudeDeg: 10, distanceM: 850 }))).toEqual([])
    })

    it("refuses a shape the observer never has in their field, and accepts one they turn to", () => {
      const moving = (track: unknown) => ({
        observerTrack: track,
        timeline: { keyframes: [{ t: 0, shapes: [shape(320, 3)] }, { t: 300000, shapes: [{ sourceId: "pan", shape: { aim: { azimuthDeg: 24, altitudeDeg: 3 } } }] }] }
      })
      const still = { keyframes: [{ t: 0, pose: { lat: 42.7, lng: 0.02, elevationM: 0, headingDeg: 180, pitchDeg: 3, fovDeg: 60 } }] }
      expect(validator.readingProblems(moving(still))).toEqual([expect.stringMatching(/^\/timeline: the shape "pan" is never in the observer's field/)])
      const turning = { keyframes: [...still.keyframes, { t: 400, pose: { headingDeg: 320 } }, { t: 300000, pose: { headingDeg: 24 } }] }
      expect(validator.readingProblems(moving(turning))).toEqual([])
    })

    it("is not asked of a hypothesis, whose gap with the account is the point", () => {
      expect(validator.problems(read({ eastM: -100, northM: 111, altitudeM: 150 }))).toEqual([])
    })
  })
})
