import { ExhaustFlight } from "../../../engine/interpretation/ExhaustFlight.js"
import { ReentrySighting, type DustDeposit, type FragmentAblation, type GeoPoint, type ReentryJson } from "./Reentry.js"

type Position = (t: number) => GeoPoint | undefined

/** A release history belongs to a path, not to a frame. A fragment may no
 * longer be luminous when its dust becomes visible. As with piecesOf, a new
 * recording object invalidates the cache. */
export class DustSource {
  private static readonly cache = new WeakMap<ReentryJson, DustSource[]>()

  readonly step: number
  readonly points: (GeoPoint | undefined)[]

  private constructor(readonly at: Position, readonly profile: DustDeposit[], readonly start: number, readonly stop: number) {
    // At 15 km/s even 30 ms spans several narrow wakes. Resolve their shape
    // spatially and reuse the immutable release positions at every seek.
    const a = at(start), b = at(stop)
    const lengthM = a && b ? ReentrySighting.seenFrom(a, b).distanceKm * 1000 : 0
    const widthM = profile.reduce((sum, row) => sum + row.widthM, 0) / profile.length
    const n = Math.min(512, Math.max(32, Math.ceil((stop - start) / 30), Math.ceil(lengthM / Math.max(1, widthM))))
    this.step = (stop - start) / n
    this.points = Array.from({ length: n + 1 }, (_, i) => at(i === n ? stop : start + this.step * i))
  }

  static of(event: ReentryJson): DustSource[] {
    const cached = this.cache.get(event)
    if (cached) return cached
    const sources: DustSource[] = []
    const add = (at: Position, profile: DustDeposit[], from: number, until: number) => {
      if (profile.length < 2 || !profile.some(row => row.opticalDepth > 0 && row.widthM > 0)) return
      const start = Math.max(from, profile[0].t)
      const stop = Math.min(until, profile[profile.length - 1].t)
      if (stop > start) sources.push(new DustSource(at, profile, start, stop))
    }
    const track = event.track
    if (event.dust && track.length > 1) {
      add(t => ReentrySighting.leadAt(event, t), event.dust, track[0].t, track[track.length - 1].t)
    }
    for (const piece of ReentrySighting.piecesOf(event)) {
      if (!piece.dust && !piece.ablation) continue
      const at = (t: number) => ReentrySighting.pieceAt(event, piece, t)
      const path = piece.track ?? track
      if (path.length < 2) continue
      const from = Math.max(piece.fromT, path[0].t + piece.lagMsAt(piece.fromT))
      const until = Math.min(piece.untilT, path[path.length - 1].t + piece.lagMsAt(piece.untilT))
      if (piece.dust) add(at, piece.dust, from, until)
      else if (piece.ablation) {
        const start = Math.max(from, piece.ablation.fromT ?? from)
        add(at, DustSource.ablate(event, at, piece.ablation, start, until), start, until)
      }
    }
    this.cache.set(event, sources)
    return sources
  }

  /** Standard density and a representative stratospheric temperature unless a
   * sounding is supplied. Log-linear density between levels. */
  private static air(levels: ReentryJson["dustAir"], height: number) {
    if (!levels?.length) return { rho: ExhaustFlight.airDensity(height / 1000), temperature: 220 }
    let i = 0
    while (i < levels.length - 1 && levels[i].heightM < height) i++
    const a = levels[Math.max(i - 1, 0)], b = levels[i]
    const f = b.heightM > a.heightM ? Math.min(1, Math.max(0, (height - a.heightM) / (b.heightM - a.heightM))) : 0
    const rho = a.densityKgM3 > 0 && b.densityKgM3 > 0
      ? a.densityKgM3 * (b.densityKgM3 / a.densityKgM3) ** f
      : Math.max(0, a.densityKgM3 + f * (b.densityKgM3 - a.densityKgM3))
    return { rho, temperature: a.temperatureK + f * (b.temperatureK - a.temperatureK) }
  }

  /** Single spherical body, Cd = 1. Prescribed kinematics, no feedback on
   * the recorded path. dm/ds = -sigma * drag. Integrate the cube root of
   * mass since the frontal area varies as m^(2/3). The inferred column
   * diameter is an order-of-magnitude estimate, twice the cylindrical blast
   * radius sqrt(E' / p) (ReVelle, see doi:10.1002/2014JE004680). */
  private static ablate(event: ReentryJson, at: Position, input: FragmentAblation, start: number, end: number): DustDeposit[] {
    const spec = { ...ReentrySighting.DEFAULT_ABLATION, ...input }
    if (!(end > start && spec.massKg > 0 && spec.densityKgM3 > 0 && spec.sigma > 0 && spec.scatteringM2Kg > 0)) return []
    const rows: DustDeposit[] = []
    let mass = spec.massKg
    const steps = Math.min(512, Math.max(32, Math.ceil((end - start) / 30)))
    const dt = (end - start) / steps
    const areaFactor = Math.PI * (3 / (4 * Math.PI * spec.densityKgM3)) ** (2 / 3)
    let p = at(start)
    for (let i = 0; i < steps && mass > 0 && p; i++) {
      const t = start + i * dt
      const next = i + 1 === steps ? end : start + (i + 1) * dt
      const q = at(next)
      if (!q) break
      const [x, y, z] = ReentrySighting.ecef(p)
      const [u, v, w] = ReentrySighting.ecef(q)
      const ds = Math.hypot(u - x, v - y, w - z)
      const speed = 1000 * ds / dt
      const { rho, temperature } = DustSource.air(event.dustAir, (p.heightM + q.heightM) / 2)
      p = q
      if (!(ds > 0 && rho > 0 && temperature > 0)) {
        rows.push({ t, widthM: 0, opticalDepth: 0 })
        continue
      }
      const drag = 0.5 * rho * speed ** 2 * areaFactor
      const root = Math.cbrt(mass)
      const rate = spec.sigma * 1e-6 * drag / 3
      const travel = Math.min(ds, root / rate)
      const remaining = travel < ds ? 0 : Math.max(0, root - rate * travel) ** 3
      const lostPerM = Math.max(0, mass - remaining) / travel
      const energyPerM = lostPerM * (1e6 / spec.sigma + 0.5 * speed ** 2)
      const widthM = 2 * Math.sqrt(energyPerM / (rho * 287 * temperature))
      const opticalDepth = widthM > 0 ? spec.scatteringM2Kg * lostPerM / widthM : 0
      rows.push({ t, widthM, opticalDepth })
      mass = remaining
      if (!mass || i + 1 === steps) rows.push({ t: mass ? next : t + dt * travel / ds, widthM, opticalDepth: 0 })
    }
    return rows
  }
}
