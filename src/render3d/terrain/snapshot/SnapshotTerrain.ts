import type { Snapshots, HeldGroup } from "../../../engine/model/Snapshots.js"
import { SnapshotGroups } from "../../../engine/model/Snapshots.js"
import type { TerrainProviders } from "../defaultTerrainProviders.js"
import type { RoadWay } from "../RoadProvider.js"
import type { WaterSurface } from "../WaterProvider.js"
import type { CropField } from "../CropProvider.js"
import type { RailwayLine } from "../RailwayProvider.js"
import { SnapshotAnnexes } from "./SnapshotAnnexes.js"
import { SnapshotPatches, type SnapshotPatch } from "./SnapshotPatches.js"
import { SnapshotElevationProvider, ReliefAnnex } from "./ReliefAnnex.js"
import { SnapshotImageryProvider, SnapshotMapImagery, ImageryAnnex } from "./ImageryAnnex.js"
import { SnapshotCropProvider, SnapshotRailwayProvider, SnapshotRoadProvider, SnapshotWaterProvider, type VectorAnnexData } from "./VectorAnnex.js"

/**
 * The ground of a recording that carries its own (see Snapshots): each group it froze read from its annex, each other one asked of `live`.
 *
 * A group read from its annex asks nobody for anything, whatever the observer does: a patch it was not taken for has no relief, no roads, no
 * photograph, rather than one asked for live. That is what freezing means, and what a scene built where the annexes hold the ground never meets
 * (see SnapshotPatches).
 */
export class SnapshotTerrain {
  /** Fetch only the frozen terrain bytes the next playback will use. No unzip,
   * JSON decoding, live survey, mesh building or GPU work while another scene plays.
   * The normal providers reuse these exact bytes through SnapshotAnnexes. */
  static async preload(snapshots: Snapshots | undefined, documentUrl: string | undefined): Promise<void> {
    await Promise.all((["relief", "imagery", "roads", "water", "railways", "crops"] as const).map(async name => {
      const group = SnapshotGroups.held(snapshots, name)
      if (!group) return
      const playback = (name === "roads" || name === "railways") && group.playbackSrc
      const read = (src: string) => SnapshotAnnexes.preload(SnapshotAnnexes.address(src, documentUrl))
      try {
        if (playback) await read(playback).catch(() => read(group.src))
        else await read(group.src)
      } catch {
        // Speculative failure is never a scene failure; the provider retries on use.
      }
    }))
  }

  /** `live` itself when nothing of the ground is frozen, so that a scene given it has nothing to rebuild. */
  static providers(snapshots: Snapshots | undefined, documentUrl: string | undefined, live: TerrainProviders): TerrainProviders {
    const held = (name: "relief" | "imagery" | "roads" | "water" | "railways" | "crops") => SnapshotGroups.held(snapshots, name)
    const relief = held("relief"), imagery = held("imagery"), roads = held("roads"), water = held("water"), railways = held("railways"), crops = held("crops")
    const woodland = !snapshots?.live ? snapshots?.woodland : undefined
    if (!relief && !imagery && !roads && !water && !railways && !crops) return woodland ? { ...live, woodland } : live
    const address = (group: HeldGroup) => SnapshotAnnexes.address(group.src, documentUrl)
    const lists: Promise<readonly SnapshotPatch[]>[] = []
    const providers: TerrainProviders = { ...live }
    if (woodland && !imagery) providers.woodland = woodland
    if (relief) {
      const annex = SnapshotAnnexes.zip(address(relief)).then(files => ReliefAnnex.decode(files))
      providers.elevation = new SnapshotElevationProvider(annex)
      lists.push(annex.then(data => data.patches))
    }
    if (imagery) {
      if (snapshots?.imagery?.woodland) providers.woodland = snapshots.imagery.woodland
      const annex = SnapshotAnnexes.zip(address(imagery)).then(files => ImageryAnnex.decode(files))
      providers.imagery = new SnapshotImageryProvider(annex, imagery.attribution, woodland)
      lists.push(annex.then(data => data.patches))
    }
    const network = <T>(group: HeldGroup) => {
      const full = () => SnapshotAnnexes.json<VectorAnnexData<T>>(address(group))
      return group.playbackSrc
        ? SnapshotAnnexes.json<VectorAnnexData<T>>(SnapshotAnnexes.address(group.playbackSrc, documentUrl)).catch(full)
        : full()
    }
    if (roads?.playbackSrc || railways?.playbackSrc) {
      providers.explore = () => ({
        ...(roads?.playbackSrc && { roads: new SnapshotRoadProvider(SnapshotAnnexes.json(address(roads)), roads.attribution) }),
        ...(railways?.playbackSrc && { railways: new SnapshotRailwayProvider(SnapshotAnnexes.json(address(railways)), railways.attribution) })
      })
    }
    if (roads) {
      const annex = network<RoadWay>(roads)
      providers.roads = new SnapshotRoadProvider(annex, roads.attribution)
      lists.push(annex.then(data => data.patches))
    }
    if (water) {
      const annex = SnapshotAnnexes.json<VectorAnnexData<WaterSurface>>(address(water))
      providers.water = new SnapshotWaterProvider(annex, water.attribution)
      lists.push(annex.then(data => data.patches))
    }
    if (railways) {
      const annex = network<RailwayLine>(railways)
      providers.railways = new SnapshotRailwayProvider(annex, railways.attribution)
      lists.push(annex.then(data => data.patches))
    }
    if (crops) {
      const annex = SnapshotAnnexes.json<VectorAnnexData<CropField>>(address(crops))
      providers.crops = new SnapshotCropProvider(annex, crops.attribution)
      lists.push(annex.then(data => data.patches))
    }
    // The first annex that could be read says where the patches are: they were all taken for the same ones (see TerrainSnapshotTaker).
    providers.patches = new SnapshotPatches(SnapshotTerrain.firstRead(lists))
    return providers
  }

  /** The observer map's photograph, read from the annex of the `map` group. */
  static map(group: HeldGroup, documentUrl: string | undefined): SnapshotMapImagery {
    const annex = SnapshotAnnexes.zip(SnapshotAnnexes.address(group.src, documentUrl)).then(files => ImageryAnnex.decode(files))
    return new SnapshotMapImagery(annex, group.attribution, group.backdrop)
  }

  private static async firstRead(lists: Promise<readonly SnapshotPatch[]>[]): Promise<readonly SnapshotPatch[]> {
    for (const list of lists) {
      try {
        const patches = await list
        if (patches.length > 0) return patches.map(({ lat, lng, radiusM, far }) => ({ lat, lng, radiusM, ...(far ? { far } : {}) }))
      } catch {
        // This annex could not be read: the next may.
      }
    }
    return []
  }
}
