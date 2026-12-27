import { DustCloud } from "./DustCloud.js"
import type { DustSample } from "./ReentryDust.js"
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Points, Ray, Vector3, type MeshBasicMaterial, type PointsMaterial } from "three"
import type { HorizontalPosition } from "../../../engine/astronomy/CelestialPositions.js"
import type { ReentryFragmentView, SkyPoint } from "./Reentry.js"
import { PointSources } from "../../../render3d/PointSources.js"
import { SkyDetection } from "../../../render3d/SkyDetection.js"
import { SkyRibbons } from "../../../render3d/SkyRibbons.js"
import { horizontalToCartesian, magnitudeToBrightness, STAR_BRIGHTNESS_TIERS, starBrightnessTierIndex } from "../../../render3d/skyColors.js"

export type ReentryPick =
  | { part: "head", view: ReentryFragmentView, magnitude: number }
  | { part: "train" | "dust", reentryId: string, position: Pick<SkyPoint, "altitudeDeg" | "distanceKm"> }

interface Vector {
  x: number
  y: number
  z: number
}

interface TrainSection {
  point: Vector
  halfWidth: number
  brightness: number
  tint: Color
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
  private readonly dust = new DustCloud()
  private readonly trains: Mesh
  private readonly positions: Float32Array
  private readonly colors: Float32Array
  private shown = 0
  private pixelRad = 0
  /** Two samples per emitted strip, aligned with the two vertex rows. */
  private readonly trainRows: SkyPoint[] = []
  private readonly trainEvents: string[] = []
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
    this.object.add(this.trains, this.dust.mesh)
  }

  /** The drawn piece nearest a direction, within `thresholdCos` of it, the brightest when several are as near: what a pointer is on. */
  nearest(aim: Vector3, thresholdCos: number) {
    let best: typeof this.drawn[number] | undefined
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

  /** A direct hit on a trail takes precedence over a nearby head's generous star-sized hover area. */
  pick(aim: Vector3, thresholdCos: number, toleranceRad: number): ReentryPick | undefined {
    const head = this.nearest(aim, thresholdCos)
    // Even a few pixels can cover many distinct trails in a wide view.
    if (head && head.direction.dot(aim) >= Math.cos(this.pixelRad)) return { part: "head", ...head }
    const train = this.pickTrain(aim, toleranceRad)
    if (train) return train
    const dust = this.dust.pick(aim, toleranceRad)
    if (dust) return { part: "dust", reentryId: dust.reentryId, position: dust.position }
    return head && { part: "head", ...head }
  }

  private pickTrain(aim: Vector3, toleranceRad: number): ReentryPick | undefined {
    if (!this.trainRows.length) return undefined
    const ray = new Ray(new Vector3(), aim)
    const a = new Vector3(), b = new Vector3(), edge = new Vector3(), closest = new Vector3()
    let best: ReentryPick | undefined
    let bestSq = Infinity
    const centre = Math.floor(ReentrySystem.ROW / 2) * 3
    const lit = (row: number) => this.colors[row + centre] || this.colors[row + centre + 1] || this.colors[row + centre + 2]
    for (let i = 0; i < this.trainRows.length; i += 2) {
      const first = i * ReentrySystem.ROW * 3
      const second = first + ReentrySystem.ROW * 3
      // Ignore a dark gap even if other sections of this same train are visible.
      if (!lit(first) && !lit(second)) continue
      a.fromArray(this.positions, first + centre)
      b.fromArray(this.positions, second + centre)
      const distanceSq = ray.distanceSqToSegment(a, b, undefined, closest)
      if (distanceSq >= bestSq) continue
      const lengthSq = a.distanceToSquared(b)
      if (!lengthSq) continue
      const f = Math.min(1, Math.sqrt(a.distanceToSquared(closest) / lengthSq))
      const mix = (x: number, y: number) => x + (y - x) * f
      const width = mix(edge.fromArray(this.positions, first).distanceTo(a), edge.fromArray(this.positions, second).distanceTo(b))
      if (distanceSq > (width + ReentrySystem.RADIUS * toleranceRad) ** 2) continue
      const from = this.trainRows[i], to = this.trainRows[i + 1]
      bestSq = distanceSq
      best = { part: "train", reentryId: this.trainEvents[i / 2], position: {
        altitudeDeg: mix(from.altitudeDeg, to.altitudeDeg), distanceKm: mix(from.distanceKm, to.distanceKm)
      } }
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

  get hasLight(): boolean {
    return this.shown > 0 || this.trains.geometry.drawRange.count > 0 || this.dust.mesh.geometry.drawRange.count > 0
  }

  /**
   * Draws these pieces against that magnitude limit, through the clouds' `transmission` and the
   * air's `light` (see SatelliteField.set, the same two).
   */
  set(views: ReadonlyArray<ReentryFragmentView>, magnitudeLimit: number, transmission: (position: HorizontalPosition) => number,
    light: (position: HorizontalPosition, magnitude: number) => readonly [number, number, number], pixelRad: number,
    detection?: SkyDetection, relativeScale = 1, dust: DustSample[][] = []): void {
    const byTier: { x: number; y: number; z: number; r: number; g: number; b: number }[][] = this.tiers.map(() => [])
    let vertex = 0
    let shown = 0
    const tint = new Color()
    this.pixelRad = pixelRad
    this.drawn = []
    this.trainRows.length = this.trainEvents.length = 0
    for (const view of views) {
      tint.set(view.color)
      tint.multiplyScalar(view.fade / (Math.max(tint.r, tint.g, tint.b) || 1))
      const arriving = (position: HorizontalPosition, magnitude: number, through = transmission(position)): Color => {
        if (!(through > 0)) return new Color(0, 0, 0)
        const [r, g, b] = light(position, magnitude)
        return new Color(r * tint.r, g * tint.g, b * tint.b).multiplyScalar(through)
      }
      // A detached luminous wake can still stand out when its head is lost against the sky.
      vertex = this.pushTrain(vertex, view, arriving, pixelRad, detection, relativeScale)
      const through = transmission(view.head)
      if (!(through > 0)) continue
      const magnitude = view.magnitude - 2.5 * Math.log10(through)
      const source = arriving(view.head, view.magnitude, through)
      const speed = view.motion && detection ? detection.speed(view.head, view.motion.past, view.motion.seconds) : 0
      const visibility = detection ? SkyDetection.visibility(ReentrySystem.luminance(source) / relativeScale,
        detection.headLimitLux(view.head.altitudeDeg, speed)) : magnitude <= magnitudeLimit ? 1 : 0
      if (!visibility) continue
      shown++
      this.drawn.push({ direction: ReentrySystem.directionOf(view.head), view, magnitude })
      const brightness = magnitudeToBrightness(magnitude, magnitudeLimit) * view.fade
      const { x, y, z } = horizontalToCartesian(view.head.altitudeDeg, view.head.azimuthDeg, ReentrySystem.RADIUS)
      source.multiplyScalar(visibility)
      byTier[starBrightnessTierIndex(brightness)].push({ x, y, z, r: source.r, g: source.g, b: source.b })
    }
    this.dust.set(dust, ReentrySystem.RADIUS)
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

  private static luminance(color: Color): number {
    return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b
  }

  /** Normalise the quadratic decay for steady emission, then light each sample
   * with the flux deposited there. A flare cannot illuminate the earlier path.
   * The optical area sets visibility. Only the displayed area includes the
   * pixel floor, so changing the viewport cannot change detection. */
  private pushTrain(vertex: number, view: ReentryFragmentView,
    arriving: (position: HorizontalPosition, magnitude: number) => Color, pixelRad: number,
    detection: SkyDetection | undefined, relativeScale: number): number {
    const { train, trainRadiusM, trainLightRatio } = view
    const segments = train.length - 1
    if (segments <= 0 || !trainLightRatio) return vertex
    const radius = ReentrySystem.RADIUS
    const sections = train.map((sample, i) => {
      const width = Math.max(detection?.resolutionRad ?? 0, trainRadiusM / (1000 * sample.distanceKm))
      return {
        point: horizontalToCartesian(sample.altitudeDeg, sample.azimuthDeg, radius),
        halfWidth: radius * Math.max(pixelRad, width),
        opticalWidth: radius * width,
        brightness: (1 - view.trainFraction * i / segments) ** 2,
        tint: arriving(sample, view.trainMagnitudes[i])
      }
    })
    let area = 0, opticalArea = 0
    for (let i = 1; i <= segments; i++) {
      const a = sections[i - 1], b = sections[i]
      const length = Math.hypot(b.point.x - a.point.x, b.point.y - a.point.y, b.point.z - a.point.z)
      const weight = length * (1 + 4 * ReentrySystem.SHOULDER) / (2 * radius * radius)
      area += weight * (a.brightness * a.halfWidth + b.brightness * b.halfWidth)
      opticalArea += weight * (a.brightness * a.opticalWidth + b.brightness * b.opticalWidth)
    }
    if (!(area > 0)) return vertex
    const patch = Math.max(opticalArea, (detection?.resolutionRad ?? 0) ** 2)
    let visible = false
    for (let i = 0; i <= segments; i++) {
      const row = sections[i]
      const flux = ReentrySystem.luminance(row.tint) * trainLightRatio * row.brightness
      if (detection && flux > 0) {
        const threshold = detection.trainLimitCdM2(train[i].altitudeDeg, patch)
        row.brightness *= SkyDetection.visibility(flux / (relativeScale * patch), threshold)
      }
      if (flux > 0 && row.brightness > 0) visible = true
      row.tint.multiplyScalar(trainLightRatio / area)
    }
    return visible ? this.pushSections(vertex, sections, view) : vertex
  }

  private pushSections(vertex: number, sections: TrainSection[], view: ReentryFragmentView): number {
    if (sections.length < 2) return vertex
    // Adjacent strips must share the exact same edge.
    const perpendicular = (i: number) => {
      const normal = this.cross(sections[Math.max(0, i - 1)].point, sections[Math.min(sections.length - 1, i + 1)].point)
      const length = Math.hypot(normal.x, normal.y, normal.z)
      return length > 1e-9 ? { x: normal.x / length, y: normal.y / length, z: normal.z / length } : undefined
    }
    let previous = perpendicular(0)
    for (let i = 1; i < sections.length; i++) {
      if (vertex + 2 * ReentrySystem.ROW > this.positions.length / 3) break
      const next = perpendicular(i)
      if (previous && next) {
        this.trainRows.push(view.train[i - 1], view.train[i])
        this.trainEvents.push(view.reentryId)
        vertex = this.pushRow(vertex, sections[i - 1], previous)
        vertex = this.pushRow(vertex, sections[i], next)
      }
      previous = next
    }
    return vertex
  }

  private pushRow(vertex: number, section: TrainSection, perp: Vector): number {
    const { point, halfWidth, brightness, tint } = section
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
    this.dust.dispose()
    this.trains.geometry.dispose()
    ;(this.trains.material as MeshBasicMaterial).dispose()
    this.object.removeFromParent()
  }
}
