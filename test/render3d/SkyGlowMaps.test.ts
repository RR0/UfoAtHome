import { afterEach, describe, expect, it, vi } from "vitest"
import { SkyGlowMaps } from "../../src/render3d/SkyGlowEffect.js"
import { MilkyWay } from "../../src/engine/astronomy/MilkyWay.js"
import { ZodiacalLight } from "../../src/engine/astronomy/ZodiacalLight.js"
import { GlowMapFile } from "../../src/engine/astronomy/GlowMapFile.js"

/** The two maps are the same for every scene, so one of each serves a whole page: fetched as the site ships them, and walked on the
 * page's own thread only when they cannot be. */
describe("SkyGlowMaps", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  /** The maps as fetched: uneven, so that their brightest texel is not their floor. */
  const shipped = () => {
    const galaxy = new Float32Array(MilkyWay.LONGITUDE_STEPS * MilkyWay.LATITUDE_STEPS).fill(0.3)
    galaxy[7] = 2
    const dust = new Float32Array(ZodiacalLight.LONGITUDE_STEPS * ZodiacalLight.LATITUDE_STEPS).fill(0.3)
    dust[7] = 2
    return vi.spyOn(GlowMapFile, "load").mockResolvedValue({ galaxy: MilkyWay.fromMap(galaxy), dust: ZodiacalLight.fromMap(dust) })
  }
  const fresh = () => new (SkyGlowMaps as unknown as new () => SkyGlowMaps)()
  const settled = () => new Promise(resolve => setTimeout(resolve, 0))

  it("fetches nothing until a sky asks for the maps", () => {
    const load = shipped()
    fresh()
    expect(load).not.toHaveBeenCalled()
  })

  it("fetches them once for every scene that asks, and tells them all when they are there", async () => {
    const load = shipped()
    const maps = fresh()
    const ready = [vi.fn(), vi.fn()]
    ready.forEach(listener => maps.request(listener))
    expect(load).toHaveBeenCalledTimes(1)
    expect(maps.done).toBe(false)
    await settled()
    expect(maps.done).toBe(true)
    expect(maps.milkyWayTexels[7 * 4]).toBeGreaterThan(0)
    expect(maps.zodiacalTexels[7 * 4]).toBeGreaterThan(0)
    ready.forEach(listener => expect(listener).toHaveBeenCalledTimes(1))
    const late = vi.fn()
    maps.request(late)
    expect(late).toHaveBeenCalledTimes(1)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("walks them on the page's own thread when they cannot be fetched, and calls the walk off when nobody is left waiting", async () => {
    vi.spyOn(GlowMapFile, "load").mockResolvedValue(undefined)
    const frames: FrameRequestCallback[] = []
    const cancelled: number[] = []
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame))
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => cancelled.push(handle))
    const maps = fresh()
    const listener = vi.fn()
    maps.request(listener)
    await settled()
    expect(frames).toHaveLength(1)
    maps.cancel(listener)
    expect(cancelled).toHaveLength(1)
  })
})
