import { ModuleRegistry } from "../../ModuleRegistry.js"
import type { DataSource } from "../../../engine/source/DataSource.js"
import { SourceCredentials } from "../../../engine/source/SourceCredentials.js"
import type { PlaceMesh, PlaceMeshProvider } from "../../../render3d/terrain/PlaceMeshProvider.js"

const GOOGLE_PHOTOREALISTIC_ID = "google-photorealistic"

export class PlaceMeshSources {
  static readonly NONE_ID = "none"

  /** Where the decoder of the tiles' compressed geometry is served: beside the page, as the models are (see public/draco). */
  static dracoPath(): string {
    return typeof location === "undefined" ? "/draco/" : new URL("/draco/", location.href).href
  }
}

/**
 * Google's tiles, on the reader's own key of the Map Tiles API: the key is theirs, held by the page until it is reloaded (see
 * SourceCredentials), never one shipped in a page for others to use. The terms of the Map Tiles API forbid keeping the tiles (no cache
 * beyond the session, no snapshot, no export) and ask for Google and the data providers to be credited wherever they are shown: the
 * mesh is never frozen into a recording, and its credit is the scene's own attribution while it is on screen.
 *
 * The renderer and its plugins (some 200 kB) are imported only when a reader opens it.
 */
class GooglePhotorealisticProvider implements PlaceMeshProvider {
  readonly attribution = "Google"

  async open(): Promise<PlaceMesh> {
    const token = SourceCredentials.of(GOOGLE_PHOTOREALISTIC_ID)
    if (!token) throw new Error("A key of Google's Map Tiles API is needed")
    const { GooglePhotorealisticPlaceMesh } = await import("./GooglePhotorealisticPlaceMesh.js")
    return new GooglePhotorealisticPlaceMesh(token, PlaceMeshSources.dracoPath())
  }
}

/** Nothing streamed: the relief and its imagery, as every scene had until there was a choice. */
class NoPlaceMesh implements PlaceMeshProvider {
  readonly attribution = ""

  async open(): Promise<PlaceMesh | undefined> {
    return undefined
  }
}

/**
 * Every mesh of the place a scene can be drawn with instead of its relief and imagery (see PlaceMeshProvider). The first is the default:
 * none, since every other needs a key.
 */
export const PLACE_MESH_SOURCES: DataSource<PlaceMeshProvider>[] = ModuleRegistry.point("placeMesh").provide(ModuleRegistry.BUILT_IN, [
  {
    id: PlaceMeshSources.NONE_ID,
    name: "—",
    credit: "Relief and imagery of the sources chosen",
    creditUrl: "https://ufoathome.org/docs/format/",
    create: () => new NoPlaceMesh()
  },
  {
    id: GOOGLE_PHOTOREALISTIC_ID,
    name: "Google Photorealistic 3D Tiles",
    credit: "Google, on your own key of the Map Tiles API",
    creditUrl: "https://developers.google.com/maps/documentation/tile/policies",
    keyUrl: "https://console.cloud.google.com/google/maps-apis/credentials",
    create: () => new GooglePhotorealisticProvider()
  }
])
