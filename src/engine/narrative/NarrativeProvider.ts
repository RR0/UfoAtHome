import type { SightingRecordingJson } from "../persistence/sightingJson.js"
import type { Basis, ValueRange, ValueSource } from "../persistence/Provenance.js"
import type { SaidText } from "../model/SaidText.js"

/** One image the account came with — a photograph, or a frame pulled out of a film. */
export interface NarrativeAttachment {
  /** The file's own name, so the model can be told which document is which (and the author's note
   * can name them). */
  name: string
  /** What the bytes are. Only what the reader's provider accepts, which is why it is a union and
   * not a free string: an unsupported type is a rejected call, not a degraded one. */
  mediaType: NarrativeMediaType
  /** The bytes, base64, WITHOUT the `data:…;base64,` prefix a FileReader would leave on. */
  data: string
}

/** What a draft can be read from, besides the account's text. */
export class NarrativeMediaTypes {
  static readonly IMAGES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const
  static readonly DOCUMENTS = ["application/pdf", "text/plain"] as const
  /** The types a draft can be given, as an `accept` attribute. */
  static readonly ACCEPT = [...NarrativeMediaTypes.IMAGES, ...NarrativeMediaTypes.DOCUMENTS].join(",")

  static accepts(mediaType: string): mediaType is NarrativeMediaType {
    return (NarrativeMediaTypes.IMAGES as readonly string[]).includes(mediaType)
      || (NarrativeMediaTypes.DOCUMENTS as readonly string[]).includes(mediaType)
  }
}

export type NarrativeMediaType = typeof NarrativeMediaTypes.IMAGES[number] | typeof NarrativeMediaTypes.DOCUMENTS[number]

/**
 * One value a draft proposes, and where it came from.
 *
 * This is the whole reason the interface returns something richer than a recording. A reconstruction
 * that cannot say where each of its numbers came from is indistinguishable from one that invented
 * them, and this format exists precisely so that the difference stays visible.
 *
 * What it does NOT mean is that only quotable values may be written. A observer saying "a few
 * minutes" has given no duration and a timeline needs one; one saying the thing barred the road has
 * given no angle, though a carriageway's width and a plausible distance bound one within a few
 * degrees. Leaving those empty produced a recording that could not play, which is a worse answer
 * than a marked guess. So a draft fills what it can and says of each value which of the three it is
 * — see Basis, whose vocabulary this shares and which is what ends up in the file.
 */
export interface NarrativeClaim {
  /** Where the value goes, as a path into SightingRecordingJson — "time", "place.locations.0.lat",
   * "timeline.keyframes.1.shapes.0.shape.angular.widthDeg". The same vocabulary Provenance stores
   * paths in, so a claim needs no translation to be kept. */
  path: string
  basis: Basis
  /** Why this value and why that basis: the account's own words for a stated one, the working for a
   * derived one ("a 5.5 m carriageway at 20-100 m spans 15 to 3 degrees; 8 taken"), what the guess
   * was chosen for in an assumed one. Quoted verbatim where it quotes: a paraphrase would defeat
   * the point, since it is the observer's sentence that is the evidence. */
  rationale: string
  /** Which thing the value rests on: a document and where in it, a passage of an interview. */
  source?: ValueSource
  /** For a measured value, how it was read (`clock`, `instrument`…). */
  how?: string
  /** The interval the value is known within, when one was said. */
  range?: ValueRange
}

/** What a provider makes of an account: a recording, why each of its values is there, and what it
 * refused to fill in. */
export interface NarrativeDraft {
  /** A neutral title for the observation (where and when), which the case it is drafted in gives its event when it has none (see
   * NARRATIVE_TITLE_EVENT). Not the recording's: a recording has no title of its own, its case's event has. */
  title?: string
  /** The recording, filled in as far as the account and honest reasoning reach. Partial still: a
   * field nothing at all bears on is left out rather than invented, and every field that IS here
   * has a claim saying whether the observer said it, it was worked out, or it was guessed. */
  recording: Partial<SightingRecordingJson>
  claims: NarrativeClaim[]
  /** What nothing could settle — not even a guess worth making. Narrower than it used to be, now
   * that an unsupported value is written and marked "assumed" rather than withheld: what is left
   * here is what the reconstruction does not even have a shape for. */
  gaps: string[]
  /** The pages the assistant's reader was refused (`url_not_allowed`: a site closed to robots, or a filtered domain), so that the
   * editor can say how to get past it: the page's documents, or its text. */
  closedPages?: string[]
  /** Someone else's identification of what the observer saw, read from the documents: each a reading of this observation, which the
   * case adds beside it (see CaseSession.addReading). The observation itself keeps the observer's own reading. */
  readings?: NarrativeReading[]
}

/** The event an editor hands a draft's title to the case it is in with (see NarrativeDraft.title): whoever titles the observation with it
 * cancels it. */
export const NARRATIVE_TITLE_EVENT = "narrativetitle"

/** The event an editor hands a draft's readings to the case it is in with (see NarrativeReading): whoever adds them cancels it. */
export const NARRATIVE_READINGS_EVENT = "narrativereadings"

/**
 * An identification the documents give, as a reading of the observation: an investigator's conclusion, an expert's. Its values keep
 * their provenance wrappers, as a recording on file does.
 */
export interface NarrativeReading {
  title?: string
  /** Who made it, as the documents name them: a person, a body. */
  by?: string
  /** When, as a date: that of the report that gives it. */
  time?: string
  /** The bodies it puts in the scene (see Interpretation). */
  interpretation: Record<string, unknown>
}

/** A model of the catalogue a lookup listed. */
export interface NarrativeModel {
  id: string
  kind: string | string[]
  name: string
  /** What the real thing measures, metres, as far as the catalogue knows. */
  sizeM?: { widthM?: number, lengthM?: number, heightM?: number }
}

/** What a draft in flight is doing, said as it goes: a draft that reads a page and its documents
 * takes minutes, long enough that one unchanging line reads as breakage. */
export interface NarrativeProgress {
  /** "thinking" before anything else, "reading" a page or a document it links to (`url`), "locating" a place or the ground under
   * it (`place`), "writing"
   * the recording, "correcting" it after the schema refused it (`attempt` of `attempts`). */
  step: "thinking" | "reading" | "locating" | "writing" | "correcting"
  url?: string
  /** For "locating": the place name looked up, or the coordinates whose ground was read. */
  place?: string
  attempt?: number
  attempts?: number
}

/** A place a lookup found by its name. */
export interface NarrativePlace {
  name: string
  lat: number
  lng: number
  /** The ground's height above the sea there, metres, when the relief source knows it. */
  groundM?: number
}

/**
 * What the editor can look up for a draft, with the sources it already uses for its own fields: a reader of documents knows a summit,
 * a village or a road by its name and not by its coordinates, and a pair of coordinates guessed for a name puts the observer on
 * the wrong slope, the wrong side of a valley, or in another village. Both answer with nothing rather than throw: a failed lookup
 * leaves the draft to say what it could not settle.
 */
export interface NarrativeLookups {
  /** The places that name, best first. */
  places(query: string): Promise<NarrativePlace[]>
  /** The ground's height above the sea at that point, metres. */
  groundElevation(lat: number, lng: number): Promise<number | undefined>
  /** The models of the catalogue, of that kind when one is given ("aircraft", "vehicle"…). */
  models?(kind?: string): Promise<NarrativeModel[]>
}

/** One ask: an account, read whole. */
export interface NarrativeRequest {
  /** The account in prose, in the observer's own words — the recording's own `description`, which
   * is where a account has always belonged (see SightingEvent.description). There is no second
   * kind of ask: reworking a draft means rewording the account and reading it again, because the
   * account is the only thing here anybody actually observered. Empty when the attached documents
   * hold the account themselves. */
  ask: string
  /**
   * What the author tells the reader of the account, as opposed to what the observer said: which
   * document is which, what to leave aside, what to look at first. Directions, never testimony, so
   * a provider must not quote it as "stated" nor copy it into the recording, and the editor never
   * saves it: it lives as long as the page does.
   */
  note?: string
  /** The documents of the case the author hands over with the account: reports, questionnaires,
   * sketches, maps, photographs. Not saved either: they are what the draft is read from. */
  attachments?: NarrativeAttachment[]
  /** Addresses of pages that hold the case (an investigation body's case page, a published report),
   * read by the provider itself along with the documents they link to: a browser could not fetch
   * them, most sites refusing a page of another origin. Not saved either. */
  pages?: string[]
  /** The editor's own place and relief lookups, offered to the provider as tools (see NarrativeLookups). */
  lookups?: NarrativeLookups
  /** Told what the draft is doing, as it goes. */
  onProgress?: (progress: NarrativeProgress) => void
  /**
   * What the editor holds right now, so that a draft does not contradict what is already settled —
   * coordinates geocoded to the metre, an instrument chosen, decor placed. None of that is in a
   * account and none of it is the account's to overrule. Providers send a digest rather than the
   * file (see RecordingDigest: Socorro's own recording is 62 KB, 44 of them keyframes, and none of
   * those keyframes is something an account can be checked against).
   */
  current?: SightingRecordingJson
  /** BCP 47 tag the prose parts — `description`, and the gaps — should come back in. Defaults to
   * the account's own language, which is usually right and occasionally is not. */
  language?: string
  /**
   * The values the reader gave the provider's own settings (see NarrativeProvider.settings), by
   * setting id: a key, a workspace, a model. Whose key pays for this call is always the visitor's
   * own: nothing in this project holds a credential for anybody else.
   */
  settings: Readonly<Record<string, string>>
}

/**
 * One option a provider needs from the reader, described rather than built: the editor renders
 * every provider's settings the same way, so that registering a second provider (a local model, a
 * report-form parser) does not also mean adding its fields to the editor.
 */
export interface NarrativeSetting {
  /** Stable id: the key in NarrativeRequest.settings, and in what is stored on the device. */
  id: string
  /** A password field, a plain one, or a list to pick from. */
  kind: "secret" | "text" | "choice"
  label: SaidText
  placeholder?: SaidText
  /** What the field is for, shown as its tooltip. */
  hint?: SaidText
  /** For a "choice": the values and how each is named. The first is the default. */
  choices?: ReadonlyArray<{ value: string, label: SaidText }>
  /** A draft cannot be asked for while this is empty; the button says which setting is missing. */
  required?: boolean
  /**
   * Whether the value is kept for later. "credential": in the page's memory only, until it is
   * reloaded, never in the browser's storage (anything else running on the origin could read it
   * there). "preference": in the browser, like any other choice of theirs (a model picked).
   * Absent: never.
   */
  remembered?: "credential" | "preference"
  /** A warning for a value that looks wrong (a key without its service's prefix): shown, never
   * enforced, since the day the format changes a refusal would be the bug. */
  suspect?(value: string): SaidText | undefined
}

/**
 * A source that turns an account in prose into a draft recording — one interchangeable
 * implementation, registered like every other data source in this project (see narrativeSources.ts,
 * and DataSource's own doc comment on why the picker exists with a single entry in it).
 *
 * Why this is a seam and not a function: what reads an account is the most obviously provisional
 * thing in the editor. Today it is a language model the reader pays for themselves; it could be a
 * local one, a parser for a report form some association publishes, or nothing at all. None of that
 * is allowed to reach the recording, which states what a observer said and must outlive every
 * fashion in how the saying got typed up.
 */
export interface NarrativeProvider {
  /** What this provider needs from the reader before it can draft — see NarrativeSetting. */
  readonly settings: ReadonlyArray<NarrativeSetting>

  /** Puts the settings' texts in `language` (a tag such as "fr") — downloading that language's texts alone (see MessageCatalog). A
   * provider whose settings say anything has this method, and states no setting before it has been called. */
  localize?(language: string): Promise<void>

  /** Reads `request` and proposes a recording — never its `description`, which is the account it
   * was just handed. Rejects on refusal, on a bad credential, and on an answer that is not a draft;
   * `signal` aborts a call in flight. */
  draft(request: NarrativeRequest, signal?: AbortSignal): Promise<NarrativeDraft>
}
