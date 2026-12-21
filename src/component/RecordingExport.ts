import { RecordingSections, SnapshotGroups } from "../engine/model/Snapshots.js"
import { fromSightingJson, type SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import { PlaybackNetwork, type NetworkKind } from "../render3d/terrain/snapshot/PlaybackNetwork.js"
import { SnapshotAnnexes } from "../render3d/terrain/snapshot/SnapshotAnnexes.js"
import { SnapshotPatches } from "../render3d/terrain/snapshot/SnapshotPatches.js"
import { TerrainSnapshotTaker, type SnapshotSources } from "../render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import { NetworkSurvey } from "./NetworkSurvey.js"
import { SnapshotsPanel } from "./SnapshotsPanel.js"

export type ExportMode = "editable" | "playback"

type Files = Map<string, Uint8Array>

/** Write the selection on the exported copy only. Editing and the next save always start from the full survey. */
export class RecordingExport {
  static async playback(json: SightingRecordingJson, base: string, files: Files, mode: ExportMode = "editable"): Promise<void> {
    const snapshots = SnapshotGroups.forEditing(json.snapshots)
    if (!snapshots) return
    json.snapshots = { ...snapshots }
    if (mode === "playback") {
      // A disabled group may still carry an inline survey in the editor.
      for (const kind of ["roads", "railways"] as const) {
        if (SnapshotGroups.isLive(snapshots, kind)) delete json.snapshots[kind]
      }
    }
    const roads = SnapshotGroups.held(snapshots, "roads")
    const railways = SnapshotGroups.held(snapshots, "railways")
    if (!roads && !railways) return
    const read = async (kind: NetworkKind) => {
      const group = SnapshotGroups.held(snapshots, kind)
      if (!group) return
      if (SnapshotsPanel.isInline(group.src)) return SnapshotAnnexes.bytes(group.src)
      const bytes = files.get(group.src)
      if (!bytes) throw new Error("Missing survey: " + kind)
      // A URL provided by the author must resolve inside the downloaded archive too.
      if (!/^[\w.-]+$/.test(group.src)) {
        files.delete(group.src)
        json.snapshots![kind] = { ...group, src: RecordingExport.add(files, base, kind, bytes) }
      }
      return bytes
    }
    const full = { roads: await read("roads"), railways: await read("railways") }
    const sighting = fromSightingJson(json)
    const reduced = PlaybackNetwork.compact(sighting, full)
    for (const kind of ["roads", "railways"] as const) {
      const group = SnapshotGroups.held(json.snapshots, kind)
      const bytes = reduced[kind]
      if (!bytes || !group) continue
      const playbackSrc = SnapshotsPanel.isInline(group.src) ? SnapshotsPanel.dataUrl(kind, bytes)
        : RecordingExport.add(files, base + ".playback", kind, bytes)
      if (mode === "playback") {
        // With only src, the player has no separate survey to request when looking around.
        files.delete(group.src)
        json.snapshots[kind] = { ...group, src: playbackSrc, partialView: NetworkSurvey.view(sighting) }
      } else {
        json.snapshots[kind] = { ...group, playbackSrc }
      }
    }
  }

  private static add(files: Files, base: string, kind: NetworkKind, bytes: Uint8Array): string {
    let name = SnapshotGroups.annexName(base, kind)
    for (let i = 2; files.has(name); i++) name = SnapshotGroups.annexName(base + "-" + i, kind)
    files.set(name, bytes)
    return name
  }

  /** A case may contain recordings never opened in the form. Package their frozen sources beside each recording. */
  static async caseFiles(json: SightingRecordingJson, url: string, base: string, sources: () => SnapshotSources,
                         sealed: boolean, mode: ExportMode = "editable"): Promise<Files> {
    const files: Files = new Map()
    const snapshots = json.snapshots = SnapshotGroups.forEditing(json.snapshots)
    if (!snapshots) return files
    // SightingFetch has already merged the separate text sections into the recording.
    for (const name of RecordingSections.NAMES) {
      const section = snapshots[name]
      if (section?.src && !section.live) delete section.src
    }
    for (const name of SnapshotGroups.NAMES) {
      if (snapshots.live || snapshots[name]?.live) delete snapshots[name]
    }
    if (snapshots.live) return files
    const sighting = fromSightingJson(json)
    const view = NetworkSurvey.view(sighting)
    let plan: ReturnType<typeof TerrainSnapshotTaker.plan> | undefined
    for (const name of SnapshotGroups.NAMES) {
      const group = snapshots[name]
      if (!group?.src || group.live) continue
      const inline = SnapshotsPanel.isInline(group.src)
      const network = name === "roads" || name === "railways"
      if (inline && !network) continue
      const original = () => SnapshotAnnexes.bytes(SnapshotAnnexes.address(group.src!, url))
      let bytes: Uint8Array | undefined
      let refreshed = false
      if (network && !sealed) {
        plan ??= TerrainSnapshotTaker.plan(sighting)
        const wanted = plan.filter(patch => SnapshotPatches.networked(patch))
        const restore = group.refresh || NetworkSurvey.needsFull(group, view, mode === "editable")
        if (!restore) bytes = await original()
        if (wanted.length && (restore || !SnapshotsPanel.coversNetwork(JSON.parse(new TextDecoder().decode(bytes)).patches, wanted))) {
          const taken = await NetworkSurvey.take(name, sighting, plan, sources())
          if (!taken) throw new Error("Incomplete survey: " + name)
          bytes = taken.bytes
          group.attribution = taken.attribution
          group.takenOn = taken.takenOn
          delete group.refresh
          delete group.partialView
          refreshed = true
        }
      }
      bytes ??= await original()
      if (inline) {
        if (refreshed) group.src = SnapshotsPanel.dataUrl(name, bytes)
      } else {
        // A moved witness must not overwrite a survey shared by other witnesses.
        if (refreshed) group.src = SnapshotGroups.annexName(base + ".survey", name)
        else if (!/^[\w.-]+$/.test(group.src)) group.src = SnapshotGroups.annexName(base, name)
        files.set(group.src, bytes)
      }
    }
    await RecordingExport.playback(json, base, files, sealed ? "playback" : mode)
    return files
  }
}
