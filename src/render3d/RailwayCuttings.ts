import { BufferAttribute, BufferGeometry } from "three"
import type { Mesh } from "three"

export interface RailwayFormation {
  centre: { x: number, y: number, z: number, covered: boolean }[]
  /** Non-indexed ballast and earth triangles, in the same frame as the bed. */
  surface?: number[] | Float64Array
  halfWidthM: number
}
type Point = { x: number, y: number, z: number }
type Vertex = Point & { weights: number[] }
type Plane = [number, number, number, number]
type Cut = { planes: Plane[], west: number, east: number, north: number, south: number, height: Plane }
type Bounds = Pick<Cut, "west" | "east" | "north" | "south">
type CutTree = Bounds & { next?: CutTree } & ({ left: CutTree } | { shapes: Cut[] })
type HeightBins = Map<string, Float64Array>
export interface PreparedCut {
  geometry: BufferGeometry
  bins: HeightBins
}
type Cutting = { source: BufferGeometry, shown: boolean, bins: Map<string, Cut[]> | HeightBins }

// Four bounds, then (a, c, d) for three upright edge planes and the floor.
// The omitted y coefficient is always zero on an edge and one on the floor.
const STRIDE = 4 + 4 * 3

/** Subtract the formation from the original terrain triangles. No coarse source vertex moves:
 * the ground meets the ballast and its earth faces on their exact edges, without texture texels
 * either leaving grass through the bed or opening holes beside it.
 */
export class RailwayCuttings {
  private static readonly cuts = new WeakMap<Mesh, Cutting>()
  private static readonly BIN_M = 20

  /** Always rebuild from the uncut lattice, including on a second survey. */
  static sourceGeometry(patch: Mesh): BufferGeometry {
    return this.cuts.get(patch)?.source ?? patch.geometry
  }

  static sourcePosition(patch: Mesh): ReturnType<BufferGeometry["getAttribute"]> {
    return this.sourceGeometry(patch).getAttribute("position")
  }

  /** Project the existing imagery and vertex colours onto a graded grassy shoulder. */
  static copyGroundAppearance(patch: Mesh, geometry: BufferGeometry): void {
    const source = this.sourceGeometry(patch)
    const grid = source.getAttribute("position"), side = Math.round(Math.sqrt(grid.count))
    if (side < 2 || side * side !== grid.count) return
    const west = grid.getX(0), north = grid.getZ(0)
    const dx = (grid.getX(side - 1) - west) / (side - 1), dz = (grid.getZ((side - 1) * side) - north) / (side - 1)
    const points = geometry.getAttribute("position")
    for (const name of ["uv", "color"]) {
      const attribute = source.getAttribute(name)
      if (!attribute) continue
      const values = new Float32Array(points.count * attribute.itemSize)
      for (let i = 0; i < points.count; i++) {
        const x = Math.max(0, Math.min(side - 1, (points.getX(i) - west) / dx))
        const z = Math.max(0, Math.min(side - 1, (points.getZ(i) - north) / dz))
        const c = Math.min(side - 2, Math.floor(x)), r = Math.min(side - 2, Math.floor(z)), u = x - c, v = z - r
        const at = r * side + c
        const ids = u + v <= 1 ? [at, at + 1, at + side] : [at + side + 1, at + side, at + 1]
        const weights = u + v <= 1 ? [1 - u - v, u, v] : [u + v - 1, 1 - u, 1 - v]
        for (let k = 0; k < attribute.itemSize; k++) values[i * attribute.itemSize + k] = ids.reduce((sum, id, j) => sum + weights[j] * attribute.getComponent(id, k), 0)
      }
      geometry.setAttribute(name, new BufferAttribute(values, attribute.itemSize))
    }
  }

  static restore(patch: Mesh): void {
    const cut = this.cuts.get(patch)
    if (!cut) return
    cut.shown = false
    if (patch.geometry !== cut.source) {
      const generated = patch.geometry
      patch.geometry = cut.source
      generated.dispose()
    }
  }

  /** Transfer the worker's existing spatial index without cloning thousands
   * of nested arrays or reconstructing the planes on the rendering thread. */
  static packHeights(patch: Mesh): HeightBins {
    const bins: HeightBins = new Map()
    const state = this.cuts.get(patch)
    if (!state?.shown) return bins
    for (const [key, shapes] of state.bins) {
      if (!Array.isArray(shapes)) {
        bins.set(key, shapes)
        continue
      }
      const data = new Float64Array(shapes.length * STRIDE)
      let i = 0
      for (const shape of shapes) {
        data[i++] = shape.west
        data[i++] = shape.east
        data[i++] = shape.north
        data[i++] = shape.south
        for (const [a, , c, d] of shape.planes) {
          data[i++] = a
          data[i++] = c
          data[i++] = d
        }
      }
      bins.set(key, data)
    }
    return bins
  }

  static heightAt(patch: Mesh, x: number, z: number, ground: number): number {
    const cut = this.cuts.get(patch)
    if (!cut?.shown) return ground
    const bin = cut.bins.get(this.key(x, z))
    if (!bin) return ground
    if (!Array.isArray(bin)) {
      triangle: for (let i = 0; i < bin.length; i += STRIDE) {
        if (x < bin[i] || x > bin[i + 1] || z < bin[i + 2] || z > bin[i + 3]) continue
        let p = i + 4
        for (let edge = 0; edge < 3; edge++, p += 3) {
          if (!(bin[p] * x + bin[p + 1] * z + bin[p + 2] >= -1e-7)) continue triangle
        }
        ground = Math.min(ground, -bin[p] * x - bin[p + 1] * z - bin[p + 2])
      }
      return ground
    }
    for (const shape of bin) {
      if (x < shape.west || x > shape.east || z < shape.north || z > shape.south) continue
      if (shape.planes.every(([a, , c, d], i) => i === 3 || a * x + c * z + d >= -1e-7)) {
        const [a, , c, d] = shape.height
        ground = Math.min(ground, -a * x - c * z - d)
      }
    }
    return ground
  }

  static apply(patch: Mesh, formations: readonly RailwayFormation[]): void {
    for (const _ of this.applyInSteps(patch, formations)) { /* Synchronous callers. */ }
  }

  /** Build off screen in bounded slices. The old relief remains installed until the final step. */
  static *applyInSteps(patch: Mesh, formations: readonly RailwayFormation[], prepared?: PreparedCut): Generator<void> {
    if (!formations.length) { this.restore(patch); return }
    let state = this.cuts.get(patch)
    if (!state) {
      state = { source: patch.geometry, shown: false, bins: new Map() }
    }
    if (prepared) {
      this.install(patch, state, prepared.geometry, prepared.bins)
      return
    }
    const cuts: Cut[] = []
    const add = (a: Point, b: Point, c: Point) => {
      const det = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
      if (Math.abs(det) < 1e-9) return
      const gx = ((b.y - a.y) * (c.z - a.z) - (c.y - a.y) * (b.z - a.z)) / det
      const gz = ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / det
      const height: Plane = [-gx, 1, -gz, -a.y + gx * a.x + gz * a.z + 0.002]
      const sign = Math.sign(det)
      const edges: Plane[] = [[a, b], [b, c], [c, a]].map(([p, q]) => [
        -(q.z - p.z) * sign, 0, (q.x - p.x) * sign,
        ((q.z - p.z) * p.x - (q.x - p.x) * p.z) * sign
      ])
      cuts.push({ planes: [...edges, height], height,
        west: Math.min(a.x, b.x, c.x), east: Math.max(a.x, b.x, c.x),
        north: Math.min(a.z, b.z, c.z), south: Math.max(a.z, b.z, c.z) })
    }
    for (const { centre, halfWidthM, surface } of formations) {
      if (!surface) for (let i = 0; i + 1 < centre.length; i++) {
        const a = centre[i], b = centre[i + 1]
        if (a.covered || b.covered) continue
        const length = Math.hypot(b.x - a.x, b.z - a.z)
        if (length < 1e-8) continue
        const dx = -(b.z - a.z) / length * halfWidthM, dz = (b.x - a.x) / length * halfWidthM
        const p = { x: a.x + dx, y: a.y, z: a.z + dz }, q = { x: a.x - dx, y: a.y, z: a.z - dz }
        const r = { x: b.x + dx, y: b.y, z: b.z + dz }, s = { x: b.x - dx, y: b.y, z: b.z - dz }
        add(p, r, q); add(q, r, s)
      }
      // Most tracks have no covered samples. Do not scan their entire centreline for
      // each of the many shoulder triangles; only covered samples can preserve a bridge.
      const covered = centre.filter(point => point.covered)
      if (surface) for (let i = 0; i + 8 < surface.length; i += 9) {
        if (i % (256 * 9) === 0) yield
        const points = [0, 3, 6].map(k => ({ x: surface[i + k], y: surface[i + k + 1], z: surface[i + k + 2] }))
        // An overbridge is original terrain above the railway, never an earth cutting.
        if (covered.some(p => points.some(q => Math.hypot(q.x - p.x, q.z - p.z) <= halfWidthM + 2))) continue
        add(points[0], points[1], points[2])
      }
    }
    const bins = new Map<string, Cut[]>()
    let binned = 0
    for (const shape of cuts) {
      if (++binned % 256 === 0) yield
      for (let row = Math.floor(shape.north / this.BIN_M); row <= Math.floor(shape.south / this.BIN_M); row++) {
        for (let col = Math.floor(shape.west / this.BIN_M); col <= Math.floor(shape.east / this.BIN_M); col++) {
          const key = `${col},${row}`
          const bin = bins.get(key)
          if (bin) bin.push(shape); else bins.set(key, [shape])
        }
      }
    }
    if (!cuts.length) { this.restore(patch); return }
    const geometry = yield* this.clipInSteps(state.source, cuts)
    this.install(patch, state, geometry, bins)
  }

  private static install(patch: Mesh, state: Cutting, geometry: BufferGeometry, bins: Cutting["bins"]): void {
    const source = state.source
    // Only the generated geometry is installed. Restore disposes it; destroying the active patch
    // also disposes the retained source geometry.
    geometry.addEventListener("dispose", () => { if (patch.geometry === geometry) source.dispose() })
    this.restore(patch)
    patch.geometry = geometry
    state.bins = bins
    state.shown = true
    this.cuts.set(patch, state)
  }

  private static *clipInSteps(source: BufferGeometry, cuts: Cut[]): Generator<void, BufferGeometry> {
    // A wide patch can put thousands of ballast faces in a single terrain triangle.
    // Keep neighbouring faces together in formation order. Once a piece of terrain
    // misses a whole stretch of track, no later cut can make it intersect that stretch.
    const tree = this.treeOf(cuts)
    let visited = 0
    // Each node links to the first cut after its entire subtree. Walk straight
    // through misses without allocating a generator and result array per node.
    // Only a split needs more work items. Finish the first piece first, just
    // as when applying each left subtree before its right neighbour.
    function* clip(triangle: Vertex[], root: CutTree): Generator<void, Vertex[][]> {
      const result: Vertex[][] = []
      const pending: { polygon: Vertex[], start?: CutTree }[] = [{ polygon: triangle, start: root }]
      while (pending.length) {
        const { polygon, start } = pending.pop()!
        let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity
        for (const point of polygon) {
          west = Math.min(west, point.x)
          east = Math.max(east, point.x)
          north = Math.min(north, point.z)
          south = Math.max(south, point.z)
        }
        let node = start
        while (node) {
          if (++visited % 256 === 0) yield
          if (node.east < west || node.west > east || node.south < north || node.north > south) {
            node = node.next
          } else if ("left" in node) {
            node = node.left
          } else {
            let pieces = [polygon]
            for (const shape of node.shapes) {
              if (shape.east < west || shape.west > east || shape.south < north || shape.north > south) continue
              pieces = pieces.flatMap(piece => RailwayCuttings.subtract(piece, shape.planes))
            }
            if (pieces.length !== 1 || pieces[0] !== polygon) {
              for (let i = pieces.length - 1; i >= 0; i--) pending.push({ polygon: pieces[i], start: node.next })
              break
            }
            node = node.next
          }
        }
        if (!node) result.push(polygon)
      }
      return result
    }
    const position = source.getAttribute("position"), index = source.index
    const attributes = Object.entries(source.attributes)
    const output = new Map<string, number[]>()
    // Keep the original lattice and every attribute. Copy it in slices so a
    // large patch does not hold up an entire frame before clipping begins.
    for (const [name, attribute] of attributes) {
      const values = new Array<number>(attribute.count * attribute.itemSize)
      for (let i = 0; i < attribute.count; i++) {
        if (i % 8192 === 0) yield
        for (let k = 0; k < attribute.itemSize; k++) values[i * attribute.itemSize + k] = attribute.getComponent(i, k)
      }
      output.set(name, values)
    }
    const outputIndices: number[] = []
    let vertexCount = position.count
    const count = index?.count ?? position.count
    for (let n = 0; n + 2 < count; n += 3) {
      if (n % (256 * 3) === 0) yield
      const a = index ? index.getX(n) : n, b = index ? index.getX(n + 1) : n + 1, c = index ? index.getX(n + 2) : n + 2
      const west = Math.min(position.getX(a), position.getX(b), position.getX(c))
      const east = Math.max(position.getX(a), position.getX(b), position.getX(c))
      const north = Math.min(position.getZ(a), position.getZ(b), position.getZ(c))
      const south = Math.max(position.getZ(a), position.getZ(b), position.getZ(c))
      if (tree.east < west || tree.west > east || tree.south < north || tree.north > south) {
        outputIndices.push(a, b, c)
        continue
      }
      const ids = [a, b, c]
      const triangle: Vertex[] = ids.map((i, k) => ({ x: position.getX(i), y: position.getY(i), z: position.getZ(i),
        weights: [Number(k === 0), Number(k === 1), Number(k === 2)] }))
      const polygons = yield* clip(triangle, tree)
      if (polygons.length === 1 && polygons[0] === triangle) { outputIndices.push(...ids); continue }
      for (const polygon of polygons) for (let k = 1; k + 1 < polygon.length; k++) {
        for (const vertex of [polygon[0], polygon[k], polygon[k + 1]]) {
          outputIndices.push(vertexCount++)
          for (const [name, attribute] of attributes) {
            const values = output.get(name)!
            for (let component = 0; component < attribute.itemSize; component++) {
              values.push(ids.reduce((sum, id, j) => sum + vertex.weights[j] * attribute.getComponent(id, component), 0))
            }
          }
        }
      }
    }
    const geometry = new BufferGeometry()
    for (const [name, attribute] of attributes) geometry.setAttribute(name,
      new BufferAttribute(new Float32Array(output.get(name)!), attribute.itemSize))
    geometry.setIndex(outputIndices)
    return geometry
  }

  private static treeOf(shapes: Cut[], next?: CutTree): CutTree {
    if (shapes.length <= 6) {
      return { shapes, next, west: Math.min(...shapes.map(s => s.west)), east: Math.max(...shapes.map(s => s.east)),
        north: Math.min(...shapes.map(s => s.north)), south: Math.max(...shapes.map(s => s.south)) }
    }
    const mid = Math.floor(shapes.length / 2)
    const right = this.treeOf(shapes.slice(mid), next)
    const left = this.treeOf(shapes.slice(0, mid), right)
    return { left, next, west: Math.min(left.west, right.west), east: Math.max(left.east, right.east),
      north: Math.min(left.north, right.north), south: Math.max(left.south, right.south) }
  }

  private static key(x: number, z: number): string { return `${Math.floor(x / this.BIN_M)},${Math.floor(z / this.BIN_M)}` }

  /** Difference from a convex volume: each outside slice is retained exactly once. */
  private static subtract(polygon: Vertex[], planes: Plane[]): Vertex[][] {
    if (planes.some(([a, b, c, d]) => polygon.every(p => a * p.x + b * p.y + c * p.z + d < 0))) return [polygon]
    const outside: Vertex[][] = []
    let inside = polygon
    for (const [a, b, c, d] of planes) {
      const kept: Vertex[] = [], removed: Vertex[] = []
      for (let i = 0; i < inside.length; i++) {
        const p = inside[i], q = inside[(i + 1) % inside.length]
        const dp = a * p.x + b * p.y + c * p.z + d, dq = a * q.x + b * q.y + c * q.z + d
        if (dp >= 0) kept.push(p); else removed.push(p)
        if ((dp >= 0) !== (dq >= 0)) {
          const t = dp / (dp - dq)
          const hit: Vertex = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y), z: p.z + t * (q.z - p.z),
            weights: p.weights.map((w, j) => w + t * (q.weights[j] - w)) }
          kept.push(hit); removed.push(hit)
        }
      }
      if (removed.length >= 3) outside.push(removed)
      inside = kept
      // If the volume never intersects this polygon, retain the original face instead
      // of the temporary partitions made while finding that out.
      if (inside.length < 3) return [polygon]
    }
    const area = (vertices: Vertex[]) => Math.abs(vertices.reduce((sum, p, i) => {
      const q = vertices[(i + 1) % vertices.length]
      return sum + p.x * q.z - q.x * p.z
    }, 0))
    if (area(inside) < 1e-8) return [polygon]
    return outside.filter(vertices => area(vertices) > 1e-8)
  }
}
