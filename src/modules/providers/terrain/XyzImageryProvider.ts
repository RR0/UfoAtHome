import type { GeoBounds } from "../../../render3d/terrain/GeoBounds.js"
import type { ImageryProvider, ImageryTexture } from "../../../render3d/terrain/ImageryProvider.js"
import { fetchImageryRaster, type ImageryRasterOptions } from "./xyzImageryRaster.js"

export interface XyzImageryProviderOptions {
  /** The address of a tile, with `{z}`, `{x}` and `{y}` where its zoom and its column and row go, in whatever order the service has them. */
  tileUrlTemplate: string
  /** What its licence requires to be shown beside the picture. */
  attribution: string
  /** The deepest zoom the service has tiles at. */
  maxZoom?: number
  /** Whether it has holes and an edge (see ImageryRasterOptions). */
  gaps?: boolean
  fetchImpl?: typeof fetch
}

/**
 * Aerial imagery from any service that serves it as a grid of ordinary image tiles: what a module that names a tile address and its
 * credit, and nothing else, is given (see ModuleManifest). The services this project knows by name have their own class (Esri, EOX),
 * with their address and their credit written in.
 */
export class XyzImageryProvider implements ImageryProvider {
  readonly attribution: string
  private readonly fetchImpl: typeof fetch
  private readonly tileUrlTemplate: string
  private readonly raster: ImageryRasterOptions

  constructor(options: XyzImageryProviderOptions) {
    this.attribution = options.attribution
    this.tileUrlTemplate = options.tileUrlTemplate
    this.raster = { maxZoom: options.maxZoom, gaps: options.gaps }
    // An unbound fetch throws "Illegal invocation" once called as a field: see AwsTerrariumElevationProvider.
    this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis)
  }

  getImageryTexture(bounds: GeoBounds, resolution: { width: number, height: number }): Promise<ImageryTexture> {
    return fetchImageryRaster(bounds, resolution, tile => XyzImageryProvider.tileUrl(this.tileUrlTemplate, tile), this.fetchImpl, this.raster)
  }

  /** The address of one tile. */
  static tileUrl(template: string, tile: { z: number, x: number, y: number }): string {
    const url = template.replaceAll("{z}", String(tile.z)).replaceAll("{x}", String(tile.x)).replaceAll("{y}", String(tile.y))
      .replaceAll("{-y}", String(2 ** tile.z - 1 - tile.y))
    return url.includes(XyzImageryProvider.BOX) ? url.replaceAll(XyzImageryProvider.BOX, XyzImageryProvider.boxOf(tile).join(",")) : url
  }

  /** Where a WMS service is told the box of the tile, in the metres of the Web Mercator (EPSG:3857), as MapLibre and Mapbox write it. */
  private static readonly BOX = "{bbox-epsg-3857}"
  private static readonly HALF_WORLD_M = Math.PI * 6378137

  /** West, south, east, north. */
  private static boxOf({ z, x, y }: { z: number, x: number, y: number }): number[] {
    const edge = 2 * XyzImageryProvider.HALF_WORLD_M / 2 ** z
    const west = x * edge - XyzImageryProvider.HALF_WORLD_M
    const north = XyzImageryProvider.HALF_WORLD_M - y * edge
    return [west, north - edge, west + edge, north]
  }

  /** Whether `template` is the address of a tile: an address of the web, with what tells one tile from another. */
  static isTemplate(template: string | undefined): template is string {
    if (!template || !/^https?:\/\/[^/{}\s]+\//.test(template)) return false
    return template.includes(XyzImageryProvider.BOX) || ["{z}", "{x}"].every(part => template.includes(part)) && /\{-?y\}/.test(template)
  }
}
