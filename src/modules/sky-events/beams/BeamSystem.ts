import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from "three"
import type { Vector3 } from "three"
import type { AerialPerspective, Rgb } from "../../../engine/atmosphere/AerialPerspective.js"
import type { SkyEventFrame, SkyEventPickContext, SkyEventSimulation } from "../SkyEventKind.js"
import { SkyDetection } from "../../../render3d/SkyDetection.js"
import { Photometry } from "../../../render3d/Photometry.js"
import { LaserBeamSighting } from "./LaserBeam.js"
import { AtmosphereProfile } from "../../../engine/atmosphere/AtmosphereProfile.js"
import type { BeamJson, BeamView } from "./LaserBeam.js"

/** What the beams are drawn against, at one instant: the frame every event of the sky is drawn in (see SkyEventFrame). */
export type BeamFrame = Pick<SkyEventFrame, "reference" | "origin" | "eastScale" | "siteElevationM" | "eye" | "pixelRad" | "relativeScale" | "air" | "transmittanceTo" | "groundYAt" | "wind">

/** A point of a beam in the scene, as it is drawn (see BeamSystem.drawLines). */
export interface BeamPlaced {
  x: number
  y: number
  z: number
  altitudeM: number
  widthM: number
  powerW: number
  /** How much denser than its mean the haze is there, now (see LaserBeamSighting.patchAt). */
  haze: number
}
type Placed = BeamPlaced

/** What both stretches meeting here see through the same air. The angle of scattering
 * and the direction across the ribbon still belong to each stretch (a mirror can turn it). */
interface BeamEnd {
  point: Placed
  toEye: { x: number, y: number, z: number }
  distance: number
  through: Rgb
  minimum: number
  haloWidth: number
  haloShare: number
}

/**
 * What a beam's light is, as the air turns it towards the eye: per channel, the lumens a metre of it sends there per steradian for each unit
 * of its `powerW` (a watt of a laser, a lumen of a lamp), in its colour of unit luminance. A laser's is its one wavelength's (its efficacy and its
 * spectral colour, see LaserBeamSighting); a lamp's white is three channels, each scattered at its own wavelength (see BeamSystem.white).
 */
export interface BeamSpectrum {
  scatteredAt(air: AerialPerspective, altitudeM: number, haze: number, cosTurn: number): [number, number, number]
}

/** A beam to draw: its id, its points in the scene, and its light. */
export interface BeamLine {
  id: string
  points: BeamPlaced[]
  spectrum: BeamSpectrum
  /** Optional visual contrast test for the shaft, independent of what reaches a cloud. */
  detection?: SkyDetection
}

/**
 * Draws the beams an interpretation claims (see BeamJson): each a ribbon in the scene proper, where its light really is, turned to face the eye
 * and lit, metre by metre, by what the air there scatters of it towards the eye (see LaserBeamSighting).
 *
 * In the scene and not on the celestial shell: a beam crosses the scene a few metres over the heads of the people watching it, passes behind
 * the buildings and the trees, and goes off to a point on the horizon. Additive, since it is light; depth-tested against what stands in front
 * of it, not writing any depth of its own. The air between it and the eye dims it as it does a lamp (see SceneRenderer.transmittanceTo).
 *
 * A beam narrower than two pixels is drawn two pixels wide with the same light, spread: a laser beam a centimetre across, ten metres off, is
 * far below what the eye resolves, and is seen as a line as wide as its acuity, as bright as all its light shared over that.
 */
export class BeamSystem implements SkyEventSimulation<BeamJson> {
  /** The light of a laser of one wavelength: its power in watts, turned into lumens by its efficacy, in its spectral colour. */
  static laser(wavelengthNm: number): BeamSpectrum {
    const colour = LaserBeamSighting.colourOf(wavelengthNm)
    const efficacy = LaserBeamSighting.efficacy(wavelengthNm)
    return {
      scatteredAt: (air, altitudeM, haze, cosTurn) => {
        const coefficients = LaserBeamSighting.coefficientsAt(air, wavelengthNm, altitudeM)
        const scattered = efficacy * LaserBeamSighting.phasedScattering({ ...coefficients, aerosolPerM: coefficients.aerosolPerM * haze }, cosTurn)
        return [scattered * colour[0], scattered * colour[1], scattered * colour[2]]
      }
    }
  }

  /**
   * The light of a lamp of a broad spectrum (a xenon arc, a metal halide), its power in lumens, of `rgb` (linear, of unit luminance): each
   * channel scattered by the air at its own wavelength, as the sky is (see AerialPerspective's channels), so that a white beam seen from the
   * side through clean air is bluer than the lamp, where the molecules scatter most, and as white as the lamp through haze.
   */
  static white(rgb: readonly [number, number, number]): BeamSpectrum {
    return {
      scatteredAt: (air, altitudeM, haze, cosTurn) => {
        const rayleighDensity = AtmosphereProfile.rayleighDensity(altitudeM)
        const aerosolDensity = AtmosphereProfile.aerosolDensity(altitudeM) * haze
        return [0, 1, 2].map(c => rgb[c] * LaserBeamSighting.phasedScattering(
          { rayleighPerM: air.rayleigh[c] * rayleighDensity, aerosolPerM: air.aerosol[c] * aerosolDensity }, cosTurn)) as [number, number, number]
      }
    }
  }

  private static readonly MAX_SEGMENTS = 12000
  /** The least a ribbon is drawn across, in pixels, edge to edge (see ContrailSystem.MIN_PIXELS). */
  private static readonly MIN_PIXELS = 2
  /** Two ribbons, the line and its halo, of two strips of two triangles each. */
  static readonly VERTICES_PER_SEGMENT = 24
  /**
   * How wide the halo round the beam is, radians, full angle, and the share of its light it carries: the glare of the eye or of the lens round
   * a bright line, which the photographs of the Meudon shot show as a faint glow beside it. An angle and not a width in metres, as glare is:
   * the line keeps one width along its whole length, and its halo shows where the line is bright (near the building, where the beam comes
   * towards the eye) and fades where it is dim. Both judged on the photographs, not computed.
   */
  static readonly HALO_RAD = 0.002
  static readonly HALO_SHARE = 0.15
  /** The most a pixel is ever given, relative: under a half float's largest (see PlumeSystem.BRIGHTEST_RELATIVE). */
  private static readonly BRIGHTEST_RELATIVE = 60000

  readonly group = new Group()
  private readonly mesh: Mesh
  private readonly positions = new Float32Array(BeamSystem.MAX_SEGMENTS * BeamSystem.VERTICES_PER_SEGMENT * 3)
  private readonly colors = new Float32Array(BeamSystem.MAX_SEGMENTS * BeamSystem.VERTICES_PER_SEGMENT * 3)
  private segments = 0
  /** The points of each beam as last drawn, in the scene, for what is under the pointer (see pickAt). */
  private drawn: { id: string; points: Placed[] }[] = []
  /** The beams cut into points, for a place and an air: cutting them again is only needed when one of those changes. */
  private cut?: { lat: number; lng: number; air: AerialPerspective; views: Map<BeamJson, BeamView> }

  constructor() {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(this.positions, 3))
    geometry.setAttribute("color", new BufferAttribute(this.colors, 3))
    geometry.setDrawRange(0, 0)
    this.mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 8
    this.mesh.name = "beams"
    this.group.name = "beams"
    this.group.add(this.mesh)
  }

  /** How many stretches of beam are drawn. */
  get segmentCount(): number {
    return this.segments
  }

  /** What the scene holds of the beams (see SkyEventSimulation). */
  get object(): Group {
    return this.group
  }

  get drawnCount(): number {
    return this.segments
  }

  pick(origin: Vector3, direction: Vector3, context: SkyEventPickContext): { id: string; distanceM: number } | undefined {
    return this.pickAt(origin, direction, context.toleranceRad)
  }

  /** Draws `beams` as they are at `t` (ms of the recording). */
  update(beams: readonly BeamJson[], t: number, frame: BeamFrame): void {
    this.drawLines(this.viewsOf(beams, t, frame).map(view => ({ id: view.id, points: this.place(view, t, frame), spectrum: BeamSystem.laser(view.wavelengthNm) })), frame)
  }

  /** The material the beams are drawn with: what another drawing that uses this one may dim by the clouds (see SkyEventClouds.dim). */
  get material(): MeshBasicMaterial {
    return this.mesh.material as MeshBasicMaterial
  }

  /** Draws these beams, already placed in the scene, in place of what was drawn: what update does, and what another kind of beam uses. */
  drawLines(lines: readonly BeamLine[], frame: BeamFrame): void {
    let vertex = 0
    this.segments = 0
    this.drawn = []
    for (const line of lines) {
      const placed = line.points
      this.drawn.push({ id: line.id, points: placed })
      if (placed.length < 2) continue
      let start = this.endAt(placed[0], frame)
      for (let i = 1; i < placed.length; i++) {
        if (this.segments >= BeamSystem.MAX_SEGMENTS) break
        const finish = this.endAt(placed[i], frame)
        const next = this.pushSegment(vertex, start, finish, line, frame)
        start = finish
        if (next > vertex) this.segments++
        vertex = next
      }
    }
    const geometry = this.mesh.geometry
    geometry.setDrawRange(0, vertex)
    for (const name of ["position", "color"] as const) {
      const attribute = geometry.getAttribute(name) as BufferAttribute
      attribute.clearUpdateRanges()
      if (vertex > 0) attribute.addUpdateRange(0, vertex * 3)
      attribute.needsUpdate = true
    }
  }

  private viewsOf(beams: readonly BeamJson[], t: number, frame: BeamFrame): BeamView[] {
    const { lat, lng } = frame.reference
    if (!this.cut || this.cut.lat !== lat || this.cut.lng !== lng || this.cut.air !== frame.air) this.cut = { lat, lng, air: frame.air, views: new Map() }
    const views = this.cut.views
    const stated = new Set(beams)
    // A beam whose light and path do not change has its points kept: only whether it is on depends on the instant. One that moves, or whose
    // light changes, is a new beam at every instant (see LaserBeamSighting.stateAt), cut anew and not kept.
    return LaserBeamSighting.onAt(beams, t).map(beam => {
      if (!stated.has(beam)) return LaserBeamSighting.viewOf(beam, frame.reference, frame.air)
      let view = views.get(beam)
      if (!view) views.set(beam, view = LaserBeamSighting.viewOf(beam, frame.reference, frame.air))
      return view
    })
  }

  /** The points of a beam in the scene, up to where it first meets the ground, each with the haze it crosses there at `t`. */
  private place(view: BeamView, t: number, frame: BeamFrame): Placed[] {
    const placed: Placed[] = []
    const wind = frame.wind ?? { eastMS: 0, northMS: 0 }
    for (const sample of view.samples) {
      const x = frame.origin.x + sample.eastM * frame.eastScale
      const z = frame.origin.z - sample.northM
      const y = sample.upM - frame.siteElevationM
      // The first point is where it leaves the emitter, which may stand on the ground: only what comes after is stopped by it.
      if (placed.length > 0 && y < frame.groundYAt(x, z)) break
      const windAlongMS = wind.eastMS * sample.dirEast + wind.northMS * sample.dirNorth
      const windAcrossMS = wind.eastMS * sample.dirNorth - wind.northMS * sample.dirEast
      const haze = LaserBeamSighting.patchAt(sample.fromSourceM, t, { windAlongMS, windAcrossMS, patchiness: view.patchiness })
      placed.push({ x, y, z, altitudeM: sample.altitudeM, widthM: sample.widthM, powerW: sample.powerW, haze })
    }
    return placed
  }

  /**
   * The most the light of a stretch may change from one end to the other, as a ratio, before the stretch is cut in two: the light is drawn
   * straight between the ends, and near the eye it changes several times over in a few metres, which drawn straight is a staircase.
   */
  private static readonly SMOOTH_RATIO = 1.08
  private static readonly MAX_HALVINGS = 6

  private endAt(point: Placed, frame: BeamFrame): BeamEnd {
    const toEye = { x: frame.eye.x - point.x, y: frame.eye.y - point.y, z: frame.eye.z - point.z }
    const distance = Math.hypot(toEye.x, toEye.y, toEye.z)
    const minimum = BeamSystem.MIN_PIXELS * frame.pixelRad * distance
    const haloWidth = Math.max(point.widthM, BeamSystem.HALO_RAD * distance)
    // The halo takes its share gradually, from as wide as the line to twice as wide.
    const grown = Math.min(1, Math.max(0, haloWidth / minimum - 1))
    const haloShare = BeamSystem.HALO_SHARE * grown * grown * (3 - 2 * grown)
    const through = frame.transmittanceTo(point.x, point.y, point.z)
    return { point, toEye, distance: distance || 1e-3, through, minimum, haloWidth, haloShare }
  }

  private pushSegment(vertex: number, start: BeamEnd, finish: BeamEnd, line: BeamLine, frame: BeamFrame, halvings = 0): number {
    const a = start.point, b = finish.point
    const along = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
    const length = Math.hypot(along.x, along.y, along.z)
    if (length < 1e-6) return vertex
    const direction = { x: along.x / length, y: along.y / length, z: along.z / length }
    if (Math.hypot((a.x + b.x) / 2 - frame.eye.x, (a.y + b.y) / 2 - frame.eye.y, (a.z + b.z) / 2 - frame.eye.z) < 1e-3) return vertex
    // What the air at each end scatters of the beam towards the eye, and what of that reaches the eye: worked out at the ends and not at the
    // middle, so that the next stretch starts from the same light and a beam brightens and fades along its length smoothly, not stretch by stretch.
    const lightAt = ({ point, toEye, distance, through }: BeamEnd) => {
      // The angle the light has to turn by, from the way the beam goes to the way to the eye.
      const cosTurn = (direction.x * toEye.x + direction.y * toEye.y + direction.z * toEye.z) / distance
      const sinTurn = Math.sqrt(Math.max(0, 1 - cosTurn * cosTurn))
      // The haze's share as uneven as the haze is there (see LaserBeamSighting.patchAt); the air's own, even.
      const scattered = line.spectrum.scatteredAt(frame.air, point.altitudeM, point.haze, cosTurn)
      const detection = line.detection
      let visibility = 1
      if (detection?.visual) {
        // Approximate a local stretch by a patch one optical width across.
        // Test its mean luminance before the pixel floor and the halo split.
        const width = Math.max(point.widthM / distance, detection.resolutionRad)
        const luminance = Photometry.luminanceOf([scattered[0] * through[0], scattered[1] * through[1], scattered[2] * through[2]])
          * point.powerW / (distance * width * Math.max(sinTurn, 1e-3))
        const altitude = Math.asin(-toEye.y / distance) * 180 / Math.PI
        visibility = SkyDetection.visibility(luminance, detection.trainLimitCdM2(altitude, width ** 2))
      }
      const across = this.normalise(this.cross(direction, toEye))
      return { sinTurn, scattered, across, visibility }
    }
    const startLight = lightAt(start), endLight = lightAt(finish)
    if (!startLight.visibility && !endLight.visibility) return vertex
    const endOf = (end: BeamEnd, light: typeof startLight, widthM: number, share: number) => {
      const { point, through } = end
      const shown = Math.max(widthM, end.minimum)
      const { sinTurn, scattered, visibility, across } = light
      // A ribbon that fades from its middle to nothing at its edges carries half the light of a flat one as wide: its middle is twice as bright.
      // Its luminance, cd/m²: its light per metre and per steradian towards the eye over the area a metre of it covers (see LaserBeamSighting.luminanceCdM2).
      const luminance = (2 * share * visibility * point.powerW) / (shown * Math.max(sinTurn, 1e-3))
      const level: Rgb = [
        Math.min(BeamSystem.BRIGHTEST_RELATIVE, luminance * scattered[0] * frame.relativeScale * through[0]),
        Math.min(BeamSystem.BRIGHTEST_RELATIVE, luminance * scattered[1] * frame.relativeScale * through[1]),
        Math.min(BeamSystem.BRIGHTEST_RELATIVE, luminance * scattered[2] * frame.relativeScale * through[2])
      ]
      return { point, half: shown / 2, level, across }
    }
    const front = endOf(start, startLight, a.widthM, 1 - start.haloShare)
    const back = endOf(finish, endLight, b.widthM, 1 - finish.haloShare)
    const lineA = Math.max(...front.level), lineB = Math.max(...back.level)
    if (halvings < BeamSystem.MAX_HALVINGS && Math.max(lineA, lineB) > BeamSystem.SMOOTH_RATIO * Math.max(Math.min(lineA, lineB), 1e-12)) {
      const middle: Placed = {
        x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, altitudeM: (a.altitudeM + b.altitudeM) / 2,
        widthM: (a.widthM + b.widthM) / 2, powerW: Math.sqrt(a.powerW * b.powerW), haze: (a.haze + b.haze) / 2
      }
      const mid = this.endAt(middle, frame)
      vertex = this.pushSegment(vertex, start, mid, line, frame, halvings + 1)
      return this.pushSegment(vertex, mid, finish, line, frame, halvings + 1)
    }
    // Nothing past what the buffers hold, however finely the stretches near the eye were cut.
    if ((vertex + BeamSystem.VERTICES_PER_SEGMENT) * 3 > this.positions.length) return vertex
    const ribbon = (from: typeof front, to: typeof front): void => {
      if (Math.max(...from.level) <= 0 && Math.max(...to.level) <= 0) return
      const corner = (end: typeof front, edge: number): void => {
        const i = vertex * 3
        this.positions[i] = end.point.x + end.across.x * end.half * edge
        this.positions[i + 1] = end.point.y + end.across.y * end.half * edge
        this.positions[i + 2] = end.point.z + end.across.z * end.half * edge
        const lit = edge === 0 ? 1 : 0
        this.colors[i] = end.level[0] * lit
        this.colors[i + 1] = end.level[1] * lit
        this.colors[i + 2] = end.level[2] * lit
        vertex++
      }
      for (const outer of [-1, 1] as const) {
        corner(from, outer)
        corner(from, 0)
        corner(to, outer)
        corner(from, 0)
        corner(to, 0)
        corner(to, outer)
      }
    }
    ribbon(front, back)
    if (start.haloShare !== 0 || finish.haloShare !== 0) {
      ribbon(endOf(start, startLight, start.haloWidth, start.haloShare), endOf(finish, endLight, finish.haloWidth, finish.haloShare))
    }
    return vertex
  }

  /**
   * The beam a ray from the eye passes nearest, if it passes within `toleranceRad` of one, and how far along the ray: the angle a stretch of
   * beam is missed by, measured from the eye, so that a beam a centimetre wide is found a few pixels round its line wherever it is.
   */
  pickAt(origin: Vector3, direction: Vector3, toleranceRad: number): { id: string; distanceM: number; line: number } | undefined {
    let best: { id: string; distanceM: number; angle: number; line: number } | undefined
    for (const [line, beam] of this.drawn.entries()) {
      for (let i = 0; i + 1 < beam.points.length; i++) {
        const a = beam.points[i]
        const b = beam.points[i + 1]
        // The closest points of the ray and the stretch, along each (see Eberly's segment-to-line distance).
        const u = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
        const w = { x: a.x - origin.x, y: a.y - origin.y, z: a.z - origin.z }
        const uu = u.x * u.x + u.y * u.y + u.z * u.z
        const ud = u.x * direction.x + u.y * direction.y + u.z * direction.z
        const uw = u.x * w.x + u.y * w.y + u.z * w.z
        const dw = direction.x * w.x + direction.y * w.y + direction.z * w.z
        const denominator = uu - ud * ud
        const s = denominator > 1e-9 ? Math.min(1, Math.max(0, (ud * dw - uw) / denominator)) : 0
        const point = { x: a.x + u.x * s, y: a.y + u.y * s, z: a.z + u.z * s }
        const along = (point.x - origin.x) * direction.x + (point.y - origin.y) * direction.y + (point.z - origin.z) * direction.z
        if (along <= 0) continue
        const off = Math.hypot(point.x - origin.x - direction.x * along, point.y - origin.y - direction.y * along, point.z - origin.z - direction.z * along)
        const angle = Math.atan2(off, along)
        if (angle <= toleranceRad && (!best || angle < best.angle)) best = { id: beam.id, distanceM: Math.hypot(point.x - origin.x, point.y - origin.y, point.z - origin.z), angle, line }
      }
    }
    // Which of the lines drawn (see drawLines), in their order: what tells apart the beams of one searchlight, which share its id.
    return best && { id: best.id, distanceM: best.distanceM, line: best.line }
  }

  private cross(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) {
    return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }
  }

  private normalise(v: { x: number; y: number; z: number }) {
    const length = Math.hypot(v.x, v.y, v.z) || 1
    return { x: v.x / length, y: v.y / length, z: v.z / length }
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as MeshBasicMaterial).dispose()
    this.group.removeFromParent()
  }
}
