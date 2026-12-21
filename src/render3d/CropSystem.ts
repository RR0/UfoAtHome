// Named imports only — see SceneRenderer.ts's own top-of-file comment on why (tree-shaking).
import {
  BufferGeometry, DoubleSide, Group, InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, Mesh, MeshLambertMaterial, ShapeUtils, Vector2, Vector3
} from "three"
import type { CropField } from "./terrain/CropProvider.js"
import type { CropStage } from "../engine/model/Crops.js"
import { CropCalendar } from "../engine/place/CropCalendar.js"
import { geoToLocalMeters } from "./terrain/GeoProjection.js"
import { CropStalks } from "./CropStalks.js"
import type { CropStand } from "./CropStalks.js"
import { NearRelief } from "./terrain/NearRelief.js"
import type { NearLattice } from "./terrain/NearRelief.js"
import { Outlines } from "./terrain/Outlines.js"
import type { Flat } from "./terrain/Outlines.js"
import type { GroundYAt } from "./RoadSystem.js"

/** The squares the patch's relief is made of: their side, and one of their corners. */
export interface GroundLattice {
  spacingM: number
  x: number
  z: number
  /** The smaller squares it has round its centre, where it has them (see NearRelief). */
  near?: NearLattice
}

/** The day the fields are drawn as they look on, and where from: the centre of the patch, and how high over its ground the eyes there are. */
export interface CropDayAndPlace {
  date: Date
  lat: number
  lng: number
  eyeM: number
  /** The state the recording says the fields were in (see Crops), instead of the one supposed from the date. */
  stage?: CropStage
}

/** The ground the fields stand on: its height at a point of the patch, how far it is asked, the squares it is drawn in. */
export interface CropGround {
  heightAt: GroundYAt
  radiusM: number
  lattice: GroundLattice
  /** Where the patch's own origin stands from the point the grain is measured from, as the grass's (see SceneRenderer.anchorGrassTo). */
  grain?: Flat
}

/** The points of the crops as they are worked out, straight into what the card reads. */
class CropPoints {
  private static readonly PER_POINT = 11
  private values = new Float32Array(CropPoints.PER_POINT * 4096)
  count = 0
  colour: readonly [number, number, number] = [0, 0, 0]

  push(x: number, y: number, z: number, normal: readonly [number, number, number], up: number, along: number): void {
    let at = this.count++ * CropPoints.PER_POINT
    if (at === this.values.length) {
      const grown = new Float32Array(at * 2)
      grown.set(this.values)
      this.values = grown
    }
    const { values, colour } = this
    values[at++] = x
    values[at++] = y
    values[at++] = z
    values[at++] = normal[0]
    values[at++] = normal[1]
    values[at++] = normal[2]
    values[at++] = colour[0]
    values[at++] = colour[1]
    values[at++] = colour[2]
    values[at++] = up
    values[at] = along
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry()
    const points = new InterleavedBuffer(this.values.slice(0, this.count * CropPoints.PER_POINT), CropPoints.PER_POINT)
    geometry.setAttribute("position", new InterleavedBufferAttribute(points, 3, 0))
    geometry.setAttribute("normal", new InterleavedBufferAttribute(points, 3, 3))
    geometry.setAttribute("color", new InterleavedBufferAttribute(points, 3, 6))
    geometry.setAttribute("cropAt", new InterleavedBufferAttribute(points, 2, 9))
    geometry.computeBoundingSphere()
    return geometry
  }
}

/**
 * The crops standing round a scene: each field of the register (see CropProvider) as a canopy of the height and colour its crop has on that day
 * (see CropCalendar), over the photograph of the ground, which shows the field of another day.
 *
 * A field is drawn as what it is from a few tens of metres: not plants but a surface, level with their heads, that follows the ground under it, and
 * the wall of stalks its edge is. The ground is the relief's own triangles, cut to the outline, so the crop stands the same height everywhere and the
 * relief never comes through it. One geometry and one draw for all the fields, a few tens of thousands of triangles, and one more for the stalks near the witness (see CropStalks).
 *
 * Its grain is drawn from nothing, as the grass's is (see GrassDetail): heads and stalks near, patches thicker or thinner farther off, each let go
 * of before it is finer than a pixel. No row, no wheel track: the register does not say which way a field was sown.
 *
 * Loaded on demand (see SceneRenderer.buildCrops): most scenes have no field a register describes.
 */
export class CropSystem {
  /** Right after the ground (SceneRenderer.TERRAIN_RENDER_ORDER, 1), before the water and the roads. */
  static readonly RENDER_ORDER = 1.02
  /** The canopy is let down this far into the ground at its edge, which the relief between two points of it may dip under. */
  private static readonly FOOT_M = 0.2
  /** The square taken where the relief has none of its own (a flat ground). */
  private static readonly FLAT_SPACING_M = 50
  /** A crop this much under the eyes of somebody standing in it does not hide the scene from them; a taller one is not drawn round them. */
  private static readonly CLEAR_UNDER_EYE_M = 0.3

  private static readonly UP: [number, number, number] = [0, 1, 0]

  readonly group = new Group()
  private readonly material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  private readonly origin = new Vector2()
  private readonly stalks = new CropStalks()
  private headed = false

  /** On a drive, prepare the close view of a headed crop already in the
   * survey even if the first eye position only sees its canopy. */
  sampleStalk(): InstancedMesh | undefined {
    if (this.headed && !this.group.children.some(child => child instanceof InstancedMesh)) return this.stalks.sample()
  }
  private laid = 0

  constructor() {
    this.group.name = "crops"
    this.material.name = "crops"
    this.material.onBeforeCompile = shader => {
      shader.uniforms.uCropOrigin = { value: this.origin }
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 cropAt;\nvarying vec2 vCropXZ;\nvarying vec2 vCropAt;\nuniform vec2 uCropOrigin;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCropXZ = position.xz + uCropOrigin;\nvCropAt = cropAt;")
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", CropSystem.GRAIN)
        .replace("#include <color_fragment>", CropSystem.SHADE)
    }
    this.material.customProgramCacheKey = () => "rr0-crops"
  }

  private static readonly GRAIN = `#include <common>
varying vec2 vCropXZ;
varying vec2 vCropAt;
float cropHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float cropNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cropHash(i), cropHash(i + vec2(1.0, 0.0)), f.x), mix(cropHash(i + vec2(0.0, 1.0)), cropHash(i + vec2(1.0, 1.0)), f.x), f.y) - 0.5;
}
// Let go of as the ground a pixel covers goes from a quarter of the pattern to half of it.
float cropKept(float cycles) {
  return 1.0 - smoothstep(0.25, 0.5, cycles);
}`

  /**
   * `vCropAt.x` is how high on its stalks the point is (1 at the heads, 0 at the ground), `vCropAt.y` the metres along the edge: the top has the heads'
   * grain in plan, the edge the stalks', upright, darker towards the ground the light does not reach.
   */
  private static readonly SHADE = `#include <color_fragment>
{
  vec2 covered = fwidth(vCropXZ);
  // Seen flat, a clump of heads is a streak, as it is in a field: the pattern is kept by what a pixel covers across it, not down the view.
  float across = sqrt(max(covered.x, covered.y) * min(covered.x, covered.y) + 0.0001);
  float patches = cropNoise(vCropXZ * 0.06) * 0.35 + cropNoise(vCropXZ * 0.31 + 19.0) * 0.35 * cropKept(across * 0.31);
  float heads = cropNoise(mat2(0.80, -0.60, 0.60, 0.80) * vCropXZ * 2.3 + 7.0) * 0.5 * cropKept(across * 2.3)
    + cropNoise(mat2(0.28, 0.96, -0.96, 0.28) * vCropXZ * 9.0 + 31.0) * 0.8 * cropKept(across * 9.0)
    + cropNoise(mat2(-0.50, 0.87, -0.87, -0.50) * vCropXZ * 33.0 + 53.0) * 1.0 * cropKept(across * 33.0);
  float along = fwidth(vCropAt.y);
  float stalks = cropNoise(vec2(vCropAt.y * 3.0, vCropAt.x * 1.5)) * 0.6 * cropKept(along * 3.0)
    + cropNoise(vec2(vCropAt.y * 30.0, vCropAt.x * 3.0)) * 0.9 * cropKept(along * 30.0);
  float edge = vCropAt.y < 0.0 ? 0.0 : 1.0;
  diffuseColor.rgb *= 1.0 + patches + mix(heads, stalks, edge) * 0.9;
  // Among the near stalks the surface is let down to what is seen between them, out of the light (see CropStalks.surfaceShare).
  diffuseColor.rgb *= mix(mix(1.0, 0.35, smoothstep(0.0, 0.35, 1.0 - vCropAt.x)), mix(0.45, 1.0, smoothstep(0.0, 0.9, vCropAt.x)), edge);
}`

  /** Lays `fields` at once: see laying, which it runs to its end. */
  set(fields: readonly CropField[], day: CropDayAndPlace, ground: CropGround): void {
    const steps = this.laying(fields, day, ground)
    while (!steps.next().done) {
      // Every step, one after the other.
    }
  }

  /**
   * Lays the fields of `fields` that `day` gives a look to, on a patch of ground centred on its place. In steps, for somebody who drives: a patch of
   * theirs is some sixty thousand triangles, worked out among the frames. What stood before stands until the last step, which puts the new in its place.
   */
  *laying(fields: readonly CropField[], { date, lat, lng, eyeM, stage }: CropDayAndPlace, { heightAt, radiusM, lattice, grain = { x: 0, z: 0 } }: CropGround): Generator<InstancedMesh | undefined, void> {
    const points = new CropPoints()
    const stands: CropStand[] = []
    let laid = 0, hasHeads = false
    const squares = Number.isFinite(lattice.spacingM) && lattice.spacingM > 0 ? lattice : { spacingM: CropSystem.FLAT_SPACING_M, x: 0, z: 0 }
    for (const field of fields) {
      // A register of another year says nothing of this one: what a recording keeps is of the day it had when it was taken.
      if (field.year !== date.getUTCFullYear()) continue
      const look = CropCalendar.look(field.crop, date, lat, stage)
      if (!look) continue
      const rings = field.rings.map(ring => Outlines.clip(ring.map(point => geoToLocalMeters(point.lat, point.lng, lat, lng)), radiusM))
        .filter((ring, i) => ring.length >= 3 || i === 0)
      if (rings[0].length < 3) continue
      if (look.heightM > eyeM - CropSystem.CLEAR_UNDER_EYE_M && CropSystem.inside(rings, 0, 0)) continue
      // Maize is leaves, not stalks with a head, and stubble or a young crop has none yet or any more: their surface is all there is of them.
      const headed = field.crop !== "maize" && look.heightM >= CropStalks.LEAST_HEIGHT_M
      if (headed) {
        hasHeads = true
        const reached = rings.map(ring => Outlines.clip(ring, CropStalks.REACH_M + 1))
        if (reached[0].length >= 3 || CropSystem.sidesWithin(rings, CropStalks.EDGE_REACH_M).length > 0) stands.push({ look, rings, holds: (x, z) => reached[0].length >= 3 && CropSystem.inside(reached, x, z) })
      }
      points.colour = look.albedo
      const sides = field.crop === "maize" ? [] : CropSystem.sidesWithin(rings, CropStalks.EDGE_REACH_M)
      const topM = (x: number, z: number) => {
        if (field.crop === "maize") return look.heightM
        const away = Math.hypot(x, z)
        const fromEdge = away < CropStalks.EDGE_REACH_M ? CropSystem.fromSides(sides, x, z) : Infinity
        return look.heightM * (headed ? CropStalks.surfaceShare(away, fromEdge) : CropStalks.slopeShare(away, fromEdge))
      }
      for (const some of CropSystem.top(rings, squares)) {
        // Consecutive triangles share corners. Reuse an exact sample only
        // inside this column, never across a yield (the relief can change).
        let previous: Flat | undefined
        let y = 0, up = 0
        for (const point of some) {
          const { x, z } = point
          if (!previous || previous.x !== x || previous.z !== z) {
            const top = topM(x, z)
            y = heightAt(x, z) + top
            up = top / look.heightM
            previous = point
          }
          points.push(x, y, z, CropSystem.UP, up, -1)
        }
        yield
      }
      for (const ring of rings) {
        CropSystem.edge(ring, squares, topM, heightAt, points)
        yield
      }
      laid++
    }
    const near = this.stalks.build(stands, { x: 0, z: 0 }, grain, heightAt)
    // A close field may introduce the instanced stalk shader. Let the caller link it
    // while the preceding patch still stands, before publishing any part of this one.
    yield near && !this.group.children.some(child => child instanceof InstancedMesh) ? near : undefined
    this.clear()
    this.headed = hasHeads
    this.laid = laid
    this.origin.set(grain.x, grain.z)
    if (points.count === 0) return
    const mesh = new Mesh(points.geometry(), this.material)
    mesh.name = "crops"
    mesh.renderOrder = CropSystem.RENDER_ORDER
    mesh.receiveShadow = true
    this.group.add(mesh)
    if (near) {
      near.renderOrder = CropSystem.RENDER_ORDER
      this.group.add(near)
    }
  }

  /** Moves what stands within the group: where it was in the world, once the group follows another patch than the one it was laid on. */
  shift(x: number, y: number, z: number): void {
    for (const child of this.group.children) child.position.add(new Vector3(x, y, z))
  }

  /** How many fields are laid. */
  get count(): number {
    return this.laid
  }

  clear(): void {
    for (const child of [...this.group.children]) {
      // The stalks share one geometry from one patch to the next: only their places go.
      if (child instanceof InstancedMesh) child.dispose()
      else (child as Mesh).geometry.dispose()
      this.group.remove(child)
    }
    this.headed = false
    this.laid = 0
  }

  dispose(): void {
    this.clear()
    this.stalks.dispose()
    this.material.dispose()
  }

  /** The surface of a field as triangles facing up, three points each, a column of squares at a time: the relief's own two a square, cut to the outline where it crosses them. */
  static *top(rings: readonly Flat[][], lattice: GroundLattice): Generator<Flat[]> {
    const { near } = lattice
    if (!near) {
      yield* CropSystem.squares(rings, lattice, () => true)
      return
    }
    const within = (x: number, z: number) => x > near.west && x < near.east && z > near.north && z < near.south
    yield* CropSystem.squares(rings, lattice, (x, z) => !within(x, z))
    yield* CropSystem.squares(rings, { spacingM: near.spacingM, x: near.west, z: near.north }, within, near)
  }

  /** The squares of one lattice that `drawn` keeps, by their middle, `bounds` being as far as they go. */
  private static *squares(rings: readonly Flat[][], { spacingM, x: x0, z: z0 }: GroundLattice, drawn: (x: number, z: number) => boolean, bounds?: NearLattice): Generator<Flat[]> {
    const column = (x: number) => Math.floor((x - x0) / spacingM)
    const row = (z: number) => Math.floor((z - z0) / spacingM)
    const crossed = new Map<number, Set<number>>()
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]
        const b = ring[(i + 1) % ring.length]
        const pieces = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / spacingM))
        for (let n = 0; n < pieces; n++) {
          const from = { x: a.x + (b.x - a.x) * n / pieces, z: a.z + (b.z - a.z) * n / pieces }
          const to = { x: a.x + (b.x - a.x) * (n + 1) / pieces, z: a.z + (b.z - a.z) * (n + 1) / pieces }
          for (let c = column(Math.min(from.x, to.x)); c <= column(Math.max(from.x, to.x)); c++) {
            let rows = crossed.get(c)
            if (!rows) crossed.set(c, rows = new Set())
            for (let r = row(Math.min(from.z, to.z)); r <= row(Math.max(from.z, to.z)); r++) rows.add(r)
          }
        }
      }
    }
    const xs = rings[0].map(point => point.x)
    const zs = rings[0].map(point => point.z)
    const [west, east] = [column(Math.max(Math.min(...xs), bounds?.west ?? -Infinity)), column(Math.min(Math.max(...xs), bounds?.east ?? Infinity))]
    const [north, south] = [row(Math.max(Math.min(...zs), bounds?.north ?? -Infinity)), row(Math.min(Math.max(...zs), bounds?.south ?? Infinity))]
    for (let c = west; c <= east; c++) {
      const points: Flat[] = []
      const rows = crossed.get(c)
      let inside: boolean | undefined
      for (let r = north; r <= south; r++) {
        const a = { x: x0 + c * spacingM, z: z0 + r * spacingM }
        // No outline or hole crosses a run of untouched cells, so the
        // centre test has the same answer up to the next boundary.
        const boundary = rows?.has(r)
        if (boundary) inside = undefined
        if (!drawn(a.x + spacingM / 2, a.z + spacingM / 2)) continue
        if (!boundary) {
          inside ??= CropSystem.inside(rings, a.x + spacingM / 2, a.z + spacingM / 2)
          if (!inside) continue
        }
        const b = { x: a.x + spacingM, z: a.z }
        const below = { x: a.x, z: a.z + spacingM }
        const d = { x: b.x, z: below.z }
        // The same diagonal as the relief's (see TerrainMeshBuilder).
        if (!boundary) {
          points.push(a, below, b, b, below, d)
          continue
        }
        // The outline of a whole field is cut to the square once, and only what is left of it to each half.
        const here = rings.map(ring => CropSystem.within(ring, [a, below, d, b]))
        points.push(...CropSystem.cut(here, [a, below, b]), ...CropSystem.cut(here, [b, below, d]))
      }
      yield points
    }
  }

  /** The part of a triangle (its corners turning the way that faces up) inside the outline and outside its holes, as triangles facing up. */
  private static cut(rings: readonly Flat[][], triangle: Flat[]): Flat[] {
    const [outline, ...holes] = rings.map(ring => CropSystem.within(ring, triangle)).filter((ring, i) => i === 0 || ring.length >= 3)
    if (outline.length < 3) return []
    if (holes.length > 0) return CropSystem.bands([outline, ...holes])
    const toVector = (point: Flat) => new Vector2(point.x, point.z)
    const contour = outline.map(toVector)
    const points: Flat[] = []
    for (const [a, b, c] of ShapeUtils.triangulateShape(contour, [])) {
      const [pa, pb, pc] = [contour[a], contour[b], contour[c]]
      const up = (pb.y - pa.y) * (pc.x - pa.x) - (pb.x - pa.x) * (pc.y - pa.y) > 0
      for (const p of up ? [pa, pb, pc] : [pa, pc, pb]) points.push({ x: p.x, z: p.y })
    }
    return points
  }

  /**
   * The same with holes, cut in bands from one corner's latitude to the next, where every side is a straight line from top to bottom. A hole cut to the
   * triangle shares its sides, which the triangulation of three.js is not made for: it covered most of a copse standing across several squares.
   */
  private static bands(rings: readonly Flat[][]): Flat[] {
    const points: Flat[] = []
    const sides = rings.flatMap(ring => ring.map((point, i) => [point, ring[(i + 1) % ring.length]]))
    const levels = [...new Set(rings.flat().map(point => point.z))].sort((a, b) => a - b)
    for (let i = 1; i < levels.length; i++) {
      const [top, bottom] = [levels[i - 1], levels[i]]
      if (bottom - top < 1e-9) continue
      const at = ([a, b]: Flat[], z: number) => a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)
      const across = sides.filter(([a, b]) => Math.min(a.z, b.z) <= top && Math.max(a.z, b.z) >= bottom)
        .map(side => ({ top: at(side, top), bottom: at(side, bottom) }))
        .sort((a, b) => a.top + a.bottom - b.top - b.bottom)
      for (let n = 0; n + 1 < across.length; n += 2) {
        const [west, east] = [across[n], across[n + 1]]
        if (east.top - west.top > 1e-9) points.push({ x: west.top, z: top }, { x: west.bottom, z: bottom }, { x: east.top, z: top })
        if (east.bottom - west.bottom > 1e-9) points.push({ x: east.top, z: top }, { x: west.bottom, z: bottom }, { x: east.bottom, z: bottom })
      }
    }
    return points
  }

  /** A ring cut to a triangle or a square (Sutherland and Hodgman's clipping, one side of it after the other). */
  private static within(ring: Flat[], shape: Flat[]): Flat[] {
    let points = ring
    for (let side = 0; side < shape.length && points.length > 0; side++) {
      const from = shape[side]
      const to = shape[(side + 1) % shape.length]
      const depth = (p: Flat) => (to.z - from.z) * (p.x - from.x) - (to.x - from.x) * (p.z - from.z)
      const kept: Flat[] = []
      for (let i = 0; i < points.length; i++) {
        const current = points[i]
        const previous = points[(i + points.length - 1) % points.length]
        const [now, before] = [depth(current), depth(previous)]
        if ((now >= 0) !== (before >= 0)) {
          const share = before / (before - now)
          kept.push({ x: previous.x + (current.x - previous.x) * share, z: previous.z + (current.z - previous.z) * share })
        }
        if (now >= 0) kept.push(current)
      }
      points = kept
    }
    return points
  }

  /** The wall of stalks along one ring, a panel every quarter of a square of the relief at most. */
  private static edge(ring: Flat[], { spacingM, near }: GroundLattice, topM: (x: number, z: number) => number, heightAt: GroundYAt,
                      into: CropPoints): void {
    const area = ShapeUtils.area(ring.map(point => new Vector2(point.x, point.z)))
    let walked = 0
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]
      const b = ring[(i + 1) % ring.length]
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      if (length === 0) continue
      const out = area > 0 ? 1 : -1
      // Leaning up: the light comes into the edge of a field from above, between the stalks.
      const normal: [number, number, number] = [(b.z - a.z) / length * out * Math.SQRT1_2, Math.SQRT1_2, -(b.x - a.x) / length * out * Math.SQRT1_2]
      const cuts = NearRelief.cuts(a, b, spacingM / 4, near, near ? near.spacingM / 2 : spacingM)
      for (let n = 0; n + 1 < cuts.length; n++) {
        const points = [cuts[n], cuts[n + 1]].map(share => {
          const x = a.x + (b.x - a.x) * share
          const z = a.z + (b.z - a.z) * share
          return { x, z, ground: heightAt(x, z), along: walked + length * share, heightM: topM(x, z) }
        })
        const corner = (end: number, top: boolean) => {
          const { x, z, ground, along, heightM } = points[end]
          into.push(x, top ? ground + heightM : ground - CropSystem.FOOT_M, z, normal, top ? 1 : -CropSystem.FOOT_M / heightM, along)
        }
        corner(0, false); corner(1, false); corner(1, true)
        corner(0, false); corner(1, true); corner(0, true)
      }
      walked += length
    }
  }

  /** The sides of a field that pass within `reachM` of the centre of the patch. */
  private static sidesWithin(rings: readonly Flat[][], reachM: number): [Flat, Flat][] {
    return rings.flatMap(ring => ring.map((point, i): [Flat, Flat] => [point, ring[(i + 1) % ring.length]]))
      .filter(side => CropSystem.fromSides([side], 0, 0) < reachM + 2)
  }

  /** How far a point is from the nearest of some sides. */
  private static fromSides(sides: readonly [Flat, Flat][], x: number, z: number): number {
    let nearest = Infinity
    for (const [a, b] of sides) {
      const [dx, dz] = [b.x - a.x, b.z - a.z]
      const square = dx * dx + dz * dz
      const share = square === 0 ? 0 : Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / square))
      nearest = Math.min(nearest, Math.hypot(a.x + dx * share - x, a.z + dz * share - z))
    }
    return nearest
  }

  /** Whether a point is inside the outline and outside its holes (even-odd). */
  static inside(rings: readonly Flat[][], x: number, z: number): boolean {
    let inside = false
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[i]
        const b = ring[j]
        if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside
      }
    }
    return inside
  }
}
