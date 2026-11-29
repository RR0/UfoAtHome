import { ReliefHorizon } from "../../../src/engine/scenario/ReliefHorizon.js"
import type { ElevationGrid, ElevationProvider } from "../../../src/render3d/terrain/ElevationProvider.js"
import type { GeoBounds } from "../../../src/render3d/terrain/GeoBounds.js"

/** A grid over `bounds` whose ground is `heightAt` metres east and north of its centre. */
export class TestRelief {
  static grid(bounds: GeoBounds, heightAt: (eastM: number, northM: number) => number, size = 257): ElevationGrid {
    const lat = (bounds.north + bounds.south) / 2, lng = (bounds.east + bounds.west) / 2
    const perLat = Math.PI * ReliefHorizon.EARTH_RADIUS_M / 180, perLng = perLat * Math.cos(lat * Math.PI / 180)
    const heights = new Float32Array(size * size)
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const pLat = bounds.north + (bounds.south - bounds.north) * row / (size - 1)
        const pLng = bounds.west + (bounds.east - bounds.west) * col / (size - 1)
        heights[row * size + col] = heightAt((pLng - lng) * perLng, (pLat - lat) * perLat)
      }
    }
    return { heights, width: size, height: size, bounds }
  }

  /** A provider whose ground is `heightAt` around whatever place it is asked about. */
  static provider(heightAt: (eastM: number, northM: number) => number): ElevationProvider {
    return { getElevationGrid: async bounds => TestRelief.grid(bounds, heightAt) }
  }

  /** A massif running north-south from `distanceM` east, `heightM` high over 3 km, the rest flat at 100 m. */
  static ridgeEast(distanceM: number, heightM: number): (eastM: number) => number {
    return eastM => 100 + (eastM >= distanceM && eastM <= distanceM + 3000 ? heightM : 0)
  }
}
