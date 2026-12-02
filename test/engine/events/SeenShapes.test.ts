import { describe, expect, it } from "vitest"
import minimal from "../../../public/demo-data/example-minimal.json"
import silly from "../../../public/demo-data/observer-silly-le-long.json"
import { RecordingEvents } from "../../../src/engine/events/RecordingEvents.js"
import { fromSightingJson, toSightingJson, type SightingRecordingJson } from "../../../src/engine/persistence/sightingJson.js"

const read = (events: unknown[], more: object = {}) =>
  fromSightingJson({ ...structuredClone(minimal), ...more, events } as unknown as SightingRecordingJson)
const transparencies = (sighting: ReturnType<typeof read>, times: number[]) => times.map(t => sighting.timeline.getSeenShapeAt(t, "ufo-1")!.transparency)

describe("SeenShapes", () => {
  it("hides a drawn shape at once when it vanishes, shows it again when it appears, its keyframes left as they are", () => {
    const sighting = read([{ eventType: "vanish", who: "ufo-1", t: 1000 }, { eventType: "appear", who: "ufo-1", t: 3000 }])
    expect(transparencies(sighting, [0, 999, 1000, 2999, 3000, 12000])).toEqual([0, 0, 1, 1, 0, 0])
    // Where it is while hidden is where it goes: it reappears along its way.
    expect(sighting.timeline.getSeenShapeAt(3000, "ufo-1")!.bounds).toEqual(sighting.timeline.getInterpolatedShapeAt(3000, "ufo-1")!.bounds)
    expect(sighting.timeline.getInterpolatedShapeAt(2000, "ufo-1")!.transparency).toBe(0)
    const written = toSightingJson(sighting)
    expect(written.events).toHaveLength(2)
    expect(written.timeline.keyframes.flatMap(keyframe => keyframe.shapes.map(state => state.shape.transparency))).not.toContain(1)
  })

  it("is not there before an appearance that comes first, and fades up to an end it states", () => {
    const sighting = read([{ eventType: "appear", who: "ufo-1", t: 2000 }, { eventType: "vanish", who: "ufo-1", t: 4000, until: 6000 }])
    const [before, after, middle, gone] = transparencies(sighting, [1000, 2000, 5000, 6000])
    expect([before, after, gone]).toEqual([1, 0, 1])
    expect(middle).toBeCloseTo(0.5, 9)
  })

  it("takes over a fade where it had got to", () => {
    const sighting = read([{ eventType: "vanish", who: "ufo-1", t: 0, until: 2000 }, { eventType: "appear", who: "ufo-1", t: 1000, until: 2000 }])
    expect(transparencies(sighting, [1000, 1500])[0]).toBeCloseTo(0.5, 9)
    expect(transparencies(sighting, [1500, 2000])[0]).toBeCloseTo(0.25, 9)
    expect(transparencies(sighting, [2000])).toEqual([0])
  })

  it("blinks a drawn shape until the event's end", () => {
    const sighting = read([{ eventType: "blink", who: "ufo-1", t: 1000, until: 3000, params: { onS: 0.5, offS: 0.5, off: { transparency: 1 } } }])
    expect(transparencies(sighting, [999, 1000, 1499, 1500, 2000, 2500, 3000, 3600])).toEqual([0, 0, 0, 1, 0, 1, 0, 0])
  })

  it("applies what is said of a group to its members, and nothing that is said of another shape", () => {
    const [first, last] = structuredClone(minimal).timeline.keyframes
    for (const keyframe of [first, last]) keyframe.shapes.push({ ...structuredClone(keyframe.shapes[0]), sourceId: "ufo-2" })
    const timeline = { keyframes: [first, last], groups: [{ id: "both", members: ["ufo-1", "ufo-2"] }] }
    expect(transparencies(read([{ eventType: "vanish", who: "both", t: 1000 }], { timeline }), [2000])).toEqual([1])
    expect(transparencies(read([{ eventType: "vanish", who: "ufo-2", t: 1000 }], { timeline }), [2000])).toEqual([0])
  })

  it("never clears the witness's own poses from the phenomenon's side", () => {
    const sighting = read([{ eventType: "vanish", who: "ufo-1", t: 1000 }])
    const before = JSON.stringify(sighting.observerTrack.toJSON())
    RecordingEvents.reset(sighting, "phenomenon")
    expect(JSON.stringify(sighting.observerTrack.toJSON())).toBe(before)
    expect(sighting.timeline.allKeyframes).toHaveLength(2)
  })

  it("draws a phenomenon its events draw appearing again, and fading, and leaves it to them alone", () => {
    const json = structuredClone(silly) as unknown as SightingRecordingJson
    const vanish = json.events!.find(event => event.eventType === "vanish")!
    const [gone, back] = [vanish.t - 20000, vanish.t - 15000]
    json.events!.push({ eventType: "vanish", who: vanish.who, t: gone, until: gone + 2000 }, { eventType: "appear", who: vanish.who, t: back })
    const told = fromSightingJson(json)
    const plain = fromSightingJson(structuredClone(silly) as unknown as SightingRecordingJson)
    const at = (sighting: typeof told, t: number) => sighting.timeline.sourceIds.map(id => sighting.timeline.getSeenShapeAt(t, id)!.transparency)
    expect(Math.min(...at(plain, gone + 3000))).toBeLessThan(1)
    at(told, gone + 1000).forEach((transparency, k) => expect(transparency).toBeCloseTo(1 - (1 - at(plain, gone + 1000)[k]) / 2, 2))
    expect(at(told, gone + 3000).every(transparency => transparency === 1)).toBe(true)
    expect(at(told, back - 1).every(transparency => transparency === 1)).toBe(true)
    expect(at(told, back)).toEqual(at(plain, back))
    expect(at(told, vanish.t + 10).every(transparency => transparency === 1)).toBe(true)
    expect(toSightingJson(told).timeline!.keyframes).toEqual([])
  })
})
