import type { ImageryProvider } from "../render3d/terrain/ImageryProvider.js"

/**
 * A photograph of the ground of another time than today's, that the observer map can be laid over instead (see UfoElement.observerMapBackdrops).
 *
 * Offered beside today's rather than put in its place: going from one to the other is what shows a hedge gone or a road widened since.
 */
export interface MapBackdrop {
  /** The years it was taken in, as shown to the reader ("1950-1965"): a span, never passed for the day of the account. */
  readonly period: string
  readonly imagery: ImageryProvider
  /** Whether it has a photograph of this place: one that has none is not offered there. */
  covers(lat: number, lng: number): Promise<boolean>
}
