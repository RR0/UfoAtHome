import { ObserverMapsStated, type ObserverMapSource } from "../../../engine/model/ObserverMaps.js"
import type { SnapshotBackdrop } from "../../../engine/model/Snapshots.js"
import type { MapBackdrop, MapProvider } from "../../../render/MapBackdrop.js"
import type { ImageryProvider } from "../../../render3d/terrain/ImageryProvider.js"
import { XyzImageryProvider } from "./XyzImageryProvider.js"

/** A map described by the address of its tiles, by a recording (see ObserverMaps.sources) or by a module's manifest (see ModuleManifest). */
export class StatedMap implements MapBackdrop {
  readonly period: string
  readonly imagery: ImageryProvider

  constructor(readonly stated: ObserverMapSource, readonly id: string, fetchImpl?: typeof fetch) {
    this.period = [stated.name, stated.period].filter(Boolean).join(", ")
    this.imagery = new XyzImageryProvider({
      tileUrlTemplate: stated.tiles, attribution: stated.credit, maxZoom: stated.maxZoom ?? ObserverMapsStated.MAX_ZOOM, gaps: true, fetchImpl
    })
  }

  /** Its author vouches for it. */
  async covers(): Promise<boolean> {
    return true
  }
}

/** The maps described so by one author, as a source of maps like any other: those of a recording, or one of a module. */
export class StatedMaps implements MapProvider {
  /** What the maps of a recording are named under: no source of the extension point has it, for theirs are the recording's own. */
  static readonly RECORDING = "recording"

  private readonly maps: StatedMap[]

  /** One whose address is still being typed is not offered. */
  constructor(stated: readonly ObserverMapSource[] | undefined, readonly id: string = StatedMaps.RECORDING, private readonly fetchImpl?: typeof fetch) {
    this.maps = (stated ?? []).filter(source => source.name && XyzImageryProvider.isTemplate(source.tiles))
      .map(source => new StatedMap(source, `${id}:${source.id}`, fetchImpl))
  }

  async at(): Promise<StatedMap[]> {
    return this.maps
  }

  /** The one stated under this id. */
  of(stated: string | undefined): StatedMap | undefined {
    return this.maps.find(map => map.stated.id === stated)
  }

  kept({ source, stated }: SnapshotBackdrop): ImageryProvider | undefined {
    return stated ? new StatedMap(stated, source, this.fetchImpl).imagery : this.maps.find(map => map.id === source)?.imagery
  }
}
