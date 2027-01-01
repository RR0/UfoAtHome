import { readFileSync } from "node:fs"
import { unzipSync } from "fflate"
import { describe, expect, it } from "vitest"
import { fromSightingJson, type SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import { ImageryAnnex } from "../../src/render3d/terrain/snapshot/ImageryAnnex.js"
import { SnapshotPatches } from "../../src/render3d/terrain/snapshot/SnapshotPatches.js"
import { TerrainSnapshotTaker } from "../../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import { woodlandAt } from "../../src/render3d/terrain/Woodland.js"

const root = "public/demo-data/"
const read = (name: string): SightingRecordingJson => JSON.parse(readFileSync(root + name + ".json", "utf8"))
const imagery = (file: string) => ImageryAnnex.decode(unzipSync(readFileSync(root + file)))

describe("December 1980 terrain", () => {
  it.each(["betty", "vickie", "colby"])("covers the whole drive for %s with the 1980 Huffman revision", name => {
    const recording = read("observer-cash-landrum-" + name)
    const group = recording.snapshots!.map!
    const sheet = imagery(group.src!)
    expect(group.backdrop?.source).toBe("usgs-topo:146134")
    expect(sheet.source).toBe(group.backdrop?.source)
    expect(SnapshotPatches.contains(sheet.map!.bounds, TerrainSnapshotTaker.mapGround(fromSightingJson(recording))!)).toBe(true)
    const [url] = sheet.tiles.keys()
    expect(JSON.parse(new URL(url).searchParams.get("mosaicRule")!).lockRasterIds).toEqual([146134])
  })

  it.each(["cabansag", "burroughs", "penniston", "halt", "halt-sky"])("keeps the same forest on every patch for %s", name => {
    const recording = read("observer-rendlesham-" + name)
    const annex = imagery(recording.snapshots!.imagery!.src!)
    const overlay = recording.maps!.images![0]
    expect(readFileSync(root + overlay.src, "utf8")).toContain("150e")
    expect(annex.woodland).toHaveLength(annex.patches.length)
    for (const grid of annex.woodland!) {
      const canopy = woodlandAt(grid!, overlay.lat, overlay.lng)!
      expect(canopy(-100, 0, 0)).toBe(false) // 150e, young pines
      expect(canopy(160, 0, 0)).toBe(true) // mature stand in 145
      expect(canopy(535, 0, 0)).toBe(false) // beyond the forest edge
    }
    const sighting = fromSightingJson(recording)
    expect(sighting.decor.filter(o => o.kind === "road" && o.surface === "dirt")).toHaveLength(5)
    if (name === "halt-sky") {
      const canopy = woodlandAt(annex.woodland![0]!, overlay.lat, overlay.lng)!
      expect(canopy(1120, -225, 0)).toBe(true) // Water Wood
      expect(canopy(1240, -110, 0)).toBe(false) // meadow
    }
  })
})
