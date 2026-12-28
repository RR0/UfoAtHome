import { BufferAttribute, BufferGeometry } from "three"
import type { Mesh } from "three"

export interface RailwayFormation {
  centre: { x: number, y: number, z: number, covered: boolean }[]
  /** Ballast and earth triangles, in the same frame as the bed. */
  surface?: number[] | Float64Array
  indices?: Uint32Array
  halfWidthM: number
}
type Point = { x: number, y: number, z: number }
type Vertex = Point & { weights: number[] }
type Plane = [number, number, number, number]
type Bounds = { west: number, east: number, north: number, south: number }
type CutTree = Bounds & { next?: CutTree } & ({ left: CutTree } | { first: number, end: number })
type Surface = { surface: number[] | Float64Array, indices?: Uint32Array }
/** Pairs of surface number and first index of the triangle. Shared with the worker. */
type HeightBins = Map<string, Uint32Array>
export interface PreparedCut {
  geometry: BufferGeometry
  bins: HeightBins
}
type Cutting = { source: BufferGeometry, surfaces: Surface[], bins: HeightBins }

/** Scratch space local to one query or clipping job. Only intersecting faces need planes. */
class Face {
  readonly a = { x: 0, y: 0, z: 0 }
  readonly b = { x: 0, y: 0, z: 0 }
  readonly c = { x: 0, y: 0, z: 0 }
  west = 0
  east = 0
  north = 0
  south = 0

  read({ surface, indices }: Surface, first: number): void {
    const { a, b, c } = this
    const i = 3 * (indices ? indices[first] : first)
    const j = 3 * (indices ? indices[first + 1] : first + 1)
    const k = 3 * (indices ? indices[first + 2] : first + 2)
    a.x = surface[i]; a.y = surface[i + 1]; a.z = surface[i + 2]
    b.x = surface[j]; b.y = surface[j + 1]; b.z = surface[j + 2]
    c.x = surface[k]; c.y = surface[k + 1]; c.z = surface[k + 2]
    this.west = Math.min(a.x, b.x, c.x)
    this.east = Math.max(a.x, b.x, c.x)
    this.north = Math.min(a.z, b.z, c.z)
    this.south = Math.max(a.z, b.z, c.z)
  }

  determinant(): number {
    const { a, b, c } = this
    return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
  }

  private readonly scratch: Plane[] = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 1, 0, 0]]

  private edge(out: Plane, p: Point, q: Point, sign: number): void {
    const dx = q.x - p.x, dz = q.z - p.z
    out[0] = -dz * sign
    out[2] = dx * sign
    out[3] = (dz * p.x - dx * p.z) * sign
  }

  planes(): Plane[] {
    const { a, b, c } = this, det = this.determinant(), sign = Math.sign(det)
    const gx = ((b.y - a.y) * (c.z - a.z) - (c.y - a.y) * (b.z - a.z)) / det
    const gz = ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / det
    this.edge(this.scratch[0], a, b, sign)
    this.edge(this.scratch[1], b, c, sign)
    this.edge(this.scratch[2], c, a, sign)
    const floor = this.scratch[3]
    floor[0] = -gx
    floor[2] = -gz
    floor[3] = -a.y + gx * a.x + gz * a.z + 0.002
    return this.scratch
  }
}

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
    this.cuts.delete(patch)
    if (patch.geometry !== cut.source) {
      const generated = patch.geometry
      patch.geometry = cut.source
      generated.dispose()
    }
  }

  static packHeights(patch: Mesh): HeightBins {
    return this.cuts.get(patch)?.bins ?? new Map()
  }

  static heightAt(patch: Mesh, x: number, z: number, ground: number): number {
    const cut = this.cuts.get(patch)
    if (!cut) return ground
    const bin = cut.bins.get(this.key(x, z))
    if (!bin) return ground
    const face = new Face()
    for (let i = 0; i < bin.length; i += 2) {
      face.read(cut.surfaces[bin[i]], bin[i + 1])
      if (x < face.west || x > face.east || z < face.north || z > face.south) continue
      const planes = face.planes()
      if (planes.every(([a, , c, d], i) => i === 3 || a * x + c * z + d >= -1e-7)) {
        const [a, , c, d] = planes[3]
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
    const source = this.sourceGeometry(patch)
    const surfaces = formations.map(this.surfaceOf)
    if (prepared) {
      this.install(patch, { source, surfaces, bins: prepared.bins }, prepared.geometry)
      return
    }
    const size = ({ surface, indices }: Surface) => indices?.length ?? surface.length / 3
    const refs = new Uint32Array(2 * surfaces.reduce((n, surface) => n + Math.floor(size(surface) / 3), 0))
    const buckets = new Map<string, number[]>()
    const face = new Face()
    let count = 0
    for (const [n, surface] of surfaces.entries()) {
      const formation = formations[n]
      const covered = formation.surface ? formation.centre.filter(point => point.covered) : []
      const length = size(surface)
      for (let i = 0; i + 2 < length; i += 3) {
        if (i % (256 * 3) === 0) yield
        face.read(surface, i)
        if (Math.abs(face.determinant()) < 1e-9) continue
        // An overbridge is original terrain above the railway, never an earth cutting.
        if (covered.length && covered.some(p => [face.a, face.b, face.c].some(q =>
          Math.hypot(q.x - p.x, q.z - p.z) <= formation.halfWidthM + 2))) continue
        refs[count++] = n
        refs[count++] = i
        for (let row = Math.floor(face.north / this.BIN_M); row <= Math.floor(face.south / this.BIN_M); row++) {
          for (let col = Math.floor(face.west / this.BIN_M); col <= Math.floor(face.east / this.BIN_M); col++) {
            const key = `${col},${row}`
            const bin = buckets.get(key)
            if (bin) bin.push(n, i); else buckets.set(key, [n, i])
          }
        }
      }
    }
    if (!count) { this.restore(patch); return }
    const bins: HeightBins = new Map()
    for (const [key, values] of buckets) {
      if (bins.size % 256 === 0) yield
      bins.set(key, new Uint32Array(values))
    }
    buckets.clear()
    const geometry = yield* this.clipInSteps(source, surfaces, refs.subarray(0, count))
    this.install(patch, { source, surfaces, bins }, geometry)
  }

  private static surfaceOf({ centre, halfWidthM, surface, indices }: RailwayFormation): Surface {
    if (surface) return { surface, indices }
    const vertices: number[] = []
    for (let i = 0; i + 1 < centre.length; i++) {
      const a = centre[i], b = centre[i + 1]
      if (a.covered || b.covered) continue
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      if (length < 1e-8) continue
      const dx = -(b.z - a.z) / length * halfWidthM, dz = (b.x - a.x) / length * halfWidthM
      vertices.push(a.x + dx, a.y, a.z + dz, b.x + dx, b.y, b.z + dz, a.x - dx, a.y, a.z - dz,
        a.x - dx, a.y, a.z - dz, b.x + dx, b.y, b.z + dz, b.x - dx, b.y, b.z - dz)
    }
    return { surface: vertices }
  }

  private static install(patch: Mesh, state: Cutting, geometry: BufferGeometry): void {
    const source = state.source
    // Only the generated geometry is installed. Restore disposes it; destroying the active patch
    // also disposes the retained source geometry.
    geometry.addEventListener("dispose", () => { if (patch.geometry === geometry) source.dispose() })
    this.restore(patch)
    patch.geometry = geometry
    this.cuts.set(patch, state)
  }

  private static *clipInSteps(source: BufferGeometry, surfaces: Surface[], refs: Uint32Array): Generator<void, BufferGeometry> {
    // A wide patch can put thousands of ballast faces in a single terrain triangle.
    // Keep neighbouring faces together in formation order. Once a piece of terrain
    // misses a whole stretch of track, no later cut can make it intersect that stretch.
    const face = new Face()
    const tree = this.treeOf(surfaces, refs, face, 0, refs.length)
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
            for (let i = node.first; i < node.end && pieces.length; i += 2) {
              face.read(surfaces[refs[i]], refs[i + 1])
              if (face.east < west || face.west > east || face.south < north || face.north > south) continue
              const planes = face.planes()
              pieces = pieces.flatMap(piece => RailwayCuttings.subtract(piece, planes))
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

  private static treeOf(surfaces: Surface[], refs: Uint32Array, face: Face, first: number, end: number, next?: CutTree): CutTree {
    if (end - first <= 12) {
      let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity
      for (let i = first; i < end; i += 2) {
        face.read(surfaces[refs[i]], refs[i + 1])
        west = Math.min(west, face.west)
        east = Math.max(east, face.east)
        north = Math.min(north, face.north)
        south = Math.max(south, face.south)
      }
      return { first, end, next, west, east, north, south }
    }
    const mid = first + 2 * Math.floor((end - first) / 4)
    const right = this.treeOf(surfaces, refs, face, mid, end, next)
    const left = this.treeOf(surfaces, refs, face, first, mid, right)
    return { left, next, west: Math.min(left.west, right.west), east: Math.max(left.east, right.east),
      north: Math.min(left.north, right.north), south: Math.max(left.south, right.south) }
  }

  private static key(x: number, z: number): string { return `${Math.floor(x / this.BIN_M)},${Math.floor(z / this.BIN_M)}` }

  /** Difference from a convex volume: each outside slice is retained exactly once. */
  private static subtract(polygon: Vertex[], planes: Plane[]): Vertex[][] {
    // Check the floor first. Most triangles near a track already lie below it.
    outsidePlane: for (let i = 3; i >= 0; i--) {
      const plane = planes[i]
      for (const p of polygon) {
        if (plane[0] * p.x + plane[1] * p.y + plane[2] * p.z + plane[3] >= 0) continue outsidePlane
      }
      return [polygon]
    }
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
