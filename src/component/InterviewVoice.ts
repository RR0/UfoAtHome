import type { InterviewJson, InterviewSegment } from "../engine/persistence/interviewJson.js"
import { InterviewFile } from "../engine/persistence/interviewJson.js"

/** A turn as it is read aloud: when it starts and ends on the clock, what is said, and in whose voice. */
interface VoicedTurn {
  start: number
  end: number
  text?: string
  role: string
}

/**
 * An interview read aloud by the device's own synthetic voices, for one that has no recording: its turns are said in order, the interviewer in
 * one voice and the witness in another, while a clock runs along the transcript's times, as a recording's would, for the dialogue and what a
 * turn shows to follow it.
 *
 * Only voices of the device itself (`localService`) are used: a voice of the browser's that is not local sends the text it says to a
 * service (Chrome's "Google" voices), and a testimony is not to be sent anywhere. With none in the interview's language, nothing is read.
 *
 * A turn says what it says and lasts what its times say, the clock waiting at its end while its words are not over; one without times lasts
 * what its words do. What was taken out is not said: a whole turn taken out is a silence of its length, a stretch taken out is left out.
 */
export class InterviewVoice {
  private turns: VoicedTurn[] = []
  private shown?: InterviewJson
  private language = ""
  private clock = 0
  private next = 0
  private speaking = false
  private running = false
  private last = 0
  private frame?: number
  private utterance?: SpeechSynthesisUtterance

  /**
   * @param onTime Told where the clock is, and whether it runs: at each frame while it does, and when it starts or stops.
   * @param onEnd Told the reading is over, at the end of the transcript.
   */
  constructor(private readonly onTime: (t: number, playing: boolean) => void, private readonly onEnd: () => void) {}

  /** The browser's speech synthesis, when it has one. */
  static get synthesis(): SpeechSynthesis | undefined {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined" ? window.speechSynthesis : undefined
  }

  /** The device's own voices for `language` ("fr", "en-GB"), the ones of that very region first; none that is not local. */
  static localVoices(language: string): SpeechSynthesisVoice[] {
    const wanted = language.toLowerCase()
    const base = wanted.split("-")[0]
    const voices = (InterviewVoice.synthesis?.getVoices() ?? []).filter(voice => voice.localService && voice.lang.toLowerCase().replace("_", "-").split("-")[0] === base)
    return voices.sort((a, b) => Number(b.lang.toLowerCase().replace("_", "-") === wanted) - Number(a.lang.toLowerCase().replace("_", "-") === wanted))
  }

  /** The interview to read, in the language it is in (else `fallback`): its turns on the clock. Stops what was being read. */
  show(json: InterviewJson | undefined, fallback: string): void {
    // The same transcript shown again (the player drawn again around it) goes on being read.
    if (json === this.shown && (json?.language ?? fallback) === this.language && this.turns.length > 0) return
    this.shown = json
    this.pause()
    this.language = json?.language ?? fallback
    let ends = 0
    this.turns = (json?.segments ?? []).map(segment => {
      const start = segment.start ?? ends
      const end = Math.max(start, segment.end ?? start)
      ends = Math.max(ends, end)
      return { start, end, text: InterviewVoice.spoken(segment), role: json?.speakers?.[segment.speaker]?.role ?? "other" }
    })
    this.clock = Math.min(this.clock, this.duration)
  }

  /** What a turn says aloud: its words, without what was taken out; nothing for a turn taken out, or one that only shows. */
  private static spoken(segment: InterviewSegment): string | undefined {
    if (segment.redacted) return undefined
    const text = segment.parts ? segment.parts.map(part => "redacted" in part ? "" : InterviewFile.plain(part.text)).join(" ") : InterviewFile.plain(segment.text ?? "")
    const said = text.replace(/\s+/g, " ").trim()
    return said === "" ? undefined : said
  }

  /** Whether it can read: a transcript with something to say, and a voice of the device in its language. */
  get available(): boolean {
    return this.turns.some(turn => turn.text !== undefined) && InterviewVoice.localVoices(this.language).length > 0
  }

  /** Whether the device has synthetic voices of its own, in any language: what tells "none here" from "none in this language". */
  static get anyLocal(): boolean {
    return (InterviewVoice.synthesis?.getVoices() ?? []).some(voice => voice.localService)
  }

  /** How long the transcript lasts on the clock, in seconds. */
  get duration(): number {
    return Math.max(0, ...this.turns.map(turn => turn.end))
  }

  get playing(): boolean {
    return this.running
  }

  /** Where the clock is, in seconds of the transcript. */
  get position(): number {
    return this.clock
  }

  /** Reads from where the clock is: a turn the clock is inside is said again from its start. */
  play(): void {
    const synthesis = InterviewVoice.synthesis
    if (!synthesis || this.running || !this.available) return
    if (this.clock >= this.duration) this.clock = 0
    this.next = this.turns.findIndex(turn => turn.end > this.clock || turn.start >= this.clock)
    if (this.next < 0) this.next = this.turns.length
    else this.clock = Math.min(this.clock, this.turns[this.next].start)
    this.running = true
    this.last = performance.now()
    this.onTime(this.clock, true)
    this.tick()
  }

  /** Stops where it is, a turn being said cut short. */
  pause(): void {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    const was = this.running
    this.running = false
    this.stopSpeaking()
    if (was) this.onTime(this.clock, false)
  }

  /** Moves the clock to `t` seconds, reading on from there if it was reading. */
  seek(t: number): void {
    const was = this.running
    this.pause()
    this.clock = Math.min(this.duration, Math.max(0, t))
    if (was) this.play()
  }

  private stopSpeaking(): void {
    if (this.utterance) this.utterance.onend = this.utterance.onerror = null
    this.utterance = undefined
    this.speaking = false
    InterviewVoice.synthesis?.cancel()
  }

  private tick(): void {
    if (!this.running) return
    const now = performance.now()
    const elapsed = (now - this.last) / 1000
    this.last = now
    // The clock runs, but not past the end of a turn whose words are not over.
    const current = this.speaking ? this.turns[this.next - 1] : undefined
    this.clock = current ? Math.min(this.clock + elapsed, Math.max(current.end, this.clock)) : this.clock + elapsed
    while (!this.speaking && this.next < this.turns.length && this.turns[this.next].start <= this.clock) {
      const turn = this.turns[this.next++]
      if (turn.text !== undefined) this.say(turn)
    }
    if (!this.speaking && this.next >= this.turns.length && this.clock >= this.duration) {
      this.clock = this.duration
      this.running = false
      this.onTime(this.clock, false)
      this.onEnd()
      return
    }
    this.onTime(this.clock, true)
    this.frame = requestAnimationFrame(() => this.tick())
  }

  /** Says a turn in the voice of its speaker's role: the interviewer in the first voice, the witness in another when there is one. */
  private say(turn: VoicedTurn): void {
    const voices = InterviewVoice.localVoices(this.language)
    const utterance = new SpeechSynthesisUtterance(turn.text!)
    const rank = turn.role === "interviewer" ? 0 : turn.role === "witness" ? 1 : 2
    utterance.voice = voices[rank % voices.length] ?? null
    utterance.lang = utterance.voice?.lang ?? this.language
    // One voice for all: the witness is told apart by a lower pitch.
    if (voices.length === 1 && rank === 1) utterance.pitch = 0.8
    utterance.onend = utterance.onerror = () => {
      this.speaking = false
      this.utterance = undefined
    }
    this.utterance = utterance
    this.speaking = true
    InterviewVoice.synthesis!.speak(utterance)
  }
}
