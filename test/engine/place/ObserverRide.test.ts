import { describe, expect, it } from "vitest"
import { ObserverRide } from "../../../src/engine/place/ObserverRide.js"
import { CabinHearing } from "../../../src/engine/traffic/CabinHearing.js"
import type { ObserverVehicle } from "../../../src/engine/model/Vehicle.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"

const ride = (vehicle: Partial<ObserverVehicle>) => ({ kind: "van", ...vehicle }) as ObserverVehicle

describe("ObserverRide", () => {
  it("rides the vehicle of the decor the witness sits in, as long as they sit in it", () => {
    const van = { id: "van", kind: "vehicle", eastM: 0, northM: 0, engine: { kind: "van", noise: 1.5 }, windows: { "front-left": 0 },
      observerKeyframes: [{ t: 0, side: "front-left" }, { t: 5000 }] } as DecorObject
    expect(ObserverRide.of({ decor: [van] }, 1000)).toEqual({ kind: "van", windowsOpen: true, noise: 1.5, headlights: "auto" })
    // Out of it, they ride nothing; and a vehicle nobody sits in is seen and heard as every vehicle of the decor is, not ridden.
    expect(ObserverRide.of({ decor: [van] }, 6000)).toBeUndefined()
    expect(ObserverRide.of({ decor: [van] })).toBeDefined()
    expect(ObserverRide.of({ decor: [{ ...van, observerKeyframes: undefined }] }, 1000)).toBeUndefined()
    // An aircraft is heard as the cabin of its kind of sound.
    const jet = { id: "jet", kind: "aircraft", eastM: 0, northM: 0, observerSide: "left", aircraftSound: "business-jet" } as DecorObject
    expect(ObserverRide.of({ decor: [jet] }, 0)?.kind).toBe("business-jet")
  })

  it("carries a seated vehicle with no track of its own along the witness's, heading where they go, while they sit in it", () => {
    const van = { id: "van", kind: "vehicle", eastM: 0, northM: 0, observerKeyframes: [{ t: 0, side: "front-left" }, { t: 20_000 }] } as DecorObject
    const origin = { lat: 48, lng: 2 }
    const metre = 1 / 111_320
    const keyframes = [
      { t: 0, pose: { lat: 48, lng: 2, elevationM: 0 } },
      { t: 10_000, pose: { lat: 48 + 100 * metre, lng: 2, elevationM: 0 } },   // 100 m north
      { t: 15_000, pose: { lat: 48 + 100 * metre, lng: 2, elevationM: 0 } },   // stopped: the heading holds
      { t: 30_000, pose: { lat: 48 + 300 * metre, lng: 2, elevationM: 0 } }    // out of it by then
    ]
    const track = ObserverRide.carriedTrack(van, keyframes as never, origin)!
    expect(track.map(keyframe => keyframe.t)).toEqual([0, 10_000, 15_000])
    expect(track[1].northM).toBeCloseTo(100, 0)
    expect(track[1].eastM).toBeCloseTo(0, 3)
    expect(track[0].headingDeg).toBeCloseTo(0, 3)
    expect(track[2].headingDeg).toBeCloseTo(0, 3)
    // A road vehicle stays on the ground; an aircraft flies at the witness's height.
    expect(track.every(keyframe => keyframe.altitudeM === 0)).toBe(true)
    const jet = { ...van, kind: "aircraft" } as DecorObject
    expect(ObserverRide.carriedTrack(jet, [{ t: 0, pose: { lat: 48, lng: 2, elevationM: 3000 } }] as never, origin)![0].altitudeM).toBe(3000)
  })

  it("tells what is driven from what is flown, one word doing for both", () => {
    expect(ObserverRide.isRoad("van")).toBe(true)
    expect(ObserverRide.isRoad("business-jet")).toBe(false)
    expect(ObserverRide.roadOf(ride({ kind: "van" }))).toBe("van")
    expect(ObserverRide.roadOf(ride({ kind: "business-jet" }))).toBeUndefined()
    expect(ObserverRide.aircraftOf(ride({ kind: "business-jet" }))).toBe("business-jet")
    expect(ObserverRide.aircraftOf(ride({ kind: "van" }))).toBeUndefined()
    expect(ObserverRide.aircraftOf(undefined)).toBeUndefined()
  })

  it("takes more off the highs than the lows, as a wall does, and nearly nothing through an open window", () => {
    const closed = ObserverRide.insulationDb(ride({ kind: "van" }))
    expect(closed[0]).toBeLessThan(closed[closed.length - 1])
    const open = ObserverRide.insulationDb(ride({ kind: "van", windowsOpen: true }))
    expect(open.every((level, band) => level < closed[band])).toBe(true)
    // A fuselage is a thicker shell than any car's; a canopy is barely one at all.
    const fuselage = ObserverRide.insulationDb(ride({ kind: "airliner-narrow" }))
    const canopy = ObserverRide.insulationDb(ride({ kind: "glider" }))
    expect(fuselage.every((level, band) => level > closed[band])).toBe(true)
    expect(canopy.every((level, band) => level < closed[band])).toBe(true)
    // Nobody aboard anything hears the world whole.
    expect(ObserverRide.insulationDb(undefined).every(level => level === 0)).toBe(true)
  })

  it("lets all of an outdoor noise through to someone standing in it, and a fraction of it to someone inside", () => {
    expect(ObserverRide.transmission(undefined)).toBe(1)
    const van = ObserverRide.transmission(ride({ kind: "van" }))
    const jet = ObserverRide.transmission(ride({ kind: "business-jet" }))
    expect(van).toBeLessThan(0.2)
    expect(jet).toBeLessThan(van)
    expect(jet).toBeGreaterThan(0)
  })
})

describe("CabinHearing", () => {
  it("gives no voice to a road vehicle, which is heard as its cylinders instead", () => {
    expect(CabinHearing.voice(ride({ kind: "van" }))).toBeUndefined()
    expect(CabinHearing.voice(undefined)).toBeUndefined()
  })

  it("roars around the ear at what a passenger measures, neither placed nor shifted", () => {
    const voice = CabinHearing.voice(ride({ kind: "business-jet" }))!
    expect(voice).toMatchObject({ id: "observer:cabin", kind: "business-jet", inside: true, distanceKm: 0, dopplerRatio: 1 })
    // The figure of its class, the shell's loss being already in it: not taken off a second time.
    expect(voice.levelDbA).toBeCloseTo(CabinHearing.levelDbA("business-jet"), 6)
    expect(voice.bandAmplitudes.some(amplitude => amplitude > 0)).toBe(true)
  })

  it("is duller inside than the machine is outside: the shell keeps the rumble and stops the whine", () => {
    const voice = CabinHearing.voice(ride({ kind: "airliner-narrow" }))!
    const open = CabinHearing.voice(ride({ kind: "airliner-narrow", windowsOpen: true }))!
    // Both are played at the same loudness; what differs is where that loudness sits in the octaves.
    const share = (played: readonly number[]) => played[played.length - 1] / played[0]
    expect(share(voice.bandAmplitudes)).toBeLessThan(share(open.bandAmplitudes))
  })

  it("is louder in a machine the recording calls noisy, and quieter in one it calls quiet", () => {
    const ordinary = CabinHearing.levelDbA("airliner-narrow")
    expect(CabinHearing.levelDbA("airliner-narrow", 2)).toBeCloseTo(ordinary + 6.02, 1)
    expect(CabinHearing.levelDbA("airliner-narrow", 0.5)).toBeCloseTo(ordinary - 6.02, 1)
  })
})
