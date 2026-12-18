import { geoToLocalMeters } from "./GeoProjection.js"

import type { WoodlandGrid } from "../../engine/model/Snapshots.js"
export type { WoodlandGrid } from "../../engine/model/Snapshots.js"

export function woodlandAt(grid: WoodlandGrid, lat: number, lng: number) {
  const { rows, cellM } = grid
  if (!Array.isArray(rows) || !rows.length || rows.length > 1024 || !Number.isFinite(cellM) || cellM <= 0 ||
    !Number.isFinite(grid.lat) || !Number.isFinite(grid.lng) || !grid.source || !Number.isInteger(grid.year) ||
    !rows.every(row => typeof row === "string" && row.length === rows.length * 2 && /^[0-9a-f]+$/i.test(row))) return
  const side = rows.length
  const cells = new Uint8Array(side * side)
  // Decode the validated hexadecimal rows without allocating a string
  // per cell on the first frame of a zoom.
  const nibble = (code: number) => code <= 57 ? code - 48 : (code | 32) - 87
  let index = 0
  for (const row of rows) {
    for (let j = 0; j < row.length; j += 2) {
      const cover = nibble(row.charCodeAt(j)) * 16 + nibble(row.charCodeAt(j + 1))
      cells[index++] = cover <= 100 ? cover : 0
    }
  }
  if (!cells.some(value => value >= 20)) return
  const offset = geoToLocalMeters(lat, lng, grid.lat, grid.lng)
  return (east: number, south: number, radius: number) => {
    const x = (east + offset.x) / cellM + side / 2
    const z = (south + offset.z) / cellM + side / 2
    const r = radius / cellM
    if (x - r < 0 || z - r < 0 || x + r >= side || z + r >= side) return false
    // Require coverage throughout the bounding square. Thin sparse stands
    // deterministically without changing the placement of adjacent bouquets.
    let min = 100
    for (let b = Math.floor(z - r); b <= Math.floor(z + r); b++) {
      for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) {
        min = Math.min(min, cells[b * side + a])
        if (min < 20) return false
      }
    }
    const hash = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
    return hash - Math.floor(hash) < min / 100
  }
}
