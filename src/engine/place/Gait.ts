import type { Sighting } from "../model/Sighting.js"
import type { DecorObject } from "../model/Decor.js"
import { geoToLocalMeters } from "../../render3d/terrain/GeoProjection.js"
import { ObserverPath } from "./ObserverPath.js"
import { Stance } from "./Stance.js"
import { DriverLook } from "./DriverLook.js"
import { ObserverRide } from "./ObserverRide.js"

/**
 * Where the observer's eye is, relative to where the path alone would put it — metres, east/north
 * on the ground and up.
 *
 * A DISPLACEMENT and not a pose: it is added on top of whatever the recording states, the same way
 * a reader's own look-around is (see SceneRenderer.setLookOffset), and for the same reason. Nobody
 * wrote down which foot Masse was on.
 */
export interface GaitOffset {
  eastM: number
  northM: number
  upM: number
  /**
   * How far the walking cycle has turned the instrument at this instant, degrees, in the same three
   * senses and with the same signs as the pose's own headingDeg/pitchDeg/rollDeg — so a caller adds
   * them and needs to know nothing else.
   *
   * WHAT REACHES THE IMAGE, not what the body did: the three translations above are the carrier's
   * own and cannot be anything else, but a rotation can be cancelled before it is ever recorded,
   * and in a observer's own eye it very nearly is (see Gait.of and Instrument.stabilization). An eye
   * gets a residue of a fraction of a degree; a camera in the same hand gets the lot.
   */
  rollDeg: number
  pitchDeg: number
  yawDeg: number
}

/** One stretch of path over which the observer travelled at one speed, with the walking cycle's
 * own state at its start. Precomputed because the phase at any instant depends on every stretch
 * before it: a walk is a count of steps taken, not a function of the clock. */
interface GaitStretch {
  startMs: number
  endMs: number
  speedMPerS: number
  /** Direction of travel, unit, in the ground plane. */
  eastUnit: number
  northUnit: number
  /** Steps per second here — zero for a stretch that is not a walk at all (see Gait.stepHzFor). */
  stepHz: number
  /** Steps taken since the recording began, at startMs. Fractional: it is a phase, not a count. */
  stepsBefore: number
  /** Whether the steps are those of a run, whose cycle is another one (see Gait.RUN_STEP_HZ). */
  runs: boolean
  /** Whether the observer was still (or carried) before/after this stretch: where the body lurches (see joltAt). */
  startsHere: boolean
  stopsHere: boolean
  /** Whether the walk is starting/ending here rather than continuing from/into the next stretch,
   * which is what decides if the cycle has to be ramped up or down across it (see amplitudeAt). */
  rampsIn: boolean
  rampsOut: boolean
}

/**
 * The small movement of walking, derived from the path the observer is already recorded as having
 * taken.
 *
 * A observer who walks is carried up and down, and side to side, by their own legs: the head rises
 * and falls about five centimetres twice per stride, and sways a few centimetres once per stride.
 * It is a real displacement of the eye, so it is a real parallax — near scenery shifts against far
 * scenery, exactly as it does when the observer covers ground, only faster and much smaller.
 *
 * WHY IT IS WORTH RENDERING AT ALL, given the size of it: because parallax is the one cue that
 * separates something a few metres away from something far off, and it is the near foreground that
 * carries it. At Masse's own walking speed the eye's two-and-a-half-centimetre rise moves a lavender
 * row a metre and a half away by about a degree, and moves an object sixty metres away by an
 * arcminute — one part in forty. A reconstruction that renders both as equally rigid is quietly
 * claiming the foreground was as far off as the phenomenon.
 *
 * WHAT IT DELIBERATELY DOES NOT DO is rotate anything. A walking head is stabilised, and the eye in
 * it is stabilised again by the vestibulo-ocular reflex, so the image a observer gets does NOT roll
 * with their gait the way a hand-held camera's does. Rolling an eye's view would be reproducing a
 * convention of cinema rather than an observation. Rotation is a separate question with a separate
 * answer per instrument, and it is not this class's.
 *
 * DERIVED, NEVER RECORDED: nothing here is stored in a case file, and no case file can state it.
 * A recording says where the observer was and when; that they had legs is not a further claim.
 */
export class Gait {
  /** The speed the cadence law below is anchored at, and the cadence there — an ordinary adult
   * walk, and about 114 steps a minute, which is what walking sounds like. */
  private static readonly REFERENCE_SPEED_M_PER_S = 1.4
  private static readonly REFERENCE_STEP_HZ = 1.9

  /** Walking faster is done mostly with longer steps and only partly with quicker ones, which is
   * why this is well under 1: cadence goes as about the 0.43 power of speed and stride length as
   * the rest (Grieve, "Gait patterns and the speed of walking", 1968). Getting the split wrong is
   * not cosmetic — a linear-in-speed cadence would have a observer at 2 m/s stepping half again as
   * fast as they really do, and the whole oscillation is at that frequency. */
  private static readonly CADENCE_EXPONENT = 0.43

  /** Half of the head's peak-to-peak rise per metre per second of walking speed. The rise grows
   * with speed roughly linearly, from a couple of centimetres at a stroll to six or seven at the
   * fastest walk (Hirasaki et al., "Effects of walking velocity on vertical head and body movements
   * during locomotion", 1999); this constant puts it at five centimetres peak-to-peak at the
   * reference speed. */
  private static readonly RISE_M_PER_M_PER_S = 0.0175

  /** Half the head's peak-to-peak side-to-side sway, metres. Flat in speed rather than growing with
   * it, unlike the rise: walking faster narrows the step as much as it quickens it, and the sway
   * stays around three and a half centimetres across the ordinary range. */
  private static readonly SWAY_M = 0.0175

  /** Under this the observer is not walking anywhere — they are standing, and a standing body's own
   * sway is a different phenomenon on a different time scale, not a slow walk. */
  private static readonly SLOWEST_WALK_M_PER_S = 0.2

  /**
   * Over this it is not a walk: people break into a run at about this speed. A run is not the walking cycle scaled up (see RUN_STEP_HZ),
   * and a speed alone does not say that somebody runs: a ship or a slow car goes as fast. So it is a run only when the recording says the
   * observer was on foot, by stating the vehicle they had got out of, or had yet to get into (see ObserverRide). Otherwise nothing is
   * derived, rather than a body's movement given to what may have been a vehicle.
   */
  private static readonly FASTEST_WALK_M_PER_S = 2.2

  /** Over this nobody runs across open ground in their clothes: a sprinter's speed, and a path stated so is not one of footsteps. */
  private static readonly FASTEST_RUN_M_PER_S = 9

  /**
   * How often a runner steps. An adult's cadence hardly depends on speed up to about 11 km/h, where it is 2.5 steps a second (Schepens,
   * Willems & Cavagna, "The mechanics of running in children", 1998), and quickens beyond it.
   */
  private static readonly RUN_STEP_HZ = 2.5
  private static readonly RUN_STEADY_CADENCE_M_PER_S = 11 / 3.6
  /** How the cadence grows with speed beyond that: to three and a half to four steps a second in a sprint. An approximation. */
  private static readonly RUN_CADENCE_EXPONENT = 0.4

  private static readonly GRAVITY_M_PER_S2 = 9.81

  /** Half a runner's side-to-side sway, metres: a runner's feet land almost on one line, where a walker's keep apart. An approximation. */
  private static readonly RUN_SWAY_M = 0.01

  /**
   * How far the head turns over the cycle, degrees of amplitude at the reference speed — roll and
   * yaw once per stride, pitch twice, and all three growing with speed the way the rise does.
   *
   * Measured at the HEAD (Pozzo, Berthoz & Lefort, "Head stabilization during various locomotor
   * tasks in humans", 1990, and the head-stabilization literature after it), which is exactly right
   * for the eye in it and an approximation for a camera in the hands below it: an arm is not a neck.
   * Held to be the same for both here because the difference is smaller than the spread between one
   * walker and the next, and because inventing a second set of numbers for hands nobody measured
   * would be inventing precision rather than adding it.
   */
  private static readonly HEAD_ROLL_DEG = 1.5
  private static readonly HEAD_PITCH_DEG = 1.25
  private static readonly HEAD_YAW_DEG = 1

  /** What a observer who is not walking is displaced by. Frozen: it is handed out repeatedly. */
  /**
   * The jolt of stopping and of setting off. A walker who stops does not stop at once: the legs
   * brake, the trunk carries on, and the head goes forward a few centimetres and comes back in a
   * damped nod that has died out within a second. Setting off does the opposite, more gently: the
   * head lags as the body is pushed forward. The distances are an ordinary adult's on a firm stop
   * from a normal walk, scaled with the speed walked at; the body's pitch goes through the
   * instrument's stabilisation like every other rotation here, so an eye's image barely turns and a
   * hand-held camera's does.
   */
  private static readonly STOP_LURCH_M = 0.035
  private static readonly STOP_PITCH_DEG = 3
  private static readonly START_LURCH_M = 0.015
  private static readonly START_PITCH_DEG = 1.2
  /** How fast the nod swings, and how fast it dies: about a second and a half of motion in all. */
  private static readonly JOLT_HZ = 1.4
  private static readonly JOLT_DECAY_S = 0.35
  private static readonly JOLT_LASTS_MS = 1500

  static readonly STILL: GaitOffset = Object.freeze({
    eastM: 0,
    northM: 0,
    upM: 0,
    rollDeg: 0,
    pitchDeg: 0,
    yawDeg: 0
  })

  private constructor(
    private readonly stretches: ReadonlyArray<GaitStretch>,
    /** The share of the head's own rotation that survives as far as the image — see
     * Instrument.stabilization, and GaitOffset.rollDeg for why the translations have no such share. */
    private readonly rotationPassed: number
  ) {}

  /**
   * The gait implied by a recording's own observer track, or undefined when the recording states no
   * path to walk along — one point, or none, which is most recordings.
   *
   * Check the actual coordinates and times on every call. Editors can mutate a
   * pose in place. The instrument may also change independently of the walk.
   */
  static of(sighting: Sighting, tMs = 0): Gait | undefined {
    const track = sighting.observerTrack
    if (track.allKeyframes.length < 2) return undefined
    let cached = Gait.walks.get(track)
    const rides = sighting.decor.filter(decor => ObserverRide.isRide(decor))
    const seats = JSON.stringify(rides.map(ride => [ride.observerSide, ride.observerKeyframes]))
    if (!cached || cached.seats !== seats || !Gait.matches(cached.path, sighting)) {
      const path = ObserverPath.of(sighting)
      if (!path || path.points.length < 2) return undefined
      cached = { path, seats, stretches: Gait.stretchesOf(path, rides) }
      Gait.walks.set(track, cached)
    }
    return cached.stretches && new Gait(cached.stretches, 1 - (sighting.instrumentAt(tMs).stabilization ?? 0))
  }

  private static readonly walks = new WeakMap<Sighting["observerTrack"], { path: ObserverPath, seats: string, stretches?: GaitStretch[] }>()

  private static matches(path: ObserverPath, sighting: Sighting): boolean {
    let i = 0
    for (const { t, pose } of sighting.observerTrack.allKeyframes) {
      if (pose.lat === undefined || pose.lng === undefined) continue
      const point = path.points[i++]
      if (!point || t !== point.t || pose.lat !== point.lat || pose.lng !== point.lng) return false
    }
    return i === path.points.length
  }

  private static stretchesOf(path: ObserverPath, rides: readonly DecorObject[]): GaitStretch[] | undefined {
    const stretches: GaitStretch[] = []
    let stepsBefore = 0
    for (let index = 1; index < path.points.length; index++) {
      const from = path.points[index - 1]
      const to = path.points[index]
      const seconds = (to.t - from.t) / 1000
      if (seconds <= 0) continue
      const local = geoToLocalMeters(to.lat, to.lng, from.lat, from.lng)
      const eastM = local.x
      const northM = -local.z
      const metres = Math.hypot(eastM, northM)
      const speedMPerS = metres / seconds
      // Seated in a vehicle, nobody steps, however slowly it goes. Out of one the recording states, they are on foot.
      const aboard = rides.some(ride => ObserverRide.isRide(ride, (from.t + to.t) / 2))
      const runs = rides.length > 0 && !aboard && speedMPerS > Gait.FASTEST_WALK_M_PER_S && speedMPerS <= Gait.FASTEST_RUN_M_PER_S
      const stepHz = aboard ? 0 : runs ? Gait.runStepHzFor(speedMPerS) : Gait.stepHzFor(speedMPerS)
      stretches.push({
        startMs: from.t,
        endMs: to.t,
        speedMPerS,
        eastUnit: metres > 0 ? eastM / metres : 0,
        northUnit: metres > 0 ? northM / metres : 0,
        stepHz,
        stepsBefore,
        runs,
        // Filled in below, once every stretch is known and each one can see its neighbours.
        startsHere: true,
        stopsHere: true,
        rampsIn: true,
        rampsOut: true
      })
      // Only a walk advances the cycle. A observer who stood still for a minute did not come out of
      // it mid-step, and which foot they set off on again is not in any file.
      stepsBefore += stepHz * seconds
    }
    for (let index = 0; index < stretches.length; index++) {
      const previous = stretches[index - 1]
      const next = stretches[index + 1]
      const stretch = stretches[index]
      stretch.startsHere = previous === undefined || previous.stepHz === 0
      stretch.stopsHere = next === undefined || next.stepHz === 0
      // A walk that breaks into a run changes cycle over a step, without the lurch of setting off.
      stretch.rampsIn = stretch.startsHere || previous!.runs !== stretch.runs
      stretch.rampsOut = stretch.stopsHere || next!.runs !== stretch.runs
    }
    if (!stretches.some(stretch => stretch.stepHz > 0)) return undefined
    return stretches
  }

  /**
   * How fast the observer is stepping at a given speed, or zero when what they are doing is not
   * walking — see SLOWEST_WALK_M_PER_S and FASTEST_WALK_M_PER_S for both refusals.
   */
  /** Metres a step covers at `speedMPerS`, by the same law as the cadence (see stepHzFor): the quicker the walk, the longer its steps. */
  static stepLengthM(speedMPerS: number): number {
    return speedMPerS > 0 ? speedMPerS / (Gait.REFERENCE_STEP_HZ * Math.pow(speedMPerS / Gait.REFERENCE_SPEED_M_PER_S, Gait.CADENCE_EXPONENT)) : 0
  }

  /**
   * Everything the observer's own body does to the instrument at `tMs`: the walk when there is one
   * (see offsetAt), and the slow sway of a body that is never quite still (see Stance). The one
   * place to ask, so that the scene, its roll and the overlay drawn above it move together.
   * `steady` leaves the sway out: an editor, where an author lines shapes up on the scene.
   * `stated` leaves out the look down the road of somebody driven along it (see DriverLook), which is there however the replay is
   * paused or dragged through, or the view would jump at every pause: only an author setting the look itself is shown it as stated.
   */
  static bodyAt(sighting: Sighting, tMs: number, steady = false, stated = false): GaitOffset {
    const walk = Gait.of(sighting, tMs)?.offsetAt(tMs) ?? Gait.STILL
    const body = steady ? walk : Gait.add(walk, Stance.of(sighting, tMs)?.offsetAt(tMs))
    const lookDeg = stated ? 0 : DriverLook.yawAt(sighting, tMs)
    return lookDeg === 0 ? body : { ...body, yawDeg: body.yawDeg + lookDeg }
  }

  private static stepHzFor(speedMPerS: number): number {
    if (speedMPerS < Gait.SLOWEST_WALK_M_PER_S || speedMPerS > Gait.FASTEST_WALK_M_PER_S) return 0
    return Gait.REFERENCE_STEP_HZ * Math.pow(speedMPerS / Gait.REFERENCE_SPEED_M_PER_S, Gait.CADENCE_EXPONENT)
  }

  private static runStepHzFor(speedMPerS: number): number {
    return Gait.RUN_STEP_HZ * Math.pow(Math.max(1, speedMPerS / Gait.RUN_STEADY_CADENCE_M_PER_S), Gait.RUN_CADENCE_EXPONENT)
  }

  /**
   * Half a runner's rise and fall at a cadence, metres: not a figure of its own but what being off the ground imposes. At the top of the
   * step the body is in the air and falls at g, so an oscillation of that frequency has an amplitude of g / (2 pi f)^2: eight centimetres
   * from bottom to top at two and a half steps a second, which is what a runner's is.
   */
  private static runRiseM(stepHz: number): number {
    return Gait.GRAVITY_M_PER_S2 / (2 * Math.PI * stepHz) ** 2
  }

  /**
   * Where the observer's eye sits at t, relative to the path's own answer.
   *
   * Phase zero is midstance on the right foot: the head is at the top of its rise and furthest over
   * to that side, which is the one instant of the cycle where the two are locked together. Which
   * foot, and therefore whether the sway starts to the right or the left, is arbitrary and stated
   * here only so that the rise and the sway keep the relationship they really have — the head rises
   * twice per stride and sways once, and the sway reaches its extreme over the foot being stood on.
   */
  offsetAt(tMs: number): GaitOffset {
    return Gait.add(this.cycleAt(tMs), this.joltAt(tMs))
  }

  /** The jolt of the nearest stop or start still ringing at `tMs` — see STOP_LURCH_M. */
  private joltAt(tMs: number): GaitOffset | undefined {
    for (const stretch of this.stretches) {
      if (stretch.stepHz === 0) continue
      const pace = stretch.speedMPerS / Gait.REFERENCE_SPEED_M_PER_S
      const jolt = (sinceMs: number, lurchM: number, pitchDeg: number, sign: number): GaitOffset | undefined => {
        if (sinceMs < 0 || sinceMs > Gait.JOLT_LASTS_MS) return undefined
        const seconds = sinceMs / 1000
        const swing = Math.exp(-seconds / Gait.JOLT_DECAY_S) * Math.sin(2 * Math.PI * Gait.JOLT_HZ * seconds)
        const forward = sign * lurchM * pace * swing
        return {
          eastM: forward * stretch.eastUnit,
          northM: forward * stretch.northUnit,
          upM: -Math.abs(forward) * 0.3,
          rollDeg: 0,
          // Leaning forward is looking down: a negative pitch.
          pitchDeg: -sign * pitchDeg * pace * swing * this.rotationPassed,
          yawDeg: 0
        }
      }
      const stopping = stretch.stopsHere ? jolt(tMs - stretch.endMs, Gait.STOP_LURCH_M, Gait.STOP_PITCH_DEG, 1) : undefined
      if (stopping) return stopping
      const starting = stretch.startsHere ? jolt(tMs - stretch.startMs, Gait.START_LURCH_M, Gait.START_PITCH_DEG, -1) : undefined
      if (starting) return starting
    }
    return undefined
  }

  private static add(a: GaitOffset, b: GaitOffset | undefined): GaitOffset {
    if (!b) return a
    return {
      eastM: a.eastM + b.eastM, northM: a.northM + b.northM, upM: a.upM + b.upM,
      rollDeg: a.rollDeg + b.rollDeg, pitchDeg: a.pitchDeg + b.pitchDeg, yawDeg: a.yawDeg + b.yawDeg
    }
  }

  /** The walking cycle itself at `tMs`: the rise, the sway, the residual turns. */
  private cycleAt(tMs: number): GaitOffset {
    const stretch = this.stretches.find(candidate => tMs >= candidate.startMs && tMs <= candidate.endMs)
    if (!stretch || stretch.stepHz === 0) return Gait.STILL
    const steps = stretch.stepsBefore + (stretch.stepHz * (tMs - stretch.startMs)) / 1000
    const stepAngle = 2 * Math.PI * steps
    const settled = this.amplitudeAt(stretch, tMs)
    const sway = (stretch.runs ? Gait.RUN_SWAY_M : Gait.SWAY_M) * settled * Math.cos(stepAngle / 2)
    // Rotations grow with speed the way the rise does, and are then cut down by whatever the
    // instrument cancels — nearly all of it, for an eye.
    // A walker vaults over a straight leg, highest over the foot they stand on. A runner's leg gives under them, and they are highest
    // between two feet: the same instant of the step is the lowest.
    const riseM = stretch.runs ? -Gait.runRiseM(stretch.stepHz) : Gait.RISE_M_PER_M_PER_S * stretch.speedMPerS
    const turn = settled * this.rotationPassed * Math.abs(riseM) / (Gait.RISE_M_PER_M_PER_S * Gait.REFERENCE_SPEED_M_PER_S)
    return {
      // To the observer's right, which is the direction of travel turned a quarter turn clockwise.
      eastM: sway * stretch.northUnit,
      northM: -sway * stretch.eastUnit,
      upM: riseM * settled * Math.cos(stepAngle),
      // Leaning over the foot being stood on, which is the same side the body has swayed towards —
      // the one phase relationship here that a body really does hold to, and the reason roll shares
      // the sway's once-per-stride rhythm rather than the rise's twice.
      rollDeg: Gait.HEAD_ROLL_DEG * turn * Math.cos(stepAngle / 2),
      // Nodding against the rise rather than with it: a walking head pitches down as it comes up,
      // which is most of what "the head is stabilised" means. The amplitude is the measured part;
      // the sign is the direction the compensation runs in, and nothing in a case file could check
      // either it or the yaw's phase below.
      pitchDeg: -Math.sign(riseM) * Gait.HEAD_PITCH_DEG * turn * Math.cos(stepAngle),
      yawDeg: Gait.HEAD_YAW_DEG * turn * Math.cos(stepAngle / 2)
    }
  }

  /**
   * How far into its steady state the cycle is at t, from 0 to 1 — a raised cosine over the first
   * and last step of a walk.
   *
   * Not smoothing for its own sake. Without it the eye would jump by the full amplitude at the
   * instant a recording's keyframes say the observer set off or stopped, and a jump in POSITION is
   * an artifact of a kind the path itself never produces (a track states positions, so the eye's
   * own place is continuous even where its speed is not). A body starting and stopping really does
   * take about a step to reach and leave a steady gait, so the shape of the fix is the shape of the
   * thing. Applied only where the walk actually begins or ends: a observer crossing a keyframe at
   * the same speed keeps stepping, and tapering there would invent a stumble every few seconds.
   */
  private amplitudeAt(stretch: GaitStretch, tMs: number): number {
    const stepMs = 1000 / stretch.stepHz
    // Half a step each side at most, so a stretch shorter than one step still reaches its middle
    // rather than being cancelled from both ends.
    const rampMs = Math.min(stepMs, (stretch.endMs - stretch.startMs) / 2)
    if (rampMs <= 0) return 1
    const sinceStart = tMs - stretch.startMs
    const untilEnd = stretch.endMs - tMs
    const fraction = Math.min(
      stretch.rampsIn ? sinceStart / rampMs : 1,
      stretch.rampsOut ? untilEnd / rampMs : 1,
      1
    )
    return (1 - Math.cos(Math.PI * Math.max(fraction, 0))) / 2
  }
}
