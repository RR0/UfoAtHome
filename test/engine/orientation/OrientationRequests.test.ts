import { describe, expect, it } from "vitest"
import { OrientationRequests } from "../../../src/engine/orientation/OrientationRequests.js"
import { RecordingDigest } from "../../../src/engine/orientation/RecordingDigest.js"
import type { CaseJson } from "../../../src/engine/persistence/caseJson.js"
import type { InterviewJson } from "../../../src/engine/persistence/interviewJson.js"

const caseJson = {
  id: "C1",
  events: [
    { type: "event", eventType: "sighting", id: "a", url: "a.json", sealed: true },
    { type: "event", eventType: "sighting", id: "b", url: "b.json" },
    { type: "event", eventType: "sighting", id: "r", interpretationOf: "a", url: "r.json" },
    { type: "event", eventType: "interview", id: "qt", interviewOf: "a", url: "qt.json" },
    { type: "event", eventType: "interview", id: "other", interviewOf: "b", url: "other.json" }
  ]
} as CaseJson

describe("OrientationRequests", () => {
  it("sends each observation of a case with the interviews held with its witness, never a reading, and names what it could not read", async () => {
    const recordings: Record<string, object> = { "a.json": { version: 5, id: "a" } }
    const transcripts: Record<string, InterviewJson> = { "qt.json": { version: 1, segments: [] } as unknown as InterviewJson }
    const { request, unread } = await OrientationRequests.of(caseJson, {
      recording: async event => recordings[event.url!],
      interview: async event => transcripts[event.url!]
    })
    expect(request.case).toBe("C1")
    expect(request.accounts.map(account => account.event)).toEqual(["a"])
    expect(unread).toEqual(["b"])
    const [a] = request.accounts
    expect(a.sealed).toBe(true)
    expect(a.digest).toBe(await RecordingDigest.of(recordings["a.json"]))
    expect(a.interviews).toEqual([{ id: "qt", json: transcripts["qt.json"] }])
    expect(OrientationRequests.digests(request)).toEqual(new Map([["a", a.digest]]))
  })
})
