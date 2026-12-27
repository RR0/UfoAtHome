import type { MapBackdrop, MapBackdropSource } from "../../../render/MapBackdrop.js"
import type { ImageryProvider } from "../../../render3d/terrain/ImageryProvider.js"
import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import { IgnHistoricalImagery } from "./IgnHistoricalImagery.js"
import { UsgsHistoricalMaps, UsgsSheet } from "./UsgsHistoricalMaps.js"

/** Every photograph and map of other times the observer map can be laid over. */
export class MapBackdrops {
  static all(): (MapBackdrop | MapBackdropSource)[] {
    return [...IgnHistoricalImagery.all(), new UsgsHistoricalMaps()]
  }

  /** The one a recording names, asked through `fetchImpl`: to be kept, or read again from what was. Undefined for one not known here. */
  static imageryOf({ source, period }: SnapshotBackdrop, fetchImpl: typeof fetch): ImageryProvider | undefined {
    const [survey, id] = source.split(":")
    if (survey === IgnHistoricalImagery.ID) return new IgnHistoricalImagery(id, fetchImpl)
    if (survey === UsgsSheet.ID) return new UsgsSheet(Number(id), period, fetchImpl)
    return undefined
  }
}
