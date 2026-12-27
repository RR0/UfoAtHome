/**
 * A light-meter read can wait for every picture submitted since its GPU fence. A six-face
 * reflection update can leave two fences outstanding even at display rate.
 * Allow one more picture in flight, then skip ticks without blocking the main thread.
 * Only for live playback. Stills, captures and exports draw on demand.
 */
export class PlaybackQueue {
  private readonly pending: WebGLSync[] = []
  private lastSubmission = -Infinity

  constructor(private readonly gl: WebGL2RenderingContext) {}

  full(frameTime?: number): boolean {
    const gl = this.gl
    while (this.pending.length) {
      const oldest = this.pending[0]
      if (gl.clientWaitSync(oldest, 0, 0) === gl.TIMEOUT_EXPIRED) break
      gl.deleteSync(oldest)
      this.pending.shift()
    }
    // On a high-refresh screen a short tick can arrive while the GPU
    // is still working on the preceding view. Leave room for reflections
    // on 120 Hz ticks (~8.3 ms), while accepting 90 Hz ticks (~11.1 ms).
    // A card already caught up can still draw at the full display rate.
    const elapsed = frameTime === undefined ? Infinity : frameTime - this.lastSubmission
    return this.pending.length >= 3 || (this.pending.length > 0 && elapsed >= 0 && elapsed < 9.5)
  }

  submitted(frameTime?: number): void {
    const sync = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (sync) {
      this.pending.push(sync)
      this.lastSubmission = frameTime ?? -Infinity
      // Submit the tail of the frame as well as the earlier light probe.
      this.gl.flush()
    }
  }

  clear(): void {
    for (const sync of this.pending) this.gl.deleteSync(sync)
    this.pending.length = 0
    this.lastSubmission = -Infinity
  }
}
