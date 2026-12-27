import { afterEach, describe, expect, it } from "vitest"
import type { SnapshotBackdrop } from "../../../../src/engine/model/Snapshots.js"
import { ModuleManifest, type ModuleManifestJson } from "../../../../src/modules/ModuleManifest.js"
import { ModuleRegistry } from "../../../../src/modules/ModuleRegistry.js"
import { MapBackdrops } from "../../../../src/modules/providers/terrain/MapBackdrops.js"
import { StatedMaps } from "../../../../src/modules/providers/terrain/StatedMap.js"
import { XyzImageryProvider } from "../../../../src/modules/providers/terrain/XyzImageryProvider.js"

const MANIFEST_URL = "https://acme.example/ufo/ufoathome-module.json"
const manifest = (tiles: string): ModuleManifestJson => ({
  format: 1, id: "acme", name: "ACME", contributes: {
    maps: [{ id: "acme-1920", name: "ACME plan", period: "1920", credit: "© ACME", creditUrl: "https://acme.example/licence", tiles }]
  }
})
const at = async () => (await Promise.all(MapBackdrops.all().map(provider => provider.at(0, 0)))).flat()

describe("MapBackdrops", () => {
  afterEach(() => ModuleRegistry.uninstall("acme"))

  it("is the same list of providers as long as no module adds one", () => {
    expect(MapBackdrops.all()).toBe(MapBackdrops.all())
    expect(MapBackdrops.all()).toHaveLength(2)
  })

  it("offers the maps a module states without code, their address read from the manifest's", async () => {
    const before = MapBackdrops.all()
    ModuleRegistry.install(ModuleManifest.module(ModuleManifest.check(manifest("plan/{z}/{x}/{-y}.png"), MANIFEST_URL), MANIFEST_URL))
    expect(MapBackdrops.all()).not.toBe(before)
    const [map] = await at()
    expect([map.id, map.period]).toEqual(["acme-1920:acme-1920", "ACME plan, 1920"])
    expect(map.stated?.tiles).toBe("https://acme.example/ufo/plan/{z}/{x}/{-y}.png")
  })

  it("reads again a kept map of a module that is no longer there, by what the recording says of it", () => {
    const backdrop: SnapshotBackdrop = { source: "gone:plan", period: "Plan", stated: { id: "plan", name: "Plan", credit: "© X", tiles: "https://gone.example/{z}/{x}/{y}.png" } }
    expect(MapBackdrops.imageryOf(backdrop, fetch)?.attribution).toBe("© X")
  })

  it("knows those of the built-in providers by the id of their source, and no other", () => {
    expect(MapBackdrops.imageryOf({ source: "ign-historical:1950-1965", period: "1950-1965" }, fetch)?.attribution).toContain("1950-1965")
    expect(MapBackdrops.imageryOf({ source: "usgs-topo:12", period: "USGS 1959, 1:24000" }, fetch)?.attribution).toContain("USGS 1959")
    expect(MapBackdrops.imageryOf({ source: "nobody:1", period: "?" }, fetch)).toBeUndefined()
  })

  it("refuses a manifest whose map has no tile address", () => {
    expect(() => ModuleManifest.check(manifest("https://acme.example/plan.png"), MANIFEST_URL)).toThrow("contributes.maps[0].tiles")
    expect(() => ModuleManifest.check(manifest("https://acme.example/wms?BBOX={bbox-epsg-3857}"), MANIFEST_URL)).not.toThrow()
  })
})

describe("StatedMaps", () => {
  const map = (id: string, tiles: string, name = "Plan") => ({ id, name, tiles, credit: "" })

  it("offers the maps a recording describes, but for one still being typed", async () => {
    const maps = new StatedMaps([map("a", "https://x.example/{z}/{x}/{y}"), map("b", "https://x.example/"), map("c", "https://x.example/{z}/{x}/{y}", "")])
    expect((await maps.at()).map(each => each.id)).toEqual(["recording:a"])
    expect(maps.of("a")?.period).toBe("Plan")
    expect(maps.of(undefined)).toBeUndefined()
  })
})

describe("XyzImageryProvider's addresses", () => {
  it("fill the tile, the row counted from the south, and the box a WMS service wants", () => {
    const tile = { z: 1, x: 1, y: 0 }
    expect(XyzImageryProvider.tileUrl("https://x/{z}/{x}/{y}?k={z}", tile)).toBe("https://x/1/1/0?k=1")
    expect(XyzImageryProvider.tileUrl("https://x/{z}/{x}/{-y}", tile)).toBe("https://x/1/1/1")
    const box = XyzImageryProvider.tileUrl("{bbox-epsg-3857}", tile).split(",").map(Number)
    const half = Math.PI * 6378137
    ;[0, 0, half, half].forEach((edge, i) => expect(box[i]).toBeCloseTo(edge, 3))
  })

  it("are of the web and tell one tile from another", () => {
    expect(XyzImageryProvider.isTemplate("https://x.example/{z}/{x}/{y}")).toBe(true)
    for (const wrong of [undefined, "", "javascript:{z}{x}{y}", "https://x.example/{z}/{x}", "/{z}/{x}/{y}", "https://{z}/{x}/{y}"]) expect(XyzImageryProvider.isTemplate(wrong)).toBe(false)
  })
})
