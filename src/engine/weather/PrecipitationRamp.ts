import { DEFAULT_PRECIPITATION_SIZE } from "../model/Weather.js"
import { advanceGround, fraction, type Ground } from "./GroundPrecipitation.js"
import type { PrecipitationType, Weather } from "../model/Weather.js"

/** One keyframe as the ramp reads it: when, how hard, and as what. */
interface RampPoint extends Ground {
  t: number
  weather: Weather
  /** The last kind of precipitation stated at or before this keyframe: what is still falling
   * after a keyframe that says "none", until the rain has had time to stop. */
  lastFalling: PrecipitationType
  /** And how heavy it was stated: the kind of rain still finishing. */
  lastFallingIntensity: number
  /** 0 when nothing falls, whatever the stored intensity says (it is meaningless under "none"). */
  intensity: number
  type: PrecipitationType
}

/**
 * How hard it is raining at any instant, given what the keyframes say it should be — never faster
 * to change than real rain does.
 *
 * A recording states the weather at a few instants, and blending straight between two of them makes
 * a shower start the way a tap does: nothing, then a downpour, as fast as the keyframes are close.
 * Real rain does not begin like that. The first drops come alone and the rest follow; even a
 * shower that "falls all at once" takes seconds to reach its full rate, and ends the same way. So
 * the intensity here FOLLOWS the blended one, starting from where the recording starts it and
 * moving towards it no faster than MAX_CHANGE_PER_S: a change the keyframes spread over longer is
 * followed exactly, and one they compress is stretched to the time rain takes.
 *
 * The onset is never moved earlier: rain the recording starts at twelve seconds starts at twelve
 * seconds, and reaches its stated rate a little later rather than earlier.
 *
 * The drops themselves need nothing more: how many are drawn already goes with the intensity (see
 * PrecipitationSystem.setWeather), so a ramp from nothing IS a few drops, then more.
 */
export class PrecipitationRamp {
  /** From nothing to the heaviest rain in twenty seconds: what a convective shower does at its
   * fastest, and still "all at once" to someone standing in it. */
  static readonly MAX_CHANGE_PER_S = 0.05

  private readonly points: RampPoint[]
  /** The followed intensity at each keyframe — the state the next stretch starts from. */
  private readonly followed: number[]

  constructor(keyframes: ReadonlyArray<{ t: number; weather: Weather }>) {
    let lastFalling: PrecipitationType = "none"
    let lastFallingIntensity = 0
    this.points = keyframes.map(({ t, weather }) => {
      if (weather.precipitationType !== "none") {
        lastFalling = weather.precipitationType
        lastFallingIntensity = weather.precipitationIntensity
      }
      return {
        t,
        weather,
        water: weather.puddles ?? 0,
        snowWater: 0,
        hailWater: 0,
        snow: weather.snowCover ?? 0,
        hail: weather.hailCover ?? 0,
        lastFalling,
        lastFallingIntensity,
        intensity: weather.precipitationType === "none" ? 0 : weather.precipitationIntensity,
        type: weather.precipitationType
      }
    })
    this.followed = []
    for (let index = 0; index < this.points.length; index++) {
      if (index === 0) {
        this.followed.push(this.points[0].intensity)
        continue
      }
      const to = this.points[index]
      const end = this.sample(index - 1, to.t)
      this.followed.push(end.intensity)
      // Repeating a setting at the next keyframe must not restore what melted.
      const previous = this.points[index - 1].weather
      to.water = end.water
      to.snowWater = end.snowWater
      to.hailWater = end.hailWater
      to.snow = fraction(end.snow + (to.snow - (previous.snowCover ?? 0)))
      to.hail = fraction(end.hail + (to.hail - (previous.hailCover ?? 0)))
    }
  }

  /** Past the last keyframe the shower can still end, accumulate or melt. */
  at(tMs: number): (Ground & { type: PrecipitationType; intensity: number; character: number }) | undefined {
    if (this.points.length === 0 || tMs < this.points[0].t) return undefined
    let low = 0, high = this.points.length
    while (low + 1 < high) {
      const middle = (low + high) >>> 1
      if (this.points[middle].t <= tMs) low = middle
      else high = middle
    }
    return this.sample(low, tMs)
  }

  private sample(index: number, tMs: number) {
    const from = this.points[index]
    const to = this.points[index + 1]
    const elapsed = (tMs - from.t) / 1000
    const span = to ? (to.t - from.t) / 1000 : 1
    const ground = { snow: from.snow, hail: from.hail, water: from.water, snowWater: from.snowWater, hailWater: from.hailWater }
    const starting = from.type === "none" && to && to.type !== "none" ? to : undefined
    const kind = starting?.type ?? from.lastFalling
    const weather = from.weather
    // Changes authored on the puddle slider add to the water balance. Repeating the same
    // value must neither drain the meltwater nor replenish what has evaporated.
    const waterRate = to ? ((to.weather.puddles ?? 0) - (weather.puddles ?? 0)) * 6000 / span : 0
    const changing = kind === "snow" || kind === "hail" || weather.snowMelt || weather.hailMelt
      || waterRate || weather.puddleEvaporation
    const intensity = PrecipitationRamp.follow(this.followed[index], from.intensity, to?.intensity ?? from.intensity,
      span, elapsed, changing ? (start, end, a, b) => {
        // The renderer caps the ramp by the stated intensity. A zero-intensity keyframe
        // (as opposed to "none") must not leave a deposit from invisible particles.
        a = Math.min(a, PrecipitationRamp.characterBetween(from, to, from.t + start * 1000))
        b = Math.min(b, PrecipitationRamp.characterBetween(from, to, from.t + end * 1000))
        const size = weather.precipitationSize ?? DEFAULT_PRECIPITATION_SIZE
        const delta = to ? (to.weather.precipitationSize ?? DEFAULT_PRECIPITATION_SIZE) - size : 0
        if (!delta || (kind !== "hail" && kind !== "snow")) {
          advanceGround(ground, weather, kind, end - start, a, b, starting?.weather, waterRate)
          return
        }
        // Fixed size bins keep the footprint estimate independent of frame rate and seek order.
        // Use the smaller footprint in each bin, never more than the visible flux.
        const bins = Math.ceil(Math.abs(delta) * 16)
        let left = start, before = a
        for (let i = 0; i < bins && left < end; i++) {
          const right = Math.min(end, span * ((i + 1) / bins))
          if (right <= left) continue
          const after = a + (b - a) * (right - start) / (end - start)
          const small = size + delta * (delta > 0 ? i : i + 1) / bins
          advanceGround(ground, weather, kind, right - left, before, after, starting?.weather, waterRate, small)
          left = right
          before = after
        }
      } : undefined)
    return { type: PrecipitationRamp.typeBetween(from, to, tMs, intensity), intensity,
      character: PrecipitationRamp.characterBetween(from, to, tMs), ...ground }
  }

  /** What rain it is between two keyframes, as stated: the one starting, the one stopping, or the
   * blend of two that both fall. */
  private static characterBetween(from: RampPoint, to: RampPoint | undefined, tMs: number): number {
    if (from.type === "none") return to && to.type !== "none" ? to.intensity : from.lastFallingIntensity
    if (!to || to.type === "none") return from.intensity
    return from.intensity + ((to.intensity - from.intensity) * (tMs - from.t)) / (to.t - from.t || 1)
  }

  /**
   * What falls between two keyframes. Rain that is starting is rain from its first drop, so a
   * stretch from "none" to rain is rain as soon as it has begun; rain that is stopping is rain until
   * its last drop has fallen. Between two kinds of precipitation the earlier one is held, as every
   * discrete field of the weather is (see lerpWeather).
   */
  private static typeBetween(from: RampPoint, to: RampPoint | undefined, tMs: number, intensity: number): PrecipitationType {
    if (from.type === "none") {
      if (to && to.type !== "none" && tMs > from.t) return to.type
      return intensity > 0 ? from.lastFalling : "none"
    }
    if (to && to.type === "none" && intensity <= 0) return "none"
    return from.type
  }

  /**
   * Where an intensity that started at `start` stands `elapsed` seconds into a stretch whose target
   * runs straight from `from` to `to` over `span` seconds, chasing it no faster than
   * MAX_CHANGE_PER_S. Closed form: the follower heads for the target at the maximum rate until it
   * meets it, and from then on moves with it wherever the target is slower than that rate.
   */
  static follow(start: number, from: number, to: number, span: number, elapsed: number,
    phase?: (start: number, end: number, a: number, b: number) => void): number {
    const rate = PrecipitationRamp.MAX_CHANGE_PER_S
    const slope = span > 0 ? (to - from) / span : 0
    const target = (s: number) => from + slope * Math.min(Math.max(s, 0), span)
    let value = start
    let s = 0
    // At most a handful of phases: towards the target, then with it or after it. Stepped by the
    // phase boundaries, never by a clock, so a two-hour stretch costs what a two-second one does.
    for (let guard = 0; guard < 8 && s < elapsed; guard++) {
      const gap = target(s) - value
      if (Math.abs(gap) < 1e-9) {
        // Caught up: move with the target while it is slower than the rate, else fall behind it.
        const moving = s < span ? slope : 0
        if (Math.abs(moving) <= rate) {
          const until = s < span ? Math.min(elapsed, span) : elapsed
          phase?.(s, until, value, target(until))
          value = target(until)
          s = until
          continue
        }
        const until = Math.min(elapsed, span)
        const next = value + Math.sign(moving) * rate * (until - s)
        phase?.(s, until, value, next)
        value = next
        s = until
        continue
      }
      const direction = Math.sign(gap)
      const moving = s < span ? slope : 0
      // Closing speed: the follower's rate against the target's own motion.
      const closing = rate - direction * moving
      const meet = closing > 0 ? s + Math.abs(gap) / closing : Infinity
      const boundary = s < span ? span : Infinity
      const until = Math.min(elapsed, meet, boundary)
      const next = until === meet ? target(until) : value + direction * rate * (until - s)
      phase?.(s, until, value, next)
      value = next
      s = until
    }
    return Math.min(1, Math.max(0, value))
  }
}
