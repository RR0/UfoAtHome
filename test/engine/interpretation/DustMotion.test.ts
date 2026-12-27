import { describe, expect, test } from "vitest"
import { DEFAULT_WEATHER } from "../../../src/engine/model/Weather.js"
import type { SkyEventFrame } from "../../../src/modules/sky-events/SkyEventKind.js"
import { DustCloud } from "../../../src/modules/sky-events/reentries/DustCloud.js"
import { DustMotion } from "../../../src/modules/sky-events/reentries/DustMotion.js"
import type { ReentryJson } from "../../../src/modules/sky-events/reentries/Reentry.js"
import { ReentryDust } from "../../../src/modules/sky-events/reentries/ReentryDust.js"

describe("plume transport", () => {
  const calm = { eastM: 0, northM: 0 }
  test("ascent slows down and stops, with distinct scales for hot and mixed material", () => {
    expect(DustMotion.rise(14, 50, 65)).toBeCloseTo(489, -1)
    expect(DustMotion.rise(80, 180, 65)).toBeCloseTo(4876, -1)
    expect(DustMotion.rise(14, 10000, 65)).toBeCloseTo(910)
    expect(DustMotion.rise(0, 60, 65)).toBe(0)
  })

  test("wind shear is integrated through layers crossed by the rising parcel", () => {
    const levels = [
      { heightM: 30000, eastMS: 0, northMS: -5 },
      { heightM: 30500, eastMS: 10, northMS: -5 }
    ]
    // At 100 ln(2) seconds the parcel reaches the upper layer. Before then
    // the east wind is 20 (1 - exp(-t / 100)) m/s. After that it is 10 m/s.
    const result = DustMotion.drift(levels, 30000, 10, 100, 100, calm)
    expect(result.eastM).toBeCloseTo(1000 * Math.LN2)
    expect(result.northM).toBeCloseTo(-500)
    expect(DustMotion.drift(levels, 30250, 0, 100, 100, calm).eastM).toBe(500)
    expect(DustMotion.drift(levels, 28000, 1, 100, 100, calm).eastM).toBe(0)
    expect(DustMotion.drift(undefined, 28000, 1, 100, 100, calm)).toEqual(calm)
  })

  test("the fallback wind rotates across north and only acts after deposition", () => {
    const windHistory = [350, 10].map((windDirectionDeg, i) => ({
      t: 10000 * i, weather: { ...DEFAULT_WEATHER, windDirectionDeg, windSpeed: 10 }
    }))
    const drift = DustMotion.sceneDrift({ windHistory }, 0, 10000)
    expect(drift.eastM).toBeCloseTo(0)
    expect(drift.northM).toBeGreaterThan(99)
    expect(DustMotion.sceneDrift({ windHistory }, 5000, 10000).eastM).toBeGreaterThan(0)
    expect(DustMotion.sceneDrift({ wind: { eastMS: -4, northMS: 2 } }, 5000, 8000))
      .toEqual({ eastM: -12, northM: 6 })
    expect(DustMotion.move({ lat: 0, lng: 179.99, heightM: 30000 }, 4000, 0, 50).lng).toBeLessThan(-179)
  })
})

describe("a different fireball over the equator", () => {
  const event: ReentryJson = {
    id: "synthetic", type: "fireball", fragments: [],
    track: [{ t: 2000, lat: 0, lng: 0.1, altitudeKm: 35 }, { t: 3500, lat: 0, lng: 0.35, altitudeKm: 35 }],
    dust: [2000, 3500].map(t => ({ t, widthM: 400, opticalDepth: 0.02, riseMS: 5 }))
  }
  const frame = {
    observer: { lat: 0.3, lng: 0, heightM: 50 }, pixelRad: 0.0001, relativeScale: 1,
    sun: { magnitude: -26.74, altitudeDeg: 60, azimuthDeg: 150 },
    air: { transmittanceFromSpace: () => [1, 1, 1] },
    transmittanceFromSpace: () => [1, 1, 1], cloudTransmission: () => 1
  } as unknown as SkyEventFrame

  test("only a warm inclined column separates and a local hot pocket rises faster", () => {
    const columns = (changes: Partial<ReentryJson>) => ReentryDust.columns({ ...event, ...changes }, 50000, frame)
    expect(columns({ dust: undefined })).toEqual([])
    const [left, right, hot] = columns({ dust: event.dust!.map(row => ({ ...row, hotRiseMS: 40 })) })
    expect(left[0].position).not.toEqual(right[0].position)
    expect(hot[0].position.altitudeDeg).toBeGreaterThan(left[0].position.altitudeDeg)
    const [coldA, coldB] = columns({ dust: event.dust!.map(row => ({ ...row, riseMS: 0 })) })
    expect(coldA).toEqual(coldB)
    const [a, b] = columns({ track: event.track.map((row, i) => ({ ...row, lng: 0.1, altitudeKm: 35 - i * 10 })) })
    expect(a).toEqual(b)
  })

  test("winds displace the column independently of playback order and the higher wind takes precedence", () => {
    const windy = { ...frame, wind: { eastMS: 24, northMS: 0 } }
    const still = ReentryDust.columns(event, 50000, frame)
    const moved = ReentryDust.columns(event, 50000, windy)
    expect(moved[0][0].position.distanceKm).toBeGreaterThan(still[0][0].position.distanceKm)
    expect(ReentryDust.columns({ ...event, dustWind: [{ heightM: 35000, eastMS: 0, northMS: 0 }] }, 50000, windy)).toEqual(still)
    ReentryDust.columns(event, 90000, windy)
    expect(ReentryDust.columns(event, 50000, windy)).toEqual(moved)
  })

  test("each illuminated parcel has an independent textured quad, including after resizing and seeking back", () => {
    const cloud = new DustCloud()
    try {
      for (const t of [2100, 50000, 1000]) {
        const columns = ReentryDust.columns(event, t, frame)
        cloud.set(columns, 840)
        const geometry = cloud.mesh.geometry
        expect(geometry.drawRange.count).toBe(6 * columns.flat().length)
        if (!columns.length) continue
        expect(cloud.mesh.material.map).toBeTruthy()
        expect(geometry.getAttribute("position").array.every(Number.isFinite)).toBe(true)
        expect(geometry.getAttribute("color").getX(0)).toBeGreaterThan(0)
        expect(Math.max(...geometry.index!.array.slice(0, 6))).toBeLessThan(4)
      }
    } finally {
      cloud.dispose()
    }
  })
})
