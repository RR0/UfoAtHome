import type { DecorObject, DecorSide } from "../model/Decor.js"

/** A witness on their way between a seat and the ground beside the vehicle: `share` is 0 in the seat, 0.5 in the doorway, 1 on their feet. */
export interface Crossing {
  side: DecorSide
  share: number
}

/** A seat left or taken: `inside` is the seat, `atMs` the instant the recording states. */
interface Passage {
  side: DecorSide
  atMs: number
  out: boolean
  moveMs: number
}

/**
 * How a witness gets out of a vehicle and back into it, from the only thing a recording says of it: the instant they leave their seat and the
 * instant they are in it again (see DecorObject.observerKeyframes). Between the seat and the ground there is a door that opens, a body that goes
 * through the doorway and stands up: without them, the view jumped from the one to the other.
 *
 * Leaving starts at the stated instant and sitting down ends at it, so that the witness is in their seat at every instant the recording says so.
 */
export class Boarding {

  /** How long it takes an adult to get out of a car, or into it, from the seat to their feet. */
  static readonly MOVE_MS = 1600
  /** How long a car's door takes to open or to shut. */
  static readonly DOOR_MS = 700
  /** The door is opened this long before the witness starts to move out. */
  private static readonly DOOR_AHEAD_MS = 500
  /** A change of place inside (a child who slides down to the floor) takes this long. */
  static readonly SHIFT_MS = 1000

  /** The passages of a vehicle's witness, in order. A building's window or an aircraft's seat is not left by a door beside it. */
  private static passages(decor: DecorObject): Passage[] {
    const keyframes = decor.observerKeyframes
    if (decor.kind !== "vehicle" || !keyframes) return []
    const passages: Passage[] = []
    for (let i = 1; i < keyframes.length; i++) {
      const [from, to] = [keyframes[i - 1], keyframes[i]]
      const side = from.side ?? to.side
      if (side === undefined || (from.side !== undefined) === (to.side !== undefined)) continue
      passages.push({ side, atMs: to.t, out: to.side === undefined, moveMs: Boarding.MOVE_MS })
    }
    // Out and in again within the time of both: each has half of it.
    for (let i = 1; i < passages.length; i++) {
      const [before, after] = [passages[i - 1], passages[i]]
      if (before.out && !after.out) before.moveMs = after.moveMs = Math.min(before.moveMs, after.moveMs, (after.atMs - before.atMs) / 2)
    }
    return passages
  }

  /** Where the witness is between seat and ground at `t`; undefined when they are in the one or on the other. */
  static crossingAt(decor: DecorObject, t: number): Crossing | undefined {
    for (const { side, atMs, out, moveMs } of Boarding.passages(decor)) {
      const progress = out ? (t - atMs) / moveMs : (atMs - t) / moveMs
      if (progress > 0 && progress < 1) return { side, share: progress * progress * (3 - 2 * progress) }
    }
    return undefined
  }

  /**
   * The seat to draw the inside from at `t`: the one the witness is in (see resolveDecorSeatAt), kept until they are through the doorway and taken
   * from it. What they hear and what carries them change at the stated instant.
   */
  static seatAt(decor: DecorObject, t: number): { side?: DecorSide, facing?: DecorSide } {
    const keyframes = decor.observerKeyframes ?? []
    let index = 0
    while (index + 1 < keyframes.length && keyframes[index + 1].t <= t) index++
    const crossing = Boarding.crossingAt(decor, t)
    if (crossing) {
      const seat = keyframes[index].side !== undefined ? keyframes[index] : crossing.share < 0.5 ? Boarding.seatNear(decor, index, t) : undefined
      return seat ? { side: seat.side, facing: seat.facing } : {}
    }
    return { side: keyframes[index]?.side, facing: keyframes[index]?.facing }
  }

  /** The seat just left before `index`, or about to be taken after it, whichever is nearer in time to `t`. */
  private static seatNear(decor: DecorObject, index: number, t: number) {
    const keyframes = decor.observerKeyframes!
    const [left, taken] = [keyframes[index - 1], keyframes[index + 1]]
    if (left?.side === undefined) return taken
    if (taken?.side === undefined) return left
    return t - keyframes[index].t < taken.t - t ? left : taken
  }

  /** How far from the seat's own eye the witness's is at `t`, metres (see DecorSeatKeyframe.eyeOffsetM), a change of place inside taking its time. */
  static eyeOffsetAt(decor: DecorObject, t: number): { x: number, y: number, z: number } {
    const seated = (decor.observerKeyframes ?? []).filter(keyframe => keyframe.side !== undefined)
    const none = { x: 0, y: 0, z: 0 }
    let index = 0
    while (index + 1 < seated.length && seated[index + 1].t <= t) index++
    const to = seated[index]?.eyeOffsetM ?? none
    if (index === 0) return to
    const from = seated[index - 1].eyeOffsetM ?? none
    const f = Math.min(1, Math.max(0, (t - seated[index].t) / Boarding.SHIFT_MS))
    const share = f * f * (3 - 2 * f)
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, z: from.z + (to.z - from.z) * share }
  }

  /**
   * How far the door on `side` is open at `t`, 0 shut to 1 open: as the recording says (see DecorObject.doorKeyframes), else opened for the witness
   * to go through and shut behind them.
   */
  static doorAt(decor: DecorObject, side: DecorSide, t: number): number {
    const stated = decor.doorKeyframes?.filter(keyframe => keyframe.side === side)
    if (stated?.length) {
      let open = 0
      for (const keyframe of stated) {
        const f = Boarding.swing(t - keyframe.t)
        open += ((keyframe.open ? 1 : 0) - open) * f
      }
      return open
    }
    let open = 0
    for (const { side: door, atMs, out, moveMs } of Boarding.passages(decor)) {
      if (door !== side) continue
      const opens = out ? atMs - Boarding.DOOR_AHEAD_MS : atMs - moveMs - Boarding.DOOR_MS
      const shuts = out ? atMs + moveMs + 300 : atMs + 100
      open = Math.max(open, Boarding.swing(t - opens) * (1 - Boarding.swing(t - shuts)))
    }
    return open
  }

  private static swing(sinceMs: number): number {
    const f = Math.min(1, Math.max(0, sinceMs / Boarding.DOOR_MS))
    return f * f * (3 - 2 * f)
  }
}
