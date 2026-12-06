import { describe, expect, it, vi, beforeEach } from "vitest"

/** What the fake API is asked, call after call, and what it answers in turn. */
const calls: Record<string, unknown>[] = []
let replies: (Record<string, unknown> | Error)[] = []

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    static AuthenticationError = class extends Error {}
    static PermissionDeniedError = class extends Error {}
    static RateLimitError = class extends Error {}
    static BadRequestError = class extends Error {}
    static NotFoundError = class extends Error {}
    static APIConnectionError = class extends Error {}
    messages = {
      stream: (params: Record<string, unknown>) => {
        // A copy: the provider goes on adding to the same list of messages after this call.
        calls.push(structuredClone(params))
        const reply = replies.shift() as { events?: [string, unknown][] } | undefined
        const handlers: Record<string, (value: unknown) => void> = {}
        const stream = {
          controller: { abort() {} },
          on(name: string, handler: (value: unknown) => void) {
            handlers[name] = handler
            return stream
          },
          // What the reply streams, said to whoever listens, before it ends.
          finalMessage: async () => {
            if (reply instanceof Error) throw reply
            for (const [name, value] of reply?.events ?? []) handlers[name]?.(value)
            return reply
          }
        }
        return stream
      }
    }
  }
}))

const { ClaudeNarrativeProvider } = await import("../../../../src/modules/providers/narrative/ClaudeNarrativeProvider.js")

function submitting(recording: unknown, report: string[] = [], id = "call-1"): Record<string, unknown> {
  return {
    stop_reason: "tool_use",
    content: [{ type: "tool_use", id, name: "submit_recording", input: { recording, report } }]
  }
}

const settings = { key: "sk-ant-test" }

beforeEach(() => {
  calls.length = 0
  replies = []
})

describe("ClaudeNarrativeProvider", () => {
  it("briefs the model with the published skill, and hands it the documents by name", async () => {
    replies = [submitting({ id: "a" })]
    await new ClaudeNarrativeProvider().draft({
      ask: "",
      note: "The PDF is the gendarmerie's report.",
      attachments: [
        { name: "report.pdf", mediaType: "application/pdf", data: "JVBERi0=" },
        { name: "sketch.png", mediaType: "image/png", data: "iVBORw0=" }
      ],
      settings
    })

    const system = calls[0].system as { text: string }[]
    expect(system[0].text).toContain("# Recording a sighting for UFO@home")
    expect(system[0].text).toContain("You write ONE recording")
    const content = (calls[0].messages as { content: Record<string, unknown>[] }[])[0].content
    expect(content[0]).toMatchObject({ type: "document", title: "report.pdf" })
    expect(content[1]).toMatchObject({ type: "text", text: "Attached picture: sketch.png" })
    expect(content[2]).toMatchObject({ type: "image" })
    const ask = content[3].text as string
    expect(ask).toContain("The PDF is the gendarmerie's report.")
    expect(ask).toContain("The author typed no account")
  })

  it("sends back a file the schema refuses, and takes the corrected one", async () => {
    replies = [
      submitting({ id: "a", colour: "red" }, [], "first"),
      submitting({ id: "a", durationSeconds: 270 }, ["No heading given."], "second")
    ]
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "Four and a half minutes.", settings })

    expect(calls).toHaveLength(2)
    const resent = (calls[1].messages as { role: string, content: Record<string, unknown>[] }[])[2]
    expect(resent.content[0]).toMatchObject({ type: "tool_result", tool_use_id: "first", is_error: true })
    expect(resent.content[0].content).toContain("/colour: unknown key")
    expect(draft.recording).toEqual({ id: "a", durationSeconds: 270 })
    expect(draft.gaps).toEqual(["No heading given."])
  })

  it("stops after the last attempt, and says what the schema still refused", async () => {
    replies = [1, 2, 3].map(attempt => submitting({ id: "a", colour: "red" }, [], `call-${attempt}`))
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "Something.", settings })

    expect(calls).toHaveLength(3)
    expect(draft.gaps).toEqual(["Schema: /colour: unknown key"])
  })

  it("reads the author's pages itself, offering web_fetch only when there are some", async () => {
    replies = [submitting({ id: "a" })]
    await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })
    expect((calls[0].tools as { name: string }[]).map(tool => tool.name)).toEqual(["submit_recording"])

    replies = [submitting({ id: "a" })]
    await new ClaudeNarrativeProvider().draft({ ask: "", pages: ["https://example.org/case/42"], settings })
    expect(calls[1].tools).toEqual(expect.arrayContaining([expect.objectContaining({ type: "web_fetch_20260209", name: "web_fetch" })]))
    // The API refuses disable_parallel_tool_use beside web_fetch's server-side filtering.
    expect(calls[0].tool_choice).toEqual({ type: "auto", disable_parallel_tool_use: true })
    expect(calls[1].tool_choice).toEqual({ type: "auto" })
    const content = (calls[1].messages as { content: { text?: string }[] }[])[0].content
    expect(content.at(-1)!.text).toContain("https://example.org/case/42")
  })

  it("names the pages web_fetch was refused (url_not_allowed), and only those", async () => {
    const page = "https://www.cnes-geipan.fr/fr/cas/2026-04-51742"
    const paused = {
      stop_reason: "pause_turn",
      content: [
        { type: "server_tool_use", id: "f1", name: "web_fetch", input: { url: page } },
        { type: "web_fetch_tool_result", tool_use_id: "f1", content: { type: "web_fetch_tool_result_error", error_code: "url_not_allowed" } },
        { type: "server_tool_use", id: "f2", name: "web_fetch", input: { url: "https://example.org/gone" } },
        { type: "web_fetch_tool_result", tool_use_id: "f2", content: { type: "web_fetch_tool_result_error", error_code: "url_not_accessible" } }
      ]
    }
    replies = [paused, submitting({ id: "a" })]
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "", pages: [page], settings })
    expect(draft.closedPages).toEqual([page])

    replies = [submitting({ id: "a" })]
    expect((await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })).closedPages).toBeUndefined()
  })

  it("resumes a turn the server paused, without counting it as an attempt", async () => {
    const paused = { stop_reason: "pause_turn", content: [{ type: "server_tool_use", id: "f1", name: "web_fetch", input: {} }] }
    replies = [paused, paused, submitting({ id: "a" })]
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "", pages: ["https://example.org/case/42"], settings })

    expect(calls).toHaveLength(3)
    // Sent back as it was, so the server carries on from where it stopped.
    expect((calls[1].messages as { role: string }[]).map(message => message.role)).toEqual(["user", "assistant"])
    expect(draft.recording).toEqual({ id: "a" })
  })

  it("says what it is doing as it goes: thinking, reading a page, writing, correcting", async () => {
    replies = [
      {
        ...submitting({ id: "a", colour: "red" }, [], "first"),
        events: [
          ["streamEvent", { type: "content_block_start", content_block: { type: "thinking" } }],
          ["contentBlock", { type: "server_tool_use", name: "web_fetch", input: { url: "https://example.org/a.pdf" } }],
          ["streamEvent", { type: "content_block_start", content_block: { type: "tool_use", name: "submit_recording" } }]
        ]
      },
      submitting({ id: "a" }, [], "second")
    ]
    const steps: unknown[] = []
    await new ClaudeNarrativeProvider().draft({
      ask: "", pages: ["https://example.org/case"], settings, onProgress: progress => steps.push(progress)
    })

    expect(steps).toEqual([
      { step: "thinking" },
      { step: "reading", url: "https://example.org/a.pdf" },
      { step: "writing" },
      { step: "correcting", attempt: 2, attempts: 3 }
    ])
  })

  it("makes a call once more when the connection drops halfway, then says it is the network", async () => {
    replies = [new TypeError("network error"), submitting({ id: "a" })]
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })
    expect(calls).toHaveLength(2)
    expect(draft.recording).toEqual({ id: "a" })

    calls.length = 0
    replies = [new TypeError("network error"), new TypeError("network error")]
    await expect(new ClaudeNarrativeProvider().draft({ ask: "The account.", settings }))
      .rejects.toMatchObject({ kind: "unreachable" })
    expect(calls).toHaveLength(2)
  })

  it("turns each wrapped value into a bare one and a claim, its source kept", async () => {
    replies = [submitting({
      id: "a",
      durationSeconds: {
        value: 270, rationale: "quatre minutes et demie", source: { document: "report.pdf", at: "p. 2" }
      },
      place: { locations: [{ lat: { value: 43.84, basis: "assumed", rationale: "the village centre" }, lng: 5.98 }] }
    })]
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })

    expect(draft.recording).toEqual({ id: "a", durationSeconds: 270, place: { locations: [{ lat: 43.84, lng: 5.98 }] } })
    expect(draft.claims).toEqual(expect.arrayContaining([
      {
        path: "durationSeconds", basis: "stated", rationale: "quatre minutes et demie",
        source: { document: "report.pdf", at: "p. 2" }
      },
      { path: "place.locations.0.lat", basis: "assumed", rationale: "the village centre" }
    ]))
  })

  it("looks a named place up with the editor's own sources, without counting it as an attempt", async () => {
    const lookingUp = {
      stop_reason: "tool_use",
      content: [
        { type: "tool_use", id: "p1", name: "find_place", input: { query: "Some Peak" } },
        { type: "tool_use", id: "g1", name: "ground_elevation", input: { lat: 42.7356, lng: 0.0216 } }
      ]
    }
    replies = [lookingUp, submitting({ id: "a" })]
    const steps: unknown[] = []
    const draft = await new ClaudeNarrativeProvider().draft({
      ask: "From the top of Some Peak.", settings, onProgress: progress => steps.push(progress),
      lookups: {
        places: async query => [{ name: `${query}, Somewhere`, lat: 42.7356, lng: 0.0216, groundM: 2801 }],
        groundElevation: async () => 2801.4
      }
    })

    expect((calls[0].tools as { name: string }[]).map(tool => tool.name)).toEqual(["submit_recording", "find_place", "ground_elevation"])
    const answers = (calls[1].messages as { content: Record<string, unknown>[] }[])[2].content
    expect(answers[0]).toMatchObject({ type: "tool_result", tool_use_id: "p1" })
    expect(answers[0].content).toContain("Some Peak, Somewhere")
    expect(answers[1]).toMatchObject({ type: "tool_result", tool_use_id: "g1", content: '{"groundM":2801}' })
    expect(steps).toEqual([{ step: "locating", place: "Some Peak" }, { step: "locating", place: "42.7356, 0.0216" }])
    expect(draft.recording).toEqual({ id: "a" })
  })

  it("hands over the identifications the documents give as readings, checked as recordings of their own", async () => {
    const reading = (bodies: unknown[]) => ({ title: "An airliner", by: "The investigator", time: "2026-09-20", interpretation: { bodies } })
    const placed = { id: "aircraft", model: { id: "amvlab-a320" }, track: [{ t: 0, azimuthDeg: 0, altitudeDeg: 20, distanceM: 16000 }] }
    replies = [
      { stop_reason: "tool_use", content: [{ type: "tool_use", id: "first", name: "submit_recording", input: { recording: { id: "a" }, report: [], readings: [reading([{ id: "aircraft" }])] } }] },
      { stop_reason: "tool_use", content: [{ type: "tool_use", id: "second", name: "submit_recording", input: { recording: { id: "a" }, report: [], readings: [reading([placed])] } }] }
    ]
    const draft = await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })

    // The body drawn as nothing at all is sent back: a reading is checked as any recording is.
    const resent = (calls[1].messages as { content: Record<string, unknown>[] }[])[2].content[0]
    expect(resent.content).toContain("/readings/0/interpretation/bodies/0/model: missing")
    expect(draft.readings).toEqual([reading([placed])])
  })

  it("hands over the observation's neutral title, when it gives one", async () => {
    replies = [{ stop_reason: "tool_use", content: [{ type: "tool_use", id: "t", name: "submit_recording",
      input: { title: "  Vernoil-le-Fourrier (49),\n 7 April 2026 ", recording: { id: "a" }, report: [] } }] }]
    expect((await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })).title).toBe("Vernoil-le-Fourrier (49), 7 April 2026")
    expect((calls[0].tools as { name: string, input_schema: { properties: Record<string, unknown>, required: string[] } }[])[0].input_schema.required)
      .not.toContain("title")
    replies = [{ stop_reason: "tool_use", content: [{ type: "tool_use", id: "u", name: "submit_recording", input: { title: " ", recording: { id: "a" }, report: [] } }] }]
    expect("title" in await new ClaudeNarrativeProvider().draft({ ask: "The account.", settings })).toBe(false)
  })

  it("lists the catalogue's models when the editor offers them", async () => {
    replies = [
      { stop_reason: "tool_use", content: [{ type: "tool_use", id: "m1", name: "list_models", input: { kind: "aircraft" } }] },
      submitting({ id: "a" })
    ]
    const kinds: unknown[] = []
    await new ClaudeNarrativeProvider().draft({
      ask: "The account.", settings,
      lookups: {
        places: async () => [], groundElevation: async () => undefined,
        models: async kind => { kinds.push(kind); return [{ id: "amvlab-a320", kind: "aircraft", name: "Airbus A320", sizeM: { lengthM: 37.57 } }] }
      }
    })

    expect((calls[0].tools as { name: string }[]).map(tool => tool.name)).toContain("list_models")
    expect(kinds).toEqual(["aircraft"])
    const answer = (calls[1].messages as { content: Record<string, unknown>[] }[])[2].content[0]
    expect(answer.content).toContain("amvlab-a320")
  })
})
