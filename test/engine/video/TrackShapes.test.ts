import { describe, expect, it } from "vitest"
import type { SceneReference } from "../../../src/engine/model/Reference.js"
import type { PointTrack } from "../../../src/engine/video/PointTracks.js"
import { TrackShapes } from "../../../src/engine/video/TrackShapes.js"

const point = { peak: 255, area: 12, background: 140, flux: 500 }

function reference(): SceneReference {
  // A 1280x720 video whose camera looks north-west, 12 degrees down, through a field 0.478 degree high (0.85 across), laid over the
  // recording from its 10th second, its file read from 41.3 s.
  return {
    id: "pr135", kind: "video", src: "pr135.mp4", opacity: 0.5, t: 10000, video: { fromS: 41.3 },
    registration: { headingDeg: 325, pitchDeg: -12, fovDeg: 0.85 * 720 / 1280 }
  }
}

describe("TrackShapes", () => {
  it("turns the frame of the file into the instant of the recording it shows", () => {
    expect(TrackShapes.instantOf(reference(), 41.3)).toBe(10000)
    expect(TrackShapes.instantOf(reference(), 46.3)).toBeCloseTo(15000, 6)
    expect(TrackShapes.instantOf({ ...reference(), video: { fromS: 41.3, rate: 0.5 } }, 42.3)).toBeCloseTo(12000, 6)
  })

  it("aims an object at the middle of the picture where the camera points, and one off it by the angle its pixels span", () => {
    const track: PointTrack = {
      label: "A", seen: 2,
      samples: [
        { index: 0, t: 41.3, x: 640, y: 360, point: { x: 640, y: 360, ...point } },
        { index: 3, t: 41.4, x: 640 + 640, y: 360, point: { x: 1280, y: 360, ...point } }
      ]
    }
    const [shape] = TrackShapes.of([track], [{ label: "A", frames: 2, cleanShare: 1, rate: { xPxS: 0, yPxS: 0, speedPxS: 0 }, sizePx: 4 }], reference(), 1280, 720)
    expect(shape.keys[0].t).toBe(10000)
    expect(shape.keys[0].aim.azimuthDeg).toBeCloseTo(325, 4)
    expect(shape.keys[0].aim.altitudeDeg).toBeCloseTo(-12, 4)
    // The right edge: half the 0.85 degree field to the right, more in azimuth as it is 12 degrees down.
    expect(shape.keys[1].t).toBeCloseTo(10100, 0)
    expect(shape.keys[1].aim.azimuthDeg - 325).toBeCloseTo(0.425 / Math.cos(12 * Math.PI / 180), 2)
    expect(shape.keys[0].angular.widthDeg).toBeCloseTo(4 * 0.85 / 1280, 5)
  })

  it("samples an object every tenth of a second of the recording, and leaves out the frames it was only expected in", () => {
    const samples = Array.from({ length: 30 }, (_, i) => ({ index: i, t: 41.3 + i / 30, x: 640, y: 360, point: i === 3 ? undefined : { x: 640, y: 360, ...point } }))
    const [shape] = TrackShapes.of([{ label: "A", seen: 29, samples }], [], reference(), 1280, 720)
    expect(shape.keys.map(key => key.t)).toEqual([10000, 10133, 10233, 10333, 10433, 10533, 10633, 10733, 10833, 10933])
  })
})
