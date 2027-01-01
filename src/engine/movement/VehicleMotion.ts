import type { DecorObject, DecorPlacementKeyframe } from "../model/Decor.js"

/** A time over which a vehicle gains or loses speed at a constant rate. */
interface SpeedRamp {
  startMs: number
  endMs: number
  /** Speed at its start, m/s along the way the track goes. */
  fromMps: number
  /** Metres per second squared: negative when it brakes. */
  accelerationMps2: number
}

/**
 * How a vehicle goes along a track that only says where it was at a few instants: it has a mass and an engine, and neither sets off nor stops at
 * once. Between two keyframes it changes speed, holds it, and changes it again, covering exactly the distance stated in exactly the time stated, so
 * that it still is where the recording says at the instants the recording says; its speed has no jump from one stretch to the next.
 *
 * Its body, hung on springs, dives when it brakes and squats when it pulls away, and when it has stopped comes back past level and rocks there a
 * moment. Derived from the track, never recorded, and worked out for any instant on its own: a replay can be dragged through.
 */
export class VehicleMotion {

  /** How fast a driver in no hurry changes speed, m/s²: a change is spread over the time this asks for, or half the stretch when that is shorter. */
  private static readonly EASY_MPS2 = 1.5
  /** How often a car's body rocks nose to tail on its springs, Hz, and how much of that its dampers take off (1 would let none through). */
  private static readonly ROCK_HZ = 1.2
  private static readonly DAMPING = 0.25
  /**
   * How long a foot takes to press a pedal or to ease off it, seconds: two swings of the body or more in ordinary driving, one when it brakes hard.
   * The body then follows without rocking, as it does on the road whenever the speed changes. Only the wheels stopping take the braking away at once,
   * and leave the body to swing back.
   */
  private static readonly PEDAL_S = 2.5
  private static readonly HARD_PEDAL_S = 0.85
  /** A change of acceleration made gently up to the first, and as fast as a foot goes from the second on, m/s². */
  private static readonly GENTLE_MPS2 = 2
  private static readonly HARD_MPS2 = 5
  /** How far the body pitches, degrees per m/s²: some 3.5° for a deceleration of 1 g, a softly sprung car's. */
  private static readonly PITCH_DEG_PER_MPS2 = 0.35
  /** No tyre holds more than this, m/s²: a track that asks for more says its instants roughly. */
  private static readonly GRIP_MPS2 = 9
  /** How far those inside are carried forward on their seat, metres per m/s². */
  private static readonly SWAY_M_PER_MPS2 = 0.006
  /** After this the body has stopped rocking, ms. */
  private static readonly ROCKS_MS = 6000

  /** What share of the way from keyframe `index` to the next is covered at `t`. */
  static shareAt(track: readonly DecorPlacementKeyframe[], index: number, t: number): number {
    const from = track[index]
    const distanceM = VehicleMotion.distance(from, track[index + 1])
    const spanMs = track[index + 1].t - from.t
    if (spanMs <= 0) return 0
    if (distanceM === 0) return (t - from.t) / spanMs
    let covered = 0
    for (const ramp of VehicleMotion.rampsOf(track, index)) {
      const s = (Math.min(t, ramp.endMs) - ramp.startMs) / 1000
      if (s <= 0) break
      covered += ramp.fromMps * s + ramp.accelerationMps2 * s * s / 2
    }
    return Math.min(1, Math.max(0, covered / distanceM))
  }

  /** How far the nose of a vehicle is up (positive) or down at `t`, degrees, for its changes of speed: 0 for one that states no track. */
  static pitchDegAt(decor: DecorObject, t: number): number {
    return VehicleMotion.PITCH_DEG_PER_MPS2 * VehicleMotion.feltAt(decor, t)
  }

  /** How far forward of their place those inside are carried at `t`, metres. */
  static swayM(decor: DecorObject, t: number): number {
    return -VehicleMotion.SWAY_M_PER_MPS2 * VehicleMotion.feltAt(decor, t)
  }

  /**
   * The acceleration as the body on its springs answers it at `t`, m/s². It is constant over each ramp, so the answer is the sum of those to each of
   * its steps, which are known in closed form.
   */
  private static feltAt(decor: DecorObject, t: number): number {
    const track = decor.track
    if (decor.kind !== "vehicle" || !track || track.length < 2 || t < track[0].t) return 0
    let felt = 0
    let before = 0
    let known = false
    const step = (atMs: number, acceleration: number, pressedS: number) => {
      const s = (t - atMs) / 1000
      felt += (acceleration - before) * (!known ? 1 : VehicleMotion.easedAnswer(s, pressedS))
      before = acceleration
      known = true
    }
    for (let index = 0; index < track.length - 1 && track[index].t < t; index++) {
      if (track[index + 1].t < t - VehicleMotion.ROCKS_MS) continue
      // In the air, it has no wheels on the ground to brake with.
      const grounded = !track[index].altitudeM && !track[index + 1].altitudeM
      const stands = VehicleMotion.standsFrom(track, index)
      const stopsNext = VehicleMotion.standsFrom(track, index + 1)
      const ahead = grounded ? VehicleMotion.aheadness(decor, track[index], track[index + 1]) : 0
      for (const ramp of VehicleMotion.rampsOf(track, index)) {
        if (ramp.startMs >= t) break
        const acceleration = ahead * Math.max(-VehicleMotion.GRIP_MPS2, Math.min(VehicleMotion.GRIP_MPS2, ramp.accelerationMps2))
        // Standing, nothing brakes it any more; and the pedal it stops with is down before it has.
        const pressedS = stands ? 0 : Math.min(VehicleMotion.pedalS(acceleration - before), stopsNext ? (track[index + 1].t - ramp.startMs) / 1000 : Infinity)
        step(ramp.startMs, acceleration, pressedS)
      }
    }
    if (known && t > track[track.length - 1].t) step(track[track.length - 1].t, 0, VehicleMotion.pedalS(before))
    return felt
  }

  /** Whether it goes the way it points, 1, backs up, -1 (braking then lifts its nose), or slides across, 0 and between. */
  private static aheadness(decor: DecorObject, from: DecorPlacementKeyframe, to: DecorPlacementKeyframe): number {
    const headingDeg = from.headingDeg ?? decor.headingDeg
    const [eastM, northM] = [to.eastM - from.eastM, to.northM - from.northM]
    const distanceM = Math.hypot(eastM, northM)
    if (headingDeg === undefined || distanceM === 0) return 1
    const heading = headingDeg * Math.PI / 180
    return (eastM * Math.sin(heading) + northM * Math.cos(heading)) / distanceM
  }

  /** How much of a step a damped spring has answered `s` seconds after it: 0 at once, past 1 as it swings over, 1 in the end. */
  private static answer(s: number): number {
    const rate = 2 * Math.PI * VehicleMotion.ROCK_HZ
    const swing = Math.sqrt(1 - VehicleMotion.DAMPING ** 2)
    return 1 - Math.exp(-VehicleMotion.DAMPING * rate * s) * (Math.cos(rate * swing * s) + VehicleMotion.DAMPING / swing * Math.sin(rate * swing * s))
  }

  /** The same, of a change spread evenly over `pressedS`: the mean of the answers to all the small steps it is made of. */
  private static easedAnswer(s: number, pressedS: number): number {
    if (pressedS < 1e-3) return VehicleMotion.answer(s)
    return (VehicleMotion.answered(s) - VehicleMotion.answered(Math.max(0, s - pressedS))) / pressedS
  }

  /** How long a change of acceleration is spread over, seconds (see PEDAL_S). */
  private static pedalS(change: number): number {
    const hard = Math.min(1, Math.max(0, (Math.abs(change) - VehicleMotion.GENTLE_MPS2) / (VehicleMotion.HARD_MPS2 - VehicleMotion.GENTLE_MPS2)))
    return VehicleMotion.PEDAL_S + (VehicleMotion.HARD_PEDAL_S - VehicleMotion.PEDAL_S) * hard
  }

  /** Whether it stands from keyframe `index` to the next. */
  private static standsFrom(track: readonly DecorPlacementKeyframe[], index: number): boolean {
    return index + 1 < track.length && VehicleMotion.distance(track[index], track[index + 1]) === 0
  }

  /** The integral of `answer` from 0 to `s`. */
  private static answered(s: number): number {
    const rate = 2 * Math.PI * VehicleMotion.ROCK_HZ
    const decay = VehicleMotion.DAMPING * rate
    const turn = rate * Math.sqrt(1 - VehicleMotion.DAMPING ** 2)
    const left = Math.exp(-decay * s)
    const [cos, sin] = [Math.cos(turn * s), Math.sin(turn * s)]
    return s - (left * (turn * sin - decay * cos) + decay + decay / turn * (turn - left * (decay * sin + turn * cos))) / rate ** 2
  }

  /** The stretch from keyframe `index` to the next, as its changes of speed and what it holds between them. */
  private static rampsOf(track: readonly DecorPlacementKeyframe[], index: number): SpeedRamp[] {
    const [from, to] = [track[index], track[index + 1]]
    const seconds = (to.t - from.t) / 1000
    if (seconds <= 0) return []
    const distanceM = VehicleMotion.distance(from, to)
    if (distanceM === 0) return [{ startMs: from.t, endMs: to.t, fromMps: 0, accelerationMps2: 0 }]
    const mean = distanceM / seconds
    const first = VehicleMotion.speedAt(track, index)
    const last = VehicleMotion.speedAt(track, index + 1)
    const lasting = (speed: number) => Math.min(seconds / 2, Math.abs(mean - speed) / VehicleMotion.EASY_MPS2)
    const [gaining, losing] = [lasting(first), lasting(last)]
    // The speed held between the two, which makes up the distance.
    const held = (distanceM - first * gaining / 2 - last * losing / 2) / (seconds - gaining / 2 - losing / 2)
    const ramps: SpeedRamp[] = []
    const [heldFromMs, heldToMs] = [from.t + gaining * 1000, to.t - losing * 1000]
    if (gaining > 0) ramps.push({ startMs: from.t, endMs: heldFromMs, fromMps: first, accelerationMps2: (held - first) / gaining })
    if (heldToMs - heldFromMs > 1e-6) ramps.push({ startMs: heldFromMs, endMs: heldToMs, fromMps: held, accelerationMps2: 0 })
    if (losing > 0) ramps.push({ startMs: heldToMs, endMs: to.t, fromMps: held, accelerationMps2: (last - held) / losing })
    return ramps
  }

  /**
   * The speed a vehicle passes keyframe `index` at, m/s: none where it stands before or after, or turns back; else between those of the two stretches.
   * At either end of the track it was already going, or went on.
   */
  private static speedAt(track: readonly DecorPlacementKeyframe[], index: number): number {
    const mean = (k: number) => VehicleMotion.distance(track[k], track[k + 1]) / Math.max(1e-3, (track[k + 1].t - track[k].t) / 1000)
    if (index === 0) return mean(0)
    if (index === track.length - 1) return mean(index - 1)
    const [before, at, after] = [track[index - 1], track[index], track[index + 1]]
    const onward = (at.eastM - before.eastM) * (after.eastM - at.eastM) + (at.northM - before.northM) * (after.northM - at.northM)
    if (onward <= 0) return 0
    const [came, goes] = [mean(index - 1), mean(index)]
    const [cameMs, goesMs] = [at.t - before.t, after.t - at.t]
    if (cameMs <= 0 || goesMs <= 0) return Math.min(came, goes)
    // What a steady change of speed over both would have it pass at. At most twice the slower one: the speed held on either side is then never negative.
    return Math.min(2 * came, 2 * goes, (came * goesMs + goes * cameMs) / (cameMs + goesMs))
  }

  private static distance(a: DecorPlacementKeyframe, b: DecorPlacementKeyframe): number {
    return Math.hypot(b.eastM - a.eastM, b.northM - a.northM, (b.altitudeM ?? 0) - (a.altitudeM ?? 0))
  }
}
