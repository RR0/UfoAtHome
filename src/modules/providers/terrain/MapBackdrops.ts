import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import type { DataSource } from "../../../engine/source/DataSource.js"
import type { MapProvider } from "../../../render/MapBackdrop.js"
import type { ImageryProvider } from "../../../render3d/terrain/ImageryProvider.js"
import { MAP_SOURCES } from "./mapSources.js"
import { StatedMap } from "./StatedMap.js"

/** The photographs and maps of other times the witness's map can be drawn on, from every provider there is (see MAP_SOURCES). */
export class MapBackdrops {
  private static built: { source: DataSource<MapProvider>, provider: MapProvider }[] = []
  private static providers: readonly MapProvider[] = []

  /** Every provider: the same list as long as no module adds or withdraws one. */
  static all(): readonly MapProvider[] {
    if (MapBackdrops.built.length !== MAP_SOURCES.length || MAP_SOURCES.some((source, i) => MapBackdrops.built[i].source !== source)) {
      MapBackdrops.built = MAP_SOURCES.map(source => ({ source, provider: source.create() }))
      MapBackdrops.providers = MapBackdrops.built.map(({ provider }) => provider)
    }
    return MapBackdrops.providers
  }

  /**
   * The one a recording names, asked through `fetchImpl`: to be kept, or read again from what was. Its id starts with that of its source.
   * Undefined for one no source here gives.
   */
  static imageryOf(backdrop: SnapshotBackdrop, fetchImpl: typeof fetch): ImageryProvider | undefined {
    if (backdrop.stated) return new StatedMap(backdrop.stated, backdrop.source, fetchImpl).imagery
    const [id] = backdrop.source.split(":")
    return MAP_SOURCES.find(source => source.id === id)?.create(fetchImpl).kept(backdrop)
  }
}
