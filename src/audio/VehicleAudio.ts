import type { VehicleProfile } from "../engine/model/Vehicle.js"
import type { DriveState } from "../engine/place/VehicleDrive.js"
import { AudioUnlock, LiveAudioOutput } from "./AudioUnlock.js"
import { SoundClock } from "./SoundClock.js"

/** One vehicle to be heard at this instant. */
export interface VehicleVoice {
  id: string
  profile: VehicleProfile
  state: DriveState
  /** How loud against an ordinary one of its kind — see ObserverVehicle.noise. */
  noise: number
  /** Heard from inside its cabin, or from outside at `distanceM`. */
  inside: boolean
  windowsOpen: boolean
  distanceM: number
}

/** How fast a voice follows a new state, as setTargetAtTime's time constant. */
const SMOOTHING_S = 0.08
const RELEASE_S = 0.15
const NOISE_SECONDS = 2
/** Beyond this a vehicle is not worth a voice. */
const MAX_AUDIBLE_M = 2000

/** A click of the indicators' relay, due `inS` seconds from now (see VehicleAudio.setTicks). */
export interface RelayTick {
  /** Stable across calls for the same click, so that it is scheduled once. */
  key: string
  inS: number
  /** The relay closing (the lamps light) or opening: two slightly different notes, the tick and the tock. */
  on: boolean
}

/**
 * A relay's click: a few milliseconds of a sharp transient ringing in its case. How loud, heard in the cabin: well under the engine at idle, which is
 * how a driver hears it, plainly when the engine is off.
 */
const TICK_LEVEL = 0.35
const TICK_SECONDS = 0.03

/**
 * A starter: its pinion on the flywheel's ring of some 160 teeth, the whine of it slowed and strained each time a cylinder comes up to its compression.
 * Louder than the idle that follows, as it is from the driver's seat.
 */
const RING_TEETH = 160
const STARTER_LEVEL = 0.5
const STARTER_STRAIN = 0.45
const STARTER_SLOWED = 0.08

interface Voice {
  started: boolean
  nodes: AudioNode[]
  sources: AudioScheduledSourceNode[]
  firing: OscillatorNode
  crank: OscillatorNode
  starter: OscillatorNode
  strain: OscillatorNode
  slowed: GainNode
  starterGain: GainNode
  knock: BiquadFilterNode
  engineGain: GainNode
  knockGain: GainNode
  roadGain: GainNode
  windGain: GainNode
  cabin: BiquadFilterNode
  output: GainNode
}

/**
 * What a vehicle sounds like: synthesized, from the state of its engine and its speed (see
 * VehicleDrive), the way SightingAudio synthesizes a described sound — nothing to fetch.
 *
 * Three noises and a starter, as anyone who has driven knows them apart: the ENGINE, a buzz at the rate its
 * cylinders fire (revolutions per second times half the cylinders) over the rumble of the crank,
 * louder as it pulls, with a diesel's knock; the ROAD, the tyres' low roar growing with speed; and
 * the WIND, a hiss growing as the square of it. Where it is heard from shapes all three: inside a
 * closed cabin the panels take the highs away and the wind is nearly gone; windows open, the road
 * and the wind come in; outside, it fades with distance and loses its highs to the air.
 *
 * Heard only while the observation's clock runs, like the weather (see WeatherAudio.paused).
 */
export class VehicleAudio {
  private context?: BaseAudioContext

  /** @param context What to play into instead of the reader's speakers, whose context is made at the first gesture: a film's (see VideoExport). */
  constructor(context?: BaseAudioContext, private readonly liveOutput = new LiveAudioOutput()) {
    this.context = context
  }
  private noiseBuffer?: AudioBuffer
  private readonly voices = new Map<string, Voice>()
  /** What the reader's volume and mute button say, 0 to 1, over everything it plays: the last gain before the speakers. */
  private level = 1
  private master?: GainNode
  private paused = true
  private requested: VehicleVoice[] = []
  /** The relay clicks scheduled, by key, until they have sounded. */
  private readonly ticks = new Map<string, { source: AudioBufferSourceNode, atS: number }>()
  private tickBuffers?: { on: AudioBuffer, off: AudioBuffer }

  resume(): void {
    if (!this.context) {
      if (typeof AudioContext === "undefined") return
      try {
        this.context = this.liveOutput.acquire()
      } catch (error) {
        console.warn("VehicleAudio: Web Audio unavailable, vehicles stay silent:", error)
        return
      }
    }
    if (AudioUnlock.isLive(this.context)) AudioUnlock.unlock(this.context)
    if (!this.paused) this.apply()
  }

  /** How loud everything is, 0 (muted) to 1, without touching what it is doing: the player's volume and its mute button. */
  setLevel(level: number): void {
    this.level = level
    if (this.master && this.context) SoundClock.set(this.context, this.master.gain, level)
  }

  setPaused(paused: boolean): void {
    if (paused === this.paused) return
    this.paused = paused
    if (paused) this.setTicks([])
    this.apply()
  }

  /** The vehicles heard now. A voice not in the list fades out. */
  setVoices(voices: VehicleVoice[]): void {
    this.requested = voices
    this.apply()
  }

  /**
   * The clicks of the indicators' relay due in the moments ahead, heard from inside the car: each is scheduled once, on the audio clock, so that it
   * falls on the lamp it switches; one scheduled that is no longer asked for (the playhead moved, the stalk came back) is called off.
   */
  setTicks(ticks: readonly RelayTick[]): void {
    const context = this.context
    if (!context) return
    const now = SoundClock.now(context)
    const wanted = new Set(this.paused ? [] : ticks.map(tick => tick.key))
    for (const [key, scheduled] of this.ticks) {
      if (scheduled.atS < now - TICK_SECONDS) this.ticks.delete(key)
      else if (!wanted.has(key) && scheduled.atS > now) {
        scheduled.source.stop(now)
        this.ticks.delete(key)
      }
    }
    if (this.paused) return
    for (const tick of ticks) {
      if (this.ticks.has(tick.key) || tick.inS < 0) continue
      const source = context.createBufferSource()
      const buffers = this.tickBuffersOf(context)
      source.buffer = tick.on ? buffers.on : buffers.off
      const gain = context.createGain()
      gain.gain.value = TICK_LEVEL
      source.connect(gain).connect(this.masterOf(context))
      const atS = now + tick.inS
      source.start(atS)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }
      this.ticks.set(tick.key, { source, atS })
    }
  }

  dispose(): void {
    this.setTicks([])
    for (const id of [...this.voices.keys()]) this.release(id)
    this.liveOutput.release(this.context)
    this.context = undefined
    this.master = undefined
  }

  private masterOf(context: BaseAudioContext): GainNode {
    if (!this.master) {
      this.master = context.createGain()
      this.master.gain.value = this.level
      this.master.connect(context.destination)
    }
    return this.master
  }

  /** Build the requested live voices in silence before the player starts its clock.
   * A seek while paused discards them through the usual setVoices/apply path. */
  prepare(): void {
    if (this.paused && this.requested.length && AudioUnlock.isLive(this.context)) this.apply(true)
  }

  private apply(preparing = false): void {
    const context = this.context
    if (!context) return
    const wanted = this.paused && !preparing ? [] : this.requested.filter(voice => voice.inside || voice.distanceM < MAX_AUDIBLE_M)
    const ids = new Set(wanted.map(voice => voice.id))
    for (const id of [...this.voices.keys()]) if (!ids.has(id)) this.release(id)
    for (const voice of wanted) {
      const built = this.voices.get(voice.id) ?? this.build(context, voice.id)
      if (preparing) continue
      if (!built.started) {
        for (const source of built.sources) source.start(SoundClock.now(context))
        built.started = true
      }
      this.retarget(context, built, voice)
    }
  }

  private build(context: BaseAudioContext, id: string): Voice {
    const output = context.createGain()
    output.gain.value = 0
    const cabin = context.createBiquadFilter()
    cabin.type = "lowpass"
    cabin.connect(output).connect(this.masterOf(context))

    const firing = context.createOscillator()
    firing.type = "sawtooth"
    const crank = context.createOscillator()
    crank.type = "sine"
    const engineGain = context.createGain()
    const engineTone = context.createBiquadFilter()
    engineTone.type = "lowpass"
    engineTone.frequency.value = 900
    firing.connect(engineTone)
    crank.connect(engineTone)
    engineTone.connect(engineGain).connect(cabin)

    const noise = () => {
      const source = context.createBufferSource()
      source.buffer = this.noise(context)
      source.loop = true
      source.loopStart = Math.random() * NOISE_SECONDS * 0.5
      return source
    }
    const knockSource = noise()
    const knock = context.createBiquadFilter()
    knock.type = "bandpass"
    knock.Q.value = 4
    const knockGain = context.createGain()
    knockSource.connect(knock).connect(knockGain).connect(cabin)

    const roadSource = noise()
    const roadFilter = context.createBiquadFilter()
    roadFilter.type = "lowpass"
    roadFilter.frequency.value = 600
    const roadGain = context.createGain()
    roadSource.connect(roadFilter).connect(roadGain).connect(cabin)

    const windSource = noise()
    const windFilter = context.createBiquadFilter()
    windFilter.type = "bandpass"
    windFilter.frequency.value = 1400
    windFilter.Q.value = 0.7
    const windGain = context.createGain()
    windSource.connect(windFilter).connect(windGain).connect(cabin)

    const starter = context.createOscillator()
    starter.type = "sawtooth"
    const strain = context.createOscillator()
    strain.type = "sine"
    const strained = context.createGain()
    strained.gain.value = 1 - STARTER_STRAIN
    const straining = context.createGain()
    straining.gain.value = STARTER_STRAIN
    const slowed = context.createGain()
    slowed.gain.value = 0
    const starterGain = context.createGain()
    starterGain.gain.value = 0
    strain.connect(straining).connect(strained.gain)
    strain.connect(slowed).connect(starter.frequency)
    starter.connect(strained).connect(starterGain).connect(cabin)

    const sources = [firing, crank, starter, strain, knockSource, roadSource, windSource]
    const voice: Voice = {
      started: false,
      nodes: [output, cabin, engineGain, engineTone, knock, knockGain, roadFilter, roadGain, windFilter, windGain, strained, straining, slowed, starterGain, ...sources],
      sources, firing, crank, starter, strain, slowed, starterGain, knock, engineGain, knockGain, roadGain, windGain, cabin, output
    }
    this.voices.set(id, voice)
    return voice
  }

  private retarget(context: BaseAudioContext, voice: Voice, { profile, state, noise, inside, windowsOpen, distanceM }: VehicleVoice): void {
    const now = SoundClock.now(context)
    const set = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, SMOOTHING_S)
    const revsPerSecond = state.rpm / 60
    const firingHz = (revsPerSecond * profile.cylinders) / 2
    const revs = Math.min(1, state.rpm / profile.shiftUpRpm)
    const speed = Math.min(1.5, state.speedMps / 30)
    set(voice.firing.frequency, firingHz)
    set(voice.crank.frequency, revsPerSecond)
    set(voice.knock.frequency, firingHz * 3)
    // A stopped engine makes no sound of its own, though the tyres and the air still do while it coasts.
    const turning = state.rpm > 0 ? 1 : 0
    set(voice.engineGain.gain, turning * profile.engineGain * (0.25 + 0.75 * state.load) * (0.5 + 0.5 * revs) * 0.3)
    set(voice.knockGain.gain, turning * profile.roughness * (0.2 + 0.8 * state.load) * 0.4)
    const meshHz = revsPerSecond * RING_TEETH
    const starting = state.starter ?? 0
    if (starting > 0) {
      set(voice.starter.frequency, meshHz)
      set(voice.strain.frequency, firingHz)
      set(voice.slowed.gain, meshHz * STARTER_SLOWED)
    }
    set(voice.starterGain.gain, starting * STARTER_LEVEL)
    set(voice.roadGain.gain, profile.roadGain * speed ** 1.5 * 0.8)
    const open = !inside || windowsOpen
    set(voice.windGain.gain, speed ** 2 * (open ? 0.5 : 0.06))
    // Where it is heard from: a closed cabin muffles, an open window lets the highs in, the air
    // takes them away with distance, and the level falls as the distance grows.
    const cutoff = inside ? (windowsOpen ? 3500 : 700) : 8000 / (1 + distanceM / 60)
    set(voice.cabin.frequency, cutoff)
    const level = inside ? 0.5 : Math.min(1, 8 / Math.max(distanceM, 1))
    set(voice.output.gain, level * noise)
  }

  private release(id: string): void {
    const voice = this.voices.get(id)
    if (!voice) return
    this.voices.delete(id)
    if (!voice.started) {
      for (const node of voice.nodes) node.disconnect()
      return
    }
    const context = this.context
    if (!context) return
    const now = SoundClock.now(context)
    voice.output.gain.setTargetAtTime(0, now, RELEASE_S / 3)
    // In a film, stopped where the fade is over on its timeline: a timer runs on the reader's clock, while the film is laid out ahead.
    if (SoundClock.isFilm(context)) return SoundClock.stopThen(voice.sources, voice.nodes, now + RELEASE_S * 3)
    setTimeout(() => {
      for (const source of voice.sources) {
        try {
          source.stop()
        } catch {
          // Already stopped.
        }
      }
      for (const node of voice.nodes) node.disconnect()
    }, RELEASE_S * 1000 * 3)
  }

  /** The tick and the tock: a decaying burst of noise and a ring of the relay's case, a little higher as it closes than as it opens. */
  private tickBuffersOf(context: BaseAudioContext): { on: AudioBuffer, off: AudioBuffer } {
    if (this.tickBuffers) return this.tickBuffers
    const make = (ringHz: number) => {
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * TICK_SECONDS), context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        const s = i / context.sampleRate
        data[i] = Math.exp(-s / 0.0015) * (Math.random() * 2 - 1) * 0.6 + Math.exp(-s / 0.004) * Math.sin(2 * Math.PI * ringHz * s) * 0.5
      }
      return buffer
    }
    this.tickBuffers = { on: make(3200), off: make(2500) }
    return this.tickBuffers
  }

  private noise(context: BaseAudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer
    const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.noiseBuffer = buffer
    return buffer
  }
}
