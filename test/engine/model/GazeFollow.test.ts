import { describe, expect, test } from "vitest"
import { Sighting, followedAt, resolveObserverPoseAt, resolveRecordedPoseAt } from "../../../src/engine/model/Sighting.js"
import { RecordingActors } from "../../../src/engine/events/RecordingActors.js"
import type { Shape } from "../../../src/engine/shape/Shape.js"

/** A witness who looks at a sphere 2° below and to the left of where they point, from 0 to 10 s, turning their head as it swings. */
const witness = (): Sighting => {
  const sighting = Sighting.create()
  for (const t of [0, 5000, 10000]) {
    const sphereAz = 288 + (t === 5000 ? 10 : 0)
    sighting.observerTrack.addKeyframe(t, { lat: 45, lng: 3, elevationM: 1, headingDeg: sphereAz + 2, pitchDeg: 5, fovDeg: 60 })
    sighting.timeline.addKeyframe(t, [{ sourceId: "boule", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, aim: { azimuthDeg: sphereAz, altitudeDeg: 7 } } as unknown as Shape }])
  }
  sighting.events = [{ type: "event", eventType: "follow", who: RecordingActors.observerId(sighting), t: 0, until: 10000, params: { target: { value: "boule", basis: "stated" } } }]
  return sighting
}

describe("GazeFollow", () => {
  test("is the keyframes' look where it is said along the way, with nothing else on show: an account replayed as it is", () => {
    const sighting = witness()
    expect(resolveObserverPoseAt(sighting, 5000)?.headingDeg).toBeCloseTo(300, 6)
    expect(resolveObserverPoseAt(sighting, 5000)?.pitchDeg).toBeCloseTo(5, 6)
  })

  test("follows the phenomenon where the account has it when only where it began was looked at, keeping it framed as it was then", () => {
    const sighting = Sighting.create()
    sighting.observerTrack.addKeyframe(0, { lat: 45, lng: 3, elevationM: 0, headingDeg: 225, pitchDeg: 35, fovDeg: 60 })
    sighting.timeline.addKeyframe(0, [{ sourceId: "phenomenon", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, aim: { azimuthDeg: 225, altitudeDeg: 35 } } as unknown as Shape }])
    sighting.timeline.addKeyframe(120000, [{ sourceId: "phenomenon", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, aim: { azimuthDeg: 135, altitudeDeg: 45 } } as unknown as Shape }])
    expect(resolveObserverPoseAt(sighting, 60000)?.headingDeg).toBeCloseTo(225, 6)
    sighting.events = [{ type: "event", eventType: "follow", who: RecordingActors.observerId(sighting), t: 0, until: 120000, params: { target: "phenomenon" } }]
    const aim = sighting.timeline.getInterpolatedShapeAt(60000, "phenomenon")!.aim!
    const pose = resolveObserverPoseAt(sighting, 60000)!
    expect(pose.headingDeg).toBeCloseTo(aim.azimuthDeg, 6)
    expect(pose.pitchDeg).toBeCloseTo(aim.altitudeDeg, 6)
    expect(aim.azimuthDeg).toBeLessThan(220)
    // The recorded look is left as it is.
    expect(resolveRecordedPoseAt(sighting, 60000)?.headingDeg).toBeCloseTo(225, 6)
  })

  test("carries the look onto what a reading says was there, keeping the framing the keyframes gave", () => {
    const sighting = witness()
    // The reading's balloon does not swing: it stays at 288°, 20° up.
    sighting.gazeTarget = phenomenon => phenomenon === "boule" ? { azimuthDeg: 288, altitudeDeg: 20 } : undefined
    const pose = resolveObserverPoseAt(sighting, 5000)!
    expect(pose.headingDeg).toBeCloseTo(290, 0)
    expect(pose.pitchDeg).toBeCloseTo(18, 0)
    // The recorded look, which the account's shapes are drawn in, is left as it is.
    expect(resolveRecordedPoseAt(sighting, 5000)?.headingDeg).toBeCloseTo(300, 6)
  })

  test("turns onto the followed thing and away from it, not at once; follows what a body of the account's own interpretation explains", () => {
    const sighting = witness()
    sighting.events = [{ eventType: "follow", who: RecordingActors.observerId(sighting), t: 1000, until: 5000, params: { target: "sphere" } }]
    sighting.interpretation = { bodies: [{ id: "sphere", explains: ["boule"], model: { id: "sphere" }, track: [] }] } as unknown as Sighting["interpretation"]
    expect(followedAt(sighting, 500)).toBeUndefined()
    expect(followedAt(sighting, 1000)).toMatchObject({ phenomenon: "boule", share: 0 })
    expect(followedAt(sighting, 1200)?.share).toBeCloseTo(0.5, 6)
    expect(followedAt(sighting, 3000)?.share).toBe(1)
    expect(followedAt(sighting, 5000)?.share).toBe(0)
  })
})
