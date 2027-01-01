import type { GeoBounds } from "../GeoBounds.js"
import type { ImageryProvider, ImageryTexture } from "../ImageryProvider.js"
import { dataSourceById } from "../../../engine/source/DataSource.js"
import { IMAGERY_SOURCES } from "../../../modules/providers/terrain/terrainSources.js"
import { MapBackdrops } from "../../../modules/providers/terrain/MapBackdrops.js"
import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import { SnapshotPatches, type SnapshotPatch } from "./SnapshotPatches.js"

/** One tile as its source served it. */
interface SnapshotTile {
  bytes: Uint8Array
  type: string
}

/** The imagery annex once read: what `<recording>.imagery.zip` holds. */
export interface ImageryAnnexData {
  /** Parallel to patches. Null indicates no survey for that patch. */
  woodland?: (import("../Woodland.js").WoodlandGrid | null)[]
  takenOn: string
  /** Which of IMAGERY_SOURCES served the tiles: the one that is asked to stitch them again, with the same addresses. */
  source: string
  attribution: string
  patches: SnapshotPatch[]
  /** The observer map's annex (see SnapshotMapImagery): the ground its photograph was asked for, and at how many pixels. No patch then. */
  map?: SnapshotMapGround
  /** By the address they were asked at. */
  tiles: Map<string, SnapshotTile>
}

/** What the observer map asked its photograph for. */
export interface SnapshotMapGround {
  bounds: GeoBounds
  pixels: number
}

interface ImageryIndexFile {
  version: 1
  takenOn: string
  source: string
  attribution: string
  patches: SnapshotPatch[]
  map?: SnapshotMapGround
  tiles: Record<string, { file: string, type: string }>
}

/**
 * Every tile an imagery source is asked for, kept as it was served — what the imagery annex is made of.
 *
 * The tiles themselves rather than the picture stitched from them: the patches of a drive overlap by most of their ground, and the tiles they
 * share are kept once; and a tile is the source's own file, written again as it came, where a picture would be drawn and compressed again.
 */
export class TileRecorder {
  readonly tiles = new Map<string, SnapshotTile>()

  constructor(private readonly fetchImpl: typeof fetch = fetch.bind(globalThis)) {
  }

  readonly fetch: typeof fetch = async (input, init) => {
    const response = await this.fetchImpl(input, init)
    if (response.ok) {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
      const bytes = new Uint8Array(await response.clone().arrayBuffer())
      this.tiles.set(url, { bytes, type: response.headers.get("content-type") ?? "image/jpeg" })
    }
    return response
  }
}

/** The imagery annex: a zip of an `index.json` naming each tile by the address it was asked at, and the tiles. */
export class ImageryAnnex {
  static async encode(annex: ImageryAnnexData): Promise<Uint8Array> {
    const { zipSync, strToU8 } = await import("fflate")
    const files: import("fflate").Zippable = {}
    if (annex.woodland?.some(Boolean)) {
      files["woodland.json"] = [strToU8(JSON.stringify(annex.woodland)), { level: 6 }]
    }
    const tiles: ImageryIndexFile["tiles"] = {}
    let n = 0
    for (const [url, tile] of annex.tiles) {
      const file = `tiles/${n++}`
      files[file] = tile.bytes
      tiles[url] = { file, type: tile.type }
    }
    const index: ImageryIndexFile = { version: 1, takenOn: annex.takenOn, source: annex.source, attribution: annex.attribution, patches: annex.patches, map: annex.map, tiles }
    files["index.json"] = strToU8(JSON.stringify(index, null, 1))
    // A photograph is compressed already: stored, not deflated again for nothing.
    return zipSync(files, { level: 0 })
  }

  static decode(files: Record<string, Uint8Array>): ImageryAnnexData {
    const indexBytes = files["index.json"]
    if (!indexBytes) throw new Error("An imagery annex without its index")
    const index = JSON.parse(new TextDecoder().decode(indexBytes)) as ImageryIndexFile
    const tiles = new Map<string, SnapshotTile>()
    for (const [url, { file, type }] of Object.entries(index.tiles)) {
      const bytes = files[file]
      if (bytes) tiles.set(url, { bytes, type })
    }
    let woodland: ImageryAnnexData["woodland"]
    if (files["woodland.json"]) {
      try {
        const data = JSON.parse(new TextDecoder().decode(files["woodland.json"]))
        if (Array.isArray(data)) {
          // A single historical survey can cover an entire route.
          if (data.length === 1) woodland = index.patches.map(() => data[0])
          else if (data.length === index.patches.length) woodland = data
        }
      } catch {
        // A damaged optional layer does not invalidate the original imagery.
      }
    }
    return { woodland, takenOn: index.takenOn, source: index.source, attribution: index.attribution, patches: index.patches, map: index.map, tiles }
  }
}

/**
 * The photograph of the ground as it was frozen: the source that served it, stitching the tiles it served from the annex instead of asking for
 * them. A tile the annex does not hold is not asked for either: it answers as a tile that does not exist does (404), and the patch is then the
 * flat ground a refused photograph always gave.
 */
export class SnapshotImageryProvider implements ImageryProvider {
  private provider?: Promise<ImageryProvider>
  private attributionRead?: string

  constructor(private readonly annex: Promise<ImageryAnnexData>, private readonly attributionStated = "",
              private readonly fallbackWoodland?: import("../Woodland.js").WoodlandGrid) {
  }

  get attribution(): string {
    return this.attributionRead ?? this.attributionStated
  }

  async getImageryTexture(bounds: GeoBounds, resolution: { width: number; height: number }): Promise<ImageryTexture> {
    const provider = await (this.provider ??= this.annex.then(annex => {
      const credits = new Set(annex.woodland?.flatMap(g => g?.source && !annex.attribution.includes(g.source) ? [g.source] : []))
      this.attributionRead = [annex.attribution, ...credits].join(" · ")
      return dataSourceById(IMAGERY_SOURCES, annex.source).create(SnapshotImageryProvider.fetchFrom(annex.tiles))
    }))
    const texture = await provider.getImageryTexture(bounds, resolution)
    const { patches, woodland } = await this.annex
    if (!woodland && !this.fallbackWoodland) return texture
    const index = patches.findIndex(p => SnapshotPatches.sameBounds(SnapshotPatches.boundsOf(p), bounds))
    const grid = woodland?.[index] ?? this.fallbackWoodland
    return grid ? { ...texture, woodland: grid } : texture
  }

  /** A fetch answered from the tiles alone. */
  static fetchFrom(tiles: ReadonlyMap<string, SnapshotTile>): typeof fetch {
    return async input => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
      const tile = tiles.get(url)
      if (!tile) return new Response(null, { status: 404 })
      return new Response(tile.bytes as BlobPart, { status: 200, headers: { "content-type": tile.type } })
    }
  }
}

/**
 * The observer map's photograph as it was frozen (see Snapshots's `map`): the ground it was taken of, stitched again from the tiles its source
 * served, by that source, and asked of nobody.
 *
 * The map asks for nothing else while it reads this. Its ground is the box the annex was taken of, whatever the reader then does with the map:
 * a zoom into it shows the same photograph larger, and the ground beyond it, zoomed out, is left blank. Asking live for a sharper or a wider one
 * would be the request to a third party that freezing exists to spare. Only a reader who inspects the scene and takes the map past it has the
 * ground around it asked live, drawn under this one (see MapSurroundings).
 */
export class SnapshotMapImagery {
  private picture?: Promise<ImageryTexture>
  private attributionRead?: string

  constructor(private readonly annex: Promise<ImageryAnnexData>, private readonly attributionStated = "", private readonly backdrop?: SnapshotBackdrop) {
  }

  /** The years it dates from, when it is not today's photograph (see Snapshot.backdrop). */
  get period(): string | undefined {
    return this.backdrop?.period
  }

  /** Which backdrop it is of (see MapBackdrop.id), when it is not today's photograph. */
  get source(): string | undefined {
    return this.backdrop?.source
  }

  get attribution(): string {
    return this.attributionRead ?? this.attributionStated
  }

  /** The photograph, stitched once. Fails when the annex cannot be read or holds no map. */
  getImagery(): Promise<ImageryTexture> {
    return this.picture ??= this.annex.then(annex => {
      if (!annex.map) throw new Error("An imagery annex that holds no map")
      this.attributionRead = annex.attribution
      const kept = SnapshotImageryProvider.fetchFrom(annex.tiles)
      const provider = this.backdrop ? MapBackdrops.imageryOf(this.backdrop, kept) : dataSourceById(IMAGERY_SOURCES, annex.source).create(kept)
      if (!provider) throw new Error(`Unknown map backdrop ${this.backdrop?.source}`)
      return provider.getImageryTexture(annex.map.bounds, { width: annex.map.pixels, height: annex.map.pixels })
    })
  }
}
