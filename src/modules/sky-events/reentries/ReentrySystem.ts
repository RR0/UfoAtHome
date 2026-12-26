import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Points, Vector3, type MeshBasicMaterial, type PointsMaterial } from "three"
import type { HorizontalPosition } from "../../../engine/astronomy/CelestialPositions.js"
import type { ReentryFragmentView } from "./Reentry.js"
import { PointSources } from "../../../render3d/PointSources.js"
import { SkyRibbons } from "../../../render3d/SkyRibbons.js"
import { horizontalToCartesian, magnitudeToBrightness, STAR_BRIGHTNESS_TIERS, starBrightnessTierIndex } from "../../../render3d/skyColors.js"

interface Vector {
  x: number
  y: number
  z: number
}

interface TrainSection {
  point: Vector
  halfWidth: number
  brightness: number
}

/**
 * Draws the burning pieces of a re-entry: each a bright point with its glowing tail along the path
 * it has just flown.
 *
 * The head is a point source, drawn as stars and satellites are — the same tiers, the same ramp
 * against the same magnitude limit — because at a hundred kilometres and more a piece metres
 * across is a point, and what an eye sees of it is that point's glare. The tail is a ribbon, as a
 * meteor's is, for the reason MeteorSystem gives: WebGL ignores a line's width. Unlike a meteor's,
 * it does not run along a great circle drawn from a radiant: it is the piece's own past positions,
 * each seen from the observer, so its curve and its foreshortening are those of the real path.
 *
 * In the celestial group, at the radius meteors burn at: a re-entry is no nearer, and shows no
 * parallax against a few metres of eye height.
 */
export class ReentrySystem {
  /** Drawn where meteors are, just inside the star sphere, for the same reason. */
  private static readonly RADIUS = 840
  /** Each cross section runs from a faint outer edge through a narrow hot core to the other edge. */
  private static readonly ROW = 5
  private static readonly INDICES_PER_SEGMENT = (ReentrySystem.ROW - 1) * 6
  /** Linear intensity at the edge of the core, relative to its centre. */
  private static readonly SHOULDER = 0.045

  readonly object = new Group()
  private readonly tiers: Points[]
  private readonly trains: Mesh
  private readonly positions: Float32Array
  private readonly colors: Float32Array
  private shown = 0
  /** The pieces drawn, each with the direction of its head and the magnitude it was drawn at: what a pointer names (see nearest). */
  private drawn: { direction: Vector3, view: ReentryFragmentView, magnitude: number }[] = []

  constructor() {
    this.object.name = "reentries"
    this.tiers = STAR_BRIGHTNESS_TIERS.map(tier => {
      const points = new Points(new BufferGeometry(), PointSources.material(tier.size, false))
      PointSources.track(points)
      points.frustumCulled = false
      this.object.add(points)
      return points
    })
    // Two rows per segment, shared by all four strips. The static index buffer lets the
    // diffuse wake ride in the same draw as the core without duplicating their vertices.
    const segments = 2048
    const vertices = segments * 2 * ReentrySystem.ROW
    this.positions = new Float32Array(vertices * 3)
    this.colors = new Float32Array(vertices * 3)
    const geometry = new BufferGeometry()
    const indices = []
    for (let start = 0; start < vertices; start += 2 * ReentrySystem.ROW) {
      for (let i = start; i < start + ReentrySystem.ROW - 1; i++) {
        const j = i + ReentrySystem.ROW
        indices.push(i, j, i + 1, j, j + 1, i + 1)
      }
    }
    geometry.setIndex(indices)
    geometry.setAttribute("position", new BufferAttribute(this.positions, 3))
    geometry.setAttribute("color", new BufferAttribute(this.colors, 3))
    geometry.setDrawRange(0, 0)
    this.trains = new Mesh(geometry,
      SkyRibbons.material())
    this.trains.frustumCulled = false
    SkyRibbons.track(this.trains)
    this.object.add(this.trains)
  }

  /** The drawn piece nearest a direction, within `thresholdCos` of it, the brightest when several are as near: what a pointer is on. */
  nearest(aim: Vector3, thresholdCos: number): { view: ReentryFragmentView, magnitude: number } | undefined {
    let best: { view: ReentryFragmentView, magnitude: number } | undefined
    let bestCos = thresholdCos
    for (const candidate of this.drawn) {
      const cos = candidate.direction.dot(aim)
      if (cos > bestCos || (best && cos === bestCos && candidate.magnitude < best.magnitude)) {
        bestCos = cos
        best = candidate
      }
    }
    return best
  }

  /** The unit direction of a point of the observer's sky, in the scene's axes (see horizontalToCartesian). */
  private static directionOf(point: HorizontalPosition): Vector3 {
    const { x, y, z } = horizontalToCartesian(point.altitudeDeg, point.azimuthDeg, 1)
    return new Vector3(x, y, z)
  }

  /** How many pieces are drawn — read by tests and by whatever has to know one is showing. */
  get count(): number {
    return this.shown
  }

  /**
   * Draws these pieces against that magnitude limit, through the clouds' `transmission` and the
   * air's `light` (see SatelliteField.set, the same two).
   */
  set(views: ReadonlyArray<ReentryFragmentView>, magnitudeLimit: number, transmission: (position: HorizontalPosition) => number,
    light: (position: HorizontalPosition, magnitude: number) => readonly [number, number, number], pixelRad: number): void {
    const byTier: { x: number; y: number; z: number; r: number; g: number; b: number }[][] = this.tiers.map(() => [])
    let vertex = 0
    let shown = 0
    const tint = new Color()
    this.drawn = []
    for (const view of views) {
      const through = transmission(view.head)
      if (through <= 0) continue
      const magnitude = view.magnitude - 2.5 * Math.log10(through)
      if (magnitude > magnitudeLimit) continue
      shown++
      this.drawn.push({ direction: ReentrySystem.directionOf(view.head), view, magnitude })
      tint.set(view.color)
      // Faded on the screen as well as in magnitude (see ReentryFragmentView.fade): it dims and shrinks over its whole fade.
      const brightness = magnitudeToBrightness(magnitude, magnitudeLimit) * view.fade
      const { x, y, z } = horizontalToCartesian(view.head.altitudeDeg, view.head.azimuthDeg, ReentrySystem.RADIUS)
      const [r, g, b] = light(view.head, magnitude)
      const shade = view.fade
      // The hue of its own fire on the light that arrives: a share per channel, the brightest kept.
      const peak = Math.max(tint.r, tint.g, tint.b) || 1
      tint.setRGB(r * tint.r, g * tint.g, b * tint.b).multiplyScalar(shade / peak)
      byTier[starBrightnessTierIndex(brightness)].push({ x, y, z, r: tint.r, g: tint.g, b: tint.b })
      vertex = this.pushTrain(vertex, view, tint, pixelRad)
    }
    this.shown = shown
    this.tiers.forEach((points, index) => {
      const entries = byTier[index]
      const positions = new Float32Array(entries.length * 3)
      const colors = new Float32Array(entries.length * 3)
      entries.forEach((entry, i) => {
        positions.set([entry.x, entry.y, entry.z], i * 3)
        colors.set([entry.r, entry.g, entry.b], i * 3)
      })
      points.geometry.dispose()
      const geometry = new BufferGeometry()
      geometry.setAttribute("position", new BufferAttribute(positions, 3))
      geometry.setAttribute("color", new BufferAttribute(colors, 3))
      points.geometry = geometry
    })
    const geometry = this.trains.geometry
    geometry.setDrawRange(0, vertex / (2 * ReentrySystem.ROW) * ReentrySystem.INDICES_PER_SEGMENT)
    for (const name of ["position", "color"]) {
      const attribute = geometry.getAttribute(name) as BufferAttribute
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0, vertex * 3)
      attribute.needsUpdate = true
    }
  }

  /**
   * Distribute the train's illuminance over its projected solid angle. The same linear
   * light is seen through the air as at the head, before eye adaptation or camera exposure.
   * Neither the display pixel floor nor inspection magnification can add flux to a line.
   */
  private pushTrain(vertex: number, view: ReentryFragmentView, light: Color, resolutionRad: number): number {
    const { train, trainRadiusM, trainLightRatio } = view
    const segments = train.length - 1
    if (segments <= 0 || !trainLightRatio) return vertex
    const radius = ReentrySystem.RADIUS
    const sections = train.map((sample, i) => ({
      point: horizontalToCartesian(sample.altitudeDeg, sample.azimuthDeg, radius),
      halfWidth: radius * Math.max(resolutionRad, trainRadiusM / (1000 * sample.distanceKm)),
      brightness: (1 - view.trainFraction * i / segments) ** 2
    }))
    // Integrate the tent with two faint wings across its width, then along the
    // sampled arc. Positions and widths are in sky-shell units, area in steradians.
    const integral = (row: TrainSection) => row.brightness * row.halfWidth * (1 + 4 * ReentrySystem.SHOULDER)
    let area = 0
    for (let i = 1; i <= segments; i++) {
      const a = sections[i - 1], b = sections[i]
      const length = Math.hypot(b.point.x - a.point.x, b.point.y - a.point.y, b.point.z - a.point.z)
      area += length * (integral(a) + integral(b)) / (2 * radius * radius)
    }
    if (!(area > 0)) return vertex
    light.multiplyScalar(trainLightRatio / area)
    for (let i = 1; i <= segments; i++) {
      if (vertex + 2 * ReentrySystem.ROW > this.positions.length / 3) break
      const from = sections[i - 1], to = sections[i]
      const normal = this.cross(from.point, to.point)
      const length = Math.hypot(normal.x, normal.y, normal.z)
      if (length < 1e-9) continue
      const perp = { x: normal.x / length, y: normal.y / length, z: normal.z / length }
      vertex = this.pushRow(vertex, from, perp, light)
      vertex = this.pushRow(vertex, to, perp, light)
    }
    return vertex
  }

  private pushRow(vertex: number, section: TrainSection, perp: Vector, tint: Color): number {
    const { point, halfWidth, brightness } = section
    const wake = halfWidth * 4
    const shoulder = ReentrySystem.SHOULDER * brightness
    vertex = this.push(vertex, this.across(point, perp, wake, -1), 0, tint)
    vertex = this.push(vertex, this.across(point, perp, halfWidth, -1), shoulder, tint)
    vertex = this.push(vertex, point, brightness, tint)
    vertex = this.push(vertex, this.across(point, perp, halfWidth, 1), shoulder, tint)
    return this.push(vertex, this.across(point, perp, wake, 1), 0, tint)
  }

  private across(point: Vector, perp: Vector, halfWidth: number, offset: number): Vector {
    return { x: point.x + perp.x * halfWidth * offset, y: point.y + perp.y * halfWidth * offset, z: point.z + perp.z * halfWidth * offset }
  }

  private push(vertex: number, point: Vector, brightness: number, tint: Color): number {
    const i = vertex * 3
    this.positions[i] = point.x
    this.positions[i + 1] = point.y
    this.positions[i + 2] = point.z
    // Keep a superbolide below the half-float target's overflow limit (as for the solar disc).
    this.colors[i] = Math.min(60000, brightness * tint.r)
    this.colors[i + 1] = Math.min(60000, brightness * tint.g)
    this.colors[i + 2] = Math.min(60000, brightness * tint.b)
    return vertex + 1
  }

  private cross(a: Vector, b: Vector): Vector {
    return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }
  }

  dispose(): void {
    for (const points of this.tiers) {
      points.geometry.dispose()
      ;(points.material as PointsMaterial).dispose()
    }
    this.trains.geometry.dispose()
    ;(this.trains.material as MeshBasicMaterial).dispose()
    this.object.removeFromParent()
  }
}
