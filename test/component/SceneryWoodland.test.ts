import { afterEach, describe, expect, it, vi } from "vitest"
import { sceneryWoodland } from "../../src/component/SceneryWoodland.js"
import { SnapshotAnnexes } from "../../src/render3d/terrain/snapshot/SnapshotAnnexes.js"

const place = { lat: 45, lng: 1, radiusM: 100 }
const grid = { lat: 45, lng: 1, year: 2017, source: "survey 2017", cellM: 10, rows: ["64"] }
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("Scenery woodland", () => {
  it("preserves historical coverage and makes no live request", async () => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    const imagery = { src: "survey.zip", woodland: grid }
    expect(await sceneryWoodland({ imagery }, undefined, place, 1947, () => true)).toEqual({ grid, fresh: false })
    expect(fetch).not.toHaveBeenCalled()
  })

  it("uses the survey at the starting place when the archive covers a route", async () => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    vi.spyOn(SnapshotAnnexes, "zip").mockResolvedValue({
      "woodland.json": new TextEncoder().encode(JSON.stringify([{ ...grid, lat: 44 }, grid]))
    })
    expect(await sceneryWoodland({ imagery: { src: "survey.zip" } }, undefined, place, 2017, () => true))
      .toEqual({ grid, fresh: false })
    expect(fetch).not.toHaveBeenCalled()
  })
})
