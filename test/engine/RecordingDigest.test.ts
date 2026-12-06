import { describe, expect, it } from "vitest"
import { RecordingDigest } from "../../src/engine/narrative/RecordingDigest.js"
import { DraftRecording } from "../../src/engine/narrative/DraftRecording.js"
import { fromSightingJson, toSightingJson } from "../../src/engine/persistence/sightingJson.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"

const recording = (): SightingRecordingJson => ({
  version: 5,
  time: "1964-04-24T17:45",
  id: "socorro",
  observer: { id: "zamora", title: "Lonnie Zamora" },
  timeline: {
    keyframes: [
      {
        t: 0,
        shapes: [
          {
            sourceId: "ufo-1",
            shape: {
              kind: "oval",
              bounds: { x: 319.5, y: 179.8, width: 1, height: 0.5 },
              color: "#e8e6df",
              angle: 0,
              transparency: 1,
              haloScale: 0,
              selected: false,
              title: "Objet",
              angular: { widthDeg: 0.1603, heightDeg: 0.0827 },
              aim: { azimuthDeg: 200, altitudeDeg: -5.0083 }
            }
          }
        ]
      }
    ]
  }
})

describe("RecordingDigest", () => {
  it("keeps the account whole", () => {
    const digest = RecordingDigest.of(recording())

    expect(digest?.time).toBe("1964-04-24T17:45")
    expect(digest?.id).toBe("socorro")
    expect(digest?.observer).toEqual({ id: "zamora", title: "Lonnie Zamora" })
  })

  it("reduces a shape to what was perceived, dropping how it is painted", () => {
    const shape = RecordingDigest.of(recording())?.timeline?.keyframes[0].shapes[0]

    expect(shape).toEqual({
      sourceId: "ufo-1",
      kind: "oval",
      title: "Objet",
      angular: { widthDeg: 0.1603, heightDeg: 0.0827 },
      aim: { azimuthDeg: 200, altitudeDeg: -5.0083 }
    })
    // The pixels, the colour, the transparency and the halo are not account: they are derived on
    // load from the two fields above (see SightingShapes), and sending them every round would pay
    // for the timeline again on every correction.
    expect(shape).not.toHaveProperty("bounds")
    expect(shape).not.toHaveProperty("color")
    expect(shape).not.toHaveProperty("transparency")
  })

  it("says nothing about an empty editor", () => {
    // An empty recording is not a statement, and offering its emptiness would invite it to be read
    // as one.
    expect(RecordingDigest.of({ version: 5, timeline: { keyframes: [] } })).toBeUndefined()
  })

  it("omits an angle or a direction a shape never stated", () => {
    const bare: SightingRecordingJson = {
      version: 5,
      timeline: {
        keyframes: [{
          t: 0,
          shapes: [{
            sourceId: "ufo-1",
            shape: {
              kind: "oval",
              bounds: { x: 0, y: 0, width: 10, height: 10 },
              color: "#fff",
              angle: 0,
              transparency: 0,
              haloScale: 0,
              selected: false
            }
          }]
        }]
      }
    }

    expect(RecordingDigest.of(bare)?.timeline?.keyframes[0].shapes[0]).toEqual({ sourceId: "ufo-1", kind: "oval" })
  })

  it("stays a fraction of the recording it describes", () => {
    const full = JSON.stringify(recording()).length
    const digest = JSON.stringify(RecordingDigest.of(recording())).length

    expect(digest).toBeLessThan(full)
  })
})

describe("DraftRecording", () => {
  it("makes a draft that states only an angle and a direction loadable", () => {
    // A draft is asked for the perception and nothing else, but the steps that turn a perception
    // into a drawing (SightingShapes.toBounds/toPosition) read a box before replacing it — so one
    // that asserts nothing has to be there for them to read.
    const draft = {
      version: 5 as const,
      time: "1964",
      timeline: {
        keyframes: [{
          t: 0,
          shapes: [{
            sourceId: "ufo-1",
            shape: { kind: "oval", title: "Un ovale blanc", angular: { widthDeg: 2, heightDeg: 1 } }
          }]
        }]
      }
    } as unknown as Partial<SightingRecordingJson>

    const loadable = DraftRecording.loadable(draft) as SightingRecordingJson
    const restored = fromSightingJson(loadable)
    const shape = restored.timeline.getShapeAt(0, "ufo-1")

    expect(shape?.title).toBe("Un ovale blanc")
    // The stated angle survives the round trip, and the neutral box it was given did not.
    expect(toSightingJson(restored).timeline.keyframes[0].shapes[0].shape.angular?.widthDeg).toBeCloseTo(2, 3)
    expect(shape?.bounds.width).toBeGreaterThan(1)
  })

  it("gives a polygon an outline when the draft named the kind without one", () => {
    const restored = fromSightingJson(DraftRecording.loadable({
      version: 5,
      timeline: {
        keyframes: [{
          t: 0,
          shapes: [{ sourceId: "ufo-1", shape: { kind: "polygon", angular: { widthDeg: 1, heightDeg: 1 } } }]
        }]
      }
    } as unknown as Partial<SightingRecordingJson>) as SightingRecordingJson)
    const shape = restored.timeline.getShapeAt(0, "ufo-1")

    expect(shape?.kind).toBe("polygon")
    expect(shape?.kind === "polygon" && shape.points).toHaveLength(4)
  })

  it("keeps what a later keyframe leaves unsaid: the size, the colour and the paint of the first", () => {
    const restored = fromSightingJson(DraftRecording.loadable({
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", color: "#e6e6e6", haloScale: 1, angular: { widthDeg: 0.22, heightDeg: 0.056 }, aim: { azimuthDeg: 320, altitudeDeg: 20 } } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { aim: { azimuthDeg: 352 } } }] }
        ]
      }
    } as unknown as Partial<SightingRecordingJson>) as SightingRecordingJson)
    const later = toSightingJson(restored).timeline.keyframes[1].shapes[0].shape

    expect(later).toMatchObject({ color: "#e6e6e6", haloScale: 1, aim: { azimuthDeg: 352, altitudeDeg: 20 } })
    expect(later.angular?.widthDeg).toBeCloseTo(0.22, 3)
  })

  it("leaves a draft with no timeline and no decor exactly as it is", () => {
    expect(DraftRecording.loadable({ id: "valensole" })).toEqual({ id: "valensole" })
  })

  it("leaves a vehicle the observer is inside at their own position", () => {
    // 0,0 looks like a mistake and is not: DecorSystem.occupantView seats the camera within an
    // object that carries observerSide, so a car there is a car AROUND the observer. Nudging it clear
    // would move the vehicle out from under its own driver.
    const inside = DraftRecording.loadable({
      decor: [{ id: "car", kind: "vehicle", eastM: 0, northM: 0, observerSide: "front-left" }]
    })

    expect(inside.decor?.[0]).toMatchObject({ eastM: 0, northM: 0, observerSide: "front-left" })
  })

  it("glazes a drafted vehicle, so a observer seated in it can see out", () => {
    // A side absent from `windows` has no opening there at all, so a vehicle drafted without the
    // field is a sealed box — and the first real draft rendered exactly that: grey where the sky
    // should have been. The editor's own Add never had the problem because it spreads
    // defaultWindows in.
    const drafted = DraftRecording.loadable({
      decor: [{ id: "car", kind: "vehicle", eastM: 0, northM: 0, observerSide: "front-left" }]
    })

    expect(Object.keys(drafted.decor?.[0].windows ?? {}).length).toBeGreaterThan(0)
  })

  it("leaves windows a draft did state alone", () => {
    const drafted = DraftRecording.loadable({
      decor: [{ id: "car", kind: "vehicle", eastM: 0, northM: 0, windows: { left: 0 } }]
    })

    expect(drafted.decor?.[0].windows).toEqual({ left: 0 })
  })

  it("gives a decor object the id and kind nothing can be drawn without", () => {
    const drafted = DraftRecording.loadable({
      decor: [{ title: "La voiture" } as unknown as NonNullable<Partial<SightingRecordingJson>["decor"]>[number]]
    })

    expect(drafted.decor?.[0]).toMatchObject({ id: "decor-1", kind: "vehicle", eastM: 0, northM: 0 })
  })
})
