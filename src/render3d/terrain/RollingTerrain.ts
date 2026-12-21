import { TerrainCoverage } from "./TerrainCoverage.js"
import { computeTerrainNormals } from "./TerrainNormals.js"
import { NearRelief } from "./NearRelief.js"
import { RailwayCuttings } from "../RailwayCuttings.js"
import type { Mesh, MeshLambertMaterial } from "three"
import type { GeoBounds } from "./GeoBounds.js"
import { geoToLocalMeters, localMetersToGeo } from "./GeoProjection.js"
import { fractionWithinBounds } from "./TileMath.js"
import { TerrainReach } from "./TerrainReach.js"

type Grid = { lat: number, lng: number, radius: number, elevation: number, imagery: GeoBounds }

/** One moving window on a ground lattice. The source still supplies squares at arbitrary
 * centres. Preserve complete triangles in the overlap and sample only the entering strips. */
export class RollingTerrain {
  private static readonly grids = new WeakMap<Mesh, Grid>()

  static register(mesh: Mesh, grid: Grid, moving: boolean): void {
    this.grids.set(mesh, grid)
    TerrainCoverage.register(mesh, grid.radius, moving)
    if (!moving) return
    // Keep the distant rim relative to the eye while the source window moves by whole cells.
    // Leave room for one rebuild distance and half a posting on the trailing side.
    const material = mesh.material as MeshLambertMaterial
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    const side = Math.sqrt(mesh.geometry.getAttribute("position").count)
    const end = grid.radius - TerrainReach.rebuildDistanceFor(grid.radius) - grid.radius / (side - 1)
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer)
      shader.uniforms.uGroundReach = { value: end }
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uGroundReach;")
        .replace("#include <color_vertex>", `#include <color_vertex>
          #ifdef USE_COLOR_ALPHA
            vec2 groundOffset = abs((modelMatrix * vec4(position, 1.0)).xz);
            vColor.a = 1.0 - smoothstep(0.78 * uGroundReach, uGroundReach, max(groundOffset.x, groundOffset.y));
          #endif`)
    }
    material.customProgramCacheKey = () => key + "-rolling"
  }

  static join(previous: Mesh, next: Mesh): boolean {
    const a = this.grids.get(previous), b = this.grids.get(next)
    if (!a || !b || a.radius !== b.radius) return false
    // A window lies on whole cells of its own patch, which moving the lattice would carry off from under it.
    if (NearRelief.of(next)) return false
    const offset = geoToLocalMeters(a.lat, a.lng, b.lat, b.lng)
    if (Math.hypot(offset.x, offset.z) > b.radius / 2) return false
    const old = RailwayCuttings.sourcePosition(previous)
    const pos = next.geometry.getAttribute("position")
    const side = Math.sqrt(pos.count)
    if (old.count !== pos.count || side < 5) return false
    const last = side - 1
    const step = 2 * b.radius / last
    // The new west/north edge is the old edge translated to the new origin and
    // shifted by an integer number of cells. Residual offsets never accumulate.
    const west = old.getX(0) + offset.x
    const north = old.getZ(0) + offset.z
    const dx = Math.round((-b.radius - west) / step)
    const dz = Math.round((-b.radius - north) / step)
    const uv = next.geometry.getAttribute("uv")
    const source = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) source[i] = pos.getY(i)
    const sample = (x: number, z: number) => {
      const col = Math.min(last, Math.max(0, (x + b.radius) / step))
      const row = Math.min(last, Math.max(0, (z + b.radius) / step))
      const c = Math.min(last - 1, Math.floor(col)), r = Math.min(last - 1, Math.floor(row))
      const i = r * side + c, u = col - c, v = row - r
      return u + v <= 1
        ? source[i] * (1 - u - v) + source[i + 1] * u + source[i + side] * v
        : source[i + side + 1] * (u + v - 1) + source[i + 1] * (1 - v) + source[i + side] * (1 - u)
    }
    const delta = b.elevation - a.elevation
    next.position.y = previous.position.y + delta
    // Longitude depends only on the column and Mercator latitude only on the row.
    const coords = Array.from({ length: side }, (_, i) => {
      const place = localMetersToGeo(west + (i + dx) * step, north + (i + dz) * step, b.lat, b.lng)
      return fractionWithinBounds(b.imagery, place.lng, place.lat)
    })
    for (let r = 0; r < side; r++) {
      for (let c = 0; c < side; c++) {
        const i = r * side + c, oc = c + dx, or = r + dz
        const x = west + oc * step, z = north + or * step
        const shared = oc >= 0 && oc <= last && or >= 0 && or <= last
        const y = shared ? old.getY(or * side + oc) - delta : sample(x, z)
        pos.setXYZ(i, x, y, z)
        uv.setXY(i, coords[c].x, coords[r].y)
      }
    }
    computeTerrainNormals(next.geometry)
    return true
  }
}
