import { ModuleRegistry } from "../../ModuleRegistry.js"
import type { DataSource } from "../../../engine/source/DataSource.js"
import type { WeatherProvider } from "../../../engine/weather/WeatherProvider.js"
import { OpenMeteoWeatherProvider } from "./OpenMeteoWeatherProvider.js"

const OPEN_METEO_CREDIT_URL = "https://open-meteo.com/en/docs/historical-weather-api"

/**
 * Every meteorological record the editor can read a sighting's conditions from, the first one the default. One per Open-Meteo model
 * (see OpenMeteoModel): the best match, the finest record for each date (ECMWF IFS from 2017), first; ERA5 alone, one reanalysis for
 * every date since 1940, for whoever compares dates or cites it. ERA5-Land is not one of them: it has no clouds.
 */
export const WEATHER_SOURCES: DataSource<WeatherProvider>[] = ModuleRegistry.point("weather").provide(ModuleRegistry.BUILT_IN, [
  {
    id: OpenMeteoWeatherProvider.SOURCE_IDS.best_match,
    name: "Open-Meteo (ECMWF IFS, ERA5)",
    credit: "© ECMWF, Copernicus/ECMWF",
    creditUrl: OPEN_METEO_CREDIT_URL,
    create: () => new OpenMeteoWeatherProvider({ model: "best_match" })
  },
  {
    id: OpenMeteoWeatherProvider.SOURCE_IDS.era5,
    name: "Open-Meteo (ERA5)",
    credit: "© Copernicus/ECMWF",
    creditUrl: OPEN_METEO_CREDIT_URL,
    create: () => new OpenMeteoWeatherProvider({ model: "era5" })
  }
])

/**
 * Whether a source is one a lookup of ours wrote, rather than a weather the report itself names (a station's).
 * The provider answers a recent date from the forecast model and an older one from the archive, under their own ids,
 * but only an archive model is a choice the author can make (WEATHER_SOURCES): the other is no less our lookup's, nor is the
 * legacy id every lookup was credited to before the models were told apart (see OpenMeteoWeatherProvider.currentSource).
 */
export const isRecordSource = (source: { id: string }): boolean =>
  source.id === OpenMeteoWeatherProvider.FORECAST_SOURCE_ID ||
  source.id === OpenMeteoWeatherProvider.LEGACY_SOURCE_ID ||
  WEATHER_SOURCES.some(known => known.id === source.id)
