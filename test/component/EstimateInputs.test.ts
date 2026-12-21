import { describe, expect, it } from "vitest"
import { EstimateInputs } from "../../src/component/EstimateInputs.js"
import { fromSightingJson } from "../../src/engine/persistence/sightingJson.js"
import { createOval } from "../../src/engine/shape/Shape.js"

const recording = () => fromSightingJson({
  version: 5,
  timeline: { keyframes: [{ t: 0, shapes: [{
    sourceId: "light", shape: { ...createOval({ x: 5, y: 7, width: 10, height: 20 }), angular: { widthDeg: 2, heightDeg: 4 } }
  }] }] },
  observerTrack: { keyframes: [{ t: 0, pose: { lat: 48, lng: 2, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 } }] }
})

describe("EstimateInputs", () => {
  it("keeps unchanged estimates and distinguishes screen bounds from changes to the baseline", () => {
    const sighting = recording()
    const inputs = new EstimateInputs(sighting)
    expect(inputs.change(sighting)).toBeUndefined()
    expect(inputs.change(recording())).toBeUndefined()
    const shape = sighting.timeline.allKeyframes[0].shapes[0].shape
    shape.bounds.x += 1
    expect(inputs.change(sighting)).toBe("bounds")
    shape.angular!.widthDeg += 0.000001
    expect(inputs.change(sighting)).toBe("approach")
  })

  it("detects in-place observer edits and new or removed instants", () => {
    const sighting = recording()
    const pose = sighting.observerTrack.allKeyframes[0].pose
    pose.saidPosition = { eastM: 10, northM: 20 }
    const inputs = new EstimateInputs(sighting)
    expect(inputs.change(sighting)).toBeUndefined()
    pose.saidPosition.eastM = 5
    expect(inputs.change(sighting)).toBe("approach")
    pose.saidPosition.eastM = 10
    pose.headingDeg = 15
    expect(inputs.change(sighting)).toBe("approach")
    pose.headingDeg = 0
    expect(inputs.change(sighting)).toBeUndefined()
    sighting.observerTrack.clear()
    expect(inputs.change(sighting)).toBe("approach")
    const cleared = new EstimateInputs(sighting)
    sighting.timeline.addKeyframe(1000, [])
    expect(cleared.change(sighting)).toBe("approach")
  })
})
