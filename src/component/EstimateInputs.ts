import type { Sighting } from "../engine/model/Sighting.js"
import type { ObserverKeyframe } from "../engine/model/ObserverTrack.js"
import type { Keyframe } from "../engine/model/Keyframe.js"

/** Inputs to the approach and accumulated size estimates. The editor can
 * change a pose or a shape in place. Compare their values to a snapshot,
 * without serializing the entire recording on every frame. */
export class EstimateInputs {
  private readonly place: string
  private readonly observer: ObserverKeyframe[]
  private readonly frames: ReturnType<typeof EstimateInputs.capture>[]

  constructor(sighting: Sighting) {
    this.place = JSON.stringify(sighting.event.place?.[0])
    this.observer = sighting.observerTrack.allKeyframes.map(({ t, viewOnly, pose }) => ({
      t, viewOnly, pose: { ...pose, saidPosition: pose.saidPosition && { ...pose.saidPosition } }
    }))
    this.frames = sighting.timeline.allKeyframes.map(EstimateInputs.capture)
  }

  private static capture(frame: Keyframe) {
    return {
      t: frame.t,
      shapes: frame.shapes.map(({ sourceId, shape }) => ({
        sourceId, widthDeg: shape.angular?.widthDeg, azimuthDeg: shape.aim?.azimuthDeg, bounds: { ...shape.bounds }
      }))
    }
  }

  change(sighting: Sighting): "approach" | "bounds" | undefined {
    const observer = sighting.observerTrack.allKeyframes
    const frames = sighting.timeline.allKeyframes
    if (observer.length !== this.observer.length || frames.length !== this.frames.length ||
      JSON.stringify(sighting.event.place?.[0]) !== this.place) return "approach"
    for (let i = 0; i < observer.length; i++) {
      const current = observer[i], previous = this.observer[i]
      const a = current.pose, b = previous.pose
      if (current.t !== previous.t || current.viewOnly !== previous.viewOnly ||
        a.lat !== b.lat || a.lng !== b.lng || a.elevationM !== b.elevationM || a.altitudeM !== b.altitudeM ||
        a.headingDeg !== b.headingDeg || a.pitchDeg !== b.pitchDeg || a.rollDeg !== b.rollDeg || a.fovDeg !== b.fovDeg ||
        a.fNumber !== b.fNumber || a.focusDistanceM !== b.focusDistanceM || a.filter !== b.filter || a.instrument !== b.instrument ||
        (a.saidPosition !== b.saidPosition && JSON.stringify(a.saidPosition) !== JSON.stringify(b.saidPosition))) return "approach"
    }
    let moved = false
    for (let i = 0; i < frames.length; i++) {
      const current = frames[i], previous = this.frames[i]
      if (current.t !== previous.t || current.shapes.length !== previous.shapes.length) return "approach"
      for (let j = 0; j < current.shapes.length; j++) {
        const { sourceId, shape } = current.shapes[j]
        const old = previous.shapes[j]
        if (sourceId !== old.sourceId || shape.angular?.widthDeg !== old.widthDeg ||
          shape.aim?.azimuthDeg !== old.azimuthDeg) return "approach"
        const a = shape.bounds, b = old.bounds
        if (a.x !== b.x || a.y !== b.y || a.width !== b.width || a.height !== b.height) moved = true
      }
    }
    return moved ? "bounds" : undefined
  }
}
