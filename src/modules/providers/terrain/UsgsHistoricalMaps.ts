import type { GeoBounds } from "../../../render3d/terrain/GeoBounds.js"
import type { ImageryProvider, ImageryTexture } from "../../../render3d/terrain/ImageryProvider.js"
import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import type { MapBackdrop, MapProvider } from "../../../render/MapBackdrop.js"

/** What the catalogue says of a sheet: the year it was surveyed in, and the one its content was last brought up to. */
interface SheetAttributes {
  OBJECTID: number
  Date_On_Map: number | null
  DateCurrent: number | null
  Map_Scale: number
  Imprint_Year: number | null
}

/**
 * One topographic sheet of the US Geological Survey as it was printed: a map drawn from aerial photographs and checked on the ground, not a
 * photograph.
 */
export class UsgsSheet implements MapBackdrop, ImageryProvider {
  /** The most pixels asked for on a side: what a sheet at 1:24,000 holds of a kilometre or two is far under it. */
  private static readonly MAX_PX = 2048
  private static readonly EARTH_RADIUS_M = 6378137

  static readonly ID = "usgs-topo"

  readonly id: string
  readonly imagery: ImageryProvider = this
  readonly attribution: string

  constructor(private readonly sheet: number, readonly period: string, private readonly fetchImpl: typeof fetch) {
    this.id = `${UsgsSheet.ID}:${sheet}`
    this.attribution = `${period}, Historical Topographic Map Collection, U.S. Geological Survey, Esri`
  }

  async covers(): Promise<boolean> {
    return true
  }

  async getImageryTexture(bounds: GeoBounds, resolution: { width: number, height: number }): Promise<ImageryTexture> {
    const [west, south] = UsgsSheet.mercator(bounds.south, bounds.west)
    const [east, north] = UsgsSheet.mercator(bounds.north, bounds.east)
    // In the proportions of the ground asked for: the service widens the ground to those of the picture otherwise.
    const metresPerPixel = Math.max(east - west, north - south) / Math.min(UsgsSheet.MAX_PX, Math.max(resolution.width, resolution.height))
    const size = [east - west, north - south].map(length => Math.max(1, Math.round(length / metresPerPixel)))
    // To the centimetre: what is kept of the answer is found again by this address, whichever browser computes it.
    const query = new URLSearchParams({
      bbox: [west, south, east, north].map(each => each.toFixed(2)).join(","), bboxSR: "3857", imageSR: "3857", size: size.join(","), format: "jpgpng", f: "image",
      mosaicRule: JSON.stringify({ mosaicMethod: "esriMosaicLockRaster", lockRasterIds: [this.sheet] })
    })
    const response = await this.fetchImpl(`${UsgsHistoricalMaps.SERVICE}/exportImage?${query}`)
    if (!response.ok) throw new Error(`Historical map fetch failed (${response.status})`)
    const source = await createImageBitmap(await response.blob())
    return { source, width: source.width, height: source.height, bounds }
  }

  private static mercator(lat: number, lng: number): [number, number] {
    const radians = Math.PI / 180
    return [lng * radians * UsgsSheet.EARTH_RADIUS_M, Math.log(Math.tan(Math.PI / 4 + lat * radians / 2)) * UsgsSheet.EARTH_RADIUS_M]
  }
}

/**
 * The topographic maps the US Geological Survey printed since 1884, in register with today's: free and keyless, from the image service Esri
 * hosts of the survey's collection. What has no aerial photograph of its day in the United States may have a sheet, which names and draws the
 * roads, the tracks and the houses there were.
 */
export class UsgsHistoricalMaps implements MapProvider {
  static readonly SERVICE = "https://historical1.arcgis.com/arcgis/rest/services/USA_Historical_Topographic_Maps/ImageServer"
  /** The coarsest sheets offered: past it, a road is wider than the field beside it on a map of a few hundred metres. */
  private static readonly COARSEST_SCALE = 62500
  /** Where the collection has sheets, as boxes: nothing is asked for elsewhere. */
  private static readonly EXTENT: GeoBounds[] = [
    { south: 24, north: 49.6, west: -125, east: -66.5 },
    { south: 51, north: 71.6, west: -180, east: -129.9 },
    { south: 18.8, north: 22.4, west: -160.4, east: -154.7 },
    { south: 17.6, north: 18.6, west: -67.4, east: -64.5 }
  ]

  private readonly fetchImpl: typeof fetch

  constructor(fetchImpl?: typeof fetch) {
    // An unbound fetch throws "Illegal invocation" once called as a field: see AwsTerrariumElevationProvider.
    this.fetchImpl = fetchImpl ?? fetch.bind(globalThis)
  }

  async at(lat: number, lng: number): Promise<MapBackdrop[]> {
    if (!UsgsHistoricalMaps.EXTENT.some(box => lat >= box.south && lat <= box.north && lng >= box.west && lng <= box.east)) return []
    try {
      const query = new URLSearchParams({
        geometry: `${lng},${lat}`, geometryType: "esriGeometryPoint", inSR: "4326", spatialRel: "esriSpatialRelIntersects",
        where: `Map_Scale <= ${UsgsHistoricalMaps.COARSEST_SCALE}`, outFields: "OBJECTID,Date_On_Map,DateCurrent,Map_Scale,Imprint_Year",
        returnGeometry: "false", f: "json"
      })
      const response = await this.fetchImpl(`${UsgsHistoricalMaps.SERVICE}/query?${query}`)
      if (!response.ok) return []
      const { features = [] } = await response.json() as { features?: { attributes: SheetAttributes }[] }
      return this.sheets(features.map(feature => feature.attributes))
    } catch {
      return []
    }
  }

  kept({ source, period }: SnapshotBackdrop): ImageryProvider {
    return new UsgsSheet(Number(source.slice(UsgsSheet.ID.length + 1)), period, this.fetchImpl)
  }

  /** The sheets, the latest first and the finest first within a year; of one printed several times unchanged, its first printing. */
  private sheets(found: SheetAttributes[]): MapBackdrop[] {
    const year = (sheet: SheetAttributes) => sheet.DateCurrent ?? sheet.Date_On_Map ?? 0
    const offered = new Map<string, MapBackdrop>()
    for (const sheet of found.filter(each => year(each) > 0).sort((a, b) =>
      year(b) - year(a) || a.Map_Scale - b.Map_Scale || (a.Imprint_Year ?? 0) - (b.Imprint_Year ?? 0))) {
      const period = UsgsHistoricalMaps.period(sheet)
      if (!offered.has(period)) offered.set(period, new UsgsSheet(sheet.OBJECTID, period, this.fetchImpl))
    }
    return [...offered.values()]
  }

  /** "USGS 1959, 1:24000"; a sheet revised since says both years, as it draws both: "USGS 1959-1971, 1:24000". */
  private static period({ Date_On_Map: drawn, DateCurrent: current, Map_Scale: scale }: SheetAttributes): string {
    const years = drawn && current && drawn < current ? `${drawn}-${current}` : `${current ?? drawn}`
    return `USGS ${years}, 1:${scale}`
  }
}
