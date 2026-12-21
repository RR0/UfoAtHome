import { readdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join, relative, resolve } from "node:path"
import { createHash } from "node:crypto"
import { isDeepStrictEqual } from "node:util"
import { SnapshotGroups } from "../src/engine/model/Snapshots.js"
import { fromSightingJson, type SightingRecordingJson } from "../src/engine/persistence/sightingJson.js"
import { PlaybackNetwork, type NetworkKind } from "../src/render3d/terrain/snapshot/PlaybackNetwork.js"

/** Preserve hand-written keyframes, coordinates and whitespace when only the network references change. */
function withReferences(text: string, recording: SightingRecordingJson): string {
  const updated = text.replace(/("(?:roads|railways)"\s*:\s*\{)(\s*)"src"(\s*:\s*)("[^"]*")(?:,\s*"playbackSrc"\s*:\s*"[^"]*")?/g,
    (match, start, space, colon, file) => {
      const group = recording.snapshots?.[start.startsWith('"roads"') ? "roads" : "railways"]
      if (!group || JSON.stringify(group.src) !== file) return match
      const extra = group.playbackSrc ? `,${space}"playbackSrc"${colon}${JSON.stringify(group.playbackSrc)}` : ""
      return `${start}${space}"src"${colon}${file}${extra}`
    })
  // An imported recording can use a different property order.
  return isDeepStrictEqual(JSON.parse(updated), recording) ? updated : JSON.stringify(recording, null, 2) + "\n"
}

interface BuildOptions {
  check?: boolean
  /** Restrict in-place updates to the recordings tracked by the project. */
  recordings?: readonly string[]
}

/** A survey can serve several recordings, each with a different field of view. Check the actual bytes as well as the references. */
export async function buildPlaybackAnnexes(root: string, { check, recordings }: BuildOptions = {}) {
  const totals = { surveyed: 0, optimized: 0, fullBytes: 0, playbackBytes: 0 }
  const verified = new Set<string>()
  const files = recordings ?? await readdir(root, { recursive: true })
  for (const name of files) {
    if (!name.endsWith(".json") || /(?:^|[/\\])playback\.[a-f0-9]{20}\.json$/.test(name)) continue
    const path = join(root, name)
    const folder = dirname(path)
    const text = await readFile(path, "utf8")
    if (!text.includes('"snapshots"')) continue
    const recording: SightingRecordingJson = JSON.parse(text)
    const readSurvey = async (kind: NetworkKind) => {
      const group = SnapshotGroups.held(recording.snapshots, kind)
      if (!group || /^(?:[a-z]+:|\/)/i.test(group.src)) return
      const source = resolve(folder, group.src)
      if (relative(root, source).startsWith("..")) throw new Error(`${path}: survey outside demo data: ${group.src}`)
      return readFile(source)
    }
    const full = { roads: await readSurvey("roads"), railways: await readSurvey("railways") }
    if (!full.roads && !full.railways) continue
    totals.surveyed++
    const reduced = PlaybackNetwork.compact(fromSightingJson(recording), full)
    if (reduced.roads || reduced.railways) totals.optimized++
    let changed = false
    for (const kind of ["roads", "railways"] as const) {
      const group = SnapshotGroups.held(recording.snapshots, kind)
      const original = full[kind]
      if (!group || !original) continue
      const bytes = reduced[kind]
      totals.fullBytes += original.length
      totals.playbackBytes += bytes?.length ?? original.length
      let reference: string | undefined
      if (bytes) {
        const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 20)
        reference = `playback.${hash}.json`
        const output = join(folder, reference)
        if (!verified.has(output)) {
          const existing = await readFile(output).catch(error => {
            if (error.code !== "ENOENT") throw error
          })
          if (!existing?.equals(bytes)) {
            if (check) throw new Error(`${path}: missing or outdated ${reference}. Run npm run build:playback`)
            await writeFile(output, bytes)
          }
          verified.add(output)
        }
      }
      if (group.playbackSrc === reference) continue
      if (check) throw new Error(`${path}: outdated ${kind}.playbackSrc. Run npm run build:playback`)
      if (reference) group.playbackSrc = reference
      else delete group.playbackSrc
      changed = true
    }
    if (changed) await writeFile(path, withReferences(text, recording))
  }
  return totals
}
