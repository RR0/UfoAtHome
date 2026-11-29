import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WatchedFiles } from "../../src/component/WatchedFiles.js"

/** A file on a disk, as its handle gives it: written by `write`, which changes its time. */
class FakeHandle {
  private file: File

  constructor(readonly name: string, text: string, private time = 1) {
    this.file = new File([text], name, { lastModified: time })
  }

  write(text: string): void {
    this.file = new File([text], this.name, { lastModified: ++this.time })
  }

  async getFile(): Promise<File> {
    return this.file
  }
}

describe("WatchedFiles", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const watch = async (handles: FakeHandle[], changed: (files: File[]) => Promise<void>) => {
    const watched = new WatchedFiles(handles as unknown as FileSystemFileHandle[], changed)
    watched.start(await Promise.all(handles.map(handle => handle.getFile())))
    return watched
  }

  it("tells nothing while nothing is written, and the files read again once one is", async () => {
    const recording = new FakeHandle("a.json", "{}")
    // Told by their sizes: jsdom reads a File's text on a timer of its own, which a fake clock never runs.
    const told: number[][] = []
    const watched = await watch([new FakeHandle("case.json", "{}"), recording], async files => {
      told.push(files.map(file => file.size))
    })
    await vi.advanceTimersByTimeAsync(3 * WatchedFiles.PERIOD_MS)
    expect(told).toEqual([])
    recording.write(`{"id":"a"}`)
    await vi.advanceTimersByTimeAsync(WatchedFiles.PERIOD_MS)
    expect(told).toEqual([[2, 10]])
    await vi.advanceTimersByTimeAsync(3 * WatchedFiles.PERIOD_MS)
    expect(told).toHaveLength(1)
    watched.stop()
  })

  it("tries again a file it could not take (being written), until it can", async () => {
    const handle = new FakeHandle("case.json", "{}")
    let refuse = true
    let taken = 0
    const watched = await watch([handle], async () => {
      if (refuse) throw new Error("half written")
      taken++
    })
    handle.write(`{"half`)
    await vi.advanceTimersByTimeAsync(2 * WatchedFiles.PERIOD_MS)
    expect(taken).toBe(0)
    refuse = false
    await vi.advanceTimersByTimeAsync(WatchedFiles.PERIOD_MS)
    expect(taken).toBe(1)
    watched.stop()
  })

  it("reads nothing again once stopped", async () => {
    const handle = new FakeHandle("case.json", "{}")
    let told = 0
    const watched = await watch([handle], async () => void told++)
    watched.stop()
    handle.write(`{"id":"b"}`)
    await vi.advanceTimersByTimeAsync(3 * WatchedFiles.PERIOD_MS)
    expect(told).toBe(0)
  })
})
