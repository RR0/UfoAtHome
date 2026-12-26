import { afterEach, describe, expect, it, vi } from "vitest"
import { UsgsHistoricalMaps } from "../../../../src/modules/providers/terrain/UsgsHistoricalMaps.js"

const sheet = (OBJECTID: number, Date_On_Map: number, DateCurrent: number, Map_Scale: number, Imprint_Year: number) =>
  ({ attributes: { OBJECTID, Date_On_Map, DateCurrent, Map_Scale, Imprint_Year } })
/** What the service has of Socorro at 1:62500 or finer, in December 2026. */
const SOCORRO = [sheet(107661, 1979, 1979, 24000, 1979), sheet(107662, 1959, 1971, 24000, 1973), sheet(107663, 1959, 1959, 24000, 1960),
  sheet(108632, 1959, 1959, 62500, 1962), sheet(108633, 1906, 1906, 62500, 1948), sheet(108634, 1906, 1906, 62500, 1937), sheet(108635, 1906, 1906, 62500, 1906)]

const answering = (features: object[]) => vi.fn(async (_url: string) => new Response(JSON.stringify({ features }))) as unknown as typeof fetch & ReturnType<typeof vi.fn>

describe("UsgsHistoricalMaps", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("offers each sheet of the place once, the latest first, with both years of one revised since", async () => {
    const fetchImpl = answering(SOCORRO)
    const sheets = await new UsgsHistoricalMaps(fetchImpl).at(34.0445, -106.8955)
    expect(sheets.map(each => each.period)).toEqual(
      ["USGS 1979, 1:24000", "USGS 1959-1971, 1:24000", "USGS 1959, 1:24000", "USGS 1959, 1:62500", "USGS 1906, 1:62500"])
    expect(new URL(fetchImpl.mock.calls[0][0] as string).searchParams.get("geometry")).toBe("-106.8955,34.0445")
  })

  it("asks for the sheet chosen alone, over the ground asked for and in its proportions", async () => {
    const fetchImpl = answering(SOCORRO)
    vi.stubGlobal("createImageBitmap", async () => ({ width: 400, height: 800 }))
    const chosen = (await new UsgsHistoricalMaps(fetchImpl).at(34.0445, -106.8955)).find(each => each.period === "USGS 1959, 1:24000")!
    const bounds = { south: 34.04, north: 34.05, west: -106.9, east: -106.894 }
    const { bounds: covered } = await chosen.imagery.getImageryTexture(bounds, { width: 800, height: 800 })
    expect(covered).toEqual(bounds)
    const asked = new URL(fetchImpl.mock.calls[1][0] as string).searchParams
    expect(JSON.parse(asked.get("mosaicRule")!).lockRasterIds).toEqual([107663])
    const [west, south, east, north] = asked.get("bbox")!.split(",").map(Number)
    const [width, height] = asked.get("size")!.split(",").map(Number)
    expect(height).toBe(800)
    expect(width / height).toBeCloseTo((east - west) / (north - south), 2)
  })

  it("asks nothing outside the United States, and offers none when the service does not answer", async () => {
    const fetchImpl = answering(SOCORRO)
    expect(await new UsgsHistoricalMaps(fetchImpl).at(43.8447, 5.9632)).toEqual([])
    expect(fetchImpl).not.toHaveBeenCalled()
    const down = vi.fn(async () => { throw new Error("offline") }) as unknown as typeof fetch
    expect(await new UsgsHistoricalMaps(down).at(34.0445, -106.8955)).toEqual([])
  })
})
