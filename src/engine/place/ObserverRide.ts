import type { AircraftKind } from "../traffic/AircraftModels.js"
import type { ObserverVehicle, RideKind, VehicleKind } from "../model/Vehicle.js"
import { DecorAircraft, resolveDecorSeatAt } from "../model/Decor.js"
import type { DecorObject, DecorPlacementKeyframe } from "../model/Decor.js"
import { geoToLocalMeters } from "../../render3d/terrain/GeoProjection.js"

/**
 * What the observer rode in, and what riding in it does to everything they heard: the vehicle of the decor they sit in.
 *
 * Two things, which go together and which a recording states with one word. Inside, its own noise is the loudest thing there is: a van's
 * cylinders and tyres, an aircraft's steady roar. Outside, its shell stands between the observer and the rest of the world, and takes more
 * from the highs than from the lows, which is why a closed cabin leaves a rumble where the open air has a whine.
 *
 * Here rather than beside the sounds it shapes (see CabinHearing, which plays the first) so that asking what the observer rode costs
 * nothing: these are numbers, and the code that works a sound out is loaded only once one is played.
 */
export class ObserverRide {

  /** The kinds that are driven on a road: everything else an observer can ride is flown (see RideKind). */
  private static readonly ROAD_KINDS: readonly string[] = ["car", "van", "truck", "motorcycle", "generic"]

  /** A shell that takes nothing off: nobody was aboard anything. */
  static readonly OPEN_AIR: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0]

  /**
   * What a closed road cabin takes off each octave (63 Hz to 8 kHz, see SoundInAir.OCTAVES), dB: glass and panels, which stop a whine and
   * hardly touch a rumble. Round figures of their class, as the noises of aircraft are (see AircraftHearing).
   */
  private static readonly ROAD_CLOSED_DB: readonly number[] = [10, 14, 18, 22, 25, 28, 30, 32]

  /** What an open window leaves of it: next to nothing, the opening being wider than the sounds that matter. */
  private static readonly WINDOWS_OPEN_DB: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9]

  /** A pressurised fuselage, which is a thicker shell than any car's: an airliner's cabin is quiet for the roar that is outside it. */
  private static readonly FUSELAGE_DB: readonly number[] = [14, 18, 23, 28, 32, 36, 38, 40]

  /** A canopy of plastic over an open frame, which is barely a shell at all. */
  private static readonly CANOPY_DB: readonly number[] = [3, 4, 6, 8, 10, 12, 14, 16]

  /** The machines flown with a canopy or nothing rather than a cabin. */
  private static readonly CANOPIED: readonly string[] = ["glider", "balloon", "ultralight"]

  /**
   * The vehicle the witness rides at `t`, as what is heard and lit of it: undefined when they ride none. At any instant when `t` is not given:
   * whether they ride one at all during the recording.
   */
  static of(sighting: { decor: readonly DecorObject[] }, t?: number): ObserverVehicle | undefined {
    const ridden = ObserverRide.decorOf(sighting, t)
    return ridden ? ObserverRide.viewOf(ridden) : undefined
  }

  /** The vehicle or the aircraft of the decor the witness sits in at `t` (at any instant when `t` is not given). */
  static decorOf(sighting: { decor: readonly DecorObject[] }, t?: number): DecorObject | undefined {
    return sighting.decor.find(decor => ObserverRide.isRide(decor, t))
  }

  /** Whether `decor` is a vehicle or an aircraft the witness sits in at `t` (at any instant when `t` is not given). */
  static isRide(decor: DecorObject, t?: number): boolean {
    if (decor.kind !== "vehicle" && decor.kind !== "aircraft") return false
    if (t !== undefined) return resolveDecorSeatAt(decor, t).side !== undefined
    return decor.observerSide !== undefined || (decor.observerKeyframes ?? []).some(keyframe => keyframe.side !== undefined)
  }

  /**
   * The way a vehicle the witness sits in goes, when it says none of its own: theirs. A car is where its driver is, and faces the way they drive;
   * an aircraft flies at the height its passenger does. Carried from the moment they sit in it to the moment they leave it, where it stays.
   * Undefined for anything else: a vehicle not ridden, or that states its own track.
   *
   * @param keyframes The witness's track, each instant with its place.
   * @param origin Where the decor is placed from (see SightingPositions.originOf).
   */
  static carriedTrack(decor: DecorObject, keyframes: ReadonlyArray<{ t: number, pose: { lat?: number, lng?: number, elevationM?: number } }>,
    origin: { lat: number, lng: number }): DecorPlacementKeyframe[] | undefined {
    if (decor.track?.length || !ObserverRide.isRide(decor)) return undefined
    const places: Array<{ t: number, eastM: number, northM: number, elevationM: number }> = []
    let seated = false
    for (const keyframe of keyframes) {
      const { lat, lng, elevationM } = keyframe.pose
      if (lat === undefined || lng === undefined) continue
      const inside = resolveDecorSeatAt(decor, keyframe.t).side !== undefined
      if (!inside && seated) break
      if (!inside) continue
      seated = true
      const local = geoToLocalMeters(lat, lng, origin.lat, origin.lng)
      places.push({ t: keyframe.t, eastM: local.x, northM: -local.z, elevationM: elevationM ?? 0 })
    }
    if (places.length === 0) return undefined
    let headingDeg = decor.headingDeg ?? 0
    return places.map((place, index) => {
      // The way it goes to the next place, or came from the last one; held where it stands still.
      const next = places[index + 1] ?? place
      const previous = places[index - 1] ?? place
      const [from, to] = next !== place ? [place, next] : [previous, place]
      if (Math.hypot(to.eastM - from.eastM, to.northM - from.northM) >= ObserverRide.STILL_M) {
        headingDeg = (Math.atan2(to.eastM - from.eastM, to.northM - from.northM) * 180 / Math.PI + 360) % 360
      }
      return { t: place.t, eastM: place.eastM, northM: place.northM, altitudeM: decor.kind === "aircraft" ? place.elevationM : 0, headingDeg }
    })
  }

  /** Under this, between two places, a vehicle has not moved: it is turned by nothing (see carriedTrack). */
  private static readonly STILL_M = 0.8

  /** What is heard and lit of a vehicle of the decor ridden: its kind of engine or of cabin, its windows, its settings. */
  private static viewOf(decor: DecorObject): ObserverVehicle {
    const sound = decor.aircraftSound
    const kind: RideKind = decor.kind === "aircraft" ? (sound === undefined || sound === "silent" ? DecorAircraft.DEFAULT_KIND : sound) : decor.engine?.kind ?? "generic"
    const noise = sound === "silent" ? 0 : decor.engine?.noise
    const windowsOpen = Object.values(decor.windows ?? {}).some(opacity => opacity === 0)
    return {
      kind,
      ...(windowsOpen ? { windowsOpen } : {}),
      ...(noise === undefined ? {} : { noise }),
      headlights: decor.headlights ?? "auto",
      ...(decor.headlightKeyframes ? { headlightKeyframes: decor.headlightKeyframes } : {}),
      ...(decor.engine?.keyframes ? { engineKeyframes: decor.engine.keyframes } : {}),
      ...(decor.indicators ? { indicators: decor.indicators } : {}),
      ...(decor.indicatorKeyframes ? { indicatorKeyframes: decor.indicatorKeyframes } : {})
    }
  }

  /** Whether that is a machine driven on a road, as against one that is flown. */
  static isRoad(kind: RideKind): kind is VehicleKind {
    return ObserverRide.ROAD_KINDS.includes(kind)
  }

  /** The road vehicle the observer rode, when it was one: what VehicleHearing turns into cylinders and gears. */
  static roadOf(vehicle: ObserverVehicle | undefined): VehicleKind | undefined {
    return vehicle && ObserverRide.isRoad(vehicle.kind) ? vehicle.kind : undefined
  }

  /** The aircraft the observer rode, when it was one: what CabinHearing turns into the roar around them. */
  static aircraftOf(vehicle: ObserverVehicle | undefined): AircraftKind | undefined {
    return vehicle && !ObserverRide.isRoad(vehicle.kind) ? vehicle.kind : undefined
  }

  /**
   * How much of a broad outdoor noise gets through the shell, 0 to 1: for the rain and the wind, which are not worked out band by band
   * (see WeatherAudio.setOutsideHeard). Taken at the octaves such a noise is loudest in, 500 Hz to 2 kHz.
   */
  static transmission(vehicle: ObserverVehicle | undefined): number {
    const insulation = ObserverRide.insulationDb(vehicle)
    const bands = [3, 4, 5].map(band => insulation[band])
    return 10 ** (-(bands.reduce((sum, level) => sum + level, 0) / bands.length) / 20)
  }

  /**
   * What the shell around the observer takes off a sound that comes from outside it, octave by octave, dB. All zeroes when they rode
   * nothing, and nearly so with a window open: what gets in then gets in whole.
   */
  static insulationDb(vehicle: ObserverVehicle | undefined): readonly number[] {
    if (!vehicle) return ObserverRide.OPEN_AIR
    if (vehicle.windowsOpen === true) return ObserverRide.WINDOWS_OPEN_DB
    if (ObserverRide.isRoad(vehicle.kind)) return ObserverRide.ROAD_CLOSED_DB
    return ObserverRide.CANOPIED.includes(vehicle.kind) ? ObserverRide.CANOPY_DB : ObserverRide.FUSELAGE_DB
  }
}
