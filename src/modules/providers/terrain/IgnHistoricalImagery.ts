import type { GeoBounds } from "../../../render3d/terrain/GeoBounds.js"
import type { ImageryProvider, ImageryTexture } from "../../../render3d/terrain/ImageryProvider.js"
import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import type { MapBackdrop, MapProvider } from "../../../render/MapBackdrop.js"
import { lngLatToTile, type TileCoord } from "../../../render3d/terrain/TileMath.js"
import { IgnGeoplatform } from "./IgnGeoplatform.js"
import { fetchImageryRaster } from "./xyzImageryRaster.js"

/**
 * The ground of France as the IGN photographed it from the air decades ago (BD ORTHO Historique), in black and white, laid flat and in register
 * with the maps of today. Free and keyless, as the rest of the Géoplateforme (see IgnGeoplatform), the service behind cartes.gouv.fr.
 *
 * Each layer spans fifteen years, and the service's tiles do not say which year a place was flown.
 */
export class IgnHistoricalImagery implements MapBackdrop, ImageryProvider {
  /** The spans offered, the latest first. The IGN's 1980-1995 layer had no tile at the places tried in December 2026, but is asked all the same. */
  static readonly PERIODS = ["1980-1995", "1965-1980", "1950-1965"]
  private static readonly WMTS = "https://data.geopf.fr/wmts"
  /** The deepest level the layers are served at: half a metre a pixel, which is what the photographs hold. */
  private static readonly MAX_ZOOM = 18
  /** The level a place is looked for at: a tile some 400 m across. */
  private static readonly PROBE_ZOOM = 16

  static readonly ID = "ign-historical"

  readonly id: string
  readonly attribution: string
  readonly imagery: ImageryProvider = this
  private readonly fetchImpl: typeof fetch

  constructor(readonly period: string, fetchImpl?: typeof fetch) {
    this.id = `${IgnHistoricalImagery.ID}:${period}`
    this.attribution = `${period} © IGN (Licence Ouverte 2.0)`
    // An unbound fetch throws "Illegal invocation" once called as a field: see AwsTerrariumElevationProvider.
    this.fetchImpl = fetchImpl ?? fetch.bind(globalThis)
  }

  async covers(lat: number, lng: number): Promise<boolean> {
    if (!IgnGeoplatform.covers(lat, lng)) return false
    try {
      return (await this.fetchImpl(this.tileUrl(lngLatToTile(lng, lat, IgnHistoricalImagery.PROBE_ZOOM)))).ok
    } catch {
      return false
    }
  }

  getImageryTexture(bounds: GeoBounds, resolution: { width: number, height: number }): Promise<ImageryTexture> {
    return fetchImageryRaster(bounds, resolution, tile => this.tileUrl(tile), this.fetchImpl, { maxZoom: IgnHistoricalImagery.MAX_ZOOM, gaps: true })
  }

  private tileUrl(tile: TileCoord): string {
    return `${IgnHistoricalImagery.WMTS}?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS.${this.period}` +
      `&STYLE=BDORTHOHISTORIQUE&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX=${tile.z}&TILEROW=${tile.y}&TILECOL=${tile.x}`
  }
}

/** Its spans, as a source of maps. */
export class IgnHistoricalMaps implements MapProvider {
  constructor(private readonly fetchImpl?: typeof fetch) {
  }

  async at(lat: number, lng: number): Promise<MapBackdrop[]> {
    const spans = IgnHistoricalImagery.PERIODS.map(period => new IgnHistoricalImagery(period, this.fetchImpl))
    const covered = await Promise.all(spans.map(span => span.covers(lat, lng)))
    return spans.filter((_, i) => covered[i])
  }

  kept({ source }: SnapshotBackdrop): ImageryProvider {
    return new IgnHistoricalImagery(source.slice(IgnHistoricalImagery.ID.length + 1), this.fetchImpl)
  }
}
