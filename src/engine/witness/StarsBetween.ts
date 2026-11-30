import { HorizontalFrame, type ObserverGeo } from "../astronomy/CelestialPositions.js"
import { BRIGHT_STARS } from "../astronomy/brightStarCatalog.js"
import type { ShapeAim } from "../shape/Shape.js"

/**
 * What a witness said of the sky between lights seen together: that no star showed between them ("none", the usual ground for a dark body
 * outlined by its lights), or that stars did ("seen").
 */
export type StarsBetweenSaid = "none" | "seen"

/**
 * What saying it is worth, once the stars that were there are counted:
 * - `uninformative`: no star bright enough to be noticed passed between the lights, so not seeing one says nothing;
 * - `weak`: one or two did, or for too short a time, so not seeing them is a slight hint;
 * - `telling`: three or more did, for long enough, so not seeing any hints that something hid them, a hint and never a proof (a witness
 *   watching bright moving lights may well not notice faint stars beside them);
 * - `consistent`: stars were seen, and there were stars to see: a body filling the space between the lights is excluded;
 * - `inconsistent`: stars were seen where none bright enough to be seen passed: another light, or a detail added afterwards.
 */
export type StarsBetweenVerdict = "uninformative" | "weak" | "telling" | "consistent" | "inconsistent"

/** The stars the catalogue holds, brightest first (see StarCatalog): J2000 right ascension in hours, declination in degrees, magnitude. */
export interface StarList {
  count: number
  ra: ArrayLike<number>
  dec: ArrayLike<number>
  mag: ArrayLike<number>
}

export interface StarsBetweenInput {
  said: StarsBetweenSaid
  /** The directions of the lights at `t` ms of the observation, undefined when they are not all there. */
  aimsAt(t: number): readonly ShapeAim[] | undefined
  durationMs: number
  /** The instant `t` ms of the observation is. */
  dateAt(t: number): Date
  observer: ObserverGeo
  /** The faintest magnitude the witness could see at that instant: the sky's limit, with its light pollution and its Moon. */
  limitAt(date: Date): number
  stars: StarList
}

/** A star that passed between the lights, and for how long. */
export interface StarBetween {
  /** Its proper name, when it is one of the bright stars that have one. */
  name?: string
  mag: number
  seconds: number
  /** Whether it was bright enough to be noticed by a witness looking at the lights (see StarsBetween.ATTENTION). */
  noticeable: boolean
}

export interface StarsBetweenResult {
  said: StarsBetweenSaid
  verdict: StarsBetweenVerdict
  /** The stars that passed between the lights, brightest first. */
  stars: StarBetween[]
  /** How many of them were bright enough to be noticed. */
  noticeable: number
  /** The largest area the lights enclosed, square degrees. */
  areaDeg2: number
  /** How long the lights were seen together, seconds. */
  seconds: number
  /** The faintest magnitude seen at the start, and the one noticed by a witness looking at the lights. */
  limit: number
}

/**
 * Whether "no stars between the lights" says anything (see docs/witness-error-model.md, "Stars between the lights"). A witness who saw lights
 * moving together often describes a dark body they outline (Hartmann 1968; Bullard 2014), and the absence of stars between them is the usual
 * ground for it. That absence is only worth what there was to see: the stars of the catalogue are walked through the space the lights
 * enclosed, instant by instant, down to the magnitude the sky let the witness see. A triangle five degrees across under a suburban sky holds
 * a fifth of a star on average: not seeing one says nothing. Glare round bright lights, which hides the stars nearest them, is not counted
 * yet; it would only lower the count.
 */
export class StarsBetween {

  /**
   * How much fainter than the sky's limit a star goes unnoticed by a witness whose attention is on bright moving lights: one magnitude,
   * argued from inattentional blindness (Mack & Rock 1998; Simons & Chabris 1999), never measured on stars.
   */
  static readonly ATTENTION = 1
  /** How many noticeable stars make not seeing any a hint, and for at least how long the lights were watched. */
  static readonly TELLING_STARS = 3
  static readonly TELLING_SECONDS = 5
  /** At most this many instants are looked at, at least one a second. */
  private static readonly SAMPLES = 120

  static of(input: StarsBetweenInput): StarsBetweenResult | undefined {
    const step = Math.max(1000, input.durationMs / StarsBetween.SAMPLES)
    const passed = new Map<number, { inside: number }>()
    let areaDeg2 = 0
    let seen = 0
    let firstLimit: number | undefined
    for (let t = 0; t <= input.durationMs; t += step) {
      const aims = input.aimsAt(t)
      if (!aims || aims.length < 3) continue
      seen++
      const date = input.dateAt(t)
      const limit = input.limitAt(date)
      firstLimit ??= limit
      const polygon = StarsBetween.hull(aims)
      if (!polygon) continue
      areaDeg2 = Math.max(areaDeg2, polygon.areaDeg2)
      const frame = new HorizontalFrame(date, input.observer)
      for (let index = 0; index < input.stars.count && input.stars.mag[index] <= limit; index++) {
        const position = frame.position(input.stars.ra[index], input.stars.dec[index])
        if (StarsBetween.angle(position, polygon.center) > polygon.radiusDeg) continue
        if (!StarsBetween.inside(polygon, position)) continue
        const star = passed.get(index) ?? { inside: 0 }
        star.inside += step / 1000
        passed.set(index, star)
      }
    }
    if (seen === 0 || firstLimit === undefined) return undefined
    const seconds = seen * step / 1000
    const noticeAt = firstLimit - StarsBetween.ATTENTION
    const stars = [...passed.entries()].sort(([a], [b]) => input.stars.mag[a] - input.stars.mag[b]).map(([index, star]) => {
      const mag = input.stars.mag[index]
      const name = mag < 3 ? StarsBetween.nameOf(input.stars.ra[index], input.stars.dec[index]) : undefined
      return { ...(name ? { name } : {}), mag, seconds: star.inside, noticeable: mag <= noticeAt }
    })
    const noticeable = stars.filter(star => star.noticeable).length
    const verdict: StarsBetweenVerdict = input.said === "seen"
      ? stars.length > 0 ? "consistent" : "inconsistent"
      : noticeable === 0 ? "uninformative"
      : noticeable >= StarsBetween.TELLING_STARS && seconds >= StarsBetween.TELLING_SECONDS ? "telling" : "weak"
    return { said: input.said, verdict, stars, noticeable, areaDeg2, seconds, limit: firstLimit }
  }

  /** The convex hull of the lights, drawn on the plane tangent to the sky at their centre (gnomonic), in degrees. */
  private static hull(aims: readonly ShapeAim[]): { center: ShapeAim, radiusDeg: number, points: [number, number][], areaDeg2: number } | undefined {
    const vectors = aims.map(StarsBetween.vector)
    const sum = vectors.reduce((total, v) => [total[0] + v[0], total[1] + v[1], total[2] + v[2]], [0, 0, 0])
    const center = StarsBetween.aimOf(sum)
    const points = aims.map(aim => StarsBetween.project(center, aim)).filter((point): point is [number, number] => point !== undefined)
    if (points.length < 3) return undefined
    const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    const lower: [number, number][] = []
    for (const point of sorted) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop()
      lower.push(point)
    }
    const upper: [number, number][] = []
    for (const point of [...sorted].reverse()) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop()
      upper.push(point)
    }
    const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)]
    if (hull.length < 3) return undefined
    let twice = 0
    for (let i = 0; i < hull.length; i++) {
      const [x1, y1] = hull[i], [x2, y2] = hull[(i + 1) % hull.length]
      twice += x1 * y2 - x2 * y1
    }
    const radiusDeg = Math.max(...aims.map(aim => StarsBetween.angle(aim, center)))
    return { center, radiusDeg, points: hull, areaDeg2: Math.abs(twice) / 2 }
  }

  /** Whether a direction is inside the hull (counter-clockwise). */
  private static inside(polygon: { center: ShapeAim, points: [number, number][] }, aim: ShapeAim): boolean {
    const point = StarsBetween.project(polygon.center, aim)
    if (!point) return false
    const { points } = polygon
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length]
      if ((x2 - x1) * (point[1] - y1) - (y2 - y1) * (point[0] - x1) < 0) return false
    }
    return true
  }

  /** A direction on the plane tangent to the sky at `center`, in degrees east and up of it; undefined behind it. */
  private static project(center: ShapeAim, aim: ShapeAim): [number, number] | undefined {
    const c = StarsBetween.vector(center), v = StarsBetween.vector(aim)
    const along = c[0] * v[0] + c[1] * v[1] + c[2] * v[2]
    if (along <= 0) return undefined
    const zenith: [number, number, number] = [0, 0, 1]
    let east: [number, number, number] = [zenith[1] * c[2] - zenith[2] * c[1], zenith[2] * c[0] - zenith[0] * c[2], zenith[0] * c[1] - zenith[1] * c[0]]
    let length = Math.hypot(...east)
    if (length < 1e-9) {
      east = [1, 0, 0]
      length = 1
    }
    east = [east[0] / length, east[1] / length, east[2] / length]
    const up: [number, number, number] = [c[1] * east[2] - c[2] * east[1], c[2] * east[0] - c[0] * east[2], c[0] * east[1] - c[1] * east[0]]
    const toDeg = 180 / Math.PI
    return [(v[0] * east[0] + v[1] * east[1] + v[2] * east[2]) / along * toDeg, (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / along * toDeg]
  }

  private static vector(aim: ShapeAim): [number, number, number] {
    const az = aim.azimuthDeg * Math.PI / 180, alt = aim.altitudeDeg * Math.PI / 180
    return [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt)]
  }

  private static aimOf([x, y, z]: number[]): ShapeAim {
    const length = Math.hypot(x, y, z) || 1
    return { azimuthDeg: ((Math.atan2(x, y) * 180 / Math.PI) + 360) % 360, altitudeDeg: Math.asin(z / length) * 180 / Math.PI }
  }

  private static angle(a: ShapeAim, b: ShapeAim): number {
    const u = StarsBetween.vector(a), v = StarsBetween.vector(b)
    return Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) * 180 / Math.PI
  }

  /** The name of a bright star at those coordinates, when it has one. */
  private static nameOf(raHours: number, decDeg: number): string | undefined {
    return BRIGHT_STARS.find(star => Math.abs(star.raHours - raHours) < 0.01 && Math.abs(star.decDeg - decDeg) < 0.1)?.name
  }
}
