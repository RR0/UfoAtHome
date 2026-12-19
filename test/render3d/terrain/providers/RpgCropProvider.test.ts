import { afterEach, describe, expect, it, vi } from "vitest"
import { RpgCropProvider } from "../../../../src/modules/providers/terrain/RpgCropProvider.js"

const MAFFLIERS = { south: 49.07, north: 49.09, west: 2.31, east: 2.34 }
const SQUARE = [[2.32, 49.075], [2.33, 49.075], [2.33, 49.085], [2.32, 49.075]]

/** A register that answers with these fields, and the addresses it was asked at. */
function register(...fields: { properties: Record<string, unknown>, type?: string }[]): { fetchImpl: typeof fetch, urls: string[] } {
  const urls: string[] = []
  const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
    urls.push(decodeURIComponent(String(input)))
    return { ok: true, status: 200, json: async () => ({ features: fields.map(({ properties }) => ({ properties, geometry: { type: "MultiPolygon", coordinates: [[SQUARE]] } })) }) } as Response
  }) as unknown as typeof fetch
  return { fetchImpl, urls }
}

describe("RpgCropProvider", () => {
  afterEach(() => RpgCropProvider.forget())

  it("reads the crop of each field since 2015, and leaves out those a scene does not draw", async () => {
    const { fetchImpl } = register({ properties: { code_cultu: "BTH" } }, { properties: { code_cultu: "MIS" } }, { properties: { code_cultu: "PPH" } })
    const fields = await new RpgCropProvider({ fetchImpl }).getCrops(MAFFLIERS, 2020)
    expect(fields.map(field => field.crop)).toEqual(["wheat", "maize"])
    expect(fields[0].year).toBe(2020)
    // Without the point that closes the ring.
    expect(fields[0].rings[0]).toHaveLength(3)
  })

  it("takes a block of before 2015 only where one crop is nearly all of it", async () => {
    const { fetchImpl } = register({ properties: { code_cultu: "01", surf_cultu: 9.9, surf_graph: 10 } }, { properties: { code_cultu: "01", surf_cultu: 6, surf_graph: 10 } })
    expect(await new RpgCropProvider({ fetchImpl }).getCrops(MAFFLIERS, 2012)).toHaveLength(1)
  })

  it("asks the edition of 2022 by the name its geometry has there", async () => {
    const { fetchImpl, urls } = register()
    await new RpgCropProvider({ fetchImpl }).getCrops(MAFFLIERS, 2022)
    expect(urls[0]).toContain("the_geom")
  })

  it("asks nobody for another country or another year, and only once for the same place", async () => {
    const { fetchImpl, urls } = register()
    const provider = new RpgCropProvider({ fetchImpl })
    expect(await provider.getCrops({ south: 34, north: 34.1, west: -107, east: -106.9 }, 2020)).toEqual([])
    expect(await provider.getCrops(MAFFLIERS, 1990)).toEqual([])
    expect(urls).toHaveLength(0)
    await provider.getCrops(MAFFLIERS, 2020)
    await provider.getCrops(MAFFLIERS, 2020)
    expect(urls).toHaveLength(1)
  })
})
