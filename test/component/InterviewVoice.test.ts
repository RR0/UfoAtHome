import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { InterviewVoice } from "../../src/component/InterviewVoice.js"
import type { InterviewJson } from "../../src/engine/persistence/interviewJson.js"

/** A speech synthesis of the device's: what it is asked to say, in which voice, said over when `finish` is called. */
class FakeUtterance {
  voice: SpeechSynthesisVoice | null = null
  lang = ""
  pitch = 1
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(readonly text: string) {}
}

const voice = (name: string, lang: string, localService: boolean) => ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice
let said: FakeUtterance[] = []
let voices: SpeechSynthesisVoice[] = []
const finish = () => said.at(-1)?.onend?.()

const interview: InterviewJson = {
  version: 1, language: "fr",
  speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness" } },
  segments: [
    { speaker: "interviewer", start: 0, end: 2, text: "Où étiez-vous ?" },
    { speaker: "witness", start: 2, end: 3, parts: [{ text: "Au parc" }, { redacted: { reason: "Lieu" } }, { text: "près du musée." }] },
    { speaker: "witness", start: 3, end: 5, redacted: { reason: "Vie privée" } },
    { speaker: "interviewer", start: 5, end: 8, shows: { event: "qb" } },
    { speaker: "witness", start: 8, end: 9, text: "C'est ça." }
  ]
} as InterviewJson

describe("InterviewVoice, an interview read aloud with no recording", () => {
  let now = 0
  beforeEach(() => {
    said = []
    voices = [voice("Thomas", "fr-FR", true), voice("Google français", "fr-FR", false), voice("Amélie", "fr-CA", true), voice("Daniel", "en-GB", true)]
    vi.stubGlobal("speechSynthesis", { getVoices: () => voices, speak: (utterance: FakeUtterance) => said.push(utterance), cancel: vi.fn(), addEventListener: vi.fn() })
    vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance)
    now = 0
    vi.spyOn(performance, "now").mockImplementation(() => now)
    // Frames run when the test says, a second apart.
    vi.stubGlobal("requestAnimationFrame", () => 1)
    vi.stubGlobal("cancelAnimationFrame", vi.fn())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  /** Runs the clock `seconds` on, one frame. */
  const run = (reader: InterviewVoice, seconds: number) => {
    now += seconds * 1000
    ;(reader as unknown as { tick(): void }).tick()
  }

  it("uses only the device's own voices, in the interview's language, its region first: none that would send the text away", () => {
    expect(InterviewVoice.localVoices("fr-CA").map(v => v.name)).toEqual(["Amélie", "Thomas"])
    expect(InterviewVoice.localVoices("fr").map(v => v.name)).toEqual(["Thomas", "Amélie"])
    voices = [voice("Google français", "fr-FR", false)]
    const reader = new InterviewVoice(() => undefined, () => undefined)
    reader.show(interview, "en")
    expect(reader.available).toBe(false)
    expect(InterviewVoice.anyLocal).toBe(false)
  })

  it("says each turn in its speaker's voice, without what was taken out, the clock waiting while words are not over", () => {
    const times: [number, boolean][] = []
    let ended = false
    const reader = new InterviewVoice((t, playing) => times.push([t, playing]), () => { ended = true })
    reader.show(interview, "en")
    expect(reader.available).toBe(true)
    expect(reader.duration).toBe(9)
    reader.play()
    expect(said.map(u => [u.text, u.voice?.name])).toEqual([["Où étiez-vous ?", "Thomas"]])
    // Its words not over at its end: the clock waits there.
    run(reader, 5)
    expect(reader.position).toBe(2)
    finish()
    run(reader, 0.5)
    expect(said.map(u => [u.text, u.voice?.name])).toEqual([["Où étiez-vous ?", "Thomas"], ["Au parc près du musée.", "Amélie"]])
    finish()
    // What was taken out whole is a silence of its length, what only shows says nothing: the clock runs through them.
    run(reader, 2)
    expect(said).toHaveLength(2)
    run(reader, 4)
    expect(said.at(-1)!.text).toBe("C'est ça.")
    finish()
    run(reader, 2)
    expect(ended).toBe(true)
    expect(times.at(-1)).toEqual([9, false])
  })

  it("reads a transcript without times turn after turn, each lasting what its words do", () => {
    const reader = new InterviewVoice(() => undefined, () => undefined)
    reader.show({ ...interview, segments: [{ speaker: "interviewer", text: "Bonjour." }, { speaker: "witness", text: "Bonjour." }] } as InterviewJson, "en")
    reader.play()
    expect(said).toHaveLength(1)
    run(reader, 3)
    expect(said).toHaveLength(1)
    finish()
    run(reader, 0.1)
    expect(said).toHaveLength(2)
  })

  it("tells the witness apart by a lower pitch when the device has one voice in the language", () => {
    voices = [voice("Thomas", "fr-FR", true)]
    const reader = new InterviewVoice(() => undefined, () => undefined)
    reader.show(interview, "en")
    reader.seek(2)
    reader.play()
    expect([said[0].voice?.name, said[0].pitch]).toEqual(["Thomas", 0.8])
  })

  it("stops when paused, and reads on from where it is moved to, the turn there said from its start", () => {
    const reader = new InterviewVoice(() => undefined, () => undefined)
    reader.show(interview, "en")
    reader.play()
    reader.pause()
    expect(reader.playing).toBe(false)
    reader.seek(8.5)
    expect(reader.position).toBe(8.5)
    reader.play()
    expect(reader.position).toBe(8)
    expect(said.at(-1)!.text).toBe("C'est ça.")
  })
})
