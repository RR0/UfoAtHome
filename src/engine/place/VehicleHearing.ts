import type { Sighting } from "../model/Sighting.js"
import { resolveDecorPlacementAt } from "../model/Decor.js"
import type { DecorObject } from "../model/Decor.js"
import { VehicleProfiles } from "../model/Vehicle.js"
import { ObserverRide } from "./ObserverRide.js"
import type { VehicleProfile } from "../model/Vehicle.js"
import { geoToLocalMeters } from "../../render3d/terrain/GeoProjection.js"
import { VehicleDrive } from "./VehicleDrive.js"
import type { DriveState } from "./VehicleDrive.js"

/** One vehicle as the observer hears it at an instant — see VehicleAudio.VehicleVoice. */
export interface HeardVehicle {
  id: string
  profile: VehicleProfile
  state: DriveState
  noise: number
  inside: boolean
  windowsOpen: boolean
  distanceM: number
}

/**
 * Which road vehicles the observer hears, and how: the one they sit in (see ObserverRide.decorOf), from inside,
 * turning with their own journey; and every decor vehicle whose engine runs (DecorObject.engine),
 * from where the observer stands, turning with its own track.
 *
 * The journeys are worked out once per recording and kept (see VehicleDrive), keyed on what they
 * are made of, so an edit to the track is heard and a tick of playback costs a lookup.
 */
export class VehicleHearing {
  private readonly drives = new Map<string, { key: string, drive?: VehicleDrive }>()

  at(sighting: Sighting, tMs: number): HeardVehicle[] {
    const heard: HeardVehicle[] = []
    const origin = sighting.event.place?.[0]
    const observerAt = (t: number) => {
      const pose = sighting.observerTrack.getInterpolatedPoseAt(t)
      const lat = pose?.lat ?? origin?.lat
      const lng = pose?.lng ?? origin?.lng
      if (lat === undefined || lng === undefined || !origin) return undefined
      const local = geoToLocalMeters(lat, lng, origin.lat, origin.lng)
      return { eastM: local.x, northM: -local.z }
    }
    const span = Math.max(sighting.observerTrack.duration, (sighting.event.durationSeconds ?? 0) * 1000)
    const here = observerAt(tMs)
    // The one they ride: heard from inside while they sit in it, turning with the way it goes, its own or, when it states none, theirs.
    const ride = ObserverRide.decorOf(sighting)
    for (const decor of sighting.decor) {
      if (!decor.engine || decor.kind !== "vehicle") continue
      const profile = VehicleProfiles.of(decor.engine.kind)
      const carried = decor === ride && !decor.track?.length
      const position = carried ? observerAt : (t: number) => {
        const placed = resolveDecorPlacementAt(decor, t)
        return { eastM: placed.eastM, northM: placed.northM }
      }
      const key = carried ? VehicleHearing.trackKey(sighting, decor) : VehicleHearing.decorKey(decor, span)
      const drive = this.drive(`decor:${decor.id}`, key, () => VehicleDrive.of(profile, position, 0, span, decor.engine?.keyframes))
      if (!drive) continue
      const inside = decor === ride && ObserverRide.isRide(decor, tMs)
      const noise = decor.engine.noise ?? 1
      if (inside) {
        const windowsOpen = Object.values(decor.windows ?? {}).some(opacity => opacity === 0)
        heard.push({ id: `decor:${decor.id}`, profile, state: drive.at(tMs), noise, inside: true, windowsOpen, distanceM: 0 })
        continue
      }
      const at = carried ? position(tMs) : resolveDecorPlacementAt(decor, tMs)
      if (!here || !at) continue
      const distanceM = Math.hypot(at.eastM - here.eastM, at.northM - here.northM, carried ? 0 : resolveDecorPlacementAt(decor, tMs).altitudeM)
      heard.push({ id: `decor:${decor.id}`, profile, state: drive.at(tMs), noise, inside: false, windowsOpen: true, distanceM })
    }
    return heard
  }

  private drive(id: string, key: string, make: () => VehicleDrive | undefined): VehicleDrive | undefined {
    const known = this.drives.get(id)
    if (known && known.key === key) return known.drive
    const drive = make()
    this.drives.set(id, { key, drive })
    return drive
  }

  private static trackKey(sighting: Sighting, decor: DecorObject): string {
    const keyframes = sighting.observerTrack.allKeyframes
    const engine = (decor.engine?.keyframes ?? []).map(keyframe => `${keyframe.t}:${keyframe.running}`).join(";")
    return keyframes.map(keyframe => `${keyframe.t}:${keyframe.pose.lat}:${keyframe.pose.lng}`).join(";") + `|${engine}`
  }

  private static decorKey(decor: DecorObject, span: number): string {
    return `${span}|${decor.eastM},${decor.northM}|` + (decor.track ?? []).map(k => `${k.t}:${k.eastM}:${k.northM}`).join(";")
      + "|" + (decor.engine?.keyframes ?? []).map(k => `${k.t}:${k.running}`).join(";")
  }
}
