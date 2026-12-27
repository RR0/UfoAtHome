import { ObserverMapsStated, type ObserverMaps } from "../model/ObserverMaps.js"
import type { MeteringMode } from "../instrument/Instrument.js"
import { DecorRoads } from "../model/DecorRoads.js"
import { AroundRoads } from "./AroundRoads.js"
import type { ThermalDisplay } from "../instrument/Thermal.js"
import { Arounds, type Around } from "../model/Around.js"
import { CropStages, type Crops } from "../model/Crops.js"
import type { RecordingSource } from "../model/RecordingSource.js"
import type { LensStateJson } from "../instrument/LensGhost.js"
import type { RecordingIssue } from "./RecordingIssue.js"
import { Sighting } from "../model/Sighting.js"
import { formatEdtfTime, parseEdtfTime, type SightingLocation, type SightingTime } from "../model/Sighting.js"
import type { PlaceJson } from "@rr0/place"
import type { UncertainConditionsJson } from "../scenario/UncertainConditions.js"
import { Timeline } from "../model/Timeline.js"
import type { TimelineJson } from "../model/Timeline.js"
import { ObserverTrack } from "../model/ObserverTrack.js"
import type { ObserverTrackJson } from "../model/ObserverTrack.js"
import { WeatherTrack } from "../model/WeatherTrack.js"
import type { WeatherTrackJson } from "../model/WeatherTrack.js"
import { SoundTrack } from "../model/SoundTrack.js"
import type { SoundTrackJson } from "../model/SoundTrack.js"
import type { Weather, WeatherSource } from "../model/Weather.js"
import type { People } from "../model/People.js"
import type { Account } from "../model/Account.js"
import type { DecorObject } from "../model/Decor.js"
import type { StatedRoad } from "../model/Road.js"
import type { InvestigatorTrace } from "../model/Trace.js"
import type { Milestone } from "../model/Milestone.js"
import type { SceneReference } from "../model/Reference.js"
import type { SaidText } from "../model/SaidText.js"
import type { InterpretationJson } from "../interpretation/Interpretation.js"
import { SkyEvents, type SkyEventsJson } from "../model/SkyEvents.js"
import { BodyModels } from "../interpretation/BodyModels.js"
import type { Snapshots } from "../model/Snapshots.js"
import { sortedMilestones } from "../model/Milestone.js"
import { SightingShapes } from "./SightingShapes.js"
import { SightingPositions } from "./SightingPositions.js"
import { Provenance } from "./Provenance.js"
import { FormatVersion } from "./FormatVersion.js"
import type { RecordingEventJson } from "../events/RecordingEvent.js"
import { RecordingEvents } from "../events/RecordingEvents.js"
import { OpenMeteoWeatherProvider } from "../../modules/providers/weather/OpenMeteoWeatherProvider.js"
import { PlaceMeshHides } from "../model/PlaceMeshHides.js"
import type { LightPollutionSample } from "../atmosphere/LightPollutionTrack.js"
import type { LightPollutionAroundJson } from "../atmosphere/LightPollutionAround.js"

/**
 * Standalone "one JSON file per case" format (e.g. a future sighting.json
 * sitting next to the existing case.json/people.json), not merged into
 * case.json's own schema.
 *
 * Every field below may ALSO be written, in the file, as `{value, basis?, rationale?}` — see
 * Provenance and StatedValue. That is deliberately not in the types here: the wrapper exists only
 * on disk, is taken off before this interface is ever read (Provenance.strip) and put back on
 * writing (Provenance.restore), and typing it would put a union on every field of a format whose
 * consumers all read plain values. What the types say is what a reader gets.
 */
export interface SightingRecordingJson {
  /** The schema this file was written against, for an editor to check it with: https://ufoathome.org/schema/5/sighting.schema.json. Not read. */
  $schema?: string
  /** The version of the format this file is written in (see FormatVersion): 5, the one version this engine reads. A file of any other
   * is refused rather than misread; an older one is brought forward outside the player, by scripts/migrate-recordings.ts. */
  version: 5
  /** Which account this is, unique across every recording anywhere: the day it happened, then
   * who saw it ("1964-04-24-ZamoraLonnie"), or where for an anonymous observer. What a case and its
   * interpretations name it by — see Sighting.id. */
  id?: string
  /** When it happened, as EDTF in the legal time of `utcOffsetHours` ("2015-05-31T00:50:34", "1965-07-01~"), as RR0's events write it. */
  time?: string
  /** When it ended, as EDTF: see SightingEvent.endTime. */
  endTime?: string
  /** See SightingEvent.durationSeconds. */
  durationSeconds?: number
  /** See SightingEvent.durationText. */
  durationText?: string
  /** See SightingEvent.utcOffsetHours — the legal time zone `time`/`endTime` are expressed in. */
  utcOffsetHours?: number
  /** See SightingEvent.timeZone — the IANA rule `utcOffsetHours` was derived from, when it was. */
  timeZone?: string
  /** Where it happened: its name and its coordinates (@rr0/place's PlaceJson), as RR0's events write it, and what the observer said of it. */
  place?: RecordingPlaceJson
  /** See Sighting.observer. */
  observer?: People
  /** Who saw it and how their account travelled — see Account, and Sighting.account. */
  account?: Account
  /** How much the observer's body sways the view at rest: 1 a person, 0 a tripod — see
   * Sighting.sway. Absent means 1 (0 for a paralysed observer). */
  sway?: number
  /** See SightingEvent.description — a plain string, or one per language. */
  description?: SaidText
  /** See SightingEvent.image — the picture a shared link to this recording shows. */
  image?: string
  /** See SightingEvent.summary — what a shared link to this recording says of it. */
  summary?: SaidText
  /** See SightingEvent.summaryTime — the second the picture of this recording's card is taken at. */
  summaryTime?: number
  /** See SightingEvent.tags. */
  tags?: string[]
  timeline: TimelineJson
  /** The observer's position/elevation/orientation over time — absent for older recordings, which
   * fall back to the legacy static place[0] (see Sighting.ts's resolveObserverPoseAt). */
  observerTrack?: ObserverTrackJson
  /**
   * What the actors of the recording did, as events with their parameters (see RecordingEventJson): the observer's poses, and the track of
   * the vehicle they are in, are worked out from them when they are not written (see RecordingEvents).
   */
  events?: RecordingEventJson[]
  /** Weather over time — absent for older recordings, which fall back to the legacy static
   * `weather` field below (see Sighting.ts's resolveWeatherAt). */
  weatherTrack?: WeatherTrackJson
  /** Legacy static weather condition, kept only as weatherTrack's own fallback for recordings
   * made before it existed — absent means "unknown/not recorded", not "clear skies" (renderers
   * default to DEFAULT_WEATHER, see Weather.ts). New recordings write weatherTrack instead. */
  weather?: Weather
  /** What the sighting sounded like over time — see SoundTrack. Absent means the recording says
   * nothing about sound at all, which replays as silence; a track holding a kind "none" keyframe
   * is the stronger, deliberate statement that the observer heard nothing (see Sound.ts). */
  soundTrack?: SoundTrackJson
  /** See Sighting.decor. Absent/omitted means no decor — older recordings default to []. */
  decor?: DecorObject[]
  /** Local exclusions, independent of the survey annex. */
  decorRemovals?: DecorObject[]
  /** The roads the account's own plan draws, in their older form: read into the decor as objects of the kind "road" (see DecorRoads), which
   * is where they are written now. Never written. */
  roads?: StatedRoad[]
  /** What an investigator drew over the place, imported from their file — see Sighting.traces and
   * Trace.ts. Absent means none. */
  traces?: InvestigatorTrace[]
  /** Which meteorological record `weatherTrack` was looked up from, when it wasn't the observer who
   * stated the conditions — see Sighting.weatherSource. Absent means they ARE the observer's (or
   * predate this field), and a reader must not treat them as measurements. */
  weatherSource?: WeatherSource
  /** Which INSTRUMENTS entry this was observed through — see Sighting.instrumentId. Absent means
   * the naked eye, and every recording made before this field existed is one. */
  instrument?: string
  /** How long the shutter stayed open, seconds — one value for the whole observation, see
   * Sighting.exposureSeconds. Absent means the device's own. Recordings written while this lived on
   * each pose are read back through the first pose that stated one (see fromSightingJson). */
  exposureSeconds?: number
  /** The speed of the film or sensor this picture was taken on — see Sighting.iso. Absent means the
   * device's own (Instrument.medium). */
  iso?: number
  /** The film it was taken on — see Sighting.film. Absent means nobody says. */
  film?: string
  /** How the device metered the light it exposed by — see Sighting.metering. Absent means the device's own. */
  metering?: MeteringMode
  /** How a thermal device's display was set — see Sighting.thermalDisplay. Absent means the device's own. */
  thermalDisplay?: ThermalDisplay
  /** How often a keyframe is taken, ms — see Sighting.sampleMs. Absent means each way of taking them keeps its own. */
  sampleMs?: number
  /** See Sighting.lens. */
  lens?: LensStateJson
  /** What the picture shows of the light it was taken in — see SightingLighting. Absent: nothing is said of it. */
  lighting?: SightingLighting
  /** How bright the night sky is at the place, towns and all: the zenith of a moonless night in
   * magnitudes per square arcsecond, a Sky Quality Meter's reading or the World Atlas's "SQM" figure
   * (Falchi et al. 2016) — see Sighting.lightPollution. 22.0 is a natural sky. Absent means a natural sky. */
  lightPollution?: number
  /** The night sky's figure where the observer was, from each sample's instant `t` (ms) to the next, for an observer who goes from a
   * town's glow to the fields or back. Read from the atlas along their way. Absent: `lightPollution` holds for the whole scene. */
  lightPollutionTrack?: LightPollutionSample[]
  /** The night sky's figure round the place: `sqm[k][i]`, mag/arcsec², at `radiiM[i]` metres towards the azimuth k × 360 / `azimuths`
   * degrees clockwise from north. Read from the atlas. Brightens the low sky and the base of the clouds towards the towns. Absent: the towns'
   * glow is the same all round. */
  lightPollutionAround?: LightPollutionAroundJson
  /** What was around the observer that makes a noise: cars, trucks and people within a distance, roads at theirs — see Around. An aircraft is
   * heard against it. Absent: a quiet place. */
  around?: Around
  /** The state the cereal fields around the observer were in, when something says it. Absent: supposed from the date. */
  crops?: Crops
  /** Whether the map of where the observer stood starts open — see Sighting.observerMap. Absent says nothing: the player decides. */
  observerMap?: boolean
  /** The maps and the pictures its witness's map is drawn on, beside those of UFO@home. Absent means none. */
  maps?: ObserverMaps
  /** The named moments of the account — see Milestone. Absent/omitted means none, which is what
   * every recording made before this field existed says. */
  milestones?: Milestone[]
  /** Pictures of the place, laid over the reconstruction at the direction each was registered in —
   * see SceneReference. Absent/omitted means none. */
  references?: SceneReference[]
  /** Where the account can be read as it was given, each one a source — see
   * RecordingSource. Absent means the recording does not say. */
  sources?: RecordingSource[]
  /** A portable reading by this observer. The case editor gives it its own interpretationOf event. */
  witnessReading?: InterpretationJson
  /** The contents of a reading, also accepted on older mixed recordings. */
  interpretation?: InterpretationJson
  /** The dates and places this account leaves open, when it says so itself rather than its case: field by field, they override the case's
   * (see UncertainConditionsJson, ScenarioSweep). */
  conditions?: UncertainConditionsJson
  /** The variants of the account that were kept: each an interpretation saying what the observer would have erred by for it to be a
   * misperception of a candidate (see InterpretationJson.variant). Absent means none was kept. */
  variants?: InterpretationJson[]
  /** What happened in the sky while it runs, as facts (a laser shot, a launch, a re-entry) — see SkyEventsJson. Absent means none was stated. */
  skyEvents?: SkyEventsJson
  /** Whether the sky holds, beside what the recording states, what the sources know of that date and place: the meteors of the
   * showers and the sporadic background, the fireballs a camera network recorded, the re-entries on record, the satellites tracked.
   * Absent is true. False is a sky entered by hand: only the events the recording states (see skyEvents) are in it. */
  skySources?: boolean
  /** The surveys whose objects are not drawn while a given mesh of the place is (see Sighting.placeMeshHides). Absent hides none. */
  placeMeshHides?: Record<string, string[]>
  /** Where the data its scene would otherwise ask third parties for is kept, beside this file — see Snapshots. Absent means all of it is
   * asked for live. */
  snapshots?: Snapshots
  /**
   * The modules it needs to be drawn as it was made, by the address of each one's manifest (`ufoathome-module.json`), relative to this
   * file or absolute: a catalogue a model it names comes from. A reader loads what each manifest states; never its script, unless the
   * person reading added that module themself. Absent means it needs none.
   */
  modules?: string[]
}


export function toSightingJson(sighting: Sighting): SightingRecordingJson {
  const plain = plainSightingJson(sighting)
  // Each path put back on the element it was said of, wherever the editing since has moved it (see Provenance.follow).
  sighting.provenance.follow(plain)
  return Provenance.restore(plain, sighting.provenance)
}

/**
 * The recording without any provenance put back on — what toSightingJson wraps, and what a caller
 * that only wants the values (a comparison, a digest) can ask for directly. What the recording's events give
 * is left out, as the file writes it (see RecordingEvents), unless `expanded` asks for every value.
 */
export function plainSightingJson(sighting: Sighting, expanded = false): SightingRecordingJson {
  // What gets written is the perception, not the pixels: every shape's stated angular extent is
  // refreshed from the box it is currently drawn as, since between load and save `bounds` is what
  // every editing gesture moved. Mutates the live sighting on purpose — it only ADDS the angle the
  // drawing already implies, so memory and file agree from here on.
  SightingShapes.toAngular(sighting)
  // And the direction each one was drawn in, from the pose that was current when it was drawn —
  // see BaseShape.aim. Same rule as the angle above: the drawing is the newer statement.
  SightingShapes.toAim(sighting)
  return {
    version: 5,
    id: sighting.id,
    time: SightingJsonDates.write(sighting.event.time),
    endTime: SightingJsonDates.write(sighting.event.endTime),
    durationSeconds: sighting.event.durationSeconds,
    durationText: sighting.event.durationText,
    utcOffsetHours: sighting.event.utcOffsetHours,
    timeZone: sighting.event.timeZone,
    place: SightingJsonPlaces.write(sighting.event.place, sighting.event.placeSaid),
    observer: sighting.observer,
    account: sighting.account,
    sources: sighting.sources?.length ? sighting.sources : undefined,
    sway: sighting.sway,
    description: sighting.event.description,
    image: sighting.event.image,
    summary: sighting.event.summary,
    summaryTime: sighting.event.summaryTime,
    tags: sighting.event.tags,
    timeline: !expanded && RecordingEvents.timelineIsExpanded(sighting) ? RecordingEvents.timelineWithoutShapes(sighting) : sighting.timeline.toJSON(),
    // How each place was said, with the numbers of where it now is (see SightingPositions).
    observerTrack: !expanded && RecordingEvents.observerTrackIsExpanded(sighting) ? undefined : SightingPositions.restatedObserverTrack(sighting),
    events: sighting.events?.length ? sighting.events : undefined,
    weatherTrack: sighting.weatherTrack.toJSON(),
    soundTrack: sighting.soundTrack.toJSON(),
    weather: sighting.weather,
    decorRemovals: sighting.decorRemovals?.length ? sighting.decorRemovals : undefined,
    decor: SightingPositions.restatedDecor(sighting).map(object => {
      // Its lamps as it stated them, while they are what the events switched them to.
      if (!expanded && object.lights) object = { ...object, lights: RecordingEvents.writtenLights(sighting, object.id, object.lights) }
      if (expanded || !RecordingEvents.decorTrackIsExpanded(sighting, object.id, object.track)) return object
      const { track: _track, ...stated } = object
      return stated
    }),
    milestones: sighting.milestones.length > 0 ? sighting.milestones : undefined,
    references: sighting.references.length > 0 ? sighting.references : undefined,
    traces: sighting.traces.length > 0 ? sighting.traces : undefined,
    weatherSource: sighting.weatherSource,
    instrument: sighting.instrumentId,
    exposureSeconds: sighting.exposureSeconds,
    iso: sighting.iso,
    film: sighting.film,
    metering: sighting.metering,
    thermalDisplay: sighting.thermalDisplay,
    sampleMs: sighting.sampleMs,
    lens: sighting.lens,
    lighting: sighting.lighting,
    lightPollution: sighting.lightPollution,
    lightPollutionTrack: sighting.lightPollutionTrack,
    lightPollutionAround: sighting.lightPollutionAround,
    around: Arounds.says(sighting.around) ? sighting.around : undefined,
    crops: sighting.crops,
    observerMap: sighting.observerMap,
    maps: ObserverMapsStated.written(sighting.maps),
    [sighting.hasWitnessReading ? "witnessReading" : "interpretation"]: expanded ? SightingPositions.restatedInterpretation(sighting) : RecordingEvents.writtenInterpretation(sighting, SightingPositions.restatedInterpretation(sighting)),
    variants: sighting.variants.length > 0 ? sighting.variants : undefined,
    skyEvents: SkyEvents.written(sighting.skyEvents),
    skySources: sighting.skySources === false ? false : undefined,
    placeMeshHides: PlaceMeshHides.written(sighting.placeMeshHides),
    snapshots: sighting.snapshots,
    modules: sighting.modules?.length ? sighting.modules : undefined
  }
}

/** Whom an event of the witness is about: their id, or "observer" for a witness without one (see RecordingEvents). */
function observerIdOf(json: { observer?: { id?: string } }): string {
  return json.observer?.id ?? "observer"
}

export function fromSightingJson(json: SightingRecordingJson): Sighting {
  // One version, and a file in any other is refused rather than misread (see FormatVersion): what the versions before wrote is brought
  // forward by scripts/migrate-recordings.ts, outside what is shipped, and a file shared under an older one is read by the UFO@home
  // pinned beside it.
  const current = FormatVersion.check(json, "sighting")
  // Off first, so that nothing below has to know a value could have arrived wrapped — see
  // Provenance's own doc comment on why the wrapper lives no longer than the file does.
  // The roads heard around the observer are roads of the decor now, moved with what was said of them (see AroundRoads).
  const { recording: plain, provenance } = Provenance.strip(AroundRoads.intoDecor(current))
  const sighting = fromPlainSightingJson(plain)
  sighting.provenance = provenance
  return sighting
}

function fromPlainSightingJson(json: SightingRecordingJson): Sighting {
  const issues: RecordingIssue[] = []
  const sighting = new Sighting(
    {
      eventType: "sighting",
      time: SightingJsonDates.read(json.time),
      endTime: SightingJsonDates.read(json.endTime),
      durationSeconds: json.durationSeconds,
      durationText: json.durationText,
      utcOffsetHours: json.utcOffsetHours,
      timeZone: json.timeZone,
      place: SightingJsonPlaces.read(json.place),
      placeSaid: json.place?.said,
      description: json.description,
      image: json.image,
      summary: json.summary,
      summaryTime: json.summaryTime,
      tags: json.tags
    },
    // Its groups as written: the shapes they hold may be drawn by the events only (see pruneGroups below).
    Timeline.fromJSON(json.timeline, issues, false),
    json.observerTrack ? ObserverTrack.fromJSON(json.observerTrack) : new ObserverTrack(),
    json.weatherTrack ? WeatherTrack.fromJSON(json.weatherTrack) : new WeatherTrack(),
    json.soundTrack ? SoundTrack.fromJSON(json.soundTrack) : new SoundTrack(),
    // Only the fields a person reference has: what older files also wrote there (an RR0 directory
    // beside the id) is not read, so that saving one does not carry it on.
    json.observer && {
      id: json.observer.id,
      title: json.observer.title,
      lastName: json.observer.lastName,
      firstNames: json.observer.firstNames
    },
    json.id,
    json.weather,
    // A bare wall used to be a flag beside the kind of openings: read as the kind it now is, and written back so.
    [...(json.decor ?? []).map(object => {
      if (!object.facade?.plain) return object
      const { plain: _plain, ...facade } = object.facade
      return { ...object, facade: { ...facade, openings: "plain" as const } }
    }),
    // The roads of the account's own plan, in their older list beside the decor: roads of the decor now, and written back so.
    ...DecorRoads.fromStated(json.roads)],
    // Read as the model it was, for a lookup credited to the legacy id (see OpenMeteoWeatherProvider.currentSource), and written back so.
    OpenMeteoWeatherProvider.currentSource(json.weatherSource),
    json.instrument,
    // A shutter speed used to be written on every pose, back when it could vary along the timeline.
    // The first one stated is the one that recording was photographed with — reading it here is
    // what keeps those files saying what they said, and writing it back moves them to where it now
    // belongs. A pose's own leftover field is simply ignored: ObserverPose no longer has one.
    json.exposureSeconds ??
      json.observerTrack?.keyframes
        // Cast because ObserverPose no longer HAS the field: this reads what an older file wrote,
        // not what the model holds.
        .map(keyframe => (keyframe.pose as { exposureSeconds?: number }).exposureSeconds)
        .find(seconds => seconds !== undefined),
    sortedMilestones(json.milestones ?? []),
    json.references ?? [],
    json.traces ?? []
  )
  // The file states an angle; the drawing has to follow it. Done here rather than in
  // Timeline.fromJSON because the projection needs the pose's own field of view, which lives on
  // the sighting, not on the timeline.
  sighting.account = json.account
  sighting.sources = json.sources
  sighting.sway = json.sway
  sighting.iso = json.iso
  sighting.film = json.film
  sighting.metering = json.metering
  sighting.thermalDisplay = json.thermalDisplay
  sighting.sampleMs = json.sampleMs
  sighting.lens = json.lens
  sighting.lighting = json.lighting
  sighting.lightPollution = json.lightPollution
  sighting.lightPollutionTrack = json.lightPollutionTrack
  sighting.lightPollutionAround = json.lightPollutionAround
  sighting.around = Arounds.read(json.around)
  sighting.crops = CropStages.read(json.crops)
  sighting.observerMap = json.observerMap
  sighting.maps = json.maps
  // Whom each event is about, by an id: the observer's when it says none (see RecordingActors).
  sighting.events = json.events?.map(event => event.who === undefined ? { ...event, who: observerIdOf(json) } : event)
  // The events of the sky were written in the interpretation before they had a place of their own: read from there too, and moved out.
  sighting.hasWitnessReading = !!json.witnessReading && !json.interpretation
  const stated = SkyEvents.read(json.skyEvents, json.interpretation ?? json.witnessReading)
  sighting.interpretation = BodyModels.completed(stated.interpretation, issues)
  sighting.variants = Array.isArray(json.variants) ? json.variants : []
  sighting.skyEvents = stated.skyEvents
  sighting.skySources = json.skySources === false ? false : undefined
  sighting.placeMeshHides = PlaceMeshHides.read(json.placeMeshHides)
  sighting.snapshots = json.snapshots
  sighting.decorRemovals = json.decorRemovals
  sighting.modules = Array.isArray(json.modules) ? json.modules.filter((url): url is string => typeof url === "string") : undefined
  sighting.loadIssues = issues
  // Before the shapes are placed: they follow the observer's poses, which the events may be what gives.
  RecordingEvents.expand(sighting)
  sighting.timeline.pruneGroups()
  SightingShapes.toBounds(sighting)
  // Positions follow the stated directions the way sizes follow the stated angles — and this is the
  // step that lets a recording's observer turn their head without taking the sky with them.
  SightingShapes.toPosition(sighting)
  RecordingEvents.settle(sighting)
  return sighting
}

/** A recording's dates as the file writes them (EDTF text) and as the engine holds them (SightingTime). */
class SightingJsonDates {

  static read(text: string | undefined): SightingTime | undefined {
    return text === undefined || text.trim() === "" ? undefined : parseEdtfTime(text)
  }

  static write(time: SightingTime | undefined): string | undefined {
    if (time === undefined) return undefined
    const text = formatEdtfTime(time)
    return text === "" ? undefined : text
  }
}

/**
 * A place as a recording writes it: RR0's PlaceJson, which is what was worked out (the qualified name a geocoder or a map gave, the
 * coordinates), and beside it what the observer said, which is what it was worked out from.
 */
export interface RecordingPlaceJson extends PlaceJson {
  /** Where the observer said they were, in their own words ("near Grenoble, rue des Alliés"): see SightingEvent.placeSaid. */
  said?: SaidText
}

/** A recording's place as the file writes it (one PlaceJson) and as the engine holds it (its locations, the name on each). */
class SightingJsonPlaces {

  static read(place: PlaceJson | undefined): SightingLocation[] | undefined {
    if (!place?.locations?.length) return undefined
    return place.locations.map(({ lat, lng }) => ({ lat, lng, ...(place.name === undefined ? {} : { name: place.name }) }))
  }

  /** The place, and the observer's words for it (see SightingEvent.placeSaid): those alone when nothing has located them yet. */
  static write(locations: SightingLocation[] | undefined, said?: SaidText): RecordingPlaceJson | undefined {
    const heard = said === undefined ? {} : { said }
    if (!locations?.length) return said === undefined ? undefined : heard
    const name = locations.find(location => location.name)?.name
    return { ...(name === undefined ? {} : { name }), ...heard, locations: locations.map(({ lat, lng }) => ({ lat, lng })) }
  }
}

/**
 * What a picture shows of the light it was taken in, when that says where the Sun was: a side lit and a side in shade, a shadow cast.
 *
 * It is the picture's to say, and it binds whoever reads the observation: a reading may move the date, the hour, the place or the way
 * the instrument looked within what is known of each, but the Sun they put together has to light the scene as the picture shows it (see
 * ReadingCheck). So the date, the hour and the place are not bounded each on its own by it: moving one moves what the others may be.
 */
export interface SightingLighting {
  /** Where the Sun was, degrees clockwise from the way the instrument looked (its heading at the start): from `fromDeg` clockwise to
   * `toDeg`, so that { fromDeg: 105, toDeg: 285 } is the half of the sky behind it, on its right and on its left. */
  sunFromViewDeg?: { fromDeg: number, toDeg: number }
  /** How high the Sun was above the horizon, degrees. */
  sunAltitudeDeg?: { minDeg: number, maxDeg: number }
}
