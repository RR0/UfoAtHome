import type { ElevationProvider } from "./ElevationProvider.js"
import type { ImageryProvider } from "./ImageryProvider.js"
import type { RoadProvider } from "./RoadProvider.js"
import type { WaterProvider } from "./WaterProvider.js"
import type { RailwayProvider } from "./RailwayProvider.js"
import type { CropProvider } from "./CropProvider.js"
import type { TerrainPatchIndex } from "./snapshot/SnapshotPatches.js"
import { AwsTerrariumElevationProvider } from "../../modules/providers/terrain/AwsTerrariumElevationProvider.js"
import { IgnMntElevationProvider } from "../../modules/providers/terrain/IgnMntElevationProvider.js"
import { FirstElevationThatAnswers } from "./FirstElevationThatAnswers.js"
import { EsriWorldImageryProvider } from "../../modules/providers/terrain/EsriWorldImageryProvider.js"
import { OverpassRoadProvider } from "../../modules/providers/terrain/OverpassRoadProvider.js"
import { ArchivedRoadProvider } from "../../modules/providers/terrain/ArchivedRoadProvider.js"
import { IgnTopoRoadProvider } from "../../modules/providers/terrain/IgnTopoRoadProvider.js"
import { RegionalRoadProvider } from "../../modules/providers/terrain/RegionalRoadProvider.js"
import { IgnTopoWaterProvider } from "../../modules/providers/terrain/IgnTopoWaterProvider.js"
import { OverpassWaterProvider } from "../../modules/providers/terrain/OverpassWaterProvider.js"
import { RegionalWaterProvider } from "../../modules/providers/terrain/RegionalWaterProvider.js"
import { ArchivedWaterProvider } from "../../modules/providers/terrain/ArchivedWaterProvider.js"
import { CachedRoadProvider } from "../../modules/providers/terrain/CachedRoadProvider.js"
import { CachedWaterProvider } from "../../modules/providers/terrain/CachedWaterProvider.js"
import { IgnTopoRailwayProvider } from "../../modules/providers/terrain/IgnTopoRailwayProvider.js"
import { OverpassRailwayProvider } from "../../modules/providers/terrain/OverpassRailwayProvider.js"
import { RegionalRailwayProvider } from "../../modules/providers/terrain/RegionalRailwayProvider.js"
import { CachedRailwayProvider } from "../../modules/providers/terrain/CachedRailwayProvider.js"
import { ArchivedRailwayProvider } from "../../modules/providers/terrain/ArchivedRailwayProvider.js"
import { RpgCropProvider } from "../../modules/providers/terrain/RpgCropProvider.js"

export interface TerrainProviders {
  elevation: ElevationProvider
  imagery: ImageryProvider
  woodland?: import("./Woodland.js").WoodlandGrid
  /** Optional, and absent is a real answer: a scene with no road provider draws no roads, which is
   * what every scene did before this existed. */
  roads?: RoadProvider
  /** Optional, as the roads are: a scene with no water provider has its rivers as dry troughs in the relief (see WaterSystem). */
  water?: WaterProvider
  /** Optional, as the roads are: a scene with no railway provider draws no tracks (see RailwaySystem). */
  railways?: RailwayProvider
  /** Optional, as the roads are: a scene with no crop provider has its fields as the photograph shows them (see CropSystem). */
  crops?: CropProvider
  /**
   * Where the patches are built, when what they hold was frozen (see SnapshotTerrain): on the patches that were, so that every request is one the
   * annexes answer. Absent is wherever the observer is, as always.
   */
  patches?: TerrainPatchIndex
  /** Load the full frozen surveys on the first look away from the recorded view. */
  explore?: () => { roads?: RoadProvider, railways?: RailwayProvider }
}

/**
 * The single composition point choosing which concrete providers back the terrain — see
 * ElevationProvider/ImageryProvider's doc comments. Swapping to a different provider (e.g. a
 * future paid/keyed one) means editing only this function; SceneRenderer/TerrainMeshBuilder never
 * reference a concrete provider class.
 */
export function defaultTerrainProviders(): TerrainProviders {
  return { elevation: defaultElevationProvider(), imagery: defaultImageryProvider(), roads: defaultRoadProvider(), water: defaultWaterProvider(), railways: defaultRailwayProvider(),
    crops: defaultCropProvider() }
}

/**
 * The relief half on its own: the IGN's bare-earth model in France (the laser's, then the older survey's), the worldwide one wherever the IGN does not answer.
 *
 * In that order because the worldwide relief is a model of the SURFACE at fifteen metres to the pixel, off by a metre or two near an observer and by
 * five to twenty where there is forest or a road on an embankment (measured against the laser at Saint-Lô, Maffliers and Silly-le-Long).
 */
export function defaultElevationProvider(): ElevationProvider {
  return new FirstElevationThatAnswers(new IgnMntElevationProvider(), new AwsTerrariumElevationProvider())
}

/**
 * The imagery half on its own — for the callers that want a photograph of the ground and nothing
 * else, which is what the observer map (see ObserverMapRenderer) is.
 *
 * Here rather than in the map, so the choice of provider stays in this one file and the map gets
 * whatever the terrain gets: the two are pictures of the same ground, and a reader comparing them
 * should not be looking at two different surveys.
 */
export function defaultImageryProvider(): ImageryProvider {
  return new EsriWorldImageryProvider()
}

/**
 * The roads half on its own: what UFO@home has already frozen for the cases it publishes, and a
 * live Overpass query for the ground it has not.
 *
 * The live source is the IGN's map in France (it names its roads, and answers) and OpenStreetMap elsewhere (see RegionalRoadProvider).
 *
 * In that order, and not the other way round. Overpass is free and donated, and a published player
 * cannot put a query in front of every reader of a case dossier — it answered 429 and 504 the first
 * time a page with several scenes asked. The archive serves the published cases without asking
 * anybody for anything; the live source is for the editor, where one person is waiting for one
 * square of ground nobody has published yet; each answer kept a month (see CachedRoadProvider), so that the editor asks it once.
 */
export function defaultRoadProvider(): RoadProvider {
  return new ArchivedRoadProvider({ fallback: new CachedRoadProvider(new RegionalRoadProvider(new IgnTopoRoadProvider(), new OverpassRoadProvider())) })
}

/**
 * The water half on its own: what UFO@home has frozen for the cases it publishes, and for any other place the IGN's map in France and
 * OpenStreetMap elsewhere (see RegionalWaterProvider), each answer kept a month (see CachedWaterProvider). In that order for the reason the roads
 * are (see defaultRoadProvider): a published scene asks Overpass nothing.
 */
export function defaultWaterProvider(): WaterProvider {
  return new ArchivedWaterProvider({ fallback: new CachedWaterProvider(new RegionalWaterProvider(new IgnTopoWaterProvider(), new OverpassWaterProvider())) })
}

/**
 * The railways half on its own: what UFO@home has frozen for the cases it publishes, and for any other place the IGN's map in France and
 * OpenStreetMap elsewhere (see RegionalRailwayProvider), each answer kept a month and given again when the live source fails (see
 * CachedRailwayProvider). In that order for the reason the roads are (see defaultRoadProvider): a published scene asks Overpass nothing.
 */
export function defaultRailwayProvider(): RailwayProvider {
  return new ArchivedRailwayProvider({ fallback: new CachedRailwayProvider(new RegionalRailwayProvider(new IgnTopoRailwayProvider(), new OverpassRailwayProvider())) })
}

/** The crops half on its own: France's register, year by year. No other country's is read yet, and elsewhere the ground stays as photographed. */
export function defaultCropProvider(): CropProvider {
  return new RpgCropProvider()
}
