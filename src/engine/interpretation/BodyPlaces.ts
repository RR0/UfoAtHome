import { Provenance } from "../persistence/Provenance.js"
import type { BodyJson, BodyKeyframe } from "./Interpretation.js"

/** Where what is said of a body is kept: its reading's provenance, the path of the body in it, and its track as that provenance names it. */
interface SaidOfBody {
  provenance: Provenance
  path: string
  track: readonly BodyKeyframe[]
}

/**
 * Whether the place a reading gives a body is known, or only supposed.
 *
 * A body in metres always stands somewhere, since nothing could be drawn otherwise: what tells a place from a guess is what its position
 * rests on (see Basis). One assumed, or turned to make a hypothesis fit, says no more than the direction it was seen in. One nothing is
 * known about (computed by a kind, laid by a search for the best case) counts as supposed.
 */
export class BodyPlaces {

  private static readonly POSITION_FIELDS = ["eastM", "northM", "distanceM"] as const
  /** By the body itself, which a reading keeps as it is passed on, and not by its reading, which is copied on the way. */
  private static readonly said = new WeakMap<BodyJson, SaidOfBody>()

  /**
   * Keeps what `provenance` says of the bodies of a reading read from a file.
   *
   * @param bodies The bodies as they will be shown.
   * @param written The same as the file writes them, bare, in its order.
   * @param path Where the file's list of bodies is in the provenance.
   */
  static know(bodies: readonly BodyJson[], written: readonly BodyJson[], provenance: Provenance, path = "bodies"): void {
    for (const body of bodies) {
      const index = written.findIndex(other => other.id === body.id)
      if (index >= 0) BodyPlaces.said.set(body, { provenance, path: `${path}.${index}`, track: written[index].track })
    }
  }

  /** Whether where `body` is at `t` is known, by what was kept of it (see know). */
  static known(body: BodyJson, t: number): boolean {
    const said = BodyPlaces.said.get(body)
    return said !== undefined && BodyPlaces.knownIn(said.provenance, said.path, said.track, t)
  }

  /** The same for a body whose provenance is at hand, at `path` in it. */
  static knownIn(provenance: Provenance, path: string, track: readonly BodyKeyframe[], t: number): boolean {
    let from = -1
    let to = -1
    for (let i = 0; i < track.length && to < 0; i++) {
      if (!BodyPlaces.positioned(track[i])) continue
      if (track[i].t <= t) from = i
      else to = i
    }
    // Between two places, it is known when both are.
    return from >= 0 && [from, to].every(index => index < 0 || !BodyPlaces.supposed(provenance, `${path}.track.${index}`))
  }

  private static positioned(key: BodyKeyframe): boolean {
    return key.eastM !== undefined || key.distanceM !== undefined || (key.onGround === true && key.azimuthDeg !== undefined)
  }

  /** What is said of the position itself, else of the nearest thing it is part of. */
  private static supposed(provenance: Provenance, keyPath: string): boolean {
    const own = BodyPlaces.POSITION_FIELDS.map(field => provenance.at(`${keyPath}.${field}`)).filter(entry => entry !== undefined)
    if (own.length > 0) return own.some(entry => Provenance.free(entry))
    const steps = keyPath.split(".")
    for (let length = steps.length; length > 0; length--) {
      const entry = provenance.at(steps.slice(0, length).join("."))
      if (entry) return Provenance.free(entry)
    }
    return Provenance.free(provenance.at(""))
  }
}
