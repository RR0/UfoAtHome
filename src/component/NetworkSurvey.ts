import type { Sighting } from "../engine/model/Sighting.js"
import type { Snapshot } from "../engine/model/Snapshots.js"
import { TerrainSnapshotTaker, type SnapshotSources } from "../render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import { SnapshotPatches, type SnapshotPatch } from "../render3d/terrain/snapshot/SnapshotPatches.js"
import type { NetworkKind } from "../render3d/terrain/snapshot/PlaybackNetwork.js"

/** A reduced survey still lists the full patches, but only covers the original view within them. */
export class NetworkSurvey {
  static readonly kinds = ["roads", "railways"] as const

  /** Stable across JSON round trips. Ignore edits to captions, names, etc. */
  static view(sighting: Sighting): string {
    const date = sighting.event.time
    const text = JSON.stringify([
      date?.year, date?.month, date?.day, !!sighting.events?.some(event => event.eventType === "follow"),
      sighting.observerTrack.allKeyframes.map(({ t, pose: p }) =>
        [t, p.lat, p.lng, p.elevationM, p.altitudeM, p.headingDeg, p.pitchDeg, p.fovDeg])
    ])
    // FNV-1a, as in CachedRoadProvider. A change detector for a potentially long track.
    let hash = 0x811c9dc5
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
    return (hash >>> 0).toString(36)
  }

  /** Earlier lightweight ZIPs can be recognised by the name the editor gave their sole network file. */
  static legacy(group: Snapshot): boolean {
    return !group.partialView && !group.playbackSrc && /\.playback(?:-\d+)?\.(?:roads|railways)\.json$/.test(group.src ?? "")
  }

  static needsFull(group: Snapshot, view: string, complete: boolean): boolean {
    return group.partialView ? complete || group.partialView !== view : complete && NetworkSurvey.legacy(group)
  }

  static async take(kind: NetworkKind, sighting: Sighting, plan: readonly SnapshotPatch[], sources: SnapshotSources) {
    const taken = await TerrainSnapshotTaker.freeze(kind, sighting, plan, sources)
    if (!taken || taken.answered !== plan.filter(patch => SnapshotPatches.networked(patch)).length) return
    return taken
  }
}
