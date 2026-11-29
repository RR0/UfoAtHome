import { describe, expect, it, vi } from "vitest"
import { AwsTerrariumElevationProvider } from "../../../../src/modules/providers/terrain/AwsTerrariumElevationProvider.js"

/** A few hundred metres around the Western US Event's first witness, in Nevada: a patch small enough to ask for zoom 16. */
const SMALL_PATCH = { south: 36.9990, north: 37.0010, west: -115.4010, east: -115.3990 }
/** A flat plain at 1000 m: R × 256 + G + B / 256 − 32768 = 1000. */
const PLAIN = { r: Math.floor(33768 / 256), g: 33768 % 256 }

/** A bucket holding tiles up to `maxZoom`, as AWS's does up to 15: finer ones answer 404. */
function bucket(maxZoom: number): { fetchImpl: typeof fetch, zooms: number[] } {
  const zooms: number[] = []
  const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
    const [z] = String(input).split("/").slice(-3).map(Number)
    zooms.push(z)
    if (z > maxZoom) return { ok: false, status: 404 } as Response
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(0) } as Response
  }) as unknown as typeof fetch
  return { fetchImpl, zooms }
}

const decodeTile = async () => {
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = PLAIN.r
    pixels[i + 1] = PLAIN.g
  }
  return pixels
}

describe("AwsTerrariumElevationProvider", () => {
  it("never asks for a zoom finer than AWS's 15, which would fail the whole grid with 404s", async () => {
    const { fetchImpl, zooms } = bucket(15)
    const grid = await new AwsTerrariumElevationProvider({ fetchImpl, decodeTile }).getElevationGrid(SMALL_PATCH, { width: 33, height: 33 })
    expect(Math.max(...zooms)).toBe(15)
    expect(grid.heights[0]).toBeCloseTo(1000, 3)
  })

  it("goes as fine as a source states its tiles exist", async () => {
    const { fetchImpl, zooms } = bucket(17)
    await new AwsTerrariumElevationProvider({ fetchImpl, decodeTile, maxZoom: 17 }).getElevationGrid(SMALL_PATCH, { width: 33, height: 33 })
    expect(Math.max(...zooms)).toBeGreaterThan(15)
  })
})
