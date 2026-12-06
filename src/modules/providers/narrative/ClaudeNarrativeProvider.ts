import type Anthropic from "@anthropic-ai/sdk"
import { NarrativeError } from "../../../engine/narrative/NarrativeError.js"
import { RecordingSkill } from "../../../engine/narrative/RecordingSkill.js"
import { RecordingValidator } from "../../../engine/narrative/RecordingValidator.js"
import { Provenance } from "../../../engine/persistence/Provenance.js"
import { FORMAT_TEXTS } from "../../../engine/persistence/messages/FormatTexts.js"
import { RecordingDigest } from "../../../engine/narrative/RecordingDigest.js"
import { CLAUDE_NARRATIVE_TEXTS, type ClaudeNarrativeTexts } from "./messages/ClaudeNarrativeTexts.js"
import type {
  NarrativeAttachment, NarrativeClaim, NarrativeDraft, NarrativeProvider, NarrativeReading, NarrativeRequest, NarrativeSetting
} from "../../../engine/narrative/NarrativeProvider.js"

/** The one tool the model hands its file over through. Not a formality: a tool call comes back as
 * parsed JSON rather than as prose that has to be dug out of a reply, and answering it is how the
 * editor gets to check the file and send it back when it does not hold. */
const SUBMIT_TOOL = {
  name: "submit_recording",
  description: "Hand over the recording. The editor checks it against the format's schema: when it "
    + "answers with problems, correct them and call this again with the whole recording.",
  input_schema: {
    type: "object" as const,
    properties: {
      title: {
        type: "string",
        description: "A short, neutral title for this observation, in the reader's language: where and when, as the "
          + "documents name them (\"Vernoil-le-Fourrier (49), 7 April 2026\"), never what it was or what someone made of it."
      },
      recording: {
        type: "object",
        description: "The recording, in the format given above, each value that is not simply the "
          + "observer's own wrapped as {\"value\", \"basis\", \"rationale\", \"source\"} as the "
          + "skill says."
      },
      report: {
        type: "array",
        description: "The report the skill asks for at hand-over, one short sentence per item, in the "
          + "reader's language: the contradictions between the documents, what nothing could settle, "
          + "and the questions to put back to the observer or the investigator.",
        items: { type: "string" }
      },
      readings: {
        type: "array",
        description: "Someone else's identification of what the observer saw, when the documents give one (an "
          + "investigator's conclusion, an expert's): each a reading of this observation, which the editor adds to the case "
          + "beside it. Leave out when the documents identify nothing.",
        items: {
          type: "object",
          properties: {
            title: { type: "string", description: "What it says it was, in the reader's language." },
            by: { type: "string", description: "Who made it, as the documents name them." },
            time: { type: "string", description: "The date of the report that gives it, YYYY-MM-DD." },
            interpretation: {
              type: "object",
              description: "The recording's `interpretation`, for this identification: its bodies placed where it puts "
                + "them, with their true size and a catalogue model, values wrapped as in the recording."
            }
          },
          required: ["interpretation"]
        }
      }
    },
    required: ["recording", "report"]
  }
}

/** Finds a place by its name, with the editor's own geocoder (see NarrativeLookups). */
const FIND_PLACE_TOOL = {
  name: "find_place",
  description: "Look up a place by its name (a summit, a village, a road, a farm, a lake) and get the coordinates of the "
    + "matches, best first, each with the height of the ground there above the sea. Use it for every place the documents "
    + "name rather than estimating coordinates: a summit estimated a kilometre off puts the observer on a slope that hides "
    + "the sky. Add the region and the country when the name alone is ambiguous.",
  input_schema: {
    type: "object" as const,
    properties: { query: { type: "string", description: "The name, as specific as the documents make it." } },
    required: ["query"]
  }
}

/** Reads the ground's height at a point, from the relief the scene is drawn with (see NarrativeLookups). */
const GROUND_ELEVATION_TOOL = {
  name: "ground_elevation",
  description: "Get the height of the ground above the sea, in metres, at a point, from the relief the scene will be drawn "
    + "with. Use it to check a place against what the documents say of it (an altitude, a summit, a valley floor) before "
    + "placing the observer there.",
  input_schema: {
    type: "object" as const,
    properties: { lat: { type: "number" }, lng: { type: "number" } },
    required: ["lat", "lng"]
  }
}

/** Lists the catalogue's models, for a body drawn as what it is (see NarrativeLookups). */
const LIST_MODELS_TOOL = {
  name: "list_models",
  description: "List the models of the catalogue a body or a decor object can be drawn with: their id (the `model.id` to "
    + "write), what each depicts and its real size. Give a kind (\"aircraft\", \"vehicle\", \"building\", \"tree\", "
    + "\"entity\", \"observer\") to list only those. When none depicts the very thing, take the closest and give the "
    + "thing's own `sizeM`: the model is scaled to it.",
  input_schema: {
    type: "object" as const,
    properties: { kind: { type: "string" } }
  }
}

/** How many replies may only look things up before the model is told to hand over what it has. */
const MAX_LOOKUP_ROUNDS = 15

/** How many times a file the schema refuses is sent back before the last one is handed to the
 * editor as it is, its problems listed in the report. */
const MAX_ATTEMPTS = 3

/** How many times a turn the server paused (a long run of fetches) is resumed before giving up. */
const MAX_RESUMES = 5

/** Reads the pages the author gives, on Anthropic's side: the browser could not, most sites refusing
 * a page of another origin. Only URLs already in the conversation can be fetched, which here means
 * the author's pages and what those link to. Offered only when there are pages to read. */
const WEB_FETCH: Anthropic.WebFetchTool20260209 = {
  type: "web_fetch_20260209",
  name: "web_fetch",
  // A case page and the handful of documents it links to, with room for a retry.
  max_uses: 12
}

/** What differs between the skill as an assistant runs it and the skill as this button runs it.
 * Sent ahead of the skill itself, and stable across every call, so both are read from the cache. */
const IN_THE_EDITOR = `You are the drafting button of the UFO@home editor. An author has a case open and
hands you what they have: the account as they typed it, the documents of the case, and a note to you.
Follow the skill below, with these differences, which come from where you run:

- You cannot run code. Measure a drawing by eye and say so in the rationale. You open no URL but
  the pages the author gives you, when they give some: read those with web_fetch, and the documents
  they link to that bear on the account (statements, questionnaires, investigation annexes, photos).
  Leave out what only another lookup would give (the weather record, the catalogue's models): the
  editor fetches these itself.
- You write ONE recording: this observer's. No case file. When the documents show several observers,
  write the one the author's note or the account points to (the first otherwise), and name the others
  in the report.
- Locate every place the documents name with find_place, and check what they say of its height with
  ground_elevation, when these tools are offered: never estimate coordinates for a named place. Say in
  the rationale which match you took and why; when none fits, say so in the report.
- When the documents give someone's identification of what was seen (an investigator's conclusion, an
  expert's: an aircraft, a balloon, a planet), write it as well, as a reading in submit_recording's
  \`readings\`: who made it, the date of their report, a title, and its \`interpretation\`: the bodies it
  puts in the scene, where it puts them (a distance, an altitude, a track), at their true size, each
  with a catalogue model found with list_models. It is their reading, beside the observer's: the
  observer's recording keeps what the observer said, whatever the identification makes of it. When the
  identification rests on figures that do not hold, place the bodies as it does and say so in the report.
- The account the author typed is kept as they typed it: never write \`description\` when there is
  one. When they typed none, write in \`description\` the observer's own words, copied from the
  documents, never a summary of yours.
- The author's note is directions to you, not testimony: follow it, never cite it as the source of a
  value.
- Hand over by calling submit_recording, with the report as its \`report\` and, as its \`title\`, a
  neutral title for the observation: where and when, never what it was. The editor checks the
  file against the schema; when it answers with problems, correct them and call it again.

The skill:

`
/**
 * Reads an account and the documents of a case with Claude, on the reader's own account, the way
 * the published skill does (RecordingSkill): the model writes the recording, the editor checks it
 * against the published schema (RecordingValidator) and sends it back until it holds.
 *
 * The key is the reader's, kept by the page that asked for it and sent from their own browser
 * straight to the API. Nothing here holds a credential for anybody else and nothing relays one:
 * this is the whole reason there is no server behind this feature, and the reason it works wherever
 * the editor is embedded rather than only where a function of ours happens to be deployed. The
 * SDK's \`dangerouslyAllowBrowser\` names the danger of shipping YOUR key inside a page other people
 * load, which is a thing this arrangement structurally cannot do.
 *
 * The format the draft has to obey is the generated schema — the same file the Player page's JSON
 * editor completes from, read out of \`SightingRecordingJson\` itself at build time. Describing the
 * format here in prose instead would be a second statement of it, free to fall behind the day a
 * field is added, which is exactly what that generator exists to prevent.
 */
export class ClaudeNarrativeProvider implements NarrativeProvider {

  /**
   * The key, the workspace it may need, and the model. The key and workspace are half of one
   * credential each and are kept together only when the reader asks; the model is a preference.
   *
   * The models are Anthropic's current ones, most capable first after the default: Opus 5.5 is the
   * default because everything this feature is good for depends on the model leaving a field empty
   * rather than filling it plausibly, which is worth what it costs; Fable 5.1 reasons further for
   * more; Sonnet 5.5 and Haiku 4.5 are there for a reader who would rather pay less and check more.
   */
  static readonly DEFAULT_MODEL = "claude-opus-5-5"

  /** The settings, none until localize has said them in the reader's language. */
  get settings(): ReadonlyArray<NarrativeSetting> {
    return this.localizedSettings
  }

  private localizedSettings: ReadonlyArray<NarrativeSetting> = []

  /** Puts the settings in `language`: only that language's texts are downloaded (see CLAUDE_NARRATIVE_TEXTS). */
  async localize(language: string): Promise<void> {
    this.localizedSettings = ClaudeNarrativeProvider.settingsIn(await CLAUDE_NARRATIVE_TEXTS.load(language))
  }

  private static settingsIn(texts: ClaudeNarrativeTexts): ReadonlyArray<NarrativeSetting> {
    return [
      {
        id: "key",
        kind: "secret",
        label: texts.keyLabel,
        required: true,
        remembered: "credential",
        // Every Anthropic key has begun with this prefix. Marked, never blocked: see NarrativeSetting.
        suspect: value => value.startsWith("sk-ant-") ? undefined
          : texts.keySuspect
      },
      {
        // A personal or service-account key can reach several workspaces, and the API refuses such a
        // key outright unless the request names one.
        id: "workspace",
        kind: "text",
        label: texts.workspaceLabel,
        placeholder: texts.workspacePlaceholder,
        hint: texts.workspaceHint,
        remembered: "credential"
      },
      {
        id: "model",
        kind: "choice",
        label: texts.modelLabel,
        choices: [
          { value: ClaudeNarrativeProvider.DEFAULT_MODEL, label: "Claude Opus 5.5" },
          { value: "claude-fable-5-1", label: texts.fableChoice },
          { value: "claude-sonnet-5-5", label: texts.sonnetChoice },
          { value: "claude-haiku-4-5", label: texts.haikuChoice }
        ],
        remembered: "preference"
      }
    ]
  }

  /** Loaded the first time a draft is asked for, not when the editor starts: the SDK is a
   * substantial download and most readers never open this panel at all. Kept, so the second ask
   * does not pay for it again. */
  private client?: Anthropic
  /** The credential and scope the cached client was built for — a reader who fixes either gets a
   * new client rather than the old one going on being refused. */
  private clientFor_?: string

  /** The format, loaded beside the SDK and for the same reason: 26 KB of generated JSON that only
   * a reader who actually opens this panel ever needs, and which would otherwise ride along in the
   * editor's own bundle for everyone else. */
  private format?: string

  /** The format's description, each key's text put back in place of its name (in English, whatever the reader's language: it is for the
   * model, and speaks of the code). */
  private static async loadFormat(): Promise<string> {
    const [{ default: schema }, texts] = await Promise.all([import("../../../generated/sightingSchema.json"), FORMAT_TEXTS.load("en")])
    return JSON.stringify(schema, (key, value) => key === "doc" && typeof value === "string" ? texts[value] ?? value : value)
  }

  /** The published schema, for checking what comes back: the same file the skill's validate.py
   * reads, so the button accepts what the skill would. Loaded with the format, for the same reason. */
  private validator?: RecordingValidator

  private static async loadValidator(): Promise<RecordingValidator> {
    const { default: schema } = await import("../../../generated/sighting.schema.json")
    return new RecordingValidator(schema)
  }

  /** The version the skill is written for: this build's own. */
  private static get version(): string {
    return typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev"
  }

  async draft(request: NarrativeRequest, signal?: AbortSignal): Promise<NarrativeDraft> {
    const client = await this.clientFor(request.settings.key, request.settings.workspace)
    const [format, validator] = await Promise.all([
      this.format ?? ClaudeNarrativeProvider.loadFormat(),
      this.validator ?? ClaudeNarrativeProvider.loadValidator()
    ])
    this.format = format
    this.validator = validator
    const system: Anthropic.TextBlockParam[] = [
      { type: "text", text: IN_THE_EDITOR + RecordingSkill.text(ClaudeNarrativeProvider.version) },
      {
        type: "text",
        text: `The recording format, every key with what its own declaration says about it:\n\n${format}`,
        // The brief, the skill and the format are identical on every call, so they are read from
        // the cache from the second call on — the attempts that correct a refused file included.
        cache_control: { type: "ephemeral" }
      }
    ]
    const messages: Anthropic.MessageParam[] = [{ role: "user", content: this.content(request) }]
    const tools: Anthropic.ToolUnion[] = [
      SUBMIT_TOOL,
      ...(request.lookups ? [FIND_PLACE_TOOL, GROUND_ELEVATION_TOOL] : []),
      ...(request.lookups?.models ? [LIST_MODELS_TOOL] : []),
      ...(request.pages?.length ? [WEB_FETCH] : [])
    ]
    for (let attempt = 0, resumes = 0, lookups = 0; ;) {
      const message = await this.call(client, {
        model: request.settings.model || ClaudeNarrativeProvider.DEFAULT_MODEL,
        // Room for the thinking, the reading and a whole recording: streamed, so no timeout to fear.
        max_tokens: 64000,
        system,
        messages,
        tools,
        // Not a forced tool_choice: an instruction plus a single allowed tool gets the same answer
        // without depending on how forcing interacts with the model's own thinking.
        // Parallel calls left allowed when pages are read: web_fetch filters what it reads with code
        // run on the server, which the API refuses alongside disable_parallel_tool_use.
        tool_choice: request.pages?.length ? { type: "auto" } : { type: "auto", disable_parallel_tool_use: true }
      }, signal, request.onProgress)
      // The server stopped a long turn of fetches halfway: sent back as it is, it carries on.
      if (message.stop_reason === "pause_turn" && resumes++ < MAX_RESUMES) {
        messages.push({ role: "assistant", content: message.content })
        continue
      }
      // A reply that only looks places up is answered and the conversation goes on: not an attempt.
      if (request.lookups && message.stop_reason === "tool_use" && !ClaudeNarrativeProvider.submits(message)) {
        const looked = ++lookups > MAX_LOOKUP_ROUNDS
          ? ClaudeNarrativeProvider.answered(message, () => Promise.resolve("No more lookups: hand over the recording with what you have."))
          : ClaudeNarrativeProvider.answered(message, block => ClaudeNarrativeProvider.lookUp(block, request))
        messages.push({ role: "assistant", content: message.content }, { role: "user", content: await looked })
        continue
      }
      attempt++
      const call = ClaudeNarrativeProvider.submitted(message)
      const { recording, report, readings, title } = call.input as { recording: Record<string, unknown>, report?: unknown, readings?: unknown, title?: unknown }
      const problems = [...validator.readingProblems(recording), ...ClaudeNarrativeProvider.readingsProblems(readings, validator)]
      if (problems.length === 0 || attempt >= MAX_ATTEMPTS) {
        const closedPages = ClaudeNarrativeProvider.closedPages([...messages, { role: "assistant", content: message.content }])
        return { ...ClaudeNarrativeProvider.drafted(recording, report, problems, readings, title), ...(closedPages.length ? { closedPages } : {}) }
      }
      request.onProgress?.({ step: "correcting", attempt: attempt + 1, attempts: MAX_ATTEMPTS })
      // Sent back whole, thinking included: the conversation has to go on from what the model
      // actually said.
      messages.push(
        { role: "assistant", content: message.content },
        {
          role: "user",
          // Every client call of the reply answered, as the API requires: the one checked with its
          // problems, any other (a second submit_recording in parallel) told that only one counts.
          content: await ClaudeNarrativeProvider.answered(message, block =>
            block.id === call.id
              ? Promise.resolve(`${problems.length} problem(s); correct them and call submit_recording again with the whole recording:\n${problems.slice(0, 60).join("\n")}`)
              : block.name === SUBMIT_TOOL.name
                ? Promise.resolve("Only one recording is read per reply: the first one.")
                : ClaudeNarrativeProvider.lookUp(block, request), call.id)
        }
      )
    }
  }

  /**
   * One call to the API, which the reader's Stop cancels — made once more when the connection
   * drops halfway. A call that reads pages runs for minutes, long enough for a laptop to change
   * networks under it, and the SDK's own retries only cover a request that never got an answer.
   */
  private async call(
    client: Anthropic, params: Anthropic.MessageStreamParams, signal?: AbortSignal,
    onProgress?: NarrativeRequest["onProgress"]
  ): Promise<Anthropic.Message> {
    for (let tries = 1; ; tries++) {
      try {
        return await this.callOnce(client, params, signal, onProgress)
      } catch (error) {
        if (tries < 2 && !signal?.aborted && await ClaudeNarrativeProvider.isDropped(error)) {
          continue
        }
        throw await ClaudeNarrativeProvider.diagnose(error, signal)
      }
    }
  }

  /** The connection lost rather than a refusal: the API's own word for it, or the browser's when
   * the stream breaks off after the answer had begun. */
  private static async isDropped(error: unknown): Promise<boolean> {
    const { default: Anthropic } = await import("@anthropic-ai/sdk")
    return error instanceof Anthropic.APIConnectionError || error instanceof TypeError
  }

  private async callOnce(
    client: Anthropic, params: Anthropic.MessageStreamParams, signal?: AbortSignal,
    onProgress?: NarrativeRequest["onProgress"]
  ): Promise<Anthropic.Message> {
    const stream = client.messages.stream(params)
    if (onProgress) {
      // As each block starts: the model thinking, or writing the recording.
      stream.on("streamEvent", event => {
        if (event.type !== "content_block_start") return
        const block = event.content_block
        if (block.type === "thinking" || block.type === "redacted_thinking") onProgress({ step: "thinking" })
        else if (block.type === "tool_use" && block.name === SUBMIT_TOOL.name) onProgress({ step: "writing" })
      })
      // A fetch once its address is whole, which is only when its block is.
      stream.on("contentBlock", block => {
        const url = block.type === "server_tool_use" ? (block.input as { url?: unknown } | undefined)?.url : undefined
        if (typeof url === "string") onProgress({ step: "reading", url })
      })
    }
    const abort = () => stream.controller.abort()
    // Before the listener, which would never fire on a signal that is already aborted — a reader
    // who pressed Stop while the SDK was still downloading would otherwise wait out a whole call
    // they had already cancelled.
    if (signal?.aborted) {
      abort()
    }
    signal?.addEventListener("abort", abort, { once: true })
    try {
      return await stream.finalMessage()
    } finally {
      signal?.removeEventListener("abort", abort)
    }
  }

  /** The documents first, each named, then what the author typed: the order a reader would want
   * them in, and the one that keeps the long part of the request ahead of the question. */
  private content(request: NarrativeRequest): Anthropic.ContentBlockParam[] {
    return [
      ...(request.attachments ?? []).flatMap(attachment => ClaudeNarrativeProvider.attachmentBlocks(attachment)),
      { type: "text", text: this.ask(request) }
    ]
  }

  private ask(request: NarrativeRequest): string {
    const parts: string[] = []
    if (request.language) {
      parts.push(`Write the report in ${request.language}.`)
    }
    const digest = request.current ? RecordingDigest.of(request.current) : undefined
    if (digest) {
      // So a draft does not overrule what is already settled by other means — a place geocoded to
      // the metre, an instrument chosen. An account does not carry those and cannot correct them.
      parts.push(
        `What the editor already holds, shapes reduced to their stated angle and direction. Do not \
restate a value here that the documents do not themselves state:\n\n${JSON.stringify(digest)}`
      )
    }
    const note = request.note?.trim()
    if (note) {
      // Kept apart from the account, and said to be apart: a direction such as "the second page is
      // the investigator's, not the witness's" is the author's, and quoting it as "stated" would put
      // words in the observer's mouth.
      parts.push(`The author's note to you. Directions about the account and its documents, NOT \
testimony: follow it, never cite it as the source of a value:\n\n${note}`)
    }
    const pages = request.pages ?? []
    if (pages.length > 0) {
      parts.push(`The pages of the case, to read with web_fetch along with the documents they link to:\n\n${pages.join("\n")}`)
    }
    const account = request.ask.trim()
    parts.push(account
      ? `The account, as the author typed it:\n\n${account}`
      : "The author typed no account: the documents and pages hold it.")
    parts.push("Hand the recording over by calling submit_recording.")
    return parts.join("\n\n")
  }

  /** An attachment as the API takes it: a PDF or a text as a document titled with its name, an image
   * after a line naming it, since an image block has no title of its own. */
  private static attachmentBlocks(attachment: NarrativeAttachment): Anthropic.ContentBlockParam[] {
    switch (attachment.mediaType) {
      case "application/pdf":
        return [{
          type: "document", title: attachment.name,
          source: { type: "base64", media_type: "application/pdf", data: attachment.data }
        }]
      case "text/plain":
        return [{
          type: "document", title: attachment.name,
          source: { type: "text", media_type: "text/plain", data: ClaudeNarrativeProvider.decoded(attachment.data) }
        }]
      default:
        return [
          { type: "text", text: `Attached picture: ${attachment.name}` },
          { type: "image", source: { type: "base64", media_type: attachment.mediaType, data: attachment.data } }
        ]
    }
  }

  private static decoded(base64: string): string {
    return new TextDecoder().decode(Uint8Array.from(atob(base64), char => char.charCodeAt(0)))
  }

  private async clientFor(credential?: string, scope?: string): Promise<Anthropic> {
    if (!credential) {
      throw new NarrativeError("credential")
    }
    const wanted = `${credential}\u0000${scope ?? ""}`
    if (this.client && this.clientFor_ === wanted) {
      return this.client
    }
    const { default: Anthropic } = await import("@anthropic-ai/sdk")
    this.client = new Anthropic({
      apiKey: credential,
      // Which of the key's workspaces the call belongs to. A property of the key, so it goes on the
      // client rather than on each request; absent for a key that is already scoped to one, where
      // sending it would be wrong rather than merely redundant.
      ...(scope ? { defaultHeaders: { "anthropic-workspace-id": scope } } : {}),
      // The reader's own key, typed by them, in their own browser, sent to Anthropic and nowhere
      // else. See this class's own doc comment on why that is the case this flag exists for.
      dangerouslyAllowBrowser: true,
      // The SDK retries rate limits and server errors twice by default, which is right, but a draft
      // is a long call and a reader watching a spinner deserves to be told sooner.
      maxRetries: 1
    })
    this.clientFor_ = wanted
    return this.client
  }

  /** The submit_recording call of a reply, or why there is none. */
  /** Whether a reply hands a recording over. */
  private static submits(message: Anthropic.Message): boolean {
    return message.content.some(block => block.type === "tool_use" && block.name === SUBMIT_TOOL.name)
  }

  /** Every client call of a reply answered, as the API requires; the one `failed` (a refused recording) marked as an error. */
  private static async answered(
    message: Anthropic.Message, answer: (block: Anthropic.ToolUseBlock) => Promise<string>, failed?: string
  ): Promise<Anthropic.ToolResultBlockParam[]> {
    const calls = message.content.filter((block): block is Anthropic.ToolUseBlock => block.type === "tool_use")
    return Promise.all(calls.map(async block => ({
      type: "tool_result" as const,
      tool_use_id: block.id,
      ...(block.id === failed ? { is_error: true } : {}),
      content: await answer(block)
    })))
  }

  /** One lookup, with the editor's own sources, its answer as JSON for the model. */
  private static async lookUp(block: Anthropic.ToolUseBlock, request: NarrativeRequest): Promise<string> {
    const lookups = request.lookups
    const input = block.input as { query?: unknown, lat?: unknown, lng?: unknown }
    if (!lookups) return "No lookup is available here."
    if (block.name === FIND_PLACE_TOOL.name && typeof input.query === "string") {
      request.onProgress?.({ step: "locating", place: input.query })
      const places = await lookups.places(input.query).catch(() => undefined)
      return places === undefined ? "The place search could not be reached." : JSON.stringify(places.slice(0, 5))
    }
    if (block.name === GROUND_ELEVATION_TOOL.name && typeof input.lat === "number" && typeof input.lng === "number") {
      request.onProgress?.({ step: "locating", place: `${input.lat.toFixed(4)}, ${input.lng.toFixed(4)}` })
      const groundM = await lookups.groundElevation(input.lat, input.lng).catch(() => undefined)
      return groundM === undefined ? "The relief is not known there." : JSON.stringify({ groundM: Math.round(groundM) })
    }
    if (block.name === LIST_MODELS_TOOL.name && lookups.models) {
      const kind = typeof (block.input as { kind?: unknown }).kind === "string" ? (block.input as { kind: string }).kind : undefined
      const models = await lookups.models(kind).catch(() => undefined)
      return models === undefined ? "The catalogue could not be reached." : JSON.stringify(models)
    }
    return `Unknown tool or input: ${block.name}.`
  }

  /** What the schema refuses in the readings, each by its path under /readings. Checked as recordings of their own, not against the
   * account: a reading that places a body elsewhere than the observer said is what a reading is for. */
  private static readingsProblems(readings: unknown, validator: RecordingValidator): string[] {
    if (readings === undefined) return []
    if (!Array.isArray(readings)) return ["/readings: expected array"]
    return readings.flatMap((reading, index) => {
      const interpretation = typeof reading === "object" && reading !== null ? (reading as { interpretation?: unknown }).interpretation : undefined
      if (typeof interpretation !== "object" || interpretation === null) return [`/readings/${index}/interpretation: missing`]
      return validator.problems({ interpretation }).map(problem => `/readings/${index}${problem}`)
    })
  }

  /** The readings as the editor takes them: the ones with an interpretation, their texts as strings. */
  private static readingsOf(readings: unknown): NarrativeReading[] {
    if (!Array.isArray(readings)) return []
    const text = (value: unknown) => typeof value === "string" && value.trim() !== "" ? value.trim() : undefined
    return readings.flatMap(reading => {
      if (typeof reading !== "object" || reading === null) return []
      const { title, by, time, interpretation } = reading as Record<string, unknown>
      if (typeof interpretation !== "object" || interpretation === null || Array.isArray(interpretation)) return []
      const said = { title: text(title), by: text(by), time: text(time) }
      return [{
        ...Object.fromEntries(Object.entries(said).filter(([, value]) => value !== undefined)),
        interpretation: interpretation as Record<string, unknown>
      }]
    })
  }

  private static submitted(message: Anthropic.Message): Anthropic.ToolUseBlock {
    if (message.stop_reason === "refusal") {
      throw new NarrativeError("refused")
    }
    const call = message.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use" && block.name === SUBMIT_TOOL.name)
    // Never string-matched: a tool input arrives as parsed JSON, and its escaping is not ours to
    // reason about.
    const recording = (call?.input as { recording?: unknown } | undefined)?.recording
    if (!call || typeof recording !== "object" || recording === null || Array.isArray(recording)) {
      throw new NarrativeError("malformed")
    }
    return call
  }

  /** The addresses web_fetch was refused with `url_not_allowed` in this conversation: each refusal answers a call by its id. */
  static closedPages(messages: Anthropic.MessageParam[]): string[] {
    const blocks = messages.flatMap(message => typeof message.content === "string" ? [] : message.content)
    const urls = new Map<string, string>()
    for (const block of blocks) {
      const url = block.type === "server_tool_use" && block.name === "web_fetch" ? (block.input as { url?: unknown } | undefined)?.url : undefined
      if (block.type === "server_tool_use" && typeof url === "string") urls.set(block.id, url)
    }
    const closed: string[] = []
    for (const block of blocks) {
      if (block.type !== "web_fetch_tool_result" || block.content.type !== "web_fetch_tool_result_error"
        || block.content.error_code !== "url_not_allowed") continue
      const url = urls.get(block.tool_use_id)
      if (url && !closed.includes(url)) closed.push(url)
    }
    return closed
  }

  /**
   * The file as the editor takes a draft: its values bare, what each wrapper said of its value as a
   * claim, and the report as what is left to settle — with, last, what the schema still refused
   * after the last attempt, so a reader is not handed a file that silently lost fields.
   */
  private static drafted(file: Record<string, unknown>, report: unknown, problems: string[], readings?: unknown, title?: unknown): NarrativeDraft {
    const { recording, provenance } = Provenance.strip(file)
    const claims: NarrativeClaim[] = provenance.paths().flatMap(path => {
      const entry = provenance.at(path)
      if (!entry) {
        return []
      }
      return [{
        path,
        basis: entry.basis,
        rationale: ClaudeNarrativeProvider.plainText(entry.rationale),
        ...(entry.source === undefined ? {} : { source: entry.source }),
        ...(entry.how === undefined ? {} : { how: entry.how }),
        ...(entry.range === undefined ? {} : { range: entry.range })
      }]
    })
    const gaps = Array.isArray(report) ? report.filter((item): item is string => typeof item === "string") : []
    const named = typeof title === "string" ? title.replace(/\s+/g, " ").trim() : ""
    return {
      ...(named !== "" ? { title: named } : {}),
      recording: recording as NarrativeDraft["recording"],
      claims,
      gaps: [...gaps, ...problems.map(problem => `Schema: ${problem}`)],
      ...(readings === undefined ? {} : { readings: ClaudeNarrativeProvider.readingsOf(readings) })
    }
  }

  /** A rationale as one string: a model writes one language, and a multilingual one reads in its
   * first. */
  private static plainText(text: unknown): string {
    if (typeof text === "string") {
      return text
    }
    if (typeof text === "object" && text !== null) {
      const first = Object.values(text).find(value => typeof value === "string")
      return typeof first === "string" ? first : ""
    }
    return ""
  }

  /** The SDK's typed errors, in the terms a reader can act on — and the reader's own Stop first,
   * because an aborted stream surfaces as a connection failure and is not one. */
  private static async diagnose(error: unknown, signal?: AbortSignal): Promise<Error> {
    if (error instanceof NarrativeError) {
      return error
    }
    if (signal?.aborted) {
      return new NarrativeError("cancelled", error)
    }
    const { default: Anthropic } = await import("@anthropic-ai/sdk")
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      return new NarrativeError("credential", error)
    }
    if (error instanceof Anthropic.RateLimitError) {
      return new NarrativeError("rate-limited", error)
    }
    // The service said what is wrong with the request, in words that name the field to fill. Passed
    // through rather than translated: see NarrativeErrorKind's "rejected".
    if (error instanceof Anthropic.BadRequestError || error instanceof Anthropic.NotFoundError) {
      return new NarrativeError("rejected", error.message, error)
    }
    if (await ClaudeNarrativeProvider.isDropped(error)) {
      return new NarrativeError("unreachable", error)
    }
    return new NarrativeError("malformed", error)
  }
}
