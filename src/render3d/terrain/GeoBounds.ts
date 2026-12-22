import { localMetersToGeo } from "./GeoProjection.js"

/** A geographic bounding box, decimal degrees. */
export interface GeoBounds {
  south: number
  north: number
  west: number
  east: number
}

/** The square of ground a patch of `radiusM` covers, centred on the observer. Shared by rendering and Node's snapshot tools. */
export function boundsAroundObserver(observerLat: number, observerLng: number, radiusM: number): GeoBounds {
  return {
    north: localMetersToGeo(0, -radiusM, observerLat, observerLng).lat,
    south: localMetersToGeo(0, radiusM, observerLat, observerLng).lat,
    east: localMetersToGeo(radiusM, 0, observerLat, observerLng).lng,
    west: localMetersToGeo(-radiusM, 0, observerLat, observerLng).lng
  }
}
