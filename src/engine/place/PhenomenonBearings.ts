import type { ShapeAim } from "../shape/Shape.js"
import type { AngularExtent } from "../shape/ApparentSize.js"
import type { SaidText } from "../model/SaidText.js"

/** Something as it is seen from the witness's place: a shape of the account, or a body of a reading as it looks from there. */
export interface SeenInSky {
  aim?: ShapeAim
  angular?: AngularExtent
  /** 0 opaque to 1, which nobody sees. */
  transparency: number
  title?: SaidText
  /** Where it was, metres from the recording's origin, when that is known and not supposed (see BodyPlaces). */
  place?: { eastM: number, northM: number }
}

/** Which way something seen in the sky was from the witness: a direction over the ground, never a place on it. */
export interface PhenomenonBearing {
  /** Degrees clockwise from true north. */
  azimuthDeg: number
  /** Degrees above the horizon. */
  altitudeDeg: number
  /** Half of the azimuth it took up, degrees: all of a formation's, from one end to the other. */
  halfWidthDeg: number
  /** What is seen that way, by the ids it was given under. */
  sourceIds: string[]
}

interface Seen extends PhenomenonBearing {
  placed: boolean
}

/**
 * The directions a map can show of what is seen at one instant.
 *
 * One for each thing and not for each shape: a craft drawn in five parts, or a formation of nine lights a degree apart, is one way to look,
 * and as many sectors over each other would say no more than one does. Only from a direction the recording states (see BaseShape.aim), and only
 * where its place is not known: what can be marked where it was needs no sector toward it, nor does what is seen with it.
 */
export class PhenomenonBearings {

  /** What is seen nearer to the zenith than this is overhead: its azimuth says nothing of where it was. */
  private static readonly OVERHEAD_DEG = 80
  /** Shapes no further apart than this, edge to edge, are looked at together. */
  private static readonly TOGETHER_DEG = 3

  static of(things: ReadonlyMap<string, SeenInSky>): PhenomenonBearing[] {
    const seen: Seen[] = []
    for (const [sourceId, { aim, angular, transparency, place }] of things) {
      if (!aim || transparency >= 1 || Math.abs(aim.altitudeDeg) > PhenomenonBearings.OVERHEAD_DEG) continue
      // An apparent width spans more azimuth the higher it is.
      const halfWidthDeg = Math.min(90, (angular?.widthDeg ?? 0) / 2 / Math.cos(aim.altitudeDeg * Math.PI / 180))
      seen.push({ azimuthDeg: aim.azimuthDeg, altitudeDeg: aim.altitudeDeg, sourceIds: [sourceId], halfWidthDeg, placed: place !== undefined })
    }
    // Widest first, so that what is drawn on a thing joins it and does not move its direction.
    seen.sort((a, b) => b.halfWidthDeg - a.halfWidthDeg)
    const groups: Seen[] = []
    for (const one of seen) {
      let joined = one
      // Joining widens a group, which may then reach another.
      for (let i = groups.findIndex(group => PhenomenonBearings.together(group, joined)); i >= 0; i = groups.findIndex(group => PhenomenonBearings.together(group, joined))) {
        joined = PhenomenonBearings.join(groups.splice(i, 1)[0], joined)
      }
      groups.push(joined)
    }
    return groups.filter(group => !group.placed).map(({ azimuthDeg, altitudeDeg, halfWidthDeg, sourceIds }) => ({ azimuthDeg, altitudeDeg, halfWidthDeg, sourceIds }))
  }

  /** How far to turn from one azimuth to another, the shorter way, clockwise positive. */
  private static turn(fromDeg: number, toDeg: number): number {
    return ((toDeg - fromDeg) % 360 + 540) % 360 - 180
  }

  private static together(a: Seen, b: Seen): boolean {
    return Math.abs(PhenomenonBearings.turn(a.azimuthDeg, b.azimuthDeg)) - a.halfWidthDeg - b.halfWidthDeg <= PhenomenonBearings.TOGETHER_DEG
  }

  /** Both as one, from the leftmost edge to the rightmost: `a` itself when `b` lies within it. */
  private static join(a: Seen, b: Seen): Seen {
    const away = PhenomenonBearings.turn(a.azimuthDeg, b.azimuthDeg)
    const left = Math.min(-a.halfWidthDeg, away - b.halfWidthDeg)
    const right = Math.max(a.halfWidthDeg, away + b.halfWidthDeg)
    return {
      azimuthDeg: ((a.azimuthDeg + (left + right) / 2) % 360 + 360) % 360,
      altitudeDeg: a.halfWidthDeg >= b.halfWidthDeg ? a.altitudeDeg : b.altitudeDeg,
      sourceIds: [...a.sourceIds, ...b.sourceIds],
      placed: a.placed || b.placed,
      halfWidthDeg: Math.min(180, (right - left) / 2)
    }
  }
}
