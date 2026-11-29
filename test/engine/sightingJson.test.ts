import { describe, expect, it } from "vitest"
import { Sighting } from "../../src/engine/model/Sighting.js"
import { fromSightingJson, toSightingJson } from "../../src/engine/persistence/sightingJson.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import { createOval } from "../../src/engine/shape/Shape.js"

describe("sightingJson", () => {
  it("round-trips time, place, observer and timeline through JSON", () => {
    const sighting = Sighting.create(
      { year: 1987, month: 6, day: 12 },
      [{ lat: 45.188529, lng: 5.724524 }],
      { id: "observer-1" }
    )
    sighting.timeline.addKeyframe(0, [
      { sourceId: "ufo-1", shape: createOval({ x: 10, y: 20, width: 40, height: 24 }) }
    ])

    const restored = fromSightingJson(toSightingJson(sighting))

    expect(restored.event.time).toMatchObject({ year: 1987, month: 6, day: 12 })
    expect(restored.event.place).toEqual([{ lat: 45.188529, lng: 5.724524 }])
    expect(restored.observer).toEqual({ id: "observer-1" })
    expect(restored.timeline.getShapeAt(0, "ufo-1")?.bounds).toEqual({ x: 10, y: 20, width: 40, height: 24 })
  })

  it("round-trips whether the map of where the observer stood starts open, and writes nothing when the recording does not say", () => {
    const open = Sighting.create({ year: 2025 }, [{ lat: 48.99, lng: 2.45 }], { id: "o" })
    open.observerMap = true
    expect(toSightingJson(open).observerMap).toBe(true)
    expect(fromSightingJson(toSightingJson(open)).observerMap).toBe(true)

    // Closed is something a recording says too, and not the same as saying nothing.
    const closed = Sighting.create({ year: 2025 }, [{ lat: 48.99, lng: 2.45 }], { id: "o" })
    closed.observerMap = false
    expect(fromSightingJson(toSightingJson(closed)).observerMap).toBe(false)

    const silent = Sighting.create({ year: 2025 }, [{ lat: 48.99, lng: 2.45 }], { id: "o" })
    expect(JSON.stringify(toSightingJson(silent))).not.toContain("observerMap")
    expect(fromSightingJson(toSightingJson(silent)).observerMap).toBeUndefined()
  })

  it("round-trips the account's named moments, sorted, and writes nothing when there are none", () => {
    const sighting = Sighting.create({ year: 1964 })
    sighting.milestones = [
      { t: 75000, label: "E", note: "Deux bruits sourds, puis un rugissement." },
      { t: 0, label: "A", note: "Un rugissement et une flamme dans le ciel." }
    ]

    const json = toSightingJson(sighting)
    expect(json.milestones).toHaveLength(2)
    expect(fromSightingJson(json).milestones.map(milestone => milestone.label)).toEqual(["A", "E"])

    // A recording that bookmarks nothing writes no field at all, rather than an empty array every
    // reader would then have to know means the same thing.
    expect(toSightingJson(Sighting.create({ year: 1964 })).milestones).toBeUndefined()
    expect(fromSightingJson({ version: 4, timeline: { keyframes: [] } }).milestones).toEqual([])
  })

  it("round-trips the account's sources as RR0 states them, and writes none when there are none", () => {
    const sighting = Sighting.create({ year: 2026 })
    expect(toSightingJson(sighting).sources).toBeUndefined()
    const post = { title: "I just saw a glowing orb", authors: ["@MiddleOfMayhem"], url: "https://x.com/MiddleOfMayhem/status/2104770278081360031", publication: { publisher: "X", time: "2026-09-29" } }
    sighting.sources = [post]

    expect(fromSightingJson(toSightingJson(sighting)).sources).toEqual([post])
  })

  it("round-trips the shutter as one setting for the whole observation", () => {
    const sighting = Sighting.create({ year: 1975 })
    sighting.instrumentId = "slr-35mm-50"
    sighting.exposureSeconds = 600

    const json = toSightingJson(sighting)
    expect(json.exposureSeconds).toBe(600)
    expect(fromSightingJson(json).exposureSeconds).toBe(600)
    expect(fromSightingJson(json).exposure).toBe(600)
  })

  it("falls back to the device's own shutter, and says nothing of its own about it", () => {
    const sighting = Sighting.create({ year: 1975 })
    sighting.instrumentId = "instamatic-126"

    const restored = fromSightingJson(toSightingJson(sighting))
    expect(restored.exposureSeconds).toBeUndefined()
    expect(restored.exposure).toBe(1 / 90)
  })

  it("reads a shutter an older recording wrote onto its poses, back when it could vary along the timeline", () => {
    const restored = fromSightingJson({
      version: 4,
      timeline: { keyframes: [] },
      instrument: "slr-35mm-50",
      observerTrack: {
        keyframes: [
          { t: 0, pose: { elevationM: 0, pitchDeg: 0, fovDeg: 27 } },
          { t: 5000, pose: { elevationM: 0, pitchDeg: 0, fovDeg: 27, exposureSeconds: 4 } as never }
        ]
      }
    })

    expect(restored.exposureSeconds).toBe(4)
  })

  it("round-trips decor", () => {
    const sighting = Sighting.create()
    sighting.decor = [
      { id: "decor-1", kind: "tree", eastM: 8, northM: -12 },
      { id: "decor-2", kind: "vehicle", eastM: -3, northM: -6, headingDeg: 45, lit: true }
    ]

    const restored = fromSightingJson(toSightingJson(sighting))

    expect(restored.decor).toEqual(sighting.decor)
  })

  it("writes the angle a shape subtends, not the meters someone guessed for it", () => {
    const sighting = Sighting.create({ year: 1948 }, [{ lat: 32.3792, lng: -86.3077 }])
    sighting.timeline.addKeyframe(0, [
      { sourceId: "ufo-1", shape: createOval({ x: 300, y: 170, width: 51.2, height: 6.8 }) }
    ])

    const json = toSightingJson(sighting)
    const written = json.timeline.keyframes[0].shapes[0].shape

    // Through the naked eye every recording defaults to, 360 px IS 60 degrees: exactly 6 px per
    // degree, wherever on the canvas it falls. So 51.2 px is 8.53 degrees across, 6.8 px is 1.13
    // tall. (A camera would read the same box as 9.39 by 1.25 — see ImageProjection.)
    expect(written.angular?.widthDeg).toBeCloseTo(8.5333, 3)
    expect(written.angular?.heightDeg).toBeCloseTo(1.1333, 3)
    // And nothing anywhere claims a real size or a real distance.
    expect(JSON.stringify(json)).not.toContain("sizeM")
    expect(JSON.stringify(json)).not.toContain("distanceM")
  })

  it("re-derives the drawing from the stated angle, about the shape's own centre", () => {
    const restored = fromSightingJson({
      version: 4,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              {
                sourceId: "ufo-1",
                shape: {
                  ...createOval({ x: 300, y: 170, width: 10, height: 10 }),
                  // Deliberately inconsistent with the box above: the angle is what a observer
                  // stated, the box is a projection of it, and the angle is what must win.
                  angular: { widthDeg: 8.5333, heightDeg: 1.1333 }
                }
              }
            ]
          }
        ]
      }
    })

    const bounds = restored.timeline.getShapeAt(0, "ufo-1")!.bounds
    expect(bounds.width).toBeCloseTo(51.2, 1)
    expect(bounds.height).toBeCloseTo(6.8, 1)
    // Position is not the angle's business: the centre stayed exactly where the file put it.
    expect(bounds.x + bounds.width / 2).toBeCloseTo(305, 6)
    expect(bounds.y + bounds.height / 2).toBeCloseTo(175, 6)
  })

  it("leaves a recording made before angles were stated exactly as it was drawn", () => {
    const restored = fromSightingJson({
      version: 4,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: createOval({ x: 10, y: 20, width: 40, height: 24 }) }] }
        ]
      }
    })

    expect(restored.timeline.getShapeAt(0, "ufo-1")?.bounds).toEqual({ x: 10, y: 20, width: 40, height: 24 })
  })

  it("defaults decor to [] for older JSON that predates it", () => {
    const restored = fromSightingJson({ version: 4, timeline: { keyframes: [] } })
    expect(restored.decor).toEqual([])
  })

  it("tolerates a sighting with no time/place", () => {
    const restored = fromSightingJson(toSightingJson(Sighting.create()))
    expect(restored.event.time).toBeUndefined()
    expect(restored.event.place).toBeUndefined()
  })

  it("round-trips observer (id+title) and the sighting's own id", () => {
    const json = {
      version: 4 as const,
      id: "1948-07-24-ChilesClarence",
      observer: { id: "chiles", title: "Clarence Chiles" },
      timeline: { keyframes: [] },
      observerTrack: { keyframes: [] },
      weatherTrack: { keyframes: [] }
    }

    const restored = fromSightingJson(json)

    expect(restored.observer).toEqual({ id: "chiles", title: "Clarence Chiles" })
    expect(restored.id).toBe("1948-07-24-ChilesClarence")
    // timeline.order/groups are new (z-order support, multi-select grouping) — empty here since
    // there are no shapes/sources at all, but always present now, unlike the hand-written input
    // above. decor is likewise new (see Decor.ts) and always present, empty here since none was
    // set, and so is soundTrack (see SoundTrack.ts) — empty meaning the recording says nothing
    // about sound, which replays as silence.
    expect(toSightingJson(restored)).toEqual({
      ...json,
      version: 4,
      timeline: { ...json.timeline, order: [], groups: [] },
      soundTrack: { keyframes: [] },
      decor: []
    })
  })

  it("neither reads nor writes back the case or the RR0 directory an older recording named", () => {
    const json = {
      version: 4 as const,
      caseId: "ChilesWhitted",
      observer: { id: "ChilesClarence", dirName: "people/c/ChilesClarence" },
      timeline: { keyframes: [] }
    } as SightingRecordingJson

    const written = toSightingJson(fromSightingJson(json))

    expect(written).not.toHaveProperty("caseId")
    expect(written.observer).toEqual({ id: "ChilesClarence" })
  })

  it("round-trips observer (lastName+firstNames)", () => {
    const json = {
      version: 4 as const,
      observer: { lastName: "Chiles", firstNames: ["Clarence"] },
      timeline: { keyframes: [] }
    }

    const restored = fromSightingJson(json)

    expect(restored.observer).toEqual({ lastName: "Chiles", firstNames: ["Clarence"] })
  })

  it("round-trips an observerTrack", () => {
    const sighting = Sighting.create({ year: 1948, month: 7, day: 24 }, [{ lat: 35.0, lng: -90.0 }])
    sighting.observerTrack.addKeyframe(0, {
      lat: 35.0,
      lng: -90.0,
      elevationM: 1500,
      headingDeg: 270,
      pitchDeg: 5,
      fovDeg: 50
    })

    const restored = fromSightingJson(toSightingJson(sighting))

    expect(restored.observerTrack.getLatestPoseAt(0)).toEqual({
      lat: 35.0,
      lng: -90.0,
      elevationM: 1500,
      headingDeg: 270,
      pitchDeg: 5,
      fovDeg: 50
    })
  })

  it("defaults to an empty observerTrack when absent from JSON", () => {
    const restored = fromSightingJson({ version: 4, timeline: { keyframes: [] } })
    expect(restored.observerTrack.allKeyframes).toEqual([])
  })

  it("round-trips a weatherTrack", () => {
    const sighting = Sighting.create({ year: 1948, month: 7, day: 24 })
    sighting.weatherTrack.addKeyframe(0, {
      cloudCover: 0.2,
      cloudDarkness: 0.1,
      precipitationType: "none",
      precipitationIntensity: 0,
      windDirectionDeg: 90,
      windSpeed: 2,
      storm: false
    })
    sighting.weatherTrack.addKeyframe(5000, {
      cloudCover: 1,
      cloudDarkness: 0.9,
      precipitationType: "rain",
      precipitationIntensity: 0.8,
      windDirectionDeg: 270,
      windSpeed: 14,
      storm: true
    })

    const restored = fromSightingJson(toSightingJson(sighting))

    expect(restored.weatherTrack.getLatestWeatherAt(0)?.precipitationType).toBe("none")
    expect(restored.weatherTrack.getLatestWeatherAt(5000)?.precipitationType).toBe("rain")
    expect(restored.weatherTrack.getLatestWeatherAt(5000)?.storm).toBe(true)
  })

  it("defaults to an empty weatherTrack when absent from JSON", () => {
    const restored = fromSightingJson({ version: 4, timeline: { keyframes: [] } })
    expect(restored.weatherTrack.allKeyframes).toEqual([])
  })

  it("round-trips endTime and durationSeconds", () => {
    const restored = fromSightingJson({
      version: 4,
      time: "1948-07-24T02:45",
      endTime: "1948-07-24T02:50",
      durationSeconds: 300,
      timeline: { keyframes: [] }
    })
    expect(restored.event.endTime).toMatchObject({ year: 1948, month: 7, day: 24, hour: 2, minute: 50 })
    expect(restored.event.durationSeconds).toBe(300)
  })

  it("round-trips weather", () => {
    const json = {
      version: 4 as const,
      timeline: { keyframes: [] },
      weather: {
        cloudCover: 0.8,
        cloudDarkness: 0.9,
        precipitationType: "rain" as const,
        precipitationIntensity: 0.6,
        windDirectionDeg: 270,
        windSpeed: 12,
        storm: true
      }
    }

    const restored = fromSightingJson(json)

    expect(restored.weather).toEqual(json.weather)
    expect(toSightingJson(restored).weather).toEqual(json.weather)
  })

  it("leaves weather undefined when absent from JSON", () => {
    const restored = fromSightingJson({ version: 4, timeline: { keyframes: [] } })
    expect(restored.weather).toBeUndefined()
  })

  it("round-trips description and tags", () => {
    const json = {
      version: 4 as const,
      description: "Bright light hovering over the field for several minutes.",
      tags: ["hovering", "night"],
      timeline: { keyframes: [] }
    }

    const restored = fromSightingJson(json)

    expect(restored.event.description).toBe(json.description)
    expect(restored.event.tags).toEqual(json.tags)
    expect(toSightingJson(restored).description).toBe(json.description)
    expect(toSightingJson(restored).tags).toEqual(json.tags)
  })

  it("leaves description and tags undefined when absent from JSON", () => {
    const restored = fromSightingJson({ version: 4, timeline: { keyframes: [] } })
    expect(restored.event.description).toBeUndefined()
    expect(restored.event.tags).toBeUndefined()
  })
})

describe("account", () => {
  it("round-trips who saw it and how the account travelled", () => {
    // None of it is about the phenomenon, and a recording carried none of it until now — which
    // left half of every published evaluation method uncomputable from a file. See Account.
    const sighting = Sighting.create({ year: 1974, month: 5, day: 20 })
    sighting.account = {
      observerAgeYears: 38,
      observerOccupation: { fr: "boulanger", en: "baker" },
      source: "on-site",
      followedUp: true
    }

    expect(fromSightingJson(toSightingJson(sighting)).account).toEqual({
      observerAgeYears: 38,
      observerOccupation: { fr: "boulanger", en: "baker" },
      source: "on-site",
      followedUp: true
    })
  })

  it("writes nothing for a recording that says nothing about its observers", () => {
    // Absent means unknown, never zero: "nobody recorded how many people were there" and "one
    // person was there" are different statements, and Poher scores them 0 and 1.
    const written = toSightingJson(Sighting.create({ year: 1974 }))

    expect(written.account).toBeUndefined()
    expect("account" in written).toBe(true)
  })
})

describe("observer count", () => {
  it("counts the observers this account puts at the scene, itself included", () => {
    // Poher's heaviest credibility rubric, and the number a ACCOUNT-level evaluation reads.
    const sighting = Sighting.create({ year: 1974 })

    expect(sighting.observerCount).toBe(1)

    sighting.decor = [
      { id: "epouse", kind: "observer", eastM: 1, northM: 0 },
      { id: "enfant-1", kind: "observer", eastM: 1, northM: -1 },
      { id: "enfant-2", kind: "observer", eastM: -1, northM: -1 },
      { id: "voiture", kind: "vehicle", eastM: 0, northM: 0 }
    ]

    expect(sighting.observerCount).toBe(4)
  })

  it("is never stored, so nothing can disagree with the scene", () => {
    // Two statements of one fact are free to drift apart, and of these the placement is the better
    // one: it says where each of them stood rather than only how many there were.
    const sighting = Sighting.create({ year: 1974 })
    sighting.decor = [{ id: "epouse", kind: "observer", eastM: 1, northM: 0 }]

    expect("observerCount" in toSightingJson(sighting)).toBe(false)
    expect(JSON.stringify(toSightingJson(sighting))).not.toContain("observerCount")
  })

  it("round-trips what an investigator drew, and writes nothing when there is none", () => {
    const sighting = Sighting.create({ year: 2012 })
    expect("traces" in toSightingJson(sighting) && toSightingJson(sighting).traces !== undefined).toBe(false)
    sighting.traces = [
      { id: "trace-1", kind: "line", title: "Visée", altitude: "relative", color: "#ff0000", points: [{ lat: 49, lng: 2.3, altM: 2 }, { lat: 49.01, lng: 2.31, altM: 300 }], source: "Enquête" }
    ]
    const restored = fromSightingJson(JSON.parse(JSON.stringify(toSightingJson(sighting))))
    expect(restored.traces).toEqual(sighting.traces)
  })
})

describe("A recording written out", () => {
  it("does not change when the tracks it was written from go on being edited: the weather looked up after, a pose, a sound, a shape", () => {
    const sighting = Sighting.create({ year: 2026, month: 8, day: 14 }, [{ lat: 45, lng: 5 }])
    sighting.observerTrack.addKeyframe(0, { elevationM: 0, pitchDeg: 0, fovDeg: 60 })
    sighting.timeline.addKeyframe(0, [{ sourceId: "ufo-1", shape: createOval({ x: 10, y: 20, width: 40, height: 24 }) }])
    const written = toSightingJson(sighting)
    const before = JSON.stringify(written)
    // What an editor does a moment after showing a recording, without anybody touching it: the weather of that date and place, from a record.
    sighting.weatherTrack.addKeyframe(0, { ...sighting.weatherTrack.getInterpolatedWeatherAt(0) ?? {} } as never)
    sighting.observerTrack.addKeyframe(1000, { elevationM: 0, pitchDeg: 10, fovDeg: 60 })
    sighting.soundTrack.addKeyframe(0, { kind: "none", volume: 0, pitchHz: 0 } as never)
    sighting.timeline.addKeyframe(1000, [{ sourceId: "ufo-1", shape: createOval({ x: 30, y: 20, width: 40, height: 24 }) }])
    expect(JSON.stringify(written)).toBe(before)
  })
})
