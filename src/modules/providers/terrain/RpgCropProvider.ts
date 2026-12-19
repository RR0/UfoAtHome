import type { GeoBounds } from "../../../render3d/terrain/GeoBounds.js"
import type { CropField, CropProvider } from "../../../render3d/terrain/CropProvider.js"
import type { CropKind } from "../../../engine/place/CropCalendar.js"
import type { VectorFeature } from "../../../render3d/terrain/OverheadStructures.js"
import { IgnGeoplatform } from "./IgnGeoplatform.js"
import type { IgnGeoplatformOptions } from "./IgnGeoplatform.js"

/**
 * The fields of France and their crop, year by year: the "registre parcellaire graphique", what farmers declare each spring for the European
 * subsidies, published without their names by the ASP and the IGN.
 *
 * Two editions. Since 2015, each field is an outline with its own crop. Before, the outline is a block of fields one farmer works, with the crop that
 * covers most of it: where that crop is not nearly all of the block, where the others begin is not said, and the block is not given.
 *
 * Only the crops a scene can draw are given (see CropCalendar): the rest of the ground stays as photographed.
 */
export class RpgCropProvider implements CropProvider {
  static readonly FIRST_YEAR = 2010
  static readonly LAST_YEAR = 2024
  /** The first year each field has its own outline. */
  private static readonly FIELDS_SINCE = 2015
  /** The share of a block its main crop must cover to be taken as the crop of the whole. */
  static readonly WHOLE_BLOCK = 0.95

  readonly attribution = "Crops © ASP and IGN, Registre parcellaire graphique of the year (Licence Ouverte 2.0)"

  /** The crop groups of the blocks of fields a scene draws. Not the fourth, "other cereals": rye and oats, but mostly sorghum. */
  private static readonly GROUPS: Readonly<Record<string, CropKind | undefined>> = { "01": "wheat", "02": "maize", "03": "winter-barley" }
  /** The crops of the single fields: soft and durum wheat, triticale, oats, spelt and rye, sown in autumn (H) or in spring (P), barley and maize. */
  private static readonly CODES: Readonly<Record<string, CropKind | undefined>> = {
    BTH: "wheat", BDH: "wheat", TTH: "wheat", AVH: "wheat", EPE: "wheat", SGH: "wheat", ORH: "winter-barley",
    BTP: "spring-cereal", BDP: "spring-cereal", TTP: "spring-cereal", AVP: "spring-cereal", SGP: "spring-cereal", ORP: "spring-cereal",
    MIS: "maize", MIE: "maize", MID: "maize"
  }

  /** Every answer of this page, by the box and year asked: a patch built again for the same place asks for the same. */
  private static readonly asked = new Map<string, Promise<CropField[]>>()

  private readonly platform: IgnGeoplatform

  constructor(options: IgnGeoplatformOptions = {}) {
    this.platform = new IgnGeoplatform(options)
  }

  static covers(bounds: GeoBounds, year: number): boolean {
    return year >= RpgCropProvider.FIRST_YEAR && year <= RpgCropProvider.LAST_YEAR
      && IgnGeoplatform.covers((bounds.south + bounds.north) / 2, (bounds.west + bounds.east) / 2)
  }

  /** Forgets what this page was told. For tests. */
  static forget(): void {
    RpgCropProvider.asked.clear()
  }

  getCrops(bounds: GeoBounds, year: number): Promise<CropField[]> {
    if (!RpgCropProvider.covers(bounds, year)) return Promise.resolve([])
    const key = [year, ...[bounds.north, bounds.south, bounds.east, bounds.west].map(value => value.toFixed(5))].join("/")
    let answer = RpgCropProvider.asked.get(key)
    if (!answer) {
      answer = this.platform.cropFields(bounds, year, year >= RpgCropProvider.FIELDS_SINCE)
        .then(features => features.flatMap(feature => RpgCropProvider.fieldsOf(feature, year)))
      RpgCropProvider.asked.set(key, answer)
      // A failure is not kept: a service that did not answer may answer the next time.
      answer.catch(() => RpgCropProvider.asked.delete(key))
    }
    return answer
  }

  /** The crop of a field, or undefined for one no scene draws, or that is not the whole of its block's. */
  private static cropOf({ properties }: VectorFeature): CropKind | undefined {
    const code = String(properties.code_cultu ?? "")
    if (properties.surf_graph === undefined) return RpgCropProvider.CODES[code]
    const main = Number(properties.surf_cultu)
    return main >= Number(properties.surf_graph) * RpgCropProvider.WHOLE_BLOCK ? RpgCropProvider.GROUPS[code] : undefined
  }

  private static fieldsOf(feature: VectorFeature, year: number): CropField[] {
    const crop = RpgCropProvider.cropOf(feature)
    if (!crop) return []
    const { type, coordinates } = feature.geometry
    const polygons = type === "Polygon" ? [coordinates as number[][][]] : type === "MultiPolygon" ? coordinates as number[][][][] : []
    return polygons.flatMap(polygon => {
      const rings = polygon.map(ring => RpgCropProvider.open(ring)).filter(ring => ring.length >= 3)
      return rings.length > 0 ? [{ crop, year, rings }] : []
    })
  }

  /** A ring without its repeated last point, to six decimals of a degree (11 cm), closer than a field is outlined. */
  private static open(ring: number[][]): { lat: number, lng: number }[] {
    const points = ring.map(([lng, lat]) => ({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }))
    const first = points[0]
    const last = points[points.length - 1]
    return points.length > 1 && first.lat === last.lat && first.lng === last.lng ? points.slice(0, -1) : points
  }
}
