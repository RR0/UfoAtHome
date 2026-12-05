import { describe, expect, test } from "vitest"
import { DecorAircraftHearing } from "../../../src/engine/place/DecorAircraftHearing.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"
import type { Sighting } from "../../../src/engine/model/Sighting.js"
import { ObserverRide } from "../../../src/engine/place/ObserverRide.js"
import { CabinHearing } from "../../../src/engine/traffic/CabinHearing.js"

const ORIGIN = { lat: 48.85, lng: 2.35 }
const OBSERVER = { ...ORIGIN, heightM: 0 }
/** A calm night: what is heard is what the physics lets through, not what a town covers. */
const CALM = { ambientDbA: 30 }

/** The part of a recording the hearing reads: where it stands, how long it lasts, what it places. */
const recording = (...decor: Partial<DecorObject>[]) => ({
  event: { place: [ORIGIN], durationSeconds: 60 },
  observerTrack: { duration: 60000, getInterpolatedPoseAt: () => undefined },
  decor: decor.map((object, i) => ({ id: `a${i}`, kind: "aircraft", eastM: 0, northM: 0, ...object }))
}) as unknown as Sighting

/** Flies from 4 km west of the observer to 4 km east, 2000 m up, at 130 m/s, over the minute. */
const overhead: Partial<DecorObject> = {
  track: [
    { t: 0, eastM: -4000, northM: 0, altitudeM: 2000, headingDeg: 90 },
    { t: 60000, eastM: 4000, northM: 0, altitudeM: 2000, headingDeg: 90 }
  ]
}

describe("DecorAircraftHearing", () => {
  test("the aircraft the observer stands within is the one they ride: not heard as one passing, but said, for its cabin to be", () => {
    const own: Partial<DecorObject> = { aircraftSound: "light-piston", sizeM: { widthM: 10, lengthM: 7, heightM: 2.7 }, track: [{ t: 0, eastM: -1, northM: -0.6, altitudeM: 2300, headingDeg: 73 }] }
    const sighting = recording(own, overhead)
    const aloft = { ...OBSERVER, heightM: 2300 }
    expect(DecorAircraftHearing.ridden(sighting, 0, aloft)?.kind).toBe("light-piston")
    expect(new DecorAircraftHearing().voices(sighting, 0, aloft, CALM).map(voice => voice.id)).not.toContain("decor:a0")
    // Ten metres off, it is one that flies by.
    expect(DecorAircraftHearing.ridden(sighting, 0, { ...aloft, heightM: 2310 })).toBeUndefined()
  })

  test("a pilot is aboard the flight deck the scene draws round them, however far they have flown", () => {
    // 30 km north-east of where it set off, the flight deck where the scene puts it round the eye: its own place plus where the origin lies as
    // seen from the observer's current place, the metres of longitude counted at the current latitude (see SceneRenderer.updateDecorAnchoring).
    const here = { lat: ORIGIN.lat + 0.19, lng: ORIGIN.lng + 0.29 }
    const metresPerDegree = 111_320
    const eastM = (here.lng - ORIGIN.lng) * metresPerDegree * Math.cos(here.lat * Math.PI / 180)
    const northM = (here.lat - ORIGIN.lat) * metresPerDegree
    const deck: Partial<DecorObject> = { aircraftSound: "airliner-narrow", sizeM: { widthM: 3.3, lengthM: 2.6, heightM: 2.1 },
      track: [{ t: 0, eastM, northM, altitudeM: 11_700, headingDeg: 30 }] }
    expect(DecorAircraftHearing.ridden(recording(deck), 0, { ...here, heightM: 11_700 })?.kind).toBe("airliner-narrow")
  })

  test("the decor is placed from the observer's first place, as the scene has it, not from the recording's", () => {
    const sighting = recording({ ...overhead, track: [{ t: 0, eastM: 0, northM: 0, altitudeM: 300, headingDeg: 90 }] })
    const away = { lat: ORIGIN.lat + 0.1, lng: ORIGIN.lng }
    ;(sighting.observerTrack as unknown as { getInterpolatedPoseAt: () => unknown }).getInterpolatedPoseAt = () => away
    const voice = new DecorAircraftHearing().voices(sighting, 0, { ...away, heightM: 0 }, CALM)[0]
    expect(voice.distanceKm).toBeCloseTo(0.3, 1)
  })

  test("an aircraft that flies is heard, from where it was, and rising in pitch as it comes", () => {
    const hearing = new DecorAircraftHearing()
    const voices = hearing.voices(recording(overhead), 5000, OBSERVER, CALM)
    expect(voices).toHaveLength(1)
    expect(voices[0].kind).toBe("airliner-narrow")
    expect(voices[0].dopplerRatio).toBeGreaterThan(1)
    // It is coming from the west, and the sound that arrives left it earlier still.
    expect(voices[0].azimuthDeg).toBeGreaterThan(250)
    expect(voices[0].azimuthDeg).toBeLessThan(290)
  })

  test("heard from inside a cabin it is duller, and under the cabin's own roar it is not heard at all", () => {
    const hearing = new DecorAircraftHearing()
    const open = hearing.voices(recording(overhead), 29000, OBSERVER, CALM)[0]
    const jet = { kind: "business-jet" } as const
    // The same aircraft, from inside an aircraft: through the fuselage, and against the roar of the cabin rather than a calm night.
    const inside = { ambientDbA: CabinHearing.levelDbA(jet.kind), throughDb: ObserverRide.insulationDb(jet) }
    const heard = hearing.voices(recording(overhead), 29000, OBSERVER, inside)
    // 2000 m up, it is well under the cabin: nothing of it is noticed.
    expect(heard).toHaveLength(0)
    // Through a window left open it is only a little quieter than in the open air.
    const ajar = hearing.voices(recording(overhead), 29000, OBSERVER, { ...CALM, throughDb: ObserverRide.insulationDb({ kind: "van", windowsOpen: true }) })[0]
    expect(ajar.levelDbA).toBeLessThan(open.levelDbA)
    expect(ajar.levelDbA).toBeGreaterThan(open.levelDbA - 12)
  })

  test("a Concorde a hundred and fifty metres off is a roar in the open air, and nothing from inside a Learjet", () => {
    // The Concorde's film of 1976: the camera was aboard a chase aircraft, 154 m from it, both holding station (see observer-concorde-1976.json).
    const abeam: Partial<DecorObject> = {
      track: [{ t: 0, eastM: 110, northM: 108, altitudeM: 2932, headingDeg: 90 }, { t: 60000, eastM: 110, northM: 108, altitudeM: 2932, headingDeg: 90 }]
    }
    // The ear is up there with it: 154 m away and level, as the film shows them.
    const alongside = { ...OBSERVER, heightM: 2932 }
    const hearing = new DecorAircraftHearing()
    const open = hearing.voices(recording(abeam), 30000, alongside, CALM)[0]
    expect(open.levelDbA).toBeGreaterThan(85)
    const jet = { kind: "business-jet" } as const
    const aboard = hearing.voices(recording(abeam), 30000, alongside,
      { ambientDbA: CabinHearing.levelDbA(jet.kind), throughDb: ObserverRide.insulationDb(jet) })
    // Through the fuselage it is some 25 dB down, and the cabin's own roar is louder than what is left of it.
    expect(aboard).toHaveLength(0)
  })

  test("it drops in pitch once it has gone by", () => {
    const voices = new DecorAircraftHearing().voices(recording(overhead), 50000, OBSERVER, CALM)
    expect(voices[0].dopplerRatio).toBeLessThan(1)
  })

  test("the sound is late: it is heard where the aircraft WAS", () => {
    const voices = new DecorAircraftHearing().voices(recording(overhead), 30000, OBSERVER, CALM)
    // At 30 s it is overhead; what arrives left it about nine seconds before, from the west, lower in the sky.
    expect(voices[0].azimuthDeg).toBeGreaterThan(180)
    expect(voices[0].azimuthDeg).toBeLessThan(360)
    expect(voices[0].elevationDeg).toBeLessThan(90)
  })

  test("the nearer it is the louder it is", () => {
    const hearing = new DecorAircraftHearing()
    const far = hearing.voices(recording(overhead), 1000, OBSERVER, CALM)[0]
    const near = hearing.voices(recording(overhead), 29000, OBSERVER, CALM)[0]
    expect(near.levelDbA).toBeGreaterThan(far.levelDbA)
  })

  test("a machine placed on the ground, or placed nowhere in flight, is heard of nobody", () => {
    expect(new DecorAircraftHearing().voices(recording({ eastM: 500 }), 1000, OBSERVER)).toEqual([])
    expect(DecorAircraftHearing.kindOf({ id: "x", kind: "aircraft", eastM: 0, northM: 0 } as DecorObject)).toBeUndefined()
  })

  test("a recording that says it is silent, or whose model says so, makes no noise", () => {
    expect(new DecorAircraftHearing().voices(recording({ ...overhead, aircraftSound: "silent" }), 5000, OBSERVER, CALM)).toEqual([])
    expect(new DecorAircraftHearing().voices(recording(overhead), 5000, OBSERVER, CALM, () => "silent")).toEqual([])
  })

  test("what the object says wins over its model, which wins over an airliner", () => {
    const decor = { id: "x", kind: "aircraft", eastM: 0, northM: 0, ...overhead } as DecorObject
    expect(DecorAircraftHearing.kindOf(decor)).toBe("airliner-narrow")
    expect(DecorAircraftHearing.kindOf(decor, "airliner-wide")).toBe("airliner-wide")
    expect(DecorAircraftHearing.kindOf({ ...decor, aircraftSound: "helicopter-light" }, "airliner-wide")).toBe("helicopter-light")
  })

  test("a vehicle placed in the air is not an aircraft", () => {
    expect(new DecorAircraftHearing().voices(recording({ ...overhead, kind: "vehicle" }), 5000, OBSERVER, CALM)).toEqual([])
  })

  test("an aircraft too far to be heard over the noise of the place is not played", () => {
    const far: Partial<DecorObject> = { track: [{ t: 0, eastM: 90000, northM: 0, altitudeM: 3000 }, { t: 60000, eastM: 100000, northM: 0, altitudeM: 3000 }] }
    expect(new DecorAircraftHearing().voices(recording(far), 5000, OBSERVER, { ambientDbA: 45 })).toEqual([])
  })

  test("a hovering aircraft placed up there, with a single keyframe, is heard", () => {
    const sitting: Partial<DecorObject> = { track: [{ t: 0, eastM: 1500, northM: 0, altitudeM: 800 }] }
    expect(new DecorAircraftHearing().voices(recording(sitting), 5000, OBSERVER, CALM)).toHaveLength(1)
  })
})
