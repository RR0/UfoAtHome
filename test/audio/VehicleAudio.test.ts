import { VehicleProfiles } from "../../src/engine/model/Vehicle.js"
import { beforeEach, afterEach, describe, expect, test, vi } from "vitest"
import { LiveAudioOutput } from "../../src/audio/AudioUnlock.js"
import { SightingAudio } from "../../src/audio/SightingAudio.js"
import { AircraftAudio } from "../../src/audio/AircraftAudio.js"
import { WeatherAudio } from "../../src/render3d/WeatherAudio.js"
import { VehicleAudio } from "../../src/audio/VehicleAudio.js"
import type { VehicleVoice } from "../../src/audio/VehicleAudio.js"

/** A node that accepts every call a voice makes of it and remembers what it is wired to. */
class FakeNode {
  readonly connections: unknown[] = []
  readonly gain = { value: 0, setTargetAtTime: () => undefined, setValueAtTime: () => undefined, linearRampToValueAtTime: () => undefined }
  frequency = { value: 0, setTargetAtTime: () => undefined }
  Q = { value: 0, setTargetAtTime: () => undefined }
  type = ""
  buffer: unknown
  loop = false
  connect<T>(to: T): T {
    this.connections.push(to)
    return to
  }
  disconnect(): void {}
  started?: number
  stopped = false
  start(when?: number): void {
    this.started = when
  }
  stop(): void {
    this.stopped = true
  }
}

const made = { nodes: [] as FakeNode[], contexts: [] as FakeContext[] }

class FakeContext {
  state = "running"
  currentTime = 0
  sampleRate = 48000
  destination = new FakeNode()
  constructor() {
    made.contexts.push(this)
  }
  resume(): Promise<void> {
    return Promise.resolve()
  }
  close(): Promise<void> {
    return Promise.resolve()
  }
  private node(): FakeNode {
    const node = new FakeNode()
    made.nodes.push(node)
    return node
  }
  createGain = () => this.node()
  createBiquadFilter = () => this.node()
  createOscillator = () => this.node()
  createBufferSource = () => this.node()
  createBuffer(channels: number, length: number): { length: number; numberOfChannels: number; getChannelData: () => Float32Array } {
    const data = new Float32Array(length)
    return { length, numberOfChannels: channels, getChannelData: () => data }
  }
}

const voice = (): VehicleVoice => ({
  id: "car",
  profile: VehicleProfiles.of("car"),
  state: { speedMps: 10, rpm: 2000, load: 0.5, gear: 2 },
  noise: 1,
  inside: true,
  windowsOpen: false,
  distanceM: 0
})

describe("VehicleAudio, the player's volume and mute button", () => {
  beforeEach(() => {
    made.nodes.length = 0
    made.contexts.length = 0
    vi.stubGlobal("AudioContext", FakeContext)
  })
  afterEach(() => vi.unstubAllGlobals())

  const masterOf = () => made.nodes.find(node => node.gain && node.connections.includes(made.contexts[0].destination))!

  test("prepares only audible vehicles and uses the clock at playback, even after another gesture", () => {
    const audio = new VehicleAudio()
    audio.resume()
    audio.setVoices([{ ...voice(), inside: false, distanceM: 1e6 }])
    audio.prepare()
    expect(made.nodes).toHaveLength(0)
    audio.setVoices([voice()])
    audio.prepare()
    const count = made.nodes.length
    expect(count).toBeGreaterThan(0)
    expect(made.nodes.every(node => node.started === undefined)).toBe(true)
    audio.resume()
    audio.prepare()
    made.contexts[0].currentTime = 3
    audio.setPaused(false)
    expect(made.nodes).toHaveLength(count)
    expect(made.nodes.filter(node => node.started === 3)).toHaveLength(5)
  })

  test("shares one live clock per player until its last mixer disconnects", () => {
    const output = new LiveAudioOutput()
    const sighting = new SightingAudio(undefined, output)
    const weather = new WeatherAudio(undefined, undefined, output)
    const vehicle = new VehicleAudio(undefined, output)
    const aircraft = new AircraftAudio(undefined, output)
    expect(made.contexts).toHaveLength(0)
    for (const mixer of [sighting, weather, vehicle, aircraft]) {
      mixer.resume()
      mixer.resume()
    }
    expect(made.contexts).toHaveLength(1)
    const close = vi.spyOn(made.contexts[0], "close")
    const other = new VehicleAudio()
    other.resume()
    expect(made.contexts).toHaveLength(2)
    other.dispose()
    sighting.dispose()
    weather.dispose()
    aircraft.dispose()
    vehicle.setVoices([voice()])
    vehicle.setPaused(false)
    expect(masterOf().gain.value).toBe(1)
    vehicle.setPaused(true)
    vehicle.setPaused(false)
    expect(close).not.toHaveBeenCalled()
    vehicle.dispose()
    vehicle.dispose()
    expect(close).toHaveBeenCalledOnce()
    vehicle.resume()
    expect(made.contexts).toHaveLength(3)
    vehicle.dispose()
  })

  test("leaves an offline export on its own clock", () => {
    const output = new LiveAudioOutput()
    const offline = { close: vi.fn() }
    const film = new VehicleAudio(offline as unknown as BaseAudioContext, output)
    film.resume()
    film.dispose()
    expect(offline.close).not.toHaveBeenCalled()
    expect(made.contexts).toHaveLength(0)
  })

  test("plays at full level until it is told otherwise", () => {
    const audio = new VehicleAudio()
    audio.resume()
    audio.setPaused(false)
    audio.setVoices([voice()])
    expect(masterOf().gain.value).toBe(1)
  })

  test("is silenced by mute, and given back, without touching what the voices are doing", () => {
    const audio = new VehicleAudio()
    audio.resume()
    audio.setPaused(false)
    audio.setVoices([voice()])
    audio.setLevel(0)
    expect(masterOf().gain.value).toBe(0)
    audio.setLevel(0.5)
    expect(masterOf().gain.value).toBe(0.5)
  })

  test("is honoured when it was set before anything was heard", () => {
    const audio = new VehicleAudio()
    audio.setLevel(0)
    audio.resume()
    audio.setPaused(false)
    audio.setVoices([voice()])
    expect(masterOf().gain.value).toBe(0)
  })
})

describe("VehicleAudio, the indicators' relay", () => {
  beforeEach(() => {
    made.nodes.length = 0
    made.contexts.length = 0
    vi.stubGlobal("AudioContext", FakeContext)
  })
  afterEach(() => vi.unstubAllGlobals())

  const clicks = () => made.nodes.filter(node => node.buffer !== undefined && !node.loop)

  test("schedules each click once, on the audio clock, however often it is asked", () => {
    const audio = new VehicleAudio()
    audio.resume()
    audio.setPaused(false)
    made.contexts[0].currentTime = 10
    audio.setTicks([{ key: "car:1000", inS: 0.1, on: true }])
    audio.setTicks([{ key: "car:1000", inS: 0.05, on: true }, { key: "car:1333", inS: 0.383, on: false }])

    expect(clicks().map(node => node.started)).toEqual([10.1, 10.383])
  })

  test("calls off a click still to come that is no longer asked for, and all of them when it pauses", () => {
    const audio = new VehicleAudio()
    audio.resume()
    audio.setPaused(false)
    audio.setTicks([{ key: "a", inS: 0.1, on: true }, { key: "b", inS: 0.2, on: false }])
    audio.setTicks([{ key: "a", inS: 0.1, on: true }])
    expect(clicks().map(node => node.stopped)).toEqual([false, true])
    audio.setPaused(true)
    expect(clicks().map(node => node.stopped)).toEqual([true, true])
  })
})
