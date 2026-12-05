/**
 * Turns the TypeScript type of a recording into the completion data the Player page's JSON editor
 * offers, and writes it to src/generated/sightingSchema.json.
 *
 * Read from the types and not written by hand, for the reason every other derived thing in this
 * project is: a schema typed out beside the model is a second statement of it, free to fall behind
 * the day a field is added. This one cannot — a field that exists is offered, a field that is
 * renamed is offered under its new name, and a string union is offered as its own list of values.
 *
 * The doc comments come with them. That is most of the point: `precipitationIntensity` completing
 * is a convenience, but completing with "0-1; meaningless while precipitationType is none" beside
 * it is the thing that lets somebody discover the format by typing in it.
 *
 * Run with: npm run build:schema (and by build:site, which needs it before the bundle).
 */
import ts from "typescript"
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import path from "node:path"
import { FormatVersion } from "../src/engine/persistence/FormatVersion.js"

/** One key the editor can offer, and what is known about what may follow it. */
interface SchemaField {
  /** What the doc comment says, first sentence only — a completion list is not a manual. In the files written for the editors, the key of
   * that text in the formatTexts files (see TextKeys). */
  doc?: string
  /** "string" | "number" | "boolean" | "object" | "array" | "enum", for the icon and the snippet. */
  type: string
  /** The values, when the type is a union of string literals. */
  values?: string[]
  /** Words worth offering where any other would do as well (a `@suggest` tag on the property): an event's type, of which a case's own may be new.
   * Offered by the editor, and given as examples in the JSON Schema, which they do not restrict. */
  suggest?: string[]
  /** The bounds a number may take (`@minimum` / `@maximum` tags on the property): a humidity is a fraction, not a percentage. */
  minimum?: number
  maximum?: number
  /** The keys of the object this holds, or of an array's element when it holds objects. */
  fields?: Record<string, SchemaField>
  /** Set when the type could not be told apart (a union of a string and an object, like a SaidText,
   * or anything else not recognised below): `type` then only says what to offer, not what is
   * allowed, and the JSON Schema says nothing about it. */
  loose?: true
}

class SchemaBuilder {

  private readonly checker: ts.TypeChecker

  /** Types already being described further up the stack. A recording's own types are not
   * recursive, but nothing stops one becoming so, and an unguarded walk would not survive it. */
  private readonly open = new Set<ts.Type>()

  /** Whether a declaration file is one of RR0's packages (@rr0/data…), whose types the format shares. */
  static fromRR0(fileName: string): boolean {
    return /[\\/]node_modules[\\/]@rr0[\\/]/.test(fileName)
  }

  constructor(private readonly program: ts.Program) {
    this.checker = program.getTypeChecker()
  }

  /** The type of `name` as declared in the program, by its declaration rather than by a global
   * lookup: two interfaces of one name in different files would otherwise resolve arbitrarily. */
  typeNamed(name: string): ts.Type {
    for (const file of this.program.getSourceFiles()) {
      if (file.isDeclarationFile) {
        continue
      }
      for (const statement of file.statements) {
        if ((ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) && statement.name.text === name) {
          return this.checker.getTypeAtLocation(statement.name)
        }
      }
    }
    throw new Error(`No interface or type alias named ${name} in the program`)
  }

  fieldsOf(type: ts.Type): Record<string, SchemaField> {
    const fields: Record<string, SchemaField> = {}
    for (const property of this.offeredPropertiesOf(type)) {
      const declaration = (property.valueDeclaration ?? property.declarations?.[0])!
      fields[property.name] = this.describe(this.checker.getTypeOfSymbolAtLocation(property, declaration), property)
    }
    return fields
  }

  /** The properties of `type` a recording may hold, without describing them (which descends into theirs). */
  private offeredPropertiesOf(type: ts.Type): ts.Symbol[] {
    const offered: ts.Symbol[] = []
    for (const property of this.checker.getPropertiesOfType(type)) {
      const declaration = property.valueDeclaration ?? property.declarations?.[0]
      // Only what this project and RR0's packages declare. A property whose declaration is in any other
      // .d.ts came from the standard library, and offering it would be offering `push`, `map` and
      // `toLocaleString` as keys of a recording — which is what `timeline.groups` did until this line
      // existed. RR0's own types (@rr0/data's PeopleJson, SourceJson…) are the format's too: a recording
      // speaks them, as rr0.org does.
      if (!declaration || (declaration.getSourceFile().isDeclarationFile && !SchemaBuilder.fromRR0(declaration.getSourceFile().fileName))) {
        continue
      }
      // What RR0 keeps for its own older files is neither offered nor written here. This project's own deprecated fields stay: it still
      // reads them (a facade's `plain`), so a file holding one is still a valid file.
      const fromRR0 = SchemaBuilder.fromRR0(declaration.getSourceFile().fileName)
      if (fromRR0 && property.getJsDocTags(this.checker).some(tag => tag.name === "deprecated")) {
        continue
      }
      offered.push(property)
    }
    return offered
  }

  private describe(type: ts.Type, property?: ts.Symbol): SchemaField {
    const doc = property && this.docOf(property)
    const suggest = property && this.suggestionsOf(property)
    const minimum = property && this.boundOf(property, "minimum")
    const maximum = property && this.boundOf(property, "maximum")
    const field: SchemaField = {
      type: "string", ...(doc === undefined ? {} : { doc }), ...(suggest === undefined ? {} : { suggest }),
      ...(minimum === undefined ? {} : { minimum }), ...(maximum === undefined ? {} : { maximum })
    }
    // undefined is what optionality looks like in a union; it says nothing about what may be
    // written there, so it goes before anything else is decided.
    const parts = (type.isUnion() ? type.types : [type]).filter(part => !(part.flags & ts.TypeFlags.Undefined))
    // Before the union is taken apart: `boolean` IS a union in TypeScript, of the two literals, so
    // asking whether every part is one is the only way to recognise it. Left to fall through, it
    // reached the end of this method and came out as free text.
    if (parts.length > 0 && parts.every(part => (part.flags & ts.TypeFlags.BooleanLike) !== 0)) {
      return { ...field, type: "boolean" }
    }
    const literals = parts.filter(part => part.isStringLiteral())
    if (literals.length > 0 && literals.length === parts.length) {
      return { ...field, type: "enum", values: literals.map(part => (part as ts.StringLiteralType).value) }
    }
    // A union of object types — a discriminated one, like Shape's oval and polygon — is described
    // as the sum of its branches. Anything a branch allows is worth offering, and the discriminant
    // comes out as the list of words that choose between them, which is precisely what somebody
    // typing a shape by hand needs to be told. Describing only one branch would be a lie; giving
    // up, which is what this did before the branches were merged, left the editor silent from
    // `shape:` inwards.
    if (parts.length > 1 && parts.every(part => this.isObject(part))) {
      return { ...field, type: "object", fields: this.mergedFieldsOf(parts) }
    }
    const single = parts.length === 1 ? parts[0] : undefined
    if (single === undefined) {
      return { ...field, loose: true }
    }
    if (single.flags & ts.TypeFlags.NumberLike) {
      return { ...field, type: "number" }
    }
    if (single.flags & ts.TypeFlags.BooleanLike) {
      return { ...field, type: "boolean" }
    }
    if (single.flags & ts.TypeFlags.StringLike) {
      return { ...field, type: "string" }
    }
    // A tuple ([r, g, b], [x, y]) is an array too, of a fixed length: written as one in a file, and no object with keys of its own.
    if (this.checker.isTupleType(single)) {
      return { ...field, type: "array" }
    }
    if (this.checker.isArrayType(single)) {
      const element = this.checker.getTypeArguments(single as ts.TypeReference)[0]
      // An array of objects is offered as its element: what a reader needs inside `place: [{…}]`
      // is the keys of one place, and the array itself has no keys of its own to complete.
      return { ...field, type: "array", ...(element && this.isObject(element) ? { fields: this.nestedFieldsOf(element) } : {}) }
    }
    if (this.isObject(single)) {
      return { ...field, type: "object", fields: this.nestedFieldsOf(single) }
    }
    if (single.flags & ts.TypeFlags.Object) {
      // A Record<string, …>: keys of its own choosing, so an object and nothing more.
      return { ...field, type: "object" }
    }
    return { ...field, loose: true }
  }

  /** Whether a type has named keys of its own worth offering. An index-signature-only type
   * (Record<string, …>) has none, so it is left as a plain object rather than described as an
   * empty one — which would read as "nothing goes here" in the editor, the opposite of the truth.
   * An array has none either, whatever its prototype says. */
  private isObject(type: ts.Type): boolean {
    // An intersection is an object too: RR0's types are written as one (PeopleJson is RR0DataJson & its own fields).
    return (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0
      && !this.checker.isArrayType(type)
      && this.offeredPropertiesOf(type).length > 0
  }

  /** The branches' fields as one set. A key several branches share keeps the first description,
   * except when they are all enums: those are unioned, so a discriminant offers every word that
   * can stand there rather than only the first branch's. */
  private mergedFieldsOf(parts: ts.Type[]): Record<string, SchemaField> {
    const merged: Record<string, SchemaField> = {}
    for (const part of parts) {
      for (const [name, field] of Object.entries(this.nestedFieldsOf(part))) {
        const existing = merged[name]
        if (existing === undefined) {
          merged[name] = field
        } else if (existing.values && field.values) {
          merged[name] = { ...existing, values: [...new Set([...existing.values, ...field.values])] }
        }
      }
    }
    return merged
  }

  private nestedFieldsOf(type: ts.Type): Record<string, SchemaField> {
    if (this.open.has(type)) {
      return {}
    }
    this.open.add(type)
    const fields = this.fieldsOf(type)
    this.open.delete(type)
    return fields
  }

  /** The number a `@minimum 0` or `@maximum 1` tag gives a property. */
  private boundOf(property: ts.Symbol, name: "minimum" | "maximum"): number | undefined {
    const tag = property.getJsDocTags(this.checker).find(candidate => candidate.name === name)
    const value = tag?.text ? Number(ts.displayPartsToString(tag.text).trim()) : NaN
    return Number.isFinite(value) ? value : undefined
  }

  /** The words a `@suggest sighting, interview` tag lists on a property. */
  private suggestionsOf(property: ts.Symbol): string[] | undefined {
    const tag = property.getJsDocTags(this.checker).find(candidate => candidate.name === "suggest")
    const words = tag?.text ? ts.displayPartsToString(tag.text).split(/[,\s]+/).filter(word => word !== "") : []
    return words.length > 0 ? words : undefined
  }

  /** The first sentence of the doc comment, flattened. The comments in this project are long by
   * design — they carry the reasoning — and a completion popup is not where that is read. */
  private docOf(property: ts.Symbol): string | undefined {
    const text = ts.displayPartsToString(property.getDocumentationComment(this.checker)).replace(/\s+/g, " ").trim()
    if (text === "") {
      return undefined
    }
    const stop = text.search(/\.(\s|$)/)
    return stop === -1 ? text : text.slice(0, stop + 1)
  }
}

/**
 * The same description, as a JSON Schema anybody can validate a recording against — the published
 * one, at ufoathome.org/schema/1/sighting.schema.json: under the version of the format (see FormatVersion), which is also its $id.
 *
 * Its first reader was somebody building a recording from the documentation alone, who had to dig
 * the field list out of the Player page's minified bundle to check their file. It says what a key
 * may hold and which keys exist (a misspelt one is an error, which is most of what a hand-written
 * file gets wrong), and nothing about which are required: a keyframe that leaves fields out holds
 * them from the one before (see KeyframeCompletion), and what the rest of a recording may omit is
 * a question of meaning the page answers, not of shape.
 *
 * Any value may also be written wrapped with its provenance, `{ value, basis, rationale }` (see
 * Provenance), so every property accepts that too.
 */
class JsonSchemaExport {

  static readonly ID = FormatVersion.schemaUrl("sighting")

  /** What differs between the two files this writes: a recording is closed and any of its values may be wrapped with its provenance; a case
   * passes through what it holds beyond what UFO@home reads (RR0 defines it), and states no provenance. */
  static readonly RECORDING: JsonSchemaOptions = {
    id: JsonSchemaExport.ID, version: FormatVersion.CURRENT.sighting, title: "UFO@home recording",
    description: "One observer's recording of a sighting. See https://ufoathome.org/docs/format/", closed: true, provenance: true
  }
  static readonly INTERVIEW: JsonSchemaOptions = {
    id: FormatVersion.schemaUrl("interview"), version: FormatVersion.CURRENT.interview, title: "Interview transcript",
    description: "The transcript of an interview of a case: who spoke, when, and what was said. The file an event of type interview points at with its url.",
    closed: true, provenance: false
  }
  static readonly CASE: JsonSchemaOptions = {
    id: FormatVersion.schemaUrl("case"), version: FormatVersion.CURRENT.case, title: "RR0 case",
    description: "A case, as RR0 writes it: its events, among which the observers' accounts and the interviews. UFO@home reads what is described here and leaves the rest as it is. See https://ufoathome.org/docs/format/",
    closed: false, provenance: false
  }

  static of(fields: Record<string, SchemaField>, options: JsonSchemaOptions = JsonSchemaExport.RECORDING): object {
    return JsonSchemaExport.factored(JsonSchemaExport.whole(fields, options))
  }

  /** The smallest subschema worth naming once rather than writing again, in characters of JSON. */
  private static readonly SHARED_MIN = 600

  /**
   * `schema` with each large subschema it holds more than once (a lamp of the decor and of a body, a keyframe's weather and a snapshot's) written
   * once in `$defs` and referred to: what keeps a validator compiled from it small enough to run. Each copy inlined, ajv's function for a
   * recording grew a frame the first validation in a test's worker overflowed the stack with.
   */
  private static factored(schema: Record<string, unknown>): object {
    const defs = (schema.$defs ?? {}) as Record<string, unknown>
    let serial = 0
    for (;;) {
      const counts = new Map<string, number>()
      // A subschema, not a map of them (`properties`, `$defs`), whose keys are names that a reference would be mistaken among.
      const isSchema = (node: unknown, key: string | undefined): boolean => !!node && typeof node === "object" && !Array.isArray(node)
        && key !== "properties" && key !== "$defs" && ["type", "anyOf", "properties", "items", "enum"].some(word => word in (node as object))
      const walk = (node: unknown, key: string | undefined, root: boolean): void => {
        if (!node || typeof node !== "object") return
        if (!root && isSchema(node, key)) {
          const text = JSON.stringify(node)
          if (text.length >= JsonSchemaExport.SHARED_MIN) counts.set(text, (counts.get(text) ?? 0) + 1)
        }
        for (const [child, value] of Object.entries(node)) walk(value, Array.isArray(node) ? key : child, false)
      }
      walk({ ...schema, $defs: undefined }, undefined, true)
      for (const value of Object.values(defs)) walk(value, undefined, false)
      const repeated = [...counts].filter(([, count]) => count > 1).sort((a, b) => b[0].length - a[0].length)[0]
      if (!repeated) break
      const name = `shared${++serial}`
      defs[name] = JSON.parse(repeated[0])
      const replace = (node: unknown, key: string | undefined): unknown => {
        if (!node || typeof node !== "object") return node
        if (isSchema(node, key) && JSON.stringify(node) === repeated[0]) return { $ref: `#/$defs/${name}` }
        if (Array.isArray(node)) return node.map(value => replace(value, key))
        return Object.fromEntries(Object.entries(node).map(([child, value]) => [child, replace(value, child)]))
      }
      for (const key of Object.keys(schema)) if (key !== "$defs") schema[key] = replace(schema[key], key)
      for (const key of Object.keys(defs)) if (key !== name) defs[key] = isSchema(defs[key], undefined) && JSON.stringify(defs[key]) === repeated[0] ? defs[key] : replace(defs[key], undefined)
    }
    return Object.keys(defs).length > 0 ? { ...schema, $defs: defs } : schema
  }

  private static whole(fields: Record<string, SchemaField>, options: JsonSchemaOptions): Record<string, unknown> {
    return {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: options.id,
      title: options.title,
      description: options.description,
      ...JsonSchemaExport.object(fields, options, true),
      ...(options.provenance ? {
        $defs: {
          stated: {
            description: "A value with its provenance beside it: what any field may be written as, in place of the bare value.",
            type: "object",
            required: ["value"],
            properties: {
              value: {},
              basis: {
                enum: ["established", "measured", "stated", "derived", "assumed", "fitted"],
                description: "Strongest first: settled away from the account and the reconstruction, read off an instrument, said by the observer (the default), worked out, chosen so the reconstruction has a value at all, or turned to make a hypothesis fit."
              },
              rationale: {
                description: "The working for a derivation, or what a guess was chosen for: a string, or one per language ({ \"fr\": …, \"en\": … }) as a title is.",
                anyOf: [{ type: "string" }, { type: "object", additionalProperties: { type: "string" } }]
              },
              how: {
                description: "How the observer came by it, which decides its law of error: a time or a duration by the \"clock\", \"anchored\" to an event or \"estimated\"; a size \"shown-on-the-spot\", through an \"arm-length-gauge\" or a \"recalled-object\" (\"like the full Moon\"); an elevation on a \"clinometer\" or a heading on a \"compass\", either on a \"phone\" or an \"instrument\" not named, by \"landmark\" or \"estimated\"; a distance by \"occlusion\", a \"known-size\", \"triangulation\" or \"estimated\".",
                type: "string"
              },
              range: {
                description: "How far what is known lets it be: a number's least and greatest, null for a side nothing bounds ([350, null], at least 350), or a time's EDTF interval (\"1976-06/1976-07\"). What a reading of the observation may move it within.",
                anyOf: [{ type: "array", items: { type: ["number", "null"] }, minItems: 2, maxItems: 2 }, { type: "string" }]
              },
              source: {
                description: "What the value rests on, named: the passage of an interview it was said in, a document and where in it, a picture of the recording it was measured on, or the tool it was measured in. One of these at a time; a working hypothesis has none, which is what \"assumed\" and \"fitted\" say.",
                type: "object",
                properties: {
                  said: {
                    description: "Where the observer said it: the interview event's id (absent: the only interview the case holds), which turn of speech, and the part of its text.",
                    type: "object",
                    required: ["segment"],
                    properties: {
                      interview: { type: "string" },
                      segment: { type: "number" },
                      range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 }
                    },
                    additionalProperties: false
                  },
                  document: { description: "A document: the questionnaire, a report, a paper, a register.", anyOf: [{ type: "string" }, { type: "object" }] },
                  at: { type: "string", description: "Where in it: a page, a question's number, a line." },
                  url: { type: "string" },
                  picture: { type: "string", description: "The id of a picture of the recording it was measured on." },
                  tool: { type: "string", description: "The tool the measurement or the calculation was made in." }
                },
                additionalProperties: false
              }
            },
            additionalProperties: false
          }
        }
      } : {})
    }
  }

  /** @param top Whether this is the file itself, whose `version` is the one this schema describes: the types only say it is a number. */
  private static object(fields: Record<string, SchemaField>, options: JsonSchemaOptions, top = false): object {
    const properties: Record<string, object> = {}
    for (const [name, field] of Object.entries(fields)) {
      const schema = JsonSchemaExport.field(field, options)
      properties[name] = JsonSchemaExport.orStated(top && name === "version" ? { ...schema, const: options.version } : schema, options)
    }
    return { type: "object", properties, additionalProperties: !options.closed }
  }

  /** `schema`, or the same value wrapped with its provenance — an array's element can be, too. */
  private static orStated(schema: object, options: JsonSchemaOptions): object {
    return options.provenance ? { anyOf: [schema, { $ref: "#/$defs/stated" }] } : schema
  }

  private static field(field: SchemaField, options: JsonSchemaOptions): object {
    const description = { ...(field.doc === undefined ? {} : { description: field.doc }), ...(field.suggest === undefined ? {} : { examples: field.suggest }) }
    if (field.loose) {
      return description
    }
    switch (field.type) {
      case "enum":
        return { ...description, enum: field.values }
      case "object":
        return { ...description, ...(field.fields ? JsonSchemaExport.object(field.fields, options) : { type: "object" }) }
      case "array":
        return { ...description, type: "array", ...(field.fields ? { items: JsonSchemaExport.orStated(JsonSchemaExport.object(field.fields, options), options) } : {}) }
      default:
        return {
          ...description, type: field.type,
          ...(field.minimum === undefined ? {} : { minimum: field.minimum }), ...(field.maximum === undefined ? {} : { maximum: field.maximum })
        }
    }
  }
}

interface JsonSchemaOptions {
  id: string
  /** The version of the format this schema describes (see FormatVersion). */
  version: number
  title: string
  description: string
  closed: boolean
  provenance: boolean
}

/**
 * The texts of the descriptions, kept out of them: one file of texts per language, the one the reader reads the only one ever fetched
 * (see src/engine/persistence/messages/FormatTexts.ts).
 *
 * The English is what the doc comments say; a translation is written by hand in scripts/formatTexts/<language>.json, from the English text
 * to its own. A text is named by a hash of its English, so a comment that changes is a text not translated yet, shown in English, rather
 * than a translation of what it used to say: test/i18n/FormatTexts.test.ts says which.
 */
class TextKeys {

  private readonly english: Record<string, string> = {}

  /** `fields`, each text replaced by its key. */
  keyed(fields: Record<string, SchemaField>): Record<string, SchemaField> {
    return Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, {
      ...field,
      ...(field.doc === undefined ? {} : { doc: this.keyOf(field.doc) }),
      ...(field.fields === undefined ? {} : { fields: this.keyed(field.fields) })
    }]))
  }

  private keyOf(text: string): string {
    const key = createHash("sha1").update(text).digest("hex").slice(0, 8)
    if (this.english[key] !== undefined && this.english[key] !== text) {
      throw new Error(`Two texts of the format have the key ${key}: ${text}`)
    }
    this.english[key] = text
    return key
  }

  /** The texts by key, in English or in the language of `translations` (from English), in English where it has none. */
  texts(translations: Record<string, string> = {}): Record<string, string> {
    return Object.fromEntries(Object.entries(this.english).map(([key, text]) => [key, translations[text] ?? text]))
  }
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(scriptDir, "..")
const program = ts.createProgram([path.join(root, "src", "engine", "persistence", "sightingJson.ts"), path.join(root, "src", "engine", "persistence", "caseJson.ts"), path.join(root, "src", "engine", "persistence", "interviewJson.ts"), path.join(root, "src", "modules", "ModuleManifest.ts")], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  skipLibCheck: true,
  noEmit: true
})
const builder = new SchemaBuilder(program)
const schema = builder.fieldsOf(builder.typeNamed("SightingRecordingJson"))

// Under src/, not site/, because two things read it now: the Player page's JSON editor, and
// ClaudeNarrativeProvider, which sends it as the format brief a draft has to obey. The second
// ships in the browser bundle, so it cannot reach across into the site's own tree.
const outDir = path.join(root, "src", "generated")
mkdirSync(outDir, { recursive: true })
const outPath = path.join(outDir, "sightingSchema.json")
const textKeys = new TextKeys()
writeFileSync(outPath, `${JSON.stringify(textKeys.keyed(schema), null, 2)}\n`)
// Beside it, and copied to the site's root by site/build.ts.
writeFileSync(path.join(outDir, "sighting.schema.json"), `${JSON.stringify(JsonSchemaExport.of(schema), null, 2)}\n`)

// The case file's own, for the editor of a case (see CaseEditorElement): the same description of what a case holds.
const caseSchema = builder.fieldsOf(builder.typeNamed("CaseJson"))
writeFileSync(path.join(outDir, "caseSchema.json"), `${JSON.stringify(textKeys.keyed(caseSchema), null, 2)}\n`)
writeFileSync(path.join(outDir, "case.schema.json"), `${JSON.stringify(JsonSchemaExport.of(caseSchema, JsonSchemaExport.CASE), null, 2)}\n`)

// And the transcript of an interview, which the editor of an interview completes from (see InterviewElement).
const interviewSchema = builder.fieldsOf(builder.typeNamed("InterviewJson"))
writeFileSync(path.join(outDir, "interviewSchema.json"), `${JSON.stringify(textKeys.keyed(interviewSchema), null, 2)}\n`)
writeFileSync(path.join(outDir, "interview.schema.json"), `${JSON.stringify(JsonSchemaExport.of(interviewSchema, JsonSchemaExport.INTERVIEW), null, 2)}\n`)

// And a module's manifest, which the documentation of modules completes from (see DocsModulesPage, ModuleManifest).
const moduleSchema = builder.fieldsOf(builder.typeNamed("ModuleManifestJson"))
writeFileSync(path.join(outDir, "moduleSchema.json"), `${JSON.stringify(textKeys.keyed(moduleSchema), null, 2)}\n`)

// And what all four say of their keys, by language.
writeFileSync(path.join(outDir, "formatTexts_en.json"), `${JSON.stringify(textKeys.texts(), null, 2)}\n`)
for (const language of ["fr", "es", "it"]) {
  const translations = JSON.parse(readFileSync(path.join(scriptDir, "formatTexts", `${language}.json`), "utf8")) as Record<string, string>
  writeFileSync(path.join(outDir, `formatTexts_${language}.json`), `${JSON.stringify(textKeys.texts(translations), null, 2)}\n`)
}

const count = (fields: Record<string, SchemaField>): number =>
  Object.values(fields).reduce((total, field) => total + 1 + (field.fields ? count(field.fields) : 0), 0)
console.log(`${path.relative(root, outPath)}: ${count(schema)} keys, ${Object.keys(schema).length} at the top level; caseSchema.json: ${count(caseSchema)} keys; interviewSchema.json: ${count(interviewSchema)} keys; moduleSchema.json: ${count(moduleSchema)} keys`)
