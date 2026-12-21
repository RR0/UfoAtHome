import type { BufferGeometry } from "three"

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** The same triangle and interpolation for scene queries and detached railway preparation. */
export function heightGridOf(position: ReturnType<BufferGeometry["getAttribute"]>, version: number) {
  const side = Math.round(Math.sqrt(position.count))
  if (side < 2 || side * side !== position.count) return { position, version, sample: () => 0 }
  // The grid runs west to east along a row and north to south down the columns (see
  // TerrainMeshBuilder), so its own two extreme vertices give the whole mapping.
  const west = position.getX(0)
  const east = position.getX(side - 1)
  const north = position.getZ(0)
  const south = position.getZ((side - 1) * side)
  const sample = (x: number, z: number) => {
    // Clamped to the patch rather than refused outside it. The refusal was harmless while the whole
    // world sat at zero and it stopped being so the moment the ground carried a real height: on
    // Zamora's drive the mesa climbs thirty-two metres, and a shack half a kilometre past the
    // patch's edge would have been dropped thirty-two metres into the air below him. The nearest
    // ground the patch actually holds is the best answer available, and it is continuous.
    const col = clamp(((x - west) / (east - west)) * (side - 1), 0, side - 1)
    const row = clamp(((z - north) / (south - north)) * (side - 1), 0, side - 1)
    if (!Number.isFinite(col) || !Number.isFinite(row)) return 0
    const col0 = Math.min(Math.floor(col), side - 2)
    const row0 = Math.min(Math.floor(row), side - 2)
    const fx = col - col0
    const fz = row - row0
    // Same diagonal as TerrainMeshBuilder. Read only the three corners of the hit triangle.
    const i = row0 * side + col0
    const b = position.getY(i + 1)
    const c = position.getY(i + side)
    if (fx + fz <= 1) {
      const a = position.getY(i)
      return a + (b - a) * fx + (c - a) * fz
    }
    const d = position.getY(i + side + 1)
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz)
  }
  return { position, version, sample }
}
