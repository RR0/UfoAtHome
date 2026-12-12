import type { Sighting } from "../model/Sighting.js"

/** The night sky's figure (see Sighting.lightPollution) where the observer was from `t`, in ms of the recording, until the next sample. */
export interface LightPollutionSample {
  t: number
  lightPollution: number
}

/** A point of the observer's way, with when they were there: what the samples are read at. */
export interface WayPoint {
  t: number
  lat: number
  lng: number
}

/**
 * The night sky over an observer who moves: towns glow over them as they drive through and fade as they leave, so the figure is read
 * where they are at each instant, not once for the whole scene (see Sighting.lightPollutionTrack). A source of artificial light is read
 * as the atlas aggregates it, a black box of all the lamps round a place; none of the scenery's lights is added to it, which the atlas
 * already counts.
 */
export class LightPollutionTrack {
  /**
   * Metres the observer goes before the sky is read again: half the atlas's cell of 30 seconds of arc (some 900 m), for no cell to be
   * crossed unread, and no more often, which would read the same cell twice.
   */
  static readonly STEP_M = 450

  /**
   * The figure at `t`: the last sample at or before it (the atlas is by cells, and a figure eased from one to the next would restate the
   * sky at every frame for a change nobody sees), the first one before any. The recording's one figure when it has no samples.
   */
  static at(sighting: Pick<Sighting, "lightPollution" | "lightPollutionTrack">, t: number): number | undefined {
    const samples = sighting.lightPollutionTrack
    if (!samples || samples.length === 0) return sighting.lightPollution
    let figure = samples[0].lightPollution
    for (const sample of samples) {
      if (sample.t > t) break
      figure = sample.lightPollution
    }
    return figure
  }

  /**
   * The points of `way` where the sky is read: the first, and each the observer reaches STEP_M or more from the last one read. Undefined
   * when they never go that far, whose one figure is the place's.
   */
  static readingsOf(way: readonly WayPoint[]): WayPoint[] | undefined {
    if (way.length === 0) return undefined
    const readings = [way[0]]
    for (const point of way) {
      const last = readings[readings.length - 1]
      if (LightPollutionTrack.metres(last, point) >= LightPollutionTrack.STEP_M) readings.push(point)
    }
    return readings.length > 1 ? readings : undefined
  }

  /** The samples read at `readings`, keeping only where the figure changes: undefined when it never does, the place's figure saying it all. */
  static of(readings: readonly WayPoint[], figures: readonly (number | undefined)[]): LightPollutionSample[] | undefined {
    const samples: LightPollutionSample[] = []
    readings.forEach((reading, i) => {
      const figure = figures[i]
      if (figure === undefined) return
      if (samples.length === 0 || samples[samples.length - 1].lightPollution !== figure) samples.push({ t: reading.t, lightPollution: figure })
    })
    return samples.length > 1 ? samples : undefined
  }

  private static metres(a: { lat: number, lng: number }, b: { lat: number, lng: number }): number {
    const north = (b.lat - a.lat) * 111_320
    const east = (b.lng - a.lng) * 111_320 * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180)
    return Math.hypot(north, east)
  }
}
