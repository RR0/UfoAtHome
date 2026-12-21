import { Mesh } from "three"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TerrainAhead } from "../../../src/render3d/terrain/TerrainAhead.js"
import type { TerrainBuildResult } from "../../../src/render3d/terrain/TerrainMeshBuilder.js"

const patch = { lat: 49, lng: 2, radiusM: 900 }
const ground = () => ({ mesh: new Mesh(), attribution: "" })

describe("TerrainAhead", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("only hands off the exact square joined to the current mesh", () => {
    const base = new Mesh()
    const ahead = new TerrainAhead(patch, base, Promise.resolve(ground()))
    expect(ahead.matches(49, 2, 900, base)).toBe(true)
    expect(ahead.matches(49, 2, 900, new Mesh())).toBe(false)
    expect(ahead.matches(49, 2.001, 900, base)).toBe(false)
    expect(ahead.matches(49, 2, 1800, base)).toBe(false)
    ahead.stop()
    expect(ahead.matches(49, 2, 900, base)).toBe(false)
  })

  it("interrupts pending steps when the player reaches the boundary early", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 0)
    const cancel = vi.fn()
    vi.stubGlobal("cancelAnimationFrame", cancel)
    const ahead = new TerrainAhead(patch, new Mesh(), Promise.resolve(ground()))
    const waiting = ahead.nextFrame()
    ahead.stop()
    expect(cancel).toHaveBeenCalledWith(0)
    expect(await waiting).toBe(false)
    expect(await ahead.nextFrame()).toBe(false)
  })

  it("releases a discarded square even if decoding finishes after a seek", async () => {
    let finish!: (value: TerrainBuildResult) => void
    const pending = new Promise<TerrainBuildResult>(resolve => { finish = resolve })
    const ahead = new TerrainAhead(patch, new Mesh(), pending)
    const dispose = vi.fn()
    ahead.discard(dispose)
    expect(ahead.cancellation.signal.aborted).toBe(true)
    expect(dispose).not.toHaveBeenCalled()
    const result = ground()
    finish(result)
    await pending
    expect(dispose).toHaveBeenCalledExactlyOnceWith(result.mesh)
  })
})
