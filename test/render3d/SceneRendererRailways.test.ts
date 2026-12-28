import { Group, Mesh, PlaneGeometry, Scene } from "three"
import { afterEach, describe, expect, it, vi } from "vitest"
import * as preparation from "../../src/render3d/PrepareRailwaysAhead.js"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"
import { RailwaySystem } from "../../src/render3d/RailwaySystem.js"

function renderer() {
  const patch = new Mesh(new PlaneGeometry(80, 80, 4, 4).rotateX(-Math.PI / 2))
  return Object.assign(Object.create(SceneRenderer.prototype), {
    railwayDrapeToken: 0, railwayPreparing: false, contextReleased: false,
    terrainMesh: patch, terrainOrigin: { lat: 49, lng: 2 }, terrainProviders: { railways: { contemporary: false } },
    railwaySystem: { group: new Group(), dispose: vi.fn() }, scene: new Scene(),
    compileGroundChange: vi.fn(), render: vi.fn()
  })
}

describe("railway preparation during timeline seeks", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it("cancels a replacement worker when a newer seek clears the survey", async () => {
    const r = renderer()
    r.drawn = 1
    vi.stubGlobal("Worker", class {})
    let signal: AbortSignal | undefined
    const worker = vi.spyOn(preparation, "prepareRailwayParts").mockImplementation((_system, _patch, _request, stop) => {
      signal = stop
      return new Promise(resolve => stop.addEventListener("abort", () => resolve(undefined)))
    })
    const lay = vi.spyOn(RailwaySystem.prototype, "layInSteps")
    const pending = r.drapeRailways([{ level: 0 }], 49, 2, 80)
    await vi.waitFor(() => expect(worker).toHaveBeenCalledOnce())
    r.railwaySystem = undefined
    await r.drapeRailways([], 49, 2, 80)
    await pending
    expect(signal?.aborted).toBe(true)
    expect(lay).not.toHaveBeenCalled()
    expect(r.railwayPreparing).toBe(false)
    expect(r.render).not.toHaveBeenCalled()
  })

  it("keeps the existing track while working, and discards a build superseded by a seek", async () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length })
    let clock = 0
    vi.spyOn(performance, "now").mockImplementation(() => clock += 10)
    vi.spyOn(RailwaySystem.prototype, "layInSteps").mockImplementation(function* () { yield })
    const r = renderer(), original = r.railwaySystem
    const pending = r.drapeRailways([], 49, 2, 80)
    await vi.waitFor(() => expect(frames).toHaveLength(1))
    expect(r.railwaySystem).toBe(original)
    expect(original.dispose).not.toHaveBeenCalled()
    r.terrainMesh = new Mesh(new PlaneGeometry(80, 80, 4, 4))
    frames.shift()!(0)
    await pending
    expect(r.railwaySystem).toBe(original)
    expect(r.render).not.toHaveBeenCalled()
    expect(r.railwayPreparing).toBe(false)
  })

  it("keeps the previous track and relief if another seek arrives during shader linking", async () => {
    const r = renderer(), original = r.railwaySystem
    r.drawn = 1
    let finish!: () => void
    r.compileOffThread = vi.fn(() => new Promise<void>(resolve => { finish = resolve }))
    vi.spyOn(RailwaySystem.prototype, "layInSteps").mockImplementation(function* (this: RailwaySystem) {
      this.group.add(new Mesh())
    })
    const fit = vi.spyOn(RailwaySystem.prototype, "cutGroundInSteps")
    const pending = r.drapeRailways([], 49, 2, 80)
    await vi.waitFor(() => expect(r.compileOffThread).toHaveBeenCalledOnce())
    expect(r.railwaySystem).toBe(original)
    expect(fit).not.toHaveBeenCalled()
    r.terrainMesh = new Mesh()
    finish()
    await pending
    expect(fit).not.toHaveBeenCalled()
    expect(r.railwaySystem).toBe(original)
    expect(r.render).not.toHaveBeenCalled()
  })

  it("includes the rails in the held scene's compile instead of waiting for two shader links", async () => {
    const r = renderer()
    r.drawn = 1
    r.skyHoldUntilMs = performance.now() + 1000
    r.compileOffThread = vi.fn()
    vi.spyOn(RailwaySystem.prototype, "layInSteps").mockImplementation(function* (this: RailwaySystem) {
      this.group.add(new Mesh())
    })
    await r.drapeRailways([], 49, 2, 80)
    expect(r.compileOffThread).not.toHaveBeenCalled()
    expect(r.compileGroundChange).toHaveBeenCalledWith(r.railwaySystem.group)
    expect(r.railwaySystem.group.children).toHaveLength(1)
  })

  it("installs a completed replacement together, then disposes the old track", async () => {
    const r = renderer(), original = r.railwaySystem
    let clock = 0
    vi.spyOn(performance, "now").mockImplementation(() => clock += 10)
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      r.terrainMesh.position.set(12, 3, -7)
      queueMicrotask(() => callback(0))
      return 1
    })
    vi.spyOn(RailwaySystem.prototype, "layInSteps").mockImplementation(function* () { yield })
    await r.drapeRailways([], 49, 2, 80)
    expect(r.railwaySystem).toBeInstanceOf(RailwaySystem)
    expect(original.dispose).toHaveBeenCalledOnce()
    expect(r.scene.children).toContain(r.railwaySystem.group)
    expect(r.railwaySystem.group.position.toArray()).toEqual([12, 3, -7])
    expect(r.render).toHaveBeenCalledOnce()
    expect(r.railwayPreparing).toBe(false)
  })
  it("cancels an initial build when a newer survey has no railway", async () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length })
    let clock = 0
    vi.spyOn(performance, "now").mockImplementation(() => clock += 10)
    vi.spyOn(RailwaySystem.prototype, "layInSteps").mockImplementation(function* () { yield })
    const r = renderer()
    r.railwaySystem = undefined
    const pending = r.drapeRailways([{ level: 0 }], 49, 2, 80)
    await vi.waitFor(() => expect(frames).toHaveLength(1))
    await r.drapeRailways([], 49, 2, 80)
    frames.shift()!(0)
    await pending
    expect(r.railwaySystem).toBeUndefined()
    expect(r.render).not.toHaveBeenCalled()
    expect(r.railwayPreparing).toBe(false)
  })

  it("retains the complete survey for a later date, rather than only the tracks visible today", async () => {
    const lay = vi.spyOn(RailwaySystem.prototype, "layInSteps").mockImplementation(function* () { yield })
    const r = renderer()
    r.terrainProviders.railways.contemporary = true
    r.surveyDate = new Date("2000-01-01")
    const lines = [{ level: 0, since: "2010" }]
    await r.drapeRailways(lines, 49, 2, 80)
    expect(lay.mock.calls[0][0]).toEqual([])
    expect(r.railwayLines.lines).toBe(lines)
  })

})
