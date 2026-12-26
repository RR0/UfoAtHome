import { describe, expect, test } from "vitest"
import { Mesh } from "three"
import demo from "../../../public/demo-data/sky-test-chelyabinsk.json"
import { fromSightingJson, type SightingRecordingJson } from "../../../src/engine/persistence/sightingJson.js"
import { Instruments } from "../../../src/engine/instrument/Instrument.js"
import { SkyDetection } from "../../../src/render3d/SkyDetection.js"
import type { SkyEventFrame } from "../../../src/modules/sky-events/SkyEventKind.js"
import { ReentrySighting } from "../../../src/modules/sky-events/reentries/Reentry.js"
import { ReentrySystem } from "../../../src/modules/sky-events/reentries/ReentrySystem.js"
import { DustSource } from "../../../src/modules/sky-events/reentries/DustSource.js"
import { ReentryDust } from "../../../src/modules/sky-events/reentries/ReentryDust.js"

describe("Chelyabinsk", () => {
  const sighting = fromSightingJson(demo as unknown as SightingRecordingJson)
  const events = sighting.skyEvents!.reentries!
  const observer = { lat: 55.1597, lng: 61.4026, heightM: 250 }

  test("the single incoming head breaks into several pieces at the recorded heights", () => {
    expect(ReentrySighting.viewsAt(events, 6500, observer)).toHaveLength(1)
    expect(ReentrySighting.viewsAt(events, 10000, observer).length).toBeGreaterThan(5)
    expect(ReentrySighting.viewsAt(events, 10500, observer).length).toBeGreaterThan(10)
    expect(events[0].fragments[0].trainS).toBe(0.1)
  })

  test("the two reported paths continue below 27 km with separate deposits and extinction times", () => {
    const [collective, first, second] = DustSource.of(events[0])
    expect(collective.stop).toBeLessThan(first.stop)
    expect(first.start).toBe(second.start)
    expect(first.at(first.start)).toEqual(second.at(second.start))
    expect(second.at(10360)?.lng).toBeCloseTo(61.125, 3)
    expect(second.at(second.stop)?.heightM).toBe(18000)
    expect(first.at(second.stop)!.lat).toBeGreaterThan(second.at(second.stop)!.lat)
    expect(first.at(first.stop)?.heightM).toBe(13600)
    expect(first.stop).toBeGreaterThan(second.stop)
    expect(ReentrySighting.viewsAt(events, 12500, observer).some(view => view.fragmentId === "piece-2")).toBe(false)
    expect(ReentrySighting.leadAt(events[0], 9200)?.heightM).toBe(29700)
  })

  test("dust remains after extinction only where lit and above the horizon", () => {
    const samples = (altitudeDeg: number, t: number) => ReentryDust.columns(events[0], t, {
      observer, pixelRad: 0.001, relativeScale: 1,
      sun: { magnitude: -26.74, altitudeDeg, azimuthDeg: 160 },
      air: { transmittanceFromSpace: () => [1, 1, 1] },
      transmittanceFromSpace: () => [1, 1, 1], cloudTransmission: () => 1
    } as unknown as SkyEventFrame).flat()
    expect(samples(10, -1)).toHaveLength(0)
    expect(ReentrySighting.viewsAt(events, 17000, observer)).toHaveLength(0)
    expect(samples(10, 17000).some(row => row.tint.g > 0)).toBe(true)
    expect(samples(-30, 17000).every(row => row.tint.g === 0)).toBe(true)
  })

  test("the edges of adjoining luminous train segments meet without gaps", () => {
    const system = new ReentrySystem()
    const [piece] = ReentrySighting.viewsAt(events, 8000, observer)
    try {
      system.set([piece], 6, () => 1, () => [1e-4, 1e-4, 1e-4], 0.002)
      const mesh = system.object.children.find(child => child instanceof Mesh) as Mesh
      const points = mesh.geometry.getAttribute("position")
      expect(piece.train.length).toBeGreaterThan(2)
      expect(mesh.geometry.drawRange.count).toBe((piece.train.length - 1) * 24)
      expect(points.array.slice(0, 15).some(value => value !== 0)).toBe(true)
      // Five vertices in each cross-section, two sections per segment.
      for (let i = 5; i < (piece.train.length - 2) * 10; i += 10) {
        expect(points.array.slice(3 * i, 3 * (i + 5))).toEqual(points.array.slice(3 * (i + 5), 3 * (i + 10)))
      }
    } finally {
      system.dispose()
    }
  })

  test("motion alone can take a marginal head below threshold at fixed brightness and sky", () => {
    const [piece] = ReentrySighting.viewsAt(events, 8000, observer)
    const detection = new SkyDetection(Instruments.default, 70, undefined, undefined, 6, () => 0.001)
    const flux = 2 * detection.headLimitLux(piece.head.altitudeDeg, 0)
    const system = new ReentrySystem()
    try {
      const draw = (moving: boolean) => system.set([{ ...piece, color: "#ffffff", trainLightRatio: 0,
        motion: moving ? piece.motion : undefined }], 6, () => 1, () => [flux, flux, flux], 0.002, detection)
      draw(false)
      expect(system.count).toBe(1)
      draw(true)
      expect(system.count).toBe(0)
    } finally {
      system.dispose()
    }
  })

  test("a visible wake survives an occulted head, while a weak wake can disappear alone", () => {
    const [piece] = ReentrySighting.viewsAt(events, 8000, observer)
    const detection = new SkyDetection(Instruments.default, 70, undefined, undefined, 6, () => 0.001)
    const system = new ReentrySystem()
    const mesh = system.object.children.find(child => child instanceof Mesh) as Mesh
    try {
      system.set([piece], 6, p => p === piece.head ? 0 : 1, () => [1e-3, 1e-3, 1e-3], 0.002, detection)
      expect(system.count).toBe(0)
      expect(mesh.geometry.drawRange.count).toBeGreaterThan(0)
      expect(system.hasLight).toBe(true)
      const visibleSegments = mesh.geometry.drawRange.count
      system.set([piece], 6, p => p === piece.head ? 0 : 1, () => [1e-3, 1e-3, 1e-3], 0.00002, detection)
      expect(mesh.geometry.drawRange.count).toBe(visibleSegments)
      system.set([{ ...piece, trainLightRatio: 1e-10 }], 6, () => 1, () => [1e-3, 1e-3, 1e-3], 0.002, detection)
      expect(system.count).toBe(1)
      expect(mesh.geometry.drawRange.count).toBe(0)
      system.set([], 6, () => 1, () => [0, 0, 0], 0.002, detection)
      expect(system.hasLight).toBe(false)
    } finally {
      system.dispose()
    }
  })
})
