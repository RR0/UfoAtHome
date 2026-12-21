import { afterEach, expect, it, vi } from "vitest"
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, Vector3 } from "three"
import { GrassTufts, registerGrass } from "../../../src/render3d/terrain/GrassTufts.js"
import { RoadSystem } from "../../../src/render3d/RoadSystem.js"

afterEach(() => vi.unstubAllGlobals())

it("keeps triangles touching the grass mask and updates bounds after geometry or index edits", () => {
  const starts: number[] = []
  const ctx = {
    drawImage() {}, setTransform() {}, beginPath() {}, closePath() {}, lineTo() {}, fill() {}, stroke() {},
    moveTo(x: number) { starts.push(x) },
    getImageData() { return { data: undefined } }
  }
  vi.stubGlobal("CanvasRenderingContext2D", class {})
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ctx }) })
  const patch = new Mesh(new BufferGeometry(), new MeshLambertMaterial())
  patch.material.userData.grassOrigin = { x: 0, y: 0 }
  registerGrass(patch, {
    source: {} as CanvasImageSource, width: 512, height: 512, bounds: { west: -1, east: 1, south: -1, north: 1 }
  }, 0, 0)
  const roads = new RoadSystem()
  const geometry = new BufferGeometry()
  const points = new Float32BufferAttribute([50, 0, 0, 51, 0, 0, 50, 0, 1, 26, 0, 0], 3)
  geometry.setAttribute("position", points)
  geometry.setIndex([...Array.from({ length: 64 }, () => [0, 1, 2]).flat(), 3, 1, 2])
  roads.group.add(new Mesh(geometry))
  const grass = new GrassTufts()
  const draw = (x: number) => {
    starts.length = 0
    grass.update(patch, new Vector3(x, 0, 0), 0, roads, undefined, undefined, undefined, () => () => 0)
    return [...starts]
  }
  expect(draw(0)).toEqual([26])
  expect(draw(-12)).toEqual([])
  points.setX(0, 0)
  points.needsUpdate = true
  expect(draw(0)).toEqual([...Array(64).fill(0), 26])
  for (let i = 0; i < 64; i++) geometry.index!.setX(3 * i, 1)
  geometry.index!.needsUpdate = true
  expect(draw(12)).toEqual([14])
})

vi.mock("../../../src/render3d/terrain/GrassMaskWorker.ts?worker&inline", () => ({
  default: class {
    constructor() { return new Worker("mask") }
  }
}))

async function movingGrass() {
  const direct = new Uint8ClampedArray([1])
  const ready = new Uint8ClampedArray([2])
  const ctx = {
    canvas: {}, drawImage() {}, setTransform() {}, beginPath() {}, closePath() {}, lineTo() {}, fill() {}, stroke() {}, moveTo() {},
    getImageData: vi.fn(() => ({ data: direct }))
  }
  const worker = {
    terminate: vi.fn(), postMessage: vi.fn(),
    onmessage: (_e: { data: { id: number, pixels: Uint8ClampedArray } }) => {},
    onmessageerror: () => {}
  }
  const bitmap = { close: vi.fn() }
  vi.stubGlobal("Worker", class { constructor() { return worker } })
  vi.stubGlobal("OffscreenCanvas", class {})
  vi.stubGlobal("createImageBitmap", async () => bitmap)
  vi.stubGlobal("CanvasRenderingContext2D", class {})
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ctx }) })
  const patch = new Mesh(new BufferGeometry(), new MeshLambertMaterial())
  patch.material.userData.grassOrigin = { x: 0, y: 0 }
  registerGrass(patch, {
    source: {} as CanvasImageSource, width: 512, height: 512, bounds: { west: -1, east: 1, south: -1, north: 1 }
  }, 0, 0)
  const roads = new RoadSystem()
  const points = new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1], 3)
  roads.group.add(new Mesh(new BufferGeometry().setAttribute("position", points)))
  const grass = new GrassTufts()
  const lay = vi.spyOn(grass as unknown as { lay(pixels: Uint8ClampedArray): number }, "lay").mockReturnValue(0)
  const draw = (x: number, playing = true) => {
    grass.update(patch, new Vector3(x, 0, 0), 0, roads, undefined, undefined, undefined, () => () => 0, [], playing)
    return lay.mock.calls.at(-1)?.[0]
  }
  for (const x of [0, 2.5, 5, 7.5, 8.25]) draw(x)
  await Promise.resolve()
  expect(worker.postMessage).toHaveBeenCalledWith({ id: 1, bitmap }, [bitmap])
  const deliver = (id = 1) => worker.onmessage({ data: { id, pixels: ready } })
  return { grass, worker, draw, deliver, points, direct, ready, reads: ctx.getImageData }
}

it("uses the finished mask only on reaching its exact rounded centre", async () => {
  const { grass, worker, draw, deliver, ready, reads } = await movingGrass()
  deliver()
  expect(draw(10.3)).toBe(ready)
  expect(reads).toHaveBeenCalledTimes(1)
  grass.dispose()
  expect(worker.terminate).toHaveBeenCalledOnce()
})

it.each(["turn", "edit", "pause", "late", "stale", "failure"])("reads the current mask immediately on %s", async reason => {
  const { grass, worker, draw, deliver, points, direct, reads } = await movingGrass()
  if (reason !== "late") deliver(reason === "stale" ? 0 : 1)
  if (reason === "edit") points.needsUpdate = true
  if (reason === "failure") worker.onmessageerror()
  expect(draw(reason === "turn" ? -10 : 10, reason !== "pause")).toBe(direct)
  expect(reads).toHaveBeenCalledTimes(2)
  if (reason === "late") deliver()
  expect(draw(12.5)).toBe(direct)
  grass.dispose()
  expect(worker.terminate).toHaveBeenCalledOnce()
})
