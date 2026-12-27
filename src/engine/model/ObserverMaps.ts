import type { SaidText } from "./SaidText.js"

/**
 * A map or a photograph of the ground served as tiles by a service of the author's choice, offered under the witness's map beside those
 * UFO@home knows.
 */
export interface ObserverMapSource {
  /** Unique among the sources of the recording: what `shown` names it by. */
  id: string
  /** What it is, in short, as the map's menu lists it: "Cadastre", "Carte d'état-major". */
  name: string
  /** The years it dates from ("1950-1965"), written on the map after its name. Absent, the map says its name alone. */
  period?: string
  /**
   * The address of a tile, with `{z}`, `{x}` and `{y}` where its zoom, its column and its row go (`{-y}` for a service that counts rows from the
   * south), or `{bbox-epsg-3857}` where a WMS service wants the box of the tile. The service must let other sites read its tiles (CORS).
   * Whoever reads the recording reads this address, and the key it may hold.
   */
  tiles: string
  /** Whose it is, as its licence asks it to be said. */
  credit: string
  /** Where that credit points: the service's page, its licence. */
  creditUrl?: string
  /** The deepest zoom the service has tiles at. Absent, 19. */
  maxZoom?: number
}

/**
 * A picture laid over the witness's map, whichever map is under it: a plan published in a review, a sketch of the witness's, a scanned map.
 * Placed by its centre, its width on the ground and which way its top points.
 */
export interface ObserverMapImage {
  /** Unique among the images of the recording. */
  id: string
  /** What to call it, shown when the pointer is over it. Translatable. */
  title?: SaidText
  /** Where the picture is: an address, relative to the recording's own file or absolute, or the picture itself as a `data:` URL. */
  src: string
  /** Latitude of the picture's centre, in degrees. */
  lat: number
  /** Longitude of the picture's centre, in degrees. */
  lng: number
  /** How wide the ground it covers is, in metres, along its own width. Its height follows from its proportions. */
  widthM: number
  /** Which way its top points, in degrees clockwise from true north. Absent, north. */
  headingDeg?: number
  /** How much of it shows over the map, 0 to 1. Absent, all of it. */
  opacity?: number
  /** Who made it and on what terms, listed with the credits. */
  credit?: string
  /** Where that credit points: the source page, the licence. */
  creditUrl?: string
}

/** What a recording says of the maps its witness's map is drawn on: absent, the map of UFO@home alone. */
export interface ObserverMaps {
  /** The maps offered beside those of UFO@home. */
  sources?: ObserverMapSource[]
  /** The id of the one of `sources` the witness's map opens on, instead of today's photograph. */
  shown?: string
  /** The pictures laid over the map, the first under the others. */
  images?: ObserverMapImage[]
}

/** Reads and edits what a recording says of its maps. */
export class ObserverMapsStated {
  static readonly MAX_ZOOM = 19

  /** What of `maps` says something: undefined when nothing does, for the recording to say nothing of it. */
  static written(maps: ObserverMaps | undefined): ObserverMaps | undefined {
    const sources = maps?.sources?.length ? maps.sources : undefined
    const images = maps?.images?.length ? maps.images : undefined
    if (!sources && !images) return undefined
    const shown = sources?.some(source => source.id === maps?.shown) ? maps?.shown : undefined
    return { ...(sources ? { sources } : {}), ...(shown ? { shown } : {}), ...(images ? { images } : {}) }
  }

  /** An id none of `taken` has: "map-1", "map-2"… */
  static freeId(prefix: string, taken: readonly { id: string }[]): string {
    let next = 1
    while (taken.some(each => each.id === `${prefix}-${next}`)) next++
    return `${prefix}-${next}`
  }
}
