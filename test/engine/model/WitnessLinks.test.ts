import { describe, expect, it } from "vitest"
import { fromSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import { WitnessLinks } from "../../../src/engine/model/WitnessLinks.js"
import type { Sighting } from "../../../src/engine/model/Sighting.js"
import francoisJson from "../../../public/demo-data/observer-cussac.json"
import robinsonJson from "../../../public/demo-data/observer-lubbock-robinson.json"
import obergJson from "../../../public/demo-data/observer-lubbock-oberg.json"
import duckerJson from "../../../public/demo-data/observer-lubbock-ducker.json"
import georgeJson from "../../../public/demo-data/observer-lubbock-george.json"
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

  it("has a witness raise their head to the phenomenon in their view, standing or aboard a vehicle", () => {
    const here = witness("2015-05-31T00:50:00", 0)
    const anne = fromSightingJson({
      version: 5, time: "2015-05-31T00:50:00", utcOffsetHours: 2, durationSeconds: 4, place: { locations: [{ lat: 49.0789, lng: 2.3273 }] },
      timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#ffffff", angle: 0, selected: false, aim: { azimuthDeg: 20, altitudeDeg: 35 }, angular: { widthDeg: 10, heightDeg: 10 } } }] }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 49.0789, lng: 2.3273, elevationM: 0, headingDeg: 10, pitchDeg: 22, fovDeg: 60 } }] }
    } as never)
    here.decor = [
      { id: "standing", kind: "observer", eastM: 0, northM: 0, sighting: "anne" },
      { id: "car", kind: "vehicle", eastM: 3, northM: 0 },
      { id: "seated", kind: "observer", eastM: 3, northM: 0, sighting: "anne", aboard: { id: "car" } }
    ]
    WitnessLinks.apply(here, () => anne)
    for (const id of ["standing", "seated"]) expect(here.decor.find(object => object.id === id)!.track![0]).toMatchObject({ gazeAzimuthDeg: 20, gazeElevationDeg: 35 })
    expect(here.decor[0].headingDeg).toBe(10)
    expect(here.decor[2].headingDeg).toBeUndefined()
  })

  it("leaves the professors of Lubbock facing the way their chairs do while they look up and over", () => {
    const robinson = fromSightingJson(robinsonJson as never)
    const professors: Record<string, Sighting> = { oberg: fromSightingJson(obergJson as never), ducker: fromSightingJson(duckerJson as never), george: fromSightingJson(georgeJson as never) }
    WitnessLinks.apply(robinson, id => professors[id])
    const seated = robinson.decor.filter(object => object.kind === "observer")
    expect(seated.map(({ sighting, headingDeg }) => ({ sighting, headingDeg }))).toEqual([
      { sighting: "oberg", headingDeg: 90 }, { sighting: "ducker", headingDeg: 180 }, { sighting: "george", headingDeg: 270 }
    ])
    for (const { headingDeg, track } of seated) expect(new Set(track!.map(at => at.headingDeg))).toEqual(new Set([headingDeg]))
    // Their look, which does turn, stays their own account's.
    expect(WitnessLinks.placementOf(robinson, professors.oberg)!.track).toBeDefined()
  })

  it("has a seated witness turn to a look behind them smoothly, by one side of the chair", () => {
    // Robinson, facing north, follows the lights over his head to the south, and his look then wanders either side of it.
    const oberg = fromSightingJson(obergJson as never)
    WitnessLinks.apply(oberg, () => fromSightingJson(robinsonJson as never))
    const robinson = oberg.decor.find(object => object.sighting === "robinson")!
    const hips = robinson.track!.map(at => at.bodyAzimuthDeg!)
    const steps = hips.slice(1).map((deg, i) => Math.abs(((deg - hips[i]) % 360 + 540) % 360 - 180))
    expect(Math.max(...hips)).toBeGreaterThan(90)
    expect(Math.max(...hips)).toBeLessThanOrEqual(100)
    // 100 ms apart: he goes round in more than a second, in many steps.
    expect(Math.max(...steps)).toBeLessThan(12)
    expect(steps.filter(step => step > 2).length).toBeGreaterThanOrEqual(8)
    expect(Math.max(...robinson.track!.map(at => at.gazeElevationDeg!))).toBeGreaterThan(80)
  })

  it("has the four of Lubbock look the same way once each follows the lights", () => {
    const [robinson, oberg, ducker, george] = [robinsonJson, obergJson, duckerJson, georgeJson].map(json => fromSightingJson(json as never))
    const all: Record<string, Sighting> = { robinson, oberg, ducker, george }
    WitnessLinks.apply(robinson, id => all[id])
    for (const t of [3700, 4000, 4500]) {
      const looks = robinson.decor.filter(object => object.kind === "observer").map(object => object.track!.find(at => at.t === t)!)
      for (const look of looks) {
        expect(Math.abs(look.gazeAzimuthDeg! - 180)).toBeLessThan(5)
        expect(Math.abs(look.gazeElevationDeg! - looks[0].gazeElevationDeg!)).toBeLessThan(3)
      }
    }
  })
})
