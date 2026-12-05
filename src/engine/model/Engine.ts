/** An engine started or stopped at a time, ms from the start of the recording. */
export interface EngineKeyframe {
  t: number
  running: boolean
}

/**
 * Whether an engine turns, and how it gets there: a starter cranks it before it fires, it then flares over its idle and settles, and when it is cut
 * it runs down in a moment. Figures of an ordinary engine: a starter turns it at some 250 rpm for most of a second, the flare reaches half as much
 * again as the idle and is gone in a second or two, and a cut engine stops within half a second against its own compression.
 */
export class Engine {
  static readonly CRANK_MS = 800
  static readonly CRANK_RPM = 250
  static readonly FLARE = 1.6
  static readonly FLARE_TAU_MS = 500
  static readonly RUN_DOWN_MS = 500

  /**
   * Whether it runs at `t`. Each keyframe is a change: before the first, the engine is in the state that one leaves (started at 5 s, it was stopped
   * until then; cut at 5 s, it ran). No keyframe: it runs throughout, as an engine heard at all always has here.
   */
  static runningAt(keyframes: readonly EngineKeyframe[] | undefined, t: number): boolean {
    if (!keyframes?.length) return true
    let running = !keyframes[0].running
    for (const keyframe of keyframes) {
      if (keyframe.t > t) break
      running = keyframe.running
    }
    return running
  }

  /** The instant of the last change at or before `t`, if any: what the cranking, the flare and the running down are counted from. */
  static changedAt(keyframes: readonly EngineKeyframe[] | undefined, t: number): number | undefined {
    let at: number | undefined
    let running = keyframes?.length ? !keyframes[0].running : true
    for (const keyframe of keyframes ?? []) {
      if (keyframe.t > t) break
      if (keyframe.running !== running) at = keyframe.t
      running = keyframe.running
    }
    return at
  }

  /**
   * The revolutions of an engine at `t`, given those it would turn at if it had been running all along (its idle, or what its gear asks): none when
   * stopped, the starter's while it cranks, the flare after it fires, a run-down after it is cut.
   */
  static rpmAt(keyframes: readonly EngineKeyframe[] | undefined, t: number, runningRpm: number, idleRpm: number): number {
    const running = Engine.runningAt(keyframes, t)
    const since = Engine.changedAt(keyframes, t)
    if (since === undefined) return running ? runningRpm : 0
    const elapsed = t - since
    if (!running) return elapsed < Engine.RUN_DOWN_MS ? idleRpm * (1 - elapsed / Engine.RUN_DOWN_MS) : 0
    if (elapsed < Engine.CRANK_MS) return Engine.CRANK_RPM
    const flare = idleRpm * (Engine.FLARE - 1) * Math.exp(-(elapsed - Engine.CRANK_MS) / Engine.FLARE_TAU_MS)
    return Math.max(runningRpm, idleRpm + flare)
  }
}
