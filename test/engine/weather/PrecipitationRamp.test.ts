import { describe, expect, it } from "vitest"
import { PrecipitationRamp } from "../../../src/engine/weather/PrecipitationRamp.js"
import { resolveActualWeatherAt, type Sighting } from "../../../src/engine/model/Sighting.js"
import { WeatherTrack } from "../../../src/engine/model/WeatherTrack.js"
import { DEFAULT_WEATHER } from "../../../src/engine/model/Weather.js"
import type { Weather } from "../../../src/engine/model/Weather.js"

/** How much is falling: the kind of rain times how much of it has started. */
const falling = (weather: Weather) => weather.precipitationIntensity * (weather.precipitationAmount ?? 1)

const dry: Weather = { ...DEFAULT_WEATHER, precipitationType: "none", precipitationIntensity: 0 }
const rain = (intensity: number): Weather => ({ ...DEFAULT_WEATHER, precipitationType: "rain", precipitationIntensity: intensity })

describe("PrecipitationRamp", () => {
  it("starts a shower where the recording starts it, with its first drops, and not all at once", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, dry)
    track.addKeyframe(11_900, dry)
    track.addKeyframe(12_000, rain(0.5))
    track.addKeyframe(30_000, rain(0.5))
    expect(track.getActualWeatherAt(11_000)!.precipitationType).toBe("none")
    const start = track.getActualWeatherAt(12_000)!
    expect(start.precipitationType).toBe("rain")
    expect(falling(start)).toBeLessThan(0.01)
    // A few drops of the shower, not a drizzle: the rain itself is the stated one from the start.
    expect(start.precipitationIntensity).toBe(0.5)
    expect(falling(track.getActualWeatherAt(16_900)!)).toBeCloseTo(0.25, 2)
    expect(falling(track.getActualWeatherAt(21_900)!)).toBeCloseTo(0.5, 2)
    expect(falling(track.getActualWeatherAt(28_000)!)).toBeCloseTo(0.5, 5)
  })

  it("follows a change the keyframes already spread over longer than rain needs, exactly", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, rain(0))
    track.addKeyframe(60_000, rain(0.6))
    expect(falling(track.getActualWeatherAt(30_000)!)).toBeCloseTo(0.3, 5)
  })

  it("lets rain end with its last drop, then stops calling it rain", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, rain(0.4))
    track.addKeyframe(1_000, dry)
    track.addKeyframe(20_000, dry)
    const ending = track.getActualWeatherAt(4_000)!
    expect(ending.precipitationType).toBe("rain")
    expect(falling(ending)).toBeCloseTo(0.2, 2)
    expect(track.getActualWeatherAt(10_000)!.precipitationType).toBe("none")
  })

  it("leaves what the recording states untouched, for the editors that write it back", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, dry)
    track.addKeyframe(1_000, rain(1))
    expect(track.getInterpolatedWeatherAt(1_000)!.precipitationIntensity).toBe(1)
  })

  it("keeps settling after the last keyframe instead of jumping to it", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, dry)
    track.addKeyframe(1_000, rain(1))
    // The shower starts where its stretch does, at 0, and climbs at the rain's own rate.
    expect(falling(track.getActualWeatherAt(11_000)!)).toBeCloseTo(0.55, 2)
    expect(falling(track.getActualWeatherAt(40_000)!)).toBe(1)
  })

  it("follows in closed form, whatever the length of the stretch", () => {
    expect(PrecipitationRamp.follow(0, 0, 1, 7200, 3600)).toBeCloseTo(0.5, 5)
    expect(PrecipitationRamp.follow(0, 1, 1, 0.1, 10)).toBeCloseTo(0.5, 5)
  })
})

describe("Ground deposits", () => {
  const snow: Weather = { ...dry, precipitationType: "snow", precipitationIntensity: .5, snowCover: .1, snowAccumulation: 6 }

  it("uses elapsed recording time, including seeks, without writing the deposit into the track", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, snow)
    expect(track.getActualWeatherAt(1_800_000)?.snowCover).toBe(1)
    expect(track.getActualWeatherAt(30_000)?.snowCover).toBeCloseTo(.115)
    expect(track.getActualWeatherAt(30_000)?.snowCover).toBeCloseTo(.115)
    expect(track.getInterpolatedWeatherAt(30_000)?.snowCover).toBe(.1)
    expect(track.toJSON().keyframes[0].weather.snowCover).toBe(.1)
    track.addKeyframe(0, { ...snow, snowAccumulation: 0 })
    expect(track.getActualWeatherAt(180_000)?.snowCover).toBe(.1)
  })

  it("also covers the ground in older recordings with a single static weather", () => {
    const sighting = { weather: snow, weatherTrack: new WeatherTrack() } as Sighting
    expect(resolveActualWeatherAt(sighting, 30_000).snowCover).toBeCloseTo(.115)
    expect(resolveActualWeatherAt(sighting, 0).snowCover).toBe(.1)
  })

  it("starts melting at the chosen keyframe and respects the limits within a phase", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, { ...snow, snowCover: 0, precipitationIntensity: 0, snowMelt: 3 })
    track.addKeyframe(60_000, { ...snow, snowCover: 0, precipitationIntensity: 1, snowMelt: 0 })
    // The ground stays bare for 30 s. The net rate then rises from 0 to 3 points/min.
    expect(track.getActualWeatherAt(30_000)?.snowCover).toBe(0)
    expect(track.getActualWeatherAt(60_000)?.snowCover).toBeCloseTo(.0075, 6)
    expect(track.getActualWeatherAt(90_000)?.snowCover).toBeCloseTo(.0375, 6)
  })

  it("keeps hail after its last bounce and melts each deposit independently even in dry weather", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, { ...dry, precipitationType: "hail", precipitationIntensity: 1, hailAccumulation: 12,
      snowCover: .6, snowMelt: 12 })
    track.addKeyframe(20_000, dry)
    track.addKeyframe(60_000, { ...dry, hailMelt: 2, snowMelt: 0 })
    const restored = WeatherTrack.fromJSON(JSON.parse(JSON.stringify(track)))
    expect(restored.getActualWeatherAt(60_000)?.hailCover).toBeCloseTo(.02, 6)
    expect(restored.getActualWeatherAt(90_000)?.hailCover).toBeCloseTo(.01, 6)
    expect(restored.getActualWeatherAt(150_000)?.hailCover ?? 0).toBe(0)
    expect(restored.getActualWeatherAt(150_000)?.snowCover).toBeCloseTo(.48)
    expect(restored.getActualWeatherAt(20_000)?.hailCover).toBeCloseTo(.02, 6)
  })

  it("melts pre-existing deposits without restoring them at repeated weather reports", () => {
    const track = new WeatherTrack()
    const warm = { ...dry, snowCover: .5, hailCover: .3, snowMelt: 20, hailMelt: 30 }
    track.addKeyframe(0, warm)
    track.addKeyframe(30_000, warm)
    expect(track.getActualWeatherAt(60_000)?.snowCover).toBeCloseTo(.3)
    expect(track.getActualWeatherAt(60_000)?.hailCover).toBeCloseTo(0)
    expect(track.getActualWeatherAt(180_000)?.snowCover).toBe(0)
    expect(track.getInterpolatedWeatherAt(180_000)?.snowCover).toBe(.5)
  })

  it.each(["snow", "hail"] as const)("limits %s deposits by actual impacts, footprint, duration and retention", kind => {
    const cover = (intensity: number, size: number, limit: number) => {
      const track = new WeatherTrack()
      track.addKeyframe(0, { ...dry, precipitationType: kind, precipitationIntensity: intensity, precipitationSize: size,
        snowAccumulation: limit, hailAccumulation: limit })
      return track.getActualWeatherAt(10_000)?.[kind === "snow" ? "snowCover" : "hailCover"] ?? 0
    }
    const maximum = cover(1, .5, 1200)
    expect(maximum).toBeGreaterThan(.01)
    expect(maximum).toBeLessThan(.03)
    expect(cover(.5, .5, 1200)).toBeCloseTo(maximum / 2, 8)
    expect(cover(1, 0, 1200)).toBeCloseTo(maximum / 4, 8)
    expect(cover(1, .5, 2)).toBeCloseTo(2 / 600, 8)
    expect(cover(1, .5, 0)).toBe(0)
    expect(cover(0, .5, 1200)).toBe(0)
  })

  it("leaves nothing new once the rendered count reaches zero, even during a rapid intensity change", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, snow)
    track.addKeyframe(1000, { ...snow, precipitationIntensity: 0 })
    expect(track.getActualWeatherAt(9000)?.snowCover).toBeCloseTo(.10025, 8)
  })

  it("integrates changing footprints without moving a previous deposit on a seek", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, { ...snow, precipitationSize: 1, snowAccumulation: 500 })
    track.addKeyframe(60_000, { ...snow, precipitationSize: 0, snowAccumulation: 500 })
    const last = track.getActualWeatherAt(60_000)!.snowCover!
    const middle = track.getActualWeatherAt(30_000)!.snowCover!
    expect(last).toBeGreaterThan(middle)
    expect(last - middle).toBeLessThan(middle - .1)
    expect(track.getActualWeatherAt(60_000)!.snowCover).toBe(last)
  })

  it("feeds pools from both stores, evaporates after depletion, and never changes stated water", () => {
    const track = new WeatherTrack()
    const warm = { ...dry, snowCover: .4, hailCover: .1, snowMelt: 20, hailMelt: 20, puddles: .1, puddleEvaporation: 10 }
    track.addKeyframe(0, warm)
    track.addKeyframe(90_000, warm)
    expect(track.getActualWeatherAt(30_000)?.puddles).toBeCloseTo(.25, 8)
    expect(track.getActualWeatherAt(60_000)?.puddles).toBeCloseTo(.3, 8)
    expect(track.getActualWeatherAt(120_000)?.puddles).toBeCloseTo(.4, 8)
    expect(track.getActualWeatherAt(420_000)?.puddles).toBe(0)
    expect(track.getActualWeatherAt(30_000)?.puddles).toBeCloseTo(.25, 8)
    expect(track.getInterpolatedWeatherAt(60_000)?.puddles).toBe(.1)
    expect(resolveActualWeatherAt({ weatherTrack: new WeatherTrack(), weather: warm } as Sighting, 120_000).puddles).toBeCloseTo(.4, 8)
  })

  it("keeps the origins of meltwater through evaporation and seeking, only during playback", () => {
    const track = new WeatherTrack()
    const warm = { ...dry, snowCover: .4, hailCover: .2, snowMelt: 20, hailMelt: 10, puddles: .1 }
    track.addKeyframe(0, warm)
    track.addKeyframe(60_000, { ...dry, snowMelt: 0, hailMelt: 0, puddles: .1, puddleEvaporation: 20 })
    const melting = track.getActualWeatherAt(60_000)!
    expect(melting.puddles).toBeCloseTo(.4, 8)
    expect(melting.snowWater).toBeCloseTo(.2, 8)
    expect(melting.hailWater).toBeCloseTo(.1, 8)
    const drying = track.getActualWeatherAt(120_000)!
    expect(drying.puddles).toBeCloseTo(.2, 8)
    expect(drying.snowWater).toBeCloseTo(.1, 8)
    expect(drying.hailWater).toBeCloseTo(.05, 8)
    expect(track.getActualWeatherAt(200_000)).toMatchObject({ puddles: 0, snowWater: 0, hailWater: 0 })
    expect(track.getActualWeatherAt(60_000)).toEqual(melting)
    expect(track.getInterpolatedWeatherAt(60_000)).not.toHaveProperty("snowWater")
    expect(JSON.stringify(track.toJSON())).not.toMatch(/snowWater|hailWater/)
    const legacy = resolveActualWeatherAt({ weatherTrack: new WeatherTrack(), weather: warm } as Sighting, 60_000)
    expect(legacy.snowWater).toBeCloseTo(.2, 8)
    expect(legacy.hailWater).toBeCloseTo(.1, 8)
  })

  it("never creates water on bare ground or evaporates more than is available", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, { ...dry, snowMelt: 10, hailMelt: 30, puddles: 0, puddleEvaporation: 5 })
    expect(track.getActualWeatherAt(3600_000)?.puddles).toBe(0)
    track.addKeyframe(0, { ...snow, snowCover: 0, snowMelt: 20, puddleEvaporation: 1 })
    expect(track.getActualWeatherAt(60_000)?.puddles).toBeCloseTo(.02, 8)
    expect(track.getActualWeatherAt(60_000)?.snowCover).toBe(0)
  })

  it("holds meltwater through a dry report until evaporation is enabled", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, { ...dry, snowCover: .3, snowMelt: 30 })
    track.addKeyframe(90_000, { ...dry, puddleEvaporation: 15 })
    expect(track.getActualWeatherAt(90_000)?.puddles).toBeCloseTo(.3, 8)
    expect(track.getActualWeatherAt(150_000)?.puddles).toBeCloseTo(.15, 8)
    expect(track.getActualWeatherAt(240_000)?.puddles ?? 0).toBe(0)
  })

  it("counts the last flakes, holds the layer across dry reports and adds nothing for rain", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, snow)
    track.addKeyframe(1_000, dry)
    track.addKeyframe(20_000, dry)
    track.addKeyframe(40_000, rain(1))
    // At 0.05 per second, the shower takes ten seconds to stop.
    expect(track.getActualWeatherAt(10_000)?.snowCover).toBeCloseTo(.1025, 6)
    expect(track.getActualWeatherAt(100_000)?.snowCover).toBeCloseTo(.1025, 6)
    expect(track.toJSON().keyframes[1].weather.snowCover).toBeUndefined()
  })

  it("respects zero throughout the onset and tail, and defaults to five points per minute", () => {
    const track = new WeatherTrack()
    track.addKeyframe(0, dry)
    track.addKeyframe(20_000, { ...snow, snowAccumulation: 0 })
    track.addKeyframe(21_000, dry)
    expect(track.getActualWeatherAt(90_000)?.snowCover).toBe(.1)
    track.clear()
    track.addKeyframe(0, { ...dry, precipitationType: "snow", precipitationIntensity: 1 })
    expect(track.getActualWeatherAt(60_000)?.snowCover).toBeCloseTo(.05)
  })
})
