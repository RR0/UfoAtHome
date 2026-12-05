import type { Sighting } from "../model/Sighting.js"
import { DecorAircraft, resolveDecorPlacementAt } from "../model/Decor.js"
import type { DecorObject } from "../model/Decor.js"
import type { AircraftKind } from "../traffic/AircraftModels.js"
import type { AircraftDescription, AircraftTrack } from "../traffic/AircraftProvider.js"
import { TrafficSound } from "../traffic/TrafficSound.js"
import type { AircraftVoice, TrafficSoundOptions } from "../traffic/TrafficSound.js"
import { SightingPositions } from "../persistence/SightingPositions.js"
import { geoToLocalMeters, localMetersToGeo } from "../../render3d/terrain/GeoProjection.js"

/**
 * The noise of the aircraft a recording places in its decor, heard as the aircraft of a record of air traffic are: from where the
 * observer stands, from the distance it is at, late by the time sound takes to come, shifted in pitch as it comes and goes, and masked by the noise of the place.
 * A machine that flies is not silent unless its author says so (see DecorObject.aircraftSound), as a decor vehicle with an engine is not.
 *
 * It is the same working-out as the traffic's (see TrafficSound.voices): a decor aircraft is turned into the track of one — its
 * place over the recording, in geographic coordinates — and nothing here knows how a sound is made of one.
 */
export class DecorAircraftHearing {
  /** The sound of a machine nobody said anything of — see DecorAircraft.DEFAULT_KIND. */
  static readonly DEFAULT_KIND: AircraftKind = DecorAircraft.DEFAULT_KIND
  /** One position a second is plenty for an object a track interpolates between. */
  private static readonly STEP_MS = 1000
  /** How long before the recording the aircraft is taken to have flown on the same course: what is heard at its start left it up to this long before. */
  private static readonly LEAD_MS = 120000
  private static readonly FT_PER_M = 1 / 0.3048
  private static readonly ID_PREFIX = "decor:"

  private readonly tracks = new Map<string, { key: string, track: AircraftTrack }>()

  /** What an aircraft sounds like in flight — see DecorAircraft.kindOf, which the sound button asks too. */
  static kindOf(decor: DecorObject, modelSays?: AircraftKind | "silent"): AircraftKind | undefined {
    return DecorAircraft.kindOf(decor, modelSays)
  }

  /** Whether the aircraft is ever off the ground — see DecorAircraft.flies. */
  static flies(decor: Pick<DecorObject, "track">): boolean {
    return DecorAircraft.flies(decor)
  }

  /**
   * The decor aircraft the observer is aboard at `t`, if any: the one that makes a sound and whose box they stand within (half its longest
   * side from its middle), as a pilot in their cockpit or a passenger in their cabin is. It is not one that passes them: what they hear
   * of it is its cabin (see CabinHearing), and what is outside is heard through its shell.
   *
   * Measured where the scene draws the aircraft round the eye (see SceneRenderer.updateDecorAnchoring: the decor's place, plus where its origin
   * lies as seen from the observer's current place), and not by turning the decor's place into a latitude and a longitude from its origin: the two
   * part by tens of metres after a few tens of kilometres flown, which takes a pilot out of a flight deck three metres wide that the scene shows
   * them in.
   */
  static ridden(sighting: Sighting, t: number, observer: { lat: number, lng: number, heightM: number },
    modelSound: (decor: DecorObject) => AircraftKind | "silent" | undefined = () => undefined): { decor: DecorObject, kind: AircraftKind } | undefined {
    // Where the decor is placed from: the observer's first place, as the scene has it, and not the recording's (a flight may set off kilometres from it).
    const origin = SightingPositions.originOf(sighting)
    if (!origin) return undefined
    for (const decor of sighting.decor) {
      const kind = DecorAircraft.kindOf(decor, modelSound(decor))
      if (!kind) continue
      const size = decor.sizeM
      const reachM = Math.max(size?.widthM ?? 0, size?.lengthM ?? 0, size?.heightM ?? 0) / 2
      if (reachM <= 0) continue
      const placed = resolveDecorPlacementAt(decor, t)
      const originSeen = geoToLocalMeters(origin.lat, origin.lng, observer.lat, observer.lng)
      const eastM = placed.eastM + originSeen.x
      const northM = placed.northM - originSeen.z
      if (Math.hypot(eastM, northM, placed.altitudeM - observer.heightM) <= reachM) return { decor, kind }
    }
    return undefined
  }

  /**
   * The voices of the decor aircraft at `t` (ms from the start of the recording), the loudest first. `modelSound` is what the catalogue says of
   * a model by its id, when it is known. `observer.heightM` is over the ground, as the altitudes of the decor's tracks are: unlike an aircraft of a record, nothing here is
   * measured from the sea.
   */
  voices(sighting: Sighting, t: number, observer: { lat: number, lng: number, heightM: number }, options: TrafficSoundOptions = {},
    modelSound: (decor: DecorObject) => AircraftKind | "silent" | undefined = () => undefined): AircraftVoice[] {
    // Where the decor is placed from: the observer's first place, as the scene has it, and not the recording's (a flight may set off kilometres from it).
    const origin = SightingPositions.originOf(sighting)
    if (!origin) return []
    const flights = new Map<string, AircraftTrack>()
    const kinds = new Map<string, AircraftKind>()
    const span = Math.max(sighting.observerTrack.duration, (sighting.event.durationSeconds ?? 0) * 1000)
    // The one the observer is aboard is heard as its cabin, not as one passing a metre from them.
    const aboard = DecorAircraftHearing.ridden(sighting, t, observer, modelSound)?.decor
    for (const decor of sighting.decor) {
      const kind = decor === aboard ? undefined : DecorAircraft.kindOf(decor, modelSound(decor))
      if (!kind) continue
      const id = `${DecorAircraftHearing.ID_PREFIX}${decor.id}`
      flights.set(id, this.trackOf(decor, id, origin, span))
      kinds.set(id, kind)
    }
    for (const id of this.tracks.keys()) if (!flights.has(id)) this.tracks.delete(id)
    if (flights.size === 0) return []
    return TrafficSound.voices(new Set(flights.keys()), flights, new Map<string, AircraftDescription>(), track => String(track.icao), observer, t,
      { ...options, kindOf: id => kinds.get(id) })
  }

  /** The decor aircraft's journey as an aircraft's, over the recording and a little beyond it, where `t` is milliseconds from its start. */
  private trackOf(decor: DecorObject, id: string, origin: { lat: number, lng: number }, spanMs: number): AircraftTrack {
    const key = JSON.stringify([decor.track, decor.eastM, decor.northM, decor.headingDeg, origin.lat, origin.lng, spanMs])
    const known = this.tracks.get(id)
    if (known?.key === key) return known.track
    const points: AircraftTrack["points"] = []
    for (let t = 0; t <= spanMs; t += DecorAircraftHearing.STEP_MS) points.push(DecorAircraftHearing.pointAt(decor, t, origin))
    if (points.length === 0 || points[points.length - 1].t < spanMs) points.push(DecorAircraftHearing.pointAt(decor, spanMs, origin))
    // It was flying before the recording began, and the sound of it that arrives at the start left it then: the course is carried back along its first heading.
    const first = points[0]
    const next = points[1] ?? first
    const rate = (key: "lat" | "lng" | "altitudeFt") => (next[key] - first[key]) / ((next.t - first.t) || 1)
    // Sampled often enough that the record has no gap, which is what an aircraft's track is not allowed to have.
    for (let back = DecorAircraftHearing.STEP_MS * 10; back <= DecorAircraftHearing.LEAD_MS; back += DecorAircraftHearing.STEP_MS * 10) {
      points.unshift({ t: -back, lat: first.lat - rate("lat") * back, lng: first.lng - rate("lng") * back, altitudeFt: Math.max(0, first.altitudeFt - rate("altitudeFt") * back) })
    }
    const track = { icao: DecorAircraftHearing.hash(id), nonIcao: true, points }
    this.tracks.set(id, { key, track })
    return track
  }

  private static pointAt(decor: DecorObject, t: number, origin: { lat: number, lng: number }): AircraftTrack["points"][number] {
    const placed = resolveDecorPlacementAt(decor, t)
    const geo = localMetersToGeo(placed.eastM, -placed.northM, origin.lat, origin.lng)
    return { t, lat: geo.lat, lng: geo.lng, altitudeFt: placed.altitudeM * DecorAircraftHearing.FT_PER_M }
  }

  private static hash(text: string): number {
    let hash = 0
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
    return hash
  }
}
