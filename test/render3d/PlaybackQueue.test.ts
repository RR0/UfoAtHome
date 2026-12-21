import { expect, it, vi } from "vitest"
import { PlaybackQueue } from "../../src/render3d/PlaybackQueue.js"

it("limits outstanding pictures without waiting and releases their fences", () => {
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2,
    fenceSync: vi.fn().mockReturnValueOnce(10).mockReturnValueOnce(11).mockReturnValueOnce(12),
    clientWaitSync: vi.fn().mockReturnValue(2),
    deleteSync: vi.fn(), flush: vi.fn()
  }
  const queue = new PlaybackQueue(gl as unknown as WebGL2RenderingContext)
  expect(queue.full()).toBe(false)
  queue.submitted()
  expect(queue.full()).toBe(false)
  queue.submitted()
  expect(queue.full()).toBe(false)
  queue.submitted()
  expect(gl.flush).toHaveBeenCalledTimes(3)
  expect(queue.full()).toBe(true)
  expect(gl.clientWaitSync).toHaveBeenLastCalledWith(10, 0, 0)
  gl.clientWaitSync.mockReturnValueOnce(3)
  expect(queue.full()).toBe(false)
  expect(gl.deleteSync).toHaveBeenCalledWith(10)
  queue.clear()
  expect(gl.deleteSync).toHaveBeenCalledWith(11)
  expect(gl.deleteSync).toHaveBeenCalledWith(12)
  expect(queue.full()).toBe(false)
  queue.submitted()
  expect(queue.full()).toBe(false)
})
