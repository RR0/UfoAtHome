import type { Sighting, SightingTime } from "../engine/model/Sighting.js"
import { EdtfDateField, type TimeWords } from "./EdtfDateField.js"
import { formatEdtfTime, resolveObserverPoseAt, resolveSoundAt, resolveWeatherAt, sightingDurationMs, statedPoseAt } from "../engine/model/Sighting.js"
import type { DecorKind, DecorObject, DecorSide } from "../engine/model/Decor.js"
import { DecorParameterSets } from "../engine/model/DecorParameterSets.js"
import { Parameters, ParameterTexts } from "../engine/interpretation/Parameters.js"
import type { ParameterHolder } from "../engine/interpretation/Parameters.js"
import { resolveDecorLitAt, resolveDecorPlacementAt } from "../engine/model/Decor.js"
import { LIGHT_RIGS } from "../engine/model/LightRig.js"
import type { PrecipitationType } from "../engine/model/Weather.js"
import type { SoundKind } from "../engine/model/Sound.js"
import { Instruments } from "../engine/instrument/Instrument.js"
import { Filters, type Filter } from "../engine/instrument/Filter.js"
import type { SightingLabels } from "./messages/SightingLabels.js"
import type { SaidTexts } from "../engine/model/SaidText.js"
import { SightingTags } from "./messages/TagNames.js"
import type { SceneNaming } from "./messages/SceneNames.js"

/** Which group of the editor's own tab strip a summary entry belongs to. The player ignores
 * these; the editor maps them onto its panels, so that clicking a chip opens the one holding
 * the field. */
export type SummaryGroup =
  | "summary" | "observation" | "observer" | "location" | "decor" | "temporal" | "weather" | "sound"
  /** What was seen, and what it is claimed to be: the shapes of the account at the instant on show, and
   * the bodies of the interpretation. The editor's own panel is the Phenomenon one (see
   * SummaryContext.phenomena). */
  | "phenomenon"
  /** Not a group of fields at all, and the only one that is not: what an assessor made of the
   * recording, which has no panel to open and is produced after the fact rather than gathered here
   * (see SightingEditorElement.runAssessments). It travels as a group so that it can nest and be
   * rendered by the same code as everything else. */
  | "assessment"
  /** Like the assessment, made of the recording rather than gathered from it: what the hypotheses' evaluators (Poher's matrix, the HVS
   * protocol) make of the observation (see SightingHypotheses). */
  | "hypothesis"

/** One thing a recording states. `field` is the name of the field it came from, which is also the
 * id the editor gives that field's own control — that coincidence is what lets a chip put the
 * caret in the right input without the summary knowing anything about the form. */
export interface SummaryEntry {
  group: SummaryGroup
  field: string
  label: string
  value: string
  /** "m", "°", "%"… — a symbol, never translated. Empty when the value carries its own. */
  unit: string
  /** The whole text, when `value` is only its beginning: what the chip opens on a click (the description). */
  full?: string
  /** A colour to show as a swatch beside the value, when the value IS a colour. */
  color?: string
  /** True when a real record supplied this value rather than the observer — see Sighting.weatherSource. */
  fromSource: boolean
  /** Which group this entry is ABOUT, when that is not the group it belongs to — an assessment of
   * the observer's own account sits in the Assessment box and leads to the Observer panel. Only a
   * host with somewhere to lead uses it (see Assessor.about). */
  about?: string
  /** The whole of what `value` heads, which the chip unfolds to in place on a click and folds back from (see SightingHypotheses.fold). */
  expandable?: string
  /** What the value is made of, as its tooltip: an assessment's factors (Ballester-Guasp's "Q 0.90 × Σ 0.43 × Π 0.68"). */
  detail?: string
}

/** What the caller knows that the file itself does not.
 *
 * `decorId` is what the editor is currently pointing at, so the entries can describe that decor
 * object rather than every one of them; the player passes none and gets the observation itself:
 * where, when, through what, under what sky.
 *
 * `groundElevationM` is not a convenience. A pose's own `elevationM` is height ABOVE THE GROUND,
 * while the field both components label "Altitude" is height above SEA LEVEL — the difference
 * being the terrain's own height there, which is a lookup and lives nowhere in the file. Without
 * it this summary read 0 m for a observer standing 220 m up, contradicting the very editor it sits
 * under. Absent, the entry falls back to the raw value, which is the same number only at sea
 * level.
 */
export interface SummaryContext {
  /** How much the road under the observer raises their view, in degrees (see RoadGrade): the Tilt chip adds it to the pose's own. */
  roadGradeDeg?: number
  decorId?: string
  groundElevationM?: number
  /**
   * True when a chip naming a decor object is a way INTO that object — which the editor's own
   * picker is, and a player is not.
   *
   * It decides whether the unselected listing exists at all, because that listing is a picker and
   * nothing else. On a player it was a wall: Valensole stands in a lavender field, so ninety-one
   * chips came out of it, eighty of them reading "Champ de lavande — Rang de culture" one after
   * another. A field of lavender is one fact about that evening, and the render already states it
   * better than any number of identical chips could. Collapsing the repeats would only have made
   * the wall shorter; what a reader can do nothing with does not belong on the strip.
   */
  decorPicker?: boolean
  /**
   * True when the shapes and the bodies are listed, each a way INTO its own part of the Phenomenon
   * panel. Only the editor asks: a player draws the shapes and the bodies, and a strip of chips
   * restating them leads nowhere there.
   */
  phenomena?: boolean
}

/**
 * Everything a recording states, as a flat list of label/value pairs.
 *
 * Read off the `Sighting` and not off any form, which is what lets the editor and the player show
 * the same summary of the same file — and the reason it exists at all: `<rr0-sighting>` has no
 * form to read. The cost of that is this class: a form's own markup already pairs a label with a
 * value and a unit, a model doesn't, so each field has to be named here once. It is named ONCE —
 * an earlier version of this summary lived in the editor and derived itself from the editor's
 * DOM, and duplicating that for the player would have been two summaries of one object, free to
 * drift apart.
 *
 * Only what is actually set appears (28 entries of a possible ~55 on a real case), so the list
 * reads as a statement about this sighting rather than as a second rendering of the form.
 *
 * "Actually set" means APPARENT, which is stricter than "present in the file", and the difference
 * is the whole reason this list is readable at all. Two rules decide it, and every `add*` below
 * obeys them rather than deciding case by case:
 *
 * 1. A quantity whose zero means ABSENCE goes away at zero — cloud cover, wind speed, blur, halo,
 *    volume. "Couverture nuageuse 0 %" is not a fact about a sighting, it is an untouched default
 *    wearing the clothes of one, and a strip of them buries the handful of chips that do say
 *    something. Rounded first (see `shows`): what the reader sees is the chip, so a cover of
 *    0.004 is a zero here.
 * 2. A quantity that only QUALIFIES another goes away with it — the wind's bearing without wind,
 *    a cloud base with no cloud, a rain's intensity without rain. This is not rule 1 applied
 *    twice: 0° with a wind blowing is a real direction and stays, exactly as UTC+0 and a heading
 *    of 0° stay. What removes it is the absence of the thing it qualifies, never its own value.
 *
 * Neither rule touches a coordinate or a bearing, where zero is a genuine value and not a gap:
 * latitude, heading, pitch, a decor object's distance east, the UTC offset.
 */
export class SightingSummary {
  /** `naming` is needed for the catalogue entries alone — an instrument's name is data, named in
   * English by its catalogue and in the reader's language by their SceneNames — and for the compass
   * point of a heading. Everything else here is named from `labels`. */
  constructor(
    private readonly labels: SightingLabels, private readonly naming: SceneNaming,
    /** Reads the text the AUTHOR wrote — a decor object's own name, and every other field a
     * recording can carry in several languages (see SaidText). Distinct from `labels` and
     * `naming` above, which name the fields rather than say what is in them. */
    private readonly said: SaidTexts,
    /** Names the recording's tags for this reader — they are stored in English, see TagNames. */
    private readonly tags: SightingTags = new SightingTags({}),
    /** What a stated time is worded with, to read it as the editor's date field does ("11 May 1950, 19:45 — approximate")
     * instead of as raw EDTF. Absent where those words are not loaded: the chip then shows the EDTF. */
    private readonly timeWords?: { messages: TimeWords, locale: string },
    /** The words of the decor's parameters (see DecorParameterSets and ParameterTexts.resolve): its keys shown where they are not loaded. */
    private readonly decorParameterTexts: object = {}
  ) {
  }

  /** The entries for `sighting` as it stands at `timeMs` on the recording's own clock — weather,
   * sound, pose and decor placement are all keyframed, so a summary without an instant would have
   * to pick one silently. */
  entriesFor(sighting: Sighting, timeMs: number, context: SummaryContext = {}): SummaryEntry[] {
    const entries: SummaryEntry[] = []
    this.addSummary(entries, sighting)
    this.addObservation(entries, sighting)
    this.addObserver(entries, sighting, timeMs)
    this.addLocation(entries, sighting, timeMs, context.groundElevationM, context.roadGradeDeg ?? 0)
    this.addDecor(entries, sighting, timeMs, context)
    if (context.phenomena === true) this.addPhenomena(entries, sighting, timeMs)
    this.addTemporal(entries, sighting)
    this.addWeather(entries, sighting, timeMs)
    this.addSound(entries, sighting, timeMs)
    return entries
  }

  /** Adds one entry, unless it has nothing to state. Every `add*` below funnels through here, so
   * "empty means absent" is decided in one place rather than at fifty call sites. */
  private push(
    entries: SummaryEntry[],
    group: SummaryGroup,
    field: string,
    label: string,
    value: string | number | undefined,
    unit = "",
    options: { fromSource?: boolean, color?: string } = {}
  ): void {
    if (value === undefined || value === "") {
      return
    }
    entries.push({
      group,
      field,
      label,
      value: String(value),
      unit,
      color: options.color,
      fromSource: options.fromSource === true
    })
  }

  /** A 0..1 proportion as it is read rather than as it is stored: "35 %", not "0.35". */
  private percent(value: number | undefined): string | undefined {
    return value === undefined ? undefined : `${Math.round(value * 100)} %`
  }

  private rounded(value: number | undefined, decimals = 0): string | undefined {
    return value === undefined ? undefined : String(Number(value.toFixed(decimals)))
  }

  /**
   * True when a quantity survives the rounding its own chip would apply — the test for "there is
   * something there", as against "the field exists and holds zero".
   *
   * Rounded, and not compared to zero raw, because the chip is what the reader has: a cover of
   * 0.004 prints as "0 %", and a chip stating a nothing is worse than no chip, since it reads as
   * a fact about the sighting rather than as an untouched default.
   */
  private shows(value: number | undefined, decimals = 0): boolean {
    return value !== undefined && Number(value.toFixed(decimals)) !== 0
  }

  private showsPercent(value: number | undefined): boolean {
    return this.shows(value === undefined ? undefined : value * 100)
  }

  /** The proportion, but only while there is one to see — see `shows`. */
  private percentShown(value: number | undefined): string | undefined {
    return this.showsPercent(value) ? this.percent(value) : undefined
  }

  /** The number, but only while it isn't a rounded zero — see `shows`. */
  private roundedShown(value: number | undefined, decimals = 0): string | undefined {
    return this.shows(value, decimals) ? this.rounded(value, decimals) : undefined
  }

  /** How many words of the description its chip shows before the ellipsis. */
  private static readonly DESCRIPTION_WORDS = 3

  /** The description, as a chip showing only its first words: prose does not fit on a chip, so the
   * rest is what a click on it opens (`full`). */
  private addSummary(entries: SummaryEntry[], sighting: Sighting): void {
    const description = this.said.read(sighting.event.description)?.trim()
    if (!description) {
      return
    }
    const words = description.split(/\s+/)
    const start = words.length > SightingSummary.DESCRIPTION_WORDS
      ? `${words.slice(0, SightingSummary.DESCRIPTION_WORDS).join(" ")}…` : description
    this.push(entries, "summary", "description", this.labels.summaryDescription, start)
    entries[entries.length - 1].full = description
  }

  private addObservation(entries: SummaryEntry[], sighting: Sighting): void {
    // The description is deliberately not an entry: it is prose, sometimes a paragraph of it, and
    // a chip is a glance. It stays where prose belongs — the player's info panel, which is
    // exactly what it is left holding once the summary takes the fields off its hands.
    const tags = sighting.event.tags
    this.push(entries, "observation", "tags", this.labels.tags,
      tags && tags.length > 0 ? tags.map(tag => this.tags.name(tag)).join(", ") : undefined)
  }

  /** The filter as the editor's picker words it, in the language the labels are in. */
  private filterName(filter: Filter): string {
    return filter === Filters.SOLAR_VISUAL ? this.labels.filterSolarVisual : filter === Filters.SOLAR_PHOTO ? this.labels.filterSolarPhoto : filter.name
  }

  private addObserver(entries: SummaryEntry[], sighting: Sighting, timeMs: number): void {
    const observer = sighting.observer
    this.push(entries, "observer", "observerId", this.labels.observerId, observer?.id)
    this.push(entries, "observer", "observerTitle", this.labels.observerTitle, this.said.read(observer?.title))
    this.push(entries, "observer", "observerLastName", this.labels.observerLastName, observer?.lastName)
    const firstNames = observer?.firstNames
    this.push(entries, "observer", "observerFirstNames", this.labels.observerFirstNames,
      firstNames && firstNames.length > 0 ? firstNames.join(", ") : undefined)

    const instrument = sighting.instrument
    this.push(entries, "observer", "instrument", this.labels.instrument, this.naming.instrument(instrument))
    // The recording's own, not the instant's: one observation was photographed one way (see
    // Sighting.exposureSeconds), so this stands whether or not there is a pose to read.
    const exposure = sighting.exposure
    this.push(entries, "observer", "exposureSeconds", this.labels.exposure,
      exposure === undefined ? undefined : (exposure < 1 ? `1/${Math.round(1 / exposure)}` : this.rounded(exposure, 2)), "s")
    const pose = resolveObserverPoseAt(sighting, timeMs)
    if (pose) {
      // The one label that isn't a constant: an eye has no focal length, so what its field of view
      // is called changes with the instrument — the same condition the editor's own
      // syncOpticsFromInstrument applies to the very same value.
      // The field the account states, not the one a reader looking through a window sees it at (see Sighting.viewing).
      const fovDeg = statedPoseAt(sighting, timeMs)?.fovDeg ?? pose.fovDeg
      const focalLengthMm = Instruments.focalLengthMmFor(instrument, fovDeg)
      if (focalLengthMm === undefined) {
        this.push(entries, "observer", "focalLength", this.labels.fieldOfView, this.rounded(fovDeg, 1), "°")
      } else {
        this.push(entries, "observer", "focalLength", this.labels.focalLength, this.rounded(focalLengthMm, 1), "mm")
      }
      this.push(entries, "observer", "fNumber", this.labels.aperture, this.rounded(pose.fNumber ?? instrument.fNumber, 1))
      this.push(entries, "observer", "focusDistance", this.labels.focusDistance, this.rounded(pose.focusDistanceM, 1), "m")
      // With the instrument, not with the place: it says how the device was held, not where the
      // observer stood. Absent or zero is one held upright, which states nothing worth a chip.
      this.push(entries, "observer", "roll", this.labels.roll, this.roundedShown(pose.rollDeg), "°")
      // Only while one is held up: "nothing" is the default and states nothing worth a chip. A pose
      // field like the aperture, so it comes and goes with the instant (glasses off for the totality).
      const filter = Filters.byId(pose.filter)
      if (filter !== Filters.NONE) this.push(entries, "observer", "filter", this.labels.filter, this.filterName(filter))
    }
  }

  /** A coordinate as navigators write it, 43°50′12″ N, its hemisphere letter in the reader's language
   * (O for ouest in French). `positive` and `negative` are the compass azimuths the letters are taken from. */
  private degreesMinutesSeconds(degrees: number | undefined, positive: number, negative: number): string | undefined {
    if (degrees === undefined || !Number.isFinite(degrees)) return undefined
    const total = Math.round(Math.abs(degrees) * 3600)
    const d = Math.floor(total / 3600)
    const m = Math.floor(total % 3600 / 60)
    const sec = total % 60
    return `${d}°${String(m).padStart(2, "0")}′${String(sec).padStart(2, "0")}″ ${this.naming.point(degrees < 0 ? negative : positive)}`
  }

  /** Faster than this, km/h, the observer is no longer walking: a brisk walk is 6. */
  static readonly WALK_KMH = 7
  /** Over how long, ms, the speed is measured, centred on the instant. */
  private static readonly SPEED_SPAN_MS = 1000

  /** How fast the observer goes over the ground at `timeMs`, km/h, from where the track puts them half a second either side; undefined
   * where it says no place. Metres from degrees as the engine counts them (111 320 m a degree, the longitude by the cosine of the latitude). */
  static speedKmhAt(sighting: Sighting, timeMs: number): number | undefined {
    const half = SightingSummary.SPEED_SPAN_MS / 2
    const from = Math.max(0, timeMs - half)
    const before = resolveObserverPoseAt(sighting, from)
    const after = resolveObserverPoseAt(sighting, from + 2 * half)
    if (before?.lat === undefined || before.lng === undefined || after?.lat === undefined || after.lng === undefined) return undefined
    const northM = (after.lat - before.lat) * 111320
    const eastM = (after.lng - before.lng) * 111320 * Math.cos(before.lat * Math.PI / 180)
    return Math.hypot(northM, eastM) / (2 * half / 1000) * 3.6
  }

  private addLocation(entries: SummaryEntry[], sighting: Sighting, timeMs: number, groundElevationM: number | undefined, roadGradeDeg: number): void {
    const place = sighting.event.place?.[0]
    // What the observer said first, then the place it was worked out to be (see SightingEvent.placeSaid).
    this.push(entries, "location", "placeSaid", this.labels.placeSaid, this.said.read(sighting.event.placeSaid))
    this.push(entries, "location", "placeName", this.labels.placeName, place?.name)
    const pose = resolveObserverPoseAt(sighting, timeMs)
    if (!pose) {
      return
    }
    this.push(entries, "location", "lat", this.labels.latitude, this.degreesMinutesSeconds(pose.lat, 0, 180))
    this.push(entries, "location", "lng", this.labels.longitude, this.degreesMinutesSeconds(pose.lng, 90, 270))
    // The compass point beside the degrees: "129°" is a number, "(SE)" is where the observer faced.
    // In the unit, not the value, so the value stays the number the field holds.
    const heading = this.rounded(pose.headingDeg)
    this.push(entries, "location", "heading", this.labels.heading, heading,
      pose.headingDeg === undefined ? "°" : `° (${this.naming.point(pose.headingDeg)})`)
    // What the view is raised to, not only what the file says: on a climb the road tilts it (see RoadGrade).
    this.push(entries, "location", "pitch", this.labels.pitch, pose.pitchDeg === undefined ? undefined : this.rounded(pose.pitchDeg + roadGradeDeg), "°")
    // How fast the observer goes, once it is more than a walk: a driver's 106 km/h is part of what he saw (the time he had, how far
    // things went by), and a walk or standing still states nothing worth a chip.
    const speedKmh = SightingSummary.speedKmhAt(sighting, timeMs)
    if (speedKmh !== undefined && speedKmh > SightingSummary.WALK_KMH) this.push(entries, "location", "speed", this.labels.speed, Math.round(speedKmh), "km/h")
    // Told apart rather than guessed at: with the terrain's height known this is an altitude above
    // sea level, which is what "Altitude" means in both components; without it, the only true
    // thing that can be said is the height above the ground the pose actually holds — and zero of
    // that states nothing at all, since standing on the ground is what everyone does.
    if (groundElevationM === undefined) {
      this.push(entries, "location", "elevation", this.labels.heightAboveGround, this.roundedShown(pose.elevationM), "m")
    } else {
      this.push(entries, "location", "elevation", this.labels.elevation, this.rounded(groundElevationM + pose.elevationM), "m")
    }
  }

  /**
   * The decor: that object's own placement and properties when one is selected, and otherwise the
   * list to select one from — for a caller that can select, see SummaryContext.decorPicker.
   *
   * Because the two readers ask different questions of the same array. An editor is working on one
   * building and wants its distance east and its floor count; showing the fifteen fields of
   * whichever object happened to be first would be a lie by omission, so the unselected state
   * lists them all instead, one chip each, as the way to pick one.
   */
  private addDecor(entries: SummaryEntry[], sighting: Sighting, timeMs: number, context: SummaryContext): void {
    const selected = sighting.decor.find(decor => decor.id === context.decorId)
    if (!selected) {
      if (context.decorPicker === true) {
        for (const decor of sighting.decor) {
          this.push(entries, "decor", `decor:${decor.id}`, this.decorLabel(decor), this.decorKindName(decor.kind))
        }
      }
      return
    }
    this.push(entries, "decor", "decorBase.title", this.labels.decorTitle, this.said.read(selected.title))
    const placement = resolveDecorPlacementAt(selected, timeMs)
    this.push(entries, "decor", "decorBase.eastM", this.labels.decorEast, this.rounded(placement.eastM, 1), "m")
    this.push(entries, "decor", "decorBase.northM", this.labels.decorNorth, this.rounded(placement.northM, 1), "m")
    // Unlike the two distances above it, which are coordinates: nought metres up is the ground,
    // where everything stands unless something says otherwise.
    this.push(entries, "decor", "decorBase.altitudeM", this.labels.decorAltitude, this.roundedShown(placement.altitudeM), "m")
    this.push(entries, "decor", "decorBase.headingDeg", this.labels.decorHeading, this.rounded(placement.headingDeg), "°")
    if (resolveDecorLitAt(selected, timeMs)) {
      this.push(entries, "decor", "decorState.lit", this.labels.decorLit, "✓")
    }
    // A rig isn't stored as a rig: the object carries the lamps it made (see DecorObject.lights),
    // so it is recognised by the set of lamp ids it produced — the same identification the
    // editor's own picker makes to decide which entry to show as selected.
    const carried = selected.lights?.map(light => light.id).join() ?? ""
    const rig = carried === "" ? undefined : LIGHT_RIGS.find(candidate => candidate.create().map(light => light.id).join() === carried)
    this.push(entries, "decor", "decorState.lightRig", this.labels.decorLights, rig && this.naming.lightRig(rig))
    this.push(entries, "decor", "decorState.observerSide", this.labels.decorObserverSide, this.decorSideName(selected.observerSide))
    // What its kind publishes (floors, windows, a bridge's railing…), each stated value as a chip that leads to its own field.
    const stated = DecorParameterSets.of(selected)
    for (const spec of (stated && ParameterTexts.resolve(stated, this.decorParameterTexts))?.parameters ?? []) {
      const value = Parameters.read(selected as unknown as ParameterHolder, spec.key)
      if (value === undefined || value === null) continue
      const shown = spec.type === "choice" ? this.said.read(spec.choices.find(choice => choice.value === value)?.label) ?? String(value) : value
      this.push(entries, "decor", `decorParam.${spec.key}`, this.said.read(spec.summary ?? spec.label) ?? spec.key, typeof shown === "boolean" ? (shown ? "✓" : "") : (shown as string | number), spec.type === "number" ? spec.unit : undefined)
    }
  }

  /** A stated time as its chip says it: the generated wording the date field shows, else its EDTF. */
  private timeText(time: SightingTime): string {
    return this.timeWords ? EdtfDateField.describeTime(time, this.timeWords.messages, this.timeWords.locale) : formatEdtfTime(time)
  }

  private addTemporal(entries: SummaryEntry[], sighting: Sighting): void {
    const event = sighting.event
    this.push(entries, "temporal", "obs-time", this.labels.observationTime, event.time && this.timeText(event.time))
    this.push(entries, "temporal", "obs-end-time", this.labels.observationEndTime, event.endTime && this.timeText(event.endTime))
    const durationMs = sightingDurationMs(event)
    this.push(entries, "temporal", "durationSeconds", this.labels.duration, this.roundedShown(durationMs && durationMs / 1000, 1), "s")
    this.push(entries, "temporal", "timeZone", this.labels.utcOffset, event.timeZone)
    this.push(entries, "temporal", "utcOffsetHours", this.labels.utcOffset, this.rounded(event.utcOffsetHours, 1), "UTC±h")
  }

  private addWeather(entries: SummaryEntry[], sighting: Sighting, timeMs: number): void {
    const weather = resolveWeatherAt(sighting, timeMs)
    // Whether a record owns these, taken from the sighting itself rather than from whether some
    // control happens to be disabled — "disabled" also means "doesn't apply", and marking both
    // would have the summary claim a silent sighting's loudness came out of an archive.
    const fromSource = sighting.weatherSource !== undefined
    const owned = { fromSource }
    // What the sky HAS, before saying anything about it. The three decks are asked separately and
    // not summed: they overlap, so the total is not their sum — but any one of them showing is
    // enough for the deck's own character and height to be worth stating.
    const clouded = this.showsPercent(weather.cloudCover)
      || this.showsPercent(weather.lowerCloudCover)
      || this.showsPercent(weather.highCloudCover)
    this.push(entries, "weather", "cloudCover", this.labels.cloudCover, this.percentShown(weather.cloudCover), "", owned)
    this.push(entries, "weather", "highCloudCover", this.labels.highCloudCover, this.percentShown(weather.highCloudCover), "", owned)
    // Never marked, whatever the record says about the clouds: what the ice crystals were doing up
    // there was measured nowhere, so this one is always the author's own (see Weather.ts).
    // Qualifies the HIGH deck alone — it decides which halo forms stand, and there are no crystals
    // to lie flat under a sky of water cloud — so it goes with it, at 0 % as at any other value:
    // tumbling crystals still ring the Sun, which is a display and not a nothing.
    this.push(entries, "weather", "iceCrystalAlignment", this.labels.iceCrystalAlignment,
      this.showsPercent(weather.highCloudCover) ? this.percent(weather.iceCrystalAlignment) : undefined)
    this.push(entries, "weather", "rareIceCrystals", this.labels.rareIceCrystals,
      this.showsPercent(weather.highCloudCover) ? this.percent(weather.rareIceCrystals) : undefined)
    // Both qualify the deck rather than assert it: clouds that are white (0 % dark) are as visible
    // as black ones, and a base has a height only while something sits on it.
    this.push(entries, "weather", "cloudDarkness", this.labels.cloudDarkness,
      clouded ? this.percent(weather.cloudDarkness) : undefined, "", owned)
    this.push(entries, "weather", "cloudBase", this.labels.cloudBase,
      clouded ? this.rounded(weather.cloudBaseM) : undefined, "m", owned)
    // Falling, not merely named: the renderer already draws nothing at zero intensity (see
    // SightingEditorElement's rainbow guard, which reads precipitationIntensity <= 0 as no rain), so
    // a "Rain" chip over a dry sky would describe the file and contradict the picture beside it.
    const precipitating = weather.precipitationType !== "none" && this.showsPercent(weather.precipitationIntensity)
    this.push(entries, "weather", "precipitationType", this.labels.precipitationType,
      precipitating ? this.precipitationName(weather.precipitationType) : undefined, "", owned)
    this.push(entries, "weather", "precipitationIntensity", this.labels.precipitationIntensity,
      precipitating ? this.percent(weather.precipitationIntensity) : undefined, "", owned)
    // Rule 2 in its clearest case: due north is a real bearing and stays while it blows, and stops
    // being anything at all the moment the air is still.
    this.push(entries, "weather", "windDirection", this.labels.windDirection,
      this.shows(weather.windSpeed, 2) ? this.rounded(weather.windDirectionDeg) : undefined, "°", owned)
    this.push(entries, "weather", "windSpeed", this.labels.windSpeed, this.roundedShown(weather.windSpeed, 2), "m/s", owned)
    if (weather.storm) {
      this.push(entries, "weather", "storm", this.labels.storm, "✓", "", owned)
    }
  }

  private addSound(entries: SummaryEntry[], sighting: Sighting, timeMs: number): void {
    const sound = resolveSoundAt(sighting, timeMs)
    if (sound.kind === "none") {
      return
    }
    this.push(entries, "sound", "soundKind", this.labels.soundKind, this.soundKindName(sound.kind))
    // A hum at nought per cent is a silence with a name, and a nought-hertz pitch is not a pitch.
    this.push(entries, "sound", "soundVolume", this.labels.soundVolume, this.percentShown(sound.volume))
    this.push(entries, "sound", "soundPitch", this.labels.soundPitch, this.roundedShown(sound.pitchHz), "Hz")
    this.push(entries, "sound", "soundSrc", this.labels.soundSrc, sound.src)
  }

  /**
   * The phenomenon: each shape of the account, with its apparent size at the instant on show, then each
   * body of the interpretation, with the model it is drawn as and its size where it states one. A
   * reading has no shape of its own, and its bodies are all there is of it to see; without them the
   * strip told of the decor and nothing of what the recording is about.
   */
  private addPhenomena(entries: SummaryEntry[], sighting: Sighting, timeMs: number): void {
    for (const sourceId of sighting.timeline.sourceIds) {
      const shape = sighting.timeline.getInterpolatedShapeAt(timeMs, sourceId)
      const angular = shape?.angular
      const size = angular ? `${this.rounded(angular.widthDeg, 2)} × ${this.rounded(angular.heightDeg, 2)}°` : undefined
      this.push(entries, "phenomenon", `shape:${sourceId}`, this.said.read(shape?.title) ?? sourceId, size)
    }
    for (const body of sighting.interpretation?.bodies ?? []) {
      const width = body.track.find(key => key.sizeM?.widthM !== undefined)?.sizeM?.widthM
      const model = body.model.id ?? body.model.url?.replace(/^.*\//, "")
      this.push(entries, "phenomenon", `body:${body.id}`, this.said.read(body.title) ?? body.id,
        [model, width !== undefined ? `${this.rounded(width, 2)} m` : undefined].filter(Boolean).join(", "))
    }
  }

  /** What to call a decor object with no name of its own — the same "{kind} {n}" fallback the
   * recorder's picker uses, so a chip and the picker never name the same building differently. */
  private decorLabel(decor: DecorObject): string {
    return this.said.read(decor.title) ?? this.decorKindName(decor.kind)
  }

  private decorKindName(kind: DecorKind): string {
    switch (kind) {
      case "building": return this.labels.decorBuilding
      case "tree": return this.labels.decorTree
      case "shrub": return this.labels.decorShrub
      case "animal": return this.labels.decorAnimal
      case "bridge": return this.labels.decorBridge
      case "wire": return this.labels.decorWire
      case "crop": return this.labels.decorCrop
      case "terrace": return this.labels.decorTerrace
      case "mound": return this.labels.decorMound
      case "wall": return this.labels.decorWall
      case "streetlight": return this.labels.decorStreetlight
      case "trafficlight": return this.labels.decorTrafficLight
      case "peak": return this.labels.decorPeak
      case "crossing": return this.labels.decorCrossing
      case "roadsign": return this.labels.decorRoadSign
      case "lamp": return this.labels.decorLamp
      case "vehicle": return this.labels.decorVehicle
      case "aircraft": return this.labels.decorAircraft
      case "ship": return this.labels.decorShip
      default: return this.labels.decorObserver
    }
  }

  private decorSideName(side: DecorSide | undefined): string | undefined {
    switch (side) {
      case "front": return this.labels.decorSideFront
      case "behind": return this.labels.decorSideBehind
      case "left": return this.labels.decorSideLeft
      case "right": return this.labels.decorSideRight
      case "front-left": return this.labels.decorSideFrontLeft
      case "front-right": return this.labels.decorSideFrontRight
      case "behind-left": return this.labels.decorSideBehindLeft
      case "behind-right": return this.labels.decorSideBehindRight
      default: return undefined
    }
  }

  private precipitationName(type: PrecipitationType): string {
    switch (type) {
      case "rain": return this.labels.precipitationRain
      case "snow": return this.labels.precipitationSnow
      case "hail": return this.labels.precipitationHail
      default: return this.labels.precipitationNone
    }
  }

  private soundKindName(kind: SoundKind): string {
    switch (kind) {
      case "hum": return this.labels.soundHum
      case "whistle": return this.labels.soundWhistle
      case "rumble": return this.labels.soundRumble
      case "crackle": return this.labels.soundCrackle
      default: return this.labels.soundNone
    }
  }
}
