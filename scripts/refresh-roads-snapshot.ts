/**
 * Takes the roads snapshot of a demo recording again, as the editor's Snapshots panel does (see SnapshotsPanel.refresh), and writes it
 * beside the recording with the recording's takenOn updated: the panel only hands the reader a file to save.
 *
 *   npx tsx scripts/refresh-roads-snapshot.ts public/demo-data/observer-lubbock-hart.json
 */
import { readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

// The engine's modules reach the editor's custom elements through their registries: declared, never run here.
const globals = globalThis as Record<string, unknown>
globals.HTMLElement ??= class {}
globals.customElements ??= { define: () => undefined, get: () => undefined }
const { fromSightingJson } = await import("../src/engine/persistence/sightingJson.js")
const { TerrainSnapshotTaker } = await import("../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js")
const { SnapshotPatches } = await import("../src/render3d/terrain/snapshot/SnapshotPatches.js")
const { RegionalRoadProvider } = await import("../src/modules/providers/terrain/RegionalRoadProvider.js")
const { IgnTopoRoadProvider } = await import("../src/modules/providers/terrain/IgnTopoRoadProvider.js")
const { OverpassRoadProvider } = await import("../src/modules/providers/terrain/OverpassRoadProvider.js")

class RoadsSnapshotRefresh {
  static async run(path: string): Promise<void> {
    const text = await readFile(path, "utf8")
    const json = JSON.parse(text)
    const roads = json.snapshots?.roads
    if (!roads?.src) throw new Error(`${path} keeps no roads snapshot`)
    const sighting = fromSightingJson(json)
    const patches = TerrainSnapshotTaker.plan(sighting).filter(patch => SnapshotPatches.networked(patch))
    const provider = new RegionalRoadProvider(new IgnTopoRoadProvider(), new OverpassRoadProvider())
    const annex = await TerrainSnapshotTaker.freeze("roads", sighting, patches, { roads: provider } as never,
      (done, of) => console.log(`patch ${done}/${of}`))
    if (!annex || annex.answered < patches.length) throw new Error(`Roads not taken for every patch: ${annex?.answered ?? 0}/${patches.length}`)
    await writeFile(join(dirname(path), roads.src), annex.bytes)
    // Textually, for the recording to keep its layout.
    const old = `"src": "${roads.src}",\n      "takenOn": "${roads.takenOn}"`
    if (!text.includes(old)) throw new Error("takenOn of the roads snapshot not found as expected")
    await writeFile(path, text.replace(old, `"src": "${roads.src}",\n      "takenOn": "${annex.takenOn}"`))
    console.log(`${roads.src}: ${annex.bytes.length} bytes, taken ${annex.takenOn}, ${annex.attribution}`)
  }
}

await RoadsSnapshotRefresh.run(process.argv[2])
