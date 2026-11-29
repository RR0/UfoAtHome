import type { ElevationGrid, ElevationProvider } from "../../render3d/terrain/ElevationProvider.js"

/** One rise of the skyline along an azimuth: the relief at `distanceM` stands `altitudeDeg` high, higher than everything nearer. */
export interface HorizonRise {
  distanceM: number
  altitudeDeg: number
}

/**
 * The skyline the relief draws around a place: along each degree of azimuth, how high the ground stands as seen from an eye on it, and how
 * far. What a scenario played at a candidate place needs of the ground there (see ScenarioSweep): a body of the sky below it is hidden, and
 * so is a body farther than the ridge that stands over it.
 *
 * The ground is read once, as a grid `radiusM` around the place; along each azimuth it is walked outwards, each sample lowered by the Earth's
 * curve as refraction leaves it (a radius of RADIUS_M / (1 - REFRACTION)), and only the samples that rise above everything nearer are kept:
 * the skyline is the last of them, and a body at some distance is hidden by those nearer than it.
 */
export class ReliefHorizon {

  static readonly EARTH_RADIUS_M = 6_371_000
  /** The coefficient of terrestrial refraction, by day and by night alike: the ray curves with a seventh of the Earth's curve. */
  static readonly REFRACTION = 0.13
  /** How far the relief is read: past it, a ridge of 2000 m stands less than a degree high. */
  static readonly RADIUS_M = 60_000
  /** The eye, above the ground the place stands on. */
  static readonly EYE_M = 1.7
  /** How many postings a side the grid is asked for: some 470 m apart over 120 km. */
  static readonly GRID = 257
  /** A body this near the ground it is said to stand on (a light on a summit) is not hidden by that ground: the grid is coarser than that. */
  static readonly NEAR_RIDGE = { metres: 500, share: 0.03 }
  /** How much higher the relief must stand than a body to hide it: the grid smooths a ridge by about this much. */
  static readonly MARGIN_DEG = 0.1

  /** The rises along each degree of azimuth, from 0 (north) to 359, nearest first. */
  private constructor(readonly groundM: number, private readonly rises: readonly HorizonRise[][]) {
  }

  /** The skyline around `lat`, `lng`, the relief read from `provider`. */
  static async around(provider: ElevationProvider, lat: number, lng: number, radiusM = ReliefHorizon.RADIUS_M): Promise<ReliefHorizon> {
    const dLat = radiusM / ReliefHorizon.metresPerDegreeLat()
    const dLng = radiusM / ReliefHorizon.metresPerDegreeLng(lat)
    const grid = await provider.getElevationGrid({ south: lat - dLat, north: lat + dLat, west: lng - dLng, east: lng + dLng },
      { width: ReliefHorizon.GRID, height: ReliefHorizon.GRID })
    return ReliefHorizon.of(grid, lat, lng, radiusM)
  }

  /** The skyline around `lat`, `lng`, read off `grid`. */
  static of(grid: ElevationGrid, lat: number, lng: number, radiusM = ReliefHorizon.RADIUS_M): ReliefHorizon {
    const height = (northM: number, eastM: number) => ReliefHorizon.sample(grid, lat + northM / ReliefHorizon.metresPerDegreeLat(),
      lng + eastM / ReliefHorizon.metresPerDegreeLng(lat))
    const groundM = height(0, 0)
    const eye = groundM + ReliefHorizon.EYE_M
    const postingM = Math.min(
      (grid.bounds.north - grid.bounds.south) * ReliefHorizon.metresPerDegreeLat() / Math.max(1, grid.height - 1),
      (grid.bounds.east - grid.bounds.west) * ReliefHorizon.metresPerDegreeLng(lat) / Math.max(1, grid.width - 1))
    const stepM = Math.max(30, postingM / 2)
    const curve = 2 * ReliefHorizon.EARTH_RADIUS_M / (1 - ReliefHorizon.REFRACTION)
    const rises: HorizonRise[][] = []
    for (let azimuth = 0; azimuth < 360; azimuth++) {
      const a = azimuth * Math.PI / 180
      const east = Math.sin(a), north = Math.cos(a)
      const along: HorizonRise[] = []
      let highest = -90
      for (let d = stepM; d <= radiusM; d += stepM) {
        const rise = height(north * d, east * d) - eye - d * d / curve
        const altitudeDeg = Math.atan2(rise, d) * 180 / Math.PI
        if (altitudeDeg > highest) {
          highest = altitudeDeg
          along.push({ distanceM: d, altitudeDeg })
        }
      }
      rises.push(along)
    }
    return new ReliefHorizon(groundM, rises)
  }

  /** How high the skyline stands at `azimuthDeg`, whatever its distance: the highest of the two degrees around it. */
  altitudeAt(azimuthDeg: number): number {
    return Math.max(...this.around(azimuthDeg).map(along => along.length > 0 ? along[along.length - 1].altitudeDeg : -90))
  }

  /**
   * Whether the relief hides what is seen at `azimuthDeg` and `altitudeDeg`, `distanceM` away (a body of the sky when absent): some ground
   * nearer than it stands higher, by more than MARGIN_DEG. Ground about as far as the body (NEAR_RIDGE) does not count: a light on a summit
   * stands on it, not behind it.
   */
  hides(azimuthDeg: number, altitudeDeg: number, distanceM?: number): boolean {
    const nearer = distanceM === undefined ? Infinity
      : distanceM - Math.max(ReliefHorizon.NEAR_RIDGE.metres, distanceM * ReliefHorizon.NEAR_RIDGE.share)
    return this.around(azimuthDeg).some(along => along.some(rise => rise.distanceM < nearer && rise.altitudeDeg > altitudeDeg + ReliefHorizon.MARGIN_DEG))
  }

  /** The rises along the two whole degrees `azimuthDeg` lies between: a ridge that hides one of them is not missed between them. */
  private around(azimuthDeg: number): HorizonRise[][] {
    const a = ((azimuthDeg % 360) + 360) % 360
    const low = Math.floor(a) % 360, high = Math.ceil(a) % 360
    return low === high ? [this.rises[low]] : [this.rises[low], this.rises[high]]
  }

  /** The ground's height at `lat`, `lng`, bilinear between the grid's postings, the nearest edge outside it. */
  private static sample(grid: ElevationGrid, lat: number, lng: number): number {
    const { bounds, width, height, heights } = grid
    const x = Math.max(0, Math.min(width - 1, (lng - bounds.west) / (bounds.east - bounds.west) * (width - 1)))
    const y = Math.max(0, Math.min(height - 1, (bounds.north - lat) / (bounds.north - bounds.south) * (height - 1)))
    const x0 = Math.floor(x), y0 = Math.floor(y)
    const x1 = Math.min(width - 1, x0 + 1), y1 = Math.min(height - 1, y0 + 1)
    const fx = x - x0, fy = y - y0
    const at = (col: number, row: number) => heights[row * width + col]
    const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * fx
    const bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * fx
    return top + (bottom - top) * fy
  }

  private static metresPerDegreeLat(): number {
    return Math.PI * ReliefHorizon.EARTH_RADIUS_M / 180
  }

  private static metresPerDegreeLng(lat: number): number {
    return ReliefHorizon.metresPerDegreeLat() * Math.cos(lat * Math.PI / 180)
  }
}
