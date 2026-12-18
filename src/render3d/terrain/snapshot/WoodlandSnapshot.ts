import type { Snapshots, WoodlandGrid } from "../../../engine/model/Snapshots.js"
import type { SnapshotPatch } from "./SnapshotPatches.js"

const us = "https://imagery.geoplatform.gov/iipp/rest/services/Vegetation/USFS_EDW_NLCD_TCC_CONUS/ImageServer"
const world = "https://ic.imagery1.arcgis.com/arcgis/rest/services/Sentinel2_10m_LandCover/ImageServer"
type Layer = { url: string, year: number, id: number }
const inUS = ({ lat, lng }: SnapshotPatch) => lat > 24 && lat < 50 && lng > -125 && lng < -66

async function catalogue(url: string): Promise<Layer[]> {
  const fields = url === us ? "objectid,beginyear" : "OBJECTID,Year"
  const response = await fetch(url + "/query?where=1%3D1&outFields=" + fields + "&returnGeometry=false&f=json",
    { signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer" })
  if (!response.ok) throw Error(response.statusText)
  const data = await response.json() as { features: { attributes: Record<string, number> }[] }
  if (!Array.isArray(data.features)) return []
  return data.features.map(({ attributes: a }) => ({ url, year: a.beginyear ?? a.Year, id: a.objectid ?? a.OBJECTID }))
    .filter(a => Number.isInteger(a.year) && Number.isInteger(a.id))
}

export function nearestLayers(layers: Layer[], year?: number): Layer[] {
  const gap = (a: Layer) => year === undefined ? -a.year : Math.abs(a.year - year)
  const sorted = [...layers].sort((a, b) => gap(a) - gap(b) || a.year - b.year || Number(b.url === us) - Number(a.url === us))
  return sorted.filter((a, i) => sorted.findIndex(b => b.url === a.url) === i)
}

export function coverRows(values: Uint8Array, side: number, percent: boolean): string[] | undefined {
  const rows = []
  let valid = false
  for (let y = 0; y < side; y++) {
    let row = ""
    for (let x = 0; x < side; x++) {
      const v = values[y * side + x]
      // Unknown pixels and clouds cannot establish the presence of trees.
      const cover = percent ? (v <= 100 ? v : 255) : v === 2 ? 100 : [1, 4, 5, 7, 8, 9, 11].includes(v) ? 0 : 255
      if (cover <= 100) valid = true
      row += cover.toString(16).padStart(2, "0")
    }
    rows.push(row)
  }
  return valid ? rows : undefined
}

async function sample({ lat, lng, radiusM }: SnapshotPatch, { url, year, id }: Layer): Promise<WoodlandGrid | undefined> {
  const percent = url === us
  const cellM = percent ? 30 : 10
  // Bound memory without expanding a single classified pixel across a large distant slope.
  const side = Math.min(1024, 2 * Math.ceil(radiusM / cellM))
  const rad = Math.PI / 180
  const half = side * cellM / 2 / Math.cos(lat * rad)
  const x = 6378137 * lng * rad, y = 6378137 * Math.asinh(Math.tan(lat * rad))
  const query = new URLSearchParams({
    bbox: [x - half, y - half, x + half, y + half].map(n => n.toFixed(3)).join(","),
    bboxSR: "3857", imageSR: "3857", size: [side, side].join(","), format: "tiff", pixelType: "U8",
    interpolation: "RSP_NearestNeighbor", f: "image",
    mosaicRule: JSON.stringify({ mosaicMethod: "esriMosaicLockRaster", lockRasterIds: [id] }),
    renderingRule: JSON.stringify({ rasterFunction: "None" })
  })
  const response = await fetch(url + "/exportImage?" + query, { signal: AbortSignal.timeout(15000), referrerPolicy: "no-referrer" })
  if (!response.ok) throw Error(response.statusText)
  const { fromArrayBuffer } = await import("geotiff")
  const image = await (await fromArrayBuffer(await response.arrayBuffer())).getImage()
  if (image.getWidth() !== side || image.getHeight() !== side || image.getSamplesPerPixel() !== 1) return
  const [values] = await image.readRasters({ interleave: false })
  if (!(values instanceof Uint8Array)) return
  const rows = coverRows(values, side, percent)
  const credit = percent ? "USFS NLCD TCC" : "Sentinel-2 Land Cover © Impact Observatory, Microsoft, Esri (CC BY 4.0), trees class"
  if (rows) return { lat, lng, cellM, year, source: credit + " " + year, rows }
}

/** Reuse a dated decor survey only for the same ground and observation. */
export function coversPatch(grid: Snapshots["woodland"], patch: SnapshotPatch, year?: number): grid is WoodlandGrid {
  return !!grid && grid.lat === patch.lat && grid.lng === patch.lng &&
    grid.rows.length * grid.cellM >= 2 * patch.radiusM &&
    (grid.observationYear === undefined ? grid.year === year : grid.observationYear === (year ?? null))
}

/** Only at capture. An unavailable cover service must never prevent saving the photograph. */
export async function freezeWoodland(patches: readonly SnapshotPatch[], year?: number,
  options: { saved?: Snapshots["woodland"], current?: () => boolean } = {}): Promise<(WoodlandGrid | null)[]> {
  const grids = patches.map(p => coversPatch(options.saved, p, year) ? options.saved : null)
  if (grids.every(Boolean)) return grids
  const layers = (await Promise.all((patches.some(inUS) ? [us, world] : [world]).map(url =>
    catalogue(url).catch(error => { console.warn("Woodland catalogue unavailable", error); return [] })))).flat()
  let next = 0
  async function worker() {
    while (next < patches.length) {
      const i = next++, patch = patches[i]
      if (grids[i]) continue
      for (const layer of nearestLayers(layers.filter(l => l.url !== us || inUS(patch)), year)) {
        try {
          if (options.current && !options.current()) return
          const grid = await sample(patch, layer)
          if (grid) {
            grids[i] = grid
            break
          }
        } catch (error) {
          console.warn("Woodland unavailable", error)
        }
      }
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return grids
}
