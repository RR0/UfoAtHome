import { Mesh, PlaneGeometry } from "three"
import { describe, expect, it, vi } from "vitest"
import { prepareRailwaysAhead } from "../../src/render3d/PrepareRailwaysAhead.js"
import { RailwaySystem } from "../../src/render3d/RailwaySystem.js"

const { start, dispose, post } = vi.hoisted(() => ({ start: vi.fn(), dispose: vi.fn(), post: vi.fn() }))
vi.mock("../../src/render3d/RailwayWorker.ts?worker&inline", () => ({
  default: class {
    constructor() { start() }
    terminate = dispose
    postMessage = post
  }
}))

const request = { lat: 49, lng: 2, reach: 500, spacing: 5, lines: [], roads: [] }

describe("speculative railway construction", () => {
  it("cancels the worker on a seek without transferring the page's original relief", async () => {
    const patch = new Mesh(new PlaneGeometry(10, 10, 2, 2))
    const source = patch.geometry
    const controller = new AbortController()
    const system = new RailwaySystem()
    const pending = prepareRailwaysAhead(system, patch, request, controller.signal)
    expect(post).toHaveBeenLastCalledWith(expect.objectContaining({ ground: expect.any(Object) }))
    controller.abort()
    expect(await pending).toBeUndefined()
    expect(dispose).toHaveBeenCalledOnce()
    expect(patch.geometry).toBe(source)
    expect(system.group.children).toHaveLength(0)
  })

  it("leaves a blocked worker's job to the main thread", async () => {
    start.mockImplementationOnce(() => { throw Error("worker unavailable") })
    const patch = new Mesh(new PlaneGeometry(10, 10, 2, 2))
    const system = new RailwaySystem()
    const source = patch.geometry
    expect(await prepareRailwaysAhead(system, patch, request, new AbortController().signal)).toBeUndefined()
    expect(patch.geometry).toBe(source)
    expect(system.count).toBe(0)
  })
})
