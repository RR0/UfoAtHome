import { describe, expect, it } from "vitest"
import { isRecordSource, WEATHER_SOURCES } from "../../src/modules/providers/weather/weatherSources.js"
import { dataSourceById } from "../../src/engine/source/DataSource.js"

describe("WEATHER_SOURCES", () => {
  it("offers Open-Meteo's best match first, as the default, then ERA5 alone", () => {
    expect(WEATHER_SOURCES.map(source => source.id).slice(0, 2)).toEqual(["open-meteo-best-match", "open-meteo-era5"])
    expect(dataSourceById(WEATHER_SOURCES, undefined).id).toBe("open-meteo-best-match")
    expect(WEATHER_SOURCES[0].name).toContain("IFS")
    expect(WEATHER_SOURCES[1].name).toContain("ERA5")
    expect(WEATHER_SOURCES[1].name).not.toContain("IFS")
  })

  it("takes the forecast's and the legacy id for lookups of ours, a station's for not", () => {
    for (const id of ["open-meteo-best-match", "open-meteo-era5", "open-meteo-forecast", "era5"]) expect(isRecordSource({ id })).toBe(true)
    expect(isRecordSource({ id: "meteo-france" })).toBe(false)
  })
})
