import type { CloudLayer } from "./CloudLayer.js"

/** Weather at one instant; WeatherTrack interpolates these conditions over the observation. */
export type PrecipitationType = "none" | "rain" | "snow" | "hail"

export interface Weather {
  /** Explicit layers override the historical cloud fields; [] means no clouds. */
  cloudLayers?: CloudLayer[]
  /** 0 = clear sky, 1 = fully overcast. */
  cloudCover: number
  /** 0 = light/clear clouds, 1 = dark/stormy character. */
  cloudDarkness: number
  /**
   * Height of the cloud layer's BASE above the ground, in meters — 600 to 2000 m covers most real
   * low cloud. It decides which side of the deck the observer is on: below it (the usual case) they
   * see it overhead, compressed toward the horizon; above it (a observer in an aircraft, on a
   * mountain) they look down on its top. Absent means unstated, and DEFAULT_CLOUD_BASE_M stands
   * in — a real observation always had a real cloud base, so there is no meaningful "no altitude"
   * rendering, only an unrecorded one.
   */
  cloudBaseM?: number
  /**
   * How much of the sky the HIGH deck covered, 0 to 1 — cirrus and cirrostratus, above about six
   * kilometres, where anything present is ice rather than water.
   *
   * Separate from cloudCover because it answers a different question. The total cover says how much
   * of the sky was hidden; this says whether there were ICE CRYSTALS in it, which is the one
   * ingredient halos, sundogs and pillars need (see IceHalos). Undefined means nobody asked — a
   * hand-authored sky with no ice cloud stated, which draws no display rather than guessing one.
   */
  highCloudCover?: number
  /**
   * How much of the sky the LOW and MIDDLE decks covered, 0 to 1 — the cloud that stands between a
   * observer and anything higher up.
   *
   * Carried separately rather than derived from the total, because the decks OVERLAP and the
   * subtraction is not sound: a sky reported as fully covered with sixty per cent cirrus does not
   * have forty per cent low cloud, it has an unknown amount. That derivation made the "the display
   * was hidden" case arithmetically unreachable, which is a plausible-looking model that can never
   * say one of the two things it exists to say. Undefined means nobody asked, and the total cover is
   * the best available stand-in.
   */
  lowerCloudCover?: number
  /**
   * How steadily the ice crystals were falling, 0 to 1 — the one thing about the sky that decides
   * which halo forms stood, and the one thing no record of any sighting holds.
   *
   * At 0 every crystal tumbles as it falls and the display is a plain ring or two. At 1 the plates
   * lie flat and the columns roll level, and the whole family stands: sundogs, the arc tangent on
   * top of the ring, the coloured arc high overhead, the white circle at the source's own height,
   * the shaft above a low Sun. Real skies move between the two within an hour, which is why a
   * photograph almost never shows every form at once and why the same afternoon can give a bare
   * ring and then a display of six.
   *
   * DECLARED, NEVER DEDUCED, and it is alone among the weather fields in that. What a cirrus deck's
   * crystals were doing depends on their size and on the turbulence eight kilometres up; ERA5 holds
   * neither, no reanalysis this project can reach holds either, and it could only have been known by
   * being up there with a collecting slide. So it stays editable even when every other field is
   * locked to a record, because locking it would claim a measurement that does not exist. Undefined
   * means nobody said, and DEFAULT_ICE_CRYSTAL_ALIGNMENT stands in.
   */
  iceCrystalAlignment?: number
  /**
   * The share of a cirrus deck's crystals that are the rare kinds, 0 to 1: columns capped with
   * pyramids, which draw the odd-radius rings (9, 20, 35 degrees), and plates free to turn about a
   * level axis, which draw Lowitz's arcs sloping from the sundogs. Declared, never deduced, for the
   * same reason as the alignment: no record counts the crystals. Undefined means nobody said, and
   * a few per cent — the ordinary cirrus — stands in; raise it to show those forms, which on an
   * ordinary sky are faint and are the displays almost nobody has seen.
   */
  rareIceCrystals?: number
  /**
   * Relative humidity near the ground, 0 to 1. What decides how milky the clear sky is: haze
   * particles swell with water as the air nears saturation (see HumidHaze). Undefined means nobody
   * stated it, and a typical haze stands in.
   * @minimum 0
   * @maximum 1
   */
  relativeHumidity?: number
  /**
   * The meteorological visibility near the ground, in kilometres: how far a dark object stands out
   * against the horizon sky (Koschmieder's 2 % threshold). What a weather report states about the
   * haze itself, which the humidity can only guess at from a typical burden of particles: stated,
   * it decides how much haze there is, and the humidity is no longer read for it (see
   * AerialPerspective.aerosolOpticalDepthOf). Undefined means nobody stated it.
   * @minimum 0
   */
  visibilityKm?: number
  /**
   * The air's temperature two metres above the surface, °C. Not seen by an eye, but it is what a thermal camera sees (see Thermal):
   * the air at every height is drawn from it by the standard lapse rate, and with it everything in equilibrium with the air (a building
   * at night, a bird's plumage). A weather lookup states it (the record's 2 m temperature, see OpenMeteoWeatherProvider). Undefined
   * means nobody stated it, and 15 °C stands in.
   */
  temperatureC?: number
  /**
   * The temperature of the sea's skin, °C: what open water is drawn at by a thermal camera. A daily analysis such as NOAA's OISST
   * gives it; a weather lookup states it only for the recent dates its record holds a sea for (see OpenMeteoWeatherProvider). Undefined
   * means nobody stated it, and the air's stands in.
   */
  seaSurfaceTemperatureC?: number
  precipitationType: PrecipitationType
  /** 0-1; meaningless while precipitationType is "none". The steady rate of the shower.
   * During its onset or end, precipitationAmount scales that rate. */
  precipitationIntensity: number
  /** Particle size from fine to coarse, on a scale of 0 to 1.
   * @minimum 0
   * @maximum 1
   */
  precipitationSize?: number
  /** Strength of rain splashes and hail rebounds from 0 to 1.
   * @minimum 0
   * @maximum 1
   */
  precipitationBounce?: number
  /** Puddle coverage from dry ground (0) to widespread pools (1), even after rain stops.
   * @minimum 0
   * @maximum 1
   */
  puddles?: number
  /** Puddle coverage lost to evaporation per minute, in percentage points (zero keeps meltwater).
   * @minimum 0
   */
  puddleEvaporation?: number
  /** Fraction of ground already covered by snow before new deposits, from 0 to 1.
   * @minimum 0
   * @maximum 1
   */
  snowCover?: number
  /** Snow cover gained per minute at full snowfall, in percentage points (default 5, zero stops accumulation).
   * @minimum 0
   */
  snowAccumulation?: number
  /** Snow cover lost per minute in percentage points, zero keeps the snow (default).
   * @minimum 0
   */
  snowMelt?: number
  /** Fraction of ground already covered by hail, from 0 to 1.
   * @minimum 0
   * @maximum 1
   */
  hailCover?: number
  /** Hail cover gained per minute at full intensity, in percentage points (default 10, zero stops accumulation).
   * @minimum 0
   */
  hailAccumulation?: number
  /** Hail cover lost per minute in percentage points, zero keeps the hail (default).
   * @minimum 0
   */
  hailMelt?: number
  /**
   * How much of that precipitation is actually falling yet, 0 to 1 — absent meaning all of it.
   *
   * Never stored: only the weather as it actually was carries it (see WeatherTrack.getActualWeatherAt),
   * while a shower is starting or stopping. A shower that starts is a few drops of the shower, not a
   * drizzle — the same big, fast drops, fewer of them — so the ramp is on this and not on the
   * intensity.
   */
  precipitationAmount?: number
  /**
   * Degrees clockwise from true north — same convention as ObserverPose.headingDeg, and the
   * direction the wind blows *toward*, not the one it comes from: SceneRenderer drifts every
   * precipitation particle and cloud field along exactly this bearing (`sin/-cos`, north = -Z), so 0 means snow
   * drifting northward. That is the opposite of the meteorological convention every real record
   * uses ("wind 270" = a westerly, blowing east) — OpenMeteoWeatherProvider turns one into the
   * other, and it is the only place that conversion belongs.
   */
  windDirectionDeg: number
  /** Real-world wind speed in m/s (0 = calm, ~30 = violent storm/hurricane-force) — drives both
   * cloud advection, visual precipitation drift and wind audio volume directly. The shared wind
   * is also used for high cloud until per-layer wind is available. */
  windSpeed: number
  /** Whether a thunderstorm was reported — drives both a scene-fog lightning flash and a delayed
   * thunderclap (see SceneRenderer's lightning-flash scheduling, named for the visual mechanism
   * it implements internally, not for this field). */
  storm: boolean
}

/** What an unstated cloud base falls back to — a mid-low deck, and the value that reproduces
 * exactly the layer geometry this project rendered before cloudBaseM existed. */
export const DEFAULT_CLOUD_BASE_M = 1000

/** What an unstated crystal alignment falls back to: an ordinary cirrus, well enough sorted to show
 * sundogs beside its ring but not the once-a-decade display. See Weather.iceCrystalAlignment for why
 * this is a stated assumption rather than a reading. */
export const DEFAULT_ICE_CRYSTAL_ALIGNMENT = 0.65

/** What stands in for Weather.rareIceCrystals when nobody said: the share of the ordinary mix. */
export const DEFAULT_RARE_ICE_CRYSTALS = 0.05

export const DEFAULT_SNOW_ACCUMULATION = 5

export const DEFAULT_HAIL_ACCUMULATION = 10

/** Unlike an observation of the sky, these local settings hold until the next explicit edit. */
export const GROUND_SETTINGS = ["puddleEvaporation", "snowCover", "snowAccumulation", "snowMelt", "hailCover", "hailAccumulation", "hailMelt"] as const

export const DEFAULT_PRECIPITATION_SIZE = 0.5
export const DEFAULT_PRECIPITATION_BOUNCE = 0.55

/** A stated wet surface is independent of the shower. Otherwise the ground follows the falling rain. */
export function puddleCoverage(weather: Weather): number {
  return weather.puddles ?? (weather.precipitationType === "rain" ? 0.5 * weather.precipitationIntensity * (weather.precipitationAmount ?? 1) : 0)
}

export const DEFAULT_WEATHER: Weather = {
  cloudCover: 0,
  cloudDarkness: 0,
  precipitationType: "none",
  precipitationIntensity: 0,
  windDirectionDeg: 0,
  windSpeed: 0,
  storm: false
}

/**
 * Where a recording's weather values came from, when they weren't stated by the observer but
 * looked up from a real meteorological record for the observation's own date/time and place (see
 * engine/weather/WeatherProvider.ts). Present on a Sighting means every weatherTrack keyframe was
 * produced by that lookup — the editor shows them read-only on that basis, since a reanalysis
 * value is a measurement to report, not a dial to tune. Absent means the opposite and the stronger
 * claim: the conditions are the OBSERVER's, declared, and nothing may overwrite them.
 */
export interface WeatherSource {
  /** Stable dataset id, e.g. "era5" — what a later reader identifies the record by. */
  id: string
  /** Human-readable dataset name, e.g. "ERA5 (Open-Meteo)". */
  name: string
  /** The exact request that produced these values, so the claim stays checkable years later. */
  url: string
}
