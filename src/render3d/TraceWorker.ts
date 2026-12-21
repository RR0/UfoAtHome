import { HaloSky } from "../engine/atmosphere/HaloSky.js"
import { HaloTexels } from "./HaloTexels.js"

/** What the page asks of a worker: a display to work out, or the end of one it no longer wants. */
export type TraceRequest =
  | { type: "halo"; id: number; altitudeDeg: number; alignment: number; rare: number; rays: number }
  | { type: "cancel"; id: number }

/** A finished job, as the texels the shader reads (the buffers are handed over, not copied). */
export type TraceResult = { id: number; texels: Uint16Array }

/** The part of a worker's global scope this uses (the page's own lib has no worker scope). */
export interface TraceWorkerScope {
  onmessage: ((event: MessageEvent<TraceRequest>) => void) | null
  postMessage(message: TraceResult, transfer: Transferable[]): void
}

type Job = Exclude<TraceRequest, { type: "cancel" }>

/**
 * Works out, away from the page's thread, what a sky is made of that depends on no scene.
 *
 * An ice-halo display, arithmetic on typed arrays: nine hundred thousand rays through a crystal is
 * half a second of one core, and a page of cases has several scenes that each want one. The page
 * receives textures and copies them. (The Milky Way and zodiacal light maps, walked here too until
 * 2026-11-29, now come made with the site: see GlowMapFile.)
 *
 * Done in batches with a yield between them, only so that a "cancel" can be heard: a
 * reader who seeks elsewhere has no use for the display being traced, and finishing it would keep
 * the next one waiting.
 */
export class TraceWorker {

  /** Rays between two looks at the queue. Large enough that the yield is lost in the noise. */
  private static readonly RAYS_PER_BATCH = 60_000

  private readonly sky = new HaloSky()
  private readonly cancelled = new Set<number>()
  private readonly queue: Job[] = []
  private working = false

  constructor(private readonly scope: TraceWorkerScope) {
    scope.onmessage = event => this.receive(event.data)
  }

  private receive(request: TraceRequest): void {
    if (request.type === "cancel") {
      this.cancelled.add(request.id)
      return
    }
    this.queue.push(request)
    if (!this.working) void this.work()
  }

  private async work(): Promise<void> {
    this.working = true
    try {
      for (let job = this.queue.shift(); job; job = this.queue.shift()) {
        await this.traceHalo(job)
      }
    } finally {
      this.working = false
    }
  }

  // Keep a task boundary for cancellation, without the minimum delay
  // browsers impose on chains of nested timers. Only one batch can be
  // waiting at a time because work() drains the queue serially.
  private readonly turns = typeof MessageChannel === "undefined" ? undefined : new MessageChannel()

  private yield(): Promise<void> {
    const channel = this.turns
    if (!channel) return new Promise(resolve => setTimeout(resolve))
    return new Promise(resolve => {
      channel.port1.onmessage = () => {
        channel.port1.onmessage = null
        resolve()
      }
      channel.port2.postMessage(null)
    })
  }

  private async traceHalo(job: { id: number; altitudeDeg: number; alignment: number; rare: number; rays: number }): Promise<void> {
    this.sky.begin(job.altitudeDeg, job.alignment, undefined, HaloSky.populationsFor(job.rare))
    while (this.sky.tracedRays < job.rays && !this.cancelled.has(job.id)) {
      this.sky.trace(Math.min(TraceWorker.RAYS_PER_BATCH, job.rays - this.sky.tracedRays))
      await this.yield()
    }
    if (this.cancelled.delete(job.id)) return
    const map = this.sky.harvest()
    const texels = new Uint16Array(HaloSky.AZIMUTH_BINS * HaloSky.ALTITUDE_BINS * 4)
    HaloTexels.fromRadiance(map.data, texels)
    const result: TraceResult = { id: job.id, texels }
    this.scope.postMessage(result, [texels.buffer])
  }
}

// Only when this file is what runs in a worker: the page imports its types, and must not start one.
if ("WorkerGlobalScope" in globalThis) {
  new TraceWorker(globalThis as unknown as TraceWorkerScope)
}
