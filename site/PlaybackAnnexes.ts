import { readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { createHash } from "node:crypto"
import { SnapshotGroups } from "../src/engine/model/Snapshots.js"
import { fromSightingJson, type SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"
import { PlaybackNetwork } from "../src/render3d/terrain/snapshot/PlaybackNetwork.js"

/** Run on the published copies only. Two recordings sharing a survey can look in different directions. */
export async function buildPlaybackAnnexes(folder: string): Promise<void> {
  const entries = await readdir(folder, { withFileTypes: true })
  for (const entry of entries) if (entry.isDirectory()) await buildPlaybackAnnexes(join(folder, entry.name))
  const files = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name))
  for (const name of files) {
    if (!/^[^.]+\.json$/.test(name)) continue
    const recording: SightingRecordingJson = JSON.parse(await readFile(join(folder, name), "utf8"))
    const local = (kind: "roads" | "railways") => {
      const group = SnapshotGroups.held(recording.snapshots, kind)
      return group && files.has(group.src) && group.src.endsWith(`.${kind}.json`) ? group : undefined
    }
    const roads = local("roads"), railways = local("railways")
    if (!roads && !railways) continue
    const reduced = PlaybackNetwork.compact(fromSightingJson(recording), {
      roads: roads && await readFile(join(folder, roads.src)),
      railways: railways && await readFile(join(folder, railways.src))
    })
    for (const kind of ["roads", "railways"] as const) {
      const group = local(kind)
      if (!group) continue
      delete group.playbackSrc
      const bytes = reduced[kind]
      if (!bytes) continue
      const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 20)
      group.playbackSrc = `playback.${hash}.json`
      await writeFile(join(folder, group.playbackSrc), bytes)
    }
    await writeFile(join(folder, name), JSON.stringify(recording, null, 1) + "\n")
  }
}
