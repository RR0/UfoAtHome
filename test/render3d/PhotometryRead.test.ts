import { FloatType, WebGLRenderTarget, type WebGLRenderer } from "three"
import { afterEach, expect, it, vi } from "vitest"
import { readPhotometry } from "../../src/render3d/PhotometryRead.js"
import { AtmosphereTables } from "../../src/render3d/AtmosphereTables.js"

afterEach(() => vi.useRealTimers())

function setup() {
  vi.useFakeTimers()
  const buffer = {}, fence = {}
  const previous = new WebGLRenderTarget()
  const targets = Array.from({ length: 3 }, () => new WebGLRenderTarget(2, 1, { type: FloatType }))
  const gl = {
    PIXEL_PACK_BUFFER: 1, STREAM_READ: 2, RGBA: 3, FLOAT: 4, SYNC_GPU_COMMANDS_COMPLETE: 5,
    TIMEOUT_EXPIRED: 6, WAIT_FAILED: 7, CONDITION_SATISFIED: 8,
    COLOR_ATTACHMENT0: 9, readBuffer: vi.fn(),
    createBuffer: () => buffer, deleteBuffer: vi.fn(), bindBuffer: vi.fn(), bufferData: vi.fn(),
    readPixels: vi.fn(), flush: vi.fn(), fenceSync: vi.fn(() => fence), deleteSync: vi.fn(),
    clientWaitSync: vi.fn().mockReturnValue(8), isContextLost: () => false,
    getBufferSubData: vi.fn((_pack, _offset, into: Float32Array) => {
      for (let i = 0; i < into.length; i++) into[i] = i - 0.125
    })
  }
  const renderer = {
    getContext: () => gl, getRenderTarget: () => previous, setRenderTarget: vi.fn(),
    getActiveCubeFace: () => 3, getActiveMipmapLevel: () => 1
  } as unknown as WebGLRenderer
  return { renderer, gl, targets, previous, buffer, fence }
}

it("queues every RGBA32F view before yielding and copies once after a non-blocking fence", async () => {
  const { renderer, gl, targets, previous, buffer, fence } = setup()
  gl.clientWaitSync.mockReturnValueOnce(gl.TIMEOUT_EXPIRED)
  const pending = readPhotometry(renderer, targets)
  expect(gl.bufferData).toHaveBeenCalledWith(gl.PIXEL_PACK_BUFFER, 96, gl.STREAM_READ)
  expect(gl.readPixels.mock.calls).toEqual([0, 32, 64].map(offset => [0, 0, 2, 1, gl.RGBA, gl.FLOAT, offset]))
  expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(previous, 3, 1)
  expect(gl.bindBuffer).toHaveBeenLastCalledWith(gl.PIXEL_PACK_BUFFER, null)
  await vi.advanceTimersToNextTimerAsync()
  expect(gl.clientWaitSync).toHaveBeenCalledWith(fence, 0, 0)
  expect(gl.getBufferSubData).not.toHaveBeenCalled()
  await vi.runAllTimersAsync()
  const views = await pending
  expect(views.map(view => [view.length, view[0], view[7]])).toEqual([[8, -.125, 6.875], [8, 7.875, 14.875], [8, 15.875, 22.875]])
  expect(gl.getBufferSubData).toHaveBeenCalledOnce()
  expect(gl.bindBuffer).toHaveBeenLastCalledWith(gl.PIXEL_PACK_BUFFER, null)
  expect(gl.deleteSync).toHaveBeenCalledWith(fence)
  expect(gl.deleteBuffer).toHaveBeenCalledWith(buffer)
})

it("discards failed reads without publishing zeros or leaking a buffer", async () => {
  const { renderer, gl, targets, buffer, fence } = setup()
  gl.clientWaitSync.mockReturnValue(gl.WAIT_FAILED)
  const failure = expect(readPhotometry(renderer, targets)).rejects.toThrow("Photometry read failed")
  await vi.runAllTimersAsync()
  await failure
  expect(gl.getBufferSubData).not.toHaveBeenCalled()
  expect(gl.deleteSync).toHaveBeenCalledWith(fence)
  expect(gl.deleteBuffer).toHaveBeenCalledWith(buffer)
})

it("recovers first light after a pack allocation failure only on a live context", async () => {
  const { renderer, gl, targets } = setup()
  const readSkyViewNow = vi.fn(() => new Float32Array([1]))
  const tables = Object.assign(Object.create(AtmosphereTables.prototype), {
    renderer, sunView: targets[0], moonView: targets[1], flareView: targets[2], readSkyViewNow
  }) as AtmosphereTables
  Object.assign(gl, { createBuffer: () => null })
  await expect(tables.readSkyViews(true, true)).resolves.toHaveLength(3)
  expect(readSkyViewNow.mock.calls).toEqual([["sun"], ["moon"], ["flare"]])
  readSkyViewNow.mockClear()
  await expect(tables.readSkyViews(false)).rejects.toThrow("No photometry buffer")
  gl.isContextLost = () => true
  await expect(tables.readSkyViews(false, true)).rejects.toThrow("No photometry buffer")
  expect(readSkyViewNow).not.toHaveBeenCalled()
})

it("rejects incompatible targets and restores state when dispatch fails", async () => {
  const { renderer, gl, targets, previous, buffer } = setup()
  await expect(readPhotometry(renderer, [previous])).rejects.toThrow("RGBA32F")
  expect(gl.readPixels).not.toHaveBeenCalled()
  gl.readPixels.mockImplementationOnce(() => { throw Error("dispatch failed") })
  await expect(readPhotometry(renderer, targets)).rejects.toThrow("dispatch failed")
  expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(previous, 3, 1)
  expect(gl.bindBuffer).toHaveBeenLastCalledWith(gl.PIXEL_PACK_BUFFER, null)
  expect(gl.deleteBuffer).toHaveBeenCalledWith(buffer)
})


it("optional sky components read only their unchanged primary total without extra pixels or buffers", async () => {
  const {renderer,gl}=setup()
  const target=new WebGLRenderTarget(2,1,{count:5,type:FloatType})
  const pending=readPhotometry(renderer,[target])
  expect(gl.readBuffer).toHaveBeenCalledExactlyOnceWith(gl.COLOR_ATTACHMENT0)
  expect(gl.readPixels).toHaveBeenCalledExactlyOnceWith(0,0,2,1,gl.RGBA,gl.FLOAT,0)
  await vi.runAllTimersAsync()
  expect((await pending)[0]).toHaveLength(8)
  target.dispose()
})
