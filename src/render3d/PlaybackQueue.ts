/**
 * A light-meter read can wait for every picture submitted since its GPU fence. Keep the
 * GPU working on one picture with one more ready, without waiting on the main thread.
 * Only for live playback. Stills, captures and exports draw on demand.
 */
export class PlaybackQueue {
  private readonly pending: WebGLSync[] = []

  constructor(private readonly gl: WebGL2RenderingContext) {}

  full(): boolean {
    const gl = this.gl
    while (this.pending.length) {
      const oldest = this.pending[0]
      if (gl.clientWaitSync(oldest, 0, 0) === gl.TIMEOUT_EXPIRED) break
      gl.deleteSync(oldest)
      this.pending.shift()
    }
    return this.pending.length >= 2
  }

  submitted(): void {
    const sync = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (sync) this.pending.push(sync)
  }

  clear(): void {
    for (const sync of this.pending) this.gl.deleteSync(sync)
    this.pending.length = 0
  }
}
