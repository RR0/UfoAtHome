import { describe, expect, it, vi } from "vitest"
import { OpenMeteoWeatherProvider } from "../../src/modules/providers/weather/OpenMeteoWeatherProvider.js"

/** One hour of Open-Meteo's real archive shape (field names and units verified against a live
 * 1965-07-01 Valensole request), with every value overridable per test. */
function hourly(overrides: Record<string, number> = {}): Record<string, unknown> {
  const values = {
    cloud_cover: 0,
    cloud_cover_low: 0,
    cloud_cover_mid: 0,
    cloud_cover_high: 0,
    precipitation: 0,
    snowfall: 0,
    weather_code: 0,
    wind_speed_10m: 0,
    wind_direction_10m: 0,
    temperature_2m: 15,
    dew_point_2m: 10,
    ...overrides
  }
  return {
    time: ["1965-07-01T04:00", "1965-07-01T05:00"],
    ...Object.fromEntries(Object.entries(values).map(([field, value]) => [field, [value, value]]))
  }
}

function providerReturning(hourlyValues: Record<string, unknown>): {
  provider: OpenMeteoWeatherProvider
  fetchMock: ReturnType<typeof vi.fn>
} {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ hourly: hourlyValues }) })
  return { provider: new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch }), fetchMock }
}

const AT_04 = new Date(Date.UTC(1965, 6, 1, 4, 0))

describe("OpenMeteoWeatherProvider", () => {
  it("asks the archive for the right place, day and units", async () => {
    const { provider, fetchMock } = providerReturning(hourly())
    await provider.getWeather({ points: [{ lat: 43.837, lng: 5.983, time: AT_04 }] })

    const url = fetchMock.mock.calls[0][0] as string
    expect(url).toContain("latitude=43.837")
    expect(url).toContain("longitude=5.983")
    expect(url).toContain("start_date=1965-07-01")
    expect(url).toContain("end_date=1965-07-01")
    // Weather.windSpeed is m/s — asking for the right unit beats converting km/h later.
    expect(url).toContain("wind_speed_unit=ms")
    expect(url).toContain("timezone=UTC")
  })

  it("reports the record it used as the source, request URL included", async () => {
    const { provider } = providerReturning(hourly())
    const observation = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })

    // The service's best match, which for 1965 is ERA5 (and ERA5-Land for the temperatures).
    expect(observation?.source.id).toBe("open-meteo-best-match")
    expect(observation?.source.name).toBe("ERA5 and ERA5-Land (Open-Meteo best match)")
    // The exact request, so the claim stays checkable rather than merely asserted.
    expect(observation?.source.url).toContain("start_date=1965-07-01")
  })

  it("has no record before ERA5's own 1940 epoch, and doesn't even ask", async () => {
    const { provider, fetchMock } = providerReturning(hourly())
    const observation = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: new Date(Date.UTC(1933, 5, 1, 4)) }] })

    expect(observation).toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("treats an archive error payload as 'no record', not as a broken lookup", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ error: true, reason: "Invalid date" }) })
    const provider = new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch })

    await expect(provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })).resolves.toBeUndefined()
  })

  it("throws on an HTTP failure — 'we couldn't ask' is not 'there is nothing to find'", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 503 })
    const provider = new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch })

    await expect(provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })).rejects.toThrow("503")
  })

  it("asks once per distinct query, however often the recorder re-asks", async () => {
    const { provider, fetchMock } = providerReturning(hourly())
    await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })
    await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("reads percentages as fractions and m/s as-is", async () => {
    const { provider } = providerReturning(hourly({ cloud_cover: 40, wind_speed_10m: 3.5 }))
    const observation = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })

    expect(observation?.samples[0].weather.cloudCover).toBeCloseTo(0.4)
    expect(observation?.samples[0].weather.windSpeed).toBe(3.5)
  })

  it("turns the record's 'wind from' into this project's 'wind toward'", async () => {
    const { provider } = providerReturning(hourly({ wind_direction_10m: 270 }))
    const observation = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })

    // A westerly (from 270) blows eastward — see Weather.windDirectionDeg.
    expect(observation?.samples[0].weather.windDirectionDeg).toBe(90)
  })

  it("reads a thunderstorm code as a storm", async () => {
    const { provider } = providerReturning(hourly({ weather_code: 95 }))
    const observation = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })

    expect(observation?.samples[0].weather.storm).toBe(true)
  })

  it("distinguishes rain, snow and hail", async () => {
    const rain = await providerReturning(hourly({ precipitation: 2 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })
    const snow = await providerReturning(hourly({ precipitation: 2, snowfall: 1.5 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })
    const hail = await providerReturning(hourly({ precipitation: 2, weather_code: 96 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })
    const dry = await providerReturning(hourly()).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })

    expect(rain?.samples[0].weather.precipitationType).toBe("rain")
    expect(snow?.samples[0].weather.precipitationType).toBe("snow")
    expect(hail?.samples[0].weather.precipitationType).toBe("hail")
    expect(dry?.samples[0].weather.precipitationType).toBe("none")
    expect(dry?.samples[0].weather.precipitationIntensity).toBe(0)
  })

  it("scales precipitation intensity with the rate, saturating at heavy rain", async () => {
    const light = await providerReturning(hourly({ precipitation: 0.5 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })
    const heavy = await providerReturning(hourly({ precipitation: 20 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })

    const lightIntensity = light!.samples[0].weather.precipitationIntensity
    expect(lightIntensity).toBeGreaterThan(0)
    expect(lightIntensity).toBeLessThan(0.5)
    expect(heavy?.samples[0].weather.precipitationIntensity).toBe(1)
  })

  it("darkens a low deck more than the same amount of cirrus", async () => {
    const low = await providerReturning(hourly({ cloud_cover: 90, cloud_cover_low: 90 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })
    const high = await providerReturning(hourly({ cloud_cover: 90, cloud_cover_high: 90 })).provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] })

    expect(low!.samples[0].weather.cloudDarkness).toBeGreaterThan(high!.samples[0].weather.cloudDarkness)
  })

  it("leaves a clear sky with no darkness and no deck altitude to place", async () => {
    const { provider } = providerReturning(hourly())
    const weather = (await provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] }))!.samples[0].weather

    expect(weather.cloudDarkness).toBe(0)
    expect(weather.cloudBaseM).toBeUndefined()
  })

  it("puts a low deck at the condensation level the temperature/dew-point spread implies", async () => {
    const { provider } = providerReturning(hourly({ cloud_cover: 80, cloud_cover_low: 80, temperature_2m: 20, dew_point_2m: 12 }))
    const weather = (await provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] }))!.samples[0].weather

    // Espy: ~125 m per degree of spread, 8 degrees here.
    expect(weather.cloudBaseM).toBe(1000)
  })

  it("puts a cirrus-only sky high up, whatever the surface spread says", async () => {
    const { provider } = providerReturning(hourly({ cloud_cover: 60, cloud_cover_high: 60, temperature_2m: 20, dew_point_2m: 19 }))
    const weather = (await provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] }))!.samples[0].weather

    expect(weather.cloudBaseM).toBeGreaterThan(5000)
  })

  it("describes the lowest deck holding a real share of the sky, not the biggest one", async () => {
    const { provider } = providerReturning(
      hourly({ cloud_cover: 95, cloud_cover_low: 30, cloud_cover_high: 90, temperature_2m: 20, dew_point_2m: 16 })
    )
    const weather = (await provider.getWeather({ points: [{ lat: 0, lng: 0, time: AT_04 }] }))!.samples[0].weather

    // What a observer under it would describe is the 30% deck overhead, not the cirrus above it.
    expect(weather.cloudBaseM).toBe(500)
  })

  it("reads BETWEEN the hours the record states, so a short sighting still has weather that moves", async () => {
    const { provider } = providerReturning({
      time: ["1965-07-01T04:00", "1965-07-01T05:00"],
      cloud_cover: [10, 90],
      cloud_cover_low: [0, 0],
      cloud_cover_mid: [0, 0],
      cloud_cover_high: [10, 90],
      precipitation: [0, 0],
      snowfall: [0, 0],
      weather_code: [0, 0],
      wind_speed_10m: [0, 0],
      wind_direction_10m: [0, 0],
      temperature_2m: [15, 15],
      dew_point_2m: [10, 10]
    })
    const observation = await provider.getWeather({ points: [{ lat: 0, lng: 0, time: new Date(Date.UTC(1965, 6, 1, 4, 12)) }, { lat: 0, lng: 0, time: new Date(Date.UTC(1965, 6, 1, 4, 51)) }] })

    // 04:12 is a fifth of the way from the 10% row to the 90% one; 04:51 is 85% of the way.
    expect(observation?.samples[0].weather.cloudCover).toBeCloseTo(0.26)
    expect(observation?.samples[1].weather.cloudCover).toBeCloseTo(0.78)
  })

  it("holds the WMO code from the nearer hour rather than averaging a category", async () => {
    const { provider } = providerReturning({
      ...hourly(),
      weather_code: [0, 95]
    })
    const observation = await provider.getWeather({ points: [{ lat: 0, lng: 0, time: new Date(Date.UTC(1965, 6, 1, 4, 20)) }, { lat: 0, lng: 0, time: new Date(Date.UTC(1965, 6, 1, 4, 40)) }] })

    expect(observation?.samples[0].weather.storm).toBe(false)
    expect(observation?.samples[1].weather.storm).toBe(true)
  })

  it("takes the shortest arc when the wind bearing wraps past north", async () => {
    const { provider } = providerReturning({ ...hourly(), wind_direction_10m: [350, 10] })
    const observation = await provider.getWeather({ points: [{ lat: 0, lng: 0, time: new Date(Date.UTC(1965, 6, 1, 4, 30)) }] })

    // Halfway from 350 to 10 is 0 (through north), not 180. Stored as "blows toward", so +180.
    expect(observation?.samples[0].weather.windDirectionDeg).toBeCloseTo(180)
  })

  it("asks about every grid cell a moving observer passed through, in one request", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([{ hourly: hourly({ cloud_cover: 10 }) }, { hourly: hourly({ cloud_cover: 90 }) }])
    })
    const provider = new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch })
    const observation = await provider.getWeather({
      points: [
        { lat: 32.379, lng: -86.308, time: AT_04 },
        { lat: 33.749, lng: -84.388, time: AT_04 }
      ]
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const url = fetchMock.mock.calls[0][0] as string
    expect(url).toContain("latitude=32.379%2C33.749")
    expect(observation?.samples[0].weather.cloudCover).toBeCloseTo(0.1)
    expect(observation?.samples[1].weather.cloudCover).toBeCloseTo(0.9)
  })

  it("asks once for a observer who never left one grid cell", async () => {
    const { provider, fetchMock } = providerReturning(hourly())
    // ~1 km apart: ERA5 has exactly one answer for both, so asking twice would be waste.
    await provider.getWeather({
      points: [
        { lat: 43.837, lng: 5.983, time: AT_04 },
        { lat: 43.845, lng: 5.99, time: AT_04 }
      ]
    })

    const url = fetchMock.mock.calls[0][0] as string
    expect(url).toContain("latitude=43.837&")
    expect(url).not.toContain("43.845")
  })

  it("has no record when the response doesn't reach the requested hour", async () => {
    const { provider } = providerReturning(hourly())
    const observation = await provider.getWeather({ points: [{ lat: 0, lng: 0, time: new Date(Date.UTC(1965, 6, 1, 20)) }] })

    expect(observation).toBeUndefined()
  })
  it("preserves the three reported cloud bands as renderable weather layers", async () => {
    const { provider } = providerReturning(hourly({ cloud_cover: 80, cloud_cover_low: 20, cloud_cover_mid: 60, cloud_cover_high: 40 }))
    const result = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })
    const layers = result!.samples[0].weather.cloudLayers!
    expect(layers.map(layer => layer.coverage)).toEqual([0.2, 0.6, 0.4])
    expect(layers.map(layer => layer.id)).toEqual(["record-low", "record-mid", "record-high"])
    expect(layers[1].baseM).toBe(3500)
    expect(layers[2].baseM).toBe(8000)
    expect(layers.every(layer => layer.instances === undefined && layer.windSpeed === undefined)).toBe(true)
  })

  // The cache held the observation computed for the FIRST hour asked of a given place and day, and handed it
  // back for every other: moving an observation from noon to seven in the morning left the clouds as they were.
  it("answers each hour of a day it has already fetched with that hour's own record", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        hourly: {
          ...hourly(),
          cloud_cover_mid: [10, 90],
          cloud_cover_high: [0, 50]
        }
      })
    })
    const provider = new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch })
    const at = (hour: number) => new Date(Date.UTC(1965, 6, 1, hour, 0))
    const mid = async (hour: number) => (await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: at(hour) }] }))!
      .samples[0].weather.cloudLayers![1].coverage

    expect(await mid(4)).toBeCloseTo(0.1, 5)
    expect(await mid(5)).toBeCloseTo(0.9, 5)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  // ERA5 trails the present by days, and until it has caught up it can say a very different thing from the
  // forecast model's analysis of the same hours (Nanterre, 3 October 2026, 15:15 UTC: 28% middle cloud in ERA5,
  // 88% in the forecast, under a sky that was in fact closed).
  describe("for the last days, which ERA5 has not caught up with", () => {
    const NOW = new Date(Date.UTC(2026, 9, 3, 15, 30))
    const recent = (days: number) => new Date(NOW.getTime() - days * 86_400_000)

    function recentProvider() {
      const day = (date: Date) => date.toISOString().slice(0, 10)
      const fetchMock = vi.fn().mockImplementation((url: string) => {
        const date = new URL(url).searchParams.get("start_date")!
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ hourly: { ...hourly(), time: [`${date}T00:00`, `${date}T23:00`] } })
        })
      })
      const provider = new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch, now: () => NOW })
      return { provider, fetchMock, day }
    }

    it("reads the forecast model's analysis, and says so", async () => {
      const { provider, fetchMock } = recentProvider()
      const observation = await provider.getWeather({ points: [{ lat: 48.9, lng: 2.2, time: recent(0) }] })
      const url = fetchMock.mock.calls[0][0] as string
      expect(url).toContain("https://api.open-meteo.com/v1/forecast?")
      expect(url).toContain("start_date=2026-10-03")
      expect(url).toContain("wind_speed_unit=ms")
      expect(url).toContain("timezone=UTC")
      expect(observation?.source.id).toBe("open-meteo-forecast")
      expect(observation?.source.name).toContain("forecast")
      expect(observation?.source.url).toBe(url)
    })

    it("still reads the forecast four days back", async () => {
      const { provider, fetchMock } = recentProvider()
      await provider.getWeather({ points: [{ lat: 48.9, lng: 2.2, time: recent(4) }] })
      expect(fetchMock.mock.calls[0][0]).toContain("api.open-meteo.com/v1/forecast")
    })

    it("goes back to the archive once it has caught up", async () => {
      const { provider, fetchMock } = recentProvider()
      const observation = await provider.getWeather({ points: [{ lat: 48.9, lng: 2.2, time: recent(6) }] })
      expect(fetchMock.mock.calls[0][0]).toContain("archive-api.open-meteo.com/v1/archive")
      expect(observation?.source.id).toBe("open-meteo-best-match")
      expect(observation?.source.name).toBe("ECMWF IFS (Open-Meteo best match)")
    })

    it("reads the forecast for ERA5 too, which has no model to choose there", async () => {
      const fetchMock = vi.fn().mockImplementation((url: string) => {
        const date = new URL(url).searchParams.get("start_date")!
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly: { ...hourly(), time: [`${date}T00:00`, `${date}T23:00`] } }) })
      })
      const provider = new OpenMeteoWeatherProvider({ model: "era5", fetchImpl: fetchMock as unknown as typeof fetch, now: () => NOW })
      const observation = await provider.getWeather({ points: [{ lat: 48.9, lng: 2.2, time: recent(0) }] })
      expect(fetchMock.mock.calls[0][0]).not.toContain("models=")
      expect(observation?.source.id).toBe("open-meteo-forecast")
    })

    it("treats a date the forecast no longer holds as 'no record'", async () => {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ error: true, reason: "out of allowed range" }) })
      const provider = new OpenMeteoWeatherProvider({ fetchImpl: fetchMock as unknown as typeof fetch, now: () => NOW })
      await expect(provider.getWeather({ points: [{ lat: 48.9, lng: 2.2, time: recent(0) }] })).resolves.toBeUndefined()
    })
  })

  it("keeps clear bands at zero instead of inserting default cloud coverage", async () => {
    const { provider } = providerReturning(hourly())
    const result = await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] })
    expect(result!.samples[0].weather.cloudLayers!.map(layer => layer.coverage)).toEqual([0, 0, 0])
  })

  describe("models", () => {
    const AT_2025 = new Date(Date.UTC(2025, 6, 29, 20, 22))
    const modelProvider = (model?: "best_match" | "era5") => {
      const fetchMock = vi.fn().mockImplementation((url: string) => {
        const date = new URL(url).searchParams.get("start_date")!
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly: { ...hourly(), time: [`${date}T00:00`, `${date}T23:00`] } }) })
      })
      return { provider: new OpenMeteoWeatherProvider({ model, fetchImpl: fetchMock as unknown as typeof fetch }), fetchMock }
    }

    it("asks the best match as the service's own default, with no model named", async () => {
      const { provider, fetchMock } = modelProvider()
      const observation = await provider.getWeather({ points: [{ lat: 28.82, lng: 48.78, time: AT_2025 }] })

      expect(fetchMock.mock.calls[0][0]).not.toContain("models=")
      expect(observation?.source).toMatchObject({ id: "open-meteo-best-match", name: "ECMWF IFS (Open-Meteo best match)" })
    })

    it("names the best match's model for the date: ERA5 before 2017, ECMWF IFS from it", async () => {
      const { provider } = modelProvider("best_match")
      const before = await provider.getWeather({ points: [{ lat: 48.85, lng: 2.35, time: new Date(Date.UTC(2016, 11, 31, 12)) }] })
      const after = await provider.getWeather({ points: [{ lat: 48.85, lng: 2.35, time: new Date(Date.UTC(2017, 0, 1, 12)) }] })

      expect(before?.source.name).toBe("ERA5 and ERA5-Land (Open-Meteo best match)")
      expect(after?.source.name).toBe("ECMWF IFS (Open-Meteo best match)")
    })

    it("asks ERA5 by name, and credits it", async () => {
      const { provider, fetchMock } = modelProvider("era5")
      const observation = await provider.getWeather({ points: [{ lat: 28.82, lng: 48.78, time: AT_2025 }] })

      expect(fetchMock.mock.calls[0][0]).toContain("models=era5")
      expect(observation?.source).toMatchObject({ id: "open-meteo-era5", name: "ERA5 (Open-Meteo)" })
      expect(observation?.source.url).toContain("models=era5")
    })

    it("tells apart two places ~8 km apart in the best match's finer grid, not in ERA5's", async () => {
      const points = [
        { lat: 43.8, lng: 6.0, time: AT_2025 },
        { lat: 43.8, lng: 6.1, time: AT_2025 }
      ]
      const fine = modelProvider("best_match")
      const coarse = modelProvider("era5")
      fine.fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve([{ hourly: { ...hourly(), time: ["2025-07-29T20:00", "2025-07-29T21:00"] } }, { hourly: { ...hourly(), time: ["2025-07-29T20:00", "2025-07-29T21:00"] } }]) })
      coarse.fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve({ hourly: { ...hourly(), time: ["2025-07-29T20:00", "2025-07-29T21:00"] } }) })
      await fine.provider.getWeather({ points })
      await coarse.provider.getWeather({ points })

      expect(fine.fetchMock.mock.calls[0][0]).toContain("longitude=6%2C6.1")
      expect(coarse.fetchMock.mock.calls[0][0]).toContain("longitude=6&")
    })

    it("reads a recording's legacy 'era5' source as the best match it was", () => {
      const legacy = { id: "era5", name: "ERA5 (Open-Meteo)", url: "https://archive-api.open-meteo.com/v1/archive?latitude=1&start_date=2025-07-29&end_date=2025-07-29" }
      expect(OpenMeteoWeatherProvider.currentSource(legacy)).toEqual({ ...legacy, id: "open-meteo-best-match", name: "ECMWF IFS (Open-Meteo best match)" })
      const old = { ...legacy, url: legacy.url.replaceAll("2025-07-29", "1965-07-01") }
      expect(OpenMeteoWeatherProvider.currentSource(old).name).toBe("ERA5 and ERA5-Land (Open-Meteo best match)")
      expect(OpenMeteoWeatherProvider.currentSource({ ...legacy, url: "u" }).name).toBe("Open-Meteo best match")
      const station = { id: "meteo-france", name: "Météo-France", url: "u" }
      expect(OpenMeteoWeatherProvider.currentSource(station)).toBe(station)
      expect(OpenMeteoWeatherProvider.currentSource(undefined)).toBeUndefined()
    })
  })

  describe("temperatures, for a thermal camera", () => {
    /** Qaruh Island, 2025-07-29, the 20 and 21 UTC rows of Open-Meteo's live archive answer (default models), DOW-UAP-PR135's hour. */
    const qaruh = (sea: (number | null)[]): Record<string, unknown> => ({
      ...hourly({ temperature_2m: 0, dew_point_2m: 0 }),
      time: ["2025-07-29T20:00", "2025-07-29T21:00"],
      temperature_2m: [36.2, 36.5],
      dew_point_2m: [24.1, 24.3],
      sea_surface_temperature: sea
    })
    const AT_2022 = new Date(Date.UTC(2025, 6, 29, 20, 22))

    it("asks for the sea's temperature in the same request", async () => {
      const { provider, fetchMock } = providerReturning(qaruh([32.3, 32.3]))
      await provider.getWeather({ points: [{ lat: 28.82, lng: 48.78, time: AT_2022 }] })

      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(fetchMock.mock.calls[0][0]).toContain("sea_surface_temperature")
    })

    it("states the air's temperature, read between the hours, to a tenth of a degree", async () => {
      const { provider } = providerReturning(qaruh([32.3, 32.3]))
      const weather = (await provider.getWeather({ points: [{ lat: 28.82, lng: 48.78, time: AT_2022 }] }))!.samples[0].weather

      // 22 minutes past 20:00, 36.2 + 0.3 × 22/60.
      expect(weather.temperatureC).toBe(36.3)
      expect(weather.seaSurfaceTemperatureC).toBe(32.3)
    })

    it("states no sea where the record holds none, so the air's stands in", async () => {
      const { provider } = providerReturning(qaruh([null, null]))
      const weather = (await provider.getWeather({ points: [{ lat: 28.82, lng: 48.78, time: AT_2022 }] }))!.samples[0].weather

      expect(weather.temperatureC).toBe(36.3)
      expect(weather.seaSurfaceTemperatureC).toBeUndefined()
      expect("seaSurfaceTemperatureC" in weather).toBe(false)
    })

    it("does not blend a sea with an hour that has none", async () => {
      const { provider } = providerReturning(qaruh([32.3, null]))
      const weather = (await provider.getWeather({ points: [{ lat: 28.82, lng: 48.78, time: AT_2022 }] }))!.samples[0].weather

      expect(weather.seaSurfaceTemperatureC).toBeUndefined()
    })

    it("still reads a response that has no sea series at all", async () => {
      const { provider } = providerReturning(hourly({ temperature_2m: 21.04 }))
      const weather = (await provider.getWeather({ points: [{ lat: 43.8, lng: 6, time: AT_04 }] }))!.samples[0].weather

      expect(weather.temperatureC).toBe(21)
      expect(weather.seaSurfaceTemperatureC).toBeUndefined()
    })
  })

})
