import type { PointTrack } from "./PointTracks.js"

/**
 * A beat in one measure of an object: its frequency, how much it moves the measure about its running mean (0.2 is ±20%), how far its power
 * stands over the median of the spectrum's, and how strong the spectrum is at half its frequency, as a share of the beat.
 *
 * The half is what tells a wing that brightens the picture once per beat from one that brightens it twice (on the down and the up stroke):
 * in the second case the wingbeat is the half (Haqq-Misra et al. 2026, on the Galileo Project's flyers).
 */
export interface Beat {
  hz: number
  amplitude: number
  prominence: number
  halfShare: number
}

/** What is measured of one object followed (see PointTrack). */
export interface TrackMeasure {
  label: string
  /** The frames it lasted, and the share of them it was seen in, not merged with another. */
  frames: number
  cleanShare: number
  /**
   * Its size on the screen: the diameter of a disc of as many pixels as stand out round it, the median over the frames it was seen alone in,
   * pixels. An upper bound on its own width (a point is at least as wide as the camera's blur, and a clipped core spreads), not its shape.
   */
  sizePx?: number
  /** Its rate across the picture, pixels a second (x to the right, y down), and its speed. */
  rate: { xPxS: number, yPxS: number, speedPxS: number }
  /** The beat of its light (see FoundPoint.flux), and of its size (the pixels standing out round it): undefined over too short a stretch. */
  brightness?: Beat
  size?: Beat
  /** The spectrum of its light, up to the band's top: amplitudes every `hzPerBin`, for a chart. */
  brightnessSpectrum?: { hzPerBin: number, amplitudes: number[] }
  /**
   * How far its position, taken against the mean of the others' (which takes the camera's own motion away), cycles at its light's beat and
   * at half of it, pixels: a flapping bird's image shifts with its wings once per wingbeat.
   */
  position?: { atBeatPx: number, atHalfPx: number }
}

/** A spectrum of amplitudes, `amplitudes[k]` at `k · hzPerBin`. */
interface Spectrum {
  amplitudes: Float64Array
  hzPerBin: number
  /** The resolution of the stretch measured, Hz: one over its length. */
  resolutionHz: number
}

/**
 * The measures of the objects of a video, as the mcDonald UAP Toolkit's "Measure" makes them: how fast each crosses the picture, and the
 * beats of its light, its size and its position.
 *
 * Each measure is taken frame by frame along a track, the frames where the object was not seen, or was merged with another into one spot,
 * filled in between their neighbours; then divided by its running mean over half a second (subtracted, for a position), the ends where
 * that mean is not whole dropped; then its amplitude spectrum, through a Hann window and zero-padded, its peak refined between bins.
 */
export class TrackMeasures {
  /** The running mean a measure is divided by, seconds (Haqq-Misra et al.: 0.5 s). */
  static readonly DETREND_S = 0.5
  /** The band a beat is looked for in, Hz: what any bird's wings, a bat's, an insect's at a distance can do, and no more than the frame rate allows. */
  static readonly BAND_HZ = { min: 1, max: 15 }
  /** How near two objects' spots must be in a frame for each to count as the other's too, pixels. */
  static readonly MERGED_PX = 6
  /** The fewest seconds a beat is looked for over. */
  static readonly MIN_S = 1.5

  static of(tracks: readonly PointTrack[], frameRate: number): TrackMeasure[] {
    const merged = TrackMeasures.mergedSamples(tracks)
    return tracks.map((track, k) => {
      const clean = track.samples.map((sample, i) => sample.point !== undefined && !merged[k].has(i))
      const cleanCount = clean.filter(Boolean).length
      const measure: TrackMeasure = {
        label: track.label,
        frames: track.samples.length,
        cleanShare: track.samples.length ? cleanCount / track.samples.length : 0,
        rate: TrackMeasures.rateOf(track)
      }
      const diameters = track.samples.filter((_, i) => clean[i]).map(sample => 2 * Math.sqrt(sample.point!.area / Math.PI)).sort((a, b) => a - b)
      const median = diameters[Math.floor(diameters.length / 2)]
      // None of its pixels stood out enough round it to have a size (a faint point over a textured scene): no size, rather than nought.
      if (median > 0) measure.sizePx = median
      if (track.samples.length / frameRate < TrackMeasures.MIN_S || cleanCount < 8) return measure
      const flux = TrackMeasures.filled(track.samples.map((sample, i) => clean[i] ? sample.point!.flux : undefined))
      const area = TrackMeasures.filled(track.samples.map((sample, i) => clean[i] ? sample.point!.area : undefined))
      const light = TrackMeasures.relative(flux, frameRate)
      measure.brightness = TrackMeasures.beatOf(light, frameRate)
      if (light.length >= 8) {
        const spectrum = TrackMeasures.spectrum(light, frameRate)
        const top = Math.min(spectrum.amplitudes.length, Math.ceil(TrackMeasures.BAND_HZ.max / spectrum.hzPerBin) + 1)
        measure.brightnessSpectrum = { hzPerBin: spectrum.hzPerBin, amplitudes: Array.from(spectrum.amplitudes.subarray(0, top)) }
      }
      measure.size = TrackMeasures.beatOf(TrackMeasures.relative(area, frameRate), frameRate)
      if (tracks.length > 1 && measure.brightness) measure.position = TrackMeasures.positionCycle(tracks, k, measure.brightness.hz, frameRate)
      return measure
    })
  }

  /** For each track, the samples where another track's object stood within MERGED_PX in the same frame: one spot for two. */
  private static mergedSamples(tracks: readonly PointTrack[]): Set<number>[] {
    const byFrame = new Map<number, { k: number, i: number, x: number, y: number }[]>()
    tracks.forEach((track, k) => track.samples.forEach((sample, i) => {
      const list = byFrame.get(sample.index) ?? []
      list.push({ k, i, x: sample.x, y: sample.y })
      byFrame.set(sample.index, list)
    }))
    const merged = tracks.map(() => new Set<number>())
    for (const list of byFrame.values()) {
      for (const a of list) for (const b of list) {
        if (a.k !== b.k && Math.hypot(a.x - b.x, a.y - b.y) < TrackMeasures.MERGED_PX) merged[a.k].add(a.i)
      }
    }
    return merged
  }

  /** The rate of a track across the picture: the slopes of its seen positions against time (least squares). */
  private static rateOf(track: PointTrack): TrackMeasure["rate"] {
    const seen = track.samples.filter(sample => sample.point)
    if (seen.length < 2) return { xPxS: 0, yPxS: 0, speedPxS: 0 }
    const slope = (value: (s: typeof seen[number]) => number) => {
      const mt = seen.reduce((a, s) => a + s.t, 0) / seen.length
      const mv = seen.reduce((a, s) => a + value(s), 0) / seen.length
      let num = 0
      let den = 0
      for (const s of seen) {
        num += (s.t - mt) * (value(s) - mv)
        den += (s.t - mt) ** 2
      }
      return den > 0 ? num / den : 0
    }
    const xPxS = slope(s => s.x)
    const yPxS = slope(s => s.y)
    return { xPxS, yPxS, speedPxS: Math.hypot(xPxS, yPxS) }
  }

  /** A series with its gaps filled in straight between their neighbours (and held at its ends). */
  static filled(values: readonly (number | undefined)[]): number[] {
    const known = values.map((v, i) => v === undefined ? -1 : i).filter(i => i >= 0)
    if (!known.length) return values.map(() => 0)
    return values.map((v, i) => {
      if (v !== undefined) return v
      const after = known.find(j => j > i)
      const before = [...known].reverse().find(j => j < i)
      if (before === undefined) return values[after!]!
      if (after === undefined) return values[before]!
      const share = (i - before) / (after - before)
      return values[before]! * (1 - share) + values[after]! * share
    })
  }

  /** The running mean of `series` over `window` samples, centred: undefined where the window is not whole. */
  private static running(series: readonly number[], window: number): (number | undefined)[] {
    const half = Math.floor(window / 2)
    return series.map((_, i) => {
      if (i < half || i + half >= series.length) return undefined
      let sum = 0
      for (let j = i - half; j <= i + half; j++) sum += series[j]
      return sum / (2 * half + 1)
    })
  }

  /** `series` over its running mean, less one: how much it moves about that mean, the ends dropped. */
  static relative(series: readonly number[], frameRate: number): number[] {
    const mean = TrackMeasures.running(series, Math.round(TrackMeasures.DETREND_S * frameRate))
    const out: number[] = []
    series.forEach((v, i) => {
      const m = mean[i]
      if (m !== undefined && Math.abs(m) > 1e-9) out.push(v / m - 1)
    })
    return out
  }

  /** `series` less its running mean, the ends dropped: what a position does about where it was going. */
  private static deviation(series: readonly number[], frameRate: number): number[] {
    const mean = TrackMeasures.running(series, Math.round(TrackMeasures.DETREND_S * frameRate))
    const out: number[] = []
    series.forEach((v, i) => {
      const m = mean[i]
      if (m !== undefined) out.push(v - m)
    })
    return out
  }

  /** The amplitude spectrum of `series` sampled at `frameRate`: its mean taken away, through a Hann window, zero-padded eightfold at least. */
  static spectrum(series: readonly number[], frameRate: number): Spectrum {
    const n = series.length
    let size = 1
    while (size < 8 * n) size *= 2
    const re = new Float64Array(size)
    const im = new Float64Array(size)
    const mean = series.reduce((a, b) => a + b, 0) / Math.max(1, n)
    let windowSum = 0
    for (let i = 0; i < n; i++) {
      const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / Math.max(1, n - 1))
      re[i] = (series[i] - mean) * w
      windowSum += w
    }
    TrackMeasures.fft(re, im)
    const amplitudes = new Float64Array(size / 2)
    for (let k = 0; k < size / 2; k++) amplitudes[k] = 2 * Math.hypot(re[k], im[k]) / Math.max(windowSum, 1e-9)
    return { amplitudes, hzPerBin: frameRate / size, resolutionHz: frameRate / Math.max(1, n) }
  }

  /** The strongest beat of a series in the band, refined between bins by the parabola through its peak and its neighbours. */
  static beatOf(series: readonly number[], frameRate: number): Beat | undefined {
    if (series.length < 8) return undefined
    const spectrum = TrackMeasures.spectrum(series, frameRate)
    const { amplitudes, hzPerBin } = spectrum
    const from = Math.max(1, Math.ceil(TrackMeasures.BAND_HZ.min / hzPerBin))
    const to = Math.min(amplitudes.length - 2, Math.floor(Math.min(TrackMeasures.BAND_HZ.max, frameRate / 2) / hzPerBin))
    if (to <= from) return undefined
    let peak = from
    for (let k = from; k <= to; k++) if (amplitudes[k] > amplitudes[peak]) peak = k
    const a = amplitudes[peak - 1], b = amplitudes[peak], c = amplitudes[peak + 1]
    const shift = (a - 2 * b + c) !== 0 ? 0.5 * (a - c) / (a - 2 * b + c) : 0
    const hz = (peak + Math.max(-0.5, Math.min(0.5, shift))) * hzPerBin
    const powers = Array.from(amplitudes.subarray(from, to + 1), v => v * v).sort((x, y) => x - y)
    const median = powers[Math.floor(powers.length / 2)]
    return {
      hz,
      amplitude: b,
      prominence: median > 0 ? b * b / median : Infinity,
      halfShare: TrackMeasures.strongestNear(spectrum, hz / 2) / b
    }
  }

  /** The strongest amplitude of `spectrum` within its resolution of `hz`. */
  private static strongestNear(spectrum: Spectrum, hz: number): number {
    const { amplitudes, hzPerBin, resolutionHz } = spectrum
    const from = Math.max(0, Math.floor((hz - resolutionHz) / hzPerBin))
    const to = Math.min(amplitudes.length - 1, Math.ceil((hz + resolutionHz) / hzPerBin))
    let best = 0
    for (let k = from; k <= to; k++) best = Math.max(best, amplitudes[k])
    return best
  }

  /** How far track k's position, against the mean of the others', cycles at `hz` and at half of it, pixels (both coordinates together). */
  private static positionCycle(tracks: readonly PointTrack[], k: number, hz: number, frameRate: number): { atBeatPx: number, atHalfPx: number } | undefined {
    const own = tracks[k].samples
    const others = tracks.filter((_, j) => j !== k).map(track => new Map(track.samples.map(sample => [sample.index, sample])))
    const xs: (number | undefined)[] = []
    const ys: (number | undefined)[] = []
    for (const sample of own) {
      const there = others.map(map => map.get(sample.index)).filter(s => s !== undefined)
      if (!sample.point || there.length === 0) {
        xs.push(undefined)
        ys.push(undefined)
        continue
      }
      xs.push(sample.x - there.reduce((a, s) => a + s!.x, 0) / there.length)
      ys.push(sample.y - there.reduce((a, s) => a + s!.y, 0) / there.length)
    }
    const dx = TrackMeasures.deviation(TrackMeasures.filled(xs), frameRate)
    const dy = TrackMeasures.deviation(TrackMeasures.filled(ys), frameRate)
    if (dx.length < 8) return undefined
    const sx = TrackMeasures.spectrum(dx, frameRate)
    const sy = TrackMeasures.spectrum(dy, frameRate)
    const at = (f: number) => Math.hypot(TrackMeasures.strongestNear(sx, f), TrackMeasures.strongestNear(sy, f))
    return { atBeatPx: at(hz), atHalfPx: at(hz / 2) }
  }

  /** An in-place radix-2 FFT of `re` + i·`im`, whose length is a power of two. */
  private static fft(re: Float64Array, im: Float64Array): void {
    const n = re.length
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1
      for (; j & bit; bit >>= 1) j ^= bit
      j ^= bit
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]]
        ;[im[i], im[j]] = [im[j], im[i]]
      }
    }
    for (let length = 2; length <= n; length <<= 1) {
      const angle = -2 * Math.PI / length
      const wr = Math.cos(angle)
      const wi = Math.sin(angle)
      for (let i = 0; i < n; i += length) {
        let cr = 1
        let ci = 0
        for (let j = 0; j < length / 2; j++) {
          const ar = re[i + j], ai = im[i + j]
          const br = re[i + j + length / 2] * cr - im[i + j + length / 2] * ci
          const bi = re[i + j + length / 2] * ci + im[i + j + length / 2] * cr
          re[i + j] = ar + br
          im[i + j] = ai + bi
          re[i + j + length / 2] = ar - br
          im[i + j + length / 2] = ai - bi
          const next = cr * wr - ci * wi
          ci = cr * wi + ci * wr
          cr = next
        }
      }
    }
  }
}
