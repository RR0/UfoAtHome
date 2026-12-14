import type { InterviewJson, InterviewSegment } from "../engine/persistence/interviewJson.js"
import { InterviewFile } from "../engine/persistence/interviewJson.js"

/** A turn as it is read aloud: when it starts and ends on the clock, what is said, and in whose voice. */
interface VoicedTurn {
  start: number
  end: number
  text?: string
  speaker: string
}

type Gender = "male" | "female"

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
  /** The voice of each speaker, and the pitch that tells two speakers apart who share one; none when no voice fits them. */
  private cast = new Map<string, { voice: SpeechSynthesisVoice, pitch: number } | undefined>()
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
    // Its voices given again all the same: the browser's come after the page, and a voice chosen may have changed.
    if (json === this.shown && (json?.language ?? fallback) === this.language && this.turns.length > 0) {
      this.cast = this.castVoices(json)
      return
    }
    this.shown = json
    this.pause()
    this.language = json?.language ?? fallback
    let ends = 0
    this.turns = (json?.segments ?? []).map(segment => {
      const start = segment.start ?? ends
      const end = Math.max(start, segment.end ?? start)
      ends = Math.max(ends, end)
      return { start, end, text: InterviewVoice.spoken(segment), speaker: segment.speaker }
    })
    this.cast = this.castVoices(json)
    this.clock = Math.min(this.clock, this.duration)
  }

  /** What a turn says aloud: its words, without what was taken out; nothing for a turn taken out, or one that only shows. */
  private static spoken(segment: InterviewSegment): string | undefined {
    if (segment.redacted) return undefined
    const text = segment.parts ? segment.parts.map(part => "redacted" in part ? "" : InterviewFile.plain(part.text)).join(" ") : InterviewFile.plain(segment.text ?? "")
    const said = text.replace(/\s+/g, " ").trim()
    return said === "" ? undefined : said
  }

  /** Whether it can read: a transcript with something to say, and a voice of the device in its language for each speaker who says something. */
  get available(): boolean {
    const speaking = this.turns.filter(turn => turn.text !== undefined)
    return speaking.length > 0 && speaking.every(turn => this.cast.get(turn.speaker) !== undefined)
  }

  /** Whether the device has voices in the language, but none of the gender of a speaker who says something: why it does not read. */
  get unfitting(): boolean {
    return !this.available && InterviewVoice.localVoices(this.language).length > 0 && this.turns.some(turn => turn.text !== undefined)
  }

  /**
   * The gender of a voice, by its name, for the voices of the systems that have them (macOS and iOS, Windows, Android): a voice says nothing
   * of it otherwise. A voice not listed has none known.
   */
  private static readonly VOICE_GENDERS: Record<string, Gender> = Object.fromEntries([
    ...["thomas", "eddy", "grandpa", "reed", "rocko", "jacques", "nicolas", "daniel", "alex", "fred", "aaron", "arthur", "rishi", "oliver", "gordon",
      "lee", "ralph", "albert", "junior", "jorge", "juan", "diego", "carlos", "luca", "paolo", "paul", "claude", "david", "mark", "george", "james",
      "richard", "ravi", "pablo", "raul", "cosimo", "guillaume", "mathieu", "henri", "jean"].map(name => [name, "male" as Gender]),
    ...["amélie", "amelie", "audrey", "aurélie", "aurelie", "marie", "flo", "grandma", "sandy", "shelley", "samantha", "karen", "moira", "tessa",
      "victoria", "martha", "nicky", "kathy", "zoe", "zoé", "serena", "fiona", "veena", "allison", "ava", "susan", "monica", "mónica", "paulina",
      "marisol", "alice", "federica", "elsa", "hortense", "julie", "caroline", "zira", "hazel", "helena", "laura", "sabina", "isabela", "chantal",
      "virginie", "denise", "eloise", "joanna", "emma"].map(name => [name, "female" as Gender])
  ])

  /** The voices made for fun or of an older synthesis, that read a testimony badly: offered last. */
  private static readonly NOVELTY = new Set(["albert", "bad", "bahh", "bells", "boing", "bubbles", "cellos", "good", "jester", "organ", "superstar",
    "trinoids", "whisper", "wobble", "zarvox", "junior", "ralph", "fred", "kathy", "eddy", "flo", "grandma", "grandpa", "reed", "rocko", "sandy", "shelley"])

  private static firstWord(voice: SpeechSynthesisVoice): string {
    return voice.name.toLowerCase().replace(/\(.*?\)/g, " ").split(/[\s-]+/).filter(word => word !== "" && word !== "microsoft" && word !== "apple")[0] ?? ""
  }

  /** The voices that fit a speaker of `gender`: of that gender when it is known, never of another; the plain ones before the others. */
  static fitting(voices: SpeechSynthesisVoice[], gender: Gender | undefined): SpeechSynthesisVoice[] {
    const novelty = (voice: SpeechSynthesisVoice) => Number(InterviewVoice.NOVELTY.has(InterviewVoice.firstWord(voice)))
    const known = (voice: SpeechSynthesisVoice) => Number(InterviewVoice.genderOf(voice) !== undefined)
    const fit = gender ? voices.filter(voice => InterviewVoice.genderOf(voice) === gender) : voices
    // Stable: the device's own region first, as localVoices gives them.
    return fit.map((voice, index) => ({ voice, index }))
      .sort((a, b) => novelty(a.voice) - novelty(b.voice) || (gender ? 0 : known(a.voice) - known(b.voice)) || a.index - b.index)
      .map(entry => entry.voice)
  }

  /** The voices a speaker of the transcript shown may be given (see fitting). */
  voicesFor(speaker: string): SpeechSynthesisVoice[] {
    return InterviewVoice.fitting(InterviewVoice.localVoices(this.language), this.shown?.speakers?.[speaker]?.gender)
  }

  /** The voice a speaker is given. */
  voiceOf(speaker: string): SpeechSynthesisVoice | undefined {
    return this.cast.get(speaker)?.voice
  }

  /** The speakers who say something, in the order they first do. */
  get speakers(): string[] {
    return [...new Set(this.turns.filter(turn => turn.text !== undefined).map(turn => turn.speaker))]
  }

  /** Gives a speaker the voice the reader chose among those that fit them, remembered on this device for the speakers of that role and gender. */
  choose(speaker: string, voiceName: string): void {
    const voice = this.voicesFor(speaker).find(candidate => candidate.name === voiceName)
    if (!voice) return
    try {
      localStorage.setItem(this.choiceKey(speaker), voice.name)
    } catch {
      // Not remembered: chosen for this reading.
    }
    this.cast = this.castVoices(this.shown)
  }

  private choiceKey(speaker: string): string {
    const said = this.shown?.speakers?.[speaker]
    return `rr0-interview-voice:${this.language.split("-")[0]}:${said?.role ?? speaker}:${said?.gender ?? ""}`
  }

  private chosen(speaker: string): string | undefined {
    try {
      return localStorage.getItem(this.choiceKey(speaker)) ?? undefined
    } catch {
      return undefined
    }
  }

  /** What a voice is known to sound as, by the first word of its name ("Microsoft Paul", "Amélie (Enhanced)"). */
  static genderOf(voice: SpeechSynthesisVoice): Gender | undefined {
    return InterviewVoice.VOICE_GENDERS[InterviewVoice.firstWord(voice)]
  }

  /**
   * A voice for each speaker: one of their gender when it is known (never one of another), else one whose gender is not known before one
   * whose gender is; another speaker's voice only when there is no other, at a lower pitch then.
   */
  private castVoices(json: InterviewJson | undefined): Map<string, { voice: SpeechSynthesisVoice, pitch: number } | undefined> {
    const voices = InterviewVoice.localVoices(this.language)
    const cast = new Map<string, { voice: SpeechSynthesisVoice, pitch: number } | undefined>()
    const used = new Set<SpeechSynthesisVoice>()
    const speakers = json?.speakers ?? {}
    // Those whose gender is known first, the others taking what is left; the interviewer before the others then.
    const rank = (id: string) => (speakers[id]?.gender ? 0 : 2) + (speakers[id]?.role === "interviewer" ? 0 : 1)
    const ids = [...new Set([...Object.keys(speakers), ...this.turns.map(turn => turn.speaker)])].sort((a, b) => rank(a) - rank(b))
    for (const id of ids) {
      const fitting = InterviewVoice.fitting(voices, speakers[id]?.gender)
      // The one the reader chose for such a speaker, when it still fits.
      const wanted = this.chosen(id)
      const fresh = fitting.find(voice => voice.name === wanted) ?? fitting.find(voice => !used.has(voice))
      const voice = fresh ?? fitting[0]
      // A voice another speaker has already, only when no other fits: at a lower pitch, to tell them apart.
      cast.set(id, voice ? { voice, pitch: fresh ? 1 : 0.85 } : undefined)
      if (voice) used.add(voice)
    }
    return cast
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

  /** Says a turn in its speaker's voice (see castVoices). */
  private say(turn: VoicedTurn): void {
    const cast = this.cast.get(turn.speaker)
    const utterance = new SpeechSynthesisUtterance(turn.text!)
    utterance.voice = cast?.voice ?? null
    utterance.lang = utterance.voice?.lang ?? this.language
    if (cast) utterance.pitch = cast.pitch
    utterance.onend = utterance.onerror = () => {
      this.speaking = false
      this.utterance = undefined
    }
    this.utterance = utterance
    this.speaking = true
    InterviewVoice.synthesis!.speak(utterance)
  }
}
