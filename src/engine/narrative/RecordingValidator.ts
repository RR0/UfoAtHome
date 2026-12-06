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
