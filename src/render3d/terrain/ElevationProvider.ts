import type { GeoBounds } from "./GeoBounds.js"

/** A regular width x height grid of elevations (meters) covering `bounds`, row-major, north to south. */
export interface ElevationGrid {
  heights: Float32Array
  width: number
  height: number
  bounds: GeoBounds
}

/**
 * Source of real-world ground elevation. Deliberately the only thing TerrainMeshBuilder knows
 * about elevation data — concrete implementations (see providers/) own everything about how they
 * fetch/decode it (tile scheme, file format, auth), so swapping to a different provider later
 * (including a paid/keyed one) never touches mesh-building or SceneRenderer code.
 */
export interface ElevationProvider {
  /**
   * `resolution` is what the mesh asks for, as the least it will take: a source with a finer ground may answer with a finer grid (see
   * TerrainMeshBuilder), so the grid's own width and height are what count, never the ones asked.
   */
  getElevationGrid(bounds: GeoBounds, resolution: { width: number; height: number }, hints?: ElevationHints): Promise<ElevationGrid>
  /**
   * The ground of a small square (a hundred metres or so) at exactly `resolution`, where the source knows it to the metre or two: undefined where it does
   * not, rather than its coarser heights interpolated. A source with no such ground anywhere leaves this out. See NearRelief.
   */
  getNearGrid?(bounds: GeoBounds, resolution: { width: number; height: number }, hints?: ElevationHints): Promise<ElevationGrid | undefined>
}

/** What the scene can tell a source about who is going to stand on the ground it answers with. A source may ignore all of it. */
export interface ElevationHints {
  /**
   * The way the observer goes, as the recording's track gives it: a bridge is the ground of whoever drives ON it, and not of whoever drives
   * UNDER it, which no height field can say by itself. Where the track follows a road that is carried over the ground, the deck is the ground there.
   */
  route?: readonly { lat: number, lng: number }[]
  /** For an observer on the ground who had the woods of the land cover round them (left out for one who flies, or of another age, see SurveyEra): where they go, and the lamps the recording states, which no tree of ours stands before (see WoodEdges). */
  sight?: { route?: readonly { lat: number, lng: number }[], lamps: readonly { lat: number, lng: number }[] }
}

/** The ground's height above sea level at one point, read off whichever provider is live — what
 * makes "altitude" a real number in an editor rather than a height above an unstated datum: a
 * observer in the Alps is not at 0 m, and the field has to say so before they wonder why. Kept as a
 * helper over the grid API rather than a second interface method so a provider only ever has one
 * thing to implement (see ElevationProvider's own doc comment). */
export class GroundElevation {
  /** A patch small enough to be one hillside, large enough that the two samples aren't the same
   * pixel of the source tile. */
  private static readonly SPAN_DEG = 0.002

  constructor(private readonly provider: ElevationProvider) {
  }

  /**
   * The height at the middle of a grid whose corners are those of the patch asked for, which is the point itself: blended from the
   * four samples around it when the grid has no sample there (a source may answer with a finer grid than asked, see ElevationProvider).
   * Not a corner: a corner is 0.002° off, two hundred metres, which on a summit is a slope a hundred metres lower.
   */
  static centreOf(heights: ArrayLike<number>, width: number, height: number): number {
    const x = (width - 1) / 2
    const y = (height - 1) / 2
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.ceil(x), y1 = Math.ceil(y)
    const at = (column: number, row: number) => heights[row * width + column]
    const fx = x - x0, fy = y - y0
    const top = at(x0, y0) * (1 - fx) + at(x1, y0) * fx
    const bottom = at(x0, y1) * (1 - fx) + at(x1, y1) * fx
    return top * (1 - fy) + bottom * fy
  }

  async at(lat: number, lng: number): Promise<number | undefined> {
    const span = GroundElevation.SPAN_DEG
    try {
      const grid = await this.provider.getElevationGrid(
        { south: lat - span, north: lat + span, west: lng - span, east: lng + span },
        // 3x3, so that a grid answered at the size asked for has a sample on the point itself.
        { width: 3, height: 3 }
      )
      const height = GroundElevation.centreOf(grid.heights, grid.width, grid.height)
      return Number.isFinite(height) ? height : undefined
    } catch {
      // Offline, a CORS failure, a tile that doesn't exist: the editor simply doesn't learn the
      // ground's height, exactly as it didn't before. Never an error the observer has to dismiss.
      return undefined
    }
  }
}
