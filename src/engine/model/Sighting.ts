import type { ObserverMaps } from "./ObserverMaps.js"
import type { Around } from "./Around.js"
import type { Crops } from "./Crops.js"
import { RecordingActors } from "../events/RecordingActors.js"
import type { ThermalDisplay } from "../instrument/Thermal.js"
import { DurationText } from "./DurationText.js"
import type { LensStateJson } from "../instrument/LensGhost.js"
import type { SightingLighting } from "../persistence/sightingJson.js"
import { Timeline } from "./Timeline.js"
import { ObserverTrack } from "./ObserverTrack.js"
import type { ObserverPose } from "./ObserverTrack.js"
import { WeatherTrack } from "./WeatherTrack.js"
import { SoundTrack } from "./SoundTrack.js"
import { advanceGround, type SurfaceWeather } from "../weather/GroundPrecipitation.js"
import { DEFAULT_WEATHER, puddleCoverage } from "./Weather.js"
import type { Weather, WeatherSource } from "./Weather.js"
import { DEFAULT_SOUND } from "./Sound.js"
import type { SightingSound } from "./Sound.js"
import type { People } from "./People.js"
import type { DecorObject } from "./Decor.js"
import type { Milestone } from "./Milestone.js"
import type { InvestigatorTrace } from "./Trace.js"
import type { SaidText } from "./SaidText.js"
import type { RecordingSource } from "./RecordingSource.js"
import type { SceneReference } from "./Reference.js"
import { Instruments } from "../instrument/Instrument.js"
import { Viewing } from "../instrument/Viewing.js"
import { Magnification } from "../instrument/Magnification.js"
import type { MeteringMode } from "../instrument/Instrument.js"
import type { Instrument } from "../instrument/Instrument.js"
import { Provenance } from "../persistence/Provenance.js"
import type { RecordingIssue } from "../persistence/RecordingIssue.js"
import type { InterpretationJson } from "../interpretation/Interpretation.js"
import type { SkyEventsJson } from "./SkyEvents.js"
import type { Account } from "./Account.js"
import type { Snapshots } from "./Snapshots.js"
import { Level2Date } from "@rr0/time/core"
import { Level2DateParser } from "@rr0/time/parsers"
import type { RecordingEventJson } from "../events/RecordingEvent.js"
import type { EventsExpansion } from "../events/RecordingEvents.js"
import { SightingShapes } from "../persistence/SightingShapes.js"
import { SeenShapes } from "../events/SeenShapes.js"
import type { LightPollutionSample } from "../atmosphere/LightPollutionTrack.js"
import type { LightPollutionAroundJson } from "../atmosphere/LightPollutionAround.js"

/**
 * A fuzzy date, structurally aligned with @rr0/time's Level2Date fields
 * (year/month/day/hour/minute/second) but a plain, dependency-free value —
 * see engine/interop/rr0Data.ts for converting to/from a real Level2Date.
 */
export interface SightingTime {
  year?: number
  month?: number
  day?: number
  hour?: number
  minute?: number
  second?: number
  /** The season, when the date is only known to be "in the spring of 2022" (EDTF `2022-21`): then `month` and `day` are
   * undefined. Hemisphere is not kept, only which season. */
  season?: Season
  /** The exact EDTF-ish text as typed in the editor UI (e.g. "2025-06?", "1948-07-24T02:45~") —
   * the source of truth for display/re-editing and for round-tripping uncertain/approximate/
   * imprecise qualifiers through JSON (see parseEdtfTime/formatEdtfTime). year/month/... above are
   * always kept in sync with it whenever the UI sets it, so every existing numeric consumer
   * (astronomy, real-clock playback, the Node-only rr0Data interop) keeps reading plain numbers
   * unchanged. Absent on data that only ever had the numeric fields set directly (older
   * recordings, hand-authored JSON) — formatEdtfTime derives a plain display string from those. */
  raw?: string
}

/** The seasons EDTF can state in place of a month: 21 to 24 (not tied to a hemisphere), 25 to 28 (northern) and 29 to 32
 * (southern), in the order spring, summer, autumn, winter. The 33 to 41 that follow are quarters, quadrimesters and
 * semesters, which are not a season. */
export type Season = "spring" | "summer" | "autumn" | "winter"
const SEASONS: readonly Season[] = ["spring", "summer", "autumn", "winter"]

/** The first EDTF "month" that is a season, and the last. */
const FIRST_SEASON_CODE = 21
const LAST_SEASON_CODE = 32

/** A bare hh:mm[:ss] with no date at all, with an optional doubt suffix. A deliberate departure from EDTF, which has no
 * such thing: for an observer who remembers a time of day but not (or not precisely) which date it was.
 * sightingTimeOffsetMs already treats a year-less SightingTime as "compare hour/minute/second only" for duration
 * purposes, so this needs no changes downstream. It is read here, and not by @rr0/time, which would take "22:30" for a
 * year. */
const TIME_ONLY_PATTERN = /^(?<hour>[01]?\d|2[0-3]):(?<minute>[0-5]\d)(?::(?<second>[0-5]\d))?[?~%]?$/

/** The parser. @rr0/time's parsers read the whole text (they throw on "1948abc" or "1965-07-"), as a field being typed
 * in requires. Created at the first date read, not when this module loads: its patterns are compiled on construction. */
let edtfDate: InstanceType<typeof Level2DateParser> | undefined

function edtfDateParser(): InstanceType<typeof Level2DateParser> {
  return edtfDate ??= new Level2DateParser()
}

/** A component's number, or undefined when it is not one: masked ("199X", "1948-0X") is a range, not a value. */
function componentNumber(component: { value: unknown } | undefined): number | undefined {
  return typeof component?.value === "number" ? component.value : undefined
}

/** EDTF text (or a bare "hh:mm[:ss]" with no date) -> SightingTime, or undefined if `raw` is neither. EDTF is read by
 * @rr0/time at Level 2: uncertain `?`, approximate `~` or both `%` on the whole date or on any component, masked
 * digits, ... The caller shows a custom-validity error and leaves the previous value alone rather than overwriting it with garbage — see
 * SightingEditorElement.applyEdtfTimeInput.
 *
 * Only what a SightingTime can hold is accepted: a season (a "month" of 21 to 32) is read as `season`, with no month
 * or day, but a quarter or a semester (33 to 41), a time zone or a year of more than four digits is not, and a masked component ("199X", "1948-0X") is read as unknown (`undefined`), not as a number to guess at.
 * A bare "hh:mm[:ss]" has year/month/day all undefined. */
export function parseEdtfTime(raw: string): SightingTime | undefined {
  const text = raw.trim()
  // What starts like a time of day is one, or garbage: @rr0/time would read "25:00" as a year.
  if (/^\d{1,2}:/.test(text)) {
    const timeOnly = TIME_ONLY_PATTERN.exec(text)?.groups
    if (!timeOnly) return undefined
    return {
      year: undefined,
      month: undefined,
      day: undefined,
      hour: Number(timeOnly.hour),
      minute: Number(timeOnly.minute),
      second: timeOnly.second ? Number(timeOnly.second) : undefined,
      raw: text
    }
  }
  let date: Level2Date
  try {
    date = Level2Date.fromString(text, edtfDateParser())
  } catch {
    return undefined
  }
  const year = componentNumber(date.year)
  const monthCode = componentNumber(date.month)
  const isSeason = monthCode !== undefined && monthCode >= FIRST_SEASON_CODE && monthCode <= LAST_SEASON_CODE
  if (date.timeshift || (year !== undefined && Math.abs(year) > 9999)) return undefined
  if (monthCode !== undefined && monthCode > 12 && !isSeason) return undefined
  // A season is the whole of a quarter of the year: it has no day, nor a time of day.
  if (isSeason && (date.day || date.hour)) return undefined
  return {
    year,
    month: isSeason ? undefined : monthCode,
    ...(isSeason ? { season: SEASONS[(monthCode - FIRST_SEASON_CODE) % 4] } : {}),
    day: componentNumber(date.day),
    hour: componentNumber(date.hour),
    minute: componentNumber(date.minute),
    second: componentNumber(date.second),
    raw: text
  }
}

/** Reverse of parseEdtfTime, for display — `raw` verbatim when present (preserves whatever
 * qualifiers/masking were typed), otherwise a plain ISO-ish string built from the numeric fields
 * (legacy/hand-authored data with no `raw` at all). A year-less time (see parseEdtfTime) formats
 * as a bare "hh:mm[:ss]", matching what would need to be typed to reproduce it. */
export function formatEdtfTime(time: SightingTime): string {
  if (time.raw !== undefined) return time.raw
  if (time.year === undefined) {
    if (time.hour === undefined) return ""
    let s = `${String(time.hour).padStart(2, "0")}:${String(time.minute ?? 0).padStart(2, "0")}`
    if (time.second !== undefined) s += `:${String(time.second).padStart(2, "0")}`
    return s
  }
  let s = String(time.year).padStart(4, "0")
  if (time.season !== undefined) return `${s}-${FIRST_SEASON_CODE + SEASONS.indexOf(time.season)}`
  if (time.month === undefined) return s
  s += `-${String(time.month).padStart(2, "0")}`
  if (time.day === undefined) return s
  s += `-${String(time.day).padStart(2, "0")}`
  if (time.hour === undefined) return s
  s += `T${String(time.hour).padStart(2, "0")}:${String(time.minute ?? 0).padStart(2, "0")}`
  if (time.second !== undefined) s += `:${String(time.second).padStart(2, "0")}`
  return s
}

/**
 * A location, structurally aligned with @rr0/place's PlaceLocation (lat/lng
 * decimal degrees) but plain — see engine/interop/rr0Data.ts for converting
 * to/from a real Place.
 */
export interface SightingLocation {
  lat: number
  lng: number
  /** The place as it is named, fully qualified — "Valensole, Alpes-de-Haute-Provence, …, France".
   * How the coordinates were arrived at in the first place (see engine/place/PlaceProvider.ts:
   * account says "on the Valensole plateau", never 43.8379 / 5.9840), and what a reader needs
   * to land on the same spot rather than on one of the four other villages of that name. Absent
   * on recordings whose coordinates were typed in directly. */
  name?: string
}

/**
 * The sighting's real-world metadata, structurally aligned with
 * @rr0/data's RR0Event<"sighting"> but held as plain data.
 *
 * Why not the real RR0Event/Level2Date/Place classes here: a recording is
 * JSON, written and read by people, and its schema is generated from these
 * types (scripts/build-sighting-schema.ts): a time is its fields, not an
 * EDTF class, a place its coordinates. @rr0/data itself now bundles for the
 * browser (its "browser" export condition, since 0.3.53); @rr0/place does
 * not yet (its single entry point also exports Node-only services), which
 * still keeps engine/interop/rr0Data.ts, where the real classes are
 * converted to and from, out of the Web Component's import graph.
 */
export interface SightingEvent {
  eventType: "sighting"
  time?: SightingTime
  /** The observation's reported end time — an alternative to `durationSeconds` when the observer gave a clock time rather than a length. */
  endTime?: SightingTime
  /** The observation's reported length, in seconds — an alternative to `endTime`. Takes precedence over `endTime` if both are set. */
  durationSeconds?: number
  /**
   * The length as the observer stated it when they could not state it exactly — an ISO 8601 duration with a doubt
   * (`PT10M~`, about ten minutes) or a range (`PT5M/PT10M`) — see DurationText. Then `durationSeconds` is the one
   * length the simulation is played at, chosen from it: this is what was said, that is what is used.
   */
  durationText?: string
  place?: SightingLocation[]
  /**
   * Where the observer said they were, in their own words: "near Grenoble, rue des Alliés", "on the Valensole plateau". Written in the
   * file as `place.said`, beside the qualified name and the coordinates worked out from it (by a geocoder, a map, an investigator), which
   * never replace it: a search answers with its own name, and the observer's words are the only trace of what was asked. Translatable —
   * see SaidText.
   */
  placeSaid?: SaidText
  /** The account itself, in prose. Translatable — see SaidText. */
  description?: SaidText
  /**
   * A picture standing for the observation where it is only linked to, never played: the card a link to it shows when
   * it is shared (see the Player's share card). An address, absolute or relative to the file, or an RR0 path from the
   * site root. Absent, the card shows the project's logo. `image` is the name RR0's own `case.json` already gives it.
   */
  image?: string
  /**
   * A sentence or two standing for the observation where it is only linked to: what a shared link to it says under its
   * title (see the Player's share card). Translatable — see SaidText. Absent, the card says who saw it, in which
   * case and when, as far as the file and its address tell.
   */
  summary?: SaidText
  /**
   * The second of the recording's own timeline (from its start; the player's counter shows the real time instead, stretched over the stated duration: a recording whose motion lasts 20.5 s over a stated 25 s reads 23 on the counter at 18.86 s here) the project's capture tool photographs for `image`, when the first image
   * is not the one that shows the phenomenon: `summaryTime: 3.2`. Absent, 0: the first image. Read by the tool that makes the
   * pictures (scripts/share-cards), never by the player.
   */
  summaryTime?: number
  /**
    * Technical keywords, stored in ENGLISH and named for the reader by the components' own
    * messages — "landing" is displayed "atterrissage" to a French reader, and a tag no message
    * knows is displayed as it is stored (see SightingTags).
    *
    * Not SaidText, deliberately, unlike everything else an author types here: two recordings that
    * share a tag have to match on it — that is what a tag is for — and translations do not compare
    * equal. rr0.org's own `tag-<slug>` filtering works the same way.
    */
  tags?: string[]
  /**
   * Hours to subtract from `time`/`endTime` to get UTC — i.e. the legal time zone the observer's
   * own clock was on, +1 for France in 1965, -7 for New Mexico in April 1964. Absent means
   * "unknown", and astronomy falls back to approximating it from the longitude (see
   * sightingTimeToDate), which is right often enough but cannot know legal time: France in July
   * 1965 was on UTC+1 while its longitude says UTC+0 (summer time was only reintroduced in 1976),
   * so a dawn sighting there renders an hour of sky too late — the Sun 17 degrees up instead of
   * the 7 the observer actually had. Daylight-saving transitions are the same problem: Socorro's
   * own 1964-04-24 falls two days before that year's US summer-time switch.
   */
  utcOffsetHours?: number
  /**
   * The observer's own legal time zone, as an IANA name ("Europe/Paris", "America/Denver") — the
   * RULE, where `utcOffsetHours` is only the number that rule produced for this sighting's date.
   * Both are stored: the offset is what every consumer reads (no consumer needs a tz database),
   * and the zone is what lets an editor recompute it correctly when the date changes, summer time
   * and its own history included (see engine/time/TimeZones.ts). Absent means the offset was
   * stated directly, which is all a recording ever used to be able to say.
   */
  timeZone?: string
}

/** `time`/`endTime` as a Unix timestamp (ms) — undefined if `year` isn't known (the one field with no sane default). */
export function sightingTimeToMs(time: SightingTime): number | undefined {
  if (time.year === undefined) return undefined
  return Date.UTC(time.year, (time.month ?? 1) - 1, time.day ?? 1, time.hour ?? 0, time.minute ?? 0, time.second ?? 0)
}

/** A `SightingTime`'s day/hour/minute/second offset in ms, ignoring year/month — used only by
 * sightingDurationMs's fallback, for a observer who gave a start/end without a full calendar date
 * (e.g. just "start 0 min, end 10 min"). Not a substitute for sightingTimeToMs's real absolute
 * timestamp elsewhere (astronomy, real clock display): this can't detect a day/month/year
 * rollover, so it's only trusted when at least one side lacks a `year` — see sightingDurationMs. */
function sightingTimeOffsetMs(time: SightingTime): number {
  return (((time.day ?? 0) * 24 + (time.hour ?? 0)) * 60 + (time.minute ?? 0)) * 60000 + (time.second ?? 0) * 1000
}

// `second` is deliberately excluded from both — unlike a missing year/month/day/hour/minute (a
// real ambiguity worth up to that field's own range), a missing second is treated as exactly :00
// on both sides, the same default sightingTimeToMs/sightingTimeOffsetMs already silently apply —
// so "1926-08-12 10:18" vs "1926-08-12 10:20:30" still computes a duration (2m30s) instead of
// being blocked just because only one side happened to type seconds.
const CALENDAR_FIELDS = ["year", "month", "day", "hour", "minute"] as const
const OFFSET_FIELDS = ["day", "hour", "minute"] as const

/** A SightingTime's defined-field "shape" among `fields`, as a comparable key — e.g. {hour,minute}
 * vs {hour,minute,second} produce different keys. Two times can only have an exact duration
 * computed between them when they share the same shape: a field present on one side and absent on
 * the other means that side's true value for it is unknown, which could shift the real duration by
 * up to that field's own range — see sightingDurationMs. */
function timeShape(t: SightingTime, fields: readonly (keyof SightingTime)[]): string {
  return fields.filter(f => t[f] !== undefined).join(",")
}

/**
 * The observation's real-world length in milliseconds, from `durationSeconds` or from
 * `time`/`endTime` — undefined if neither is known. This is the sighting's *reported* duration,
 * independent of `timeline.duration` (how long the recording itself took to author, e.g. a quick
 * mouse drag) — see UfoElement, which uses this to scale playback to match it.
 *
 * `time`/`endTime` don't both need a full calendar date to compute a duration — a observer often
 * only knows "it started around 0 past the hour, ended around 10 past" without a real date at
 * all. Prefers the real absolute-timestamp difference (correctly handles a day/month/year
 * rollover, e.g. 23:58 -> 00:02) when both sides have a `year`; otherwise falls back to a same-day
 * day/hour/minute/second offset (sightingTimeOffsetMs) that needs no `year` on either side.
 *
 * Either way, `time` and `endTime` must share the exact same set of defined fields *down to the
 * minute* (see timeShape/CALENDAR_FIELDS/OFFSET_FIELDS) — e.g. one known to the hour and the
 * other to the minute can't yield a single exact duration, only a range. `second` is deliberately
 * excluded from that check: a missing second is always treated as :00 on both sides (the same
 * default sightingTimeToMs/sightingTimeOffsetMs already apply), so "1926-08-12 10:18" vs
 * "1926-08-12 10:20:30" still computes 2m30s rather than being blocked just because only one side
 * happened to type seconds. A masked EDTF year ("199X", parsed to `year: undefined` by
 * parseEdtfTime) naturally falls to the offset path via the `bothHaveYear` check below, same as a
 * plain missing year.
 */
export function sightingDurationMs(event: SightingEvent): number | undefined {
  if (event.durationSeconds !== undefined) return event.durationSeconds * 1000
  // A duration stated as vaguer than a number says one length to play at all the same: see DurationText.
  const stated = event.durationText === undefined ? undefined : DurationText.parse(event.durationText)
  if (stated) return stated.chosenSeconds * 1000
  if (!event.time || !event.endTime) return undefined
  const bothHaveYear = event.time.year !== undefined && event.endTime.year !== undefined
  const fields = bothHaveYear ? CALENDAR_FIELDS : OFFSET_FIELDS
  const shape = timeShape(event.time, fields)
  if (shape === "" || shape !== timeShape(event.endTime, fields)) return undefined
  return bothHaveYear
    ? sightingTimeToMs(event.endTime)! - sightingTimeToMs(event.time)!
    : sightingTimeOffsetMs(event.endTime) - sightingTimeOffsetMs(event.time)
}

/** Distinguishes "nothing entered" (nothing to explain) from "entered on both sides, but too
 * imprecise/mismatched to compute an exact duration" (the UI needs to tell the observer why and
 * that they must enter a duration manually) — see sightingDurationMs and its own timeShape check. */
export function sightingDurationBlockedReason(event: SightingEvent): "imprecise" | undefined {
  if (event.durationSeconds !== undefined) return undefined
  if (!event.time || !event.endTime) return undefined
  return sightingDurationMs(event) === undefined ? "imprecise" : undefined
}

/**
 * A recorded UFO sighting: the real-world metadata (time/place) plus a
 * Timeline (the recording's own internal millisecond clock), a observer
 * reference, and an id of its own.
 *
 * A recording knows nothing of the case it belongs to. The case names its accounts (its
 * `sighting` events, see CaseFile), and the analyses of them name them too, by this id: a
 * reference points from what interprets to what is interpreted, never back. A account written
 * before anyone filed it, or filed in two places, is the same file either way.
 *
 * `observer` is a lightweight `People` reference (deliberately no PII beyond
 * an id/title/name — no email/phone/address; see
 * cms/src/people/observer/ObserverReplacer.ts for the site's existing
 * anonymization pattern for anything more sensitive). Omit it for anonymous
 * observers.
 *
 * `id`/`observer` are not readonly, unlike `event`/`timeline`/`observerTrack`
 * above — same reasoning as `weather` below: SightingEditorElement's metadata toolbar edits these
 * directly, field-by-field, rather than replacing the whole Sighting.
 */
export class Sighting {
  constructor(
    readonly event: SightingEvent,
    readonly timeline: Timeline,
    readonly observerTrack: ObserverTrack,
    readonly weatherTrack: WeatherTrack,
    /** What the sighting sounded like over time — see SoundTrack. Empty (not silent) for every
     * recording that says nothing about sound, which is most of them: see resolveSoundAt. */
    readonly soundTrack: SoundTrack,
    public observer?: People,
    /** Which account this is, unique across every recording anywhere, so that a case and the
     * interpretations filed in it can name it: the day it happened, then who saw it
     * ("1964-04-24-ZamoraLonnie"), or where when the observer is anonymous ("1964-04-24-Socorro").
     * Absent for a recording nobody has referred to yet. */
    public id?: string,
    /** Legacy fallback only, kept for old recordings made before weatherTrack existed — see
     * resolveWeatherAt, which prefers weatherTrack (interpolated) and only falls back to this
     * static field when the track has no keyframes at all. Not readonly, same "reassigned
     * wholesale, never mutated field-by-field" reasoning WeatherTrack keyframes themselves now
     * carry instead (see SightingEditorElement.applyWeatherAtPlayhead). */
    public weather?: Weather,
    /** Static scenery (buildings/trees/streetlights/vehicles/other observers) — see Decor.ts.
     * Not readonly, same "reassigned wholesale on edit" reasoning as id/observer above:
     * SightingEditorElement's Decor group adds/removes/edits entries by replacing this array. */
    public decor: DecorObject[] = [],
    /** Set when every weatherTrack keyframe came from a real meteorological record looked up from
     * this sighting's own date/time and place, rather than from the observer — see WeatherSource
     * and engine/weather/WeatherInference.ts. Absent is the stronger statement of the two: the
     * conditions are the observer's own, and nothing may overwrite them. */
    public weatherSource?: WeatherSource,
    /** Which INSTRUMENTS entry this observation was made through — an eye, a camera — by id, so a
     * file names a registry entry rather than carrying a copy of its settings that could drift out
     * of date with it. Absent means the naked eye, which is what every recording made before this
     * existed was: a observer who filmed says so, a observer who looked says nothing. See
     * Instrument.ts for why it changes the geometry of every shape. */
    public instrumentId?: string,
    /**
     * How long the shutter stayed open, seconds — one value for the whole observation.
     *
     * NOT keyframed, unlike the aperture and the focus beside it on each pose: a observer
     * photographs a sighting the way they set the camera, and a shutter speed that changed halfway
     * through would be a second photograph rather than a moment of this one. It is also what the
     * picture is MADE of here — the object's streak and the sky's own trails are drawn from it (see
     * UfoElement.exposureTimes and SkyDrift) — so letting it vary along the timeline would have the
     * same recording be two different photographs at two instants.
     *
     * Absent falls back to the instrument's own (an Instamatic's ninetieth), and an eye has none at
     * all.
     */
    public exposureSeconds?: number,
    /** The named moments of the account — see Milestone. Not readonly, same "replaced wholesale on
     * edit" reasoning as decor above. Empty for every recording that names none, which is most of
     * them: a twenty-second close pass has nothing to bookmark. */
    public milestones: Milestone[] = [],
    /** Pictures of the place laid over the reconstruction — see SceneReference. Not readonly, same
     * "reassigned wholesale on edit" reasoning as decor above. Empty for every recording made
     * before pictures could be laid over one. */
    public references: SceneReference[] = [],
    /** Lines, places and outlines an investigator drew over the place and the file imported — see
     * InvestigatorTrace. Not readonly, same "reassigned wholesale on edit" reasoning as decor
     * above. Empty for every recording that carries none. */
    public traces: InvestigatorTrace[] = []
  ) {
    timeline.drawn = (t, shape) => SightingShapes.drawnAt(this, t, shape)
    timeline.seen = (t, sourceId, shape) => SeenShapes.at(this, t, sourceId, shape)
  }

  /**
   * Where the values of this recording came from — what the observer said, what was worked out from
   * it, and what was guessed so the reconstruction could run at all.
   *
   * Held here as one table rather than on each value, because it is a fact about the FILE and not
   * about the model: nothing that draws, computes or plays a sighting consults it, and wrapping
   * every number so that they could would be a change to all of them for a fact none of them use.
   * See Provenance, which takes it off on the way in and puts it back on the way out.
   *
   * Empty for every recording written before it existed, which reads correctly: no entry means
   * "stated", and stated is what those files were.
   */
  provenance: Provenance = Provenance.empty()

  /**
   * What loading this sighting's file had to make up or set aside — see RecordingIssue. Only what
   * the loader itself did; the check against the format runs apart (RecordingCheck), because it
   * needs the format's description, which is not worth shipping to every reader up front.
   */
  loadIssues: RecordingIssue[] = []

  /**
   * Who saw it and how their account reached this file — see Account.
   *
   * A field of its own rather than more of `observer`, which is one person's identity and is
   * structurally aligned with @rr0/data's own PeopleJson (see People). Not readonly, same
   * "reassigned wholesale on edit" reasoning as id and observer above.
   */
  account?: Account

  /**
   * Where the account can be read as it was given — see RecordingSource. A recording restates an
   * account; these let a reader go back to the words it restates, and see whether they have changed.
   */
  sources?: RecordingSource[]

  /**
   * What the observer took it to be, in metres — see InterpretationJson. The observer's own claim
   * about their account, and so part of it; an analyst's lives in the case instead. Not readonly,
   * same "reassigned wholesale" reasoning as account above.
   */
  interpretation?: InterpretationJson
  hasWitnessReading = false

  /**
   * Where what a phenomenon of the account is said to be stands in the witness's sky at `t`, by whoever draws it: the body of the reading
   * on show that explains it, which the witness's eyes then follow where the recording says they followed the phenomenon (see followedAt). Not part of the recording; absent, a followed phenomenon is where the account has it, and
   * the eyes follow that (see followed).
   */
  gazeTarget?: (phenomenon: string, t: number) => { azimuthDeg: number, altitudeDeg: number } | undefined

  /** The variants of the account that were kept — see InterpretationJson.variant. */
  variants: InterpretationJson[] = []

  /**
   * What happened in the sky while it runs, as facts — a laser shot, a launch, a re-entry: see SkyEventsJson. Not part of the interpretation,
   * which reads the account; not decor, which outlasts the observation.
   */
  skyEvents?: SkyEventsJson

  /**
   * Whether the sky holds, beside what the recording states, what the sources know of that date and place: the meteors of the
   * showers and the sporadic background, the fireballs a camera network recorded, the re-entries on record, the satellites tracked, the
   * aircraft a record of air traffic gives. Absent is true. False is a sky entered by hand: only what the recording states is in it (its
   * skyEvents, and the aircraft of its decor). Never exclusive: what the recording states is in the sky either way, beside the sources'.
   */
  skySources?: boolean

  /**
   * The surveys whose objects are not drawn while a given mesh of the place is drawn, by the id of the mesh's source
   * ("google-photorealistic") and the ids of the surveys (DecorObject.origin: "osm-buildings", "ms-buildings"): what that mesh
   * already shows, photographed, would otherwise stand twice, the survey's boxes in the photograph's houses. The author's to say,
   * since it depends on both: a survey of today's trees under a photograph of the same trees is a double, a recording's buildings
   * of 1965 under it are not. Absent hides none. Objects placed by hand (no origin) are never hidden by it.
   */
  placeMeshHides?: Record<string, string[]>

  /** The maps and the pictures the witness's map is drawn on, beside those known here (see ObserverMaps). Absent is none. */
  maps?: ObserverMaps

  /**
   * The data its scene would otherwise ask third parties for as it plays (the relief, the photograph of the ground, the roads…), kept in
   * annexes beside the recording's file — see Snapshots. Absent is every group asked for live, as every recording made before this did.
   */
  snapshots?: Snapshots
  /** Removed survey objects and adopted roads. Kept outside the snapshot for matching and restoration. */
  decorRemovals?: DecorObject[]

  /** The modules it needs to be drawn as it was made (a catalogue its models come from), by the address of each one's manifest: see
   * SightingRecordingJson.modules. */
  modules?: string[]

  /**
   * How much the observer's body moves the view when they are not walking — see Stance. 1 is a
   * person standing or sitting, 0 an instrument on a tripod or anything else that does not move at
   * all, and a value between or above scales that sway. Absent means 1, except for an observer the
   * account says was paralysed, who does not move (tag "paralysis"), and for an exposure longer than
   * a hand can hold (see Stance.HAND_HELD_S), made on a tripod. Not readonly, same reasoning as
   * account above.
   */
  sway?: number

  /**
   * How bright the night sky is at this place, towns and all: the zenith of a moonless night, in
   * magnitudes per square arcsecond — what a Sky Quality Meter pointed up reads, and the "SQM" figure
   * the World Atlas of the artificial night sky brightness gives for a place (Falchi et al. 2016).
   * 22.0 is a natural sky; a suburb is about 19, a city centre 17.
   *
   * THE WHOLE SKY and not the towns' share alone, because that is the figure both sources give; the
   * towns' share is what is left once the natural 22.0 is taken out (see
   * NightSkyBrightness.artificialZenithNanolamberts). It brightens the sky, more toward the horizon,
   * hides the Milky Way and takes stars off the faintest an eye could see.
   *
   * Absent means a natural sky, which is what every recording made before this existed gets: the
   * sky they were drawn with is the one they keep. Its provenance says where the figure came from —
   * "derived" from the atlas for the place, or "stated" when the observer measured it. Not readonly,
   * same reasoning as account above.
   */
  lightPollution?: number

  /**
   * The night sky's figure where the observer was at each instant, when they went from a town's glow to the dark of the fields or back:
   * read from the atlas along their way (see LightPollutionTrack), from the instant of each sample to the next. Absent, `lightPollution`
   * holds for the whole scene. Not readonly, same reasoning as account above.
   */
  lightPollutionTrack?: LightPollutionSample[]

  /**
   * The night sky's figure round the place, read from the atlas along directions and distances (see LightPollutionAround): which way the
   * towns lie, which brightens the low sky and the base of the clouds towards them. Absent, the towns' glow is the same all round. Not drawn
   * for an observer whose figure changes along their way (lightPollutionTrack), whom it would follow wrongly. Not readonly, same reasoning
   * as account above.
   */
  lightPollutionAround?: LightPollutionAroundJson

  /**
   * What was around the observer that makes a noise: cars, trucks and people within some distance, roads at theirs (see Around). An aircraft is
   * heard against it as against the weather (see AmbientNoise). Absent says nothing, and the place is a quiet one. Not readonly, same reasoning
   * as account above.
   */
  around?: Around

  /** What the recording says of the fields round the observer (see Crops). Absent, their state is supposed from the date. Not readonly, same reasoning as account above. */
  crops?: Crops

  /**
   * Whether the map of where the observer stood starts open when this recording is played or edited. Absent says nothing, and the player
   * decides: open for an observer who went somewhere (see ObserverPath.travels), closed for one who stayed put. A page embedding the
   * player has the last word (the `show-observer-map` attribute).
   *
   * The author's own choice, written by the editor when the map is opened or closed there: having it open while writing a place is what
   * a reader of the recording is then shown, and the other way round.
   */
  observerMap?: boolean

  /**
   * The speed of the film or sensor the picture was taken on, ISO — what a photographer loaded, as
   * the shutter is what they set (see exposureSeconds). Absent means the device's own (see
   * Instrument.medium); meaningless for an eye. Not readonly, same reasoning as account above.
   */
  iso?: number
  /**
   * The film the picture was taken on, when it is known (see FilmStocks): what gives the device its speed, unless `iso` says otherwise, and its
   * answer to light. Not readonly, same reasoning as account above.
   */
  film?: string
  /**
   * How the device read the light it exposed the picture by, when it set its own exposure (see MeteringMode): absent means the device's
   * own (Instrument.medium.metering). Meaningless for an eye, and for a device whose exposure was set by hand: a stated `iso` on a phone
   * is its manual mode, which meters nothing.
   */
  metering?: MeteringMode
  /**
   * How a thermal device's display was set (see ThermalDisplay): its gain, its level and span when set by hand, its polarity. Absent means
   * the device's own (Instrument.medium.thermal). Meaningless for anything but a thermal device.
   */
  thermalDisplay?: ThermalDisplay
  /**
   * What the picture was taken through besides the lens (a filter, a window, a windscreen) and what was on that glass (drops, condensation,
   * dirt): what lays more ghosts and halos over every light of it — see LensStateJson. Nothing when absent, but the drops the rain or snow of
   * the recording leaves on an unsheltered glass. Meaningless for an eye.
   */
  lens?: LensStateJson

  /** What the picture shows of the light it was taken in — see SightingLighting. */
  lighting?: SightingLighting

  /**
   * What the actors of the recording did, stated as events with their parameters instead of the values they imply: see RecordingEventJson.
   * Their values are worked out when the recording is read (RecordingEvents.expand); not readonly, same reasoning as account above.
   */
  events?: RecordingEventJson[]

  /** What the events were worked out into, to tell at writing whether those values are still theirs: see RecordingEvents. */
  eventsExpansion?: EventsExpansion

  /**
   * How often a keyframe is taken, ms: by the editor's recorder as a shape is moved by hand, and where the events are worked out into values
   * (the account's shapes, the look that follows them, a body that rises), all at that same pace, so that what is drawn and the look it is
   * drawn for never fall apart. Absent, each of those keeps its own (see RecordingEvents). Not readonly, same reasoning as account above.
   */
  sampleMs?: number

  /**
   * How many people THIS observer's account puts at the scene, themselves included — counted off the
   * decor, never stored.
   *
   * What a account-level evaluation reads: Poher's heaviest credibility rubric is the number of
   * observers, and this is the number this account claims. It is the observer's own belief and may
   * be wrong, which is exactly why it belongs to their recording and not to some census.
   *
   * Deliberately NOT the same number as the case's. A case gathers one recording per observer who
   * gave an account (see CaseFile), and four people in a car who produced one written account
   * between them are four here and one there. Both are true of different things, and evaluating a
   * case is a separate exercise from evaluating a account.
   *
   * Derived rather than stored for the reason every derived thing here is: two statements of one
   * fact are free to disagree, and of these the placement is the better one, since it says where
   * each of them stood rather than only how many there were.
   */
  get observerCount(): number {
    return 1 + this.decor.filter(object => object.kind === "observer").length
  }


  /** The shutter this observation was made with, resolved — the recording's own, else the device's,
   * else none at all (an eye has no shutter). */
  get exposure(): number | undefined {
    return this.exposureSeconds ?? this.instrument.exposureSeconds
  }

  /** The instrument this observation was made through, resolved — never undefined: an unknown or
   * absent id falls back to the naked eye (see Instruments.byId). */
  get instrument(): Instrument {
    return this.viewed(Instruments.byId(this.instrumentId))
  }

  /**
   * How the reader looks at this account's picture, when they said under what angle they see their screen (see Viewing): an eye is then
   * drawn as a window onto the sky, through the projection and at the field it gives, wherever the instrument or the pose is asked for.
   * Never written in a file: it is the reader's, not the account's. Set by the player only, never by an editor, whose drawing is stored.
   */
  viewing?: Viewing

  /**
   * How much a reader inspecting the scene has magnified the picture (see Magnification): 1 as the account draws it. Never written in a
   * file, set by the player's inspection only, and undone before anything is (see UfoElement.sightingData).
   */
  magnification = 1

  /** The instruments as the viewing draws them, one per instrument and viewing: asked for at every frame. */
  private readonly viewedInstruments = new Map<string, { viewing: Viewing, instrument: Instrument }>()

  /** An instrument as the reader's viewing draws it (see viewing): an eye through the viewing's projection, a device as it is. */
  private viewed(instrument: Instrument): Instrument {
    const viewing = this.viewing
    if (!viewing || !Viewing.appliesTo(instrument)) return instrument
    const cached = this.viewedInstruments.get(instrument.id)
    if (cached?.viewing === viewing) return cached.instrument
    // Without its visual field: that of an eye bounds an evenly drawn picture (see UfoElement.displayFrameSizePx), a window has the reader's.
    const { fieldDeg: _field, ...rest } = instrument
    const drawn: Instrument = { ...rest, projection: viewing.projection }
    this.viewedInstruments.set(instrument.id, { viewing, instrument: drawn })
    return drawn
  }

  /**
   * The instrument looked through at `t`: the one the pose then names (see ObserverPose.instrument), else the recording's own. A witness
   * who saw the first pass with his eyes and photographed the next two is one observation through two instruments.
   */
  instrumentAt(t: number): Instrument {
    const id = this.instrumentIdAt(t)
    return id === undefined || id === this.instrumentId ? this.instrument : this.viewed(Instruments.byId(id))
  }

  /**
   * Whether at `t` the observation is made through the recording's own instrument, the one its shutter, film, speed, metering and glass
   * are those of (see exposureSeconds, iso, film, metering, lens). Through another, those are that instrument's own.
   */
  ownInstrumentAt(t: number): boolean {
    const id = this.instrumentIdAt(t)
    return id === undefined || id === this.instrumentId
  }

  /** The shutter at `t` (see exposure): the recording's through its own instrument, else the one looked through then has of its own. */
  exposureAt(t: number): number | undefined {
    return this.ownInstrumentAt(t) ? this.exposure : this.instrumentAt(t).exposureSeconds
  }

  /** The film or sensor speed at `t` (see iso): the recording's through its own instrument only. */
  isoAt(t: number): number | undefined {
    return this.ownInstrumentAt(t) ? this.iso : undefined
  }

  /** The film at `t` (see film): the recording's through its own instrument only. */
  filmAt(t: number): string | undefined {
    return this.ownInstrumentAt(t) ? this.film : undefined
  }

  /** The metering at `t` (see metering): the recording's through its own instrument only. */
  meteringAt(t: number): MeteringMode | undefined {
    return this.ownInstrumentAt(t) ? this.metering : undefined
  }

  /**
   * The finest detail kept of the sky at `t`, degrees: that of the instrument then looked through, at the field then framed (see
   * Instruments.resolutionDeg). Undefined through an eye.
   */
  resolutionDegAt(t: number): number | undefined {
    const pose = resolveObserverPoseAt(this, t)
    return Instruments.resolutionDeg(this.instrumentAt(t), pose?.fovDeg ?? Instruments.fieldOfViewDeg(this.instrumentAt(t)))
  }

  /** The thermal display's settings at `t` (see thermalDisplay): the recording's through its own instrument only. */
  thermalDisplayAt(t: number): ThermalDisplay | undefined {
    return this.ownInstrumentAt(t) ? this.thermalDisplay : undefined
  }

  /** The glass in front at `t` (see lens): the recording's through its own instrument only. */
  lensAt(t: number): LensStateJson | undefined {
    return this.ownInstrumentAt(t) ? this.lens : undefined
  }

  /** The id a pose names at `t`, held from the keyframe at or before it (the first one's before the track starts): what the interpolated
   * pose would say, without working out the rest of it. */
  private instrumentIdAt(t: number): string | undefined {
    const track = this.observerTrack
    return (track.getLatestPoseAt(t) ?? track.allKeyframes[0]?.pose)?.instrument
  }

  /** Whether any pose names an instrument other than the recording's own: the frame, the shutter and the optics then follow the timeline. */
  get changesInstrument(): boolean {
    return this.observerTrack.allKeyframes.some(keyframe => keyframe.pose.instrument !== undefined && keyframe.pose.instrument !== this.instrumentId)
  }

  static create(time?: SightingTime, place?: SightingLocation[], observer?: People): Sighting {
    return new Sighting(
      { eventType: "sighting", time, place },
      new Timeline(),
      new ObserverTrack(),
      new WeatherTrack(),
      new SoundTrack(),
      observer
    )
  }
}

/** Fallback pose used when a sighting has no observerTrack entry at t — the legacy static
 * place[0] (lat/lng only), with no known heading (renderers must treat this as azimuth-agnostic,
 * not "facing north"). Mirrors DEFAULT_ALTITUDE_DEG's role as SceneElement's existing fallback. */
const DEFAULT_ELEVATION_M = 0
const DEFAULT_PITCH_DEG = 0

/** Resolves the observer's pose at t: prefers observerTrack (interpolated), falls back to the
 * legacy static place[0] when the track has no keyframes. undefined only when neither exists. */
export function resolveObserverPoseAt(sighting: Sighting, t: number): ObserverPose | undefined {
  const pose = resolveRecordedPoseAt(sighting, t)
  return pose && sighting.observerTrack.getInterpolatedPoseAt(t) ? followed(sighting, t, pose) : pose
}

/**
 * The observer's pose at t as the recording has it, the look its keyframes give, before it is carried onto what a reading says the
 * witness followed (see followedAt): the frame the account's shapes are drawn in, which a shape's box and its direction are turned into
 * each other with (see SightingShapes). Read through the followed look instead, a phenomenon drawn on the screen would be wherever the
 * reading's body is, and written back so.
 */
export function resolveRecordedPoseAt(sighting: Sighting, t: number): ObserverPose | undefined {
  const viewed = unmagnifiedPoseAt(sighting, t)
  // A reader inspecting the scene looks closer still, or wider (see Sighting.magnification), through the same projection.
  const factor = sighting.magnification
  return viewed && factor !== 1 ? { ...viewed, fovDeg: Magnification.fieldDeg(viewed.fovDeg, factor, sighting.instrumentAt(t).projection) } : viewed
}

/** The pose at t as resolveRecordedPoseAt gives it to a reader who has not magnified the picture (see Sighting.magnification). */
export function unmagnifiedPoseAt(sighting: Sighting, t: number): ObserverPose | undefined {
  const pose = statedPoseAt(sighting, t)
  // A reader looking through a window (see Sighting.viewing) sees the field their screen gives, whatever the one the account was drawn at.
  const viewing = sighting.viewing
  return pose && viewing && Viewing.appliesTo(sighting.instrumentAt(t)) ? { ...pose, fovDeg: viewing.fovDeg } : pose
}

/**
 * The pose at t as the recording's keyframes state it, whatever way the reader looks at it (see Sighting.viewing): what is SAID of the
 * account, its field among the rest, where resolveRecordedPoseAt is what it is drawn through.
 */
export function statedPoseAt(sighting: Sighting, t: number): ObserverPose | undefined {
  const trackPose = sighting.observerTrack.getInterpolatedPoseAt(t)
  if (trackPose) return trackPose
  const location = sighting.event.place?.[0]
  if (!location) return undefined
  return {
    lat: location.lat,
    lng: location.lng,
    elevationM: DEFAULT_ELEVATION_M,
    headingDeg: undefined,
    pitchDeg: DEFAULT_PITCH_DEG,
    // The instrument's own field, not a constant: a sighting photographed through a 50 mm lens took
    // in 27 degrees and one simply looked at took in sixty, and neither is a preference. A
    // recording that states its own field per keyframe overrides this, which is the branch above.
    fovDeg: Instruments.fieldOfViewDeg(sighting.instrument)
  }
}

/** Set while a followed phenomenon's place is asked for: placing it needs where the eye is, which is this same pose, its look aside. */
let followingGaze = false

/** How long the eyes take to come onto a followed phenomenon, and to leave it (see followedAt), ms. */
const FOLLOW_EASE_MS = 400

/**
 * The phenomenon of the account the witness follows with their eyes at `t`, by the recording's `follow` event of the observer (see
 * FollowParams): the phenomenon its target is (a shape of the account), or explains (a body of the account's own interpretation). With how
 * much the eyes follow it rather than the keyframes alone, rising from 0 to 1 over the event's first FOLLOW_EASE_MS and back over its last:
 * a look turning to a thing and away rather than snapping.
 */
export function followedAt(sighting: Sighting, t: number): { phenomenon: string, share: number, event: RecordingEventJson } | undefined {
  const event = (sighting.events ?? []).find(each => each.eventType === "follow" && RecordingActors.isObserver(sighting, each)
    && each.t <= t && t <= (each.until ?? Infinity))
  if (!event) return undefined
  const stated = (event.params as { target?: unknown } | undefined)?.target
  const target = typeof stated === "object" && stated !== null && "value" in stated ? (stated as { value: unknown }).value : stated
  if (typeof target !== "string") return undefined
  const phenomenon = sighting.interpretation?.bodies.find(body => body.id === target)?.explains?.[0] ?? target
  const until = event.until ?? Infinity
  const ease = Math.min(FOLLOW_EASE_MS, (until - event.t) / 2)
  const edge = ease <= 0 ? 1 : Math.min(1, (t - event.t) / ease, (until - t) / ease)
  return { phenomenon, share: edge * edge * (3 - 2 * edge), event }
}

/** How often the framing of a followed phenomenon is measured over the event (see framingOf), ms. */
const FRAMING_STEP_MS = 100

/** The framing of each follow event, by event: worked out once (see framingOf). */
const framings = new WeakMap<RecordingEventJson, { headingDeg: number, pitchDeg: number } | undefined>()

/**
 * How the witness framed what they followed, over the whole event: how far their look was, on average, from where the account has the
 * phenomenon. An average and not the gap at each instant: eyes that follow a sphere climbing in a spiral lag behind it and overshoot it,
 * and that gap, carried onto a balloon that climbs straight, swung the look round it by ±5° for nothing.
 */
function framingOf(sighting: Sighting, event: RecordingEventJson, phenomenon: string): { headingDeg: number, pitchDeg: number } | undefined {
  if (framings.has(event)) return framings.get(event)
  let east = 0, north = 0, pitch = 0, count = 0
  const until = event.until ?? sighting.observerTrack.duration
  for (let t = event.t; t <= until; t += FRAMING_STEP_MS) {
    const pose = sighting.observerTrack.getInterpolatedPoseAt(t)
    const aim = sighting.timeline.getInterpolatedShapeAt(t, phenomenon)?.aim
    if (pose?.headingDeg === undefined || !aim) continue
    const gap = (pose.headingDeg - aim.azimuthDeg) * Math.PI / 180
    east += Math.sin(gap)
    north += Math.cos(gap)
    pitch += (pose.pitchDeg ?? 0) - aim.altitudeDeg
    count++
  }
  const framing = count === 0 ? undefined : { headingDeg: Math.atan2(east, north) * 180 / Math.PI, pitchDeg: pitch / count }
  framings.set(event, framing)
  return framing
}

/** The framing of each follow event of an account followed by its own directions, by event (see ownFramingOf). */
const ownFramings = new WeakMap<RecordingEventJson, { headingDeg: number, pitchDeg: number } | undefined>()

/**
 * How the witness framed what they followed, where nothing else is said to stand for it and their look is said only once over the event
 * (where it begins, or at its single keyframe): a witness who said where they first saw it and that they followed it keeps it where they
 * first had it. Undefined where the look is said along the way (Saint-Lô, Valensole): those keyframes are the look, which is not replaced.
 */
function ownFramingOf(sighting: Sighting, event: RecordingEventJson, phenomenon: string): { headingDeg: number, pitchDeg: number } | undefined {
  if (ownFramings.has(event)) return ownFramings.get(event)
  const until = event.until ?? sighting.observerTrack.duration
  const said = sighting.observerTrack.allKeyframes.map(keyframe => keyframe.t).filter(t => t >= event.t && t <= until)
  // Where the look is said along the way, it is said: the keyframes are it, and nothing is followed in their place.
  if (said.length > 1) {
    ownFramings.set(event, undefined)
    return undefined
  }
  let east = 0, north = 0, pitch = 0, count = 0
  for (const t of said.length > 0 ? said : [event.t]) {
    const pose = sighting.observerTrack.getInterpolatedPoseAt(t)
    const aim = sighting.timeline.getInterpolatedShapeAt(t, phenomenon)?.aim
    if (pose?.headingDeg === undefined || !aim) continue
    const gap = (pose.headingDeg - aim.azimuthDeg) * Math.PI / 180
    east += Math.sin(gap)
    north += Math.cos(gap)
    pitch += (pose.pitchDeg ?? 0) - aim.altitudeDeg
    count++
  }
  const framing = count === 0 ? undefined : { headingDeg: Math.atan2(east, north) * 180 / Math.PI, pitchDeg: pitch / count }
  ownFramings.set(event, framing)
  return framing
}

/**
 * The pose with the witness's look carried onto what the reading on show says they were following (see followedAt, Sighting.gazeTarget), or,
 * with no reading on show, onto where the account has it, framed as the witness said they framed it (see ownFramingOf):
 * turned by how far that stands from where the account has the phenomenon, so that the framing the keyframes gave is kept. A witness who
 * followed a sphere climbing in a spiral does not go on turning their head round a balloon that climbs straight up (Cussac, Stéphane
 * Baron's reading). The keyframes' own pose where nothing is followed, where the account has no direction for the phenomenon then, or
 * where nothing is said to stand for it.
 */
function followed(sighting: Sighting, t: number, pose: ObserverPose): ObserverPose {
  if (followingGaze || pose.headingDeg === undefined) return pose
  const follow = followedAt(sighting, t)
  if (!follow) return pose
  // Both read with the look the keyframes give: a shape drawn on the screen has its direction worked out from the pose, and with the
  // followed one it would be wherever the target is.
  let framing: { headingDeg: number, pitchDeg: number } | undefined
  let target: { azimuthDeg: number, altitudeDeg: number } | undefined
  followingGaze = true
  try {
    if (sighting.gazeTarget) {
      framing = framingOf(sighting, follow.event, follow.phenomenon)
      target = framing ? sighting.gazeTarget(follow.phenomenon, t) : undefined
    } else {
      // Nothing else on show: the eyes follow the phenomenon where the account has it.
      framing = ownFramingOf(sighting, follow.event, follow.phenomenon)
      target = framing ? sighting.timeline.getInterpolatedShapeAt(t, follow.phenomenon)?.aim : undefined
    }
  } finally {
    followingGaze = false
  }
  if (!framing || !target) return pose
  // The target, framed as the witness framed the phenomenon, blended with the keyframes' look where the eyes come onto it or leave it.
  const heading = target.azimuthDeg + framing.headingDeg
  const turn = ((((heading - pose.headingDeg) % 360) + 540) % 360) - 180
  return {
    ...pose,
    headingDeg: (((pose.headingDeg + follow.share * turn) % 360) + 360) % 360,
    pitchDeg: Math.max(-90, Math.min(90, (pose.pitchDeg ?? 0) + follow.share * (target.altitudeDeg + framing.pitchDeg - (pose.pitchDeg ?? 0))))
  }
}

/** Resolves weather at t: prefers weatherTrack (interpolated), falls back to the legacy static
 * `weather` field (old recordings made before weatherTrack existed) when the track has no
 * keyframes, then DEFAULT_WEATHER — unlike resolveObserverPoseAt, never undefined, since Weather
 * (unlike ObserverPose) has a real default for every field, not just some. */
export function resolveWeatherAt(sighting: Sighting, t: number): Weather {
  return sighting.weatherTrack.getInterpolatedWeatherAt(t) ?? sighting.weather ?? DEFAULT_WEATHER
}

/** Resolves the weather as it actually was at t — the stated one, with rain that takes the time
 * real rain takes to start and stop (see WeatherTrack.getActualWeatherAt). What a scene draws; an
 * editor writing keyframes reads resolveWeatherAt instead. */
export function resolveActualWeatherAt(sighting: Sighting, t: number): SurfaceWeather {
  const actual = sighting.weatherTrack.getActualWeatherAt(t)
  if (actual) return actual
  const weather = sighting.weather ?? DEFAULT_WEATHER
  const kind = weather.precipitationType
  if (t <= 0 || !(kind === "snow" || kind === "hail" || weather.snowMelt || weather.hailMelt || weather.puddleEvaporation)) return weather
  const ground = { snowWater: 0, hailWater: 0, snow: weather.snowCover ?? 0, hail: weather.hailCover ?? 0, water: weather.puddles ?? 0 }
  const intensity = weather.precipitationIntensity * (weather.precipitationAmount ?? 1)
  advanceGround(ground, weather, kind, t / 1000, intensity, intensity)
  const result: SurfaceWeather = { ...weather }
  if (ground.snow || weather.snowCover !== undefined) result.snowCover = ground.snow
  if (ground.hail || weather.hailCover !== undefined) result.hailCover = ground.hail
  if (ground.water || weather.puddles !== undefined) {
    result.snowWater = ground.snowWater
    result.hailWater = ground.hailWater
    result.puddles = Math.min(1, ground.water + (weather.puddles === undefined ? puddleCoverage(weather) : 0))
  }
  return result
}

/** Resolves the sound at t (interpolated, see SoundTrack), falling back to DEFAULT_SOUND —
 * silence — for a recording whose track is empty, which is every recording made before the track
 * existed and every one whose observer was never asked. Silence is the only safe fallback: unlike
 * weather, whose DEFAULT_WEATHER stands for "unremarkable conditions", inventing a noise nobody
 * reported would be putting words in a observer's mouth. Playing nothing says nothing. */
export function resolveSoundAt(sighting: Sighting, t: number): SightingSound {
  return sighting.soundTrack.getInterpolatedSoundAt(t) ?? DEFAULT_SOUND
}
