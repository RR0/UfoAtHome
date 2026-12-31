import { describe, expect, test } from "vitest"
import { BodyPlaces } from "../../../src/engine/interpretation/BodyPlaces.js"
import type { BodyJson } from "../../../src/engine/interpretation/Interpretation.js"
import { CaseFile } from "../../../src/engine/persistence/caseJson.js"
import { Provenance } from "../../../src/engine/persistence/Provenance.js"

describe("BodyPlaces", () => {
  const known = (track: unknown, t = 0) => {
    const { recording, provenance } = Provenance.strip({ bodies: [{ id: "craft", model: { id: "box" }, track }] })
    const bodies = recording.bodies as unknown as BodyJson[]
    BodyPlaces.know(bodies, bodies, provenance)
    return BodyPlaces.known(bodies[0], t)
  }

  test("a position is known unless it is said to be supposed", () => {
    expect(known([{ t: 0, eastM: 10, northM: 5 }])).toBe(true)
    expect(known({ value: [{ t: 0, eastM: 10, northM: 5 }], basis: "derived" })).toBe(true)
    expect(known({ value: [{ t: 0, eastM: 10, northM: 5 }], basis: "assumed" })).toBe(false)
    expect(known([{ t: 0, azimuthDeg: 90, altitudeDeg: 5, distanceM: { value: 300, basis: "fitted" } }])).toBe(false)
  })

  test("what is said of the position itself outranks what is said of the track", () => {
    expect(known({ value: [{ t: 0, eastM: { value: 10, basis: "established" }, northM: 5 }], basis: "assumed" })).toBe(true)
  })

  test("between two places it is known when both are, and it stays where it was last put", () => {
    const track = [{ t: 0, eastM: 10, northM: 5 }, { t: 10, sizeM: { widthM: 1, lengthM: 1, heightM: 1 } }, { t: 20, eastM: { value: 90, basis: "assumed" }, northM: 5 }]
    expect(known(track.slice(0, 2), 15)).toBe(true)
    expect(known(track, 15)).toBe(false)
  })

  test("nothing kept of a body is a place nobody vouches for", () => {
    expect(BodyPlaces.known({ id: "computed", model: { id: "box" }, track: [{ t: 0, eastM: 1, northM: 1 }] } as BodyJson, 0)).toBe(false)
  })

  test("a reading a case links to keeps what its file says of its places", async () => {
    const body = (id: string, basis: string) => ({ id, model: { id: "box" }, track: { value: [{ t: 0, eastM: 10, northM: 5 }], basis } })
    const file = { timeline: { keyframes: [] }, interpretation: { title: "A reading", bodies: [body("guessed", "assumed"), body("surveyed", "established")] } }
    const reading = await CaseFile.interpretationOf({ eventType: "interpretation", url: "reading.json" } as never, "https://example.org/case.json", async () => file)
    expect(reading.bodies.map(one => BodyPlaces.known(one, 0))).toEqual([false, true])
  })
})
