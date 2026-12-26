import { describe, expect, test } from "vitest"
import { Mesh } from "three"
import { ExposureSampling } from "../../../src/engine/model/ExposureSampling.js"
import { Instruments } from "../../../src/engine/instrument/Instrument.js"
import eye from "../../../public/demo-data/sky-test-reentry-eye.json"
import video from "../../../public/demo-data/sky-test-reentry-video.json"
import photo from "../../../public/demo-data/sky-test-reentry-photo.json"
import demo from "../../../public/demo-data/sky-test-reentry.json"
import { fromSightingJson, type SightingRecordingJson } from "../../../src/engine/persistence/sightingJson.js"
import { ReentrySighting } from "../../../src/modules/sky-events/reentries/Reentry.js"
import { ReentrySystem } from "../../../src/modules/sky-events/reentries/ReentrySystem.js"

describe("Re-entry demonstration", () => {
  const sighting = fromSightingJson(demo as unknown as SightingRecordingJson)
  const events = sighting.skyEvents!.reentries!
  const pose = (t: number) => sighting.observerTrack.getInterpolatedPoseAt(t)!
  const observer = { lat: pose(0).lat!, lng: pose(0).lng!, heightM: 240 }

  test("all three instruments follow the same breakup at the same fixed vertical field", () => {
    const field = Instruments.fieldOfViewDeg(Instruments.byId(video.instrument))
    for (const recording of [eye, video, photo]) {
      expect(recording.skyEvents).toEqual(demo.skyEvents)
      expect(recording.weatherTrack).toEqual(demo.weatherTrack)
      expect(recording.time).toBe(demo.time)
      expect(recording.durationSeconds).toBe(demo.durationSeconds)
      expect(recording.observerTrack.keyframes).toEqual(demo.observerTrack.keyframes.map(key => ({
        ...key, pose: { ...key.pose, fovDeg: field }
      })))
    }
    expect(eye).not.toHaveProperty("instrument")
    expect(photo.instrument).toBe(video.instrument)
    expect(photo.iso).toBe(video.iso)
    expect(photo.exposureSeconds).toBe(0.5)
    expect(video.exposureSeconds).toBe(1 / 60)
  })

  test("the tracking shot keeps the leading piece in view and opens out to the whole sky", () => {
    for (let t = 1000; t <= 140000; t += 500) {
      const view = pose(t)
      const head = ReentrySighting.seenFrom(observer, ReentrySighting.leadAt(events[0], t)!)
      expect(Math.abs(head.altitudeDeg - view.pitchDeg)).toBeLessThan(view.fovDeg / 2)
      expect(Math.abs(head.azimuthDeg - view.headingDeg!)).toBeLessThan(view.fovDeg * 8 / 9)
    }
    expect(pose(30000).fovDeg).toBeLessThan(pose(60000).fovDeg / 5)
  })

  test("shutter smear depends on angular travel during the exposure", () => {
    const samples = (ms: number) => ExposureSampling.reentryInstants(events, observer, 30000 - ms, 30000, 0.01)
    expect(samples(0)).toBe(1)
    expect(samples(4)).toBe(1)
    expect(samples(100)).toBeGreaterThan(1)
    expect(samples(1000)).toBeGreaterThan(samples(100))
    expect(samples(30000)).toBe(ExposureSampling.MAX_INSTANTS)
  })

  test("the close-up resolves separate trains, which disappear behind opaque clouds", () => {
    const views = ReentrySighting.viewsAt(events, 30000, observer)
    const bright = views.filter(view => view.magnitude < 3 && view.train.length > 1)
    expect(bright.length).toBeGreaterThan(20)
    const system = new ReentrySystem()
    const draw = (transmission: number, pixelRad: number) =>
      system.set(views, 6, () => transmission, () => [1e-5, 1e-5, 1e-5], pixelRad)
    try {
      draw(1, 0.0001)
      const mesh = system.object.children.find(child => child instanceof Mesh) as Mesh
      const geometry = mesh.geometry
      const points = geometry.getAttribute("position")
      const width = () => Math.hypot(points.getX(0) - points.getX(2), points.getY(0) - points.getY(2), points.getZ(0) - points.getZ(2))
      const colors = geometry.getAttribute("color")
      const narrow = width()
      const light = narrow * colors.getX(2)
      expect(light).toBeGreaterThan(0)
      expect(narrow).toBeGreaterThan(0)
      expect(geometry.drawRange.count).toBeGreaterThan(0)
      draw(1, 0.002)
      expect(width()).toBeGreaterThan(narrow)
      expect(width() * colors.getX(2) / light).toBeCloseTo(1, 3)
      system.set(views.map(view => ({ ...view, trainLightRatio: 0 })), 6, () => 1, () => [1, 1, 1], 0.002)
      expect(system.count).toBeGreaterThan(0)
      expect(geometry.drawRange.count).toBe(0)
      draw(0, 0.002)
      expect(system.count).toBe(0)
      expect(geometry.drawRange.count).toBe(0)
    } finally {
      system.dispose()
    }
  })
})
