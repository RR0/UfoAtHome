import { describe, expect, it } from "vitest"
import { Euler, Quaternion, Vector3 } from "three"
import { EquidistantProjectionPass } from "../../src/render3d/EquidistantProjectionPass.js"
import { PhenomenonSystem } from "../../src/render3d/PhenomenonSystem.js"
import { fromSightingJson } from "../../src/engine/persistence/sightingJson.js"
import { SightingShapes } from "../../src/engine/persistence/SightingShapes.js"
import { ApparentSize } from "../../src/engine/shape/ApparentSize.js"
import { ImageProjection } from "../../src/engine/instrument/ImageProjection.js"
import { Instruments } from "../../src/engine/instrument/Instrument.js"
import type { Sighting } from "../../src/engine/model/Sighting.js"
import { toSightingJson } from "../../src/engine/persistence/sightingJson.js"

/**
 * What a change of instrument may and may not do to a account.
 *
 * It may change every pixel — a square 126 frame is 360 wide where an eye's is 640, and a 50 mm
 * lens spreads 27 degrees across a height that held 60. It may NOT change where the observer said
 * the thing was, or how big they said it looked. Those are the record; the rest is a projection of
 * it.
 */
const OFF_CENTRE_PX = { x: 100, y: -60 }

function sightingWithShapeOffCentre(): Sighting {
  const width = 48
  const height = 28
  return fromSightingJson({
    version: 5,
    time: "1965-07-01T05:45",
    place: { locations: [{ lat: 45, lng: 5 }] },
    timeline: {
      keyframes: [
        {
          t: 0,
          shapes: [
            {
              sourceId: "ufo-1",
              shape: {
                kind: "oval",
                bounds: {
                  x: ApparentSize.CANVAS_WIDTH_PX / 2 + OFF_CENTRE_PX.x - width / 2,
                  y: ApparentSize.CANVAS_HEIGHT_PX / 2 + OFF_CENTRE_PX.y - height / 2,
                  width,
                  height
                },
                color: "#39ff14",
                angle: 0,
                transparency: 0,
                haloScale: 1,
                selected: false,
                title: "Forme 1",
                angular: { widthDeg: 8, heightDeg: 4.6667 }
              }
            }
          ]
        }
      ],
      order: ["ufo-1"],
      groups: []
    }
  } as never)
}

/** Where the shape stands in the sky, as the observer's own frame says: how far off the axis, and
 * which way round. Both are read through whatever instrument and field the sighting states NOW. */
function skyPositionOf(sighting: Sighting): { offsetDeg: number; bearingDeg: number; widthDeg: number } {
  const bounds = sighting.timeline.allKeyframes[0].shapes[0].shape.bounds
  const halfWidth = Instruments.frameWidthPx(sighting.instrument, ApparentSize.CANVAS_HEIGHT_PX) / 2
  const dx = bounds.x + bounds.width / 2 - halfWidth
  const dy = bounds.y + bounds.height / 2 - ApparentSize.CANVAS_HEIGHT_PX / 2
  const projection = ImageProjection.of(
    sighting.instrument,
    ApparentSize.CANVAS_HEIGHT_PX,
    SightingShapes.fovOf(sighting, 0)
  )
  return {
    offsetDeg: projection.radiusPxToAngleDeg(Math.hypot(dx, dy)),
    bearingDeg: (Math.atan2(-dy, dx) * 180) / Math.PI,
    widthDeg: projection.pxToDeg(bounds.width)
  }
}

/** Changes the instrument the way the recorder does: capture the field the shapes were drawn
 * under, move to the new instrument's own field, then reproject. */
function switchInstrument(sighting: Sighting, id: string): void {
  const previous = sighting.instrument
  const fieldBefore = new Map(
    sighting.timeline.allKeyframes.map(keyframe => [keyframe.t, SightingShapes.fovOf(sighting, keyframe.t)])
  )
  sighting.instrumentId = id
  SightingShapes.reproject(sighting, previous, fieldBefore)
}

describe("A change of instrument, which reprojects a account without editing it", () => {
  it("leaves the object exactly where the observer put it in the sky", () => {
    const sighting = sightingWithShapeOffCentre()
    const before = skyPositionOf(sighting)
    expect(before.offsetDeg).toBeGreaterThan(15)

    for (const id of ["slr-35mm-50", "instamatic-126", "phone-portrait", "eye"]) {
      switchInstrument(sighting, id)
      const after = skyPositionOf(sighting)
      // The two numbers a observer actually gave: how far off their line of sight the thing stood,
      // and how big it looked. Neither is the picker's to change.
      expect(after.offsetDeg).toBeCloseTo(before.offsetDeg, 3)
      expect(after.bearingDeg).toBeCloseTo(before.bearingDeg, 3)
      expect(after.widthDeg).toBeCloseTo(before.widthDeg, 3)
    }
  })

  it("does change the pixels, and by the two things that make a format", () => {
    const sighting = sightingWithShapeOffCentre()
    const eyePixels = sighting.timeline.allKeyframes[0].shapes[0].shape.bounds.width
    switchInstrument(sighting, "slr-35mm-50")
    // A field less than half as wide over the same height: the same object fills more than twice
    // the pixels. If this were unchanged the reprojection would not be doing anything.
    expect(sighting.timeline.allKeyframes[0].shapes[0].shape.bounds.width).toBeGreaterThan(eyePixels * 2)
    // And the frame itself is a different shape.
    expect(Instruments.frameWidthPx(sighting.instrument, 360)).toBe(540)
    switchInstrument(sighting, "instamatic-126")
    expect(Instruments.frameWidthPx(sighting.instrument, 360)).toBe(360)
  })

  it("reads the old pixels under the OLD field, which is the whole trap", () => {
    // Reprojecting with the new instrument's field on both sides moves an off-centre shape: a thing
    // 19 degrees off-axis came back at 9. The frames differ in width too, so a shape also has to be
    // taken out of the old centre and put back around the new one.
    const sighting = sightingWithShapeOffCentre()
    const before = skyPositionOf(sighting)
    const previous = sighting.instrument
    sighting.instrumentId = "slr-35mm-50"
    // Deliberately WITHOUT the field-before map, the way the bug did it.
    SightingShapes.reproject(sighting, previous)
    expect(skyPositionOf(sighting).offsetDeg).not.toBeCloseTo(before.offsetDeg, 1)
  })
})


/**
 * What a change of HEADING may and may not do to a account.
 *
 * A recording that only ever said "so many degrees left of wherever I happened to be facing" moved
 * the phenomenon around the sky whenever the observer's own pose was edited — a thing they described
 * on the ground went with them when they turned away from it. What they stated is a DIRECTION; the
 * pixels are that direction projected onto a canvas.
 */
describe("a shape's stated direction", () => {
  const HEADING = 200
  const PITCH = -5
  const OFF_AXIS_DEG = 8

  function recordingAimedAt(headingDeg: number): Sighting {
    const projection = ImageProjection.of(Instruments.default, ApparentSize.CANVAS_HEIGHT_PX, 60)
    const centreX = Instruments.frameWidthPx(Instruments.default, ApparentSize.CANVAS_HEIGHT_PX) / 2
    return fromSightingJson({
      version: 5,
      time: "1964-04-24T17:50",
      place: { locations: [{ lat: 34.05, lng: -106.89 }] },
      observerTrack: {
        keyframes: [{ t: 0, pose: { lat: 34.05, lng: -106.89, elevationM: 0, headingDeg, pitchDeg: PITCH, fovDeg: 60 } }]
      },
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              {
                sourceId: "ufo-1",
                shape: {
                  kind: "oval",
                  // Eight degrees to the right of the axis, drawn while facing HEADING.
                  bounds: { x: centreX + projection.angleDegToRadiusPx(OFF_AXIS_DEG) - 10, y: ApparentSize.CANVAS_HEIGHT_PX / 2 - 5, width: 20, height: 10 },
                  color: "#fff",
                  angle: 0,
                  transparency: 0,
                  haloScale: 0,
                  selected: false
                }
              }
            ]
          }
        ]
      }
    } as never)
  }

  // Beside the axis on the picture's own middle line, which is a great circle: looking down, not a line of one altitude.
  const R = Math.PI / 180
  const DRAWN = {
    azimuthDeg: HEADING + Math.atan2(Math.sin(OFF_AXIS_DEG * R), Math.cos(OFF_AXIS_DEG * R) * Math.cos(PITCH * R)) / R,
    altitudeDeg: Math.asin(Math.cos(OFF_AXIS_DEG * R) * Math.sin(PITCH * R)) / R
  }

  function shapeOf(sighting: Sighting) {
    return [...sighting.timeline.allKeyframes[0].shapes][0].shape
  }

  it("is read off the drawing and the pose it was drawn at", () => {
    const sighting = recordingAimedAt(HEADING)
    SightingShapes.toAim(sighting)
    const aim = shapeOf(sighting).aim!
    expect(aim.azimuthDeg).toBeCloseTo(DRAWN.azimuthDeg, 6)
    expect(aim.altitudeDeg).toBeCloseTo(DRAWN.altitudeDeg, 6)
  })

  it("moves the drawing when the observer turns, instead of taking the sky along", () => {
    // The whole point. Zamora turns thirty degrees; the thing on the ground does not turn with him,
    // so it has to come thirty degrees further round his own picture.
    const sighting = recordingAimedAt(HEADING)
    SightingShapes.toAim(sighting)
    const before = shapeOf(sighting).bounds.x

    for (const keyframe of [...sighting.observerTrack.allKeyframes]) {
      sighting.observerTrack.addKeyframe(keyframe.t, { ...keyframe.pose, headingDeg: HEADING - 30 })
    }
    SightingShapes.toPosition(sighting)

    const seen = (headingDeg: number) => onTheScene(DRAWN, { headingDeg, pitchDeg: PITCH, fovDeg: 60 }).x
    const moved = seen(HEADING - 30) - seen(HEADING)
    expect(shapeOf(sighting).bounds.x - before).toBeCloseTo(moved, 1)
  })

  it("puts a direction behind the observer frankly off the canvas", () => {
    // A observer who has turned their back is not looking at a thing squeezed against the frame's
    // edge by a tangent — they are not looking at it at all.
    const sighting = recordingAimedAt(HEADING)
    SightingShapes.toAim(sighting)
    for (const keyframe of [...sighting.observerTrack.allKeyframes]) {
      sighting.observerTrack.addKeyframe(keyframe.t, { ...keyframe.pose, headingDeg: HEADING + 180 })
    }
    SightingShapes.toPosition(sighting)
    expect(Math.abs(shapeOf(sighting).bounds.x)).toBeGreaterThan(ApparentSize.CANVAS_WIDTH_PX * 10)
  })

  it("keeps a direction behind the observer through a save, instead of reading it back off the pixel it is parked at", () => {
    // Every direction past the quarter turn is parked at the same pixel, so that pixel says nothing
    // about which one it was: read back, 170° off came out as 90° off. Anything serialising the
    // recording (a player's assessors did, on load) rewrote the file's direction with that.
    const sighting = recordingAimedAt(HEADING)
    SightingShapes.toAim(sighting)
    for (const keyframe of [...sighting.observerTrack.allKeyframes]) {
      sighting.observerTrack.addKeyframe(keyframe.t, { ...keyframe.pose, headingDeg: HEADING + 170 })
    }
    SightingShapes.toPosition(sighting)
    const written = toSightingJson(sighting)
    expect(written.timeline.keyframes[0].shapes[0].shape.aim!.azimuthDeg).toBeCloseTo(DRAWN.azimuthDeg, 6)
  })

  it("still reads a direction off a shape that has been moved", () => {
    const sighting = recordingAimedAt(HEADING)
    SightingShapes.toAim(sighting)
    const keyframe = sighting.timeline.allKeyframes[0]
    const state = [...keyframe.shapes][0]
    sighting.timeline.addKeyframe(keyframe.t, [{ ...state, shape: { ...state.shape, bounds: { ...state.shape.bounds, x: state.shape.bounds.x + 40 } } }])
    SightingShapes.toAim(sighting)
    expect(shapeOf(sighting).aim!.azimuthDeg).toBeGreaterThan(HEADING + OFF_AXIS_DEG + 1)
  })

  it("survives being written and read again", () => {
    const sighting = recordingAimedAt(HEADING)
    const reread = fromSightingJson(toSightingJson(sighting))
    expect(shapeOf(reread).aim!.azimuthDeg).toBeCloseTo(DRAWN.azimuthDeg, 2)
    expect(shapeOf(reread).bounds.x).toBeCloseTo(shapeOf(sighting).bounds.x, 1)
  })

  /** Where the scene puts a direction, worked out with the scene's own camera and the eye's own projection, in the picture's pixels. */
  function onTheScene(aim: { azimuthDeg: number, altitudeDeg: number }, pose: { headingDeg: number, pitchDeg: number, rollDeg?: number, fovDeg: number }) {
    const RAD = Math.PI / 180
    const camera = new Quaternion().setFromEuler(new Euler(pose.pitchDeg * RAD, -pose.headingDeg * RAD, (pose.rollDeg ?? 0) * RAD, "YXZ"))
    const local = PhenomenonSystem.directionOf(aim, new Vector3()).applyQuaternion(camera.invert())
    const ndc = EquidistantProjectionPass.ndcFor(local, pose.fovDeg, ApparentSize.CANVAS_WIDTH_PX / ApparentSize.CANVAS_HEIGHT_PX)!
    return { x: ((ndc.ndcX + 1) / 2) * ApparentSize.CANVAS_WIDTH_PX, y: ((1 - ndc.ndcY) / 2) * ApparentSize.CANVAS_HEIGHT_PX }
  }

  function crossing(pitchDeg: number, rollDeg: number): Sighting {
    const shape = (x: number, y: number) => ({
      kind: "oval", bounds: { x, y, width: 10, height: 4 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false
    })
    const sighting = fromSightingJson({
      version: 5,
      time: "2024-08-12T22:30",
      place: { locations: [{ lat: 45.19, lng: 5.72 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 45.19, lng: 5.72, elevationM: 0, headingDeg: 215, pitchDeg, rollDeg, fovDeg: 60 } }] },
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: shape(150, 150) }] },
          { t: 12000, shapes: [{ sourceId: "ufo-1", shape: shape(480, 130) }] }
        ]
      }
    } as never)
    SightingShapes.toAim(sighting)
    return sighting
  }

  it.each([[0, 0], [20, 0], [20, 15], [70, -10]])("keeps the box where the scene draws the direction, at and between the keyframes (pitch %d, roll %d)", (pitchDeg, rollDeg) => {
    const sighting = crossing(pitchDeg, rollDeg)
    // What was drawn is not moved by having its direction stated.
    const first = shapeOf(sighting).bounds
    expect(first.x).toBeCloseTo(150, 6)
    SightingShapes.toPosition(sighting)
    expect(shapeOf(sighting).bounds.x).toBeCloseTo(150, 6)
    expect(shapeOf(sighting).bounds.y).toBeCloseTo(150, 6)
    for (const t of [0, 3000, 6000, 9000, 12000]) {
      const { aim, bounds } = sighting.timeline.getInterpolatedShapeAt(t, "ufo-1")!
      const seen = onTheScene(aim!, { headingDeg: 215, pitchDeg, rollDeg, fovDeg: 60 })
      expect(bounds.x + bounds.width / 2).toBeCloseTo(seen.x, 4)
      expect(bounds.y + bounds.height / 2).toBeCloseTo(seen.y, 4)
      // And it is there that a click finds it.
      expect(sighting.timeline.hitTest(t, seen.x, seen.y)?.sourceId).toBe("ufo-1")
    }
  })
})
