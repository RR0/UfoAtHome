import { describe, expect, test } from "vitest"
import { Instruments } from "../../../src/engine/instrument/Instrument.js"
import { SkyDetection } from "../../../src/render3d/SkyDetection.js"
import { DustSource } from "../../../src/modules/sky-events/reentries/DustSource.js"
import { ReentryDust } from "../../../src/modules/sky-events/reentries/ReentryDust.js"
import { ReentrySighting, type ReentryJson, type ReentryFragment } from "../../../src/modules/sky-events/reentries/Reentry.js"
import type { SkyEventFrame } from "../../../src/modules/sky-events/SkyEventKind.js"

describe("fragment dust", () => {
  const track = [{ t: 0, lat: 0, lng: 0, altitudeKm: 30 }, { t: 2000, lat: 0, lng: 0.2, altitudeKm: 30 }]
  const fragment: ReentryFragment = { absoluteMagnitude: -11, sheds: [], ablation: { massKg: 100 } }
  const fireball: ReentryJson = { id: "synthetic", track, fragments: [fragment] }
  const frame = {
    observer: { lat: 0.1, lng: 0, heightM: 0 }, pixelRad: 0.0001, relativeScale: 1,
    sun: { magnitude: -26.74, altitudeDeg: 60, azimuthDeg: 150 },
    air: { transmittanceFromSpace: () => [1, 1, 1] },
    transmittanceFromSpace: () => [1, 1, 1], cloudTransmission: () => 1
  } as unknown as SkyEventFrame

  test("a camera integrates sunlit dust independently of the stellar cutoff, with optical dilution and cloud cover", () => {
    const dust = [0, 2000].map(t => ({ t, widthM: 16, opticalDepth: 0.02, riseMS: 0 }))
    const event = { ...fireball, dust, fragments: [] }
    const sample = (id: string, limit: number, transmission = 1) => {
      const instrument = Instruments.byId(id)
      const detection = new SkyDetection(instrument, Instruments.fieldOfViewDeg(instrument), undefined,
        instrument.exposureSeconds, limit, () => 270)
      return ReentryDust.columns(event, 3000, { ...frame, detection, cloudTransmission: () => transmission })[0][0]
    }
    for (const id of ["dashcam", "cctv"]) {
      const parcel = sample(id, -8)
      expect(parcel.tint.g).toBeGreaterThan(0)
      expect(parcel.tint.g).toBeCloseTo(sample(id, 6).tint.g)
      expect(sample(id, -8, 0).tint.g).toBe(0)
    }
    expect(sample("dashcam", -8).radiusRad).toBeLessThan(sample("cctv", -8).radiusRad)
    expect(sample("dashcam", -8).tint.g).toBeGreaterThan(sample("cctv", -8).tint.g)
    expect(sample("eye", -8).tint.g).toBeLessThan(sample("eye", 6).tint.g)
  })

  test("the head and dust use the same path, even with lag or a separate track", () => {
    const other = track.map(k => ({ ...k, lat: 0.2, t: 500 + k.t }))
    const event = { ...fireball, fragments: [{ ...fragment, lagS: 0.5 }, { ...fragment, track: other, lagS: 2 }] }
    const sources = DustSource.of(event)
    expect(sources).toHaveLength(2)
    expect(sources[0].start).toBe(500)
    expect(sources[0].at(1000)?.lng).toBeCloseTo(0.05)
    expect(sources[1].at(1000)?.lat).toBeCloseTo(0.2)
    const views = ReentrySighting.viewsAt([event], 1000, frame.observer)
    sources.forEach((s, i) => expect(ReentrySighting.seenFrom(frame.observer, s.at(1000)!)).toEqual(views[i].head))
    expect(ReentryDust.columns(event, 450, frame)).toEqual([])
    const columns = ReentryDust.columns(event, 35000, frame)
    expect(columns).toHaveLength(4)
    for (const i of [0, 2]) expect(columns[i][0].position).not.toEqual(columns[i + 1][0].position)
    expect(ReentryDust.columns(event, 35000, frame)).toEqual(columns)
  })

  test("mass, speed, local density and scattering yield govern deposition without a diameter threshold", () => {
    const load = (densityKgM3: number, massKg = 100, sigma = 0.01, scatteringM2Kg = 100, time = 2000) => {
      const [source] = DustSource.of({ ...fireball, track: [track[0], { ...track[1], t: time }],
        dustAir: [{ heightM: 30000, densityKgM3, temperatureK: 230 }],
        fragments: [{ ...fragment, ablation: { massKg, sigma, scatteringM2Kg } }] })
      const first = source?.profile[0]
      return first ? first.widthM * first.opticalDepth : 0
    }
    expect(load(0)).toBe(0)
    expect(load(0.02, 0)).toBe(0)
    expect(load(0.02, 100, 0)).toBe(0)
    expect(load(0.02, 100, 0.01, 0)).toBe(0)
    expect(load(0.02, 0.001)).toBeGreaterThan(0)
    expect(load(0.02)).toBeGreaterThan(load(0.01))
    expect(load(0.02)).toBeGreaterThan(load(0.02, 5))
    expect(load(0.02)).toBeGreaterThan(load(0.02, 100, 0.01, 100, 4000))
    expect(load(0.02, 100, 0.01, 200)).toBeCloseTo(2 * load(0.02))
  })

  test("temperature changes the estimated width without changing the amount ablated at fixed density", () => {
    const deposit = (temperatureK: number) => DustSource.of({ ...fireball,
      dustAir: [{ heightM: 30000, densityKgM3: 0.02, temperatureK }] })[0].profile[0]
    const cold = deposit(200), warm = deposit(260)
    expect(cold.widthM).toBeGreaterThan(warm.widthM)
    expect(cold.widthM * cold.opticalDepth).toBeCloseTo(warm.widthM * warm.opticalDepth)
  })

  test("the supply can run out before the head goes out, with no dust after exhaustion", () => {
    const [source] = DustSource.of({ ...fireball, fragments: [{ ...fragment, ablation: { massKg: 0.001, sigma: 0.9 } }] })
    expect(source.stop).toBeGreaterThan(0)
    expect(source.stop).toBeLessThan(2000)
    expect(source.profile.at(-1)?.opticalDepth).toBe(0)
  })

  test("a measured deposit overrides the estimate and is cropped to the lifetime of the fragment", () => {
    const dust = [0, 2000].map(t => ({ t, widthM: 20, opticalDepth: 0.002, riseMS: 0 }))
    const event = { ...fireball, fragments: [{ ...fragment, fromT: 400, untilT: 1250, dust }] }
    const [source] = DustSource.of(event)
    expect([source.start, source.stop]).toEqual([400, 1250])
    expect(source.profile).toBe(dust)
    const [a, b] = ReentryDust.columns(event, 30000, frame)
    expect(a).toEqual(b)
  })

  test("a shed piece may leave its own plume without inheriting the entire parent deposit", () => {
    const event = { ...fireball, fragments: [{ ...fragment, ablation: undefined,
      sheds: [{ perS: 1, lifeS: 1, magnitudeDrop: 2, dropBack: 0.1, ablation: { massKg: 1 } }] }] }
    const sources = DustSource.of(event)
    expect(sources).toHaveLength(2)
    expect(sources[0].start).toBeLessThan(sources[1].start)
    expect(sources[0].at(sources[0].stop)).not.toEqual(ReentrySighting.leadAt(event, sources[0].stop))
  })
})
