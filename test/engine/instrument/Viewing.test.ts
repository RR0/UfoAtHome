import { describe, expect, it } from "vitest"
import { Viewing } from "../../../src/engine/instrument/Viewing.js"
import { fromSightingJson, toSightingJson } from "../../../src/engine/persistence/sightingJson.js"
import { SightingShapes } from "../../../src/engine/persistence/SightingShapes.js"
import { ApparentSize } from "../../../src/engine/shape/ApparentSize.js"
import { ImageProjection } from "../../../src/engine/instrument/ImageProjection.js"
import { resolveRecordedPoseAt, statedPoseAt } from "../../../src/engine/model/Sighting.js"
import type { Sighting } from "../../../src/engine/model/Sighting.js"

/**
 * A reader who says under what angle they see their screen looks at an eye's account through a window (issue 1): a pinhole picture at
 * that angle, the account itself untouched.
 */
const OFF_CENTRE_PX = { x: 100, y: -60 }

function eyeSighting(instrument?: string): Sighting {
  const width = 48
  const height = 28
  return fromSightingJson({
    version: 5,
    time: "1965-07-01T05:45",
    place: { locations: [{ lat: 45, lng: 5 }] },
    ...(instrument ? { instrument } : {}),
    observerTrack: { keyframes: [{ t: 0, pose: { lat: 45, lng: 5, elevationM: 1.6, headingDeg: 90, pitchDeg: 0, fovDeg: 60 } }] },
    timeline: {
      keyframes: [{
        t: 0,
        shapes: [{
          sourceId: "ufo-1",
          shape: {
            kind: "oval",
            bounds: {
              x: ApparentSize.CANVAS_WIDTH_PX / 2 + OFF_CENTRE_PX.x - width / 2,
              y: ApparentSize.CANVAS_HEIGHT_PX / 2 + OFF_CENTRE_PX.y - height / 2,
              width,
              height
            },
            color: "#39ff14", angle: 0, transparency: 0, haloScale: 1, selected: false, title: "Forme 1",
            angular: { widthDeg: 8, heightDeg: 4.6667 }
          }
        }]
      }],
      order: ["ufo-1"],
      groups: []
    }
  } as never)
}

/** The angle off the picture's centre the shape's own centre stands at, through the projection it is drawn by now. */
function offAxisDeg(sighting: Sighting): number {
  const shape = sighting.timeline.allKeyframes[0].shapes[0].shape
  const dx = shape.bounds.x + shape.bounds.width / 2 - ApparentSize.CANVAS_WIDTH_PX / 2
  const dy = shape.bounds.y + shape.bounds.height / 2 - ApparentSize.CANVAS_HEIGHT_PX / 2
  const projection = ImageProjection.of(sighting.instrumentAt(0), ApparentSize.CANVAS_HEIGHT_PX, SightingShapes.fovOf(sighting, 0))
  return projection.radiusPxToAngleDeg(Math.hypot(dx, dy))
}

describe("a window onto the witness's sky", () => {
  it("is as wide as the reader sees it: a part of a flat screen under the tangent of its share", () => {
    expect(Viewing.widthDeg(90, 1)).toBeCloseTo(90, 9)
    // Half a screen seen under 90° is seen under 2·atan(0.5), not 45°.
    expect(Viewing.widthDeg(90, 0.5)).toBeCloseTo(53.13, 2)
    // Past the widest a reader may say, the widest.
    expect(Viewing.widthDeg(179, 1)).toBeCloseTo(Viewing.MAX_SCREEN_DEG, 9)
  })

  it("gives its frame the vertical field a pinhole gives it at that width", () => {
    // 640 by 360 seen 90° across: a focal of 320 pixels, so the 360 pixels of height take in 2·atan(180/320).
    const viewing = Viewing.window(90, 640, 360)
    expect(viewing.projection).toBe("rectilinear")
    expect(viewing.fovDeg).toBeCloseTo(2 * Math.atan(180 / 320) * 180 / Math.PI, 9)
  })

  it("draws an eye through it, at its field, and says the account's own field as it was", () => {
    const sighting = eyeSighting()
    expect(sighting.instrumentAt(0).projection).toBe("equidistant")
    sighting.viewing = Viewing.window(50, 640, 360)
    expect(sighting.instrumentAt(0).projection).toBe("rectilinear")
    expect(sighting.instrument.projection).toBe("rectilinear")
    expect(resolveRecordedPoseAt(sighting, 0)?.fovDeg).toBeCloseTo(sighting.viewing.fovDeg, 9)
    expect(statedPoseAt(sighting, 0)?.fovDeg).toBe(60)
  })

  it("leaves a device as it is: its frame is what it recorded", () => {
    const sighting = eyeSighting("instamatic-126")
    const before = sighting.instrumentAt(0)
    sighting.viewing = Viewing.window(50, 640, 360)
    expect(sighting.instrumentAt(0)).toBe(before)
    expect(resolveRecordedPoseAt(sighting, 0)?.fovDeg).toBe(statedPoseAt(sighting, 0)?.fovDeg)
  })

  it("moves a shape where its stated direction falls on it, and writes the account as it was", () => {
    const sighting = eyeSighting()
    const offAxis = offAxisDeg(sighting)
    const written = JSON.stringify(toSightingJson(sighting).observerTrack)
    const previous = sighting.instrument
    const fieldBefore = new Map([[0, SightingShapes.fovOf(sighting, 0)]])
    sighting.viewing = Viewing.window(70, 640, 360)
    SightingShapes.reproject(sighting, previous, fieldBefore)
    expect(offAxisDeg(sighting)).toBeCloseTo(offAxis, 6)
    const shape = sighting.timeline.allKeyframes[0].shapes[0].shape
    expect(shape.angular?.widthDeg).toBe(8)
    expect(JSON.stringify(toSightingJson(sighting).observerTrack)).toBe(written)
  })
})
