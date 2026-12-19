import type { SurfaceWeather } from "../weather/GroundPrecipitation.js"
import { PrecipitationRamp } from "../weather/PrecipitationRamp.js"
import { resolveCloudLayers } from "./CloudLayer.js"
import type { CloudInstance, CloudLayer } from "./CloudLayer.js"
import { DEFAULT_PRECIPITATION_BOUNCE, DEFAULT_PRECIPITATION_SIZE, GROUND_SETTINGS, DEFAULT_WEATHER, puddleCoverage } from "./Weather.js"
import type { Weather } from "./Weather.js"

/**
 * The sighting's weather condition over time — a keyframe track alongside the UFO's Timeline and
 * the observer's own ObserverTrack, for observations where circumstances changed mid-sighting
 * (e.g. it started raining, then stopped). Mirrors ObserverTrack.ts's own shape (single track, not
 * per-sourceId, same binary-search-insert/hold-last-value/interpolate pattern) rather than sharing
 * code with it — see ObserverTrack.ts's own doc comment on why that pattern is intentionally
 * duplicated instead of generalized.
 */
export interface WeatherKeyframe {
  t: number
  weather: Weather
}

export interface WeatherTrackJson {
  keyframes: WeatherKeyframe[]
}

function lerpNumber(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Same shortest-arc wraparound as ObserverTrack.ts's own lerpAngleDeg (e.g. 350deg -> 10deg
 * passes through 0deg, not back down through 180deg) — reused here for windDirectionDeg, which
 * shares the exact same "degrees clockwise from true north" convention. */
function lerpAngleDeg(a: number, b: number, t: number): number {
  const delta = ((((b - a) % 360) + 540) % 360) - 180
  return (((a + delta * t) % 360) + 360) % 360
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function lerpInstances(a: CloudInstance[] = [], b: CloudInstance[] = [], t: number): CloudInstance[] | undefined {
  if (!a.length && !b.length) return undefined
  return [...new Set([...a.map(i => i.id), ...b.map(i => i.id)])].map(id => {
    const left = a.find(i => i.id === id), right = b.find(i => i.id === id)
    const start = left ?? { ...right!, density: 0 }, end = right ?? { ...left!, density: 0 }
    return { ...start, eastM: lerpNumber(start.eastM, end.eastM, t), northM: lerpNumber(start.northM, end.northM, t),
      baseM: lerpNumber(start.baseM, end.baseM, t), thicknessM: lerpNumber(start.thicknessM, end.thicknessM, t),
      widthM: lerpNumber(start.widthM, end.widthM, t), depthM: lerpNumber(start.depthM, end.depthM, t),
      rotationDeg: lerpAngleDeg(start.rotationDeg, end.rotationDeg, t), density: lerpNumber(start.density, end.density, t),
      darkness: lerpNumber(start.darkness ?? 0, end.darkness ?? 0, t) }
  })
}

/** Match by identity, never array index. Added/removed layers fade instead of popping.
 * Type and seed remain discrete until the next keyframe; their spatial identity is preserved.
 */
function lerpCloudLayers(a: Weather, b: Weather, t: number): CloudLayer[] | undefined {
  if (a.cloudLayers === undefined && b.cloudLayers === undefined) return undefined
  const from = resolveCloudLayers(a)
  const to = resolveCloudLayers(b)
  if (t >= 1) return to.map(layer => ({ ...layer }))
  const ids = new Set([...from.map(layer => layer.id), ...to.map(layer => layer.id)])
  return [...ids].map(id => {
    const left = from.find(layer => layer.id === id)
    const right = to.find(layer => layer.id === id)
    const start = left ?? { ...right!, coverage: 0 }
    const end = right ?? { ...left!, coverage: 0 }
    return {
      ...start,
      instances: lerpInstances(left?.instances, right?.instances, t),
      baseM: lerpNumber(start.baseM, end.baseM, t),
      thicknessM: lerpNumber(start.thicknessM, end.thicknessM, t),
      coverage: lerpNumber(start.coverage, end.coverage, t),
      sizeM: lerpNumber(start.sizeM, end.sizeM, t),
      density: lerpNumber(start.density, end.density, t),
      darkness: lerpNumber(start.darkness ?? a.cloudDarkness, end.darkness ?? b.cloudDarkness, t),
      iceCrystalAlignment: start.iceCrystalAlignment === undefined || end.iceCrystalAlignment === undefined
        ? undefined : lerpNumber(start.iceCrystalAlignment, end.iceCrystalAlignment, t),
      // A layer that states no wind of its own on either side keeps stating none: it rides the
      // general wind, which is read at use (see cloudOffsetAt), and materialising that wind here
      // made the editor show every looked-up layer as if it carried one — to sixteen decimals.
      windSpeed: start.windSpeed === undefined && end.windSpeed === undefined
        ? undefined : lerpNumber(start.windSpeed ?? a.windSpeed, end.windSpeed ?? b.windSpeed, t),
      windDirectionDeg: start.windDirectionDeg === undefined && end.windDirectionDeg === undefined
        ? undefined : lerpAngleDeg(start.windDirectionDeg ?? a.windDirectionDeg, end.windDirectionDeg ?? b.windDirectionDeg, t)
    }
  })
}

/** precipitationType and storm are held (from's value until t reaches 1), not blended — there's no
 * meaningful halfway point between "raining" and "not raining", same "discrete fields are held"
 * convention as Shape.ts's own lerpShape (kind/outline/title/selected). Every continuous field
 * (cloudCover, cloudDarkness, highCloudCover, precipitationIntensity, windSpeed, windDirectionDeg)
 * blends. */
export function lerpWeather(a: Weather, b: Weather, t: number): Weather {
  return {
    cloudLayers: lerpCloudLayers(a, b, t),
    cloudCover: lerpNumber(a.cloudCover, b.cloudCover, t),
    cloudDarkness: lerpNumber(a.cloudDarkness, b.cloudDarkness, t),
    // The ice deck blends like the rest — a cirrus veil really does thicken or clear during an
    // observation, and it is what decides whether a halo could have stood there. Undefined on
    // either side means unstated, which has no midpoint and must not become nought: nought is a
    // sky somebody looked at and found no cirrus in.
    highCloudCover:
      a.highCloudCover === undefined || b.highCloudCover === undefined ? undefined : lerpNumber(a.highCloudCover, b.highCloudCover, t),
    iceCrystalAlignment:
      a.iceCrystalAlignment === undefined || b.iceCrystalAlignment === undefined
        ? undefined
        : lerpNumber(a.iceCrystalAlignment, b.iceCrystalAlignment, t),
    rareIceCrystals:
      a.rareIceCrystals === undefined || b.rareIceCrystals === undefined
        ? undefined
        : lerpNumber(a.rareIceCrystals, b.rareIceCrystals, t),
    lowerCloudCover:
      a.lowerCloudCover === undefined || b.lowerCloudCover === undefined ? undefined : lerpNumber(a.lowerCloudCover, b.lowerCloudCover, t),
    // A deck really does lift or lower during an observation, so this blends like the other
    // continuous fields — undefined on either side means unstated, which has no midpoint.
    cloudBaseM: a.cloudBaseM === undefined || b.cloudBaseM === undefined ? undefined : lerpNumber(a.cloudBaseM, b.cloudBaseM, t),
    relativeHumidity:
      a.relativeHumidity === undefined || b.relativeHumidity === undefined ? undefined : lerpNumber(a.relativeHumidity, b.relativeHumidity, t),
    visibilityKm: a.visibilityKm === undefined || b.visibilityKm === undefined ? undefined : lerpNumber(a.visibilityKm, b.visibilityKm, t),
    // The air warms and cools during an observation, and between two hours of a record it is read between them, like the rest.
    temperatureC: a.temperatureC === undefined || b.temperatureC === undefined ? undefined : lerpNumber(a.temperatureC, b.temperatureC, t),
    seaSurfaceTemperatureC:
      a.seaSurfaceTemperatureC === undefined || b.seaSurfaceTemperatureC === undefined
        ? undefined
        : lerpNumber(a.seaSurfaceTemperatureC, b.seaSurfaceTemperatureC, t),
    precipitationType: t < 1 ? a.precipitationType : b.precipitationType,
    precipitationIntensity: lerpNumber(a.precipitationIntensity, b.precipitationIntensity, t),
    precipitationSize: a.precipitationSize === undefined && b.precipitationSize === undefined ? undefined
      : lerpNumber(a.precipitationSize ?? DEFAULT_PRECIPITATION_SIZE, b.precipitationSize ?? DEFAULT_PRECIPITATION_SIZE, t),
    precipitationBounce: a.precipitationBounce === undefined && b.precipitationBounce === undefined ? undefined
      : lerpNumber(a.precipitationBounce ?? DEFAULT_PRECIPITATION_BOUNCE, b.precipitationBounce ?? DEFAULT_PRECIPITATION_BOUNCE, t),
    puddleEvaporation: a.puddleEvaporation,
    snowCover: a.snowCover,
    snowAccumulation: a.snowAccumulation,
    snowMelt: a.snowMelt,
    hailCover: a.hailCover,
    hailAccumulation: a.hailAccumulation,
    hailMelt: a.hailMelt,
    puddles: a.puddles === undefined && b.puddles === undefined ? undefined : lerpNumber(puddleCoverage(a), puddleCoverage(b), t),
    windDirectionDeg: lerpAngleDeg(a.windDirectionDeg, b.windDirectionDeg, t),
    windSpeed: lerpNumber(a.windSpeed, b.windSpeed, t),
    storm: t < 1 ? a.storm : b.storm
  }
}

/**
 * A keyframe store for weather, sorted by time — same binary-search-insert/hold-last-value/
 * interpolate shape as ObserverTrack, scoped to a single track instead of per-sourceId.
 */
export class WeatherTrack {
  private readonly keyframes: WeatherKeyframe[] = []
  /** Built on first use and dropped whenever a keyframe changes — see PrecipitationRamp. */
  private playback?: { frames: WeatherKeyframe[]; ramp: PrecipitationRamp; hasWaterCycle: boolean }

  /** Weather reports have no ground settings. Carry an author's last settings across them,
   * without changing the saved reports or counting what has fallen twice on the next edit. */
  private playbackTrack() {
    if (this.playback) return this.playback
    const settings: Partial<Weather> = {}
    const frames = this.keyframes.map(frame => {
      let inherited = false
      for (const key of GROUND_SETTINGS) {
        if (frame.weather[key] !== undefined) settings[key] = frame.weather[key]
        else if (settings[key] !== undefined) inherited = true
      }
      return inherited ? { t: frame.t, weather: { ...frame.weather, ...settings } } : frame
    })
    const hasWaterCycle = frames.some(({ weather }) => weather.snowMelt || weather.hailMelt || weather.puddleEvaporation)
    return this.playback = { frames, ramp: new PrecipitationRamp(frames), hasWaterCycle }
  }

  addKeyframe(t: number, weather: Weather): void {
    this.playback = undefined
    const index = this.findInsertIndex(t)
    if (this.keyframes[index]?.t === t) {
      this.keyframes[index] = { t, weather }
    } else {
      this.keyframes.splice(index, 0, { t, weather })
    }
  }

  /** Removes every keyframe. */
  clear(): void {
    this.playback = undefined
    this.keyframes.length = 0
  }

  /** Removes the keyframe at exactly time t, if one exists — leaves keyframes at every other time
   * untouched, unlike clear(). */
  removeKeyframeAt(t: number): void {
    this.playback = undefined
    const index = this.findInsertIndex(t)
    if (this.keyframes[index]?.t === t) {
      this.keyframes.splice(index, 1)
    }
  }

  private findInsertIndex(t: number): number {
    let low = 0
    let high = this.keyframes.length
    while (low < high) {
      const mid = (low + high) >>> 1
      if (this.keyframes[mid].t < t) {
        low = mid + 1
      } else {
        high = mid
      }
    }
    return low
  }

  /** Hold-last-value: the most recently recorded weather at-or-before t. */
  getLatestWeatherAt(t: number): Weather | undefined {
    let index = this.findInsertIndex(t)
    if (this.keyframes[index]?.t !== t) {
      index -= 1
    }
    return index >= 0 ? this.keyframes[index].weather : undefined
  }

  /** Like getLatestWeatherAt, but blends toward the next keyframe instead of holding the last one
   * — falls back to hold-last-value at the ends of the recorded range. What the RECORDING says:
   * the editors read this one, since what they write back must be the statement and never a moment
   * of a transition. */
  getInterpolatedWeatherAt(t: number): Weather | undefined {
    const { frames } = this.playbackTrack()
    const index = this.findInsertIndex(t)
    const after = frames[index]
    if (after?.t === t) return after.weather
    const atOrBefore = frames[index - 1]
    if (!atOrBefore) return after?.weather
    if (!after) return atOrBefore.weather
    return lerpWeather(atOrBefore.weather, after.weather, clamp((t - atOrBefore.t) / (after.t - atOrBefore.t), 0, 1))
  }

  /**
   * The weather as it actually was at `t`: the recording's, except that rain starts and stops the
   * way rain does — see PrecipitationRamp. What the scene draws and the ear hears.
   */
  getActualWeatherAt(t: number): SurfaceWeather | undefined {
    const weather = this.getInterpolatedWeatherAt(t)
    if (!weather) return undefined
    const { ramp, hasWaterCycle } = this.playbackTrack()
    const precipitation = ramp.at(t)
    if (!precipitation) return weather
    const { type, intensity, character } = precipitation
    // The kind of rain stays the stated one; only how much of it falls follows the ramp.
    const amount = character > 0 ? Math.min(1, intensity / character) : type === "none" ? 0 : 1
    const actual: SurfaceWeather = { ...weather, precipitationType: type, precipitationIntensity: character, precipitationAmount: amount }
    if (precipitation.snow > 0 || weather.snowCover !== undefined) actual.snowCover = precipitation.snow
    if (precipitation.hail > 0 || weather.hailCover !== undefined) actual.hailCover = precipitation.hail
    if (hasWaterCycle && (weather.puddles !== undefined || precipitation.water > 0)) {
      const rain = weather.puddles === undefined ? puddleCoverage(actual) : 0
      actual.puddles = Math.min(1, precipitation.water + rain)
      actual.snowWater = precipitation.snowWater
      actual.hailWater = precipitation.hailWater
    }
    return actual
  }

  get duration(): number {
    return this.keyframes.length === 0 ? 0 : this.keyframes[this.keyframes.length - 1].t
  }

  get allKeyframes(): ReadonlyArray<WeatherKeyframe> {
    return this.keyframes
  }

  /** A copy of its keyframes, not the array it goes on adding to: a recording written out does not change when the weather is looked up after. */
  toJSON(): WeatherTrackJson {
    return { keyframes: [...this.keyframes] }
  }

  static fromJSON(json: WeatherTrackJson): WeatherTrack {
    const track = new WeatherTrack()
    for (const keyframe of json.keyframes) {
      // What a recording leaves out is the default, not undefined: a wind with a speed and no
      // direction made every number built from the direction NaN, and with the cloud drift the
      // Sun's own light, so that the whole scene drew as flat dark grey.
      track.addKeyframe(keyframe.t, { ...DEFAULT_WEATHER, ...keyframe.weather })
    }
    return track
  }
}
