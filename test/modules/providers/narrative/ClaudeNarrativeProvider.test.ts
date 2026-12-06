import { describe, expect, it, vi, beforeEach } from "vitest"

/** What the fake API is asked, call after call, and what it answers in turn. */
const calls: Record<string, unknown>[] = []
let replies: Record<string, unknown>[] = []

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
        const reply = replies.shift()
        return { controller: { abort() {} }, finalMessage: async () => reply }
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
})
