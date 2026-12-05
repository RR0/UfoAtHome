import type { DecorMasks } from "./DecorMasks.js"
import type { BodyState, LocalPoint } from "./BodyPlacement.js"
import { BODY_PRIMITIVES } from "./Interpretation.js"
import type { AngularExtent } from "../shape/ApparentSize.js"
import type { ShapeAim } from "../shape/Shape.js"
import type { Timeline } from "../model/Timeline.js"
import type { SaidText } from "../model/SaidText.js"
import { WitnessError, type ErrorModel } from "../witness/WitnessError.js"
import type { WitnessConditions } from "../model/Account.js"
import type { Basis, Provenance, ValueRange } from "../persistence/Provenance.js"
import { BodyGlare } from "./BodyGlare.js"

const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI

/** What a body looks like from the observer's eye: the direction of its centre and how much of the
 * sky it takes up. */
export interface Projection {
  aim: ShapeAim
  angular: AngularExtent
}

/**
 * What contradicts a stated value: by default the fixed tolerances below, the same for every observer and every value; with an error
 * model, the law of each value (see docs/witness-error-model.md, step 4) — a direction beyond the heading's spread or outside the
 * elevation's one-sided law, a size outside the band its law gives.
 */
export interface ConfrontationTolerance {
  /** @param said On what each angle of the direction rests, when the recording says: one read off a picture is not an estimate. */
  direction(stated: ShapeAim, predicted: ShapeAim, halfWidthDeg: number, said?: SaidDirection): boolean
  /**
   * @param how How the size was given, when the recording says (see StatedValue.how): a size compared with a known object is not an arm's length.
   * @param basis On what it rests, when the recording says.
   * @param resolutionDeg The finest detail the instrument then kept, degrees: what a measured size is known to within.
   */
  size(stated: number, predicted: number, how?: string, basis?: Basis, resolutionDeg?: number): boolean
}

/** On what each angle of a stated direction rests, and how it was given, where the provenance says. */
export interface SaidDirection {
  azimuth?: { basis?: Basis, how?: string, range?: ValueRange }
  altitude?: { basis?: Basis, how?: string, range?: ValueRange }
}

/** On what a phenomenon's stated values at an instant rest, where the provenance says: its direction, and its size. */
export interface StatedBases {
  direction?: SaidDirection
  size?: { basis?: Basis, how?: string, resolutionDeg?: number }
}

/**
 * How large a light is seen, as the eye makes it (see BodyGlare.TYCHO): the angular diameter, degrees, of a point source giving `lux` at the eye.
 * What the confrontation measures a body that carries lamps by, where it is larger than its outline.
 */
export interface LightSeeing {
  diameterDeg(lux: number): number
}

/** On what the direction and size of a phenomenon rest at the keyframe at `t`, and how they were given, when its provenance says (see StatedValue). */
export type StatedBasesOf = (t: number, sourceId: string) => StatedBases

/** Which part of the account an interpretation fails to reproduce. */
/** "masked": nearer than what the account says hid it then (see DecorMasks), so it would have been seen in front of it. */
export type Disagreement = "direction" | "width" | "height" | "masked"

/** One phenomenon of the account, set beside the body that claims to be it, at one instant. */
export interface ConfrontationReading {
  sourceId: string
  /** What the account calls that phenomenon, when it names it. */
  title?: SaidText
  bodyId: string
  /** What the observer said: their own direction and angles, when the recording states them. */
  stated: { aim?: ShapeAim, angular?: AngularExtent, sizeHow?: string, bases?: StatedBases }
  /** What the body, standing where the interpretation puts it, would have looked like. */
  predicted: Projection
  /** Degrees between the two directions — undefined when the recording states none. */
  separationDeg?: number
  /** Whether what it would have looked like is the light of its lamps, larger than its outline, by a law that is contested (see BodyGlare.TYCHO). */
  lightSized?: boolean
  /** Predicted over stated. */
  widthRatio?: number
  heightRatio?: number
  /** What the account says hid it at this instant, how far that stood along the line of sight, and how far the body is. */
  masked?: { decorId: string, distanceM: number, bodyDistanceM: number }
  disagreements: Disagreement[]
}

/**
 * Sets an interpretation against the account it interprets, one instant at a time.
 *
 * The account is angles, and a body in metres standing in the world IMPLIES angles: stand it
 * where the interpreter says, look at it from where the observer stood, and it has a direction and
 * an apparent size. When those are not what the observer said, the interpretation is contradicted
 * — not the account, which is the one thing here nobody gets to correct. Where it holds, it is
 * only consistent: many bodies at many distances project the same way, which is exactly why a
 * reading that agrees proves little and one that disagrees proves something.
 *
 * The outline is taken from the body's bounding ellipsoid (or box, for a box), turned by its
 * attitude, and measured across and up in the observer's own view of it — the same two axes the
 * recording's `angular` states. A model is measured by its box: close enough to test a claim, and
 * no closer than the claim itself.
 */
export class BodyConfrontation {
  /** A direction is contradicted beyond this many degrees, or half the thing's own width, whichever
   * is larger: pointing at a disc a degree across from half a degree off is still pointing at it. */
  static readonly DIRECTION_TOLERANCE_DEG = 1
  /** An apparent size is contradicted beyond this factor either way — a observer who said "the size
   * of a coin at arm's length" is not wrong about a thing a third larger. */
  static readonly SIZE_TOLERANCE = 1.5

  /** How many points around the outline are measured. */
  private static readonly RINGS = 12
  private static readonly SEGMENTS = 24

  constructor(private readonly timeline: Timeline, private readonly tolerance?: ConfrontationTolerance, private readonly basesOf?: StatedBasesOf,
              private readonly seeing?: LightSeeing, private readonly masks?: DecorMasks) {
  }

  /**
   * What a body looks like, its lights taken in: its outline, or the light its lamps make in the eye where that is larger (see BodyGlare). An
   * airliner at night is the light of its landing lights, not its airframe.
   */
  private projectionWithLights(body: BodyState, eye: LocalPoint, t: number, outline: LocalPoint[] | undefined): (Projection & { lightSized?: boolean }) | undefined {
    const projection = BodyConfrontation.projectionOf(body, eye, outline)
    if (!projection || !this.seeing || !body.lamps?.length) return projection
    const distanceM = Math.hypot(body.eastM - eye.eastM, body.northM - eye.northM, body.upM - eye.upM)
    const lightDeg = this.seeing.diameterDeg(BodyGlare.luxAt(BodyGlare.candelaToward(body, eye, t), distanceM))
    if (!(lightDeg > projection.angular.widthDeg || lightDeg > projection.angular.heightDeg)) return projection
    return {
      aim: projection.aim,
      angular: { widthDeg: Math.max(projection.angular.widthDeg, lightDeg), heightDeg: Math.max(projection.angular.heightDeg, lightDeg) },
      lightSized: true
    }
  }

  /**
   * On what the direction and size of a phenomenon rest at `t`, where the provenance says: those of the last keyframe at or before `t`
   * stating each. "Like the full Moon" is a `recalled-object`, which its law does not shrink as it does a size estimated at arm's length;
   * a direction read off a picture is `measured`, held to the instrument's error rather than to a law of how witnesses estimate.
   */
  /** @param resolutionAt The finest detail the instrument keeps at an instant, degrees (see Sighting.resolutionDegAt): given to a measured size. */
  static statedBases(timeline: Pick<Timeline, "allKeyframes">, provenance: Provenance, resolutionAt?: (t: number) => number | undefined): StatedBasesOf {
    const entryAt = (path: string, axis: string) => {
      const entry = provenance.at(`${path}.${axis}`) ?? provenance.at(path)
      return entry ? { ...(entry.basis ? { basis: entry.basis } : {}), ...(entry.how ? { how: entry.how } : {}), ...(entry.range !== undefined ? { range: entry.range } : {}) } : undefined
    }
    // Looked up when a comparison asks, a few times a frame, rather than gathered: the editor changes the provenance in place.
    return (t, sourceId) => {
      const keyframes = timeline.allKeyframes
      const bases: StatedBases = {}
      for (let k = keyframes.length - 1; k >= 0 && (!bases.direction || !bases.size); k--) {
        const key = keyframes[k]
        if (key.t > t) continue
        const n = key.shapes.findIndex(state => state.sourceId === sourceId)
        if (n < 0) continue
        const at = `timeline.keyframes.${k}.shapes.${n}.shape`
        const shape = key.shapes[n].shape
        if (!bases.size && shape.angular) bases.size = entryAt(`${at}.angular`, "widthDeg") ?? {}
        if (!bases.direction && shape.aim) {
          const azimuth = entryAt(`${at}.aim`, "azimuthDeg")
          const altitude = entryAt(`${at}.aim`, "altitudeDeg")
          bases.direction = { ...(azimuth ? { azimuth } : {}), ...(altitude ? { altitude } : {}) }
        }
      }
      if (bases.size?.basis === "measured" || bases.size?.basis === "established") {
        const resolutionDeg = resolutionAt?.(t)
        if (resolutionDeg !== undefined) bases.size = { ...bases.size, resolutionDeg }
      }
      return bases
    }
  }

  /** The tolerances the laws of `model` give, for an observer in `conditions`: what is contradicted is what is outside its law. */
  static lawsOf(model: ErrorModel, conditions?: WitnessConditions): ConfrontationTolerance {
    return {
      direction(stated, predicted, halfWidthDeg, said) {
        const heading = WitnessError.law(model, { kind: "heading", value: stated.azimuthDeg, ...said?.azimuth }, conditions)
        const turn = Math.abs(((((predicted.azimuthDeg - stated.azimuthDeg) % 360) + 540) % 360) - 180)
        const elevation = WitnessError.law(model, { kind: "elevation", value: stated.altitudeDeg, ...said?.altitude }, conditions)
        const slack = Math.max(BodyConfrontation.DIRECTION_TOLERANCE_DEG, halfWidthDeg)
        return turn > (heading.high ?? stated.azimuthDeg) - stated.azimuthDeg + slack
          || predicted.altitudeDeg > (elevation.high ?? stated.altitudeDeg) + slack
          || predicted.altitudeDeg < (elevation.low ?? stated.altitudeDeg) - slack
      },
      size(stated, predicted, how, basis, resolutionDeg) {
        const law = WitnessError.law(model, { kind: "angularSize", value: stated, how, ...(basis ? { basis } : {}), ...(resolutionDeg !== undefined ? { resolutionDeg } : {}) }, conditions)
        return predicted < (law.low ?? stated) / BodyConfrontation.SIZE_TOLERANCE || predicted > (law.high ?? stated) * BodyConfrontation.SIZE_TOLERANCE
      }
    }
  }

  /**
   * Every phenomenon a body explains that the account draws at `t`, set against that body.
   *
   * @param outlineOf Points of a body's actual surface, where whoever draws it has them — the
   *   node of a model its `outlineNode` names, which a box round the whole model (legs spread wider
   *   than the hull) would overstate. The ellipsoid or the box when it has none.
   */
  at(t: number, bodies: BodyState[], eye: LocalPoint, outlineOf?: (body: BodyState) => LocalPoint[] | undefined): ConfrontationReading[] {
    const readings: ConfrontationReading[] = []
    // Bodies of one ensemble are one thing to the account: a flock taken for a craft. Measured as one, by all their outlines together,
    // under the ensemble's id (see BodyJson.ensemble).
    const ensembles = new Map<string, BodyState[]>()
    const measured: { id: string, explains: string[], predicted: (Projection & { lightSized?: boolean }) | undefined, members: BodyState[] }[] = []
    for (const body of bodies) {
      if (body.ensemble && body.explains.length > 0) {
        const members = ensembles.get(body.ensemble)
        if (members) members.push(body)
        else ensembles.set(body.ensemble, [body])
        continue
      }
      measured.push({ id: body.id, explains: body.explains, predicted: this.projectionWithLights(body, eye, t, outlineOf?.(body)), members: [body] })
    }
    for (const [id, members] of ensembles) {
      const outline = members.flatMap(member => outlineOf?.(member) ?? BodyConfrontation.outlineOf(member))
      measured.push({ id, explains: members[0].explains, predicted: BodyConfrontation.projectionOf(members[0], eye, outline), members })
    }
    for (const body of measured) {
      const predicted = body.predicted
      if (!predicted) continue
      for (const sourceId of body.explains) {
        const shape = this.timeline.getSeenShapeAt(t, sourceId)
        // A phenomenon the observer did not see at this instant (fully transparent) states nothing
        // to measure a body against.
        if (!shape || shape.transparency >= 1) continue
        const bases = this.basesOf?.(t, sourceId)
        const sizeHow = bases?.size?.how
        const reading = BodyConfrontation.compare(sourceId, body.id, { aim: shape.aim, angular: shape.angular, ...(sizeHow ? { sizeHow } : {}), ...(bases ? { bases } : {}) }, { aim: predicted.aim, angular: predicted.angular }, this.tolerance)
        // Where the account says something hid it, the body must have been beyond that: along the direction the witness gave, whatever
        // the direction the body is in (that is the direction's own disagreement). The nearest of an ensemble's members is the one seen first.
        const mask = shape.aim && this.masks?.behindAt(t, sourceId, eye, shape.aim)
        if (mask) {
          const bodyDistanceM = Math.min(...body.members.map(member => Math.hypot(member.eastM - eye.eastM, member.northM - eye.northM, member.upM - eye.upM)))
          reading.masked = { decorId: mask.decorId, distanceM: mask.distanceM, bodyDistanceM }
          if (bodyDistanceM < mask.distanceM) reading.disagreements.push("masked")
        }
        readings.push({
          ...reading,
          ...(predicted.lightSized ? { lightSized: true } : {}),
          title: shape.title
        })
      }
    }
    return BodyConfrontation.bestOfEach(readings)
  }

  /**
   * One reading a phenomenon, where several bodies claim it at an instant: the one that answers it best (fewest disagreements, then the
   * nearest). A phenomenon is one thing, and a reading that offers a flock for each of three passes of the same lights explains each light
   * by the flock that is there, not by the two that are kilometres off, which would contradict it at every instant.
   */
  private static bestOfEach(readings: ConfrontationReading[]): ConfrontationReading[] {
    if (readings.length < 2) return readings
    const best = new Map<string, ConfrontationReading>()
    for (const reading of readings) {
      const held = best.get(reading.sourceId)
      if (!held || BodyConfrontation.answersBetter(reading, held)) best.set(reading.sourceId, reading)
    }
    return best.size === readings.length ? readings : readings.filter(reading => best.get(reading.sourceId) === reading)
  }

  private static answersBetter(a: ConfrontationReading, b: ConfrontationReading): boolean {
    if (a.disagreements.length !== b.disagreements.length) return a.disagreements.length < b.disagreements.length
    return (a.separationDeg ?? Infinity) < (b.separationDeg ?? Infinity)
  }

  static compare(sourceId: string, bodyId: string, stated: ConfrontationReading["stated"], predicted: Projection, tolerance?: ConfrontationTolerance): ConfrontationReading {
    const disagreements: Disagreement[] = []
    const separationDeg = stated.aim ? BodyConfrontation.separationDeg(stated.aim, predicted.aim) : undefined
    if (separationDeg !== undefined) {
      const halfWidth = Math.max(stated.angular?.widthDeg ?? 0, predicted.angular.widthDeg) / 2
      const off = tolerance ? tolerance.direction(stated.aim!, predicted.aim, halfWidth, stated.bases?.direction) : separationDeg > Math.max(BodyConfrontation.DIRECTION_TOLERANCE_DEG, halfWidth)
      if (off) disagreements.push("direction")
    }
    const widthRatio = stated.angular && stated.angular.widthDeg > 0 ? predicted.angular.widthDeg / stated.angular.widthDeg : undefined
    const heightRatio = stated.angular && stated.angular.heightDeg > 0 ? predicted.angular.heightDeg / stated.angular.heightDeg : undefined
    const sizeOff = (ratio: number, statedDeg: number) => tolerance ? tolerance.size(statedDeg, statedDeg * ratio, stated.sizeHow, stated.bases?.size?.basis, stated.bases?.size?.resolutionDeg) : !BodyConfrontation.withinSize(ratio)
    if (widthRatio !== undefined && sizeOff(widthRatio, stated.angular!.widthDeg)) disagreements.push("width")
    if (heightRatio !== undefined && sizeOff(heightRatio, stated.angular!.heightDeg)) disagreements.push("height")
    return { sourceId, bodyId, stated, predicted, separationDeg, widthRatio, heightRatio, disagreements }
  }

  /**
   * What a body looks like from `eye`: its centre's direction, and the angles its outline spans
   * across and up, measured about that direction. Undefined when the eye is inside it.
   */
  static projectionOf(body: BodyState, eye: LocalPoint, outline?: LocalPoint[]): Projection | undefined {
    const points = outline && outline.length > 0 ? outline : BodyConfrontation.outlineOf(body)
    const centre = outline && outline.length > 0 ? BodyConfrontation.centreOf(outline) : body
    const forward = BodyConfrontation.normalized({ eastM: centre.eastM - eye.eastM, northM: centre.northM - eye.northM, upM: centre.upM - eye.upM })
    if (!forward) return undefined
    // Across is horizontal and to the right of the line of sight; up completes the frame. Looking
    // straight up or down there is no "right", and any horizontal will do.
    const right = BodyConfrontation.normalized({ eastM: forward.northM, northM: -forward.eastM, upM: 0 }) ?? { eastM: 1, northM: 0, upM: 0 }
    const up = BodyConfrontation.cross(right, forward)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const point of points) {
      const ray = { eastM: point.eastM - eye.eastM, northM: point.northM - eye.northM, upM: point.upM - eye.upM }
      const depth = BodyConfrontation.dot(ray, forward)
      if (depth <= 0) return undefined
      const x = Math.atan2(BodyConfrontation.dot(ray, right), depth)
      const y = Math.atan2(BodyConfrontation.dot(ray, up), depth)
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
    return {
      aim: {
        azimuthDeg: ((Math.atan2(forward.eastM, forward.northM) * RAD_TO_DEG) + 360) % 360,
        altitudeDeg: Math.asin(Math.max(-1, Math.min(1, forward.upM))) * RAD_TO_DEG
      },
      angular: { widthDeg: (maxX - minX) * RAD_TO_DEG, heightDeg: (maxY - minY) * RAD_TO_DEG }
    }
  }

  /** The middle of a cloud of points: the midpoint of its extent on each axis. */
  private static centreOf(points: LocalPoint[]): LocalPoint {
    const middle = (axis: keyof LocalPoint) => (Math.min(...points.map(p => p[axis])) + Math.max(...points.map(p => p[axis]))) / 2
    return { eastM: middle("eastM"), northM: middle("northM"), upM: middle("upM") }
  }

  /** Degrees between two directions of the sky. */
  static separationDeg(a: ShapeAim, b: ShapeAim): number {
    const altA = a.altitudeDeg * DEG_TO_RAD
    const altB = b.altitudeDeg * DEG_TO_RAD
    const cos = Math.sin(altA) * Math.sin(altB) + Math.cos(altA) * Math.cos(altB) * Math.cos((a.azimuthDeg - b.azimuthDeg) * DEG_TO_RAD)
    return Math.acos(Math.max(-1, Math.min(1, cos))) * RAD_TO_DEG
  }

  private static withinSize(ratio: number): boolean {
    return ratio <= BodyConfrontation.SIZE_TOLERANCE && ratio >= 1 / BodyConfrontation.SIZE_TOLERANCE
  }

  /** Points of the body's surface in the world: its ellipsoid, or its eight corners for a box or a
   * model. */
  private static outlineOf(body: BodyState): LocalPoint[] {
    const a = body.sizeM.widthM / 2
    const b = body.sizeM.lengthM / 2
    const c = body.sizeM.heightM / 2
    const local: [number, number, number][] = []
    const id = body.model.url === undefined ? body.model.id : undefined
    const rounded = id !== undefined && id !== "box" && (BODY_PRIMITIVES as readonly string[]).includes(id)
    if (rounded) {
      for (let ring = 0; ring <= BodyConfrontation.RINGS; ring++) {
        const polar = (ring / BodyConfrontation.RINGS) * Math.PI
        for (let segment = 0; segment < BodyConfrontation.SEGMENTS; segment++) {
          const around = (segment / BodyConfrontation.SEGMENTS) * 2 * Math.PI
          local.push([a * Math.sin(polar) * Math.cos(around), b * Math.sin(polar) * Math.sin(around), c * Math.cos(polar)])
        }
      }
    } else {
      for (const x of [-a, a]) for (const y of [-b, b]) for (const z of [-c, c]) local.push([x, y, z])
    }
    const heading = body.attitude.headingDeg * DEG_TO_RAD
    const pitch = body.attitude.pitchDeg * DEG_TO_RAD
    const roll = body.attitude.rollDeg * DEG_TO_RAD
    return local.map(([across, along, vertical]) => {
      // Roll about the fore-and-aft axis (right side down), then pitch about the across axis (nose
      // up), then heading about the vertical (clockwise from north).
      const x1 = across * Math.cos(roll) + vertical * Math.sin(roll)
      const z1 = -across * Math.sin(roll) + vertical * Math.cos(roll)
      const y2 = along * Math.cos(pitch) - z1 * Math.sin(pitch)
      const z2 = along * Math.sin(pitch) + z1 * Math.cos(pitch)
      return {
        eastM: body.eastM + x1 * Math.cos(heading) + y2 * Math.sin(heading),
        northM: body.northM - x1 * Math.sin(heading) + y2 * Math.cos(heading),
        upM: body.upM + z2
      }
    })
  }

  private static dot(a: LocalPoint, b: LocalPoint): number {
    return a.eastM * b.eastM + a.northM * b.northM + a.upM * b.upM
  }

  private static cross(a: LocalPoint, b: LocalPoint): LocalPoint {
    return {
      eastM: a.northM * b.upM - a.upM * b.northM,
      northM: a.upM * b.eastM - a.eastM * b.upM,
      upM: a.eastM * b.northM - a.northM * b.eastM
    }
  }

  private static normalized(v: LocalPoint): LocalPoint | undefined {
    const length = Math.hypot(v.eastM, v.northM, v.upM)
    return length > 1e-9 ? { eastM: v.eastM / length, northM: v.northM / length, upM: v.upM / length } : undefined
  }
}
