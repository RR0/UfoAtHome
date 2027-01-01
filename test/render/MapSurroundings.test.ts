import { describe, expect, it, vi } from "vitest"
import { MapSurroundings } from "../../src/render/MapSurroundings.js"
import type { GeoBounds } from "../../src/render3d/terrain/GeoBounds.js"

describe("the ground around a frozen photograph", () => {
  const box = (west: number, size = 1): GeoBounds => ({ west, east: west + size, south: 0, north: size })
  const serving = (getImageryTexture: (bounds: GeoBounds) => Promise<unknown>) => () => ({ attribution: "Live", getImageryTexture }) as never

  it("is missing only where the view reaches past the photograph, its rounding aside", () => {
    expect(MapSurroundings.missing(box(0), box(0.005))).toBe(false)
    expect(MapSurroundings.missing(box(0), box(0.2))).toBe(true)
    expect(MapSurroundings.missing(box(0), undefined)).toBe(true)
  })

  it("is asked for once per piece of ground, and again once the map moves past it or far into it", async () => {
    const ask = vi.fn(async (bounds: GeoBounds) => ({ bounds }))
    const ground = new MapSurroundings(serving(ask), () => undefined)
    await ground.load(box(0), 1)
    await ground.load(box(0.3), 1)
    expect(ask).toHaveBeenCalledTimes(1)
    await ground.load(box(2), 1)
    await ground.load(box(2, 0.4), 1)
    expect(ask).toHaveBeenCalledTimes(3)
  })

  it("is not asked again where it was refused, nor kept when it comes after another map was chosen", async () => {
    const refused = vi.fn(async () => { throw new Error("offline") })
    const ground = new MapSurroundings(serving(refused), () => undefined)
    await ground.load(box(0), 1)
    await ground.load(box(0), 1)
    expect(refused).toHaveBeenCalledTimes(1)
    expect(ground.imagery).toBeUndefined()

    const late = new MapSurroundings(serving(async bounds => ({ bounds })), () => undefined)
    const coming = late.load(box(0), 1)
    late.clear()
    await coming
    expect(late.imagery).toBeUndefined()
  })
})
