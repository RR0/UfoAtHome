import { describe, expect, it } from "vitest"
import { DecorMasks } from "../../../src/engine/interpretation/DecorMasks.js"
import { BodyConfrontation } from "../../../src/engine/interpretation/BodyConfrontation.js"
import type { BodyState } from "../../../src/engine/interpretation/BodyPlacement.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"
import { Timeline } from "../../../src/engine/model/Timeline.js"
import { createOval } from "../../../src/engine/shape/Shape.js"

const flat = { heightAt: () => 0 }
const eye = { eastM: 0, northM: 0, upM: 1.6 }
/** A church 100 m north, 20 m wide and 10 m deep, 30 m tall: its near wall 95 m off. */
const church: DecorObject = { id: "church", kind: "building", eastM: 0, northM: 100, sizeM: { widthM: 20, lengthM: 10, heightM: 30 }, occludesSourceIds: ["ufo"] }

const sphereAt = (northM: number, upM: number): BodyState => ({
  id: "craft",
  model: { id: "sphere" },
  explains: ["ufo"],
  eastM: 0,
  northM,
  upM,
  sizeM: { widthM: 2, lengthM: 2, heightM: 2 },
  attitude: { headingDeg: 0, pitchDeg: 0, rollDeg: 0 },
  appearance: { color: "#fff", albedo: 0.5, finish: "matt", luminanceCdM2: 0, transparency: 0, haloScale: 1 },
  throwsFlame: false
})

describe("DecorMasks", () => {
  it("finds the near wall of what was declared to hide a phenomenon, along the direction the witness gave", () => {
    const masks = new DecorMasks([church], flat)
    const mask = masks.behindAt(0, "ufo", eye, { azimuthDeg: 0, altitudeDeg: 5 })
    expect(mask?.decorId).toBe("church")
    expect(mask!.distanceM).toBeCloseTo(95 / Math.cos(5 * Math.PI / 180), 6)
    // Over its roof, beside it, or for a phenomenon it was not declared to hide: it says nothing.
    expect(masks.behindAt(0, "ufo", eye, { azimuthDeg: 0, altitudeDeg: 30 })).toBeUndefined()
    expect(masks.behindAt(0, "ufo", eye, { azimuthDeg: 40, altitudeDeg: 5 })).toBeUndefined()
    expect(masks.behindAt(0, "other", eye, { azimuthDeg: 0, altitudeDeg: 5 })).toBeUndefined()
  })

  it("turns an object by its heading: a long hall seen end on, then broadside", () => {
    const hall: DecorObject = { id: "hall", kind: "building", eastM: 0, northM: 100, sizeM: { widthM: 4, lengthM: 60, heightM: 10 }, occludesSourceIds: ["ufo"] }
    const aside = { azimuthDeg: 10, altitudeDeg: 2 }
    // End on, 4 m wide, 100 m off: ten degrees to the side misses it.
    expect(new DecorMasks([hall], flat).behindAt(0, "ufo", eye, aside)).toBeUndefined()
    // Turned across, 60 m wide: the same direction goes into it.
    expect(new DecorMasks([{ ...hall, headingDeg: 90 }], flat).behindAt(0, "ufo", eye, aside)?.decorId).toBe("hall")
  })

  it("says nothing of an object whose size nobody knows, nor of a witness inside the one that hides it from others", () => {
    const unsized: DecorObject = { ...church, sizeM: undefined }
    expect(new DecorMasks([unsized], flat).behindAt(0, "ufo", eye, { azimuthDeg: 0, altitudeDeg: 5 })).toBeUndefined()
    expect(new DecorMasks([unsized], flat, () => ({ widthM: 20, lengthM: 10, heightM: 30 })).behindAt(0, "ufo", eye, { azimuthDeg: 0, altitudeDeg: 5 })).toBeDefined()
    expect(new DecorMasks([church], flat).behindAt(0, "ufo", { eastM: 0, northM: 100, upM: 1.6 }, { azimuthDeg: 0, altitudeDeg: 5 })).toBeUndefined()
  })
})

describe("BodyConfrontation with what hid the phenomenon", () => {
  const timeline = new Timeline()
  const aim = { azimuthDeg: 0, altitudeDeg: 5 }
  timeline.addKeyframe(0, [{ sourceId: "ufo", shape: { ...createOval({ x: 0, y: 0, width: 10, height: 10 }), aim } }])
  const confrontation = new BodyConfrontation(timeline, undefined, undefined, undefined, new DecorMasks([church], flat))
  const along = (distanceM: number) => sphereAt(distanceM * Math.cos(aim.altitudeDeg * Math.PI / 180), 1.6 + distanceM * Math.sin(aim.altitudeDeg * Math.PI / 180))

  it("contradicts a body nearer than what the account says hid it: it would have been seen in front of the church", () => {
    const [reading] = confrontation.at(0, [along(40)], eye)
    expect(reading.disagreements).toContain("masked")
    expect(reading.masked).toMatchObject({ decorId: "church" })
    expect(reading.masked!.bodyDistanceM).toBeCloseTo(40, 6)
  })

  it("lets a body beyond it be, whatever else it gets wrong", () => {
    const [reading] = confrontation.at(0, [along(400)], eye)
    expect(reading.disagreements).not.toContain("masked")
    expect(reading.masked!.distanceM).toBeGreaterThan(95)
  })
})
