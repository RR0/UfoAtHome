/** When a file was last written, as the disk says it: its time and its size, either changing when something writes it. */
type Stamp = { readonly lastModified: number, readonly size: number }

/**
 * Files of the reader's own, watched on their disk through the handles the browser gave for them (Chromium's File System Access): `changed`
 * is told, with the files read again, each time something else (an editor, an AI writing them) wrote one of them since they were read.
 *
 * Looked at every PERIOD_MS while the page is on show, and at once when it comes back: a handle tells nothing of itself, and a file's time and
 * size are all it takes to see that it was written. Read whole again only then. A file written half (being written as it is read) holds no
 * JSON yet: `changed` throws for it, and the next look tries again, the stamps it gave not taken.
 */
export class WatchedFiles {

  static readonly PERIOD_MS = 1000

  private stamps: Stamp[] = []
  private timer?: ReturnType<typeof setTimeout>
  private looking = false
  private stopped = false

  /**
   * @param handles The files to watch, as they were picked.
   * @param changed What is done with them read again: throws when it could not take them, for the next look to try again.
   */
  constructor(private readonly handles: readonly FileSystemFileHandle[], private readonly changed: (files: File[]) => Promise<void>) {
  }

  /** Starts watching, from what the files are now: `files`, as they were just read from the handles. */
  start(files: readonly File[]): void {
    this.stamps = files.map(WatchedFiles.stamp)
    document.addEventListener("visibilitychange", this.onVisibility)
    this.schedule()
  }

  /** Stops watching: nothing is read again. */
  stop(): void {
    this.stopped = true
    clearTimeout(this.timer)
    document.removeEventListener("visibilitychange", this.onVisibility)
  }

  /** Looks at the files once: reads them again and tells `changed` when one was written since. */
  async look(): Promise<void> {
    if (this.looking || this.stopped) return
    this.looking = true
    try {
      const files = await Promise.all(this.handles.map(handle => handle.getFile()))
      const stamps = files.map(WatchedFiles.stamp)
      if (stamps.some((stamp, i) => !WatchedFiles.same(stamp, this.stamps[i]))) {
        await this.changed(files)
        this.stamps = stamps
      }
    } catch {
      // Gone, not to be read any more, or half written: looked at again next time.
    } finally {
      this.looking = false
    }
  }

  private schedule(): void {
    clearTimeout(this.timer)
    if (this.stopped || document.hidden) return
    this.timer = setTimeout(() => void this.look().then(() => this.schedule()), WatchedFiles.PERIOD_MS)
  }

  private readonly onVisibility = (): void => {
    if (document.hidden) clearTimeout(this.timer)
    else void this.look().then(() => this.schedule())
  }

  private static stamp(file: File): Stamp {
    return { lastModified: file.lastModified, size: file.size }
  }

  private static same(a: Stamp, b: Stamp | undefined): boolean {
    return b !== undefined && a.lastModified === b.lastModified && a.size === b.size
  }
}
