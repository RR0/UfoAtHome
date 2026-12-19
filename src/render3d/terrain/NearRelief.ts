import { BufferAttribute, BufferGeometry, Mesh } from "three"
import type { MeshLambertMaterial } from "three"
import type { GeoBounds } from "./GeoBounds.js"
import { TerrainReach } from "./TerrainReach.js"
import type { ElevationGrid, ElevationHints, ElevationProvider } from "./ElevationProvider.js"
import { geoToLocalMeters } from "./GeoProjection.js"

/** The square of a patch's own cells, round its centre, that is drawn finer: which cells, into how many each is cut, and where on Earth it is. */
export interface NearWindow {
  /** The first and the last of the patch's columns (and rows, a patch being square) the window lies between. */
  from: number
  to: number
  /** Into how many each cell of the patch is cut, a side. */
  divisions: number
  /** The vertices of the window, a side. */
  size: number
  bounds: GeoBounds
}

/** Where the finer cells of a patch are, in its own metres, and their side: what is laid on the ground has to bend as often as they do. */
export interface NearLattice {
  west: number
  north: number
  east: number
  south: number
  spacingM: number
}

interface NearPatch extends NearLattice {
  mesh: Mesh
  heightAt: (x: number, z: number) => number | undefined
}

/**
 * The ground close to somebody who stays in one place, at two metres to the vertex, where its source knows it that finely.
 *
 * WHY: a patch reaches kilometres with the same number of vertices as one of a few hundred metres, so its cells grow with it: seventeen metres at
 * Maffliers, where the witness stands on a path between a railway cutting and a field sixty centimetres above the path. Seventeen metres hold
 * neither the path nor the bank: the cutting's slope ran on under the witness and stood them a metre too low, their eyes level with the bare ground of
 * the field, and what should have stood over the crop was behind it. A horizon a few metres off is made of exactly those metres.
 *
 * HOW: a window of whole cells round the centre is left out of the patch's triangles, and drawn by a mesh of its own, with the patch's material, its
 * heights brought back to the patch's on its edge so that the two meet without a step. The patch's own vertices stay where they are, all of them: what
 * reads them as an even lattice still does, and what asks the height of the ground gets the window's inside it (see SceneRenderer.heightSampler).
 *
 * Not for an observer who leaves the window (a drive is played on patches that roll under it, see RollingTerrain), nor where the source has nothing
 * finer than the patch (see ElevationProvider.getNearGrid): heights interpolated more densely are not a finer ground.
 */
export class NearRelief {
  /** How far round the centre the window reaches at least, metres. */
  static readonly REACH_M = 50
  /** The side of a cell of the window, metres: what holds a path and its bank. */
  static readonly SPACING_M = 2
  /** A patch whose own cells are no larger than this has nothing to gain. */
  static readonly COARSE_FROM_M = 4
  private static readonly MAX_DIVISIONS = 16
  /** How far inside its edge the window's heights are entirely its own, metres. */
  private static readonly JOIN_M = 12
  /** How far the hem of the window hangs under its edge, metres. */
  private static readonly HEM_M = 0.15
  /** How far from the centre the observer may go and still have the fine ground round them. */
  private static readonly ROAM_M = 30

  private static readonly patches = new WeakMap<Mesh, NearPatch>()

  /** The window of a patch of `side` vertices over `bounds`, or undefined for one that has none (see the class). */
  static windowFor(bounds: GeoBounds, side: number, route?: readonly { lat: number, lng: number }[]): NearWindow | undefined {
    const centre = { lat: (bounds.north + bounds.south) / 2, lng: (bounds.west + bounds.east) / 2 }
    const spacing = Math.abs(geoToLocalMeters(centre.lat, bounds.east, centre.lat, bounds.west).x) / (side - 1)
    if (spacing <= NearRelief.COARSE_FROM_M) return undefined
    const away = route?.some(point => {
      const { x, z } = geoToLocalMeters(point.lat, point.lng, centre.lat, centre.lng)
      return Math.hypot(x, z) > NearRelief.ROAM_M
    })
    if (away) return undefined
    const middle = (side - 1) / 2
    const cells = Math.max(1, Math.ceil(NearRelief.REACH_M / spacing))
    const from = middle - cells
    const to = middle + cells
    // A patch so small that the window would be most of it is fine enough as it is.
    if (!Number.isInteger(middle) || from < 1) return undefined
    const divisions = Math.min(NearRelief.MAX_DIVISIONS, Math.max(2, Math.round(spacing / NearRelief.SPACING_M)))
    const latAt = (row: number) => bounds.north + (bounds.south - bounds.north) * row / (side - 1)
    const lngAt = (column: number) => bounds.west + (bounds.east - bounds.west) * column / (side - 1)
    return { from, to, divisions, size: (to - from) * divisions + 1, bounds: { north: latAt(from), south: latAt(to), west: lngAt(from), east: lngAt(to) } }
  }

  /**
   * The window of a patch and its ground, asked of `source`, for a patch that has one: `grid` is what the same source answered for the whole patch.
   * Never a reason to fail, nor to wait more than `patienceMs`.
   */
  static async ask(source: ElevationProvider, grid: ElevationGrid, bounds: GeoBounds, radiusM: number, hints?: ElevationHints,
                   patienceMs?: number): Promise<{ window: NearWindow, grid: ElevationGrid } | undefined> {
    const window = source.getNearGrid && radiusM <= TerrainReach.ROADS_MAX_RADIUS_M ? NearRelief.windowFor(bounds, grid.width, hints?.route) : undefined
    if (!window) return undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const asked = source.getNearGrid!(window.bounds, { width: window.size, height: window.size }, hints)
      const near = await (patienceMs === undefined ? asked
        : Promise.race([asked, new Promise<undefined>(resolve => { timer = setTimeout(() => resolve(undefined), patienceMs) })]))
      return near && { window, grid: near }
    } catch {
      return undefined
    } finally {
      clearTimeout(timer)
    }
  }

  /**
   * Draws the window of `patch` with the heights of `fine` (metres above the sea, `originM` being the patch's zero), in place of the patch's own cells.
   * Before anything else is laid on the patch.
   */
  static install(patch: Mesh<BufferGeometry, MeshLambertMaterial>, window: NearWindow, fine: ElevationGrid, originM: number, liftM: number): void {
    const { from, to, divisions, size } = window
    if (fine.width !== size || fine.height !== size || !fine.heights.every(Number.isFinite)) return
    const source = patch.geometry
    const { position, uv } = source.attributes
    const side = Math.round(Math.sqrt(position.count))
    const positions = new Float32Array(size * size * 3)
    const uvs = new Float32Array(size * size * 2)
    const colours = new Float32Array(size * size * 4).fill(1)
    const spacing = Math.abs(position.getX(1) - position.getX(0)) / divisions
    for (let row = 0; row < size; row++) {
      const r = Math.min(to - 1, from + Math.floor(row / divisions))
      const v = row / divisions + from - r
      for (let column = 0; column < size; column++) {
        const c = Math.min(to - 1, from + Math.floor(column / divisions))
        const u = column / divisions + from - c
        const at = r * side + c
        // On the patch's own triangle, with its diagonal (see TerrainMeshBuilder).
        const [ids, weights] = u + v <= 1
          ? [[at, at + 1, at + side], [1 - u - v, u, v]]
          : [[at + side + 1, at + side, at + 1], [u + v - 1, 1 - u, 1 - v]]
        const read = (attribute: { getComponent(index: number, component: number): number }, component: number) =>
          ids.reduce((sum, id, k) => sum + weights[k] * attribute.getComponent(id, component), 0)
        const i = row * size + column
        const coarse = read(position, 1)
        const own = fine.heights[i] - originM + liftM
        const inside = Math.min(1, Math.min(row, column, size - 1 - row, size - 1 - column) * spacing / NearRelief.JOIN_M)
        const share = inside * inside * (3 - 2 * inside)
        positions[i * 3] = read(position, 0)
        positions[i * 3 + 1] = coarse + (own - coarse) * share
        positions[i * 3 + 2] = read(position, 2)
        uvs[i * 2] = read(uv, 0)
        uvs[i * 2 + 1] = read(uv, 1)
      }
    }
    const geometry = NearRelief.hemmed(positions, uvs, colours, size)
    // The cells the window draws are no longer the patch's, whose vertices all stay.
    source.setIndex(NearRelief.faces(side, (row, column) => row < from || row >= to || column < from || column >= to))
    const mesh = new Mesh(geometry, patch.material)
    mesh.name = "near relief"
    mesh.receiveShadow = patch.receiveShadow
    mesh.castShadow = patch.castShadow
    // With the patch, whose order is given once it is in the scene (SceneRenderer.TERRAIN_RENDER_ORDER).
    mesh.renderOrder = 1
    patch.add(mesh)
    patch.material.addEventListener("dispose", () => {
      mesh.removeFromParent()
      // The geometry as it is then, which a railway may have cut (see RailwayCuttings): it takes its source with it.
      mesh.geometry.dispose()
    })
    NearRelief.patches.set(patch, NearRelief.described(mesh, positions, size))
  }

  /**
   * The window's mesh, with a hem let down along its edge: between two of the patch's vertices the edge has several, on the same line but for the
   * rounding, and the sky showed through as a dotted line. The hem has the light of the edge it hangs from, and faces both ways.
   */
  private static hemmed(positions: Float32Array, uvs: Float32Array, colours: Float32Array, size: number): BufferGeometry {
    const top = new BufferGeometry()
    const indices = NearRelief.faces(size)
    top.setAttribute("position", new BufferAttribute(positions, 3))
    top.setIndex(indices)
    top.computeVertexNormals()
    const normals = top.getAttribute("normal").array as Float32Array
    top.dispose()
    const last = size - 1
    const edge: number[] = []
    for (let i = 0; i < last; i++) edge.push(i)
    for (let i = 0; i < last; i++) edge.push(i * size + last)
    for (let i = last; i > 0; i--) edge.push(last * size + i)
    for (let i = last; i > 0; i--) edge.push(i * size)
    const first = size * size
    const extended = (from: Float32Array, itemSize: number) => {
      const all = new Float32Array((first + edge.length) * itemSize)
      all.set(from)
      edge.forEach((vertex, k) => all.set(from.subarray(vertex * itemSize, (vertex + 1) * itemSize), (first + k) * itemSize))
      return all
    }
    const heights = extended(positions, 3)
    for (let k = 0; k < edge.length; k++) heights[(first + k) * 3 + 1] -= NearRelief.HEM_M
    for (let k = 0; k < edge.length; k++) {
      const [a, b, c, d] = [edge[k], edge[(k + 1) % edge.length], first + k, first + (k + 1) % edge.length]
      indices.push(a, b, c, b, d, c, a, c, b, b, c, d)
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(heights, 3))
    geometry.setAttribute("normal", new BufferAttribute(extended(normals, 3), 3))
    geometry.setAttribute("uv", new BufferAttribute(extended(uvs, 2), 2))
    geometry.setAttribute("color", new BufferAttribute(extended(colours, 4), 4))
    geometry.setIndex(indices)
    return geometry
  }

  /** The window drawn in a patch, if it has one. */
  static of(patch: Mesh): NearPatch | undefined {
    return NearRelief.patches.get(patch)
  }

  /** Where to cut a line from `a` to `b` so that no piece is longer than `stepM`, nor than `nearStepM` inside the window: shares of it, from 0 to 1. */
  static cuts(a: { x: number, z: number }, b: { x: number, z: number }, stepM: number, near: NearLattice | undefined, nearStepM: number): number[] {
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const pieces = Math.max(1, Math.ceil(length / stepM))
    if (!near || nearStepM >= length / pieces) return Array.from({ length: pieces + 1 }, (_, i) => i / pieces)
    // The stretch of the line inside the window, if any (Liang and Barsky's clipping).
    let [enters, leaves] = [0, 1]
    for (const [from, along, low, high] of [[a.x, b.x - a.x, near.west, near.east], [a.z, b.z - a.z, near.north, near.south]]) {
      if (along === 0) {
        if (from < low || from > high) leaves = -1
        continue
      }
      const [first, second] = [(low - from) / along, (high - from) / along]
      enters = Math.max(enters, Math.min(first, second))
      leaves = Math.min(leaves, Math.max(first, second))
    }
    const cuts = [0]
    for (let i = 0; i < pieces; i++) {
      const [from, to] = [i / pieces, (i + 1) / pieces]
      const fine = enters < leaves && from < leaves && to > enters ? Math.ceil((to - from) * length / nearStepM) : 1
      for (let n = 1; n <= fine; n++) cuts.push(n === fine ? to : from + (to - from) * n / fine)
    }
    return cuts
  }

  /** Two faces a cell, those of TerrainMeshBuilder, for the cells `drawn` keeps. */
  static faces(side: number, drawn?: (row: number, column: number) => boolean): number[] {
    const indices: number[] = []
    for (let row = 0; row < side - 1; row++) {
      for (let column = 0; column < side - 1; column++) {
        if (drawn && !drawn(row, column)) continue
        const a = row * side + column
        indices.push(a, a + side, a + 1, a + 1, a + side, a + side + 1)
      }
    }
    return indices
  }

  private static described(mesh: Mesh, positions: Float32Array, size: number): NearPatch {
    const x = (i: number) => positions[i * 3]
    const y = (i: number) => positions[i * 3 + 1]
    const z = (i: number) => positions[i * 3 + 2]
    const [west, east, north, south] = [x(0), x(size - 1), z(0), z((size - 1) * size)]
    return {
      mesh, west, east, north, south, spacingM: (east - west) / (size - 1),
      heightAt: (px, pz) => {
        if (px < west || px > east || pz < north || pz > south) return undefined
        const column = (px - west) / (east - west) * (size - 1)
        const row = (pz - north) / (south - north) * (size - 1)
        const c = Math.min(size - 2, Math.floor(column))
        const r = Math.min(size - 2, Math.floor(row))
        const u = column - c
        const v = row - r
        const i = r * size + c
        return u + v <= 1
          ? y(i) * (1 - u - v) + y(i + 1) * u + y(i + size) * v
          : y(i + size + 1) * (u + v - 1) + y(i + size) * (1 - u) + y(i + 1) * (1 - v)
      }
    }
  }
}
