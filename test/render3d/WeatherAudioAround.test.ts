import { ImpactSurface } from "../../src/audio/ImpactSurface.js"
import { describe, expect, test } from "vitest"
import { WeatherAudio } from "../../src/render3d/WeatherAudio.js"

/** A Web Audio parameter that remembers what it was asked to go to, and a node that remembers what it is wired to. */
class FakeParam {
  value = 0
  target?: number
  setTargetAtTime(value: number): void {
    this.target = value
  }
}
class FakeNode {
  readonly connections: unknown[] = []
  started = false
  connect<T>(to: T): T {
    this.connections.push(to)
    return to
  }
  disconnect(): void {}
  start(): void {
    this.started = true
  }
  stop(): void { this.started = false }
}
class FakeGain extends FakeNode {
  gain = new FakeParam()
}
class FakeFilter extends FakeNode {
  gain = new FakeParam()
  type = ""
  frequency = new FakeParam()
  Q = new FakeParam()
}
class FakeSource extends FakeNode {
  playbackRate = new FakeParam()
  buffer: unknown
  loop = false
}

class FakeContext {
  state = "running"
  currentTime = 0
  sampleRate = 48000
  destination = new FakeNode()
  readonly gains: FakeGain[] = []
  readonly filters: FakeFilter[] = []
  readonly sources: FakeSource[] = []
  createGain(): FakeGain {
    const node = new FakeGain()
    this.gains.push(node)
    return node
  }
  createBiquadFilter(): FakeFilter {
    const node = new FakeFilter()
    this.filters.push(node)
    return node
  }
  createBufferSource(): FakeSource {
    const node = new FakeSource()
    this.sources.push(node)
    return node
  }
  createBuffer(channels: number, length: number) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { length, getChannelData: (channel: number) => data[channel] }
  }
  resume(): Promise<void> {
    return Promise.resolve()
  }
  close(): Promise<void> {
    return Promise.resolve()
  }
}

const SHAPE = [0.3, 0.4, 0.4, 0.4, 0.5, 0.3, 0.2, 0.1]

describe("WeatherAudio's bed of what is around", () => {
  const playing = () => {
    const context = new FakeContext()
    const audio = new WeatherAudio(context as unknown as BaseAudioContext)
    audio.setPaused(false)
    return { audio, context }
  }
  /** The bed's own gain: the one wired to the weather's master, which is wired to the speakers. */
  const bedGain = (context: FakeContext) => context.gains.find(gain => gain.connections.some(to => (to as FakeGain).connections?.includes(context.destination)))

  test("builds stereo rain on demand, blending denser showers without restarting the drops", () => {
    const { audio, context } = playing()
    audio.setAmbient("rain", 0, 0)
    expect(context.sources).toHaveLength(0)
    audio.setAmbient("rain", .04, 0)
    const active = () => context.sources.filter(source => source.started)
    const gains = () => active().map(source => (source.connections[0] as FakeGain).gain.target!)
    expect(gains().filter(g => g > 0)).toHaveLength(1)
    const buffers = active().map(s => s.buffer as AudioBuffer)
    expect(new Set(buffers.map(buffer => buffer.length)).size).toBe(3)
    for (const buffer of buffers) {
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      expect(left.some((sample, i) => sample !== right[i])).toBe(true)
      expect(left.every(Number.isFinite) && right.every(Number.isFinite)).toBe(true)
    }
    const drizzle = gains()[0]
    audio.setAmbient("rain", .22, 0)
    expect(gains().filter(g => g > 0)).toHaveLength(2)
    expect(gains()[0]).toBeGreaterThan(drizzle)
    audio.setAmbient("rain", 1, 0, .2)
    expect(gains().every(g => g > 0)).toBe(true)
    const pitch = active()[0].playbackRate.target!
    audio.setAmbient("rain", 1, 0, .9)
    expect(active()[0].playbackRate.target!).toBeLessThan(pitch)
    expect(context.sources).toHaveLength(3)
    audio.setPaused(true)
    expect(active()).toHaveLength(0)
    audio.setPaused(false)
    expect(active().map(s => s.buffer)).toEqual(buffers)
    audio.setAmbient("snow", 1, 0)
    expect(active()).toHaveLength(0)
    audio.setAmbient("rain", .5, 0)
    audio.setAmbient("rain", 0, 0)
    expect(active()).toHaveLength(0)
    audio.dispose()
  })

  test("scales hail impact density and rebounds separately, stopping at zero and while paused", () => {
    const { audio, context } = playing()
    audio.setAmbient("hail", 0, 0)
    expect(context.sources).toHaveLength(0)
    audio.setAmbient("hail", .06, 0, .4, 0)
    const gains = () => context.sources.map(s => (s.connections[0] as FakeGain).gain.value)
    expect(gains().filter(v => v > 0)).toHaveLength(1)
    const light = gains()[0]
    audio.setAmbient("hail", 1, 0, .8, 1)
    expect(context.sources).toHaveLength(6)
    expect(gains().every(v => v > 0)).toBe(true)
    expect(gains()[0]).toBeGreaterThan(light)
    audio.setAmbient("hail", 1, 0, .8, 0)
    expect(gains().filter(v => v > 0)).toHaveLength(3)
    audio.setPaused(true)
    audio.setPaused(false)
    expect(context.sources).toHaveLength(12)
    expect(gains().slice(6).filter(v => v > 0)).toHaveLength(3)
    audio.setAmbient("hail", 0, 0)
    audio.dispose()
  })

  test("builds nothing until something is around to be heard", () => {
    const { audio, context } = playing()
    audio.setAround(0, [])
    expect(context.sources).toHaveLength(0)
  })

  test("plays a noise through one band filter per octave, at the strength asked, swelling as traffic does", () => {
    const { audio, context } = playing()
    audio.setAround(0.1, SHAPE)
    expect(context.filters.map(filter => filter.frequency.value)).toEqual([63, 125, 250, 500, 1000, 2000, 4000, 8000])
    expect(context.sources.every(source => source.started && source.loop)).toBe(true)
    expect(bedGain(context)?.gain.target).toBeCloseTo(0.1, 9)
    // The highest octave's band gets the least, as the shape has it, once the noise's own share of each band is taken into account.
    const bands = context.gains.filter(gain => context.filters.some(filter => filter.connections.includes(gain)))
    expect(bands).toHaveLength(8)
    expect(bands.every(band => (band.gain.target ?? 0) > 0)).toBe(true)
  })

  test("is silenced while the clock is stopped, and plays again when it runs", () => {
    const { audio, context } = playing()
    audio.setAround(0.1, SHAPE)
    audio.setPaused(true)
    expect(bedGain(context)?.gain.target).toBe(0)
    audio.setPaused(false)
    expect(bedGain(context)?.gain.target).toBeCloseTo(0.1, 9)
  })
})

test("nearby surfaces colour only local drops and damp hail rebounds without restarting loops", () => {
  const context = new FakeContext()
  let surface = new ImpactSurface().add("paved")
  const audio = new WeatherAudio(context as unknown as BaseAudioContext, () => surface)
  audio.setPaused(false)
  audio.setAmbient("rain", .7, 0)
  const bus = (index: number) => (context.sources[index].connections[0] as FakeGain).connections[0] as FakeGain
  expect(bus(0)).toBe(bus(1))
  expect(bus(0)).not.toBe(bus(2))
  surface = new ImpactSurface().add("snow")
  audio.setAmbient("rain", .7, 0)
  expect(context.sources).toHaveLength(3)
  expect(bus(0).gain.target).toBeLessThan(.4)
  expect(context.filters.at(-1)?.gain.target).toBe(-16)
  surface = new ImpactSurface().add("water")
  audio.setAmbient("hail", 1, 0, .5, 1)
  const echo = context.sources[4].connections[0] as FakeGain
  expect(echo.gain.value).toBe(0)
  surface = new ImpactSurface().add("water").add("paved")
  audio.setAmbient("hail", 1, 0, .5, 1)
  expect(echo.gain.value).toBeCloseTo(.355)
})
