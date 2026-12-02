import type { Sighting } from "../model/Sighting.js"
import type { Shape } from "../shape/Shape.js"
import { Presence } from "./Presence.js"
import { RecordingActors } from "./RecordingActors.js"
import type { BlinkParams, RecordingEventJson } from "./RecordingEvent.js"

/**
 * A shape the account draws, as it was seen: with what the events about it (or a group that holds it) say of its being seen, `appear`,
 * `vanish` (see Presence) and `blink`. Its keyframes are left as they are, where it goes between them and how it looks: an event is moved or
 * removed without drawing anything again.
 *
 * The shapes of a phenomenon whose events say where it is (a `stand`, a `travel`) are drawn by its events, these among them (see
 * PhenomenonExpansion): or they were drawn by hand since, over what the events gave. Neither is to be hidden again.
 */
export class SeenShapes {
  private static readonly PLACES: ReadonlySet<string> = new Set(["stand", "travel"])

  /** `shape`, the one `sourceId` is at `t`, as it was seen then: itself where no event says otherwise. */
  static at(sighting: Sighting, t: number, sourceId: string, shape: Shape): Shape {
    const events = sighting.events
    if (!events?.length) return shape
    let presences: RecordingEventJson[] | undefined
    let off: NonNullable<BlinkParams["off"]> | undefined
    for (const event of events) {
      const presence = Presence.KINDS.has(event.eventType)
      if (!presence && event.eventType !== "blink") continue
      if (!SeenShapes.concerns(sighting, event, sourceId)) continue
      if (presence) (presences ??= []).push(event)
      else off = SeenShapes.offAt(event, t) ?? off
    }
    if (!presences && !off) return shape
    if (events.some(event => SeenShapes.PLACES.has(event.eventType) && SeenShapes.concerns(sighting, event, sourceId))) return shape
    const blinked = off ? SeenShapes.blinked(shape, off) : shape
    const share = presences ? new Presence(presences).shareAt(t) : 1
    if (share >= 1) return blinked
    return {
      ...blinked,
      transparency: Presence.transparency(blinked.transparency, share),
      ...(blinked.brightness === undefined ? {} : { brightness: blinked.brightness * share })
    }
  }

  private static blinked(shape: Shape, off: NonNullable<BlinkParams["off"]>): Shape {
    const { brightness, ...rest } = off
    const blinked: Shape = { ...shape, ...rest }
    if (brightness === null) delete blinked.brightness
    else if (brightness !== undefined) blinked.brightness = brightness
    return blinked
  }

  /** Whether `event` is about `sourceId` (a shape, a group), or a group that holds it. */
  static concerns(sighting: Sighting, event: RecordingEventJson, sourceId: string): boolean {
    if (event.who === undefined) return false
    if (event.who === sourceId) return true
    return sighting.timeline.groupOf(event.who) !== undefined && RecordingActors.within(sighting, event.who).has(sourceId)
  }

  /** What a blink makes of the shapes it is about at `t`, when it has them off then. */
  private static offAt(event: RecordingEventJson, t: number): BlinkParams["off"] | undefined {
    const params = event.params as unknown as BlinkParams | undefined
    if (!params?.off || t < event.t || (event.until !== undefined && t >= event.until)) return undefined
    const onMs = params.onS * 1000
    const periodMs = onMs + params.offS * 1000
    return periodMs > 0 && (t - event.t) % periodMs >= onMs ? params.off : undefined
  }
}
