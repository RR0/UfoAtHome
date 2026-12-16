import type { SceneElement } from "./SceneElement.js"

type Sample = SceneElement["playbackSample"] & { timeMs: number, intervalMs: number | null }

/** An opt-in listener on the existing player clock. Store no account, location or device identifiers. */
export class PlaybackDiagnostics {
  static readonly LIMIT = 3600
  private readonly samples: Sample[] = []
  private count = 0
  private last?: number
  private drawn: number

  constructor(private readonly scene: SceneElement) {
    this.drawn = scene.playbackSample.drawn
    scene.ufoElement.addEventListener("timeupdate", this.tick)
  }

  private readonly tick = () => {
    const player = this.scene.ufoElement
    const sample = this.scene.playbackSample
    if (player.playbackState !== "playing" || document.hidden) {
      this.last = undefined
      this.drawn = sample.drawn
      return
    }
    if (sample.drawn === this.drawn) return
    this.drawn = sample.drawn
    const now = performance.now()
    this.samples[this.count++ % PlaybackDiagnostics.LIMIT] = {
      ...sample, timeMs: player.currentTime, intervalMs: this.last === undefined ? null : now - this.last
    }
    this.last = now
  }

  stop(): void {
    this.scene.ufoElement.removeEventListener("timeupdate", this.tick)
  }

  report() {
    const start = this.count % PlaybackDiagnostics.LIMIT
    const frames = this.samples.slice(start).concat(this.samples.slice(0, start))
    const gaps = frames.flatMap(frame => frame.intervalMs === null ? [] : [frame.intervalMs]).sort((a, b) => a - b)
    return { version: __APP_VERSION__, truncated: this.count > frames.length, frames,
      p95Ms: gaps[Math.ceil(gaps.length * 0.95) - 1] ?? null, gapsOver50Ms: gaps.filter(ms => ms > 50).length }
  }

  download(): void {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([JSON.stringify(this.report())], { type: "application/json" }))
    link.download = "ufoathome-playback.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
}
