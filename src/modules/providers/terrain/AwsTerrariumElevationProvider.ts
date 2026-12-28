import type { GeoBounds } from "../../../render3d/terrain/GeoBounds.js"
import type { ElevationGrid, ElevationProvider } from "../../../render3d/terrain/ElevationProvider.js"
import { chooseZoomForPixelSize, chooseZoomForTileEdge, lngLatToTileFraction, tileEdgeM, tileGridAround, type TileCoord } from "../../../render3d/terrain/TileMath.js"
import { geoToLocalMeters } from "../../../render3d/terrain/GeoProjection.js"

const TILE_SIZE_PX = 256
const GRID_SIZE = 3
/** Past this many postings a side a grid is finer than a patch's 65 (a far ring's, see TerrainReach.farRingGridFor), and its tiles are chosen
 * as fine as it is. */
const FINE_GRID_FROM = 129
/** The most tiles a fine grid fetches: 7 × 7, some forty kilobytes each. */
const MAX_FINE_TILES_A_SIDE = 7
/** The finest zoom AWS's elevation-tiles-prod holds: every tile of zoom 16 answers 404, and one missing tile fails the whole grid. */
const AWS_MAX_ZOOM = 15
// Terrarium PNG encoding (Mapzen convention, still what AWS's public elevation-tiles-prod serves):
// height (meters) = (R * 256 + G + B / 256) - 32768
const TERRARIUM_OFFSET = 32768

export interface AwsTerrariumElevationProviderOptions {
  fetchImpl?: typeof fetch
  /** {z}/{x}/{y} placeholders. Defaults to AWS's public, keyless elevation-tiles-prod bucket. */
  tileUrlTemplate?: string
  /** The finest zoom the tiles exist at: a patch asking for finer is read from the tiles of this one. AWS's, 15, by default. */
  maxZoom?: number
  /**
   * The RGBA pixels of a tile's PNG, 256 × 256: a canvas draws it when absent, which only a page has. A script decodes it itself (see
   * scripts/PngPixels.ts).
   */
  decodeTile?: (png: ArrayBuffer) => Promise<Uint8Array | Uint8ClampedArray>
}

/**
 * Real-world elevation from AWS's public "elevation-tiles-prod" S3 bucket (Terrarium-encoded PNGs,
 * derived from SRTM/ETOPO1 — no API key, no rate limit). See ElevationProvider's doc comment: this
 * is one interchangeable implementation, not something TerrainMeshBuilder depends on directly.
 */
export class AwsTerrariumElevationProvider implements ElevationProvider {
  private readonly fetchImpl: typeof fetch
  private readonly tileUrlTemplate: string
  private readonly maxZoom: number
  private readonly decodeTile: (png: ArrayBuffer) => Promise<Uint8Array | Uint8ClampedArray>

  constructor(options: AwsTerrariumElevationProviderOptions = {}) {
    // fetch.bind(globalThis), not the bare `fetch` reference — an unbound fetch loses its
    // required `this` (the Window/WorkerGlobalScope), throwing "Illegal invocation" once called
    // as `this.fetchImpl(url)` here.
    this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis)
    this.tileUrlTemplate = options.tileUrlTemplate ?? "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    this.maxZoom = options.maxZoom ?? AWS_MAX_ZOOM
    this.decodeTile = options.decodeTile ?? (png => AwsTerrariumElevationProvider.drawn(png))
  }

  async getElevationGrid(bounds: GeoBounds, resolution: { width: number; height: number }): Promise<ElevationGrid> {
    const centerLat = (bounds.south + bounds.north) / 2
    const centerLng = (bounds.west + bounds.east) / 2
    const widthM = Math.abs(geoToLocalMeters(centerLat, bounds.east, centerLat, bounds.west).x)
    const heightM = Math.abs(geoToLocalMeters(bounds.north, centerLng, bounds.south, centerLng).z)
    const spanM = Math.max(widthM, heightM)
    let zoom = Math.min(chooseZoomForTileEdge(centerLat, spanM), this.maxZoom)
    let gridSize = GRID_SIZE
    if (resolution.width >= FINE_GRID_FROM) {
      // A pixel half a posting apart, so that a summit between postings is not shaved off by a pixel twice their spacing: a far ring of 120 km
      // at the one zoom whose tile spans it all read Mount Rainier 600 m short. As many tiles as cover it, at most MAX_FINE_TILES_A_SIDE a side.
      const sides = (z: number) => 2 * Math.ceil((spanM / tileEdgeM(centerLat, z) + 1) / 2) + 1
      let fine = Math.min(chooseZoomForPixelSize(centerLat, spanM / (resolution.width - 1) / 2), this.maxZoom)
      while (fine > zoom && sides(fine) > MAX_FINE_TILES_A_SIDE) fine--
      if (fine > zoom) {
        zoom = fine
        gridSize = sides(fine)
      }
    }
    const { tiles } = tileGridAround(centerLng, centerLat, zoom, gridSize)

    const rasterSize = gridSize * TILE_SIZE_PX
    const combined = new Float32Array(rasterSize * rasterSize)
    const originTile = tiles[0] // top-left of the grid (smallest x, smallest y)
    await Promise.all(tiles.map(tile => this.decodeTileInto(tile, originTile, combined, rasterSize)))

    const heights = new Float32Array(resolution.width * resolution.height)
    for (let row = 0; row < resolution.height; row++) {
      const lat = bounds.north + (bounds.south - bounds.north) * (row / (resolution.height - 1))
      for (let col = 0; col < resolution.width; col++) {
        const lng = bounds.west + (bounds.east - bounds.west) * (col / (resolution.width - 1))
        heights[row * resolution.width + col] = this.sampleAt(lat, lng, zoom, originTile, combined, rasterSize)
      }
    }
    return { heights, width: resolution.width, height: resolution.height, bounds }
  }

  private async decodeTileInto(tile: TileCoord, originTile: TileCoord, combined: Float32Array, rasterSize: number): Promise<void> {
    const url = this.tileUrlTemplate.replace("{z}", String(tile.z)).replace("{x}", String(tile.x)).replace("{y}", String(tile.y))
    const response = await this.fetchImpl(url)
    if (!response.ok) throw new Error(`Elevation tile fetch failed (${response.status}): ${url}`)
    const data = await this.decodeTile(await response.arrayBuffer())
    const offsetX = (tile.x - originTile.x) * TILE_SIZE_PX
    const offsetY = (tile.y - originTile.y) * TILE_SIZE_PX
    for (let py = 0; py < TILE_SIZE_PX; py++) {
      for (let px = 0; px < TILE_SIZE_PX; px++) {
        const i = (py * TILE_SIZE_PX + px) * 4
        const height = data[i] * 256 + data[i + 1] + data[i + 2] / 256 - TERRARIUM_OFFSET
        const dstX = offsetX + px
        const dstY = offsetY + py
        combined[dstY * rasterSize + dstX] = height
      }
    }
  }

  /** The RGBA pixels of a tile's PNG, as a canvas draws it. */
  private static async drawn(png: ArrayBuffer): Promise<Uint8ClampedArray> {
    const canvas = document.createElement("canvas")
    canvas.width = TILE_SIZE_PX
    canvas.height = TILE_SIZE_PX
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("2D canvas context unavailable")
    const bitmap = await createImageBitmap(new Blob([png]))
    try {
      ctx.drawImage(bitmap, 0, 0)
    } finally {
      bitmap.close()
    }
    return ctx.getImageData(0, 0, TILE_SIZE_PX, TILE_SIZE_PX).data
  }

  private sampleAt(lat: number, lng: number, zoom: number, originTile: TileCoord, combined: Float32Array, rasterSize: number): number {
    const { x, y } = lngLatToTileFraction(lng, lat, zoom)
    const px = (x - originTile.x) * TILE_SIZE_PX
    const py = (y - originTile.y) * TILE_SIZE_PX
    const x0 = Math.max(0, Math.min(rasterSize - 1, Math.floor(px)))
    const y0 = Math.max(0, Math.min(rasterSize - 1, Math.floor(py)))
    const x1 = Math.min(rasterSize - 1, x0 + 1)
    const y1 = Math.min(rasterSize - 1, y0 + 1)
    const fx = px - x0
    const fy = py - y0
    const h00 = combined[y0 * rasterSize + x0]
    const h10 = combined[y0 * rasterSize + x1]
    const h01 = combined[y1 * rasterSize + x0]
    const h11 = combined[y1 * rasterSize + x1]
    const top = h00 + (h10 - h00) * fx
    const bottom = h01 + (h11 - h01) * fx
    return top + (bottom - top) * fy
  }
}
