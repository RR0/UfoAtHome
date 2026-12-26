import { describe, expect, it, vi } from "vitest"
import { IgnHistoricalImagery } from "../../../../src/modules/providers/terrain/IgnHistoricalImagery.js"
import { imageryTilePlan } from "../../../../src/modules/providers/terrain/xyzImageryRaster.js"

const answering = (status: number) => vi.fn(async (_url: string) => new Response(null, { status })) as unknown as typeof fetch & ReturnType<typeof vi.fn>

describe("IgnHistoricalImagery", () => {
  it("covers a place its service has a tile of, asked for in the layer of its period", async () => {
    const fetchImpl = answering(200)
    expect(await new IgnHistoricalImagery("1950-1965", fetchImpl).covers(45.0067, 3.0528)).toBe(true)
    const url = new URL(fetchImpl.mock.calls[0][0] as string)
    expect(url.searchParams.get("LAYER")).toBe("ORTHOIMAGERY.ORTHOPHOTOS.1950-1965")
    expect(url.searchParams.get("STYLE")).toBe("BDORTHOHISTORIQUE")
    expect([url.searchParams.get("TILEMATRIX"), url.searchParams.get("TILEROW"), url.searchParams.get("TILECOL")]).toEqual(["16", "23573", "33323"])
  })

  it("does not cover a place without a tile, nor any when the service does not answer", async () => {
    expect(await new IgnHistoricalImagery("1980-1995", answering(404)).covers(45, 3)).toBe(false)
    const down = vi.fn(async () => { throw new Error("offline") }) as unknown as typeof fetch
    expect(await new IgnHistoricalImagery("1950-1965", down).covers(45, 3)).toBe(false)
  })

  it("asks nothing for a place outside France", async () => {
    const fetchImpl = answering(200)
    expect(await new IgnHistoricalImagery("1950-1965", fetchImpl).covers(34.05, -106.9)).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})

describe("imageryTilePlan with a deepest zoom", () => {
  it("never goes past it, and still covers the span", () => {
    expect(imageryTilePlan(45, 100, 2048).zoom).toBeGreaterThan(18)
    expect(imageryTilePlan(45, 100, 2048, 18).zoom).toBe(18)
  })
})
