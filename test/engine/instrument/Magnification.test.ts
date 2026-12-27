import { describe, expect, it } from "vitest"
import { Magnification } from "../../../src/engine/instrument/Magnification.js"
import { fromSightingJson, toSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import { SightingShapes } from "../../../src/engine/persistence/SightingShapes.js"
import { ApparentSize } from "../../../src/engine/shape/ApparentSize.js"
import { ImageProjection } from "../../../src/engine/instrument/ImageProjection.js"
import { resolveRecordedPoseAt, statedPoseAt, unmagnifiedPoseAt } from "../../../src/engine/model/Sighting.js"
import type { Sighting } from "../../../src/engine/model/Sighting.js"

/**
 * A reader inspecting the scene magnifies it (issue 2): the field narrows, every shape stays on its stated direction and keeps its stated
 * angle, and the account itself is untouched.
 */
class MagnifiedSighting {
  static readonly OFF_CENTRE_PX = { x: 40, y: -24 }

  /** An eye's account, a shape off the centre, stating its angle unless `angular` is false. */
  static eye(angular = true): Sighting {
    const width = 16
    const height = 10
    return fromSightingJson({
      version: 5,
      time: "1965-07-01T05:45",
      place: { locations: [{ lat: 45, lng: 5 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 45, lng: 5, elevationM: 1.6, headingDeg: 90, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: {
        keyframes: [{
          t: 0,
          shapes: [{
            sourceId: "ufo-1",
            shape: {
              kind: "oval",
              bounds: {
                x: ApparentSize.CANVAS_WIDTH_PX / 2 + this.OFF_CENTRE_PX.x - width / 2,
                y: ApparentSize.CANVAS_HEIGHT_PX / 2 + this.OFF_CENTRE_PX.y - height / 2,
                width,
                height
              },
              color: "#39ff14", angle: 0, transparency: 0, haloScale: 1, selected: false, title: "Forme 1",
              ...(angular ? { angular: { widthDeg: 1.5, heightDeg: 0.9375 } } : {})
            }
          }]
        }],
        order: ["ufo-1"],
        groups: []
      }
    } as never)
  }

  /** The shape's centre off the picture's centre, pixels. */
  static offsetPx(sighting: Sighting): { x: number, y: number } {
    const { bounds } = sighting.timeline.allKeyframes[0].shapes[0].shape
    return { x: bounds.x + bounds.width / 2 - ApparentSize.CANVAS_WIDTH_PX / 2, y: bounds.y + bounds.height / 2 - ApparentSize.CANVAS_HEIGHT_PX / 2 }
  }

  /** The angle off the picture's centre the shape's centre stands at, through the field it is drawn at now. */
  static offAxisDeg(sighting: Sighting): number {
    const { x, y } = this.offsetPx(sighting)
    const projection = ImageProjection.of(sighting.instrumentAt(0), ApparentSize.CANVAS_HEIGHT_PX, SightingShapes.fovOf(sighting, 0))
    return projection.radiusPxToAngleDeg(Math.hypot(x, y))
  }

  static magnify(sighting: Sighting, factor: number): void {
    const fieldBefore = new Map([[0, SightingShapes.fovOf(sighting, 0)]])
    sighting.magnification = factor
    SightingShapes.refield(sighting, fieldBefore)
  }
}

describe("a magnified picture", () => {
  it("divides an eye's field, and a pinhole's tangent", () => {
    expect(Magnification.fieldDeg(60, 3, "equidistant")).toBeCloseTo(20, 9)
    expect(Magnification.fieldDeg(60, 3, "rectilinear")).toBeCloseTo(2 * Math.atan(Math.tan(Math.PI / 6) / 3) * 180 / Math.PI, 9)
    expect(Magnification.fieldDeg(60, 1, "rectilinear")).toBe(60)
    for (const projection of ["equidistant", "rectilinear", "cylindrical"] as const) {
      expect(Magnification.factorFor(60, Magnification.fieldDeg(60, 7, projection), projection)).toBeCloseTo(7, 9)
    }
  })

  it("is drawn at the narrower field, and says the account's own field as it was", () => {
    const sighting = MagnifiedSighting.eye()
    sighting.magnification = 4
    expect(resolveRecordedPoseAt(sighting, 0)?.fovDeg).toBeCloseTo(15, 9)
    expect(statedPoseAt(sighting, 0)?.fovDeg).toBe(60)
  })

  it("keeps a shape on its direction, at its stated angle, and writes the account as it was", () => {
    const sighting = MagnifiedSighting.eye()
    const offAxis = MagnifiedSighting.offAxisDeg(sighting)
    const before = MagnifiedSighting.offsetPx(sighting)
    const written = JSON.stringify(toSightingJson(sighting).observerTrack)
    MagnifiedSighting.magnify(sighting, 3)
    expect(MagnifiedSighting.offAxisDeg(sighting)).toBeCloseTo(offAxis, 6)
    // Evenly drawn in angle, three times the focal is three times as far off the centre; its size is its stated angle at the new field.
    const after = MagnifiedSighting.offsetPx(sighting)
    expect(after.x).toBeCloseTo(before.x * 3, 6)
    expect(after.y).toBeCloseTo(before.y * 3, 6)
    const { bounds, angular } = sighting.timeline.allKeyframes[0].shapes[0].shape
    expect(angular?.widthDeg).toBe(1.5)
    expect(bounds.width).toBeCloseTo(1.5 * ApparentSize.CANVAS_HEIGHT_PX / 20, 6)
    expect(JSON.stringify(toSightingJson(sighting).observerTrack)).toBe(written)
  })

  it("magnifies a shape that states no angle with its pixels", () => {
    const sighting = MagnifiedSighting.eye(false)
    MagnifiedSighting.magnify(sighting, 2.5)
    const { bounds } = sighting.timeline.allKeyframes[0].shapes[0].shape
    expect(bounds.width).toBeCloseTo(16 * 2.5, 9)
    expect(bounds.height).toBeCloseTo(10 * 2.5, 9)
  })

  it("is drawn at a wider field than the account's under one, a shape kept on its direction", () => {
    const sighting = MagnifiedSighting.eye()
    const offAxis = MagnifiedSighting.offAxisDeg(sighting)
    MagnifiedSighting.magnify(sighting, 0.5)
    expect(resolveRecordedPoseAt(sighting, 0)?.fovDeg).toBeCloseTo(120, 9)
    expect(unmagnifiedPoseAt(sighting, 0)?.fovDeg).toBe(60)
    expect(MagnifiedSighting.offAxisDeg(sighting)).toBeCloseTo(offAxis, 6)
  })

  it("is widened less the larger the picture is than its frame, and through a pinhole less than an eye's", () => {
    const eye = Magnification.widestFieldDeg("equidistant", 16 / 9, 1)
    expect(eye).toBeGreaterThan(110)
    expect(eye).toBeLessThan(130)
    expect(Magnification.widestFieldDeg("equidistant", 16 / 9, 3)).toBeLessThan(eye)
    for (const projection of ["rectilinear", "cylindrical"] as const) {
      const widest = Magnification.widestFieldDeg(projection, 16 / 9, 1)
      expect(widest).toBeGreaterThan(75)
      expect(widest).toBeLessThan(eye)
    }
  })

  it("comes back where it was when undone", () => {
    const sighting = MagnifiedSighting.eye()
    const before = MagnifiedSighting.offsetPx(sighting)
    MagnifiedSighting.magnify(sighting, 5)
    MagnifiedSighting.magnify(sighting, 1)
    const after = MagnifiedSighting.offsetPx(sighting)
    expect(after.x).toBeCloseTo(before.x, 9)
    expect(after.y).toBeCloseTo(before.y, 9)
  })
})
