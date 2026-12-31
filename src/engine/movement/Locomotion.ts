/** Where an ankle is in a stride: metres ahead of where it stands at rest, metres over it, and how far the toes point down, radians. */
export interface AnkleState {
  aheadM: number
  upM: number
  toeDownRad: number
}

/** What the rest of the body does while somebody goes by it. */
export interface Carriage {
  /** How far each arm swings, and how far the elbows are bent, radians. */
  armSwingRad: number
  elbowRad: number
  /** How far the back leans forward, radians. */
  leanRad: number
}

/**
 * A way of going on two legs: a cycle of two steps, whose length follows from the speed and which knows nothing of who makes it, neither the model
 * nor the witness. The scene poses any figure by it (see FigureWalk), and the witness's own eye goes up and down at its cadence (see Gait).
 *
 * Told by how far one has gone and never by the clock, so that any instant can be shown by itself, and a foot on the ground stays where it is.
 */
export abstract class Locomotion {
  protected static readonly GRAVITY_M_PER_S2 = 9.81

  constructor(readonly name: string, readonly fastestMPerS: number, readonly carriage: Carriage) {}

  /** Steps per second at `speedMPerS`. */
  abstract stepHz(speedMPerS: number): number

  /** The share of a stride a foot is on the ground at `speedMPerS`. */
  abstract onGround(speedMPerS: number): number

  /** Where the ankle is at `stride` (0 to 1, from its foot's strike) of one of `strideM` metres. */
  abstract ankleAt(stride: number, strideM: number, onGround: number): AnkleState

  /** How far the hips are over where they stand at rest, metres, at `stride` of the left foot. */
  abstract hipsAt(stride: number, stepHz: number, onGround: number): number

  /** Metres of a stride, two steps. */
  strideM(speedMPerS: number): number {
    return speedMPerS > 0 ? 2 * speedMPerS / this.stepHz(speedMPerS) : 0
  }

  /** From 0 to 1, without a jerk at either end. */
  protected static eased(x: number): number {
    return x * x * (3 - 2 * x)
  }
}

/** A walk: a foot is always on the ground, both for a moment at each step. */
export class Walk extends Locomotion {
  /** An ordinary adult's speed, and the cadence there: about 114 steps a minute. */
  static readonly REFERENCE_SPEED_M_PER_S = 1.4
  private static readonly REFERENCE_STEP_HZ = 1.9
  /** Walking faster is done mostly with longer steps: cadence goes as about the 0.43 power of speed (Grieve, "Gait patterns and the speed of
   * walking", 1968). */
  private static readonly CADENCE_EXPONENT = 0.43
  /** The share of a stride a foot is on the ground (an ordinary walk's, 60 %), and the share of that time after which the heel leaves it. */
  private static readonly ON_GROUND = 0.6
  private static readonly HEEL_OFF = 0.65
  /** What the ankle rises by as the heel leaves the ground, and by more as the foot is carried forward, metres. */
  private static readonly HEEL_RISE_M = 0.08
  private static readonly CARRIED_RISE_M = 0.05
  private static readonly TOE_DOWN_RAD = 0.6
  private static readonly TOE_UP_RAD = 0.25

  constructor() {
    // People break into a run at about this speed.
    super("walk", 2.2, { armSwingRad: 0.4, elbowRad: 0.25, leanRad: 0 })
  }

  stepHz(speedMPerS: number): number {
    return Walk.REFERENCE_STEP_HZ * Math.pow(speedMPerS / Walk.REFERENCE_SPEED_M_PER_S, Walk.CADENCE_EXPONENT)
  }

  onGround(): number {
    return Walk.ON_GROUND
  }

  ankleAt(stride: number, strideM: number, onGround = Walk.ON_GROUND): AnkleState {
    const half = onGround * strideM / 2
    if (stride < onGround) {
      const on = stride / onGround
      const off = Math.max(0, (on - Walk.HEEL_OFF) / (1 - Walk.HEEL_OFF))
      const strike = Math.max(0, 1 - on / 0.15)
      return { aheadM: half - stride * strideM, upM: Walk.HEEL_RISE_M * off * off, toeDownRad: Walk.TOE_DOWN_RAD * off * off - Walk.TOE_UP_RAD * strike }
    }
    const carried = (stride - onGround) / (1 - onGround)
    const ease = Locomotion.eased(carried)
    return {
      aheadM: -half + 2 * half * ease, upM: Walk.HEEL_RISE_M * (1 - ease) + Walk.CARRIED_RISE_M * Math.sin(Math.PI * carried),
      toeDownRad: Walk.TOE_DOWN_RAD * (1 - ease) - Walk.TOE_UP_RAD * ease
    }
  }

  /** The legs alone say how high the hips are: as high as the longer reach lets them. */
  hipsAt(): number {
    return 0
  }
}

/** A run: a foot is on the ground for a third of its stride, and between two steps neither is. */
export class Run extends Locomotion {
  /** Steps per second of an ordinary run, which hardly change up to eleven km/h, and grow slowly past it. */
  private static readonly STEP_HZ = 2.5
  private static readonly STEADY_CADENCE_M_PER_S = 11 / 3.6
  private static readonly CADENCE_EXPONENT = 0.4
  /** How far the body goes over a foot on the ground, metres: a leg's reach sets it, so that the quicker the run, the shorter the foot stays. */
  private static readonly CONTACT_M = 0.8
  private static readonly LONGEST_ON_GROUND = 0.4
  /** What the ankle is raised by behind as the leg is folded to be brought forward, metres: ASSUMED, an ordinary runner's. */
  private static readonly FOLDED_RISE_M = 0.32
  private static readonly HEEL_RISE_M = 0.1
  private static readonly TOE_DOWN_RAD = 0.9
  private static readonly TOE_UP_RAD = 0.12

  constructor() {
    // The fastest anyone has been timed running, over twenty metres of a hundred: past it, no legs carry them.
    super("run", 12.4, { armSwingRad: 0.75, elbowRad: 1.5, leanRad: 0.12 })
  }

  stepHz(speedMPerS: number): number {
    return Run.STEP_HZ * Math.pow(Math.max(1, speedMPerS / Run.STEADY_CADENCE_M_PER_S), Run.CADENCE_EXPONENT)
  }

  onGround(speedMPerS: number): number {
    return Math.min(Run.LONGEST_ON_GROUND, Run.CONTACT_M / this.strideM(speedMPerS))
  }

  ankleAt(stride: number, strideM: number, onGround: number): AnkleState {
    const half = onGround * strideM / 2
    if (stride < onGround) {
      const on = stride / onGround
      const off = Math.max(0, (on - 0.5) / 0.5)
      return {
        aheadM: half - stride * strideM, upM: Run.HEEL_RISE_M * off * off,
        toeDownRad: Run.TOE_DOWN_RAD * off * off - Run.TOE_UP_RAD * Math.max(0, 1 - on / 0.2)
      }
    }
    const carried = (stride - onGround) / (1 - onGround)
    const ease = Locomotion.eased(carried)
    return {
      aheadM: -half + 2 * half * ease, upM: Run.HEEL_RISE_M * (1 - ease) + Run.FOLDED_RISE_M * Math.sin(Math.PI * Math.pow(carried, 0.8)) ** 2,
      toeDownRad: Run.TOE_DOWN_RAD * (1 - ease) - Run.TOE_UP_RAD * ease
    }
  }

  /** Lowest over the foot on the ground and highest in the air, by as much as falling at g between two steps imposes (see riseM). */
  hipsAt(stride: number, stepHz: number, onGround: number): number {
    return -Run.riseM(stepHz) * (1 + Math.cos(4 * Math.PI * (stride - onGround / 2)))
  }

  /**
   * Half a runner's rise and fall at a cadence, metres: not a figure of its own but what being off the ground imposes. At the top of the
   * step the body is in the air and falls at g, so an oscillation of that frequency has an amplitude of g / (2 pi f)^2: eight centimetres
   * from bottom to top at two and a half steps a second, which is what a runner's is.
   */
  static riseM(stepHz: number): number {
    return Locomotion.GRAVITY_M_PER_S2 / (2 * Math.PI * stepHz) ** 2
  }
}

/** The ways of going there are, from the slowest: which one somebody uses follows from their speed. */
export class Locomotions {
  static readonly WALK = new Walk()
  static readonly RUN = new Run()

  /** How somebody goes at `speedMPerS`, or undefined past what legs do: they are carried. */
  static at(speedMPerS: number): Locomotion | undefined {
    return [Locomotions.WALK, Locomotions.RUN].find(way => speedMPerS <= way.fastestMPerS)
  }
}
