import type { InterviewSeal, SealRecipient } from "../questionnaire/QuestionnaireSeal.js"
import type { AgentRef } from "../interpretation/Interpretation.js"
import type { RecordingSource } from "../model/RecordingSource.js"
import type { SaidText } from "../model/SaidText.js"
import { FormatVersion } from "./FormatVersion.js"

/**
 * What an interview was held through. A `questionnaire` is one the witness filled in, a technical questionnaire or any other: each of its fields
 * is a question and its answer, as a turn of the interviewer and one of the witness (see QuestionnaireImport).
 */
export type InterviewMedium = "in-person" | "phone" | "video" | "chat" | "email" | "letter" | "questionnaire" | "other"

/** Who speaks in an interview. */
export interface InterviewSpeaker {
  role: "interviewer" | "witness" | string
  /** The interviewer, as the case names an agent. */
  by?: AgentRef
  /** What the witness is called: initials where the witness is not named. */
  title?: SaidText
  /** The `id` of the sighting event of the case this witness is the observer of. */
  of?: string
  /** The speaker's gender, when they stated it or the documents do: a transcript read aloud never gives them a voice of another. */
  gender?: "male" | "female"
}

/**
 * A place in the interview that points at a moment of the observation it is about: a part of what was said (`range`, as character offsets
 * in the segment's `text`, the whole segment when omitted) that tells of what happened `at` that moment. A player can follow it to show the
 * observation then, and an observation can list, at that moment, the passages of the interview that tell of it.
 */
export interface InterviewSightingRef {
  /** The `id` of the sighting event of the case; the interview's own `interviewOf` when omitted. */
  sighting?: string
  /** Seconds since the beginning of the observation. */
  at: number
  /** The part of the segment's text it is about, as `[from, to)` character offsets. */
  range?: [number, number]
}

/** Why a passage was taken out of a published interview. */
export interface InterviewRedaction {
  /** Why, in the languages it has: what kind of passage (private life, identifying detail, small talk, recognition error). */
  reason: SaidText
  /** How many words were taken out: what a reader can be told of a passage whose text is gone ("passage taken out · 10 words"). */
  words?: number
  /**
   * The passage itself, sealed for the one who may read it (a confidential answer to a questionnaire, see QuestionnaireSeal): taken out for everybody
   * else, kept for them.
   */
  sealed?: InterviewSeal
}

/**
 * A recording of the interview, to listen to while reading it: an audio or a video file, `offset` seconds ahead of the transcript's times
 * (a recording that starts before the interview does). The first one plays; the others are kept as what else exists.
 */
export interface InterviewRecording {
  kind: "audio" | "video"
  /** Its address, relative to the transcript's file. */
  src: string
  /** Seconds of the recording before the transcript's time 0. */
  offset?: number
}

/**
 * A stretch of a segment: said, or taken out (see InterviewSegment.parts). What is said is plain text or HTML, as `InterviewSegment.text` is.
 */
export type InterviewSegmentPart = { text: string } | { redacted: InterviewRedaction }

/**
 * One turn of speech: one speaker, from `start` to `end` seconds after the beginning of the recording, and what was said. A transcript that comes
 * without times (a text a person typed) has neither.
 *
 * A passage taken out of the published file keeps its place (speaker and times) but loses its `text`, and says why in `redacted`: a reader can
 * show it as blacked out rather than hide that it existed.
 *
 * What was said is plain text or HTML (a link to a person's page, a title in italics, a foreign word in its language: what a page publishing it
 * would write), escaped as JSON escapes any string. A reader shows it as HTML; what wants plain text (subtitles, a passage quoted) takes the
 * markup off (see InterviewFile.plain).
 *
 * Only a stretch of it may be taken out, the rest staying (the answer to a question, without the detail that would identify): then it has
 * `parts` instead of `text`, in order, each said or redacted. `refs[].range` counts in `text`, so a segment with `parts` has none.
 */
export interface InterviewSegment {
  speaker: string
  start?: number
  end?: number
  text?: string
  redacted?: InterviewRedaction
  parts?: InterviewSegmentPart[]
  /** The moments of the observation this passage tells of. */
  refs?: InterviewSightingRef[]
  /**
   * In a questionnaire the witness filled in, the field this turn asks or answers: its number or its name as the questionnaire gives it ("12",
   * "duration"). The question and its answer have the same, and a field nobody answered has only its question (see QuestionnaireImport).
   */
  field?: string
  /**
   * The files this turn gives: a map the witness marked their positions on, a sketch, a photo drawn over. Its text names them, so that whoever reads the
   * turn without its files knows what was given.
   */
  files?: InterviewAttachment[]
  /**
   * What this turn shows the witness, from `start` to `end` of the interview: a reconstruction of the case, or a picture or a video. A turn that
   * shows is in the chronology of the interview as any other, so that what the witness says before seeing, while seeing and after is told apart,
   * and so is which part they had seen: playback stopped for them to comment is a turn that ends there, their remarks, then another that goes on.
   */
  shows?: InterviewShown
}

/**
 * What a turn shows the witness (see InterviewSegment.shows): a reconstruction of the case by its `event`, or a file by its `src`. Either may be
 * shown in part, `from` and `to` seconds into it (into the observation for a reconstruction, into the video for a file); a picture has neither.
 */
export interface InterviewShown {
  /**
   * The `id` of the case event shown: an observation, or a reading of one. It has to be frozen (`sealed`) and to stay so: the witness's feedback
   * is about what they saw.
   */
  event?: string
  /** A file shown: a picture or a video, relative to the interview's own file, or a whole address. */
  src?: string
  /** Its media type ("image/jpeg", "video/mp4"), when `src` does not say it. */
  type?: string
  /** Where what was shown starts, in seconds into it. */
  from?: number
  /** Where it was stopped, in seconds into it. */
  to?: number
}

/**
 * A file a turn gives (see InterviewSegment.files): `src` relative to the interview's own file (the file written beside it when the case is saved), or
 * a whole address.
 */
export interface InterviewAttachment {
  src: string
  /** Its name as it was given, when `src` does not say it. */
  name?: string
  /** Its media type ("image/jpeg", "application/vnd.google-earth.kml+xml"), when known. */
  type?: string
}

/** A passage as it is quoted away from its interview (see InterviewFile.cited). */
export interface InterviewCitation {
  quote: string
  /** Who said it, in which interview, and when in it, when its turns are timed. */
  source: string
  /** The language it was said in. */
  language?: string
  /** Told in substance by who wrote the interview down (a speaker whose role is "note"), and not the speaker's own words. */
  reported?: boolean
}

/**
 * Whether a participant has approved the transcript as it is published.
 * `pending`: not asked or not answered. `approved`: read and approved. `covered`: approved through a FULLER version, since a file that holds
 * less than one they approved (passages removed, nothing added) needs no new approval; `coveredBy` says which one (its `id`).
 */
export interface InterviewProofreading {
  status: "pending" | "approved" | "covered"
  /** When, as RR0 writes a time. */
  date?: string
  /** For `covered`: the `id` of the fuller version they approved. */
  coveredBy?: string
}

/**
 * The transcript of an interview of a case, the file the `url` of an event of type `interview` points at: who spoke, when, and what was said.
 *
 * Its own format, rather than WebVTT, because a transcript a case publishes needs what WebVTT has no place for: who each speaker IS (the
 * interviewer an agent of RR0, the witness the observer of one of the case's sightings, named or not), how the text was obtained (automatic
 * recognition, proofread or not), what was removed to anonymise it, and a language. A case is JSON; so is this. WebVTT stays what it is best
 * at, subtitles over the recording: see InterviewFile.toVtt, which makes one from it.
 *
 * It holds the whole of the interview: what the event of the case lists of it (its title, its time, who held it, with whom, what it established: the
 * summary the case editor shows) AND what was said. The two are kept the same, whichever is edited. `@rr0/data` reads and writes the same file
 * (`RR0Interview.fromFileJson`, `toFileJson`).
 *
 * Times are those of the recording, which may not be kept: they stay meaningful as a way to say where in the interview something was said.
 */
export interface InterviewJson {
  /** The schema this file was written against, for an editor to check it with: https://ufoathome.org/schema/1/interview.schema.json. Not read. */
  $schema?: string
  /** The version of the format this file is written in (see FormatVersion): 1, the only one so far. A file of a newer version is refused, not misread. */
  version: 1
  id?: string
  language?: string
  /** What the interview is called, in the languages it has. */
  title?: SaidText
  /** When it was held, as RR0 writes a time. */
  time?: string
  /**
   * What it was held through: face to face (`in-person`), by `phone`, in a `video` call, by `chat`, by `email`, by `letter`, a `questionnaire` the
   * witness filled in, or `other`.
   */
  medium?: InterviewMedium
  /**
   * The questionnaire it was filled in on, when it was held through one: the id of its template (see QuestionnaireTemplate) and its version. What lets
   * it be shown and filled in again as a form, each field as the questionnaire asks it.
   */
  questionnaire?: {
    id: string
    version?: string
    /** Who its confidential answers are sealed for (see QuestionnaireSeal): none, and a confidential answer is kept in no file at all. */
    recipient?: SealRecipient
  }
  /** Who held it. */
  by?: AgentRef[]
  /** The `id`, or the ids, of the sighting events of the case it was held with. */
  interviewOf?: string | string[]
  /** What it established, in the languages it has. */
  summary?: SaidText
  /**
   * Where the interview can be read or listened to as it was given, or what tells of it, each one a source (see RecordingSource). A reader has them
   * at hand beside the dialogue: a transcript, and an excerpt or a summary even more, is worth what it can be checked against.
   */
  sources?: RecordingSource[]
  speakers: Record<string, InterviewSpeaker>
  transcription?: { method?: "automatic" | "manual", engine?: string, note?: string }
  /**
   * Who approved the transcript, by speaker id. The transcript is proofread when EVERY speaker has (see InterviewFile.isProofread); a
   * speaker not listed has not.
   */
  proofreading?: Record<string, InterviewProofreading>
  /** What was taken out to anonymise it, and what stands in its place. */
  anonymization?: { replaced?: string[], marker?: string }
  /** The recordings of the interview, if any are kept (see InterviewRecording). */
  recordings?: InterviewRecording[]
  segments: InterviewSegment[]
}

/** A passage of an interview that tells of a moment of an observation (see InterviewSightingRef). */
export interface InterviewPassage {
  /** Where the segment is in the transcript. */
  index: number
  speaker: string
  /** Seconds since the beginning of the observation. */
  at: number
  /** What it says, when it has not been taken out. */
  text?: string
  /** The part of `text` it is about. */
  range?: [number, number]
}

/** Reading an interview transcript. */
export class InterviewFile {

  /** The role of a voice a transcription found but nobody has said whose it is yet (see InterviewImport.transcribed): it proofreads nothing. */
  static readonly UNATTRIBUTED = "unattributed"

  /** `json` as a transcript, once its version is one this engine reads (see FormatVersion, which throws otherwise). */
  static read(json: unknown): InterviewJson {
    return FormatVersion.check(json, "interview") as InterviewJson
  }

  /** True when every speaker has approved the transcript (`approved`, or `covered` by a fuller version they approved). */
  static isProofread(json: InterviewJson): boolean {
    const ids = Object.keys(json.speakers)
    return ids.length > 0 && ids.every(id => {
      const status = json.proofreading?.[id]?.status
      return status === "approved" || status === "covered"
    })
  }

  /** What a segment says as published: its text, or its said parts joined with `…` where a stretch was taken out; undefined when it is taken out whole. */
  static said(segment: InterviewSegment): string | undefined {
    if (segment.parts) return segment.parts.map(part => "redacted" in part ? "…" : InterviewFile.plain(part.text)).join(" ")
    return segment.redacted ? undefined : InterviewFile.plain(segment.text ?? "")
  }

  private static readonly ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: "\u00a0" }

  /**
   * What a said text reads as without its markup: plain text stays as it is, HTML loses its tags and has its entities read. Only what reads as a
   * tag (`<i>`, `</a>`) is taken off, so that a plain "5 < 6" stays.
   */
  static plain(text: string): string {
    if (!/[<&]/.test(text)) return text
    return text.replace(/<br\s*\/?>/gi, "\n").replace(/<\/?[a-z][^>]*>/gi, "")
      .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, decimal: string) => String.fromCodePoint(Number(decimal)))
      .replace(/&(\w+);/g, (entity, name: string) => InterviewFile.ENTITIES[name.toLowerCase()] ?? entity)
  }

  /** The `id`s of the sightings the interview was held with. */
  static sightingsOf(json: InterviewJson): string[] {
    return [json.interviewOf].flat().filter((id): id is string => typeof id === "string")
  }

  /** The `id`s of the case events (observations, readings) the interview showed the witness, each once, in the order first shown. */
  static shownEvents(json: InterviewJson | undefined): string[] {
    const ids = (json?.segments ?? []).map(segment => segment.shows?.event).filter((id): id is string => typeof id === "string" && id !== "")
    return [...new Set(ids)]
  }

  /**
   * The passages that tell of moments of the observation `sighting`, in the order of those moments: what an observation can list at the time they
   * are about, each a link back to its segment. A reference that names no sighting is about those the interview was held with.
   */
  static passagesAbout(json: InterviewJson, sighting: string): InterviewPassage[] {
    const held = InterviewFile.sightingsOf(json)
    const passages: InterviewPassage[] = []
    json.segments.forEach((segment, index) => {
      for (const ref of segment.refs ?? []) {
        if (ref.sighting === undefined ? !held.includes(sighting) : ref.sighting !== sighting) continue
        const text = InterviewFile.said(segment)
        passages.push({ index, speaker: segment.speaker, at: ref.at, ...(text !== undefined ? { text } : {}), ...(ref.range ? { range: ref.range } : {}) })
      }
    })
    return passages.sort((a, b) => a.at - b.at || a.index - b.index)
  }

  /** What a passage quotes: the part of its turn that tells of the moment when the reference says which, else the whole turn. */
  static quoted(passage: InterviewPassage): string {
    const text = passage.text ?? ""
    return passage.range ? text.slice(passage.range[0], passage.range[1]) : text
  }

  /** A passage as it is quoted away from its interview; `read` picks a speaker's title in the reader's language, `interview` is
   * what the interview is called there, and `colon` a colon as that language writes one. */
  static cited(json: InterviewJson, passage: InterviewPassage, read: (title: SaidText | undefined) => string | undefined,
               interview: string, colon: string): InterviewCitation {
    const speaker = json.speakers?.[passage.speaker]
    const by = read(speaker?.title) || InterviewFile.speakerName(json, passage.speaker)
    const start = json.segments[passage.index]?.start
    const where = [interview, start === undefined ? "" : InterviewFile.clock(Math.floor(start))].filter(part => part !== "").join(", ")
    return {
      quote: InterviewFile.quoted(passage),
      source: where === "" ? by : `${by}${colon}${where}`,
      ...(json.language ? { language: json.language } : {}),
      ...(speaker?.role === "note" ? { reported: true } : {})
    }
  }

  /**
   * A length of time as it reads on a clock: `1:02:05` for an hour, `2:05` otherwise, with tenths of a second when there are. `fixed` gives it
   * the same shape whatever it is, minutes padded and tenths always there (`00:05.0`), so that times listed one under the other can be compared.
   */
  /** What `text` says in seconds: "1:05", "65", "1:02:03", "12.5"; undefined when it is empty, NaN when it is no duration. */
  static secondsOf(text: string): number | undefined {
    const trimmed = text.trim().replace(",", ".")
    if (trimmed === "") return undefined
    if (!/^\d+(\.\d+)?$|^\d+(:\d{1,2}){1,2}(\.\d+)?$/.test(trimmed)) return NaN
    return trimmed.split(":").reduce((total, part) => total * 60 + Number(part), 0)
  }

  static clock(seconds: number, fixed = false): string {
    const tenths = Math.round(seconds * 10)
    const whole = Math.floor(tenths / 10)
    const pad = (n: number): string => String(n).padStart(2, "0")
    const hours = Math.floor(whole / 3600)
    const rest = `${hours > 0 || fixed ? pad(Math.floor(whole / 60) % 60) : Math.floor(whole / 60)}:${pad(whole % 60)}`
    return `${hours > 0 ? `${hours}:` : ""}${rest}${fixed || tenths % 10 !== 0 ? `.${tenths % 10}` : ""}`
  }

  /** How a speaker is named in a subtitle: the witness's title, else the interviewer's agent, else the role. */
  static speakerName(json: InterviewJson, id: string): string {
    const speaker = json.speakers[id]
    if (!speaker) return id
    const title = typeof speaker.title === "string" ? speaker.title : speaker.title ? Object.values(speaker.title)[0] : undefined
    if (title) return title
    if (speaker.by) return InterviewFile.agentName(speaker.by) || speaker.role
    return speaker.role
  }

  /** How an agent is named to a reader: a person as first name then last name (`BeauJerome` is Jerome Beau), an organization by its name. */
  static agentName(agent: AgentRef): string {
    if ("people" in agent) {
      const [last, ...first] = agent.people.replace(/([a-z])([A-Z])/g, "$1 $2").split(" ")
      return [...first, last].join(" ")
    }
    return "org" in agent ? agent.org : (agent as { title?: string }).title ?? ""
  }

  private static stamp(seconds: number): string {
    const ms = Math.round(seconds * 1000)
    const pad = (n: number, width = 2): string => String(n).padStart(width, "0")
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`
  }

  /**
   * The transcript as WebVTT, the speaker in a voice tag (`<v Q. B.>`) as the format has it, so that a player can show it as subtitles
   * over the recording. A cue ends where the next begins at the latest, since WebVTT does not let a cue overlap in a track of turns.
   */
  static toVtt(json: InterviewJson): string {
    const escape = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // A subtitle needs its time: a turn without one is not in them.
    const timed = json.segments.filter((segment): segment is InterviewSegment & { start: number } => segment.start !== undefined)
    const cues = timed.map((segment, index) => {
      const next = timed[index + 1]
      const to = segment.end ?? next?.start ?? segment.start + 5
      const end = next && next.start < to ? Math.max(segment.start, next.start) : to
      return `${InterviewFile.stamp(segment.start)} --> ${InterviewFile.stamp(end)}\n<v ${escape(InterviewFile.speakerName(json, segment.speaker))}>${escape(InterviewFile.said(segment) ?? "[…]")}`
    })
    return `WEBVTT\n\n${cues.join("\n\n")}\n`
  }
}
