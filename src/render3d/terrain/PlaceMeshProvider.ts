import type { Camera, Object3D, WebGLRenderer } from "three"

/**
 * A mesh of the place itself, its ground, buildings and trees in one surface photographed from the air (Google's Photorealistic 3D
 * Tiles, a city's own photogrammetry), streamed as the eye needs it rather than built once from a relief and a survey.
 *
 * It is drawn instead of the relief patch and its imagery, not over them: where it stands, the ground the scene draws is that
 * surface. The relief the scene computes (see SceneRenderer.groundYUnder) is still what the observer, the decor and the bodies
 * stand on: the mesh is laid so that its own ground under the observer is the relief's there (see PlaceMesh.alignTo), and the two
 * then differ only as far as the relief and the photograph of the place differ.
 *
 * Never frozen into a recording: what such a service streams is the service's to keep, and is asked again at every reading.
 */
export interface PlaceMeshProvider {
  /** The attribution the service's terms require, before it has said whose data it shows (see PlaceMesh.attribution). */
  readonly attribution: string
  /** Opens a mesh round the place, undefined for none, or says why it cannot (rejects): no key, a key refused. */
  open(): Promise<PlaceMesh | undefined>
}

/** A mesh being streamed round the observer. */
export interface PlaceMesh {
  /** What the scene adds: in the scene's frame (east +X, north -Z, up +Y) once placed. */
  readonly group: Object3D
  /** Whose data is on screen now, as the service asks it to be said (it changes with what is loaded). */
  attribution(): string
  /** Puts the observer, at (lat, lng), at the scene's origin; the mesh's vertical offset is then the one alignTo gave. */
  placeAt(latDeg: number, lngDeg: number): void
  /**
   * The height of the mesh's own ground under the observer over the ellipsoid, or undefined until tiles fine enough are in: what the
   * scene lifts or lowers the mesh by to put that ground where its own relief is. Only a ground within `toleranceM` of `expectedM` is
   * one: the coarse tiles loaded first are chords of the globe, kilometres under the real ground.
   */
  groundUnderObserver(expectedM: number, toleranceM: number): number | undefined
  /** Whether tiles the camera needs are still coming. */
  readonly loading: boolean
  /** Moves the mesh up by `offsetM` from where placeAt put it. */
  alignTo(offsetM: number): void
  /** Chooses and loads the tiles the camera needs: called before each frame that shows them. */
  update(camera: Camera, renderer: WebGLRenderer): void
  /** Called when something arrived that the next frame should show. */
  onChange(listener: () => void): void
  /** Called once if the service refuses (a key refused, a quota spent). */
  onError(listener: (error: Error) => void): void
  dispose(): void
}
