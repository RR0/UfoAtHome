import { describe, expect, it } from "vitest"
import { ASSESSMENT_SOURCES } from "../../src/modules/assessors/assessmentSources.js"
import { fromSightingJson } from "../../src/engine/persistence/sightingJson.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"

const hynek = ASSESSMENT_SOURCES.find(source => source.id === "hynek")!

const classify = (json: Partial<SightingRecordingJson>): Promise<string | undefined> =>
  hynek.create()
    .assess(fromSightingJson({ version: 5, timeline: { keyframes: [] }, ...json } as SightingRecordingJson))
    .then(assessment => assessment.verdict)

/** Landévennec: 20 May 1974, 19:00 legal time in Brittany, which is UTC+1 that year. The Sun is
 * still well up — it sets there around 21:40 local in late May. */
const evening = {
  time: "1974-05-20T19:00",
  utcOffsetHours: 1,
  place: { locations: [{ lat: 48.288, lng: -4.29 }] }
}

/** Socorro: 24 April 1964, 17:45 in New Mexico, on UTC-7 two days before that year's switch. */
const afternoon = {
  time: "1964-04-24T17:45",
  utcOffsetHours: -7,
  place: { locations: [{ lat: 34.06, lng: -106.9 }] }
}

const night = { ...evening, time: evening.time.replace("T19:", "T01:") }

describe("HynekAssessor", () => {
  it("works out daylight from the real Sun, not from the hour on the clock", async () => {
    // The same astronomy the sky is drawn from, so the class agrees with the render — and it is
    // right about a 19:00 that is broad daylight in May and pitch dark in December.
    expect(await classify(evening)).toBe("dd")
    expect(await classify(afternoon)).toBe("dd")
    expect(await classify(night)).toBe("nl")
    expect(await classify({ ...evening, time: evening.time.replace("-05-", "-12-") })).toBe("nl")
  })

  it("declines to choose when the recording says neither when nor where", async () => {
    // Its last two classes differ by daylight alone, so with nothing to work that out from there is
    // nothing to choose between, and saying so is the answer.
    expect(await classify({})).toBeUndefined()
    expect(await classify({ time: evening.time })).toBeUndefined()
    expect(await classify({ place: evening.place })).toBeUndefined()
  })

  it("reports as unsupported what no recording could say, not as merely unanswered", async () => {
    // Not a shortcoming of the assessor: no instrument in the registry is a radar. An author cannot fill that in, so
    // saying "unanswered" would send them to do the impossible.
    const assessment = await hynek.create()
      .assess(fromSightingJson({ version: 5, timeline: { keyframes: [] }, ...evening } as SightingRecordingJson))
    const of = (id: string) => assessment.criteria.find(criterion => criterion.id === id)!

    expect(of("radar").unsupported).toBe(true)
    expect(of("radar").basis).toBeUndefined()
    // All answerable, and all unanswered here: this recording states no trace and no being, and its
    // observer never moved, so nothing establishes a distance.
    expect(of("traces").unsupported).toBeUndefined()
    expect(of("traces").basis).toBeUndefined()
    expect(of("entities").unsupported).toBeUndefined()
    expect(of("entities").basis).toBeUndefined()
    expect(of("proximity").unsupported).toBeUndefined()
    expect(of("proximity").basis).toBeUndefined()
    expect(of("daylight").unsupported).toBeUndefined()
  })

  it("reaches CE3 from beings placed in the scene, over anything the daylight says", async () => {
    // Valensole's two figures beside the craft. The account's own statement that there were any is
    // exactly what this tier turns on, and it outranks the distant classes.
    const withBeings = {
      ...evening,
      decor: [
        { id: "etre-1", kind: "entity" as const, eastM: 5, northM: 12, sizeM: { heightM: 1 } },
        { id: "etre-2", kind: "entity" as const, eastM: 7, northM: 12, sizeM: { heightM: 1 } }
      ]
    }

    expect(await classify(withBeings)).toBe("ce3")

    const assessment = await hynek.create()
      .assess(fromSightingJson({ version: 5, timeline: { keyframes: [] }, ...withBeings } as SightingRecordingJson))
    expect(assessment.criteria.find(criterion => criterion.id === "entities")!.paths)
      .toEqual(["decor.0", "decor.1"])
  })

  const body = (more: object) => ({ id: "b", model: { id: "some-model" }, track: [{ t: 0, eastM: 0, northM: 300, onGround: true }], ...more })

  it("reaches CE3 from the beings of the witness's own reading", async () => {
    expect(await classify({ ...evening, witnessReading: { bodies: [body({ being: true })] } } as never)).toBe("ce3")
    // The standing silhouette is only ever a being's; any other model has to say so.
    expect(await classify({ ...evening, witnessReading: { bodies: [body({ model: { id: "figure" } })] } } as never)).toBe("ce3")
    expect(await classify({ ...evening, witnessReading: { bodies: [body({})] } } as never)).toBe("dd")
  })

  it("does not count the people a hypothesis puts in the place of what was seen", async () => {
    expect(await classify({ ...evening, interpretation: { bodies: [body({ being: true })] } } as never)).toBe("dd")
  })

  it("reaches CE2 from a trace reported, under beings and over proximity", async () => {
    const account = { physicalTraces: [{ value: { id: "t", kind: "imprint" }, basis: "established" }] } as never
    expect(await classify({ ...evening, account })).toBe("ce2")
    expect(await classify({ ...evening, account, witnessReading: { bodies: [body({ being: true })] } } as never)).toBe("ce3")
    const assessment = await hynek.create()
      .assess(fromSightingJson({ version: 5, timeline: { keyframes: [] }, ...evening, account } as SightingRecordingJson))
    expect(assessment.criteria.find(criterion => criterion.id === "traces"))
      .toMatchObject({ basis: "established", paths: ["account.physicalTraces.0"] })
  })

  it("does not take a companion for a being: same silhouette, opposite claim", async () => {
    const withCompanion = {
      ...evening,
      decor: [{ id: "epouse", kind: "observer" as const, eastM: 1, northM: 0 }]
    }

    expect(await classify(withCompanion)).toBe("dd")
  })

  it("never concludes from a tag, however plainly the tag says it", async () => {
    // A tag is a non-authoritative note that helps somebody search, never an assertion the file
    // makes. Valensole carries "RR3", "trace" and "paralysis" and still classifies by its data
    // alone — which for now means by daylight.
    expect(await classify({ ...evening, tags: ["RR3", "trace", "paralysis", "radar"] })).toBe("dd")
    expect(await classify({ ...night, tags: ["occupants", "close encounter"] })).toBe("nl")
  })

  it("says which of its grounds it worked out", async () => {
    const assessment = await hynek.create()
      .assess(fromSightingJson({ version: 5, timeline: { keyframes: [] }, ...evening } as SightingRecordingJson))
    const daylight = assessment.criteria.find(criterion => criterion.id === "daylight")!

    expect(daylight.basis).toBe("derived")
    expect(daylight.paths).toEqual(["time", "place"])
  })

  it("reaches no score, because it classifies rather than measures", async () => {
    const assessment = await hynek.create()
      .assess(fromSightingJson({ version: 5, timeline: { keyframes: [] }, ...evening } as SightingRecordingJson))

    expect(assessment.score).toBeUndefined()
    expect(assessment.verdict).toBe("dd")
  })

  it("reaches CE1 from a distance nobody stored, worked out from the observer's own walk", async () => {
    // Valensole's approach: 83.5 m walked while the craft grows from 2.22° to 30.09°, which puts it
    // at 90 m and then 6.5 m. Under Hynek's 150 m line, so a close encounter — from angles and a
    // track, with no metre asserted anywhere in the file. See ShapeDistance.
    const walk = {
      time: "1965-07-01T05:45",
      utcOffsetHours: 1,
      place: { locations: [{ lat: 43.845508, lng: 5.9632 }] },
      timeline: {
        keyframes: [
          { t: 0, shapes: [shape(2.2234)] },
          { t: 55000, shapes: [shape(30.0897)] }
        ]
      },
      observerTrack: {
        keyframes: [
          { t: 0, pose: pose(43.845508) },
          { t: 55000, pose: pose(43.844758) }
        ]
      }
    }

    expect(await classify(walk)).toBe("ce1")

    const assessment = await hynek.create()
      .assess(fromSightingJson({ version: 5, ...walk } as unknown as SightingRecordingJson))
    const proximity = assessment.criteria.find(criterion => criterion.id === "proximity")!
    expect(proximity.basis).toBe("derived")
    expect(proximity.unsupported).toBeUndefined()
  })

  it("still puts beings above proximity, since CE3 outranks CE1", async () => {
    const walk = {
      time: "1965-07-01T05:45",
      utcOffsetHours: 1,
      place: { locations: [{ lat: 43.845508, lng: 5.9632 }] },
      decor: [{ id: "etre-1", kind: "entity" as const, eastM: 2, northM: -6, sizeM: { heightM: 1 } }],
      timeline: {
        keyframes: [
          { t: 0, shapes: [shape(2.2234)] },
          { t: 55000, shapes: [shape(30.0897)] }
        ]
      },
      observerTrack: {
        keyframes: [
          { t: 0, pose: pose(43.845508) },
          { t: 55000, pose: pose(43.844758) }
        ]
      }
    }

    expect(await classify(walk)).toBe("ce3")
  })
})

const shape = (widthDeg: number) => ({
  sourceId: "ufo-1",
  shape: {
    kind: "oval" as const,
    bounds: { x: 0, y: 0, width: 1, height: 1 },
    color: "#c9c6bd",
    angle: 0,
    transparency: 0,
    haloScale: 0,
    selected: false,
    angular: { widthDeg, heightDeg: widthDeg / 2 }
  }
})

const pose = (lat: number) => ({
  lat, lng: 5.9632, elevationM: 600, headingDeg: 180, pitchDeg: 0, fovDeg: 60
})
