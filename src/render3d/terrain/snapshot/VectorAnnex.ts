import type { GeoBounds } from "../GeoBounds.js"
import type { RoadProvider, RoadWay } from "../RoadProvider.js"
import type { WaterProvider, WaterSurface } from "../WaterProvider.js"
import type { CropField, CropProvider } from "../CropProvider.js"
import type { RailwayLine, RailwayProvider } from "../RailwayProvider.js"
import { SnapshotPatches, type SnapshotPatch } from "./SnapshotPatches.js"

/** What was laid on one patch: its ways, its water or its tracks. */
export interface SnapshotVectorPatch<T> extends SnapshotPatch {
  items: T[]
}

/** A patch of a version 2 annex: which of the annex's items lie on it, by their place in its list. */
export interface SnapshotVectorPatchRef extends SnapshotPatch {
  at: number[]
}

/**
 * A roads, water, railways or crops annex (`<recording>.roads.json`…): plain JSON, as the archives of public/roads are, so that what a recording
 * stands on can be read by anybody who opens it.
 *
 * Version 2 holds each item once, and each patch the places of its own in that list. A recording whose eye rises or falls is played on patches
 * nested one in the other (Lubbock's Hart, from 2 m to the ground: seventeen, from 4.6 km down to 900 m), and version 1, which held every
 * patch's items whole, held the same streets up to seventeen times: 19.6 MB, 1.3 MB of them different.
 */
export type VectorAnnexData<T> = VectorAnnexV1<T> | VectorAnnexV2<T>

interface VectorAnnexHead {
  takenOn: string
  attribution: string
  /** For roads and railways: whether they are today's (see RoadProvider.contemporary), which freezing them does not change. */
  contemporary?: boolean
}

export interface VectorAnnexV1<T> extends VectorAnnexHead {
  version: 1
  patches: SnapshotVectorPatch<T>[]
}

export interface VectorAnnexV2<T> extends VectorAnnexHead {
  version: 2
  items: T[]
  patches: SnapshotVectorPatchRef[]
}

export class VectorAnnex {
  /** An annex holding each item of `patches` once (version 2): two items alike to the last field are one. */
  static of<T>(head: VectorAnnexHead, patches: readonly SnapshotVectorPatch<T>[]): VectorAnnexV2<T> {
    const items: T[] = []
    const placeOf = new Map<string, number>()
    const refs = patches.map(({ items: own, ...patch }) => ({
      ...patch,
      at: own.map(item => {
        const key = JSON.stringify(item)
        let place = placeOf.get(key)
        if (place === undefined) {
          place = items.push(item) - 1
          placeOf.set(key, place)
        }
        return place
      })
    }))
    return { version: 2, ...head, items, patches: refs }
  }

  /** The patches of an annex of either version, each with its items. */
  static patchesOf<T>(annex: VectorAnnexData<T>): SnapshotVectorPatch<T>[] {
    if (annex.version === 1) return annex.patches
    return annex.patches.map(({ at, ...patch }) => ({ ...patch, items: at.map(place => annex.items[place]) }))
  }
}

/** The items of the patch asked for, of an annex still on its way. */
class SnapshotVectorReader<T> {
  attributionRead?: string
  contemporaryRead?: boolean

  /**
   * `within`, when an item can be told inside a square: what a square inside a patch taken wider holds, its items that reach into it. So a scene that
   * asks less round the same place than it did when the snapshot was taken (see TerrainReach.ROADS_SEEN_M) still finds it.
   */
  constructor(private readonly annex: Promise<VectorAnnexData<T>>, private readonly within?: (item: T, bounds: GeoBounds) => boolean) {
  }

  /** What the patch of `bounds` holds, and nothing for a square no patch was taken for: nobody else is asked. */
  async itemsFor(bounds: GeoBounds): Promise<T[]> {
    const annex = await this.annex
    this.attributionRead = annex.attribution
    this.contemporaryRead = annex.contemporary
    // Resolve only the requested patch. A long drive may have dozens of overlapping lists.
    const patches = annex.patches
    const same = patches.find(patch => SnapshotPatches.sameBounds(SnapshotPatches.boundsOf(patch), bounds))
    const within = this.within
    const patch = same ?? (within && patches.find(p => SnapshotPatches.contains(SnapshotPatches.boundsOf(p), bounds)))
    if (!patch) return []
    const selected = annex.version === 2 ? annex.items : []
    const items = "items" in patch ? patch.items : patch.at.map(i => selected[i])
    return same || !within ? items : items.filter(item => within(item, bounds))
  }
}

export class SnapshotRoadProvider implements RoadProvider {
  readonly fixedPatches = true
  private readonly reader: SnapshotVectorReader<RoadWay>

  constructor(annex: Promise<VectorAnnexData<RoadWay>>, private readonly attributionStated = "") {
    this.reader = new SnapshotVectorReader(annex, (way, bounds) => SnapshotPatches.touches(way.points, bounds))
  }

  get attribution(): string {
    return this.reader.attributionRead ?? this.attributionStated
  }

  get contemporary(): boolean {
    return this.reader.contemporaryRead ?? true
  }

  getRoads(bounds: GeoBounds): Promise<RoadWay[]> {
    return this.reader.itemsFor(bounds)
  }
}

export class SnapshotWaterProvider implements WaterProvider {
  private readonly reader: SnapshotVectorReader<WaterSurface>

  constructor(annex: Promise<VectorAnnexData<WaterSurface>>, private readonly attributionStated = "") {
    this.reader = new SnapshotVectorReader(annex, (surface, bounds) => surface.rings.some(ring => SnapshotPatches.touches(ring, bounds)))
  }

  get attribution(): string {
    return this.reader.attributionRead ?? this.attributionStated
  }

  getWater(bounds: GeoBounds): Promise<WaterSurface[]> {
    return this.reader.itemsFor(bounds)
  }
}

export class SnapshotRailwayProvider implements RailwayProvider {
  private readonly reader: SnapshotVectorReader<RailwayLine>

  constructor(annex: Promise<VectorAnnexData<RailwayLine>>, private readonly attributionStated = "") {
    this.reader = new SnapshotVectorReader(annex, (line, bounds) => SnapshotPatches.touches(line.points, bounds))
  }

  get attribution(): string {
    return this.reader.attributionRead ?? this.attributionStated
  }

  get contemporary(): boolean {
    return this.reader.contemporaryRead ?? true
  }

  getRailways(bounds: GeoBounds): Promise<RailwayLine[]> {
    return this.reader.itemsFor(bounds)
  }
}

export class SnapshotCropProvider implements CropProvider {
  private readonly reader: SnapshotVectorReader<CropField>

  constructor(annex: Promise<VectorAnnexData<CropField>>, private readonly attributionStated = "") {
    this.reader = new SnapshotVectorReader(annex, (field, bounds) => field.rings.some(ring => SnapshotPatches.touches(ring, bounds)))
  }

  get attribution(): string {
    return this.reader.attributionRead ?? this.attributionStated
  }

  /** Of the year asked only: an observation moved to another year since has no crop kept, and says none. */
  async getCrops(bounds: GeoBounds, year: number): Promise<CropField[]> {
    return (await this.reader.itemsFor(bounds)).filter(field => field.year === year)
  }
}
