import { describe, expect, it } from "vitest"
import { LightPollutionTrack, type WayPoint } from "../../../src/engine/atmosphere/LightPollutionTrack.js"
import { fromSightingJson, toSightingJson } from "../../../src/engine/persistence/sightingJson.js"

/** A drive due north from Silly-le-Long, a point a second at `speedMs` metres a second. */
function drive(seconds: number, speedMs: number): WayPoint[] {
  return Array.from({ length: seconds + 1 }, (_, s) => ({ t: s * 1000, lat: 49.0789 + s * speedMs / 111_320, lng: 2.3273 }))
}

describe("LightPollutionTrack", () => {
  it("reads the sky where the observer is at t: the last sample at or before it, the first before any", () => {
    const sighting = { lightPollution: 19, lightPollutionTrack: [{ t: 0, lightPollution: 19 }, { t: 60_000, lightPollution: 20.5 }, { t: 120_000, lightPollution: 21.6 }] }
    expect(LightPollutionTrack.at(sighting, -5)).toBe(19)
    expect(LightPollutionTrack.at(sighting, 59_999)).toBe(19)
    expect(LightPollutionTrack.at(sighting, 60_000)).toBe(20.5)
    expect(LightPollutionTrack.at(sighting, 500_000)).toBe(21.6)
  })

  it("keeps the recording's one figure for the whole scene when it has no samples", () => {
    expect(LightPollutionTrack.at({ lightPollution: 18.79 }, 42_000)).toBe(18.79)
    expect(LightPollutionTrack.at({}, 0)).toBeUndefined()
  })

  it("reads the atlas every 450 m of the way, and not at all for one who stays within a cell", () => {
    const readings = LightPollutionTrack.readingsOf(drive(120, 25))!
    expect(readings[0].t).toBe(0)
    // 3 km at 25 m/s: a reading every 18 s, or the second after when 450 m falls a hair short in the last digits.
    readings.forEach((reading, i) => expect(Math.abs(reading.t - i * 18_000)).toBeLessThanOrEqual(1000))
    expect(readings).toHaveLength(7)
    expect(LightPollutionTrack.readingsOf(drive(60, 1))).toBeUndefined()
  })

  it("keeps the samples where the figure changes, and none when it never does or none was read", () => {
    const readings = LightPollutionTrack.readingsOf(drive(120, 25))!
    expect(LightPollutionTrack.of(readings, [19, 19, 19.4, 19.4, undefined, 21, 21])).toEqual([
      { t: 0, lightPollution: 19 }, { t: 36_000, lightPollution: 19.4 }, { t: 90_000, lightPollution: 21 }
    ])
    expect(LightPollutionTrack.of(readings, readings.map(() => 21.2))).toBeUndefined()
  })

  it("is kept in the recording's file and read back", () => {
    const track = [{ t: 0, lightPollution: 19 }, { t: 60_000, lightPollution: 21 }]
    const sighting = fromSightingJson({ version: 5, timeline: { keyframes: [] }, lightPollution: 19, lightPollutionTrack: track } as never)
    expect(sighting.lightPollutionTrack).toEqual(track)
    expect(toSightingJson(sighting).lightPollutionTrack).toEqual(track)
  })
})
