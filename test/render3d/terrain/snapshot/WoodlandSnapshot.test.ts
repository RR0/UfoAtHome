import { afterEach, describe, expect, it, vi } from "vitest"
import { unzipSync } from "fflate"
import { coverRows, freezeWoodland, nearestLayers } from "../../../../src/render3d/terrain/snapshot/WoodlandSnapshot.js"
import { ImageryAnnex } from "../../../../src/render3d/terrain/snapshot/ImageryAnnex.js"

const patch = { lat: 45, lng: 1, radiusM: 10 }
afterEach(() => vi.unstubAllGlobals())

describe("Frozen tree cover", () => {
  it("chooses each survey's closest date, earlier on a tie, latest if unknown", () => {
    const years = [2023, 2021, 2017].map(year => ({ url: "a", year, id: year }))
    expect(nearestLayers(years, 2022)[0].year).toBe(2021)
    expect(nearestLayers(years, 1950)[0].year).toBe(2017)
    expect(nearestLayers(years)[0].year).toBe(2023)
  })

  it("keeps clouds and absent pixels distinct from open land", () => {
    expect(coverRows(Uint8Array.of(2, 10, 5, 0), 2, false)).toEqual(["64ff", "00ff"])
    expect(coverRows(Uint8Array.of(100, 19, 255, 0), 2, true)).toEqual(["6413", "ff00"])
    expect(coverRows(Uint8Array.of(255), 1, true)).toBeUndefined()
  })

  it("reuses matching decor coverage and cancels outdated requests before sending coordinates", async () => {
    const saved = { ...patch, observationYear: 1950, year: 2017, cellM: 10, rows: ["0064", "6400"], source: "survey" }
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ features: [{ attributes: { Year: 2017, OBJECTID: 1 } }] }))
    vi.stubGlobal("fetch", fetch)
    expect(await freezeWoodland([patch], 1950, { saved })).toEqual([saved])
    expect(fetch).not.toHaveBeenCalled()
    expect(await freezeWoodland([patch], 2025, { saved, current: () => false })).toEqual([null])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0][0]).toContain("/query?")
  })

  it("captures a locked survey and reopens it without fetching", async () => {
    const { writeArrayBuffer } = await import("geotiff")
    const bytes = writeArrayBuffer(new Uint8Array([2, 1, 10, 5]), { width: 2, height: 2 })
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ features: [{ attributes: { Year: 2018, OBJECTID: 47 } }] }))
      .mockResolvedValueOnce(new Response(bytes))
    vi.stubGlobal("fetch", fetch)
    const woodland = await freezeWoodland([patch], 2018)
    expect(decodeURIComponent(fetch.mock.calls[1][0])).toContain('"lockRasterIds":[47]')
    expect(woodland[0]?.rows).toEqual(["6400", "ff00"])
    const zip = await ImageryAnnex.encode({ woodland, takenOn: "2026-01-01", attribution: "", source: "esri-world", patches: [patch], tiles: new Map() })
    const files = unzipSync(zip)
    expect(ImageryAnnex.decode(files).woodland).toEqual(woodland)
    files["woodland.json"] = new Uint8Array()
    expect(ImageryAnnex.decode(files).woodland).toBeUndefined()
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
