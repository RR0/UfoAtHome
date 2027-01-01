import type { GeoBounds } from "../render3d/terrain/GeoBounds.js"
import type { ImageryProvider, ImageryTexture } from "../render3d/terrain/ImageryProvider.js"
import { ObserverMapView } from "./ObserverMapView.js"

/**
 * The ground around a frozen photograph, asked live.
 *
 * A recording's own photograph covers the box it was taken of and nothing beyond (see SnapshotMapImagery). A reader inspecting the scene may
 * take the map further than that: what the photograph does not reach is today's, laid under it, so that the photograph kept is still the one
 * seen wherever there is one.
 */
export class MapSurroundings {
  /** How much ground is asked for beyond the view, per side, as a fraction of it: the next stretch is there when the map slides onto it. */
  private static readonly AHEAD = 0.5
  /** How far past the photograph kept a view may reach before it is worth a request: the edges of a fitted box are rounded. */
  private static readonly TOLERANCE = 0.01

  private held?: ImageryTexture
  /** What was last asked for, had or not: a refused request is not sent again until the map has moved on. */
  private asked?: GeoBounds
  private askedViewWidth = 0
  private loading = false
  private credit?: string

  /** @param loaded Told when there is something new to draw. */
  constructor(private readonly provider: () => ImageryProvider, private readonly loaded: () => void) {
  }

  get imagery(): ImageryTexture | undefined {
    return this.held
  }

  /** The licence line owed for it. */
  get attribution(): string | undefined {
    return this.credit
  }

  /** Whether `view` reaches past the ground of `kept`. */
  static missing(view: GeoBounds, kept: GeoBounds | undefined): boolean {
    return !kept || !MapSurroundings.covers(ObserverMapView.expand(kept, MapSurroundings.TOLERANCE), view)
  }

  clear(): void {
    this.held = undefined
    this.asked = undefined
    this.credit = undefined
    this.loading = false
  }

  /** Asks for the ground of `view` unless it is had already, as sharp as the map shows it. */
  async load(view: GeoBounds, aspect: number): Promise<void> {
    if (this.loading || !this.neededFor(view)) return
    const bounds = ObserverMapView.expand(view, MapSurroundings.AHEAD)
    const pixels = ObserverMapView.IMAGERY_PX * (1 + 2 * MapSurroundings.AHEAD)
    this.asked = bounds
    this.askedViewWidth = view.east - view.west
    this.loading = true
    try {
      const provider = this.provider()
      const imagery = await provider.getImageryTexture(bounds, { width: pixels * Math.max(1, aspect), height: pixels * Math.max(1, 1 / aspect) })
      // Cleared meanwhile: another recording, or another map.
      if (this.asked !== bounds) return
      this.held = imagery
      this.credit = provider.attribution
    } catch {
      // Offline or refused: the ground stays blank there, as it was, and the photograph kept still stands.
      if (this.asked !== bounds) return
    }
    this.loading = false
    this.loaded()
  }

  private neededFor(view: GeoBounds): boolean {
    if (!this.asked) return true
    return !MapSurroundings.covers(this.asked, view) || view.east - view.west <= this.askedViewWidth / 2
  }

  private static covers(ground: GeoBounds, view: GeoBounds): boolean {
    return view.west >= ground.west && view.east <= ground.east && view.south >= ground.south && view.north <= ground.north
  }
}
