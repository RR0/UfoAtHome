/**
 * Takes snapshots of the ground of a demo recording again, as the editor's Snapshots panel does (see SnapshotsPanel.refresh), and writes them
 * beside the recording with what the recording says of them: the panel only hands the reader files to save. A group the recording keeps no
 * snapshot of yet gets one.
 *
 *   npx tsx scripts/refresh-ground-snapshot.ts public/demo-data/observer-lubbock-hart.json roads
 *   npx tsx scripts/refresh-ground-snapshot.ts public/demo-data/observer-maffliers.json relief crops
 *
 * Without a group, the roads. From behind a proxy, Node needs NODE_USE_ENV_PROXY=1.
 */
import { readFile, writeFile } from "node:fs/promises"
import { basename, dirname, join } from "node:path"
import { unzipSync } from "fflate"
import type { SnapshotTerrainGroupName } from "../src/engine/model/Snapshots.js"

// The engine's modules reach the editor's custom elements through their registries: declared, never run here.
const globals = globalThis as Record<string, unknown>
globals.HTMLElement ??= class {}
globals.customElements ??= { define: () => undefined, get: () => undefined }
const { fromSightingJson } = await import("../src/engine/persistence/sightingJson.js")
const { RecordingSections, SnapshotGroups } = await import("../src/engine/model/Snapshots.js")
const { TerrainSnapshotTaker } = await import("../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js")
const { SnapshotPatches } = await import("../src/render3d/terrain/snapshot/SnapshotPatches.js")
const { ReliefAnnex } = await import("../src/render3d/terrain/snapshot/ReliefAnnex.js")
const { defaultCropProvider } = await import("../src/render3d/terrain/defaultTerrainProviders.js")
const { ELEVATION_SOURCES } = await import("../src/modules/providers/terrain/terrainSources.js")
const { RegionalRoadProvider } = await import("../src/modules/providers/terrain/RegionalRoadProvider.js")
const { IgnTopoRoadProvider } = await import("../src/modules/providers/terrain/IgnTopoRoadProvider.js")
const { OverpassRoadProvider } = await import("../src/modules/providers/terrain/OverpassRoadProvider.js")

class GroundSnapshotRefresh {
  private static readonly GROUPS: readonly SnapshotTerrainGroupName[] = ["relief", "roads", "crops"]

  static async run(path: string, groups: string[]): Promise<void> {
    for (const group of groups.length > 0 ? groups : ["roads"]) {
      const name = GroundSnapshotRefresh.GROUPS.find(known => known === group)
      if (!name) throw new Error(`Not a group this takes: ${group} (${GroundSnapshotRefresh.GROUPS.join(", ")})`)
      await GroundSnapshotRefresh.take(path, name)
    }
  }

  private static async take(path: string, group: SnapshotTerrainGroupName): Promise<void> {
    const text = await readFile(path, "utf8")
    const json = JSON.parse(text)
    if (!json.snapshots) throw new Error(`${path} keeps no snapshot`)
    // What the recording keeps beside it, its scenery above all: how far the ground reaches depends on it (see TerrainReach.decorReachFor).
    const whole = structuredClone(json)
    for (const section of RecordingSections.NAMES) {
      const kept = json.snapshots[section]
      if (kept?.src && !kept.live) RecordingSections.put(section, whole, JSON.parse(await readFile(join(dirname(path), kept.src), "utf8")))
    }
    const sighting = fromSightingJson(whole)
    const kept = json.snapshots.relief
    // On the patches of the relief kept, the ones the scene asks for: a plan made anew a release later puts them a few millimetres or metres away,
    // where nothing kept answers.
    const planned = TerrainSnapshotTaker.plan(sighting)
    const all = group !== "relief" && kept?.src && !kept.live && planned.some(patch => SnapshotPatches.networked(patch))
      ? ReliefAnnex.decode(unzipSync(await readFile(join(dirname(path), kept.src)))).patches.map(({ lat, lng, radiusM, far }) => ({ lat, lng, radiusM, ...(far ? { far } : {}) }))
      : planned
    const patches = group === "relief" ? all : all.filter(patch => SnapshotPatches.networked(patch))
    const elevation = ELEVATION_SOURCES[0]
    const annex = await TerrainSnapshotTaker.freeze(group, sighting, patches, {
      elevation: elevation.create(), elevationCredit: elevation.credit, imagery: "",
      roads: new RegionalRoadProvider(new IgnTopoRoadProvider(), new OverpassRoadProvider()), crops: defaultCropProvider()
    }, (done, of) => console.log(`${group}: patch ${done}/${of}`))
    if (!annex || annex.answered < patches.length) throw new Error(`Not taken for every patch: ${annex?.answered ?? 0}/${patches.length}`)
    const old = json.snapshots[group]
    const src = old?.src ?? SnapshotGroups.annexName(basename(path, ".json"), group)
    await writeFile(join(dirname(path), src), annex.bytes)
    await writeFile(path, GroundSnapshotRefresh.said(text, group, { src, takenOn: annex.takenOn, attribution: annex.attribution }, old))
    console.log(`${src}: ${annex.bytes.length} bytes, taken ${annex.takenOn}, ${annex.attribution}`)
  }

  /** The recording's text with what it says of a group replaced or added: textually, for it to keep its layout. */
  private static said(text: string, group: string, entry: { src: string, takenOn: string, attribution: string }, old?: { src: string }): string {
    const section = /"snapshots":\s*\{(\s*)/.exec(text)
    if (!section) throw new Error("The snapshots of the recording are not written as expected")
    const compact = !section[1].includes("\n")
    const written = compact ? JSON.stringify(entry) : JSON.stringify(entry, null, 2).split("\n").join(section[1])
    const start = section.index + section[0].length
    if (old) {
      const at = text.indexOf(`"${group}"`, start)
      const open = text.indexOf("{", at)
      const close = text.indexOf("}", open)
      if (at < 0 || JSON.parse(text.slice(open, close + 1)).src !== old.src) throw new Error(`What the recording says of its ${group} snapshot is not written as expected`)
      return text.slice(0, open) + written + text.slice(close + 1)
    }
    return `${text.slice(0, start)}"${group}":${compact ? "" : " "}${written},${section[1]}${text.slice(start)}`
  }
}

const [path, ...groups] = process.argv.slice(2)
await GroundSnapshotRefresh.run(path, groups)
