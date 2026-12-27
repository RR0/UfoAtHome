import type { DataSource } from "../../../engine/source/DataSource.js"
import type { MapProvider } from "../../../render/MapBackdrop.js"
import { ModuleRegistry } from "../../ModuleRegistry.js"
import { IgnHistoricalImagery, IgnHistoricalMaps } from "./IgnHistoricalImagery.js"
import { UsgsHistoricalMaps, UsgsSheet } from "./UsgsHistoricalMaps.js"

/** Every source of the maps and photographs of other times the witness's map can be drawn on, beside today's photograph (see IMAGERY_SOURCES). */
export const MAP_SOURCES: DataSource<MapProvider>[] = ModuleRegistry.point("maps").provide(ModuleRegistry.BUILT_IN, [
  {
    id: IgnHistoricalImagery.ID,
    name: "IGN BD ORTHO Historique",
    credit: "© IGN (Licence Ouverte 2.0)",
    creditUrl: "https://geoservices.ign.fr/bdortho",
    create: fetchImpl => new IgnHistoricalMaps(fetchImpl)
  },
  {
    id: UsgsSheet.ID,
    name: "USGS Historical Topographic Maps",
    credit: "Historical Topographic Map Collection, U.S. Geological Survey, Esri",
    creditUrl: "https://www.usgs.gov/programs/national-geospatial-program/historical-topographic-maps-preserving-past",
    create: fetchImpl => new UsgsHistoricalMaps(fetchImpl)
  }
])
