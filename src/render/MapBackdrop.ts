import type { ObserverMapSource } from "../engine/model/ObserverMaps.js"
import type { SnapshotBackdrop } from "../engine/model/Snapshots.js"
import type { ImageryProvider } from "../render3d/terrain/ImageryProvider.js"

/**
 * A photograph of the ground of another time than today's, or a map drawn then, that the observer map can be laid over instead (see UfoElement.observerMapBackdrops).
 *
 * Offered beside today's rather than put in its place: going from one to the other is what shows a hedge gone or a road widened since.
 */
export interface MapBackdrop {
  /** What a recording that keeps it names it by (see MapBackdrops.imageryOf). */
  readonly id: string
  /** The years it was taken in, as shown to the reader ("1950-1965"), with what tells it from the others when the years do not
   * ("USGS 1959, 1:24000"): never passed for the day of the account. */
  readonly period: string
  readonly imagery: ImageryProvider
  /** What the recording says of it, for one it describes itself. */
  readonly stated?: ObserverMapSource
  /** Whether it has a photograph of this place: one that has none is not offered there. */
  covers(lat: number, lng: number): Promise<boolean>
}

/** A collection of them whose years differ from place to place, so that it has to be asked which it has of this one. */
export interface MapBackdropSource {
  at(lat: number, lng: number): Promise<MapBackdrop[]>
}

/** Where such maps come from: a service, a survey, a module's tiles. What the extension point `maps` holds (see ModuleRegistry). */
export interface MapProvider extends MapBackdropSource {
  /**
   * What reads again the one a recording keeps, whose `source` is a MapBackdrop.id of this provider: the id of its entry at the extension
   * point, then ":" and what it likes. Undefined for one it does not know.
   */
  kept(backdrop: SnapshotBackdrop): ImageryProvider | undefined
}
