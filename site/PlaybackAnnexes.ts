import { readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { createHash } from "node:crypto"
import { SnapshotGroups, type HeldGroup } from "../src/engine/model/Snapshots.js"
import { fromSightingJson, type SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"
import type { VectorAnnexData } from "../src/render3d/terrain/snapshot/VectorAnnex.js"
import type { RoadWay } from "../src/render3d/terrain/RoadProvider.js"
import type { RailwayLine } from "../src/render3d/terrain/RailwayProvider.js"
import { PlaybackNetwork } from "./PlaybackNetwork.js"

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
    const network = new PlaybackNetwork(fromSightingJson(recording))
    const publish = async <T>(group: HeldGroup, filter: (source: VectorAnnexData<T>) => { items: T[] }) => {
      const original = await readFile(join(folder, group.src), "utf8")
      const reduced = filter(JSON.parse(original))
      const text = JSON.stringify(reduced)
      if (text.length < original.length) {
        const hash = createHash("sha256").update(text).digest("hex").slice(0, 20)
        group.playbackSrc = `playback.${hash}.json`
        await writeFile(join(folder, group.playbackSrc), text)
      }
      return reduced.items
    }
    const tracks = railways ? await publish<RailwayLine>(railways, source => network.railways(source)) : []
    if (roads) await publish<RoadWay>(roads, source => network.roads(source, tracks))
    if (roads?.playbackSrc || railways?.playbackSrc) await writeFile(join(folder, name), JSON.stringify(recording, null, 1) + "\n")
  }
}
