type JsonSchemaNode = {
  $ref?: string
  anyOf?: JsonSchemaNode[]
  type?: string | string[]
  enum?: unknown[]
  properties?: Record<string, JsonSchemaNode>
  additionalProperties?: boolean | JsonSchemaNode
  items?: JsonSchemaNode
}

/**
 * Checks a recording against the published sighting.schema.json, and for what that schema cannot
 * say: the same checks as the skill's own validate.py, so that a file the drafting button accepts is
 * one the skill would have accepted too.
 *
 * Understands exactly the part of JSON Schema the published schema uses (type, a list of types
 * included, enum, properties, additionalProperties, items, anyOf, $ref), which is all it takes and
 * keeps it free of a validator library in the browser. Says nothing of required fields: a draft is
 * partial by design, and what it leaves out is left to the editor.
 */
export class RecordingValidator {

  constructor(private readonly schema: JsonSchemaNode & { $defs?: unknown }) {
  }

  /** One line per problem, with the path to it; none when the recording is valid. */
  problems(recording: unknown): string[] {
    return [
      ...this.errors(recording, this.schema, ""),
      ...RecordingValidator.provenanceProblems(recording, ""),
      ...RecordingValidator.shapelessBodies(recording)
    ]
  }

  /**
   * What a recording drafted from an account must hold beyond that: its interpretation is the observer's own reading, so each body
   * is seen where they said. Not asked of every file: a hypothesis that places a body elsewhere (a triangulation, a known aircraft)
   * is how the gap with the account is shown, and the skill writes those.
   */
  readingProblems(recording: unknown): string[] {
    return [
      ...this.problems(recording),
      ...RecordingValidator.misdirectedBodies(recording),
      ...RecordingValidator.unseenShapes(recording)
    ]
  }

  /** The narrowest the frame is across, for its height: a portrait-ish 4:3 stage, so that what is in the field is in it on any screen. */
  static readonly FRAME_ASPECT = 4 / 3

  /**
   * The shapes the observer never had in their field: at none of the instants the timeline states a direction for them is it inside
   * the field of the pose at that instant (heading and pitch blended between the keyframes either side, the shorter way round). The
   * observer saw what they describe, so a reconstruction that keeps their eyes elsewhere throughout shows nothing. Never asked at
   * every instant: a phenomenon is there before it is noticed, and an observer looks away. Only where the track states a heading:
   * an unknown one is not a wrong one.
   */
  private static unseenShapes(recording: unknown): string[] {
    const bare = RecordingValidator.bare
    if (!RecordingValidator.isObject(recording)) return []
    const track = bare(recording.observerTrack)
    const timeline = bare(recording.timeline)
    const poses = (RecordingValidator.isObject(track) && Array.isArray(bare(track.keyframes)) ? bare(track.keyframes) as unknown[] : [])
      .filter(RecordingValidator.isObject)
      .map(keyframe => ({ t: RecordingValidator.numberOf(keyframe.t), pose: bare(keyframe.pose) }))
      .filter((key): key is { t: number, pose: Record<string, unknown> } => key.t !== undefined && RecordingValidator.isObject(key.pose))
      .sort((a, b) => a.t - b.t)
    const keyframes = RecordingValidator.isObject(timeline) ? bare(timeline.keyframes) : undefined
    if (poses.length === 0 || !Array.isArray(keyframes)) return []
    // Each channel held from the keyframe that last stated it, as the loader does (see ObserverTrack.fromJSON).
    const look: { t: number, headingDeg?: number, pitchDeg: number, fovDeg: number }[] = []
    for (const { t, pose } of poses) {
      const before = look[look.length - 1]
      look.push({
        t,
        headingDeg: RecordingValidator.numberOf(pose.headingDeg) ?? before?.headingDeg,
        pitchDeg: RecordingValidator.numberOf(pose.pitchDeg) ?? before?.pitchDeg ?? 0,
        fovDeg: RecordingValidator.numberOf(pose.fovDeg) ?? before?.fovDeg ?? 60
      })
    }
    const at = (t: number) => {
      const next = look.findIndex(key => key.t >= t)
      if (next <= 0) return look[next === 0 ? 0 : look.length - 1]
      const a = look[next - 1], b = look[next]
      const f = (t - a.t) / (b.t - a.t)
      const turn = a.headingDeg === undefined || b.headingDeg === undefined ? undefined
        : ((((b.headingDeg - a.headingDeg) % 360) + 540) % 360) - 180
      return {
        t,
        headingDeg: turn === undefined ? undefined : a.headingDeg! + turn * f,
        pitchDeg: a.pitchDeg + (b.pitchDeg - a.pitchDeg) * f,
        fovDeg: a.fovDeg + (b.fovDeg - a.fovDeg) * f
      }
    }
    // Per source: whether it was ever in the field, and the first instant it was said to be somewhere, as an example.
    const seen = new Map<string, { inField: boolean, example?: string }>()
    keyframes.forEach((keyframe, k) => {
      const t = RecordingValidator.isObject(keyframe) ? RecordingValidator.numberOf(keyframe.t) : undefined
      const shapes = RecordingValidator.isObject(keyframe) ? bare(keyframe.shapes) : undefined
      if (t === undefined || !Array.isArray(shapes)) return
      const view = at(t)
      if (view.headingDeg === undefined) return
      const halfHeightDeg = view.fovDeg / 2
      const halfWidthDeg = Math.atan(Math.tan(halfHeightDeg * Math.PI / 180) * RecordingValidator.FRAME_ASPECT) * 180 / Math.PI
      shapes.forEach((entry, i) => {
        const shape = RecordingValidator.isObject(entry) ? bare(entry.shape) : undefined
        const aim = RecordingValidator.isObject(shape) ? bare(shape.aim) : undefined
        const azimuthDeg = RecordingValidator.isObject(aim) ? RecordingValidator.numberOf(aim.azimuthDeg) : undefined
        const altitudeDeg = RecordingValidator.isObject(aim) ? RecordingValidator.numberOf(aim.altitudeDeg) : undefined
        const sourceId = RecordingValidator.isObject(entry) && typeof entry.sourceId === "string" ? entry.sourceId : undefined
        if (azimuthDeg === undefined || altitudeDeg === undefined || sourceId === undefined) return
        const source = seen.get(sourceId) ?? { inField: false }
        seen.set(sourceId, source)
        const acrossDeg = ((((azimuthDeg - view.headingDeg!) % 360) + 540) % 360) - 180
        const upDeg = altitudeDeg - view.pitchDeg
        if (Math.abs(acrossDeg) <= halfWidthDeg && Math.abs(upDeg) <= halfHeightDeg) {
          source.inField = true
        } else if (!source.example) {
          const deg = (value: number) => `${Math.round(value)}°`
          source.example = `at t=${t} (/timeline/keyframes/${k}/shapes/${i}) it is at azimuth ${deg(azimuthDeg)}, altitude `
            + `${deg(altitudeDeg)}, and the observer looks at ${deg((view.headingDeg! + 360) % 360)}, pitch ${deg(view.pitchDeg)}, `
            + `in a field ${deg(2 * halfWidthDeg)} across and ${deg(view.fovDeg)} high`
        }
      })
    })
    return [...seen].filter(([, source]) => !source.inField).map(([sourceId, source]) =>
      `/timeline: the shape "${sourceId}" is never in the observer's field, ${source.example}. They saw it, so the reconstruction `
      + `would show nothing: turn their look towards it in observerTrack (a keyframe a fraction of a second after they noticed it, `
      + `then following it as it moves)`)
  }

  /** How far, in degrees, a body placed in the world may be seen from where the shape it explains was said to be. */
  static readonly DIRECTION_TOLERANCE_DEG = 5

  /**
   * The bodies placed in the world (east, north, a height over the origin's ground) that the observer would not see where they said
   * the shape the body explains was: a body read from the account is what the observer saw, so it is seen in their direction, at
   * every instant both state.
   * Checked only where the geometry is plain: an observer who stays put, a height over the origin's ground (`altitudeM`), and a
   * keyframe of the body and one of the shape at the same instant. A body given by its direction (`azimuthDeg`/`altitudeDeg`) is
   * where the observer looked by construction, and one over the relief (`altitudeAboveGroundM`, `onGround`) needs the relief.
   */
  private static misdirectedBodies(recording: unknown): string[] {
    const bare = RecordingValidator.bare
    if (!RecordingValidator.isObject(recording)) return []
    const interpretation = bare(recording.interpretation)
    const bodies = RecordingValidator.isObject(interpretation) ? bare(interpretation.bodies) : undefined
    const timeline = bare(recording.timeline)
    const keyframes = RecordingValidator.isObject(timeline) ? bare(timeline.keyframes) : undefined
    const track = bare(recording.observerTrack)
    const poses = (RecordingValidator.isObject(track) && Array.isArray(bare(track.keyframes)) ? bare(track.keyframes) as unknown[] : [])
      .map(keyframe => RecordingValidator.isObject(keyframe) ? bare(keyframe.pose) : undefined)
      .filter(RecordingValidator.isObject)
    if (!Array.isArray(bodies) || !Array.isArray(keyframes)) return []
    // An observer who moves is not where east and north are counted from, past the start.
    const first = poses[0]
    const stays = poses.every(pose => (pose.lat === undefined || bare(pose.lat) === bare(first.lat))
      && (pose.lng === undefined || bare(pose.lng) === bare(first.lng)))
    if (!stays) return []
    const eyeM = (RecordingValidator.numberOf(first?.elevationM) ?? 0) + 1.6
    const aims = new Map<string, { azimuthDeg: number, altitudeDeg: number }>()
    for (const keyframe of keyframes) {
      const t = RecordingValidator.isObject(keyframe) ? RecordingValidator.numberOf(keyframe.t) : undefined
      const shapes = RecordingValidator.isObject(keyframe) ? bare(keyframe.shapes) : undefined
      if (t === undefined || !Array.isArray(shapes)) continue
      for (const entry of shapes) {
        const shape = RecordingValidator.isObject(entry) ? bare(entry.shape) : undefined
        const aim = RecordingValidator.isObject(shape) ? bare(shape.aim) : undefined
        const azimuthDeg = RecordingValidator.isObject(aim) ? RecordingValidator.numberOf(aim.azimuthDeg) : undefined
        const altitudeDeg = RecordingValidator.isObject(aim) ? RecordingValidator.numberOf(aim.altitudeDeg) : undefined
        if (RecordingValidator.isObject(entry) && typeof entry.sourceId === "string" && azimuthDeg !== undefined && altitudeDeg !== undefined) {
          aims.set(`${entry.sourceId}@${t}`, { azimuthDeg, altitudeDeg })
        }
      }
    }
    const problems: string[] = []
    bodies.forEach((body, index) => {
      const explains = RecordingValidator.isObject(body) ? bare(body.explains) : undefined
      const keys = RecordingValidator.isObject(body) ? bare(body.track) : undefined
      if (!Array.isArray(explains) || !Array.isArray(keys)) return
      keys.forEach((key, k) => {
        if (!RecordingValidator.isObject(key)) return
        const t = RecordingValidator.numberOf(key.t)
        const eastM = RecordingValidator.numberOf(key.eastM)
        const northM = RecordingValidator.numberOf(key.northM)
        const heightM = RecordingValidator.numberOf(key.altitudeM)
        if (t === undefined || eastM === undefined || northM === undefined || heightM === undefined) return
        if (key.azimuthDeg !== undefined || key.altitudeAboveGroundM !== undefined || bare(key.onGround) === true) return
        const azimuthDeg = (Math.atan2(eastM, northM) * 180 / Math.PI + 360) % 360
        const altitudeDeg = Math.atan2(heightM - eyeM, Math.hypot(eastM, northM)) * 180 / Math.PI
        for (const sourceId of explains) {
          const aim = aims.get(`${sourceId}@${t}`)
          if (!aim) continue
          const apart = RecordingValidator.separationDeg(azimuthDeg, altitudeDeg, aim.azimuthDeg, aim.altitudeDeg)
          if (apart > RecordingValidator.DIRECTION_TOLERANCE_DEG) {
            const deg = (value: number) => `${Math.round(value)}°`
            problems.push(`/interpretation/bodies/${index}/track/${k}: seen from the observer at azimuth ${deg(azimuthDeg)}, altitude `
              + `${deg(altitudeDeg)}, ${deg(apart)} from where the shape "${sourceId}" it explains was said to be at t=${t} (azimuth `
              + `${deg(aim.azimuthDeg)}, altitude ${deg(aim.altitudeDeg)}): the observer would not see it there. Place it along the `
              + `shape's direction (azimuthDeg, altitudeDeg, distanceM); when the documents contradict each other on where it was, keep `
              + `the direction and say so in the report`)
          }
        }
      })
    })
    return problems
  }

  /** The angle between two directions, degrees. */
  private static separationDeg(azimuthA: number, altitudeA: number, azimuthB: number, altitudeB: number): number {
    const r = Math.PI / 180
    const cos = Math.sin(altitudeA * r) * Math.sin(altitudeB * r)
      + Math.cos(altitudeA * r) * Math.cos(altitudeB * r) * Math.cos((azimuthA - azimuthB) * r)
    return Math.acos(Math.min(1, Math.max(-1, cos))) / r
  }

  /** A value out of its provenance wrapper, when it has one. */
  private static bare(value: unknown): unknown {
    return RecordingValidator.isObject(value) && "value" in value ? value.value : value
  }

  private static numberOf(value: unknown): number | undefined {
    const bare = RecordingValidator.bare(value)
    return typeof bare === "number" && Number.isFinite(bare) ? bare : undefined
  }

  /** The bodies of an interpretation with no model: the schema cannot require one, the player needs one. */
  private static shapelessBodies(recording: unknown): string[] {
    const interpretation = RecordingValidator.isObject(recording) ? recording.interpretation : undefined
    const held = RecordingValidator.isObject(interpretation) && "value" in interpretation ? interpretation.value : interpretation
    const bodies = RecordingValidator.isObject(held) ? held.bodies : undefined
    return Array.isArray(bodies)
      ? bodies.flatMap((body, index) => RecordingValidator.isObject(body) && body.model === undefined
        ? [`/interpretation/bodies/${index}/model: missing; every body needs one: a primitive ({"id": "ellipsoid"}), a catalogue model by id, or a glTF url`]
        : [])
      : []
  }

  private resolve(node: JsonSchemaNode): JsonSchemaNode {
    const ref = node.$ref
    if (ref?.startsWith("#/")) {
      let target: unknown = this.schema
      for (const part of ref.slice(2).split("/")) {
        target = (target as Record<string, unknown>)[part]
      }
      return target as JsonSchemaNode
    }
    return node
  }

  private errors(value: unknown, given: JsonSchemaNode, path: string): string[] {
    const node = this.resolve(given)
    if (node.anyOf) {
      const branches = node.anyOf.map(branch => this.errors(value, branch, path))
      if (branches.some(found => found.length === 0)) {
        return []
      }
      // The bare value's own errors say more than "matches no branch", and the provenance wrapper is
      // always the last branch.
      return branches[0]
    }
    const kinds = node.type === undefined ? [] : Array.isArray(node.type) ? node.type : [node.type]
    if (kinds.length > 0 && !kinds.some(kind => RecordingValidator.isOfType(value, kind))) {
      return [`${path || "/"}: expected ${kinds.join(" or ")}, found ${RecordingValidator.typeOf(value)}`]
    }
    if (node.enum && !node.enum.some(allowed => allowed === value)) {
      return [`${path || "/"}: ${JSON.stringify(value)} is not one of ${node.enum.map(allowed => JSON.stringify(allowed)).join(", ")}`]
    }
    const found: string[] = []
    if (RecordingValidator.isObject(value) && node.properties) {
      for (const [key, inner] of Object.entries(value)) {
        if (key in node.properties) {
          found.push(...this.errors(inner, node.properties[key], `${path}/${key}`))
        } else if (node.additionalProperties === false) {
          found.push(`${path}/${key}: unknown key`)
        }
      }
    }
    if (Array.isArray(value) && node.items) {
      value.forEach((inner, index) => found.push(...this.errors(inner, node.items!, `${path}/${index}`)))
    }
    return found
  }

  /** What a recording's values say of themselves that does not hold together. */
  private static provenanceProblems(value: unknown, path: string): string[] {
    const problems: string[] = []
    if (RecordingValidator.isObject(value)) {
      const source = value.source
      const sourced = RecordingValidator.isObject(source)
      if ("value" in value && value.basis === "established" && sourced && "said" in source) {
        problems.push(`${path || "/"}: established, yet it rests on what the witness said; that is stated, or derived when worked out of it`)
      }
      if ("value" in value && value.basis === "fitted" && sourced && Object.keys(source).length > 0) {
        problems.push(`${path || "/"}: fitted, yet it names a source; a fitted value comes from the reading that turned it, one that rests on something else is stated, derived, measured or assumed`)
      }
      for (const [key, inner] of Object.entries(value)) {
        problems.push(...RecordingValidator.provenanceProblems(inner, `${path}/${key}`))
      }
    } else if (Array.isArray(value)) {
      value.forEach((inner, index) => problems.push(...RecordingValidator.provenanceProblems(inner, `${path}/${index}`)))
    }
    return problems
  }

  private static isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
  }

  private static isOfType(value: unknown, kind: string): boolean {
    switch (kind) {
      case "string": return typeof value === "string"
      case "number": return typeof value === "number"
      case "integer": return Number.isInteger(value)
      case "boolean": return typeof value === "boolean"
      case "object": return RecordingValidator.isObject(value)
      case "array": return Array.isArray(value)
      case "null": return value === null
      default: return true
    }
  }

  private static typeOf(value: unknown): string {
    return value === null ? "null" : Array.isArray(value) ? "array" : typeof value
  }
}
