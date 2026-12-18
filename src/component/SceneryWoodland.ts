import { SnapshotGroups, type Snapshots, type WoodlandGrid } from "../engine/model/Snapshots.js"
import { geoToLocalMeters } from "../render3d/terrain/GeoProjection.js"
import { TerrainReach } from "../render3d/terrain/TerrainReach.js"
import { SnapshotAnnexes } from "../render3d/terrain/snapshot/SnapshotAnnexes.js"
import type { SnapshotPatch } from "../render3d/terrain/snapshot/SnapshotPatches.js"
import { coversPatch, freezeWoodland } from "../render3d/terrain/snapshot/WoodlandSnapshot.js"

/** The starting terrain around the local survey. Full routes are covered at imagery capture. */
export async function sceneryWoodland(snapshots: Snapshots | undefined, documentUrl: string | undefined,
  place: SnapshotPatch, year: number | undefined, current: () => boolean): Promise<{ grid: WoodlandGrid, fresh: boolean } | undefined> {
  const radiusM = Math.max(TerrainReach.GROUND_RADIUS_M, place.radiusM)
  const held = SnapshotGroups.held(snapshots, "imagery")
  if (held) {
    const historical = snapshots?.imagery?.woodland
    if (historical) return { grid: historical, fresh: false }
    try {
      const files = await SnapshotAnnexes.zip(SnapshotAnnexes.address(held.src, documentUrl))
      if (files["woodland.json"]) {
        const grids = JSON.parse(new TextDecoder().decode(files["woodland.json"])) as (WoodlandGrid | null)[]
        const grid = grids.find(g => {
          if (!g?.source) return false
          const { x, z } = geoToLocalMeters(place.lat, place.lng, g.lat, g.lng)
          return Math.max(Math.abs(x), Math.abs(z)) <= g.rows.length * g.cellM / 2
        })
        if (grid) return { grid, fresh: false }
      }
    } catch {
      // A missing archive need not prevent an independent survey.
    }
  }
  const saved = snapshots?.woodland
  const patch = { ...place, radiusM }
  if (coversPatch(saved, patch, year)) return { grid: saved, fresh: false }
  if (!current()) return
  const [grid] = await freezeWoodland([patch], year, { current })
  return grid ? { grid, fresh: true } : undefined
}
