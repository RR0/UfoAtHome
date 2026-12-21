import type { Mesh } from "three"
import type { RoadSystem } from "../RoadSystem.js"
import type { RailwaySystem } from "../RailwaySystem.js"
import type { RoadWay } from "./RoadProvider.js"
import type { RailwayLine } from "./RailwayProvider.js"
import type { TerrainBuildResult } from "./TerrainMeshBuilder.js"
import type { SnapshotPatch } from "./snapshot/SnapshotPatches.js"

/** One detached replacement. No group in this slot belongs to the visible scene.
 * A seek can discard it between any two steps, including while the imagery is decoding. */
export class TerrainAhead {
  joined = false
  compiled = false
  roads?: { system: RoadSystem, ways: RoadWay[] }
  rails?: { system: RailwaySystem, lines: RailwayLine[] }
  private frame?: number
  private resume?: (active: boolean) => void
  private active = true
  readonly cancellation = new AbortController()

  constructor(readonly patch: SnapshotPatch, readonly base: Mesh, readonly ground: Promise<TerrainBuildResult>) {}

  matches(lat: number, lng: number, radiusM: number, base?: Mesh): boolean {
    return this.active && this.base === base && this.patch.lat === lat && this.patch.lng === lng && this.patch.radiusM === radiusM
  }

  /** Allow the player to submit another frame between the expensive steps. */
  nextFrame(): Promise<boolean> {
    if (!this.active) return Promise.resolve(false)
    return new Promise(resolve => {
      this.resume = resolve
      this.frame = requestAnimationFrame(() => {
        this.frame = undefined
        this.resume = undefined
        resolve(this.active)
      })
    })
  }

  /** A soft budget. A single street or track can take longer. */
  async run(steps: Generator<void>, budgetMs = 5): Promise<boolean> {
    let deadline = performance.now() + budgetMs
    for (const _ of steps) {
      if (performance.now() < deadline) continue
      if (!await this.nextFrame()) return false
      deadline = performance.now() + budgetMs
    }
    return this.active
  }

  /** Stop building. On a hit the renderer takes ownership of all completed parts. */
  stop(): void {
    this.active = false
    this.cancellation.abort()
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.resume?.(false)
    this.resume = undefined
    this.frame = undefined
  }

  discard(dispose: (mesh: Mesh) => void): void {
    this.stop()
    this.roads?.system.dispose()
    this.rails?.system.dispose()
    void this.ground.then(({ mesh }) => dispose(mesh), () => {})
  }
}
