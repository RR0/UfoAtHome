import { describe, expect, it } from "vitest"
import { fromSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import { WitnessLinks } from "../../../src/engine/model/WitnessLinks.js"
import type { Sighting } from "../../../src/engine/model/Sighting.js"
import francoisJson from "../../../public/demo-data/observer-cussac.json"
import anneMarieJson from "../../../public/demo-data/observer-cussac-anne-marie.json"

/** A witness at Silly-le-Long, `east` metres east of the church, at `time`, walking north `walkM` over a minute. */
function witness(time: string, east: number, walkM = 0, elevationM = 0): Sighting {
  const lng = 2.3273 + east / (111_320 * Math.cos(49.0789 * Math.PI / 180))
  const keyframes = [{ t: 0, pose: { lat: 49.0789, lng, elevationM, headingDeg: 10, pitchDeg: 0, fovDeg: 60 } }]
  if (walkM) keyframes.push({ t: 60_000, pose: { lat: 49.0789 + walkM / 111_320, lng, elevationM, headingDeg: 10, pitchDeg: 0, fovDeg: 60 } })
  return fromSightingJson({ version: 5, time, utcOffsetHours: 2, place: { locations: [{ lat: 49.0789, lng }] }, timeline: { keyframes: [] }, observerTrack: { keyframes } } as never)
}

describe("WitnessLinks", () => {
  it("puts Anne-Marie in François's scene where her own observation has her, and him in hers, where the hand put them both", () => {
    const francois = fromSightingJson(francoisJson as never)
    const anneMarie = fromSightingJson(anneMarieJson as never)
    const her = WitnessLinks.placementOf(francois, anneMarie)!
    expect(her).toEqual({ eastM: -12.6, northM: -3.45, headingDeg: 297 })
    const him = WitnessLinks.placementOf(anneMarie, francois)!
    expect(Math.hypot(him.eastM - 12.6, him.northM - 3.4)).toBeLessThan(0.1)
  })

  it("has a witness who walks follow their own way, on this scene's clock", () => {
    const here = witness("2015-05-31T00:50:00", 0)
    // Their account starts 10 s after this one: their first step is at 10 s here.
    const there = witness("2015-05-31T00:50:10", 30, 100)
    const placement = WitnessLinks.placementOf(here, there)!
    expect(placement.track!.map(keyframe => keyframe.t)).toEqual([10_000, 70_000])
    expect(placement.track![1].northM).toBeCloseTo(100, 0)
    expect(placement.eastM).toBeCloseTo(30, 1)
  })

  it("says the height of a witness at a window over this scene's, which only a keyframe holds", () => {
    const placement = WitnessLinks.placementOf(witness("2015-05-31T00:50:00", 0), witness("2015-05-31T00:50:00", 20, 0, 6))!
    expect(placement.track).toEqual([{ t: 0, eastM: 20, northM: 0, headingDeg: 10, altitudeM: 6 }])
  })

  it("places the linked witness, says it was derived from their account, and leaves one whose account the case does not give", () => {
    const here = witness("2015-05-31T00:50:00", 0)
    here.decor = [
      { id: "anne", kind: "observer", eastM: 0, northM: 0, sighting: "anne" },
      { id: "other", kind: "observer", eastM: 5, northM: 5, sighting: "gone" }
    ]
    const anne = witness("2015-05-31T00:50:00", -12)
    expect(WitnessLinks.apply(here, id => id === "anne" ? anne : undefined)).toBe(true)
    expect(here.decor[0]).toMatchObject({ eastM: -12, northM: 0, headingDeg: 10 })
    expect(here.provenance.at("decor.0.eastM")?.basis).toBe("derived")
    expect(here.decor[1]).toMatchObject({ eastM: 5, northM: 5 })
    expect(WitnessLinks.apply(here, id => id === "anne" ? anne : undefined)).toBe(false)
  })
})
