import type { RecordingEventJson } from "./RecordingEvent.js"

/**
 * How much of a thing is seen over time, from the events that say it appears and vanishes (`appear`, `vanish`): all of it (1) or none (0),
 * at once at an event with no end, gradually from its start to its end otherwise. Not there yet before an `appear` that comes first.
 */
export class Presence {
  static readonly KINDS: ReadonlySet<string> = new Set(["appear", "vanish"])

  /** The events, by their instant. */
  readonly events: RecordingEventJson[]

  constructor(events: RecordingEventJson[]) {
    this.events = events.filter(event => Presence.KINDS.has(event.eventType)).sort((a, b) => a.t - b.t)
  }

  /** The share of it seen at `t`, 0 to 1. */
  shareAt(t: number): number {
    let share = this.events[0]?.eventType === "appear" ? 0 : 1
    for (let k = 0; k < this.events.length; k++) {
      const event = this.events[k]
      if (event.t > t) break
      const target = event.eventType === "appear" ? 1 : 0
      const end = Presence.endOf(event)
      // Where it had got to when the next one took over.
      const at = Math.min(t, this.events[k + 1]?.t ?? t)
      share = at >= end ? target : share + (target - share) * (at - event.t) / (end - event.t)
    }
    return share
  }

  /** Whether the last thing said of it by `t` is that it is there, however far a fade has got. */
  isThereAt(t: number): boolean {
    const last = this.events.filter(event => event.t <= t).at(-1)
    return last ? last.eventType === "appear" : this.events[0]?.eventType !== "appear"
  }

  /** When an event has done what it says: at its instant, or at the end it states. */
  static endOf(event: RecordingEventJson): number {
    return Math.max(event.t, event.until ?? event.t)
  }

  /** A shape's transparency when only a `share` of it is seen. */
  static transparency(transparency: number, share: number): number {
    return share >= 1 ? transparency : 1 - (1 - transparency) * share
  }
}
