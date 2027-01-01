import { MapBackdrops } from "../modules/providers/terrain/MapBackdrops.js"
import type { MapBackdrop } from "../render/MapBackdrop.js"
import { TouchHold } from "./TouchHold.js"
import { PointMenu } from "./PointMenu.js"
import { QuantityElement } from "./QuantityElement.js"
import { TimeSpan } from "../engine/model/TimeSpan.js"
import { LensGhosts, type LensStateJson } from "../engine/instrument/LensGhost.js"
import { BasisInputElement, type BasisEntry, type BasisSourceMessages, type SourceChoices } from "./BasisInputElement.js"
import type { ValueSource } from "../engine/persistence/Provenance.js"
import { PlayerIcons } from "./PlayerIcons.js"
import { RecordingText } from "../engine/persistence/RecordingText.js"
import type { NumberRange } from "../engine/persistence/Provenance.js"
import { Provenance } from "../engine/persistence/Provenance.js"
import { CompactTabs } from "./CompactTabs.js"
import { setupCloudEditor } from "./CloudEditor.js"
import { Icons } from "./Icons.js"
import { WindowClose } from "./WindowClose.js"
import { SectionFolds } from "./SectionFolds.js"
import { ColumnResize } from "./ColumnResize.js"
import { WitnessErrorView } from "./WitnessErrorView.js"
import { CandidatesView } from "./CandidatesView.js"
import { HvsElement, type HvsInput } from "./HvsElement.js"
import { PoherAccountFacts } from "../engine/witness/PoherSelfCheck.js"
import type { InterpretationJson } from "../engine/interpretation/Interpretation.js"
import { PoherAnswers, PoherMatrix } from "../engine/witness/PoherMatrix.js"
import type { PoherFacts } from "../engine/witness/PoherMatrix.js"
import { BodyConfrontation } from "../engine/interpretation/BodyConfrontation.js"
import { TimelineTracks } from "./TimelineTracks.js"
import { SceneFieldOverlay } from "./SceneFieldOverlay.js"
import type { TimelineSpan, TimelineTrack } from "./TimelineTracks.js"
import { AroundPanel } from "./AroundPanel.js"
import { CropsPanel } from "./CropsPanel.js"
import { MapsPanel } from "./MapsPanel.js"
import type { ObserverMapImage } from "../engine/model/ObserverMaps.js"
import { StatedMaps } from "../modules/providers/terrain/StatedMap.js"
import type { ValuePanelHost } from "./ValueBasis.js"
import { EventsPanel } from "./EventsPanel.js"
import { RecordingEvents } from "../engine/events/RecordingEvents.js"
import { RecordingActors, type ActorIssue, type ActorKind } from "../engine/events/RecordingActors.js"
import type { RecordingEventJson } from "../engine/events/RecordingEvent.js"
import type { BodyEditor } from "./BodyEditor.js"
import { SKY_EVENT_SOURCES } from "../modules/sky-events/skyEventSources.js"
import { SkyEventKinds } from "../modules/sky-events/SkyEventKind.js"
import { DECOR_PARAMETER_TEXTS } from "../engine/model/messages/DecorParameterTexts.js"
import { Messages, type MessageCatalog } from "../i18n/MessageCatalog.js"
import { AddMenu } from "./AddMenu.js"
import type { AddMenuKind } from "./AddMenu.js"
import { SurroundingsPlanter } from "./SurroundingsPlanter.js"
import { MessageStyle } from "./MessageStyle.js"
import { SceneryDates } from "./SceneryDates.js"
import type { SurroundingsProvider } from "../render3d/terrain/SurroundingsProvider.js"
import { ParameterForm, ParameterTarget } from "./ParameterForm.js"
import type { PositionPlace } from "./ParameterForm.js"
import type { PositionFrame, PositionReference, SaidPosition } from "../engine/model/SaidPosition.js"
import { DecorParameterSets } from "../engine/model/DecorParameterSets.js"
import { FacadeWindows } from "../engine/model/FacadeLayout.js"
import type { FacadeWindow, FacadeWindowPlace } from "../engine/model/Decor.js"
import { DecorBase } from "../engine/model/DecorBase.js"
import { DecorInterest } from "../engine/model/DecorInterest.js"
import type { DecorBaseContext } from "../engine/model/DecorBase.js"
import { DecorBaseParameterSets } from "../engine/model/DecorBaseParameterSets.js"
import { ElementList } from "./ElementList.js"
import { ParameterTexts, type ChoiceParameter, type ParameterHolder } from "../engine/interpretation/Parameters.js"
import type { SightingFileEditor } from "./SightingFileEditor.js"
import type { JsonPath } from "./JsonPaths.js"
import { NumberFields } from "./NumberFields.js"
import type { BodyJson, BodyKeyframe } from "../engine/interpretation/Interpretation.js"
import { BLUR_RADIUS_UNIT } from "../render/CanvasRenderer.js"
import { SightingFetch, SightingFetchError } from "../engine/net/SightingFetch.js"
import { OpenFiles } from "../engine/net/OpenFiles.js"
import { ShareDialogElement, type ShareSubject } from "./ShareDialogElement.js"
import type { ShareMessages } from "./messages/ShareMessages.js"
import { AppLocation } from "./AppLocation.js"
import { FormatVersion, FormatVersionError } from "../engine/persistence/FormatVersion.js"
import { NARRATIVE_SOURCES } from "../modules/providers/narrative/narrativeSources.js"
import { SightingAssessments } from "./SightingAssessments.js"
import { SightingHypotheses } from "./SightingHypotheses.js"
import { NarrativeError } from "../engine/narrative/NarrativeError.js"
import { DraftPatch } from "../engine/narrative/DraftPatch.js"
import { DraftRecording } from "../engine/narrative/DraftRecording.js"
import { NARRATIVE_READINGS_EVENT, NARRATIVE_TITLE_EVENT, NarrativeMediaTypes, type NarrativeAttachment, type NarrativeDraft, type NarrativeLookups, type NarrativeProgress, type NarrativeProvider } from "../engine/narrative/NarrativeProvider.js"
import type { Basis } from "../engine/persistence/Provenance.js"
import { html, css } from "./sightingEditorTemplate.js"
import { SightingSummary } from "./SightingSummary.js"
import type { SummaryEntry, SummaryGroup } from "./SightingSummary.js"
import { UfoElement, registerUfo } from "./UfoElement.js"
import { TimelineMarks } from "./TimelineMarks.js"
import type { TimelineMark } from "./TimelineMarks.js"
import { SceneElement, registerScene, SCENE_ELEMENT_NAME, SATELLITES_CHANGE_EVENT, FIREBALLS_CHANGE_EVENT, REFERENCES_CHANGE_EVENT, AIRCRAFT_CHANGE_EVENT } from "./SceneElement.js"
import type { AircraftFlightView } from "./SceneElement.js"
import { SceneCredits } from "./SceneCredits.js"
import { AircraftFlightsPanel } from "./AircraftFlightsPanel.js"
import type { SatellitePass } from "../engine/astronomy/SatellitePasses.js"
import { Recorder } from "../engine/record/Recorder.js"
import { RafSamplingClock } from "../engine/record/SamplingClock.js"
import { createShape, moveShapeTo } from "../engine/shape/Shape.js"
import { ShapeModel } from "../engine/shape/ShapeModel.js"
import { ApparentSize } from "../engine/shape/ApparentSize.js"
import { CaseFile } from "../engine/persistence/caseJson.js"
import { EdtfDateField } from "./EdtfDateField.js"
import { register as registerProviderSettings } from "./ProviderSettingsElement.js"
import type { ProviderSettingsElement } from "./ProviderSettingsElement.js"
import { ObserverProviders } from "../engine/observer/ObserverProviders.js"
import { register as registerPopoverPicker } from "./PopoverPickerElement.js"
import type { PopoverPickerElement, PickerNode } from "./PopoverPickerElement.js"
import { DATE_INPUT_ELEMENT_NAME, register as registerDateInput } from "./DateInputElement.js"
import { QuantityInputElement } from "./QuantityInputElement.js"
import { MediaMetadataElement } from "./media/MediaMetadataElement.js"
import { CasePages, type UnreadPage } from "../engine/narrative/CasePages.js"
import { INPUT_FILE_ELEMENT_NAME, InputFileElement, register as registerInputFile, type InputFilePick } from "./InputFileElement.js"
import { DURATION_INPUT_ELEMENT_NAME, register as registerDurationInput } from "./DurationInputElement.js"
import { POSITION_INPUT_ELEMENT_NAME, register as registerPositionInput } from "./PositionInputElement.js"
import type { PositionChange, PositionInputElement } from "./PositionInputElement.js"
import type { DurationInputElement } from "./DurationInputElement.js"
import type { DateInputElement } from "./DateInputElement.js"
import type { SightingTime } from "../engine/model/Sighting.js"
import { ImageProjection } from "../engine/instrument/ImageProjection.js"
import { ObserverAge } from "../engine/model/ObserverAge.js"
import { INSTRUMENTS, Instruments } from "../engine/instrument/Instrument.js"
import type { Instrument, InstrumentCategory, RecordingMedium } from "../engine/instrument/Instrument.js"
import { Thermal, type ThermalDisplay } from "../engine/instrument/Thermal.js"
import { LightRigs } from "../engine/model/LightRig.js"
import { DARK_SKY_LIMITING_MAGNITUDE, MeteorShowers } from "../engine/astronomy/MeteorShowers.js"
import { Comets } from "../engine/astronomy/Comets.js"
import { Filters } from "../engine/instrument/Filter.js"
import type { Filter } from "../engine/instrument/Filter.js"
import { LunarDisc } from "../engine/astronomy/LunarDisc.js"
import { RedMoon } from "../engine/astronomy/RedMoon.js"
import { SolarEclipse } from "../engine/astronomy/SolarEclipse.js"
import { Novae } from "../engine/astronomy/Novae.js"
import type { OutburstAppearance } from "../engine/astronomy/Novae.js"
import { Sporadics } from "../engine/astronomy/Sporadics.js"
import { Satellites } from "../engine/astronomy/Satellites.js"
import { ReentryArchive } from "../engine/astronomy/ReentryArchive.js"
import { FireballArchive } from "../engine/astronomy/FireballArchive.js"
import type { FireballSighting } from "../engine/astronomy/FireballArchive.js"
import type { ReentryCandidate } from "../engine/astronomy/ReentryArchive.js"
import { IceHalos } from "../engine/atmosphere/IceHalos.js"
import { Rainbows } from "../engine/atmosphere/Rainbows.js"
import type { BowForm } from "../engine/atmosphere/Rainbows.js"
import type { HaloForm } from "../engine/atmosphere/IceHalos.js"
import { computeBodyPosition, computeMoonPhase } from "../engine/astronomy/CelestialPositions.js"
import { NightSkyBrightness } from "../engine/atmosphere/NightSkyBrightness.js"
import { LIGHT_POLLUTION_SOURCES } from "../modules/providers/light-pollution/lightPollutionSources.js"
import type { LightPollutionLookup, LightPollutionProvider } from "../engine/atmosphere/LightPollutionProvider.js"
import { LimitingMagnitude } from "../engine/instrument/LimitingMagnitude.js"
import { DEEP_STAR_CATALOG_MAGNITUDE_LIMIT } from "../render3d/StarCatalog.js"
import { visibleMagnitudeLimit } from "../render3d/skyColors.js"
import { StarsBetweenWords } from "./StarsBetweenWords.js"
import type { ShapeGroupJson } from "../engine/model/Timeline.js"
import type { CometAppearance } from "../engine/astronomy/Comets.js"
import { SkyGlowVisibility } from "../engine/astronomy/SkyGlowVisibility.js"
import { GlowMapFile } from "../engine/astronomy/GlowMapFile.js"
import { DecorEdits } from "../engine/model/DecorEdits.js"
import { DecorHistory } from "./DecorHistory.js"
import { resolveDecorPlacementAt } from "../engine/model/Decor.js"
import { DecorRoads } from "../engine/model/DecorRoads.js"
import { SaidPositions } from "../engine/model/SaidPosition.js"
import { SightingShapes } from "../engine/persistence/SightingShapes.js"
import { IdentityGuard, type IdentityFinding } from "../engine/persistence/IdentityGuard.js"
import type { Appearance, PolygonShape, Shape, ShapeBounds, ShapePresetId } from "../engine/shape/Shape.js"
import type { ShapeState } from "../engine/model/Keyframe.js"
import { ShapeHandles, ShapeGroup, MIN_SHAPE_SIZE, MIN_POLYGON_VERTICES, ROTATE_HANDLE_OFFSET } from "../engine/shape/ShapeHandles.js"
import type { HandleId, ResizeAxis } from "../engine/shape/ShapeHandles.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import { fromSightingJson, plainSightingJson, toSightingJson } from "../engine/persistence/sightingJson.js"
import { DEFAULT_ICE_CRYSTAL_ALIGNMENT, DEFAULT_PRECIPITATION_BOUNCE, DEFAULT_PRECIPITATION_SIZE, DEFAULT_RARE_ICE_CRYSTALS, DEFAULT_SNOW_ACCUMULATION, DEFAULT_HAIL_ACCUMULATION, GROUND_SETTINGS, puddleCoverage } from "../engine/model/Weather.js"
import type { PrecipitationType, Weather } from "../engine/model/Weather.js"
import type { People } from "../engine/model/People.js"
import type { Account } from "../engine/model/Account.js"
import type { DecorKind, DecorObject } from "../engine/model/Decor.js"
import type { SizeBasis } from "../engine/shape/SizeEstimate.js"
import { geoToLocalMeters, localMetersToGeo } from "../render3d/terrain/GeoProjection.js"
import type { RecordingSource } from "../engine/model/RecordingSource.js"
import { sortedMilestones } from "../engine/model/Milestone.js"
import { DEFAULT_REFERENCE_FOV_DEG, DEFAULT_REFERENCE_OPACITY, REFERENCE_INLINE_WARNING_BYTES } from "../engine/model/Reference.js"
import type { PictureLandmark, ReferenceKind, ReferenceRegistration, ReferenceVideoClip, SceneReference } from "../engine/model/Reference.js"
import type { InvestigatorTrace } from "../engine/model/Trace.js"
import type { TraceImportResult } from "../engine/interop/TraceImport.js"
import type { PictureRegistration } from "../engine/reference/PictureRegistration.js"
import { ReferenceTimeline } from "../engine/reference/ReferenceTimeline.js"
import { FilmStocks } from "../engine/instrument/FilmStock.js"
import type { Sighting } from "../engine/model/Sighting.js"
import type { Vector3 } from "three"
import type { CanvasRenderer } from "../render/CanvasRenderer.js"
import type { PicturePoint } from "../engine/reference/PictureRegistration.js"
import type { PanoramaxPictures } from "../engine/reference/PanoramaxPictures.js"
import type { StreetPicture } from "../engine/reference/PanoramaxPictures.js"
import type { PictureFailure } from "../engine/reference/PictureFetch.js"
import type { GhostSearch } from "../engine/reference/GhostFinder.js"
import {
  DEFAULT_BUILDING_FLOORS,
  defaultWindows,
  canHoldObserver,
  decorModelOf,
  DEFAULT_DECOR_MODEL
} from "../engine/model/Decor.js"
import {
  sightingDurationMs,
  sightingDurationBlockedReason,
  resolveSoundAt,
  resolveWeatherAt,
  resolveObserverPoseAt
} from "../engine/model/Sighting.js"
import { WeatherInference } from "../engine/weather/WeatherInference.js"
import type { WeatherInferenceResult } from "../engine/weather/WeatherInference.js"
import { defaultWeatherProvider } from "../engine/weather/defaultWeatherProvider.js"
import type { WeatherProvider } from "../engine/weather/WeatherProvider.js"
import { defaultPlaceProvider } from "../engine/place/defaultPlaceProvider.js"
import { PLACE_SOURCES } from "../modules/providers/place/placeSources.js"
import { isRecordSource, WEATHER_SOURCES } from "../modules/providers/weather/weatherSources.js"
import { UPPER_AIR_SOURCES } from "../modules/providers/traffic/upperAirSources.js"
import { AIRCRAFT_SOURCES } from "../modules/providers/traffic/aircraftSources.js"
import { SourceCredentials } from "../engine/source/SourceCredentials.js"
import { SOUND_KINDS } from "../engine/model/Sound.js"
import type { SightingSound, SoundKind } from "../engine/model/Sound.js"
import { ELEVATION_SOURCES, IMAGERY_SOURCES } from "../modules/providers/terrain/terrainSources.js"
import { PLACE_MESH_SOURCES, PlaceMeshSources } from "../modules/providers/terrain/placeMeshSources.js"
import { PlaceMeshHides } from "../engine/model/PlaceMeshHides.js"
import { DECOR_MODEL_SOURCES } from "../modules/models/decorModelSources.js"
import { ModelCatalogues } from "../modules/models/ModelCatalogues.js"
import { ModuleRegistry } from "../modules/ModuleRegistry.js"
import { ModuleAddress } from "../modules/ModuleAddress.js"
import { ModelPicker } from "./ModelPicker.js"
import type { ModelParameters } from "../engine/model/DecorTraits.js"
import { DecorTraits } from "../engine/model/DecorTraits.js"
import type { DecorModelEntry, DecorModelProvider } from "../render3d/decor/DecorModelProvider.js"
import { DecorSystem } from "../render3d/DecorSystem.js"
import { GroundElevation } from "../render3d/terrain/ElevationProvider.js"
import { TimeZones } from "../engine/time/TimeZones.js"
import { dataSourceById } from "../engine/source/DataSource.js"
import { RecordingExport, type ExportMode } from "./RecordingExport.js"
import { SnapshotRefreshError, SnapshotsPanel } from "./SnapshotsPanel.js"
import { SectionFilePanel } from "./SectionFilePanel.js"
import { SnapshotGroups, RecordingSections, type Snapshots, type SnapshotGroupName, type RecordingSectionName, type DecorSurvey } from "../engine/model/Snapshots.js"
import { LiveScenery } from "../render3d/terrain/LiveScenery.js"

/** What the question asked once the scenery has come offers to keep: a group of data asked of sources, or the objects of the survey. */
type KeepOfferItem = SnapshotGroupName | "decor"
import { SnapshotAnnexes } from "../render3d/terrain/snapshot/SnapshotAnnexes.js"
import type { SnapshotSources } from "../render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import { defaultCropProvider, defaultRailwayProvider, defaultRoadProvider, defaultWaterProvider } from "../render3d/terrain/defaultTerrainProviders.js"
import type { DataSource } from "../engine/source/DataSource.js"
import type { PlaceMatch, PlaceProvider } from "../engine/place/PlaceProvider.js"
import { sightingTimeToDate } from "../engine/astronomy/CelestialPositions.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { SaidTexts, type SaidText } from "../engine/model/SaidText.js"
import { SightingTags } from "./messages/TagNames.js"
import { TIME_ZONE_SOURCES } from "../modules/providers/time-zone/timeZoneSources.js"
import type { TimeZoneProvider } from "../engine/time/TimeZoneProvider.js"
import { loadSceneNames, loadTagNames, SIGHTING_EDITOR_MESSAGES, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import { SceneNaming } from "./messages/SceneNames.js"
import { HintElement } from "./HintElement.js"
import { HelpPopover } from "./HelpPopover.js"
import { PlaceholderFields } from "./PlaceholderFields.js"
import { FieldQualifier } from "./FieldQualifier.js"
import { AccountEvaluationFields } from "./AccountEvaluationFields.js"
import { ReportedBeings } from "../engine/interpretation/ReportedBeings.js"
import type { UfoLanguage } from "./messages/index.js"
import type { SightingEditorMessages } from "./messages/SightingEditorMessages.js"
import { SummaryDescription } from "./SummaryDescription.js"
import { InterpretationKinds } from "../modules/interpretations/InterpretationKind.js"
import { InterpretationRegistry } from "../modules/interpretations/interpretationSources.js"
import { LightPollutionAround } from "../engine/atmosphere/LightPollutionAround.js"
import { LightPollutionTrack, type WayPoint } from "../engine/atmosphere/LightPollutionTrack.js"
import { WitnessLinks, type CaseObservations } from "../engine/model/WitnessLinks.js"

/** Asks the case's editor to open another observation of the case, by the id of the event listing it: `detail.id`. */
export const CASE_OBSERVATION_EVENT = "caseobservation"

/** Hides nothing from a hit test: an occluded shape is still the author's to select, unlike a
 * reader's hover (see UfoElement.shapeAt's own default). */
const EMPTY_SOURCE_IDS: ReadonlySet<string> = new Set()

registerUfo()
registerScene()
ShareDialogElement.register()
MediaMetadataElement.register()
QuantityInputElement.register()

const DEFAULT_SHAPE_SIZE = { width: 48, height: 28 }
/** How long a tuned sound keeps playing after the last edit to it — long enough to judge the
 * timbre against what was heard, short enough that a hum doesn't follow the observer around the
 * rest of the editor. Playback itself is unaffected: this only bounds the preview that plays while
 * paused (see UfoElement.previewSound). */
const SOUND_PREVIEW_MS = 2500

/** The least a body's frame spans on the canvas, px, so its handles stay apart — see bodyCanvasBounds. */
const MIN_BODY_FRAME_PX = 40
/** How far inside the picture's edge a frame's handles are kept, for the pointer to land on them: a handle's half width and a margin. */
const REACH_INSET_PX = 10
/** The room the rotation handle takes above a frame's top edge (ShapeHandles' own offset, with the handle). */
const ROTATE_REACH_PX = 30

/** Where a new body stands along its shape's line of sight when the scene draws that shape at no
 * particular distance: close enough to be looked over before it is sent out to where it belongs,
 * which is how an author works (the user's own instruction). */
const DEFAULT_NEW_BODY_DISTANCE_M = 10

/** How long a date/place edit must settle before the weather record is looked up again. Long
 * enough that typing a latitude digit by digit is one request, not six — the values it asks about
 * only become meaningful once the field is finished anyway. */
const WEATHER_LOOKUP_DEBOUNCE_MS = 600

/** How long a coordinate edit must settle before the place name is re-derived from it. Longer than
 * the weather's: this one asks Nominatim, which asks not to be polled (see its provider), and a
 * latitude typed digit by digit passes through several perfectly real places on the way. */
const PLACE_REVERSE_DEBOUNCE_MS = 900

/** Below this, a coordinate change is the same spot — the ~11 m a fourth decimal of latitude buys,
 * which is finer than any place name is. Keeps a re-render or a rounding write from asking again. */
const SAME_PLACE_DEG = 0.0002
/** A degree of latitude, in metres, for how wide a place a search found is (see sayPlaceFound). */
const METRES_PER_DEGREE = 111320
/** A place found wider than this is an area (a town, a plateau, a road), and not a spot where the observer stood: a farm, a house. */
const SPOT_EXTENT_M = 300
/** How far the place of an observation and its witness may be from each other and still be told as one spot: that of a coordinate of four decimals. */
const ONE_SPOT_M = 12
/** How far a witness may be moved from a place that is not where they stood, and it still be the place of what they saw. */
const PLACE_REACH_M = 1000

/** Same restraint as the reverse lookup, and for the same reason: a latitude typed digit by digit
 * would otherwise fetch a tile per keystroke. */
const GROUND_ELEVATION_DEBOUNCE_MS = 900

/** Sirius, and so the faintest threshold at which the word "star" still promises anything: under a
 * sky this bright, nothing in the catalogue clears it and the line says so instead of offering a
 * depth of minus three. */
const BRIGHTEST_STAR_MAGNITUDE = -1.46

/** How far a declared legal time zone may sit from its own longitude's solar time before the
 * recording is stating something no country has ever done. China's western edge, the widest real
 * case, is about 3 h — see updateUtcOffsetValidity on why this errs so far toward silence. */
const MAX_LEGAL_SOLAR_OFFSET_GAP_HOURS = 3
/** Mouse-drag-to-look sensitivity for the "landscape drag" — see beginCameraDrag. A full drag
 * across the canvas's own 640px internal width is ~130deg, a reasonable full sweep without being
 * so twitchy that fine-tuning a heading/pitch by hand becomes fiddly. */
const CAMERA_DRAG_DEG_PER_PX = 0.2
/** How far a decor object's heading turns per canvas pixel its rotation handle is dragged: a
 * heading wants the whole circle within a few drags, unlike the fine sweep of the view. */
const DECOR_ROTATE_DEG_PER_PX = 0.5
/** How far, in canvas pixels, a press may wander and still be a click rather than the start of a
 * drag of the view — a click on a decor object selects it, a drag turns the view. */
const CAMERA_DRAG_CLICK_TOLERANCE_PX = 3
/** How close two fields have to be to count as the same one, degrees. Only ever used to tell a
 * field NOBODY STATED — one this recorder wrote from an instrument's own optics — from one somebody
 * meant, so that changing the instrument may retune the first and must never touch the second. */
const SAME_FIELD_EPSILON_DEG = 0.01

/** A standing observer's eye height, the same 1.6 m SceneRenderer puts the camera at — what a pitch
 * towards a decor object has to be measured FROM (see lookAtDecor). */
const EYE_HEIGHT_M = 1.6

/** Half the length of the pass a freshly added aircraft flies, and the speed it flies it at —
 * 250 m/s is 900 km/h, an airliner's cruise. Together they give the crossing its own real duration
 * (32 s over 8 km), independent of how long the recording happens to be. */
const AIRCRAFT_PASS_HALF_LENGTH_M = 2000
const AIRCRAFT_CRUISE_M_PER_S = 250

const ARROW_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"])
/** How far an arrow key walks the observer forward or back, metres (a stride), and turns them, degrees: tenfold with Shift. See walkOrTurn. */
const WALK_STEP_M = 1
const TURN_STEP_DEG = 5
const STEP_SHIFT_FACTOR = 10
/** Px per arrow-key press, for both moving and resizing the selected shape — see
 * moveOrResizeSelectedShape. Small enough for fine nudges, still visible in one press. */
const ARROW_KEY_STEP_PX = 4
/** How far, in screen pixels, a press may stray and still be a click (see SightingEditorElement.pressOnSelected). */
const CLICK_SLOP_PX = 3
/** How far an arrow key turns the selected body round the observer or raises it, degrees: tenfold with Shift. See moveSelectedBody. */
const BODY_KEY_STEP_DEG = 1
const DEFAULT_SOURCE_ID = "ufo-1"
const DEFAULT_APPEARANCE: Appearance = { presetId: "oval", color: "#39ff14", transparency: 0, haloScale: 1.5, blur: 0, brightness: 0 }

/** What the pointer is currently over on the canvas, as written to its own `data-cursor`
 * attribute — the canvas's contents are drawn, not DOM, so only script can hit-test them, but
 * every one of these names is turned into an actual cursor by a plain CSS rule (see
 * ufoTemplate's own canvas[data-cursor] block) rather than by assigning style.cursor here. */
/** What the canvas edits — see SightingEditorElement.canvasMode. */
type CanvasMode = "picture" | "shape" | "body" | "decor" | "scene"

/**
 * What a frame of handles on the picture edits. A body and a decor object are framed, sized and
 * turned the same way (see beginFrameDrag); they differ in what the numbers are written to, and in
 * what turning means: a body has a heading, a pitch and a roll, a decor object only a heading.
 */
interface FrameTarget {
  /** The frame on the canvas, in canvas pixels, when the thing is on the picture. */
  bounds(): ShapeBounds | undefined
  /** What it is sized at now, and how it is turned now, or nothing while it cannot be edited. */
  reading(): { sizeM: { widthM: number; lengthM: number; heightM: number }; attitude: { headingDeg: number; pitchDeg: number; rollDeg: number } } | undefined
  resize(sizeM: { widthM: number; lengthM: number; heightM: number }): void
  turnTo(attitude: { headingDeg: number; pitchDeg: number; rollDeg: number }): void
  /** Degrees of turn per canvas pixel dragged on the rotation handle. */
  rotateDegPerPx: number
  /** Where its handles stand when the frame is not the upright rectangle of bounds (a decor object's box as the projection bends it),
   * in canvas pixels; the rectangle's own when undefined. */
  handlePoints?(): Record<HandleId, { x: number; y: number }> | undefined
}

/** A frame drawn as the edges of a box the picture's projection bends, with the points its handles stand on, in canvas pixels. */
interface CanvasFrameOutline {
  edges: Array<{ points: Array<{ x: number, y: number }>, hidden: boolean }>
  handles: Record<HandleId, { x: number; y: number }>
}
type CanvasCursor = "record" | "select" | "move" | "vertex" | "pan" | "panning" | "landmark" | "rotate" | `resize-${ResizeAxis}`

/** Best-effort reverse mapping from a recorded/loaded shape back to a preset id, so the preset
 * buttons' pressed-state stays honest after scrubbing to or selecting a shape. Every polygon —
 * whether freshly created from the "Polygon" preset, reshaped via vertex editing, or loaded from
 * older data that still has the former fixed "Saucer"/"Triangle" presets' own 8/3-point geometry
 * — maps to "polygon" now that those presets are gone; this never affects color/transparency/
 * haloScale syncing, only which preset button highlights. */
function presetIdForShape(shape: Shape): ShapePresetId {
  return shape.kind === "oval" ? "oval" : "polygon"
}

/**
 * Vanilla Web Component (no framework/library) for authoring a sighting
 * recording: shape/appearance toolbar + drag-to-record, composing a nested
 * `<rr0-scene>` (see SceneElement) for the canvas — not a bare `<rr0-ufo>` —
 * so the shape being drawn is always seen against the sighting's own real
 * sky (computed live from whatever lat/lng/heading/date-time this editor's
 * own toolbar currently holds). This element already carries the heavier
 * authoring-only code (Recorder engine, SamplingClock, appearance toolbar),
 * so absorbing `<rr0-scene>`'s own three.js/astronomy-engine weight on top
 * is a deliberate, accepted trade-off — a page that only needs to *play* a
 * sighting (the common case: an rr0.org case dossier) should still embed
 * the much lighter `<rr0-ufo>` (or `<rr0-scene>` alone) directly, never this.
 *
 * `this.ufoElement` is the nested `<rr0-scene>`'s OWN `ufoElement` (reached
 * through, not a separate instance) — every existing shape-editing call site
 * below (canvas/pointer handling, timeline access, appearance painting)
 * keeps working unchanged, and since it's the exact same UfoElement/Sighting
 * instance the nested SceneElement itself reads from on every `timeupdate`,
 * an observer/time/appearance edit here reaches the sky with no separate
 * sync step needed.
 *
 * All wiring happens in the constructor (this element has no attribute/
 * connection dependency). The nested scene element is created via
 * `document.createElement` rather than left inline in the template markup —
 * see the comment at that call site for why an inline tag wouldn't be
 * upgraded yet at construction time.
 */
/**
 * How far the Sun has to be down before the sky line bothers asking about the Milky Way and the
 * zodiacal light at all.
 *
 * The end of civil twilight. Above it there is no answer worth stating — a reader does not need
 * telling that a two-in-the-afternoon sighting had no Milky Way in it, and a line that said so on
 * every daylight case in an archive would be read past rather than read.
 */
const GLOW_QUESTION_LIVE_BELOW_DEG = -6

/**
 * How dark the sky has to have got, in magnitudes per square arcsecond, before "there was nothing to
 * see" stops being about the sky and starts being about where the two planes were standing.
 *
 * Twenty-one, one short of a natural dark sky: the brightest of the Milky Way is 21.0 and the best
 * of the zodiacal cone is brighter still, so a sky at 21 has already taken the band and left only
 * the cone. Under it the sentence blames the sky, over it the sentence blames the geometry, and both
 * are worth telling apart — one is an argument about the night, the other about the date.
 */
const GLOW_NEEDS_SKY_MAG_PER_ARCSEC2 = 21

/** Which way a press on the selected decor object carries it — see SightingEditorElement.decorMoveAxis. */
type DecorMoveAxis = "ground" | "east" | "north" | "up"

/** What a source picker needs to offer the recording's own file as a source (see SightingEditorElement.sourcePicker). */
interface FileChoice {
  /** The item of the Files group it links to. */
  item: string
  fromFile(): boolean
  setFromFile(fromFile: boolean): void
  label(): string
  where(): string
}

/** A passage of an interview that tells of a moment of the observation being edited (see SightingEditorElement.passages). */
export interface MomentPassage {
  /** The moment, in seconds since the recording's beginning, and as the interview's clock says it. */
  at: number
  clock: string
  /** The quotation, as it reads; and where it is from ("Reported in Interview of Q. B."). */
  said: string
  where: string
  /** Opens the passage in its interview. */
  open: () => void
}

export class SightingEditorElement extends HTMLElement {
  private readonly shadow: ShadowRoot
  private readonly sceneElement: SceneElement
  private readonly ufoElement: UfoElement
  private readonly recordButton: HTMLButtonElement
  private readonly samplingRateInput: HTMLInputElement
  /** The kinds of shape the "+" of the shapes adds (see AddMenu): an oval or a polygon, which a shape keeps — another kind is another shape. */
  private shapeAddMenu!: AddMenu
  private readonly colorInput: HTMLInputElement
  private readonly transparencyInput: HTMLInputElement
  private readonly haloScaleInput: HTMLInputElement
  private readonly blurInput: HTMLInputElement
  private readonly brightnessInput: HTMLInputElement
  private readonly blurBoundOutput: HTMLElement
  private readonly sourceSelect: HTMLSelectElement
  private readonly shapeTitleInput: HTMLInputElement
  /** What the witness said of the stars between the lights of the shape's group (see syncStarsBetween). */
  private readonly starsBetweenRow: HTMLElement
  private readonly starsBetweenSelect: HTMLSelectElement
  /** The shape's turn on the drawing, in degrees (BaseShape.angle, in radians). */
  private readonly shapeRotationInput: HTMLInputElement
  /** The observer's own reported size/distance for the selected shape — the pair that makes
   * its on-screen size computable instead of eyeballed (see ApparentSize/applySizeHypothesis).
   * apparentSizeOutput reads back what they actually produce. */
  private readonly utcOffsetInput: HTMLInputElement
  private readonly timeZoneSelect: HTMLSelectElement
  private readonly timeZoneWarning: HTMLElement
  /** Which service is asked what legal zone a place falls in — see TimeZoneProvider. */
  private readonly timeZoneProvider: TimeZoneProvider = TIME_ZONE_SOURCES[0].create()
  private timeZoneLookupTimer?: ReturnType<typeof setTimeout>
  /** The coordinates the last zone lookup was made for, so moving within the same spot doesn't
   * ask again — same guard as schedulePlaceReverse's own namedCoordinates. */
  private timeZoneLookedUpAt?: { lat: number; lng: number }
  /**
   * Whether the number is what the author stated, and the zone only follows it — a typed offset — rather than the zone
   * deciding the number, which is what a zone picked or stated in a recording does. A date edit then moves the zone to
   * another that still reads the number, instead of letting the number drift with the old zone's rules.
   */
  private offsetIsAuthors = false
  /** The zone the place was last found to be in: what a typed offset is matched to first, since it is the zone the observer was most likely on. */
  private placeZone?: string
  /** The zone this element filled in itself, as opposed to one the author picked. Only its own
   * answer may be replaced when the place moves — what the author states outranks what a service
   * infers, the same rule the weather follows, and without this marker the two are
   * indistinguishable. In memory only: a saved file records the zone, not who chose it. */
  private autoFilledTimeZone?: string
  private readonly timeZones = new TimeZones()
  /** Three readings of one relation, apparent = f(real, distance) — see applyDistance for the
   * rule that keeps them in step, and sizeLock for which one a reader has pinned. */
  private readonly apparentWidthInput: HTMLInputElement
  private readonly realWidthInput: HTMLInputElement
  private readonly objectDistanceInput: HTMLInputElement
  private readonly sizeLockSelect: HTMLSelectElement
  private readonly apparentSizeOutput: HTMLElement
  /** Where the only meters a recording can honestly produce are shown — see refreshRealSize. */
  private readonly realSizeOutput: HTMLElement
  private readonly clearDistanceHypothesisButton: HTMLButtonElement
  /** Where the shape is drawn right now and on what basis — see refreshDepth. */
  private readonly depthBasisOutput: HTMLElement
  private readonly addShapeButton: HTMLButtonElement
  private readonly deleteShapeButton: HTMLButtonElement
  private readonly contextMenu: HTMLElement
  private readonly contextGroupButton: HTMLButtonElement
  private readonly contextUngroupButton: HTMLButtonElement
  private readonly contextDuplicateButton: HTMLButtonElement
  private readonly contextBringToFrontButton: HTMLButtonElement
  private readonly contextSendToBackButton: HTMLButtonElement
  private readonly contextDeleteButton: HTMLButtonElement
  private readonly contextAddVertexButton: HTMLButtonElement
  private readonly contextDeleteVertexButton: HTMLButtonElement
  private readonly decorContextMenu: HTMLElement
  private readonly contextViewAccountButton: HTMLButtonElement
  /** The decor menu's "Observe from this window", on a window picked, or "Leave {building}", wherever the menu opens while the witness is in one. */
  private readonly contextWindowWitnessButton: HTMLButtonElement
  /** What that item does, worked out as the menu opens: the witness to this window of this building, or out of it (no place). */
  private contextWindowWitness?: { decorId: string, place?: FacadeWindowPlace }
  /** The "Masks ▸" flyout's own container — rebuilt fresh (refreshContextMasksSubmenu) every time
   * the decor context menu opens, see DecorObject.occludesSourceIds's own doc comment. */
  private readonly contextMasksSubmenu: HTMLElement
  private readonly contextWindowItems: HTMLElement
  private readonly labelContextMasks: HTMLElement
  // External playback row — see the constructor's ufoElement.showToolbar comment for why this
  // recorder drives its own controls instead of the nested ufo's overlaid ones.
  private readonly playPauseButton: HTMLButtonElement
  private readonly seekInput: HTMLInputElement
  private readonly previousMarkButton: HTMLButtonElement
  private readonly nextMarkButton: HTMLButtonElement
  private readonly timelineMarks: TimelineMarks
  private readonly timeStartLabel: HTMLElement
  private readonly timeEndLabel: HTMLElement
  private readonly durationInput: HTMLInputElement
  private portableReading = false
  private showsBodies = false
  /** Whether the bodies are drawn with the shapes beside them as outlines (see syncBodiesShown). */
  private readonly accountCompareInput: HTMLInputElement
  /** The duration, exact or as stated: its number always holds the length the simulation is played at. */
  private readonly durationElement: DurationInputElement
  private readonly exportButton: HTMLButtonElement
  private readonly optimizePlaybackInput: HTMLInputElement
  private readonly exportKmlButton: HTMLButtonElement
  private readonly exportGeoJsonButton: HTMLButtonElement
  /** The header's own Save: the same export as the File section's, the one way to keep what was done. */
  private readonly saveButton: HTMLButtonElement
  /** The recording's tracks under the scene, when laid out (see TimelineTracks). */
  private readonly timelineTracks: TimelineTracks
  private readonly tracksToggle: HTMLButtonElement
  /** What the field being edited sets, drawn over the scene (see SceneFieldOverlay), and which field that is. */
  private readonly sceneFieldOverlay: SceneFieldOverlay
  private activeSceneField?: string
  /** Whether the pictures were put on to show the opacity being edited, and are to go off with it. */
  private referencesShownForField = false
  /** When the scene's toggles and timeline, shown by a touch, go again. */
  private overlayTimer?: ReturnType<typeof setTimeout>
  /** The error model of the witness: each value's basis and law, the observer's conditions and Moon gauge (see WitnessErrorView). */
  private readonly witnessErrorView: WitnessErrorView
  /** The case's interviews, as a value's source may point at them (see interviewSources): none outside a case. */
  private saidInterviews?: SourceChoices["interviews"]
  /** The candidate explanations of the Summary section, and the variant on show (see CandidatesView). */
  private candidatesView?: CandidatesView
  /** The advanced fields of each section, held back where they are (see SectionFolds). */
  private readonly sectionFolds: SectionFolds
  /** The grip on the edge of the index of a group's sections (see SectionFolds.indexIn). */
  private readonly sectionIndexResize: ColumnResize
  /** The File group's account of the data frozen beside the recording, and what takes it at export. */
  private readonly snapshotsPanel: SnapshotsPanel
  /** The Files group's account of the recording's weather, kept inside it or beside it. */
  private readonly sectionFilePanel: SectionFilePanel
  private readonly eventsPanel: EventsPanel
  /** What was around the observer (see AroundPanel). */
  private readonly aroundPanel: AroundPanel
  /** What state the fields were in (see CropsPanel). */
  private readonly cropsPanel: CropsPanel
  /** The maps and images the recording brings to the witness's map (see MapsPanel). */
  private readonly mapsPanel: MapsPanel
  private readonly phenomenonEventsPanel: EventsPanel
  private readonly bodiesEventsPanel: EventsPanel
  /** The Files group's picker: the recording, then each annex (see refreshFileItems). */
  private readonly fileItemSelect: HTMLSelectElement
  /** Where a recording comes in: a file of the author's, or an address (see InputFileElement). */
  private readonly importInput: InputFileElement
  private readonly narrativeSourceRow: HTMLElement
  private readonly narrativeSettingsBox: HTMLElement
  /** The inputs the current provider's settings were rendered into, by setting id. */
  private narrativeSettingInputs = new Map<string, HTMLInputElement | HTMLSelectElement>()
  /** What the source of the air traffic has to say to the reader (see aircraftPicker). */
  private readonly aircraftStatus = Object.assign(document.createElement("span"), { className: "source-status" })
  /** The flights a record says were there, in the Sky group's tab of the aircraft. */
  private readonly aircraftFlights: AircraftFlightsPanel
  private aircraftFlightsShownAt = 0
  private readonly narrativeDraftButton: HTMLButtonElement
  private readonly narrativeStopButton: HTMLButtonElement
  private readonly narrativeStatus: HTMLElement
  private readonly narrativeReport: HTMLElement
  private readonly placeNameInput: HTMLInputElement
  /** Where the observer said they were, in their words (see SightingEvent.placeSaid). */
  private readonly placeSaidInput: HTMLInputElement
  private readonly labelPlaceSaid: HTMLElement
  /** What the last search asked, for the coordinates it found to say what they were found for (see sayPlaceFound). */
  private placeQuery = ""
  private readonly searchPlaceButton: HTMLButtonElement
  private readonly placeMatchRow: HTMLElement
  private readonly placeMatchSelect: HTMLSelectElement
  private readonly placeStatusText: HTMLElement
  /** Swappable for tests and for any embedder wanting a different geocoder — the element itself
   * only ever names the interface, same as for weather and terrain. */
  private placeProvider: PlaceProvider = defaultPlaceProvider()
  /** The candidates the last search returned, in the order the picker lists them. */
  private placeMatches: PlaceMatch[] = []
  /** Bumped per search so a slow answer to an old name can never land on a newer one. Shared with
   * the reverse lookup, which asks the same question the other way round. */
  private placeSearchToken = 0
  private placeReverseTimer?: ReturnType<typeof setTimeout>
  /** The coordinates the displayed name is known to describe — what tells a real move apart from
   * this element writing back the coordinates it just resolved (see applyPlaceMatch). */
  private namedCoordinates?: { lat: number; lng: number }
  /** Where the witness set off from when a recording brought its place's name, which may be some way off the place itself: a drive ends there. */
  private namedStart?: { lat: number; lng: number }
  private readonly latInput: HTMLInputElement
  private readonly lngInput: HTMLInputElement
  private readonly headingInput: HTMLInputElement
  /** The degree sign after the heading field, with the compass point it names: "° (SSE)". */
  private readonly headingUnit: HTMLElement
  private readonly pitchInput: HTMLInputElement
  private readonly rollInput: HTMLInputElement
  private readonly swayInput: HTMLInputElement
  /** What the picture was taken through, and what was on that glass — see Sighting.lens. */
  private readonly lensGlassSelect: HTMLSelectElement
  private readonly isoInput: HTMLInputElement
  private readonly filmStockSelect: HTMLSelectElement
  private readonly meteringSelect: HTMLSelectElement
  private readonly thermalGainSelect: HTMLSelectElement
  private readonly thermalLevelInput: HTMLInputElement
  private readonly thermalSpanInput: HTMLInputElement
  private readonly thermalPolaritySelect: HTMLSelectElement
  private readonly lensDropsInput: HTMLInputElement
  private readonly lensCondensationInput: HTMLInputElement
  private readonly lensDirtInput: HTMLInputElement
  private readonly lensShelteredInput: HTMLInputElement
  /** Whether the sky holds what the sources know of it (see Sighting.skySources). */
  private readonly skySourcesInput: HTMLInputElement
  /** See setCase. */
  private caseObservationChoices: ReadonlyArray<{ value: string, label: SaidText }> = []

  /**
   * The other observations of the case this one is edited in, by the id of the event listing each, with their titles: a witness of the scene
   * linked to theirs stands where their account has them (see WitnessLinks), and the decor offers them to link to. Set by the case's editor.
   */
  setCase(observations: CaseObservations | undefined, choices: ReadonlyArray<{ value: string, label: SaidText }>): void {
    this.caseObservationChoices = choices
    this.ufoElement.caseObservations = observations
    this.refreshDecorList()
    // The case's accounts arrive after the recording, and where they put its witnesses is the editor's, not an edit of the author's.
    if (!this.touched) this.markClean()
  }

  /** The playhead's step along the observer's way when the sky is read along it: 1 s is 30 m at motorway speed, a fraction of a reading's 450. */
  private static readonly LIGHT_POLLUTION_WAY_STEP_MS = 1000
  private readonly lightPollutionInput: HTMLInputElement
  private readonly lightPollutionStatusText: HTMLElement
  private readonly lightPollutionSourceRow: HTMLElement
  private readonly elevationInput: HTMLInputElement
  private readonly groundElevationOutput: HTMLElement
  /** The ground's own height above sea level at the current location, once it is known — what the
   * Altitude field is measured from (see applyGroundElevation). Undefined while it isn't known, and
   * then the field is a plain height above an unstated datum, exactly as it always was. */
  /**
   * Whether the weather SHOULD be read from records, as last decided — by the observer's own toggle,
   * or by what a loaded recording says (see syncWeatherOwnership). Deliberately distinct from the
   * checkbox's own state, which is this AND whether a lookup is possible at all: a sighting with no
   * date or no place shows it unchecked, because a ticked box there would claim a record is being
   * read when nothing has been asked. It ticks itself again the moment the sighting says enough,
   * without forgetting a observer who had turned it off.
   */
  private weatherFromRecords = true
  private groundElevationM?: number
  /** The coordinates groundElevationM was resolved for — the ground under a place doesn't move, so
   * it is asked once per place rather than on every observer edit. See scheduleGroundElevation for
   * the loop this ends. */
  private groundElevationFor?: { lat: number; lng: number }
  private groundElevationTimer?: ReturnType<typeof setTimeout>
  private groundElevationToken = 0
  private readonly obsTimeInput: HTMLInputElement
  private startDate!: DateInputElement
  private endDate!: DateInputElement
  private readonly obsEndTimeInput: HTMLInputElement
  private readonly observerIdInput: HTMLInputElement
  private readonly observerTitleInput: HTMLInputElement
  private readonly observerLastNameInput: HTMLInputElement
  private readonly observerFirstNamesInput: HTMLInputElement
  private readonly observerAgeInput: HTMLInputElement
  private readonly observerOccupationInput: HTMLInputElement
  private readonly accountSourceSelect: HTMLSelectElement
  /** What the evaluation methods read of the account beyond the fields above — see AccountEvaluationFields. */
  private readonly evaluationFields: AccountEvaluationFields
  private readonly accountUrlInput: HTMLInputElement
  private readonly labelAccountUrl: HTMLElement
  private readonly accountFollowedUpSelect: HTMLSelectElement
  private readonly sightingIdInput: HTMLInputElement
  private readonly descriptionInput: HTMLTextAreaElement
  private readonly tagsInput: HTMLInputElement
  private readonly cloudEditor: ReturnType<typeof setupCloudEditor>
  /** The Bodies part, loaded the first time it is opened — see loadBodyEditor. */
  private bodyEditor?: BodyEditor
  private bodyEditorLoading?: Promise<BodyEditor>
  /**
   * The parts of the Sky group made from the kinds the registry holds: the kinds of interpretation computed into bodies (see
   * InterpretationKind), then the kinds of events of the sky (see SkyEventKind). Each a tab and a panel made from the kind, its editor
   * loaded the first time it is opened (see loadSkyPartEditor). By `<category>:<key>`.
   */
  private readonly skyParts = new Map<string, SkyPart>()
  /** The File group's text editor, loaded the first time the group is opened — see loadFileEditor. */
  private fileEditor?: SightingFileEditor
  private fileEditorLoading?: Promise<SightingFileEditor>
  private readonly fileEditorHost: HTMLElement
  private readonly fileNote: HTMLElement
  private readonly fileAsk: HTMLDialogElement
  private readonly identityAsk: HTMLDialogElement
  private identityExportMode: ExportMode = "editable"
  /** Waiting to put the form's changes into the text, and the text's into the form — see syncFileEditor. */
  private fileSyncTimer?: ReturnType<typeof setTimeout>
  private fileApplyTimer?: ReturnType<typeof setTimeout>
  /**
   * The recording's text as the history last saw it: what the form said when the last step was written into
   * the File group's editor, whose own history is the undo. Undefined until the author first touches the form
   * (see armHistory), and again on loading another recording.
   */
  private historySnapshot?: string
  private historyTimer?: ReturnType<typeof setTimeout>
  /** Set after an undo or a redo, until the next real edit: the form may spell the text it was given
   * differently, and writing that spelling back into the editor would be a new step, and end the redo. */
  private historyAnswering = false
  private readonly undoButton: HTMLButtonElement
  private readonly redoButton: HTMLButtonElement
  private readonly labelFileGroup: HTMLElement
  private readonly cloudCoverInput: HTMLInputElement
  private readonly cloudDarknessInput: HTMLInputElement
  private readonly cloudBaseInput: HTMLInputElement
  private readonly precipitationTypeSelect: HTMLSelectElement
  private readonly precipitationDetails: Record<"precipitationSize" | "precipitationBounce" | "puddles" | typeof GROUND_SETTINGS[number], HTMLInputElement>
  private readonly precipitationIntensityInput: HTMLInputElement
  private readonly windDirectionInput: HTMLInputElement
  private readonly windSpeedInput: HTMLInputElement
  private readonly stormInput: HTMLInputElement
  private readonly weatherInferredInput: HTMLInputElement
  private readonly weatherSourceText: HTMLElement
  /** What else was in that sky — see refreshSkyCandidates. */
  private readonly skyCandidatesOutput: HTMLElement
  private readonly showMeteorButton: HTMLButtonElement
  private readonly showCometButton: HTMLButtonElement
  private readonly showNovaButton: HTMLButtonElement
  private readonly showSatelliteButton: HTMLButtonElement
  private readonly showFireballButton: HTMLButtonElement
  private readonly weatherSourceLink: HTMLAnchorElement
  /** Every field the weather record itself provides — the ones locked while it does, and the ones
   * whose edits write a keyframe while it doesn't. */
  private readonly weatherFields: (HTMLInputElement | HTMLSelectElement)[]
  /** Swappable for tests and for any embedder wanting a different record — the element itself only
   * ever names the interface, same as SceneRenderer does for terrain. Rebuilds the inference so a
   * provider set after construction is the one actually used. */
  private weatherInference = new WeatherInference(defaultWeatherProvider())
  private weatherLookupTimer?: ReturnType<typeof setTimeout>
  /** Bumped per lookup so a slow answer to an old date can never land on a newer one. */
  private weatherLookupToken = 0
  private weatherLookupPending = false
  /** The last answer, kept so the status line can be re-rendered (on a language change, on a
   * playhead move) without asking the record again. */
  private weatherLookupResult?: WeatherInferenceResult
  /** The seekable span the current weather track was laid out against — see
   * ensureWeatherTrackSpan for the freeze this catches. */
  private weatherTrackSpan?: number
  private readonly soundKindSelect: HTMLSelectElement
  private readonly soundVolumeInput: HTMLInputElement
  private readonly soundPitchInput: HTMLInputElement
  private readonly soundPitchValue: HTMLElement
  private readonly soundSrcInput: HTMLInputElement
  /** Every field the sighting's sound is read from — listened to as one, exactly like
   * weatherFields. */
  private readonly soundFields: (HTMLInputElement | HTMLSelectElement)[]
  /** The kind dropdown's options, kept so applyMessages can retranslate them: they're built from
   * SOUND_KINDS in script (see buildSoundKindOptions), not from markup with per-option ids. */
  private readonly soundKindOptions = new Map<SoundKind, HTMLOptionElement>()
  private soundPreviewTimer?: ReturnType<typeof setTimeout>
  /** Which instrument the sighting was made through — sighting data, not a view preference, and the
   * one control here that changes the geometry of every shape (see Instrument.ts). */
  private readonly instrumentSelect: PopoverPickerElement
  private readonly filterSelect: HTMLSelectElement
  /** The instrument looked through at the playhead, when it is not the recording's own (see ObserverPose.instrument). */
  private readonly poseInstrumentSelect: HTMLSelectElement
  private readonly labelPoseInstrument: HTMLElement
  private readonly labelFilter: HTMLElement
  /** What that instrument was SET to. Each writes the pose at the playhead, exactly as the
   * heading and the pitch do, and each is disabled when the device leaves nothing to set — see
   * syncOpticsFromInstrument. */
  private readonly focalLengthInput: HTMLInputElement
  private readonly labelFocalLength: HTMLElement
  /** What field a fixed lens takes in, read beside its millimetres — see syncOpticsFromInstrument. */
  private readonly focalFovOutput: HTMLOutputElement
  private readonly unitFocalLength: HTMLElement
  private readonly labelFNumber: HTMLElement
  private readonly labelExposure: HTMLElement
  private readonly labelFocusDistance: HTMLElement
  private readonly fNumberInput: HTMLInputElement
  private readonly exposureInput: HTMLInputElement
  private readonly focusDistanceInput: HTMLInputElement
  private readonly labelColor: HTMLElement
  private readonly labelTransparency: HTMLElement
  private readonly labelHalo: HTMLElement
  private readonly labelBlur: HTMLElement
  private readonly labelBrightness: HTMLElement
  private readonly labelShapeTitle: HTMLElement
  private readonly labelUtcOffset: HTMLElement
  private readonly labelApparentWidth: HTMLElement
  private readonly labelRealWidth: HTMLElement
  private readonly labelObjectDistance: HTMLElement
  private readonly labelSizeLock: HTMLElement
  private readonly labelSamplingRate: HTMLElement
  private readonly labelDuration: HTMLElement
  private readonly placeSourceRow: HTMLElement
  private readonly weatherSourceRow: HTMLElement
  /** Which entry of each registry is live — held here rather than read back off the pickers so
   * rebuilding the rows (a language change) can restore the selection. */
  private readonly chosenSourceId = new Map<string, string>()
  private readonly labelPlaceName: HTMLElement
  private readonly labelPlaceMatch: HTMLElement
  private readonly labelPosition: HTMLElement
  /** How the observer's place at the playhead was said, when not as degrees (see ObserverPose.saidPosition). */
  private observerSaid?: SaidPosition
  /** The way of saying it last shown, so that it is said again only when it changed. */
  private observerSaidShown?: string
  /** Where the observer stands, said as degrees or from a decor object; its fields are `latInput` and `lngInput`. */
  private readonly observerPosition: PositionInputElement
  private readonly labelHeading: HTMLElement
  private readonly labelPitch: HTMLElement
  private readonly labelRoll: HTMLElement
  private readonly labelSway: HTMLElement
  private readonly labelLightPollution: HTMLElement
  private readonly labelElevation: HTMLElement
  private readonly labelObservationTime: HTMLElement
  private readonly labelObservationEndTime: HTMLElement
  private readonly labelObserverId: HTMLElement
  private readonly labelObserverTitle: HTMLElement
  private readonly labelObserverLastName: HTMLElement
  private readonly labelObserverFirstNames: HTMLElement
  private readonly labelObserverAge: HTMLElement
  private readonly labelObserverBirth: HTMLElement
  private birthDate!: DateInputElement
  private perceptionSettings!: ProviderSettingsElement
  /** What the birth field says now: the date input only reports it by event, never back. */
  private birth?: SightingTime
  private readonly labelObserverOccupation: HTMLElement
  private readonly labelAccountSource: HTMLElement
  private readonly labelAccountFollowedUp: HTMLElement
  private readonly labelSightingId: HTMLElement
  private readonly labelDescription: HTMLElement
  private readonly labelNarrativeNote: HTMLElement
  /** The author's note to the assistant: read by a draft, never saved (see NarrativeRequest.note). */
  private readonly narrativeNoteInput: HTMLTextAreaElement
  private readonly labelNarrativeAttachments: HTMLElement
  private readonly narrativeAttachmentList: HTMLUListElement
  /** The documents handed over with the account: read by a draft, never saved, like the note. */
  private narrativeAttachments: File[] = []
  /** The addresses of pages holding the case, read by the provider itself (see NarrativeRequest.pages). */
  private narrativePages: string[] = []
  /** The pages the last draft had read by the site's reader (see CasePages): the assistant's own refusal of one of them is no news. */
  private narrativeReadPages: string[] = []
  /** The title of the first page the last draft had read (see CasePages.titleOf): the observation's title before the assistant's. */
  private narrativePageTitle: string | undefined
  /** The pages the site's reader should have read for the last draft and could not, with why (a site that did not answer in time). */
  private narrativeUnreadPages: UnreadPage[] = []
  /** What a draft in flight is doing, and since when: the status line says both, the time ticking. */
  private narrativeStep = ""
  private narrativeStartedAt = 0
  private narrativeTicker?: ReturnType<typeof setInterval>
  private readonly labelTags: HTMLElement
  private readonly wholeKeyframesInput: HTMLInputElement
  private readonly labelImportFile: HTMLElement
  /** Supply the source observation when editing a reading. Omit it for an observation. */
  set readingOf(account: SightingRecordingJson | undefined) {
    this.sceneElement.comparisonTimeline = account ? fromSightingJson(account).timeline : undefined
    this.portableReading = false
    this.syncCanvasMode()
  }

  get reading(): boolean {
    return this.sceneElement.comparisonTimeline !== undefined
  }

  private navigation?: { labels: string[], witness: boolean, author: string, choose: (index?: number) => void }

  /** Only a case can navigate to a sibling recording or create one. Index zero is the account. */
  set reconstructionChoices(choices: typeof this.navigation) {
    this.navigation = choices
    this.refreshReconstructions()
  }

  private refreshReconstructions(): void {
    const row = this.shadow.getElementById("reconstruction-row")!
    const select = this.shadow.getElementById("reconstruction") as HTMLSelectElement
    const choices = this.navigation
    row.hidden = !choices || this.showsBodies
    this.shadow.getElementById("label-reconstruction")!.textContent = this.messages.reconstructions
    const add = this.shadow.getElementById("add-reconstruction")!
    add.title = this.messages.addWitnessReading
    add.setAttribute("aria-label", this.messages.addWitnessReading)
    select.replaceChildren()
    select.disabled = !choices?.labels.length
    if (choices && !this.showsBodies) {
      choices.labels.forEach((label, index) => select.add(new Option(label, String(index + 1))))
      select.selectedIndex = -1
    }
    const m = this.messages
    const witness = choices?.witness ?? this.ufoElement.sighting.hasWitnessReading
    this.shadow.getElementById("phenomenon-intro")!.textContent = !this.showsBodies ? m.accountIntro
      : witness ? m.witnessIntro : choices?.author ? m.authorIntro.replace("{author}", () => choices.author) : m.readingIntro
    const compare = this.shadow.getElementById("account-compare-row")!
    const back = this.shadow.getElementById("back-to-account")!
    const linked = this.reading && !!choices
    const shapes = this.sceneElement.comparisonTimeline ?? this.ufoElement.sighting.timeline
    compare.hidden = !this.showsBodies || (!linked && !shapes.sourceIds.length)
    this.accountCompareInput.disabled = !shapes.sourceIds.length
    this.shadow.getElementById("compare-prefix")!.textContent = m.comparePrefix
    back.textContent = m.accountLink
    if (linked) back.setAttribute("href", "#account")
    else back.removeAttribute("href")
    row.parentElement!.hidden = row.hidden && compare.hidden
  }

  openBodies(): void {
    // Older self-contained recordings may already hold bodies alongside their shapes.
    if (!this.navigation && !this.reading && this.ufoElement.sighting.interpretation?.bodies.length) this.portableReading = true
    this.revealShapePanel()
  }

  /** The fields of the values a recording names by path (see ReadingFinding.path): what a reading may only move within what is known. */
  private static readonly FIELDS_OF_PATH: Record<string, readonly string[]> = {
    "time": ["obs-time", "obs-time-native"],
    "place.locations.0.lat": ["lat"],
    "place.locations.0.lng": ["lng"]
  }

  /**
   * Marks invalid the fields of the values a reading took beyond what is known of the account's (see ReadingCheck), each with why: their
   * group shows it in red, as for any field in error. Set by whoever holds the account (see CaseEditorElement); what was marked before and
   * is no longer is cleared, and nothing else of a field's own validity is touched.
   */
  markBeyondKnown(beyond: readonly { path: string, why: string }[]): void {
    for (const { field, title } of this.markedBeyondKnown) {
      field.removeAttribute("aria-invalid")
      if (title === null) field.removeAttribute("title")
      else field.setAttribute("title", title)
    }
    this.markedBeyondKnown = []
    for (const { path, why } of beyond) {
      for (const id of SightingEditorElement.FIELDS_OF_PATH[path] ?? []) {
        const field = this.shadow.getElementById(id)
        if (!field) continue
        this.markedBeyondKnown.push({ field, title: field.getAttribute("title") })
        field.setAttribute("aria-invalid", "true")
        field.setAttribute("title", why)
      }
    }
  }

  /**
   * Limits the fields of a reading to what is known of its account's values (see StatedValue.range): the date to its EDTF interval, the
   * latitude and the longitude to their least and greatest. The date's picker offers nothing beyond, and a value entered beyond is brought
   * back to the nearer bound before it is applied. What the bounds alone cannot say (the Sun the date, the place and the heading put
   * together) is for markBeyondKnown. None given, a field is free again.
   */
  setReadingBounds(bounds: { time?: string, hour?: (time: SightingTime) => SightingTime | undefined, lat?: NumberRange, lng?: NumberRange }): void {
    const date = this.shadow.querySelector<DateInputElement>('rr0-date-input[name="obs-time"]')
    const span = bounds.time ? TimeSpan.boundsOf(bounds.time) : undefined
    date?.setBounds(span ? { ...span, ...(bounds.hour ? { adjust: bounds.hour } : {}) } : undefined)
    for (const [id, range] of [["lat", bounds.lat], ["lng", bounds.lng]] as const) {
      const field = this.shadow.getElementById(id) as HTMLInputElement | null
      if (!field) continue
      this.numberBounds.set(field, range)
      field.min = range?.[0] != null ? String(range[0]) : ""
      field.max = range?.[1] != null ? String(range[1]) : ""
      if (!this.boundedFields.has(field)) {
        this.boundedFields.add(field)
        // Before whatever applies it: a listener of the target's capture runs first.
        const clamp = () => {
          const limits = this.numberBounds.get(field)
          const value = Number(field.value)
          if (!limits || field.value === "" || !Number.isFinite(value)) return
          const clamped = Math.min(Math.max(value, limits[0] ?? -Infinity), limits[1] ?? Infinity)
          if (clamped !== value) field.value = String(clamped)
        }
        field.addEventListener("change", clamp, { capture: true })
      }
    }
  }

  private readonly numberBounds = new WeakMap<HTMLInputElement, NumberRange | undefined>()
  private readonly boundedFields = new WeakSet<HTMLInputElement>()

  /** The fields markBeyondKnown marked, each with the title it had before. */
  private markedBeyondKnown: { field: HTMLElement, title: string | null }[] = []
  private readonly labelNarrativeSource: HTMLElement
  private readonly groupTabs: HTMLButtonElement[]
  private readonly groupPanels: HTMLElement[]
  private readonly paramSummary: HTMLElement
  /** Rebuilt on a language change, since the labels it holds are the ones it was made with. */
  /** What the summary's chips say, once the editor's words have come (see applyMessages): none before. */
  private paramSummaryBuilder?: SightingSummary
  /** What the summary last rendered, so the rebuild can be skipped when nothing it shows has
   * changed. onSelectionOrTimeChanged — where the refresh hangs — also runs on every playhead
   * tick during playback, and a summary is 75 fields wide: reading them is cheap, replacing the
   * DOM sixty times a second while the author is trying to click one of the chips is not. */
  private paramSummarySignature = ""
  private readonly labelShapeGroup: HTMLElement
  private readonly labelTemporalGroup: HTMLElement
  private readonly labelObservationGroup: HTMLElement
  private readonly labelObserverGroup: HTMLElement
  private readonly labelWeatherGroup: HTMLElement
  private readonly labelCloudCover: HTMLElement
  private readonly labelHighCloud: HTMLElement
  private readonly labelIceAlignment: HTMLElement
  private readonly labelRareIce: HTMLElement
  private readonly highCloudCoverInput: HTMLInputElement
  /** The one weather control no record can fill in — see Weather.iceCrystalAlignment. */
  private readonly iceCrystalAlignmentInput: HTMLInputElement
  /** Stated, never looked up, like the alignment — see Weather.rareIceCrystals. */
  private readonly rareIceCrystalsInput: HTMLInputElement
  private readonly labelCloudDarkness: HTMLElement
  private readonly labelCloudBase: HTMLElement
  private readonly labelPrecipitationType: HTMLElement
  private readonly labelPrecipitationIntensity: HTMLElement
  private readonly labelWindDirection: HTMLElement
  private readonly labelWindSpeed: HTMLElement
  private readonly labelStorm: HTMLElement
  private readonly labelCloudsGroup: HTMLElement
  private readonly labelPrecipitationGroup: HTMLElement
  private readonly labelWindGroup: HTMLElement
  /** The handles of a group's own parts (the weather's clouds, precipitation and wind) — a strip
   * inside the panel that works like the groups' strip, one part open at a time. */
  private readonly subgroupTabs: HTMLButtonElement[]
  private readonly labelWeatherInferred: HTMLElement
  /** Where the weather is read from: a record (ticks weatherInferredInput) or the recording's file (unticks it). */
  private readonly weatherProviderSelect: HTMLSelectElement
  private readonly weatherFileLink: HTMLButtonElement
  private readonly labelSoundGroup: HTMLElement
  private readonly labelSoundKind: HTMLElement
  private readonly labelSoundVolume: HTMLElement
  private readonly labelSoundPitch: HTMLElement
  private readonly labelSoundSrc: HTMLElement
  private readonly labelInstrument: HTMLElement
  private readonly optionPrecipitationNone: HTMLElement
  private readonly optionPrecipitationRain: HTMLElement
  private readonly optionPrecipitationSnow: HTMLElement
  private readonly optionPrecipitationHail: HTMLElement
  /** The picker of the decor objects, what acts on the selected one, and the adding of another (see ElementList). */
  private readonly decorList: ElementList
  /** The observers of the Observer group: this account's own, then the other observers the scene places (see refreshObserverList). */
  private readonly observerList: ElementList
  /** Which observer the Observer group shows: OBSERVER_PRINCIPAL for this account's own, else the id of an observer of the decor. */
  private observerShown = "principal"
  /** How far a press may move and still be a click, in CSS pixels: past it, it was a drag. */
  private static readonly CLICK_SLOP_PX = 5
  private static readonly OBSERVER_PRINCIPAL = "principal"
  /** The trees and buildings taken, by itself, from a survey of the place the author gives (see SurroundingsPlanter), whose code is loaded when first needed. */
  private readonly decorHistory: DecorHistory
  private readonly surroundings: SurroundingsPlanter
  /** The survey the scenery is taken from, when one is chosen for it; else the one that covers the place (see surroundingsSources). Mainly for tests. */
  surroundingsProvider?: SurroundingsProvider
  private readonly sceneryStatus: HTMLElement
  /** What is asked once the scenery of a place has come: which groups of data to keep in the observation (see offerToKeep). */
  private readonly keepOffer: HTMLElement
  /** The groups already offered to keep since the recording was loaded: one the author left live is not asked about again. */
  private readonly keepOffered = new Set<KeepOfferItem>()
  /** Which survey the scenery is taken from: one of the registry's (see SURROUNDINGS_SOURCES), or none. */
  private readonly scenerySource: HTMLSelectElement
  private readonly labelScenerySource: HTMLElement
  private readonly sceneryWarning: HTMLElement
  private readonly sceneryRadius: HTMLInputElement
  private readonly labelSceneryRadius: HTMLElement
  /** The id of the survey the author chose, "none" for none; undefined while they have not chosen, which is the registry's first. */
  private sceneryChoice?: string
  /**
   * Where the scenery of the recording loaded comes from, which the picker says rather than what the browser remembers: the survey its objects were
   * taken from, or none, for a recording that stands somewhere and was given none (its scenery is the author's, see SurroundingsPlanter). Undefined
   * for one that stands nowhere yet, whose scenery the survey the browser remembers will give when a place is set. A survey picked replaces it.
   */
  private recordingScenery?: string

  /** Lists in `list` what the scene on show owes to others, its map's photograph included: for whoever holds this editor to show. */
  fillCredits(list: HTMLElement): void {
    SceneCredits.fill(list, this.sceneElement)
  }

  /** The survey the scenery of the recording is taken from, or "none": its own (see recordingScenery), else the one the browser remembers. */
  private get sceneryInUse(): string | undefined {
    return this.recordingScenery ?? this.sceneryChoice
  }
  /** Which set of lamps the selected decor object carries — see LightRig.ts. Rebuilt for each
   * selection, since the rigs that make sense on a tree are not the ones that make sense on an
   * aircraft. */
  /** Which catalogue the 3D-model picker offers, and which the scene resolves a named model
   * through — chosen in Data sources like every other real-world source (see refreshSourceRows). */
  private decorModelProvider: DecorModelProvider = new ModelCatalogues()
  private readonly milestoneSelect: HTMLSelectElement
  private readonly milestoneLabelInput: HTMLInputElement
  private readonly milestoneNoteInput: HTMLInputElement
  private readonly addMilestoneButton: HTMLButtonElement
  private readonly deleteMilestoneButton: HTMLButtonElement
  private readonly goToMilestoneButton: HTMLButtonElement
  /** Which named moment the two fields are editing, by its own time — the only thing that
   * identifies one, since two moments can share a label and neither has an id. Undefined when the
   * recording names none. */
  private currentMilestoneT?: number
  /** The properties the selected object's kind publishes beyond placement and size — floors, windows, a bridge's railing —
   * drawn by the generic form (see DecorParameterSets), and which set it was last drawn for. */
  private readonly decorParameterForm: ParameterForm
  /** The base properties of the selected object (name, place, heading, colour, measures) and its state (lit, lamps, seat), drawn by the
   * generic form from DecorBaseParameterSets: built when an object is first selected, then only re-read. */
  private readonly decorBaseForm: ParameterForm
  private readonly decorStateForm: ParameterForm
  private readonly decorBaseHost: HTMLElement
  private readonly decorStateHost: HTMLElement
  private decorBaseShown = false
  private readonly decorParametersHost: HTMLElement
  private decorParametersShownFor?: string
  /** The Decor group's own handle in the tab strip — reuses the same "Decor" text as labelDecor
   * (the object-picker's own label), just on a different element, so no separate message key is
   * needed. */
  private readonly labelDecorGroup: HTMLElement
  private readonly labelMilestones: HTMLElement
  private readonly labelMilestoneLabel: HTMLElement
  private readonly labelMilestoneNote: HTMLElement

  private recorder?: Recorder
  private isRecording = false
  /** Blank texts until the reader's come (see Messages.blank and loadLocaleMessages): nothing is written before them, and English is
   * never fetched for a reader of another language. */
  private messages: SightingEditorMessages = Messages.blank<SightingEditorMessages>()
  /** Settled once the editor's words, in its reader's language, are on show. */
  ready: Promise<void> = Promise.resolve()
  /** The words of the decor's parameters (see DecorParameterSets): none until the editor's language is known. */
  private decorParameterTexts: object = {}
  /** Whether the editor's words have come (see applyMessages): what is drawn from them waits until they have. */
  private worded = false
  /** What a field says over it when nothing else is said there (a question unanswered, the weather held while playing), by its id. */
  private readonly fieldHints = new Map<string, string>()
  private currentAppearance: Appearance = { ...DEFAULT_APPEARANCE }
  /** Which source/shape the appearance toolbar (Name/Color/Transparency/Halo/source dropdown) and
   * Record button currently target — the selection "anchor"/last-interacted shape. Always a member
   * of selectedSourceIds. */
  private currentSourceId: string = DEFAULT_SOURCE_ID
  /** The full active multi-selection — always a non-empty superset containing currentSourceId
   * (shift-clicking away the last remaining member is a no-op, mirroring deleteShape()'s own
   * "always keep at least one shape" convention, so this never needs to go empty/undefined). A
   * size of 1 is the plain single-shape case every pre-existing code path already handled;
   * size > 1 is what selectUnit/toggleUnitSelection below add. */
  private selectedSourceIds: Set<string> = new Set([DEFAULT_SOURCE_ID])
  /** Which decor object the Decor group's East/North/Heading/Lit fields currently target —
   * undefined whenever the sighting has no decor at all yet. Unlike currentSourceId, this is
   * allowed to be empty: a recording with zero decor objects is the common case (decor is opt-in
   * scenery, not something every sighting needs), unlike currentSourceId which always has at
   * least one shape. */
  private currentDecorId?: string
  /** The Pictures group — pictures of the place laid over the scene, see SceneReference. One set of
   * fields for whichever is selected, the same arrangement as the decor's. */
  private currentReferenceId?: string
  private readonly referenceSelect: HTMLSelectElement
  private readonly deleteReferenceButton: HTMLButtonElement
  private readonly referenceTitleInput: HTMLInputElement
  /** Where the selected picture is: embedded from a file of the author's, or at an address (see InputFileElement). */
  private readonly referenceSourceInput: InputFileElement
  /** What the selected reference's file says of itself (see MediaMetadataElement). */
  private readonly referenceMetadata: MediaMetadataElement
  private readonly referenceKindSelect: HTMLSelectElement
  private readonly referenceCreditInput: HTMLInputElement
  private readonly referenceCreditUrlInput: HTMLInputElement
  private readonly referenceTInput: HTMLInputElement
  private readonly referenceVideoFromInput: HTMLInputElement
  private readonly referenceVideoToInput: HTMLInputElement
  private readonly referenceVideoRateInput: HTMLInputElement
  private readonly referenceRemoveKeyButton: HTMLButtonElement
  private readonly referenceDrawingInput: HTMLInputElement
  private readonly referenceOpacityInput: HTMLInputElement
  private readonly referenceHeadingInput: HTMLInputElement
  private readonly referencePitchInput: HTMLInputElement
  private readonly referenceRollInput: HTMLInputElement
  private readonly referenceFovInput: HTMLInputElement
  private readonly referenceUsePoseButton: HTMLButtonElement
  private readonly referenceStatus: HTMLElement
  private readonly referenceLandmarkStatus: HTMLElement
  private readonly referenceFailure: HTMLElement
  private readonly addReferenceButton: HTMLButtonElement
  /** Where the picture the "+" of the pictures adds comes from, picked in the menu it opens (see AddMenu). */
  private readonly referenceAddMenu: AddMenu
  private readonly referenceLandmarksSelect: HTMLSelectElement
  private readonly addReferenceLandmarkButton: HTMLButtonElement
  private readonly deleteReferenceLandmarkButton: HTMLButtonElement
  private readonly referenceLandmarkLabelInput: HTMLInputElement
  /** The search for the ghosts of the lens in the selected picture — see GhostSearchView, loaded only when asked for. */
  private readonly findGhostsButton: HTMLButtonElement
  private searchingGhosts = false
  private readonly ghostsStatus: HTMLElement
  /** The ghosts last found, in which picture (at which address): drawn on it over the scene (see paintPictureOverlay). */
  private ghostFinding?: { referenceId: string, src: string, search: GhostSearch }
  /** Whether the ghosts found are drawn over the scene: the reader may hide them to see the picture under them, and show them again. */
  private ghostsShown = true
  private readonly ghostsShownButton: HTMLButtonElement
  private readonly analysisSection: HTMLElement
  private readonly ghostsSection: HTMLElement
  private readonly analysisHost: HTMLElement
  /** The analysis of a video reference, once one was asked for (see openVideoAnalysis). */
  private videoAnalysis?: import("./video/VideoAnalysisElement.js").VideoAnalysisElement
  private readonly labelReferenceLandmarks: HTMLElement
  private readonly labelReferenceLandmarkLabel: HTMLElement
  private readonly referenceAdoptPoseButton: HTMLButtonElement
  /** Where investigator's lines are read from (see InputFileElement), shown by the "+" of the lines. */
  private readonly traceImportInput: InputFileElement
  private readonly traceSelect: HTMLSelectElement
  private readonly deleteTraceButton: HTMLButtonElement
  private readonly traceTitleInput: HTMLInputElement
  private readonly traceSourceInput: HTMLInputElement
  private readonly traceStatus: HTMLElement
  private readonly labelTraceImport: HTMLElement
  private readonly addTraceButton: HTMLButtonElement
  private readonly labelTraceTitle: HTMLElement
  private readonly labelTraceSource: HTMLElement
  private currentTraceId?: string
  private readonly referenceStreetSelect: HTMLSelectElement
  private readonly referenceStreetAddButton: HTMLButtonElement
  /** What the canvas last handed itself to — see canvasMode; kept so leaving a mode can undo
   * what entering it did (the cursor, click-to-play). */
  private lastCanvasMode: CanvasMode = "shape"
  /** A drag on the picture: turning it from a fixed start so nothing drifts (see cameraDragState),
   * or moving one end of one of its landmarks — see beginReferenceDrag. */
  private referenceDragState?:
    | { kind: "picture"; startPointer: { x: number; y: number }; startHeadingDeg: number; startPitchDeg: number; moved: boolean }
    | { kind: "anchor"; landmarkId: string; end: "picture" | "scene" }
  /** Naming a landmark is an explicit gesture: "Add a landmark" arms the next two clicks, the first
   * on the picture (kept here until the second), the second in the render — see nameLandmarkAt. */
  private armingLandmark = false
  private pendingLandmark?: PicturePoint
  /** The playhead when the picture end of the pending landmark was named, for a video. */
  private pendingLandmarkAt?: number
  /** The landmarks a video's list shows, by id, to redraw it only when the playhead reaches others. */
  private landmarksListed = ""
  private currentLandmarkId?: string
  private referenceFit?: { n: number; residualDeg: number }
  /** What the street-level lookup last found, in the order the dropdown shows. */
  private streetPictures: StreetPicture[] = []
  /** Loaded with the first look for street pictures: see searchStreetPictures. */
  private streetPictures$?: PanoramaxPictures
  /** What lines a picture up on the scene, loaded with the first picture: see pictureAspect. */
  private pictureRegistration?: typeof PictureRegistration
  private pictureRegistrationLoading?: Promise<void>
  /** Every field the selected picture is read from — listened to as one, like the sound's. */
  private readonly referenceFields: (HTMLInputElement | HTMLSelectElement)[]
  private readonly labelReferenceGroup: HTMLElement
  private readonly labelReferenceTitle: HTMLElement
  private readonly labelReferenceSrc: HTMLElement
  private readonly labelReferenceKind: HTMLElement
  private readonly labelReferenceCredit: HTMLElement
  private readonly labelReferenceCreditUrl: HTMLElement
  private readonly labelReferenceT: HTMLElement
  private readonly labelReferenceDrawing: HTMLElement
  private readonly labelReferenceOpacity: HTMLElement
  private readonly labelReferenceHeading: HTMLElement
  private readonly labelReferencePitch: HTMLElement
  private readonly labelReferenceRoll: HTMLElement
  private readonly labelReferenceFov: HTMLElement
  /** Which decor object the DECOR context menu (right-click on the 3D canvas, distinct from the
   * SHAPE context menu's own currentSourceId) currently targets — set by onContextMenu, read by
   * viewObserverAccount(). Only ever set while decorContextMenu is actually open. */
  private contextMenuDecorId?: string
  /** The canvas-space point the SHAPE context menu was opened at — read by
   * addVertexAtContextMenu/deleteVertexAtContextMenu (both take canvas-space points, same as
   * every other ShapeHandles vertex method, and convert to the shape's own local frame
   * internally). Only meaningful while contextMenu is actually open on a single polygon
   * selection. */
  private contextMenuPoint?: { x: number; y: number }

  /** Set while the user is dragging the selection's body (move), a single shape's own handle
   * (resize/rotate/vertex — only reachable when exactly one shape is selected; "vertex" further
   * only when that shape is a polygon, see ShapeHandles.hitTestVertex), or the shared bounding
   * box of a multi-selection ("group-resize"/"group-rotate", both handled via a ShapeGroup
   * instance so the member list doesn't need re-passing on every pointermove) — see
   * beginDrag/onDragPointerMove/endDrag. Mutually exclusive with cameraDragState (a pointerdown
   * either hits something or it doesn't), so both share the same document-level
   * pointermove/pointerup listeners. */
  private dragState?:
    | { kind: "move"; sources: Array<{ sourceId: string; original: Shape }>; startPointer: { x: number; y: number } }
    | { kind: "resize" | "rotate"; sourceId: string; original: Shape; handle: HandleId; startPointer: { x: number; y: number } }
    | { kind: "vertex"; sourceId: string; original: PolygonShape; vertexIndex: number }
    | { kind: "body"; pointerAzimuthDeg: number; pointerAltitudeDeg: number; bodyAzimuthDeg: number; bodyAltitudeDeg: number }
    | { kind: "frame-resize"; target: FrameTarget; handle: Exclude<HandleId, "rotate">; centre: { x: number; y: number }; startPointer: { x: number; y: number }; startSizeM: { widthM: number; lengthM: number; heightM: number } }
    | { kind: "frame-rotate"; target: FrameTarget; startPointer: { x: number; y: number }; startAttitude: { headingDeg: number; pitchDeg: number; rollDeg: number } }
    | { kind: "decor-move"; id: string; startEastM: number; startNorthM: number; startGround: { x: number; z: number }; grabHeightM: number; axis: DecorMoveAxis; startAltitudeM: number; startNdcY: number; metresPerNdcY: number }
    | { kind: "group-resize"; group: ShapeGroup; handle: Exclude<HandleId, "rotate"> }
    | { kind: "group-rotate"; group: ShapeGroup; startPointer: { x: number; y: number } }

  /** Set while the user drags empty canvas (no shape under the pointer) — the "landscape" itself
   * becomes the drag target, changing the observer's own heading/pitch instead of a shape's
   * bounds. See beginCameraDrag/onCameraDragPointerMove/endDrag. startHeadingDeg/startPitchDeg are
   * captured once at drag start (not recomputed incrementally frame-to-frame) so the total
   * pointer displacement from startPointer always maps to the same absolute heading/pitch — an
   * incremental approach would compound floating-point drift and, worse, misbehave right at the
   * heading's own 360->0 wrap point. */
  private cameraDragState?: {
    startPointer: { x: number; y: number }
    startHeadingDeg: number
    startPitchDeg: number
    /** Whether the drag has turned the heading, the elevation, since it began: what of them is said over the scene, for the rest of the
     * drag (see showOrientation). */
    headingTurned?: boolean
    pitchTurned?: boolean
    /** The decor object the press landed on, if any: a press that is released without moving is a
     * click on it and selects it; one that moves turns the view, as it does over bare sky or ground. */
    pressedDecorId?: string
    /** The body the press landed on, if any: released without moving, it is selected in the Bodies part of the Phenomenon group. */
    pressedBodyId?: string
    /** The window of a building's facade the press landed on, if any: released without moving, it is the window the Interior fields show. */
    /** Whether the pointer has left the press point by more than a click's jitter. */
    moved?: boolean
  }

  /** Whatever the pointer was last hovering over the canvas (see updateHoverCursor) — remembered
   * only so endDrag can put it back: hover detection is deliberately frozen for a drag's whole
   * duration (the cursor must keep saying "resizing"/"rotating" even as the pointer wanders off
   * the handle it grabbed, which is exactly what dragging one does), so releasing needs the
   * pre-drag answer rather than a fresh hit test the pointer may not have moved to trigger. */
  private hoverCursor?: CanvasCursor

  /** Bound once so document.removeEventListener (disconnectedCallback/endDrag) can actually
   * find them. */
  private readonly handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (this.isRecording) {
        // Otherwise the only way to stop is moving the pointer to the Stop button — and since
        // recording samples the latest pointer position at every tick, that walk itself gets
        // recorded as trailing motion toward the button. Escape stops in place, no side trip.
        this.toggleRecording()
      }
      if (this.armingLandmark || this.pendingLandmark) this.disarmLandmark()
      if (!this.contextMenu.hidden) this.hideContextMenu()
      if (!this.decorContextMenu.hidden) this.hideDecorContextMenu()
    }
    if ((event.ctrlKey || event.metaKey) && !event.altKey && ["z", "y"].includes(event.key.toLowerCase())) {
      // The editor's own fields and the text editor keep their own undo: this is the recording's.
      const target = event.composedPath()[0]
      if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) return
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest(".cm-editor"))) return
      event.preventDefault()
      if (event.key.toLowerCase() === "y" || event.shiftKey) this.redo()
      else this.undo()
      return
    }
    if (ARROW_KEYS.has(event.key) || event.key === "Delete" || event.key === "Backspace") {
      // Which of the EDITOR'S OWN controls the key came from — this listener is scoped to the
      // editor (see the constructor), so a field elsewhere on the page never gets here in the first
      // place. Arrow/delete keys must reach a focused lat/lng/heading/pitch/duration/source-select
      // control untouched (moving the text cursor, nudging a number input's own value, deleting a
      // character, navigating the dropdown), not get hijacked into moving/deleting the shape.
      //
      // composedPath()[0] rather than event.target, which retargets across shadow boundaries: the
      // editor's own fields live in its shadow root, so target would be the host for every one of
      // them. (composedPath stops at a CLOSED shadow root, but the editor's is open and so is every
      // element it nests.)
      const target = event.composedPath()[0]
      if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) return
      // The File group's text editor is a contenteditable, not one of those: its arrows and Delete are the text's.
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest(".cm-editor"))) return
      if (ARROW_KEYS.has(event.key)) {
        // With nothing selected, the arrows walk the observer only when the scene itself has focus.
        const moved = this.arrowKeyTarget()
        if (moved === "shapes") this.moveOrResizeSelectedShapes(event)
        else if (moved === "decor") this.moveSelectedDecor(event)
        else if (moved === "body") this.moveSelectedBody(event)
        else if (moved === "observer" && (target === this || target === this.ufoElement.canvasElement)) this.walkOrTurn(event)
      } else {
        // deleteShape() and deleteDecor() are the single entry points every deletion path
        // (this key, the toolbar button, the context menu) funnels through. What the key deletes is what is selected on the canvas: the
        // decor object framed in the Environment group, the shapes selected in the Phenomenon group, nothing else.
        const mode = this.canvasMode()
        if (mode === "decor") this.deleteDecor()
        else if (mode === "shape") this.deleteShape()
      }
    }
  }
  private readonly handleDragPointerMove = (event: PointerEvent) => {
    // A press that moves is a drag, not the click that deselects (see pressOnSelected).
    if (this.pressOnSelected && Math.hypot(event.clientX - this.pressOnSelected.x, event.clientY - this.pressOnSelected.y) > CLICK_SLOP_PX) this.pressOnSelected = undefined
    this.onDragPointerMove(event)
  }
  /** The browser took the touch away (a system gesture, a call): the drag ends where it is, and is no click on anything. */
  private readonly handleDragPointerCancel = (): void => {
    this.pressOnSelected = undefined
    this.endDrag()
  }
  /** A press on what was already selected: released without moving, it is a click again on it, which deselects it. */
  private pressOnSelected?: { x: number, y: number, deselect: () => void }
  /** Ends the drag; a press on a decor object that never moved was a click on it, and selects it —
   * here and not in endDrag, which also runs when a recording is loaded mid-press. */
  private readonly handleDragPointerUp = () => {
    const clicked = this.cameraDragState && !this.cameraDragState.moved ? this.cameraDragState.pressedDecorId : undefined
    const clickedBody = this.cameraDragState && !this.cameraDragState.moved ? this.cameraDragState.pressedBodyId : undefined
    const deselect = this.pressOnSelected?.deselect
    this.pressOnSelected = undefined
    this.endDrag()
    deselect?.()
    if (clickedBody !== undefined) this.showBody(clickedBody)
    if (clicked !== undefined) {
      this.selectDecor(clicked)
      this.revealDecorPanel()
      this.flash(this.shadow.querySelector("#decor-item label, #decor-item .field"))
    }
  }

  constructor() {
    super()
    this.shadow = this.attachShadow({ mode: "open" })
    const template = document.createElement("template")
    template.innerHTML = `<style>${css}</style>${html}`
    this.shadow.appendChild(template.content.cloneNode(true))
    // The dates are elements that make their own controls, and an element of a template that is not yet in a page is
    // not upgraded until it is: made now, since the controls are looked up below.
    customElements.upgrade(this.shadow)
    for (const date of this.shadow.querySelectorAll<DateInputElement>(DATE_INPUT_ELEMENT_NAME)) date.build()
    for (const duration of this.shadow.querySelectorAll<DurationInputElement>(DURATION_INPUT_ELEMENT_NAME)) duration.build()
    for (const input of this.shadow.querySelectorAll<InputFileElement>(INPUT_FILE_ELEMENT_NAME)) input.build()
    for (const position of this.shadow.querySelectorAll<PositionInputElement>(POSITION_INPUT_ELEMENT_NAME)) position.build()

    // Created imperatively (not left inline in the template markup) and inserted via
    // document.createElement, which — for an already-defined custom element — synchronously
    // runs its constructor and returns a fully-upgraded instance. An inline <rr0-scene> tag
    // parsed from `template.content.cloneNode(true)` would NOT be upgraded yet at this point:
    // elements from an inert <template> only upgrade once connected to a live document, which
    // happens later (when this recorder itself is inserted), so canvasElement/renderer/sighting
    // would still be undefined here.
    this.sceneElement = document.createElement(SCENE_ELEMENT_NAME) as SceneElement
    // The scenery a recording asks of its survey at every play came: listed with the rest of the decor, not an edit of the author's.
    this.sceneElement.onLiveScenery = () => this.refreshDecorList()
    // No show-compass: the editor draws the points of the compass over the scene itself, while a drag turns the view or the heading is
    // typed (see showOrientation), sharper than in the picture and never at every pass of the pointer.
    // The map of where the observer stood follows the RECORDING being edited, as it does in the player: open when the recording says so, or when
    // the observer went somewhere, closed otherwise. Opening or closing it here is the author stating it, and goes into the recording (see
    // observermapchange below), so that a reader is shown what the author left. Not forced open, as it once was for every recording: the one
    // being edited may have chosen not to have it.
    this.sceneElement.addEventListener("observermapchange", event => {
      this.ufoElement.sighting.observerMap = (event as CustomEvent<{ open: boolean }>).detail.open
      this.dispatchEvent(new CustomEvent("sightingchange"))
    })
    // The editor draws the angles it edits, never a observer's bodies over them — see
    // SceneElement.accountInTheRound.
    this.sceneElement.accountInTheRound = false
    this.sceneElement.editing = true
    this.ufoElement = this.sceneElement.ufoElement
    this.ufoElement.observerMapBackdrops = MapBackdrops.all()
    this.ufoElement.addEventListener("mapbackdropchange", event => void this.chooseMapBackdrop((event as CustomEvent<MapBackdrop | undefined>).detail))
    this.ufoElement.addEventListener("mappictureplace", event => this.mapsPanel.placed((event as CustomEvent<ObserverMapImage>).detail))
    this.ufoElement.addEventListener("mappicturesettled", () => this.mapsPanel.showImageStatus())
    // What is drawn here is stored in the instrument's own frame: never widened to the screen (see UfoElement.fillsScreen).
    this.ufoElement.fillsScreen = false
    // A shape is lined up on the scene under the pointer: the scene holds still — see Stance.
    this.ufoElement.steadyObserver = true
    // No title over the scene: it covered its top, over what is pointed at and selected there, and the editor's heading says it already.
    this.ufoElement.titleShown = false
    // Nor the © of its credits, over its corner: whatever holds this editor lists them (see fillCredits), and each source is credited
    // where its data is set (each group's source, each picture's credit), and in the file.
    this.sceneElement.ownCredits = false
    // A click on bare ground of the map puts the observer there, at the playhead — the same edit as
    // typing the two coordinates, and through the same path (see updateObserver).
    this.ufoElement.observerPlacing = true
    this.ufoElement.observerMapShowsSetting = true
    this.ufoElement.addEventListener("observerplace", event => {
      const { lat, lng } = (event as CustomEvent<{ lat: number; lng: number }>).detail
      // Six decimals is a tenth of a metre: finer than any click on a map can mean.
      this.latInput.value = String(Number(lat.toFixed(6)))
      this.lngInput.value = String(Number(lng.toFixed(6)))
      this.updateObserver()
    })
    // This canvas is used for drag-to-record shape placement instead — a plain click shouldn't
    // also toggle the nested player's playback (every recording drag ends in a native "click").
    this.ufoElement.enableClickToPlay = false
    // A finger on the picture turns the view or carries what it grabs: it never scrolls the page under it.
    new TouchHold(this.ufoElement.canvasElement).hold()
    // The nested ufo's own overlay toolbar sits on top of the canvas with a full-width seek bar —
    // that would intercept dragging/resizing a shape positioned near the bottom of the canvas.
    // This recorder drives its own external Play/Seek/Loop row (below, not overlapping) instead.
    this.ufoElement.showToolbar = false
    this.shadow.getElementById("ufo-slot")!.replaceWith(this.sceneElement)
    // The playback layer's toggles stand in a row of their own above the picture — see UfoElement.hostControls.
    this.ufoElement.hostControls(this.shadow.getElementById("scene-controls")!)

    this.recordButton = this.shadow.getElementById("record") as HTMLButtonElement
    this.samplingRateInput = this.shadow.getElementById("samplingRate") as HTMLInputElement
    this.colorInput = this.shadow.getElementById("color") as HTMLInputElement
    this.transparencyInput = this.shadow.getElementById("transparency") as HTMLInputElement
    this.haloScaleInput = this.shadow.getElementById("haloScale") as HTMLInputElement
    this.blurInput = this.shadow.getElementById("blur") as HTMLInputElement
    this.brightnessInput = this.shadow.getElementById("brightness") as HTMLInputElement
    this.blurBoundOutput = this.shadow.getElementById("blur-bound")!
    this.sourceSelect = this.shadow.getElementById("source") as HTMLSelectElement
    this.shapeTitleInput = this.shadow.getElementById("shapeTitle") as HTMLInputElement
    this.starsBetweenRow = this.shadow.getElementById("stars-between-row")!
    this.starsBetweenSelect = this.shadow.getElementById("starsBetween") as HTMLSelectElement
    this.shapeRotationInput = this.shadow.getElementById("shapeRotation") as HTMLInputElement
    this.utcOffsetInput = this.shadow.getElementById("utcOffsetHours") as HTMLInputElement
    this.timeZoneSelect = this.shadow.getElementById("timeZone") as HTMLSelectElement
    this.timeZoneWarning = this.shadow.getElementById("time-zone-warning")!
    this.apparentWidthInput = this.shadow.getElementById("apparentWidth") as HTMLInputElement
    this.realWidthInput = this.shadow.getElementById("realWidth") as HTMLInputElement
    this.objectDistanceInput = this.shadow.getElementById("objectDistance") as HTMLInputElement
    this.sizeLockSelect = this.shadow.getElementById("sizeLock") as HTMLSelectElement
    this.apparentSizeOutput = this.shadow.getElementById("apparent-size")!
    this.realSizeOutput = this.shadow.getElementById("real-size")!
    this.clearDistanceHypothesisButton = this.shadow.getElementById("clear-distance-hypothesis") as HTMLButtonElement
    this.depthBasisOutput = this.shadow.getElementById("depth-basis")!
    this.addShapeButton = this.shadow.getElementById("add-shape") as HTMLButtonElement
    this.deleteShapeButton = this.shadow.getElementById("delete-shape") as HTMLButtonElement
    this.contextMenu = this.shadow.getElementById("context-menu")!
    this.contextGroupButton = this.shadow.getElementById("context-group") as HTMLButtonElement
    this.contextUngroupButton = this.shadow.getElementById("context-ungroup") as HTMLButtonElement
    this.contextDuplicateButton = this.shadow.getElementById("context-duplicate") as HTMLButtonElement
    this.contextBringToFrontButton = this.shadow.getElementById("context-bring-to-front") as HTMLButtonElement
    this.contextSendToBackButton = this.shadow.getElementById("context-send-to-back") as HTMLButtonElement
    this.contextDeleteButton = this.shadow.getElementById("context-delete") as HTMLButtonElement
    this.contextAddVertexButton = this.shadow.getElementById("context-add-vertex") as HTMLButtonElement
    this.contextDeleteVertexButton = this.shadow.getElementById("context-delete-vertex") as HTMLButtonElement
    this.decorContextMenu = this.shadow.getElementById("decor-context-menu")!
    this.contextViewAccountButton = this.shadow.getElementById("context-view-account") as HTMLButtonElement
    this.contextWindowWitnessButton = this.shadow.getElementById("context-window-witness") as HTMLButtonElement
    this.contextMasksSubmenu = this.shadow.getElementById("context-masks-submenu")!
    this.contextWindowItems = this.shadow.getElementById("context-window-items")!
    this.labelContextMasks = this.shadow.getElementById("label-context-masks")!
    this.playPauseButton = this.shadow.getElementById("play-pause") as HTMLButtonElement
    this.seekInput = this.shadow.getElementById("seek") as HTMLInputElement
    this.previousMarkButton = this.shadow.getElementById("previous-mark") as HTMLButtonElement
    this.nextMarkButton = this.shadow.getElementById("next-mark") as HTMLButtonElement
    this.timelineMarks = new TimelineMarks(this.seekInput, this.shadow.getElementById("timeline-marks")!)
    this.timeStartLabel = this.shadow.getElementById("time-start")!
    this.timeEndLabel = this.shadow.getElementById("time-end")!
    for (const label of [this.timeStartLabel, this.timeEndLabel]) {
      label.addEventListener("click", () => this.switchTimeDisplay())
      label.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return
        event.preventDefault()
        this.switchTimeDisplay()
      })
    }
    this.accountCompareInput = this.shadow.getElementById("account-compare") as HTMLInputElement
    this.durationElement = this.shadow.querySelector<DurationInputElement>(DURATION_INPUT_ELEMENT_NAME)!
    this.durationInput = this.durationElement.input
    this.exportButton = this.shadow.getElementById("export") as HTMLButtonElement
    this.optimizePlaybackInput = this.shadow.getElementById("export-playback") as HTMLInputElement
    this.exportKmlButton = this.shadow.getElementById("export-kml") as HTMLButtonElement
    this.exportGeoJsonButton = this.shadow.getElementById("export-geojson") as HTMLButtonElement
    this.saveButton = this.shadow.getElementById("save") as HTMLButtonElement
    this.shareButton = this.shadow.getElementById("share") as HTMLButtonElement
    this.shareDialog = this.shadow.getElementById("share-dialog") as ShareDialogElement
    this.shareDialog.subject = this.shareSubject
    this.sectionFolds = new SectionFolds(this.shadow)
    // Given the width, the titles of the open group's sections in a column of their own, the one chosen shown under the render.
    const sectionIndex = this.shadow.getElementById("section-index")!
    this.sectionFolds.indexIn(sectionIndex, () => this.groupPanels?.find(panel => !panel.hidden))
    this.sectionIndexResize = new ColumnResize(this.shadow.getElementById("section-index-resize")!, this.shadow.querySelector<HTMLElement>(".app")!,
      () => sectionIndex, "rr0-section-index-width", "--rr0-section-index-width", 44)
    const editor = this
    this.witnessErrorView = new WitnessErrorView({
      get sighting() { return editor.ufoElement.sighting },
      messages: () => this.worded ? this.messages.witnessError : undefined,
      changed: () => {
        this.touch()
        this.armHistory()
        this.scheduleHistoryRecord()
      },
      conditionsChanged: conditions => {
        const sighting = this.ufoElement.sighting
        const { conditions: _previous, ...rest } = sighting.account ?? {}
        void _previous
        const account = { ...rest, ...(conditions ? { conditions } : {}) }
        sighting.account = Object.values(account).some(value => value !== undefined) ? account : undefined
      },
      recordingJson: () => this.sightingData,
      valueSources: () => this.valueSources(),
      lawsChanged: () => {
        // An interpretation is contradicted where it is outside the laws, not merely different (see BodyConfrontation.lawsOf).
        this.sceneElement.confrontationTolerance = BodyConfrontation.lawsOf(this.witnessErrorView.errorModel, this.ufoElement.sighting.account?.conditions)
        this.refreshCandidatesSoon()
      }
    })
    this.timelineTracks = new TimelineTracks(this.shadow.getElementById("timeline-tracks")!, t => this.goToMark(t), this.messages)
    this.tracksToggle = this.shadow.getElementById("toggle-tracks") as HTMLButtonElement
    this.tracksToggle.addEventListener("click", () => this.setTracksShown(this.tracksToggle.getAttribute("aria-expanded") !== "true"))
    this.resizeScene(this.shadow.getElementById("scene-resize")!)
    // A touch has no hover: it shows the scene's toggles and timeline for a while (see the design handoff, §3.2).
    this.shadow.querySelector(".scene-card")!.addEventListener("pointerdown", event => {
      if ((event as PointerEvent).pointerType === "touch") this.showOverlays()
    })
    // The field being edited shows what it sets over the scene, for as long as it is the one edited (§3.3) — over the hover too.
    this.sceneFieldOverlay = new SceneFieldOverlay(this.shadow.querySelector(".scene-card")!, () => this.ufoElement.canvasElement)
    this.shadow.addEventListener("focusin", event => {
      const id = (event.target as HTMLElement).id
      if (SightingEditorElement.SCENE_LINKED.includes(id)) this.setActiveSceneField(id)
    })
    this.shadow.addEventListener("focusout", event => {
      const next = (event as FocusEvent).relatedTarget as HTMLElement | null
      if (!next || !SightingEditorElement.SCENE_LINKED.includes(next.id)) this.setActiveSceneField(undefined)
    })
    this.shadow.addEventListener("input", () => this.refreshSceneField())
    this.importInput = this.shadow.getElementById("import") as InputFileElement
    this.narrativeSourceRow = this.shadow.getElementById("narrative-source-row")!
    this.narrativeSettingsBox = this.shadow.getElementById("narrative-settings")!
    this.narrativeDraftButton = this.shadow.getElementById("narrative-draft") as HTMLButtonElement
    this.narrativeStopButton = this.shadow.getElementById("narrative-stop") as HTMLButtonElement
    this.narrativeStatus = this.shadow.getElementById("narrative-status")!
    this.narrativeReport = this.shadow.getElementById("narrative-report")!
    this.placeNameInput = this.shadow.getElementById("placeName") as HTMLInputElement
    this.placeSaidInput = this.shadow.getElementById("placeSaid") as HTMLInputElement
    this.labelPlaceSaid = this.shadow.getElementById("label-place-said")!
    this.searchPlaceButton = this.shadow.getElementById("search-place") as HTMLButtonElement
    this.placeMatchRow = this.shadow.getElementById("place-match-row")!
    this.placeMatchSelect = this.shadow.getElementById("placeMatch") as HTMLSelectElement
    this.placeStatusText = this.shadow.getElementById("place-status-text")!
    this.latInput = this.shadow.getElementById("lat") as HTMLInputElement
    this.lngInput = this.shadow.getElementById("lng") as HTMLInputElement
    this.headingInput = this.shadow.getElementById("heading") as HTMLInputElement
    this.headingUnit = this.shadow.getElementById("heading-unit") as HTMLElement
    this.pitchInput = this.shadow.getElementById("pitch") as HTMLInputElement
    this.rollInput = this.shadow.getElementById("roll") as HTMLInputElement
    this.swayInput = this.shadow.getElementById("sway") as HTMLInputElement
    this.lensGlassSelect = this.shadow.getElementById("lens-glass") as HTMLSelectElement
    this.isoInput = this.shadow.getElementById("iso") as HTMLInputElement
    this.filmStockSelect = this.shadow.getElementById("filmStock") as HTMLSelectElement
    this.meteringSelect = this.shadow.getElementById("metering") as HTMLSelectElement
    this.thermalGainSelect = this.shadow.getElementById("thermalGain") as HTMLSelectElement
    this.thermalLevelInput = this.shadow.getElementById("thermalLevel") as HTMLInputElement
    this.thermalSpanInput = this.shadow.getElementById("thermalSpan") as HTMLInputElement
    this.thermalPolaritySelect = this.shadow.getElementById("thermalPolarity") as HTMLSelectElement
    this.lensDropsInput = this.shadow.getElementById("lens-drops") as HTMLInputElement
    this.lensCondensationInput = this.shadow.getElementById("lens-condensation") as HTMLInputElement
    this.lensDirtInput = this.shadow.getElementById("lens-dirt") as HTMLInputElement
    this.lensShelteredInput = this.shadow.getElementById("lens-sheltered") as HTMLInputElement
    this.skySourcesInput = this.shadow.getElementById("sky-sources") as HTMLInputElement
    this.attachSkySourcesWhy()
    this.attachSkySourcesInfo()
    this.lightPollutionInput = this.shadow.getElementById("lightPollution") as HTMLInputElement
    this.lightPollutionStatusText = this.shadow.getElementById("light-pollution-status-text")!
    this.lightPollutionSourceRow = this.shadow.getElementById("light-pollution-source-row")!
    this.elevationInput = this.shadow.getElementById("elevation") as HTMLInputElement
    this.groundElevationOutput = this.shadow.getElementById("ground-elevation")!
    this.obsTimeInput = this.shadow.getElementById("obs-time") as HTMLInputElement
    this.obsEndTimeInput = this.shadow.getElementById("obs-end-time") as HTMLInputElement
    this.observerIdInput = this.shadow.getElementById("observerId") as HTMLInputElement
    this.observerTitleInput = this.shadow.getElementById("observerTitle") as HTMLInputElement
    this.observerLastNameInput = this.shadow.getElementById("observerLastName") as HTMLInputElement
    this.observerFirstNamesInput = this.shadow.getElementById("observerFirstNames") as HTMLInputElement
    this.observerAgeInput = this.shadow.getElementById("observerAge") as HTMLInputElement
    this.observerOccupationInput = this.shadow.getElementById("observerOccupation") as HTMLInputElement
    this.accountSourceSelect = this.shadow.getElementById("accountSource") as HTMLSelectElement
    this.accountUrlInput = this.shadow.getElementById("accountUrl") as HTMLInputElement
    this.labelAccountUrl = this.shadow.getElementById("label-account-url")!
    this.accountFollowedUpSelect = this.shadow.getElementById("accountFollowedUp") as HTMLSelectElement
    this.evaluationFields = new AccountEvaluationFields(this.shadow.getElementById("profile-section")!, this.shadow.getElementById("testimony-section")!,
      this.shadow.getElementById("strangeness-section")!, () => this.updateObserverMetadata())
    this.sightingIdInput = this.shadow.getElementById("sightingId") as HTMLInputElement
    this.descriptionInput = this.shadow.getElementById("description") as HTMLTextAreaElement
    this.narrativeNoteInput = this.shadow.getElementById("narrative-note") as HTMLTextAreaElement
    this.labelNarrativeAttachments = this.shadow.getElementById("label-narrative-attachments")!
    this.narrativeAttachmentList = this.shadow.getElementById("narrative-attachment-list") as HTMLUListElement
    this.tagsInput = this.shadow.getElementById("tags") as HTMLInputElement
    this.cloudCoverInput = this.shadow.getElementById("cloudCover") as HTMLInputElement
    this.highCloudCoverInput = this.shadow.getElementById("highCloudCover") as HTMLInputElement
    this.iceCrystalAlignmentInput = this.shadow.getElementById("iceCrystalAlignment") as HTMLInputElement
    this.rareIceCrystalsInput = this.shadow.getElementById("rareIceCrystals") as HTMLInputElement
    this.cloudDarknessInput = this.shadow.getElementById("cloudDarkness") as HTMLInputElement
    this.cloudBaseInput = this.shadow.getElementById("cloudBase") as HTMLInputElement
    this.precipitationTypeSelect = this.shadow.getElementById("precipitationType") as HTMLSelectElement
    this.precipitationIntensityInput = this.shadow.getElementById("precipitationIntensity") as HTMLInputElement
    this.precipitationDetails = {
      precipitationSize: this.shadow.getElementById("precipitationSize") as HTMLInputElement,
      precipitationBounce: this.shadow.getElementById("precipitationBounce") as HTMLInputElement,
      puddles: this.shadow.getElementById("puddles") as HTMLInputElement,
      puddleEvaporation: this.shadow.getElementById("puddleEvaporation") as HTMLInputElement,
      snowCover: this.shadow.getElementById("snowCover") as HTMLInputElement,
      snowAccumulation: this.shadow.getElementById("snowAccumulation") as HTMLInputElement,
      snowMelt: this.shadow.getElementById("snowMelt") as HTMLInputElement,
      hailCover: this.shadow.getElementById("hailCover") as HTMLInputElement,
      hailAccumulation: this.shadow.getElementById("hailAccumulation") as HTMLInputElement,
      hailMelt: this.shadow.getElementById("hailMelt") as HTMLInputElement
    }
    this.windDirectionInput = this.shadow.getElementById("windDirection") as HTMLInputElement
    this.windSpeedInput = this.shadow.getElementById("windSpeed") as HTMLInputElement
    this.stormInput = this.shadow.getElementById("storm") as HTMLInputElement
    this.weatherInferredInput = this.shadow.getElementById("weatherInferred") as HTMLInputElement
    this.weatherSourceText = this.shadow.getElementById("weather-source-text")!
    this.skyCandidatesOutput = this.shadow.getElementById("sky-candidates")!
    this.showMeteorButton = this.shadow.getElementById("show-meteor") as HTMLButtonElement
    this.showCometButton = this.shadow.getElementById("show-comet") as HTMLButtonElement
    this.showNovaButton = this.shadow.getElementById("show-nova") as HTMLButtonElement
    this.showSatelliteButton = this.shadow.getElementById("show-satellite") as HTMLButtonElement
    this.showFireballButton = this.shadow.getElementById("show-fireball") as HTMLButtonElement
    this.weatherSourceLink = this.shadow.getElementById("weather-source-link") as HTMLAnchorElement
    this.weatherFields = [
      this.cloudCoverInput,
      // Every input the weather is READ from has to be listed here, or editing it alone changes
      // nothing until some other weather field is touched — which reads as a control that does not
      // work, and cost a reader an evening deciding the halos were "constant".
      this.highCloudCoverInput,
      this.iceCrystalAlignmentInput,
      this.rareIceCrystalsInput,
      this.cloudDarknessInput,
      this.cloudBaseInput,
      this.precipitationTypeSelect,
      this.precipitationIntensityInput,
      ...Object.values(this.precipitationDetails),
      this.windDirectionInput,
      this.windSpeedInput,
      this.stormInput
    ]
    this.soundKindSelect = this.shadow.getElementById("soundKind") as HTMLSelectElement
    this.soundVolumeInput = this.shadow.getElementById("soundVolume") as HTMLInputElement
    this.soundPitchInput = this.shadow.getElementById("soundPitch") as HTMLInputElement
    this.soundPitchValue = this.shadow.getElementById("sound-pitch-value")!
    this.soundSrcInput = this.shadow.getElementById("soundSrc") as HTMLInputElement
    this.soundFields = [this.soundKindSelect, this.soundVolumeInput, this.soundPitchInput, this.soundSrcInput]
    this.buildSoundKindOptions()
    this.instrumentSelect = this.shadow.getElementById("instrument") as PopoverPickerElement
    this.filterSelect = this.shadow.getElementById("filter") as HTMLSelectElement
    this.poseInstrumentSelect = this.shadow.getElementById("poseInstrument") as HTMLSelectElement
    this.labelPoseInstrument = this.shadow.getElementById("label-pose-instrument")!
    this.labelFilter = this.shadow.getElementById("label-filter")!
    this.focalLengthInput = this.shadow.getElementById("focalLength") as HTMLInputElement
    this.labelFocalLength = this.shadow.getElementById("label-focal-length")!
    this.focalFovOutput = this.shadow.getElementById("focal-fov") as HTMLOutputElement
    this.unitFocalLength = this.shadow.getElementById("unit-focal-length")!
    this.labelFNumber = this.shadow.getElementById("label-f-number")!
    this.labelExposure = this.shadow.getElementById("label-exposure")!
    this.fNumberInput = this.shadow.getElementById("fNumber") as HTMLInputElement
    this.exposureInput = this.shadow.getElementById("exposureSeconds") as HTMLInputElement
    this.focusDistanceInput = this.shadow.getElementById("focusDistance") as HTMLInputElement
    this.labelFocusDistance = this.shadow.getElementById("label-focus-distance")!
    this.refreshInstrumentOptions()
    this.refreshFilterOptions()
    this.labelColor = this.shadow.getElementById("label-color")!
    this.labelTransparency = this.shadow.getElementById("label-transparency")!
    this.labelHalo = this.shadow.getElementById("label-halo")!
    this.labelBlur = this.shadow.getElementById("label-blur")!
    this.labelBrightness = this.shadow.getElementById("label-brightness")!
    this.labelShapeTitle = this.shadow.getElementById("label-shape-title")!
    this.labelUtcOffset = this.shadow.getElementById("label-utc-offset")!
    this.labelApparentWidth = this.shadow.getElementById("label-apparent-width")!
    this.labelRealWidth = this.shadow.getElementById("label-real-width")!
    this.labelObjectDistance = this.shadow.getElementById("label-object-distance")!
    this.labelSizeLock = this.shadow.getElementById("label-size-lock")!
    this.labelSamplingRate = this.shadow.getElementById("label-sampling-rate")!
    this.labelSoundGroup = this.shadow.getElementById("label-sound-group")!
    this.labelSoundKind = this.shadow.getElementById("label-sound-kind")!
    this.labelSoundVolume = this.shadow.getElementById("label-sound-volume")!
    this.labelSoundPitch = this.shadow.getElementById("label-sound-pitch")!
    this.labelSoundSrc = this.shadow.getElementById("label-sound-src")!
    this.labelReferenceGroup = this.shadow.getElementById("label-reference-group")!
    this.labelReferenceTitle = this.shadow.getElementById("label-reference-title")!
    this.labelReferenceSrc = this.shadow.getElementById("label-reference-src")!
    this.labelReferenceKind = this.shadow.getElementById("label-reference-kind")!
    this.labelReferenceCredit = this.shadow.getElementById("label-reference-credit")!
    this.labelReferenceCreditUrl = this.shadow.getElementById("label-reference-credit-url")!
    this.labelReferenceT = this.shadow.getElementById("label-reference-t")!
    this.labelReferenceDrawing = this.shadow.getElementById("label-reference-drawing")!
    this.labelReferenceOpacity = this.shadow.getElementById("label-reference-opacity")!
    this.labelReferenceHeading = this.shadow.getElementById("label-reference-heading")!
    this.labelReferencePitch = this.shadow.getElementById("label-reference-pitch")!
    this.labelReferenceRoll = this.shadow.getElementById("label-reference-roll")!
    this.labelReferenceFov = this.shadow.getElementById("label-reference-fov")!
    this.labelDuration = this.shadow.getElementById("label-duration")!
    this.placeSourceRow = this.shadow.getElementById("place-source-row")!
    this.weatherSourceRow = this.shadow.getElementById("weather-source-row")!
    this.labelPlaceName = this.shadow.getElementById("label-place-name")!
    this.labelPlaceMatch = this.shadow.getElementById("label-place-match")!
    this.labelPosition = this.shadow.getElementById("label-position")!
    this.observerPosition = this.shadow.querySelector<PositionInputElement>(`${POSITION_INPUT_ELEMENT_NAME}[name="observer"]`)!
    this.labelHeading = this.shadow.getElementById("label-heading")!
    this.labelPitch = this.shadow.getElementById("label-pitch")!
    this.labelRoll = this.shadow.getElementById("label-roll")!
    this.labelSway = this.shadow.getElementById("label-sway")!
    this.labelLightPollution = this.shadow.getElementById("label-light-pollution")!
    this.labelElevation = this.shadow.getElementById("label-elevation")!
    this.labelObservationTime = this.shadow.getElementById("label-observation-time")!
    this.labelObservationEndTime = this.shadow.getElementById("label-observation-end-time")!
    this.labelObserverId = this.shadow.getElementById("label-observer-id")!
    this.labelObserverTitle = this.shadow.getElementById("label-observer-title")!
    this.labelObserverLastName = this.shadow.getElementById("label-observer-last-name")!
    this.labelObserverFirstNames = this.shadow.getElementById("label-observer-first-names")!
    this.labelObserverAge = this.shadow.getElementById("label-observer-age")!
    this.labelObserverBirth = this.shadow.getElementById("label-observer-birth")!
    this.labelObserverOccupation = this.shadow.getElementById("label-observer-occupation")!
    this.labelAccountSource = this.shadow.getElementById("label-account-source")!
    this.labelAccountFollowedUp = this.shadow.getElementById("label-account-followed-up")!
    this.labelSightingId = this.shadow.getElementById("label-sighting-id")!
    this.labelDescription = this.shadow.getElementById("label-description")!
    this.labelNarrativeNote = this.shadow.getElementById("label-narrative-note")!
    this.labelTags = this.shadow.getElementById("label-tags")!
    this.labelImportFile = this.shadow.getElementById("label-import-file")!
    this.wholeKeyframesInput = this.shadow.getElementById("whole-keyframes") as HTMLInputElement
    try {
      this.wholeKeyframesInput.checked = localStorage.getItem(SightingEditorElement.WHOLE_KEYFRAMES_STORAGE) === "true"
    } catch {
      // As in setKeyframesWritten: thin, the default.
    }
    this.wholeKeyframesInput.addEventListener("change", () => this.setKeyframesWritten())
    this.labelNarrativeSource = this.shadow.getElementById("label-narrative-source")!
    this.labelShapeGroup = this.shadow.getElementById("label-shape-group")!
    this.labelTemporalGroup = this.shadow.getElementById("label-temporal-group")!
    this.labelFileGroup = this.shadow.getElementById("label-file-group")!
    this.fileEditorHost = this.shadow.getElementById("file-editor")!
    this.fileNote = this.shadow.getElementById("file-note")!
    this.snapshotsPanel = new SnapshotsPanel(this.shadow.getElementById("snapshot-data")!, {
      sighting: () => this.ufoElement.sighting,
      documentUrl: () => this.sceneElement.documentUrl,
      sources: () => this.snapshotSources(),
      upperAirHeard: () => this.sceneElement.upperAirHeard,
      changed: () => {
        this.touch()
        this.ufoElement.refresh()
        this.scheduleFileSync()
        this.refreshFileItems()
      },
      base: () => this.fileBase(),
      masterUrl: () => this.masterUrl(),
      download: (blob, fileName) => this.download(blob, fileName)
    })
    this.sectionFilePanel = new SectionFilePanel(this.shadow.getElementById("file-section")!, {
      sighting: () => this.ufoElement.sighting,
      documentUrl: () => this.sceneElement.documentUrl,
      base: () => this.fileBase(),
      masterUrl: () => this.masterUrl(),
      download: (blob, fileName) => this.download(blob, fileName),
      changed: name => {
        this.touch()
        this.ufoElement.refresh()
        if (name === "weather") {
          this.syncWeatherFromTimeline()
          this.syncWeatherSourceState()
        }
        if (name === "place") this.syncPlaceNameField()
        if (name === "lightPollution") {
          const figure = this.ufoElement.sighting.lightPollution
          this.lightPollutionInput.value = figure === undefined ? "" : String(figure)
          this.scheduleLightPollutionLookup()
        }
        this.scheduleFileSync()
        this.refreshFileItems()
      }
    })
    const eventsHost = {
      sighting: () => this.ufoElement.sighting,
      editing: () => this.armHistory(),
      changed: () => {
        this.touch()
        this.ufoElement.refresh()
        this.scheduleHistoryRecord()
        this.refreshTimelineMarks()
        this.scheduleFileSync()
        this.eventsPanel.render()
        this.phenomenonEventsPanel.render()
        this.bodiesEventsPanel.render()
      },
      seek: (t: number) => this.goToMark(t),
      now: () => this.ufoElement.currentTime,
      duration: () => this.ufoElement.seekableDuration,
      currentBody: () => this.bodyEditor?.selectedId ?? this.ufoElement.sighting.interpretation?.bodies[0]?.id,
      currentShapes: () => {
        const timeline = this.ufoElement.sighting.timeline
        return timeline.sourceIds.includes(this.currentSourceId) ? timeline.topOf(this.currentSourceId) : undefined
      },
      shapesLabel: (id: string) => this.shapesLabel(id),
      picked: () => this.refreshTracks(),
      positionFrame: () => this.positionFrame(),
      positionMessages: () => this.messages,
      compassPoint: (azimuthDeg: number) => this.naming.point(azimuthDeg),
      lookedAt: () => {
        const pose = this.ufoElement.sighting.observerTrack.getInterpolatedPoseAt(this.ufoElement.currentTime)
        return pose?.headingDeg === undefined || pose.pitchDeg === undefined ? undefined : { azimuthDeg: pose.headingDeg, altitudeDeg: pose.pitchDeg }
      },
      bodyLabel: (id: string) => {
        const body = this.ufoElement.sighting.interpretation?.bodies.find(candidate => candidate.id === id)
        return this.said.read(body?.title) ?? id
      },
      valueSources: () => this.valueSources()
    }
    this.eventsPanel = new EventsPanel(this.shadow.getElementById("events-section")!, eventsHost, undefined)
    this.phenomenonEventsPanel = new EventsPanel(this.shadow.getElementById("phenomenon-events-section")!, eventsHost, undefined, "phenomenon")
    this.bodiesEventsPanel = new EventsPanel(this.shadow.getElementById("bodies-events-section")!, eventsHost, undefined, "bodies")
    const valuesHost: ValuePanelHost = {
      sighting: () => this.ufoElement.sighting,
      editing: () => this.armHistory(),
      changed: () => {
        this.touch()
        this.ufoElement.refresh()
        this.scheduleHistoryRecord()
        this.scheduleFileSync()
      },
      valueSources: () => this.valueSources()
    }
    this.aroundPanel = new AroundPanel(this.shadow.getElementById("around-section")!, valuesHost)
    this.cropsPanel = new CropsPanel(this.shadow.getElementById("crops-section")!, valuesHost)
    this.mapsPanel = new MapsPanel(this.shadow.getElementById("map-sources-section")!, this.shadow.getElementById("map-images-section")!, {
      ...valuesHost,
      read: text => this.said.read(text) ?? "",
      write: (previous, text) => this.said.write(previous, text, this.writingLanguage),
      ground: () => this.ufoElement.observerMapGround,
      // The step to undo is written once the pointer is released (see scheduleHistoryRecord): a hand that pauses makes no other.
      moving: () => {
        this.touch()
        this.ufoElement.refresh()
        this.scheduleFileSync()
      },
      place: id => { this.ufoElement.placedMapPicture = id },
      reveal: element => {
        this.sectionFolds.reveal(element)
        element.scrollIntoView?.({ block: "nearest" })
      },
      choose: source => this.chooseMapBackdrop(source && new StatedMaps([source]).of(source.id)),
      problem: src => {
        const failure = this.ufoElement.mapPictureFailure(src)
        return failure && this.pictureFailureText(failure)
      },
      embedded: src => {
        return src.startsWith("data:") && src.length > REFERENCE_INLINE_WARNING_BYTES
          ? this.messages.referenceEmbedded.replace("{kb}", String(Math.round(src.length * 3 / 4 / 1024))) : undefined
      }
    })
    // How often a keyframe is taken is the recording's (see Sighting.sampleMs): what the events give is worked out again at that pace.
    this.samplingRateInput.addEventListener("change", () => {
      const ms = Number(this.samplingRateInput.value)
      eventsHost.editing()
      this.ufoElement.sighting.sampleMs = Number.isFinite(ms) && ms > 0 ? ms : undefined
      RecordingEvents.refresh(this.ufoElement.sighting)
      eventsHost.changed()
    })
    this.fileItemSelect = this.shadow.getElementById("file-item") as HTMLSelectElement
    this.fileItemSelect.addEventListener("change", () => this.showFileItem(this.fileItemSelect.value))
    // Blank until the editor's words come (see applyMessages), as the rest of the editor is.
    this.snapshotsPanel.localize(this.messages)
    this.sectionFilePanel.localize(this.messages)
    this.refreshFileItems()
    this.fileAsk = this.shadow.getElementById("file-ask") as HTMLDialogElement
    this.identityAsk = this.shadow.getElementById("identity-ask") as HTMLDialogElement
    this.shadow.getElementById("identity-ask-keep")!.addEventListener("click", () => {
      this.closeIdentityAsk()
      void this.downloadJson(this.identityExportMode)
    })
    this.shadow.getElementById("identity-ask-back")!.addEventListener("click", () => this.closeIdentityAsk())
    this.shadow.getElementById("identity-ask-initials")!.addEventListener("click", () => {
      this.closeIdentityAsk()
      this.writeNamesAsInitials()
    })
    // Escape answers it, and answers with the safe one: what was read goes back.
    this.fileAsk.addEventListener("cancel", event => {
      event.preventDefault()
      this.keepReadingWeather()
    })
    this.shadow.getElementById("file-ask-stop")!.addEventListener("click", () => this.stopReadingWeather())
    this.shadow.getElementById("file-ask-keep")!.addEventListener("click", () => this.keepReadingWeather())
    this.labelObservationGroup = this.shadow.getElementById("label-observation-group")!
    this.labelObserverGroup = this.shadow.getElementById("label-observer-group")!
    this.labelWeatherGroup = this.shadow.getElementById("label-weather-group")!
    this.labelCloudCover = this.shadow.getElementById("label-cloud-cover")!
    this.labelHighCloud = this.shadow.getElementById("label-high-cloud")!
    this.labelIceAlignment = this.shadow.getElementById("label-ice-alignment")!
    this.labelRareIce = this.shadow.getElementById("label-rare-ice")!
    this.labelCloudDarkness = this.shadow.getElementById("label-cloud-darkness")!
    this.labelCloudBase = this.shadow.getElementById("label-cloud-base")!
    this.labelPrecipitationType = this.shadow.getElementById("label-precipitation-type")!
    this.labelPrecipitationIntensity = this.shadow.getElementById("label-precipitation-intensity")!
    this.labelWindDirection = this.shadow.getElementById("label-wind-direction")!
    this.labelWindSpeed = this.shadow.getElementById("label-wind-speed")!
    this.labelStorm = this.shadow.getElementById("label-storm")!
    this.labelCloudsGroup = this.shadow.getElementById("label-clouds-group")!
    this.labelPrecipitationGroup = this.shadow.getElementById("label-precipitation-group")!
    this.labelWindGroup = this.shadow.getElementById("label-wind-group")!
    this.aircraftFlights = new AircraftFlightsPanel(this.shadow.getElementById("aircraft-flights")!, flight => this.aimAtFlight(flight), azimuthDeg => this.naming.point(azimuthDeg))
    this.labelWeatherInferred = this.shadow.getElementById("label-weather-inferred")!
    this.weatherProviderSelect = this.shadow.getElementById("weatherSource") as HTMLSelectElement
    this.weatherFileLink = this.shadow.getElementById("weather-file-link") as HTMLButtonElement
    this.labelInstrument = this.shadow.getElementById("label-instrument")!
    this.optionPrecipitationNone = this.shadow.getElementById("option-precipitation-none")!
    this.optionPrecipitationRain = this.shadow.getElementById("option-precipitation-rain")!
    this.optionPrecipitationSnow = this.shadow.getElementById("option-precipitation-snow")!
    this.optionPrecipitationHail = this.shadow.getElementById("option-precipitation-hail")!
    this.decorList = new ElementList({
      header: this.shadow.getElementById("decor-list-header")!,
      body: this.shadow.getElementById("decor-item")!,
      ids: { list: "decor", remove: "delete-decor", add: "add-decor-building", kinds: "decorKind", kind: value => `option-decor-${value}` },
      actions: [{ id: "look-at-decor", glyph: "🎯", onClick: () => this.lookAtDecor() }],
      onSelect: id => this.selectDecor(id),
      onAdd: kind => this.addDecor(kind as DecorObject["kind"]),
      onRemove: () => this.deleteDecor()
    })
    // In English until the language arrives, which says what they are called: the controls exist, and mean something, from the start.
    this.decorList.setKinds([
      { value: "building", label: "Building" }, { value: "tree", label: "Tree" }, { value: "shrub", label: "Shrub" }, { value: "bridge", label: "Bridge" },
      { value: "wire", label: "Overhead line" }, { value: "crop", label: "Crop row" }, { value: "terrace", label: "Terrace (restanque)" },
      { value: "mound", label: "Stone heap" }, { value: "wall", label: "Dry-stone wall" }, { value: "streetlight", label: "Streetlight" },
      { value: "trafficlight", label: "Traffic light" }, { value: "peak", label: "Peak" }, { value: "road", label: "Road" }, { value: "crossing", label: "Pedestrian crossing" }, { value: "roadsign", label: "Road sign" }, { value: "lamp", label: "Lamp" },
      { value: "vehicle", label: "Vehicle" }, { value: "aircraft", label: "Aircraft" }, { value: "ship", label: "Ship" }, { value: "animal", label: "Animal" }, { value: "entity", label: "Being" },
      { value: "observer", label: "Other observer", hidden: true }
    ])
    this.decorList.setLabels({ list: "Environment", remove: "Delete decor", add: "Add", empty: "No decor", actions: { "look-at-decor": "Look at it" } })
    this.observerList = new ElementList({
      header: this.shadow.getElementById("observer-list-header")!,
      body: this.shadow.getElementById("observer-item")!,
      ids: { list: "observer-pick", remove: "delete-observer", add: "add-decor-observer" },
      actions: [{ id: "look-at-observer", glyph: "🎯", onClick: () => this.lookAtDecor() }],
      onSelect: id => this.selectObserver(id),
      onAdd: () => this.addDecor("observer"),
      onRemove: () => this.deleteDecor()
    })
    this.observerList.setLabels({ list: "Observer", remove: "Delete observer", add: "Add observer", actions: { "look-at-observer": "Look at it" } })
    this.sceneryStatus = this.shadow.getElementById("scenery-status")!
    this.keepOffer = this.shadow.getElementById("keep-offer")!
    this.shadow.getElementById("keep-offer-keep")!.addEventListener("click", () => this.keepChecked())
    this.shadow.getElementById("keep-offer-live")!.addEventListener("click", () => this.closeKeepOffer())
    this.sceneryWarning = this.shadow.getElementById("scenery-warning")!
    this.scenerySource = this.shadow.getElementById("scenery-source") as HTMLSelectElement
    this.labelScenerySource = this.shadow.getElementById("label-scenery-source")!
    this.sceneryRadius = this.shadow.getElementById("scenery-radius") as HTMLInputElement
    this.labelSceneryRadius = this.shadow.getElementById("label-scenery-radius")!
    this.sceneryRadius.value = this.readSceneryRadius()
    this.surroundings = new SurroundingsPlanter(this.sceneryStatus, {
      decor: () => this.ufoElement.sighting.decor,
      setDecor: decor => this.setPlantedDecor(decor),
      removed: () => this.ufoElement.sighting.decorRemovals,
      woodland: (lat, lng, radiusM, current) => this.askWoodland(lat, lng, radiusM, current),
      withdrawWoodland: () => {
        if (this.ufoElement.sighting.snapshots?.woodland?.observationYear !== undefined) this.storeWoodland(undefined)
        this.showWoodland()
      },
      kindName: kind => this.decorList.kindLabel(kind),
      cite: source => this.citeSource(source),
      surveyed: () => this.offerToKeep(),
      busy: (on, label) => this.sceneElement.setBusy(on, label),
      holdRoads: held => this.sceneElement.holdRoads(held),
      centre: () => this.plantingCentre(),
      track: () => this.ufoElement.sighting.observerTrack.toJSON().keyframes
        .map(keyframe => ({ lat: keyframe.pose.lat, lng: keyframe.pose.lng }))
        .filter((point): point is { lat: number, lng: number } => typeof point.lat === "number" && typeof point.lng === "number")
    }, this.messages,
    async (lat, lng) => this.surroundingsProvider
      ? (this.surroundingsProvider.covers(lat, lng) ? this.surroundingsProvider : undefined)
      : (await import("../modules/providers/terrain/surroundingsSources.js")).SurroundingsSources.providerFor(this.sceneryInUse, lat, lng),
    { radiusM: Number(this.sceneryRadius.value) })
    // The first survey of the registry unless the author chose another, or none, which the browser remembers: asking sends the place to a
    // service, and that is the author's to allow.
    this.sceneryChoice = this.readSceneryChoice()
    this.surroundings.setEnabled(this.sceneryAsked())
    this.shadow.getElementById("scenery-file-link")!.addEventListener("click", () => this.openFileItem("decor"))
    this.scenerySource.addEventListener("change", () => {
      // The file: the scenery is what the recording says, and no survey is asked; the survey the browser remembers stays remembered.
      const fromFile = this.scenerySource.value === SightingEditorElement.FILE_SOURCE
      this.setDecorFromFile(fromFile)
      if (fromFile) {
        this.syncSceneryPicker()
        return
      }
      this.sceneryChoice = this.recordingScenery = this.scenerySource.value
      this.writeSceneryChoice(this.sceneryChoice)
      this.surroundings.setEnabled(this.sceneryAsked())
      this.syncSceneryPicker()
      if (this.sceneryChoice === SightingEditorElement.NO_SCENERY) {
        // None: the scenery is the author's alone, so what a survey brought goes (and comes back with Undo); what they placed stays.
        this.surroundings.withdraw()
        return
      }
      // Another survey is another answer for the place the recording stands at: asked at once, and what the first brought is replaced.
      const standing = this.plantingCentre()
      if (standing) void this.surroundings.survey(standing.lat, standing.lng)
    })
    this.sceneryRadius.addEventListener("input", () => {
      const radius = Number(this.sceneryRadius.value)
      if (!Number.isFinite(radius) || radius < 20) return
      this.writeSceneryRadius(this.sceneryRadius.value)
      const standing = this.plantingCentre()
      this.surroundings.radiusChanged(radius, standing?.lat, standing?.lng)
    })
    void this.fillScenerySources()
    this.undoButton = this.shadow.getElementById("undo") as HTMLButtonElement
    this.redoButton = this.shadow.getElementById("redo") as HTMLButtonElement
    this.referenceSelect = this.shadow.getElementById("reference") as HTMLSelectElement
    this.deleteReferenceButton = this.shadow.getElementById("delete-reference") as HTMLButtonElement
    this.referenceTitleInput = this.shadow.getElementById("referenceTitle") as HTMLInputElement
    this.referenceSourceInput = this.shadow.getElementById("reference-source") as InputFileElement
    this.referenceMetadata = this.shadow.getElementById("reference-metadata") as MediaMetadataElement
    this.referenceKindSelect = this.shadow.getElementById("referenceKind") as HTMLSelectElement
    this.referenceCreditInput = this.shadow.getElementById("referenceCredit") as HTMLInputElement
    this.referenceCreditUrlInput = this.shadow.getElementById("referenceCreditUrl") as HTMLInputElement
    this.referenceTInput = this.shadow.getElementById("referenceT") as HTMLInputElement
    this.referenceVideoFromInput = this.shadow.getElementById("referenceVideoFrom") as HTMLInputElement
    this.referenceVideoToInput = this.shadow.getElementById("referenceVideoTo") as HTMLInputElement
    this.referenceVideoRateInput = this.shadow.getElementById("referenceVideoRate") as HTMLInputElement
    this.referenceRemoveKeyButton = this.shadow.getElementById("reference-remove-key") as HTMLButtonElement
    this.referenceDrawingInput = this.shadow.getElementById("referenceDrawing") as HTMLInputElement
    this.referenceOpacityInput = this.shadow.getElementById("referenceOpacity") as HTMLInputElement
    this.referenceHeadingInput = this.shadow.getElementById("referenceHeading") as HTMLInputElement
    this.referencePitchInput = this.shadow.getElementById("referencePitch") as HTMLInputElement
    this.referenceRollInput = this.shadow.getElementById("referenceRoll") as HTMLInputElement
    this.referenceFovInput = this.shadow.getElementById("referenceFov") as HTMLInputElement
    this.referenceUsePoseButton = this.shadow.getElementById("reference-use-pose") as HTMLButtonElement
    this.referenceStatus = this.shadow.getElementById("reference-status")!
    this.referenceLandmarkStatus = this.shadow.getElementById("reference-landmark-status")!
    this.referenceFailure = this.shadow.getElementById("reference-failure")!
    this.addReferenceButton = this.shadow.getElementById("add-reference") as HTMLButtonElement
    this.referenceAddMenu = new AddMenu(this.addReferenceButton, "reference-add-kind", kind => this.addReferenceOfKind(kind), kind => ({
      address: "reference-add-address", file: "reference-add-file-option", street: "reference-add-street"
    })[kind] ?? `reference-add-${kind}`)
    this.setReferenceAddKinds("From an address", "From a file", "Street-level pictures nearby")
    this.referenceLandmarksSelect = this.shadow.getElementById("reference-landmarks") as HTMLSelectElement
    this.addReferenceLandmarkButton = this.shadow.getElementById("add-reference-landmark") as HTMLButtonElement
    this.deleteReferenceLandmarkButton = this.shadow.getElementById("delete-reference-landmark") as HTMLButtonElement
    this.referenceLandmarkLabelInput = this.shadow.getElementById("referenceLandmarkLabel") as HTMLInputElement
    this.findGhostsButton = this.shadow.getElementById("reference-find-ghosts") as HTMLButtonElement
    this.ghostsStatus = this.shadow.getElementById("reference-ghosts-status")!
    this.findGhostsButton.addEventListener("click", () => void this.findGhosts())
    this.ghostsShownButton = this.shadow.getElementById("reference-ghosts-shown") as HTMLButtonElement
    this.analysisSection = this.shadow.getElementById("reference-analysis-section") as HTMLElement
    this.ghostsSection = this.shadow.getElementById("reference-ghosts-section") as HTMLElement
    this.analysisHost = this.shadow.getElementById("reference-analysis-host") as HTMLElement
    // The video is analysed in the section that unfolds it: the panel comes with the reference's video as soon as the section is opened.
    new MutationObserver(() => this.showVideoAnalysis()).observe(this.analysisSection, { attributeFilter: ["data-unfolded"] })
    this.ghostsShownButton.addEventListener("click", () => {
      this.ghostsShown = !this.ghostsShown
      this.syncGhostsShown()
      this.ufoElement.refresh()
    })
    this.labelReferenceLandmarks = this.shadow.getElementById("label-reference-landmarks")!
    this.labelReferenceLandmarkLabel = this.shadow.getElementById("label-reference-landmark-label")!
    this.referenceAdoptPoseButton = this.shadow.getElementById("reference-adopt-pose") as HTMLButtonElement
    this.traceImportInput = this.shadow.getElementById("trace-import") as InputFileElement
    this.traceSelect = this.shadow.getElementById("trace") as HTMLSelectElement
    this.deleteTraceButton = this.shadow.getElementById("delete-trace") as HTMLButtonElement
    this.traceTitleInput = this.shadow.getElementById("traceTitle") as HTMLInputElement
    this.traceSourceInput = this.shadow.getElementById("traceSource") as HTMLInputElement
    this.traceStatus = this.shadow.getElementById("trace-status")!
    this.labelTraceImport = this.shadow.getElementById("label-trace-import")!
    this.addTraceButton = this.shadow.getElementById("add-trace") as HTMLButtonElement
    this.labelTraceTitle = this.shadow.getElementById("label-trace-title")!
    this.labelTraceSource = this.shadow.getElementById("label-trace-source")!
    this.referenceStreetSelect = this.shadow.getElementById("reference-street") as HTMLSelectElement
    this.referenceStreetAddButton = this.shadow.getElementById("reference-street-add") as HTMLButtonElement
    this.referenceFields = [
      this.referenceTitleInput, this.referenceKindSelect, this.referenceCreditInput,
      this.referenceCreditUrlInput, this.referenceTInput, this.referenceVideoFromInput, this.referenceVideoToInput, this.referenceVideoRateInput, this.referenceDrawingInput, this.referenceOpacityInput,
      this.referenceHeadingInput, this.referencePitchInput, this.referenceRollInput, this.referenceFovInput
    ]
    this.milestoneSelect = this.shadow.getElementById("milestone") as HTMLSelectElement
    this.milestoneLabelInput = this.shadow.getElementById("milestoneLabel") as HTMLInputElement
    this.milestoneNoteInput = this.shadow.getElementById("milestoneNote") as HTMLInputElement
    this.addMilestoneButton = this.shadow.getElementById("add-milestone") as HTMLButtonElement
    this.deleteMilestoneButton = this.shadow.getElementById("delete-milestone") as HTMLButtonElement
    this.goToMilestoneButton = this.shadow.getElementById("go-to-milestone") as HTMLButtonElement
    // The drop-down gives way to a window of pictures (see ModelPicker), over the same options.
    this.modelPicker = new ModelPicker(this.shadow, () => ({
      title: this.messages.modelPickerTitle, close: this.messages.modelPickerClose, choose: this.messages.modelPickerChoose,
      address: this.messages.decorModelAdvanced, addressUrl: this.messages.decorModelUrl, addressName: this.messages.decorModelTitle,
      addressAuthor: this.messages.decorModelAuthor, addressLicense: this.messages.decorModelLicense, addressSource: this.messages.decorModelSource,
      addressUse: this.messages.modelPickerUse, addressIncomplete: this.messages.modelPickerIncomplete
    }))
    this.decorParametersHost = this.shadow.getElementById("decor-parameters")!
    this.decorParameterForm = new ParameterForm(this.decorParametersHost, "en", "decorParam.")
    const decorValues = { said: () => this.said, writingLanguage: () => this.writingLanguage }
    this.shadow.querySelector<HTMLButtonElement>("#decor-removed button")!.onclick = () => {
      const sighting = this.ufoElement.sighting
      const id = this.shadow.querySelector<HTMLSelectElement>("#decor-removed select")!.value
      const object = sighting.decorRemovals?.find(o => o.id === id)
      if (!object || sighting.decor.some(o => o.id === id)) return
      sighting.decorRemovals = sighting.decorRemovals?.filter(o => o.id !== id)
      sighting.decor = [...sighting.decor, object]
      this.currentDecorId = id
      this.touch()
      this.refreshDecorList()
      this.ufoElement.refresh()
      this.scheduleFileSync()
      this.scheduleHistoryRecord()
    }
    this.decorHistory = new DecorHistory(this.shadow.getElementById("decor-history") as HTMLDetailsElement,
      this.messages.decorHistory, (id, value) => {
        const sighting = this.ufoElement.sighting
        sighting.decor = sighting.decor.map(object => {
          if (object.id !== id) return object
          const edited = { ...object }
          if (value) edited.historicalCorrection = value
          else delete edited.historicalCorrection
          return edited
        })
        this.touch()
        this.refreshDecorList()
        this.ufoElement.refresh()
        this.scheduleFileSync()
        this.refreshFileItems()
        this.scheduleHistoryRecord()
      })
    this.decorBaseHost = this.shadow.getElementById("decor-base")!
    this.decorStateHost = this.shadow.getElementById("decor-state")!
    this.decorBaseForm = new ParameterForm(this.decorBaseHost, "en", "decorBase.", decorValues, (spec, select) => this.enhanceDecorModelChoice(spec, select))
    this.decorStateForm = new ParameterForm(this.decorStateHost, "en", "decorState.", decorValues)
    this.labelDecorGroup = this.shadow.getElementById("label-decor-group")!
    this.labelMilestones = this.shadow.getElementById("label-milestones")!
    this.labelMilestoneLabel = this.shadow.getElementById("label-milestone-label")!
    this.labelMilestoneNote = this.shadow.getElementById("label-milestone-note")!

    this.ufoElement.canvasElement.addEventListener("pointerdown", event => {
      // The right button opens the menu of what is under it (see onContextMenu): it neither drags nor clicks, and a selection it presses on stays.
      if (event.button === 0) this.onPointerDown(event)
    })
    this.ufoElement.canvasElement.addEventListener("pointermove", event => this.onPointerMove(event))
    // While it plays, nothing on the scene can be edited, so a click on it is what it is in a player: the pause. Only a click (a press
    // let go where it was taken), not the end of a drag turning the view, and never while a take is being recorded, which plays too.
    let pressed: { x: number, y: number, playing: boolean } | undefined
    this.ufoElement.canvasElement.addEventListener("pointerdown", event => {
      pressed = { x: event.clientX, y: event.clientY, playing: this.ufoElement.playbackState === "playing" }
    })
    this.ufoElement.canvasElement.addEventListener("click", event => {
      const press = pressed
      pressed = undefined
      if (!press?.playing || this.isRecording || this.ufoElement.playbackState !== "playing") return
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > SightingEditorElement.CLICK_SLOP_PX) return
      this.ufoElement.togglePlayPause()
      this.syncPlaybackControls()
    })
    this.ufoElement.canvasElement.addEventListener("contextmenu", event => this.onContextMenu(event))
    this.contextGroupButton.addEventListener("click", () => this.groupSelected())
    this.contextUngroupButton.addEventListener("click", () => this.ungroupSelected())
    this.contextDuplicateButton.addEventListener("click", () => this.duplicateSelected())
    this.contextBringToFrontButton.addEventListener("click", () => this.bringSelectedToFront())
    this.contextSendToBackButton.addEventListener("click", () => this.sendSelectedToBack())
    this.contextDeleteButton.addEventListener("click", () => {
      this.hideContextMenu()
      this.deleteShape()
    })
    this.contextAddVertexButton.addEventListener("click", () => this.addVertexAtContextMenu())
    this.contextDeleteVertexButton.addEventListener("click", () => this.deleteVertexAtContextMenu())
    this.contextViewAccountButton.addEventListener("click", () => this.viewObserverAccount())
    this.contextWindowWitnessButton.addEventListener("click", () => this.observeFromWindow())
    // Syncs synchronously right after each call rather than waiting for the next "timeupdate" —
    // play()/toggleLoop() take effect immediately but the first actual frame/tick (what
    // "timeupdate" fires on) is scheduled via requestAnimationFrame, so without this the button's
    // own icon/aria-pressed would lag a frame behind what just happened. Mirrors how UfoElement's
    // own (hidden, here) internal toolbar already updates itself synchronously on click.
    this.playPauseButton.addEventListener("click", () => {
      // The play button is the editor's own, outside the scene, so the scene never sees this gesture:
      // its weather and engine sound have to be unlocked here (see SceneElement.resumeWeatherAudio),
      // or playing would be silent until some weather edit happened to do it.
      this.sceneElement.resumeWeatherAudio()
      this.ufoElement.togglePlayPause()
      this.syncPlaybackControls()
    })
    // The sound, which the player's own button no longer reaches here (its controls are hidden in favour of this row): the same
    // mute and volume, as the player holds them, and told back whenever they change (see syncSoundControls).
    const mute = this.shadow.getElementById("editor-mute") as HTMLButtonElement
    const volume = this.shadow.getElementById("editor-volume") as HTMLInputElement
    this.ufoElement.bindPlaybackKeys(this, this.playPauseButton, mute, () => this.isRecording)
    mute.addEventListener("click", () => {
      this.sceneElement.resumeWeatherAudio()
      this.ufoElement.toggleMuted()
    })
    volume.addEventListener("input", () => {
      this.sceneElement.resumeWeatherAudio()
      this.ufoElement.volume = Number(volume.value)
    })
    this.ufoElement.addEventListener("mutedchange", () => this.syncSoundControls())
    this.seekInput.addEventListener("input", () => (this.ufoElement.currentTime = this.timelineMarks.snap(Number(this.seekInput.value))))
    this.previousMarkButton.addEventListener("click", () => this.goToMark(this.timelineMarks.previous(this.ufoElement.currentTime)))
    this.nextMarkButton.addEventListener("click", () => this.goToMark(this.timelineMarks.next(this.ufoElement.currentTime)))
    this.recordButton.addEventListener("click", () => this.toggleRecording())
    this.deleteShapeButton.addEventListener("click", () => this.deleteShape())
    this.exportButton.addEventListener("click", () => this.exportJson())
    this.exportKmlButton.addEventListener("click", () => void this.exportFigures("kml"))
    this.exportGeoJsonButton.addEventListener("click", () => void this.exportFigures("geojson"))
    this.saveButton.addEventListener("click", () => this.exportJson())
    this.shareButton.addEventListener("click", () => this.openShare())
    this.importInput.addEventListener("filepick", event => {
      const pick = (event as CustomEvent<InputFilePick>).detail
      if (pick.file) void this.importFromFile(pick.file)
      else void this.importFromUrl(pick.url)
    })
    this.accountSourceSelect.addEventListener("change", () => this.updateObserverMetadata())
    this.accountUrlInput.addEventListener("input", () => this.updateSourceUrl())
    this.accountFollowedUpSelect.addEventListener("change", () => this.updateObserverMetadata())
    // A value of the whole recording, not of a pose: a tripod stays a tripod. Blank is the default.
    this.swayInput.addEventListener("input", () => {
      this.ufoElement.sighting.sway = this.numberOrUndefined(this.swayInput.value)
      this.ufoElement.refresh()
    })
    // A value of the whole recording too: the glass in front and what is on it. Blank fields state nothing (and blank drops follow the rain).
    for (const field of [this.lensGlassSelect, this.lensDropsInput, this.lensCondensationInput, this.lensDirtInput, this.lensShelteredInput]) {
      field.addEventListener(field instanceof HTMLSelectElement || field.type === "checkbox" ? "change" : "input", () => this.updateLens())
    }
    // A value of the whole recording: unticked, the sky is entered by hand, and no source adds to it.
    this.skySourcesInput.addEventListener("change", () => {
      this.ufoElement.sighting.skySources = this.skySourcesInput.checked ? undefined : false
      this.ufoElement.refresh()
      this.refreshSkyCandidates()
      this.showAircraftStatus()
    })
    // A value of the place, not of a pose: the towns do not move during an observation. Blank is a
    // natural sky.
    // Typed, it is the author's and no record replaces it; emptied, it is the atlas's to answer again.
    this.lightPollutionInput.addEventListener("input", () => {
      const sighting = this.ufoElement.sighting
      sighting.lightPollution = this.numberOrUndefined(this.lightPollutionInput.value)
      sighting.provenance.clear("lightPollution")
      // The author's figure is the sky of the whole scene: none of the atlas's along the way stands beside it.
      sighting.lightPollutionTrack = undefined
      sighting.provenance.clear("lightPollutionTrack")
      // Nor the atlas's map round the place, whose directions are spread over the figure (see LightPollutionAround).
      sighting.lightPollutionAround = undefined
      sighting.provenance.clear("lightPollutionAround")
      this.lightPollutionLookup = undefined
      this.ufoElement.refresh()
      if (sighting.lightPollution === undefined) this.scheduleLightPollutionLookup()
      else this.syncLightPollutionStatus()
    })
    this.narrativeDraftButton.addEventListener("click", () => this.draftFromDescription())
    this.narrativeStopButton.addEventListener("click", () => this.narrativeAbort?.abort())
    this.shadow.getElementById("narrative-attachments")!.addEventListener("filepick",
      event => this.addNarrativeAttachments((event as CustomEvent<InputFilePick>).detail))
    // The provider picker (with its credit) and its settings are built in script, from the registry
    // and from the provider — see refreshSourceRows and renderNarrativeSettings. Done here and not
    // only in applyMessages, which never runs for an English reader (see loadLocaleMessages).
    this.renderNarrativeSettings()
    this.durationElement.addEventListener("durationchange", event => {
      const { seconds, text } = (event as CustomEvent<{ seconds: number | undefined, text: string | undefined }>).detail
      // What was stated, when it was not exact, goes beside the one length the simulation is played at.
      this.ufoElement.sighting.event.durationText = text
      this.ufoElement.durationSeconds = seconds
      // Keyframes placed against the previous length keep their own positions on the new one.
      if (this.ufoElement.sighting.timeline.hasSpan) this.ufoElement.sighting.timeline.setSpan((seconds ?? 0) * 1000)
      this.ufoElement.refresh() // otherwise the seek bar's max (seekableDuration) only updates on the next tick
      this.updateDurationValidity()
      // A longer observation spans more hours of record, so its weather is a different (possibly
      // multi-keyframe) answer — see WeatherInference.sampleTimes.
      this.scheduleWeatherLookup()
      // ...and a longer way for one who moves, under more skies (see lookUpLightPollutionAlong).
      this.scheduleLightPollutionLookup()
    })
    // Same plain-click-collapses-to-one-shape semantics as clicking directly on canvas — see
    // selectUnit's own doc comment (also picks up the picked shape's group, if any; selectUnit
    // itself already resyncs the toolbar, no separate onSelectionOrTimeChanged() call needed).
    this.sourceSelect.addEventListener("change", () => this.selectUnit(this.sourceSelect.value))
    this.shapeTitleInput.addEventListener("input", () => this.updateShapeTitle())
    this.starsBetweenSelect.addEventListener("change", () => this.updateStarsBetween())
    // Before anything under it: a field pointed at for a passage is picked, not edited (see pointSource).
    this.shadow.addEventListener("click", event => this.pointed(event), true)
    this.shadow.getElementById("point-cancel")!.addEventListener("click", () => this.endPointing(undefined))
    // The date made imprecise shows the dates a case may leave open; the place said uncertain, its places (see uncertainParts).
    this.shadow.addEventListener("datemodechange", () => this.refreshUncertainParts())
    const placeUncertain = this.shadow.getElementById("place-uncertain")!
    // "précis"/"imprécis" qualifies the place as a date's "précise"/"imprécise" does it: right after its name (see FieldQualifier).
    FieldQualifier.place(this.placeNameInput, placeUncertain)
    placeUncertain.addEventListener("click", () => {
      this.placeUncertainAsked = !this.placeUncertainAsked
      this.refreshUncertainParts()
    })
    this.shapeRotationInput.addEventListener("input", () => this.updateShapeRotation())
    this.apparentWidthInput.addEventListener("input", () => this.typing(this.apparentWidthInput, () => this.onApparentWidthInput()))
    this.realWidthInput.addEventListener("input", () => this.typing(this.realWidthInput, () => this.onRealWidthInput()))
    this.objectDistanceInput.addEventListener("input", () => this.typing(this.objectDistanceInput, () => this.onDistanceInput()))
    this.sizeLockSelect.addEventListener("change", () => this.applySizeLock())
    this.clearDistanceHypothesisButton.addEventListener("click", () => this.clearDistanceHypothesis())
    this.undoButton.addEventListener("click", () => this.undo())
    this.redoButton.addEventListener("click", () => this.redo())
    this.referenceSelect.addEventListener("change", () => this.selectReference(this.referenceSelect.value))
    this.deleteReferenceButton.addEventListener("click", () => this.deleteReference())
    for (const field of this.referenceFields) field.addEventListener("input", () => this.updateReference())
    this.referenceUsePoseButton.addEventListener("click", () => this.useObserverPoseForReference())
    this.referenceRemoveKeyButton.addEventListener("click", () => this.removeReferenceKey())
    this.referenceSourceInput.addEventListener("filepick", event => void this.setReferenceSource((event as CustomEvent<InputFilePick>).detail))
    this.addReferenceLandmarkButton.addEventListener("click", () => this.armLandmark())
    this.deleteReferenceLandmarkButton.addEventListener("click", () => this.deleteLandmark())
    this.referenceLandmarksSelect.addEventListener("change", () => this.selectLandmark(this.referenceLandmarksSelect.value))
    this.referenceLandmarkLabelInput.addEventListener("input", () => this.updateLandmarkLabel())
    this.referenceAdoptPoseButton.addEventListener("click", () => this.adoptReferencePose())
    this.addTraceButton.addEventListener("click", () => {
      const row = this.shadow.getElementById("trace-import-row")!
      row.hidden = false
      if (this.traceImportInput.mode === "file") this.traceImportInput.openPicker()
      else this.traceImportInput.focus()
    })
    this.traceImportInput.addEventListener("filepick", event => void this.addTraces((event as CustomEvent<InputFilePick>).detail))
    this.traceSelect.addEventListener("change", () => this.selectTrace(this.traceSelect.value))
    this.deleteTraceButton.addEventListener("click", () => this.deleteTrace())
    this.traceTitleInput.addEventListener("input", () => this.writeTraceFields())
    this.traceSourceInput.addEventListener("input", () => this.writeTraceFields())
    this.referenceStreetAddButton.addEventListener("click", () => this.addStreetPicture())
    // The wheel changes the picture's field while it is being lined up — and only then, so that a
    // page scrolls as usual over a scene nobody is registering anything on.
    this.ufoElement.canvasElement.addEventListener("wheel", event => this.onReferenceWheel(event), { passive: false })
    this.ufoElement.canvasElement.addEventListener("wheel", event => this.onBodyWheel(event), { passive: false })
    this.addMilestoneButton.addEventListener("click", () => this.addMilestone())
    this.deleteMilestoneButton.addEventListener("click", () => this.deleteMilestone())
    this.goToMilestoneButton.addEventListener("click", () => {
      if (this.currentMilestoneT !== undefined) this.goToMark(this.currentMilestoneT)
    })
    this.milestoneSelect.addEventListener("change", () => this.selectMilestone(Number(this.milestoneSelect.value)))
    for (const input of [this.milestoneLabelInput, this.milestoneNoteInput]) {
      input.addEventListener("input", () => this.updateMilestone())
    }
    this.showMeteorButton.addEventListener("click", () => this.showNextMeteor())
    this.shadow.getElementById("add-own-aircraft")!.addEventListener("click", () => this.addOwnAircraft())
    this.showCometButton.addEventListener("click", () => this.lookAtComet())
    this.showNovaButton.addEventListener("click", () => this.lookAtNova())
    this.showSatelliteButton.addEventListener("click", () => this.showNextSatellite())
    this.showFireballButton.addEventListener("click", () => this.showNextFireball())
    // The fireballs on record arrive after the line was first stated: the clause has news.
    // A picture that arrived, or could not be had, changes what is said under its fields.
    this.sceneElement.addEventListener(AIRCRAFT_CHANGE_EVENT, () => this.showAircraftStatus())
    this.sceneElement.addEventListener(REFERENCES_CHANGE_EVENT, () => {
      const reference = this.currentReference()
      if (reference) this.syncReferenceStatus(reference)
    })
    this.sceneElement.addEventListener(FIREBALLS_CHANGE_EVENT, () => {
      this.skyCandidatesKey = undefined
      this.refreshSkyCandidates()
    })
    // The element sets arrive after the line was first stated, or turn out not to exist: either way
    // the satellite clause has something new to say.
    this.sceneElement.addEventListener(SATELLITES_CHANGE_EVENT, () => {
      this.skyCandidatesKey = undefined
      this.refreshSkyCandidates()
    })
    // The single funnel for "the recording changed, a consumer composing this element (e.g. a
    // live <rr0-scene> preview) should resync" — refresh() (called after every mutation: shape
    // edits, drag, observer/time edits, duration) always ends in a timeupdate on the *nested*
    // ufoElement, which is shadow-DOM-internal and wouldn't otherwise reach outside listeners
    // (UfoElement's timeupdate isn't `composed`). Re-dispatching our own event here is what makes
    // it visible to the outside without exposing the nested element itself.
    this.ufoElement.addEventListener("timeupdate", () => {
      this.onSelectionOrTimeChanged()
      this.syncVideoRegistrationFields()
      this.syncPlaybackControls()
      this.scheduleFileSync()
      this.dispatchEvent(new CustomEvent("sightingchange"))
    })
    // On the editor itself, NEVER on document. A keydown only reaches this if it was dispatched
    // inside the editor, which is the only place its shortcuts mean anything — an editor embedded
    // in a real page shares that page with other forms, and Backspace in a site's own search box is
    // not a request to delete the shape being edited.
    //
    // Guarding a document-level listener by inspecting the event's target instead is what this used
    // to do, and it cannot be made to work: a field inside a CLOSED shadow root (rr0.org's own
    // <rr0-search> is one) never appears in composedPath() at all — the path stops at the host, the
    // "is it an input?" test sees a custom element, and the delete goes through. Scope is the fix;
    // the target test below stays only for the editor's OWN fields.
    //
    // Never removed: a listener on the element dies with it, and removing it in
    // disconnectedCallback (as this did) meant an editor moved in the DOM lost its shortcuts for
    // good, since it is only ever attached here in the constructor.
    this.addEventListener("keydown", this.handleKeyDown)

    // An oval or a polygon is picked when the shape is added, and kept: another kind is another shape (delete this one, add that one).
    // A model is picked there too, and adds ovals and polygons like any other (see ShapeModel).
    this.shapeAddMenu = new AddMenu(this.addShapeButton, "add-shape-kind", kind => {
      const model = ShapeModel.byId(kind)
      if (model) {
        this.addModel(model)
        return
      }
      this.currentAppearance = { ...this.currentAppearance, presetId: kind as ShapePresetId }
      this.addShape()
    }, kind => `add-shape-${kind}`)
    this.shapeAddMenu.setKinds(this.shapeAddKinds())
    this.colorInput.addEventListener("input", () => this.setAppearance({ color: this.colorInput.value }))
    this.transparencyInput.addEventListener("input", () =>
      this.setAppearance({ transparency: Number(this.transparencyInput.value) })
    )
    this.brightnessInput.addEventListener("input", () =>
      this.setAppearance({ brightness: Number(this.brightnessInput.value) })
    )
    this.blurInput.addEventListener("input", () => {
      this.setAppearance({ blur: Number(this.blurInput.value) })
      this.refreshBlurDistanceBound()
    })
    this.haloScaleInput.addEventListener("input", () =>
      this.setAppearance({ haloScale: Number(this.haloScaleInput.value) })
    )

    for (const input of [this.latInput, this.lngInput, this.headingInput, this.pitchInput, this.rollInput, this.elevationInput]) {
      input.addEventListener("input", () => this.updateObserver())
    }
    // The optics are pose fields like the rest — see ObserverPose.fNumber's own doc comment — so
    // they keyframe through the very same path.
    for (const input of [this.focalLengthInput, this.fNumberInput, this.exposureInput, this.focusDistanceInput]) {
      input.addEventListener("input", () => this.updateObserver())
    }
    // The film's speed and how the device metered are the recording's, not a pose's: one for the whole of it.
    this.isoInput.addEventListener("input", () => this.updateExposureSettings())
    this.filmStockSelect.addEventListener("change", () => this.updateExposureSettings())
    this.meteringSelect.addEventListener("change", () => this.updateExposureSettings())
    for (const field of [this.thermalGainSelect, this.thermalPolaritySelect]) field.addEventListener("change", () => this.updateThermalDisplay())
    for (const field of [this.thermalLevelInput, this.thermalSpanInput]) field.addEventListener("input", () => this.updateThermalDisplay())
    // Told before the fields' own listeners above, since it made them first: how the place was said is known when it is written.
    this.observerPosition.addEventListener("positionchange", event => {
      this.observerSaid = (event as CustomEvent<PositionChange>).detail.said
      if (!this.observerPosition.relative) return
      // Said from a decor object, the observer is moved and the decor is not: where it sets off moves with them (see keepDecorInPlace).
      const from = this.plantingCentre()
      this.updateObserver()
      this.keepDecorInPlace(from, this.plantingCentre())
    })
    this.observerPosition.addEventListener("basischange", event => this.writeObserverBasis((event as CustomEvent).detail.entry))
    this.searchPlaceButton.addEventListener("click", () => void this.searchPlace())
    // Enter in the name field runs the same search — the reflex in any search box, and the reason
    // the field isn't inside a <form> that would try to submit the page instead.
    for (const input of [this.placeNameInput, this.placeSaidInput]) {
      input.addEventListener("keydown", event => {
        if (event.key !== "Enter") return
        event.preventDefault()
        void this.searchPlace()
      })
    }
    this.placeSaidInput.addEventListener("input", () => this.updatePlaceSaid())
    this.placeMatchSelect.addEventListener("change", () => this.applyPlaceMatch(this.placeMatchSelect.selectedIndex))
    // Retyping the name makes the previous candidates stale — they described a different search.
    this.placeNameInput.addEventListener("input", () => this.updatePlaceName())
    // Reading the heading off the compass is the whole point of editing this field: the compass points are shown while it is focused (see
    // refreshSceneField), as while a drag turns the view.
    this.headingInput.addEventListener("input", () => this.refreshHeadingPoint())
    // A filter is a pose field like the aperture (see ObserverPose.filter): put on or taken off at
    // the playhead, and held until the next keyframe that says otherwise.
    this.filterSelect.addEventListener("change", () => this.updateObserver())
    // Another instrument from the playhead on, like the filter a pose field (see ObserverPose.instrument): the frame and the optics
    // shown follow it.
    this.poseInstrumentSelect.addEventListener("change", () => {
      this.updateObserver()
      this.sceneElement.applyFrameFormat()
      this.refreshFilterOptions()
      this.syncOpticsFromInstrument()
    })
    this.instrumentSelect.addEventListener("change", () => {
      const previous = this.ufoElement.sighting.instrument
      this.ufoElement.sighting.instrumentId = this.instrumentSelect.value
      // Not just a resize: every stated angle now lands at a different place AND a different size
      // on the image, and a shape drawn in several parts comes apart unless both follow — see
      // SightingShapes.reproject.
      // Captured BEFORE the field is retuned, since the shapes on screen were drawn under it.
      const fieldBefore = new Map(
        this.ufoElement.sighting.timeline.allKeyframes.map(keyframe => [
          keyframe.t,
          SightingShapes.fovOf(this.ufoElement.sighting, keyframe.t)
        ])
      )
      this.retuneFieldOfView(previous)
      this.retuneExposure(previous)
      SightingShapes.reproject(this.ufoElement.sighting, previous, fieldBefore)
      // The picture's own shape changes with it — a square 126 frame, a phone held upright — and
      // both the sky and the shapes drawn over it have to take it at the same moment.
      this.sceneElement.applyFrameFormat()
      this.refreshFilterOptions()
      this.syncOpticsFromInstrument()
      this.ufoElement.refresh()
      this.dispatchEvent(new CustomEvent("sightingchange"))
    })
    const reconstruction = this.shadow.getElementById("reconstruction") as HTMLSelectElement
    this.shadow.getElementById("add-reconstruction")!.addEventListener("click", () => this.navigation?.choose())
    this.shadow.getElementById("back-to-account")!.addEventListener("click", event => {
      event.preventDefault()
      if (this.reading) this.navigation?.choose(0)
    })
    reconstruction.addEventListener("change", () => {
      const choices = this.navigation
      if (!choices || reconstruction.selectedIndex < 0) return
      const index = Number(reconstruction.value)
      reconstruction.selectedIndex = -1
      if (index > 0) choices.choose(index)
    })
    this.accountCompareInput.addEventListener("change", () => this.syncBodiesShown())
    this.utcOffsetInput.addEventListener("input", () => this.updateUtcOffset())
    this.timeZoneSelect.addEventListener("change", () => {
      // Picked by hand: from here on it is the author's, and moving the place no longer touches it.
      this.autoFilledTimeZone = undefined
      this.updateTimeZone()
    })
    // The two dates say it the same way: see DateInputElement, which makes the picker, the text and the qualifier.
    const dateOf = (name: string): DateInputElement => this.shadow.querySelector<DateInputElement>(`${DATE_INPUT_ELEMENT_NAME}[name="${name}"]`)!
    this.startDate = dateOf("obs-time")
    this.endDate = dateOf("obs-end-time")
    this.birthDate = dateOf("observer-birth")
    // What bends this observer's perception is whatever the providers list: see ObserverProviders.
    this.perceptionSettings = this.shadow.getElementById("observerPerception") as ProviderSettingsElement
    this.perceptionSettings.providers = ObserverProviders.ALL
    this.applyPerceptionLabels()
    this.perceptionSettings.addEventListener("settingschange", () => this.updateObserverMetadata())
    // The picker says nothing through "datechange" while a segment is missing, so the weather has to hear of it here.
    for (const type of ["input", "change"]) {
      this.shadow.getElementById("obs-time-native")?.addEventListener(type, () => {
        this.syncWeatherSourceState()
        // Put back as it was, the field has nothing new to say, and the record forgotten meanwhile would never be asked again.
        if (this.weatherFromRecords && this.ufoElement.sighting.weatherSource === undefined && this.weatherInference.canInfer(this.ufoElement.sighting) && !this.startDateHalfEntered()) {
          this.scheduleWeatherLookup()
        }
      })
    }
    this.startDate.addEventListener("datechange", event => {
      const { time } = (event as CustomEvent<{ time: SightingTime | undefined }>).detail
      this.editDate(() => { this.ufoElement.sighting.event.time = time })
      this.syncAgeFromBirth(true)
    })
    // A birth date and an age then say one thing two ways: see syncAgeFromBirth / syncBirthFromAge.
    this.birthDate.addEventListener("datechange", event => {
      this.birth = (event as CustomEvent<{ time: SightingTime | undefined }>).detail.time
      this.syncAgeFromBirth(false)
      this.updateObserverMetadata()
    })
    this.observerAgeInput.addEventListener("input", () => this.syncBirthFromAge())
    this.endDate.addEventListener("datechange", event => {
      const { time } = (event as CustomEvent<{ time: SightingTime | undefined }>).detail
      this.editDate(() => { this.ufoElement.sighting.event.endTime = time })
    })
    for (const input of [
      this.observerIdInput,
      this.observerTitleInput,
      this.observerLastNameInput,
      this.observerFirstNamesInput,
      this.observerAgeInput,
      this.observerOccupationInput,
      this.sightingIdInput
    ]) {
      input.addEventListener("input", () => {
        this.updateObserverMetadata()
        if (input === this.observerTitleInput || input === this.observerFirstNamesInput || input === this.observerLastNameInput) {
          this.dispatchEvent(new Event("observernamechange"))
        }
        this.observerList.rename(SightingEditorElement.OBSERVER_PRINCIPAL, this.principalObserverLabel())
      })
    }
    this.descriptionInput.addEventListener("input", () => {
      this.updateDescription()
      // The same keystrokes that write the account into the recording decide whether there is
      // anything to draft FROM it — see syncNarrativeEnabled.
      this.syncNarrativeEnabled()
    })
    this.tagsInput.addEventListener("input", () => this.updateTags())
    for (const input of this.weatherFields) {
      // The surface and the size distribution are not supplied by a weather station.
      if (this.isPrecipitationDetail(input)) {
        input.addEventListener("input", () => {
          if (this.ufoElement.playbackState === "playing") return
          const { sighting, currentTime } = this.ufoElement
          if (!input.validity.valid) return
          const value = input.value === "" ? undefined : Number(input.value)
          sighting.weatherTrack.addKeyframe(currentTime, { ...resolveWeatherAt(sighting, currentTime), [input.id]: value })
          this.ufoElement.refresh()
        })
        continue
      }
      // The crystal alignment writes itself and only itself (see applyIceAlignmentAtPlayhead): it
      // is listed here because it IS a weather field and the whole point of that list is that no
      // weather field goes unlistened-to, but it must not go through the general path, which would
      // take the recording away from the record it was looked up from.
      if (input === this.iceCrystalAlignmentInput || input === this.rareIceCrystalsInput) {
        input.addEventListener("input", () => this.applyIceAlignmentAtPlayhead())
        continue
      }
      input.addEventListener("input", () => {
        // Selecting a kind on a dry sky should show it immediately. Zero on the slider still means no particles.
        if (input === this.precipitationTypeSelect) {
          this.showPrecipitationFields()
          if (input.value !== "none" && this.precipitationIntensityInput.valueAsNumber === 0) {
            this.precipitationIntensityInput.value = "0.5"
          }
        }
        this.applyWeatherAtPlayhead()
      })
    }
    for (const field of this.soundFields) {
      field.addEventListener("input", () => this.applySoundAtPlayhead())
    }
    this.weatherInferredInput.addEventListener("change", () => this.onWeatherInferredToggled())
    this.weatherProviderSelect.addEventListener("change", () => this.onWeatherProviderChosen())
    this.weatherFileLink.addEventListener("click", () => this.openFileItem("weather"))


    this.groupTabs = [...this.shadow.querySelectorAll<HTMLButtonElement>(".group-tab")]
    this.groupPanels = this.groupTabs.map(tab => this.shadow.getElementById(tab.getAttribute("aria-controls")!)!)
    for (const tab of this.groupTabs) {
      tab.addEventListener("click", () => this.toggleGroup(tab, !this.isGroupOpen(tab)))
    }
    // The names only where they all fit: measured, not guessed from a width, since a language's names are not as long as another's.
    new ResizeObserver(() => this.fitGroupTabs()).observe(this.groupTabs[0].parentElement!)
    this.subgroupTabs = [...this.shadow.querySelectorAll<HTMLButtonElement>(".subgroup-tab")]
    for (const tab of this.subgroupTabs) {
      tab.addEventListener("click", () => this.openSubgroup(tab))
      SightingEditorElement.pictureTab(tab)
    }
    this.buildSkyParts()
    // Every number field as wide as the values it takes, from its own bounds — see NumberFields.
    NumberFields.fit(this.shadow)
    this.paramSummary = this.shadow.getElementById("param-summary")!
    // One listener on the strip rather than one per chip: the chips are rebuilt from scratch on
    // every refresh, and re-binding 37 handlers each time is how a summary meant to be cheap stops
    // being cheap.
    this.paramSummary.addEventListener("click", event => this.onParamSummaryClick(event))
    // Shape is the group left open on load — of the eight it's the one whose every field changes
    // what the canvas right below it draws, so it's the one worth having open while looking at it.
    this.toggleGroup(this.groupTabs[this.groupPanels.findIndex(panel => panel.id === "group-shape")], true)
    // Not a section the author chose: the first assessment may still open another (see openMostLackingGroup).
    this.sectionChosen = false
    this.opensMostLacking = true
    this.attachWitnessErrors()
    this.fileEditorHost.addEventListener("focusout", () => this.leaveFileEditor())

    this.setRecordButtonLabel(false)
    // A new recording starts empty: no shape until one is added (+) or recorded. It used to start
    // with a green oval already placed, which every recording then had to delete once the last
    // shape could be deleted and a recording could hold only bodies.
    this.refreshSourceList()
    this.nameUnnamedDecor()
    this.currentDecorId = this.ufoElement.sighting.decor[0]?.id
    this.refreshDecorList()
    this.currentReferenceId = this.ufoElement.sighting.references[0]?.id
    this.refreshReferenceList()
    this.currentTraceId = this.ufoElement.sighting.traces[0]?.id
    this.refreshTraceList()
    this.sceneElement.setCloudRendering("volume")
    this.cloudEditor = setupCloudEditor(this.shadow.getElementById("cloud-editor")!, this.sceneElement, (detachWeatherSource = true) => {
      if (!detachWeatherSource) return
      this.weatherFromRecords = false
      this.cancelWeatherLookup()
      this.ufoElement.sighting.weatherSource = undefined
      this.syncWeatherSourceState()
    }, (headingDeg, pitchDeg) => {
      this.headingInput.value = String(this.rounded(headingDeg))
      this.pitchInput.value = String(this.rounded(pitchDeg))
      this.updateObserver()
    }, selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage, this.framePlace())
    this.currentMilestoneT = this.ufoElement.sighting.milestones[0]?.t
    this.refreshMilestoneList()
    this.onSelectionOrTimeChanged()
    // A brand-new recording starts with no duration at all — flags it as missing right away
    // rather than only once the user first touches a date/duration field.
    this.syncDurationField()
    // So the external playback row isn't blank/stale before the first timeupdate tick.
    this.syncPlaybackControls()
    this.refreshSourceRows()
    // Synchronously, with the English defaults: loadLocaleMessages() below is async, and an empty
    // qualifier picker on first paint would read as a control with nothing to offer.
    this.refreshTimeZoneOptions()
    // An empty editor has no date or place yet, so this only states what's missing — the lookup
    // itself starts the moment those fields say enough (see scheduleWeatherLookup's callers).
    this.syncWeatherSourceState()
    // Only when already in the page — see SightingElement's constructor for why.
    if (this.isConnected) this.ready = this.loadLocaleMessages()
  }

  /** `src` loads an existing recording straight into the editor, the same attribute every other
   * element in this package already takes — what makes a per-observation editor URL possible at
   * all (rr0.org's own editor page maps `?file=` onto it, so ufoathome.org/<path> opens that
   * observation for editing rather than an empty canvas). */
  static get observedAttributes(): string[] {
    return ["src"]
  }

  connectedCallback(): void {
    // The host can also receive focus programmatically, without adding a tab stop.
    if (!this.hasAttribute("tabindex")) this.tabIndex = -1
    // The constructor could only read the browser's list if this editor was created before being put
    // anywhere; the page it now stands in may declare a language (see HostLocale).
    if (HostLocale.preferencesFor(this).join() !== this.preferences.join()) this.ready = this.loadLocaleMessages()
    // What the author does to the form, told from what the editor derives by itself: see `touched`.
    this.shadow.addEventListener("pointerdown", this.armHistory, true)
    this.shadow.addEventListener("keydown", this.armHistory as EventListener, true)
    for (const type of ["input", "change", "click", "keyup", "pointerup"]) this.shadow.addEventListener(type, this.scheduleHistoryRecord, true)
    this.shadow.addEventListener("input", this.touch, true)
    this.shadow.addEventListener("change", this.touch, true)
    this.shadow.addEventListener("keydown", this.touchByKey as EventListener, true)
    window.addEventListener("beforeunload", this.warnBeforeLeaving)
    ModuleRegistry.changes.addEventListener("change", this.onModulesChanged)
    // The modules the person added (see ModuleSession), loaded with the editor and not waited for: their sources join the pickers as
    // they come.
    void import("../modules/ModuleSession.js").then(({ ModuleSession }) => ModuleSession.shared.start(), () => undefined)
    const src = this.getAttribute("src")
    if (src) void this.importFromUrl(src)
  }

  /**
   * What fills each picker built by sourcePicker again. Called from the editor's one listener of the registry, which it holds only while it
   * is connected: a listener per picker on the registry, which outlives every editor, kept each editor ever built.
   */
  private readonly relisters: (() => void)[] = []

  /** The pickers, filled again when a module changes the list they offer (see ModuleRegistry). */
  private readonly onModulesChanged = (event: Event): void => {
    for (const relist of this.relisters) relist()
    const point = (event as CustomEvent<string>).detail
    if (point === "weather") {
      this.followWeatherRecord()
      this.fillWeatherProvider()
    }
    if (point === "maps") this.ufoElement.observerMapBackdrops = MapBackdrops.all()
    if (point === "surroundings" && this.surveyIds) void this.fillScenerySources()
    // A catalogue that came or went changes what the model ids of the recording are drawn with.
    if (point === "decorModels") this.sceneElement.setDecorModelProvider(this.decorModelProvider)
    if (point === "skyEvents" || point === "interpretations") this.buildSkyParts()
    // The observer's perception, whatever a module brought (see ObserverProviders).
    if (point === "perception") {
      this.perceptionSettings.providers = ObserverProviders.ALL
      this.applyPerceptionLabels()
    }
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string): void {
    if (name === "src" && newValue && newValue !== oldValue && this.isConnected) {
      void this.importFromUrl(newValue)
    }
  }

  disconnectedCallback(): void {
    window.removeEventListener("beforeunload", this.warnBeforeLeaving)
    ModuleRegistry.changes.removeEventListener("change", this.onModulesChanged)
    this.shadow.removeEventListener("pointerdown", this.armHistory, true)
    this.shadow.removeEventListener("keydown", this.armHistory as EventListener, true)
    for (const type of ["input", "change", "click", "keyup", "pointerup"]) this.shadow.removeEventListener(type, this.scheduleHistoryRecord, true)
    clearTimeout(this.historyTimer)
    clearTimeout(this.networkTimer)
    clearTimeout(this.moduleNamingTimer)
    this.shadow.removeEventListener("input", this.touch, true)
    this.shadow.removeEventListener("change", this.touch, true)
    this.shadow.removeEventListener("keydown", this.touchByKey as EventListener, true)
    this.cloudEditor.stopManipulation()
    document.removeEventListener("click", this.handleOutsideContextMenuClick)
    this.endDrag()
    // Moving the editor in the page disconnects it and connects it again within the same task: only an
    // editor still out of the page after that has gone, and its text editor must stop (its linter keeps
    // a timer that dispatches on the view, which fails once the window it measured against is closed).
    queueMicrotask(() => { if (!this.isConnected) this.releaseFileEditor() })
  }

  /** Frees the File group's text editor of an editor that left the page; it is made again when it is needed. */
  private releaseFileEditor(): void {
    this.fileEditor?.destroy()
    this.fileEditor = undefined
    this.fileEditorLoading = undefined
  }

  /** Preview preferences stay outside the saved observation. */
  setCloudRendering(mode: "surface" | "volume"): void { this.sceneElement.setCloudRendering(mode) }

  showWeatherEditor(): void {
    const index = this.groupPanels.findIndex(panel => panel.id === "group-weather")
    if (index >= 0) this.toggleGroup(this.groupTabs[index], true)
  }

  get sightingData(): SightingRecordingJson {
    return this.ufoElement.sightingData
  }

  set sightingData(readable: SightingRecordingJson) {
    // One version of the format is read, and a file of any other is refused rather than misread (see FormatVersion).
    const json = FormatVersion.recording(readable)
    // Wherever it came from, it is not the file at the last address until loadUrl says so.
    this.sourceUrl = undefined
    this.endDrag() // an in-progress drag references the OLD timeline's shape — don't let it
    // keep writing into the newly-loaded one
    const snapshots = SnapshotGroups.forEditing(json.snapshots)
    this.ufoElement.sightingData = snapshots === json.snapshots ? json : { ...json, snapshots }
    const sighting = this.ufoElement.sighting
    this.portableReading = !this.navigation && !this.reading && !!sighting.interpretation?.bodies.length && !sighting.timeline.sourceIds.length
    this.sceneElement.requireModules(json.modules)
    // A recording asking its scenery of its survey at every play has it asked now, and listed once it has come. Not for its own text applied
    // again (an undo, an edit of the text), which holds what came already.
    if (!this.applyingFileText) this.sceneElement.requireLiveScenery()
    // The scene takes the shape of the picture the recording was made in, as the shapes' own canvas just did: through the player alone it never heard
    // of the format, and a Roamer's frame was drawn over a sixteen-by-nine sky, every handle and every pick standing off by the difference.
    this.sceneElement.applyFrameFormat()
    this.cloudEditor.reset()
    this.bodyEditor?.sync()
    this.syncModulesPanel()
    this.syncCanvasMode()
    this.eventsPanel.render()
    this.phenomenonEventsPanel.render()
    this.bodiesEventsPanel.render()
    this.aroundPanel.render()
    this.cropsPanel.render()
    this.mapsPanel.render()
    // Resets to the first source actually present in the loaded data, not the hardcoded
    // default — a loaded recording using different source ids would otherwise have the next
    // appearance edit silently create a disconnected new "ufo-1" source instead of editing
    // anything visible.
    this.currentSourceId = this.ufoElement.sighting.timeline.sourceIds[0] ?? DEFAULT_SOURCE_ID
    this.selectedSourceIds = new Set([this.currentSourceId])
    this.refreshSourceList()
    this.nameUnnamedDecor()
    this.currentDecorId = this.ufoElement.sighting.decor[0]?.id
    this.refreshDecorList()
    this.currentReferenceId = this.ufoElement.sighting.references[0]?.id
    this.refreshReferenceList()
    this.currentTraceId = this.ufoElement.sighting.traces[0]?.id
    this.refreshTraceList()
    this.currentMilestoneT = this.ufoElement.sighting.milestones[0]?.t
    this.refreshMilestoneList()
    this.onSelectionOrTimeChanged()
    this.syncDurationField()
    this.syncObservationTimeFields()
    this.syncObservationEndTimeFields()
    // After the two syncs above, which is what it reads to decide.
    this.chooseTimeInputMode()
    this.syncObserverMetadataFields()
    this.offsetIsAuthors = false
    // What was known of the place of the recording before this one says nothing of this one's.
    this.placeZone = undefined
    this.timeZoneLookedUpAt = undefined
    this.refreshTimeZoneOptions()
    this.syncUtcOffsetField()
    this.syncPlaceNameField()
    this.syncGroundElevationField()
    // Its place's zone is asked at once, to show and to check what it states; never written: a recording that was opened keeps its clock.
    this.scheduleTimeZoneLookup(false)
    // A recording that is loaded stands where it stands, and its scenery is its own: nothing is asked of the survey.
    const standing = this.plantingCentre()
    this.surroundings.placeLoaded(standing?.lat, standing?.lng)
    this.showWoodland()
    this.keepOffered.clear()
    this.closeKeepOffer()
    this.recordingScenery = this.ufoElement.sighting.decor.find(object => DecorEdits.surveyed(object))?.origin
      ?? (standing ? SightingEditorElement.NO_SCENERY : undefined)
    this.syncSceneryPicker()
    this.syncWeatherOwnership()
    this.snapshotsPanel.render()
    this.refreshFileItems()
    // Weather itself is resynced by onSelectionOrTimeChanged() above (syncWeatherFromTimeline) —
    // and SceneElement's own updateAstronomy() (driven by the sightingData assignment above,
    // which surfaces as a timeupdate) already resolves+applies it, unlike before this was a
    // keyframed track.
    // Another recording given is not an edit of this one: what came before it is not its past, and Undo must not give it back (which is
    // what it did in a case, from one reading to the one opened before it). The text applied and a draft patched are edits.
    if (!this.applyingFileText && !this.patchingDraft) {
      this.optimizePlaybackInput.checked = false
      clearTimeout(this.networkTimer)
      this.snapshotsPanel.opened()
      MessageStyle.show(this.shadow.getElementById("network-note")!, undefined)
      this.resetHistory()
    } else {
      this.scheduleNetworkCheck()
    }
    this.markClean()
    // A recording just opened: its first assessment chooses the section to show, as long as the author has not chosen one
    // (see openMostLackingGroup).
    if (!this.sectionChosen) this.opensMostLacking = true
  }

  /** The recording as it was when it was loaded or last exported, to tell whether leaving would lose anything. */
  private baseline = ""
  /** Whether the author did anything to the form since: what tells an edit from what the editor itself derived (a weather, a zone). */
  private touched = false
  /**
   * Whether this editor warns a page that is being left with changes not exported. On, unless whoever holds it
   * (see CaseEditorElement) keeps that watch for the case it is a part of.
   */
  guardsLeaving = true

  /**
   * Whether the recording holds changes that were not exported: the author did something, and what the form states
   * is no longer what was loaded. Computed when asked, since a recording is large and an answer is wanted only
   * when something is about to be lost.
   */
  get dirty(): boolean {
    return this.touched && this.fileText() !== this.baseline
  }

  /** Whether the author did anything to the form since the recording was loaded or exported — what the editor derives by itself does not count. */
  get edited(): boolean {
    return this.touched
  }

  /** Says the recording as it stands is the one that was loaded or exported: nothing to lose. */
  markClean(): void {
    if (this.applyingFileText) return
    this.baseline = this.fileText()
    this.touched = false
    // The text's changed lines are changed from this: the recording as it was loaded or last exported.
    this.savedFileText = this.baseline
    this.fileEditor?.markSaved()
    this.refreshEditorHead()
  }

  /**
   * Whether another editor holds this one (see CaseEditorElement): then the header goes, since the holder says what is open
   * and is the one to save it.
   */
  set embedded(embedded: boolean) {
    this.shadow.getElementById("editor-head")!.hidden = embedded
    this.shadow.querySelector(".app")!.classList.toggle("embedded", embedded)
    // Undo and Redo back where its own header has them, from wherever a holder put them (see historyControls).
    if (!embedded) this.shadow.querySelector("#editor-head .head-actions")!.prepend(this.historyControls)
  }

  /**
   * Undo and Redo, for a holder to put where its own header has them (see embedded): what it says and Save are the holder's, but
   * stepping through the observation's history is the observation's. They work wherever they are put.
   */
  get historyControls(): HTMLElement {
    return this.undoButton.parentElement!
  }

  /**
   * What the header says: the recording's name, where and when, as a reader would call it. Whether what is shown is saved, Save says
   * by being on: it is off while there is nothing to save, since nothing is kept anywhere but in the file it writes.
   */
  private refreshEditorHead(): void {
    if (!this.saveButton) return
    this.refreshEditorTitle()
    this.saveButton.disabled = !this.dirty
    this.shareButton.disabled = this.sourceUrl === undefined
    this.shareButton.title = this.sourceUrl === undefined ? this.shareMessages?.unavailable ?? "" : ""
  }

  /** The address the recording on show was loaded from, absolute: what sharing it gives. Undefined for one with none (new, picked from the disk). */
  private sourceUrl?: string

  /** The address the recording was read from, absolute; undefined for one picked from the disk or made here. */
  get address(): string | undefined {
    return this.sourceUrl
  }
  private readonly shareButton: HTMLButtonElement
  private readonly shareDialog: ShareDialogElement
  private shareMessages?: ShareMessages

  /** What the share dialog shares: the editor on the file at its address, and nothing else (the player shares the replay). */
  private readonly shareSubject: ShareSubject = {
    module: "rr0-sighting-editor",
    link: () => `${AppLocation.home()}/edit/?file=${encodeURIComponent(this.sourceUrl ?? "")}`,
    element: () => `<rr0-sighting-editor src="${this.sourceUrl ?? ""}"></rr0-sighting-editor>`
  }

  /** What is shared is the file at its address: said so when what is on screen is not that file any more. */
  private openShare(): void {
    if (this.sourceUrl === undefined) return
    this.shareDialog.note = this.dirty ? this.shareMessages?.unsaved : undefined
    this.shareDialog.open()
  }

  /** The recording's name, where and when — cheap enough to follow every edit (see renderParamSummary), unlike the state, which compares the whole recording. */
  private refreshEditorTitle(): void {
    const event = this.ufoElement.sighting.event
    const place = event.place?.[0]?.name?.split(",")[0].trim()
    const time = event.time
    let date = ""
    if (time?.year !== undefined) {
      date = time.month !== undefined && time.day !== undefined
        ? new Date(Date.UTC(time.year, time.month - 1, time.day)).toLocaleDateString(this.language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
        : String(time.year)
    }
    const title = [place, date].filter(Boolean).join(", ") || this.sightingIdInput.value || this.messages.stateNew
    // Followed at every edit: written only when it changes, a text set anew being a node inserted anew.
    const heading = this.shadow.getElementById("editor-title")!
    if (heading.textContent !== title) heading.textContent = title
  }

  /**
   * The text of the recording as it was when it was loaded or last exported, for the File group's changed lines. Used
   * once the author has done something: before that, the changed lines are changed from the text as the form spells it,
   * since what the editor derives by itself after a load (a weather, a zone) is no change of theirs.
   */
  private savedFileText?: string

  private readonly touch = (event?: Event): void => {
    if (event?.target !== this.optimizePlaybackInput) this.touched = true
  }

  /**
   * Undo and redo are the File group's text editor's own (see SightingFileEditor): the recording as text, kept in step
   * with the form, whose history is therefore the recording's. The editor is loaded the first time the author touches
   * anything, with the recording as it stood BEFORE that touch (taken on the press or the key, ahead of its effect), and
   * each change after is written into it as a step of its own: undoing is asking it to take back its last change, and
   * applying the text it then holds is what the File group already does for an author typing in it.
   */
  private readonly armHistory = (): void => {
    this.historySnapshot ??= this.fileText()
    // A change made while the text editor is still loading was due to be written when the quiet moment ended (see recordHistory), which found no editor and
    // gave up: it is written now, which is what made undo come late or never on a slow machine.
    if (this.fileEditor === undefined) void this.loadFileEditor().then(() => { this.recordHistory(); this.syncHistoryButtons() }, () => undefined)
  }

  private networkTimer?: ReturnType<typeof setTimeout>

  /** Only editor changes trigger this check. Playback refreshes the scene every frame. */
  private scheduleNetworkCheck(): void {
    clearTimeout(this.networkTimer)
    const snapshots = this.ufoElement.sighting.snapshots
    if (!snapshots?.roads && !snapshots?.railways) return
    this.networkTimer = setTimeout(() => {
      if (this.isConnected && !this.hasAttribute("inert") && this.edited) void this.prepareNetworkEdits()
    }, 450)
  }

  /** Also called before a case freezes the current observation or saves it during a lookup. */
  async prepareNetworkEdits(): Promise<boolean> {
    clearTimeout(this.networkTimer)
    const note = this.shadow.getElementById("network-note")!
    try {
      if (!await this.snapshotsPanel.ensureNetworks()) return false
      MessageStyle.show(note, undefined)
      return true
    } catch (error) {
      MessageStyle.show(note, error instanceof SnapshotRefreshError ? error.message : this.messages.annexUnreadable, "error")
      return false
    }
  }

  private readonly scheduleHistoryRecord = (): void => {
    this.scheduleNetworkCheck()
    this.scheduleModuleNaming()
    if (this.historySnapshot === undefined) return
    clearTimeout(this.historyTimer)
    this.historyTimer = setTimeout(() => this.recordHistory(), 350)
  }

  /** Writes what the form now says into the history, as one step — when it says something other than what the
   * history last saw, which is not the case after the text itself was applied (see applyFileText). */
  private recordHistory(): void {
    this.historyTimer = undefined
    const editor = this.fileEditor
    if (editor === undefined || this.historySnapshot === undefined) return
    const now = this.fileText()
    if (now === this.historySnapshot) return
    this.historySnapshot = now
    this.historyAnswering = false
    editor.replaceText(now, this.fileSyncActive())
    this.fileTextApplied = editor.text
    this.touched = true
    this.syncHistoryButtons()
    this.dispatchEvent(new CustomEvent("recordingedit"))
    this.refreshEditorHead()
  }

  /** Takes back the last change. */
  private undo(): void {
    this.stepHistory(editor => editor.undo(this.fileSyncActive()))
  }

  private redo(): void {
    this.stepHistory(editor => editor.redo(this.fileSyncActive()))
  }

  private stepHistory(step: (editor: SightingFileEditor) => boolean): void {
    // What was just done is written first, or it would be what the step takes back instead of what came before.
    if (this.historyTimer !== undefined) {
      clearTimeout(this.historyTimer)
      this.recordHistory()
    }
    const editor = this.fileEditor
    if (editor === undefined || this.isRecording || this.ufoElement.playbackState === "playing") return
    if (!step(editor)) return
    // At once, not after the half second an author's typing is given: a key pressed to undo is answered now.
    clearTimeout(this.fileApplyTimer)
    this.applyFileText(editor.text, true)
    this.historyAnswering = true
    this.syncHistoryButtons()
    this.refreshEditorHead()
  }

  private syncHistoryButtons(): void {
    this.undoButton.disabled = !(this.fileEditor?.canUndo ?? false)
    this.redoButton.disabled = !(this.fileEditor?.canRedo ?? false)
  }

  /** Forgets what was edited: another recording was loaded, and what came before it is not its past. */
  private resetHistory(): void {
    clearTimeout(this.historyTimer)
    this.historyTimer = undefined
    this.historySnapshot = undefined
    this.historyAnswering = false
    this.fileEditor?.destroy()
    this.fileEditor = undefined
    this.fileTextApplied = undefined
    this.fileEditorLoading = undefined
    this.syncHistoryButtons()
    if (this.isGroupIdOpen("group-file")) void this.loadFileEditor().then(() => this.syncFileEditor(false), () => undefined)
  }

  /** Moving through the form by keyboard is no edit; deleting a shape from the picture is. */
  private readonly touchByKey = (event: KeyboardEvent): void => {
    if (event.key === "Delete" || event.key === "Backspace") this.touched = true
  }

  private readonly warnBeforeLeaving = (event: BeforeUnloadEvent): void => {
    if (!this.guardsLeaving || !this.dirty) return
    event.preventDefault()
    event.returnValue = ""
  }

  /**
   * Asks whoever holds this editor whether replacing the recording is allowed: the event is cancelable and carries
   * `proceed`, to call once the author has agreed, and whether this recording holds `dirty` changes. The holder may hold
   * more than this recording (a case), so it is told even when this one is clean. Unanswered, the replacement goes on
   * as it always did. Returns whether the replacement waits.
   */
  private holdLoad(proceed: () => void): boolean {
    return !this.dispatchEvent(new CustomEvent("beforeload", { detail: { proceed, dirty: this.dirty }, cancelable: true, bubbles: true, composed: true }))
  }

  /** Downloads the current recording as a standalone SightingRecordingJson file — a plain
   * Blob-and-anchor download, no server round-trip needed. Named from the observer reference
   * when known (e.g. "chiles-sighting.json"), falling back to a generic name otherwise. */
  private exportJson(): void {
    const mode: ExportMode = this.optimizePlaybackInput.checked ? "playback" : "editable"
    // Not written while it would be read back as something else: an event about nothing, an id of two things.
    const refused = this.shadow.getElementById("save-refused") as HTMLElement
    const issues = RecordingActors.issues(this.ufoElement.sighting)
    MessageStyle.show(refused, issues.length === 0 ? undefined : this.messages.saveRefused.replace("{reasons}", issues.map(issue => this.actorIssue(issue)).join(" ; ")), "error")
    if (issues.length > 0) return
    const findings = IdentityGuard.inspect(this.sightingData, this.loadedJson())
    if (findings.length === 0) {
      void this.downloadJson(mode)
      return
    }
    this.identityExportMode = mode
    this.askAboutIdentity(findings)
  }

  /** One reason the recording is not saved, as the author reads it. */
  private actorIssue(issue: ActorIssue): string {
    const m = this.messages
    if (issue.kind === "duplicate-id") {
      return m.duplicateId.replace("{id}", issue.id).replace("{kinds}", issue.path.split(", ").map(kind => m.actorKinds[kind as ActorKind] ?? kind).join(", "))
    }
    const index = Number(issue.path.split(".")[1])
    const event = this.ufoElement.sighting.events?.[index]
    return m.unknownWho.replace("{n}", String(index + 1)).replace("{kind}", (event && m.events.kinds[event.eventType]) ?? event?.eventType ?? "").replace("{id}", issue.id)
  }

  /** The recording as it was opened or last exported: what its author has already stood behind. */
  private loadedJson(): SightingRecordingJson | undefined {
    try {
      return this.baseline ? JSON.parse(this.baseline) as SightingRecordingJson : undefined
    } catch {
      return undefined
    }
  }

  /**
   * The recording names or locates somebody, and says so before it leaves: what was found, and three answers. Nothing is decided
   * for the author (the person may well have agreed, or published their own account): they are made to see it, once, at the one
   * moment the file leaves. Not a native dialog, for the reason `askAboutWeather` gives.
   */
  private askAboutIdentity(findings: IdentityFinding[]): void {
    const labels: Record<IdentityFinding["kind"], string> = {
      lastName: this.messages.identityLastName, firstNames: this.messages.identityFirstNames,
      nameInId: this.messages.identityNameInId, nameInText: this.messages.identityNameInText,
      address: this.messages.identityAddress, email: this.messages.identityEmail, phone: this.messages.identityPhone
    }
    this.shadow.getElementById("identity-ask-text")!.textContent = this.messages.identityAsk
    const list = this.shadow.getElementById("identity-ask-found")!
    list.replaceChildren(...findings.map(finding => {
      const item = document.createElement("li")
      item.textContent = labels[finding.kind].replaceAll("{value}", finding.found)
      return item
    }))
    // Initials can stand for a name; nobody's address or telephone number has any.
    const named = findings.some(finding => ["lastName", "firstNames", "nameInId", "nameInText"].includes(finding.kind))
    ;(this.shadow.getElementById("identity-ask-initials") as HTMLButtonElement).hidden = !named
    if (typeof this.identityAsk.showModal === "function") this.identityAsk.showModal()
    else this.identityAsk.setAttribute("open", "")
  }

  private closeIdentityAsk(): void {
    if (typeof this.identityAsk.close === "function") this.identityAsk.close()
    else this.identityAsk.removeAttribute("open")
  }

  /**
   * The names in the observer fields, in the identifiers and in the account being written, are written as initials. The file is NOT
   * saved by this: the author sees what became of it, and saves when it is as they mean it (and is asked again only about what is left,
   * an address say, which has no initials).
   */
  private writeNamesAsInitials(): void {
    const names = IdentityGuard.namesOf(this.sightingData)
    this.observerLastNameInput.value = IdentityGuard.withInitials(this.observerLastNameInput.value, names)
    this.observerFirstNamesInput.value = this.observerFirstNamesInput.value.split(",")
      .map(name => IdentityGuard.withInitials(name.trim(), names)).join(", ")
    this.observerIdInput.value = IdentityGuard.withInitials(this.observerIdInput.value, names, true)
    this.sightingIdInput.value = IdentityGuard.withInitials(this.sightingIdInput.value, names, true)
    this.descriptionInput.value = IdentityGuard.withInitials(this.descriptionInput.value, names)
    this.touch()
    this.updateObserverMetadata()
    this.descriptionInput.dispatchEvent(new Event("input"))
  }

  /**
   * Downloads the recording as a file, once its author has seen what it states. With the data it carries frozen (see SnapshotsPanel),
   * taken first where it has to be: then one zip, of the recording and its annexes as they are to stand beside each other.
   */
  private async downloadJson(mode: ExportMode): Promise<void> {
    const base = this.fileBase()
    const downloadBase = mode === "playback" ? base + ".playback" : base
    let annexes = new Map<string, Uint8Array>()
    // At once when there is nothing to take or to carry: a recording with no place stands on no ground.
    if (this.snapshotsPanel.hasWork() || this.surroundings.pendingWoodland) {
      this.exportButton.disabled = this.optimizePlaybackInput.disabled = true
      try {
        if (this.surroundings.pendingWoodland) await this.surroundings.pendingWoodland
        clearTimeout(this.networkTimer)
        annexes = await this.snapshotsPanel.prepare(base, mode === "editable")
        MessageStyle.show(this.shadow.getElementById("network-note")!, undefined)
      } catch (error) {
        if (!(error instanceof SnapshotRefreshError)) throw error
        this.showFileNote(error.message, "error")
        return
      } finally {
        this.exportButton.disabled = this.optimizePlaybackInput.disabled = false
      }
    }
    const json = this.sightingData
    try {
      if (json.snapshots?.roads || json.snapshots?.railways) await RecordingExport.playback(json, base, annexes, mode)
    } catch (error) {
      console.warn("Could not prepare playback surveys", error)
      this.showFileNote(this.messages.annexUnreadable, "error")
      return
    }
    // A recording asking its scenery of its survey at every play holds only the surveyed objects its author changed (see LiveScenery).
    const sighting = this.ufoElement.sighting
    if (LiveScenery.surveyOf(sighting)) LiveScenery.strip(json as unknown as Record<string, unknown>, LiveScenery.unchanged(sighting))
    // What the recording keeps of its own text beside it is written there, and not inside it too.
    for (const name of RecordingSections.NAMES) {
      const section = this.sectionFilePanel.annex(name)
      if (!section) continue
      // Beside the recording, it goes into the archive; at an address of its own, it is read from there.
      if (!/^[a-z][a-z0-9+.-]*:/i.test(section.src)) annexes.set(section.src, section.bytes)
      RecordingSections.strip(name, json as unknown as Record<string, unknown>)
    }
    const fileName = `${base}.json`
    const text = this.writtenText(json)
    if (annexes.size === 0) {
      const blob = new Blob([text], { type: "application/json" })
      this.download(blob, `${downloadBase}.json`)
      if (mode === "playback") this.showFileNote(this.messages.playbackExported.replace("{size}", SnapshotsPanel.size(blob.size)))
    } else {
      const { zipSync, strToU8 } = await import("fflate")
      const archive: Record<string, Uint8Array> = { [fileName]: strToU8(text) }
      for (const [path, bytes] of annexes) archive[path] = bytes
      // Stored, not deflated: the annexes are compressed already, each its own way.
      const zip = zipSync(archive, { level: 0 })
      this.download(new Blob([zip as BlobPart], { type: "application/zip" }), `${downloadBase}.zip`)
      const message = mode === "playback" ? this.messages.playbackExported : this.messages.snapshotExported
      this.showFileNote(message.replaceAll("{count}", String(annexes.size)).replaceAll("{size}", SnapshotsPanel.size(zip.length)))
    }
    // A playback copy applies to this download only. Keep the full project marked as unsaved.
    if (mode === "playback") this.optimizePlaybackInput.checked = false
    else this.markClean()
  }

  /**
   * The recording's file name without `.json`, as it is saved, and as its annexes are named after it: the file it was read from, so that
   * it is saved under its own name beside the annexes it names, or else one made from its observer.
   */
  private fileBase(): string {
    const read = this.sceneElement.documentUrl?.split(/[?#]/)[0].split("/").pop()
    if (read?.endsWith(".json") && read.length > ".json".length) return decodeURIComponent(read.slice(0, -".json".length))
    return `${this.sightingData.observer?.id ?? "sighting"}-sighting`
  }

  /**
   * The Files group's picker, said again: the recording, by the file it was read from or is saved as, then each annex it carries frozen,
   * by where it is or that it is still to be taken. What was picked stays picked.
   */
  private refreshFileItems(): void {
    const select = this.fileItemSelect
    if (!select || !this.worded) return
    this.syncFilePickers()
    const picked = select.value || "recording"
    // What each holds: where it is, its source says.
    select.replaceChildren(
      new Option(this.messages.fileItemRecording, "recording"),
      ...RecordingSections.NAMES.map(name => new Option(this.sectionFilePanel.itemLabel(name), name)),
      ...SnapshotGroups.NAMES.map(name => new Option(this.snapshotsPanel.itemLabel(name), name)),
      new Option(this.messages.fileItemModules, SightingEditorElement.MODULES_ITEM))
    select.value = picked
    this.showFileItem(select.value)
  }

  /**
   * Shows the detail of one item of the Files group: the recording, its weather, or one of its annexes. The recording's text is under the
   * recording, and under an item kept inside it, with that item's section shown: its file is the recording's own.
   */
  private showFileItem(item: string): void {
    const annex = (SnapshotGroups.NAMES as readonly string[]).includes(item)
    const part = (RecordingSections.NAMES as readonly string[]).includes(item) ? item as RecordingSectionName : undefined
    const modules = item === SightingEditorElement.MODULES_ITEM
    this.shadow.getElementById("file-recording")!.hidden = annex || part !== undefined || modules
    this.shadow.getElementById("snapshot-data")!.hidden = !annex
    this.shadow.getElementById("file-section")!.hidden = part === undefined
    this.shadow.getElementById("file-modules")!.hidden = !modules
    if (modules) void this.loadModulesPanel()
    // The item's frame unrolls from the picker of the files, as every list's does (see ElementList.glue).
    for (const id of ["file-recording", "snapshot-data", "file-section", "file-modules"]) {
      const frame = this.shadow.getElementById(id)!
      if (!frame.hidden) ElementList.glue(frame)
    }
    if (annex) this.snapshotsPanel.show(item as SnapshotGroupName)
    if (part) this.sectionFilePanel.show(part)
    const section: JsonPath | undefined = annex && this.snapshotsPanel.isInlineGroup(item as SnapshotGroupName) ? ["snapshots", item, "src"]
      : part && this.sectionFilePanel.isInline(part) ? SectionFilePanel.pathOf(part)
      : undefined
    this.fileEditorHost.hidden = (annex || part !== undefined || modules) && section === undefined
    if (section && this.isGroupIdOpen("group-file")) {
      void this.loadFileEditor().then(editor => {
        this.syncFileEditor(false)
        editor.reveal(section)
      }, () => undefined)
    }
  }

  private moduleNamingTimer?: ReturnType<typeof setTimeout>

  /** After an edit of the author's, once it has settled: see nameModulesOfModels. */
  private scheduleModuleNaming(): void {
    clearTimeout(this.moduleNamingTimer)
    this.moduleNamingTimer = setTimeout(() => void this.nameModulesOfModels(), 400)
  }

  /**
   * Makes the recording name the module each of its models comes from, when a module's catalogue is where the editor found it: the
   * recording would otherwise be drawn with the model's primitive by whoever opens it without that module (see
   * SightingRecordingJson.modules). Only what an edit of the author's put there: a recording is not changed by being opened. A module once
   * named stays named; the Modules item of the Files group is where it is unnamed.
   */
  private async nameModulesOfModels(): Promise<void> {
    const catalogues = this.decorModelProvider
    if (!(catalogues instanceof ModelCatalogues) || ModuleRegistry.installed().length === 0) return
    const sighting = this.ufoElement.sighting
    const ids = new Set([...sighting.decor.map(object => object.model?.id), ...(sighting.interpretation?.bodies ?? []).map(body => body.model?.id)]
      .filter((id): id is string => typeof id === "string"))
    const base = this.sceneElement.documentUrl
    let named = sighting.modules
    for (const id of ids) {
      const owner = await catalogues.moduleOf(id)
      const url = owner === undefined ? undefined : ModuleRegistry.installed().find(module => module.id === owner)?.url
      if (!url || ModuleAddress.names(named, url, base)) continue
      named = [...(named ?? []), ModuleAddress.of(url, base)]
    }
    if (named === sighting.modules || this.ufoElement.sighting !== sighting) return
    sighting.modules = named
    this.syncModulesPanel()
    this.syncFileEditor(false)
  }

  /** The Files group's item that lists the modules (see ModulesPanelElement). */
  private static readonly MODULES_ITEM = "modules"
  private modulesPanel?: import("./ModulesPanelElement.js").ModulesPanelElement
  private modulesPanelLoading?: Promise<void>

  /** The Modules item, built the first time it is shown: a chunk of its own. */
  private loadModulesPanel(): Promise<void> {
    this.modulesPanelLoading ??= import("./ModulesPanelElement.js").then(({ register, ModulesPanelElement }) => {
      register()
      const panel = this.shadow.getElementById("modules-panel") as InstanceType<typeof ModulesPanelElement>
      this.modulesPanel = panel
      panel.addEventListener("recordingmoduleschange", () => {
        const named = panel.recordingModules
        this.ufoElement.sighting.modules = named.length > 0 ? named : undefined
        this.syncFileEditor(false)
      })
      // What a check can try a module on, read when it is asked for: the recording on show then.
      panel.checkContext = () => ({
        weatherQuery: this.weatherInference.queryOf(this.ufoElement.sighting),
        interpretation: this.ufoElement.sighting.interpretation as Readonly<Record<string, unknown>> | undefined
      })
      void panel.setLanguage(this.language)
      this.syncModulesPanel()
    })
    return this.modulesPanelLoading
  }

  /** The Modules item, said again from the recording on show. */
  private syncModulesPanel(): void {
    if (!this.modulesPanel) return
    this.modulesPanel.base = this.sceneElement.documentUrl
    this.modulesPanel.recordingModules = this.ufoElement.sighting.modules
  }

  /** Whether a part of the recording is read from its file rather than asked of its source (see RecordingSections.fromFile). */
  private sectionFromFile(name: "place" | "lightPollution" | "decor"): boolean {
    return RecordingSections.fromFile(this.ufoElement.sighting.snapshots, name)
  }

  /** The recording's own file, absolute: the address it was read from, or the file it is saved as. */
  private masterUrl(): string {
    return this.sceneElement.documentUrl ?? new URL(`${this.fileBase()}.json`, location.href).href
  }

  /** What the weather's picker links to when the weather is read from the file. */
  private weatherFileItemLabel(): string {
    return this.sectionFilePanel?.itemLabel("weather") ?? ""
  }

  private download(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
  }

  /** Where each frozen group is taken from: the sources chosen in the Position group, and the scene's own for the rest. */
  snapshotSources(): SnapshotSources {
    const elevation = dataSourceById(ELEVATION_SOURCES, this.chosenSourceId.get("elevation"))
    return {
      elevation: elevation.create(),
      elevationCredit: elevation.credit,
      imagery: dataSourceById(IMAGERY_SOURCES, this.chosenSourceId.get("imagery")).id,
      roads: defaultRoadProvider(),
      water: defaultWaterProvider(),
      railways: defaultRailwayProvider(),
      crops: defaultCropProvider()
    }
  }

  /** Loads a SightingRecordingJson from a user-picked local file — the counterpart to
   * exportJson(). Reads via FileReader (readAsText), not the File API's own newer .text() —
   * jsdom's File doesn't implement .text() (confirmed empirically), and FileReader is the more
   * broadly-supported option in real browsers too. The picker empties itself once it has said what
   * was picked, so that re-picking the exact same file (e.g. after fixing and re-saving it) is said again. */
  private async importFromFile(file: File): Promise<void> {
    // Not read yet when held: the picked file is read when the author agrees.
    if (this.holdLoad(() => void this.loadFile(file))) return
    await this.loadFile(file)
  }

  private async loadFile(file: File): Promise<void> {
    this.showLoadError(undefined)
    try {
      const bytes = new Uint8Array(await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as ArrayBuffer)
        reader.onerror = () => reject(reader.error)
        reader.readAsArrayBuffer(file)
      }))
      SnapshotAnnexes.release()
      const text = await this.recordingText(bytes)
      const json = JSON.parse(text) as SightingRecordingJson
      if (CaseFile.isCase(json)) {
        // Before it is handed over: the case editor opens it later, where a refusal would reach nobody.
        CaseFile.check(json)
        if (this.offerCase(json, undefined)) return
        throw new Error("A case has no recording to edit here")
      }
      // A picked file has no address of its own: its relative addresses can only mean the page's.
      this.sceneElement.documentUrl = undefined
      this.sightingData = json
      this.refreshEditorHead()
      this.dispatchEvent(new CustomEvent("recordingloaded", { detail: json, bubbles: true, composed: true }))
      // The recording now open came from a file, not from the address still sitting in the field.
      this.importInput.url = ""
    } catch (error) {
      this.showLoadError(error)
    }
  }

  /**
   * The recording's text, from a file that is the recording itself or a zip of it and its annexes (what Save writes when the recording carries
   * frozen data). The annexes of a zip are held for the scene, at the addresses the recording names them by (see SnapshotAnnexes).
   */
  private async recordingText(bytes: Uint8Array): Promise<string> {
    // "PK", the start of every zip.
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) return new TextDecoder().decode(bytes)
    const { unzipSync, strFromU8 } = await import("fflate")
    const files = unzipSync(bytes)
    const annex = /\.(relief|imagery|map)\.zip$|\.(roads|water|railways|crops|upper-air|weather|place|light-pollution|decor)\.json$/
    const name = Object.keys(files).find(path => path.endsWith(".json") && !annex.test(path))
    if (!name) throw new Error("No recording in this archive")
    const folder = name.includes("/") ? name.slice(0, name.lastIndexOf("/") + 1) : ""
    for (const [path, content] of Object.entries(files)) {
      if (path !== name && path.startsWith(folder)) SnapshotAnnexes.hold(SnapshotAnnexes.address(path.slice(folder.length), undefined), content)
    }
    const text = strFromU8(files[name])
    // What it keeps of its own text beside it is put back in it, as a player does (see SightingFetch.recording).
    const json = JSON.parse(text) as Record<string, unknown> & { snapshots?: Record<string, { src?: string } | undefined> }
    let put = false
    for (const section of RecordingSections.NAMES) {
      const src = json.snapshots?.[section]?.src
      const file = src !== undefined ? files[folder + src] : undefined
      if (!file) continue
      const kept = FormatVersion.recording(JSON.parse(strFromU8(file)) as Record<string, unknown>)
      RecordingSections.put(section, json, kept)
      put = true
    }
    return put ? JSON.stringify(json) : text
  }

  // -- A case, which this editor does not hold ---------------------------------------------------

  /**
   * Hands a case's `case.json` to whoever edits cases (see CaseEditorElement) — the `src` attribute and the
   * address and file fields may be given one. An editor of one recording holds no case, and says so
   * when nobody takes it.
   */
  private offerCase(json: unknown, url: string | undefined): boolean {
    return !this.dispatchEvent(new CustomEvent("caseloaded", { detail: { json, url }, bubbles: true, composed: true, cancelable: true }))
  }

  /** The shapes a body can stand for: those of the account the reading on show reads, or the recording's own. */
  private bodyShapeIds(): string[] {
    return this.sceneElement.comparisonTimeline?.sourceIds ?? this.ufoElement.sighting.timeline.sourceIds
  }

  /** What the page's own relative addresses (a model, a picture) are relative to: where the recording on show lives. */
  get documentUrl(): string | undefined {
    return this.sceneElement.documentUrl
  }

  set documentUrl(url: string | undefined) {
    this.sceneElement.documentUrl = url
  }

  /** Loads a SightingRecordingJson fetched from a user-entered URL — same failure handling as
   * importFromFile(). Does nothing on an empty URL rather than firing a request at the page's own
   * origin. */
  /** `url` defaults to the Observation group's own "load from URL" field — explicit callers
   * (viewObserverAccount) pass a observer decor object's own sightingUrl instead. */
  /** Fetches a recording and loads it into the editor — shared by the "Load from URL" field and
   * by the `src` attribute above. Failure is reported to the user rather than thrown: a bad URL
   * in a shared link should leave a usable empty editor, not a broken page. */
  private async importFromUrl(url: string = this.importInput.url): Promise<void> {
    if (!url) return
    if (this.holdLoad(() => void this.loadUrl(url))) return
    await this.loadUrl(url)
  }

  /**
   * Holds the picture behind the loader until the recording about to be shown is whole, as the player does (see SceneElement.loadFromSrc):
   * its relief, its models, and the eye adapted to it. Shown as it came in, a reading opened in the case editor was first a sky washed out
   * to cream (the eye still adapted to the first guess, some 2.3 times too dark) and a relief in strips, for a second or two.
   */
  holdForNewScene(arrival?: Promise<unknown>): void {
    this.sceneElement.holdForNewScene(arrival)
  }

  private async loadUrl(url: string): Promise<void> {
    this.showLoadError(undefined)
    this.holdForNewScene()
    try {
      const fetched = await SightingFetch.recording(url)
      // A case is not a recording: whoever edits cases takes it (see offerCase).
      if (CaseFile.isCase(fetched)) {
        // Before it is handed over: the case editor opens it later, where a refusal would reach nobody.
        CaseFile.check(fetched)
        const address = new URL(url, location.href).href
        if (this.offerCase(fetched, address)) {
          this.importInput.url = address
          return
        }
        throw new Error("A case has no recording to edit here")
      }
      const json = fetched as SightingRecordingJson
      // Its annexes are beside it, not what the editor held for the last one.
      SnapshotAnnexes.release()
      // What the models it names by `url` are relative to — see SceneElement.documentUrl.
      this.sceneElement.documentUrl = new URL(url, location.href).href
      this.sightingData = json
      // A file a reader handed over with no address of its own (see OpenFiles.local) has none to give either.
      this.sourceUrl = OpenFiles.local(url) ? undefined : new URL(url, location.href).href
      // Says where the open recording came from, whichever way it was asked for: typed here, the
      // `src` attribute (a site's `?file=` link), or a observer's own file. Absolute, so the
      // address can be copied out of the field and still work, and so the field is a valid URL.
      this.importInput.url = new URL(url, location.href).href
      this.refreshEditorHead()
      this.dispatchEvent(new CustomEvent("recordingloaded", { detail: json, bubbles: true, composed: true }))
    } catch (error) {
      this.showLoadError(error)
    }
  }

  /** Why the last recording asked for was not loaded, kept to be said again in the words that come after: a `src` can fail before they do. */
  private loadError?: { error: unknown }

  /**
   * Says on the editor itself why a recording was not loaded, whichever group is open, until the next one is asked for. A native dialog
   * says nothing where the host refuses it (see the confirm overlay's reason), and nothing either before the editor's words have come.
   */
  private showLoadError(error: unknown): void {
    this.loadError = error === undefined ? undefined : { error }
    this.sayLoadError()
  }

  private sayLoadError(): void {
    MessageStyle.show(this.shadow.getElementById("load-error") as HTMLElement, this.loadError && this.importErrorFor(this.loadError.error), "error")
  }

  /**
   * Says what actually went wrong, where this used to say "couldn't load that recording" to every
   * one of five quite different problems.
   *
   * The one worth telling apart is CORS, because it is the only one whose fix is not the reader's:
   * the file is there, the address is right, and what has to change is a header on somebody else's
   * server. Answering "check the file or URL and try again" sent people to look at the two things
   * that were already correct. See SightingFetch for how far a browser lets a page work it out, and
   * why the wording hedges.
   */
  private importErrorFor(error: unknown): string {
    if (error instanceof FormatVersionError) return error.said(this.messages.formatVersionError)
    if (!(error instanceof SightingFetchError)) return this.messages.importError
    switch (error.kind) {
      case "cors":
        return this.messages.importErrorCors
      case "mixed-content":
        return this.messages.importErrorMixedContent
      case "unreachable":
        return this.messages.importErrorUnreachable
      case "status":
        return this.messages.importErrorStatus.replace("{status}", String(error.status ?? ""))
      case "malformed":
        return this.messages.importErrorMalformed
      default:
        return this.messages.importError
    }
  }


  /** Where a Claude key was kept before settings were each provider's own: never read any more, only cleared (see
   * forgetStoredCredentials). */
  private static readonly NARRATIVE_KEY_STORAGE = "rr0-sighting-editor.narrative-key"

  /** And the workspace it named, the same way. */
  private static readonly NARRATIVE_SCOPE_STORAGE = "rr0-sighting-editor.narrative-workspace"

  /** Where the browser remembers which survey the author takes the scenery from, or that they take none (see readSceneryChoice). */
  private static readonly SCENERY_STORAGE = "rr0-sighting-editor.surroundings"
  /** And how far round the observer it is asked, in metres. */
  private static readonly SCENERY_RADIUS_STORAGE = "rr0-sighting-editor.surroundings-radius"
  /** What the choice says for "no survey": the scenery is the author's alone. */
  private static readonly NO_SCENERY = "none"

  /** Built once, up front: constructing one is free (its SDK and its client load on the first ask,
   * not here), and the panel has to know before any draft whether this reader needs a key at all —
   * see NarrativeProvider.needsCredential, and syncNarrativeEnabled. */
  private narrativeProvider: NarrativeProvider = NARRATIVE_SOURCES[0].create()

  /** Which registered provider drafts — what the stored settings are filed under. */
  private get narrativeSourceId(): string {
    return dataSourceById(NARRATIVE_SOURCES, this.chosenSourceId.get("narrative")).id
  }

  private narrativeAbort?: AbortController

  /**
   * Reads the account in the Description field and rewrites the rest of the recording from it.
   *
   * One direction only. The account is what the observer said and does not change; everything else
   * is what a reader makes of it, and pressing this says "make it again". So the draft never writes
   * `description` back — that would overwrite the very text it was asked to read — and every other
   * field it states is applied as stated.
   *
   * Fields the draft is silent about are left alone, which is not the same as a merge: it is the
   * account being silent. Coordinates geocoded by hand, an instrument chosen, decor placed — none
   * of that is in a account, and none of it is a reader's to lose because they reworded a
   * sentence.
   */
  private async draftFromDescription(): Promise<void> {
    const ask = this.descriptionInput.value.trim()
    if ((ask === "" && !this.hasNarrativeDocuments()) || this.narrativeAbort) return
    const abort = this.narrativeAbort = new AbortController()
    this.setNarrativeBusy(true)
    try {
      // The pages the site's reader reads go as documents, with the PDFs they link to as pages; the others to the assistant's own reader.
      const read = await CasePages.resolve(this.narrativePages, url => {
        this.showNarrativeProgress({ step: "reading", url })
        return CasePages.read(url, abort.signal)
      })
      this.narrativeReadPages = read.documents.map(document => document.name)
      this.narrativePageTitle = read.titles[0]
      this.narrativeUnreadPages = read.unread
      // Nothing left to draft from but pages that could not be read: no call, and the reason said as the error it is. A draft from an
      // address alone would only make up a recording from the address.
      const unreadUrls = read.unread.map(page => page.url)
      if (read.unread.length > 0 && ask === "" && this.narrativeAttachments.length === 0 && read.documents.length === 0
        && read.pages.every(url => unreadUrls.includes(url))) {
        this.narrativeStatus.textContent = this.unreadPagesMessage()
        this.narrativeStatus.classList.add("error")
        return
      }
      const draft = await this.narrativeProvider.draft({
        ask,
        note: this.narrativeNoteInput.value,
        attachments: [
          ...await Promise.all(this.narrativeAttachments.map(file => SightingEditorElement.attachment(file))),
          ...read.documents.map(document => CasePages.attachment(document))
        ],
        pages: read.pages,
        onProgress: progress => this.showNarrativeProgress(progress),
        lookups: this.narrativeLookups(),
        current: this.sightingData,
        language: SightingEditorElement.LANGUAGE_NAMES.of(this.showerLanguage()) ?? "English",
        settings: this.narrativeSettingValues()
      }, abort.signal)
      this.applyNarrativeDraft(draft)
    } catch (error) {
      // A reader who pressed Stop knows what happened; saying it back to them is noise.
      const cancelled = error instanceof NarrativeError && error.kind === "cancelled"
      // The status line says what to do; the console keeps what actually happened, cause included.
      if (!cancelled) console.warn("Draft failed:", error, error instanceof Error ? error.cause : undefined)
      this.narrativeStatus.textContent = cancelled ? "" : this.narrativeErrorFor(error)
      this.narrativeStatus.classList.toggle("error", !cancelled)
    } finally {
      this.narrativeAbort = undefined
      this.setNarrativeBusy(false)
    }
  }

  /** Adds what was picked to what a draft is read from: the files, or a page at an address, which
   * the provider reads itself (a browser could not: most sites refuse a page of another origin). */
  private addNarrativeAttachments(pick: InputFilePick): void {
    if (pick.url !== undefined) {
      const url = pick.url.trim()
      if (url !== "" && !this.narrativePages.includes(url)) this.narrativePages.push(url)
      // Now a chip of its own: left in the field too, it would read as given twice. The field stays on the address way, for the next.
      ;(this.shadow.getElementById("narrative-attachments") as InputFileElement).url = ""
      this.narrativeStatus.textContent = ""
      this.narrativeStatus.classList.remove("error")
      this.renderNarrativeAttachments()
      return
    }
    const files = pick.files ?? [pick.file]
    const refused = files.filter(file => !NarrativeMediaTypes.accepts(file.type))
    this.narrativeAttachments.push(...files.filter(file => NarrativeMediaTypes.accepts(file.type)))
    this.narrativeStatus.textContent = refused.length > 0
      ? this.messages.narrativeAttachmentRefused.replace("{names}", refused.map(file => file.name).join(", "))
      : ""
    this.narrativeStatus.classList.toggle("error", refused.length > 0)
    this.renderNarrativeAttachments()
  }

  /** The editor's own geocoder and relief, the ones its Place fields use, offered to a draft (see NarrativeLookups). */
  private narrativeLookups(): NarrativeLookups {
    const ground = () => new GroundElevation(dataSourceById(ELEVATION_SOURCES, this.chosenSourceId.get("elevation")).create())
    return {
      places: async query => {
        const matches = await this.placeProvider.search(query, { limit: 5, language: this.placeSearchLanguage })
        const elevation = ground()
        return Promise.all(matches.map(async ({ name, lat, lng }) => {
          const groundM = await elevation.at(lat, lng)
          return { name, lat, lng, ...(groundM === undefined ? {} : { groundM: Math.round(groundM) }) }
        }))
      },
      groundElevation: (lat, lng) => ground().at(lat, lng),
      models: async kind => (await this.decorModelProvider.entries(kind as DecorKind | undefined))
        .map(({ id, kind, name, sizeM }) => ({ id, kind, name, ...(sizeM ? { sizeM } : {}) }))
    }
  }

  /**
   * Hands the draft's readings to the case this observation is in (see CaseEditorElement), and says in the report which were added,
   * or that they were read and not added, with no case round this editor to add them to.
   */
  /**
   * Hands the draft's title to the case the editor is in, which titles the observation's event with it if it has no title yet. A
   * recording has no title of its own (its case's event has): alone, the editor has nowhere to put it.
   */
  private handOverTitle(draft: NarrativeDraft): void {
    // The case page's own title names the observation as its investigators do; the assistant's only where no page was read.
    const title = this.narrativePageTitle ?? draft.title
    if (!title) return
    this.dispatchEvent(new CustomEvent(NARRATIVE_TITLE_EVENT, {
      detail: { title }, bubbles: true, composed: true, cancelable: true
    }))
  }

  private handOverReadings(draft: NarrativeDraft): void {
    const readings = draft.readings ?? []
    if (readings.length === 0) return
    const added = !this.dispatchEvent(new CustomEvent(NARRATIVE_READINGS_EVENT, {
      detail: { readings }, bubbles: true, composed: true, cancelable: true
    }))
    const titles = readings.map(reading => reading.title ?? this.messages.narrativeReadingUntitled).join(", ")
    this.narrativeReport.append(this.narrativeHeading(this.messages.narrativeReadings))
    const line = document.createElement("p")
    line.textContent = (added ? this.messages.narrativeReadingsAdded : this.messages.narrativeReadingsAside).replace("{titles}", titles)
    this.narrativeReport.append(line)
    this.narrativeReport.hidden = false
  }

  private showNarrativeProgress(progress: NarrativeProgress): void {
    const messages = this.messages
    this.narrativeStep = progress.step === "thinking" ? messages.narrativeThinking
      : progress.step === "reading" ? messages.narrativeReading.replace("{page}", SightingEditorElement.pageLabel(progress.url ?? ""))
      : progress.step === "locating" ? messages.narrativeLocating.replace("{place}", progress.place ?? "")
      : progress.step === "writing" ? messages.narrativeWriting
      : messages.narrativeCorrecting
        .replace("{attempt}", String(progress.attempt ?? "")).replace("{attempts}", String(progress.attempts ?? ""))
    this.renderNarrativeProgress()
  }

  /** The step, then the time since the draft was asked for: a clock that moves says it is alive. */
  private renderNarrativeProgress(): void {
    if (!this.narrativeAbort) return
    const seconds = Math.floor((Date.now() - this.narrativeStartedAt) / 1000)
    this.narrativeStatus.textContent = `${this.narrativeStep} · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
  }

  private hasNarrativeDocuments(): boolean {
    return this.narrativeAttachments.length > 0 || this.narrativePages.length > 0
  }

  /** The documents and pages picked, each a chip with a badge that takes it back. */
  private renderNarrativeAttachments(): void {
    // A file sent with the request and a page Claude reads itself are not the same thing: each chip says which it is.
    const chip = (kind: "file" | "page", label: string, title: string, remove: () => void): HTMLLIElement => {
      const item = document.createElement("li")
      item.className = kind
      const icon = document.createElement("span")
      icon.className = "kind"
      icon.ariaHidden = "true"
      icon.innerHTML = kind === "page" ? Icons.GLOBE : Icons.FILES
      const name = document.createElement("span")
      name.className = "name"
      name.textContent = label
      name.title = title
      const button = document.createElement("button")
      button.type = "button"
      button.className = "remove"
      button.textContent = "×"
      button.title = button.ariaLabel = this.messages.narrativeAttachmentRemove.replace("{name}", label)
      button.addEventListener("click", () => {
        remove()
        this.renderNarrativeAttachments()
      })
      item.append(icon, name, button)
      return item
    }
    this.narrativeAttachmentList.replaceChildren(
      ...this.narrativeAttachments.map(file => chip("file", file.name, file.name,
        () => this.narrativeAttachments.splice(this.narrativeAttachments.indexOf(file), 1))),
      ...this.narrativePages.map(url => chip("page", SightingEditorElement.pageLabel(url), url,
        () => this.narrativePages.splice(this.narrativePages.indexOf(url), 1))))
    this.narrativeAttachmentList.hidden = !this.hasNarrativeDocuments()
    this.syncNarrativeEnabled()
  }

  /** A page's address as short as still says which page: its site and the end of its path. */
  private static pageLabel(url: string): string {
    try {
      const { hostname, pathname } = new URL(url)
      const last = decodeURIComponent(pathname.split("/").filter(Boolean).pop() ?? "")
      return last ? `${hostname.replace(/^www\./, "")} › ${last}` : hostname
    } catch {
      return url
    }
  }

  /** A file as a provider takes it: its bytes in base64, its type among those a draft accepts. */
  private static attachment(file: File): Promise<NarrativeAttachment> {
    // A data URL rather than arrayBuffer(), which not every DOM a component runs in has.
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve({
        name: file.name,
        mediaType: file.type as NarrativeAttachment["mediaType"],
        data: String(reader.result).slice(String(reader.result).indexOf(",") + 1)
      })
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }

  /** The pages the site's reader could not read for the last draft, said in plain words: which, why, and what to do. */
  private unreadPagesMessage(): string {
    const reasons = this.messages.narrativeUnreadReasons
    const phrase = ({ reason, status }: UnreadPage) => ({
      timeout: reasons.timeout, site: reasons.site, "too-big": reasons.tooBig, "not-text": reasons.notText, redirected: reasons.redirected
    })[reason].replace("{status}", String(status))
    return this.messages.narrativePageUnread
      .replace("{pages}", [...new Set(this.narrativeUnreadPages.map(page => SightingEditorElement.pageLabel(page.url)))].join(", "))
      .replace("{reason}", [...new Set(this.narrativeUnreadPages.map(phrase))].join("; "))
  }

  private applyNarrativeDraft(draft: NarrativeDraft): void {
    // Stripped rather than trusted not to be there: the account is the one thing in the recording a
    // draft may never touch, and that has to hold whatever any provider decides to send back.
    // The offset goes the same way whenever a zone came with it. It is not account and not a
    // reading of one: it is what that zone's own rules give at that date, and this editor already
    // reads them out of the platform's IANA database (see applyTimeZoneOffset). A observer states
    // where they were; nobody states that France had no summer time in 1974.
    // Unless the author typed none: then the documents held the account, and the draft's
    // `description` is the observer's own words copied from them (see ClaudeNarrativeProvider).
    const { description, ...stripped } = draft.recording
    const rest = this.descriptionInput.value.trim() === "" && description ? { ...stripped, description } : stripped
    const { utcOffsetHours, ...withoutOffset } = rest
    const recording = rest.timeZone ? withoutOffset : rest
    void utcOffsetHours
    const paths = DraftPatch.stated(recording)
    if (paths.length > 0) {
      // Applied to the PLAIN recording, never to what sightingData hands out: a value that already
      // carries a basis is written there as {value, basis, rationale}, and a patch descending into
      // that object would set a field of the wrapper instead of replacing it. Provenance belongs to
      // the file; patching is arithmetic on values.
      const before = this.ufoElement.sighting.provenance
      const base = plainSightingJson(this.ufoElement.sighting)
      this.patchingDraft = true
      try {
        this.sightingData = DraftPatch.apply(base, DraftRecording.loadable(recording), paths)
      } finally {
        this.patchingDraft = false
      }
      // Loading a plain recording left the table empty. What was known before this draft is still
      // true of every value the draft did not touch — and stops being true, on its own, for the
      // ones it did: an entry expires when the value it was said about changes (ProvenanceEntry.of).
      this.ufoElement.sighting.provenance = before
      this.recordNarrativeProvenance(draft, paths)
      // And now the zone decides the offset, as it does after any date edit — a draft that brought
      // one has just changed the very two things the answer depends on.
      if (this.ufoElement.sighting.event.timeZone) {
        this.applyTimeZoneOffset()
      }
    }
    this.narrativeStatus.textContent = paths.length > 0
      ? this.messages.narrativeApplied.replace("{count}", String(paths.length))
      : this.messages.narrativeUnchanged
    // A page the assistant's reader was refused: a site closed to robots, which only its documents or its text can get past.
    // Not one the site's reader already read: the assistant, seeing its address in that page's text, may have tried it anyway.
    const closed = (draft.closedPages ?? []).filter(url => !this.narrativeReadPages.some(read => CasePages.samePage(read, url)))
    const labels = (urls: string[]) => [...new Set(urls.map(url => SightingEditorElement.pageLabel(url)))].join(", ")
    if (closed.length > 0) {
      this.narrativeStatus.textContent += ". " + this.messages.narrativePagesClosed.replace("{pages}", labels(closed))
    }
    // Last, on a line of its own and in the alert colour: the draft ran without a page the author gave.
    if (this.narrativeUnreadPages.length > 0) {
      const unread = document.createElement("span")
      unread.className = "unread"
      unread.textContent = this.unreadPagesMessage()
      this.narrativeStatus.append(unread)
    }
    this.narrativeStatus.classList.remove("error")
    this.showNarrativeReport(draft)
    this.handOverTitle(draft)
    this.handOverReadings(draft)
    this.syncNarrativeEnabled()
  }

  /**
   * Writes each claim's basis into the recording, so that the file itself says which of its values
   * the observer gave and which a reading supplied.
   *
   * Only for paths the draft actually wrote: a claim about a field that never made it in (the
   * account, which is stripped above) has nothing to be a basis of. And only where the value is not
   * simply the observer's own — a "stated" claim with nothing to add is the default, and writing it
   * would put noise in every file (see Provenance.set).
   */
  private recordNarrativeProvenance(draft: NarrativeDraft, written: string[]): void {
    const sighting = this.ufoElement.sighting
    const applied = new Set(written)
    for (const claim of draft.claims) {
      // A claim can name a leaf inside an array the patch wrote whole ("timeline.keyframes.0.…"),
      // so a path counts as written when the patch wrote it or wrote something it sits under.
      if (!applied.has(claim.path) && !written.some(path => claim.path.startsWith(`${path}.`))) {
        continue
      }
      sighting.provenance.set(claim.path, {
        basis: claim.basis,
        rationale: claim.rationale,
        ...(claim.source === undefined ? {} : { source: claim.source }),
        ...(claim.how === undefined ? {} : { how: claim.how }),
        ...(claim.range === undefined ? {} : { range: claim.range }),
        of: SightingEditorElement.valueAt(
          plainSightingJson(this.ufoElement.sighting) as unknown as Record<string, unknown>, claim.path)
      })
    }
  }

  /** The value the recording currently holds at a dot-joined path, array indices included — what a
   * provenance entry is pinned to, so it expires when an author types over it. */
  private static valueAt(root: Record<string, unknown>, path: string): unknown {
    let at: unknown = root
    for (const step of path.split(".")) {
      if (typeof at !== "object" || at === null) {
        return undefined
      }
      at = (at as Record<string, unknown>)[step]
    }
    return at
  }

  /** What the draft says it read, how it got there, and what it could not settle. Rendered rather
   * than summarised: a quote is the evidence, and a count of quotes is not. */
  private showNarrativeReport(draft: NarrativeDraft): void {
    this.narrativeReport.replaceChildren()
    // Grouped by basis, worst first: what was guessed is what an author has to go and check, and
    // burying it among forty quoted values is how it stops being checked.
    for (const basis of ["assumed", "derived", "stated"] as const) {
      const claims = draft.claims.filter(claim => claim.basis === basis)
      if (claims.length === 0) {
        continue
      }
      this.narrativeReport.append(this.narrativeHeading(this.messages[BASIS_HEADINGS[basis]]))
      for (const claim of claims) {
        const row = document.createElement("div")
        row.className = `claim ${basis}`
        const path = document.createElement("code")
        path.textContent = claim.path
        // A quotation for a quotation, plain text for a piece of reasoning: an author skimming for
        // what was made up should not have to read to tell the two apart.
        const why = document.createElement(basis === "stated" ? "q" : "span")
        why.textContent = claim.rationale
        row.append(path, why)
        this.narrativeReport.append(row)
      }
    }
    if (draft.gaps.length > 0) {
      this.narrativeReport.append(this.narrativeHeading(this.messages.narrativeGaps))
      const list = document.createElement("ul")
      list.className = "gaps"
      for (const gap of draft.gaps) {
        const item = document.createElement("li")
        item.textContent = gap
        list.append(item)
      }
      this.narrativeReport.append(list)
    }
    this.narrativeReport.hidden = this.narrativeReport.childElementCount === 0
  }

  private narrativeHeading(text: string): HTMLElement {
    const heading = document.createElement("h4")
    heading.textContent = text
    return heading
  }

  private setNarrativeBusy(busy: boolean): void {
    this.descriptionInput.disabled = busy
    this.narrativeNoteInput.disabled = busy
    this.narrativeStopButton.hidden = !busy
    clearInterval(this.narrativeTicker)
    this.narrativeTicker = undefined
    if (busy) {
      this.narrativeStep = this.messages.narrativeWorking
      this.narrativeStartedAt = Date.now()
      this.narrativeStatus.classList.remove("error")
      this.renderNarrativeProgress()
      this.narrativeTicker = setInterval(() => this.renderNarrativeProgress(), 1000)
    }
    this.syncNarrativeEnabled()
  }

  /**
   * Offers the button only when pressing it would do something, and says on the button itself what
   * is missing when it wouldn't.
   *
   * A button that silently does nothing is the worse of the two failures: a reader who typed an
   * account and forgot the key would press it, watch nothing happen, and have no way to tell a
   * missing field from a broken feature. The tooltip names the field, and names the SOURCE the key
   * is for, since "API key" alone leaves them to guess whose.
   */
  private syncNarrativeEnabled(): void {
    const source = dataSourceById(NARRATIVE_SOURCES, this.chosenSourceId.get("narrative")).name
    const missing = this.narrativeProvider.settings.find(setting =>
      setting.required && (this.narrativeSettingInputs.get(setting.id)?.value.trim() ?? "") === "")
    const missingAsk = this.descriptionInput.value.trim() === "" && !this.hasNarrativeDocuments()
    this.narrativeDraftButton.disabled = Boolean(this.narrativeAbort) || missing !== undefined || missingAsk
    this.narrativeDraftButton.title = missing
      ? this.messages.narrativeNeedsSetting
        .replace("{setting}", this.said.read(missing.label) ?? missing.id)
        .replace("{source}", source)
      : missingAsk ? this.messages.narrativeNeedsAsk : ""
    // Marked, never blocked: see NarrativeSetting.suspect.
    for (const setting of this.narrativeProvider.settings) {
      const input = this.narrativeSettingInputs.get(setting.id)
      if (!input || !setting.suspect) continue
      const typed = input.value.trim()
      const warning = typed === "" ? undefined : setting.suspect(typed)
      input.classList.toggle("invalid", warning !== undefined)
      input.title = warning ? this.said.read(warning) ?? "" : this.said.read(setting.hint) ?? ""
    }
  }

  /**
   * Builds the fields the current provider declares (see NarrativeSetting), in the reader's
   * language, with what was kept of them on this device. Rebuilt when the provider changes and on a
   * language change; values typed in the fields being replaced are carried over.
   */
  private renderNarrativeSettings(): void {
    const typed = this.narrativeSettingValues()
    this.narrativeSettingInputs = new Map()
    const fields = this.narrativeProvider.settings.map(setting => {
      const label = document.createElement("label")
      const text = document.createElement("span")
      text.textContent = this.said.read(setting.label) ?? setting.id
      let input: HTMLInputElement | HTMLSelectElement
      if (setting.kind === "choice") {
        input = document.createElement("select")
        for (const choice of setting.choices ?? []) {
          const option = document.createElement("option")
          option.value = choice.value
          option.textContent = this.said.read(choice.label) ?? choice.value
          input.appendChild(option)
        }
      } else {
        input = document.createElement("input")
        input.type = setting.kind === "secret" ? "password" : "text"
        input.autocomplete = "off"
        input.spellcheck = false
        input.placeholder = this.said.read(setting.placeholder) ?? ""
        // At least as wide as its placeholder, in whichever language it came: a field sized to its value says nothing of the words
        // shown while it is empty ("only if your key spans several" was cut off; the French, longer, more so).
        if (input.placeholder) input.style.minWidth = `min(${input.placeholder.length + 3}ch, 100%)`
      }
      input.id = `narrative-${setting.id}`
      input.title = this.said.read(setting.hint) ?? ""
      const kept = typed[setting.id] ?? this.storedNarrativeSetting(setting.id)
      if (kept !== undefined) input.value = kept
      input.addEventListener(setting.kind === "choice" ? "change" : "input", () => {
        this.rememberNarrativeSettings()
        this.syncNarrativeEnabled()
      })
      this.narrativeSettingInputs.set(setting.id, input)
      label.append(text, document.createTextNode(" "), input)
      return label
    })
    this.narrativeSettingsBox.replaceChildren(...fields)
    this.forgetStoredCredentials()
    this.syncNarrativeEnabled()
  }

  /** What the reader gave each setting of the current provider, empty ones left out. */
  private narrativeSettingValues(): Record<string, string> {
    const values: Record<string, string> = {}
    for (const [id, input] of this.narrativeSettingInputs) {
      const value = input.value.trim()
      if (value !== "") values[id] = value
    }
    return values
  }

  private narrativeErrorFor(error: unknown): string {
    if (!(error instanceof NarrativeError)) return this.messages.narrativeErrorMalformed
    switch (error.kind) {
      case "rejected":
        // The service's own words, which name the field to fill — see NarrativeErrorKind.
        return this.messages.narrativeErrorRejected.replace("{detail}", error.detail ?? "")
      case "credential":
        return this.messages.narrativeErrorCredential
      case "rate-limited":
        return this.messages.narrativeErrorRateLimited
      case "refused":
        return this.messages.narrativeErrorRefused
      case "unreachable":
        return this.messages.narrativeErrorUnreachable
      default:
        return this.messages.narrativeErrorMalformed
    }
  }

  /**
   * The credentials typed on this page (a key, the workspace that is half of it), by provider and setting: held in memory until the page
   * is reloaded, shared by every editor of the page, and never written anywhere. Whatever else runs on this origin (a module loaded from
   * a URL) could read what the browser stores, so a credential is not stored; typing it again after a reload is the price of that.
   */
  private static readonly pageCredentials = new Map<string, string>()

  /** Forgets the credentials typed on this page, as a reload does. */
  static forgetCredentials(): void {
    SightingEditorElement.pageCredentials.clear()
    SourceCredentials.forget()
  }

  /**
   * Keeps the reader's settings for later: a preference (a model picked) in this browser, like any choice of theirs; a credential in
   * this page's memory only (see pageCredentials).
   */
  private rememberNarrativeSettings(): void {
    for (const setting of this.narrativeProvider.settings) {
      const key = this.narrativeStorageKey(setting.id)
      const value = this.narrativeSettingInputs.get(setting.id)?.value ?? ""
      if (setting.remembered === "credential") {
        if (value !== "") SightingEditorElement.pageCredentials.set(key, value)
        else SightingEditorElement.pageCredentials.delete(key)
      } else if (setting.remembered === "preference") {
        try {
          if (value !== "") localStorage.setItem(key, value)
          else localStorage.removeItem(key)
        } catch {
          // Private browsing, a blocked origin, a full quota: the value still works for this page.
        }
      }
    }
  }

  /**
   * Removes from this browser the credentials an earlier version kept there when asked to (under the provider's name, or under the
   * two names a Claude key and workspace had before that): nothing reads them any more, and leaving them would leave them readable.
   */
  private forgetStoredCredentials(): void {
    try {
      for (const setting of this.narrativeProvider.settings) {
        if (setting.remembered === "credential") localStorage.removeItem(this.narrativeStorageKey(setting.id))
      }
      localStorage.removeItem(SightingEditorElement.NARRATIVE_KEY_STORAGE)
      localStorage.removeItem(SightingEditorElement.NARRATIVE_SCOPE_STORAGE)
    } catch {
      // No storage: nothing was kept there either.
    }
  }

  private narrativeStorageKey(settingId: string): string {
    return `rr0-sighting-editor.narrative.${this.narrativeSourceId}.${settingId}`
  }

  /** A setting kept for later: a credential from this page's memory, a preference from this browser. */
  private storedNarrativeSetting(settingId: string): string | undefined {
    const key = this.narrativeStorageKey(settingId)
    const setting = this.narrativeProvider.settings.find(candidate => candidate.id === settingId)
    if (setting?.remembered === "credential") return SightingEditorElement.pageCredentials.get(key)
    if (setting?.remembered !== "preference") return undefined
    try {
      return localStorage.getItem(key) ?? undefined
    } catch {
      return undefined
    }
  }

  /** A value stored in `unit`, in the unit the reader shows it in (see UnitPreferences); nothing for no value. */
  private inUnitShown(value: number | undefined, unit: string, digits: number, units?: string): string | undefined {
    return value === undefined ? undefined : QuantityElement.say(value, unit, digits, this.language, units)
  }

  private numberOrUndefined(value: string): number | undefined {
    return value === "" ? undefined : Number(value)
  }

  private stringOrUndefined(value: string): string | undefined {
    return value === "" ? undefined : value
  }

  /** A compass direction loops rather than clamps — reaching 360 (via the spinner's own max, or by
   * typing) is the same direction as 0, not an out-of-range value to get stuck at. Normalizes into
   * [0, 360) and reflects the wrapped value back into `input` itself (so typing/spinning past 360
   * visibly resets to 0, not silently storing 0 while still displaying 360). Shared by the heading
   * and wind-direction fields — both are plain compass directions with identical wrap behavior. */
  private wrapDegrees(degrees: number | undefined, input: HTMLInputElement): number | undefined {
    if (degrees === undefined) return undefined
    const wrapped = ((degrees % 360) + 360) % 360
    if (String(wrapped) !== input.value) {
      input.value = String(wrapped)
    }
    return wrapped
  }

  /**
   * Rebuilds the Data sources group: one row per kind of real-world data this editor pulls in, each
   * a picker over that kind's registry plus the attribution its licence requires (see
   * engine/source/DataSource.ts on why those are one control and not two).
   *
   * Built in script rather than spelled out in the template because the rows ARE the registries:
   * adding a second geocoder, or a third imagery tileset, must not also mean adding markup and
   * four more element ids for it. Re-run on a language change, which is why the live choice is
   * held in chosenSourceId rather than read back off pickers this is about to replace.
   */
  private refreshSourceRows(): void {
    // The pickers are built again below: those of the last build are gone.
    this.relisters.length = 0
    // Who answered is said in the sentence reporting the answer; the source itself is picked with the other data of the place, below.
    this.placeSourceRow.replaceChildren(document.createTextNode(`${this.messages.according} `),
      SightingEditorElement.creditLink(dataSourceById(PLACE_SOURCES, this.chosenSourceId.get("place"))))
    // The record is picked, and credited, above, with the file (see weatherProviderSelect), and the air aloft beside it.
    this.weatherSourceRow.replaceChildren()
    this.fillWeatherProvider()
    this.sourcePickers(this.shadow.getElementById("weather-source-rows")!, "weather-source-kind", "weather", [
      ["weather", this.messages.fileItemWeather, this.shadow.getElementById("weather-picker")!],
      ["upper-air", this.messages.snapshotUpperAir, this.sourcePicker("upper-air", UPPER_AIR_SOURCES, () => undefined, this.groupChoice(["upperAir"]))],
      // With the night sky it gives, which is in this group: there is no group of the place any more.
      ["light-pollution", this.messages.fileItemLightPollution, this.sourcePicker("light-pollution", LIGHT_POLLUTION_SOURCES, source => {
        this.lightPollutionProvider = source.create()
        this.refreshSourceCredits()
        this.scheduleLightPollutionLookup()
      }, this.sectionChoice("lightPollution", () => this.scheduleLightPollutionLookup()))]
    ])
    this.lightPollutionSourceRow.replaceChildren(document.createTextNode(`${this.messages.according} `),
      SightingEditorElement.creditLink(dataSourceById(LIGHT_POLLUTION_SOURCES, this.chosenSourceId.get("light-pollution"))))
    this.narrativeSourceRow.replaceChildren(
      this.sourcePicker("narrative", NARRATIVE_SOURCES, source => {
        const provider = this.narrativeProvider = source.create()
        this.renderNarrativeSettings()
        // Created in its own language: put it in the reader's, then show it again if still chosen.
        void provider.localize?.(this.language).then(() => {
          if (provider === this.narrativeProvider) this.renderNarrativeSettings()
        })
      })
    )
    this.shadow.getElementById("label-aircraft-source")!.textContent = this.messages.sourceAircraft
    this.shadow.getElementById("aircraft-own-hint")!.textContent = this.messages.aircraftOwnHint
    this.shadow.getElementById("add-own-aircraft")!.textContent = this.messages.addOwnAircraft
    this.shadow.getElementById("aircraft-source-row")!.replaceChildren(this.aircraftPicker())
    // The data of the place round the witnesses, one kind at a time: which kind, then where it is read from (its source, or the
    // recording's file). In the Environment group, which draws what they give: there is no group of the place any more.
    this.sourcePickers(this.shadow.getElementById("decor-source-rows")!, "decor-source-kind", "decor", [
      ["decor-model", this.messages.decorModel, this.sourcePicker("decor-model", DECOR_MODEL_SOURCES, () => this.applyDecorModelSource())],
      ["place", this.messages.fileItemPlace, this.sourcePicker("place", PLACE_SOURCES, source => {
        this.placeProvider = source.create()
        this.refreshSourceCredits()
      }, this.sectionChoice("place", () => this.schedulePlaceReverse()))],
      ["elevation", this.messages.sourceElevation, this.sourcePicker("elevation", ELEVATION_SOURCES, () => this.applyTerrainSources(), this.groupChoice(["relief"]))],
      ["imagery", this.messages.sourceImagery, this.sourcePicker("imagery", IMAGERY_SOURCES, () => this.applyTerrainSources(), this.groupChoice(["imagery", "map"]))],
      ["place-mesh", this.messages.sourcePlaceMesh, this.placeMeshPicker()],
      ["roads", this.messages.snapshotRoads, this.sourcePicker("roads", [SightingEditorElement.LIVE_ROADS], () => undefined, this.groupChoice(["roads"]))],
      ["water", this.messages.snapshotWater, this.sourcePicker("water", [SightingEditorElement.LIVE_WATER], () => undefined, this.groupChoice(["water"]))],
      ["railways", this.messages.snapshotRailways, this.sourcePicker("railways", [SightingEditorElement.LIVE_RAILWAYS], () => undefined, this.groupChoice(["railways"]))],
      ["crops", this.messages.snapshotCrops, this.sourcePicker("crops", [SightingEditorElement.LIVE_CROPS], () => undefined, this.groupChoice(["crops"]))]
    ])
  }

  /** How long the typing of a key pauses before the key is taken (see sourcePicker). */
  private static readonly KEY_PAUSE_MS = 800

  /** A picker over one registry, plus the attribution its licence requires as its own title and a
   * link beside it. Built in script rather than spelled out in the template because the options ARE
   * the registry: adding a second geocoder, or a third imagery tileset, must not also mean adding
   * markup and element ids for it. */
  private sourcePicker<T>(kind: string, sources: DataSource<T>[], apply: (source: DataSource<T>, keyChanged?: boolean) => void, file?: FileChoice): DocumentFragment {
    const fragment = document.createDocumentFragment()
    const select = document.createElement("select")
    select.id = `${kind}Source`
    const fillOptions = (): void => {
      select.replaceChildren(...sources.map(source => {
        const option = document.createElement("option")
        option.value = source.id
        option.textContent = source.name
        option.title = source.credit
        return option
      }))
      // Data the recording can carry frozen is also read from its file: the annex of the Files group, taken at save when it is not yet.
      if (file) select.appendChild(new Option(this.messages.sourceFile, SightingEditorElement.FILE_SOURCE))
    }
    fillOptions()
    const liveId = (): string => {
      const chosen = this.chosenSourceId.get(kind)
      return chosen !== undefined && sources.some(source => source.id === chosen) ? chosen : sources[0].id
    }
    select.value = file?.fromFile() ? SightingEditorElement.FILE_SOURCE : liveId()
    const credit = document.createElement("a")
    credit.className = "source-credit"
    credit.target = "_blank"
    credit.rel = "noopener noreferrer"
    // Where the file is: a link to its item of the Files group.
    const shown = document.createElement("button")
    shown.type = "button"
    shown.className = "link source-file-link"
    shown.addEventListener("click", () => this.openFileItem(file!.item))
    // For a source that needs the reader's own key. Taken when the field is left, not at each letter: each key may be asked at a price.
    const keyLabel = document.createElement("label")
    keyLabel.className = "source-key"
    const keyInput = document.createElement("input")
    keyInput.type = "password"
    keyInput.id = `${kind}SourceKey`
    keyInput.autocomplete = "off"
    keyInput.spellcheck = false
    keyInput.title = this.messages.sourceKeyHint
    const keyLink = document.createElement("a")
    keyLink.className = "source-credit"
    keyLink.target = "_blank"
    keyLink.rel = "noopener noreferrer"
    keyLink.textContent = this.messages.sourceKeyGet
    keyLabel.append(document.createTextNode(`${this.messages.sourceKey} `), keyInput, document.createTextNode(" "), keyLink)
    // Taken once the typing pauses, when the field is left, and when the panel holding it is closed, whichever comes first: never at
    // each letter (each key may be asked at a price), never lost because the panel was closed before the field was left.
    let keyPause: ReturnType<typeof setTimeout> | undefined
    const takeKey = (): void => {
      clearTimeout(keyPause)
      if (select.value === SightingEditorElement.FILE_SOURCE) return
      const source = dataSourceById(sources, select.value)
      if ((SourceCredentials.of(source.id) ?? "") === keyInput.value.trim()) return
      SourceCredentials.set(source.id, keyInput.value)
      apply(source, true)
    }
    keyInput.addEventListener("change", takeKey)
    keyInput.addEventListener("input", () => {
      clearTimeout(keyPause)
      keyPause = setTimeout(takeKey, SightingEditorElement.KEY_PAUSE_MS)
    })
    let panelWatched = false
    keyInput.addEventListener("focus", () => {
      const panel = keyInput.closest<HTMLElement>("[popover]")
      if (panelWatched || !panel) return
      panelWatched = true
      panel.addEventListener("toggle", event => {
        if ((event as ToggleEvent).newState === "closed") takeKey()
      })
    })
    const showCredit = (): void => {
      const fromFile = select.value === SightingEditorElement.FILE_SOURCE
      const source = dataSourceById(sources, fromFile ? liveId() : select.value)
      keyLabel.hidden = fromFile || !source.keyUrl
      keyLink.href = source.keyUrl ?? ""
      keyInput.value = SourceCredentials.of(source.id) ?? ""
      select.title = fromFile ? file!.where() : source.credit
      credit.hidden = fromFile
      credit.href = source.creditUrl
      // The licence's own wording is what has to be shown; the picker only names the service.
      credit.textContent = source.credit
      shown.hidden = !fromFile
      if (fromFile) {
        shown.textContent = file!.label()
        shown.title = file!.where()
      }
    }
    showCredit()
    select.addEventListener("change", () => {
      const fromFile = select.value === SightingEditorElement.FILE_SOURCE
      if (!fromFile) this.chosenSourceId.set(kind, select.value)
      file?.setFromFile(fromFile)
      showCredit()
      if (!fromFile) apply(dataSourceById(sources, select.value))
    })
    if (file) this.filePickers.set(kind, () => {
      select.value = file.fromFile() ? SightingEditorElement.FILE_SOURCE : liveId()
      showCredit()
    })
    // A module installed or removed changes the list in place (see ModuleRegistry): the options follow it, and a source that went away
    // gives way to the default, which is then applied.
    const relist = (): void => {
      const before = select.value
      const lost = this.chosenSourceId.has(kind) && !sources.some(source => source.id === this.chosenSourceId.get(kind))
      if (lost) this.chosenSourceId.delete(kind)
      fillOptions()
      select.value = before === SightingEditorElement.FILE_SOURCE && file ? before : liveId()
      showCredit()
      if (lost && select.value !== SightingEditorElement.FILE_SOURCE) apply(dataSourceById(sources, select.value))
    }
    this.relisters.push(relist)
    fragment.append(select, document.createTextNode(" "), credit, shown, keyLabel)
    return fragment
  }

  /** The picker of the air traffic's source, and what its source has to say to the reader: why it did not answer, what it left out, what it cost. */
  private aircraftPicker(): DocumentFragment {
    const fragment = this.sourcePicker("aircraft", AIRCRAFT_SOURCES, (_source, keyChanged) => this.applyAircraftSource(keyChanged))
    fragment.append(this.aircraftStatus)
    this.showAircraftStatus()
    return fragment
  }

  /** Whether the tab of the aircraft is what is showing: nothing is worked out for its list otherwise. */
  private get aircraftTabOpen(): boolean {
    return this.isGroupIdOpen("group-weather") && this.shadow.getElementById("weather-aircraft")?.hidden === false
  }

  /** Shows the flights at the instant on show. While the recording plays that is once a second: an image has better things to do. */
  private showAircraftFlights(): void {
    if (!this.aircraftTabOpen) return
    if (this.ufoElement.playbackState === "playing") {
      const now = performance.now()
      if (now - this.aircraftFlightsShownAt < 1000) return
      this.aircraftFlightsShownAt = now
    }
    this.aircraftFlights.show(this.sceneElement.aircraftFlights, this.messages)
  }

  /** Turns to a flight, going first to when it is there if it is not at this instant. */
  private aimAtFlight(flight: AircraftFlightView): void {
    if (flight.key === this.aircraftFlights.selectedKey) {
      this.aircraftFlights.select(undefined, this.messages)
      this.sceneElement.markFlight(undefined)
      return
    }
    if (!flight.sky && flight.firstMs === undefined) return
    const atMs = flight.sky ? this.ufoElement.currentTime : flight.firstMs!
    if (!flight.sky) this.goToMark(atMs)
    this.sceneElement.lookAtFlight(flight.key, atMs)
    this.aircraftFlights.select(flight.key, this.messages)
    this.sceneElement.markFlight(flight.key)
    this.showAircraftFlights()
  }

  private showAircraftStatus(): void {
    this.showAircraftFlights()
    const { status, problem, partial, creditsSpent, total } = this.sceneElement.aircraftState
    const said: string[] = []
    if (status === "loading") said.push(this.messages.aircraftLoading)
    if (status === "outside") said.push(this.messages.aircraftOutside)
    if (status === "byHand") said.push(this.messages.aircraftByHand)
    if (status === "unavailable" && !problem) said.push(this.messages.aircraftProblems.network)
    if (status === "ready" && total === 0) said.push(this.messages.aircraftNone)
    if (partial) {
      said.push(this.messages.aircraftPartial
        .replace("{traced}", String(partial.traced))
        .replace("{seen}", `${partial.seen}${partial.moreSeen ? "+" : ""}`)
        .replace("{km}", QuantityElement.say(partial.withinKm, "km")))
    }
    if (creditsSpent) said.push(this.messages.aircraftCredits.replace("{credits}", String(creditsSpent)))
    if (problem) MessageStyle.show(this.aircraftStatus, [this.messages.aircraftProblems[problem], ...said].join(" "), "warning")
    else MessageStyle.show(this.aircraftStatus, said.length > 0 ? said.join(" ") : undefined, "info")
  }

  /** A source picker's choice of the recording's files, for frozen groups of the ground (see Snapshots). */
  private groupChoice(groups: readonly SnapshotGroupName[]): FileChoice {
    return {
      item: groups[0],
      fromFile: () => !this.snapshotsPanel.isLive(groups[0]),
      setFromFile: fromFile => void this.snapshotsPanel.setLiveAll(groups, !fromFile),
      label: () => this.snapshotsPanel.itemLabel(groups[0]),
      where: () => this.snapshotsPanel.where(groups[0])
    }
  }

  /**
   * The same for a part of the recording's own text (see RecordingSections): read from the file, it is asked of nobody; asked of its
   * source, it is looked up again as the observer moves, and kept inside the recording.
   */
  private sectionChoice(name: "place" | "lightPollution", asked: () => void): FileChoice {
    return {
      item: name,
      fromFile: () => this.sectionFromFile(name),
      setFromFile: fromFile => {
        const snapshots: Snapshots = { ...(this.ufoElement.sighting.snapshots ?? {}) }
        if (fromFile) snapshots[name] = snapshots[name] ?? {}
        else delete snapshots[name]
        this.ufoElement.sighting.snapshots = SnapshotGroups.isEmpty(snapshots) ? undefined : snapshots
        this.touch()
        this.scheduleFileSync()
        this.refreshFileItems()
        if (!fromFile) asked()
      },
      label: () => this.sectionFilePanel.itemLabel(name),
      where: () => this.sectionFilePanel.where(name)
    }
  }

  /** What a source picker offers to read the data from the recording's own files (see Snapshots). */
  private static readonly FILE_SOURCE = "file"

  /** The pickers that may read from the recording's files, each said again as the recording changes (see syncFilePickers). */
  private readonly filePickers = new Map<string, () => void>()

  /** Says again, in every picker that may read from the recording's files, whether it does. */
  private syncFilePickers(): void {
    for (const sync of this.filePickers.values()) sync()
  }

  /** Opens the Files group on one of its items. */
  private openFileItem(item: string): void {
    const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === "group-file")
    if (tab) this.toggleGroup(tab, true)
    this.fileItemSelect.value = item
    this.showFileItem(item)
  }

  /** The roads, the water and the railways are each asked of one source, which says which map it reads in which country. */
  private static readonly LIVE_ROADS: DataSource<undefined> = {
    id: "ign-osm", name: "IGN BD TOPO / OpenStreetMap", credit: "© IGN, BD TOPO (Licence Ouverte 2.0) in France; © OpenStreetMap contributors (ODbL) elsewhere",
    creditUrl: "https://www.openstreetmap.org/copyright", create: () => undefined
  }
  private static readonly LIVE_WATER: DataSource<undefined> = SightingEditorElement.LIVE_ROADS
  private static readonly LIVE_RAILWAYS: DataSource<undefined> = SightingEditorElement.LIVE_ROADS
  /** What each field of France was sown with, by the year of the observation: no other country's register is read. */
  private static readonly LIVE_CROPS: DataSource<undefined> = {
    id: "rpg", name: "Registre parcellaire graphique (France, 2010-2024)", credit: "© ASP and IGN, Registre parcellaire graphique (Licence Ouverte 2.0)",
    creditUrl: "https://geoservices.ign.fr/rpg", create: () => undefined
  }

  /**
   * One picker of the kind of data, then the picker of the kind picked (its source, or the recording's file) and its credit or its link:
   * a group asking for ten kinds of data shows one at a time, rather than ten rows of them.
   */
  private sourcePickers(container: HTMLElement, id: string, group: string, kinds: [kind: string, label: string, picker: Node][]): void {
    const label = document.createElement("label")
    const labelText = document.createElement("span")
    labelText.id = `label-${id}`
    labelText.textContent = this.messages.sourceKind
    const select = document.createElement("select")
    select.id = id
    const pickers = kinds.map(([kind, name, picker]) => {
      select.append(new Option(name, kind))
      const span = document.createElement("span")
      span.className = "source-picker"
      span.dataset.kind = kind
      span.append(picker)
      return span
    })
    select.value = this.sourceKindShown.get(group) ?? kinds[0][0]
    const show = (): void => {
      this.sourceKindShown.set(group, select.value)
      for (const span of pickers) span.hidden = span.dataset.kind !== select.value
    }
    select.addEventListener("change", show)
    show()
    label.append(labelText, document.createTextNode(" "), select)
    container.replaceChildren(label, ...pickers)
  }

  /** The kind of data whose source each group shows, by group: kept as the pickers are made again (a language changed). */
  private readonly sourceKindShown = new Map<string, string>()

  /** Who answered, by the credit its licence asks for. */
  private static creditLink(source: DataSource<unknown>): HTMLAnchorElement {
    const credit = document.createElement("a")
    credit.className = "source-credit"
    credit.target = "_blank"
    credit.rel = "noopener noreferrer"
    credit.href = source.creditUrl
    credit.textContent = source.credit
    return credit
  }

  /** The credits of the sentences that report what the place and the night sky's sources answered, as another source is picked. */
  private refreshSourceCredits(): void {
    this.placeSourceRow.replaceChildren(document.createTextNode(`${this.messages.according} `),
      SightingEditorElement.creditLink(dataSourceById(PLACE_SOURCES, this.chosenSourceId.get("place"))))
    this.lightPollutionSourceRow.replaceChildren(document.createTextNode(`${this.messages.according} `),
      SightingEditorElement.creditLink(dataSourceById(LIGHT_POLLUTION_SOURCES, this.chosenSourceId.get("light-pollution"))))
  }


  /** Elevation and imagery are chosen separately but reach the renderer as one pair — see
   * SceneRenderer.setTerrainProviders, which drops the patch already built so the next frame
   * rebuilds it from whichever pair is now live. */
  private applyTerrainSources(): void {
    this.sceneElement.setTerrainProviders({
      elevation: dataSourceById(ELEVATION_SOURCES, this.chosenSourceId.get("elevation")).create(),
      imagery: dataSourceById(IMAGERY_SOURCES, this.chosenSourceId.get("imagery")).create()
    })
    // The rebuild itself only happens on the scene's next tick (setTerrainOrigin is called from
    // SceneElement.updateAstronomy), and a scene sitting paused at t=0 has no next tick — so
    // without this the new source took effect at some arbitrary later moment, or never. Same
    // "surface the edit as a timeupdate" idiom every other editor change here uses.
    this.ufoElement.refresh()
  }

  /** The picker of the mesh of the place, and under it what the service said of the key, when it refused it. */
  private placeMeshPicker(): DocumentFragment {
    const fragment = this.sourcePicker("place-mesh", PLACE_MESH_SOURCES, () => this.applyPlaceMeshSource())
    const status = this.placeMeshStatus = document.createElement("p")
    status.id = "place-mesh-status"
    status.hidden = true
    const hides = this.placeMeshHidesRow = document.createElement("fieldset")
    hides.id = "place-mesh-hides"
    hides.className = "place-mesh-hides"
    hides.hidden = true
    fragment.append(status, hides)
    return fragment
  }

  private placeMeshHidesRow?: HTMLElement

  /**
   * One box per survey the decor holds objects of, ticked when the recording hides it under the mesh chosen (see
   * Sighting.placeMeshHides): shown only with a mesh chosen and surveyed objects to hide.
   */
  private renderPlaceMeshHides(): void {
    const row = this.placeMeshHidesRow
    if (!row) return
    const meshId = dataSourceById(PLACE_MESH_SOURCES, this.chosenSourceId.get("place-mesh")).id
    const counts = new Map<string, number>()
    for (const object of this.ufoElement.sighting.decor ?? []) if (object.origin) counts.set(object.origin, (counts.get(object.origin) ?? 0) + 1)
    row.hidden = meshId === PlaceMeshSources.NONE_ID || counts.size === 0
    if (row.hidden) {
      row.replaceChildren()
      return
    }
    const legend = document.createElement("legend")
    legend.textContent = this.messages.placeMeshHides
    legend.title = this.messages.placeMeshHidesHint
    const hidden = PlaceMeshHides.of(this.ufoElement.sighting.placeMeshHides, meshId)
    const boxes = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([survey, count]) => {
      const label = document.createElement("label")
      const box = document.createElement("input")
      box.type = "checkbox"
      box.value = survey
      box.checked = hidden.has(survey)
      box.addEventListener("change", () => this.setPlaceMeshHidden(meshId, survey, box.checked))
      label.append(box, document.createTextNode(` ${survey} (${count})`))
      return label
    })
    row.replaceChildren(legend, ...boxes)
  }

  /** Hides (or no longer) the survey `survey` under the mesh `meshId`, in the recording (see Sighting.placeMeshHides). */
  private setPlaceMeshHidden(meshId: string, survey: string, hidden: boolean): void {
    const sighting = this.ufoElement.sighting
    const hides = { ...sighting.placeMeshHides }
    const surveys = new Set(hides[meshId] ?? [])
    if (hidden) surveys.add(survey)
    else surveys.delete(survey)
    hides[meshId] = [...surveys]
    sighting.placeMeshHides = PlaceMeshHides.written(hides)
    this.ufoElement.refresh()
  }

  private placeMeshStatus?: HTMLElement

  /** The mesh of the place chosen, opened on the key typed for it (see SceneElement.setPlaceMeshSource): nothing is asked without a key. */
  private applyPlaceMeshSource(): void {
    const source = dataSourceById(PLACE_MESH_SOURCES, this.chosenSourceId.get("place-mesh"))
    const say = (text: string | undefined, kind: "info" | "error"): void => {
      if (this.placeMeshStatus) MessageStyle.show(this.placeMeshStatus, text, kind)
    }
    say(undefined, "info")
    this.renderPlaceMeshHides()
    void this.sceneElement.setPlaceMeshSource(source, error => say(this.placeMeshRefusal(error), "error")).then(reason => {
      // Answered after the editor was taken out of the page: nothing to say it in.
      if (!this.isConnected) return
      if (reason) say(source.keyUrl && !SourceCredentials.of(source.id) ? this.messages.placeMeshNoKey : this.messages.placeMeshRefused.replace("{reason}", reason), "info")
      this.ufoElement.refresh()
    })
  }

  /** What a refusal of the mesh's service means for the one who typed the key: the code of the answer is all the tiles' reader passes on. */
  private placeMeshRefusal(error: Error): string {
    const code = /\b(400|401|403|429)\b/.exec(error.message)?.[1]
    if (code === "400") return this.messages.placeMeshKeyInvalid
    if (code === "401" || code === "403") return this.messages.placeMeshKeyDenied
    return this.messages.placeMeshRefused.replace("{reason}", error.message)
  }

  /** The air traffic around the observer is read again from the source now chosen — see
   * SceneElement.setAircraftSource, and AircraftProvider on why it is a seam. */
  private applyAircraftSource(keyChanged = false): void {
    this.sceneElement.setAircraftSource(dataSourceById(AIRCRAFT_SOURCES, this.chosenSourceId.get("aircraft")), keyChanged)
    this.showAircraftStatus()
    this.ufoElement.refresh()
  }

  /** A different model catalogue means different options in the decor picker AND a different
   * answer for every id a recording already names — so both the editor's own copy and the scene's
   * are replaced, and what is on screen is rebuilt from the new one (see
   * SceneRenderer.setDecorModelProvider). */
  private applyDecorModelSource(): void {
    this.decorModelProvider = new ModelCatalogues(dataSourceById(DECOR_MODEL_SOURCES, this.chosenSourceId.get("decor-model")).id)
    this.sceneElement.setDecorModelProvider(this.decorModelProvider)
    // What the previous source offered is not what this one does.
    this.decorModelEntries = undefined
    this.refreshDecorModelOptions(this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId))
    this.ufoElement.refresh()
  }

  /** The reader's OWN preferred language for place names — navigator's, not this editor's own
   * en/fr: a geocoder can name a place in far more languages than this UI is translated into, and
   * a Spanish reader wants "Londres" whichever of the two the labels are in. */
  private get placeSearchLanguage(): string | undefined {
    return navigator.languages?.[0]
  }

  /** Swaps the geocoder behind the place-name field — the element itself only ever names the
   * PlaceProvider interface (see defaultPlaceProvider's own doc comment), so an embedder with a
   * national gazetteer, or a test with canned answers, substitutes one here. */
  set placeSearchProvider(provider: PlaceProvider) {
    this.placeProvider = provider
  }

  /**
   * Looks up where the observer said they were (see SightingEvent.placeSaid), as Localiser would, when nothing has located them yet: what a
   * questionnaire's answer gave (see QuestionnaireFeed). A place located already is kept.
   */
  async locateSaidPlace(countries?: string[]): Promise<void> {
    if (this.latInput.value.trim() !== "" || this.lngInput.value.trim() !== "" || this.placeSaidInput.value.trim() === "") return
    await this.searchPlace(countries)
  }

  /** Looks the typed place name up and offers what came back. Runs only on Enter or the button,
   * never per keystroke — see NominatimPlaceProvider's own doc comment on why. The first (best)
   * candidate is applied straight away so the common unambiguous case needs no second gesture;
   * the picker stays there for the cases that need it. */
  private async searchPlace(countries?: string[]): Promise<void> {
    // The name, or, while nothing has named the place yet, the observer's own words for it.
    const query = this.placeNameInput.value.trim() || this.placeSaidInput.value.trim()
    // The place read from the file is asked of no geocoder.
    if (query === "" || this.sectionFromFile("place")) return
    this.placeQuery = query
    const token = ++this.placeSearchToken
    this.placeStatusText.textContent = this.messages.placeSearching
    let matches: PlaceMatch[]
    try {
      matches = await this.placeProvider.search(query, { language: this.placeSearchLanguage, ...(countries?.length ? { countries } : {}) })
    } catch {
      if (token !== this.placeSearchToken) return
      this.placeStatusText.textContent = this.messages.placeSearchFailed
      return
    }
    // A newer search already asked a newer question.
    if (token !== this.placeSearchToken) return
    this.placeMatches = matches
    this.refreshPlaceMatches()
    if (matches.length > 0) this.applyPlaceMatch(0)
  }

  /** Fills the candidate picker and says how many names matched. The credit for the data lives in
   * the Data sources group, where it doubles as the picker that chose this geocoder — see
   * refreshSourceRows. */
  private refreshPlaceMatches(): void {
    this.placeMatchSelect.replaceChildren(
      ...this.placeMatches.map(match => {
        const option = document.createElement("option")
        option.textContent = match.name
        // The list is narrow and a qualified name is long — the full one stays reachable on hover.
        option.title = match.name
        return option
      })
    )
    this.placeMatchRow.hidden = this.placeMatches.length === 0
    const found = this.placeMatches.length === 1 ? this.messages.placeMatchFound : this.messages.placeMatchesFound
    this.placeStatusText.textContent =
      this.placeMatches.length === 0 ? this.messages.placeNotFound : `${this.placeMatches.length} ${found} `
    // "2 places found according to [Nominatim]" — attached to the count, so it only appears once
    // there is an answer to attribute. Which geocoder answered is part of the answer.
    this.placeSourceRow.hidden = this.placeMatches.length === 0
  }

  /** Writes a candidate's coordinates into the Latitude/Longitude fields and its own qualified
   * name back into the name field — the coordinates came from THAT place, and leaving a vaguer
   * "Valensole" beside them would claim a precision the typed name never had. Goes through
   * updateObserver() like any manual edit, so it keyframes the pose and re-asks the weather record
   * exactly the same way. */
  private applyPlaceMatch(index: number): void {
    const match = this.placeMatches[index]
    if (!match) return
    this.placeMatchSelect.selectedIndex = index
    this.placeNameInput.value = match.name
    this.placeNameInput.title = match.name
    this.latInput.value = String(match.lat)
    this.lngInput.value = String(match.lng)
    // Recorded before updateObserver() runs, so the coordinate change this is about to make isn't
    // mistaken for the observer moving and answered with a reverse lookup of the name we just used.
    this.namedCoordinates = { lat: match.lat, lng: match.lng }
    this.namedStart = undefined
    this.updateObserver()
    this.sayPlaceFound(match)
  }

  /**
   * Says on the coordinates a search set what they are: worked out ("derived") from what was searched, by the geocoder named as their
   * source. A place that is an area (a town, a plateau) is known only to within its extent, which is kept as the range of its coordinates
   * (a reading may move it there, see ReadingCheck); and the observer, put at its centre for want of better, stands there by assumption,
   * not by anything said. A spot (an address, a farm) is where they were, derived as the place is.
   */
  private sayPlaceFound(match: PlaceMatch): void {
    const sighting = this.ufoElement.sighting
    const provenance = sighting.provenance
    const source = dataSourceById(PLACE_SOURCES, this.chosenSourceId.get("place")).name
    const bounds = match.bounds
    const extentM = bounds ? Math.max((bounds.north - bounds.south) * METRES_PER_DEGREE,
      (bounds.east - bounds.west) * METRES_PER_DEGREE * Math.cos(match.lat * Math.PI / 180)) : 0
    const area = bounds !== undefined && extentM >= SPOT_EXTENT_M
    const lang = this.placeSearchLanguage
    const km = QuantityElement.say(extentM / 1000, "km", extentM < 10000 ? 1 : 0, lang)
    const rationale = this.messages.placeLocated.replace("{name}", match.name).replace("{source}", source).replace("{query}", this.placeQuery)
      .replace("{extent}", area ? this.messages.placeExtent.replace("{km}", km) : "")
    const found: BasisEntry = { basis: "derived", rationale, source: { tool: source } }
    const place = sighting.event.place?.[0]
    if (place) {
      // The name, as the coordinates: what the search found for the words searched (see placeNameField).
      if (place.name !== undefined) provenance.set("place.name", { ...found, of: place.name })
      provenance.set("place.locations.0.lat", { ...found, of: place.lat, ...(area ? { range: [bounds.south, bounds.north] } : {}) })
      provenance.set("place.locations.0.lng", { ...found, of: place.lng, ...(area ? { range: [bounds.west, bounds.east] } : {}) })
    }
    const stood: BasisEntry = area
      ? { basis: "assumed", rationale: this.messages.observerAtPlaceCentre.replace("{name}", match.name).replace("{km}", km) }
      : found
    const keyframes = sighting.observerTrack.toJSON().keyframes
    for (const path of this.observerPositionPaths()) {
      const [, index, axis] = path.match(/^observerTrack\.keyframes\.(\d+)\.pose\.(lat|lng)$/) ?? []
      const of = index === undefined ? undefined : keyframes[Number(index)]?.pose?.[axis as "lat" | "lng"]
      provenance.set(path, { ...stood, ...(of !== undefined ? { of } : {}) })
    }
    this.syncObserverPosition()
    this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  /** The observer's words for the place, in the language being written, the others kept (see SaidTexts.write). */
  private updatePlaceSaid(): void {
    const event = this.ufoElement.sighting.event
    event.placeSaid = this.said.write(event.placeSaid, this.stringOrUndefined(this.placeSaidInput.value.trim()), this.writingLanguage)
    this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  /** A hand-typed name is stored as-is: a recording may well name a place no geocoder knows, and
   * the name is worth keeping either way. Retyping drops the previous search's candidates, which
   * answered a different question. */
  private updatePlaceName(): void {
    this.placeMatches = []
    this.placeMatchRow.hidden = true
    this.placeStatusText.textContent = ""
    this.placeSourceRow.hidden = true
    this.placeNameInput.title = this.placeNameInput.value
    // Typed by hand, so it now describes whatever the observer means by it, not the coordinates —
    // and must not be replaced by a reverse lookup of them.
    this.namedCoordinates = undefined
    this.updateObserver()
  }

  /**
   * Re-derives the displayed place name from coordinates the observer has moved by hand — the same
   * relation the search reads the other way, so the two halves of the Location group can never
   * drift apart. A name left describing somewhere the sighting is no longer at is worse than no
   * name: the recording would state, in writing, that it happened there.
   *
   * Only when a name resolved from a search is actually on display: a name the observer typed
   * themselves is theirs (a farm, a stretch of road, whatever no gazetteer lists), and an empty
   * field is not a question anyone asked. That restraint is also what keeps this inside Nominatim's
   * usage policy, together with the debounce and the same-spot threshold.
   */
  private schedulePlaceReverse(): void {
    if (!this.namedCoordinates || this.sectionFromFile("place")) return
    // Where the recording sets off from, not the fields: they show the observer at the playhead, and a
    // name is the whole sighting's, not the stretch of road (or of sky) under it at that instant.
    const start = this.plantingCentre()
    if (!start) return
    const { lat, lng } = start
    const isAt = (spot?: { lat: number, lng: number }) => !!spot && Math.abs(lat - spot.lat) < SAME_PLACE_DEG && Math.abs(lng - spot.lng) < SAME_PLACE_DEG
    clearTimeout(this.placeReverseTimer)
    if (isAt(this.namedCoordinates) || isAt(this.namedStart)) return
    this.placeReverseTimer = setTimeout(() => void this.reversePlace(lat, lng), PLACE_REVERSE_DEBOUNCE_MS)
  }

  /**
   * Asks which legal time zone the observer's own coordinates fall in, and picks it.
   *
   * A place decides a zone — nobody states "Europe/Paris" by hand when they have already said
   * Valensole — and until now the picker sat on "manual" while the offset had to be typed. What is
   * looked up is the zone's IDENTIFIER and nothing else: the offset for the observation's own date
   * is then worked out from that zone's own historical rules (see TimeZones.offsetHoursAt), which
   * is the only way a 1965 sighting comes out at +1 rather than at whatever France is doing this
   * week.
   *
   * Asked whatever the recording states, since knowing the place's zone is what says whether a stated one fits it (see
   * updateUtcOffsetValidity). Never overwrites a zone already chosen — the same rule the weather follows: what the author
   * has stated outranks what a service would infer. Debounced, and skipped for a move too small to change the answer.
   */
  /**
   * Whether the author has already said which clock the observation was on, so that a service must not answer for them: a zone they picked
   * (not one a lookup filled in), or a bare offset, which is how a recording states it without a zone (see SightingEvent.utcOffsetHours).
   * A recording stating 16:10 UTC at Gonesse must stay 16:10 UTC when the editor opens it, not become 16:10 in Paris, an hour of sky earlier.
   */
  private timeZoneIsStated(): boolean {
    const event = this.ufoElement.sighting.event
    if (event.timeZone) return event.timeZone !== this.autoFilledTimeZone
    return event.utcOffsetHours !== undefined
  }

  private scheduleTimeZoneLookup(fills = true): void {
    const lat = this.numberOrUndefined(this.latInput.value)
    const lng = this.numberOrUndefined(this.lngInput.value)
    if (lat === undefined || lng === undefined) return
    const previous = this.timeZoneLookedUpAt
    if (previous && Math.abs(lat - previous.lat) < SAME_PLACE_DEG && Math.abs(lng - previous.lng) < SAME_PLACE_DEG) return
    clearTimeout(this.timeZoneLookupTimer)
    this.timeZoneLookupTimer = setTimeout(() => void this.lookUpTimeZone(lat, lng, fills), PLACE_REVERSE_DEBOUNCE_MS)
  }

  /** `fills`: whether an answer may become the recording's zone; a recording just opened only learns what its place's is. */
  private async lookUpTimeZone(lat: number, lng: number, fills: boolean): Promise<void> {
    const asked = { lat, lng }
    this.timeZoneLookedUpAt = asked
    const zone = await this.timeZoneProvider.zoneAt(lat, lng)
    // Another place, or another recording, was asked about meanwhile: this answer is not about it.
    if (this.timeZoneLookedUpAt !== asked) return
    this.placeZone = zone ?? undefined
    // Checked after the await: the author may have picked one meanwhile, and a service's answer must never win over a stated one.
    if (!zone || !fills || this.timeZoneIsStated() || !this.timeZones.available().includes(zone)) {
      this.timeZoneSelect.value = this.zoneShown()
      this.updateUtcOffsetValidity()
      return
    }
    this.autoFilledTimeZone = zone
    this.timeZoneSelect.value = zone
    this.updateTimeZone()
    this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  private async reversePlace(lat: number, lng: number): Promise<void> {
    const token = ++this.placeSearchToken
    let match: PlaceMatch | undefined
    try {
      match = await this.placeProvider.reverse(lat, lng, { language: this.placeSearchLanguage })
    } catch {
      return // the name on screen stays as it was; nothing here is worth an error message
    }
    if (token !== this.placeSearchToken) return
    this.namedCoordinates = { lat, lng }
    this.namedStart = undefined
    this.placeNameInput.value = match?.name ?? ""
    this.placeNameInput.title = match?.name ?? ""
    // Candidates from an earlier search answered a different question, and the picker would
    // otherwise still be offering the place we have just moved away from.
    this.placeMatches = []
    this.placeMatchRow.hidden = true
    this.placeStatusText.textContent = match ? "" : this.messages.placeNotFound
    this.placeSourceRow.hidden = !match
    // The name is what this answers, and all it writes: not the pose at the playhead, which updateObserver would read off the fields again.
    const place = this.ufoElement.sighting.event.place?.[0] ?? { lat, lng }
    this.ufoElement.sighting.event.place = [{ lat: place.lat, lng: place.lng, name: this.stringOrUndefined(this.placeNameInput.value.trim()) }]
  }

  /**
   * Where the observation is, once the witness's pose has been written: where they set off from, unless the recording has it elsewhere. A place may be
   * that of what was seen and not of the witness (Masse sets off 90 m from the craft his observation is placed at): it stays, or turning the look
   * moved it onto the witness, dropped what it was worked out from, and made every reading of the account contradict it. It follows a witness taken
   * too far away for it to be about them, and a place searched, whose coordinates those are (see applyPlaceMatch).
   */
  private placeAfter(before: { lat?: number, lng?: number } | undefined, start: { lat: number, lng: number }): { lat: number, lng: number } {
    const place = this.ufoElement.sighting.event.place?.[0]
    if (!place || before?.lat === undefined || before.lng === undefined) return start
    const apart = (from: { lat: number, lng: number }) => Math.hypot(from.lat - place.lat, (from.lng - place.lng) * Math.cos(place.lat * Math.PI / 180)) * METRES_PER_DEGREE
    if (before.lat === start.lat && before.lng === start.lng) return { lat: place.lat, lng: place.lng }
    const searched = this.namedCoordinates?.lat === start.lat && this.namedCoordinates.lng === start.lng
    return searched || apart({ lat: before.lat, lng: before.lng }) <= ONE_SPOT_M || apart(start) > PLACE_REACH_M ? start : { lat: place.lat, lng: place.lng }
  }

  /** Writes the observer's lat/lng into the legacy `event.place` (kept in sync for any consumer
   * that only reads that field, e.g. an older `<rr0-scene>` build, always mirroring whichever edit
   * happened most recently regardless of when on the timeline it landed) — but records the real
   * pose as a `observerTrack` keyframe **at the current playhead position**, exactly like
   * applyAppearanceAtPlayhead()/onDragPointerMove() already do for the UFO's own shape. This is
   * what lets an observer move/re-orient over the course of a recording (position, pitch, heading
   * all independently keyframed over time) instead of only ever describing one fixed vantage
   * point — see ObserverTrack.getInterpolatedPoseAt, already consumed live during playback by
   * SceneElement.updateAstronomy on every timeupdate tick, so a second+ keyframe here starts
   * animating the scene immediately, no separate "enable" step needed.
   *
   * Heading/pitch/date-time are meant to be tweakable independently while authoring — gating the
   * whole pose behind "lat and lng both present" would silently discard a heading/pitch edit made
   * before a location was entered, which looked like those fields simply didn't work.
   * `resolveObserverPoseAt`'s consumers already know how to render a pose with lat/lng left
   * undefined — see its own fallback for astronomy without a location yet.
   *
   * Blanking every field removes just the keyframe at *this* instant (removeKeyframeAt), not the
   * observer's whole recorded path — mirrors "no edit recorded here", not "erase everything ever
   * entered". EVERY field counts there, the optics included: a observer who says nothing about
   * where they stood but does say the shutter was open ten seconds has stated something, and a
   * removal here would throw it away the moment it was typed. Bails out while playing, same
   * reasoning as setAppearance's identical guard: the playhead is a moving target during Play,
   * not a specific instant to keyframe. */
  private updateObserver(): void {
    this.refreshHeadingPoint()
    if (this.ufoElement.playbackState === "playing") return
    const lat = this.numberOrUndefined(this.latInput.value)
    const lng = this.numberOrUndefined(this.lngInput.value)
    const headingDeg = this.wrapDegrees(this.numberOrUndefined(this.headingInput.value), this.headingInput)
    // pitchDeg (unlike headingDeg) is never "unknown" — it's a required field on ObserverPose, so
    // an empty/invalid input just falls back to 0 (looking straight at the horizon) rather than
    // propagating NaN into the pose.
    const pitchDeg = this.numberOrUndefined(this.pitchInput.value) ?? 0
    const rollDeg = this.numberOrUndefined(this.rollInput.value) ?? 0
    // The FIELD states an altitude above sea level; ObserverPose.elevationM is a height above the
    // local ground (the terrain patch is built with the observer's own ground at y=0, see
    // TerrainMeshBuilder). Subtracting the ground's own height is the whole conversion — and while
    // that height isn't known the two coincide, which is exactly the behaviour this had before.
    // Never negative: a observer cannot be underneath the ground they are standing on.
    const altitudeM = this.numberOrUndefined(this.elevationInput.value) ?? this.groundElevationM ?? 0
    const event = this.ufoElement.sighting.event
    const observerTrack = this.ufoElement.sighting.observerTrack
    const t = this.ufoElement.currentTime
    const startBefore = observerTrack.getInterpolatedPoseAt(0)
    // Someone flying at an altitude above the sea (see ObserverPose.altitudeM) keeps it: the field is that altitude, and the height
    // over the ground their cabin was stated against stays as it was. Written as a height over the ground under the place, a turn of
    // the view in the editor dropped a pilot at 9,200 feet onto the mountains under him.
    const flying = observerTrack.getInterpolatedPoseAt(t)
    const statedAltitudeM = flying?.altitudeM !== undefined ? altitudeM : undefined
    const elevationM = statedAltitudeM !== undefined ? flying!.elevationM : Math.max(0, altitudeM - (this.groundElevationM ?? 0))


    // The instrument looked through at the playhead, as its picker says: absent, or the recording's own, is the recording's.
    const ownId = this.ufoElement.sighting.instrumentId
    const poseInstrument = this.poseInstrumentSelect.value === "" || this.poseInstrumentSelect.value === ownId ? undefined : this.poseInstrumentSelect.value
    const instrument = poseInstrument === undefined ? this.ufoElement.sighting.instrument : Instruments.byId(poseInstrument)
    // A focal length is only ever another way of writing the field, which is what the pose keeps
    // and what every projection here is anchored on (see Instruments.focalLengthMmFor). For an eye
    // the same input states the field in degrees directly, since an eye has no focal length.
    const stated = this.numberOrUndefined(this.focalLengthInput.value)
    const fovDeg =
      (instrument.frame && stated !== undefined
        ? Instruments.fieldOfViewDegAt(instrument, stated)
        : stated) ?? this.currentFovDeg()
    const fNumber = this.numberOrUndefined(this.fNumberInput.value)
    // "None" is only written down where it TAKES something off: after a filter, a pose that says
    // nothing would be held on under it. Anywhere else it is what every recording already says.
    const chosenFilter = this.filterSelect.value
    const filterBefore = Filters.byId(observerTrack.getLatestPoseAt(t - 1)?.filter)
    const filter = chosenFilter === Filters.NONE.id || chosenFilter === ""
      ? (filterBefore === Filters.NONE ? undefined : Filters.NONE.id)
      : chosenFilter
    // Not a pose field, and deliberately not keyframed: one observation was photographed one way
    // (see Sighting.exposureSeconds). Written straight onto the recording from here, since this is
    // the method every optics input reports to.
    // Only the recording's own instrument's: another one looked through for a while is seen with its own (see Sighting.exposureAt).
    if (poseInstrument === undefined) {
      const exposureSeconds = this.statedExposureSeconds(instrument)
      this.ufoElement.sighting.exposureSeconds =
        exposureSeconds === instrument.exposureSeconds ? undefined : exposureSeconds
    }
    // Empty is not missing here, it is INFINITY — where a camera pointed at the sky is focused.
    const focusDistanceM = this.numberOrUndefined(this.focusDistanceInput.value)
    // Same distinction retuneFieldOfView draws, for the same reason: these fields are PREFILLED
    // from the instrument (see syncOpticsFromInstrument), so a value equal to the device's own is
    // one nobody stated, and only a departure from it is a observer talking. The focus distance has
    // no device default at all, so any value there is theirs.
    const opticsStated =
      Math.abs(fovDeg - Instruments.fieldOfViewDeg(instrument)) > 0.01 ||
      fNumber !== instrument.fNumber ||
      focusDistanceM !== undefined ||
      filter !== undefined ||
      poseInstrument !== undefined
    const nothingSet =
      lat === undefined && lng === undefined && headingDeg === undefined && pitchDeg === 0 && rollDeg === 0 &&
      elevationM === 0 && !opticsStated
    if (nothingSet) {
      observerTrack.removeKeyframeAt(t)
    } else {
      observerTrack.addKeyframe(t, {
        lat,
        lng,
        elevationM,
        ...(statedAltitudeM !== undefined ? { altitudeM: statedAltitudeM } : {}),
        headingDeg,
        pitchDeg,
        // Written only when there IS one. Absent already means upright (see ObserverPose.rollDeg),
        // so storing a zero on every pose would add a field to every recording ever made to say
        // what saying nothing says — and would rewrite files that never mentioned it.
        rollDeg: rollDeg === 0 ? undefined : rollDeg,
        ...(this.observerSaid && lat !== undefined ? { saidPosition: this.observerSaid } : {}),
        fovDeg,
        fNumber,
        focusDistanceM,
        filter,
        ...(poseInstrument === undefined ? {} : { instrument: poseInstrument })
      })
    }
    // The witness turned, not what they saw: every shape keeps the direction it states, and its box goes where that now falls in the picture.
    // Left where they were, the boxes were the newer statement at the next save (see SightingShapes.toAim), which turned the phenomenon with the look.
    SightingShapes.toPosition(this.ufoElement.sighting)
    // The recording's place is where it sets off from, not where the playhead has the observer: an edit made
    // mid-flight wrote the aircraft's position of that instant as the place of the whole sighting, and the
    // lookup that names it then renamed it after a street it was flying over.
    const name = this.stringOrUndefined(this.placeNameInput.value.trim())
    const start = observerTrack.getInterpolatedPoseAt(0)
    event.place = lat !== undefined && lng !== undefined
      ? [{ ...this.placeAfter(startBefore, { lat: start?.lat ?? lat, lng: start?.lng ?? lng }), name }]
      : undefined
    // Where the author puts the observer is a question to the survey of the place: what stands round it (see SurroundingsPlanter).
    // The place the recording sets off from, as placeLoaded was told, and not the fields': they show the observer at the playhead,
    // kilometres down the road for one who drives, and a ground height answering after an undo there took that for another place.
    const standing = this.plantingCentre()
    this.surroundings.placeChanged(standing?.lat, standing?.lng)
    // Neither field affects the 2D shape canvas, so this refresh() is only for its side effect —
    // it's what makes this edit surface as a "timeupdate" (see the constructor's listener), the
    // signal a composed live preview (e.g. a <rr0-scene>) needs to resync.
    this.ufoElement.refresh()
    // Moving the observer moves which weather record describes them — see scheduleWeatherLookup.
    this.scheduleWeatherLookup()
    // ...and under a different sky — see lookUpLightPollution.
    this.scheduleLightPollutionLookup()
    // ...and moves them out of the place whose name is on display — see schedulePlaceReverse.
    this.schedulePlaceReverse()
    // ...and into a different country's clocks, which is what the observation's own hour is read
    // against — see scheduleTimeZoneLookup.
    this.scheduleTimeZoneLookup()
    // ...and onto ground of a different height, which is what Altitude is measured from.
    this.scheduleGroundElevation()
    // ...and can make a previously plausible time zone impossible: the offset is stated once, the
    // place can be re-stated at any time, and it is that pairing this checks.
    this.updateUtcOffsetValidity()
  }

  /**
   * What a start or end date edited to a new value does to the recording: it is written, then
   * Duration is re-derived — a start/end edit can newly make it computable (or newly make it
   * ambiguous, see sightingDurationBlockedReason). What the date field itself does with text that does
   * not read yet is its own (see EdtfDateField).
   */
  /**
   * Carries a birth date over to the age then, against the observation date.
   *
   * Only a firm birth moves the age when the OBSERVATION date is corrected (`observationMoved`): a
   * birth worked back from an age is approximate, and the age was the author's statement — it must
   * not drift because a date beside it was fixed. Typing the birth always updates the age.
   */
  private syncAgeFromBirth(observationMoved: boolean): void {
    const birth = this.birth
    const at = this.ufoElement.sighting.event.time
    if (!birth || !at) return
    if (observationMoved && !ObserverAge.isFirm(birth)) return
    const age = ObserverAge.at(birth, at)
    if (age === undefined) return
    this.observerAgeInput.value = String(age)
    this.updateObserverMetadata()
  }

  /** Carries a typed age over to the birth date: kept when it already gives that age (a stated
   * birth is worth more than the year its age implies), otherwise replaced by the approximate year. */
  private syncBirthFromAge(): void {
    const at = this.ufoElement.sighting.event.time
    const age = this.numberOrUndefined(this.observerAgeInput.value)
    if (!at || age === undefined) return
    const birth = this.birth
    if (birth && ObserverAge.at(birth, at) === age) return
    const derived = ObserverAge.birthFor(age, at)
    if (!derived) return
    this.birthDate.setPrecise(false)
    this.birth = derived
    this.birthDate.time = derived
    this.updateObserverMetadata()
  }

  private editDate(assign: () => void): void {
    const year = this.ufoElement.sighting.event.time?.year
    assign()
    if (year !== this.ufoElement.sighting.event.time?.year && this.sceneryAsked()) {
      const centre = this.plantingCentre()
      if (centre) this.surroundings.refreshWoodland(centre.lat, centre.lng)
    }
    this.dropDurationOutrankedByDates()
    // A zone's offset depends on the date it is asked about — see applyTimeZoneOffset.
    if (this.ufoElement.sighting.event.timeZone) this.applyTimeZoneOffset()
    this.ufoElement.refresh() // see updateObserver()'s comment — this is what surfaces the edit as a timeupdate
    this.refreshSceneryWarning()
    this.syncDurationField()
    this.scheduleWeatherLookup()
    // The year decides whether the atlas's sky is the observation's at all.
    this.scheduleLightPollutionLookup()
  }

  /**
   * Lets a start/end edit actually take effect on Duration, by clearing an explicit
   * `durationSeconds` the moment the two dates can state the length themselves.
   *
   * The two are alternatives for saying one thing (see SightingEvent.endTime), and
   * sightingDurationMs gives `durationSeconds` precedence — so without this, editing "Observation
   * end" on any recording that carries one did *nothing at all*, silently: the field kept showing
   * the old number, and the whole observation kept its old length. Every published case file
   * carries a durationSeconds, so that was every case file. Making the more recent edit win is
   * both what anyone typing into a date field expects and symmetric with the reverse (typing a
   * duration afterwards sets durationSeconds again, and takes precedence again).
   *
   * Only when the pair really does yield an exact length: dates too imprecise to subtract (see
   * sightingDurationBlockedReason) must not wipe a good explicit duration and leave the recording
   * with no length at all.
   */
  private dropDurationOutrankedByDates(): void {
    const event = this.ufoElement.sighting.event
    if (event.durationSeconds === undefined) return
    if (sightingDurationMs({ ...event, durationSeconds: undefined }) === undefined) return
    this.ufoElement.sighting.event.durationText = undefined
    this.ufoElement.durationSeconds = undefined
  }

  /** Writes the sighting's reported observation-start time (event.time) from the EDTF text field. */
  /** Writes the observation's own legal time zone (event.utcOffsetHours) — what turns the
   * observer's wall-clock time into a real instant, and so which sky the scene renders. Empty
   * means unknown, falling back to approximating it from the longitude (see
   * SightingEvent.utcOffsetHours). Refreshes right away since every celestial body in the 3D
   * scene moves with it. */
  /** Fills the zone picker: a manual entry first (type the number yourself, what a recording could
   * always do), then every IANA zone the platform knows. Built in script — there are some four
   * hundred of them, and they are the platform's list, not ours.
   *
   * Built once: a zone's name is the same in every language, so a new recording or a new language
   * only renames the manual entry and selects again. Rebuilding four hundred options each time was
   * a third of what opening an editor cost. */
  private refreshTimeZoneOptions(): void {
    let manual = this.timeZoneSelect.options[0]
    if (!manual) {
      manual = document.createElement("option")
      manual.value = ""
      // Filled while out of the page: each option inserted into a shadow tree has the whole tree
      // searched for slots (jsdom does so literally), so four hundred of them cost four hundred
      // walks where a single re-insertion costs one.
      const parent = this.timeZoneSelect.parentNode
      const next = this.timeZoneSelect.nextSibling
      this.timeZoneSelect.remove()
      this.timeZoneSelect.replaceChildren(
        manual,
        ...this.timeZones.available().map(zone => {
          const option = document.createElement("option")
          option.value = zone
          option.textContent = zone
          return option
        })
      )
      parent?.insertBefore(this.timeZoneSelect, next)
    }
    manual.textContent = this.messages.timeZoneManual
    this.timeZoneSelect.value = this.zoneShown()
  }

  /** The zone to show: the recording's own, or, for one that only states an offset, the zone that reads it — shown, not written. */
  private zoneShown(): string {
    const event = this.ufoElement.sighting.event
    if (event.timeZone) return event.timeZone
    return event.utcOffsetHours === undefined ? "" : this.zoneKnownToRead(event.utcOffsetHours) ?? ""
  }

  /**
   * What a time zone and an offset are, in this editor: ONE thing said two ways, kept in step both ways.
   *
   * - Picking a zone gives the offset: the zone's own rules at the observation's date.
   * - Typing an offset picks a zone: one whose clocks read that number then (see preferredZoneFor) — the zone the place
   *   was found in if it fits, else one that does.
   * - The only other state is "unknown": no zone, and so no number. A number that no zone reads on that day is not
   *   accepted, and says so, rather than standing with a zone nobody chose.
   */
  private updateTimeZone(): void {
    const event = this.ufoElement.sighting.event
    const zone = this.stringOrUndefined(this.timeZoneSelect.value)
    event.timeZone = zone
    // A zone picked decides the number from here on.
    this.offsetIsAuthors = false
    if (zone === undefined) {
      // Unknown: nothing decides a number, so there is none.
      event.utcOffsetHours = undefined
      this.syncUtcOffsetField()
      this.ufoElement.refresh()
      this.scheduleWeatherLookup()
      return
    }
    this.applyTimeZoneOffset()
  }

  /**
   * Re-derives `utcOffsetHours` from the chosen zone for the observation's OWN date — which is why
   * this runs again on every date edit, not just when the zone changes: the same zone gives a
   * different answer in January and July, and gave different answers in 1965 and today (see
   * TimeZones). A no-op while no zone is chosen.
   */
  private applyTimeZoneOffset(): void {
    const event = this.ufoElement.sighting.event
    if (this.offsetIsAuthors && event.utcOffsetHours !== undefined) {
      // The number is the author's: the zone moves to one that still reads it on this day.
      const zone = this.preferredZoneFor(event.utcOffsetHours)
      event.timeZone = zone
      this.timeZoneSelect.value = zone ?? ""
    } else {
      const derived = event.timeZone ? this.timeZones.offsetHoursAt(event.timeZone, this.timeZoneReference()) : undefined
      if (derived !== undefined) event.utcOffsetHours = derived
    }
    this.syncUtcOffsetField()
    this.ufoElement.refresh()
    this.scheduleWeatherLookup()
  }

  /** The day a zone's rules are asked about: the observation's own, or, with none stated, a winter day of this year. */
  private timeZoneReference(): SightingTime {
    const time = this.ufoElement.sighting.event.time
    return time?.year !== undefined ? time : { year: new Date().getFullYear(), month: 1, day: 1, hour: 12 }
  }

  /**
   * The zone to give a number typed by the author: one that says what they mean if there is one (see zoneKnownToRead), else the first
   * the platform lists. undefined when no zone reads it.
   */
  private preferredZoneFor(offset: number): string | undefined {
    return this.zoneKnownToRead(offset) ?? this.timeZones.zonesAt(offset, this.timeZoneReference())[0]
  }

  /**
   * A zone with a reason to be named for an offset: the one already chosen if it still reads that number, else the one the place is in,
   * else a fixed-offset zone (`Etc/GMT-1` is UTC+1). Not any zone that happens to read it: a list's first (America/Bahia_Banderas for
   * Socorro's UTC-7) would say something about the place that nobody said.
   */
  private zoneKnownToRead(offset: number): string | undefined {
    const candidates = this.timeZones.zonesAt(offset, this.timeZoneReference())
    const current = this.ufoElement.sighting.event.timeZone
    if (current && candidates.includes(current)) return current
    if (this.placeZone && candidates.includes(this.placeZone)) return this.placeZone
    // POSIX names the fixed zones the other way round: Etc/GMT-1 is one hour AHEAD of UTC.
    const fixed = Number.isInteger(offset) ? (offset === 0 ? "UTC" : `Etc/GMT${offset > 0 ? "-" : "+"}${Math.abs(offset)}`) : undefined
    return fixed && candidates.includes(fixed) ? fixed : undefined
  }

  /**
   * Typing an offset picks the zone that reads it. An empty field is "unknown". A number no zone reads on that day is
   * flagged and not written: there would be a number with no clock behind it.
   */
  private updateUtcOffset(): void {
    const event = this.ufoElement.sighting.event
    const typed = this.numberOrUndefined(this.utcOffsetInput.value)
    if (typed === undefined) {
      // Cleared: unknown again.
      event.utcOffsetHours = undefined
      event.timeZone = undefined
      this.autoFilledTimeZone = undefined
      this.timeZoneSelect.value = ""
    } else {
      const zone = this.preferredZoneFor(typed)
      if (zone === undefined) {
        this.utcOffsetInput.classList.add("invalid")
        this.utcOffsetInput.title = this.messages.utcOffsetNoZone
        return
      }
      event.utcOffsetHours = typed
      event.timeZone = zone
      this.offsetIsAuthors = true
      // Picked by the author's number: from here on it is theirs, and moving the place no longer touches it.
      this.autoFilledTimeZone = undefined
      this.timeZoneSelect.value = zone
    }
    this.updateUtcOffsetValidity()
    this.ufoElement.refresh()
    // The offset is what turns the observer's wall clock into a real instant, so it decides which
    // hour of record the sighting even falls in — an hour out is a different sky AND a different
    // weather row (see SightingEvent.utcOffsetHours).
    this.scheduleWeatherLookup()
  }

  /** Builds a People object from the 4 observer inputs and writes it (plus the sighting's own id) straight onto
   * the sighting — legal since Sighting.ts made these fields non-readonly for exactly this
   * purpose (see its own doc comment). firstNames is comma-separated free text, parsed exactly
   * like updateTags(). If every observer field ends up empty, `observer` is cleared to `undefined`
   * rather than storing an all-empty object — same "blank everything clears it" convention used
   * everywhere else in this file. */
  private updateObserverMetadata(): void {
    const sighting = this.ufoElement.sighting
    const firstNames = this.observerFirstNamesInput.value
      .split(",")
      .map(name => name.trim())
      .filter(name => name.length > 0)
    const observer: People = {
      id: this.stringOrUndefined(this.observerIdInput.value),
      // In the language being written, the others kept, as the occupation is (see SaidTexts.write).
      title: this.observerTitleInput.value.trim() === "" ? undefined : this.said.write(sighting.observer?.title, this.observerTitleInput.value.trim(), this.writingLanguage),
      lastName: this.stringOrUndefined(this.observerLastNameInput.value),
      firstNames: firstNames.length > 0 ? firstNames : undefined
    }
    const before = RecordingActors.observerId(sighting)
    sighting.observer = Object.values(observer).some(value => value !== undefined) ? observer : undefined
    // Their events go with them: they say whom they are about by this id.
    RecordingActors.renamed(sighting, before, RecordingActors.observerId(sighting))
    sighting.id = this.stringOrUndefined(this.sightingIdInput.value)
    this.updateAccount()
    this.ufoElement.refresh()
  }

  /**
   * Who saw it and how the account travelled — see Account.
   *
   * Written whole and dropped whole, the same as `observer` above: every field is independently
   * optional, and a account none of whose fields is set is not an empty account, it is a
   * recording that says nothing about its observers. Blank stays undefined rather than becoming 0,
   * because the methods reading this score "unknown" and "one" differently.
   */
  private updateAccount(): void {
    const sighting = this.ufoElement.sighting
    const followedUp = this.accountFollowedUpSelect.value
    const account: Account = {
      observerAgeYears: this.numberOrUndefined(this.observerAgeInput.value),
      observerBirth: this.birth,
      observerPerception: ObserverProviders.compact(this.perceptionSettings.values),
      observerOccupation: this.observerOccupationInput.value.trim() === ""
        ? undefined
        : this.said.write(sighting.account?.observerOccupation, this.observerOccupationInput.value, this.writingLanguage),
      source: (this.stringOrUndefined(this.accountSourceSelect.value) as Account["source"]),
      followedUp: followedUp === "" ? undefined : followedUp === "yes",
      ...this.evaluationFields.values(),
      // Kept by the witness's own sections (see WitnessErrorView), not by these fields.
      conditions: sighting.account?.conditions
    }
    sighting.account = Object.values(account).some(value => value !== undefined) ? account : undefined
  }

  /** The address of the recording's first source (see RecordingSource): what a post, an article or a
   * report page is found at. Its other fields (title, authors, publication) are kept as they are,
   * and a source left with nothing but an emptied address is dropped. */
  private updateSourceUrl(): void {
    const sighting = this.ufoElement.sighting
    const url = this.accountUrlInput.value.trim()
    const [first, ...others] = sighting.sources ?? []
    const { url: _previous, ...rest } = first ?? {}
    void _previous
    const updated = url === "" ? rest : { ...rest, url }
    const sources = Object.keys(updated).length > 0 ? [updated, ...others] : others
    sighting.sources = sources.length > 0 ? sources : undefined
  }

  private updateDescription(): void {
    this.ufoElement.sighting.event.description =
      this.said.write(this.ufoElement.sighting.event.description, this.descriptionInput.value, this.writingLanguage)
    this.ufoElement.refresh()
  }

  /** Comma-separated free text, same low-tech input as every other field here (no tag-chip
   * widget) — trims each entry and drops empties, e.g. "ufo, , night  " -> ["ufo", "night"].
   * An empty result clears the field to undefined rather than storing []. */
  private updateTags(): void {
    const tags = this.tagsInput.value
      .split(",")
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      // Typed in the author's language, stored in English — see TagNames. An author writing
      // "atterrissage" and one writing "landing" have to end up with the same tag, or their two
      // recordings stop matching each other.
      .map(tag => this.tagNames.stored(tag))
    this.ufoElement.sighting.event.tags = tags.length > 0 ? tags : undefined
    this.ufoElement.refresh()
  }

  /** Writes the sighting's reported weather condition at the current playhead as a keyframe — same
   * keyframed-track pattern as updateObserver() now that weather is itself a track (see
   * WeatherTrack.ts/Sighting.resolveWeatherAt), replacing the flat whole-sighting reassignment this
   * used to be. Unlike updateObserver(), there's no "nothing set, remove the keyframe instead"
   * case: every weather field always has a real default (0/none/false — none of these inputs has
   * an "empty" state the way a number input does), so every edit is a real keyframe. Bails out
   * while playing, same reasoning as updateObserver's identical guard. `sceneElement.setWeather()`
   * is no longer called explicitly here (unlike before) — refresh()'s own timeupdate now resolves
   * and applies weather at this instant the same way it already does for observer pose, see
   * SceneElement.updateAstronomy. */
  private applyWeatherAtPlayhead(): void {
    if (this.ufoElement.playbackState === "playing") return
    // Unlocks weather audio right here — this input event IS a real user gesture, exactly what
    // AudioContext.resume() requires (see SceneElement.resumeWeatherAudio/WeatherAudio.resume).
    this.sceneElement.resumeWeatherAudio()
    // Typing into these fields IS taking them back. They are only ever editable when no record
    // owns their values (see syncWeatherSourceState), so an edit here is the observer's own
    // account, and no later lookup may overwrite it — the same guarantee unticking the box gives,
    // reached the other way round. Without this, a observer who described the weather BEFORE
    // stating the date and place watched it vanish the moment they typed them: the box, which is
    // unavailable until there is something to ask, ticked itself and the record replaced their
    // account. They had no way to prevent it, since the only control that could was disabled.
    if (this.weatherFromRecords) {
      this.weatherFromRecords = false
      this.cancelWeatherLookup()
      this.ufoElement.sighting.weatherSource = undefined
      this.syncWeatherSourceState()
    } else if (this.ufoElement.sighting.weatherSource !== undefined) {
      // Read from the file with the record it came from: changed, it is no longer that record's.
      this.ufoElement.sighting.weatherSource = undefined
      this.syncWeatherSourceState()
    }
    const weather: Weather = {
      ...resolveWeatherAt(this.ufoElement.sighting, this.ufoElement.currentTime),
      cloudCover: Number(this.cloudCoverInput.value),
      highCloudCover: Number(this.highCloudCoverInput.value),
      // Hand-authored, the cover slider IS the lower deck: it is what a reader means by "cloud",
      // and the ice has its own control beside it.
      lowerCloudCover: Number(this.cloudCoverInput.value),
      cloudDarkness: Number(this.cloudDarknessInput.value),
      cloudBaseM: this.numberOrUndefined(this.cloudBaseInput.value),
      precipitationType: this.precipitationTypeSelect.value as PrecipitationType,
      precipitationIntensity: Number(this.precipitationIntensityInput.value),
      windDirectionDeg: this.wrapDegrees(this.numberOrUndefined(this.windDirectionInput.value), this.windDirectionInput) ?? 0,
      windSpeed: Number(this.windSpeedInput.value),
      storm: this.stormInput.checked
    }
    this.ufoElement.sighting.weatherTrack.addKeyframe(this.ufoElement.currentTime, weather)
    // Surfaces the edit as a timeupdate (see updateObserver()'s identical comment) — what makes
    // SceneElement.updateAstronomy() re-resolve and apply weather at this instant.
    this.ufoElement.refresh()
  }

  /**
   * Writes the crystal alignment, and nothing else, into the weather at the playhead.
   *
   * Deliberately not applyWeatherAtPlayhead. That one rebuilds the whole weather from the visible
   * inputs and, in doing so, takes the recording away from whatever record it was looked up from —
   * which is exactly right for a observer overruling a cloud cover, and exactly wrong here. Nobody
   * measured what the crystals were doing, so stating it contradicts no record and must not discard
   * one; and rebuilding from the inputs would also throw away the fields a record fills that have no
   * control of their own, the lower decks among them.
   */
  private applyIceAlignmentAtPlayhead(): void {
    if (this.ufoElement.playbackState === "playing") return
    this.sceneElement.resumeWeatherAudio()
    const weather: Weather = {
      ...resolveWeatherAt(this.ufoElement.sighting, this.ufoElement.currentTime),
      iceCrystalAlignment: Number(this.iceCrystalAlignmentInput.value),
      rareIceCrystals: Number(this.rareIceCrystalsInput.value)
    }
    this.ufoElement.sighting.weatherTrack.addKeyframe(this.ufoElement.currentTime, weather)
    this.ufoElement.refresh()
  }

  /** Fills the kind dropdown from SOUND_KINDS, so a new timbre is one entry in that list and
   * nothing else — no markup, no per-option element id (same rule the data-source pickers follow,
   * see sourcePicker). Labels are set from the current messages here and retranslated by
   * applyMessages. */
  // ---- Pictures of the place — see SceneReference and the Pictures group of the template.

  private referenceLabel(reference: SceneReference): string {
    return this.said.read(reference.title) || reference.src.replace(/^data:.*$/, "…") || reference.id
  }

  /** Rebuilds the pictures dropdown and resyncs the fields from whichever is selected — after
   * add/delete/load, mirroring refreshDecorList's role for the decor. */
  private refreshReferenceList(): void {
    const references = this.ufoElement.sighting.references
    this.referenceSelect.innerHTML = ""
    for (const reference of references) {
      const option = document.createElement("option")
      option.value = reference.id
      option.textContent = this.referenceLabel(reference)
      this.referenceSelect.appendChild(option)
    }
    if (this.currentReferenceId !== undefined) this.referenceSelect.value = this.currentReferenceId
    this.syncReferenceFields()
  }

  private selectReference(id: string): void {
    this.currentReferenceId = id
    this.referenceSelect.value = id
    this.disarmLandmark()
    this.currentLandmarkId = undefined
    this.referenceFit = undefined
    this.syncReferenceFields()
  }

  private syncReferenceFields(): void {
    const reference = this.ufoElement.sighting.references.find(candidate => candidate.id === this.currentReferenceId)
    const hasSelection = reference !== undefined
    ElementList.showPresence(this.shadow.getElementById("reference-row")!, this.shadow.getElementById("reference-item")!, hasSelection)
    this.deleteReferenceButton.disabled = !hasSelection
    this.referenceUsePoseButton.disabled = !hasSelection
    for (const field of [this.referenceSelect, ...this.referenceFields]) field.disabled = !hasSelection
    this.referenceSourceInput.disabled = !hasSelection
    this.refreshLandmarkList()
    this.syncCanvasMode()
    // A picture next to the recording is named relative to its file (mcminnville/mm1.jpg), read from there.
    const src = reference?.src
    this.referenceMetadata.source = src ? this.referenceAddress(src) : undefined
    if (!reference) {
      this.referenceStatus.textContent = ""
      this.referenceLandmarkStatus.textContent = ""
      return
    }
    this.referenceTitleInput.value = this.said.read(reference.title) ?? ""
    // A picture embedded in the recording is megabytes of base64: shown as what it is, not typed over.
    const embedded = reference.src.startsWith("data:")
    this.referenceSourceInput.url = embedded ? "" : reference.src
    this.referenceSourceInput.mode = embedded ? "file" : "url"
    this.referenceKindSelect.value = reference.kind
    this.referenceCreditInput.value = reference.credit ?? ""
    this.referenceCreditUrlInput.value = reference.creditUrl ?? ""
    this.referenceTInput.value = reference.t === undefined ? "" : String(reference.t / 1000)
    this.referenceDrawingInput.checked = reference.drawing === true
    // What was found in another picture, or at another address, says nothing of this one.
    if (this.ghostFinding && (this.ghostFinding.referenceId !== reference.id || this.ghostFinding.src !== reference.src)) {
      this.ghostFinding = undefined
      this.ghostsStatus.textContent = ""
      this.syncGhostsShown()
      this.ufoElement.refresh()
    }
    this.referenceOpacityInput.value = String(reference.opacity)
    this.syncVideoFields(reference)
    this.showRegistration(this.registrationShown(reference))
    this.syncReferenceStatus(reference)
  }

  /** The fields only a video has, shown for one, and what its start is called. */
  private syncVideoFields(reference: SceneReference): void {
    const video = reference.kind === "video"
    for (const field of this.shadow.querySelectorAll<HTMLElement>(".reference-video-field")) field.hidden = !video
    this.labelReferenceT.textContent = video ? this.messages.referenceVideoT : this.messages.referenceT
    this.referenceVideoFromInput.value = reference.video?.fromS === undefined ? "" : String(reference.video.fromS)
    this.referenceVideoToInput.value = reference.video?.toS === undefined ? "" : String(reference.video.toS)
    this.referenceVideoRateInput.value = reference.video?.rate === undefined ? "" : String(reference.video.rate)
    this.syncReferenceKeyButton(reference)
  }

  /** The button that takes back a video's lining up at this instant, there only when it was lined up at this instant. */
  private syncReferenceKeyButton(reference: SceneReference): void {
    this.referenceRemoveKeyButton.hidden = reference.kind !== "video" || ReferenceTimeline.keyIndexAt(reference, this.ufoElement.currentTime) < 0
  }

  /** Which way the fields say the picture points: for a video lined up at several instants, at the playhead, as far as it is worth reading. */
  private registrationShown(reference: SceneReference): ReferenceRegistration {
    if (!reference.registrationTrack?.length) return reference.registration
    const { headingDeg, pitchDeg, rollDeg, fovDeg } = ReferenceTimeline.registrationAt(reference, this.ufoElement.currentTime)
    const r = (value: number) => this.poseRounded(value, fovDeg)
    return { headingDeg: r(headingDeg), pitchDeg: r(pitchDeg), rollDeg: rollDeg === undefined ? undefined : r(rollDeg), fovDeg: r(fovDeg) }
  }

  private showRegistration({ headingDeg, pitchDeg, rollDeg, fovDeg }: ReferenceRegistration): void {
    this.referenceHeadingInput.value = String(headingDeg)
    this.referencePitchInput.value = String(pitchDeg)
    this.referenceRollInput.value = String(rollDeg ?? 0)
    this.referenceFovInput.value = String(fovDeg)
  }

  /** The playhead moved: a video lined up at several instants points elsewhere. Nothing for any other picture, at every frame. */
  private syncVideoRegistrationFields(): void {
    if (this.currentReferenceId === undefined) return
    const reference = this.ufoElement.sighting.references.find(candidate => candidate.id === this.currentReferenceId)
    if (reference?.kind !== "video") return
    this.syncReferenceKeyButton(reference)
    if (reference.registrationTrack?.length) this.showRegistration(this.registrationShown(reference))
    // A video's landmarks are its frame's: another instant lists its own, and one half named belongs to a frame no longer shown.
    // Nothing redrawn while the playhead stays within the same landmarks: this runs at every frame of a video playing.
    if (this.pendingLandmark && this.landmarkInstant() !== this.pendingLandmarkAt) this.disarmLandmark()
    const shown = this.currentLandmarks().map(landmark => landmark.id).join(" ")
    if (shown !== this.landmarksListed) {
      this.landmarksListed = shown
      this.refreshLandmarkList()
      this.syncRegisterStatus()
    }
  }

  /** Takes back how the selected video was lined up at the playhead. */
  private removeReferenceKey(): void {
    const reference = this.ufoElement.sighting.references.find(candidate => candidate.id === this.currentReferenceId)
    if (!reference) return
    const without = ReferenceTimeline.withoutKey(reference, this.ufoElement.currentTime)
    this.ufoElement.sighting.references = this.ufoElement.sighting.references.map(candidate => candidate === reference ? without : candidate)
    this.syncReferenceFields()
    this.ufoElement.refresh()
  }

  private syncReferenceStatus(reference: SceneReference): void {
    // A picture that is not there says so under its address, whatever group the canvas is in.
    const failure = this.sceneElement.referenceFailure(reference.src)
    MessageStyle.show(this.referenceFailure, failure ? this.pictureFailureText(failure) : undefined, "error")
    this.syncFindGhosts(reference)
    if (this.canvasMode() === "picture") {
      this.syncRegisterStatus()
      return
    }
    if (reference.src.startsWith("data:")) {
      const kb = Math.round((reference.src.length * 3) / 4 / 1024)
      this.referenceStatus.textContent = reference.src.length > REFERENCE_INLINE_WARNING_BYTES
        ? this.messages.referenceEmbedded.replace("{kb}", String(kb))
        : ""
      return
    }
    this.referenceStatus.textContent = ""
  }

  /**
   * Has the witness's map open on `backdrop` from now on, today's photograph when undefined: the recording says which of its own maps it is,
   * and keeps what the map shows of it. False when its service did not answer.
   */
  private async chooseMapBackdrop(backdrop: MapBackdrop | undefined): Promise<boolean> {
    const sighting = this.ufoElement.sighting
    // A map of a module is described too, but by its module: only the recording's own are named there.
    const shown = backdrop?.id.startsWith(`${StatedMaps.RECORDING}:`) ? backdrop.stated?.id : undefined
    if (sighting.maps && sighting.maps.shown !== shown) {
      this.armHistory()
      sighting.maps = { ...sighting.maps, shown }
      this.touch()
      this.ufoElement.refresh()
      this.scheduleHistoryRecord()
      this.scheduleFileSync()
    }
    const kept = await this.snapshotsPanel.chooseMapBackdrop(backdrop)
    this.mapsPanel.renderSource(kept)
    return kept
  }

  /** Why a picture could not be read, in the reader's language, with what to do about it. */
  private pictureFailureText(failure: PictureFailure): string {
    switch (failure.kind) {
      case "notShared": return this.messages.referenceNotShared
      case "status": return this.messages.referenceNotFound.replace("{status}", String(failure.status))
      case "notPicture": return this.messages.referenceNotPicture
      case "notVideo": return this.messages.referenceNotVideo
      default: return this.messages.referenceUnreachable
    }
  }

  /** Writes the fields back onto the selected picture — the whole array replaced, as the decor's
   * is, so that whoever holds the previous one sees a change. */
  private updateReference(): void {
    if (this.currentReferenceId === undefined) return
    const sighting = this.ufoElement.sighting
    const headingDeg = this.wrapDegrees(Number(this.referenceHeadingInput.value), this.referenceHeadingInput) ?? 0
    const seconds = this.referenceTInput.value.trim() === "" ? undefined : Number(this.referenceTInput.value)
    sighting.references = sighting.references.map(reference => {
      if (reference.id !== this.currentReferenceId) return reference
      const src = reference.src
      const registration = {
        headingDeg,
        pitchDeg: Number(this.referencePitchInput.value) || 0,
        rollDeg: Number(this.referenceRollInput.value) || undefined,
        fovDeg: Math.min(179, Math.max(SightingEditorElement.MIN_REFERENCE_FOV_DEG, Number(this.referenceFovInput.value) || DEFAULT_REFERENCE_FOV_DEG))
      }
      const old = this.registrationShown(reference)
      const registered = registration.headingDeg !== old.headingDeg || registration.pitchDeg !== old.pitchDeg ||
        registration.rollDeg !== old.rollDeg || registration.fovDeg !== old.fovDeg
      const kind = this.referenceKindSelect.value as ReferenceKind
      if (kind === "video") {
        // A film's camera moves, and the witness carrying it with it: lining it up says where it pointed at this instant, not from where.
        const lined = registered ? ReferenceTimeline.withKey(reference, this.ufoElement.currentTime, registration) : reference
        return {
          ...lined,
          kind,
          src,
          title: this.said.write(reference.title, this.referenceTitleInput.value, this.writingLanguage),
          credit: this.stringOrUndefined(this.referenceCreditInput.value),
          creditUrl: this.stringOrUndefined(this.referenceCreditUrlInput.value),
          t: seconds === undefined || Number.isNaN(seconds) ? undefined : Math.round(seconds * 1000),
          video: this.videoClipOfFields(),
          drawing: this.referenceDrawingInput.checked || undefined,
          opacity: Number(this.referenceOpacityInput.value),
          from: undefined
        }
      }
      return {
        ...reference,
        kind,
        video: undefined,
        registrationTrack: undefined,
        src,
        title: this.said.write(reference.title, this.referenceTitleInput.value, this.writingLanguage),
        credit: this.stringOrUndefined(this.referenceCreditInput.value),
        creditUrl: this.stringOrUndefined(this.referenceCreditUrlInput.value),
        t: seconds === undefined || Number.isNaN(seconds) ? undefined : Math.round(seconds * 1000),
        drawing: this.referenceDrawingInput.checked || undefined,
        opacity: Number(this.referenceOpacityInput.value),
        registration,
        // Lining a picture up is done from where the observer stands at the playhead, so that is the
        // point it now holds for — see SceneReference.from. A title or a credit changes nothing.
        from: registered ? this.observerPositionNow() ?? reference.from : reference.from
      }
    })
    const current = sighting.references.find(reference => reference.id === this.currentReferenceId)!
    this.referenceSelect.options[this.referenceSelect.selectedIndex]!.textContent = this.referenceLabel(current)
    this.syncVideoFieldsKeepingInput(current)
    this.syncReferenceStatus(current)
    this.ufoElement.refresh()
  }

  /** Which part of the file the fields say, undefined when they say nothing. */
  private videoClipOfFields(): ReferenceVideoClip | undefined {
    const clip = {
      fromS: this.numberOrUndefined(this.referenceVideoFromInput.value),
      toS: this.numberOrUndefined(this.referenceVideoToInput.value),
      rate: this.numberOrUndefined(this.referenceVideoRateInput.value)
    }
    return clip.fromS === undefined && clip.toS === undefined && clip.rate === undefined ? undefined : clip
  }

  /** A change of kind shows or hides a video's fields; what is being typed in them stays as typed. */
  private syncVideoFieldsKeepingInput(reference: SceneReference): void {
    const video = reference.kind === "video"
    for (const field of this.shadow.querySelectorAll<HTMLElement>(".reference-video-field")) field.hidden = !video
    this.labelReferenceT.textContent = video ? this.messages.referenceVideoT : this.messages.referenceT
    this.syncReferenceKeyButton(reference)
  }

  /** A picture from the observer's own spot most often looks where they looked: the pose at the
   * playhead, copied into the registration as a starting point for lining it up. */
  private useObserverPoseForReference(): void {
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    if (!pose) return
    const r = (value: number) => this.poseRounded(value, pose.fovDeg)
    this.referenceHeadingInput.value = String(r(pose.headingDeg ?? 0))
    this.referencePitchInput.value = String(r(pose.pitchDeg))
    this.referenceRollInput.value = String(r(ReferenceTimeline.rollOfPicture(pose.rollDeg) ?? 0))
    this.referenceFovInput.value = String(r(pose.fovDeg))
    this.updateReference()
  }

  /** Where the observer stands at the playhead, when the recording says. */
  private observerPositionNow(): { lat: number; lng: number } | undefined {
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    return pose?.lat !== undefined && pose.lng !== undefined ? { lat: pose.lat, lng: pose.lng } : undefined
  }

  private addReference(src: string, title?: string, overrides: Partial<SceneReference> = {}): void {
    const sighting = this.ufoElement.sighting
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    const id = `picture-${sighting.references.length + 1}`
    const reference: SceneReference = {
      id,
      kind: "photo",
      src,
      title: title ? this.said.write(undefined, title, this.writingLanguage) : undefined,
      opacity: DEFAULT_REFERENCE_OPACITY,
      // Where the observer looks at the playhead: the likeliest guess for a picture of what they saw.
      registration: { headingDeg: pose?.headingDeg ?? 0, pitchDeg: pose?.pitchDeg ?? 0, fovDeg: DEFAULT_REFERENCE_FOV_DEG },
      from: this.observerPositionNow(),
      ...overrides
    }
    sighting.references = [...sighting.references, reference]
    this.currentReferenceId = id
    this.refreshReferenceList()
    this.ufoElement.refresh()
  }

  /** An empty picture whose address the author then types — no native prompt, which a sandboxed
   * embed answers with nothing. */
  private addReferenceFromAddress(): void {
    this.addReference("")
    this.referenceSourceInput.mode = "url"
    this.referenceSourceInput.focus()
  }

  /** A picture from the author's own disk, embedded in the recording as a data: URL — see
   * SceneReference.src for the trade, and referenceEmbedded for what the author is told of it. */
  private addReferenceFromFile(): void {
    this.addReference("")
    this.referenceSourceInput.mode = "file"
    this.referenceSourceInput.openPicker()
  }

  /**
   * The selected picture taken from where its source now says: a file of the author's is embedded as a data: URL, an address is the
   * picture's address. A picture still untitled is named after its file.
   */
  private async setReferenceSource(pick: InputFilePick): Promise<void> {
    const id = this.currentReferenceId
    if (id === undefined) return
    let src: string
    if (pick.file) {
      const file = pick.file
      src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      })
    } else {
      src = pick.url
    }
    const sighting = this.ufoElement.sighting
    // What it is, when its file or address says: a panorama cannot be told from a photo, so a picture already said to be one stays one.
    const kindSaid = ReferenceTimeline.kindOfSource(pick.file ? { type: pick.file.type } : { url: pick.url })
    sighting.references = sighting.references.map(reference => reference.id !== id ? reference : {
      ...reference, src,
      kind: kindSaid === "video" || (kindSaid === "photo" && reference.kind === "video") ? kindSaid : reference.kind,
      from: kindSaid === "video" ? undefined : reference.from,
      title: reference.title ?? (pick.file ? this.said.write(undefined, pick.file.name.replace(/\.[^.]+$/, ""), this.writingLanguage) : undefined)
    })
    this.touch()
    this.refreshReferenceList()
    this.ufoElement.refresh()
  }

  // ---- Lining a picture up on the scene — see PictureRegistration and PictureLandmark.

  /**
   * A picture's aspect once it can be lined up: its bytes in (see SceneElement.referenceAspect), and what lines it up loaded, which the
   * first picture asks for. Undefined until both are, and the canvas painted again then.
   */
  private pictureAspect(id: string): number | undefined {
    if (!this.pictureRegistration) {
      void this.loadPictureRegistration()
      return undefined
    }
    return this.sceneElement.referenceAspect(id)
  }

  /** Asked for as soon as the Pictures group is opened on a picture, so that it is there by the first gesture. */
  private loadPictureRegistration(): Promise<void> {
    return this.pictureRegistrationLoading ??= import("../engine/reference/PictureRegistration.js").then(({ PictureRegistration }) => {
      this.pictureRegistration = PictureRegistration
      this.ufoElement.refresh()
    })
  }

  /** The selected picture, pointed as it is at the playhead: what lining it up starts from. */
  private currentReference(): SceneReference | undefined {
    const reference = this.ufoElement.sighting.references.find(candidate => candidate.id === this.currentReferenceId)
    if (!reference?.registrationTrack?.length) return reference
    return { ...reference, registration: ReferenceTimeline.registrationAt(reference, this.ufoElement.currentTime) }
  }

  /**
   * The selected picture's landmarks that line it up as it is shown: all of a still picture's; of a video's, those named at the instant the
   * playhead is at, since the camera turns between frames and a detail on one frame says nothing of where another points.
   */
  private currentLandmarks(): PictureLandmark[] {
    const reference = this.currentReference()
    return (reference?.landmarks ?? []).filter(landmark => this.landmarkIsNow(reference!, landmark))
  }

  /** Whether a landmark belongs to the picture as shown: always for a still one; for a video, named at this instant (a frame's span). */
  private landmarkIsNow(reference: SceneReference, landmark: PictureLandmark): boolean {
    if (reference.kind !== "video") return true
    return Math.abs((landmark.t ?? 0) - this.ufoElement.currentTime) < ReferenceTimeline.SAME_INSTANT_MS
  }

  /** The instant a landmark named now is kept at: a video's playhead, nothing for a still picture. */
  private landmarkInstant(): number | undefined {
    return this.currentReference()?.kind === "video" ? Math.round(this.ufoElement.currentTime) : undefined
  }

  /** Replaces the landmarks of the picture as shown (see currentLandmarks) — the same "new array, never mutated in place" rule as every
   * other list of the recording; a video's landmarks of other instants are kept as they are. */
  private writeLandmarks(landmarks: PictureLandmark[]): void {
    const sighting = this.ufoElement.sighting
    sighting.references = sighting.references.map(reference => {
      if (reference.id !== this.currentReferenceId) return reference
      const others = (reference.landmarks ?? []).filter(landmark => !this.landmarkIsNow(reference, landmark))
      const all = [...others, ...landmarks]
      return { ...reference, landmarks: all.length > 0 ? all : undefined }
    })
  }

  /**
   * What the pointer finds on the canvas in picture mode, in order: a landmark's own end, to move
   * it; the picture, to turn it; anywhere else, the scene, to turn the observer. Naming a landmark is not a click on the picture but an armed
   * gesture (see armLandmark), so that a click nobody meant creates nothing.
   */
  private beginReferenceDrag(startPointer: { x: number; y: number }): void {
    const reference = this.currentReference()
    if (!reference) return
    if (this.armingLandmark || this.pendingLandmark) {
      this.nameLandmarkAt(startPointer)
      return
    }
    const anchor = this.landmarkEndAt(startPointer)
    if (anchor) {
      this.selectLandmark(anchor.landmarkId)
      this.referenceDragState = { kind: "anchor", ...anchor }
      this.setCanvasCursor("landmark")
      this.startDragListening()
      return
    }
    // Outside the picture the scene is still the scene: grabbing sky or ground there turns the
    // observer, as it does in every other group. Only the picture itself, and its landmarks, are
    // this group's to move.
    const aspect = this.pictureAspect(reference.id)
    const onPicture = aspect !== undefined
      && this.pictureRegistration!.picturePointOf(this.directionAtCanvasPoint(startPointer), reference.registration, aspect) !== undefined
    if (!onPicture) {
      this.beginCameraDrag(startPointer)
      return
    }
    this.referenceDragState = {
      kind: "picture",
      startPointer,
      startHeadingDeg: reference.registration.headingDeg,
      startPitchDeg: reference.registration.pitchDeg,
      moved: false
    }
    this.setCanvasCursor("panning")
    this.startDragListening()
  }

  /** Within a handle's reach of a landmark's ring (on the picture) or dot (in the render). */
  private landmarkEndAt(point: { x: number; y: number }): { landmarkId: string; end: "picture" | "scene" } | undefined {
    const reference = this.currentReference()
    const aspect = reference ? this.pictureAspect(reference.id) : undefined
    if (!reference || aspect === undefined) return undefined
    const reach = 8
    for (const landmark of this.currentLandmarks()) {
      const ring = this.canvasPointOfDirection(this.pictureRegistration!.worldDirectionOf(landmark.picture, reference.registration, aspect))
      if (ring && Math.hypot(ring.x - point.x, ring.y - point.y) <= reach) return { landmarkId: landmark.id, end: "picture" }
      const dot = this.canvasPointOfDirection(this.pictureRegistration!.worldDirection(landmark.scene))
      if (dot && Math.hypot(dot.x - point.x, dot.y - point.y) <= reach) return { landmarkId: landmark.id, end: "scene" }
    }
    return undefined
  }

  /** Turns the picture with the pointer, or carries one end of a landmark under it. The picture
   * is turned from the fixed start of the drag (see onCameraDragPointerMove for why); a landmark's
   * end simply follows, and the picture is refitted to it when the pointer is released, not
   * while it moves — a picture refitted under a moving ring runs away from the pointer. */
  private onReferenceDragPointerMove(event: PointerEvent): void {
    const state = this.referenceDragState
    const point = this.canvasPointFromEvent(event)
    if (!state || !point) return
    if (state.kind === "anchor") {
      this.moveLandmarkEnd(state.landmarkId, state.end, point)
      return
    }
    const dx = point.x - state.startPointer.x
    const dy = point.y - state.startPointer.y
    if (!state.moved && Math.hypot(dx, dy) < 3) return
    state.moved = true
    const degPerPx = this.currentFovDeg() / this.ufoElement.canvasElement.height
    const fov = this.pictureFovDeg()
    this.referenceHeadingInput.value = String(this.poseRounded(state.startHeadingDeg + dx * degPerPx, fov))
    this.referencePitchInput.value = String(this.poseRounded(Math.max(-90, Math.min(90, state.startPitchDeg - dy * degPerPx)), fov))
    this.updateReference()
  }

  private moveLandmarkEnd(landmarkId: string, end: "picture" | "scene", point: { x: number; y: number }): void {
    const reference = this.currentReference()
    const aspect = reference ? this.pictureAspect(reference.id) : undefined
    if (!reference || aspect === undefined) return
    const direction = this.directionAtCanvasPoint(point)
    this.writeLandmarks(this.currentLandmarks().map(landmark => {
      if (landmark.id !== landmarkId) return landmark
      if (end === "scene") return { ...landmark, scene: this.pictureRegistration!.aimOf(direction) }
      const picture = this.pictureRegistration!.picturePointOf(direction, reference.registration, aspect)
      return picture ? { ...landmark, picture } : landmark
    }))
    this.ufoElement.refresh()
  }

  private endReferenceDrag(): void {
    const state = this.referenceDragState
    this.referenceDragState = undefined
    this.setCanvasCursor(this.canvasMode() === "picture" ? "pan" : this.hoverCursor)
    document.removeEventListener("pointermove", this.handleDragPointerMove)
    document.removeEventListener("pointerup", this.handleDragPointerUp)
    document.removeEventListener("pointercancel", this.handleDragPointerCancel)
    if (state?.kind === "anchor") this.fitReferenceToLandmarks()
  }

  private onReferenceWheel(event: WheelEvent): void {
    if (this.canvasMode() !== "picture") return
    event.preventDefault()
    const fov = Number(this.referenceFovInput.value) || DEFAULT_REFERENCE_FOV_DEG
    // A notch is a twentieth: fine enough to line a horizon up, quick enough to cross the range.
    const next = Math.min(179, Math.max(SightingEditorElement.MIN_REFERENCE_FOV_DEG, fov * Math.exp(Math.sign(event.deltaY) * 0.05)))
    this.referenceFovInput.value = String(this.poseRounded(next, next))
    this.updateReference()
  }

  /** The world direction a canvas point names — through the instrument's own projection. */
  private directionAtCanvasPoint(point: { x: number; y: number }) {
    const canvas = this.ufoElement.canvasElement
    return this.sceneElement.directionAt((point.x / canvas.width) * 2 - 1, -((point.y / canvas.height) * 2 - 1))
  }

  /** "Add a landmark": the next click names a detail on the picture, the one after names the
   * same detail in the render. Said on the canvas itself, where the eyes are. */
  private armLandmark(): void {
    if (!this.currentReference()) return
    this.armingLandmark = true
    this.pendingLandmark = undefined
    this.setCanvasCursor("landmark")
    this.syncRegisterStatus()
    this.ufoElement.refresh()
  }

  private disarmLandmark(): void {
    this.armingLandmark = false
    this.pendingLandmark = undefined
    this.addReferenceLandmarkButton.setAttribute("aria-pressed", "false")
    if (this.canvasMode() === "picture") {
      this.setCanvasCursor("pan")
      this.syncRegisterStatus()
    }
    this.ufoElement.refresh()
  }

  /**
   * One of the two armed clicks: the first must land on the picture and is kept until the second,
   * which lands anywhere in the render. Together they are a landmark — appended to the picture's
   * own, selected, and fitted at once (see fitReferenceToLandmarks): a landmark that does not fit
   * is seen as the picture failing to land on it, which is what a reader needs to notice it.
   */
  private nameLandmarkAt(point: { x: number; y: number }): void {
    const reference = this.currentReference()
    if (!reference) return
    const direction = this.directionAtCanvasPoint(point)
    if (!this.pendingLandmark) {
      const aspect = this.pictureAspect(reference.id)
      if (aspect === undefined) {
        this.referenceLandmarkStatus.textContent = this.messages.referenceNotLoaded
        return
      }
      const picturePoint = this.pictureRegistration!.picturePointOf(direction, reference.registration, aspect)
      if (!picturePoint) {
        this.referenceLandmarkStatus.textContent = this.messages.referenceLandmarkOffPicture
        return
      }
      this.pendingLandmark = picturePoint
      this.pendingLandmarkAt = this.landmarkInstant()
      this.syncRegisterStatus()
      this.ufoElement.refresh()
      return
    }
    const landmarks = this.currentLandmarks()
    // Unique among all the picture's, a video's other instants too.
    const id = this.nextLandmarkId(this.ufoElement.sighting.references.find(candidate => candidate.id === reference.id)?.landmarks ?? [])
    const t = this.landmarkInstant()
    this.writeLandmarks([...landmarks, { id, picture: this.pendingLandmark, scene: this.pictureRegistration!.aimOf(direction), ...(t !== undefined ? { t } : {}) }])
    this.armingLandmark = false
    this.pendingLandmark = undefined
    this.currentLandmarkId = id
    this.setCanvasCursor("pan")
    this.fitReferenceToLandmarks()
  }

  private nextLandmarkId(landmarks: PictureLandmark[]): string {
    let n = landmarks.length + 1
    while (landmarks.some(landmark => landmark.id === `landmark-${n}`)) n++
    return `landmark-${n}`
  }

  private fitReferenceToLandmarks(): void {
    const reference = this.currentReference()
    const aspect = reference ? this.pictureAspect(reference.id) : undefined
    if (!reference || aspect === undefined) return
    const landmarks = this.currentLandmarks()
    const fit = this.pictureRegistration!.solve(landmarks, aspect, reference.registration.fovDeg)
    if (fit) {
      this.referenceFit = { n: landmarks.length, residualDeg: fit.residualDeg }
      const r = (value: number) => this.poseRounded(value, fit.registration.fovDeg)
      this.referenceHeadingInput.value = String(r(fit.registration.headingDeg))
      this.referencePitchInput.value = String(r(fit.registration.pitchDeg))
      this.referenceRollInput.value = String(r(fit.registration.rollDeg ?? 0))
      this.referenceFovInput.value = String(r(fit.registration.fovDeg))
      this.updateReference()
    } else {
      this.referenceFit = undefined
    }
    this.refreshLandmarkList()
    this.syncRegisterStatus()
    this.ufoElement.refresh()
  }

  /** How far one landmark still is from fitting, degrees, under the picture's current registration. */
  private landmarkResidualDeg(landmark: PictureLandmark, reference: SceneReference, aspect: number): number {
    const onPicture = this.pictureRegistration!.worldDirectionOf(landmark.picture, reference.registration, aspect)
    return (onPicture.angleTo(this.pictureRegistration!.worldDirection(landmark.scene)) * 180) / Math.PI
  }

  /** "1 · Arbre masquant · 0,4°": the row a landmark has in the list, and the label it has on the
   * canvas is the same words without the residual. */
  private landmarkLabel(landmark: PictureLandmark, index: number): string {
    const name = this.said.read(landmark.label)
    return name ? `${index + 1} · ${name}` : String(index + 1)
  }

  private refreshLandmarkList(): void {
    const reference = this.currentReference()
    const landmarks = this.currentLandmarks()
    const aspect = reference ? this.pictureAspect(reference.id) : undefined
    this.referenceLandmarksSelect.innerHTML = ""
    for (const [index, landmark] of landmarks.entries()) {
      const option = document.createElement("option")
      option.value = landmark.id
      const residual = reference && aspect !== undefined ? ` · ${this.poseText(this.landmarkResidualDeg(landmark, reference, aspect), reference.registration.fovDeg)}°` : ""
      option.textContent = this.landmarkLabel(landmark, index) + residual
      this.referenceLandmarksSelect.appendChild(option)
    }
    if (this.currentLandmarkId !== undefined && !landmarks.some(landmark => landmark.id === this.currentLandmarkId)) this.currentLandmarkId = undefined
    if (this.currentLandmarkId !== undefined) this.referenceLandmarksSelect.value = this.currentLandmarkId
    const current = landmarks.find(landmark => landmark.id === this.currentLandmarkId)
    ElementList.showPresence(this.shadow.getElementById("reference-landmark-row")!, this.shadow.getElementById("reference-landmark-item")!, landmarks.length > 0)
    this.referenceLandmarksSelect.disabled = landmarks.length === 0
    this.deleteReferenceLandmarkButton.disabled = current === undefined
    this.referenceLandmarkLabelInput.disabled = current === undefined
    if (this.shadow.activeElement !== this.referenceLandmarkLabelInput) this.referenceLandmarkLabelInput.value = this.said.read(current?.label) ?? ""
  }

  /** The same selection in the list and on the canvas — see paintPictureOverlay. */
  private selectLandmark(id: string): void {
    this.currentLandmarkId = id
    this.refreshLandmarkList()
    this.ufoElement.refresh()
  }

  private updateLandmarkLabel(): void {
    const current = this.currentLandmarkId
    if (current === undefined) return
    this.writeLandmarks(this.currentLandmarks().map(landmark =>
      landmark.id === current ? { ...landmark, label: this.said.write(landmark.label, this.referenceLandmarkLabelInput.value, this.writingLanguage) } : landmark))
    const option = this.referenceLandmarksSelect.options[this.referenceLandmarksSelect.selectedIndex]
    const landmarks = this.currentLandmarks()
    const index = landmarks.findIndex(landmark => landmark.id === current)
    const reference = this.currentReference()
    const aspect = reference ? this.pictureAspect(reference.id) : undefined
    if (option && index >= 0) {
      const residual = reference && aspect !== undefined ? ` · ${this.poseText(this.landmarkResidualDeg(landmarks[index]!, reference, aspect), reference.registration.fovDeg)}°` : ""
      option.textContent = this.landmarkLabel(landmarks[index]!, index) + residual
    }
    this.ufoElement.refresh()
  }

  private deleteLandmark(): void {
    const current = this.currentLandmarkId
    if (current === undefined) return
    const remaining = this.currentLandmarks().filter(landmark => landmark.id !== current)
    this.writeLandmarks(remaining)
    this.currentLandmarkId = remaining[remaining.length - 1]?.id
    this.fitReferenceToLandmarks()
  }

  /** What the next click does, said under the fields and on the canvas (see paintPictureOverlay). */
  private landmarkHint(): string | undefined {
    const n = this.currentLandmarks().length + 1
    if (this.pendingLandmark) return this.messages.referenceLandmarkScene.replace("{n}", String(n))
    if (this.armingLandmark) return this.messages.referenceLandmarkPicture.replace("{n}", String(n))
    return undefined
  }

  private syncRegisterStatus(): void {
    const hint = this.landmarkHint()
    this.referenceStatus.textContent = this.messages.referenceRegisterHint
    this.referenceLandmarkStatus.textContent = hint
      ?? (this.referenceFit ? this.messages.referenceLandmarksFit.replace("{n}", String(this.referenceFit.n)).replace("{deg}", this.poseText(this.referenceFit.residualDeg, this.pictureFovDeg())) : "")
    // The "+" stays pressed while its two clicks are awaited.
    this.addReferenceLandmarkButton.setAttribute("aria-pressed", String(hint !== undefined))
  }

  /** A canvas pixel for a world direction, or undefined behind the observer. */
  private canvasPointOfDirection(direction: Vector3): { x: number; y: number } | undefined {
    const ndc = this.sceneElement.screenPointOf(direction)
    if (!ndc) return undefined
    const canvas = this.ufoElement.canvasElement
    return { x: ((ndc.ndcX + 1) / 2) * canvas.width, y: ((1 - ndc.ndcY) / 2) * canvas.height }
  }

  /**
   * What the canvas shows of the picture it is editing: its frame as the scene projects it, and
   * every landmark named on it — the ring where the landmark is on the picture, under the current
   * registration, and the dot where the author said it is in the render, numbered or named as in
   * the list, the selected one bolder — and, while a landmark is being named, what the next click
   * does. Painted by the playback layer at every frame (see UfoElement.overlayPainter), so it
   * turns with the observer.
   */
  private readonly paintPictureOverlay = (renderer: CanvasRenderer): void => {
    const reference = this.currentReference()
    if (!reference) return
    const aspect = this.pictureAspect(reference.id)
    if (aspect === undefined) return
    const { registration } = reference
    const corners = [{ u: 0, v: 0 }, { u: 1, v: 0 }, { u: 1, v: 1 }, { u: 0, v: 1 }]
      .map(corner => this.canvasPointOfDirection(this.pictureRegistration!.worldDirectionOf(corner, registration, aspect)))
    const landmarks = this.currentLandmarks().map((landmark, index) => ({
      picture: this.canvasPointOfDirection(this.pictureRegistration!.worldDirectionOf(landmark.picture, registration, aspect)),
      scene: this.canvasPointOfDirection(this.pictureRegistration!.worldDirection(landmark.scene)),
      label: this.landmarkLabel(landmark, index),
      selected: landmark.id === this.currentLandmarkId,
      residualDeg: this.landmarkResidualDeg(landmark, reference, aspect) as number | undefined
    }))
    if (this.pendingLandmark) {
      landmarks.push({
        picture: this.canvasPointOfDirection(this.pictureRegistration!.worldDirectionOf(this.pendingLandmark, registration, aspect)),
        scene: undefined,
        label: String(this.currentLandmarks().length + 1),
        selected: true,
        residualDeg: undefined
      })
    }
    renderer.paintPictureFrame(
      corners.every(corner => corner !== undefined) ? (corners as { x: number; y: number }[]) : undefined,
      landmarks.filter((landmark): landmark is typeof landmark & { picture: { x: number; y: number } } => landmark.picture !== undefined),
      this.landmarkHint()
    )
    this.paintGhostFinding(renderer, reference, aspect)
  }

  /**
   * The ghosts found in the picture (see findGhosts), drawn on it where it stands over the scene: the largest view there is, and the one
   * where a ghost's light can be seen to be a lamp of the scene, or the sun.
   */
  private paintGhostFinding(renderer: CanvasRenderer, reference: SceneReference, aspect: number): void {
    const finding = this.ghostFinding
    if (!finding || !this.ghostsShown || finding.referenceId !== reference.id || finding.src !== reference.src) return
    const { search } = finding
    const registration = reference.registration
    // A point of the picture as the analysis read it, on the canvas.
    const at = (point: { x: number, y: number }) =>
      this.canvasPointOfDirection(this.pictureRegistration!.worldDirectionOf({ u: point.x / search.width, v: point.y / search.height }, registration, aspect))
    const pairs: { ghost: { x: number; y: number }; ghostRadius: number; light: { x: number; y: number } }[] = []
    for (const pair of search.pairs) {
      const ghost = at(pair.ghost), light = at(pair.light), edge = at({ x: pair.ghost.x + pair.ghost.radius, y: pair.ghost.y })
      if (!ghost || !light) continue
      pairs.push({ ghost, light, ghostRadius: edge ? Math.hypot(edge.x - ghost.x, edge.y - ghost.y) : 0 })
    }
    const axis = search.centre ? at(search.centre) : undefined
    const pictureCentre = search.cropped ? at({ x: search.width / 2, y: search.height / 2 }) : undefined
    renderer.paintGhosts(pairs, axis, pictureCentre)
  }

  /**
   * Makes the picture's registration the observer's own pose at the playhead — as a MEASUREMENT,
   * which is what a heading read off a picture that fits the relief is, where the heading typed
   * in the Observer group is the observer's word. The recording says so: each angle written gets a
   * "derived" basis naming the picture and how well it fitted (see Provenance).
   */
  private adoptReferencePose(): void {
    const reference = this.currentReference()
    if (!reference) return
    const { headingDeg, pitchDeg, rollDeg } = reference.registration
    this.headingInput.value = String(this.rounded(headingDeg))
    this.pitchInput.value = String(this.rounded(pitchDeg))
    this.rollInput.value = String(this.rounded(ReferenceTimeline.rollOfPicture(rollDeg) ?? 0))
    this.updateObserver()
    const t = this.ufoElement.currentTime
    const index = this.ufoElement.sighting.observerTrack.toJSON().keyframes.findIndex(keyframe => keyframe.t === t)
    if (index < 0) return
    const rationale = this.messages.referenceAdoptRationale
      .replace("{title}", this.referenceLabel(reference))
      .replace("{n}", String(this.currentLandmarks().length))
      .replace("{deg}", this.poseText(this.referenceFit?.residualDeg ?? 0, this.pictureFovDeg()))
    const values: [string, number][] = [["headingDeg", headingDeg], ["pitchDeg", pitchDeg], ["rollDeg", rollDeg ?? 0]]
    for (const [field, value] of values) {
      this.ufoElement.sighting.provenance.set(`observerTrack.keyframes.${index}.pose.${field}`, { basis: "derived", rationale, of: this.rounded(value) })
    }
  }

  // ---- Street-level pictures taken near the spot — see PanoramaxPictures.

  /** Nowhere to look around without a place: the lookup waits for the Location group's own
   * latitude and longitude. */
  private syncStreetSearchAvailability(): void {
    const located = this.numberOrUndefined(this.latInput.value) !== undefined && this.numberOrUndefined(this.lngInput.value) !== undefined
    this.referenceAddMenu.setDisabled("street", located ? undefined : this.messages.referenceStreetNoPlace)
  }

  /** The kinds of picture the "+" offers, as the reader's language calls them, the street pictures kept greyed while there is no place. */
  private setReferenceAddKinds(address: string, file: string, street: string): void {
    const located = this.numberOrUndefined(this.latInput?.value ?? "") !== undefined && this.numberOrUndefined(this.lngInput?.value ?? "") !== undefined
    this.referenceAddMenu.setKinds([
      { value: "address", label: address }, { value: "file", label: file },
      { value: "street", label: street, ...(located ? {} : { disabledReason: this.messages?.referenceStreetNoPlace ?? "" }) }
    ])
  }

  /** The "+" of the pictures adds one from where its menu says: an address typed next, a file of the author's, or a
   * street-level picture near the spot, looked up first and then picked. */
  private addReferenceOfKind(kind: string): void {
    switch (kind) {
      case "file": this.addReferenceFromFile(); break
      case "street": void this.searchStreetPictures(); break
      default: this.addReferenceFromAddress()
    }
  }

  private async searchStreetPictures(): Promise<void> {
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, 0)
    const lat = pose?.lat ?? this.numberOrUndefined(this.latInput.value)
    const lng = pose?.lng ?? this.numberOrUndefined(this.lngInput.value)
    if (lat === undefined || lng === undefined) return
    const radiusM = 300
    this.referenceStatus.textContent = this.messages.referenceStreetSearching
    this.addReferenceButton.disabled = true
    try {
      this.streetPictures$ ??= new (await import("../engine/reference/PanoramaxPictures.js")).PanoramaxPictures()
      this.streetPictures = await this.streetPictures$.nearby(lat, lng, radiusM)
    } catch {
      this.streetPictures = []
      this.referenceStatus.textContent = this.messages.referenceStreetFailed
      this.addReferenceButton.disabled = false
      return
    }
    this.addReferenceButton.disabled = false
    this.referenceStreetSelect.innerHTML = ""
    for (const [index, picture] of this.streetPictures.entries()) {
      const option = document.createElement("option")
      option.value = String(index)
      option.textContent = this.streetPictureLabel(picture, this.messages.referenceStreetItem)
      this.referenceStreetSelect.appendChild(option)
    }
    const any = this.streetPictures.length > 0
    this.referenceStreetSelect.hidden = !any
    this.referenceStreetAddButton.hidden = !any
    this.referenceStatus.textContent = any ? "" : this.messages.referenceStreetNone.replace("{m}", QuantityElement.say(radiusM, "m"))
  }

  private streetPictureLabel(picture: StreetPicture, pattern: string): string {
    return pattern
      .replace("{distance}", QuantityElement.say(picture.distanceM, "m"))
      .replace("{bearing}", String(Math.round(picture.bearingDeg)))
      .replace("{date}", picture.takenAt.slice(0, 10))
      .replace("{panorama}", picture.panorama ? this.messages.referenceStreetPanorama : "")
  }

  /** A street-level picture comes registered: it says which way it looked. Its field, when it is
   * not a full turn, is the ordinary guess until somebody lines it up. */
  private addStreetPicture(): void {
    const picture = this.streetPictures[Number(this.referenceStreetSelect.value)]
    if (!picture) return
    this.addReference(picture.src, this.streetPictureLabel(picture, this.messages.referenceStreetTitle), {
      kind: picture.panorama ? "panorama" : "photo",
      credit: picture.credit,
      creditUrl: picture.creditUrl,
      registration: { headingDeg: picture.azimuthDeg ?? 0, pitchDeg: 0, fovDeg: DEFAULT_REFERENCE_FOV_DEG }
    })
  }

  // ---- What an investigator drew over the place — see InvestigatorTrace and the Pictures group.

  private traceLabel(trace: InvestigatorTrace): string {
    const kind = trace.kind === "point" ? this.messages.traceKindPoint : trace.kind === "line" ? this.messages.traceKindLine : this.messages.traceKindPolygon
    const name = this.said.read(trace.title)
    return name ? `${name} (${kind})` : `${trace.id} (${kind})`
  }

  private refreshTraceList(): void {
    const traces = this.ufoElement.sighting.traces
    this.traceSelect.innerHTML = ""
    for (const trace of traces) {
      const option = document.createElement("option")
      option.value = trace.id
      option.textContent = this.traceLabel(trace)
      this.traceSelect.appendChild(option)
    }
    if (!traces.some(trace => trace.id === this.currentTraceId)) this.currentTraceId = traces[0]?.id
    if (this.currentTraceId !== undefined) this.traceSelect.value = this.currentTraceId
    this.syncTraceFields()
  }

  private selectTrace(id: string): void {
    this.currentTraceId = id
    this.syncTraceFields()
  }

  private syncTraceFields(): void {
    const trace = this.ufoElement.sighting.traces.find(candidate => candidate.id === this.currentTraceId)
    const hasSelection = trace !== undefined
    ElementList.showPresence(this.shadow.getElementById("trace-row")!, this.shadow.getElementById("trace-item")!, hasSelection)
    for (const field of [this.traceSelect, this.deleteTraceButton, this.traceTitleInput, this.traceSourceInput]) field.disabled = !hasSelection
    this.traceTitleInput.value = this.said.read(trace?.title) ?? ""
    this.traceSourceInput.value = this.said.read(trace?.source) ?? ""
  }

  private writeTraceFields(): void {
    const sighting = this.ufoElement.sighting
    if (this.currentTraceId === undefined) return
    sighting.traces = sighting.traces.map(trace => trace.id !== this.currentTraceId ? trace : {
      ...trace,
      title: this.said.write(trace.title, this.traceTitleInput.value, this.writingLanguage),
      source: this.said.write(trace.source, this.traceSourceInput.value, this.writingLanguage)
    })
    // Not refreshTraceList: rebuilding the options on every keystroke would move the caret's own
    // row under the author's hand. The label catches up on the next refresh.
    const option = Array.from(this.traceSelect.options).find(candidate => candidate.value === this.currentTraceId)
    const trace = sighting.traces.find(candidate => candidate.id === this.currentTraceId)
    if (option && trace) option.textContent = this.traceLabel(trace)
    this.ufoElement.refresh()
  }

  /**
   * Reads a Google Earth file the author chose and adds what it draws — see KmlImport. Each trace is
   * credited to the file it came from until the author says better, because a line without an
   * author is an illustration; the reader module is loaded here, not with the editor, as most
   * recordings never import one.
   */
  private async addTraces(pick: InputFilePick): Promise<void> {
    const name = pick.file?.name ?? decodeURIComponent(pick.url!.split("/").pop() ?? pick.url!)
    let result: TraceImportResult
    try {
      const { TraceImport } = await import("../engine/interop/TraceImport.js")
      result = await TraceImport.fromBytes(await InputFileElement.bytesOf(pick))
    } catch {
      this.traceStatus.textContent = this.messages.traceFailed
      return
    }
    if (result.traces.length === 0) {
      this.traceStatus.textContent = this.messages.traceNone
      return
    }
    const sighting = this.ufoElement.sighting
    const taken = new Set(sighting.traces.map(trace => trace.id))
    let next = 1
    const source = this.said.write(undefined, result.documentName ?? name, this.writingLanguage)
    const added = result.traces.map(trace => {
      while (taken.has(`trace-${next}`)) next++
      const id = `trace-${next}`
      taken.add(id)
      return {
        ...trace,
        id,
        title: trace.title === undefined ? undefined : this.said.write(undefined, trace.title as string, this.writingLanguage),
        source
      } satisfies InvestigatorTrace
    })
    sighting.traces = [...sighting.traces, ...added]
    this.currentTraceId = added[0].id
    this.refreshTraceList()
    const left = result.skipped.length > 0 ? ` ${this.messages.traceSkipped.replace("{what}", result.skipped.join(", "))}` : ""
    this.traceStatus.textContent = this.messages.traceImported.replace("{n}", String(added.length)).replace("{name}", name) + left
    this.ufoElement.refresh()
  }

  /**
   * Writes out what the recording holds geographically, as a Google Earth file or as GeoJSON — see
   * GeographicFigures, and the two writers over it.
   *
   * Beside Save rather than in the traces list: what goes out is the whole of what can be laid over
   * a map (where the observer stood, the directions stated, what a reading places, the traces
   * brought in), not any one of those. Its words are the author's writing language: the file is
   * read by whoever they send it to.
   */
  private async exportFigures(format: "kml" | "geojson"): Promise<void> {
    const base = this.fileBase()
    const { GEO_EXPORT_TEXTS } = await import("../engine/interop/messages/GeoExportTexts.js")
    const texts = await GEO_EXPORT_TEXTS.load(this.writingLanguage)
    if (format === "kml") {
      const { KmlExport } = await import("../engine/interop/KmlExport.js")
      const kml = KmlExport.of(this.ufoElement.sighting, base, texts, this.said)
      this.download(new Blob([kml], { type: "application/vnd.google-earth.kml+xml" }), `${base}.kml`)
      return
    }
    const { GeoJsonExport } = await import("../engine/interop/GeoJsonExport.js")
    const json = GeoJsonExport.of(this.ufoElement.sighting, base, texts, this.said)
    this.download(new Blob([json], { type: "application/geo+json" }), `${base}.geojson`)
  }

  private deleteTrace(): void {
    if (this.currentTraceId === undefined) return
    const sighting = this.ufoElement.sighting
    sighting.traces = sighting.traces.filter(trace => trace.id !== this.currentTraceId)
    this.currentTraceId = sighting.traces[0]?.id
    this.refreshTraceList()
    this.ufoElement.refresh()
  }

  private deleteReference(): void {
    if (this.currentReferenceId === undefined) return
    const sighting = this.ufoElement.sighting
    sighting.references = sighting.references.filter(reference => reference.id !== this.currentReferenceId)
    this.currentReferenceId = sighting.references[0]?.id
    this.refreshReferenceList()
    this.ufoElement.refresh()
  }

  private buildSoundKindOptions(): void {
    for (const kind of SOUND_KINDS) {
      const option = document.createElement("option")
      option.value = kind
      option.textContent = this.soundKindLabel(kind, this.messages)
      this.soundKindOptions.set(kind, option)
      this.soundKindSelect.appendChild(option)
    }
  }

  private soundKindLabel(kind: SoundKind, messages: SightingEditorMessages): string {
    switch (kind) {
      case "hum":
        return messages.soundHum
      case "whistle":
        return messages.soundWhistle
      case "rumble":
        return messages.soundRumble
      case "crackle":
        return messages.soundCrackle
      default:
        return messages.soundNone
    }
  }

  /**
   * Writes what the sighting sounded like at the current playhead as a keyframe — the same
   * keyframed-track pattern as applyWeatherAtPlayhead/updateObserver, on the same clock as the
   * shapes, which is what lets a craft be recorded silent on the ground and heard only from the
   * instant it lifted off: keyframe "none" at the start, a hum at that instant.
   *
   * Like weather and unlike updateObserver, there's no "nothing set, remove the keyframe" case —
   * every field here always holds a real value, and "none" is itself a statement (see Sound.ts).
   * Bails out while playing, same reasoning as every other edit path.
   */
  private applySoundAtPlayhead(): void {
    if (this.ufoElement.playbackState === "playing") return
    const sound = this.readSound()
    this.ufoElement.sighting.soundTrack.addKeyframe(this.ufoElement.currentTime, sound)
    this.updateSoundPitchReadout(sound.pitchHz)
    this.updateSoundFieldsDisabledState(sound)
    this.ufoElement.refresh()
    // AFTER refresh(), never before: refresh() paints a frame, and painting while paused is
    // exactly what silences any sound (see UfoElement.onFrame) — previewing first would be
    // switched off by the very repaint this edit triggers.
    this.previewSound(sound)
  }

  /** Lets the observer hear what they are describing while they tune it — an input event on a
   * sound field IS the user gesture an AudioContext needs. Bounded by its own timer so a hum
   * doesn't outlive the edit that started it (see SOUND_PREVIEW_MS). */
  private previewSound(sound: SightingSound): void {
    clearTimeout(this.soundPreviewTimer)
    this.ufoElement.previewSound(sound)
    this.soundPreviewTimer = setTimeout(() => this.ufoElement.stopSoundPreview(), SOUND_PREVIEW_MS)
  }

  private readSound(): SightingSound {
    return {
      kind: this.soundKindSelect.value as SoundKind,
      volume: Number(this.soundVolumeInput.value),
      pitchHz: Number(this.soundPitchInput.value),
      // A blank field is no recording at all, not an empty URL to try to fetch.
      src: this.soundSrcInput.value.trim() || undefined
    }
  }

  /** Keeps the sound fields honest as the playhead moves or a different keyframe region is
   * scrubbed to — same role, same playing-state bailout and same skip-the-focused-field rule as
   * syncWeatherFromTimeline (see syncObserverFromTimeline's doc comment for what that rule is
   * there to prevent). */
  private syncSoundFromTimeline(): void {
    if (this.ufoElement.playbackState === "playing") return
    const sound = resolveSoundAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    const active = this.shadow.activeElement
    if (active !== this.soundKindSelect) this.soundKindSelect.value = sound.kind
    if (active !== this.soundVolumeInput) this.soundVolumeInput.value = String(sound.volume)
    if (active !== this.soundPitchInput) this.soundPitchInput.value = String(sound.pitchHz)
    if (active !== this.soundSrcInput) this.soundSrcInput.value = sound.src ?? ""
    this.updateSoundPitchReadout(sound.pitchHz)
    this.updateSoundFieldsDisabledState(sound)
  }

  /** The pitch slider says nothing on its own — this is what makes it readable as the frequency
   * it actually sets, the same role apparent-size plays for the size/distance pair. */
  private updateSoundPitchReadout(pitchHz: number): void {
    this.soundPitchValue.textContent = `${Math.round(pitchHz)} Hz`
  }

  /** Greys out what this sound genuinely has no use for: everything but the kind when nothing was
   * heard, and the pitch when a real recording carries its own (see SightingSound.src). Plain
   * `disabled`, with the UA's own "unavailable" styling — unlike the weather fields, which are
   * locked because they were looked up and deliberately keep looking editable-but-read-only. */
  private updateSoundFieldsDisabledState(sound: SightingSound): void {
    const silent = sound.kind === "none" && !sound.src
    this.soundVolumeInput.disabled = silent
    this.soundSrcInput.disabled = silent
    this.soundPitchInput.disabled = silent || sound.src !== undefined
  }

  /** Swaps the record consulted for inferred weather — the element itself only ever names the
   * WeatherProvider interface (see defaultWeatherProvider's own doc comment), so an embedder with
   * a national archive, or a test with a canned response, substitutes one here. */
  set weatherProvider(provider: WeatherProvider) {
    this.weatherInference = new WeatherInference(provider)
    this.scheduleWeatherLookup()
  }

  /** Checked hands the Circumstances fields to the meteorological record; unchecked hands them
   * back to the observer. Unchecking keeps the values exactly as they are — a real record is the
   * best starting point a correction can have — but drops the claim that they were measured, and
   * with it any right of a later lookup to overwrite them (see Sighting.weatherSource). */
  /** A record picked as where the weather comes from is asked (the box ticked); the file picked keeps what the file says (the box unticked). */
  private onWeatherProviderChosen(): void {
    const fromFile = this.weatherProviderSelect.value === SightingEditorElement.FILE_SOURCE
    if (!fromFile) {
      const source = dataSourceById(WEATHER_SOURCES, this.weatherProviderSelect.value)
      if (source.id !== this.chosenSourceId.get("weather")) {
        this.chosenSourceId.set("weather", source.id)
        this.weatherInference = new WeatherInference(source.create())
        // Another record says another weather: what the last one said is not left standing under this one's name.
        this.scheduleWeatherLookup(true)
        this.syncWeatherProvider()
      }
    }
    this.setWeatherFromFile(fromFile)
    if (this.weatherInferredInput.checked === !fromFile) return
    this.weatherInferredInput.checked = !fromFile
    // Read from the file, the weather stays what the file says, the record it came from named with it: it is only no longer asked again.
    this.keepWeatherSource = fromFile
    try {
      this.weatherInferredInput.dispatchEvent(new Event("change"))
    } finally {
      this.keepWeatherSource = false
    }
  }

  /** Set while the weather is put in the file's hands by its picker, which keeps the record it came from named (see onWeatherInferredToggled). */
  private keepWeatherSource = false

  /** Says in the recording whether its weather is read from its file (`frozen.weather`) or asked of a record again as the date or the place change. */
  private setWeatherFromFile(fromFile: boolean): void {
    const sighting = this.ufoElement.sighting
    if (RecordingSections.fromFile(sighting.snapshots, "weather") === fromFile) return
    const snapshots: Snapshots = { ...(sighting.snapshots ?? {}) }
    if (fromFile) snapshots.weather = { ...(snapshots.weather ?? {}), live: undefined }
    else delete snapshots.weather
    if (snapshots.weather && snapshots.weather.live === undefined) delete snapshots.weather.live
    sighting.snapshots = SnapshotGroups.isEmpty(snapshots) ? undefined : snapshots
    this.touch()
    this.scheduleFileSync()
    this.refreshFileItems()
  }

  /**
   * Keeps asking the record the recording's weather came from, whether it was there when the recording was opened or came with its module
   * after: the default one would answer the next change of date with another record's weather, and be credited for this one's until then.
   * A record that went with its module is no longer asked: the default one is, the next time something asks.
   */
  private followWeatherRecord(): void {
    const stated = WEATHER_SOURCES.find(source => source.id === this.ufoElement.sighting.weatherSource?.id)
    const chosen = this.chosenSourceId.get("weather")
    if (stated && stated.id !== dataSourceById(WEATHER_SOURCES, chosen).id) {
      if (this.weatherLookupPending) return
      this.chosenSourceId.set("weather", stated.id)
      this.weatherInference = new WeatherInference(stated.create())
    } else if (!stated && chosen !== undefined && !WEATHER_SOURCES.some(source => source.id === chosen)) {
      this.chosenSourceId.delete("weather")
      this.weatherInference = new WeatherInference(dataSourceById(WEATHER_SOURCES, undefined).create())
    }
  }

  /** The weather's picker, as the box under it says: its records, then the file. */
  private fillWeatherProvider(): void {
    this.weatherProviderSelect.replaceChildren(
      ...WEATHER_SOURCES.map(source => {
        const option = new Option(source.name, source.id)
        option.title = source.credit
        return option
      }),
      new Option(this.messages.sourceFile, SightingEditorElement.FILE_SOURCE))
    this.syncWeatherProvider()
  }

  private syncWeatherProvider(): void {
    const fromFile = !this.weatherInferredInput.checked
    // What answered and no longer can be asked (a module this page does not have, a station the report names) is named as itself: the
    // default record would be credited with a weather it never gave. The link beside it is that weather's own request.
    const stated = this.ufoElement.sighting.weatherSource
    const unlisted = !fromFile && stated !== undefined && !isRecordSource(stated) ? stated : undefined
    this.weatherProviderSelect.querySelector("option[data-stated]")?.remove()
    if (unlisted) {
      const option = new Option(unlisted.name ?? unlisted.id, unlisted.id)
      option.dataset.stated = ""
      this.weatherProviderSelect.add(option, this.weatherProviderSelect.options.length - 1)
    }
    this.weatherProviderSelect.value = fromFile ? SightingEditorElement.FILE_SOURCE : unlisted ? unlisted.id : dataSourceById(WEATHER_SOURCES, this.chosenSourceId.get("weather")).id
    this.weatherProviderSelect.disabled = this.weatherInferredInput.disabled
    this.weatherProviderSelect.title = this.weatherInferredInput.title
    const record = dataSourceById(WEATHER_SOURCES, this.chosenSourceId.get("weather"))
    const credit = this.shadow.getElementById("weather-credit") as HTMLAnchorElement
    credit.hidden = fromFile || unlisted !== undefined
    credit.href = record.creditUrl
    credit.textContent = record.credit
    this.weatherFileLink.hidden = !fromFile
    if (fromFile) {
      this.weatherFileLink.textContent = this.weatherFileItemLabel()
      this.weatherFileLink.title = this.sectionFilePanel?.where("weather") ?? ""
    }
  }

  private onWeatherInferredToggled(): void {
    this.weatherFromRecords = this.weatherInferredInput.checked
    this.setWeatherFromFile(!this.weatherFromRecords)
    if (this.weatherFromRecords) {
      this.scheduleWeatherLookup(true)
    } else {
      this.cancelWeatherLookup()
      if (!this.keepWeatherSource) this.ufoElement.sighting.weatherSource = undefined
      this.syncWeatherSourceState()
    }
  }

  /** Coalesces the burst of edits a single date or coordinate produces into one lookup — see
   * WEATHER_LOOKUP_DEBOUNCE_MS. A no-op while the observer owns these fields: their account is
   * never re-derived behind their back. */
  private scheduleWeatherLookup(asked = false): void {
    if (!this.weatherFromRecords || this.pendingWeatherEdit !== undefined) return
    // A weather the report itself gives (a station's, named and linked) is no lookup's to redo behind the author's back: loading
    // the recording sets its time zone, its duration, its place, and each of these asked, and the reanalysis replaced it. Only when
    // the author ticks the box (`asked`).
    const source = this.ufoElement.sighting.weatherSource
    if (!asked && source !== undefined && !isRecordSource(source)) return
    clearTimeout(this.weatherLookupTimer)
    this.weatherLookupTimer = setTimeout(() => void this.inferWeather(), WEATHER_LOOKUP_DEBOUNCE_MS)
  }

  /** Drops a pending lookup AND disowns any answer already in flight (see inferWeather's token) —
   * needed wherever the question itself stops applying: the observer has taken the fields back, or
   * a whole different recording has just been loaded over the one that asked. Without it, an
   * answer about the previous sighting lands on the new one seconds later. */
  private cancelWeatherLookup(): void {
    clearTimeout(this.weatherLookupTimer)
    this.weatherLookupToken++
    this.weatherLookupPending = false
  }

  /** Asks the record what the weather was at this sighting's own date, time and place, and writes
   * the answer into its weatherTrack. Everything that isn't a successful lookup — no date yet, no
   * record that far back, no network — leaves the fields UNLOCKED and says why: locking is what
   * this editor does when it has a measurement to show, never a way to refuse an answer it
   * couldn't produce. */
  private async inferWeather(): Promise<void> {
    if (!this.weatherFromRecords) return
    const token = ++this.weatherLookupToken
    this.weatherLookupPending = true
    this.syncWeatherSourceState()
    const result = await this.weatherInference.infer(this.ufoElement.sighting)
    // A newer edit already asked a newer question, or the observer took the fields back mid-flight.
    if (token !== this.weatherLookupToken || !this.weatherFromRecords) return
    this.weatherLookupPending = false
    this.weatherLookupResult = result
    if (result.status === "inferred") {
      this.weatherInference.applyTo(this.ufoElement.sighting, result)
      this.weatherTrackSpan = this.ufoElement.seekableDuration
      // Same role as everywhere else in this file: surfacing the edit as a timeupdate is what
      // makes the composed <rr0-scene> re-resolve and re-render the weather at this instant.
      this.ufoElement.refresh()
      this.syncWeatherFromTimeline()
    } else {
      this.ufoElement.sighting.weatherSource = undefined
    }
    this.syncWeatherSourceState()
  }

  /**
   * Re-derives the weather track when the clock it was laid out against has changed underneath it.
   *
   * A WeatherTrack keyframe is timed on the recording's own playback clock, and that clock CHANGES
   * LENGTH as authoring proceeds: with nothing drawn yet it spans the observation's whole declared
   * duration (Player.durationOverrideMs), and the moment a first shape is recorded it becomes the
   * recording's own — often a few seconds. A fifteen-hour track laid out over 54 000 000 ms then
   * sits entirely past the end of a 6 000 ms seek bar, so every position on it resolves to the
   * first keyframe and the weather appears frozen for the whole observation. That is what a observer
   * sees as "the weather never changes"; nothing about the lookup itself is wrong.
   *
   * Cheap to re-run: the provider answers an identical query from its own cache, so this costs no
   * request. Only ever for a track the record owns — a observer's own account is never re-derived.
   */
  private ensureWeatherTrackSpan(): void {
    const source = this.ufoElement.sighting.weatherSource
    // Only for a track a lookup wrote: a weather the report itself gives (a station's, named and linked) is no lookup's to redo, and
    // was replaced by the reanalysis's the moment the clock changed length — loading the recording was enough.
    if (!this.weatherFromRecords || source === undefined || !isRecordSource(source)) return
    const span = this.ufoElement.seekableDuration
    if (this.weatherTrackSpan === undefined || span === this.weatherTrackSpan) return
    // Claimed before the lookup runs, so a span that keeps changing (a recording in progress)
    // re-schedules the debounced lookup rather than queueing one per tick.
    this.weatherTrackSpan = span
    this.scheduleWeatherLookup()
  }

  private isPrecipitationDetail(field: HTMLInputElement | HTMLSelectElement): boolean {
    return Object.hasOwn(this.precipitationDetails, field.id)
  }

  /** Locks (or releases) the weather fields and states where their values came from. Locked only
   * while a real source is attached: see inferWeather's own doc comment. */
  private syncWeatherSourceState(): void {
    const source = this.ufoElement.sighting.weatherSource
    const inferred = this.weatherFromRecords
    for (const field of this.weatherFields) {
      // Surface effects and particle sizes are left to the observer too. What the crystals were doing eight kilometres up is in no reanalysis
      // and in no station log; locking that slider because ERA5 answered about the CLOUDS would be
      // claiming a measurement that does not exist, and would leave a reader unable to try the
      // display the record cannot decide (see Weather.iceCrystalAlignment).
      // And while the recording is PLAYING, whatever owns them. applyWeatherAtPlayhead refuses to
      // write then — the playhead is a moving target, and syncWeatherFromTimeline would overwrite
      // the very field being dragged on the next tick — but nothing said so: the slider moved, the
      // sky did not, and the value snapped back. A control that cannot be acted on has to look
      // like one, which is the same rule the appearance fields already follow.
      field.disabled =
        (inferred && source !== undefined && field !== this.iceCrystalAlignmentInput && field !== this.rareIceCrystalsInput && !this.isPrecipitationDetail(field)) ||
        this.ufoElement.playbackState === "playing"
      if (this.ufoElement.playbackState === "playing") {
        field.title = this.messages.weatherWhilePlaying
      } else if (field.title === this.messages.weatherWhilePlaying) {
        field.title = this.fieldHints.get(field.id) ?? ""
      }
    }
    // With no date or no place stated, there is no question to ask a record — so the control that
    // asks it is unavailable AND unticked, because a ticked box would say the weather below comes
    // from a record when nothing has been asked for it. What used to be printed as a status line
    // ("a full date and a place are needed") is its tooltip instead: an explanation of why a
    // control is unavailable belongs ON that control, not in the space reserved for what a record
    // answered. The requirement itself is WeatherInference's own (canInfer), never re-decided here;
    // the box ticks itself again as soon as one can be asked, unless the observer has turned it off.
    const canLookUp = this.weatherInference.canInfer(this.ufoElement.sighting) && !this.startDateHalfEntered()
    // The question having gone (the date or the place was taken away), the answer it got goes with it: a
    // source left standing named a request for a date nobody states any more, was saved with the recording,
    // and hid the reason the box is unavailable. The values stay, unlocked, as the observer's own start.
    // Only a lookup's own source: a station the report names was never asked for (see scheduleWeatherLookup).
    if (!canLookUp && source !== undefined && isRecordSource(source)) {
      this.cancelWeatherLookup()
      this.weatherLookupResult = undefined
      this.ufoElement.sighting.weatherSource = undefined
      this.syncWeatherSourceState()
      return
    }
    this.weatherInferredInput.disabled = !canLookUp
    this.weatherInferredInput.checked = canLookUp && this.weatherFromRecords
    const inferredTitle = canLookUp ? this.messages.weatherInferredTitle : SightingEditorElement.plainMessage(this.weatherUnavailableMessage())
    this.weatherInferredInput.title = inferredTitle
    this.labelWeatherInferred.title = inferredTitle
    this.syncSkySourcesInput(canLookUp)
    this.syncWeatherProvider()
    const sourced = inferred && source !== undefined
    // "ERA5 (Open-Meteo), 2026-08-21 15:30 UTC": which record answered is part of the answer, and its picker is behind the gear, so it is said here.
    // The line is a link, because it points at the exact request that produced these values, not at a home page.
    this.weatherSourceLink.hidden = !sourced
    if (sourced) {
      this.weatherSourceRow.hidden = false
      // No lead-in word: the checkbox right above already says "from weather records", and the
      // picker naming the record read as a second "from" immediately after it.
      this.weatherSourceText.textContent = ""
      this.weatherSourceLink.href = source!.url
      this.weatherSourceLink.textContent = [source!.name, this.observationInstantLabel()].filter(Boolean).join(", ")
      return
    }
    // Why nothing can be asked is the tooltip of the controls it disables (the picker, "Sky from sources"), not a line above them.
    const status = canLookUp && inferred ? this.weatherStatusMessage() : ""
    this.weatherSourceText.textContent = status === "" ? "" : `${status} `
    // The picker names which record answered, or is being asked; with nothing asked and nothing
    // answered it would be a credit for data nobody produced.
    this.weatherSourceRow.hidden = status === "" || !canLookUp
  }

  /** "Sky from sources" asks the sources about a date and a place: with either missing there is nothing to ask, so the box is
   * unavailable AND unticked, saying why in its tooltip. The recording's own choice (Sighting.skySources) is left as it is, and
   * the box shows it again as soon as there is something to ask. */
  private syncSkySourcesInput(canLookUp = this.weatherInference.canInfer(this.ufoElement.sighting) && !this.startDateHalfEntered()): void {
    this.skySourcesInput.disabled = !canLookUp
    this.skySourcesInput.checked = canLookUp && this.ufoElement.sighting.skySources !== false
    this.skySourcesInput.closest("label")!.title = canLookUp ? this.messages.skySourcesHint : ""
    const why = this.shadow.getElementById("sky-sources-why")!
    why.replaceChildren(...(canLookUp ? [] : this.linkedMessage(this.weatherUnavailableMessage())))
    if (canLookUp) HelpPopover.show(why, false)
    const link = this.shadow.getElementById("label-sky-sources")?.querySelector("button")
    if (link) link.disabled = !canLookUp
    // With nothing to ask, what the sky holds cannot be said either: no line, no buttons to show what is in it.
    this.skyCandidatesOutput.hidden = !canLookUp
    for (const button of [this.showMeteorButton, this.showCometButton, this.showNovaButton, this.showSatelliteButton, this.showFireballButton]) {
      button.hidden = !canLookUp
    }
  }

  /** Unavailable, "Sky from the sources" says why in a tooltip of its own, shown while the pointer is over the box or over the tooltip
   * (so that its links can be reached), or on a press where there is no hover. Available, it has its plain title (skySourcesHint). */
  private attachSkySourcesWhy(): void {
    SightingEditorElement.hoverPopover(this.skySourcesInput.closest("label")!, this.shadow.getElementById("sky-sources-why")!,
      () => this.skySourcesInput.disabled)
  }

  /** Which record answered (the weather's source line: "ERA5 …, 1972-08-12 15:49 UTC", its link and picker), no longer a line of its
   * own above "Sky from the sources" but in the bubble of an (i) beside it, shown on hover; the (i) only while there is something to say. */
  private attachSkySourcesInfo(): void {
    const info = this.shadow.getElementById("sky-sources-info")!
    const pop = this.shadow.getElementById("sky-sources-info-pop")!
    const line = this.shadow.querySelector<HTMLElement>("#group-weather .weather-source-row")!
    pop.append(line)
    const output = this.shadow.getElementById("weather-source")!
    const said = () => (output.textContent ?? "").trim() !== ""
      && [...output.children].some(child => !(child as HTMLElement).hidden && (child.textContent ?? "").trim() !== "")
    SightingEditorElement.hoverPopover(info, pop, said)
    const sync = () => {
      info.hidden = !said()
      if (info.hidden) HelpPopover.show(pop, false)
    }
    new MutationObserver(sync).observe(output, { subtree: true, childList: true, characterData: true, attributes: true })
    sync()
  }

  /** `popup` shown while the pointer is over `trigger` or over it (so that its links can be reached), or on a press where there is no
   * hover, whenever `when` says there is something to show. */
  private static hoverPopover(trigger: HTMLElement, popup: HTMLElement, when: () => boolean): void {
    HelpPopover.attach(trigger, popup)
    let closing: ReturnType<typeof setTimeout> | undefined
    const open = () => {
      clearTimeout(closing)
      if (when()) HelpPopover.show(popup, true)
    }
    const close = () => {
      clearTimeout(closing)
      closing = setTimeout(() => HelpPopover.show(popup, false), 300)
    }
    trigger.addEventListener("pointerenter", open)
    trigger.addEventListener("pointerleave", close)
    trigger.addEventListener("click", () => {
      if (when()) HelpPopover.show(popup, popup.hidden)
    })
    popup.addEventListener("pointerenter", open)
    popup.addEventListener("pointerleave", close)
  }

  /** A message whose `[words](date)` and `[words](place)` lead to the field to fill (see SightingEditorMessages.weatherNeedsDate). */
  private linkedMessage(text: string): (string | HTMLButtonElement)[] {
    const fields: Record<string, string> = { date: "obs-time", place: "placeName" }
    return text.split(/(\[[^\]]+\]\(\w+\))/).filter(part => part !== "").map(part => {
      const link = /^\[([^\]]+)\]\((\w+)\)$/.exec(part)
      if (!link || !fields[link[2]]) return part
      const button = Object.assign(document.createElement("button"), { type: "button", className: "source-file-link", textContent: link[1] })
      button.addEventListener("click", () => {
        HelpPopover.show(this.shadow.getElementById("sky-sources-why")!, false)
        this.goToField(fields[link[2]])
      })
      return button
    })
  }

  /** The same message as plain text, for a title. */
  private static plainMessage(text: string): string {
    return text.replace(/\[([^\]]+)\]\(\w+\)/g, "$1")
  }

  /** Opens the group a field stands in, and the part of it, and puts the caret in it. */
  private goToField(id: string): void {
    // A date field shows either its text or its picker ("obs-time-native"), the other hidden: the caret goes in the one shown.
    const candidates = [id, `${id}-native`].map(candidate => this.shadow.getElementById(candidate)).filter(element => element !== null)
    if (candidates.length === 0) return
    const panelIndex = this.groupPanels.findIndex(panel => panel.contains(candidates[0]))
    if (panelIndex >= 0) this.toggleGroup(this.groupTabs[panelIndex], true)
    this.revealSubgroupOf(candidates[0])
    this.sectionFolds.reveal(candidates[0])
    const control = candidates.find(element => element.getClientRects().length > 0) ?? candidates[0]
    control.focus()
    control.scrollIntoView?.({ block: "center" })
  }

  /** Whether the date's picker has a segment (day, month, year, hour) taken out and not yet put back. The field writes nothing
   * for that, deliberately (see EdtfDateField.writeFromPicker: an empty text would erase the date between a day and its hour), so
   * the recording still states the last whole date; but a lookup must not be asked about a date the reader can see is not whole. */
  private startDateHalfEntered(): boolean {
    const picker = this.shadow.getElementById("obs-time-native") as HTMLInputElement | null
    return picker?.validity.badInput === true
  }

  /** Why the records cannot be asked at all, on the line beside the greyed box: a tooltip alone left the
   * box looking merely broken. Names what is lacking, the date, the place, or both. */
  private weatherUnavailableMessage(): string {
    const missing = this.weatherInference.missingOf(this.ufoElement.sighting)
    if (this.startDateHalfEntered()) missing.date = true
    if (missing.date && missing.place) return this.messages.weatherNeedsDateAndPlace
    return missing.date ? this.messages.weatherNeedsDate : this.messages.weatherNeedsPlace
  }

  /** What the record had to say, for the line next to the picker — empty when nothing was asked.
   * "Asked, and there is no such record" and "the question couldn't be put" stay different
   * sentences (see Sighting.weatherSource); "nothing to ask yet" is no longer one of them at all,
   * since it describes the sighting rather than the record and now lives on the disabled control's
   * own tooltip (see syncWeatherSourceState). */
  private weatherStatusMessage(): string {
    if (this.weatherLookupPending) return this.messages.weatherLookingUp
    switch (this.weatherLookupResult?.status) {
      case "unavailable":
        return this.messages.weatherNoRecord
      case "failed":
        return this.messages.weatherLookupFailed
      default:
        return ""
    }
  }

  /** "1965-07-01 04:00 UTC": the instant the shown values describe, stated back so a wrong time
   * zone (the one thing a longitude cannot guess, see SightingEvent.utcOffsetHours) is visible
   * here rather than only in the rendered sky. Empty when there's no date to state. */
  private observationInstantLabel(): string {
    const event = this.ufoElement.sighting.event
    const instant = event.time && sightingTimeToDate(event.time, event.place?.[0]?.lng ?? 0, event.utcOffsetHours)
    return instant ? `${instant.toISOString().slice(0, 16).replace("T", " ")} UTC` : ""
  }

  /** Decides, for a freshly loaded recording, who owns its weather: the record when the file names
   * one (its keyframes came from there, and are kept as-is rather than looked up again — a case
   * file must replay identically offline and years later), the observer when it has weather but no
   * source, and the record again for a file with no weather at all, which is what makes an
   * imported case pick up its real conditions the moment it states a date and a place. */
  private syncWeatherOwnership(): void {
    const sighting = this.ufoElement.sighting
    // Anything the previous recording had in flight is about a different sighting now — a question about its weather included.
    this.cancelWeatherLookup()
    this.pendingWeatherEdit = undefined
    this.closeFileAsk()
    this.weatherLookupResult = undefined
    this.followWeatherRecord()
    this.weatherFromRecords = !RecordingSections.fromFile(sighting.snapshots, "weather") &&
      (sighting.weatherSource !== undefined || sighting.weatherTrack.allKeyframes.length === 0)
    this.syncWeatherSourceState()
    if (this.weatherFromRecords && sighting.weatherSource === undefined) {
      this.scheduleWeatherLookup()
    }
    // The night sky's figure the same way: whatever was asked about the previous recording is
    // forgotten, and this one's is asked for if the atlas may give it.
    this.lightPollutionToken++
    this.lightPollutionLookup = undefined
    this.scheduleLightPollutionLookup()
  }

  /** The record the night sky's figure is read from — see LIGHT_POLLUTION_SOURCES. */
  private lightPollutionProvider: LightPollutionProvider = LIGHT_POLLUTION_SOURCES[0].create()
  private lightPollutionTimer?: ReturnType<typeof setTimeout>
  /** Disowns an answer about a place or a recording that is no longer the one on display. */
  private lightPollutionToken = 0
  /** What the atlas last answered, or "pending" while it is being asked, or "too-early" when it was
   * not asked because the observation predates it; undefined when the figure is the author's. */
  private lightPollutionLookup?: LightPollutionLookup | { status: "pending" } | { status: "too-early"; year: number }

  /**
   * Whether the figure on display is one the atlas may replace: none at all, or one it gave. A figure
   * the author typed, or one a file states without saying it was derived, is theirs and never
   * re-derived behind their back — the same rule as the weather (see Sighting.weatherSource).
   */
  private lightPollutionFromRecord(): boolean {
    const sighting = this.ufoElement.sighting
    // Read from the file: the atlas is not asked.
    if (this.sectionFromFile("lightPollution")) return false
    if (sighting.lightPollution === undefined) return true
    const entry = sighting.provenance.at("lightPollution")
    return entry?.basis === "derived" && (entry.of === undefined || entry.of === sighting.lightPollution)
  }

  /** Coalesces the burst of edits one move of the observer produces into one lookup. */
  private scheduleLightPollutionLookup(): void {
    clearTimeout(this.lightPollutionTimer)
    if (!this.lightPollutionFromRecord()) {
      this.lightPollutionLookup = undefined
      this.syncLightPollutionStatus()
      return
    }
    this.lightPollutionTimer = setTimeout(() => void this.lookUpLightPollution(), WEATHER_LOOKUP_DEBOUNCE_MS)
  }

  /**
   * Reads the night sky of the observer's place from the atlas, and writes it into the recording as
   * a DERIVED value with the atlas named in its rationale — so that a saved file carries the figure
   * and its source, and replays the same years later without asking anyone (Sighting.lightPollution).
   *
   * NOT for an observation older than the atlas. Artificial light has only grown, so the atlas's sky
   * over a sighting of 1964 is a sky brighter than the one seen, and a reconstruction must never make
   * a sky brighter than it was: the figure is left to the author, and the line says why.
   */
  private async lookUpLightPollution(): Promise<void> {
    if (!this.lightPollutionFromRecord()) return
    const sighting = this.ufoElement.sighting
    const place = sighting.event.place?.[0]
    const token = ++this.lightPollutionToken
    const provider = this.lightPollutionProvider
    const year = sighting.event.time?.year
    const forget = (): void => {
      if (sighting.lightPollution !== undefined) {
        sighting.lightPollution = undefined
        sighting.provenance.clear("lightPollution")
        this.lightPollutionInput.value = ""
        this.ufoElement.refresh()
      }
    }
    const forgetAlong = (): void => {
      if (sighting.lightPollutionAround !== undefined) {
        sighting.lightPollutionAround = undefined
        sighting.provenance.clear("lightPollutionAround")
        this.ufoElement.refresh()
      }
      if (sighting.lightPollutionTrack !== undefined) {
        sighting.lightPollutionTrack = undefined
        sighting.provenance.clear("lightPollutionTrack")
        this.ufoElement.refresh()
      }
    }
    // No year, no era: the atlas's sky may be decades too bright for it, so nothing is asked yet.
    if (!place || place.lat === undefined || place.lng === undefined || year === undefined) {
      this.lightPollutionLookup = undefined
      this.syncLightPollutionStatus()
      return
    }
    if (year < provider.year) {
      forget()
      forgetAlong()
      this.lightPollutionLookup = { status: "too-early", year }
      this.syncLightPollutionStatus()
      return
    }
    this.lightPollutionLookup = { status: "pending" }
    this.syncLightPollutionStatus()
    const lookup = await provider.lookUp(place.lat, place.lng)
    if (token !== this.lightPollutionToken || !this.lightPollutionFromRecord()) return
    this.lightPollutionLookup = lookup
    // The same figure the recording already holds as derived keeps what it says of it: a file's rationale (in two languages, or more
    // precise) is not rewritten by the editor on opening it, which made an untouched recording look changed.
    const same = lookup.status === "found" && sighting.lightPollution === lookup.lightPollution
      && sighting.provenance.at("lightPollution")?.basis === "derived"
    if (lookup.status === "found" && !same) {
      sighting.lightPollution = lookup.lightPollution
      sighting.provenance.set("lightPollution", {
        basis: "derived",
        rationale: `${provider.citation}, at ${lookup.lat.toFixed(4)}, ${lookup.lng.toFixed(4)}: ` +
          `${Math.round(lookup.artificialMcdPerM2 * 1000)} µcd/m² artificial over the natural 171`,
        of: lookup.lightPollution
      })
      this.lightPollutionInput.value = String(lookup.lightPollution)
      this.ufoElement.refresh()
    } else if (lookup.status === "natural") {
      forget()
    }
    // "outside" and "failed" leave whatever was there: nothing new is known.
    this.syncLightPollutionStatus()
    await this.lookUpLightPollutionAlong(token, forgetAlong)
    // The map with a figure the editor writes, not with one it finds already there: an untouched recording opened stays as it was.
    if (lookup.status === "found" && !same) await this.lookUpLightPollutionAround(token, place.lat, place.lng)
  }

  /**
   * Reads the atlas round the place, along LightPollutionAround.AZIMUTHS directions at its RADII_M, and keeps it as the recording's
   * lightPollutionAround (derived, the atlas named): which way the towns lie, which brightens the low sky and the clouds towards them.
   * Not for an observer whose figure changes along the way, whom the map round where they started would not follow (see
   * SceneElement). A reading that fails leaves the map as it was: a hole would read as a dark sky that way.
   */
  private async lookUpLightPollutionAround(token: number, lat: number, lng: number): Promise<void> {
    const sighting = this.ufoElement.sighting
    if (sighting.lightPollutionTrack) return
    const provider = this.lightPollutionProvider
    const azimuths = LightPollutionAround.AZIMUTHS
    const radiiM = [...LightPollutionAround.RADII_M]
    const metresPerDegree = 111_320
    const points = Array.from({ length: azimuths }, (_, k) => radiiM.map(r => {
      const azimuth = (k * 2 * Math.PI) / azimuths
      return { lat: lat + (r * Math.cos(azimuth)) / metresPerDegree, lng: lng + (r * Math.sin(azimuth)) / (metresPerDegree * Math.cos((lat * Math.PI) / 180)) }
    }))
    const lookups = await Promise.all(points.flat().map(point => provider.lookUp(point.lat, point.lng)))
    if (token !== this.lightPollutionToken || !this.lightPollutionFromRecord()) return
    if (lookups.some(lookup => lookup.status === "failed" || lookup.status === "outside")) return
    const figures = lookups.map(lookup => lookup.status === "found" ? lookup.lightPollution : NightSkyBrightness.AIRGLOW_MAG_PER_ARCSEC2)
    const around = { azimuths, radiiM, sqm: Array.from({ length: azimuths }, (_, k) => figures.slice(k * radiiM.length, (k + 1) * radiiM.length)) }
    // The same map keeps what the recording says of it, as the place's figure does (see lookUpLightPollution).
    if (JSON.stringify(around) === JSON.stringify(sighting.lightPollutionAround)
      && sighting.provenance.at("lightPollutionAround")?.basis === "derived") return
    sighting.lightPollutionAround = around
    sighting.provenance.set("lightPollutionAround", {
      basis: "derived",
      rationale: `${provider.citation}, read every ${360 / azimuths}° round the place at ${radiiM.map(r => r / 1000).join(", ")} km`
    })
    this.ufoElement.refresh()
  }

  /**
   * Reads the atlas along the way of an observer who moves, every LightPollutionTrack.STEP_M, and keeps where the figure changes as the
   * recording's lightPollutionTrack (derived, the atlas named): a drive out of a town's glow into the fields darkens the sky they see.
   * Nothing for one who stays within a cell, whose place figure says it all. A reading that fails leaves the track as it was: a gap would
   * hold the sky of the last town over the next one.
   */
  private async lookUpLightPollutionAlong(token: number, forgetAlong: () => void): Promise<void> {
    const sighting = this.ufoElement.sighting
    const provider = this.lightPollutionProvider
    const endMs = Math.max(sighting.observerTrack.duration, sighting.timeline.duration, 0)
    const way: WayPoint[] = []
    for (let t = 0; ; t = Math.min(endMs, t + SightingEditorElement.LIGHT_POLLUTION_WAY_STEP_MS)) {
      const pose = resolveObserverPoseAt(sighting, t)
      if (pose?.lat !== undefined && pose.lng !== undefined) way.push({ t, lat: pose.lat, lng: pose.lng })
      if (t >= endMs) break
    }
    const readings = LightPollutionTrack.readingsOf(way)
    if (!readings) {
      forgetAlong()
      return
    }
    const lookups = await Promise.all(readings.map(reading => provider.lookUp(reading.lat, reading.lng)))
    if (token !== this.lightPollutionToken || !this.lightPollutionFromRecord()) return
    if (lookups.some(lookup => lookup.status === "failed")) return
    const figures = lookups.map(lookup => lookup.status === "found" ? lookup.lightPollution
      : lookup.status === "natural" ? NightSkyBrightness.AIRGLOW_MAG_PER_ARCSEC2 : undefined)
    const samples = LightPollutionTrack.of(readings, figures)
    if (!samples) {
      forgetAlong()
      return
    }
    // The same samples keep what the recording says of them, as the place's figure does (see lookUpLightPollution).
    if (JSON.stringify(samples) === JSON.stringify(sighting.lightPollutionTrack)
      && sighting.provenance.at("lightPollutionTrack")?.basis === "derived") {
      this.syncLightPollutionStatus()
      return
    }
    sighting.lightPollutionTrack = samples
    sighting.provenance.set("lightPollutionTrack", {
      basis: "derived",
      rationale: `${provider.citation}, read every ${LightPollutionTrack.STEP_M} m of the observer's way`
    })
    this.ufoElement.refresh()
    this.syncLightPollutionStatus()
  }

  /** The line beside the figure: where it came from while the atlas owns it, nothing once it is the author's. */
  private syncLightPollutionStatus(): void {
    const lookup = this.lightPollutionLookup
    const messages = this.messages
    let text = ""
    switch (lookup?.status) {
      case "pending":
        text = messages.lightPollutionLookingUp
        break
      case "found":
        text = messages.lightPollutionFound.replace("{artificial}", Math.round(lookup.artificialMcdPerM2 * 1000).toLocaleString(this.language))
        break
      case "natural":
        text = messages.lightPollutionNatural
        break
      case "outside":
        text = messages.lightPollutionOutside
        break
      case "failed":
        text = messages.lightPollutionFailed
        break
      case "too-early":
        text = messages.lightPollutionTooEarly
          .replace("{atlasYear}", String(this.lightPollutionProvider.year))
          .replace("{year}", String(lookup.year))
        break
    }
    // Along the way of one who moves, the darkest and brightest the atlas gave (see lookUpLightPollutionAlong).
    const along = this.ufoElement.sighting.lightPollutionTrack
    if (along && (lookup?.status === "found" || lookup?.status === "natural")) {
      const figures = along.map(sample => sample.lightPollution)
      const format = (figure: number) => figure.toLocaleString(this.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      text = `${text} ${messages.lightPollutionAlong
        .replace("{brightest}", format(Math.min(...figures)))
        .replace("{darkest}", format(Math.max(...figures)))
        .replace("{count}", String(along.length))}`
    }
    this.lightPollutionStatusText.textContent = text === "" ? "" : `${text} `
    // The picker is the credit, so it stands only beside something the atlas actually answered.
    this.lightPollutionSourceRow.hidden = !(lookup?.status === "found" || lookup?.status === "natural" || lookup?.status === "outside")
  }

  /** Auto-fills Duration from the observation's start/end dates when no explicit duration has
   * been typed — reads sightingDurationMs(event), which already prefers an explicit
   * event.durationSeconds over the endTime-minus-time fallback, so this doesn't duplicate that
   * precedence itself. Skips writing the field while it's focused, same "don't fight active
   * typing" reasoning as syncObserverFromTimeline's lat/lng skip — called on every keystroke of
   * this same field (via its own "input" listener) as well as from date-field edits and on load.
   * updateDurationValidity() always runs regardless of focus, since that only reads the field's
   * current value rather than overwriting it. */
  private syncDurationField(): void {
    const active = this.shadow.activeElement
    if (active !== this.durationInput && active !== this.durationElement.textField) {
      const event = this.ufoElement.sighting.event
      const durationMs = sightingDurationMs(event)
      // As stated when it was not exact; the one length the simulation is played at beside it.
      this.durationElement.set(durationMs !== undefined ? durationMs / 1000 : undefined, event.durationText)
    }
    this.updateDurationValidity()
  }

  /** Duration has no sane default (unlike every other field in this toolbar) — real playback
   * pacing needs *some* notion of the observation's length, so an empty value is visibly flagged
   * as missing rather than just left blank. Clears automatically the moment a value exists,
   * whether typed directly or derived from start/end dates. When start/end are both given but too
   * imprecise/mismatched to derive an exact duration from (see sightingDurationBlockedReason), the
   * field's title explains why instead of leaving the observer to guess. */
  private updateDurationValidity(): void {
    const missing = this.durationInput.value === ""
    // Marked missing, not marked WRONG. input.invalid's red box says a value was typed badly, and
    // nothing was typed here at all — see the two marks' own comment in the stylesheet. Solid rather
    // than dashed because this is the one blank the reconstruction cannot be computed around.
    this.durationInput.classList.toggle("missing-required", missing)
    // The Moment tab has to follow: it is the only mark a reader sees while that panel is closed.
    this.markUnansweredQuestions()
    this.durationInput.setAttribute("aria-invalid", String(missing))
    const blockedReason = sightingDurationBlockedReason(this.ufoElement.sighting.event)
    this.durationElement.title = blockedReason === "imprecise" ? this.messages.durationImprecise : ""
  }

  /** Keeps the external Play/Pause/Seek/Loop row (see the constructor's ufoElement.showToolbar
   * comment) honest as playback ticks or the timeline changes — mirrors what UfoElement's own
   * (hidden, here) internal toolbar does for itself via updatePlayPauseButton()/refresh(), just
   * reading its state through the small public API added for this instead of duplicating its
   * logic. The two time labels specifically read ufoElement.positionLabel/durationLabel (already-
   * computed text) rather than formatting currentTime/seekableDuration directly — those are raw
   * TIMELINE-position units that advance at playbackRate× real speed, not real milliseconds (see
   * positionLabel's own doc comment for the bug this avoids: a naive mm:ss of the raw values once
   * genuinely showed the wrong total and ticked at the wrong real-time speed whenever the declared
   * duration didn't match the raw recording length — normally the case). */
  /** The row's sound as the player holds it: a muted speaker that cannot be pressed, and no volume, when there is nothing to hear. */
  private syncSoundControls(): void {
    const mute = this.shadow.getElementById("editor-mute") as HTMLButtonElement | null
    const volume = this.shadow.getElementById("editor-volume") as HTMLInputElement | null
    if (!mute || !volume) return
    const audible = this.ufoElement.audible
    const muted = !audible || this.ufoElement.muted
    mute.disabled = !audible
    volume.hidden = !audible
    mute.innerHTML = muted ? PlayerIcons.MUTED : PlayerIcons.VOLUME
    const label = !audible ? this.messages.noSound : this.ufoElement.muted ? this.messages.unmute : this.messages.mute
    mute.title = audible && label ? `${label} (M)` : label ?? ""
    mute.setAttribute("aria-label", label ?? "")
    mute.setAttribute("aria-pressed", String(muted))
    volume.title = this.messages.volume ?? ""
    volume.setAttribute("aria-label", this.messages.volume ?? "")
    volume.value = String(this.ufoElement.muted ? 0 : this.ufoElement.volume)
  }

  private syncPlaybackControls(): void {
    // Runs on every timeupdate, which is exactly when the seekable span can have changed.
    this.ensureWeatherTrackSpan()
    const isPlaying = this.ufoElement.playbackState === "playing"
    const hasDuration = this.ufoElement.seekableDuration > 0
    this.syncSoundControls()
    Icons.show(this.playPauseButton, isPlaying ? "⏸" : "▶")
    this.playPauseButton.disabled = !hasDuration
    const label = !hasDuration ? this.messages.noDuration : isPlaying ? this.messages.pause : this.messages.play
    this.playPauseButton.title = hasDuration && label ? `${label} (K)` : label
    this.playPauseButton.setAttribute("aria-label", label)
    this.seekInput.max = String(this.ufoElement.seekableDuration)
    // Skips the field while it's focused — same "don't fight active input" reasoning as
    // syncDurationField/syncObserverFromTimeline.
    if (this.shadow.activeElement !== this.seekInput) {
      this.seekInput.value = String(this.ufoElement.currentTime)
    }
    this.timeStartLabel.textContent = this.ufoElement.positionLabel
    this.timeEndLabel.textContent = this.ufoElement.durationLabel
    this.syncTimeDisplaySwitch()
    for (const [button, text] of [[this.previousMarkButton, this.messages.previousKeyframe], [this.nextMarkButton, this.messages.nextKeyframe]] as const) {
      button.title = text
      button.setAttribute("aria-label", text)
    }
    this.refreshTimelineMarks()
  }

  /**
   * Makes this toolbar's own two counters switch between clock time and elapsed time, exactly as
   * the nested element's do.
   *
   * The state lives in <rr0-ufo> and is only read here. Both toolbars show the same two values —
   * these labels are literally its own formatted text — so a second copy of "which reading am I
   * displaying" would be one copy too many, and the first thing to drift.
   */
  /** Switches, then repaints these labels straight away: syncPlaybackControls is driven by
   * timeupdate, which does not fire while the recording is stopped — and a counter that only
   * changed once playback resumed would read as a click that did nothing. */
  private switchTimeDisplay(): void {
    this.ufoElement.toggleTimeDisplay()
    this.timeStartLabel.textContent = this.ufoElement.positionLabel
    this.timeEndLabel.textContent = this.ufoElement.durationLabel
    this.syncTimeDisplaySwitch()
  }

  private syncTimeDisplaySwitch(): void {
    const canSwitch = this.ufoElement.canSwitchTimeDisplay
    const hint = this.ufoElement.showingClockTime ? this.messages.switchToElapsed : this.messages.switchToClockTime
    for (const [label, what] of [
      [this.timeStartLabel, this.messages.currentPosition],
      [this.timeEndLabel, this.messages.duration]
    ] as const) {
      label.title = canSwitch ? `${what} — ${hint}` : what
      label.classList.toggle("switchable", canSwitch)
      if (canSwitch) {
        label.setAttribute("role", "button")
        label.setAttribute("tabindex", "0")
      } else {
        label.removeAttribute("role")
        label.removeAttribute("tabindex")
      }
    }
  }

  /** Resyncs the observation date/time fields from a freshly loaded sighting (sightingData
   * setter) — same role syncDurationField() plays just above this call site. event.time is
   * sighting-wide metadata, not a per-instant keyframe like the observer's own pose (see
   * syncObserverFromTimeline for that), so this only needs to run once on load. */
  /**
   * Picks the mode a freshly loaded recording opens in: the picker whenever both stated times are
   * full instants, the text field otherwise.
   *
   * The picker is the default because a reconstruction needs a full instant to compute a sky at
   * all — of the nine recordings that exist, eight state one to the minute. It is not the only
   * mode because the corpus those recordings are made FROM says otherwise: of 241 case files, 43%
   * state a bare year and 17% a date with a time.
   *
   * Only on load. After that the mode is the author's, and re-deciding it under them mid-edit is
   * how a half-typed year would snap the field away.
   */
  private chooseTimeInputMode(): void {
    const event = this.ufoElement.sighting.event
    // Each date opens the way it can be said: precise (the picker) for an exact full instant, EDTF (the text) for anything less or in doubt. Its own toggle changes that after.
    this.startDate.setPrecise(EdtfDateField.opensPrecise(event.time))
    this.endDate.setPrecise(EdtfDateField.opensPrecise(event.endTime))
    this.refreshUncertainParts()
  }

  private syncObservationTimeFields(): void {
    this.startDate.time = this.ufoElement.sighting.event.time
  }

  /** Resyncs the observation-end date/time field from a freshly loaded sighting — same role and
   * timing as syncObservationTimeFields(), for event.endTime instead of event.time. */
  private syncObservationEndTimeFields(): void {
    this.endDate.time = this.ufoElement.sighting.event.endTime
  }

  /** Resyncs observer/case/description/tags from a freshly loaded sighting — same role as
   * syncObservationTimeFields(): these are sighting-wide metadata, not per-instant keyframes, so
   * this only needs to run once on load. */
  /** Resyncs the time-zone field from a freshly loaded recording — sighting-wide metadata like the
   * observation date, so once on load. It had no resync at all, which meant loading a recording
   * left the PREVIOUS one's offset sitting in the field: the number shown described a sighting the
   * editor was no longer holding, and the one silently in force was invisible. */
  private syncUtcOffsetField(): void {
    const offset = this.ufoElement.sighting.event.utcOffsetHours
    this.utcOffsetInput.value = offset === undefined ? "" : String(offset)
    this.updateUtcOffsetValidity()
  }

  /**
   * Flags a declared time zone that cannot belong to the declared longitude — the failure that
   * renders midnight over Nanterre and gives no clue why, since the sky and the weather both
   * quietly obey it (an hour of offset is an hour of Earth's rotation, and a different row of the
   * weather record).
   *
   * Deliberately a wide net rather than a precise one: legal time genuinely departs from solar
   * time, sometimes by hours (all of China runs on UTC+8, so its western edge sits ~3 h off), and
   * the historical rules are worse still — this must never cry wolf at a correct
   * "France on UTC+1 in 1965" or "Alabama on UTC-6 in 1948". Only an offset no country has ever
   * placed on that meridian is flagged, and even then as a warning on the field, never as a
   * correction: the recording states the observer's clock, and this cannot know better than the
   * observer. Rendered with the same `.invalid` styling as an unparseable date.
   */
  private updateUtcOffsetValidity(): void {
    const declared = this.ufoElement.sighting.event.utcOffsetHours
    const lng = this.ufoElement.sighting.event.place?.[0]?.lng
    const solar = lng === undefined ? undefined : Math.round(lng / 15)
    const implausible = declared !== undefined && solar !== undefined && Math.abs(declared - solar) > MAX_LEGAL_SOLAR_OFFSET_GAP_HOURS
    this.utcOffsetInput.classList.toggle("invalid", implausible)
    this.utcOffsetInput.title = implausible
      ? this.messages.utcOffsetImplausible.replace("{solar}", solar! >= 0 ? `+${solar}` : String(solar))
      : ""
    this.showTimeZoneConsistency(implausible)
  }

  /** Says, in orange, a clock the recording states that the zone of its place did not read that day: it may be right (a time given in UTC, a border that moved), but it has to be seen. */
  private showTimeZoneConsistency(implausible: boolean): void {
    const event = this.ufoElement.sighting.event
    const expected = this.placeZone && event.time?.year !== undefined ? this.timeZones.offsetHoursAt(this.placeZone, event.time) : undefined
    const declared = event.utcOffsetHours ?? (event.timeZone ? this.timeZones.offsetHoursAt(event.timeZone, this.timeZoneReference()) : undefined)
    const inconsistent = expected !== undefined && declared !== undefined && declared !== expected
    // The list only when it names a zone: "unknown" contradicts nothing.
    this.timeZoneSelect.classList.toggle("inconsistent", inconsistent && this.timeZoneSelect.value !== "")
    this.utcOffsetInput.classList.toggle("inconsistent", inconsistent && !implausible)
    this.timeZoneWarning.hidden = !inconsistent
    this.timeZoneWarning.textContent = inconsistent
      ? this.messages.utcOffsetInconsistent.replace("{zone}", this.placeZone!).replace("{offset}", expected >= 0 ? `+${expected}` : String(expected))
      : ""
  }

  /** Restores the place name from a freshly loaded recording — sighting-wide metadata, like the
   * observation date, not a per-instant keyframe (the observerTrack's poses carry coordinates only,
   * deliberately: a observer who moves is still at the same named place). */
  /**
   * Looks up the ground's own height above sea level at the current location, and re-anchors the
   * Altitude field to it: the field's floor becomes the ground (a observer in the Alps cannot be at
   * 0 m, and an editor that offers it invites a recording that says so), and a observer who was
   * standing on that ground reads their real altitude rather than a zero.
   *
   * The stored pose is untouched by the move: ObserverPose.elevationM stays a height above the
   * local ground — the terrain patch is built with the observer's own ground at y=0 — so all this
   * changes is which number the field shows for the same recording.
   */
  private scheduleGroundElevation(): void {
    const lat = this.numberOrUndefined(this.latInput.value)
    const lng = this.numberOrUndefined(this.lngInput.value)
    if (lat === undefined || lng === undefined) return
    // Already answered for this place, so don't ask again — and, decisively, don't ask again in
    // response to the write-back that same answer triggers. applyGroundElevation ends by calling
    // updateObserver (the field's meaning has changed, so the pose must agree with it), and
    // updateObserver schedules a ground lookup: the two called each other about once a second, for
    // as long as the editor was open, and each turn ALSO re-asked the weather record and the
    // geocoder. That is the "the UI refreshes every second" the user reported, and it was hammering
    // three public services to re-derive values that never changed. Same tolerance as the reverse
    // geocoder's own (see SAME_PLACE_DEG): ~11 m, well under a terrain sample.
    if (this.groundElevationFor && this.isSamePlace(this.groundElevationFor, lat, lng)) return
    clearTimeout(this.groundElevationTimer)
    this.groundElevationTimer = setTimeout(() => void this.applyGroundElevation(lat, lng), GROUND_ELEVATION_DEBOUNCE_MS)
  }

  /** Whether a pair of coordinates names the same spot as `place`, within the tolerance a
   * hand-typed decimal deserves — see SAME_PLACE_DEG. */
  private isSamePlace(place: { lat: number; lng: number }, lat: number, lng: number): boolean {
    return Math.abs(place.lat - lat) < SAME_PLACE_DEG && Math.abs(place.lng - lng) < SAME_PLACE_DEG
  }

  private async applyGroundElevation(lat: number, lng: number): Promise<void> {
    const token = ++this.groundElevationToken
    const source = dataSourceById(ELEVATION_SOURCES, this.chosenSourceId.get("elevation"))
    const ground = await new GroundElevation(source.create()).at(lat, lng)
    if (token !== this.groundElevationToken || ground === undefined) return
    this.groundElevationFor = { lat, lng }
    const heightAboveGround = Math.max(0, (this.numberOrUndefined(this.elevationInput.value) ?? 0) - (this.groundElevationM ?? 0))
    this.groundElevationM = Math.round(ground)
    // A stated altitude above the sea does not move with the ground found under it: added to it, Arnold's 2,804 m became 3,335.
    const altitudeM = this.ufoElement.sighting.observerTrack.getInterpolatedPoseAt(this.ufoElement.currentTime)?.altitudeM
    this.syncElevationField(heightAboveGround, altitudeM)
    // What the altitude shown stands on is the ground just found.
    this.witnessErrorView.refreshFields()
    // The pose is unchanged, and not written again: it keeps a height above the ground, which the field now shows measured from
    // the sea, the same height. Written back through updateObserver, the whole pose was read off the fields at the playhead, rounded,
    // as a keyframe nobody typed — and after an undo, a change of the recording that the history did not hold.
  }

  /** The altitude above the sea the observer gave at the playhead, if they gave one (see ObserverPose.altitudeM). */
  private statedAltitudeM(): number | undefined {
    return this.ufoElement.sighting.observerTrack.getInterpolatedPoseAt(this.ufoElement.currentTime)?.altitudeM
  }

  /**
   * What the Altitude field shows stands on while no altitude above the sea was given: the ground's height at the observer's coordinates,
   * from the relief model picked, plus their height above it. Worked out, so "derived" at best, and named after the model it was read in.
   */
  private altitudeDerivation(): BasisEntry | undefined {
    const ground = this.groundElevationM
    if (ground === undefined || this.statedAltitudeM() !== undefined || !this.messages) return undefined
    const source = dataSourceById(ELEVATION_SOURCES, this.chosenSourceId.get("elevation")).name
    const height = this.ufoElement.sighting.observerTrack.getInterpolatedPoseAt(this.ufoElement.currentTime)?.elevationM ?? 0
    const lang = this.placeSearchLanguage
    return {
      basis: "derived",
      rationale: this.messages.altitudeDerived.replace("{ground}", QuantityElement.say(ground, "m", 0, lang)).replace("{source}", source)
        .replace("{height}", QuantityElement.say(height, "m", 0, lang)),
      source: { tool: source }
    }
  }

  /** Shows `heightAboveGroundM` as what it is in the world: an altitude above sea level, floored at
   * the ground the observer is standing on. */
  private syncElevationField(heightAboveGroundM: number, altitudeM?: number): void {
    const ground = this.groundElevationM
    // A stated altitude above the sea is shown as it is (see ObserverPose.altitudeM).
    this.elevationInput.value = String(Math.round(altitudeM ?? (ground ?? 0) + heightAboveGroundM))
    this.elevationInput.min = ground === undefined ? "" : String(ground)
    this.elevationInput.title = ground === undefined ? "" : this.messages.altitudeAboveSeaLevel
    // Where the ground is, said only when the observer stands above it: at ground level, the altitude says it already.
    this.groundElevationOutput.textContent =
      ground === undefined || Math.round(heightAboveGroundM) === 0 ? "" : this.messages.groundAt.replace("{m}", QuantityElement.say(ground, "m"))
  }

  /** A freshly loaded recording is somewhere else: until its own ground height resolves, the
   * Altitude field is a plain height above the local ground again, rather than one measured from a
   * sea level the previous sighting's mountains defined. */
  private syncGroundElevationField(): void {
    this.groundElevationToken++
    clearTimeout(this.groundElevationTimer)
    this.groundElevationM = undefined
    this.groundElevationFor = undefined
    const start = resolveObserverPoseAt(this.ufoElement.sighting, 0)
    this.syncElevationField(start?.elevationM ?? 0, start?.altitudeM)
    this.scheduleGroundElevation()
  }

  private syncPlaceNameField(): void {
    const place = this.ufoElement.sighting.event.place?.[0]
    const name = place?.name ?? ""
    this.placeNameInput.value = name
    this.placeNameInput.title = name
    this.placeSaidInput.value = this.said.read(this.ufoElement.sighting.event.placeSaid) ?? ""
    // A loaded recording's name already describes its own coordinates — that pairing is what the
    // file states, and re-deriving it would only replace the author's wording with a gazetteer's.
    this.namedCoordinates = place && name ? { lat: place.lat, lng: place.lng } : undefined
    this.namedStart = this.namedCoordinates && this.plantingCentre()
    this.placeMatches = []
    this.placeMatchRow.hidden = true
    this.placeStatusText.textContent = ""
  }

  private syncObserverMetadataFields(): void {
    this.witnessErrorView?.refresh()
    const sighting = this.ufoElement.sighting
    this.observerIdInput.value = sighting.observer?.id ?? ""
    this.observerTitleInput.value = this.said.read(sighting.observer?.title) ?? ""
    this.observerLastNameInput.value = sighting.observer?.lastName ?? ""
    this.observerFirstNamesInput.value = sighting.observer?.firstNames?.join(", ") ?? ""
    this.observerList.rename(SightingEditorElement.OBSERVER_PRINCIPAL, this.principalObserverLabel())
    this.sightingIdInput.value = sighting.id ?? ""
    this.observerAgeInput.value = sighting.account?.observerAgeYears?.toString() ?? ""
    this.birthDate.setPrecise(EdtfDateField.opensPreciseDate(sighting.account?.observerBirth))
    this.perceptionSettings.values = sighting.account?.observerPerception ?? {}
    this.birth = sighting.account?.observerBirth
    this.birthDate.time = this.birth
    this.observerOccupationInput.value = this.said.read(sighting.account?.observerOccupation) ?? ""
    this.accountSourceSelect.value = sighting.account?.source ?? ""
    this.accountUrlInput.value = sighting.sources?.[0]?.url ?? ""
    this.accountFollowedUpSelect.value =
      sighting.account?.followedUp === undefined ? "" : sighting.account.followedUp ? "yes" : "no"
    this.evaluationFields.show(sighting.account)
    this.descriptionInput.value = this.said.read(sighting.event.description) ?? ""
    this.showTags()
    this.instrumentSelect.value = sighting.instrument.id
    this.swayInput.value = sighting.sway?.toString() ?? ""
    const lens = sighting.lens
    this.lensGlassSelect.value = lens?.glass ?? ""
    this.lensDropsInput.value = lens?.drops?.toString() ?? ""
    this.lensCondensationInput.value = lens?.condensation?.toString() ?? ""
    this.lensDirtInput.value = lens?.dirt?.toString() ?? ""
    this.lensShelteredInput.checked = lens?.sheltered === true
    this.syncSkySourcesInput()
    this.renderPlaceMeshHides()
    this.lightPollutionInput.value = sighting.lightPollution?.toString() ?? ""
  }

  /** Hide the controls only. Earlier deposits still melt when the weather changes. */
  private showPrecipitationFields(): void {
    const type = this.precipitationTypeSelect.value
    const dry = type === "none"
    const impacts = type === "rain" || type === "hail"
    const fields = this.precipitationDetails
    this.precipitationIntensityInput.parentElement!.hidden = dry
    fields.precipitationSize.parentElement!.hidden = dry
    fields.precipitationBounce.parentElement!.hidden = !impacts
    this.stormInput.parentElement!.hidden = !impacts
    fields.puddles.parentElement!.hidden = dry
    fields.puddleEvaporation.parentElement!.hidden = dry
    for (const field of [fields.snowCover, fields.snowAccumulation, fields.snowMelt]) {
      field.parentElement!.hidden = type !== "snow"
    }
    for (const field of [fields.hailCover, fields.hailAccumulation, fields.hailMelt]) {
      field.parentElement!.hidden = type !== "hail"
    }
  }

  /** Keeps the weather toolbar honest as the playhead moves or a different keyframe region is
   * scrubbed to — same role/timing and the same playing-state bailout as syncObserverFromTimeline
   * (merely scrubbing must never itself write a keyframe). Reads resolveWeatherAt (interpolated,
   * not hold-last) so the fields reflect what a observer would actually have reported *between* two
   * weather keyframes, matching what SceneElement itself renders at that instant — it already
   * falls back through the legacy static sighting.weather, then DEFAULT_WEATHER, when the track
   * has no keyframes at all yet (e.g. a sighting loaded from older data, or before the very first
   * weather edit).
   *
   * Skips whichever field currently has focus — same "don't fight active typing/dragging"
   * reasoning as syncObserverFromTimeline's own doc comment. */
  private syncWeatherFromTimeline(): void {
    this.cloudEditor?.sync()
    if (this.ufoElement.playbackState === "playing") return
    const weather = resolveWeatherAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    const active = this.shadow.activeElement
    if (active !== this.cloudCoverInput) this.cloudCoverInput.value = String(weather.cloudCover)
    if (active !== this.highCloudCoverInput) this.highCloudCoverInput.value = String(weather.highCloudCover ?? 0)
    if (active !== this.iceCrystalAlignmentInput) {
      this.iceCrystalAlignmentInput.value = String(weather.iceCrystalAlignment ?? DEFAULT_ICE_CRYSTAL_ALIGNMENT)
    }
    if (active !== this.rareIceCrystalsInput) {
      this.rareIceCrystalsInput.value = String(weather.rareIceCrystals ?? DEFAULT_RARE_ICE_CRYSTALS)
    }
    if (active !== this.cloudDarknessInput) this.cloudDarknessInput.value = String(weather.cloudDarkness)
    if (active !== this.cloudBaseInput) this.cloudBaseInput.value = weather.cloudBaseM === undefined ? "" : String(weather.cloudBaseM)
    if (active !== this.precipitationTypeSelect) this.precipitationTypeSelect.value = weather.precipitationType
    if (active !== this.precipitationIntensityInput) {
      this.precipitationIntensityInput.value = String(weather.precipitationIntensity)
    }
    const { precipitationSize, precipitationBounce, puddles, snowAccumulation, hailAccumulation } = this.precipitationDetails
    for (const key of GROUND_SETTINGS) {
      const field = this.precipitationDetails[key]
      if (active === field) continue
      const fallback = field === snowAccumulation ? DEFAULT_SNOW_ACCUMULATION : field === hailAccumulation ? DEFAULT_HAIL_ACCUMULATION : 0
      field.value = String(weather[key] ?? fallback)
    }
    this.showPrecipitationFields()
    if (active !== precipitationSize) precipitationSize.value = String(weather.precipitationSize ?? DEFAULT_PRECIPITATION_SIZE)
    if (active !== precipitationBounce) precipitationBounce.value = String(weather.precipitationBounce ?? DEFAULT_PRECIPITATION_BOUNCE)
    if (active !== puddles) puddles.value = String(puddleCoverage(weather))
    // To the fields' own steps (a degree, half a metre per second): between two hourly rows the
    // track holds a blend to sixteen decimals, which is not a thing to show in a field for typing.
    if (active !== this.windDirectionInput) this.windDirectionInput.value = String(Math.round(weather.windDirectionDeg))
    if (active !== this.windSpeedInput) this.windSpeedInput.value = String(Math.round(weather.windSpeed * 2) / 2)
    if (active !== this.stormInput) this.stormInput.checked = weather.storm
  }

  /** Keeps the lat/lng/heading/pitch fields honest as the playhead moves or a different keyframe
   * region is scrubbed to — same role and the same playing-state bailout as
   * syncAppearanceFromTimeline (merely scrubbing must never itself write a keyframe). Reads
   * getInterpolatedPoseAt (not hold-last) so the fields reflect what a observer would see *between*
   * two observer keyframes, matching what SceneElement itself renders at that instant. Falls back
   * to the legacy static event.place when the track has no keyframes at all yet (e.g. a sighting
   * loaded from older data, or before the very first observer edit), mirroring
   * resolveObserverPoseAt's own precedence.
   *
   * Skips whichever field currently has focus: updateObserver() itself triggers this same resync
   * synchronously on every keystroke (input -> addKeyframe -> refresh() -> timeupdate), and
   * overwriting the field being typed into with its own just-parsed round-tripped value (e.g.
   * "43." -> Number -> 43 -> "43") silently ate the decimal point on every keystroke, making it
   * impossible to ever type a fractional lat/lng. The field the user is actively editing is always
   * exactly what they typed; only the *other*, not-currently-focused fields need resyncing here. */
  private syncObserverFromTimeline(): void {
    if (this.ufoElement.playbackState === "playing") return
    this.syncStreetSearchAvailability()
    const sighting = this.ufoElement.sighting
    const pose = sighting.observerTrack.getInterpolatedPoseAt(this.ufoElement.currentTime)
    const location = sighting.event.place?.[0]
    const active = this.shadow.activeElement
    if (active !== this.latInput) {
      this.latInput.value = pose?.lat !== undefined ? String(pose.lat) : location ? String(location.lat) : ""
    }
    if (active !== this.lngInput) {
      this.lngInput.value = pose?.lng !== undefined ? String(pose.lng) : location ? String(location.lng) : ""
    }
    this.syncObserverPosition()
    // Rounded for exactly the reason the decor's own fields are (see rounded()): a gaze read back
    // from an interpolated trajectory is a float, and printing it raw fills the field with sixteen
    // digits — "312.7835073245701" in a box asking for degrees.
    if (active !== this.headingInput) {
      this.headingInput.value = pose?.headingDeg !== undefined ? String(this.rounded(pose.headingDeg)) : ""
    }
    this.refreshHeadingPoint()
    if (active !== this.pitchInput) {
      this.pitchInput.value = String(this.rounded(pose?.pitchDeg ?? 0))
      this.rollInput.value = String(this.rounded(pose?.rollDeg ?? 0))
    }
    if (active !== this.elevationInput) {
      // The pose stores a height above the local ground; the field shows an altitude above sea
      // level — see syncElevationField.
      this.syncElevationField(pose?.elevationM ?? 0, pose?.altitudeM)
    }
  }

  /** The UFO's appearance (shape preset, color, transparency, halo) used for the next recording. */
  get appearance(): Appearance {
    return { ...this.currentAppearance }
  }

  set appearance(appearance: Partial<Appearance>) {
    this.setAppearance(appearance)
  }

  private setAppearance(appearance: Partial<Appearance>): void {
    // A preset button click sets `presetId` — that's the one case actually meant to swap the
    // shape's own kind/geometry (see buildAppearanceShape's own doc comment on why this matters).
    const changingPreset = "presetId" in appearance
    this.currentAppearance = { ...this.currentAppearance, ...appearance }
    // While actively recording, a toolbar change only seeds the *next* take (unchanged,
    // pre-existing behavior) — the in-flight shapePrototype stays frozen for this take's
    // duration. While playing, the playhead is a moving target, not a specific instant to
    // edit — editing here would just get stomped by the next timeupdate-driven resync.
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    // With no shape yet, it is the next one's appearance (+ or a recording): a colour picked in an
    // empty recording is not a shape drawn.
    if (!this.ufoElement.sighting.timeline.sourceIds.includes(this.currentSourceId)) return
    this.applyAppearanceAtPlayhead(undefined, changingPreset)
  }

  /** Writes (or updates) a keyframe for the current source at the exact instant the seek bar
   * is scrubbed to, so a post-hoc appearance edit — not just a live recording sample —
   * actually persists into the timeline. `bounds` lets addShape() stagger a brand-new
   * shape's starting position instead of stacking it on an existing one. `changingPreset`
   * defaults to true (full rebuild) since every other caller (initial keyframe, addShape) has no
   * existing shape to preserve geometry from anyway — see buildAppearanceShape. */
  private applyAppearanceAtPlayhead(bounds?: ShapeBounds, changingPreset = true): void {
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    const existing = timeline.getInterpolatedShapeAt(t, this.currentSourceId)
    const shape = this.buildAppearanceShape(bounds ?? existing?.bounds ?? this.defaultBounds(), existing, changingPreset)
    this.commitShapes(t, [{ sourceId: this.currentSourceId, shape }])
    this.ufoElement.refresh()
  }

  /** `changingPreset` (only ever false from setAppearance's own color/transparency/haloScale
   * inputs, never a preset-button click) skips createShape entirely and just overlays the new
   * appearance fields onto `preserve` as-is — real bug this fixes: createShape ALWAYS rebuilds
   * kind/points fresh from SHAPE_PRESETS[presetId], so a plain color edit on a polygon that had
   * been custom-reshaped (vertices dragged/added/deleted via ShapeHandles, see
   * SightingEditorElement.addVertexAtContextMenu/deleteVertexAtContextMenu/onDragPointerMove's
   * "vertex" case) silently snapped it back to that preset's own default starting geometry every
   * time, discarding the edit. A real preset-button click (changingPreset=true) still rebuilds via
   * createShape as before — that IS meant to replace kind/points — carrying forward angle/title/
   * selected from whatever shape was already there either way, so switching presets can't
   * silently erase an existing rotation or title. */
  private buildAppearanceShape(bounds: ShapeBounds, preserve?: Shape, changingPreset = true): Shape {
    if (preserve && !changingPreset) {
      return {
        ...preserve,
        color: this.currentAppearance.color,
        transparency: this.currentAppearance.transparency,
        haloScale: this.currentAppearance.haloScale,
        blur: this.currentAppearance.blur,
        brightness: this.currentAppearance.brightness
      }
    }
    const shape = createShape(bounds, this.currentAppearance)
    return preserve ? { ...shape, angle: preserve.angle, title: preserve.title, selected: preserve.selected } : shape
  }

  /** Runs everything that depends on {currentSourceId, currentTime}: resyncs the appearance
   * toolbar and drives the canvas-native selection highlight on the nested ufo element. */
  private isGroupOpen(tab: HTMLButtonElement): boolean {
    return tab.getAttribute("aria-expanded") === "true"
  }

  /**
   * Opens one group and closes every other one.
   *
   * Exclusive rather than a free-for-all of independent toggles, and that's the whole point of the
   * strip: eight panels open at once is the 1210px-tall form this replaced, with the render pushed
   * below the fold and the impact of an edit invisible at the moment it's made. One open panel
   * (the tallest, Location, is 180px once Decor is split out of it) keeps the canvas on screen on
   * a laptop and within one scroll of it on a phone. Comparing two groups isn't lost — what's set
   * everywhere else stays readable in the summary under the render, which is why that summary is
   * what makes this restriction affordable.
   */
  private toggleGroup(tab: HTMLButtonElement, open: boolean): void {
    // A section opened by the author, or by a caller sending them there, is not overruled by an assessment arriving later.
    this.sectionChosen = true
    this.opensMostLacking = false
    this.cloudEditor?.stopManipulation()
    for (const [index, candidate] of this.groupTabs.entries()) {
      const nowOpen = candidate === tab && open
      candidate.setAttribute("aria-expanded", String(nowOpen))
      this.groupPanels[index].hidden = !nowOpen
    }
    // The chips scroll sideways: the one opened is brought into the strip's view, centred, rather than left past its edge.
    if (open) {
      const strip = tab.parentElement!.getBoundingClientRect()
      const chip = tab.getBoundingClientRect()
      if (chip.left < strip.left || chip.right > strip.right) tab.parentElement!.scrollLeft += chip.left - strip.left - (strip.width - chip.width) / 2
    }
    if (open && tab.getAttribute("aria-controls") === "group-decor") {
      const listed = this.decorList.value
      if (listed !== "" && listed !== this.currentDecorId) this.selectDecor(listed)
    }
    if (open && tab.getAttribute("aria-controls") === "group-observer" && this.observerShown !== SightingEditorElement.OBSERVER_PRINCIPAL) this.selectDecor(this.observerShown)
    // What the parts of the Sky group say they can do depends on the place, which another group may just have given; and the part open
    // is built the first time the group opens.
    if (open && tab.getAttribute("aria-controls") === "group-weather") this.syncSkyParts()
    // The candidates read the account, the place and the time as they stand now, which another section may just have changed.
    // After the tab is drawn: the first search of a recording takes a second and more (Saint-Lô 1.4 s), the tab showing meanwhile.
    if (open && tab.getAttribute("aria-controls") === "group-observation") requestAnimationFrame(() => setTimeout(() => this.candidatesView?.refresh(), 0))
    this.placeDecorItem()
    this.syncCanvasMode()
    this.refreshTimelineMarks()
    // What a fold holds back depends on what the form shows, which the last edit may have changed (an instrument picked).
    if (open) this.sectionFolds.refresh()
    if (open && tab.getAttribute("aria-controls") === "group-file") {
      void this.loadFileEditor().then(() => {
        this.syncFileEditor(false)
        this.showFileItem(this.fileItemSelect.value)
      }, () => this.showFileNote(this.messages.importError, "error"))
    }
  }

  /**
   * The recording as text, in an editor loaded the first time the File group is opened: a chunk of
   * its own, since CodeMirror is the heaviest thing this component could carry and most authors
   * never leave the form (see SightingFileEditor, and loadBodyEditor for the same arrangement).
   */
  private loadFileEditor(): Promise<SightingFileEditor> {
    this.fileEditorLoading ??= (async () => {
      this.showFileNote(this.messages.fileLoading)
      try {
        const { SightingFileEditor } = await import("./SightingFileEditor.js")
        // What it starts from is the recording as it stood before the first touch, when there was one (see armHistory).
        this.historySnapshot ??= this.fileText()
        this.fileTextApplied = this.historySnapshot
        this.fileEditor = new SightingFileEditor(this.fileEditorHost, this.historySnapshot, text => this.onFileTextEdited(text),
          this.messages.fileEditorLabel, {
            baseline: this.touched ? this.savedFileText : this.fileText(), phrases: this.messages.fileSearchPhrases, language: this.language,
            caretMoved: path => this.onFileCaret(path)
          })
        return this.fileEditor
      } catch (error) {
        // Not remembered: opening the group again is a second try.
        this.fileEditorLoading = undefined
        throw error
      } finally {
        this.showFileNote(undefined)
      }
    })()
    return this.fileEditorLoading
  }

  /** Whether the text is on show: the only time the text and the picture follow each other, and the only time anything is worked out for it. */
  private fileSyncActive(): boolean {
    return this.fileEditor !== undefined && this.isGroupIdOpen("group-file")
  }

  /** What the File group's caret or selection is in, framed on the picture: a decor object or a shape. */
  private fileFocus?: "decor" | "shape"
  private caretTimer?: ReturnType<typeof setTimeout>
  /** Set while the picture is being told what the text's caret is in, so that it does not tell the text. */
  private followingCaret = false

  /** The author moved the caret in the text: the picture follows, once it has stopped for a moment. */
  private onFileCaret(path: JsonPath): void {
    clearTimeout(this.caretTimer)
    this.caretTimer = setTimeout(() => this.focusFromFile(path), 120)
  }

  private focusFromFile(path: JsonPath): void {
    if (!this.fileSyncActive()) return
    const sighting = this.ufoElement.sighting
    this.followingCaret = true
    try {
      const decor = path[0] === "decor" && typeof path[1] === "number" ? sighting.decor[path[1]] : undefined
      if (decor !== undefined) {
        this.fileFocus = "decor"
        this.selectDecor(decor.id)
        return
      }
      const shape = path[0] === "timeline" && path[1] === "keyframes" && typeof path[2] === "number" && path[3] === "shapes" && typeof path[4] === "number"
        ? sighting.timeline.allKeyframes[path[2]]?.shapes[path[4]] : undefined
      if (shape !== undefined) {
        this.fileFocus = "shape"
        this.selectUnit(shape.sourceId)
        this.syncCanvasMode()
        this.ufoElement.refresh()
        return
      }
      this.fileFocus = undefined
      this.syncCanvasMode()
      this.ufoElement.refresh()
    } finally {
      this.followingCaret = false
    }
  }

  /** What the picture selected is shown in the text, when the text is on show: its lines selected and scrolled into view. */
  private showInFile(path: JsonPath | undefined): void {
    if (this.followingCaret || path === undefined || !this.fileSyncActive()) return
    this.fileEditor!.reveal(path)
  }

  /** Where a body of the interpretation is in the text, read off the text itself (the model keeps it apart from the recording's own). */
  private bodyPath(id: string): JsonPath | undefined {
    try {
      // Through the wrappers of what says on what it rests as a whole ({ value, basis }): the interpretation, its list of bodies, a body.
      const path: (string | number)[] = ["interpretation"]
      const within = (json: unknown, at: (string | number)[]): unknown => {
        for (; Provenance.isWrapper(json); json = json.value) at.push("value")
        return json
      }
      const interpretation = within((JSON.parse(this.fileEditor!.text) as { interpretation?: unknown }).interpretation, path) as { bodies?: unknown } | undefined
      path.push("bodies")
      const bodies = within(interpretation?.bodies, path)
      const index = Array.isArray(bodies) ? bodies.findIndex(body => (within(body, []) as { id?: string } | undefined)?.id === id) : -1
      return index >= 0 ? [...path, index] : undefined
    } catch {
      return undefined
    }
  }

  /** Where a shape first stands in the text: the first keyframe that has it. */
  private shapePath(sourceId: string): JsonPath | undefined {
    const keyframes = this.ufoElement.sighting.timeline.allKeyframes
    for (const [k, keyframe] of keyframes.entries()) {
      const j = keyframe.shapes.findIndex(state => state.sourceId === sourceId)
      if (j >= 0) return ["timeline", "keyframes", k, "shapes", j]
    }
    return undefined
  }

  private showFileNote(text: string | undefined, kind: "info" | "error" = "info"): void {
    MessageStyle.show(this.fileNote, text, kind)
  }

  /**
   * What the file would be if saved now — the same text Export writes: the recording's own file, without what it keeps in annexes beside
   * it (its surveyed scenery, say), which the scene reads from there and this text does not hold (see RecordingSections).
   */
  private fileText(): string {
    return this.writtenText(this.ownJson(this.sightingData))
  }

  /** `json` as the recording's own file holds it: what its sections kept in annexes hold taken out (see RecordingSections.strip). */
  private ownJson(json: SightingRecordingJson): SightingRecordingJson {
    const own = { ...json } as unknown as Record<string, unknown>
    for (const name of RecordingSections.NAMES) {
      if (this.ufoElement.sighting.snapshots?.[name]?.src !== undefined) RecordingSections.strip(name, own)
    }
    return own as unknown as SightingRecordingJson
  }

  /** The recording's own file `json`, with what its annexes hold put back from the recording in memory: what the scene plays. */
  private withAnnexed(json: Record<string, unknown>): Record<string, unknown> {
    const snapshots = json.snapshots as Record<string, { src?: string } | undefined> | undefined
    const current = this.sightingData as unknown as Record<string, unknown>
    for (const name of RecordingSections.NAMES) {
      // A text that holds them itself (one given whole, an older text of the history) says them.
      const given = RecordingSections.taken(name, json)
      if (snapshots?.[name]?.src === undefined || Object.values(given).some(value => !Array.isArray(value) || value.length > 0)) continue
      RecordingSections.put(name, json, RecordingSections.taken(name, current))
    }
    return json
  }

  /** `json`, this recording's (its keyframes in step with the timeline in memory), as its file is written: see keyframesWritten. */
  private writtenText(json: SightingRecordingJson): string {
    const written = this.keyframesWritten()
    return RecordingText.of(json, written, written === "thin" ? SightingShapes.derivable(this.ufoElement.sighting) : undefined)
  }

  /** How the recording's text writes its keyframes, in the File group and in the file saved (see RecordingText.of). */
  private keyframesWritten(): "thin" | "whole" {
    return this.wholeKeyframesInput.checked ? "whole" : "thin"
  }

  /** Where the choice is kept in this browser: a preference of the reader's, like a model picked. */
  private static readonly WHOLE_KEYFRAMES_STORAGE = "rr0-sighting-editor.whole-keyframes"

  /**
   * Writes the keyframes the other way: the text below, and what it is compared with to tell what changed since the recording was
   * saved, both rewritten. The history of Undo is a history of texts written the first way, and starts afresh.
   */
  private setKeyframesWritten(): void {
    try {
      if (this.wholeKeyframesInput.checked) localStorage.setItem(SightingEditorElement.WHOLE_KEYFRAMES_STORAGE, "true")
      else localStorage.removeItem(SightingEditorElement.WHOLE_KEYFRAMES_STORAGE)
    } catch {
      // Private browsing, a blocked origin: the choice holds for this session.
    }
    if (this.baseline) {
      // Loaded as the recording itself was, so that it is written as it is: thin, what loading draws again is left out of it too.
      const saved = fromSightingJson(JSON.parse(this.baseline) as SightingRecordingJson)
      const written = this.keyframesWritten()
      this.baseline = RecordingText.of(this.ownJson(toSightingJson(saved)), written, written === "thin" ? SightingShapes.derivable(saved) : undefined)
      this.savedFileText = this.baseline
    }
    this.resetHistory()
  }


  /**
   * Form to text. Held back while the author is typing in the text (the form is then following the
   * text, and rewriting it under their caret would undo what they are doing), and spaced out
   * otherwise: every frame of playback ends here, and a recording is hundreds of lines.
   */
  private scheduleFileSync(): void {
    if (this.fileEditor === undefined || this.fileSyncTimer !== undefined || !this.isGroupIdOpen("group-file")) return
    this.fileSyncTimer = setTimeout(() => {
      this.fileSyncTimer = undefined
      this.syncFileEditor()
    }, 250)
  }

  /** `show`: whether to show where the text changed — not when it is being brought up to date as it opens, or respelled after the author's typing, which are no edit of the picture's or the form's. */
  private syncFileEditor(show = true): void {
    const editor = this.fileEditor
    if (editor === undefined || !this.isGroupIdOpen("group-file") || editor.focused) return
    // After an undo or a redo the text holds what the history gave back, and the form is what that text made: rewriting
    // the text in the form's spelling would be a new step in the history, and end the redo.
    if (this.historyAnswering) return
    // A text left broken is the author's draft, not stale: the form has nothing to say about it. Only a text the author typed or a step of
    // the history gave back can be one: what the form wrote is JSON, and is not read back to be sure (it is fourteen million characters).
    if (editor.edited) {
      try {
        JSON.parse(editor.text)
      } catch {
        return
      }
    }
    editor.replaceText(this.fileText(), show)
    this.fileTextApplied = editor.text
  }

  /** Text to form: a text that parses is the recording, a text that does not is left alone (the
   * editor marks the line) and the form keeps the last recording that was valid. */
  private onFileTextEdited(text: string): void {
    // What was typed in the text is already a step of the text editor's own history: the buttons say so now,
    // not only when the form is next touched (which is when they used to be told, so Undo stayed grey).
    this.syncHistoryButtons()
    clearTimeout(this.fileApplyTimer)
    this.fileApplyTimer = setTimeout(() => this.applyFileText(text), 500)
  }

  /** `history`: the text is one an undo or a redo gave back, which is no edit of the author's to ask about (see stepHistory). */
  private applyFileText(text: string, history = false): void {
    this.fileApplyTimer = undefined
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      return
    }
    if (typeof json !== "object" || json === null || Array.isArray(json)) return
    // The weather the text says, before what the annexes hold is put back: what the text said the last time is the file's too.
    const typedWeather = JSON.stringify((json as SightingRecordingJson).weatherTrack)
    json = this.withAnnexed(json as Record<string, unknown>)
    // What the author typed may say again what the form says. A step of the history never does: it gives back another text, and
    // two writes of fourteen million characters were not spent to be told so.
    if (!history && JSON.stringify(json) === JSON.stringify(this.sightingData)) return
    const playhead = this.ufoElement.currentTime
    // The weather is the author's edit when the TEXT's weather is not what the text said the last time it was in step with the
    // form: compared with the form's own, it differed for reasons that were not theirs (a lookup answered while they typed,
    // a figure the form spells another way), and each of those asked what they meant by an edit of something else.
    const weatherEdited = !history && this.fileTextApplied !== undefined
      && typedWeather !== JSON.stringify(SightingEditorElement.weatherOf(this.fileTextApplied))
    const previousWeather = { track: this.sightingData.weatherTrack, source: this.sightingData.weatherSource }
    // The text edited is not a recording loaded: what the recording was when it was loaded or exported stays what the
    // changes are changed from, and the author has done something.
    this.applyingFileText = true
    try {
      this.sightingData = json as SightingRecordingJson
      this.touched = true
      this.ufoElement.currentTime = playhead
      // A weather the author wrote in the text, where it is read dynamically from a record: that is theirs to say they mean (see
      // askAboutWeather) — the lookup must not give the record's back in its place, which is what happened to a cloud cover
      // edited in the text a moment after it was applied. Where no record owns it, it is theirs without asking.
      if (weatherEdited && !this.restoringWeather && this.weatherFromRecords) {
        const source = this.ufoElement.sighting.weatherSource
        if (source === undefined) {
          this.weatherFromRecords = false
          this.cancelWeatherLookup()
          this.syncWeatherSourceState()
        } else if (WEATHER_SOURCES.some(known => known.id === source.id)) {
          this.askAboutWeather(previousWeather, source.name ?? source.id)
        }
      }
      this.showFileNote(undefined)
      // The history already holds this text (it is what typing in it, or an undo, made): not a change to write in.
      this.historySnapshot = this.fileText()
      this.dispatchEvent(new CustomEvent("recordingedit"))
    } catch (error) {
      this.showFileNote(error instanceof FormatVersionError ? error.said(this.messages.formatVersionError) : this.messages.importErrorMalformed, "error")
      this.fileTextApplied = text
    } finally {
      this.applyingFileText = false
    }
  }

  /** What the text last in step with the recording said, to tell what the author changed in it. */
  private fileTextApplied?: string

  private static weatherOf(text: string): unknown {
    try {
      return (JSON.parse(text) as SightingRecordingJson).weatherTrack
    } catch {
      return undefined
    }
  }

  /** What the weather was before an edit of the text that touched a record's, while the author has not said what they mean by it. */
  private pendingWeatherEdit?: { track: SightingRecordingJson["weatherTrack"], source: SightingRecordingJson["weatherSource"] }
  private restoringWeather = false

  /**
   * The text was edited where the weather is read dynamically from a record: said, so that the author knows what they did, not
   * assumed either way. The edit stands meanwhile, and no lookup runs over it. Not a dialog (see the editor's rule on native ones,
   * which return false in a pane): a line above the text with its two answers, which the text goes on being edited under.
   */
  private askAboutWeather(previous: NonNullable<typeof this.pendingWeatherEdit>, source: string): void {
    this.cancelWeatherLookup()
    this.pendingWeatherEdit = previous
    this.shadow.getElementById("file-ask-text")!.textContent = this.messages.weatherEditedAsk.replaceAll("{source}", source)
    this.shadow.getElementById("file-ask-stop")!.textContent = this.messages.weatherEditedStop
    this.shadow.getElementById("file-ask-keep")!.textContent = this.messages.weatherEditedKeep
    // As the share dialog is opened (see SightingElement.share): where there is no modal, it is shown all the same.
    if (typeof this.fileAsk.showModal === "function") this.fileAsk.showModal()
    else this.fileAsk.setAttribute("open", "")
  }

  private closeFileAsk(): void {
    if (typeof this.fileAsk.close === "function") this.fileAsk.close()
    else this.fileAsk.removeAttribute("open")
  }

  /** The author means it: the weather is theirs, no longer read from the record. */
  private stopReadingWeather(): void {
    this.pendingWeatherEdit = undefined
    this.closeFileAsk()
    this.weatherFromRecords = false
    this.cancelWeatherLookup()
    this.ufoElement.sighting.weatherSource = undefined
    this.syncWeatherSourceState()
    this.ufoElement.refresh()
    this.syncFileEditor(false)
  }

  /** The record keeps the weather: what was edited goes back to what was read. */
  private keepReadingWeather(): void {
    const previous = this.pendingWeatherEdit
    this.pendingWeatherEdit = undefined
    this.closeFileAsk()
    if (previous === undefined) return
    this.restoringWeather = true
    try {
      this.applyFileText(JSON.stringify({ ...this.sightingData, weatherTrack: previous.track, weatherSource: previous.source }))
    } finally {
      this.restoringWeather = false
    }
    this.syncFileEditor(false)
  }

  /** Set while the text the author edited is made the recording, which is not a recording loaded (see markClean). */
  private applyingFileText = false

  /** Set while a draft is patched into the recording: an edit of it, which keeps its history (see the sightingData setter). */
  private patchingDraft = false

  /** Leaving the text: what was typed is applied at once, and the text takes the form's own
   * spelling of it (key order, what the model drops), so that it never disagrees with Export. */
  private leaveFileEditor(): void {
    const editor = this.fileEditor
    if (editor === undefined) return
    if (this.fileApplyTimer !== undefined) {
      clearTimeout(this.fileApplyTimer)
      this.applyFileText(editor.text)
    }
    setTimeout(() => this.syncFileEditor(false), 0)
  }

  /**
   * The marks under the playback bar: the keyframes of what the open group edits — the selected
   * shapes, the observer, the weather, the sound — or of all of them when the group edits none of
   * these, and the named moments always.
   *
   * The open group's own and not every track's: an author in the Weather group going back to change
   * a keyframe wants the weather's, and a bar ticked for every shape's every keyframe would bury them.
   */
  /** The fields whose edit the scene shows as it is made: the gaze, the field of view, the size, the look, the sky, a picture's opacity. */
  private static readonly SCENE_LINKED = ["heading", "pitch", "focalLength", "apparentWidth", "realWidth", "objectDistance", "color", "haloScale",
    "cloudCover", "windDirection", "windSpeed", "referenceOpacity"]

  /** Makes `id` the field whose setting the scene shows over itself, or none. */
  private setActiveSceneField(id: string | undefined): void {
    if (id === this.activeSceneField) return
    this.activeSceneField = id
    // A picture's opacity is seen on the picture: it is put on while its opacity is edited, and off again after if it was off.
    if (id === "referenceOpacity" && !this.ufoElement.referencesShown) {
      this.ufoElement.toggleReferences()
      this.referencesShownForField = true
    } else if (id !== "referenceOpacity" && this.referencesShownForField) {
      if (this.ufoElement.referencesShown) this.ufoElement.toggleReferences()
      this.referencesShownForField = false
    }
    this.refreshSceneField()
  }

  /**
   * Says over the scene which way it faces, as it is now drawn: with `heading`, that heading in degrees and the points of the compass on
   * the horizon; with `pitchDeg`, the horizon as the picture curves it and that elevation in degrees. What a drag of the view has changed,
   * and only that (see onCameraDragPointerMove), or what the field being typed sets (see refreshSceneField). Hovering the scene says
   * neither: the compass points were drawn at every pass of the pointer, over a scene that was only being looked at.
   */
  private showOrientation(headingDeg: number | undefined, pitchDeg: number | undefined): void {
    const shown = (value: number) => this.rounded(value).toLocaleString(this.language, { maximumFractionDigits: 1 })
    const pointAt = (azimuth: number) => this.sceneElement.horizonPointAt(azimuth)
    let heading: Parameters<SceneFieldOverlay["orientation"]>[0]
    if (headingDeg !== undefined) {
      const facing = ((headingDeg % 360) + 360) % 360
      const compass = SceneFieldOverlay.compass(pointAt, azimuth => this.naming.point(azimuth))
      heading = { label: this.messages.overlayHeading.replaceAll("{deg}", shown(facing)).replaceAll("{point}", this.naming.point(facing)), compass }
    }
    let horizon: Parameters<SceneFieldOverlay["orientation"]>[1]
    if (pitchDeg !== undefined) {
      const line = SceneFieldOverlay.horizonLine(pointAt)
      horizon = { line, label: this.messages.overlayHorizon.replaceAll("{deg}", shown(pitchDeg)) }
    }
    this.sceneFieldOverlay.orientation(heading, horizon)
  }

  /** Draws over the scene what the active field sets, as it stands at the playhead. */
  private refreshSceneField(): void {
    const overlay = this.sceneFieldOverlay
    if (!overlay) return
    const field = this.activeSceneField
    const sighting = this.ufoElement.sighting
    const t = this.ufoElement.currentTime
    const canvas = this.ufoElement.canvasElement
    const m = this.messages
    const number = (input: HTMLInputElement) => this.numberOrUndefined(input.value)
    const shown = (value: number | undefined, digits = 1) => value === undefined ? "?" : value.toLocaleString(this.language, { maximumFractionDigits: digits })
    if (field === "pitch") {
      this.showOrientation(undefined, number(this.pitchInput) ?? 0)
    } else if (field === "heading") {
      this.showOrientation(number(this.headingInput) ?? 0, undefined)
    } else if (field === "focalLength") {
      const fov = SightingShapes.fovOf(sighting, t)
      const projection = ImageProjection.of(sighting.instrument, canvas.height, fov)
      const width = 2 * projection.halfWidthAngleDeg(canvas.width / canvas.height)
      overlay.frame(m.overlayFov.replaceAll("{v}", shown(fov)).replaceAll("{h}", shown(width)))
    } else if (field === "apparentWidth" || field === "realWidth" || field === "objectDistance") {
      const shape = sighting.timeline.getInterpolatedShapeAt(t, this.currentSourceId)
      if (!shape) {
        overlay.hide()
        return
      }
      const b = shape.bounds
      // What the three fields say, those that say something: an unknown is left out rather than shown as a question mark.
      const width = number(this.apparentWidthInput)
      // In the units its fields are shown in (see QuantityInputElement).
      const label = [
        width === undefined ? undefined : `${shown(width, 1)}°`,
        this.inUnitShown(number(this.realWidthInput), "m", 1),
        this.inUnitShown(number(this.objectDistanceInput), "m", 0, "m km ft mi")
      ].filter(part => part !== undefined).join(" · ")
      overlay.measure((b.x + b.width / 2) / canvas.width, (b.y + b.height / 2) / canvas.height, (Math.max(b.width, b.height) * 1.3) / canvas.width, label)
    } else if (field === "windDirection" || field === "windSpeed") {
      const toward = number(this.windDirectionInput) ?? 0
      // Turned from where the observer faces, so "toward the right of the picture" reads as an arrow to the right.
      const bearing = toward - (number(this.headingInput) ?? 0)
      overlay.wind(bearing, m.overlayWind.replaceAll("{point}", this.naming.point(toward)).replaceAll("{speed}", this.inUnitShown(number(this.windSpeedInput) ?? 0, "m/s", 1)!))
    } else {
      overlay.hide()
    }
  }

  /**
   * The values whose error the studies measured, as this form shows them: when it began, how long it lasted, which way the observer
   * looked, how wide the shape looked (see WitnessErrorView); and the observer's own sections, after their perception.
   */
  private attachWitnessErrors(): void {
    const editor = this
    const sighting = () => this.ufoElement.sighting
    const t = () => this.ufoElement.currentTime
    const start = this.shadow.querySelector<HTMLElement>('rr0-date-input[name="obs-time"]')!
    this.witnessErrorView.attach({
      kind: "time", label: start.closest("label")!, input: start,
      path: () => sighting().event.time ? "time" : undefined,
      value: () => sighting().event.time?.hour !== undefined ? 0 : undefined
    })
    this.witnessErrorView.attach({
      kind: "duration", label: this.durationElement.closest("label")!, input: this.durationElement,
      path: () => sighting().event.durationSeconds !== undefined ? "durationSeconds" : undefined,
      value: () => sighting().event.durationSeconds
    })
    // The keyframe at or before the playhead holds the value shown: its path is where its basis is said.
    const before = (times: number[]) => {
      let index = -1
      times.forEach((at, i) => { if (at <= t()) index = i })
      return index === -1 && times.length > 0 ? 0 : index
    }
    // Where the pose shown is written: the observer's own keyframe at or before the playhead, or, when their track is what the events made
    // of them (and so is not written, see RecordingEvents.observerTrackIsExpanded), the last event of theirs by then that gives it (a
    // "look" at 110°). Saint-Lô's heading said a basis of a keyframe worked out from its look, never written: the basis was lost at saving.
    const posePath = (input: HTMLInputElement, field: string) => () => {
      if (input.value === "") return undefined
      if (RecordingEvents.observerTrackIsExpanded(sighting())) {
        let found = -1
        sighting().events?.forEach((event, i) => {
          if (event.who === "observer" && event.t <= t() && event.params !== undefined && field in event.params) found = i
        })
        return found === -1 ? undefined : `events.${found}.params.${field}`
      }
      const index = before(sighting().observerTrack.allKeyframes.map(keyframe => keyframe.t))
      return index === -1 ? undefined : `observerTrack.keyframes.${index}.pose.${field}`
    }
    // The picked shape's keyframe at or before the playhead, which holds the appearance and the size shown.
    const shapePath = (field: string, input?: HTMLInputElement) => () => {
      const keyframes = sighting().timeline.allKeyframes
      const holdings = keyframes.filter(keyframe => keyframe.shapes.some(state => state.sourceId === this.currentSourceId))
      const index = before(holdings.map(keyframe => keyframe.t))
      if (index === -1 || input?.value === "") return undefined
      const holding = holdings[index]
      const shape = holding.shapes.findIndex(state => state.sourceId === this.currentSourceId)
      // A look the shape does not hold (no rotation given) is not said: nothing to say a basis about, and the file would drop it.
      if ((holding.shapes[shape].shape as unknown as Record<string, unknown>)[field] === undefined) return undefined
      return `timeline.keyframes.${keyframes.indexOf(holding)}.shapes.${shape}.shape.${field}`
    }
    this.witnessErrorView.attach({
      kind: "heading", label: this.headingInput.closest("label")!, input: this.headingInput,
      path: posePath(this.headingInput, "headingDeg"),
      value: () => this.numberOrUndefined(this.headingInput.value)
    })
    this.witnessErrorView.attach({
      kind: "elevation", label: this.pitchInput.closest("label")!, input: this.pitchInput,
      path: posePath(this.pitchInput, "pitchDeg"),
      value: () => this.numberOrUndefined(this.pitchInput.value)
    })
    // An altitude above the sea the observer gave is said at its own field; otherwise the field shows the ground under them, from the relief,
    // plus their height above it, which is what is kept (see altitudeDerivation).
    this.witnessErrorView.attach({
      label: this.elevationInput.closest("label")!, input: this.elevationInput,
      path: () => posePath(this.elevationInput, this.statedAltitudeM() !== undefined ? "altitudeM" : "elevationM")(),
      derived: () => this.altitudeDerivation()
    })
    // Where the observer said they were, in their words: its basis, and the passage of an interview it comes from.
    this.witnessErrorView.attach({
      label: this.placeSaidInput.closest("label")!, input: this.placeSaidInput, masculine: true,
      path: () => this.ufoElement.sighting.event.placeSaid === undefined ? undefined : "place.said"
    })
    // The place found from them: "déduit" once a search has found it, "déclaré" when typed by hand (see sayPlaceFound).
    this.witnessErrorView.attach({
      label: this.placeNameInput.closest("label")!, input: this.placeNameInput, masculine: true,
      path: () => this.ufoElement.sighting.event.place?.[0]?.name === undefined ? undefined : "place.name"
    })
    this.witnessErrorView.attach({
      kind: "angularSize", label: this.apparentWidthInput.closest("label")!, input: this.apparentWidthInput,
      path: shapePath("angular", this.apparentWidthInput),
      value: () => this.numberOrUndefined(this.apparentWidthInput.value)
    })
    // What the witness said of the shape's look, whose error no study measured: its basis only, and the passage it comes from.
    const looks: [HTMLInputElement, string][] = [
      [this.colorInput, "color"], [this.transparencyInput, "transparency"], [this.haloScaleInput, "haloScale"],
      [this.brightnessInput, "brightness"], [this.blurInput, "blur"], [this.shapeRotationInput, "angle"]
    ]
    for (const [input, field] of looks) this.witnessErrorView.attach({ label: input.closest("label")!, input, path: shapePath(field) })
    // The stars between the lights is said of their group: its basis is the group's, found again by its id (see Provenance.follow).
    this.witnessErrorView.attach({
      label: this.starsBetweenRow, input: this.starsBetweenSelect,
      path: () => {
        const group = this.starsBetweenGroup()
        if (!group?.starsBetween) return undefined
        const index = (sighting().timeline.toJSON().groups ?? []).findIndex(written => written.id === group.id)
        return index === -1 ? undefined : `timeline.groups.${index}.starsBetween`
      }
    })
    const perception = this.shadow.getElementById("observerPerception")!.closest<HTMLElement>(".form-section")!
    this.witnessErrorView.placeObserverSections(perception)
    const candidates = document.createElement("div")
    candidates.className = "form-section candidates-section"
    // What a chip of the hypotheses leads to (see SightingHypotheses).
    candidates.id = SightingHypotheses.CANDIDATES_SECTION
    candidates.dataset.icon = "candidates"
    this.shadow.getElementById("group-observation")!.append(candidates)
    const label = (element: Element | null) => element?.closest<HTMLElement>("label") ?? undefined
    this.candidatesView = new CandidatesView({
      get sighting() { return editor.ufoElement.sighting },
      recordingText: () => this.fileText(),
      messages: () => this.messages.witnessError,
      model: () => this.witnessErrorView.errorModel,
      conditions: () => this.ufoElement.sighting.account?.conditions,
      start: () => {
        const event = this.ufoElement.sighting.event
        const place = event.place?.[0]
        if (!place || event.time?.year === undefined || event.time.hour === undefined) return undefined
        const date = sightingTimeToDate(event.time, place.lng, event.utcOffsetHours)
        return date ? { date, observer: { lat: place.lat, lng: place.lng, elevationM: this.groundElevationM ?? 0 }, utcOffsetHours: event.utcOffsetHours ?? Math.round(place.lng / 15) } : undefined
      },
      limitAt: sunAltitudeDeg => visibleMagnitudeLimit(sunAltitudeDeg, this.instrumentGain()),
      fieldLabels: () => ({ time: label(start), heading: label(this.headingInput), size: label(this.apparentWidthInput), duration: label(this.durationInput) }),
      sceneCard: () => this.shadow.querySelector<HTMLElement>(".scene-card")!,
      drawVariant: parameters => { this.sceneElement.variant = parameters },
      poher: version => this.poherLoaded(version),
      facts: () => this.poherFacts(),
      satellites: () => {
        const durationMs = (this.ufoElement.sighting.event.durationSeconds ?? 0) * 1000 || this.ufoElement.seekableDuration
        const passes = this.sceneElement.satellitePassesDuring(durationMs)
        return passes.length > 0 ? { passes, positionsAt: (date: Date) => this.sceneElement.satellitePositionsAt(date) } : undefined
      },
      burning: () => this.sceneElement.burningCandidates(),
      traffic: () => this.sceneElement.trafficCandidates(),
      interpretations: () => {
        const own = this.ufoElement.sighting.interpretation
        return [
          ...(own && (own.bodies.length > 0 || InterpretationKinds.computes(own, InterpretationRegistry.kinds()))
            ? [{ id: "own", label: this.said.read(own.title) ?? this.principalObserverLabel(), interpretation: own }] : []),
          ...this.readings
        ]
      },
      computed: interpretation => this.sceneElement.computedInterpretation(interpretation),
      starName: name => this.naming.star({ name }),
      projectionAt: (body, t) => this.sceneElement.bodyProjectionAt(body, t),
      variants: () => this.ufoElement.sighting.variants,
      keep: variant => this.editVariants(variants => [...variants, variant]),
      remove: index => this.editVariants(variants => variants.filter((_, i) => i !== index))
    }, candidates)
    // The same hypotheses weighed by Stéphane Baron's HVS protocol, for this observation, beside Poher's (see HvsElement): shown only
    // in a case that lists elements or hypotheses, which the case editor gives (see hvs).
    // A sub-section like the candidates': folded by its title, as every section of the editor is (see SectionFolds).
    HvsElement.register()
    const hvsSection = document.createElement("div")
    hvsSection.className = "form-section hvs-section"
    hvsSection.id = SightingHypotheses.HVS_SECTION
    hvsSection.dataset.icon = "candidates"
    hvsSection.hidden = true
    const hvsTitle = document.createElement("h3")
    hvsTitle.className = "section-title"
    this.hvsElement = document.createElement(HvsElement.TAG) as HvsElement
    this.hvsElement.frame = { section: hvsSection, title: hvsTitle }
    hvsSection.append(hvsTitle, this.hvsElement)
    this.shadow.getElementById("group-observation")!.append(hvsSection)
    this.hvsElement.show(this.hvsInput)
  }

  private hvsElement?: HvsElement
  private hvsInput?: HvsInput

  /**
   * The case this observation is of, for weighing its hypotheses by the HVS protocol (see HvsElement), in the case editor; undefined for
   * a recording alone or a reading.
   */
  set hvs(input: HvsInput | undefined) {
    this.hvsInput = input
    this.hvsElement?.show(input)
    if (this.isConnected) void this.runHypotheses()
  }

  /** Draws the HVS weighing again, the case having changed in what it says of it (a choice of readings). */
  redrawHvs(): void {
    this.hvsElement?.redraw()
    if (this.isConnected) void this.runHypotheses()
  }

  /**
   * The readings of this account a case holds (see CaseEditorElement): other analysts' interpretations, which the candidate search follows
   * beside the account's own.
   */
  readings: { id: string, label: string, interpretation: InterpretationJson }[] = []

  /** The witness's own reading, when the case holds it apart from this recording: what the evaluation methods read with it. */
  witnessReading?: InterpretationJson

  /** Keeps or removes a variant of the account: a change of the author's, which goes into the history. */
  private editVariants(change: (variants: InterpretationJson[]) => InterpretationJson[]): void {
    this.touch()
    this.armHistory()
    this.ufoElement.sighting.variants = change(this.ufoElement.sighting.variants)
    this.scheduleHistoryRecord()
  }

  /** The version of Poher's matrix as rr0.org publishes it, read once in a language (see PoherMatrix.load). */
  private poherMatrix?: { key: string, loaded: ReturnType<typeof PoherMatrix.load> }

  /** The matrix of `version` with its labels in the reader's language: read again when that changes, or when the reader chooses another version. */
  private poherLoaded(version: Parameters<typeof PoherMatrix.load>[0]): ReturnType<typeof PoherMatrix.load> {
    const key = `${version}/${this.language}`
    if (this.poherMatrix?.key !== key) this.poherMatrix = { key, loaded: PoherMatrix.load(version, this.language, url => SightingFetch.json(url)) }
    return this.poherMatrix.loaded
  }

  /**
   * What the recording says that Poher's matrix asks about (see PoherFacts): the Sun at the start, the duration, the weather when it is
   * the record's, and of the main phenomenon its elevation, size, how far, how straight and how fast it moved, its colours and its
   * brilliance; how many phenomena and observers; whether anything was heard.
   */
  private poherFacts(): PoherFacts {
    return PoherAccountFacts.of(this.ufoElement.sighting, this.groundElevationM ?? 0)
  }

  private candidatesTimer?: ReturnType<typeof setTimeout>

  /**
   * The candidate explanations searched again, a moment from now and only while they are on show: the search goes through every
   * body of the sky, satellite, aircraft and reading, for a few hundred milliseconds, which every load and every step of the history
   * paid even with the Summary closed (opening it searches them, see toggleGroup), and an undo waited for.
   */
  private refreshCandidatesSoon(): void {
    clearTimeout(this.candidatesTimer)
    if (!this.isGroupIdOpen("group-observation")) return
    this.candidatesTimer = setTimeout(() => this.candidatesView?.refresh(), 150)
  }

  /** Shows the scene's toggles and timeline for 3.5 s, as a hover would. */
  private showOverlays(): void {
    const card = this.shadow.querySelector<HTMLElement>(".scene-card")!
    card.dataset.shown = ""
    clearTimeout(this.overlayTimer)
    this.overlayTimer = setTimeout(() => delete card.dataset.shown, 3500)
  }

  /** Where the height the author gave the scene is kept, for the next recording opened in this browser. */
  private static readonly SCENE_HEIGHT_KEY = "rr0-editor-scene-height"

  /**
   * The grip under the scene: dragged (or moved by the arrow keys), it makes the scene shorter, which gives the form the height it leaves, or
   * taller, as far as its format lets it be in this width; a double-click gives it back the height the editor gives it. Kept in this browser.
   */
  private resizeScene(grip: HTMLElement): void {
    const app = this.shadow.querySelector<HTMLElement>(".app")!
    // The scene, which took the place of its slot: its height is what is dragged.
    const slot = this.sceneElement
    // One height in one column, another beside the index of the sections (see the template's @container): the tall render chosen in one
    // column left the section under it in two a few lines high.
    const wide = () => getComputedStyle(app).display === "grid"
    const property = () => wide() ? "--rr0-scene-wide-height" : "--rr0-scene-max-height"
    const key = () => wide() ? `${SightingEditorElement.SCENE_HEIGHT_KEY}-wide` : SightingEditorElement.SCENE_HEIGHT_KEY
    const set = (heightPx: number | undefined) => {
      const [name, stored] = [property(), key()]
      if (heightPx === undefined) app.style.removeProperty(name)
      else app.style.setProperty(name, `${Math.round(Math.min(window.innerHeight * 0.85, Math.max(120, heightPx)))}px`)
      try {
        if (heightPx === undefined) localStorage.removeItem(stored)
        else localStorage.setItem(stored, app.style.getPropertyValue(name))
      } catch { /* No storage here (a private window, a preview): the height lasts as long as the page. */ }
    }
    try {
      for (const [name, stored] of [["--rr0-scene-max-height", SightingEditorElement.SCENE_HEIGHT_KEY], ["--rr0-scene-wide-height", `${SightingEditorElement.SCENE_HEIGHT_KEY}-wide`]]) {
        const kept = localStorage.getItem(stored)
        if (kept && /^\d+px$/.test(kept)) app.style.setProperty(name, kept)
      }
    } catch { /* As above. */ }
    grip.addEventListener("pointerdown", event => {
      event.preventDefault()
      const from = event.clientY
      const start = slot.getBoundingClientRect().height
      grip.setPointerCapture?.(event.pointerId)
      grip.classList.add("dragging")
      const move = (moved: PointerEvent) => set(start + moved.clientY - from)
      const end = () => {
        grip.classList.remove("dragging")
        grip.removeEventListener("pointermove", move)
        grip.removeEventListener("pointerup", end)
        grip.removeEventListener("pointercancel", end)
      }
      grip.addEventListener("pointermove", move)
      grip.addEventListener("pointerup", end)
      grip.addEventListener("pointercancel", end)
    })
    grip.addEventListener("keydown", event => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
      event.preventDefault()
      set(slot.getBoundingClientRect().height + (event.key === "ArrowUp" ? -20 : 20))
    })
    grip.addEventListener("dblclick", () => set(undefined))
  }

  /** Lays the tracks out after the sections' chips, or folds them back into the timeline over the scene. */
  private setTracksShown(shown: boolean): void {
    const card = this.shadow.querySelector<HTMLElement>(".scene-card")!
    card.toggleAttribute("data-tracks", shown)
    this.shadow.getElementById("timeline-tracks")!.hidden = !shown
    this.tracksToggle.setAttribute("aria-expanded", String(shown))
    const label = shown ? this.messages.collapseTracks : this.messages.expandTracks
    this.tracksToggle.title = label
    this.tracksToggle.setAttribute("aria-label", label)
    this.refreshTracks()
  }

  /** Points out, for 1.8 s, what a click in the scene has just opened. */
  private flash(element: Element | null | undefined): void {
    if (!element) return
    element.classList.add("flash")
    setTimeout(() => element.classList.remove("flash"), 1800)
  }

  /** The tracks under the scene, while they are laid out: one per kind of keyframe the recording holds. */
  private refreshTracks(): void {
    if (!this.timelineTracks || this.tracksToggle.getAttribute("aria-expanded") !== "true") return
    const sighting = this.ufoElement.sighting
    const m = this.messages
    const open = (id: string) => {
      const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === id)
      if (tab) this.toggleGroup(tab, true)
    }
    // A keyframe written from here is an edit like any other: it is touched, and goes into the history.
    const edit = (write: () => void) => () => {
      this.touch()
      this.armHistory()
      write()
      this.scheduleHistoryRecord()
      this.refreshTimelineMarks()
    }
    // The phenomenon's track is what the account is drawn as: its shapes, or its bodies.
    const phenomenon: TimelineTrack = this.showsBodies
      ? { id: "bodies", label: m.bodiesTrack, color: "#f5c451", ...this.eventMarks("bodies"), open: () => this.openBodies(),
          selected: this.pickedEvent(this.bodiesEventsPanel), select: id => this.pickEvent(Number(id)),
          // The body keyframed is the one shown in its section: opened first when it is not yet.
          add: () => this.bodyEditor ? edit(() => this.bodyEditor!.keyframeHere())() : this.openBodies() }
      : { id: "shapes", label: m.shapesTrack, color: "#f5c451", ...this.eventMarks("phenomenon"), open: () => this.revealShapePanel(),
          selected: this.pickedEvent(this.phenomenonEventsPanel), select: id => this.pickEvent(Number(id)),
          add: edit(() => { if (sighting.timeline.sourceIds.includes(this.currentSourceId)) this.applyAppearanceAtPlayhead(undefined, false) }) }
    const tracks: TimelineTrack[] = [
      phenomenon,
      { id: "observer", label: m.observerTrack, color: "#7fd4ff", ...this.eventMarks("observer"), open: () => this.revealPrincipalObserver(),
        selected: this.pickedEvent(this.eventsPanel), select: id => this.pickEvent(Number(id)),
        add: edit(() => this.updateObserver()) },
      { id: "weather", label: m.weatherTrack, color: "#b9c8d8", times: sighting.weatherTrack.allKeyframes.map(keyframe => keyframe.t), open: () => open("group-weather"),
        add: edit(() => this.applyWeatherAtPlayhead()) },
      { id: "sound", label: m.soundTrack, color: "#9fd9a8", times: sighting.soundTrack.allKeyframes.map(keyframe => keyframe.t), open: () => open("group-sound"),
        add: edit(() => this.applySoundAtPlayhead()) }
    ]
    this.timelineTracks.show(tracks, this.ufoElement.seekableDuration, this.ufoElement.currentTime)
  }

  /**
   * A track as the tracks and the seek bar show it: the actor's events while what they give is theirs (the observer's poses, the account's
   * shapes), its keyframes otherwise.
   */
  private eventMarks(actor: "observer" | "phenomenon" | "bodies"): { times: number[], spans?: TimelineSpan[] } {
    const sighting = this.ufoElement.sighting
    if (actor === "bodies") return this.bodyMarks()
    const theirs = actor === "observer" ? RecordingEvents.observerTrackIsExpanded(sighting) : RecordingEvents.timelineIsExpanded(sighting)
    const keyframes = actor === "observer" ? sighting.observerTrack.allKeyframes : sighting.timeline.allKeyframes
    if (!theirs) return { times: keyframes.map(keyframe => keyframe.t) }
    const end = this.ufoElement.seekableDuration
    const about = (event: RecordingEventJson) => actor === "observer" ? RecordingActors.isObserver(sighting, event) : RecordingActors.isPhenomenon(sighting, event)
    const events = (sighting.events ?? []).map((event, index) => ({ event, index })).filter(({ event }) => about(event))
    // Each with what it is about, when the phenomenon's are not all about one shape or group (a group of its lights blinks).
    const several = new Set(events.map(({ event }) => event.who)).size > 1
    const spans = events.map(({ event, index }) => {
      const kind = this.messages.events.kinds[event.eventType] ?? event.eventType
      return { id: String(index), t: event.t, until: event.until ?? end, label: actor === "phenomenon" && several ? `${this.shapesLabel(event.who ?? "")} · ${kind}` : kind }
    })
    return { times: [], spans }
  }

  /** The bodies' track: what they did while their keyframes are still what it gave, their keyframes otherwise. */
  private bodyMarks(): { times: number[], spans?: TimelineSpan[] } {
    const sighting = this.ufoElement.sighting
    const bodies = sighting.interpretation?.bodies ?? []
    const ids = new Set(bodies.map(body => body.id))
    // A body's events and its parts' ("craft/legs").
    const bodyOf = (who: string | undefined) => RecordingActors.partOf(who)?.element ?? who ?? ""
    const events = (sighting.events ?? []).map((event, index) => ({ event, index })).filter(({ event }) => ids.has(bodyOf(event.who)))
    if (events.length === 0 || !RecordingEvents.bodiesAreExpanded(sighting)) {
      return { times: [...new Set(bodies.flatMap(body => body.track.map(key => key.t)))].sort((a, b) => a - b) }
    }
    const end = this.ufoElement.seekableDuration
    const spans = events.map(({ event, index }) => {
      const body = bodies.find(candidate => candidate.id === bodyOf(event.who))
      const part = RecordingActors.partOf(event.who)?.part
      const kind = this.messages.events.kinds[event.eventType] ?? event.eventType
      const whose = [...(bodies.length > 1 ? [this.said.read(body?.title) ?? bodyOf(event.who)] : []), ...(part ? [part] : [])]
      return { id: String(index), t: event.t, until: event.until ?? end, label: [...whose, kind].join(" · ") }
    })
    return { times: [], spans }
  }

  /** The event a panel shows the fields of, as a track names its spans; none while the panel's section is closed. */
  private pickedEvent(panel: EventsPanel | undefined): string | undefined {
    const index = panel?.pickedIndex
    const section = panel === this.eventsPanel ? "events-section" : panel === this.phenomenonEventsPanel ? "phenomenon-events-section" : "bodies-events-section"
    const shown = this.shadow.getElementById(section)
    // Shown picked only where its fields can be seen: a closed section edits nothing.
    return index === undefined || !shown || shown.closest("[hidden]") ? undefined : String(index)
  }

  /**
   * A span pressed in the tracks: its event is picked in the panel of its actor, opened where it is (the observer's under their position, in the Witness group, the
   * phenomenon's under its shapes, a body's under its bodies, with that body shown), and the playhead goes to where it starts.
   */
  private pickEvent(index: number): void {
    const sighting = this.ufoElement.sighting
    const event = sighting.events?.[index]
    if (!event) return
    const who = event.who ?? RecordingActors.observerId(sighting)
    if (RecordingActors.isObserver(sighting, event)) {
      this.revealPrincipalObserver()
      this.eventsPanel.pick(index)
    } else if (RecordingActors.isPhenomenon(sighting, event)) {
      this.revealShapePanel()
      this.phenomenonEventsPanel.pick(index)
    } else {
      this.openBodies()
      void this.loadBodyEditor().then(editor => {
        editor.show(RecordingActors.partOf(who)?.element ?? who)
        this.bodiesEventsPanel.pick(index)
        this.refreshTracks()
      })
    }
    this.goToMark(event.t)
    this.refreshTracks()
  }

  /** What a shape or a group of shapes of the account is called: its title, else what a shape goes by without one (see UfoElement.shapeName), a group its id. */
  private shapesLabel(id: string): string {
    const sighting = this.ufoElement.sighting
    const group = sighting.timeline.groupOf(id)
    if (group) return this.said.read(group.title) ?? id
    const drawn = sighting.timeline.allKeyframes.map(keyframe => keyframe.shapes.find(shape => shape.sourceId === id)?.shape.title).find(title => title !== undefined)
    return UfoElement.shapeName(this.said.read(drawn), id, this.messages.shape)
  }

  /** The moments the case's interviews tell of (see passages), marked on the bar. */
  private cited: { at: number, quote: string, open: () => void }[] = []
  private citedDrawn = ""

  /** Marks `cited` on the bar, each going to its instant when pressed: drawn again when the recording's length is known or changes. */
  private refreshCitedMarks(): void {
    const layer = this.shadow.getElementById("cited-marks")
    if (!layer) return
    const duration = this.ufoElement.seekableDuration
    // Called with the bar's other marks, often: drawn again only when what it shows has changed.
    const drawn = `${duration}|${this.cited.map(moment => `${moment.at}:${moment.quote}`).join("|")}`
    if (drawn === this.citedDrawn) return
    this.citedDrawn = drawn
    layer.replaceChildren(...(duration > 0 ? this.cited : []).map(moment => {
      const mark = document.createElement("button")
      mark.type = "button"
      mark.className = "cited-mark"
      mark.innerHTML = Icons.INTERVIEW
      mark.style.left = `${Math.min(Math.max((moment.at * 1000) / duration, 0), 1) * 100}%`
      mark.title = moment.quote
      mark.setAttribute("aria-label", moment.quote)
      // Its passage, in the interview: what the mark is the sign of (a seek alone showed nothing new, the playhead being there already).
      mark.addEventListener("click", () => moment.open())
      return mark
    }))
  }

  private refreshTimelineMarks(): void {
    this.refreshCitedMarks()
    const sighting = this.ufoElement.sighting
    const keyframes = (label: string, times: Iterable<number>): TimelineMark[] =>
      [...times].map(t => ({ t, kind: "keyframe" as const, label: `${this.messages.keyframeMark} (${label})` }))
    const shapes = (selectedOnly: boolean): TimelineMark[] => {
      // The phenomenon's events where they give the shapes, not the hundreds of keyframes they give.
      if (this.showsBodies) {
        const marks = this.eventMarks("bodies")
        return marks.spans ? marks.spans.map(span => ({ t: span.t, kind: "event" as const, label: span.label })) : keyframes(this.messages.bodiesTrack, marks.times)
      }
      const { spans } = this.eventMarks("phenomenon")
      if (spans) return spans.map(span => ({ t: span.t, kind: "event" as const, label: span.label }))
      return keyframes(this.messages.shapesTrack, sighting.timeline.allKeyframes
        .filter(keyframe => !selectedOnly || keyframe.shapes.some(state => this.selectedSourceIds.has(state.sourceId)))
        .map(keyframe => keyframe.t))
    }
    // The observer's events where they give the poses, not the thousands of poses they give.
    const observer = (): TimelineMark[] => {
      const { times, spans } = this.eventMarks("observer")
      return spans ? spans.map(span => ({ t: span.t, kind: "event" as const, label: span.label })) : keyframes(this.messages.observerTrack, times)
    }
    const weather = () => keyframes(this.messages.weatherTrack, sighting.weatherTrack.allKeyframes.map(keyframe => keyframe.t))
    const sound = () => keyframes(this.messages.soundTrack, sighting.soundTrack.allKeyframes.map(keyframe => keyframe.t))
    const marks: TimelineMark[] =
      this.isGroupIdOpen("group-shape") ? shapes(true)
      : this.isGroupIdOpen("group-observer") ? observer()
      : this.isGroupIdOpen("group-weather") ? weather()
      : this.isGroupIdOpen("group-sound") ? sound()
      : [...shapes(false), ...observer(), ...weather(), ...sound()]
    for (const milestone of sighting.milestones) {
      marks.push({ t: milestone.t, kind: "milestone", label: this.said.read(milestone.label) ?? "" })
    }
    this.timelineMarks.show(marks, this.ufoElement.seekableDuration)
    this.refreshTracks()
    // A pose written by hand makes the author's poses win: the events panel says so as soon as it happens.
    this.eventsPanel?.sync()
    this.phenomenonEventsPanel?.sync()
    this.bodiesEventsPanel?.sync()
    this.witnessErrorView?.refreshFields()
    if (this.activeSceneField) this.refreshSceneField()
  }

  pause(): void {
    this.ufoElement.pause()
  }

  get playheadSeconds(): number {
    return this.ufoElement.currentTime / 1000
  }

  /**
   * Moves the playhead to `seconds` since the beginning of the recording: where an interview's passage says the observation was at that moment.
   * The player counts in milliseconds.
   */
  seekTo(seconds: number): void {
    this.goToMark(seconds * 1000)
  }

  /**
   * What the interviews of a case say of this observation's moments, listed under its Moments: each a button to its moment and its quotation,
   * which opens the passage. Given by the case that holds both (this editor knows no interview); none, or `undefined`, lists nothing.
   * Marked on the editor's bar too, each by the icon of an interview, as the case's reader marks them (see UfoElement.citedMoments): it had
   * none, and the links were found only by opening the Moments.
   */
  set passages(passages: MomentPassage[] | undefined) {
    // Each named by the moment it tells of, when the recording names one there ("B · Q. B.: « … »"), as the moment's own tick is.
    const momentAt = (at: number) => this.ufoElement.sighting.milestones.find(milestone => Math.abs(milestone.t - at * 1000) < 50)
    this.cited = (passages ?? []).map(passage => {
      const moment = momentAt(passage.at)
      const name = moment ? this.said.read(moment.label) : undefined
      return { at: passage.at, quote: name ? `${name} · ${passage.said}` : passage.said, open: passage.open }
    })
    this.refreshCitedMarks()
    const list = this.shadow.getElementById("moment-passages")!
    list.replaceChildren(...(passages ?? []).map(passage => {
      const item = document.createElement("li")
      const at = document.createElement("button")
      at.type = "button"
      at.className = "at"
      at.innerHTML = PlayerIcons.PLAY
      at.append(passage.clock)
      at.addEventListener("click", () => this.seekTo(passage.at))
      const quote = document.createElement("button")
      quote.type = "button"
      quote.className = "excerpt"
      quote.textContent = passage.said
      quote.title = passage.where
      quote.addEventListener("click", () => passage.open())
      item.append(at, quote)
      return item
    }))
    list.hidden = list.childElementCount === 0
  }

  /**
   * The interviews of the case that holds this observation, with their turns of speech, for a value to be said to rest on one of their
   * passages (see ValueSource.said). Given by the case editor, which is the only thing that knows them: a recording opened on its own has
   * none, and then the window offers no passage rather than an empty list.
   */
  set interviewSources(interviews: SourceChoices["interviews"]) {
    this.saidInterviews = interviews
    this.witnessErrorView?.refreshFields()
  }

  /** What a case leaves open of this observation's date and place, and whether it states some (see uncertainParts). */
  private uncertain?: { time: HTMLElement, places: HTMLElement, timeStated: () => boolean, placesStated: () => boolean }
  /** The place said uncertain by its switch, before any place it may have been is stated. */
  private placeUncertainAsked = false

  /**
   * What the case this observation is in leaves open of its date and place, as parts of a form (see ScenarioSweepElement.conditionsPart),
   * shown where they are said: the dates under its start while that is imprecise or the case states some, the places under its place
   * while it is said uncertain (its switch) or the case states some (dicté 2026-12-01 : « que si les lieux et/ou date sont incertains »).
   * None outside a case.
   */
  set uncertainParts(parts: { time: HTMLElement, places: HTMLElement, timeStated: () => boolean, placesStated: () => boolean } | undefined) {
    this.uncertain = parts
    this.placeUncertainAsked = false
    this.shadow.getElementById("uncertain-time")!.replaceChildren(...(parts ? [parts.time] : []))
    this.shadow.getElementById("uncertain-place")!.replaceChildren(...(parts ? [parts.places] : []))
    this.refreshUncertainParts()
  }

  /** Shows or hides the parts as the date's way and what the case states now say. */
  refreshUncertainParts(): void {
    const parts = this.uncertain
    const date = this.shadow.querySelector<HTMLElement & { precise?: boolean }>('rr0-date-input[name="obs-time"]')
    const imprecise = date?.precise === false
    this.shadow.getElementById("uncertain-time")!.hidden = !parts || !(parts.timeStated() || imprecise)
    const placeOpen = parts !== undefined && (parts.placesStated() || this.placeUncertainAsked)
    this.shadow.getElementById("uncertain-place")!.hidden = !placeOpen
    const toggle = this.shadow.getElementById("place-uncertain")!
    toggle.hidden = !parts
    toggle.textContent = placeOpen ? this.messages.placeUncertain : this.messages.placeCertain
    // Stated, the places are taken back in the form, not by the switch: it would hide what the case still says.
    toggle.toggleAttribute("disabled", parts?.placesStated() === true)
  }

  /** The fields of the values a passage may be the source of, by the last step of their path (see placeOfValue). */
  private static readonly VALUE_FIELDS: Readonly<Record<string, string>> = {
    headingDeg: "heading", pitchDeg: "pitch", elevationM: "elevation", color: "color", transparency: "transparency", haloScale: "haloScale",
    brightness: "brightness", blur: "blur", angle: "shapeRotation", angular: "apparentWidth", starsBetween: "starsBetween"
  }

  /**
   * Where the value at `path` of `recording` is said in this form: its field, and the instant (ms) and the shape it is held at when it is
   * one of a keyframe's. Undefined for a value this form has no field of.
   */
  private placeOfValue(path: string, recording: SightingRecordingJson): { field: Element, name: string, t?: number, sourceId?: string, shape?: string } | undefined {
    const plain = <T>(value: T) => Provenance.within(value as never) as T
    const nameOf = (field: Element | null | undefined) => {
      const label = field?.closest("label, .field, .observer-position")
      return FieldQualifier.nameOf(label)
    }
    const byId = (id: string) => this.shadow.getElementById(id)
    let match = path.match(/^observerTrack\.keyframes\.(\d+)\.pose\.(\w+)$/)
    if (match) {
      const t = plain(recording.observerTrack?.keyframes?.[Number(match[1])]?.t)
      if (match[2] === "lat" || match[2] === "lng") return { field: this.observerPosition, name: byId("label-position")?.textContent?.trim() ?? "", t }
      const field = byId(SightingEditorElement.VALUE_FIELDS[match[2]] ?? "")
      return field ? { field, name: nameOf(field), t } : undefined
    }
    match = path.match(/^timeline\.keyframes\.(\d+)\.shapes\.(\d+)\.shape\.(\w+)$/)
    if (match) {
      const keyframe = recording.timeline?.keyframes?.[Number(match[1])]
      const state = keyframe?.shapes?.[Number(match[2])]
      const field = byId(SightingEditorElement.VALUE_FIELDS[match[3]] ?? "")
      if (!field || !state) return undefined
      const title = plain((state.shape as { title?: unknown } | undefined)?.title)
      return { field, name: nameOf(field), t: plain(keyframe!.t), sourceId: state.sourceId, shape: typeof title === "string" && title !== "" ? title : state.sourceId }
    }
    match = path.match(/^events\.(\d+)\.params\.(\w+)$/)
    if (match) {
      const event = recording.events?.[Number(match[1])]
      const field = byId(SightingEditorElement.VALUE_FIELDS[match[2]] ?? "")
      return field && event?.who === "observer" ? { field, name: nameOf(field), t: plain(event.t) } : undefined
    }
    if (/^timeline\.groups\.\d+\.starsBetween$/.test(path)) return { field: this.starsBetweenSelect, name: nameOf(this.starsBetweenSelect) }
    if (path === "time") {
      const field = this.shadow.querySelector('rr0-date-input[name="obs-time"]')
      return field ? { field, name: nameOf(field) } : undefined
    }
    if (path === "durationSeconds") return { field: this.durationElement, name: nameOf(this.durationElement) }
    return undefined
  }

  /**
   * How the value at `path` of `recording` is called, for an interview to say what a turn of it is the source of: its field's name, the
   * shape it is of, and the instant it is held at (ms since the start), or undefined for a value this form has no field of.
   */
  valueName(path: string, recording: SightingRecordingJson): { field: string, shape?: string, t?: number } | undefined {
    const place = this.placeOfValue(path, recording)
    return place && { field: place.name, ...(place.shape ? { shape: place.shape } : {}), ...(place.t !== undefined ? { t: place.t } : {}) }
  }

  /** Shows the value at `path` of the recording on show: at its instant, its shape picked, its section opened, its field in view and marked. */
  revealValue(path: string): void {
    const place = this.placeOfValue(path, this.sightingData)
    if (!place) return
    if (place.t !== undefined) this.seekTo(place.t / 1000)
    if (place.sourceId !== undefined && place.sourceId !== this.currentSourceId) this.selectUnit(place.sourceId)
    const panel = place.field.closest<HTMLElement>(".group-panel")
    if (panel) this.openSection(panel.id)
    this.sectionFolds.reveal(place.field)
    const label = place.field.closest<HTMLElement>("label, .field, .observer-position") ?? place.field as HTMLElement
    label.scrollIntoView?.({ block: "center" })
    label.animate?.([{ outline: "2px solid var(--glow)", outlineOffset: "3px" }, { outline: "2px solid transparent", outlineOffset: "3px" }], { duration: 2000 })
  }

  /** The passage being linked to a value (see pointSource), and what is told once one is picked or none. */
  private pointing?: { source: ValueSource, done: (field: string | undefined) => void }
  private pointDoneTimer?: ReturnType<typeof setTimeout>

  /**
   * Links a passage of an interview to the value it states, pointed at here rather than picked in a list: every value with a pill says it
   * may be picked (the sections and tabs still open as ever, to reach the one wanted), a click on its field makes the passage its source
   * (see BasisInputElement.adoptSource), and Escape or Cancel gives up. Resolves with the field's name, or undefined when given up.
   *
   * The value is the one the form shows, at the playhead, of the shape picked: "the colour at 02:30:03" is linked by going there, as it is
   * typed. A menu of the recording's values would have had to name them by their place in its lists, and shown none.
   */
  pointSource(source: ValueSource, quote: string): Promise<string | undefined> {
    this.endPointing(undefined)
    clearTimeout(this.pointDoneTimer)
    const banner = this.shadow.getElementById("point-banner")!
    this.shadow.getElementById("point-text")!.textContent = this.messages.pointValue.replace("{quote}", quote)
    this.shadow.getElementById("point-cancel")!.textContent = this.messages.pointCancel
    banner.dataset.state = "pointing"
    banner.hidden = false
    BasisInputElement.point(this.shadow)
    document.addEventListener("keydown", this.pointingKey, true)
    return new Promise(resolve => { this.pointing = { source, done: resolve } })
  }

  private readonly pointingKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !this.pointing) return
    event.preventDefault()
    this.endPointing(undefined)
  }

  /** A click while a passage is being linked: on a field with a pill, the passage is its source; anywhere else, the click is the page's. */
  private pointed(event: Event): void {
    const pointing = this.pointing
    if (!pointing) return
    let mark: BasisInputElement | undefined
    for (const target of event.composedPath()) {
      if (target === this) break
      if (!(target instanceof Element)) continue
      if (target.id === "point-banner") return
      if (target instanceof BasisInputElement) mark = target
      else if (target.matches("label, .field")) mark = target.querySelector<BasisInputElement>(`${BasisInputElement.TAG}[data-pointing]:not([hidden])`) ?? undefined
      if (mark) break
    }
    if (!mark || mark.hidden) return
    event.preventDefault()
    event.stopPropagation()
    mark.adoptSource(pointing.source)
    const named = mark.closest(".basis-label")
    const name = (named ? FieldQualifier.nameOf(named) : undefined) || (mark.closest("label, .field")?.textContent?.trim() ?? "")
    this.endPointing(name)
  }

  /** Ends the linking of a passage, saying which field it went to for a moment, or nothing when it was given up. */
  private endPointing(field: string | undefined): void {
    const pointing = this.pointing
    if (!pointing) return
    this.pointing = undefined
    BasisInputElement.point(undefined)
    document.removeEventListener("keydown", this.pointingKey, true)
    const banner = this.shadow.getElementById("point-banner")!
    if (field === undefined) banner.hidden = true
    else {
      banner.dataset.state = "done"
      this.shadow.getElementById("point-text")!.textContent = this.messages.pointDone.replace("{field}", field)
      this.pointDoneTimer = setTimeout(() => { banner.hidden = true }, 4000)
    }
    pointing.done(field)
  }

  /**
   * What the window of a value's basis needs to say what the value RESTS on: its words, the case's interviews, and the pictures of the
   * recording (a photograph lined up on the scene is a measurement, so a value may be said to be measured on one).
   */
  private valueSources(): { messages: BasisSourceMessages, choices: SourceChoices } | undefined {
    if (!this.worded) return undefined
    const pictures = this.ufoElement.sighting.references
      .filter(reference => reference.kind !== "video")
      .map(reference => ({ id: reference.id, label: this.said.read(reference.title) ?? reference.id }))
    return {
      messages: this.messages.basisSource,
      choices: { ...(this.saidInterviews?.length ? { interviews: this.saidInterviews } : {}), ...(pictures.length > 0 ? { pictures } : {}) }
    }
  }

  /** Opens the section whose panel is `id` ("group-temporal"…), for a caller that sends the author there (a moment quoted in an interview). */
  openSection(id: string): void {
    const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === id)
    if (tab) this.toggleGroup(tab, true)
  }

  /** Brings the render into view, for a caller that has just moved the playhead from elsewhere on the page (an interview's link to a moment). */
  showRender(): void {
    this.sceneElement.scrollIntoView?.({ block: "center", behavior: "smooth" })
  }

  private goToMark(t: number | undefined): void {
    if (t === undefined) return
    this.ufoElement.currentTime = t
    this.syncPlaybackControls()
  }

  private isGroupIdOpen(id: string): boolean {
    const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === id)
    return tab !== undefined && this.isGroupOpen(tab)
  }

  /**
   * What the canvas edits: what the open group describes.
   *
   * The canvas is one surface under eight groups of fields, and a drag on it has to mean one
   * thing. It means the picture while the Pictures group is open and a picture is selected (turn
   * it, change its field, name its landmarks — see beginReferenceDrag), the phenomenon's shapes
   * while the Phenomenon group is open (their handles, their moves), and otherwise the scene
   * itself: a click on a shape or a decor object still goes to its panel, since that is how a
   * thing on the canvas is reached, but moving it is done from that panel, and the rest of the
   * canvas is the landscape to turn the observer with. Before this, every mode was on at once and
   * the picture, once handed the canvas, kept it.
   */
  private canvasMode(): CanvasMode {
    if (this.isGroupIdOpen("group-reference") && this.currentReferenceId !== undefined) return "picture"
    // The File group has no panel of its own to edit what it shows, but it follows the text's caret to the picture
    // (see focusFromFile) and the picture's selection to the text (see showInFile): what the caret is in is framed
    // there as in its own group, and carried the same way.
    if (this.isGroupIdOpen("group-file")) {
      if (this.fileFocus === "decor" && this.editableDecor() !== undefined) return "decor"
      if (this.fileFocus === "shape" && this.selectedSourceIds.size > 0) return "shape"
      return "scene"
    }
    // The Bodies part of the group moves the bodies (see beginBodyDrag); the Shapes part the shapes.
    if (this.isGroupIdOpen("group-shape") && (this.reading || this.portableReading)) return "body"
    // The Sky group edits fields only: nothing on the picture is moved from there.
    if (this.isGroupIdOpen("group-weather") && this.openSkyParts().some(part => part.category === "skyEvent")) return "scene"
    if (this.isGroupIdOpen("group-shape")) return "shape"
    // The Environment group frames the object it has selected, as the Bodies part does a body.
    if (this.isGroupIdOpen("group-decor") && this.editableDecor() !== undefined) return "decor"
    return "scene"
  }

  private syncCanvasMode(): void {
    const mode = this.canvasMode()
    const pictureNow = mode === "picture"
    const pictureBefore = this.lastCanvasMode === "picture"
    const changed = mode !== this.lastCanvasMode
    this.lastCanvasMode = mode
    // What is selected on the canvas is what the canvas edits: the shapes' handles in their own
    // group, the picture's frame and landmarks in its own, nothing elsewhere.
    this.ufoElement.selectionShown = mode === "shape"
    if (pictureNow && this.currentReference()) void this.loadPictureRegistration()
    this.ufoElement.overlayPainter = pictureNow ? this.paintPictureOverlay : mode === "body" ? this.paintBodyOverlay : mode === "decor" ? this.paintDecorOverlay : undefined
    // Only what is painted over the picture changes with the mode, not the world in it (see UfoElement.repaintOverlay).
    if (changed) this.ufoElement.repaintOverlay()
    // Click-to-play is off for the whole editor already (see the constructor): the canvas is for
    // editing here, whichever mode it is in.
    if (pictureNow !== pictureBefore) this.setCanvasCursor(pictureNow ? "pan" : this.hoverCursor)
    if (!pictureNow && (this.armingLandmark || this.pendingLandmark)) this.disarmLandmark()
    const reference = this.currentReference()
    if (reference) this.syncReferenceStatus(reference)
    this.syncStreetSearchAvailability()
    this.syncBodiesShown()
  }

  /** The part of an interpretation that is computed in the sky rather than drawn as bodies, the same object for the same one (the scene
   * computes it again when given another), undefined when it has none. */
  private skyOf(interpretation: InterpretationJson | undefined): InterpretationJson | undefined {
    const kinds = InterpretationRegistry.kinds()
    if (!InterpretationKinds.computes(interpretation, kinds)) return undefined
    if (this.skyPart?.of !== interpretation) {
      this.skyPart = { of: interpretation!, sky: { bodies: [], ...InterpretationKinds.computedPart(interpretation, kinds) } }
    }
    return this.skyPart!.sky
  }

  private skyPart?: { of: InterpretationJson, sky: InterpretationJson }

  private syncBodiesShown(): void {
    const bodies = this.reading || this.portableReading
    const changed = this.showsBodies !== bodies
    this.showsBodies = bodies
    this.shadow.getElementById("shape-shapes")!.hidden = bodies
    this.shadow.getElementById("shape-bodies")!.hidden = !bodies
    const shown = bodies || (!this.navigation && !this.isGroupIdOpen("group-shape"))
    const whole = this.ufoElement.sighting.interpretation
    // While the shapes are edited, the bodies of a reading are not drawn over them; what it computes in the sky (lanterns, decoy flares)
    // is no body that stands for a shape, and stays, as the launches and beams do.
    const interpretation = shown ? whole : this.skyOf(whole)
    this.sceneElement.compareAccount = shown && interpretation !== undefined && this.accountCompareInput.checked
    if (this.sceneElement.interpretation !== interpretation) this.sceneElement.interpretation = interpretation
    if (changed) this.refreshTimelineMarks()
    this.syncSkyParts()
    if (changed) this.refreshReconstructions()
    if (bodies && !this.bodyEditor && this.isGroupIdOpen("group-shape")) void this.loadBodyEditor().then(editor => editor.sync())
  }

  /**
   * The parts of the Sky group, read again for the recording as it is now: the one open is built the first time it is shown (a chunk of its
   * own each), and what it shows refreshed.
   */
  private syncSkyParts(): void {
    if (!this.isGroupIdOpen("group-weather")) return
    this.showAircraftFlights()
    for (const part of this.openSkyParts()) void this.loadSkyPartEditor(part)?.then(editor => editor.refresh())
  }

  /** One part of a group open at a time, among the handles of the same strip — the groups' own
   * rule (see toggleGroup), for the same reason, one level down. Never closes the last one: a
   * part's handle is a place to go, not a switch, since a group with every part folded away
   * would be an empty frame. */
  private openSubgroup(tab: HTMLButtonElement): void {
    this.sectionChosen = true
    this.opensMostLacking = false
    this.cloudEditor?.stopManipulation()
    const strip = tab.parentElement!
    for (const candidate of this.subgroupTabs) {
      if (candidate.parentElement !== strip) continue
      const open = candidate === tab
      candidate.setAttribute("aria-expanded", String(open))
      this.shadow.getElementById(candidate.getAttribute("aria-controls")!)!.hidden = !open
    }
    const skyPart = [...this.skyParts.values()].find(part => part.tab === tab)
    if (skyPart) void this.loadSkyPartEditor(skyPart)?.then(editor => editor.sync())
    // The aircraft the recording declares are listed with no record to wait for, so the list is drawn as its part opens.
    if (tab.getAttribute("aria-controls") === "weather-aircraft") this.showAircraftFlights()
    // What the canvas edits follows the part (see canvasMode), and with it whether bodies are drawn.
    this.syncCanvasMode()
  }

  /** Opens the part of a group a control stands in, when it stands in one — so that a summary chip
   * for the wind lands on a visible field rather than on one folded under another part's handle. */
  private revealSubgroupOf(control: Element): void {
    const part = control.closest(".subgroup-panel")
    const tab = part && this.subgroupTabs.find(candidate => candidate.getAttribute("aria-controls") === part.id)
    if (tab) this.openSubgroup(tab)
  }

  /** The panel a group tab opens, read off the tab itself ("group-shape" → "shape") rather than
   * kept in a list of its own. A hand-kept list fell behind when the Pictures tab came in before
   * Phenomenon: every index from there on named the wrong panel, and the Phenomenon's unanswered
   * questions were counted on Pictures, which asks for nothing. Used to mark a tab holding an
   * unanswered question — see QUESTION_FIELDS. */
  private panelOf(tab: HTMLButtonElement): string {
    return (tab.getAttribute("aria-controls") ?? "").replace(/^group-/, "")
  }

  private panelIndex(panel: string): number {
    return this.groupTabs.findIndex(tab => this.panelOf(tab) === panel)
  }

  /**
   * Rebuilds the strip of what this recording states, under the render.
   *
   * Read off the Sighting through SightingSummary, the same class `<rr0-sighting>` shows the
   * same recording with. An earlier version of this derived itself from the editor's own form —
   * cheaper, and translated for free, since the markup already pairs a label with a value and a
   * unit — but a player has no form, so showing the summary there meant either a second
   * implementation free to disagree with this one, or this one moving to the model. It moved.
   *
   * What it costs, and it is worth writing down: the summary now states only what the FILE holds.
   * The sampling rate is gone from it, and so is the "from weather records" tickbox — the first
   * is a property of the act of recording rather than of the sighting, and the second is said
   * better by the marks on the nine values that record supplied.
   */
  private refreshParamSummary(): void {
    if (!this.paramSummaryBuilder) return
    const entries = this.paramSummaryBuilder.entriesFor(this.ufoElement.sighting, this.ufoElement.currentTime, {
      decorId: this.currentDecorId,
      // A chip naming a decor object opens that object here, so the list of them is worth its
      // room; under a player it would be a wall of chips leading nowhere. See SummaryContext.
      decorPicker: true,
      // The shapes and the bodies are what the recording is about: each chip is a way into its own part.
      phenomena: true,
      // The one thing the file can't tell the summary: a pose's elevationM is height above the
      // GROUND, and this toolbar's "Altitude" field is height above sea level. See SummaryContext.
      // Zero rather than undefined when no terrain has resolved yet, because that is exactly what
      // the field itself then shows (see syncElevationField's own `ground ?? 0`) — a chip is a way
      // back to a field, so it has to say what that field says.
      groundElevationM: this.groundElevationM ?? 0,
      roadGradeDeg: this.sceneElement.roadGradeDeg
    })
    // "Altitude 220 m" and "Altitude 0 m" side by side are the observer's own height above the sea
    // and a building's — two different assertions under one word, which is fine inside a panel
    // that names its subject and misleading on a strip that doesn't.
    //
    // Containment is what tells them apart. A group describing a sub-element — the observer, one
    // decor object — puts its chips inside a chip of its own bearing its name, so a Heading in a
    // box saying Environment needs nothing further to say which heading it is. An earlier version
    // prefixed the label instead ("Environment · Heading") whenever one was shared across groups;
    // every such collision was with one of these two, so the box replaced that mechanism outright
    // rather than joining it. A collision between two FLAT groups would need answering again, and
    // there is currently no pair of them that can produce one.
    const chips = entries.map(entry => ({ ...entry, panel: this.summaryPanelIndex(entry.group) }))
    const signature = chips.map(chip => `${chip.field}=${chip.label}=${chip.value}${chip.unit}${chip.full ?? ""}${chip.fromSource ? "*" : ""}`).join("|")
    // What the assessors read beyond the strip: the account (how it was obtained, the strangeness judged), which no chip shows.
    const account = JSON.stringify(this.ufoElement.sighting.account ?? null)
    if (signature === this.paramSummarySignature) {
      if (account !== this.assessedAccount) {
        this.assessedAccount = account
        this.assessSoon()
      } else if (this.assessmentsOwed && this.ufoElement.playbackState !== "playing") {
        this.assessSoon()
      }
      return
    }
    this.assessedAccount = account
    this.paramSummarySignature = signature
    this.paramChips = chips
    this.renderParamSummary()
    // What the recording says has changed, so what an assessor makes of it has too. Fired and not
    // awaited: an assessment arrives after the strip rather than holding it up, and re-renders it
    // when it does.
    this.assessSoon()
  }

  /** A reading asked for while playing, given when playback stops (see assessSoon). */
  private assessmentsOwed = false

  /**
   * Reads the recording again with every assessor, unless it is playing: the chips change at every frame then (a heading, a distance at
   * the playhead), but an assessor reads the recording, not the playhead, so its answer cannot have changed. Read once playback stops,
   * which comes back through refreshParamSummary (its last frame, or the repaint of a pause).
   */
  private assessSoon(): void {
    if (this.ufoElement.playbackState === "playing") {
      this.assessmentsOwed = true
      return
    }
    this.assessmentsOwed = false
    void this.runAssessments()
    void this.runHypotheses()
  }

  /** The chips of what the recording states, as of the last change — the assessment's own arrive
   * separately and later (see runAssessments), and both are drawn by renderParamSummary. */
  private paramChips: (SummaryEntry & { panel: number })[] = []

  /** Draws the strip from what is currently known: the recording's own chips, then whatever the
   * assessors have most recently concluded. */
  private renderParamSummary(): void {
    if (this.saveButton) this.refreshEditorTitle()
    const nested = SightingEditorElement.NESTED_GROUPS
    // The summary emits its groups in one run each (see SightingSummary.entriesFor's fixed call
    // order), so a nest opens when a run of one starts and closes when it ends — no sorting, and
    // no second pass to gather scattered members. The assessment's chips come last, which is both
    // its own run and the right place to read them: what is made of the recording, after it.
    const strip: HTMLElement[] = []
    let openNest: { group: SummaryGroup, element: HTMLElement } | undefined
    for (const chip of [...this.paramChips, ...this.assessmentChips, ...this.hypothesisChips]) {
      if (openNest && openNest.group !== chip.group) {
        openNest = undefined
      }
      if (nested.includes(chip.group) && !openNest) {
        const box = document.createElement("span")
        box.className = "param-nest"
        box.dataset.group = chip.group
        const name = document.createElement("span")
        name.className = "param-nest-label"
        // Named by its GROUP, never by where its chips lead — the two are different things, and an
        // assessment chip that sends a reader to the Observer panel still belongs in a box saying
        // Assessment. An assessment is not a group of fields, so its name is its own message.
        name.textContent = chip.group === "assessment"
          ? this.messages.assessmentGroup
          : chip.group === "hypothesis" ? this.messages.hypothesisGroup
          : chip.group === "summary" ? this.messages.summaryGroup
          // The tab's LABEL, not the whole button: a tab also carries its count of unanswered
          // questions (see badgeOn), and reading the button whole named a nest "Observer3".
          : SightingEditorElement.tabLabel(this.groupTabs[this.summaryPanelIndex(chip.group)])
        box.append(name)
        openNest = { group: chip.group, element: box }
        strip.push(box)
      }
      const button = this.paramChip(chip)
      if (openNest) {
        openNest.element.append(button)
      } else {
        strip.push(button)
      }
    }
    this.paramSummary.replaceChildren(...strip)
    this.shadow.getElementById("label-param-summary")!.textContent = this.messages.paramSummaryTitle.replace("{n}", String(strip.length))
    this.syncDescription()
  }

  /** The whole description on show in place of the chips, while one has been opened from its chip. */
  private openDescription: string | undefined

  private syncDescription(): void {
    if (this.openDescription !== undefined && !this.paramChips.some(chip => chip.full === this.openDescription)) {
      this.openDescription = undefined
    }
    SummaryDescription.sync(this.paramSummary, this.openDescription, this.messages.summaryDescription,
      this.messages.closeDescription, () => {
        this.openDescription = undefined
        this.syncDescription()
      })
  }

  /** Which summary groups describe a sub-element rather than the observation itself, and so read
   * as a chip holding chips: the observer who gave the account, and whichever decor object is
   * being worked on (or, with none selected, the list of them). */
  private static readonly NESTED_GROUPS: SummaryGroup[] = ["summary", "observation", "observer", "location", "temporal", "weather", "sound", "decor", "phenomenon", "assessment", "hypothesis"]

  /** The tab a summary group leads to: by position for the groups that predate the Pictures tab, and by the panel it controls for the Phenomenon. */
  private summaryPanelIndex(group: SummaryGroup): number {
    // By the panel's own name, not by a place in a list: the tabs are reordered as the editor is.
    // Where the witness was is said with the witness: the summary still groups it as a place, the reader's way.
    return this.panelIndex(group === "phenomenon" ? "shape" : group === "location" ? "observer" : group)
  }

  /**
   * Which fields would answer each of the coverage assessor's questions, and which panel holds
   * them — what an unanswered one marks, so that a need shows where it can be met.
   *
   * Two of the ten have no field to name: an apparent size and a place in the sky are DRAWN, on
   * the canvas, from the shape's own handles. Those mark their panel's tab alone, which is enough
   * to send a reader to the right place — and every question marks its tab anyway, so a need is
   * visible without opening all eight panels to hunt for it.
   */
  private static readonly QUESTION_FIELDS: Record<string, { panel: string, fields: string[] }> = {
    when: { panel: "temporal", fields: ["obs-time", "obs-time-native"] },
    where: { panel: "observer", fields: ["lat", "lng"] },
    facing: { panel: "observer", fields: ["heading"] },
    "apparent-size": { panel: "shape", fields: [] },
    "sky-position": { panel: "shape", fields: [] },
    "how-long": { panel: "temporal", fields: ["durationSeconds", "obs-end-time", "obs-end-time-native"] },
    appearance: { panel: "shape", fields: ["shapeTitle", "color"] },
    movement: { panel: "shape", fields: [] },
    sound: { panel: "sound", fields: ["soundKind"] },
    conditions: { panel: "weather", fields: ["cloudCover"] },
    // Ballester-Guasp's (see BallesterGuaspAssessor): what its formula counts as 0 until it is said.
    "bg-information": { panel: "observer", fields: ["accountSource"] },
    "bg-occupation": { panel: "observer", fields: ["observerOccupationKind"] },
    "bg-relation": { panel: "observer", fields: ["observersRelation"] },
    "bg-activity": { panel: "observer", fields: ["observerActivity"] },
    "bg-age": { panel: "observer", fields: ["observerAge"] },
    "bg-appearance": { panel: "observer", fields: ["strangeness-appearance"] },
    "bg-movement": { panel: "observer", fields: ["strangeness-movement"] },
    "bg-incongruity": { panel: "observer", fields: ["strangeness-incongruity"] },
    "bg-close": { panel: "observer", fields: ["strangeness-close"] },
    // Hynek's (see HynekAssessor): a trace reported, explained since or not.
    traces: { panel: "observer", fields: ["physicalTraces"] },
    "bg-traces": { panel: "observer", fields: ["strangeness-traces"] },
    "poher-traces": { panel: "observer", fields: ["strangeness-traces"] },
    "poher-occupants": { panel: "observer", fields: ["strangeness-beings"] }
  }

  /** Chips for what the assessors made of the recording, kept between renders because they arrive
   * after it — see runAssessments. */
  private assessmentChips: (SummaryEntry & { panel: number })[] = []

  /** Drops a result that resolved after the recording it described was already replaced. */
  private assessmentToken = 0
  /** The account as the assessors last read it, to read it again when only it changed (see refreshParamSummary). */
  private assessedAccount = ""

  /**
   * Asks every registered assessor what it makes of the recording, and puts each answer on the
   * strip inside the Assessment nest.
   *
   * The reading itself is shared with the player (see SightingAssessments) — an assessment is a
   * fact about the observation, so it says the same thing in both, and only what a chip DOES
   * differs: here it leads to the panel the reading is about, and the questions nothing answered
   * mark the fields that would answer them.
   */
  private async runAssessments(): Promise<void> {
    const token = ++this.assessmentToken
    const reading = await new SightingAssessments(this.messages).read(ReportedBeings.withWitnessReading(this.ufoElement.sighting, this.witnessReading))
    // Nothing to draw into once the editor has left the page (or the page itself is gone, as it is when
    // a test file ends while a reading is still under way).
    if (token !== this.assessmentToken || !this.isConnected) return
    this.assessmentChips = reading.entries.map(entry => ({
      ...entry,
      // The group this reading is about, so the chip leads somewhere: a figure a reader cannot act
      // on is a figure they stop reading. -1 for a reading about the recording as a whole.
      panel: this.panelIndex(entry.about ?? "")
    }))
    this.markUnansweredQuestions(reading.unanswered)
    this.openMostLackingGroup()
    this.renderParamSummary()
  }

  /** The chips unfolded to the whole of what they head, by field, kept across redraws of the strip (see SightingHypotheses.fold). */
  private readonly unfoldedChips = new Set<string>()

  /** Chips for what the hypotheses' evaluators make of the observation, kept between renders because they arrive after it (see runHypotheses). */
  private hypothesisChips: (SummaryEntry & { panel: number })[] = []

  /** Drops a weighing that resolved after the recording or the case it weighed was already replaced. */
  private hypothesisToken = 0

  /**
   * Asks the hypotheses' evaluators what they make of the observation, and puts each answer on the strip inside the Hypotheses nest,
   * beside the assessment's: Poher's matrix, from what the recording says, and the HVS protocol, in a case that gives it hypotheses. Each
   * chip leads to the section that details it, in the Summary.
   *
   * Their loading (the matrix's files, the case's readings and their confrontation) is what the sections would load when unfolded: done
   * once here, they find it done.
   */
  private async runHypotheses(): Promise<void> {
    const token = ++this.hypothesisToken
    const hypotheses = new SightingHypotheses(this.messages, this.language)
    const chips: SummaryEntry[] = []
    try {
      const version = PoherMatrix.chosenVersion()
      const { matrix, labels } = await this.poherLoaded(version)
      const answers = new PoherAnswers(this.witnessErrorView.errorModel, this.ufoElement.sighting.account?.conditions).of(this.poherFacts())
        .filter(answer => matrix.has(answer.question))
      const poher = hypotheses.poher(matrix.rank(answers), answers.length, labels, version)
      if (poher) chips.push(poher)
    } catch {
      // The matrix out of reach (offline): no chip of it, as no candidate of it.
    }
    try {
      const weighed = await this.hvsElement?.weigh()
      const hvs = weighed ? hypotheses.hvs(weighed.result, weighed.title) : undefined
      if (hvs) chips.push(hvs)
    } catch {
      // A reading that cannot be confronted says nothing rather than breaking the strip.
    }
    if (token !== this.hypothesisToken || !this.isConnected) return
    this.hypothesisChips = chips.map(entry => ({ ...entry, panel: this.panelIndex(entry.about ?? "") }))
    this.renderParamSummary()
  }

  /** Whether the next assessment opens the section that lacks the most: set when a recording is opened, cleared once any section is
   * opened — by that assessment, by the author, or by a caller sending them somewhere. */
  private opensMostLacking = false

  /** Whether the author, or a caller sending them somewhere, opened a section: from then on, a recording opened leaves them there. */
  private sectionChosen = false

  /**
   * Opens, on a recording just opened, the section whose tab counts the most marks (see markUnansweredQuestions): where an author has
   * the most left to fill in. The count on the tabs, not the questions, because it is what the author sees, and a section opened for
   * gaps nobody can find in it would be a section opened for nothing. A tie goes to the section already open, then to the first in the
   * strip; a recording lacking nothing keeps the one open on load.
   */
  private openMostLackingGroup(): void {
    if (!this.opensMostLacking) return
    this.opensMostLacking = false
    const marksOf = (tab: HTMLButtonElement) => {
      const badge = tab.querySelector<HTMLElement>(".tab-badge")
      return badge && !badge.hidden ? Number(badge.textContent) : 0
    }
    const open = this.groupTabs.find(tab => this.isGroupOpen(tab))
    let most = open && marksOf(open) > 0 ? open : undefined
    for (const tab of this.groupTabs) {
      if (marksOf(tab) > (most ? marksOf(most) : 0)) most = tab
    }
    if (most && most !== open) {
      this.toggleGroup(most, true)
      // Chosen for the author, not by them: the next recording opened chooses again.
      this.sectionChosen = false
    }
  }

  /**
   * Shows the group tabs' names when the strip has room for all of them, and only their pictograms otherwise, each name then unfolding
   * when its tab is pointed at. Measured with the names shown, so that a strip grown wide enough for them again gets them back.
   */
  private fitGroupTabs(): void {
    const strip = this.groupTabs[0]?.parentElement
    if (!strip) return
    CompactTabs.fit(strip)
  }

  /** What a group tab says when pointed at, besides its name (which a tab showing only its pictogram unfolds then): what the section is
   * for (see labelPanels), then what is left to answer in it (see markUnansweredQuestions). */
  private static titleGroupTab(tab: HTMLElement): void {
    tab.title = [tab.dataset.intro, tab.dataset.unanswered].filter(Boolean).join("\n")
  }

  /** What a tab is CALLED, without the count it may also be carrying. */
  private static tabLabel(tab: HTMLElement): string {
    return (tab.querySelector<HTMLElement>("span:not(.tab-badge)") ?? tab).textContent!.trim()
  }

  /** The count of what a panel still has no answer for, on its own tab — created on first use, so
   * the template stays one line per tab and nothing has to be kept in step with it. */
  private static badgeOn(tab: HTMLElement): HTMLElement {
    const existing = tab.querySelector<HTMLElement>(".tab-badge")
    if (existing) return existing
    const badge = document.createElement("span")
    badge.className = "tab-badge"
    badge.hidden = true
    tab.append(badge)
    return badge
  }

  /** The last assessment's unanswered questions, kept so the marks can be laid again when the one
   * REQUIRED field changes without the assessment having re-run — see updateDurationValidity. */
  private unansweredQuestions = new Set<string>()

  /**
   * Marks the fields that would answer a question nothing in the recording does, and counts the
   * marks on each panel's own tab.
   *
   * Not `invalid`: a gap is not a mistake, and a red border would say the author typed something
   * wrong where in fact the observer said nothing.
   *
   * The count is the number of MARKS, not of unanswered questions, and the order below follows from
   * that: mark first, count after. Counting questions instead put badges on panels where a reader
   * would find nothing marked at all — a question answered by drawing, or one whose field already
   * holds an accepted default, has nothing to point at. The complete tally lives on the coverage
   * figure in the strip, which is where a number without a place on screen belongs.
   */
  private markUnansweredQuestions(unanswered: Set<string> = this.unansweredQuestions): void {
    this.unansweredQuestions = unanswered
    // Which fields to dash, decided before anything is counted — because the count IS the number of
    // marks, and computing it from the questions instead produced badges pointing at panels where
    // nothing was marked at all.
    const dashed = new Set<string>()
    for (const id of unanswered) {
      const question = SightingEditorElement.QUESTION_FIELDS[id]
      if (!question) continue
      // One gap, one mark. A question answerable through more than one field — a length stated as a
      // duration or as an end time — says its absence once, in the strongest hand it has.
      if (question.fields.some(field => this.shadow.getElementById(field)?.classList.contains("missing-required"))) {
        continue
      }
      for (const id of question.fields) {
        const field = this.shadow.getElementById(id) as HTMLInputElement | HTMLSelectElement | null
        // Hidden: a moment is typed either as a native picker or as EDTF text and only one of the
        // pair is on screen. Filled: "0" cloud cover and "none" for sound are accepted answers, and
        // outlining a filled field tells a reader to fill in what is filled.
        if (field && !field.hidden && field.value === "") dashed.add(id)
      }
    }
    for (const [id, question] of Object.entries(SightingEditorElement.QUESTION_FIELDS)) {
      void question
      for (const fieldId of SightingEditorElement.QUESTION_FIELDS[id].fields) {
        const field = this.shadow.getElementById(fieldId)
        if (!field) continue
        const wanted = dashed.has(fieldId) && !field.classList.contains("missing-required")
        field.classList.toggle("wanted", wanted)
        if (wanted || field.title === this.messages.questionUnanswered) {
          field.title = wanted ? this.messages.questionUnanswered : this.fieldHints.get(fieldId) ?? ""
        }
      }
    }
    // The count is exactly what a reader will find marked once the panel is open — nothing more,
    // which is what makes it worth trusting. A question answered by DRAWING (an apparent size, a
    // place in the sky) or already carrying an accepted default has no mark, so it is not counted
    // here; the coverage figure on the strip is where the complete tally lives.
    const markedPerPanel = new Map<string, number>()
    let requiredPanel: string | undefined
    for (const [id, question] of Object.entries(SightingEditorElement.QUESTION_FIELDS)) {
      void id
      for (const fieldId of question.fields) {
        const field = this.shadow.getElementById(fieldId)
        if (!field) continue
        const required = field.classList.contains("missing-required")
        if (!required && !field.classList.contains("wanted")) continue
        if (required) requiredPanel = question.panel
        markedPerPanel.set(question.panel, (markedPerPanel.get(question.panel) ?? 0) + 1)
      }
    }
    for (const tab of this.groupTabs) {
      const panel = this.panelOf(tab)
      const count = markedPerPanel.get(panel) ?? 0
      const required = panel === requiredPanel
      const badge = SightingEditorElement.badgeOn(tab)
      badge.hidden = count === 0
      badge.textContent = String(count)
      badge.classList.toggle("optional", !required)
      // What the section is for (see labelPanels), then what is left to answer in it.
      const unanswered = count === 0
        ? undefined
        : required ? this.messages.durationRequired : this.messages.questionsUnanswered.replace("{count}", String(count))
      if (unanswered) tab.dataset.unanswered = unanswered
      else delete tab.dataset.unanswered
      SightingEditorElement.titleGroupTab(tab)
    }
  }

  private paramChip(chip: SummaryEntry & { panel: number }): HTMLButtonElement {
    const button = document.createElement("button")
    button.type = "button"
    button.className = chip.fromSource ? "param-chip from-source" : "param-chip"
    button.dataset.panel = String(chip.panel)
    button.dataset.field = chip.field
    if (chip.detail) button.title = chip.detail
    if (chip.full !== undefined) button.classList.add("describable")
    const label = document.createElement("span")
    label.className = "param-chip-label"
    label.textContent = `${chip.label} `
    button.append(label)
    if (chip.color !== undefined) {
      const swatch = document.createElement("span")
      swatch.className = "param-chip-swatch"
      swatch.style.background = chip.color
      button.append(swatch)
    }
    const value = document.createElement("span")
    value.className = "param-chip-value"
    // A unit that converts shows the value in another once clicked (see QuantityElement).
    QuantityElement.fill(value, chip.value, chip.unit)
    button.append(value)
    SightingHypotheses.fold(button, value, chip, this.unfoldedChips)
    return button
  }

  /** A chip is a way back to its own field: opens the group holding it, then puts the caret in it,
   * pre-selected — the summary is where you notice a value is wrong, so the click that says so
   * should leave you able to type the right one. */
  private onParamSummaryClick(event: Event): void {
    const chip = (event.target as HTMLElement).closest<HTMLElement>(".param-chip")
    if (chip === undefined || chip === null) {
      return
    }
    // The description's chip opens the whole text rather than a field.
    if (chip.dataset.field === "description") {
      this.openDescription = this.paramChips.find(candidate => candidate.field === "description")?.full
      this.syncDescription()
      return
    }

    // An assessment chip names no panel: it is what was made OF the fields, not one of them, so
    // there is nowhere for a click to go. It stays a chip for the look of the strip and does
    // nothing (see the cursor rule its nest carries).
    const panelIndex = Number(chip.dataset.panel)
    if (panelIndex < 0) {
      return
    }
    const panel = this.groupPanels[panelIndex]
    this.toggleGroup(this.groupTabs[panelIndex], true)
    // A decor object the summary listed rather than one of its fields (see
    // SightingSummary.addDecor): there is no control to focus, so the click selects that object,
    // which is what makes its own fields appear in the panel just opened.
    const field = chip.dataset.field!
    // A shape or a body the summary listed: the click opens its own part of the Phenomenon panel and
    // selects it, which is what makes its own fields appear there.
    if (field.startsWith("shape:")) {
      this.selectedSourceIds = new Set([field.slice("shape:".length)])
      this.revealShapePanel()
      this.ufoElement.refresh()
      return
    }
    if (field.startsWith("body:")) {
      this.openBodies()
      void this.loadBodyEditor().then(editor => editor.show(field.slice("body:".length)))
      return
    }
    if (field.startsWith("decor:")) {
      this.currentDecorId = field.slice("decor:".length)
      this.refreshDecorList()
      this.decorList.focus()
      return
    }
    // Looked up by id on the shadow root rather than through a selector: the field ids come from
    // the model, and building a selector out of them means CSS.escape, which isn't there in every
    // environment this component is exercised in.
    const control = this.shadow.getElementById(field)
    if (control === null || !panel.contains(control)) {
      return
    }
    // Focus is what actually has to happen, and it brings the field into view by itself; centring
    // it is a nicety, called as one so that an environment without scrollIntoView still lands the
    // caret rather than throwing on the way there.
    this.revealSubgroupOf(control)
    // A field held back in its section is shown before it is pointed at (see SectionFolds).
    this.sectionFolds.reveal(control)
    control.focus()
    if (control instanceof HTMLInputElement && control.type !== "checkbox" && control.type !== "color" && control.type !== "range") {
      control.select()
    }
    control.scrollIntoView?.({ block: "center" })
  }

  private onSelectionOrTimeChanged(): void {
    this.showAircraftFlights()
    if (this.shadow.getElementById("shape-bodies")?.hidden === false) this.bodyEditor?.syncKeyframe()
    // Its own timeline's playhead follows the recording's: only the playhead is placed again (see ReentryEditor.setTime).
    for (const part of this.openSkyParts()) part.editor?.setTime?.(this.ufoElement.currentTime)
    for (const panel of [this.eventsPanel, this.phenomenonEventsPanel, this.bodiesEventsPanel]) panel?.setTime(this.ufoElement.currentTime)
    this.syncAppearanceFromTimeline()
    this.syncObserverFromTimeline()
    this.syncWeatherFromTimeline()
    // Whether a record CAN be asked is a property of the sighting's own date and place, so it has
    // to be re-read whenever either changes — and every edit path here ends in a refresh(), which
    // is what brings us back through this. Nothing else was recomputing it, so blanking a place
    // left the "from weather records" control enabled and ticked over a sighting that no longer
    // said where it happened. Costs a couple of comparisons: canInfer asks nothing of the network.
    this.syncWeatherSourceState()
    this.syncSoundFromTimeline()
    this.syncDecorBaseFromTimeline()
    this.updateAppearanceFieldsDisabledState()
    this.syncStarsBetween()
    // Called unconditionally (not nested inside syncAppearanceFromTimeline's own early-return
    // branches) so switching to a multi-selection or away from any selection always re-evaluates
    // — its own missing/selectedSourceIds.size===1 guard is what actually clears a stale red
    // border left over from whatever single shape was selected before.
    this.updateShapeTitleValidity()
    // Also unconditional, and for a different reason from the line above: syncAppearanceFromTimeline
    // bows out while the recording is playing (nothing there may write the timeline mid-playback),
    // but the size estimate is exactly what playing the recording BUILDS — every instant the
    // playhead visits can tighten it (see SceneElement.sizeRangeOf). Refreshed from here so the
    // author watches it narrow as the object goes behind the first building.
    this.refreshRealSize()
    this.refreshBlurDistanceBound()
    this.refreshSkyCandidates()
    // The date decides which devices are offered — see refreshInstrumentOptions.
    this.refreshInstrumentOptions()
    this.refreshFilterOptions()
    this.syncOpticsFromInstrument()
    // What the file says; empty when it says nothing, the events then at their own steps (see Sighting.sampleMs).
    if (this.samplingRateInput !== this.shadow.activeElement) this.samplingRateInput.value = this.ufoElement.sighting.sampleMs === undefined ? "" : String(this.ufoElement.sighting.sampleMs)
    this.ufoElement.selectedSourceIds = this.selectedSourceIds
    // Disabled once deleting the whole selection would leave nothing behind (a recording always
    // needs at least one shape — see deleteShape()'s own doc comment), for a source that's only a
    // not-yet-drawn placeholder (see addShape's own fallback), or while playing (the playhead is a
    // moving target, same reason every other edit path is blocked then) — and never re-enabled
    // mid-recording even if this happens to run then (the isRecording branch of toggleRecording()
    // already disables it, this is just a second guard so that branch's own disabling can never
    // get silently overridden here).
    const sourceIds = this.ufoElement.sighting.timeline.sourceIds
    const selectedKnownCount = sourceIds.filter(id => this.selectedSourceIds.has(id)).length
    this.deleteShapeButton.disabled =
      this.isRecording ||
      this.ufoElement.playbackState === "playing" ||
      selectedKnownCount === 0
    // Last, so it reads the fields every sync above has just rewritten rather than their previous
    // values. This is the one place worth hanging it from: every edit path in this toolbar ends in
    // a refresh() that comes back through here, including the ones that write fields the author
    // never touched (a place lookup filling latitude/longitude, a weather record filling nine
    // more) — which are exactly the values the summary exists to surface.
    this.refreshParamSummary()
  }

  /** Until a shape has been added there is nothing for these fields to describe: only the "add shape"
   * button stands, the rest (name, appearance, size, record) appears with the first shape. */
  private updateShapeToolbarVisibility(): void {
    const none = this.ufoElement.sighting.timeline.sourceIds.length === 0
    const row = this.shadow.getElementById("shape-row")
    if (row) ElementList.showPresence(row, this.shadow.getElementById("shape-item") ?? undefined, !none)
  }

  /** When more than one shape is selected, the appearance fields (Name/Color/Transparency/Halo/
   * preset buttons) only make sense for a single shape — rather than showing one
   * arbitrary member's values as if they applied to the whole selection, they're disabled with a
   * title explaining why, the same disabled/title-explain convention the context menu already
   * uses. Not the shapes' picker: it is how one is picked out of them (a saucer, added, is its dome and its disc, both selected). syncAppearanceFromTimeline() itself early-returns in this state instead of writing
   * possibly-misleading values into disabled fields. */
  private updateAppearanceFieldsDisabledState(): void {
    this.updateShapeToolbarVisibility()
    const multiple = this.selectedSourceIds.size > 1
    const title = multiple ? this.messages.multipleShapesSelected : ""
    for (const input of [
      this.shapeTitleInput,
      this.colorInput,
      this.transparencyInput,
      this.haloScaleInput,
      this.blurInput,
      this.brightnessInput,
      this.apparentWidthInput,
      this.realWidthInput,
      this.objectDistanceInput,
      this.sizeLockSelect,
      this.clearDistanceHypothesisButton,
      this.shapeRotationInput,
    ]) {
      input.disabled = multiple
      // The field's own hint when nothing keeps it from being used: emptied, it was lost for good.
      input.title = multiple ? title : this.fieldHints.get(input.id) ?? ""
    }
  }

  /** Keeps the toolbar honest when the playhead or selected source changes, so touching one
   * slider can't clobber the others with stale values. Deliberately bypasses setAppearance —
   * merely scrubbing/selecting must never itself trigger a Timeline write. */
  private syncAppearanceFromTimeline(): void {
    if (this.ufoElement.playbackState === "playing") return
    // Multiple shapes selected: no single set of values to show — updateAppearanceFieldsDisabledState
    // (called alongside this from onSelectionOrTimeChanged) disables the fields instead.
    if (this.selectedSourceIds.size > 1) return
    const shape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(
      this.ufoElement.currentTime,
      this.currentSourceId
    )
    if (!shape) return
    this.currentAppearance = {
      presetId: presetIdForShape(shape),
      color: shape.color,
      transparency: shape.transparency,
      haloScale: shape.haloScale,
      blur: shape.blur ?? 0,
      brightness: shape.brightness ?? 0
    }
    this.colorInput.value = this.currentAppearance.color
    this.transparencyInput.value = String(this.currentAppearance.transparency)
    this.haloScaleInput.value = String(this.currentAppearance.haloScale)
    this.blurInput.value = String(this.currentAppearance.blur)
    this.brightnessInput.value = String(this.currentAppearance.brightness)
    // Skips the field while it's focused — same reasoning as syncObserverFromTimeline's lat/lng
    // skip: this same edit path re-syncs on every keystroke (input -> refresh() -> timeupdate),
    // which would otherwise stomp whatever the user is actively typing.
    if (this.shadow.activeElement !== this.shapeTitleInput) {
      this.shapeTitleInput.value = this.said.read(shape.title) ?? ""
    }
    if (this.shadow.activeElement !== this.shapeRotationInput) this.shapeRotationInput.value = String(SightingEditorElement.rotationDeg(shape.angle))
    // The size/distance pair is deliberately NOT re-read from the shape here, unlike every other
    // field above: it isn't one of the shape's properties any more (see BaseShape.angular). It is
    // a working hypothesis the author typed — "suppose it was 30 m at 500 m" — and leaving it
    // standing across a change of selection is what lets the same hypothesis be tried on the
    // several shapes of one object.
    this.refreshApparentSize()
  }

  /** A shape's angle (radians, clockwise on screen) as the Rotation field says it: degrees within ±180, to a tenth. */
  private static rotationDeg(angle: number): number {
    const deg = ((angle * 180 / Math.PI) % 360 + 540) % 360 - 180
    return Math.round((deg === -180 ? 180 : deg) * 10) / 10
  }

  /** Writes the Rotation field onto the shape at the current playhead, as its rotation handle does. */
  private updateShapeRotation(): void {
    const deg = this.numberOrUndefined(this.shapeRotationInput.value)
    if (deg === undefined) return
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    const shape = timeline.getInterpolatedShapeAt(t, this.currentSourceId)
    if (!shape) return
    this.commitShapes(t, [{ sourceId: this.currentSourceId, shape: { ...shape, angle: deg * Math.PI / 180 } }])
    this.ufoElement.refresh()
  }

  /** The group whose stars-between the form says: the outermost the shape is in, when it holds enough lights for a space between them. */
  private starsBetweenGroup(): ShapeGroupJson | undefined {
    const timeline = this.ufoElement.sighting.timeline
    const top = timeline.topOf(this.currentSourceId)
    const group = timeline.groupOf(top)
    return group && timeline.leavesOf(top).length >= StarsBetweenWords.LIGHTS ? group : undefined
  }

  /** Shows what the witness said of the stars between the lights of the shape's group, or hides the field when it is in none. */
  private syncStarsBetween(): void {
    const group = this.starsBetweenGroup()
    this.starsBetweenRow.hidden = group === undefined
    if (group && this.shadow.activeElement !== this.starsBetweenSelect) this.starsBetweenSelect.value = group.starsBetween ?? ""
  }

  /** Writes the field onto the group: unsaid drops it from the file. */
  private updateStarsBetween(): void {
    const target = this.starsBetweenGroup()
    if (!target) return
    const said = this.starsBetweenSelect.value
    const timeline = this.ufoElement.sighting.timeline
    timeline.setGroups(timeline.allGroups.map(group => {
      if (group.id !== target.id) return group
      const { starsBetween: _, ...rest } = group
      return said === "none" || said === "seen" ? { ...rest, starsBetween: said } : rest
    }), false)
    this.ufoElement.refresh()
    this.refreshSkyCandidates()
  }

  /** Writes the Name field straight onto the shape at the current playhead — a plain
   * spread-and-overwrite like onDragPointerMove's bounds edits, not buildAppearanceShape (which
   * would also rebuild kind/points from the current preset, overkill for a single string field). */
  private updateShapeTitle(): void {
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    const shape = timeline.getInterpolatedShapeAt(t, this.currentSourceId)
    if (!shape) return
    this.commitShapes(t, [{ sourceId: this.currentSourceId, shape: { ...shape, title: this.said.write(shape.title, this.shapeTitleInput.value, this.writingLanguage) } }])
    this.ufoElement.refresh()
    this.refreshSourceList() // keeps the dropdown's own label live as the user types
    this.updateShapeTitleValidity()
  }

  /** Which of the three readings a reader has pinned — see applyDistance. */
  private sizeLock: "none" | "apparent" | "real" | "distance" = "none"

  /**
   * The rule that keeps apparent width, real width and distance in step.
   *
   * They are three readings of one relation, apparent = f(real, distance), and only one of them is
   * the recording's: the apparent width (BaseShape.angular). The real width is derived from it,
   * and the distance is where the scene DRAWS the shape — a hypothesis, never a statement (see
   * PhenomenonDepth). So editing any one has to move exactly one other, and which one is what the
   * hold says. With nothing held the real width is what a thing keeps: moving it further makes it
   * look smaller (the distance moves the apparent width), and either width moves the other at the
   * distance it stands (the shape is resized on the canvas, which is what "try a size at a
   * distance" always did). Holding the apparent width is the other reading of a distance edit:
   * the shape looks the same and is stood elsewhere, which is what asking what the decor would
   * hide of it needs.
   */
  private onApparentWidthInput(): void {
    const deg = this.numberOrUndefined(this.apparentWidthInput.value)
    if (deg === undefined || deg <= 0 || this.selectedSourceIds.size !== 1) return
    if (this.sizeLock === "real") {
      const realM = this.numberOrUndefined(this.realWidthInput.value)
      if (realM !== undefined && realM > 0) {
        this.sceneElement.setDistanceHypothesis(this.currentSourceId, ApparentSize.distanceMAt(realM, deg))
      }
    }
    this.applyApparentWidth(deg)
  }

  private onRealWidthInput(): void {
    const realM = this.numberOrUndefined(this.realWidthInput.value)
    if (realM === undefined || realM <= 0 || this.selectedSourceIds.size !== 1) return
    if (this.sizeLock === "apparent") {
      const deg = this.currentApparentWidthDeg()
      if (deg !== undefined && deg > 0) {
        this.sceneElement.setDistanceHypothesis(this.currentSourceId, ApparentSize.distanceMAt(realM, deg))
        this.refreshDepth()
      }
      return
    }
    const distanceM = this.currentDistanceM()
    if (distanceM !== undefined && distanceM > 0) {
      this.applyApparentWidth(ApparentSize.angularWidthDeg({ sizeM: realM, distanceM }))
    }
  }

  private onDistanceInput(): void {
    const distanceM = this.numberOrUndefined(this.objectDistanceInput.value)
    if (distanceM === undefined || distanceM <= 0) return
    this.applyDistance(distanceM)
  }

  /** Stands the selected shape at `distanceM` — and, unless the apparent width is held, resizes it
   * on the canvas to what its real width subtends from there. */
  private applyDistance(distanceM: number): void {
    if (this.selectedSourceIds.size !== 1) return
    if (this.sizeLock !== "apparent") {
      const realM = this.numberOrUndefined(this.realWidthInput.value)
      if (realM !== undefined && realM > 0) {
        this.applyApparentWidth(ApparentSize.angularWidthDeg({ sizeM: realM, distanceM }))
      }
    }
    this.sceneElement.setDistanceHypothesis(this.currentSourceId, distanceM)
    this.refreshDepth()
  }

  /** Pins one reading: its field stops taking input, and the other two trade against each other. */
  private applySizeLock(): void {
    this.sizeLock = this.sizeLockSelect.value as typeof this.sizeLock
    this.apparentWidthInput.readOnly = this.sizeLock === "apparent"
    this.realWidthInput.readOnly = this.sizeLock === "real"
    this.objectDistanceInput.readOnly = this.sizeLock === "distance"
  }

  /** The selected shape's own apparent width, degrees, as the recording states it. */
  private currentApparentWidthDeg(): number | undefined {
    const shape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(this.ufoElement.currentTime, this.currentSourceId)
    if (!shape) return undefined
    return shape.angular?.widthDeg ?? this.currentProjection().pxToDeg(shape.bounds.width)
  }

  /** How far the selected shape is drawn right now, whatever decided it — see PhenomenonDepth. */
  private currentDistanceM(): number | undefined {
    return this.sceneElement.depthOf(this.currentSourceId)?.distanceM
  }

  /**
   * Resizes the selected shape on the canvas to subtend `widthDeg` — about its own centre (its
   * position is where the observer saw it, and has nothing to do with how big it was) and keeping
   * its aspect ratio (the width is one measurement; the outline's proportions are a separate
   * observation this must not overwrite). The angle is what the recording keeps; the metres that
   * led to it are forgotten the moment they have been applied, because they were never an
   * observation — the observer inferred the distance, then inferred the size from it.
   */
  private applyApparentWidth(widthDeg: number): void {
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    const shape = timeline.getInterpolatedShapeAt(t, this.currentSourceId)
    if (!shape) return
    const projection = this.currentProjection()
    const width = projection.degToPx(widthDeg)
    const height = shape.bounds.height * (shape.bounds.width === 0 ? 1 : width / shape.bounds.width)
    const bounds = {
      x: shape.bounds.x + (shape.bounds.width - width) / 2,
      y: shape.bounds.y + (shape.bounds.height - height) / 2,
      width,
      height
    }
    const angular = projection.ofBounds(bounds)
    const resized =
      shape.kind === "oval"
        ? { ...shape, bounds, angular }
        : { ...shape, bounds, angular, points: this.scalePoints(shape, bounds) }
    this.commitShapes(t, [{ sourceId: this.currentSourceId, shape: resized }])
    this.ufoElement.refresh()
    this.refreshApparentSize()
  }

  /** Rescales a polygon's own points to a new bounds, exactly as ShapeHandles.resizeShape does
   * for a handle drag — a physically-computed resize must reshape the outline the same way a
   * manual one does, or the points would keep the old bounds' scale and drift off the shape. */
  private scalePoints(shape: PolygonShape, bounds: ShapeBounds): ReadonlyArray<{ x: number; y: number }> {
    const scaleX = shape.bounds.width === 0 ? 1 : bounds.width / shape.bounds.width
    const scaleY = shape.bounds.height === 0 ? 1 : bounds.height / shape.bounds.height
    return shape.points.map(point => ({ x: point.x * scaleX, y: point.y * scaleY }))
  }

  /**
   * Offers the devices that existed when the sighting happened, and nothing else.
   *
   * Options ARE the registry, exactly as the source pickers are (see sourcePicker): adding a real
   * dated camera must never also mean adding markup and an element id for it. What the date adds is
   * a refusal — nobody photographed anything with a telephone in 1964 — which is the same kind of
   * negative statement the satellite line makes, and as useful.
   *
   * A device the recording ALREADY names is always offered even when its own dates exclude it, and
   * said to be out of its period rather than dropped. Dropping it would silently re-instrument a
   * account; saying so leaves the reader to judge, which is this project's whole posture.
   */
  /** The filters, named in the reader's language: the registry is the options, as for the instruments. */
  private refreshFilterOptions(): void {
    const names: Record<string, string> = {
      [Filters.NONE.id]: this.messages.filterNone,
      [Filters.SOLAR_VISUAL.id]: this.messages.filterSolarVisual,
      [Filters.SOLAR_PHOTO.id]: this.messages.filterSolarPhoto
    }
    const label = (filter: Filter): string => names[filter.id] ?? filter.name
    const built = [...this.filterSelect.options].map(option => option.textContent)
    // Built when the words change, not every tick: replacing the options of a select that is open closes it.
    if (built.length !== Filters.ALL.length || Filters.ALL.some((filter, i) => built[i] !== label(filter))) {
      const selected = this.filterSelect.value || Filters.NONE.id
      this.filterSelect.replaceChildren()
      for (const filter of Filters.ALL) {
        const option = document.createElement("option")
        option.value = filter.id
        option.textContent = label(filter)
        this.filterSelect.appendChild(option)
      }
      this.filterSelect.value = selected
    }
    // Which filters fit is the instrument's: the others stay listed, greyed, with the reason.
    const instrument = this.ufoElement?.sighting?.instrument
    for (const option of this.filterSelect.options) {
      const usable = !instrument || Filters.usableWith(Filters.byId(option.value), instrument)
      option.disabled = !usable
      option.title = usable ? "" : this.messages.filterNotForInstrument
    }
  }

  private refreshInstrumentOptions(): void {
    this.refreshPoseInstrumentOptions()
    const sighting = this.ufoElement.sighting
    const year = sighting.event.time?.year
    const current = sighting.instrument
    const headings: Record<InstrumentCategory, string> = {
      eye: this.messages.instrumentCategoryEye,
      camera: this.messages.instrumentCategoryCamera,
      dslr: this.messages.instrumentCategoryDslr,
      phone: this.messages.instrumentCategoryPhone,
      video: this.messages.instrumentCategoryVideo,
      binoculars: this.messages.instrumentCategoryBinoculars,
      telescope: this.messages.instrumentCategoryTelescope
    }
    // Nothing is hidden for its date: what existed and what did not are both listed, the second
    // greyed with the reason, so a reader sees the whole catalogue and why a choice is out of reach.
    // The recording's own instrument stays takable even out of its period: dropping it would
    // silently re-instrument an account, so it is said to be out of period instead.
    const choice = (instrument: Instrument): PickerNode => {
      const name = this.naming.instrument(instrument)
      const gap = Instruments.unavailability(instrument, year)
      if (!gap) return { id: instrument.id, label: name }
      const reason = (gap.kind === "before" ? this.messages.instrumentNotYetOnSale : this.messages.instrumentNoLongerOnSale)
        .replace("{year}", String(year))
        .replace("{from}", String(gap.from))
        .replace("{to}", String(gap.to))
      return instrument.id === current.id
        ? { id: instrument.id, label: this.messages.instrumentOutOfPeriod.replace("{name}", name), hint: reason }
        : { id: instrument.id, label: name, disabledReason: reason }
    }
    this.instrumentSelect.choices = Instruments.CATEGORIES.map(category => ({
      label: headings[category],
      children: INSTRUMENTS.filter(instrument => instrument.category === category).map(choice)
    })).filter(group => group.children.length > 0)
    this.instrumentSelect.value = this.instrumentSelect.value || current.id
  }

  /**
   * A shutter speed as photography writes it — "1/250" rather than "0.004".
   *
   * Not decoration: a observer's own account of a photograph says "a five-second exposure" or "a
   * five-hundredth", and a field that answers in thousandths of a second is a field nobody can
   * check against what they were told. Long poses stay decimal, because that is how those are said
   * too.
   */
  private static exposureText(seconds: number): string {
    if (seconds >= 1) return String(Math.round(seconds * 100) / 100)
    return `1/${Math.round(1 / seconds)}`
  }

  /**
   * What the field says the shutter did, as long as the device could do it.
   *
   * A camera is not a wish: a phone's night mode stops at ten seconds and an Instamatic had exactly
   * one speed, so a pose typed past what the device offered is not a account this recording can
   * hold — it would put a trail in the picture that the camera named on the same recording could
   * never have drawn. The value is brought back inside the device's own range, and the field then
   * shows what the recording holds (see syncOpticsFromInstrument, which rewrites it as soon as the
   * observer leaves the field): the correction is visible rather than announced, the same way the
   * focal length shows the millimetres a field really works out to.
   *
   * A device with no range at all is one with nothing to set — its own single speed stands.
   */
  private statedExposureSeconds(instrument: Instrument): number | undefined {
    const stated = SightingEditorElement.exposureSeconds(this.exposureInput.value)
    const range = instrument.exposureRangeSeconds
    if (!range) return instrument.exposureSeconds ?? stated
    if (stated === undefined) return undefined
    return Math.min(range.max, Math.max(range.min, stated))
  }

  /** The inverse, accepting either way of writing it. */
  private static exposureSeconds(text: string): number | undefined {
    const trimmed = text.trim()
    if (!trimmed) return undefined
    const fraction = /^(\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/.exec(trimmed)
    if (fraction) {
      const over = Number(fraction[1])
      const under = Number(fraction[2])
      return under > 0 ? over / under : undefined
    }
    const value = Number(trimmed)
    return Number.isFinite(value) && value > 0 ? value : undefined
  }

  /**
   * Shows what the device is set to, and lets a reader set only what the device could set.
   *
   * READ-ONLY IS THE COMMON CASE, and saying so is the point: an Instamatic's owner had one
   * aperture, one shutter speed and one focal length, so the three fields show 43 mm, f/11 and a
   * ninetieth of a second and refuse to be touched. A observer's account is not improved by
   * offering them settings their camera never had.
   *
   * The focal length is shown in millimetres for anything with a frame and in DEGREES for an eye,
   * which has no focal length — one value underneath (ObserverPose.fovDeg), two ways of writing it.
   */
  /** The choices of the instrument at the playhead: the recording's own first, then every other one the catalogue has. */
  private refreshPoseInstrumentOptions(): void {
    const selected = this.poseInstrumentSelect.value
    const own = document.createElement("option")
    own.value = ""
    own.textContent = this.messages.poseInstrumentOwn
    this.poseInstrumentSelect.replaceChildren(own, ...INSTRUMENTS.map(instrument => {
      const option = document.createElement("option")
      option.value = instrument.id
      option.textContent = this.naming.instrument(instrument)
      return option
    }))
    this.poseInstrumentSelect.value = selected
  }

  private syncOpticsFromInstrument(): void {
    const sighting = this.ufoElement.sighting
    // The one looked through at the playhead (see Sighting.instrumentAt): its own settings show while another than the recording's is.
    const instrument = sighting.instrumentAt(this.ufoElement.currentTime)
    const pose = resolveObserverPoseAt(sighting, this.ufoElement.currentTime)
    const frame = instrument.frame
    const fovDeg = pose?.fovDeg ?? Instruments.fieldOfViewDeg(instrument)

    const focal = frame ? Instruments.focalLengthMmFor(instrument, fovDeg) : fovDeg
    if (this.focalLengthInput !== this.shadow.activeElement) {
      this.focalLengthInput.value = focal === undefined ? "" : String(Math.round(focal * 10) / 10)
    }
    this.unitFocalLength.textContent = frame ? this.messages.unitMillimetres : this.messages.unitDegrees
    this.labelFocalLength.textContent = frame ? this.messages.focalLength : this.messages.fieldOfView
    // A fixed lens may be read but not set. An eye's field is always the reader's to state: it is
    // not a device setting at all, it is how much of their surroundings the observer took in.
    this.focalLengthInput.disabled = frame !== undefined && frame.focalRangeMm === undefined
    // One field for two things (see the label above), so its bounds are the ones it is showing:
    // a lens's own millimetres, or a field of view, which cannot reach a half-turn. Without this an
    // eye was offered a field of 1810°.
    this.focalLengthInput.min = String(frame ? frame.focalRangeMm?.minMm ?? 1 : 1)
    this.focalLengthInput.max = String(frame ? frame.focalRangeMm?.maxMm ?? 2000 : 179)
    NumberFields.fit(this.focalLengthInput.parentElement ?? this.shadow)
    // A device that fixes its lens leaves nothing to type, but what it takes in is still worth
    // reading: the field it gives, beside the millimetres it is stated in.
    this.focalFovOutput.textContent = frame && fovDeg !== undefined
      ? this.messages.fieldOfViewReadout.replace("{deg}", this.plain(fovDeg, fovDeg < 10 ? 1 : 0))
      : ""

    const fNumber = pose?.fNumber ?? instrument.fNumber
    if (this.fNumberInput !== this.shadow.activeElement) {
      this.fNumberInput.value = fNumber === undefined ? "" : String(fNumber)
    }
    // Nothing to show at all for a device with no diaphragm: an eye, and a phone whose one opening
    // is round and fixed.
    this.setRowVisible(this.fNumberInput, instrument.fNumber !== undefined)
    this.fNumberInput.disabled = instrument.fNumberRange === undefined
    this.fNumberInput.min = String(instrument.fNumberRange?.min ?? 0.7)
    this.fNumberInput.max = String(instrument.fNumberRange?.max ?? 64)

    const exposure = sighting.exposureAt(this.ufoElement.currentTime)
    if (this.exposureInput !== this.shadow.activeElement) {
      // What is shown IS what the recording holds — including a pose brought back inside the
      // device's own range (see statedExposureSeconds).
      this.exposureInput.value = exposure === undefined ? "" : SightingEditorElement.exposureText(exposure)
    }
    this.setRowVisible(this.exposureInput, instrument.exposureSeconds !== undefined)
    // Glass in front and what is on it lay ghosts over a picture a device records: an eye has none to show.
    for (const field of [this.lensGlassSelect, this.lensDropsInput, this.lensCondensationInput, this.lensDirtInput, this.lensShelteredInput]) {
      this.setRowVisible(field, LensGhosts.records(instrument))
    }
    // The recording's shutter, film, speed, metering and glass are its own instrument's: read-only while another is looked through.
    const own = sighting.ownInstrumentAt(this.ufoElement.currentTime)
    this.exposureInput.disabled = instrument.exposureRangeSeconds === undefined || !own
    for (const field of [this.isoInput, this.lensGlassSelect, this.lensDropsInput, this.lensCondensationInput, this.lensDirtInput, this.lensShelteredInput]) {
      field.disabled = !own
    }
    // A speed and a way of metering are a device's that records: a film or a sensor. Metering is only that of one setting its own exposure.
    const medium = instrument.medium
    if (this.isoInput !== this.shadow.activeElement) this.isoInput.value = sighting.iso === undefined ? "" : String(sighting.iso)
    this.syncFilmStocks(sighting, instrument)
    const stock = FilmStocks.byId(sighting.film)
    this.isoInput.placeholder = medium ? (medium.autoExposure ? "auto" : String(stock?.iso ?? medium.iso)) : ""
    this.setRowVisible(this.isoInput, medium !== undefined)
    this.meteringSelect.value = sighting.metering ?? ""
    this.setRowVisible(this.meteringSelect, medium?.autoExposure === true)
    this.meteringSelect.disabled = sighting.iso !== undefined
    this.syncThermalDisplay(sighting, medium, own)

    // Only ever askable of something that can be focused at all, which is to say something with a
    // lens and a diaphragm: an eye is not focused BY the observer, and its depth of field is not
    // what a reconstruction turns on.
    if (this.focusDistanceInput !== this.shadow.activeElement) {
      this.focusDistanceInput.value = pose?.focusDistanceM === undefined ? "" : String(pose.focusDistanceM)
    }
    this.setRowVisible(this.focusDistanceInput, frame !== undefined && instrument.fNumber !== undefined)
    if (this.filterSelect !== this.shadow.activeElement) this.filterSelect.value = Filters.byId(pose?.filter).id
    if (this.poseInstrumentSelect !== this.shadow.activeElement) {
      this.poseInstrumentSelect.value = pose?.instrument === undefined || pose.instrument === sighting.instrumentId ? "" : pose.instrument
    }
    // The device decides which of its settings show, and so how many a fold holds back: counted once they are shown or hidden above.
    // Not while playing: the playhead moving changes no setting shown, and measuring every section at every frame forced a layout of
    // the whole form each time (a third of a frame on Silly-le-Long).
    if (this.ufoElement.playbackState !== "playing") this.sectionFolds?.refresh()
  }

  /**
   * Moves every pose whose field was never really stated onto the new instrument's own field.
   *
   * The rule, and it is the whole reason this is not a blanket overwrite: a field that still reads
   * as the OLD instrument's is one nobody chose — this recorder wrote it from that instrument's
   * optics — so it follows the change. Any other value was meant by somebody (a zoom, binoculars,
   * a hand-authored file), and a picker must not quietly edit a account. Same distinction the
   * weather fields draw between a looked-up reading and a observer's own declaration.
   */
  private retuneFieldOfView(previous: Instrument): void {
    const sighting = this.ufoElement.sighting
    const was = Instruments.fieldOfViewDeg(previous)
    const now = Instruments.fieldOfViewDeg(sighting.instrument)
    for (const keyframe of [...sighting.observerTrack.allKeyframes]) {
      if (Math.abs(keyframe.pose.fovDeg - was) > SAME_FIELD_EPSILON_DEG) continue
      sighting.observerTrack.addKeyframe(keyframe.t, { ...keyframe.pose, fovDeg: now })
    }
  }

  /**
   * Moves the shutter onto the new device, the same way the field of view moves.
   *
   * Two cases, and the distinction is the one this file draws everywhere: a speed that still reads
   * as the OLD device's own is one nobody stated, so it simply follows — a recording that never
   * mentioned a shutter must not end up claiming the previous camera's. A speed somebody DID state
   * is kept, but held to what the new device could do: a ten-minute pose typed on an SLR does not
   * survive a switch to a phone that stops at ten seconds, and a camera with no range at all (an
   * Instamatic, an eye) leaves nothing to state.
   */
  private retuneExposure(previous: Instrument): void {
    const sighting = this.ufoElement.sighting
    const stated = sighting.exposureSeconds
    const range = sighting.instrument.exposureRangeSeconds
    if (stated === undefined || stated === previous.exposureSeconds || !range) {
      sighting.exposureSeconds = undefined
      return
    }
    sighting.exposureSeconds = Math.min(range.max, Math.max(range.min, stated))
  }

  /** The field of view the observer's own pose declares at the current playhead, falling back to
   * whatever the INSTRUMENT takes in — what the apparent-size math must project through, rather
   * than a fixed sixty degrees, so a recording that states a different field (a zoom, a pair of
   * binoculars) stays self-consistent. */
  private currentFovDeg(): number {
    const sighting = this.ufoElement.sighting
    return (
      resolveObserverPoseAt(sighting, this.ufoElement.currentTime)?.fovDeg ??
      Instruments.fieldOfViewDeg(sighting.instrument)
    )
  }

  /** How this recording's own instrument turns an angle into a pixel at the playhead — an eye and a
   * camera lens do not agree, and every size the toolbar shows or applies has to go through the one
   * the file declares (see Instrument.ts). */
  private currentProjection(): ImageProjection {
    return ImageProjection.of(this.ufoElement.sighting.instrument, this.ufoElement.canvasElement.height, this.currentFovDeg())
  }

  /** Reads back what the selected shape actually subtends on screen — always from its real
   * `bounds`, never from the size/distance fields, so it stays honest for a shape drawn purely by
   * eye (the common case, and the one that most needs telling that it spans 19 degrees, i.e. 37
   * full Moons). Blank when there's no single shape to describe. */
  private refreshApparentSize(): void {
    const shape =
      this.selectedSourceIds.size === 1
        ? this.ufoElement.sighting.timeline.getInterpolatedShapeAt(this.ufoElement.currentTime, this.currentSourceId)
        : undefined
    if (!shape) {
      this.apparentSizeOutput.textContent = ""
      if (!this.hasFocus(this.apparentWidthInput)) this.apparentWidthInput.value = ""
      this.refreshRealSize()
      return
    }
    const degrees = shape.angular?.widthDeg ?? this.currentProjection().pxToDeg(shape.bounds.width)
    const moons = ApparentSize.inMoons(degrees)
    // The field is a number, so it takes a plain one; the Moons are a sentence, and follow the
    // reader's own locale (a comma in French) like every other number a browser formats.
    if (!this.hasFocus(this.apparentWidthInput)) this.apparentWidthInput.value = this.plain(degrees, degrees < 1 ? 2 : 1)
    this.apparentSizeOutput.textContent = this.messages.apparentSize
      .replace("{moons}", moons.toLocaleString(undefined, { maximumFractionDigits: moons < 10 ? 1 : 0 }))
    this.refreshRealSize()
  }

  /** Whether `input` is the field whose own typing is being applied right now — the one field a
   * sync must not overwrite, or the digits would change under the reader's fingers. Typing, and
   * not focus: a field keeps the focus while the pointer goes on to resize the shape on the canvas,
   * and a focused field that never updated was a reading that lied for as long as it was looked
   * at. */
  private hasFocus(input: HTMLElement): boolean {
    return this.typingIn === input
  }

  /** The field whose input event is being handled — see hasFocus. */
  private typingIn?: HTMLElement

  /** Runs one field's own input handling with that field protected from the syncs it triggers. */
  private typing(input: HTMLElement, apply: () => void): void {
    this.typingIn = input
    try {
      apply()
    } finally {
      this.typingIn = undefined
    }
  }

  /** A number for a number field: a point, never a locale's comma, at the given precision. */
  private plain(value: number, digits: number): string {
    return String(Number(value.toFixed(digits)))
  }

  /**
   * Says what the recording can actually establish about the object's real width — and, far more
   * often, that it cannot establish anything.
   *
   * This is the other half of dropping stored sizes (see BaseShape.angular). A account states an
   * angle; meters only ever follow from the object being seen to cross something whose distance is
   * known, which is an inequality, not a measurement — so what shows here is a range, a one-sided
   * bound, or an honest "unknown". A observer alone under an empty night sky has crossed nothing,
   * and no amount of confidence in their "about a hundred feet" changes that.
   *
   * Blank for a multiple selection, like the apparent size above it: a range belongs to one object.
   */
  /**
   * What the stated blur is worth as a distance, through the instrument the recording names.
   *
   * The depth of field this scene draws runs one way: the recording states a lens, and the world
   * is blurred by how far each thing stands. It deliberately leaves the observer's own object
   * sharp, because that object's distance is the very unknown a reconstruction is about. A blur
   * the observer STATED runs the same geometry backwards and bounds it — which DepthOfField's own
   * doc comment called for before there was anything to state it with: "an object photographed as
   * a blur, in a picture whose horizon is sharp, was CLOSE".
   *
   * Only for a lens focused at infinity, which is where a camera pointed at the sky sits and is
   * also the only case with ONE answer: a lens focused at 40 m blurs a thing at 20 as much as a
   * thing at 90, and printing either would be choosing. And only for an instrument with a frame:
   * an eye's pupil is an aperture in name only here, with no film for a circle of confusion to
   * land on. In both other cases this says why it cannot say, rather than nothing.
   */
  private refreshBlurDistanceBound(): void {
    const blur = this.currentAppearance.blur
    if (blur <= 0 || this.selectedSourceIds.size !== 1) {
      this.blurBoundOutput.textContent = ""
      return
    }
    const instrument = this.ufoElement.sighting.instrument
    const frame = instrument.frame
    if (!frame) {
      this.blurBoundOutput.textContent = this.messages.blurBoundNoInstrument
      return
    }
    // Read off the POSE, not off the three optics fields. Those hold whatever is being typed into
    // them, committed or not — a focal length keyed in and not yet applied made this state a bound
    // for a lens the recording did not have, and the field then snapped back to the old value with
    // the bound left standing. The pose is what the file says.
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    const focusM = pose?.focusDistanceM
    if (focusM !== undefined) {
      this.blurBoundOutput.textContent = this.messages.blurBoundNotAtInfinity.replace("{focus}", this.meters(focusM))
      return
    }
    const focalLengthMm = (pose ? Instruments.focalLengthMmFor(instrument, pose.fovDeg) : undefined) ?? frame.focalLengthMm
    const fNumber = pose?.fNumber ?? instrument.fNumber
    if (fNumber === undefined || focalLengthMm <= 0) {
      this.blurBoundOutput.textContent = ""
      return
    }
    // The drawn blur is a radius in canvas pixels; a circle of confusion is a diameter in
    // millimetres on the frame. Both conversions, in that order — the same pixels-to-frame scale
    // DepthOfFieldPass uses for the world it blurs, so the two readings of one lens agree.
    const canvasHeightPx = this.ufoElement.canvasElement.height
    if (canvasHeightPx <= 0) return
    const circleMm = ((2 * BLUR_RADIUS_UNIT * blur) / canvasHeightPx) * frame.heightMm
    // c = f² / (N·d) rearranged. Focused at infinity, the disc is the aperture's own image and
    // grows without limit as the object comes closer, so this inverts cleanly.
    const subjectM = (focalLengthMm * focalLengthMm) / (fNumber * circleMm) / 1000
    this.blurBoundOutput.textContent = this.messages.blurBound.replace("{max}", this.meters(subjectM))
  }

  private refreshRealSize(): void {
    this.refreshDepth()
    if (this.selectedSourceIds.size !== 1) {
      this.realSizeOutput.textContent = ""
      return
    }
    const sourceId = this.currentSourceId
    const { minM, maxM } = this.sceneElement.sizeRangeOf(sourceId)
    if (minM === undefined && maxM === undefined) {
      this.realSizeOutput.textContent = this.messages.realSizeUnknown
      return
    }
    // What set each bound, said as the inequality on distance it is: that is what the account established, the width only follows from it.
    const basis = this.sceneElement.sizeBasisOf(sourceId)
    const crossings = [
      basis.lower && this.crossingSentence(this.messages.realBehind, basis.lower),
      basis.upper && this.crossingSentence(this.messages.realInFront, basis.upper)
    ].filter((sentence): sentence is string => sentence !== undefined)
    if (this.sceneElement.sizeContradictory(sourceId)) {
      this.realSizeOutput.textContent = [this.messages.realSizeContradiction, ...crossings].join(" ")
      return
    }
    const size = minM !== undefined && maxM !== undefined
      ? this.messages.realSizeBetween.replace("{min}", this.meters(minM)).replace("{max}", this.meters(maxM))
      : minM !== undefined ? this.messages.realSizeAtLeast.replace("{min}", this.meters(minM)) : this.messages.realSizeAtMost.replace("{max}", this.meters(maxM!))
    // How far it was at the playhead, read back from the size through how wide it looked there: one bound is enough for one inequality.
    const here = this.sceneElement.distanceRangeAt(sourceId, this.ufoElement.currentTime)
    const distance = here.minM !== undefined && here.maxM !== undefined
      ? this.messages.realDistanceHere.replace("{min}", this.meters(here.minM)).replace("{max}", this.meters(here.maxM))
      : here.minM !== undefined ? this.messages.realDistanceHereAtLeast.replace("{min}", this.meters(here.minM))
        : here.maxM !== undefined ? this.messages.realDistanceHereAtMost.replace("{max}", this.meters(here.maxM)) : undefined
    // The field above shows what the DRAWING distance implies; this line says what the scene
    // ESTABLISHES. The two are different things, and when they disagree the reader is told so
    // rather than left to notice a number outside its own bounds.
    const shownM = this.numberOrUndefined(this.realWidthInput.value)
    const outside = shownM !== undefined && ((minM !== undefined && shownM < minM) || (maxM !== undefined && shownM > maxM))
    this.realSizeOutput.textContent = [size, ...crossings, distance, outside ? this.messages.realSizeOutside : undefined]
      .filter((sentence): sentence is string => sentence !== undefined).join(" ")
  }

  /** A crossing that set a bound, as a sentence: the decor crossed, when, and the distance it stood at, which the phenomenon was beyond or short of. */
  private crossingSentence(template: string, basis: SizeBasis): string {
    const decor = this.ufoElement.sighting.decor.find(candidate => candidate.id === basis.decorId)
    const what = decor ? this.decorLabel(decor) : basis.decorId ?? ""
    const when = basis.t === undefined ? "" : `${this.decimal(basis.t / 1000, 1)} s`
    return template.replace("{what}", what).replace("{when}", when).replace("{distance}", this.meters(basis.distanceM))
  }

  /** A length in meters at the precision it is actually known to — two decimals under a meter, one
   * up to ten, none beyond. A bound derived from a raycast against a hangar is not a millimeter
   * measurement, and printing it as one would claim a precision the inequality never had. Decimal
   * separator follows the reader's own locale, like every other number a browser formats. */
  /** A number with a fixed number of decimals, in the reader's own notation — which in French is a
   * comma. Written out rather than reached for with toFixed, because toFixed always produces a
   * point and a French line reading "2.5×" beside "6,6/h" is the kind of wart that makes a page
   * read as machine output. */
  private decimal(value: number, digits: number): string {
    return value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  }

  private clearDistanceHypothesis(): void {
    if (this.selectedSourceIds.size !== 1) return
    this.sceneElement.setDistanceHypothesis(this.currentSourceId, undefined)
    this.refreshDepth()
  }

  /**
   * Where a new body starts (see BodyEditor.addBody), at the playhead: standing for the selected
   * shape, in its direction (the one it states, else the one the observer faced), at the distance
   * the scene draws it and as big as its apparent width is there; or, with no shape drawn at this
   * instant, where the observer is looking. When that line of sight goes into the ground before that
   * distance, the body stands on the ground at that distance: placed in the air along it, it was
   * under the relief and nothing of it showed (a craft in the hollow at Socorro).
   */
  private newBodyStart(): { sourceId?: string, label?: string, keyframe: BodyKeyframe } | undefined {
    const sourceId = this.currentSourceId
    const t = this.ufoElement.currentTime
    const shape = sourceId === undefined ? undefined : this.ufoElement.sighting.timeline.getInterpolatedShapeAt(t, sourceId)
    // To the decimetre, the centimetre and the hundredth of a degree: a starting point typed into a
    // file, not a float's last bits.
    const round = (value: number, decimals: number) => Number(value.toFixed(decimals))
    const aim = shape?.aim ?? { azimuthDeg: Number(this.headingInput.value) || 0, altitudeDeg: Number(this.pitchInput.value) || 0 }
    const drawnAtM = (shape ? this.sceneElement.depthOf(sourceId)?.distanceM : undefined) ?? DEFAULT_NEW_BODY_DISTANCE_M
    const groundM = this.sceneElement.groundAlong(aim.azimuthDeg, aim.altitudeDeg, t)
    const onGround = groundM !== undefined && groundM < drawnAtM
    const distanceM = round(drawnAtM, 1)
    const widthDeg = shape?.angular?.widthDeg
    const heightDeg = shape?.angular?.heightDeg
    const sizeM = widthDeg !== undefined && heightDeg !== undefined && widthDeg > 0 && heightDeg > 0
      ? { widthM: round(ApparentSize.sizeMAt(distanceM, widthDeg), 2), lengthM: round(ApparentSize.sizeMAt(distanceM, widthDeg), 2), heightM: round(ApparentSize.sizeMAt(distanceM, heightDeg), 2) }
      : undefined
    const direction = { azimuthDeg: round(aim.azimuthDeg, 2), altitudeDeg: round(aim.altitudeDeg, 2) }
    // On the ground at that distance, not where the line first meets it: that can be the slope
    // under the observer's own feet, fifteen metres off, which made an 11 cm body (see BodyKeyframe).
    const keyframe: BodyKeyframe = { t, ...direction, distanceM, ...(onGround ? { onGround: true } : {}), ...(sizeM ? { sizeM } : {}) }
    return shape
      ? { sourceId, label: this.shapeLabel(sourceId), keyframe }
      : { keyframe }
  }

  /**
   * The Bodies part of the Phenomenon group, fetched and built the first time it is opened: a
   * chunk of its own, since most authors draw shapes and never open it (see BodyEditor).
   */
  private loadBodyEditor(): Promise<BodyEditor> {
    this.bodyEditorLoading ??= import("./BodyEditor.js").then(({ BodyEditor }) => {
      this.bodyEditor = new BodyEditor(this.shadow.getElementById("body-editor")!, {
        sighting: () => this.ufoElement.sighting,
        bodySelected: () => this.bodiesEventsPanel.render(),
        said: () => this.said,
        writingLanguage: () => this.writingLanguage,
        positionPlace: () => this.framePlace(),
        modelProvider: () => this.decorModelProvider,
        modelPicker: () => this.modelPicker,
        shapes: () => this.bodyShapeIds().map(id => ({ id, label: this.shapeLabel(id) })),
        changed: () => {
          this.ufoElement.refresh()
          this.refreshParamSummary()
          this.syncBodiesShown()
        },
        newBodyStart: () => this.newBodyStart(),
        lookAt: body => this.lookAtBody(body),
        currentTime: () => this.ufoElement.currentTime,
        seekTo: t => { this.ufoElement.currentTime = t },
        duration: () => this.ufoElement.seekableDuration,
        readingOf: (body, t) => this.sceneElement.bodyReading(body, t),
        groundAlong: (azimuthDeg, altitudeDeg, t) => this.sceneElement.groundAlong(azimuthDeg, altitudeDeg, t)
      }, this.language)
      return this.bodyEditor
    })
    return this.bodyEditorLoading
  }


  /** The parts of the Sky group made from kinds that are open now. */
  private openSkyParts(): SkyPart[] {
    return [...this.skyParts.values()].filter(part => !part.panel.hidden)
  }

  /** The parts the registry's kinds ask for now, in their order: what buildSkyParts makes the Sky group hold. */
  private wantedSkyParts(): Omit<SkyPart, "tab" | "label" | "panel">[] {
    const interpretations = InterpretationRegistry.kinds().filter(kind => kind.editor).map(kind => ({
      key: `interpretation:${kind.key}`, id: `interpretation-${kind.key}`, category: "interpretation" as const, kind, titles: kind.messages,
      create: () => kind.editor!().then(create => (container: HTMLElement): SkyPartEditor => create(container, {
        sighting: () => this.ufoElement.sighting,
        said: () => this.said,
        writingLanguage: () => this.writingLanguage,
        positionPlace: () => this.framePlace(),
        shapes: () => this.bodyShapeIds().map(id => ({ id, label: this.shapeLabel(id) })),
        currentTime: () => this.ufoElement.currentTime,
        duration: () => this.ufoElement.seekableDuration,
        seekTo: t => this.goToMark(t),
        // Its edits are of the interpretation, which the scene computes the bodies from again when given another one (see syncBodiesShown).
        changed: () => {
          this.ufoElement.refresh()
          this.refreshParamSummary()
          this.syncBodiesShown()
        }
      }, this.language))
    }))
    const skyEvents = SKY_EVENT_SOURCES.map(source => SkyEventKinds.of(source)).filter(kind => kind.editor).map(kind => ({
      key: `skyEvent:${kind.key}`, id: `sky-event-${kind.key}`, category: "skyEvent" as const, kind, titles: kind.messages,
      create: () => kind.editor!().then(create => (container: HTMLElement): SkyPartEditor => create(container, {
        sighting: () => this.ufoElement.sighting,
        said: () => this.said,
        writingLanguage: () => this.writingLanguage,
        positionPlace: () => this.framePlace(),
        currentTime: () => this.ufoElement.currentTime,
        duration: () => this.ufoElement.seekableDuration,
        seekTo: t => this.goToMark(t),
        pointAt: (azimuthDeg, altitudeDeg) => {
          this.headingInput.value = String(this.rounded(azimuthDeg))
          this.pitchInput.value = String(this.rounded(altitudeDeg))
          this.updateObserver()
        },
        changed: () => {
          this.ufoElement.refresh()
          this.refreshParamSummary()
          this.sceneElement.redrawSky()
        }
      }, this.language))
    }))
    return [...interpretations, ...skyEvents]
  }

  /**
   * A part of the Sky group for each kind that has an editor (see wantedSkyParts): a tab after the Sky group's own, in the registry's order,
   * and its panel. Said again when a module brings or takes away a kind; a part whose kind went is removed, with its editor.
   */
  /** Puts the pictogram of a part's tab before its name, as the groups' tabs have theirs (see Icons.part). */
  private static pictureTab(tab: HTMLElement): void {
    const icon = Icons.part(tab.getAttribute("aria-controls") ?? "")
    if (icon && !tab.querySelector("svg")) tab.insertAdjacentHTML("afterbegin", icon)
  }

  private buildSkyParts(): void {
    const strip = this.shadow.getElementById("weather-tabs")
    const panelBefore = this.shadow.getElementById("sky-event-parts")
    if (!strip || !panelBefore) return
    const wanted = this.wantedSkyParts()
    for (const [key, part] of this.skyParts) {
      if (wanted.some(candidate => candidate.key === key && candidate.kind === part.kind)) continue
      if (part.tab.getAttribute("aria-expanded") === "true") {
        const first = this.subgroupTabs.find(tab => tab.parentElement === strip && tab !== part.tab)
        if (first) this.openSubgroup(first)
      }
      part.tab.remove()
      part.panel.remove()
      this.subgroupTabs.splice(this.subgroupTabs.indexOf(part.tab), 1)
      this.skyParts.delete(key)
    }
    for (const want of wanted) {
      if (this.skyParts.has(want.key)) continue
      const tab = document.createElement("button")
      tab.className = "subgroup-tab"
      tab.type = "button"
      tab.setAttribute("aria-controls", want.id)
      tab.setAttribute("aria-expanded", "false")
      const label = document.createElement("span")
      label.id = `label-${want.id}`
      this.nameSkyPart(label, want.titles)
      tab.append(label)
      SightingEditorElement.pictureTab(tab)
      tab.addEventListener("click", () => this.openSubgroup(tab))
      strip.append(tab)
      this.subgroupTabs.push(tab)
      const panel = document.createElement("section")
      panel.className = "subgroup-panel"
      panel.id = want.id
      panel.hidden = true
      panel.setAttribute("aria-labelledby", label.id)
      const toolbar = document.createElement("div")
      toolbar.className = "toolbar"
      const container = document.createElement("div")
      container.id = `${want.id}-editor`
      toolbar.append(container)
      panel.append(toolbar)
      panelBefore.before(panel)
      this.skyParts.set(want.key, { ...want, tab, label, panel })
    }
    // In the registry's order, whenever they came: the interpretations' before the events of the sky.
    for (const want of wanted) {
      const part = this.skyParts.get(want.key)!
      strip.append(part.tab)
      panelBefore.before(part.panel)
    }
  }

  /** The words of the providers of perception, each from its own catalog, in the editor's language (see ObserverProvider.messages). */
  private applyPerceptionLabels(): void {
    const language = this.decidedLanguage
    if (language === undefined) return
    const catalogs = [...new Set(ObserverProviders.ALL.map(provider => provider.messages))]
    void Promise.all(catalogs.map(catalog => catalog.load(language))).then(all => {
      if (this.decidedLanguage === language) this.perceptionSettings.labels = Object.assign({}, ...all)
    }, () => undefined)
  }

  /** Names a part's tab in the editor's language, once the kind's texts have come (see MessageCatalog). */
  private nameSkyPart(label: HTMLElement, titles: MessageCatalog<{ title: string }>): void {
    const language = this.decidedLanguage
    if (language === undefined) return
    void titles.load(language).then(texts => {
      if (this.decidedLanguage === language) label.textContent = texts.title
    }, () => undefined)
  }

  /**
   * The editor of a part, fetched and built the first time it is opened: a chunk of its own, since a recording has such a thing only when
   * somebody has put one in.
   */
  private loadSkyPartEditor(part: SkyPart): Promise<SkyPartEditor> | undefined {
    part.loading ??= part.create().then(create => {
      part.editor = create(part.panel.querySelector<HTMLElement>(`#${part.id}-editor`)!)
      return part.editor
    })
    return part.loading
  }


  /** Turns the observer towards a body — see BodyEditorHost.lookAt, and lookAtDecor for the decor's. */
  private lookAtBody(body: BodyJson): void {
    const direction = this.sceneElement.directionToBody(body, this.ufoElement.currentTime)
    if (!direction) return
    this.headingInput.value = String(Math.round(direction.azimuthDeg * 10) / 10)
    this.pitchInput.value = String(Math.round(direction.altitudeDeg * 10) / 10)
    this.updateObserver()
  }

  /**
   * Says where the selected shape is drawn and why, and fills the distance and real-width fields
   * from it — so an edit starts from where the thing already stands.
   */
  private refreshDepth(): void {
    const depth = this.selectedSourceIds.size === 1 ? this.sceneElement.depthOf(this.currentSourceId) : undefined
    if (!depth) {
      this.depthBasisOutput.textContent = ""
      if (!this.hasFocus(this.objectDistanceInput)) this.objectDistanceInput.value = ""
      if (!this.hasFocus(this.realWidthInput)) this.realWidthInput.value = ""
      return
    }
    const m = this.meters(depth.distanceM)
    if (!this.hasFocus(this.objectDistanceInput)) {
      this.objectDistanceInput.value = this.plain(depth.distanceM, depth.distanceM < 10 ? 1 : 0)
    }
    const deg = this.currentApparentWidthDeg()
    if (!this.hasFocus(this.realWidthInput)) {
      const realM = deg === undefined || deg <= 0 ? undefined : ApparentSize.sizeMAt(depth.distanceM, deg)
      this.realWidthInput.value = realM === undefined ? "" : this.plain(realM, realM < 1 ? 2 : realM < 10 ? 1 : 0)
    }
    this.clearDistanceHypothesisButton.hidden = depth.basis !== "hypothesis"
    const message = {
      stated: this.messages.depthStated,
      hypothesis: this.messages.depthHypothesis,
      derived: this.messages.depthDerived,
      bounded: this.boundedDepthMessage(),
      conventional: this.messages.depthConventional
    }[depth.basis]
    this.depthBasisOutput.textContent = message.replace("{m}", m)
  }

  /** How a depth drawn from what the phenomenon crossed is said: behind something, in front of something, or both, as the scene established. */
  private boundedDepthMessage(): string {
    const { minM, maxM } = this.sceneElement.sizeRangeOf(this.currentSourceId)
    if (minM !== undefined && maxM === undefined) return this.messages.depthBehind
    if (maxM !== undefined && minM === undefined) return this.messages.depthInFront
    return this.messages.depthBounded
  }

  /**
   * The one way this editor writes shapes into the timeline.
   *
   * Every gesture moves a BOX — that is what the pointer has — and a box only says "so many pixels
   * from wherever the observer faced". The recording's own statement is the DIRECTION (BaseShape.aim),
   * which the scene stands the shape along; it used to be filled in only on save, so between two
   * saves a shape dragged across the canvas stood in the scene where it had been and its handles
   * went where the pointer took them. Written here, at the instant the box changes, from the same
   * arithmetic the save uses (see SightingShapes.aimOf), so the two never disagree for longer than
   * one frame.
   */
  private commitShapes(t: number, shapes: ShapeState[]): void {
    const sighting = this.ufoElement.sighting
    // The angle too, for the same reason as the direction: a handle drag moves the box, and the
    // recording's own statement of size (BaseShape.angular) used to be re-derived from it only on
    // save — so between two saves the scene stood a resized shape at the distance its OLD angle
    // implied, and the apparent-width field went on reading the old angle under new handles.
    const projection = ImageProjection.of(sighting.instrument, ApparentSize.CANVAS_HEIGHT_PX, SightingShapes.fovOf(sighting, t))
    // The seek bar spans the whole declared observation while nothing is recorded; a keyframe placed
    // on it is a position IN that observation, so the recording keeps its length instead of ending
    // (and being stretched) at this keyframe — see Timeline.setSpan.
    const seekable = this.ufoElement.seekableDuration
    if (seekable > sighting.timeline.duration) sighting.timeline.setSpan(seekable)
    sighting.timeline.addKeyframe(
      t,
      shapes.map(state => {
        const aim = SightingShapes.aimOf(sighting, t, state.shape.bounds)
        const angular = projection.ofBounds(state.shape.bounds)
        // No direction to state (the pose has no heading yet) means no direction at all: keeping the
        // one the shape carried would stand it in the scene where it WAS while its box, handles
        // and every later read follow the pointer.
        const { aim: _stale, ...rest } = state.shape
        return { ...state, shape: aim ? { ...rest, aim, angular } : { ...rest, angular } }
      })
    )
  }

  private meters(value: number): string {
    const digits = value < 1 ? 2 : value < 10 ? 1 : 0
    // With its unit, the one the reader shows lengths in (see QuantityInputElement).
    return QuantityElement.say(value, "m", digits)
  }

  /** Name is mandatory for a shape too, same reasoning and same "flagged, not blocked"
   * convention as DecorObject's own updateDecorTitleValidity — addShape() always fills it with a
   * real generated label from the start (see shapeLabel), so an empty field here only ever means
   * it was cleared afterward, and that the shape goes by its number wherever it is named (see UfoElement.shapeName), which this flag
   * steers away from. Not raised at all while multiple shapes are selected — the field is already
   * disabled then (see updateAppearanceFieldsDisabledState), showing blank because
   * there's no single value to display, not because anything's actually missing. */
  private updateShapeTitleValidity(): void {
    const missing = this.selectedSourceIds.size === 1 && this.ufoElement.sighting.timeline.sourceIds.length > 0 && this.shapeTitleInput.value === ""
    this.shapeTitleInput.classList.toggle("invalid", missing)
    this.shapeTitleInput.setAttribute("aria-invalid", String(missing))
  }

  /** A shape/source's display label: its title if one's been given (at the current playhead), else the name it goes by without one,
   * which is what addShape() fills a fresh shape's title with and what pointing at it says (see UfoElement.shapeName). */
  private shapeLabel(sourceId: string): string {
    const shape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(this.ufoElement.currentTime, sourceId)
    return UfoElement.shapeName(this.said.read(shape?.title), sourceId, this.messages.shape)
  }

  /** Creates a genuinely new, independent shape/source, staggered diagonally away from
   * existing ones so it's immediately visible/distinguishable rather than stacked exactly on
   * top of an existing shape. */
  private addShape(): void {
    if (this.isRecording) return
    const timeline = this.ufoElement.sighting.timeline
    this.currentSourceId = this.newSourceIds(1)[0]
    this.selectedSourceIds = new Set([this.currentSourceId])
    this.applyAppearanceAtPlayhead(this.offsetDefaultBounds(timeline.sourceIds.length))
    // Filled with a real generated name from the start — same "never leave Name empty by
    // default" fix as DecorObject's addDecor(), and for the same reason: an untitled shape left
    // UfoElement's own on-canvas hover tooltip showing nothing at all, and the dropdown/delete-
    // confirmation prompt falling back to an internal-looking sourceId ("ufo-2") instead of a
    // real name. shapeLabel() itself derives this from currentSourceId (title is still unset at
    // this point, so it falls straight through to the "ufo-N" -> "Shape N" branch) — the same
    // formula shapeLabel() falls back to later if the title is ever cleared again, see its own
    // doc comment on why that matters. updateShapeTitle() both writes it and refreshes the
    // dropdown, so no separate refreshSourceList() call is needed here.
    this.shapeTitleInput.value = this.shapeLabel(this.currentSourceId)
    this.updateShapeTitle()
  }

  /** The ids `count` new shapes take: the first shape of an empty recording takes the id that was waiting for it ("ufo-1"), the
   * others the next "ufo-N" nobody has. */
  private newSourceIds(count: number): string[] {
    const timeline = this.ufoElement.sighting.timeline
    const ids: string[] = []
    if (timeline.sourceIds.length === 0 && this.currentSourceId !== undefined) ids.push(this.currentSourceId)
    const taken = new Set([...timeline.sourceIds, this.currentSourceId])
    let n = taken.size + 1
    while (ids.length < count) {
      while (taken.has(`ufo-${n}`)) n++
      ids.push(`ufo-${n}`)
      taken.add(`ufo-${n}`)
    }
    return ids
  }

  /** What the "+" of the shapes offers: an oval, a polygon, then the models (see ShapeModel). */
  private shapeAddKinds(): AddMenuKind[] {
    const m = this.messages
    const modelLabels: Record<string, string> = {
      triangle: m.modelTriangle, saucer: m.modelSaucer, cigar: m.modelCigar, chevron: m.modelChevron, light: m.modelLight
    }
    return [
      { value: "oval", label: m.oval },
      { value: "polygon", label: m.polygon },
      ...ShapeModel.ALL.map(model => ({ value: model.id, label: modelLabels[model.id] }))
    ]
  }

  /** Adds the shapes of a model where addShape would add one, each named after the model ("Saucer 3, dome"), grouped when there are
   * several, and all of them selected — so the first drag moves the model whole, and the group's context menu takes it apart. */
  private addModel(model: ShapeModel): void {
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    const timeline = this.ufoElement.sighting.timeline
    const bounds = model.boundsAt(this.offsetDefaultBounds(timeline.sourceIds.length))
    const shapes = model.shapesIn(bounds, this.currentAppearance)
    const ids = this.newSourceIds(shapes.length)
    const label = this.shapeAddKinds().find(kind => kind.value === model.id)!.label
    const number = /^ufo-(\d+)$/.exec(ids[0])?.[1] ?? ""
    const partLabels = { disc: this.messages.modelPartDisc, dome: this.messages.modelPartDome }
    const states = shapes.map((shape, i) => {
      const part = model.partNames[i]
      const title = part ? `${label} ${number}, ${partLabels[part]}` : `${label} ${number}`
      return { sourceId: ids[i], shape: { ...shape, title: this.said.write(undefined, title, this.writingLanguage) } }
    })
    this.commitShapes(this.ufoElement.currentTime, states)
    if (ids.length > 1) timeline.group(ids)
    this.currentSourceId = ids[ids.length - 1]
    this.selectedSourceIds = new Set(ids)
    this.refreshSourceList()
    this.ufoElement.refresh()
  }

  /** Copies the selected shapes, every keyframe of them, a step down and to the right of where they are — grouped as they were when
   * they were one group — and selects the copies. A copy keeps its original's name: the observer named what they saw, and two of
   * them were seen. */
  private duplicateSelected(): void {
    this.hideContextMenu()
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    const timeline = this.ufoElement.sighting.timeline
    const originals = timeline.sourceIds.filter(id => this.selectedSourceIds.has(id))
    if (originals.length === 0) return
    const copies = this.newSourceIds(originals.length)
    const step = 24
    for (const keyframe of timeline.allKeyframes) {
      const states = keyframe.shapes
        .filter(state => originals.includes(state.sourceId))
        .map(state => {
          const { bounds } = state.shape
          return { sourceId: copies[originals.indexOf(state.sourceId)], shape: { ...state.shape, bounds: { ...bounds, x: bounds.x + step, y: bounds.y + step } } }
        })
      if (states.length > 0) this.commitShapes(keyframe.t, states)
    }
    const group = timeline.groupMembers(originals[0])
    if (originals.length > 1 && group?.length === originals.length && originals.every(id => group.includes(id))) timeline.group(copies)
    this.currentSourceId = copies[copies.length - 1]
    this.selectedSourceIds = new Set(copies)
    this.refreshSourceList()
    this.ufoElement.refresh()
  }

  /** Removes the selected shape/source entirely — every keyframe it appears in across the
   * whole recording, not just at the playhead — then falls back to the next remaining source
   * (mirrors addShape()'s own "pick the next one" logic). The last one can go too: a recording
   * may hold only bodies, and one with no shape left is in the state one loaded without any
   * starts in (see removeShapes). Disabled while recording (deleteShapeButton.disabled, set in
   * toggleRecording()) for the same reason addShapeButton is: deleting the very source the
   * recorder is actively writing keyframes into would be pulling the rug out from under it.
   *
   * The single entry point for every way to delete a shape — the toolbar button, the context
   * menu's own Delete item, and the Delete/Backspace key. None of them asks first: the deletion is a change
   * to the recording like any other, and undo (see undo) puts it back. */
  private deleteShape(): void {
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    const timeline = this.ufoElement.sighting.timeline
    const toDelete = timeline.sourceIds.filter(id => this.selectedSourceIds.has(id))
    if (toDelete.length === 0) return // nothing real to delete
    // Not asked first: the deletion is a change to the recording like any other, and undo (see undo) puts it back.
    this.removeShapes(toDelete)
  }

  /** The deletion itself, once confirmed — see deleteShape, which is the only caller. */
  private removeShapes(toDelete: string[]): void {
    const timeline = this.ufoElement.sighting.timeline
    for (const sourceId of toDelete) timeline.removeSource(sourceId)
    // With the last one gone, the recording is where one loaded without any shape starts: the
    // default id, not yet drawn — a recording may hold only bodies (see BodyEditor).
    this.currentSourceId = timeline.sourceIds[0] ?? DEFAULT_SOURCE_ID
    this.selectedSourceIds = new Set([this.currentSourceId])
    this.refreshSourceList()
    // Triggers a timeupdate on the nested ufo, which onSelectionOrTimeChanged() (its listener,
    // wired in the constructor) uses to resync the appearance toolbar/canvas selection/delete
    // button state to the new currentSourceId — same idiom addShape() and every drag path use,
    // rather than duplicating that resync here.
    this.ufoElement.refresh()
  }

  /** Staggers each successive new shape diagonally by `index` (the count of shapes that
   * already exist) so it doesn't start stacked exactly on an existing one. */
  private offsetDefaultBounds(index: number): ShapeBounds {
    const bounds = this.defaultBounds()
    const step = 24
    return { ...bounds, x: bounds.x + index * step, y: bounds.y + index * step }
  }

  private refreshSourceList(): void {
    const timeline = this.ufoElement.sighting.timeline
    // The id waiting for a first shape is not a shape: an empty recording lists none.
    const ids = timeline.sourceIds.length > 0 ? [...new Set([...timeline.sourceIds, this.currentSourceId])] : []
    this.sourceSelect.innerHTML = ""
    for (const id of ids) {
      const option = document.createElement("option")
      option.value = id
      option.textContent = this.shapeLabel(id)
      this.sourceSelect.appendChild(option)
    }
    this.sourceSelect.value = this.currentSourceId
  }

  /** The name of a decor object in the lists and menus: its title, as the recording holds it (same "shape?.title || sourceId" precedence as
   * shapeLabel). */
  private decorLabel(decor: DecorObject): string {
    // Every object has a name of its file (see nameUnnamedDecor): none is shown that the file does not hold. Its id stands for it if it lost it.
    const name = this.said.read(decor.title) || decor.id
    return decor.historicalCorrection ? name + " · " + decor.historicalCorrection.date : name
  }

  /**
   * Gives a name, written in the recording, to each object of the decor that came without one ("Building 2"): the name shown is the one the file
   * holds, never one made up for display alone. Numbered among the objects of its kind, skipping a name another object already has.
   */
  private nameUnnamedDecor(): void {
    const decor = this.ufoElement.sighting.decor
    // Those of a recording no longer shown are no longer anybody's.
    for (const object of this.generatedDecorNames.keys()) if (!decor.includes(object)) this.generatedDecorNames.delete(object)
    const taken = new Set(decor.map(object => this.said.read(object.title)).filter(Boolean))
    for (const object of decor) {
      if (this.said.read(object.title)) continue
      const kindLabel = this.decorList.kindLabel(object.kind)
      let n = decor.filter(other => other.kind === object.kind).indexOf(object) + 1
      while (taken.has(`${kindLabel} ${n}`)) n++
      object.title = `${kindLabel} ${n}`
      taken.add(object.title)
      this.generatedDecorNames.set(object, object.title)
    }
  }

  /** The names nameUnnamedDecor gave, while nobody changed them: named again in the reader's language once it has come (see applyMessages). */
  private readonly generatedDecorNames = new Map<DecorObject, string>()

  /** Names again, in the language that has just come, the objects of the decor named before it came, which still bear the name they were given. */
  private renameGeneratedDecor(): void {
    let renamed = false
    for (const [object, name] of this.generatedDecorNames) {
      if (object.title !== name) continue
      object.title = undefined
      renamed = true
    }
    this.generatedDecorNames.clear()
    if (!renamed) return
    this.nameUnnamedDecor()
    this.refreshDecorList()
    // A name the editor gave is not an edit of the author's.
    if (!this.touched) this.markClean()
  }

  /** Creates a new decor object, staggered along the east axis by how many decor objects already
   * exist so a run of "Add" clicks doesn't stack everything at the same spot — same "immediately
   * visible/distinguishable" reasoning as addShape's own diagonal offset. `kind` defaults to
   * whatever's picked in decorKindSelect (addDecorBuildingButton, the Location group's "Add
   * decor" button — every kind but "other observer" is added this way now that building is no
   * longer hidden from that dropdown); addDecorObserverButton (in the Observer group) instead calls
   * this with an explicit "observer" kind, skipping the dropdown entirely since a observer has
   * nothing else to pick beforehand. northM is positive (north, +15) rather than negative:
   * a fresh recording's camera starts at rotation.y=0, looking toward -Z — the same direction
   * heading 0 ("facing north") points, per this project's own azimuth convention (see
   * GeoProjection.ts) — so a newly added decor object should land in front of that default view,
   * not behind it where the observer would have to turn around just to see what they just added.
   * Always reassigns sighting.decor to a new array (never mutates the existing one in place) —
   * see SceneRenderer.setDecor's own doc comment on why that reference-equality check depends on
   * it. */
  /**
   * An aircraft nobody recorded, added from the Sky's Aircraft part: it is a decor object (see DecorAircraft), there with its path like
   * any other thing of the witness's surroundings, so it is added there, and the Decor group opened on it to be given its path.
   */
  private addOwnAircraft(): void {
    this.addDecor("aircraft")
    this.revealDecorPanel()
  }

  private addDecor(kind: DecorObject["kind"] = (this.decorList.pickedKind ?? "building") as DecorObject["kind"]): void {
    this.observerAdded = kind === "observer"
    const sighting = this.ufoElement.sighting
    let n = sighting.decor.length + 1
    const used = new Set([...sighting.decor, ...sighting.decorRemovals ?? []].map(o => o.id))
    while (used.has(`decor-${n}`)) n++
    const decor: DecorObject = {
      ...(kind !== "observer" && { localEdit: { eastM: 8 * sighting.decor.length, northM: 15 } }),
      id: `decor-${n}`,
      kind,
      // Filled with the same "{kind} {n}" label decorLabel() would otherwise only ever compute
      // on demand for display — see this field's own doc comment on why an empty title is no
      // longer treated as a normal, silently-defaulted state (Name is mandatory now, flagged
      // invalid if cleared — see updateDecorTitleValidity). Writing a real value here means the
      // recorder dropdown, the decor context menu's "Masks" flyout, and SceneElement's own hover
      // tooltip all read the exact same persisted name from day one, instead of three separate
      // fallback computations that could drift (the tooltip's own fallback never included the
      // number, which is what prompted this).
      title: this.nextDecorLabel(kind),
      eastM: 8 * sighting.decor.length,
      northM: 15,
      headingDeg: 0,
      lit: false,
      // An aircraft placed 15 m away on the ground would just look broken. It starts as what it
      // actually is: a crossing, at a cruising altitude, with the lights an airliner is required
      // to carry — which is the whole reason to have one in a scene. Every number of it is then
      // editable, and none of it is account (see the Decor group's own doc): this is a
      // hypothesis about what the observer might have been looking at.
      ...(kind === "aircraft" ? this.defaultAircraft() : {}),
      // A traffic light is its lamps and their cycle (see TrafficSignals); a sign starts as a stop, the one everybody can name.
      ...(kind === "trafficlight" ? { lights: LightRigs.byId("traffic-signal")?.create() } : {}),
      ...(kind === "roadsign" ? { sign: { face: "stop" as const } } : {}),
      ...(kind === "lamp" ? this.newLamp() : {}),
      // Only a building has floors at all — see DecorObject.floors's own doc comment.
      ...(kind === "building" ? { floors: DEFAULT_BUILDING_FLOORS } : {}),
      // undefined (spread as a no-op) for a kind with no windows at all — see defaultWindows.
      windows: defaultWindows(kind)
    }
    sighting.decor = [...sighting.decor, decor]
    this.currentDecorId = decor.id
    this.refreshDecorList()
    this.ufoElement.refresh()
    if (kind !== "building") void this.adoptDefaultModel(decor.id, kind)
  }

  /**
   * A lamp just added, lit and in its shade: at the ceiling of the room of the window the witness stands at, a metre and a half behind them, when
   * they stand at one, which is where a lamp matters most to what they saw (it lights the room, and is seen mirrored in the glass); otherwise
   * where any object is added, at a lamp's height.
   */
  private newLamp(): Partial<DecorObject> {
    const building = this.witnessBuilding()
    const layout = building && DecorSystem.facadeLayoutOf(building)
    const window = building && layout && DecorSystem.witnessWindowOf(building, layout)
    const size = building && window && DecorSystem.roomSizeOf(building, window)
    const place = building && window && size && DecorSystem.roomPointOf(building, window, 0, 2.7, size.heightM - 0.45)
    const sighting = this.ufoElement.sighting
    const at = place ?? { eastM: 8 * sighting.decor.length, northM: 15, altitudeM: 1.5 }
    // Up in the air, a still object is a trajectory of one place (see DecorBase).
    return { lit: true, lamp: { shade: true }, eastM: at.eastM, northM: at.northM, track: [{ t: 0, ...at }] }
  }

  /** The survey the author chose, or "none"; undefined when they have chosen nothing, which is the first of the registry. */
  private readSceneryChoice(): string | undefined {
    try {
      return localStorage.getItem(SightingEditorElement.SCENERY_STORAGE) ?? undefined
    } catch {
      return undefined
    }
  }

  /** The radius the browser remembers, in metres as the field says it: the default where it remembers none. */
  private readSceneryRadius(): string {
    try {
      const stored = Number(localStorage.getItem(SightingEditorElement.SCENERY_RADIUS_STORAGE))
      if (Number.isFinite(stored) && stored >= 20 && stored <= 3000) return String(stored)
    } catch {
      // No storage: the default.
    }
    return "100"
  }

  private writeSceneryRadius(radius: string): void {
    try {
      localStorage.setItem(SightingEditorElement.SCENERY_RADIUS_STORAGE, radius)
    } catch {
      // No storage: the radius holds for this page.
    }
  }

  private writeSceneryChoice(choice: string): void {
    try {
      localStorage.setItem(SightingEditorElement.SCENERY_STORAGE, choice)
    } catch {
      // No storage (a private window, blocked site data): the choice holds for this page and is not remembered.
    }
  }

  /**
   * Offers what the registry has to choose among, once it is loaded (a chunk of its own, started with the editor and not waited for): "None",
   * which leaves the scenery to the author, and each survey by its name, the credit it requires as the tooltip of its option. A survey added to the
   * registry is offered here without anything else being touched.
   */
  private async fillScenerySources(): Promise<void> {
    // A chunk that does not come (a page offline, a deployment replaced under it) leaves the choice as it is, rather than a rejection nobody handles.
    const registry = await import("../modules/providers/terrain/surroundingsSources.js").catch(() => undefined)
    if (!registry) return
    const { SURROUNDINGS_SOURCES, SurroundingsSources } = registry
    // The editor can be gone (a test torn down, a page left) while the chunk loads: there is nothing to fill, and no document to make options with.
    if (!this.isConnected) return
    const none = document.createElement("option")
    none.value = SightingEditorElement.NO_SCENERY
    none.id = "option-scenery-none"
    none.textContent = this.messages.surveySourceNone
    const options = SURROUNDINGS_SOURCES.map(source => {
      const option = document.createElement("option")
      option.value = source.id
      option.textContent = source.name
      option.title = source.credit
      return option
    })
    const file = new Option(this.messages.sourceFile, SightingEditorElement.FILE_SOURCE)
    file.id = "option-scenery-file"
    this.scenerySource.replaceChildren(none, ...options, file)
    this.surveyIds = SURROUNDINGS_SOURCES.map(source => source.id)
    this.defaultSurveyId = SurroundingsSources.DEFAULT_ID
    this.syncSceneryPicker()
  }

  /** The surveys the scenery picker offers, once its registry is loaded, and the one taken when none was chosen. */
  private surveyIds?: string[]
  private defaultSurveyId?: string

  /** Whether a survey is asked for the scenery: one chosen, and the scenery not read from the recording's file. */
  private sceneryAsked(): boolean {
    return this.sceneryInUse !== SightingEditorElement.NO_SCENERY && !this.sectionFromFile("decor")
  }

  /** The scenery picker as the recording and the browser say: the file, or the survey remembered (or none). */
  private syncSceneryPicker(): void {
    const fromFile = this.sectionFromFile("decor")
    if (this.surveyIds) {
      this.scenerySource.value = fromFile ? SightingEditorElement.FILE_SOURCE
        : this.sceneryInUse === SightingEditorElement.NO_SCENERY ? SightingEditorElement.NO_SCENERY
        : this.surveyIds.includes(this.sceneryInUse ?? "") ? this.sceneryInUse! : this.defaultSurveyId ?? this.surveyIds[0]
    }
    this.surroundings.setEnabled(this.sceneryAsked())
    if (!this.sceneryAsked()) this.showWoodland()
    ;(this.shadow.getElementById("scenery-radius-row") as HTMLElement).hidden = fromFile || this.sceneryInUse === SightingEditorElement.NO_SCENERY
    const link = this.shadow.getElementById("scenery-file-link")!
    link.hidden = !fromFile
    if (fromFile) {
      link.textContent = this.sectionFilePanel.itemLabel("decor")
      link.title = this.sectionFilePanel.where("decor")
    }
  }

  /** Says in the recording whether its scenery is read from its file (`frozen.decor`) or taken again from a survey as the observer moves. */
  private setDecorFromFile(fromFile: boolean): void {
    const sighting = this.ufoElement.sighting
    if (this.sectionFromFile("decor") === fromFile) return
    const snapshots: Snapshots = { ...(sighting.snapshots ?? {}) }
    if (fromFile) snapshots.decor = snapshots.decor ?? {}
    else delete snapshots.decor
    sighting.snapshots = SnapshotGroups.isEmpty(snapshots) ? undefined : snapshots
    this.touch()
    this.scheduleFileSync()
    this.refreshFileItems()
  }

  /**
   * Where the trees of the area are looked for: where the observer stood at the start, which is what decor is measured
   * from (see DecorObject.eastM), or else the recording's own place. None while the recording has neither.
   */
  private plantingCentre(): { lat: number, lng: number } | undefined {
    const sighting = this.ufoElement.sighting
    const pose = sighting.observerTrack.getInterpolatedPoseAt(0)
    const place = sighting.event.place?.[0]
    const lat = pose?.lat ?? place?.lat
    const lng = pose?.lng ?? place?.lng
    return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : undefined
  }

  private showWoodland(text?: string): void {
    const status = this.shadow.getElementById("woodland-status")!
    const snapshots = this.ufoElement.sighting.snapshots
    const source = text ?? snapshots?.imagery?.woodland?.source ?? snapshots?.woodland?.source
    status.hidden = !source
    status.textContent = source ? this.messages.woodlandLabel + " · " + source : ""
  }

  private storeWoodland(grid: Snapshots["woodland"]): void {
    const sighting = this.ufoElement.sighting
    const snapshots = { ...sighting.snapshots }
    if (grid) snapshots.woodland = grid
    else delete snapshots.woodland
    sighting.snapshots = SnapshotGroups.isEmpty(snapshots) ? undefined : snapshots
    this.touch()
    this.ufoElement.refresh()
    this.scheduleFileSync()
    this.refreshFileItems()
    this.scheduleHistoryRecord()
  }

  private async askWoodland(lat: number, lng: number, radiusM: number, current: () => boolean): Promise<void> {
    const sighting = this.ufoElement.sighting
    const year = sighting.event.time?.year
    const valid = () => {
      const centre = this.plantingCentre()
      return current() && this.sceneryAsked() && sighting === this.ufoElement.sighting &&
        year === sighting.event.time?.year && centre?.lat === lat && centre.lng === lng && !sighting.snapshots?.live
    }
    if (!valid()) return
    this.showWoodland("…")
    try {
      const { sceneryWoodland } = await import("./SceneryWoodland.js")
      if (!valid()) return
      const result = await sceneryWoodland(sighting.snapshots, this.sceneElement.documentUrl, { lat, lng, radiusM }, year, valid)
      if (!valid()) return
      if (result?.fresh) this.storeWoodland({ ...result.grid, observationYear: year ?? null })
      else if (!result) {
        const previous = sighting.snapshots?.woodland
        if (previous?.observationYear !== undefined && (previous.lat !== lat || previous.lng !== lng ||
          previous.observationYear !== (year ?? null))) this.storeWoodland(undefined)
      }
      this.showWoodland(result?.grid.source ?? this.messages.woodlandUnavailable)
    } catch (error) {
      if (valid()) this.showWoodland(this.messages.woodlandUnavailable)
      console.warn("Woodland survey unavailable", error)
    }
  }

  /** Puts the decor the planting made in place of the recording's, as every other edit of the decor does: a new array. */
  private setPlantedDecor(decor: DecorObject[]): void {
    this.ufoElement.sighting.decor = decor
    // As the survey gave them: what is left out of a recording asking its scenery live, unless the author changes it.
    LiveScenery.remember(decor)
    if (!decor.some(object => object.id === this.currentDecorId)) this.currentDecorId = decor[0]?.id
    this.refreshDecorList()
    this.ufoElement.refresh()
    // The planting answers after the click that asked for it: it is written into the history here, as the form's edits are.
    this.scheduleHistoryRecord()
  }

  /**
   * Warns when the scenery taken from surveys is later than the observation, and says by how much: the survey's day is on each object (see
   * DecorObject.surveyedOn), the observation's in the recording, and either can change after the planting (the date edited, a recording loaded).
   */
  private refreshSceneryWarning(): void {
    const sighting = this.ufoElement?.sighting
    const late = sighting ? SceneryDates.anachronism(sighting.decor, sighting.event.time) : undefined
    this.sceneryWarning.hidden = late === undefined
    this.sceneryWarning.textContent = late ? this.messages.surveyWarning.replace("{survey}", late.survey).replace("{observation}", late.observation) : ""
  }

  /**
   * Once the scenery the author asked for a place has come, asks what of the data asked of sources to keep in the observation from now on:
   * each group asked live that could be, checked, and not asked about before since the recording was loaded. What is kept is taken at once;
   * the rest goes on being asked at every play, and the observation stays light. Nothing is asked when nothing is left to keep.
   *
   * WHY: an observation saved need not carry megabytes of annexes its author did not ask for; what must stay the same in ten years is
   * theirs to choose, group by group, and the moment the place's data has come is the moment they know what it is.
   */
  private offerToKeep(): void {
    // The objects the survey gave are asked of it at every play as well, until the author keeps them; once kept, a survey of another place
    // keeps its own too.
    const decorKept = this.keepOffered.has("decor") && LiveScenery.surveyOf(this.ufoElement.sighting) === undefined
    if (!decorKept) this.askSceneryLive()
    const names: KeepOfferItem[] = this.snapshotsPanel.keepable()
    if (!decorKept && this.ufoElement.sighting.decor.some(object => DecorEdits.surveyed(object))) names.unshift("decor")
    const offered = names.filter(name => !this.keepOffered.has(name))
    if (offered.length === 0) return
    for (const name of offered) this.keepOffered.add(name)
    const list = this.shadow.getElementById("keep-offer-groups")!
    list.replaceChildren(...offered.map(name => {
      const label = document.createElement("label")
      const box = document.createElement("input")
      box.type = "checkbox"
      box.value = name
      box.checked = true
      label.append(box, ` ${name === "decor" ? this.messages.keepOfferDecor : this.snapshotsPanel.groupName(name)}`)
      return label
    }))
    if (!this.keepOfferOpen()) this.keepOffer.showPopover?.()
  }

  /** Whether the question of what to keep is on show. A page without popovers (jsdom) never shows it. */
  private keepOfferOpen(): boolean {
    try {
      return this.keepOffer.matches(":popover-open")
    } catch {
      return false
    }
  }

  private closeKeepOffer(): void {
    if (this.keepOfferOpen()) this.keepOffer.hidePopover()
  }

  /** Keeps the groups checked in the question asked once the scenery has come (see offerToKeep): taken now, from their sources. */
  private keepChecked(): void {
    const names = [...this.shadow.getElementById("keep-offer-groups")!.querySelectorAll<HTMLInputElement>("input:checked")]
      .map(box => box.value as KeepOfferItem)
    this.closeKeepOffer()
    if (names.includes("decor")) this.setSceneryLive(undefined)
    const groups = names.filter((name): name is SnapshotGroupName => name !== "decor")
    if (groups.length > 0) void this.snapshotsPanel.keepNow(groups)
  }

  /** Has the objects of the survey in use asked of it at every play (see LiveScenery), round the radius asked now. */
  private askSceneryLive(): void {
    const source = this.sceneryInUse
    if (source === undefined || source === SightingEditorElement.NO_SCENERY) return
    this.setSceneryLive({ source, radiusM: Number(this.sceneryRadius.value) })
  }

  /**
   * Has the surveyed objects of the recording asked of `survey` at every play, or held by the recording (undefined): what Snapshots.decor
   * says. An edit of the recording, written into its history.
   */
  private setSceneryLive(survey: DecorSurvey | undefined): void {
    const sighting = this.ufoElement.sighting
    const current = LiveScenery.surveyOf(sighting)
    if (current?.source === survey?.source && current?.radiusM === survey?.radiusM) return
    const snapshots = { ...(sighting.snapshots ?? {}) }
    if (survey) snapshots.decor = { live: true, survey }
    else delete snapshots.decor
    sighting.snapshots = Object.keys(snapshots).length > 0 ? snapshots : undefined
    this.touch()
    this.scheduleFileSync()
    this.refreshFileItems()
    this.scheduleHistoryRecord()
  }

  /** Says where something the recording was made from came from, once. */
  private citeSource(source: RecordingSource): void {
    const sighting = this.ufoElement.sighting
    if ((sighting.sources ?? []).some(existing => existing.url === source.url)) return
    sighting.sources = [...(sighting.sources ?? []), source]
  }

  /**
   * Whatever is added to the scene starts as the catalogue's first model for its kind (a person, an
   * airliner, a car, a tree, a street lamp) at that model's own size, rather than as the built-in
   * marker; the picker beside it then offers the others of the kind. A building is left to its
   * built-in shape, which is the one that states floors and windows. Nothing is lost by it, since
   * "no model" stays the first option of the picker, and a model already stated (by a choice made
   * while the catalogue answered) is never overwritten. An unreachable catalogue leaves the
   * built-in shape, as everywhere else.
   */
  private async adoptDefaultModel(id: string, kind: DecorObject["kind"]): Promise<void> {
    const entry = (await this.decorModelProvider.entries(kind).catch(() => []))[0]
    if (!entry) return
    const added = this.ufoElement.sighting.decor.find(d => d.id === id)
    if (!added || added.model || added.sizeM) return
    this.ufoElement.sighting.decor = this.ufoElement.sighting.decor.map(d =>
      d.id === id ? { ...d, model: { id: entry.id }, sizeM: entry.sizeM } : d)
    if (this.currentDecorId === id) this.syncDecorVisibility()
    this.refreshDecorList()
    this.ufoElement.refresh()
    this.scheduleModuleNaming()
  }

  /**
   * A straight, level pass in front of the observer — an airliner at 1500 m, a kilometre out,
   * crossing four kilometres of sky over the recording's own length.
   *
   * Lower and nearer than a first attempt at cruising altitude and four kilometres out, which was
   * just as real and completely unusable: 35 m of aeroplane at 5.8 km is four pixels, so it read as
   * a speck nobody could tell from a stuck pixel. This is an aircraft on approach, which is both
   * honest and the case a observer is actually near enough to describe. Every number of it is
   * editable, at any instant of the pass.
   *
   * What matters most is that it MOVES: a flash rate with no motion draws all its dots in one spot.
   */
  private defaultAircraft(): Partial<DecorObject> {
    // Timed from how fast an aeroplane actually flies, NOT from the recording's own length. Tying
    // it to the recording meant an empty one — no stated duration, no keyframes — fell back to a
    // second, and the aircraft crossed four kilometres of sky in that second: fourteen thousand
    // km/h, out of frame before anyone saw it. A pass has its own real duration, and a recording
    // shorter than it simply shows part of it.
    const crossingM = 2 * AIRCRAFT_PASS_HALF_LENGTH_M
    const durationMs = Math.round((crossingM / AIRCRAFT_CRUISE_M_PER_S) * 1000)
    return {
      lights: LightRigs.byId("airliner")?.create(),
      track: [
        { t: 0, eastM: -AIRCRAFT_PASS_HALF_LENGTH_M, northM: 1000, altitudeM: 1500, headingDeg: 90 },
        { t: durationMs, eastM: AIRCRAFT_PASS_HALF_LENGTH_M, northM: 1000, altitudeM: 1500, headingDeg: 90 }
      ]
    }
  }

  /** The "{kind} {n}" label a freshly added decor object of this kind starts with — same
   * numbering decorLabel() computes for display (n = how many same-kind objects already exist,
   * +1), just computed BEFORE insertion here since decorLabel() itself locates the object by
   * indexOf within the already-updated array. Shares decorKindSelect's own translated option text
   * with decorLabel so the two can never disagree. */
  private nextDecorLabel(kind: DecorObject["kind"]): string {
    const sameKindCount = this.ufoElement.sighting.decor.filter(d => d.kind === kind).length
    const kindLabel = this.decorList.kindLabel(kind)
    return `${kindLabel} ${sameKindCount + 1}`
  }

  /** Removes the currently selected decor object, then falls back to whichever one is now first
   * (or none at all — unlike deleteShape, a sighting with zero decor is the normal, common case,
   * not a state nothing else is built to handle). */
  private deleteDecor(): void {
    const sighting = this.ufoElement.sighting
    const going = sighting.decor.find(d => d.id === this.currentDecorId)
    if (going === undefined) return
    // The bin, the Delete key and the Backspace key all end here. Not asked first: undo puts it back.
    this.removeDecor(going.id)
  }

  /** The deletion itself, once confirmed — see deleteDecor, which is the only caller. */
  private removeDecor(id: string): void {
    const sighting = this.ufoElement.sighting
    const removed = sighting.decor.find(d => d.id === id)
    if (removed && (removed.origin || removed.localEdit?.matchSurvey || removed.wayId || removed.historicalCorrection)) {
      sighting.decorRemovals = [...sighting.decorRemovals ?? [], removed]
    }
    sighting.decor = sighting.decor.filter(d => d.id !== id)
    if (this.currentDecorId === id) this.currentDecorId = sighting.decor[0]?.id
    this.refreshDecorList()
    this.ufoElement.refresh()
  }

  /** Also syncs decorSelect's own displayed value — a no-op when called from that same select's
   * "change" listener (its value is already `id` by then), but load-bearing for any other caller
   * (e.g. onPointerDown's own decor-click selection) that changes currentDecorId without the
   * dropdown itself having been touched. */
  private selectDecor(id: string): void {
    if (this.pickedWindow?.decorId !== id) this.pickedWindow = undefined
    this.currentDecorId = id
    this.deselectedDecorId = undefined
    // With the text on show, what is selected is framed on the picture as in its own group (see canvasMode).
    if (this.isGroupIdOpen("group-file")) this.fileFocus = "decor"
    this.decorList.show(id)
    this.syncDecorFields()
    this.syncCanvasMode()
    // The frame of handles is drawn round the selected object: moving the selection moves it, which
    // syncCanvasMode alone does not repaint while the canvas stays in the same mode.
    if (this.canvasMode() === "decor") this.ufoElement.refresh()
    const index = this.ufoElement.sighting.decor.findIndex(candidate => candidate.id === id)
    if (index >= 0) this.showInFile(["decor", index])
  }

  /**
   * Writes what the fields that are not the form's back onto the selected decor object: the address of the
   * recording an observer has of their own, and the model the picker and the address block state — replacing the whole
   * decor array with a new one (not mutating the existing entry in place) for the same setDecor reference-equality
   * reason as addDecor. `extra` is what an edit that comes with it changes at the same time (the size a catalogue model
   * is, when it is picked).
   *
   * The other properties — name, place, heading, colour, measures, the lamp switch, the rig, where the observer sits — are
   * written by the generic form, one at a time (see commitDecorBase), so that editing one never restates the others.
   */
  private updateDecor(extra: Partial<DecorObject> = {}): void {
    if (this.currentDecorId === undefined) return
    const sighting = this.ufoElement.sighting
    sighting.decor = DecorEdits.map(sighting.decor, d => d.id !== this.currentDecorId ? d
      : { ...d, ...extra })
    this.syncDecorVisibility()
    this.ufoElement.refresh()
  }

  /**
   * What the catalogue offers for the kind of the selected object, kept so that the form can say it at once (see decorBaseContext): asked
   * once per kind and answered from the provider's own cache. An unreachable catalogue leaves the built-in shape as the only choice.
   */
  private decorModelEntries?: { kind: DecorObject["kind"], entries: DecorModelEntry[] }

  private refreshDecorModelOptions(decor: DecorObject | undefined): void {
    if (!decor || this.decorModelEntries?.kind === decor.kind) return
    const kind = decor.kind
    void this.decorModelProvider.entries(kind).catch(() => []).then(entries => {
      this.decorModelEntries = { kind, entries }
      if (this.isConnected) this.decorBaseForm.sync()
    })
  }

  /** The catalogue entry of the model an object is DRAWN as, which is where its published settings are — the one it names, or else
   * the one its kind is drawn as when it names none (a tree is drawn as one of the catalogue's, whoever never chose it). */
  private drawnEntry?: DecorModelEntry
  private drawnEntryAsked?: string

  /**
   * What the model the object is drawn as publishes (see ModelParameters): its settings and its traits. Asked of the catalogue once for
   * each model, then answered from what came; until it has come there is nothing to offer, and the form is drawn again when it does.
   * A model at an address publishes nothing: nothing says what is in the file.
   */
  private publishedParametersOf(decor: DecorObject): ModelParameters | undefined {
    const ref = decorModelOf(decor)
    if (!ref?.id || ref.url !== undefined) return undefined
    if (this.drawnEntry?.id === ref.id) return this.drawnEntry.parameters
    if (this.drawnEntryAsked !== ref.id) {
      this.drawnEntryAsked = ref.id
      const id = ref.id
      void this.decorModelProvider.entry(id).catch(() => undefined).then(entry => {
        if (this.drawnEntryAsked !== id || !entry) return
        this.drawnEntry = entry
        if (this.isConnected) this.syncDecorVisibility()
      })
    }
    return undefined
  }

  /** The window that shows the 3D models as pictures, for the decor's picker and the bodies'. */
  private readonly modelPicker: ModelPicker

  /**
   * Turns the choice of model into a window of pictures (see ModelPicker), over the same options, and lets it name a model by an address as well.
   * The picker sets the select and says "change"; the form writes on "input".
   */
  private enhanceDecorModelChoice(spec: ChoiceParameter, select: HTMLSelectElement): void {
    if (spec.key !== "model.id") return
    select.addEventListener("change", () => select.dispatchEvent(new Event("input", { bubbles: true })))
    this.modelPicker.enhance(select, async id => {
      const decor = this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId)
      // "No model" is the kind's default model where it has one, and else its built-in shape.
      const modelId = id !== "" ? id : decor ? DEFAULT_DECOR_MODEL[decor.kind]?.id : undefined
      if (modelId !== undefined) return this.decorModelProvider.entry(modelId).then(entry => entry && { url: entry.url, headingOffsetDeg: entry.headingOffsetDeg })
      return decor === undefined ? undefined : { decorKind: decor.kind }
    }, {
      current: () => {
        const model = this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId)?.model
        return model?.url === undefined ? undefined : {
          url: model.url, title: model.credit?.title ?? "", author: model.credit?.author ?? "",
          license: model.credit?.license ?? "", source: model.credit?.sourceUrl ?? ""
        }
      },
      // A typed address wins over the catalogue (see DecorModelRef) and carries what credit has been typed beside it: an incomplete one is stored
      // as typed and simply isn't DRAWN until it is complete (see SceneRenderer.loadDecorModel), which is what makes the missing field visible.
      apply: address => this.commitDecorBase(view => {
        const title = this.stringOrUndefined(address.title)
        const license = this.stringOrUndefined(address.license)
        view.model = {
          url: address.url,
          credit: title !== undefined && license !== undefined ? { title, license, author: this.stringOrUndefined(address.author), sourceUrl: this.stringOrUndefined(address.source) } : undefined
        }
      }, "model")
    })
  }

  /**
   * Picking a model from the catalogue states it, and — only when nothing else does — states how big the thing it depicts really is.
   *
   * A catalogue entry can carry the real object's measurements (see DecorModelEntry.sizeM): a 1964 Catalina is 5.4 m of car whoever draws it.
   * Adopting that when the recording says nothing is strictly better than the built-in shape's own arbitrary 4.35, and it is sourced rather
   * than invented. It never overwrites a size the recording already states — an observer who measured their own car outranks a catalogue
   * describing a similar one — but a size that is exactly the previous model's own follows the new model (a woman is not drawn at the farmer's height).
   */
  private async adoptCatalogueSize(before: DecorObject, id: string | undefined): Promise<void> {
    const [previous, entry] = await Promise.all([
      before.model?.id ? this.decorModelProvider.entry(before.model.id).catch(() => undefined) : undefined,
      id ? this.decorModelProvider.entry(id).catch(() => undefined) : undefined
    ])
    const decor = this.ufoElement.sighting.decor.find(d => d.id === before.id)
    if (!decor || decor.model?.id !== id || !entry?.sizeM) return
    const sizeIsPrevious = decor.sizeM !== undefined && previous?.sizeM !== undefined
      && decor.sizeM.widthM === previous.sizeM.widthM && decor.sizeM.lengthM === previous.sizeM.lengthM && decor.sizeM.heightM === previous.sizeM.heightM
    if (decor.sizeM && !sizeIsPrevious) return
    // Only the axes the catalogue measured are stated; the others keep what they had.
    const sizeM = { ...decor.sizeM, ...Object.fromEntries(Object.entries(entry.sizeM).filter(([, measured]) => measured !== undefined).map(([axis, measured]) => [axis, this.roundedMeters(measured as number)])) }
    this.updateDecor({ sizeM })
  }

  /** Meters to the centimetre, so a field never reads 4.349999904632568 — a size is measured with
   * a tape, not to a float's last bit. */
  private roundedMeters(value: number): number {
    return Math.round(value * 100) / 100
  }

  /**
   * Names the instant the playhead is on.
   *
   * At the playhead and nowhere else: naming a moment is something a reader does WHILE looking at
   * it, and a moment created at t=0 for them to drag afterwards would be a different gesture. An
   * instant already named is selected rather than named twice — the label is what changes, not the
   * time.
   */
  private addMilestone(): void {
    const t = Math.round(this.ufoElement.currentTime)
    const sighting = this.ufoElement.sighting
    const existing = sighting.milestones.find(milestone => milestone.t === t)
    if (!existing) {
      sighting.milestones = sortedMilestones([...sighting.milestones, { t, label: this.nextMilestoneLabel() }])
    }
    this.currentMilestoneT = t
    this.refreshMilestoneList()
    this.ufoElement.refresh()
  }

  /** A, B, C… — the letters the case sketches themselves use, and the first one this recording has
   * not used yet. Falls back to the count once the alphabet runs out, which no account has. */
  private nextMilestoneLabel(): string {
    const used = new Set(this.ufoElement.sighting.milestones.map(milestone => milestone.label))
    for (let i = 0; i < 26; i++) {
      const letter = String.fromCharCode(65 + i)
      if (!used.has(letter)) return letter
    }
    return String(this.ufoElement.sighting.milestones.length + 1)
  }

  private deleteMilestone(): void {
    const t = this.currentMilestoneT
    if (t === undefined) return
    const sighting = this.ufoElement.sighting
    const going = sighting.milestones.find(milestone => milestone.t === t)
    if (!going) return
    sighting.milestones = sighting.milestones.filter(milestone => milestone.t !== going.t)
    this.currentMilestoneT = sighting.milestones[0]?.t
    this.refreshMilestoneList()
    this.ufoElement.refresh()
  }

  /** Selecting a moment moves the playhead to it: what a reader wants next after picking one out
   * of a list is to see it. */
  private selectMilestone(t: number): void {
    this.currentMilestoneT = t
    this.syncMilestoneFields()
    this.goToMark(t)
  }

  private updateMilestone(): void {
    const t = this.currentMilestoneT
    if (t === undefined) return
    const sighting = this.ufoElement.sighting
    sighting.milestones = sighting.milestones.map(milestone =>
      milestone.t === t
        ? {
          ...milestone,
          label: this.said.write(milestone.label, this.milestoneLabelInput.value, this.writingLanguage) ?? "",
          note: this.said.write(milestone.note, this.milestoneNoteInput.value, this.writingLanguage)
        }
        : milestone
    )
    this.refreshMilestoneList()
    this.ufoElement.refresh()
  }

  /** Rebuilds the picker from the recording, each option naming the moment and when it happens —
   * a list of bare letters would be unreadable the moment there are more than three. */
  private refreshMilestoneList(): void {
    const milestones = sortedMilestones(this.ufoElement.sighting.milestones)
    if (!milestones.some(milestone => milestone.t === this.currentMilestoneT)) this.currentMilestoneT = milestones[0]?.t
    this.milestoneSelect.replaceChildren(
      ...milestones.map(milestone => {
        const option = document.createElement("option")
        option.value = String(milestone.t)
        option.textContent = `${this.said.read(milestone.label) ?? ""} — ${this.formatSeconds(milestone.t)}`
        option.title = this.said.read(milestone.note) ?? ""
        return option
      })
    )
    if (this.currentMilestoneT !== undefined) this.milestoneSelect.value = String(this.currentMilestoneT)
    this.syncMilestoneFields()
  }

  /** Seconds to a tenth — enough to tell two moments apart without pretending the account was
   * timed to the millisecond. */
  private formatSeconds(t: number): string {
    return `${(t / 1000).toFixed(1)} s`
  }

  private syncMilestoneFields(): void {
    const current = this.ufoElement.sighting.milestones.find(milestone => milestone.t === this.currentMilestoneT)
    const has = current !== undefined
    ElementList.showPresence(this.shadow.getElementById("milestone-row")!, this.shadow.getElementById("milestone-item")!, has)
    for (const control of [this.milestoneSelect, this.goToMilestoneButton, this.deleteMilestoneButton]) control.disabled = !has
    this.milestoneLabelInput.value = this.said.read(current?.label) ?? ""
    this.milestoneNoteInput.value = this.said.read(current?.note) ?? ""
  }

  /** Rebuilds the decor dropdown's own option list and resyncs the East/North/Heading/Lit fields
   * from whichever decor object is now selected — called after add/delete/load, mirroring
   * refreshSourceList()'s role for shapes. Disables the field row entirely (rather than leaving
   * stale values editable) whenever there's no decor to edit at all. */
  private refreshDecorList(): void {
    const removed = this.ufoElement.sighting.decorRemovals ?? []
    const row = this.shadow.getElementById("decor-removed")!
    row.hidden = !removed.length
    if (removed.length) {
      row.querySelector("span")!.textContent = this.messages.decorHistory.removed
      row.querySelector("button")!.textContent = this.messages.decorHistory.restore
      const select = row.querySelector("select")!
      const previous = select.value
      select.replaceChildren(...removed.map(o => new Option(this.decorLabel(o), o.id)))
      if (removed.some(o => o.id === previous)) select.value = previous
    }
    // The other observers are listed in the Observer group, not here (see refreshObserverList).
    this.decorList.setItems(this.ufoElement.sighting.decor.filter(object => object.kind !== "observer")
      .map(object => ({ id: object.id, label: this.decorLabel(object) })), this.currentDecorId)
    this.syncDecorFields()
    this.syncCanvasMode()
    this.refreshSceneryWarning()
    this.refreshObserverList()
  }

  /**
   * The observers of the Observer group: this account's own first, then the other observers the scene places. One that has just been
   * added is the one shown; this account's own is shown when the one shown is gone.
   */
  private refreshObserverList(): void {
    const principal = SightingEditorElement.OBSERVER_PRINCIPAL
    const others = this.ufoElement.sighting.decor.filter(object => object.kind === "observer")
    if (this.currentDecorId !== undefined && others.some(other => other.id === this.currentDecorId) && this.observerAdded) this.observerShown = this.currentDecorId
    this.observerAdded = false
    if (!others.some(other => other.id === this.observerShown)) this.observerShown = principal
    this.observerList.setItems([{ id: principal, label: this.principalObserverLabel() }, ...others.map(other => ({ id: other.id, label: this.decorLabel(other) }))], this.observerShown)
    const another = this.observerShown !== principal
    this.observerList.setRemoveEnabled(another)
    this.observerList.setActionEnabled("look-at-observer", another)
    this.placeDecorItem()
  }

  /** Use the identity field's normal change path when editing the witness from the case header. */
  set observerName(name: string) {
    this.observerTitleInput.value = name
    this.observerTitleInput.dispatchEvent(new Event("input", { bubbles: true }))
  }

  /** This account's own observer, in the list of the Observer group: their name as the fields say it, and that they are this account's. */
  private principalObserverLabel(): string {
    const name = this.observerTitleInput.value.trim() || [this.observerFirstNamesInput.value, this.observerLastNameInput.value].map(part => part.trim()).filter(Boolean).join(" ")
    return name === "" ? this.messages.principalObserver : `${name} (${this.messages.principalObserver.toLowerCase()})`
  }

  /** An observer was added from the Observer group: the next refresh shows it there. */
  private observerAdded = false

  /** Opens the Witness group on this account's own observer, whose position and events are there (the observer's track of the timeline). */
  private revealPrincipalObserver(): void {
    const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === "group-observer")
    if (tab) this.toggleGroup(tab, true)
    if (this.observerShown !== SightingEditorElement.OBSERVER_PRINCIPAL) this.selectObserver(SightingEditorElement.OBSERVER_PRINCIPAL)
  }

  private selectObserver(id: string): void {
    this.observerShown = id
    if (id !== SightingEditorElement.OBSERVER_PRINCIPAL) this.selectDecor(id)
    this.refreshObserverList()
  }

  /**
   * The frame of the decor object picked stands in the Environment group, except while the Observer group shows another observer:
   * its fields are then that observer's, and move into the Observer group's frame, in place of this account's own observer's.
   */
  private placeDecorItem(): void {
    const item = this.shadow.getElementById("decor-item")
    const host = this.shadow.getElementById("observer-decor-host")
    const principalFields = this.shadow.getElementById("observer-principal")
    if (!item || !host || !principalFields) return
    const another = this.observerShown !== SightingEditorElement.OBSERVER_PRINCIPAL
    principalFields.hidden = another
    // Glued again to where it now stands (see ElementList.glue): it kept the Environment group's pull under its picker, which in the
    // Observer group's frame, with no gap to take back, laid the observer's name over the observer picker.
    if (another && this.isGroupIdOpen("group-observer")) {
      if (item.parentElement !== host) {
        host.append(item)
        ElementList.glue(item)
      }
      item.hidden = false
      return
    }
    if (item.parentElement === host) {
      this.shadow.getElementById("decor-list-header")!.after(item)
      ElementList.glue(item)
    }
    item.hidden = this.decorList.value === ""
  }

  private syncDecorFields(): void {
    this.syncDecorVisibility()
  }

  /** Hides `field`'s whole row (its wrapping `<label>`, so its text goes with it — falls back to
   * `field` itself for the one row that isn't wrapped in a `<label>`, the "Windows" group
   * heading) rather than just disabling it — a building's Occupied floor row, or a tree's whole
   * Windows group, isn't merely irrelevant right now, it's a field that doesn't apply to this
   * kind at all and would be confusing left visible-but-grayed-out. */
  /** Looks for the ghosts of the lens in the selected picture and shows them on it (see GhostSearchView): its code is loaded only now. */
  private async findGhosts(): Promise<void> {
    const reference = this.currentReference()
    if (!reference?.src) return
    this.searchingGhosts = true
    this.syncFindGhosts(reference)
    try {
      const { GhostSearchView } = await import("./GhostSearchView.js")
      // Taken from the messages now, not when they were applied: English, the template's own, is never applied (see loadLocaleMessages),
      // and the search did nothing at all in it.
      const messages = this.messages
      const texts = {
        searching: messages.referenceGhostsSearching, found: messages.referenceGhostsFound, foundScaled: messages.referenceGhostsFoundScaled,
        low: messages.referenceGhostsLow, none: messages.referenceGhostsNone, cropped: messages.referenceGhostsCropped
      }
      const search = await new GhostSearchView(this.ghostsStatus, texts).search(this.referenceAddress(reference.src))
      this.ghostFinding = search && search.pairs.length > 0 ? { referenceId: reference.id, src: reference.src, search } : undefined
      // A new search shows what it found.
      this.ghostsShown = true
      this.syncGhostsShown()
      this.ufoElement.refresh()
    } finally {
      this.searchingGhosts = false
      this.syncFindGhosts(this.currentReference())
    }
  }

  /** Where a reference's file is read from: a picture next to the recording is named relative to its file (mcminnville/mm1.jpg), not to
   * the page, as the scene reads it (see SceneRenderer.documentRelative). A recording opened by a case editor has no sourceUrl of its own,
   * only the scene's documentUrl, which is why the analysis of PR135's video was handed the site's HTML fallback. */
  private referenceAddress(src: string): string {
    const base = this.sceneElement.documentUrl ?? this.sourceUrl
    return base && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(src) ? new URL(src, base).href : src
  }

  /**
   * Opens the analysis of the video reference selected (see VideoAnalysisElement), loaded the first time, its file read from the reference's
   * address and its stretch preset to the reference's own; what it follows it offers to add to the account (see addTracksToAccount).
   */
  /** The video analysis of the current reference, once its section is unfolded and its video could be read (see openVideoAnalysis). */
  private showVideoAnalysis(): void {
    const reference = this.ufoElement.sighting.references.find(candidate => candidate.id === this.currentReferenceId)
    if (!this.analysisSection.hasAttribute("data-unfolded") || this.analysisSection.hidden || reference?.kind !== "video" || !reference.src) return
    if (this.sceneElement.referenceFailure(reference.src) !== undefined) return
    if (this.videoAnalysis?.isConnected && this.videoAnalysis.dataset.reference === reference.id) return
    void this.openVideoAnalysis()
  }

  /** Opens the analysis on the current reference's video, which its own button then analyses. */
  private async openVideoAnalysis(): Promise<void> {
    const reference = this.ufoElement.sighting.references.find(candidate => candidate.id === this.currentReferenceId)
    if (!reference?.src || reference.kind !== "video") return
    const [{ VideoAnalysisElement }, { addTracksToAccount }] = await Promise.all([import("./video/VideoAnalysisElement.js"), import("./video/TracksToAccount.js")])
    this.tracksToAccount = addTracksToAccount
    const analysis = this.videoAnalysis ??= document.createElement(VideoAnalysisElement.TAG) as InstanceType<typeof VideoAnalysisElement>
    analysis.dataset.reference = reference.id
    this.analysisHost.replaceChildren(analysis)
    await analysis.ready
    analysis.onAdd = result => this.addVideoTracks(reference.id, result)
    const response = await fetch(this.referenceAddress(reference.src))
    // A missing file is not handed over as a video: a server's error page would only be "an unrecognized format".
    if (!response.ok) {
      analysis.load(undefined)
      return
    }
    const blob = await response.blob()
    const name = reference.src.startsWith("data:") ? "video" : decodeURIComponent(reference.src.split("/").pop() ?? "video")
    analysis.load(new File([blob], name, { type: blob.type }), reference.video?.fromS, reference.video?.toS)
  }

  /** Adds the objects an analysis followed to the account, as shapes of their own (see addTracksToAccount), and shows them. */
  private addVideoTracks(referenceId: string, result: import("./video/VideoAnalysisElement.js").VideoAnalysisResult): number {
    const sighting = this.ufoElement.sighting
    const reference = sighting.references.find(candidate => candidate.id === referenceId)
    const analysis = this.videoAnalysis
    if (!reference || !analysis || !this.tracksToAccount) return 0
    const ids = this.newSourceIds(result.tracks.length)
    const count = this.tracksToAccount(sighting, reference, result, ids, label => this.said.write(undefined, analysis.shapeTitle(label), this.writingLanguage) ?? analysis.shapeTitle(label))
    if (count > 0) {
      this.currentSourceId = ids[0]
      this.selectedSourceIds = new Set(ids.slice(0, count))
    }
    this.refreshSourceList()
    this.ufoElement.refresh()
    return count
  }

  /** addTracksToAccount, once the analysis's chunk has brought it (see openVideoAnalysis). */
  private tracksToAccount?: typeof import("./video/TracksToAccount.js").addTracksToAccount

  /** The toggle of the ghosts found: there only when some were, saying what a click does, in the current language (never only when the
   * messages are applied: English, the template's own, is not — see loadLocaleMessages). */
  private syncGhostsShown(): void {
    this.ghostsShownButton.hidden = !this.ghostFinding
    this.ghostsShownButton.setAttribute("aria-pressed", String(this.ghostsShown))
    this.ghostsShownButton.textContent = this.ghostsShown ? this.messages.referenceGhostsHide : this.messages.referenceGhostsShow
  }

  /**
   * What is done with a picture's pixels, its ghosts looked for (one search at a time) and its landmarks named, is offered only for a
   * picture that could be read: one that could not says why under its address.
   */
  private syncFindGhosts(reference: SceneReference | undefined): void {
    const unreadable = !reference?.src || this.sceneElement.referenceFailure(reference.src) !== undefined
    // The search reads one still picture, which a video is not.
    this.findGhostsButton.disabled = this.searchingGhosts || unreadable || reference?.kind === "video"
    // The ghosts are looked for in a photo only; a video's objects are followed and measured instead (see openVideoAnalysis), and an
    // analysis open on another reference is put away.
    this.ghostsSection.hidden = reference?.kind !== "photo"
    this.analysisSection.hidden = reference?.kind !== "video"
    if (this.videoAnalysis && this.videoAnalysis.dataset.reference !== reference?.id) this.analysisHost.replaceChildren()
    this.showVideoAnalysis()
    this.addReferenceLandmarkButton.disabled = unreadable
    if (unreadable && (this.armingLandmark || this.pendingLandmark)) this.disarmLandmark()
  }

  /** Writes what the lens fields say onto the recording: undefined when they say nothing at all. */
  /**
   * The films this device could have held, for the year of the recording: those of its format, what was not on sale that year greyed with its dates
   * (see Instruments.unavailability, the same rule). The recording's own stays takable, said to be out of period: a date does not rewrite an account.
   */
  private syncFilmStocks(sighting: Sighting, instrument: Instrument): void {
    const stocks = FilmStocks.forInstrument(instrument)
    this.setRowVisible(this.filmStockSelect, stocks.length > 0)
    const year = sighting.event.time?.year ?? undefined
    const key = `${instrument.id}|${year}|${sighting.film}|${this.messages.filmStockAny}`
    if (this.filmStockKey === key) return
    this.filmStockKey = key
    this.filmStockSelect.innerHTML = ""
    const add = (value: string, text: string, disabled = false) => {
      const option = document.createElement("option")
      option.value = value
      option.textContent = text
      option.disabled = disabled
      this.filmStockSelect.appendChild(option)
    }
    add("", this.messages.filmStockAny)
    const dated = stocks.map(stock => ({ stock, gap: FilmStocks.gap(stock, instrument, year) }))
    for (const { stock } of dated.filter(entry => !entry.gap)) add(stock.id, stock.name)
    for (const { stock, gap } of dated.filter(entry => entry.gap)) {
      const reason = gap!.kind === "before" ? this.messages.filmStockNotYet.replace("{from}", String(gap!.from)) : this.messages.filmStockNoLonger.replace("{to}", String((gap as { to: number }).to))
      add(stock.id, `${stock.name} (${reason})`, stock.id !== sighting.film)
    }
    this.filmStockSelect.value = sighting.film ?? ""
  }

  /** What the list of films was last built for. */
  private filmStockKey?: string

  /**
   * Shows a thermal device's display settings (see Sighting.thermalDisplay), for a thermal device only: its level and span only when its
   * gain is set by hand, each blank meaning the device's own (its placeholder says which).
   */
  private syncThermalDisplay(sighting: Sighting, medium: RecordingMedium | undefined, own: boolean): void {
    const thermal = medium?.thermal
    const display = sighting.thermalDisplay
    const gain = display?.gain ?? thermal?.gain
    this.setRowVisible(this.thermalGainSelect, thermal !== undefined)
    this.setRowVisible(this.thermalPolaritySelect, thermal !== undefined)
    this.setRowVisible(this.thermalLevelInput, thermal !== undefined && gain === "manual")
    this.setRowVisible(this.thermalSpanInput, thermal !== undefined && gain === "manual")
    // A device that records no colour is not asked for ISO or a film: what it records is not exposed by light.
    if (thermal) {
      this.setRowVisible(this.isoInput, false)
      this.setRowVisible(this.filmStockSelect, false)
    }
    if (!thermal) return
    this.thermalGainSelect.value = display?.gain ?? ""
    this.thermalPolaritySelect.value = display?.polarity ?? ""
    if (this.thermalLevelInput !== this.shadow.activeElement) this.thermalLevelInput.value = display?.levelC === undefined ? "" : String(display.levelC)
    if (this.thermalSpanInput !== this.shadow.activeElement) this.thermalSpanInput.value = display?.spanK === undefined ? "" : String(display.spanK)
    this.thermalLevelInput.placeholder = String(resolveWeatherAt(sighting, this.ufoElement.currentTime).temperatureC ?? Thermal.DEFAULT_AIR_C)
    for (const field of [this.thermalGainSelect, this.thermalLevelInput, this.thermalSpanInput, this.thermalPolaritySelect]) field.disabled = !own
  }

  /** Writes how the thermal display was set (see Sighting.thermalDisplay) onto the recording: nothing at all when nothing is set. */
  private updateThermalDisplay(): void {
    const sighting = this.ufoElement.sighting
    const gain = this.thermalGainSelect.value
    const polarity = this.thermalPolaritySelect.value
    const display: ThermalDisplay = {
      ...(gain === "auto" || gain === "equalized" || gain === "manual" ? { gain } : {}),
      ...(gain === "manual" && this.numberOrUndefined(this.thermalLevelInput.value) !== undefined ? { levelC: this.numberOrUndefined(this.thermalLevelInput.value) } : {}),
      ...(gain === "manual" && this.numberOrUndefined(this.thermalSpanInput.value) !== undefined ? { spanK: this.numberOrUndefined(this.thermalSpanInput.value) } : {}),
      ...(polarity === "white-hot" || polarity === "black-hot" ? { polarity } : {})
    }
    sighting.thermalDisplay = Object.keys(display).length > 0 ? display : undefined
    const manual = (sighting.thermalDisplay?.gain ?? sighting.instrument.medium?.thermal?.gain) === "manual"
    this.setRowVisible(this.thermalLevelInput, manual)
    this.setRowVisible(this.thermalSpanInput, manual)
    this.ufoElement.refresh()
  }

  /** Writes the film's speed and how the device metered (see Sighting.iso, Sighting.metering) onto the recording. */
  private updateExposureSettings(): void {
    const sighting = this.ufoElement.sighting
    sighting.iso = this.numberOrUndefined(this.isoInput.value)
    sighting.film = this.filmStockSelect.value || undefined
    this.isoInput.placeholder = String(FilmStocks.byId(sighting.film)?.iso ?? sighting.instrument.medium?.iso ?? "")
    const metering = this.meteringSelect.value
    sighting.metering = metering === "average" || metering === "highlights" ? metering : undefined
    this.meteringSelect.disabled = sighting.iso !== undefined
    this.ufoElement.refresh()
  }

  private updateLens(): void {
    const glass = this.lensGlassSelect.value as NonNullable<LensStateJson["glass"]> | ""
    const lens: LensStateJson = {
      ...(glass ? { glass } : {}),
      drops: this.numberOrUndefined(this.lensDropsInput.value),
      condensation: this.numberOrUndefined(this.lensCondensationInput.value),
      dirt: this.numberOrUndefined(this.lensDirtInput.value),
      ...(this.lensShelteredInput.checked ? { sheltered: true } : {})
    }
    for (const key of ["drops", "condensation", "dirt"] as const) if (lens[key] === undefined) delete lens[key]
    this.ufoElement.sighting.lens = Object.keys(lens).length > 0 ? lens : undefined
    this.ufoElement.refresh()
  }

  /** Sets the text of an element of the editor by its id. */
  private label(id: string, text: string): void {
    const element = this.shadow.getElementById(id)
    if (element) element.textContent = text
  }

  private setRowVisible(field: HTMLElement, visible: boolean): void {
    const row = field.closest("label") ?? field
    ;(row as HTMLElement).hidden = !visible
  }

  /**
   * Draws the base properties of the selected object and its state (see DecorBaseParameterSets), written back as they are typed,
   * each on its own (see commitDecorBase). Built once, when there is first an object to edit, and then only re-read: the
   * fields that do not apply to this object (a colour for a model, a lamp switch for a house) are left out by the form itself,
   * from what the object says it has (see decorBaseContext).
   */
  /** The object the base fields were last shown for: see showDecorBase. */
  private decorBaseShownFor?: string

  private showDecorBase(decor: DecorObject | undefined): void {
    this.decorBaseHost.hidden = decor === undefined
    this.decorStateHost.hidden = decor === undefined
    if (!decor) {
      this.decorBaseForm.clear()
      this.decorStateForm.clear()
      this.decorBaseShown = false
      this.decorBaseShownFor = undefined
      return
    }
    // Another object than the one on show: nothing being typed is its own, and every field is read again from it.
    const another = this.decorBaseShownFor !== decor.id
    this.decorBaseShownFor = decor.id
    if (this.decorBaseShown) {
      this.decorBaseForm.sync(another)
      this.decorStateForm.sync(another)
      return
    }
    this.decorBaseShown = true
    const target = () => new ParameterTarget(
      () => {
        const current = this.ufoElement.sighting.decor.find(candidate => candidate.id === this.currentDecorId)
        return current ? DecorBase.viewOf(current, this.ufoElement.currentTime, this.sceneElement.sunAltitudeDeg) as unknown as ParameterHolder : undefined
      },
      (apply, spec) => this.commitDecorBase(apply, spec.key),
      () => this.decorBaseContext(),
      this.decorPositionPlace()
    )
    this.decorBaseForm.show(ParameterTexts.resolve(DecorBaseParameterSets.BASE, this.decorParameterTexts), target(), () => undefined)
    this.decorStateForm.show(ParameterTexts.resolve(DecorBaseParameterSets.STATE, this.decorParameterTexts), target(), () => undefined)
  }

  /**
   * What a decor object's place is said from: the observer, or any other object where it stands at the playhead, in the frame the
   * decor is kept in (metres from where the recording sets off, see DecorObject.eastM); and what it stands on, kept in the
   * recording's provenance at the object's own east and north.
   */
  private decorPositionPlace(): PositionPlace {
    const paths = () => {
      const index = this.ufoElement.sighting.decor.findIndex(candidate => candidate.id === this.currentDecorId)
      return index < 0 ? [] : [`decor.${index}.eastM`, `decor.${index}.northM`]
    }
    return {
      frame: () => this.positionFrame(this.currentDecorId),
      messages: () => this.messages,
      basis: {
        read: () => this.positionEntry(paths()),
        write: (_spec, entry) => this.writePositionBasis(paths(), entry)
      },
      sources: () => this.valueSources()
    }
  }

  /** What a place outside the decor is said from (a launch, a beam, a lantern, a cloud), with no basis kept: see PositionPlace. */
  private framePlace(): PositionPlace {
    return { frame: () => this.positionFrame(), messages: () => this.messages }
  }

  /** The frame a position is said in (see PositionFrame): the recording's place where it sets off, the observer, and every decor object but `except`. */
  private positionFrame(except?: string): PositionFrame {
    const t = this.ufoElement.currentTime
    const references: PositionReference[] = [{ label: this.messages.positionObserver, eastM: 0, northM: 0 }]
    for (const decor of this.ufoElement.sighting.decor) {
      if (decor.id === except) continue
      const { eastM, northM } = resolveDecorPlacementAt(decor, t)
      references.push({ id: decor.id, label: this.decorLabel(decor), eastM, northM })
    }
    return { origin: this.plantingCentre(), references }
  }

  /**
   * Shows how the observer's place at the playhead was said, from what, and on what basis: the frame is the decor as it stands (the
   * observer is not said from themself), and the way it is said is said again only when it changed, so that a switch the author just
   * made is not undone by the next frame.
   */
  private syncObserverPosition(): void {
    const sighting = this.ufoElement.sighting
    const t = this.ufoElement.currentTime
    this.observerSaid = sighting.observerTrack.getLatestPoseAt(t)?.saidPosition
    const frame = this.positionFrame()
    this.observerPosition.frame = { ...frame, references: frame.references.filter(reference => reference.id !== undefined) }
    const signature = JSON.stringify(this.observerSaid ?? null)
    if (signature !== this.observerSaidShown) {
      this.observerSaidShown = signature
      this.observerPosition.said = this.observerSaid
    }
    this.observerPosition.entry = this.positionEntry(this.observerPositionPaths())
    this.observerPosition.sources = this.valueSources()
  }

  /** What a position kept at `paths` stands on, why, and what it rests on: its first number's, which the others say too (see writePositionBasis). */
  private positionEntry(paths: string[]): BasisEntry | undefined {
    const entry = this.ufoElement.sighting.provenance.at(paths[0] ?? "")
    if (!entry) return undefined
    const { of: _value, ...said } = entry
    return said
  }

  /** Where the provenance of the observer's place at the playhead is kept: its keyframe's latitude and longitude. None while it has no keyframe there. */
  private observerPositionPaths(): string[] {
    const t = this.ufoElement.currentTime
    const index = this.ufoElement.sighting.observerTrack.toJSON().keyframes.findIndex(keyframe => keyframe.t === t)
    return index < 0 ? [] : [`observerTrack.keyframes.${index}.pose.lat`, `observerTrack.keyframes.${index}.pose.lng`]
  }

  /** Says what the observer's place stands on, at a keyframe of its own at the playhead. */
  private writeObserverBasis(entry: BasisEntry | undefined): void {
    if (this.observerPositionPaths().length === 0) this.updateObserver()
    this.writePositionBasis(this.observerPositionPaths(), entry)
  }

  /**
   * Says what a position stands on, why and what it rests on, at each of the paths it is kept at (its latitude and its longitude, its east
   * and its north): one position, one saying. Stated with nothing more said, the default, is said by saying nothing.
   */
  private writePositionBasis(paths: string[], entry: BasisEntry | undefined): void {
    const provenance = this.ufoElement.sighting.provenance
    for (const path of paths) {
      if (entry === undefined) provenance.clear(path)
      else provenance.set(path, { ...entry })
    }
    this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  /** What the form of the base properties needs of the object it edits, and of this editor. */
  private decorBaseContext(): DecorBaseContext | undefined {
    const decor = this.ufoElement.sighting.decor.find(candidate => candidate.id === this.currentDecorId)
    if (!decor) return undefined
    const traits = DecorTraits.of(decor, this.publishedParametersOf(decor))
    return {
      kind: decor.kind,
      natural: DecorSystem.naturalSize(decor.kind, decor.floors, decor.lamp?.shade),
      bends: decor.kind === "road" && (decor.path?.length ?? 0) >= 2,
      traits: { color: traits.color, lit: traits.lit, headlights: traits.headlights, lights: traits.lights, observerSide: traits.observerSide },
      lightRigs: DecorTraits.rigsFor(decor.kind, this.publishedParametersOf(decor)).map(rig => ({ value: rig.id, label: this.naming.lightRig(rig) })),
      seats: DecorBaseParameterSets.seatsFor(decor.kind),
      models: (this.decorModelEntries?.kind === decor.kind ? this.decorModelEntries.entries : []).map(entry => ({ value: entry.id, label: entry.name })),
      defaultModelId: DEFAULT_DECOR_MODEL[decor.kind]?.id,
      assumedOfInterest: DecorInterest.assumed(decor)
    }
  }

  /**
   * Writes an edit of ONE base property of the selected object (see DecorBase.apply): `change` changes the view of the object
   * at the playhead, and what that field means for the object is written — a place as a keyframe of its track when it moves,
   * the lamp switch as a keyframe of its own at this instant (never while playing: scrubbing must not write one), and so on. The
   * decor array is replaced by a new one, not mutated, for the same setDecor reference-equality reason as addDecor.
   */
  /**
   * A lamp nobody surveyed (see StreetLampSpec.supposed) stands where the scene draws it, at the kerb, once the author takes hold of it: moved
   * from where it is seen, and from then on where the author puts it, not supposed any more. Any other object as it is.
   */
  private placedByAuthor(decor: DecorObject): DecorObject {
    if (!decor.lamp?.supposed) return decor
    const drawn = this.sceneElement.decorDrawnOffset(decor.id)
    const { supposed: _supposed, ...lamp } = decor.lamp
    const placed: DecorObject = {
      ...decor, eastM: decor.eastM + (drawn?.eastM ?? 0), northM: decor.northM + (drawn?.northM ?? 0), ...(Object.keys(lamp).length > 0 ? { lamp } : {})
    }
    if (Object.keys(lamp).length === 0) delete placed.lamp
    const sighting = this.ufoElement.sighting
    sighting.decor = DecorEdits.map(sighting.decor, candidate => candidate.id === decor.id ? placed : candidate)
    return placed
  }

  private commitDecorBase(change: (view: ParameterHolder) => void, key: string): void {
    const found = this.ufoElement.sighting.decor.find(candidate => candidate.id === this.currentDecorId)
    if (!found) return
    const decor = key === "eastM" || key === "northM" ? this.placedByAuthor(found) : found
    if ((key === "lit" || key === "headlights" || key === "indicators" || key === "engine") && this.ufoElement.playbackState === "playing") return
    const t = this.ufoElement.currentTime
    const view = DecorBase.viewOf(decor, t, this.sceneElement.sunAltitudeDeg)
    change(view as unknown as ParameterHolder)
    const sighting = this.ufoElement.sighting
    sighting.decor = DecorEdits.map(sighting.decor, candidate => candidate.id === decor.id ? DecorBase.apply(candidate, view, key, t) : candidate)
    if (key === "observerSide") this.witnessOnlyIn(decor.id)
    if (key === "model.id") void this.adoptCatalogueSize(decor, view.model?.id)
    const edited = sighting.decor.find(candidate => candidate.id === decor.id)!
    if (key === "title") this.decorList.rename(edited.id, this.decorLabel(edited))
    this.syncDecorVisibility()
    this.ufoElement.refresh()
    // The lamps are built into the object's group, which the scene rebuilds when the array's own identity changes.
    if (key === "lightRig") this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  /**
   * Keeps the fields honest as the playhead moves — needed the moment decor could move: an aircraft is somewhere different at
   * every instant, and a form frozen on where it was at t=0 says the wrong thing for the whole rest of the recording. Not while
   * playing: that is when nothing is being edited and the fields are not read.
   */
  private syncDecorBaseFromTimeline(): void {
    if (this.ufoElement.playbackState === "playing" || !this.decorBaseShown) return
    this.decorBaseForm.sync()
    this.decorStateForm.sync()
  }

  /**
   * Draws the properties the selected object's kind publishes (see DecorParameterSets), written back as they
   * are typed. Drawn again only when what is on show is not what applies — another object, or the same one
   * now drawn as a model, which has no windows of the built-in shape — and otherwise only re-read, so that a
   * field being typed in is never drawn from under the caret.
   *
   * An edit replaces the object by an edited copy of itself in a new decor array, as every other decor edit
   * does (see updateDecor), and reads the object again for each one: the form never holds a copy that
   * another field has since changed.
   */
  private showDecorParameters(decor: DecorObject | undefined): void {
    const stated = decor ? DecorParameterSets.of(decor, this.publishedParametersOf(decor), {
      surveyedRoads: () => this.surveyedRoadChoices(), caseObservations: () => this.caseObservationChoices
    }) : undefined
    const set = stated && ParameterTexts.resolve(stated, this.decorParameterTexts)
    if (!decor || !set) {
      this.decorParametersShownFor = undefined
      this.decorParameterForm.clear()
      this.decorParametersHost.hidden = true
      return
    }
    this.decorParametersHost.hidden = false
    const signature = `${decor.id}|${set.kind}|${set.parameters.map(spec => spec.key).join(",")}`
    if (signature === this.decorParametersShownFor) {
      this.decorParameterForm.sync()
      return
    }
    this.decorParametersShownFor = signature
    const id = decor.id
    const target = new ParameterTarget(
      () => this.ufoElement.sighting.decor.find(found => found.id === id) as unknown as ParameterHolder | undefined,
      apply => {
        const sighting = this.ufoElement.sighting
        sighting.decor = DecorEdits.map(sighting.decor, candidate => {
          if (candidate.id !== id) return candidate
          const draft = structuredClone(candidate)
          apply(draft as unknown as ParameterHolder)
          return draft.wayId !== candidate.wayId ? this.adoptedRoad(draft) : draft
        })
        // Linked to their own observation, a witness stands where it has them (see WitnessLinks); unlinked, where they were last put.
        const observations = this.ufoElement.caseObservations
        if (observations && WitnessLinks.apply(sighting, observations)) queueMicrotask(() => this.refreshDecorList())
        this.witnessOnlyIn(id)
      })
    this.decorParameterForm.show(set, target, () => {
      this.syncDecorVisibility()
      this.ufoElement.refresh()
      // What the state shows can follow from these: a vehicle heard at all can be started and stopped.
      if (this.decorBaseShown) this.decorStateForm.sync()
    })
  }

  /** The roads the survey reports round the place, nearest the witness first, as the choices of a road's "After the surveyed road" (see DecorObject.wayId). */
  private surveyedRoadChoices(): Array<{ value: string, label: string }> {
    const surveyed = this.sceneElement.surveyedRoads()
    const origin = this.plantingCentre()
    if (!surveyed || !origin) return []
    const here = this.witnessLocalAt(this.ufoElement.currentTime, origin)
    const texts = this.decorParameterTexts as { unnamedRoad?: string }
    const excluded = new Set(this.ufoElement.sighting.decorRemovals?.map(object => object.wayId))
    return surveyed.ways.filter(way => !excluded.has(way.id))
      .map(way => ({ way, metres: DecorRoads.distance(way.points.map(point => SaidPositions.toLocal(point, origin)), here) }))
      .sort((a, b) => a.metres - b.metres)
      .slice(0, SightingEditorElement.SURVEYED_ROAD_CHOICES)
      .map(({ way, metres }) => ({ value: way.id, label: `${way.name ?? texts.unnamedRoad ?? "Road"} (${Math.round(metres)} m)` }))
  }

  /** How many of the surveyed roads are offered, nearest first: those a witness can hear or see, and a list one can read. */
  private static readonly SURVEYED_ROAD_CHOICES = 40

  /** Where the witness is at `t`, in metres east and north of `origin`. */
  private witnessLocalAt(t: number, origin: { lat: number, lng: number }): { eastM: number, northM: number } {
    const pose = this.ufoElement.sighting.observerTrack.getInterpolatedPoseAt(t)
    return pose && typeof pose.lat === "number" && typeof pose.lng === "number" ? SaidPositions.toLocal({ lat: pose.lat, lng: pose.lng }, origin) : { eastM: 0, northM: 0 }
  }

  /**
   * A road whose surveyed way was just chosen, become that way (see DecorRoads.fromSurveyed): its line, surface, width and name, and the survey's
   * credit. Chosen none, it keeps the line it has, the author's now.
   */
  private adoptedRoad(road: DecorObject): DecorObject {
    if (road.wayId === undefined) {
      const { wayId: _way, ...own } = road
      return own
    }
    const way = this.sceneElement.surveyedRoads()?.ways.find(candidate => candidate.id === road.wayId)
    const origin = this.plantingCentre()
    if (!way || !origin) return road
    const adopted = DecorRoads.fromSurveyed(way, origin, this.sceneElement.surveyedRoads()?.attribution)
    // What its place, heading and measures rested on was said of the road it was: it is the survey's now, which its credit says.
    const sighting = this.ufoElement.sighting
    const index = sighting.decor.findIndex(candidate => candidate.id === road.id)
    if (index >= 0) {
      for (const path of sighting.provenance.paths()) {
        if (/^(eastM|northM|headingDeg|sizeM(\..*)?|path(\..*)?)$/.test(path.slice(`decor.${index}.`.length)) && path.startsWith(`decor.${index}.`)) sighting.provenance.clear(path)
      }
    }
    // Named as the survey names it, in the list too.
    queueMicrotask(() => this.refreshDecorList())
    // Its line says how long it is: a length of the straight stretch it was is no measure of it.
    return { ...road, ...adopted, headingDeg: 0 }
  }

  /**
   * A recording has one witness, so one place for them: put in this object (a building's window, a car's seat), they leave whichever other one
   * they were in, the way the renderer would otherwise keep them in the first it finds (see SceneRenderer.updateDecorAnchoring).
   */
  private witnessOnlyIn(id: string): void {
    const sighting = this.ufoElement.sighting
    if (sighting.decor.find(candidate => candidate.id === id)?.observerSide === undefined) return
    if (!sighting.decor.some(candidate => candidate.id !== id && candidate.observerSide !== undefined)) return
    sighting.decor = DecorEdits.map(sighting.decor, candidate => {
      if (candidate.id === id || candidate.observerSide === undefined) return candidate
      // Where they stood in it goes with them: a floor, a bay, a way of looking are of a witness inside.
      const { observerSide: _left, occupiedFloor: _floor, observerBay: _bay, observerFacing: _facing, observerStand: _stand, ...rest } = candidate
      return rest
    })
  }

  /** The window of a building's facade its Window fields show, once one is picked (clicked in the scene, then moved by the fields): none by itself. */
  private pickedWindow?: { decorId: string, place: FacadeWindowPlace }

  private windowShownIn(decor: DecorObject): FacadeWindowPlace {
    const layout = DecorSystem.facadeLayoutOf(decor)
    const picked = this.pickedWindow?.decorId === decor.id ? this.pickedWindow.place : undefined
    const place = picked ?? (layout && DecorSystem.witnessWindowOf(decor, layout)) ?? { face: "front" as const, floor: 0, bay: 1 }
    return layout ? layout.clamp(place) : place
  }

  /** Called wherever the kind-dependent rows are re-gated: what applies to the object may have changed. */
  private syncDecorParameterVisibility(): void {
    this.showDecorParameters(this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId))
  }

  /**
   * Shows what applies to the selected object and draws the fields of its properties (see showDecorBase): with no object,
   * the fieldset shows only the Add row below (see the template's comment on why that row is forced onto its own line) —
   * the picker, the delete button and every property are hidden entirely rather than left visible but disabled, so a blank
   * recording does not present a wall of inert fields with nothing to edit yet. Never touches a field's value: safe to
   * call after every keystroke.
   */
  private syncDecorVisibility(): void {
    const decor = this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId)
    this.decorHistory.show(decor)
    this.refreshDecorModelOptions(decor)
    this.showDecorBase(decor)
    // The properties its kind publishes (floors, windows, a bridge's railing…) are drawn by the generic form.
    this.syncDecorParameterVisibility()
  }

  /**
   * Turns the observer to face the selected decor object, at the playhead's own instant.
   *
   * Placing something by typing three numbers and then hunting for it by dragging the sky is
   * unreasonable at any distance, and impossible for an aircraft: five kilometres away it is a
   * couple of pixels somewhere in a sixty-degree field. This aims straight at it.
   *
   * Goes through the same heading/pitch fields a drag does (see onCameraDragPointerMove), so it
   * keyframes the pose exactly as any other look would — turning to watch something IS part of what
   * the observer did, not a camera convenience layered on top.
   */
  /**
   * Jumps to the next meteor and turns the observer to face it.
   *
   * The half of the feature that was missing. Knowing a shower was running is a fact; a streak that
   * lasts a second, somewhere in sixty degrees of sky, at one instant of a recording, is not
   * something anybody finds by hand — and one that cannot be found may as well not be rendered.
   *
   * Seeks FIRST and aims afterwards, in that order and never the other way: the direction of gaze
   * is keyframed, so aiming at one instant aims at that instant only.
   *
   * And it STOPS the playback before seeking. A meteor is lit for about half a second: jumping to
   * one while the recording keeps running lands on it and leaves it behind within a frame or two of
   * the click, which looks exactly like nothing having happened at all — the button appears broken
   * even though it aimed perfectly. Held on the paused instant, the streak simply stays there to be
   * looked at, which is the whole point of a button that says "show me one".
   */
  private showNextMeteor(): void {
    const next = this.sceneElement.meteorByRank(this.meteorRank++, this.meteorMagnitudeLimit())
    if (!next) return
    if (this.ufoElement.playbackState === "playing") this.ufoElement.togglePlayPause()
    this.ufoElement.currentTime = next.t
    this.headingInput.value = String(Math.round(next.azimuthDeg * 10) / 10)
    this.pitchInput.value = String(Math.round(next.altitudeDeg * 10) / 10)
    this.updateObserver()
  }

  /** Puts the ☄ button back to the best example whenever the sky it is offering examples FROM has
   * changed. Compared on the answer rather than on the inputs: two different dates can perfectly
   * well give the same shower at the same rate, and that is the same sky to walk through. */
  private resetMeteorRankIfSkyChanged(): void {
    const brightest = this.sceneElement.meteorByRank(0, this.meteorMagnitudeLimit())
    const sky = brightest ? `${brightest.t}` : ""
    if (sky === this.meteorRankFor) return
    this.meteorRankFor = sky
    this.meteorRank = 0
  }

  private meteorRankFor?: string

  /**
   * How faint a meteor this sky still let anybody see at the start of the observation — the same
   * visibleMagnitudeLimit the stars and the satellites are settled by, through this recording's own
   * instrument. The meteor button offers nothing fainter: a streak lost in the twilight is not one
   * to be shown. Infinity where the start cannot be placed.
   */
  private meteorMagnitudeLimit(): number {
    const sighting = this.ufoElement.sighting
    const observer = this.observerAtStart()
    const date = sighting.event.time?.year !== undefined
      ? sightingTimeToDate(sighting.event.time, observer.lng, sighting.event.utcOffsetHours)
      : undefined
    if (!date) return Number.POSITIVE_INFINITY
    const sunAltitudeDeg = computeBodyPosition("Sun", date, observer).altitudeDeg
    return visibleMagnitudeLimit(sunAltitudeDeg, this.instrumentGain(), this.skyLossAt(date, observer))
  }

  /** What the sky line was last stated from — see refreshSkyCandidates. */
  private skyCandidatesKey?: string

  /** The re-entries on record, shared by every editor of the page — see reentryClause. */
  private static readonly reentryArchive = new ReentryArchive()
  /** What was last asked of it, and its answer once it came. */
  private reentries?: { key: string; status: "loading" | "ready" | "unavailable"; candidates?: ReentryCandidate[] }

  /** How far down the brightness ranking the ☄ button has walked. Reset whenever the sky changes,
   * so a reader who edits the date is offered that night's best example rather than resuming at
   * rank seven of a shower that is no longer running. */
  private meteorRank = 0

  /** The language every label in this element is in (see loadLocaleMessages) — what dates, lists
   * and the recording's own texts are written in. */
  private showerLanguage(): UfoLanguage {
    return this.language
  }

  /** What the catalogues' entries (a shower, a comet, an instrument…) and the compass points are
   * called in that language — English until its names have arrived with its messages. */
  private naming = new SceneNaming()

  /** The language a draft's gaps are to be written in, named in English as a language model is asked for it ("French"). */
  private static readonly LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" })

  /**
   * Reads the text an author wrote into the recording — see SaidText.
   *
   * The editor shows ONE language of it, the reader's own, and writing back touches only that one
   * (SaidTexts.write): an editor open in French must not delete the English a co-author wrote, and
   * it certainly cannot translate what it was just handed. Which also means this editor is how a
   * translation gets added — open the file in the other language and type.
   */
  private said = new SaidTexts(["en"])

  /** Names tags for this author, and reads back what they type — see TagNames. English until the
   * dictionary is loaded, which is what an English author keeps. */
  private tagNames = new SightingTags({})

  /** The language this author is writing in — the same one the interface is in, since that is the
   * language they asked for. Its own key in every field they type into. */
  private get writingLanguage(): string {
    return this.showerLanguage()
  }

  /**
   * States what else was in that patch of sky, worked out from the date and the place alone.
   *
   * Two candidates now, and they compose into one line rather than two: a meteor shower, whose
   * record is complete because a shower is a position in the Earth's own orbit, and a naked-eye
   * comet, whose orbit is a solved problem for as far back as anybody wrote a report. Neither needs
   * a lookup, a key, or a coverage floor that begins in 1957.
   *
   * Read-only, and deliberately so. It says what was there; whether it explains the sighting is the
   * reader's conclusion and never the file's claim. An author who wants to put either INTO a
   * reconstruction still does it by hand, the same way an aircraft is placed by hand.
   *
   * The strongest things it can say are the negative ones: a radiant below the horizon is a shower
   * that cannot have produced anything, and a comet below the horizon, or inside the Sun's glare, is
   * one nobody standing here saw whatever its magnitude on paper.
   */
  private refreshSkyCandidates(): void {
    // Nothing to say it with yet: a blank name is no string, and Intl.ListFormat takes only strings (see listed). applyMessages states it.
    if (!this.worded) return
    this.resetMeteorRankIfSkyChanged()
    const sighting = this.ufoElement.sighting
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    // Undefined when the stated time cannot be resolved at all — the same "we couldn't ask" rather
    // than "there was nothing" distinction the weather makes.
    const date =
      place && place.lat !== undefined && place.lng !== undefined && time?.year !== undefined
        ? sightingTimeToDate(time, place.lng, sighting.event.utcOffsetHours)
        : undefined
    // Everything below is about the observation's START — its date, its place, the weather and the
    // instrument at time zero — and nothing about the playhead, yet this is reached from every
    // timeupdate, sixty times a second while the recording plays. The glow clause alone integrates
    // two lines of sight through the Galaxy and the zodiacal dust, 25 ms on a dark sky: it was half
    // of every frame of a three-hour observation, and the answer never changed. Restated only when
    // one of its inputs does.
    const key = JSON.stringify([
      date?.getTime(), place?.lat, place?.lng, this.groundElevationM, sighting.instrumentId, sighting.exposureSeconds, sighting.lightPollution,
      resolveWeatherAt(sighting, 0), this.messages.skyLine, this.meteorRankFor,
      this.sceneElement.satelliteState.status, this.satelliteSpanMs(), this.sceneElement.fireballState.status,
      this.sceneElement.groundKey, sighting.skySources, this.glows !== undefined, this.starsBetweenKey()
    ])
    if (key === this.skyCandidatesKey) return
    this.skyCandidatesKey = key
    if (!date || !place || place.lat === undefined || place.lng === undefined) {
      this.showMeteorButton.disabled = true
      this.showCometButton.disabled = true
      this.showNovaButton.disabled = true
      this.showSatelliteButton.disabled = true
      this.showFireballButton.disabled = true
      this.skyCandidatesOutput.textContent = this.messages.skyLine.replace("{parts}", this.messages.skyUnknown)
      this.labelSkyButtons()
      return
    }
    const observer = { lat: place.lat, lng: place.lng, elevationM: this.groundElevationM ?? 0 }
    // A sky entered by hand says so in place of what the sources would have put in it, which the scene does not draw (see
    // Sighting.skySources); what does not come from a source (the stars, the Moon, a comet's orbit) is still said.
    const sourced = sighting.skySources !== false
    const parts = [
      this.starsClause(date, observer),
      sourced ? this.showerClause(date, observer) : this.messages.skyByHand,
      this.cometClause(date, observer),
      this.novaClause(date, observer),
      this.eclipseClause(date, observer),
      this.moonClause(date, observer),
      sourced ? this.satelliteClause(date, observer) : undefined,
      sourced ? this.reentryClause(date, observer) : undefined,
      sourced ? this.fireballClause(date, observer) : undefined,
      this.opticsClause(date, observer),
      this.rainbowClause(date, observer),
      this.glowClause(date, observer),
      ...this.starsBetweenClauses(date, observer)
    ].filter(part => part !== undefined)
    if (!sourced) {
      this.showMeteorButton.disabled = true
      this.showSatelliteButton.disabled = true
      this.showFireballButton.disabled = true
    }
    this.skyCandidatesOutput.textContent = this.messages.skyLine.replace("{parts}", parts.join(" · "))
    this.labelSkyButtons()
  }

  /** Names each sky button for what a click does, or, while it is disabled, for why there is
   * nothing to click: a greyed comet saying "show me the comet" reads as a broken button. */
  private labelSkyButtons(): void {
    const messages = this.messages
    const labels: [HTMLButtonElement, string, string][] = [
      [this.showMeteorButton, messages.showMeteor, messages.noMeteor],
      [this.showCometButton, messages.showComet, messages.noComet],
      [this.showNovaButton, messages.showNova, messages.noNova],
      [this.showSatelliteButton, messages.showSatellite, messages.noSatellite],
      [this.showFireballButton, messages.showFireball, messages.noFireball]
    ]
    for (const [button, show, none] of labels) {
      const label = button.disabled ? none : show
      button.title = label
      button.setAttribute("aria-label", label)
    }
  }

  /**
   * How many magnitudes past a naked eye this recording's own optics reach — zero for the eye every
   * account before instruments existed here was written with.
   *
   * Read at t=0 rather than along the timeline, because this line describes the sky of the
   * observation as a whole; the scene itself asks the same question per instant, where a zoom being
   * turned really does move the answer (see SceneElement).
   */
  private instrumentGain(): number {
    const sighting = this.ufoElement.sighting
    return LimitingMagnitude.gainFor(sighting.instrument, {
      fNumber: resolveObserverPoseAt(sighting, 0)?.fNumber,
      fieldOfViewDeg: SightingShapes.fovOf(sighting, 0),
      exposureSeconds: sighting.exposure
    })
  }

  /**
   * How deep that sky went — the threshold every other clause on this line is settled against, said
   * out loud instead of being left implicit.
   *
   * It exists because the number was invisible and instrument-dependent at the same time, which is
   * the worst combination: an author who switched from the eye to an Instamatic watched two thirds
   * of the stars leave the scene with nothing anywhere saying why. The clause names the device and
   * the eye's own figure side by side, so the difference is the reading rather than the surprise.
   *
   * And it states where the DATA stops. Past magnitude 9 there is nothing more to draw, however
   * deep the lens went — a limit of what this project ships (and of HYG itself, see
   * DEEP_STAR_CATALOG_MAGNITUDE_LIMIT) rather than of the photograph, and the kind of thing a
   * reconstruction owes the reader.
   */
  /** What the stars-between clauses are stated from (see StarsBetweenWords.key). */
  private starsBetweenKey(): string | undefined {
    return StarsBetweenWords.key(this.ufoElement.sighting, this.sceneElement.stars)
  }

  /** For each group of lights the witness said something of the stars between, what it is worth against the stars that were there. */
  private starsBetweenClauses(start: Date, observer: { lat: number; lng: number; elevationM: number }): string[] {
    const words = new StarsBetweenWords(this.messages.starsBetween, this.naming, this.showerLanguage())
    return StarsBetweenWords.read(this.ufoElement.sighting, this.sceneElement.stars, start, observer)
      .map(({ group, result }) => words.sky(this.said.read(group.title) ?? group.id, result))
  }

  private starsClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const sunAltitudeDeg = computeBodyPosition("Sun", date, observer).altitudeDeg
    const gain = this.instrumentGain()
    const skyLoss = this.skyLossAt(date, observer)
    const limit = visibleMagnitudeLimit(sunAltitudeDeg, gain, skyLoss)
    const magnitude = (value: number): string => value.toLocaleString(undefined, { maximumFractionDigits: 1 })
    // Below the brightest star there is no star left to promise, and "down to magnitude -3" says
    // the opposite of what it means to a reader.
    if (limit < BRIGHTEST_STAR_MAGNITUDE) return this.messages.skyStarsNone
    const instrument = this.ufoElement.sighting.instrument
    const stated =
      Math.abs(gain) < 0.1
        ? this.messages.skyStarsEye.replace("{limit}", magnitude(limit))
        : (gain > 0 ? this.messages.skyStarsDeeper : this.messages.skyStarsShallower)
            .replace("{limit}", magnitude(limit))
            .replace("{device}", this.naming.instrument(instrument))
            .replace("{gain}", magnitude(Math.abs(gain)))
            .replace("{eye}", magnitude(visibleMagnitudeLimit(sunAltitudeDeg, 0, skyLoss)))
    // Said only when it bites, and then always: past this the scene is drawing every star it has and
    // the photograph held more.
    return limit <= DEEP_STAR_CATALOG_MAGNITUDE_LIMIT
      ? stated
      : stated + this.messages.skyStarsCatalogue.replace("{catalogue}", magnitude(DEEP_STAR_CATALOG_MAGNITUDE_LIMIT))
  }

  /** The strongest shower running, and what it would really have produced — or the fact that none
   * was. Also decides whether the meteor button has anything to offer. */
  private showerClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string {
    // Always stated, because it is always there: the sporadic background falls on every night of
    // the year, and most showers on most nights are weaker than it. A line naming only the shower
    // would put the smaller of the two numbers in front of the reader.
    const sporadic = Sporadics.observedRatePerHour(Sporadics.apexPosition(date, observer).altitudeDeg).toLocaleString(undefined, {
      maximumFractionDigits: 1
    })
    const active = MeteorShowers.activeAt(date)
    if (active.length === 0) {
      this.showMeteorButton.disabled = !this.sceneElement.meteorByRank(0, this.meteorMagnitudeLimit())
      return this.messages.skyNothingActive.replace("{sporadic}", sporadic)
    }
    // The strongest shower running, by what would ACTUALLY have been seen rather than by its
    // reputation: a famous shower with its radiant near the horizon yields less than a modest one
    // overhead, and that is the whole point of the correction.
    const best = active
      .map(entry => {
        const position = MeteorShowers.radiantPosition(entry.shower, date, observer)
        return { entry, position, rate: MeteorShowers.observedRatePerHour(entry.zhr, position.altitudeDeg, entry.shower.populationIndex) }
      })
      .sort((a, b) => b.rate - a.rate)[0]
    if (best.rate <= 0) {
      // The shower produced nothing, but the sky is not empty — the background is still falling, and
      // the button still has something to show.
      this.showMeteorButton.disabled = !this.sceneElement.meteorByRank(0, this.meteorMagnitudeLimit())
      return this.messages.skyShowerBelowHorizon.replace("{name}", this.naming.shower(best.entry.shower))
    }
    // Only offered when there is genuinely one to show.
    this.showMeteorButton.disabled = !this.sceneElement.meteorByRank(0, this.meteorMagnitudeLimit())
    return this.messages.skyShowerActive
      .replace("{name}", this.naming.shower(best.entry.shower))
      .replace("{altitude}", String(Math.round(best.position.altitudeDeg)))
      .replace("{bearing}", this.naming.towards(best.position.azimuthDeg))
      .replace("{rate}", best.rate.toLocaleString(undefined, { maximumFractionDigits: best.rate < 10 ? 1 : 0 }))
      .replace("{sporadic}", sporadic)
  }

  /**
   * The comet standing in that sky, if one was bright enough to be worth naming.
   *
   * Silent below naked-eye brightness, and that is the useful filter: every apparition in the
   * catalog was a naked-eye comet at its best, but its window runs two hundred days either side of
   * perihelion and for most of that it was a telescopic smudge. A magnitude-eleven comet is a fact
   * about an observatory, not a candidate for what a observer saw.
   */
  private cometClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const comet = Comets.brightestAt(date, observer)
    if (!comet || comet.magnitude > DARK_SKY_LIMITING_MAGNITUDE) {
      this.showCometButton.disabled = true
      return undefined
    }
    // Worth pointing at only when there is somewhere to point: a comet that has not risen is aimed
    // at by looking into the ground.
    this.showCometButton.disabled = this.sceneElement.groundHides(comet.position.altitudeDeg, comet.position.azimuthDeg)
    return this.cometText(comet)
  }

  /**
   * The nova or supernova shining in that sky, if one was bright enough for the naked eye.
   *
   * The brightest only, as for the comets: two overlap now and then, but never two that an eye would
   * have noticed at once. Silent below naked-eye brightness for the comets' reason, and silent
   * outside the recorded light curve, which is Novae's own rule: before the first record the star
   * may already have been rising, and nobody can say how bright.
   */
  private novaClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const nova = Novae.brightestAt(date, observer)
    if (!nova || nova.magnitude > DARK_SKY_LIMITING_MAGNITUDE) {
      this.showNovaButton.disabled = true
      return undefined
    }
    this.showNovaButton.disabled = this.sceneElement.groundHides(nova.position.altitudeDeg, nova.position.azimuthDeg)
    return this.novaText(nova)
  }

  /**
   * Whether the Moon crossed the Sun from here that day — worked out, never declared (see SolarEclipse).
   * One line for the whole event, at its peak or at the start of totality: what plays is drawn instant
   * by instant from the same positions.
   */
  private eclipseClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const eclipse = SolarEclipse.around(date, observer)
    if (!eclipse || eclipse.peakAltitudeDeg <= 0) return undefined
    const sun = computeBodyPosition("Sun", eclipse.peak, observer)
    const where = (template: string) => template
      .replace("{altitude}", String(Math.round(sun.altitudeDeg)))
      .replace("{bearing}", this.naming.towards(sun.azimuthDeg))
    if (eclipse.totality) {
      const minutes = Math.floor(eclipse.totality.seconds / 60)
      const seconds = Math.round(eclipse.totality.seconds % 60)
      return where(this.messages.skyEclipseTotal)
        .replace("{time}", this.observerClock(eclipse.totality.begin))
        .replace("{duration}", `${minutes} min ${seconds} s`)
    }
    return where(this.messages.skyEclipsePartial)
      .replace("{percent}", String(Math.round(eclipse.obscuration * 100)))
      .replace("{time}", this.observerClock(eclipse.peak).replace(/:\d\d$/, ""))
  }

  /**
   * What is true of a full Moon that has a name in the lore, and only that: how far it is and so how
   * wide (the "supermoon", and its opposite), and which lunation it is (the "lune rousse"). Neither
   * says anything of the Moon's size on the horizon, which is the same as overhead.
   */
  private moonClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const position = computeBodyPosition("Moon", date, observer)
    if (position.altitudeDeg <= 0 || computeMoonPhase(date).illuminatedFraction < 0.97) return undefined
    const parts: string[] = []
    const distance = LunarDisc.distanceKm(date, observer)
    const relative = LunarDisc.relativeToMean(LunarDisc.radiusAtKm(distance))
    const sized = distance <= LunarDisc.SUPERMOON_DISTANCE_KM ? this.messages.skySupermoon
      : distance >= LunarDisc.MICROMOON_DISTANCE_KM ? this.messages.skyMicromoon : undefined
    if (sized) {
      parts.push(sized
        .replace("{distance}", QuantityElement.say(distance, "km", 0, this.showerLanguage(), undefined, 100))
        .replace("{diameter}", this.decimal(LunarDisc.radiusAtKm(distance) * 2, 3))
        .replace("{percent}", String(Math.round(Math.abs(relative) * 100))))
    }
    if (RedMoon.isIn(date)) {
      parts.push(this.messages.skyRedMoon
        .replace("{altitude}", String(Math.round(position.altitudeDeg)))
        .replace("{bearing}", this.naming.towards(position.azimuthDeg)))
    }
    return parts.length > 0 ? parts.join(" · ") : undefined
  }

  private novaText(nova: OutburstAppearance): string {
    const template = nova.position.altitudeDeg <= 0 ? this.messages.skyNovaBelowHorizon : this.messages.skyNova
    return template
      .replace("{name}", this.naming.nova(nova.outburst))
      .replace("{magnitude}", nova.magnitude.toLocaleString(undefined, { maximumFractionDigits: 1 }))
      .replace("{altitude}", String(Math.round(nova.position.altitudeDeg)))
      .replace("{bearing}", this.naming.towards(nova.position.azimuthDeg))
  }

  /**
   * Whether anything in orbit could have been seen from there — see Satellites.ts.
   *
   * Two questions, kept apart, because merging them is how this got written wrong the first time.
   * WAS IT LIT is geometry: where the Earth's shadow stood, which by day is behind the observer so
   * that everything above them is in sunlight. COULD IT BE PICKED OUT is contrast, and it is
   * settled here against the same visibleMagnitudeLimit the star field is drawn by — the identical
   * rule that lets Ikeya-Seki be drawn beside the Sun and leaves an ordinary comet out of it.
   *
   * That split is what makes a daylight Iridium flare sayable. At magnitude -8 it beat a daylit sky,
   * and people really did watch them at noon; a satellite does not need a dark observer, it needs to
   * be brighter than the sky it stands in.
   *
   * WHICH satellite is said only where the element sets of that date exist (since February 2021,
   * see realSatelliteClause); before that, an individual pass is placed by hand like an aircraft,
   * and this states the window, not the object.
   */
  private satelliteClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const sky = Satellites.visibilityAt(date, observer)
    const real = this.realSatelliteClause(sky.lowOrbitLit || sky.sunAltitudeDeg >= 0)
    if (real !== undefined) return real
    this.showSatelliteButton.disabled = true
    if (!sky.anythingInOrbit) {
      // Only worth saying against a sky somebody could have seen anything in at all.
      return sky.sunAltitudeDeg < 0 ? this.messages.skySatellitesNotYet : undefined
    }
    const magnitudeLimit = visibleMagnitudeLimit(sky.sunAltitudeDeg, this.instrumentGain(), this.skyLossAt(date, observer))
    const bright = sky.classes.filter(entry => entry.peakMagnitude <= magnitudeLimit)
    const named = this.listed(bright.map(entry => this.naming.satelliteClass(entry)))
    if (sky.sunAltitudeDeg >= 0) {
      // By day the geometry is never the limit — the sky is. Silent unless something up there beat
      // it, since "a satellite was lit and invisible" describes every daylit hour ever recorded.
      if (bright.length === 0) return undefined
      const daylight = bright.length === 1 ? this.messages.skySatellitesDaylightOne : this.messages.skySatellitesDaylight
      return daylight.replace("{eras}", named)
    }
    const height = QuantityElement.say(sky.shadowHeightKm, "km")
    // Present for every date past the first launch, which this branch already is.
    const count = (sky.trackedObjects ?? 0).toLocaleString()
    const filled = (template: string): string => template.replace("{height}", height).replace("{count}", count)
    if (!sky.lowOrbitLit) return filled(this.messages.skySatellitesShadowed)
    if (bright.length === 0) return filled(this.messages.skySatellitesLit)
    return filled(this.messages.skySatellitesLitWith).replace("{eras}", named)
  }

  /**
   * The re-entries on record that could have been in this sky — see ReentryArchive.
   *
   * Asked for once per date, span and place, and stated when the answer arrives: the archive is a
   * file per year, fetched for the year of the recording only. A sighting of it on record is always
   * stated, since somebody saw it; a prediction or a bare decay day only after dusk, since they say
   * no more than that it fell somewhere inside the window, and in daylight nobody would have seen it.
   * At most three are named, the most precise first.
   */
  private reentryClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const start = date.getTime()
    const end = start + this.satelliteSpanMs()
    const key = [start, end, observer.lat.toFixed(3), observer.lng.toFixed(3)].join()
    if (this.reentries?.key !== key) {
      const asked: NonNullable<SightingEditorElement["reentries"]> = { key, status: "loading" }
      this.reentries = asked
      void SightingEditorElement.reentryArchive.candidates(start, end, observer).then(candidates => {
        asked.status = candidates ? "ready" : "unavailable"
        asked.candidates = candidates
        if (this.reentries !== asked) return
        this.skyCandidatesKey = undefined
        this.refreshSkyCandidates()
      })
      return undefined
    }
    if (this.reentries.status !== "ready") return undefined
    const dark = Satellites.visibilityAt(date, observer).sunAltitudeDeg < -6
    const shown = (this.reentries.candidates ?? []).filter(candidate => candidate.record.precision === "minute" || dark)
    if (shown.length === 0) return undefined
    const named = shown.slice(0, 3).map(candidate => this.reentryText(candidate))
    if (shown.length > 3) named.push(this.messages.skyReentriesMore.replace("{count}", String(shown.length - 3)))
    // Semicolons rather than a list's "and": each item is a clause with commas of its own.
    return this.messages.skyReentries.replace("{list}", named.join("; "))
  }

  private reentryText(candidate: ReentryCandidate): string {
    const { record } = candidate
    const name = record.cosparId ? `${record.name} (${record.cosparId})` : record.name
    const when = new Date(candidate.timeMs)
    if (record.precision === "day") {
      const day = when.toLocaleDateString(this.showerLanguage(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      return this.messages.skyReentryDay.replace("{name}", name).replace("{date}", day)
    }
    const time = this.observerClock(when).replace(/:\d\d$/, "")
    if (record.precision === "hours") {
      return this.messages.skyReentryPredicted.replace("{name}", name).replace("{time}", time)
        .replace("{hours}", (record.uncertaintyHours ?? 0).toLocaleString(this.showerLanguage()))
    }
    const offset = candidate.offsetMinutes ? this.messages.skyReentryOffset.replace("{minutes}", String(candidate.offsetMinutes)) : ""
    if (record.seenFrom && candidate.seenKm !== undefined) {
      return this.messages.skyReentrySeen.replace("{name}", name).replace("{time}", time).replace("{place}", record.seenFrom)
        .replace("{distance}", QuantityElement.say(candidate.seenKm, "km", 0, undefined, undefined, 10)) + offset
    }
    return this.messages.skyReentryObserved.replace("{name}", name).replace("{time}", time) + offset
  }

  /**
   * Which satellites really crossed that sky, when the archive has element sets for the date — see
   * TleArchive and SatellitePasses.
   *
   * Undefined when it has nothing to add to what Satellites.ts states from the shadow alone: no
   * element sets for that date (before 2021, or unreachable), still loading, or a sky whose low orbit
   * was in shadow, where the shadow clause is already the stronger statement. `lit` says whether
   * the orbit was lit at the start at all.
   *
   * Visible means brighter than the limit of the sky at the pass's own peak, with this recording's
   * instrument: the same rule as every star, applied to a moving point.
   */
  private realSatelliteClause(lit: boolean): string | undefined {
    const state = this.sceneElement.satelliteState
    if (state.status !== "ready") return undefined
    if (state.coverage?.every(coverage => coverage.status !== "covered")) {
      this.showSatelliteButton.disabled = true
      return state.coverage.some(coverage => coverage.status === "gap") ? this.messages.skySatelliteElementsGap : undefined
    }
    const visible = this.visibleSatellitePasses()
    this.showSatelliteButton.disabled = this.aimableSatellitePasses(visible).length === 0
    if (visible.length === 0) return lit ? this.messages.skySatellitePassesNone : undefined
    const brightest = visible[0]
    const peak = brightest.peak
    const template = visible.length === 1 ? this.messages.skySatellitePassesOne : this.messages.skySatellitePasses
    const sentence = template
      .replace("{count}", String(visible.length))
      .replace("{name}", peak.object.name)
      .replace("{magnitude}", peak.magnitude!.toLocaleString(undefined, { maximumFractionDigits: 1 }))
      .replace("{altitude}", String(Math.round(peak.altitudeDeg)))
      .replace("{bearing}", this.naming.towards(peak.azimuthDeg))
      .replace("{time}", this.observerClock(peak.date))
    const train = this.starlinkTrain(visible)
    return train ? `${sentence}, ${train}` : sentence
  }

  /**
   * The passes of this observation bright enough to be seen, brightest first. A pass with no known
   * brightness is left out: it may well have been visible, and saying so would be a guess.
   */
  private visibleSatellitePasses(): SatellitePass[] {
    const gain = this.instrumentGain()
    const observer = this.observerAtStart()
    return this.sceneElement.satellitePassesDuring(this.satelliteSpanMs())
      .filter(pass => {
        const magnitude = pass.peak.magnitude
        if (magnitude === undefined) return false
        const sun = computeBodyPosition("Sun", pass.peak.date, observer)
        return magnitude <= visibleMagnitudeLimit(sun.altitudeDeg, gain, this.skyLossAt(pass.peak.date, observer))
      })
      .sort((a, b) => a.peak.magnitude! - b.peak.magnitude!)
  }

  /** The passes the satellite button can turn the observer to: on the timeline, and peaking above
   * the ground rather than behind it. */
  private aimableSatellitePasses(visible: SatellitePass[]): SatellitePass[] {
    return visible.filter(pass => this.passTimelineMs(pass) <= this.ufoElement.seekableDuration
      && !this.sceneElement.groundHides(pass.peak.altitudeDeg, pass.peak.azimuthDeg))
  }

  /** A group of Starlinks still close to their launch, which fly low and in a line: the train. */
  private starlinkTrain(passes: SatellitePass[]): string | undefined {
    const byLaunch = new Map<string, number>()
    for (const pass of passes) {
      const { kind, launch } = pass.peak.object
      if (kind !== "starlink" || !launch) continue
      const days = (pass.peak.date.getTime() - Date.parse(`${launch}T00:00:00Z`)) / 86_400_000
      if (days > 60) continue
      byLaunch.set(launch, (byLaunch.get(launch) ?? 0) + 1)
    }
    const [launch, count] = [...byLaunch.entries()].sort((a, b) => b[1] - a[1])[0] ?? []
    if (!launch || !count || count < 3) return undefined
    const date = new Date(`${launch}T00:00:00Z`).toLocaleDateString(this.showerLanguage(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    return this.messages.skySatelliteTrain.replace("{count}", String(count)).replace("{date}", date)
  }

  /** How much of the observation the passes are looked for in: the declared duration, or what the
   * timeline reaches if that is longer. */
  private satelliteSpanMs(): number {
    const declared = (this.ufoElement.sighting.event.durationSeconds ?? 0) * 1000
    return Math.max(declared, this.ufoElement.seekableDuration)
  }

  private observerAtStart(): { lat: number; lng: number; elevationM: number } {
    const place = this.ufoElement.sighting.event.place?.[0]
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, 0)
    return { lat: pose?.lat ?? place?.lat ?? 0, lng: pose?.lng ?? place?.lng ?? 0, elevationM: this.groundElevationM ?? 0 }
  }

  /** Where a pass's peak falls on the timeline — the same offset from the start the scene uses. */
  private passTimelineMs(pass: SatellitePass): number {
    const sighting = this.ufoElement.sighting
    const start = sightingTimeToDate(sighting.event.time ?? {}, this.observerAtStart().lng, sighting.event.utcOffsetHours)
    return start ? pass.peak.date.getTime() - start.getTime() : Infinity
  }

  /** An instant on the observer's own clock, which is what the rest of this recording is written in. */
  private observerClock(date: Date): string {
    const sighting = this.ufoElement.sighting
    const offsetHours = sighting.event.utcOffsetHours ?? Math.round(this.observerAtStart().lng / 15)
    return new Date(date.getTime() + offsetHours * 3_600_000)
      .toLocaleTimeString(this.showerLanguage(), { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "UTC" })
  }

  /**
   * Seeks to the next brightest satellite the timeline reaches, at its peak, and turns the observer
   * to it — the meteor button's behaviour, for the same reason: a satellite is somewhere for a
   * minute, not for the whole recording.
   */
  private showNextSatellite(): void {
    const reachable = this.aimableSatellitePasses(this.visibleSatellitePasses())
    if (reachable.length === 0) return
    const ranking = reachable.map(pass => `${pass.object.norad}@${pass.peak.date.getTime()}`).join()
    if (ranking !== this.satelliteRankFor) {
      this.satelliteRankFor = ranking
      this.satelliteRank = 0
    }
    const pass = reachable[this.satelliteRank++ % reachable.length]
    if (this.ufoElement.playbackState === "playing") this.ufoElement.togglePlayPause()
    this.ufoElement.currentTime = this.passTimelineMs(pass)
    this.headingInput.value = String(Math.round(pass.peak.azimuthDeg * 10) / 10)
    this.pitchInput.value = String(Math.round(pass.peak.altitudeDeg * 10) / 10)
    this.updateObserver()
  }

  private satelliteRankFor?: string
  private satelliteRank = 0

  /**
   * The fireballs a camera network recorded during this observation that were striking from here —
   * above the horizon and brighter than STRIKING_MAGNITUDE at their peak — brightest first. See
   * FireballArchive; loaded by the scene, which draws them.
   */
  private strikingFireballs(date: Date, observer: { lat: number; lng: number; elevationM: number }): FireballSighting[] {
    return this.sceneElement.fireballState.records
      .map(record => FireballArchive.seenFrom(record, { lat: observer.lat, lng: observer.lng, heightM: observer.elevationM }))
      .filter((seen): seen is FireballSighting => seen !== undefined && seen.magnitude <= FireballArchive.STRIKING_MAGNITUDE)
      .filter(seen => seen.record.t >= date.getTime())
      .sort((a, b) => a.magnitude - b.magnitude)
  }

  /** The fireballs the button can turn the observer to: on the timeline, and peaking above the
   * ground rather than behind it. */
  private aimableFireballs(seen: FireballSighting[], date: Date): FireballSighting[] {
    return seen.filter(fireball => this.fireballTimelineMs(fireball, date) <= this.ufoElement.seekableDuration
      && !this.sceneElement.groundHides(fireball.peak.altitudeDeg, fireball.peak.azimuthDeg))
  }

  /** Where a fireball's peak falls on the timeline: its start, plus how far along it peaked. */
  private fireballTimelineMs(seen: FireballSighting, date: Date): number {
    const { record } = seen
    const span = record.from[2] - record.to[2]
    const f = Math.abs(span) < 1e-6 ? 0.5 : Math.min(1, Math.max(0, (record.from[2] - record.peakHeightKm) / span))
    return record.t - date.getTime() + f * record.durationS * 1000
  }

  /**
   * The fireballs on record during the observation — see strikingFireballs. Silent when there were
   * none, or the archive does not reach that date: the network covers some skies and not others, so
   * its silence is no statement.
   */
  private fireballClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const seen = this.sceneElement.fireballState.status === "ready" ? this.strikingFireballs(date, observer) : []
    this.showFireballButton.disabled = this.aimableFireballs(seen, date).length === 0
    if (seen.length === 0) return undefined
    const brightest = seen[0]
    const template = seen.length === 1 ? this.messages.skyFireballsOne : this.messages.skyFireballs
    return template
      .replace("{count}", String(seen.length))
      .replace("{magnitude}", brightest.magnitude.toLocaleString(this.showerLanguage(), { maximumFractionDigits: 1 }))
      .replace("{time}", this.observerClock(new Date(brightest.record.t)))
      .replace("{altitude}", String(Math.round(brightest.peak.altitudeDeg)))
      .replace("{bearing}", this.naming.towards(brightest.peak.azimuthDeg))
      .replace("{distance}", QuantityElement.say(brightest.peak.distanceKm, "km", 0, undefined, undefined, 10))
      .replace("{stations}", String(brightest.record.stations ?? 2))
  }

  /** Seeks to the next brightest fireball the timeline reaches, at its peak, and turns the observer
   * to it — the satellite button's behaviour. */
  private showNextFireball(): void {
    const sighting = this.ufoElement.sighting
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    if (!place || place.lng === undefined || !time) return
    const date = sightingTimeToDate(time, place.lng, sighting.event.utcOffsetHours)
    if (!date) return
    const reachable = this.aimableFireballs(this.strikingFireballs(date, this.observerAtStart()), date)
    if (reachable.length === 0) return
    const fireball = reachable[this.fireballRank++ % reachable.length]
    if (this.ufoElement.playbackState === "playing") this.ufoElement.togglePlayPause()
    this.ufoElement.currentTime = this.fireballTimelineMs(fireball, date)
    this.headingInput.value = String(Math.round(fireball.peak.azimuthDeg * 10) / 10)
    this.pitchInput.value = String(Math.round(fireball.peak.altitudeDeg * 10) / 10)
    this.updateObserver()
  }

  private fireballRank = 0

  /**
   * What ice crystals could have put beside the Sun or the Moon — see IceHalos.ts.
   *
   * Stated whether or not the scene draws anything, and that is the whole reason it exists. The
   * display is silent when an ingredient is missing, and a reader who has just moved the ice-cloud
   * slider to its maximum and seen nothing has no way to tell an empty sky from a broken one. This
   * says which ingredient is absent.
   *
   * Silent only when there is no lit source at all: a halo is the source's own light bent through
   * crystals, so with the Sun and the Moon both down there is nothing to say.
   */
  private opticsClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const weather = resolveWeatherAt(this.ufoElement.sighting, 0)
    const sun = computeBodyPosition("Sun", date, observer)
    const moon = computeBodyPosition("Moon", date, observer)
    // The ice is still in sunlight after the ground is not, so the source is whichever of the two
    // the DECK can still see — the same choice the renderer makes, and for the same reason (see
    // SceneRenderer.buildIceHalos). Deciding it differently here is how a line ends up describing
    // the Moon's display while the scene draws the Sun's.
    const lit = IceHalos.deckLitUntilDeg(IceHalos.DECK_HEIGHT_M)
    const bySun = sun.altitudeDeg > -lit
    const source = bySun ? sun : moon
    if (source.altitudeDeg <= -lit) return undefined
    const ice = weather.highCloudCover
    if (ice === undefined || ice <= 0) return this.messages.skyOpticsNoIce
    // The same reading the renderer takes (see SceneRenderer.buildIceHalos).
    if (IceHalos.strength(ice, weather.lowerCloudCover ?? weather.cloudCover, source.altitudeDeg, lit) <= 0) {
      return this.messages.skyOpticsHidden
    }
    const named = bySun ? this.messages.skyOpticsSun : this.messages.skyOpticsMoon
    const forms = this.listed(IceHalos.formsAt(source.altitudeDeg, lit).map(form => this.opticsFormName(form)))
    const alignment = weather.iceCrystalAlignment ?? DEFAULT_ICE_CRYSTAL_ALIGNMENT
    return (
      this.messages.skyOpticsPossible.replace("{forms}", forms).replace("{source}", named) +
      this.messages.skyOpticsAlignment.replace("{alignment}", String(Math.round(alignment * 100)))
    )
  }

  /**
   * What falling water could have put opposite the Sun or the Moon — see Rainbows.ts.
   *
   * SILENT UNLESS IT WAS RAINING, which is the opposite rule to the ice line's and the right one for
   * each. Nobody can tell by looking whether there was ice cloud eight kilometres up, so that line
   * has to say so; everybody knows whether it was raining, so a "no rain, no rainbow" on every clear
   * sky would be noise. Once there IS rain the question becomes live, and the negative answers are
   * the interesting ones: a Sun too high for any bow to clear the horizon rules out a midday report
   * outright, and an unbroken deck rules out the rest.
   */
  private rainbowClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const weather = resolveWeatherAt(this.ufoElement.sighting, 0)
    if (weather.precipitationType !== "rain" || weather.precipitationIntensity <= 0) return undefined
    const sun = computeBodyPosition("Sun", date, observer)
    const moon = computeBodyPosition("Moon", date, observer)
    const bySun = sun.altitudeDeg > 0
    const source = bySun ? sun : moon
    // A bow is the source's own light bent back: with both down there was nothing to bend.
    if (source.altitudeDeg <= 0) return this.messages.skyBowNoSource
    // The same reading the renderer takes (see SceneRenderer.buildRainbow).
    const blocking = weather.lowerCloudCover ?? weather.cloudCover
    if (Rainbows.strength(weather.precipitationIntensity, blocking, source.altitudeDeg) <= 0) {
      return this.messages.skyBowHidden
    }
    const forms = Rainbows.formsAt(source.altitudeDeg)
    if (forms.length === 0) {
      return this.messages.skyBowSourceTooHigh
        .replace("{altitude}", String(Math.round(source.altitudeDeg)))
        .replace("{radius}", String(Math.round(Rainbows.primary().radiusDeg)))
    }
    const named = this.listed(forms.map(bow => this.bowFormName(bow)))
    if (bySun) return this.messages.skyBowPossible.replace("{forms}", named)
    const lit = Math.round(computeMoonPhase(date).illuminatedFraction * 100)
    return this.messages.skyBowMoon.replace("{forms}", named).replace("{lit}", String(lit))
  }

  /**
   * The two diffuse glows a dark sky has in it — see SkyGlowVisibility.
   *
   * THE ZODIACAL LIGHT IS WHY THIS IS HERE. It is a leaning cone of light standing where the Sun
   * went down, with no edge, no motion, and no name that a first-time observer has for it; it is
   * gone before midnight; and the manuals have been listing it as a source of reports for as long as
   * there have been manuals. A report of a strange glow in the west an hour after sunset deserves to
   * be told whether that was the sky's own.
   *
   * SILENT BY DAY, and only by day. The rule sits between the ice line's (always speak, because
   * nobody can tell by looking whether there was cirrus at eight kilometres) and the bow's (speak
   * only when it rained, because everybody knows whether it rained). Nobody can tell from a case
   * file whether the galactic plane was standing up that night — so once the Sun is far enough down
   * for the question to be live, it gets answered either way, and the negative answers name what was
   * in the way rather than just saying no.
   */
  private glowClause(date: Date, observer: { lat: number; lng: number; elevationM: number }): string | undefined {
    const sun = computeBodyPosition("Sun", date, observer)
    // Civil twilight not yet over: there is no sky here to have a glow in, and saying so on every
    // daylight sighting in the archive would be noise.
    if (sun.altitudeDeg > GLOW_QUESTION_LIVE_BELOW_DEG) return undefined
    // The glows' maps, fetched only now that there is a sky to ask them of (see GlowMapFile): stated once they have come.
    const glows = this.glows
    if (!glows) {
      this.fetchGlowMaps()
      return undefined
    }
    const seen = glows.assess(date, observer, this.ufoElement.sighting.lightPollution)
    const stated: string[] = []
    if (seen.milkyWay) {
      stated.push(
        this.messages.skyGlowBand
          .replace("{contrast}", this.decimal(seen.milkyWay.contrast, 1))
          .replace("{altitude}", String(Math.round(seen.milkyWay.altitudeDeg)))
          .replace("{bearing}", this.naming.towards(seen.milkyWay.azimuthDeg))
      )
    }
    if (seen.zodiacal) {
      // The cone standing over the sunset, or the band running on round the rest of the ecliptic:
      // the same dust, but only the first is a sight anybody reports, and calling the second one a
      // cone would be describing something that was not there.
      const isCone = seen.zodiacal.sunSeparationDeg <= SkyGlowVisibility.CONE_SEPARATION_DEG
      stated.push(
        (isCone ? this.messages.skyGlowCone : this.messages.skyGlowZodiacalBand)
          .replace("{contrast}", this.decimal(seen.zodiacal.contrast, 1))
          .replace("{altitude}", String(Math.round(seen.zodiacal.altitudeDeg)))
          .replace("{bearing}", this.naming.towards(seen.zodiacal.azimuthDeg))
          .replace("{elongation}", String(Math.round(seen.zodiacal.sunSeparationDeg)))
      )
    }
    if (stated.length > 0) return this.listed(stated)
    const sky = this.decimal(seen.darkestSkyMagPerArcsec2, 1)
    // Which of them was in the way, and the order matters: a sky the Moon is holding up is a sky
    // that would have been dark enough otherwise, and that is the more useful thing to know.
    const moon = computeBodyPosition("Moon", date, observer)
    const skyIsTheProblem = seen.darkestSkyMagPerArcsec2 < GLOW_NEEDS_SKY_MAG_PER_ARCSEC2
    // The towns and the Moon both hold a sky up; the one named is the one that put more light in it,
    // at the zenith where both are known. A Moon just risen under a city's glow is not the reason.
    const lightPollution = this.ufoElement.sighting.lightPollution
    const moonlight = NightSkyBrightness.scatteringAt(90 - moon.altitudeDeg) *
      NightSkyBrightness.moonOutput(NightSkyBrightness.phaseAngleOf(computeMoonPhase(date).illuminatedFraction), moon.altitudeDeg) *
      NightSkyBrightness.scatteredFraction(90)
    const townsOutshineMoon = NightSkyBrightness.artificialZenithNanolamberts(lightPollution) > moonlight
    if (skyIsTheProblem && moon.altitudeDeg > 0 && !townsOutshineMoon) {
      const lit = Math.round(computeMoonPhase(date).illuminatedFraction * 100)
      return this.messages.skyGlowMoon.replace("{lit}", String(lit)).replace("{sky}", sky)
    }
    // The same question asked of the twilight: the towns are named when they put more light in the
    // sky than what is left of the Sun's (see Sighting.lightPollution).
    const townsOutshineTwilight =
      NightSkyBrightness.artificialZenithNanolamberts(lightPollution) > NightSkyBrightness.twilightExcessNanolamberts(sun.altitudeDeg)
    if (skyIsTheProblem && townsOutshineMoon && townsOutshineTwilight) {
      return this.messages.skyGlowTowns.replace("{sky}", sky)
    }
    if (skyIsTheProblem) return this.messages.skyGlowTwilight.replace("{sky}", sky)
    return this.messages.skyGlowNothingUp.replace("{sky}", sky)
  }

  /**
   * What the Moon and the towns took off the faintest star an eye could see then and there — see
   * NightSkyBrightness.starLossMagnitudes. The same figure the scene draws its stars by.
   */
  private skyLossAt(date: Date, observer: { lat: number; lng: number; elevationM: number }): number {
    const sun = computeBodyPosition("Sun", date, observer)
    const moon = computeBodyPosition("Moon", date, observer)
    return NightSkyBrightness.starLossMagnitudes(sun.altitudeDeg, {
      phaseAngleDeg: NightSkyBrightness.phaseAngleOf(computeMoonPhase(date).illuminatedFraction),
      altitudeDeg: moon.altitudeDeg
    }, this.ufoElement.sighting.lightPollution)
  }

  /** One sweep of the sky, kept between restatements: it holds nothing about a date or a place, and
   * building a new one on every keystroke would throw away the anchor it works out on first use. Over the Galaxy's map once it has come,
   * and the dust's (see fetchGlowMaps); absent until then. */
  private glows?: SkyGlowVisibility
  private glowMapsRequested = false

  /** Fetches the glows' maps, once, and states the sky line again with them; walks the models if they cannot be had, as it always did. */
  private fetchGlowMaps(): void {
    if (this.glowMapsRequested) return
    this.glowMapsRequested = true
    void GlowMapFile.load().then(models => {
      this.glows = new SkyGlowVisibility(models?.galaxy, models?.dust)
      this.refreshSkyCandidates()
    })
  }

  /**
   * Names one bow, with the radius it stands at and how high its top reached.
   *
   * The height is the number worth having, and it is the one a observer's account can be checked
   * against: a bow's top is its radius minus the source's altitude, so an account of a HIGH bow is
   * an account of a low Sun, whatever hour the file claims.
   */
  private bowFormName(bow: BowForm): string {
    const template = bow.id === "primary" ? this.messages.skyBowPrimary : this.messages.skyBowSecondary
    return template
      .replace("{radius}", String(Math.round(bow.radiusDeg)))
      .replace("{top}", String(Math.round(bow.topAltitudeDeg)))
  }

  /**
   * Names one form of the display, with the angle it stands at where it has one.
   *
   * The angles are IceHalos's, derived from the refractive index of ice, and they are NOT the
   * numbers the scene draws from: the scene traces light through crystals and finds out for itself
   * (HaloSky). Two derivations of the same physics that have to agree is a check; one number shared
   * between the sentence and the picture would only be a habit.
   */
  private opticsFormName(form: HaloForm): string {
    const round = (value: number | undefined): string => String(Math.round(value ?? 0))
    switch (form.id) {
      case "halo22":
        return this.messages.skyOpticsHalo22.replace("{angle}", round(form.angleDeg))
      case "halo46":
        return this.messages.skyOpticsHalo46.replace("{angle}", round(form.angleDeg))
      case "parhelia":
        return this.messages.skyOpticsParhelia.replace("{angle}", round(form.angleDeg))
      case "tangentArc":
        return this.messages.skyOpticsTangentArc
      case "parhelicCircle":
        return this.messages.skyOpticsParhelicCircle
      case "circumzenithal":
        return this.messages.skyOpticsCircumzenithal.replace("{angle}", round(form.angleDeg))
      case "circumhorizontal":
        return this.messages.skyOpticsCircumhorizontal
      case "pillar":
        return this.messages.skyOpticsPillar
    }
  }

  /** A list said the way a sentence says it rather than the way an array prints it — the reader's
   * own language decides whether that is "a, b and c" or "a, b et c". */
  private listed(items: string[]): string {
    const formatter = new Intl.ListFormat(this.showerLanguage(), { style: "long", type: "conjunction" })
    return formatter.format(items)
  }

  private cometText(comet: CometAppearance): string {
    const name = this.naming.comet(comet.apparition)
    const magnitude = comet.magnitude.toLocaleString(undefined, { maximumFractionDigits: 1 })
    if (comet.position.altitudeDeg <= 0) {
      return this.messages.skyCometBelowHorizon.replace("{name}", name).replace("{magnitude}", magnitude)
    }
    const template =
      comet.elongationDeg < Comets.TWILIGHT_ELONGATION_DEG
        ? this.messages.skyCometInDaylight
        : comet.tailLengthDeg === undefined
          ? this.messages.skyCometNoTail
          : this.messages.skyComet
    return template
      .replace("{name}", name)
      .replace("{magnitude}", magnitude)
      .replace("{altitude}", String(Math.round(comet.position.altitudeDeg)))
      .replace("{bearing}", this.naming.towards(comet.position.azimuthDeg))
      .replace("{tail}", String(Math.round(comet.tailLengthDeg ?? 0)))
      .replace("{elongation}", String(Math.round(comet.elongationDeg)))
  }

  /**
   * Turns the observer to face the comet.
   *
   * No seeking, unlike the meteor button, and no pausing either: a comet was there for the whole
   * recording and for weeks either side, so there is no instant to be caught at. The same aim the
   * decor's own button performs, through the same keyframed gaze fields.
   */
  private lookAtComet(): void {
    const sighting = this.ufoElement.sighting
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    if (!place || place.lat === undefined || place.lng === undefined || time?.year === undefined) return
    const date = sightingTimeToDate(time, place.lng, sighting.event.utcOffsetHours)
    if (!date) return
    const comet = Comets.brightestAt(date, { lat: place.lat, lng: place.lng, elevationM: this.groundElevationM ?? 0 })
    if (!comet || this.sceneElement.groundHides(comet.position.altitudeDeg, comet.position.azimuthDeg)) return
    this.headingInput.value = String(this.rounded(comet.position.azimuthDeg))
    this.pitchInput.value = String(this.rounded(comet.position.altitudeDeg))
    this.updateObserver()
  }

  /** Turns the observer to face the nova, the comet's way: no seek, no pause, it shone all night. */
  private lookAtNova(): void {
    const sighting = this.ufoElement.sighting
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    if (!place || place.lat === undefined || place.lng === undefined || time?.year === undefined) return
    const date = sightingTimeToDate(time, place.lng, sighting.event.utcOffsetHours)
    if (!date) return
    const nova = Novae.brightestAt(date, { lat: place.lat, lng: place.lng, elevationM: this.groundElevationM ?? 0 })
    if (!nova || this.sceneElement.groundHides(nova.position.altitudeDeg, nova.position.azimuthDeg)) return
    this.headingInput.value = String(this.rounded(nova.position.azimuthDeg))
    this.pitchInput.value = String(this.rounded(nova.position.altitudeDeg))
    this.updateObserver()
  }

  /** Names the compass point the heading field holds, beside its degree sign, in the reader's own
   * letters (SSO in French). Only the sign when the heading is unknown: no point is better than a
   * made-up north. */
  private refreshHeadingPoint(): void {
    const headingDeg = this.numberOrUndefined(this.headingInput.value)
    this.headingUnit.textContent = headingDeg === undefined ? "°" : `° (${this.naming.point(headingDeg)})`
  }

  /** One decimal, so a placement or a gaze read back from an interpolated trajectory — or written
   * by a drag — doesn't fill the field with sixteen digits of floating point. A tenth of a degree
   * is roughly one pixel across this canvas, so nothing visible is lost. */
  private rounded(value: number): number {
    return Math.round(value * 10) / 10
  }

  /** The narrowest a picture's field is taken as, degrees: a long lens on a targeting pod is a fraction of a degree. */
  private static readonly MIN_REFERENCE_FOV_DEG = 0.01

  /**
   * How many decimals a picture's pose is worth for its field: a hundredth of the field at least, a tenth of a degree for a wide picture,
   * thousandths for a pod's half-degree field, whose tenth of a degree is a fifth of the picture.
   */
  private poseDecimals(fovDeg: number): number {
    return Math.max(1, Math.ceil(-Math.log10(Math.max(fovDeg, SightingEditorElement.MIN_REFERENCE_FOV_DEG) / 100)))
  }

  /** A picture's angle (its heading, pitch, roll or field) rounded as finely as its field asks (see poseDecimals). */
  private poseRounded(value: number, fovDeg: number): number {
    const scale = 10 ** this.poseDecimals(fovDeg)
    return Math.round(value * scale) / scale
  }

  /** The selected picture's field as shown, degrees. */
  private pictureFovDeg(): number {
    return this.currentReference()?.registration.fovDeg ?? DEFAULT_REFERENCE_FOV_DEG
  }

  /** An angle on a picture as words, "0,012", as finely as its field asks. */
  private poseText(value: number, fovDeg: number): string {
    const digits = this.poseDecimals(fovDeg)
    return value.toLocaleString(this.language, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  }

  private lookAtDecor(): void {
    const decor = this.ufoElement.sighting.decor.find(object => object.id === this.currentDecorId)
    if (!decor) return
    // Where the scene draws it, from the eye it draws: on the relief, from as high as the observer stands, at the middle of its height.
    const drawn = this.sceneElement.directionToDecor(decor.id)
    if (drawn) {
      this.headingInput.value = String(Math.round(drawn.azimuthDeg * 10) / 10)
      this.pitchInput.value = String(Math.round(drawn.altitudeDeg * 10) / 10)
      this.updateObserver()
      return
    }
    // Not drawn (yet): from the recording alone, on flat ground, from the observer's own height above it.
    const { eastM, northM, altitudeM } = resolveDecorPlacementAt(decor, this.ufoElement.currentTime)
    const horizontalM = Math.hypot(eastM, northM)
    // Nothing to aim at: the object is exactly where the observer stands.
    if (horizontalM === 0 && altitudeM === 0) return
    const headingDeg = (Math.atan2(eastM, northM) * 180) / Math.PI
    const pitchDeg = (Math.atan2(altitudeM - EYE_HEIGHT_M - (resolveObserverPoseAt(this.ufoElement.sighting, this.ufoElement.currentTime)?.elevationM ?? 0), horizontalM) * 180) / Math.PI
    this.headingInput.value = String(Math.round(headingDeg * 10) / 10)
    this.pitchInput.value = String(Math.round(pitchDeg * 10) / 10)
    this.updateObserver()
  }

  /** How often the recorder takes a keyframe when the recording says not (see Sighting.sampleMs), ms. */
  private static readonly DEFAULT_SAMPLE_MS = 100

  private get samplingRate(): number {
    return this.ufoElement.sighting.sampleMs ?? SightingEditorElement.DEFAULT_SAMPLE_MS
  }

  private buildPrototype(bounds = this.defaultBounds()) {
    return createShape(bounds, this.currentAppearance)
  }

  private defaultBounds(): ShapeBounds {
    const canvas = this.ufoElement.canvasElement
    return {
      x: canvas.width / 2 - DEFAULT_SHAPE_SIZE.width / 2,
      y: canvas.height / 2 - DEFAULT_SHAPE_SIZE.height / 2,
      width: DEFAULT_SHAPE_SIZE.width,
      height: DEFAULT_SHAPE_SIZE.height
    }
  }

  private toggleRecording(): void {
    this.endDrag()
    if (this.isRecording) {
      this.recorder?.stop()
      this.isRecording = false
      this.setRecordButtonLabel(false)
      this.setCanvasCursor(undefined)
      this.sourceSelect.disabled = false
      this.addShapeButton.disabled = false
      this.ufoElement.refresh()
      this.refreshSourceList()
    } else {
      this.recorder = new Recorder(this.ufoElement.sighting.timeline, new RafSamplingClock(this.samplingRate))
      this.recorder.start(this.currentSourceId, this.buildPrototype())
      this.isRecording = true
      this.setRecordButtonLabel(true)
      this.setCanvasCursor("record")
      // Prevents switching/adding a shape mid-drag from leaving the toolbar pointing at a
      // different shape than the one actually being recorded into.
      this.sourceSelect.disabled = true
      this.addShapeButton.disabled = true
      this.deleteShapeButton.disabled = true
    }
  }

  /** Mirrors the nested ufo's own Play/Pause glyph convention (plain Unicode, no icon-asset
   * system) — a red record dot while idle, a stop square while recording. */
  private setRecordButtonLabel(recording: boolean): void {
    const label = recording ? this.messages.stop : this.messages.record
    this.recordButton.title = label
    this.recordButton.setAttribute("aria-label", label)
    // Said as well as drawn, as every action of the form is: the pictogram and the word each in a place of its own, so that writing
    // one again leaves the other as it is (see Icons.show, which leaves a pictogram already shown).
    if (!this.recordButton.querySelector(".record-label")) {
      this.recordButton.replaceChildren(Object.assign(document.createElement("span"), { className: "record-icon" }),
        Object.assign(document.createElement("span"), { className: "record-label" }))
    }
    Icons.show(this.recordButton.querySelector<HTMLElement>(".record-icon")!, recording ? "⏹" : "⏺")
    this.recordButton.querySelector(".record-label")!.textContent = label
  }

  /** Auto-detects the visitor's preferred UI language from `navigator.languages`, falling back
   * to English (already baked into the template) when none of their preferences are
   * supported — see selectLocale. There is deliberately no language-picker UI, matching
   * `<rr0-ufo>`'s own approach.
   *
   * ONE decision for the interface, the tag names, the language the recording's texts are read in
   * (said) and the one they are written back in (writingLanguage). Those were three: the messages
   * decided here at construction, `said` cached on first read (in the constructor too), and the
   * writing language re-read from the page on every keystroke. An editor created by
   * `document.createElement` and then put in a `lang="en"` page therefore read and showed the
   * French account, and wrote what the author typed over it under "en". Read again on connection
   * (see connectedCallback), nowhere else. */
  private async loadLocaleMessages(): Promise<void> {
    const token = ++this.localeToken
    const preferences = HostLocale.preferencesFor(this)
    this.preferences = preferences
    const language = selectLocale(preferences, UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    // What the parts made from catalogs load their words in (see nameSkyPart, applyPerceptionLabels): known from here on, so that none of
    // them is fetched in a language the editor then drops.
    const firstDecision = this.decidedLanguage === undefined
    this.decidedLanguage = language
    if (firstDecision) {
      for (const part of this.skyParts.values()) this.nameSkyPart(part.label, part.titles)
      this.applyPerceptionLabels()
    }
    // The provider's own settings too, alongside: applyMessages renders them.
    const localizing = this.narrativeProvider.localize?.(language)
    const [messages, tagNames, sceneNames, decorParameterTexts] = await Promise.all([SIGHTING_EDITOR_MESSAGES.load(language),
      language === "en" ? {} : loadTagNames(language), loadSceneNames(language), DECOR_PARAMETER_TEXTS.load(language)])
    await localizing
    // Superseded by a later decision (the editor was connected while this one was loading).
    if (token !== this.localeToken) return
    const changed = language !== this.language
    this.language = language
    this.decorParameterTexts = decorParameterTexts
    this.naming = new SceneNaming(sceneNames)
    this.said = new SaidTexts(preferences)
    // Before the messages, because applyMessages rebuilds the summary with it — see TagNames.
    this.tagNames = new SightingTags(tagNames)
    if (messages !== this.messages) {
      this.applyMessages(messages)
    } else {
      // Same interface language, but perhaps a longer list behind it ("en", then "es"): the
      // summary reads the recording's texts through the new one.
      this.paramSummaryBuilder = new SightingSummary(messages, this.naming, this.said, this.tagNames, { messages, locale: this.language }, this.decorParameterTexts)
      this.refreshParamSummary()
    }
    // Every field and list showing the recording's own texts showed them through the previous
    // decision, and would write them back under the new one: show them again. (A recording loaded
    // before this resolved is showing its tags in English, at the very least.)
    if (changed) this.showSaidTexts()
    else this.showTags()
  }

  /** The reader's languages as loadLocaleMessages last read them — what connectedCallback compares
   * against to tell whether being put somewhere changed the answer. */
  private preferences: readonly string[] = []
  /** The interface language once the editor has chosen it (see loadLocaleMessages); undefined before. */
  private decidedLanguage?: UfoLanguage

  /** The language the interface is in, as loadLocaleMessages last decided it. */
  private language: UfoLanguage = "en"

  /** Drops a language decision that resolved after a later one was taken. */
  private localeToken = 0

  /** Refills whatever shows a SaidText — the same refreshes a newly loaded recording gets (see
   * sightingData), which are the ones that read through `said`. */
  private showSaidTexts(): void {
    this.refreshSourceList()
    this.refreshDecorList()
    this.refreshReferenceList()
    this.refreshMilestoneList()
    this.onSelectionOrTimeChanged()
    this.syncObserverMetadataFields()
  }

  /** The recording's tags in the author's own words, in the field they edit them in — stored in
   * English, shown translated where a translation exists (see TagNames). */
  private showTags(): void {
    this.tagsInput.value = this.ufoElement.sighting.event.tags?.map(tag => this.tagNames.name(tag)).join(", ") ?? ""
  }

  private applyMessages(messages: SightingEditorMessages): void {
    this.worded = true
    queueMicrotask(() => this.refreshUncertainParts())
    // The constructor's very first shape gets its auto-generated title (see shapeLabel/
    // shapeTitleInput's own doc comments) synchronously, before this async locale load can ever
    // resolve — English's baked-in default, same as every other label here, EXCEPT this one gets
    // written straight into persisted shape data rather than just a DOM label's own .textContent,
    // so it can't be corrected the same simple way everything else below is. Detected by
    // comparing against what the OLD (pre-switch) messages.shape would have produced — not by
    // reusing shapeLabel() itself, which would just read the already-stale stored title right
    // back rather than recomputing a fresh default — and only ever touches DEFAULT_SOURCE_ID's
    // own title, exactly right after construction: any shape added later goes through addShape(),
    // which only ever runs from a real user click, long after this locale load has settled.
    if (this.currentSourceId === DEFAULT_SOURCE_ID && this.shapeTitleInput.value === `${this.messages.shape} 1`) {
      this.messages = messages
      this.shapeTitleInput.value = `${this.messages.shape} 1`
      this.updateShapeTitle()
    } else {
      this.messages = messages
    }
    this.sayLoadError()
    this.shapeAddMenu.setKinds(this.shapeAddKinds())
    this.contextAddVertexButton.textContent = messages.addVertex
    this.contextDeleteVertexButton.textContent = messages.deleteVertex
    this.labelColor.textContent = messages.color
    this.labelTransparency.textContent = messages.transparency
    this.labelHalo.textContent = messages.halo
    this.labelBlur.textContent = messages.blur
    this.labelBrightness.textContent = messages.brightness
    this.sourceSelect.setAttribute("aria-label", messages.shape)
    this.shadow.getElementById("shape-empty")!.textContent = messages.emptyShapes
    this.labelShapeTitle.textContent = messages.shapeTitle
    this.shadow.getElementById("label-stars-between")!.textContent = messages.starsBetween.field
    for (const option of this.starsBetweenSelect.options) {
      option.textContent = option.value === "" ? messages.starsBetween.said.unsaid : messages.starsBetween.said[option.value as "none" | "seen"]
    }
    this.labelUtcOffset.textContent = messages.utcOffset
    this.utcOffsetInput.placeholder = messages.utcOffsetPlaceholder
    const say = (id: string, attribute: "title" | "placeholder", text: string): void => {
      this.shadow.getElementById(id)!.setAttribute(attribute, text)
      if (attribute === "title") this.fieldHints.set(id, text)
    }
    say("observerAge", "placeholder", messages.observerAgeUnit)
    say("observerOccupation", "placeholder", messages.observerOccupationExample)
    say("roll", "title", messages.rollHint)
    say("utcOffsetHours", "title", messages.utcOffsetHint)
    say("highCloudCover", "title", messages.highCloudCoverHint)
    say("cloudBase", "title", messages.cloudBaseHint)
    say("windDirection", "title", messages.windDirectionHint)
    say("soundPitch", "title", messages.soundPitchHint)
    say("brightness", "title", messages.brightnessHint)
    say("starsBetween", "title", messages.starsBetween.fieldHint)
    say("blur", "title", messages.blurHint)
    say("apparentWidth", "title", messages.apparentWidthHint)
    say("realWidth", "title", messages.realWidthHint)
    say("objectDistance", "title", messages.objectDistanceHint)
    say("sizeLock", "title", messages.sizeLockHint)
    this.labelApparentWidth.textContent = messages.apparentWidth
    this.labelRealWidth.textContent = messages.realWidth
    this.labelObjectDistance.textContent = messages.distance
    this.shadow.getElementById("label-shape-rotation")!.textContent = messages.shapeRotation
    this.shapeRotationInput.title = messages.shapeRotationTitle
    this.labelSizeLock.textContent = messages.sizeLock
    for (const [id, text] of [
      ["option-lock-none", messages.lockNone],
      ["option-lock-apparent", messages.lockApparent],
      ["option-lock-real", messages.lockReal],
      ["option-lock-distance", messages.lockDistance]
    ] as const) {
      this.shadow.getElementById(id)!.textContent = text
    }
    this.clearDistanceHypothesisButton.textContent = messages.clearDistanceHypothesis
    this.clearDistanceHypothesisButton.title = messages.clearDistanceHypothesisTitle
    // The read-back is a formatted sentence, not a static label — re-rendered rather than
    // assigned, so switching language refreshes the numbers already shown.
    this.refreshApparentSize()
    this.labelSamplingRate.textContent = messages.samplingRate
    this.samplingRateInput.placeholder = String(SightingEditorElement.DEFAULT_SAMPLE_MS)
    this.samplingRateInput.title = messages.samplingRateHint.replace("{n}", String(SightingEditorElement.DEFAULT_SAMPLE_MS))
    this.labelDuration.textContent = messages.duration
    this.refreshReconstructions()
    this.shadow.getElementById("account-compare-row")!.title = messages.accountCompareHint
    const grip = this.shadow.getElementById("scene-resize")
    if (grip) {
      grip.title = messages.resizeScene
      grip.setAttribute("aria-label", messages.resizeScene)
    }
    this.durationElement.placeholder = messages.durationPlaceholder
    // Fitted again now that the number fields have their placeholders, in this language: none is cut short (see NumberFields.fit),
    // nor any other field where its section has room for it (see PlaceholderFields).
    NumberFields.fit(this.shadow)
    PlaceholderFields.fit(this.shadow)
    this.durationElement.messages = messages
    this.addShapeButton.title = messages.addShape
    this.addShapeButton.setAttribute("aria-label", messages.addShape)
    this.deleteShapeButton.title = messages.deleteShape
    this.deleteShapeButton.setAttribute("aria-label", messages.deleteShape)
    this.contextGroupButton.textContent = messages.group
    this.contextUngroupButton.textContent = messages.ungroup
    this.contextDuplicateButton.textContent = messages.duplicate
    this.contextBringToFrontButton.textContent = messages.bringToFront
    this.contextSendToBackButton.textContent = messages.sendToBack
    this.contextDeleteButton.textContent = messages.contextMenuDelete
    this.exportButton.textContent = messages.export
    this.shadow.getElementById("label-export-playback")!.textContent = messages.exportPlayback
    this.shadow.getElementById("export-playback-hint")!.textContent = messages.exportPlaybackHint
    this.exportKmlButton.textContent = messages.exportKml
    this.exportKmlButton.title = messages.exportKmlHint
    this.exportGeoJsonButton.textContent = messages.exportGeoJson
    this.exportGeoJsonButton.title = messages.exportGeoJsonHint
    this.snapshotsPanel.localize(messages)
    this.sectionFilePanel.localize(messages)
    this.eventsPanel.localize(messages.events)
    this.phenomenonEventsPanel.localize(messages.events)
    this.bodiesEventsPanel.localize(messages.events)
    const basisWords = { title: messages.events.basisTitle, basis: messages.events.basis, basisField: messages.events.basisField,
      howField: messages.events.howField, rationaleField: messages.events.rationaleField }
    this.aroundPanel.localize(messages.around, basisWords)
    this.cropsPanel.localize(messages.crops, basisWords)
    this.mapsPanel.localize(messages.maps, messages)
    this.shadow.getElementById("observer-identity-hint")!.textContent = messages.identityHint
    this.shadow.getElementById("identity-ask-initials")!.textContent = messages.identityInitials
    this.shadow.getElementById("identity-ask-keep")!.textContent = messages.identityKeep
    this.shadow.getElementById("identity-ask-back")!.textContent = messages.identityBack
    this.labelImportFile.textContent = messages.importFile
    this.shadow.getElementById("label-whole-keyframes")!.textContent = messages.wholeKeyframes
    this.wholeKeyframesInput.closest("label")!.title = messages.wholeKeyframesHint
    this.importInput.placeholder = messages.importUrlPlaceholder
    for (const input of this.shadow.querySelectorAll<InputFileElement>(INPUT_FILE_ELEMENT_NAME)) input.messages = messages
    this.labelObserverAge.textContent = messages.observerAge
    this.labelObserverBirth.textContent = messages.observerBirth
    this.applyPerceptionLabels()
    this.labelObserverOccupation.textContent = messages.observerOccupation
    this.labelAccountSource.textContent = messages.accountSource
    HintElement.say(this.labelAccountUrl, messages.accountUrl, messages.accountUrlHint)
    this.labelAccountFollowedUp.textContent = messages.accountFollowedUp
    this.evaluationFields.messages = messages.accountEvaluation
    for (const [id, text] of [
      ["option-source-unknown", messages.accountSourceUnknown],
      ["option-source-on-site", messages.accountSourceOnSite],
      ["option-source-interview", messages.accountSourceInterview],
      ["option-source-telephone", messages.accountSourceTelephone],
      ["option-source-questionnaire", messages.accountSourceQuestionnaire],
      ["option-source-letter", messages.accountSourceLetter],
      ["option-source-social-media", messages.accountSourceSocialMedia],
      ["option-source-press", messages.accountSourcePress],
      ["option-source-report", messages.accountSourceReport],
      ["option-followed-unknown", messages.accountUnknown],
      ["option-followed-yes", messages.accountYes],
      ["option-followed-no", messages.accountNo]
    ] as const) {
      const option = this.shadow.getElementById(id)
      if (option) option.textContent = text
    }
    this.labelNarrativeSource.textContent = messages.narrativeSource
    this.renderNarrativeSettings()
    this.narrativeStopButton.textContent = messages.narrativeStop
    this.narrativeDraftButton.textContent = messages.narrativeDraft
    this.descriptionInput.placeholder = messages.narrativePlaceholder
    this.narrativeNoteInput.placeholder = messages.narrativeNotePlaceholder
    // The tooltip is built from these too, so it has to be said again in the new language.
    this.syncNarrativeEnabled()
    // Rebuilt rather than relabelled: the connector and every label live inside DOM this builds.
    this.refreshSourceRows()
    this.refreshTimeZoneOptions()
    this.labelPlaceName.textContent = messages.placeNameField
    this.placeNameInput.placeholder = messages.placeNamePlaceholder
    HintElement.say(this.labelPlaceSaid, messages.placeSaidField, messages.placeSaidHint)
    this.placeSaidInput.placeholder = messages.placeSaidPlaceholder
    this.searchPlaceButton.textContent = messages.searchPlace
    this.labelPlaceMatch.textContent = messages.placeMatch
    this.labelPosition.textContent = messages.positionLabel
    this.observerPosition.messages = messages
    this.labelHeading.textContent = messages.heading
    this.headingInput.placeholder = messages.headingPlaceholder
    this.labelPitch.textContent = messages.pitch
    this.labelRoll.textContent = messages.roll
    this.labelSway.textContent = messages.sway
    this.swayInput.title = messages.swayTitle
    this.label("label-iso", messages.iso)
    this.label("label-film-stock", messages.filmStock)
    this.filmStockKey = undefined
    this.isoInput.title = messages.isoTitle
    this.label("label-metering", messages.metering)
    this.meteringSelect.title = messages.meteringTitle
    this.label("metering-device", messages.meteringDevice)
    this.label("metering-average", messages.meteringAverage)
    this.label("metering-highlights", messages.meteringHighlights)
    this.label("label-thermal-gain", messages.thermalGain)
    this.thermalGainSelect.title = messages.thermalGainTitle
    this.label("thermal-gain-device", messages.thermalGainDevice)
    this.label("thermal-gain-auto", messages.thermalGainAuto)
    this.label("thermal-gain-equalized", messages.thermalGainEqualized)
    this.label("thermal-gain-manual", messages.thermalGainManual)
    this.label("label-thermal-level", messages.thermalLevel)
    this.thermalLevelInput.title = messages.thermalLevelTitle
    this.label("label-thermal-span", messages.thermalSpan)
    this.thermalSpanInput.title = messages.thermalSpanTitle
    this.label("label-thermal-polarity", messages.thermalPolarity)
    this.thermalPolaritySelect.title = messages.thermalPolarityTitle
    this.label("thermal-polarity-device", messages.thermalPolarityDevice)
    this.label("thermal-polarity-white", messages.thermalPolarityWhite)
    this.label("thermal-polarity-black", messages.thermalPolarityBlack)
    this.label("label-lens-glass", messages.lensGlass)
    this.label("label-reference-ghosts", messages.referenceGhosts)
    this.findGhostsButton.textContent = messages.referenceFindGhosts
    this.label("label-reference-analysis", messages.referenceAnalysis)
    this.syncGhostsShown()
    this.label("lens-glass-none", messages.lensGlassNone)
    this.label("lens-glass-filter", messages.lensGlassFilter)
    this.label("lens-glass-window", messages.lensGlassWindow)
    this.label("lens-glass-windscreen", messages.lensGlassWindscreen)
    this.label("label-lens-drops", messages.lensDrops)
    this.lensDropsInput.title = messages.lensDropsTitle
    this.label("label-lens-condensation", messages.lensCondensation)
    this.lensCondensationInput.title = messages.lensCondensationTitle
    this.label("label-lens-dirt", messages.lensDirt)
    this.lensDirtInput.title = messages.lensDirtTitle
    this.label("label-lens-sheltered", messages.lensSheltered)
    // "Sky from the sources": the word "sources" opens the gear's menu, where they are chosen.
    const [skyBefore, skyAfter = ""] = messages.skySources.split("{sources}")
    const skySourcesLink = Object.assign(document.createElement("button"), { type: "button", className: "source-file-link", textContent: messages.skySourcesWord })
    // Inside the box's label, yet a click on it never ticks or unticks the box: it only opens the menu, beside the gear.
    // The menu stands by it, since there is no gear any more.
    skySourcesLink.style.setProperty("anchor-name", "--weather-settings")
    skySourcesLink.addEventListener("click", event => {
      event.preventDefault()
      const settings = this.shadow.getElementById("weather-settings")!
      settings.togglePopover()
    })
    this.shadow.getElementById("label-sky-sources")!.replaceChildren(skyBefore, skySourcesLink, skyAfter)
    this.syncSkySourcesInput()
    this.lensShelteredInput.title = messages.lensShelteredTitle
    this.labelLightPollution.textContent = messages.lightPollution
    this.lightPollutionInput.title = messages.lightPollutionTitle
    this.syncLightPollutionStatus()
    this.labelElevation.textContent = messages.elevation
    this.labelObservationTime.textContent = messages.observationTime
    this.labelObservationEndTime.textContent = messages.observationEndTime
    this.obsTimeInput.placeholder = messages.edtfPlaceholder
    this.startDate.hint = messages.observationTimeHint
    this.obsEndTimeInput.placeholder = messages.edtfPlaceholder
    this.endDate.hint = messages.observationEndTimeHint
    this.shapeAddMenu.panel.setAttribute("aria-label", messages.presetsGroupLabel)
    this.labelDecorGroup.textContent = messages.decor
    this.decorList.setKinds([
      { value: "building", label: messages.decorBuilding }, { value: "tree", label: messages.decorTree }, { value: "shrub", label: messages.decorShrub },
      { value: "bridge", label: messages.decorBridge }, { value: "wire", label: messages.decorWire }, { value: "crop", label: messages.decorCrop },
      { value: "terrace", label: messages.decorTerrace }, { value: "mound", label: messages.decorMound }, { value: "wall", label: messages.decorWall },
      { value: "streetlight", label: messages.decorStreetlight }, { value: "trafficlight", label: messages.decorTrafficLight }, { value: "peak", label: messages.decorPeak },
      { value: "road", label: messages.decorRoad }, { value: "crossing", label: messages.decorCrossing }, { value: "roadsign", label: messages.decorRoadSign }, { value: "lamp", label: messages.decorLamp }, { value: "vehicle", label: messages.decorVehicle },
      { value: "aircraft", label: messages.decorAircraft }, { value: "ship", label: messages.decorShip }, { value: "animal", label: messages.decorAnimal }, { value: "entity", label: messages.decorEntity },
      // Added from its own button (the Observer group's): not offered here, but still named, for the label of one that is there.
      { value: "observer", label: messages.decorObserver, hidden: true }
    ])
    this.renameGeneratedDecor()
    this.decorList.setLabels({ list: messages.decor, remove: messages.deleteDecor, add: messages.addDecor, empty: messages.emptyDecor, actions: { "look-at-decor": messages.lookAtDecor } })
    this.labelSkyButtons()
    this.undoButton.title = messages.undo
    this.undoButton.setAttribute("aria-label", messages.undo)
    this.redoButton.title = messages.redo
    this.redoButton.setAttribute("aria-label", messages.redo)
    this.contextViewAccountButton.textContent = messages.viewAccount
    // The arrow is appended here, not part of the translated string — see SightingEditorMessages.
    // masks's own doc comment.
    this.labelContextMasks.textContent = messages.masks
    this.observerList.setLabels({ list: messages.observerGroup, remove: messages.deleteObserver, add: messages.addObserver,
      actions: { "look-at-observer": messages.lookAtDecor } })
    this.refreshObserverList()
    this.decorHistory.translate(messages.decorHistory)
    this.surroundings.setMessages(messages)
    this.labelScenerySource.textContent = messages.surveySource
    this.labelSceneryRadius.textContent = messages.surveyRadius
    this.sceneryRadius.title = messages.surveyRadiusTitle
    this.scenerySource.title = messages.surveySourceTitle
    const noScenery = this.shadow.getElementById("option-scenery-none")
    if (noScenery) noScenery.textContent = messages.surveySourceNone
    this.sceneryStatus.setAttribute("aria-label", messages.surveyLabel)
    this.shadow.getElementById("keep-offer-title")!.textContent = messages.keepOfferTitle
    this.shadow.getElementById("keep-offer-hint")!.textContent = messages.keepOfferHint
    this.shadow.getElementById("keep-offer-keep")!.textContent = messages.keepOfferKeep
    this.shadow.getElementById("keep-offer-live")!.textContent = messages.keepOfferLive
    this.refreshSceneryWarning()
    this.labelMilestones.textContent = messages.milestones
    this.labelMilestoneLabel.textContent = messages.milestoneLabel
    this.labelMilestoneNote.textContent = messages.milestoneNote
    this.shadow.getElementById("milestone-empty")!.textContent = messages.emptyMilestones
    for (const [button, text] of [[this.addMilestoneButton, messages.addMilestone], [this.goToMilestoneButton, messages.goToMilestone], [this.deleteMilestoneButton, messages.deleteMilestone]] as const) {
      button.title = text
      button.setAttribute("aria-label", text)
    }
    this.decorParameterForm.setLanguage(this.language)
    this.decorBaseForm.setLanguage(this.language)
    this.decorStateForm.setLanguage(this.language)
    // Drawn again in the new words of the decor's parameters: what was shown was resolved in the previous ones.
    this.decorBaseShownFor = undefined
    this.decorBaseShown = false
    this.decorParametersShownFor = undefined
    if (this.isConnected) this.syncDecorVisibility()
    this.refreshDecorList() // decor option labels embed decorKindSelect's own text, just updated above
    this.labelObserverId.textContent = messages.observerId
    this.labelObserverTitle.textContent = messages.observerTitle
    this.labelObserverLastName.textContent = messages.observerLastName
    this.labelObserverFirstNames.textContent = messages.observerFirstNames
    this.observerFirstNamesInput.placeholder = messages.tagsPlaceholder
    this.labelSightingId.textContent = messages.sightingId
    this.labelDescription.textContent = messages.description
    this.labelNarrativeNote.textContent = messages.narrativeNote
    this.labelNarrativeAttachments.textContent = messages.narrativeAttachments
    this.renderNarrativeAttachments()
    this.labelTags.textContent = messages.tags
    this.tagsInput.placeholder = messages.tagsPlaceholder
    this.labelShapeGroup.textContent = messages.shapeGroup
    for (const part of this.skyParts.values()) this.nameSkyPart(part.label, part.titles)
    for (const group of ["decor", "weather"]) {
      const button = this.shadow.getElementById(`${group}-settings-button`)
      button?.setAttribute("title", messages.dataSources)
      button?.setAttribute("aria-label", messages.dataSources)
      const title = this.shadow.getElementById(`label-${group}-settings`)
      if (title) title.textContent = messages.dataSources
    }
    this.bodyEditor?.setLanguage(this.language)
    for (const part of this.skyParts.values()) void part.editor?.setLanguage(this.language)
    void this.modulesPanel?.setLanguage(this.language)
    this.labelTemporalGroup.textContent = messages.temporalGroup
    this.labelFileGroup.textContent = messages.fileGroup
    this.labelObservationGroup.textContent = messages.observationGroup
    this.labelObserverGroup.textContent = messages.observerTab
    // The group's own handle now carries the caption that used to stand inside it, so the one
    // message serves both and "Circumstances" — which never named what the group actually holds —
    // is gone.
    this.labelWeatherGroup.textContent = messages.sky
    this.fitGroupTabs()
    this.startDate.messages = messages
    this.endDate.messages = messages
    this.birthDate.messages = messages
    // The chips hold translated labels, so they are rebuilt with the new ones — and the signature
    // check lets that happen without a diff, since every label changed.
    this.paramSummaryBuilder = new SightingSummary(messages, this.naming, this.said, this.tagNames, { messages, locale: this.language }, this.decorParameterTexts)
    this.refreshParamSummary()
    this.labelCloudCover.textContent = messages.cloudCover
    this.labelHighCloud.textContent = messages.highCloudCover
    this.labelIceAlignment.textContent = messages.iceCrystalAlignment
    this.labelRareIce.textContent = messages.rareIceCrystals
    this.labelFNumber.textContent = messages.aperture
    this.labelExposure.textContent = messages.exposure
    this.labelFocusDistance.textContent = messages.focusDistance
    // The focal row's own label and unit depend on the instrument, not only on the language.
    this.syncOpticsFromInstrument()
    this.labelCloudDarkness.textContent = messages.cloudDarkness
    this.labelCloudBase.textContent = messages.cloudBase
    this.labelPrecipitationType.textContent = messages.precipitationType
    this.optionPrecipitationNone.textContent = messages.precipitationNone
    this.optionPrecipitationRain.textContent = messages.precipitationRain
    this.optionPrecipitationSnow.textContent = messages.precipitationSnow
    this.optionPrecipitationHail.textContent = messages.precipitationHail
    this.labelPrecipitationIntensity.textContent = messages.precipitationIntensity
    for (const key of Object.keys(this.precipitationDetails) as (keyof typeof this.precipitationDetails)[]) {
      this.shadow.getElementById("label-" + key)!.textContent = messages[key]
    }
    this.labelWindDirection.textContent = messages.windDirection
    this.labelWindSpeed.textContent = messages.windSpeed
    this.labelStorm.textContent = messages.storm
    this.labelCloudsGroup.textContent = messages.cloudsGroup
    this.labelPrecipitationGroup.textContent = messages.precipitationGroup
    this.labelWindGroup.textContent = messages.windGroup
    this.shadow.getElementById("label-aircraft-group")!.textContent = messages.aircraftGroup
    this.aircraftFlights.show(this.sceneElement.aircraftFlights, messages, true)
    this.labelWeatherInferred.textContent = messages.weatherInferred
    // Its own title is set by syncWeatherSourceState below, not here: which of the two messages it
    // carries depends on whether a lookup is possible at all.
    // Re-renders the source/status line, whose text is half messages and half live data.
    this.syncWeatherSourceState()
    this.labelSoundGroup.textContent = messages.soundGroup
    this.labelSoundKind.textContent = messages.soundKind
    this.labelSoundVolume.textContent = messages.soundVolume
    this.labelSoundPitch.textContent = messages.soundPitch
    this.labelSoundSrc.textContent = messages.soundSrc
    this.soundSrcInput.placeholder = messages.soundSrcPlaceholder
    this.labelReferenceGroup.textContent = messages.referenceGroup
    this.referenceSelect.setAttribute("aria-label", messages.reference)
    this.shadow.getElementById("reference-empty")!.textContent = messages.emptyReferences
    this.shadow.getElementById("reference-landmark-empty")!.textContent = messages.emptyReferenceLandmarks
    this.shadow.getElementById("trace-empty")!.textContent = messages.emptyTraces
    this.labelReferenceTitle.textContent = messages.referenceTitle
    this.labelReferenceSrc.textContent = messages.referenceSrc
    this.referenceSourceInput.placeholder = messages.referenceSrcPlaceholder
    this.labelReferenceKind.textContent = messages.referenceKind
    this.referenceKindSelect.querySelector<HTMLOptionElement>("#reference-kind-photo")!.textContent = messages.referencePhoto
    this.referenceKindSelect.querySelector<HTMLOptionElement>("#reference-kind-panorama")!.textContent = messages.referencePanorama
    this.referenceKindSelect.querySelector<HTMLOptionElement>("#reference-kind-video")!.textContent = messages.referenceVideo
    this.shadow.getElementById("label-reference-video-from")!.textContent = messages.referenceVideoFrom
    this.shadow.getElementById("label-reference-video-to")!.textContent = messages.referenceVideoTo
    this.shadow.getElementById("label-reference-video-rate")!.textContent = messages.referenceVideoRate
    this.referenceRemoveKeyButton.textContent = messages.referenceRemoveKey
    this.labelReferenceCredit.textContent = messages.referenceCredit
    this.labelReferenceCreditUrl.textContent = messages.referenceCreditUrl
    this.labelReferenceT.textContent = this.currentReference()?.kind === "video" ? messages.referenceVideoT : messages.referenceT
    this.labelReferenceDrawing.textContent = messages.referenceDrawing
    this.labelReferenceOpacity.textContent = messages.referenceOpacity
    this.labelReferenceHeading.textContent = messages.referenceHeading
    this.labelReferencePitch.textContent = messages.referencePitch
    this.labelReferenceRoll.textContent = messages.referenceRoll
    this.labelReferenceFov.textContent = messages.referenceFov
    this.referenceUsePoseButton.textContent = messages.referenceUsePose
    // Where the picture to add comes from, picked before the "+" that adds it (see the Pictures group's template).
    this.setReferenceAddKinds(messages.addReferenceUrl, messages.addReferenceFile, messages.referenceStreetSearch)
    this.addReferenceButton.title = messages.addReference
    this.addReferenceButton.setAttribute("aria-label", messages.addReference)
    this.referenceAddMenu.panel.setAttribute("aria-label", messages.addReference)
    this.deleteReferenceButton.title = messages.deleteReference
    this.deleteReferenceButton.setAttribute("aria-label", messages.deleteReference)
    this.labelReferenceLandmarks.textContent = messages.referenceLandmarks
    this.addReferenceLandmarkButton.title = messages.addReferenceLandmark
    this.addReferenceLandmarkButton.setAttribute("aria-label", messages.addReferenceLandmark)
    this.deleteReferenceLandmarkButton.title = messages.deleteReferenceLandmark
    this.deleteReferenceLandmarkButton.setAttribute("aria-label", messages.deleteReferenceLandmark)
    this.labelReferenceLandmarkLabel.textContent = messages.referenceLandmarkLabel
    this.referenceLandmarkLabelInput.placeholder = messages.referenceLandmarkLabelPlaceholder
    this.referenceAdoptPoseButton.textContent = messages.referenceAdoptPose
    HintElement.say(this.labelTraceImport, messages.traceImport, messages.traceImportHint)
    this.traceSelect.setAttribute("aria-label", messages.trace)
    this.addTraceButton.title = `${messages.traceImport} (${messages.traceImportHint})`
    this.addTraceButton.setAttribute("aria-label", messages.traceImport)
    this.labelTraceTitle.textContent = messages.traceTitle
    this.labelTraceSource.textContent = messages.traceSource
    this.deleteTraceButton.title = messages.deleteTrace
    this.deleteTraceButton.setAttribute("aria-label", messages.deleteTrace)
    this.refreshTraceList()
    this.referenceStreetAddButton.textContent = messages.referenceStreetAdd
    for (const [kind, option] of this.soundKindOptions) option.textContent = this.soundKindLabel(kind, messages)
    this.labelInstrument.textContent = messages.instrument
    this.labelFilter.textContent = messages.filter
    this.labelPoseInstrument.textContent = messages.poseInstrument
    this.refreshFilterOptions()
    this.setRecordButtonLabel(this.isRecording)
    // Refreshes the Play/Pause button's own title/aria-label, which depends on this.messages.
    this.syncPlaybackControls()
    this.labelPanels(messages)
    this.refreshFileItems()
    // A recording opened before the words came, and nothing playing that would ask again.
    this.refreshSkyCandidates()
  }

  /** The header's own labels, and each section's title and the sentence under it, in `messages`. */
  private labelPanels(messages: SightingEditorMessages): void {
    const sections: Record<string, string> = {
      "identity": messages.sectionIdentity,
      "profile": messages.sectionProfile,
      "testimony": messages.sectionTestimony,
      "vision": messages.sectionVision,
      "perception": messages.sectionPerception,
      "coordinates": messages.sectionPosition,
      "gaze": messages.sectionGaze,
      "night-sky": messages.sectionNightSky,
      "period": messages.sectionPeriod,
      "survey": messages.sectionSurvey,
      "heard": messages.sectionHeard,
      "sound-recording": messages.sectionSoundRecording,
      "picture": messages.sectionPicture,
      "pose": messages.sectionPose,
      "shapes": messages.sectionShapes,
      "bodies": messages.sectionBodies,
      "appearance": messages.sectionAppearance,
      "size": messages.sectionSize,
      "path": messages.sectionPath,
    }
    for (const [key, text] of Object.entries(sections)) this.shadow.getElementById(`label-section-${key}`)!.textContent = text
    this.sectionFolds.setMessages(messages)
    this.sectionIndexResize.label(messages.resizeSectionIndex)
    this.candidatesView?.languageChanged()
    this.witnessErrorView.refresh()
    this.timelineTracks.setMessages(messages)
    if (this.tracksToggle) this.setTracksShown(this.tracksToggle.getAttribute("aria-expanded") === "true")
    // Every window's ✕ (see WindowClose), answering as its Escape does.
    for (const id of ["decor-settings", "weather-settings"]) WindowClose.popover(this.shadow.getElementById(id)!, messages.close)
    WindowClose.dialog(this.identityAsk, messages.close, () => this.closeIdentityAsk())
    WindowClose.dialog(this.fileAsk, messages.close, () => this.keepReadingWeather())
    WindowClose.button(this.contextMenu, messages.close, () => this.hideContextMenu())
    WindowClose.button(this.decorContextMenu, messages.close, () => this.hideDecorContextMenu())
    this.shadow.getElementById("label-editor-kicker")!.textContent = messages.editorKicker
    this.shadow.getElementById("label-save")!.textContent = messages.save
    void this.shareDialog.useLanguage(this.language).then(share => {
      if (!share) return
      this.shareMessages = share
      this.shadow.getElementById("label-share")!.textContent = share.share
      this.refreshEditorHead()
    })
    const intros: Record<string, string> = {
      observation: messages.panelIntroObservation, observer: messages.panelIntroObserver,
      temporal: messages.panelIntroTemporal, decor: messages.panelIntroDecor, weather: messages.panelIntroWeather,
      shape: messages.panelIntroShape, sound: messages.panelIntroSound, reference: messages.panelIntroReference, file: messages.panelIntroFile
    }
    // What a section is for, said by its chip when pointed at: the section itself opens on its fields, the scene above it in view,
    // and neither repeats the chip's name nor tells again at every visit what the first one taught.
    for (const [name, intro] of Object.entries(intros)) {
      const chip = this.shadow.querySelector<HTMLElement>(`[aria-controls="group-${name}"]`)!
      chip.dataset.intro = intro
      SightingEditorElement.titleGroupTab(chip)
    }
    this.refreshEditorHead()
  }

  private onPointerDown(event: PointerEvent): void {
    if (this.isRecording) {
      this.onPointerMove(event)
      return
    }
    const point = this.canvasPointFromEvent(event)
    if (!point) return
    const mode = this.canvasMode()
    if (mode === "picture") {
      if (this.ufoElement.playbackState !== "playing") this.beginReferenceDrag(point)
      return
    }
    if (mode === "body") {
      if (this.ufoElement.playbackState === "playing") return
      if (!this.beginBodyHandleDrag(point) && !this.beginBodyDrag(event)) {
        // Not the selected body's own to grab: what the tooltip names there is what a click on it selects, another body or the
        // scenery, where the press used to do nothing but turn the view — and once a craft was selected, nothing else could be.
        const ndc = this.decorMoveAxis(event) === "ground" ? this.ndcOf(event) : undefined
        const target = ndc ? this.sceneElement.pickAt(ndc.x, ndc.y) : undefined
        this.beginCameraDrag(point, target?.kind === "decor" ? target.id : undefined, target?.kind === "body" ? target.id : undefined)
      }
      return
    }
    // A key held down with the press (Shift, Ctrl, Alt, Cmd) says "not the scenery": the press then turns the view, as over bare ground,
    // whatever stands under it — which is what lets the view be turned from over a forest, where every press lands on a tree.
    const moveAxis = this.decorMoveAxis(event)
    if (mode === "decor" && moveAxis && this.ufoElement.playbackState !== "playing" && this.beginDecorDrag(event, point, moveAxis)) return
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    const playing = this.ufoElement.playbackState === "playing"
    // Handles and moves are the Phenomenon group's own — see canvasMode.
    const shapeMode = mode === "shape"

    if (!shapeMode) {
      // Nothing to grab: a click still finds what is under it, below.
    } else if (this.selectedSourceIds.size > 1) {
      const group = new ShapeGroup(this.selectedMembers())
      const handle = ShapeHandles.hitTestHandle({ bounds: group.bounds(), angle: 0 }, point)
      if (handle === "rotate") {
        if (playing) return // don't fight the player's per-frame repaint
        this.dragState = { kind: "group-rotate", group, startPointer: point }
        this.startDragListening()
        return
      }
      if (handle) {
        if (playing) return // don't fight the player's per-frame repaint
        this.dragState = { kind: "group-resize", group, handle: handle as Exclude<HandleId, "rotate"> }
        this.deselectOnClick(event, point)
        this.startDragListening()
        return
      }
    } else if (this.selectedSourceIds.has(this.currentSourceId)) {
      const selected = timeline.getInterpolatedShapeAt(t, this.currentSourceId)
      // Vertex handles are checked before the bbox ones: they're drawn on top (see
      // CanvasRenderer.paintSelectionHandles) and a polygon corner can sit close enough to a bbox
      // handle (e.g. a rectangle-derived "Polygon" preset, whose corners start exactly ON the bbox
      // corners) that whichever is checked first would otherwise always win.
      const vertexIndex = selected?.kind === "polygon" ? ShapeHandles.hitTestVertex(selected, point) : undefined
      if (selected?.kind === "polygon" && vertexIndex !== undefined) {
        if (playing) return // don't fight the player's per-frame repaint
        this.dragState = { kind: "vertex", sourceId: this.currentSourceId, original: selected, vertexIndex }
        this.deselectOnClick(event, point)
        this.startDragListening()
        return
      }
      const handle = selected && ShapeHandles.hitTestHandle(selected, point)
      if (selected && handle) {
        if (playing) return // don't fight the player's per-frame repaint
        this.beginDrag(handle === "rotate" ? "rotate" : "resize", this.currentSourceId, selected, point, handle)
        this.deselectOnClick(event, point)
        return
      }
    }

    // The PICTURE, not the instant: a pose long enough draws the object all along its path, and a
    // click on the streak that answered "nothing there" fell straight through to dragging the
    // landscape — which is exactly what an object with a ten-second pose did (see
    // UfoElement.shapeAt). Nothing is excluded: an occluded shape is still the author's to select.
    const hit = this.ufoElement.shapeAt(point.x, point.y, EMPTY_SOURCE_IDS)
    if (!hit) {
      // No shape under the pointer — try a decor object next (a plain click, not the right-click
      // context menu's own pickDecorAt call) so clicking a building/tree/vehicle in the 3D scene
      // selects it in the Decor fieldset, the same way clicking a shape selects it in the Shape
      // one. Only reached once a shape hit is already ruled out, matching the same "shape wins"
      // precedent as SceneElement's own hover tooltip (a shape is painted on top of decor, so it
      // should win a click there too).
      // What a click selects is what the tooltip names (see SceneElement.pickAt): a craft on its platform is the craft, where the
      // platform under it was what the click used to find.
      const targetNdc = moveAxis === "ground" ? this.ndcOf(event) : undefined
      const target = targetNdc ? this.sceneElement.pickAt(targetNdc.x, targetNdc.y) : undefined
      if (target?.kind === "body" && target.id !== undefined) {
        if (playing) this.showBody(target.id)
        else this.beginCameraDrag(point, undefined, target.id)
        return
      }
      const decorId = target?.kind === "decor" ? target.id : undefined
      if (decorId !== undefined) {
        // A tree line or a building fills much of the lower view, and the view has to turn from over
        // it too: the press starts the same drag as over bare ground, and only a press released
        // without moving is taken as the click that selects it (see endDrag) — and opens the
        // Environment group, where the object is framed and carried, as a click on a shape opens its own.
        // None of a building's windows is picked by selecting it: a click on one of them once it is selected does (see beginDecorMove).
        if (playing && mode === "decor" && decorId === this.currentDecorId) {
          this.deselectDecor()
        } else if (playing) {
          this.selectDecor(decorId)
          this.revealDecorPanel()
        } else {
          this.beginCameraDrag(point, decorId)
        }
        return
      }
      // Nothing at all under the pointer to select/move — the "landscape" itself becomes the drag
      // target instead of this being a no-op, letting a observer set their own heading/pitch by
      // dragging the sky/ground the same way they'd drag a shape. Selection is left untouched.
      if (!playing) this.beginCameraDrag(point)
      return
    }
    // Whatever the click then does to the selection, it lands you on the panel that describes what
    // you clicked — the summary strip no longer carries a shape's appearance, so the shape itself
    // is the way to its own fields. The same move the Environment panel has always made when a
    // building is clicked (see selectDecor).
    this.revealShapePanel()
    this.flash(this.shapeTitleInput.closest("label"))
    // A plain click on a shape already selected (and shown so, in its own group) takes it out of the selection, once the press proves to be a
    // click and not the start of a move of the selection.
    const alreadySelected = shapeMode && !event.shiftKey && this.selectedSourceIds.has(hit.sourceId)
    if (alreadySelected && playing) {
      this.deselectUnit(hit.sourceId)
      return
    }
    if (event.shiftKey) {
      this.toggleUnitSelection(hit.sourceId)
    } else if (!this.selectedSourceIds.has(hit.sourceId)) {
      // Only collapses the selection when the clicked shape wasn't already part of it — clicking
      // (and dragging) a shape that's already in the current multi-selection keeps the whole
      // selection intact instead, which is what makes "drag an existing multi-selection" reachable
      // at all (Figma/PowerPoint-style: every mousedown on a member of the selection moves the
      // whole group, not just that one shape).
      this.selectUnit(hit.sourceId)
    }
    // From another group, the click has done its work: it landed on the shape's own panel, where
    // the next one moves it (see canvasMode).
    if (playing || !shapeMode) return
    // Covers both "just click" (a zero-delta move below, harmlessly rewriting identical bounds)
    // and click-and-drag-to-move in one gesture, for the whole current selection at once — a
    // single selected shape is just the size-1 case of the same "sources" array.
    const sources = [...this.selectedSourceIds].map(sourceId => ({
      sourceId,
      original: sourceId === hit.sourceId ? hit.shape : (timeline.getInterpolatedShapeAt(t, sourceId) ?? hit.shape)
    }))
    this.dragState = { kind: "move", sources, startPointer: point }
    if (alreadySelected) this.pressOnSelected = { x: event.clientX, y: event.clientY, deselect: () => this.deselectUnit(hit.sourceId) }
    this.startDragListening()
  }

  /** Opens the Bodies part of the Phenomenon group on a body clicked on the picture — the same move the summary's chip makes. */
  private showBody(id: string): void {
    this.deselectedBodyId = undefined
    // With the text on show, the body is shown there, where it is written, as a decor object or a shape is: the group stays.
    if (this.fileSyncActive()) {
      this.showInFile(this.bodyPath(id))
      return
    }
    this.openBodies()
    void this.loadBodyEditor().then(editor => editor.show(id))
  }

  /** Opens the Environment panel, where the decor object just clicked is framed and edited — idempotent,
   * as revealShapePanel is, and found by the panel it controls for the same reason. */
  private revealDecorPanel(): void {
    // The text is open: what was clicked is framed where it is, and its text shown (see showInFile), not its panel.
    if (this.fileSyncActive()) {
      this.fileFocus = "decor"
      this.syncCanvasMode()
      return
    }
    const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === "group-decor")
    if (tab) this.toggleGroup(tab, true)
  }

  /** Opens the Phenomenon panel, whichever one is open — idempotent, so a click on a shape while
   * it is already open changes nothing. Found by the panel it controls rather than by its index on
   * the strip: the strip's order is markup, and an index would go quietly wrong the day a group is
   * inserted before it. */
  private revealShapePanel(): void {
    if (this.fileSyncActive()) {
      this.fileFocus = "shape"
      this.syncCanvasMode()
      return
    }
    const tab = this.groupTabs.find(candidate => candidate.getAttribute("aria-controls") === "group-shape")
    if (tab) {
      this.toggleGroup(tab, true)
    }
  }

  /** Every currently-selected shape as it stands at the playhead, ready to hand to ShapeGroup —
   * sources whose shape isn't defined at this instant (not yet born, or already gone) drop out
   * rather than being carried along as holes. Shared by the pointer-drag, hover-cursor and
   * arrow-key paths, which all need exactly this list. */
  private selectedMembers(): Array<{ sourceId: string; shape: Shape }> {
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    return [...this.selectedSourceIds]
      .map(sourceId => ({ sourceId, shape: timeline.getInterpolatedShapeAt(t, sourceId) }))
      .filter((member): member is { sourceId: string; shape: Shape } => !!member.shape)
  }

  /** Plain-click selection semantics: replaces the whole selection with sourceId's "unit" — its
   * group's full member list if it's grouped (see Timeline.groupMembers), so clicking any single
   * grouped shape re-selects the whole group at once, or just [sourceId] if it isn't grouped. */
  private selectUnit(sourceId: string): void {
    const unit = this.ufoElement.sighting.timeline.groupMembers(sourceId) ?? [sourceId]
    if (unit.length === this.selectedSourceIds.size && unit.every(id => this.selectedSourceIds.has(id)) && sourceId === this.currentSourceId) {
      return // already exactly this selection — avoid a redundant resync
    }
    this.selectedSourceIds = new Set(unit)
    this.currentSourceId = sourceId
    if (this.isGroupIdOpen("group-file")) this.fileFocus = "shape"
    this.refreshSourceList()
    this.onSelectionOrTimeChanged()
    this.showInFile(this.shapePath(sourceId))
  }

  /** Shift-click selection semantics: toggles sourceId's whole "unit" (see selectUnit) in or out
   * of the current selection as one block — shift-clicking any single grouped shape adds/removes
   * the entire group, never leaving it half-selected. No-op if removing would empty the selection
   * entirely (mirrors deleteShape()'s own "always keep at least one shape" rule — see
   * selectedSourceIds's own doc comment). */
  /** A press on a handle that lies over a selected shape (a small shape is all handles) is still a press on that shape: released without
   * moving, it is a click again on it, which deselects it (see pressOnSelected). */
  private deselectOnClick(event: PointerEvent, point: { x: number, y: number }): void {
    if (event.shiftKey) return
    const hit = this.ufoElement.shapeAt(point.x, point.y, EMPTY_SOURCE_IDS)
    if (hit && this.selectedSourceIds.has(hit.sourceId)) this.pressOnSelected = { x: event.clientX, y: event.clientY, deselect: () => this.deselectUnit(hit.sourceId) }
  }

  /** Takes `sourceId`'s unit (its group, if grouped) out of the selection — what a click again on a selected shape does. Unlike
   * toggleUnitSelection, the selection may end empty: nothing is then selected, and the arrows walk the observer (see arrowKeyTarget). The
   * shape stays the one the fields describe. */
  private deselectUnit(sourceId: string): void {
    const unit = this.ufoElement.sighting.timeline.groupMembers(sourceId) ?? [sourceId]
    this.selectedSourceIds = new Set([...this.selectedSourceIds].filter(id => !unit.includes(id)))
    if (this.selectedSourceIds.size > 0 && !this.selectedSourceIds.has(this.currentSourceId)) {
      const order = this.ufoElement.sighting.timeline.sourceIds
      this.currentSourceId = [...this.selectedSourceIds].sort((a, b) => order.indexOf(a) - order.indexOf(b)).pop()!
    }
    this.refreshSourceList()
    this.onSelectionOrTimeChanged()
    this.ufoElement.refresh()
  }

  private toggleUnitSelection(sourceId: string): void {
    const timeline = this.ufoElement.sighting.timeline
    const unit = timeline.groupMembers(sourceId) ?? [sourceId]
    const unitFullySelected = unit.every(id => this.selectedSourceIds.has(id))
    if (unitFullySelected) {
      if (unit.length >= this.selectedSourceIds.size) return // would empty the selection
      for (const id of unit) this.selectedSourceIds.delete(id)
      if (!this.selectedSourceIds.has(this.currentSourceId)) {
        // Reassigns to the frontmost remaining selected id — deterministic, and consistent with
        // hitTest's own "topmost wins" convention elsewhere in this file.
        const order = timeline.sourceIds
        this.currentSourceId = [...this.selectedSourceIds].sort((a, b) => order.indexOf(a) - order.indexOf(b)).pop()!
      }
    } else {
      for (const id of unit) this.selectedSourceIds.add(id)
      this.currentSourceId = sourceId
    }
    this.refreshSourceList()
    this.onSelectionOrTimeChanged()
  }

  /** Right-click brings up a small menu (front/back/delete) for whichever shape is under the
   * pointer — selecting it first, same as a left click would, so all 3 actions below act on
   * the shape the menu was actually opened for rather than some unrelated prior selection.
   * Suppresses the browser's own native context menu unconditionally (even over empty canvas —
   * a observer right-clicking the sky shouldn't see the page's ordinary menu either), but only
   * shows ours when there's an actual shape to act on. */
  /** Right-clicking a 2D shape opens the SHAPE menu (group/ungroup/reorder/delete); right-clicking
   * a observer decor object — which lives in the 3D scene BEHIND the 2D canvas, not on it — opens
   * the separate DECOR menu instead (currently just "view account"). Both start from the same
   * contextmenu event on the 2D canvas since that transparent overlay always sits on top and
   * would otherwise swallow the event before the 3D layer underneath ever saw it (same reasoning
   * as SceneElement's own handlePointerMove). Neither menu can ever be open at the same time as
   * the other's own picked target, so closing both up front (harmless no-op if already hidden)
   * keeps a fast second right-click from ever showing two menus at once. */
  private onContextMenu(event: MouseEvent): void {
    event.preventDefault()
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    this.hideContextMenu()
    this.hideDecorContextMenu()
    const point = this.canvasPointFromEvent(event)
    if (!point) return
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    // Checked before the plain bounds-based hitTest below: a polygon vertex often sits exactly ON
    // (or, after real display/canvas-scale rounding, a hair outside) the shape's own bounding box
    // — e.g. every corner of the default "Polygon" preset — where hitTest's box-inclusion check
    // has zero margin for error. hitTestVertex's own generous circular tolerance is what makes
    // right-clicking a vertex to delete it actually work reliably at the shape's own edges/
    // corners, not just its interior. Only checked against the current single selection, same
    // scope onPointerDown's own vertex-hit-testing already has (you select a polygon before you
    // can grab one of its handles, vertex or otherwise).
    const selectedShape = this.selectedSourceIds.size === 1 ? timeline.getInterpolatedShapeAt(t, this.currentSourceId) : undefined
    const hitVertex = selectedShape?.kind === "polygon" && ShapeHandles.hitTestVertex(selectedShape, point) !== undefined
    const hit = hitVertex
      ? { sourceId: this.currentSourceId, shape: selectedShape! }
      : this.ufoElement.shapeAt(point.x, point.y, EMPTY_SOURCE_IDS)
    if (hit) {
      // Same "don't collapse an already-selected member" rule as onPointerDown, so right-clicking
      // a shape that's part of the current multi-selection opens the menu for the whole selection.
      if (!this.selectedSourceIds.has(hit.sourceId)) this.selectUnit(hit.sourceId)
      this.currentSourceId = hit.sourceId
      this.contextMenuPoint = point
      this.showContextMenu(event.clientX, event.clientY)
      return
    }
    const decorId = this.pickDecorAt(event)
    const decor = decorId ? this.ufoElement.sighting.decor.find(d => d.id === decorId) : undefined
    // Every kind, not just "observer" (this menu's original and, until now, only reason to open —
    // see showDecorContextMenu's own doc comment) — the "Masks" flyout applies just as much to a
    // building/tree/streetlight/vehicle as to another observer marker.
    if (!decor) {
      // Nothing under the pointer (the sky, from a window): still a way out of the building the witness is in.
      const inside = this.witnessBuilding()
      if (inside) this.showDecorContextMenu(event.clientX, event.clientY, inside)
      return
    }
    const ndc = this.ndcOf(event)
    const found = ndc ? this.sceneElement.pickFacadeWindowAt(ndc.x, ndc.y) : undefined
    const window = found?.decorId === decor.id && DecorSystem.hasSettableWindows(decor) ? found : undefined
    // The menu of a window is of the window it was opened on: that one picked, framed on its building.
    if (window && !(this.pickedWindow?.decorId === decor.id && FacadeWindows.same(this.pickedWindow.place, window.place))) {
      if (this.currentDecorId !== decor.id || this.deselectedDecorId === decor.id) this.selectDecor(decor.id)
      this.toggleWindow(window)
    }
    this.showDecorContextMenu(event.clientX, event.clientY, decor, window?.place)
  }

  /** Converts a pointer event's page position to normalized device coordinates (each in [-1,1],
   * as SceneRenderer.pickDecorAt expects) and picks against the 3D scene — same conversion
   * SceneElement's own handlePointerMove uses for pickBodyAt, duplicated rather than shared since
   * that one lives on a different element (SceneElement, not this one) reading its own canvas. */
  private pickDecorAt(event: MouseEvent): string | undefined {
    const canvas = this.ufoElement.canvasElement
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return undefined
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const ndcY = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
    return this.sceneElement.pickDecorAt(ndcX, ndcY)
  }

  private showContextMenu(clientX: number, clientY: number): void {
    PointMenu.open(this.contextMenu, this.shadow.getElementById("menu-point")!, clientX, clientY)
    // Front/back reordering is meaningless with nothing else to reorder the selection against —
    // disabled when the selection already spans every known shape (checked first: trivially both
    // frontmost and backmost then, but "nothing else to reorder against" is the more useful
    // explanation than "already at the front"). Otherwise, each is disabled specifically when the
    // whole selection already occupies that end of the z-order — a no-op reorder, same reasoning
    // as the single-shape case this generalizes. Delete mirrors the toolbar button's own disabled
    // state (see onSelectionOrTimeChanged) — recording/playing already block the menu from opening
    // at all (see onContextMenu), so these are the only cases that matter here; otherwise clicking
    // a disabled-in-spirit item would silently do nothing (each handler still refuses either way)
    // with no visible explanation why.
    const sourceIds = this.ufoElement.sighting.timeline.sourceIds
    const selected = sourceIds.filter(id => this.selectedSourceIds.has(id))
    const nothingToReorderAgainst = sourceIds.length <= selected.length
    const isFrontmost = selected.length > 0 && sourceIds.slice(sourceIds.length - selected.length).every(id => this.selectedSourceIds.has(id))
    const isBackmost = selected.length > 0 && sourceIds.slice(0, selected.length).every(id => this.selectedSourceIds.has(id))
    this.contextBringToFrontButton.disabled = nothingToReorderAgainst || isFrontmost
    this.contextSendToBackButton.disabled = nothingToReorderAgainst || isBackmost
    this.contextBringToFrontButton.title = nothingToReorderAgainst ? this.messages.onlyOneShape : isFrontmost ? this.messages.alreadyAtFront : ""
    this.contextSendToBackButton.title = nothingToReorderAgainst ? this.messages.onlyOneShape : isBackmost ? this.messages.alreadyAtBack : ""

    this.contextGroupButton.disabled = this.selectedSourceIds.size < 2
    this.contextGroupButton.title = this.contextGroupButton.disabled ? this.messages.needTwoShapesToGroup : ""
    const grouped = this.ufoElement.sighting.timeline.groupMembers(this.currentSourceId) !== undefined
    this.contextUngroupButton.disabled = !grouped
    this.contextUngroupButton.title = grouped ? "" : this.messages.notGrouped

    this.contextDuplicateButton.disabled = this.deleteShapeButton.disabled
    this.contextDeleteButton.disabled = this.deleteShapeButton.disabled
    // Disabled only while recording or playing now: the last shape may go (see deleteShape).
    this.contextDeleteButton.title = ""

    // Add/delete vertex only ever make sense for a single polygon selection — an oval has no
    // points at all, and a multi-selection has no single outline to edit. Delete further needs
    // the right-click to have actually landed near a real vertex (see contextMenuPoint's own doc
    // comment) and enough points left that removing one wouldn't drop below MIN_POLYGON_VERTICES.
    const currentShape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(this.ufoElement.currentTime, this.currentSourceId)
    const isSinglePolygon = this.selectedSourceIds.size === 1 && currentShape?.kind === "polygon"
    this.contextAddVertexButton.disabled = !isSinglePolygon
    this.contextAddVertexButton.title = isSinglePolygon ? "" : this.messages.notAPolygon
    const nearestVertex =
      isSinglePolygon && this.contextMenuPoint ? ShapeHandles.hitTestVertex(currentShape, this.contextMenuPoint) : undefined
    const tooFewVertices = isSinglePolygon && currentShape.points.length <= MIN_POLYGON_VERTICES
    this.contextDeleteVertexButton.disabled = !isSinglePolygon || nearestVertex === undefined || tooFewVertices
    this.contextDeleteVertexButton.title = !isSinglePolygon ? this.messages.notAPolygon : tooFewVertices ? this.messages.tooFewVertices : ""

    document.addEventListener("click", this.handleOutsideContextMenuClick)
  }

  private hideContextMenu(): void {
    PointMenu.close(this.contextMenu)
    this.contextMenuPoint = undefined
    document.removeEventListener("click", this.handleOutsideContextMenuClick)
  }

  /** composedPath(), not event.target, for the same reason SightingElement's own info-panel
   * outside-click handler uses it: target gets retargeted to the shadow host from outside this
   * element's own shadow boundary, losing the inside/outside distinction this needs. Registered
   * only while a menu is actually open (showContextMenu/showDecorContextMenu/hideContextMenu/
   * hideDecorContextMenu) — shared by both menus since only one is ever open at once (see
   * onContextMenu's own doc comment), so there's nothing to gain from two separate listeners. */
  private readonly handleOutsideContextMenuClick = (event: MouseEvent): void => {
    if (event.composedPath().includes(this.contextMenu) || event.composedPath().includes(this.decorContextMenu)) return
    this.hideContextMenu()
    this.hideDecorContextMenu()
  }

  /** The DECOR menu's own show/hide — see onContextMenu's own doc comment for why this is a
   * separate menu from the SHAPE one rather than folding a observer-only item into it. */
  private showDecorContextMenu(clientX: number, clientY: number, decor: DecorObject, window?: FacadeWindowPlace): void {
    this.contextMenuDecorId = decor.id
    this.contextWindowWitness = this.windowWitnessChoice(decor, window)
    this.contextWindowWitnessButton.hidden = this.contextWindowWitness === undefined
    const inside = this.ufoElement.sighting.decor.find(candidate => candidate.id === this.contextWindowWitness?.decorId)
    this.contextWindowWitnessButton.textContent = this.contextWindowWitness?.place ? this.messages.observeFromWindow
      : this.messages.leaveBuilding.replace("{name}", inside ? this.decorLabel(inside) : "")
    PointMenu.open(this.decorContextMenu, this.shadow.getElementById("menu-point")!, clientX, clientY)
    const account = (decor.sighting && this.caseObservationChoices.some(choice => choice.value === decor.sighting)) || decor.sightingUrl
    this.contextViewAccountButton.disabled = !account
    this.contextViewAccountButton.title = account ? "" : this.messages.noObserverRecording
    this.refreshContextMasksSubmenu(decor)
    this.refreshContextWindowItems(decor.id, this.contextWindowWitness?.place ?? (window && this.pickedWindow?.decorId === decor.id
      && FacadeWindows.same(this.pickedWindow.place, window) ? window : undefined))
    document.addEventListener("click", this.handleOutsideContextMenuClick)
  }

  /**
   * What the menu of a window sets of it, where it is, from the menu opened on it (see onContextMenu): open or not, its shutters, its curtains, the
   * lamp of its room, and how bright and what colour that lamp is. A choice is kept at once and the menu stays open, its items again as the window
   * now is. Nothing when the menu is not on a window.
   */
  private refreshContextWindowItems(decorId: string, place: FacadeWindowPlace | undefined): void {
    const host = this.contextWindowItems
    host.replaceChildren()
    const decor = this.ufoElement.sighting.decor.find(candidate => candidate.id === decorId)
    if (!decor || !place || !DecorSystem.hasSettableWindows(decor)) return
    const words = this.decorParameterTexts as Partial<Record<string, string>>
    const word = (key: string) => words[key] ?? key
    const window = FacadeWindows.find(decor.facade?.windows, place) ?? { ...place }
    const set = (change: (window: FacadeWindow) => void) => {
      const sighting = this.ufoElement.sighting
      sighting.decor = DecorEdits.map(sighting.decor, candidate => candidate.id === decorId ? FacadeWindows.changed(candidate, place, change) : candidate)
      this.ufoElement.refresh()
      this.dispatchEvent(new CustomEvent("sightingchange"))
      this.refreshContextWindowItems(decorId, place)
    }
    const open = document.createElement("label")
    const openBox = document.createElement("input")
    openBox.type = "checkbox"
    openBox.checked = window.open === true
    openBox.addEventListener("change", () => set(changed => { if (openBox.checked) changed.open = true; else delete changed.open }))
    open.append(openBox, word("open"))
    host.append(open)
    let menus = 0
    /** A submenu of the window's choices, the one it states checked. */
    const submenu = (label: string, hint: string | undefined, choices: { label: string, chosen: boolean, apply: (window: FacadeWindow) => void }[]) => {
      const trigger = document.createElement("div")
      trigger.className = "submenu-trigger"
      const title = document.createElement("span")
      title.className = "submenu-label"
      title.setAttribute("role", "menuitem")
      title.setAttribute("aria-haspopup", "true")
      title.textContent = word(label)
      if (hint) title.title = word(hint)
      const list = document.createElement("div")
      list.className = "submenu"
      list.setAttribute("role", "menu")
      const name = `context-window-${menus++}`
      for (const choice of choices) {
        const row = document.createElement("label")
        const radio = document.createElement("input")
        radio.type = "radio"
        radio.name = name
        radio.checked = choice.chosen
        radio.addEventListener("change", () => set(choice.apply))
        row.append(radio, word(choice.label))
        list.append(row)
      }
      trigger.append(title, list)
      host.append(trigger)
    }
    submenu("shutters", "closedShuttersHideThe", [
      { label: "shuttersOpen", chosen: window.shutters !== "closed", apply: changed => { delete changed.shutters } },
      { label: "shuttersClosed", chosen: window.shutters === "closed", apply: changed => { changed.shutters = "closed" } }
    ])
    submenu("curtains", "aSheerOneLetsThe", ([undefined, "none", "sheer", "opaque"] as const).map(curtains => ({
      label: curtains === undefined ? "curtainsAssumed" : curtains === "none" ? "noCurtains" : curtains,
      chosen: window.curtains === curtains,
      apply: changed => { if (curtains) changed.curtains = curtains; else delete changed.curtains }
    })))
    submenu("lamp", "whetherALampIsOn", ([undefined, true, false] as const).map(lit => ({
      label: lit === undefined ? "byTheHour" : lit ? "on" : "lampOff",
      chosen: window.lit === lit,
      apply: changed => { if (lit === undefined) delete changed.lit; else changed.lit = lit }
    })))
    // How a lamp is lit says nothing of a window kept dark.
    if (window.lit !== false) {
      submenu("brightness", undefined, ([undefined, "dim", "normal", "bright"] as const).map(level => ({
        label: level ?? "varied",
        chosen: window.light?.level === level,
        apply: changed => { changed.light = { ...changed.light, level } }
      })))
      submenu("lightColour", "aBulbSWarmLight", ([undefined, "warm", "cold"] as const).map(tint => ({
        label: tint ?? "varied",
        chosen: window.light?.tint === tint,
        apply: changed => { changed.light = { ...changed.light, tint } }
      })))
    }
    host.append(document.createElement("hr"))
  }

  private hideDecorContextMenu(): void {
    PointMenu.close(this.decorContextMenu)
    this.contextMenuDecorId = undefined
    this.contextWindowWitness = undefined
    document.removeEventListener("click", this.handleOutsideContextMenuClick)
  }

  /** Rebuilds the "Masks" flyout with one checkbox per shape/source currently in the recording
   * (see Timeline.sourceIds), checked for whichever this decor object already occludes (see
   * DecorObject.occludesSourceIds's own doc comment for why this is per-shape rather than a single
   * flag). Rebuilt fresh on every menu open rather than kept incrementally in sync — the shape list
   * can change (add/delete/rename) between one open and the next, and this menu is only ever open
   * a moment at a time, so there's nothing to gain from a more incremental update. */
  private refreshContextMasksSubmenu(decor: DecorObject): void {
    this.contextMasksSubmenu.innerHTML = ""
    const sourceIds = [...this.ufoElement.sighting.timeline.sourceIds]
    const bodies = this.ufoElement.sighting.interpretation?.bodies ?? []
    if (sourceIds.length === 0 && bodies.length === 0) {
      const none = document.createElement("span")
      none.className = "submenu-empty"
      none.textContent = this.messages.masksNone
      this.contextMasksSubmenu.appendChild(none)
    }
    for (const sourceId of sourceIds) {
      const label = document.createElement("label")
      const checkbox = document.createElement("input")
      checkbox.type = "checkbox"
      checkbox.checked = decor.occludesSourceIds?.includes(sourceId) ?? false
      checkbox.addEventListener("change", () => this.updateDecorOccludesShape(decor.id, sourceId, checkbox.checked))
      label.appendChild(checkbox)
      label.appendChild(document.createTextNode(this.shapeLabel(sourceId)))
      this.contextMasksSubmenu.appendChild(label)
    }
    // A body is placed in the scene, so whether this object stands in front of it is not a choice but a fact of where each stands: told, not ticked.
    for (const body of bodies) {
      const share = this.sceneElement.bodyMaskedBy(body.id, decor.id)
      if (share === undefined) continue
      const row = document.createElement("span")
      row.className = "submenu-empty submenu-fact"
      const name = this.said.read(body.title) ?? body.id
      const m = this.messages
      row.textContent = `${name} — ${share >= 0.995 ? m.masksBodyFully : share > 0.005 ? m.masksBodyPartly.replace("{share}", String(Math.round(share * 100))) : m.masksBodyNot}`
      this.contextMasksSubmenu.appendChild(row)
    }
  }

  /** Toggles whether decor object `decorId` occludes shape `sourceId` — see
   * DecorObject.occludesSourceIds's own doc comment. Reached only from the decor context menu's
   * "Masks" flyout (refreshContextMasksSubmenu); deliberately does NOT hide the menu afterward
   * (unlike every other decor-context-menu item), so more than one shape can be toggled in a
   * single open without the menu closing and having to be reopened between each click. */
  private updateDecorOccludesShape(decorId: string, sourceId: string, occludes: boolean): void {
    const sighting = this.ufoElement.sighting
    sighting.decor = DecorEdits.map(sighting.decor, d => {
      if (d.id !== decorId) return d
      const next = occludes
        ? [...new Set([...(d.occludesSourceIds ?? []), sourceId])]
        : (d.occludesSourceIds ?? []).filter(id => id !== sourceId)
      return { ...d, occludesSourceIds: next.length > 0 ? next : undefined }
    })
    this.ufoElement.refresh()
  }

  /**
   * What the decor menu offers of the witness at a window: on the window picked on a building (see toggleWindow), to observe from it, or to stop
   * if they already do; anywhere else on the building they observe from (its room, seen from inside), to stop. Nothing on any other object.
   */
  private windowWitnessChoice(decor: DecorObject, window: FacadeWindowPlace | undefined): { decorId: string, place?: FacadeWindowPlace } | undefined {
    const layout = DecorSystem.hasSettableWindows(decor) ? DecorSystem.facadeLayoutOf(decor) : undefined
    const witness = layout && DecorSystem.witnessWindowOf(decor, layout)
    const picked = layout && this.pickedWindow?.decorId === decor.id && window && FacadeWindows.same(this.pickedWindow.place, window) ? window : undefined
    if (picked && !(witness && FacadeWindows.same(witness, picked))) return { decorId: decor.id, place: picked }
    // Out of the building they are in, from wherever the menu is opened: seen from their window, the scene is all outside, and the room hard to find.
    const inside = this.witnessBuilding()
    return inside ? { decorId: inside.id } : undefined
  }

  /** The building the witness observes from, at one of its windows, if they do. */
  private witnessBuilding(): DecorObject | undefined {
    return this.ufoElement.sighting.decor.find(candidate => candidate.observerSide !== undefined && DecorSystem.hasSettableWindows(candidate)
      && DecorSystem.facadeLayoutOf(candidate) !== undefined)
  }

  /** The witness to the window the decor menu was opened on, or out of the building they observe from (see windowWitnessChoice). */
  private observeFromWindow(): void {
    const choice = this.contextWindowWitness
    this.hideDecorContextMenu()
    if (!choice) return
    const sighting = this.ufoElement.sighting
    sighting.decor = DecorEdits.map(sighting.decor, candidate => {
      if (candidate.id !== choice.decorId) return candidate
      // Where they stood in the room of another window is no place in this one.
      const { observerSide: _side, occupiedFloor: _floor, observerBay: _bay, observerFacing: _facing, observerStand: _stand, ...rest } = candidate
      return choice.place ? { ...rest, observerSide: choice.place.face, occupiedFloor: choice.place.floor, observerBay: choice.place.bay } : rest
    })
    this.witnessOnlyIn(choice.decorId)
    this.syncDecorFields()
    this.ufoElement.refresh()
    this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  /** Loads the right-clicked observer's own sighting.json — replacing this recording entirely,
   * same as typing its URL into the Observation group's "load from URL" field and clicking Load
   * (see importFromUrl, reused here with an explicit url rather than reading importUrlInput). */
  private viewObserverAccount(): void {
    const decor = this.ufoElement.sighting.decor.find(d => d.id === this.contextMenuDecorId)
    this.hideDecorContextMenu()
    // Their own observation in the case, which the case's editor opens as it opens any of its own (see CaseEditorElement); a file's address else.
    if (decor?.sighting && this.caseObservationChoices.some(choice => choice.value === decor.sighting)) {
      this.dispatchEvent(new CustomEvent(CASE_OBSERVATION_EVENT, { detail: { id: decor.sighting }, bubbles: true, composed: true }))
    } else if (decor?.sightingUrl) void this.importFromUrl(decor.sightingUrl)
  }

  /** Right-click "Add vertex" — inserts a new point on whichever edge of the current single
   * polygon selection is nearest to where the menu was opened (see ShapeHandles.insertVertexNear),
   * splitting the outline at that spot. Reads contextMenuPoint before hideContextMenu() clears it. */
  private addVertexAtContextMenu(): void {
    const point = this.contextMenuPoint
    this.hideContextMenu()
    if (!point) return
    const t = this.ufoElement.currentTime
    const shape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(t, this.currentSourceId)
    if (shape?.kind !== "polygon") return
    const updated = ShapeHandles.insertVertexNear(shape, point)
    this.commitShapes(t, [{ sourceId: this.currentSourceId, shape: updated }])
    this.ufoElement.refresh()
  }

  /** Right-click "Delete vertex" — removes whichever vertex the menu was opened nearest to.
   * Re-derives the hit here (rather than caching an index found by showContextMenu) since that's
   * cheap and keeps a single source of truth; the menu's own disabled state already guarantees a
   * real hit existed when this became clickable at all. */
  private deleteVertexAtContextMenu(): void {
    const point = this.contextMenuPoint
    this.hideContextMenu()
    if (!point) return
    const t = this.ufoElement.currentTime
    const shape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(t, this.currentSourceId)
    if (shape?.kind !== "polygon") return
    const vertexIndex = ShapeHandles.hitTestVertex(shape, point)
    if (vertexIndex === undefined) return
    const updated = ShapeHandles.deleteVertex(shape, vertexIndex)
    this.commitShapes(t, [{ sourceId: this.currentSourceId, shape: updated }])
    this.ufoElement.refresh()
  }

  /** Brings the whole selection to the front as a block, preserving the selected shapes' own
   * relative order — iterating them in their CURRENT z-order and bringing each to the front in
   * turn does this correctly, since Timeline.bringToFront always appends to the very end. */
  private bringSelectedToFront(): void {
    const timeline = this.ufoElement.sighting.timeline
    for (const sourceId of timeline.sourceIds.filter(id => this.selectedSourceIds.has(id))) {
      timeline.bringToFront(sourceId)
    }
    this.hideContextMenu()
    this.ufoElement.refresh()
  }

  /** Sends the whole selection to the back as a block, preserving relative order — the mirror of
   * bringSelectedToFront: iterating in REVERSE current z-order and prepending each in turn. */
  private sendSelectedToBack(): void {
    const timeline = this.ufoElement.sighting.timeline
    for (const sourceId of timeline.sourceIds.filter(id => this.selectedSourceIds.has(id)).reverse()) {
      timeline.sendToBack(sourceId)
    }
    this.hideContextMenu()
    this.ufoElement.refresh()
  }

  private groupSelected(): void {
    if (this.selectedSourceIds.size < 2) return
    this.ufoElement.sighting.timeline.group([...this.selectedSourceIds])
    this.hideContextMenu()
    this.ufoElement.refresh()
  }

  /** Collapses the selection down to just the anchor shape once ungrouped — without this, the
   * canvas looks completely unchanged (still every former member outlined + one shared group-bbox
   * handle overlay, since that rendering only checks selectedSourceIds.size, not whether they're
   * still a real Timeline group), so clicking Ungroup would have no visible effect at all. */
  private ungroupSelected(): void {
    this.ufoElement.sighting.timeline.ungroup(this.currentSourceId)
    this.selectedSourceIds = new Set([this.currentSourceId])
    this.hideContextMenu()
    this.ufoElement.refresh()
  }

  /** Starts a single-shape resize/rotate drag — only reachable when exactly one shape is
   * selected (a multi-selection's resize instead goes through the "group-resize" dragState kind,
   * started directly in onPointerDown). */
  private beginDrag(kind: "resize" | "rotate", sourceId: string, original: Shape, startPointer: { x: number; y: number }, handle: HandleId): void {
    this.dragState = { kind, sourceId, original, handle, startPointer }
    this.startDragListening()
  }

  /** Starts dragging the "landscape" (empty canvas, no shape under the pointer) to set the
   * observer's own heading/pitch — the mouse-drag equivalent of typing into the Orientation/Tilt
   * fields, so it goes through the exact same wrap/write/guard logic as those (updateObserver),
   * just fed computed values instead of parsing input.value strings. Says the heading, with the
   * compass, and the elevation over the scene as the drag changes them (see showOrientation). */
  /** Where a pointer event stands on the picture, in normalised device coordinates. */
  private ndcOf(event: MouseEvent): { x: number; y: number } | undefined {
    const rect = this.ufoElement.canvasElement.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return undefined
    return { x: ((event.clientX - rect.left) / rect.width) * 2 - 1, y: -(((event.clientY - rect.top) / rect.height) * 2 - 1) }
  }

  /** The direction from the observer a point of the picture names, as an azimuth and an elevation
   * (the scene's axes: x east, y up, z south). */
  private skyDirectionOf(event: MouseEvent): { azimuthDeg: number; altitudeDeg: number } | undefined {
    const ndc = this.ndcOf(event)
    if (!ndc) return undefined
    const d = this.sceneElement.directionAt(ndc.x, ndc.y)
    return {
      azimuthDeg: ((Math.atan2(d.x, -d.z) * 180) / Math.PI + 360) % 360,
      altitudeDeg: (Math.asin(Math.max(-1, Math.min(1, d.y))) * 180) / Math.PI
    }
  }

  /**
   * Grabs the body under the pointer, if one is there: it is put on show in the Bodies part, and
   * moving the pointer moves it (see onBodyDragPointerMove). What the drag keeps is where it was
   * grabbed: the body moves by as much as the pointer turns, rather than jumping its middle under
   * the pointer. False when there is no body there to grab.
   */
  private beginBodyDrag(event: PointerEvent): boolean {
    const ndc = this.ndcOf(event)
    const editor = this.bodyEditor
    const id = ndc && editor ? this.sceneElement.pickPlacedBodyAt(ndc.x, ndc.y) : undefined
    if (!id || !editor) return false
    const alreadySelected = id === this.selectedBodyId()
    editor.show(id)
    this.deselectedBodyId = undefined
    const reading = editor.readingNow()
    const pointer = this.skyDirectionOf(event)
    if (!reading || !pointer) return false
    this.dragState = {
      kind: "body",
      pointerAzimuthDeg: pointer.azimuthDeg,
      pointerAltitudeDeg: pointer.altitudeDeg,
      bodyAzimuthDeg: reading.azimuthDeg,
      bodyAltitudeDeg: reading.altitudeDeg
    }
    if (alreadySelected) this.pressOnSelected = { x: event.clientX, y: event.clientY, deselect: () => this.deselectBody() }
    this.setCanvasCursor("move")
    this.startDragListening()
    return true
  }

  private onBodyDragPointerMove(event: PointerEvent): void {
    const drag = this.dragState
    if (drag?.kind !== "body") return
    const pointer = this.skyDirectionOf(event)
    if (!pointer) return
    // The shorter way round: across north, 359° to 1° is two degrees, not 358.
    const turn = ((pointer.azimuthDeg - drag.pointerAzimuthDeg + 540) % 360) - 180
    this.bodyEditor?.dragTo(drag.bodyAzimuthDeg + turn, drag.bodyAltitudeDeg + pointer.altitudeDeg - drag.pointerAltitudeDeg)
  }

  /** The frame the body on show covers on the canvas, in canvas pixels — what its handles are
   * drawn round (see paintBodyOverlay) and hit-tested against. */
  private bodyCanvasBounds(): ShapeBounds | undefined {
    const id = this.selectedBodyId()
    return this.canvasBoundsOf(id === undefined ? undefined : this.sceneElement.bodyScreenBox(id))
  }

  /** A frame on the picture (normalised device coordinates) as canvas pixels, never smaller than a
   * few handles across. */
  private canvasBoundsOf(box: { minX: number, minY: number, maxX: number, maxY: number } | undefined): ShapeBounds | undefined {
    if (!box) return undefined
    const canvas = this.ufoElement.canvasElement
    // Never smaller than a few handles across: a craft a hundred metres off is a few pixels, and
    // its eight handles laid over each other grabbed the bottom one for a corner.
    const width = Math.max(MIN_BODY_FRAME_PX, ((box.maxX - box.minX) / 2) * canvas.width)
    const height = Math.max(MIN_BODY_FRAME_PX, ((box.maxY - box.minY) / 2) * canvas.height)
    const centreX = ((box.minX + box.maxX) / 2 + 1) / 2 * canvas.width
    const centreY = (1 - (box.minY + box.maxY) / 2) / 2 * canvas.height
    return this.withinReach({ x: centreX - width / 2, y: centreY - height / 2, width, height })
  }

  /**
   * A frame brought inside what the pointer can reach on the picture: its handles are where it is grabbed, and a frame wider than the
   * picture had its corners off the canvas and its bottom ones under the player's controls, which take the pointer there. The Concorde
   * seen from a few hundred metres, a box of 62 by 26 metres, left only its top edge to turn and stretch it by, and a press anywhere
   * else carried it or turned the view. Only where it overflows: a frame that fits is drawn where it is.
   */
  private withinReach(bounds: ShapeBounds): ShapeBounds {
    const canvas = this.ufoElement.canvasElement
    const rect = canvas.getBoundingClientRect()
    const scale = rect.height > 0 ? canvas.height / rect.height : 1
    // The editor's own playback row over the picture, or the player's controls when it shows them: whichever reaches higher.
    const bars = [this.shadow.querySelector(".playback-row"), this.ufoElement.shadowRoot?.querySelector(".controls")]
      .map(bar => bar?.getBoundingClientRect())
      .filter((bar): bar is DOMRect => bar !== undefined && bar.height > 0 && bar.top < rect.bottom && bar.bottom > rect.top)
    const covered = bars.reduce((most, bar) => Math.max(most, (rect.bottom - bar.top) * scale), 0)
    const left = REACH_INSET_PX
    const top = REACH_INSET_PX + ROTATE_REACH_PX
    const right = canvas.width - REACH_INSET_PX
    const bottom = canvas.height - covered - REACH_INSET_PX
    const x0 = Math.max(bounds.x, left)
    const y0 = Math.max(bounds.y, top)
    const x1 = Math.min(bounds.x + bounds.width, right)
    const y1 = Math.min(bounds.y + bounds.height, bottom)
    // A frame wholly off the reachable part keeps its own place: there is nothing on the picture to bring in.
    if (x1 - x0 < MIN_BODY_FRAME_PX || y1 - y0 < MIN_BODY_FRAME_PX) return bounds
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
  }

  /** The body on show, framed with the shapes' own handles: corners to size it as a whole, sides to
   * stretch it level, top and bottom to raise it, the stem to turn it. */
  private readonly paintBodyOverlay = (renderer: CanvasRenderer): void => {
    const bounds = this.bodyCanvasBounds()
    if (bounds) renderer.paintGroupHandles(bounds)
  }

  /**
   * Grabs a handle of the body on show, if the press is on one: a corner sizes it as a whole, a
   * side stretches it level (width and length), the top or bottom raises it, each by how much
   * further from its middle the pointer goes; the rotation handle turns it about the vertical as
   * the pointer goes left or right, as the landscape turns under a drag (see beginCameraDrag), and
   * with Shift held pitches it as the pointer goes up or down and rolls it as it goes sideways.
   */
  private beginFrameDrag(target: FrameTarget, point: { x: number; y: number }): boolean {
    const bounds = target.bounds()
    const reading = target.reading()
    if (!bounds || !reading) return false
    const handle = ShapeHandles.hitTestPoints(this.frameHandlePoints(target, bounds), point)
    if (!handle) return false
    if (handle === "rotate") {
      this.dragState = { kind: "frame-rotate", target, startPointer: point, startAttitude: { ...reading.attitude } }
    } else {
      const centre = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
      this.dragState = { kind: "frame-resize", target, handle, centre, startPointer: point, startSizeM: { ...reading.sizeM } }
    }
    this.setCanvasCursor(this.cursorForHandle(handle, 0))
    this.startDragListening()
    return true
  }

  private beginBodyHandleDrag(point: { x: number; y: number }): boolean {
    return this.beginFrameDrag(this.bodyFrame, point)
  }

  private onFrameDragPointerMove(event: PointerEvent): void {
    const drag = this.dragState
    const point = this.canvasPointFromEvent(event)
    if (!point || !drag) return
    if (drag.kind === "frame-rotate") {
      // From the attitude it was grabbed at, every move: pressing or letting go of Shift mid-drag
      // switches axes without the thing jumping by what the other axis had been given.
      const dx = (point.x - drag.startPointer.x) * drag.target.rotateDegPerPx
      const dy = (drag.startPointer.y - point.y) * drag.target.rotateDegPerPx
      const start = drag.startAttitude
      drag.target.turnTo(event.shiftKey
        ? { headingDeg: start.headingDeg, pitchDeg: start.pitchDeg + dy, rollDeg: start.rollDeg + dx }
        : { headingDeg: start.headingDeg + dx, pitchDeg: start.pitchDeg, rollDeg: start.rollDeg })
      return
    }
    if (drag.kind !== "frame-resize") return
    const { centre, startPointer, startSizeM, handle } = drag
    const ratio = (now: number, then: number) => Math.max(0.05, Math.abs(now) / Math.max(1, Math.abs(then)))
    const horizontal = handle === "e" || handle === "w"
    const vertical = handle === "n" || handle === "s"
    const factor = horizontal ? ratio(point.x - centre.x, startPointer.x - centre.x)
      : vertical ? ratio(point.y - centre.y, startPointer.y - centre.y)
      : ratio(Math.hypot(point.x - centre.x, point.y - centre.y), Math.hypot(startPointer.x - centre.x, startPointer.y - centre.y))
    drag.target.resize({
      widthM: vertical ? startSizeM.widthM : startSizeM.widthM * factor,
      lengthM: vertical ? startSizeM.lengthM : startSizeM.lengthM * factor,
      heightM: horizontal ? startSizeM.heightM : startSizeM.heightM * factor
    })
  }

  /** The body a click again on it deselected: still the one the Bodies fields describe, but no longer framed nor moved by the arrows.
   * A press on any body selects it again (see beginBodyDrag), as does showing another in the fields. */
  private deselectedBodyId?: string

  /** The body selected on the canvas: the one on show in the fields, unless a click again on it deselected it. */
  private selectedBodyId(): string | undefined {
    const id = this.bodyEditor?.currentBodyId
    return id !== this.deselectedBodyId ? id : undefined
  }

  private deselectBody(): void {
    this.deselectedBodyId = this.bodyEditor?.currentBodyId
    this.ufoElement.repaintOverlay()
  }

  /** The body on show, as a frame to size and turn. */
  private readonly bodyFrame: FrameTarget = {
    bounds: () => this.bodyCanvasBounds(),
    reading: () => this.bodyEditor?.readingNow(),
    resize: sizeM => this.bodyEditor?.resize(sizeM),
    turnTo: attitude => this.bodyEditor?.turnTo(attitude),
    rotateDegPerPx: CAMERA_DRAG_DEG_PER_PX
  }

  /** The selected decor object, as a frame to size and turn. Its sizes are what the fields state, or
   * else what it is drawn at; it turns about the vertical only, so a pitch or a roll is dropped. */
  private readonly decorFrame: FrameTarget = {
    bounds: () => this.decorCanvasBounds(),
    handlePoints: () => this.decorCanvasOutline()?.handles,
    reading: () => this.decorReading(),
    resize: sizeM => this.commitDecorBase(view => {
      Object.assign(view, { sizeM: { widthM: this.roundedMeters(sizeM.widthM), lengthM: this.roundedMeters(sizeM.lengthM), heightM: this.roundedMeters(sizeM.heightM) } })
    }, "sizeM.widthM"),
    turnTo: attitude => this.commitDecorBase(view => {
      view.headingDeg = this.rounded(((attitude.headingDeg % 360) + 360) % 360)
    }, "headingDeg"),
    rotateDegPerPx: DECOR_ROTATE_DEG_PER_PX
  }

  /** The selected object as the frame reads it: the sizes it states, or else those it is drawn at (a size none states is a metre). */
  private decorReading(): { sizeM: { widthM: number, lengthM: number, heightM: number }, attitude: { headingDeg: number, pitchDeg: number, rollDeg: number } } | undefined {
    const decor = this.editableDecor()
    if (decor === undefined) return undefined
    const natural = DecorSystem.naturalSize(decor.kind, decor.floors, decor.lamp?.shade)
    return {
      sizeM: { widthM: decor.sizeM?.widthM ?? natural.widthM ?? 1, lengthM: decor.sizeM?.lengthM ?? natural.lengthM ?? 1, heightM: decor.sizeM?.heightM ?? natural.heightM ?? 1 },
      attitude: { headingDeg: DecorBase.viewOf(decor, this.ufoElement.currentTime).headingDeg, pitchDeg: 0, rollDeg: 0 }
    }
  }

  /** The wheel over a body takes it nearer or further, a tenth a notch; elsewhere it does what it
   * did (see onReferenceWheel). */
  private onBodyWheel(event: WheelEvent): void {
    if (this.canvasMode() !== "body" || this.ufoElement.playbackState === "playing") return
    const ndc = this.ndcOf(event)
    const editor = this.bodyEditor
    const id = ndc && editor ? this.sceneElement.pickPlacedBodyAt(ndc.x, ndc.y) : undefined
    if (!id || !editor) return
    event.preventDefault()
    editor.show(id)
    editor.scaleDistance(Math.exp(Math.sign(event.deltaY) * 0.1))
  }

  /** The selected decor object, when the mouse may handle it: not while the observer is inside it,
   * where the picture is its inside. */
  private editableDecor(): DecorObject | undefined {
    if (this.currentDecorId === this.deselectedDecorId) return undefined
    const decor = this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId)
    return decor && decor.observerSide === undefined ? decor : undefined
  }

  /** The decor object a click again on it deselected: still the one the Environment fields describe (the list always shows one), but no
   * longer framed nor moved, on the canvas or by the arrows. Selecting any object again, this one included, clears it (see selectDecor). */
  private deselectedDecorId?: string

  /** Deselects the decor object framed on the canvas (see deselectedDecorId). */
  /** Picks a window of the selected building, or takes back the one picked: what its Window fields show, framed on the picture. */
  private toggleWindow(window: { decorId: string, place: FacadeWindowPlace }): void {
    const picked = this.pickedWindow
    this.pickedWindow = picked?.decorId === window.decorId && FacadeWindows.same(picked.place, window.place) ? undefined : window
    this.decorParameterForm.sync(true)
    this.ufoElement.refresh()
  }

  private deselectDecor(): void {
    this.pickedWindow = undefined
    this.deselectedDecorId = this.currentDecorId
    this.syncCanvasMode()
    this.ufoElement.refresh()
  }

  /**
   * The selected decor object's own box as the picture draws it, in canvas pixels: its edges bent as the projection bends the object
   * (a wide field's), and its handles on the box itself rather than on the corners of an upright rectangle round it. None, and the
   * rectangle of decorCanvasBounds instead, when the box is too small on the picture for its handles to stay apart, or partly behind
   * the eye.
   */
  private decorCanvasOutline(): CanvasFrameOutline | undefined {
    const decor = this.editableDecor()
    const frame = decor && this.sceneElement.decorScreenFrame?.(decor.id)
    if (!frame) return undefined
    const canvas = this.ufoElement.canvasElement
    const toCanvas = (point: { ndcX: number, ndcY: number }) => ({ x: (point.ndcX + 1) / 2 * canvas.width, y: (1 - point.ndcY) / 2 * canvas.height })
    const edges = frame.edges.map(edge => ({ points: edge.points.map(toCanvas), hidden: edge.hidden }))
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const edge of edges) for (const point of edge.points) {
      minX = Math.min(minX, point.x)
      maxX = Math.max(maxX, point.x)
      minY = Math.min(minY, point.y)
      maxY = Math.max(maxY, point.y)
    }
    if (maxX - minX < MIN_BODY_FRAME_PX || maxY - minY < MIN_BODY_FRAME_PX) return undefined
    const handles = {} as Record<HandleId, { x: number; y: number }>
    for (const [id, point] of Object.entries(frame.handles)) handles[id as HandleId] = toCanvas(point)
    handles.rotate = { x: handles.n.x, y: Math.min(minY, handles.n.y) - ROTATE_HANDLE_OFFSET }
    return { edges, handles }
  }

  /** Where the handles of a frame stand, in canvas pixels: on the box when it has its own (see FrameTarget.handlePoints), else round
   * the upright rectangle. */
  private frameHandlePoints(target: FrameTarget, bounds: ShapeBounds): Record<HandleId, { x: number; y: number }> {
    return target.handlePoints?.() ?? ShapeHandles.handlePointsFor({ bounds, angle: 0 })
  }

  /** The frame the selected decor object covers on the canvas, in canvas pixels. */
  private decorCanvasBounds(): ShapeBounds | undefined {
    const decor = this.editableDecor()
    return decor ? this.canvasBoundsOf(this.sceneElement.decorScreenBox(decor.id)) : undefined
  }

  /** The selected decor object framed with the shapes' own handles, as a body is: corners to size
   * it as a whole, sides to stretch it level, top and bottom to raise it, the stem to turn it. */
  private readonly paintDecorOverlay = (renderer: CanvasRenderer): void => {
    const outline = this.decorCanvasOutline()
    if (outline) renderer.paintFrameOutline(outline.edges, outline.handles)
    else {
      const bounds = this.decorCanvasBounds()
      if (bounds) renderer.paintGroupHandles(bounds)
    }
    // The window its Interior fields show, framed on the building (a witness's own building too, seen from another's window).
    const decor = this.ufoElement.sighting.decor.find(d => d.id === this.currentDecorId)
    if (!decor || !DecorSystem.hasSettableWindows(decor) || this.pickedWindow?.decorId !== decor.id) return
    const quad = this.sceneElement.windowScreenQuad(decor.id, this.windowShownIn(decor))
    const canvas = this.ufoElement.canvasElement
    if (quad) renderer.paintWindowFrame(quad.map(point => ({ x: (point.x + 1) / 2 * canvas.width, y: (1 - point.y) / 2 * canvas.height })))
  }

  /** What a size field states, or else what the object is drawn at (its placeholder). */
  /**
   * Whether a press at this point takes the selected decor object, to carry it: on the object itself, or
   * anywhere in the frame drawn round it that no other object covers. The frame is what the author sees as "the
   * object", and a tree is a thin trunk and a cone inside it: a press in its corner finds the ground behind, which
   * is itself an object here (a terrace), and used to turn the view instead of carrying the tree. Another object
   * in front of it (a nearer tree) still takes the press, as it would be selected by it.
   */
  /**
   * What a press does to the selected decor object, from the key held with it: nothing held carries it
   * over the ground; Shift only east-west, Alt only north-south, Ctrl only up and down; Cmd (or two keys
   * at once) is not for the object at all, the press then turns the view as over bare ground — which is
   * also what lets the view be turned from over a forest, where every press lands on a tree.
   */
  private decorMoveAxis(event: { shiftKey: boolean, ctrlKey: boolean, altKey: boolean, metaKey: boolean }): DecorMoveAxis | undefined {
    if (event.metaKey) return undefined
    const held = [event.shiftKey, event.altKey, event.ctrlKey].filter(Boolean).length
    if (held > 1) return undefined
    if (event.shiftKey) return "east"
    if (event.altKey) return "north"
    if (event.ctrlKey) return "up"
    return "ground"
  }

  private grabsDecor(event: PointerEvent, point: { x: number, y: number }, decor: DecorObject): boolean {
    const picked = this.pickDecorAt(event)
    if (picked === decor.id) return true
    const frame = this.decorCanvasBounds()
    const inFrame = frame !== undefined && point.x >= frame.x && point.x <= frame.x + frame.width && point.y >= frame.y && point.y <= frame.y + frame.height
    if (!inFrame) return false
    return picked === undefined || this.ufoElement.sighting.decor.find(candidate => candidate.id === picked)?.kind === "terrace"
  }

  /**
   * Starts a manipulation of the selected decor object when the press is on it: a handle sizes or
   * turns it (see beginFrameDrag), the object itself is carried across the ground. A press anywhere
   * else is not taken (false), and turns the view or selects as it always did — which is also why
   * only the SELECTED object is carried: a tree line must still let the view be turned from over it.
   */
  private beginDecorDrag(event: PointerEvent, point: { x: number; y: number }, axis: DecorMoveAxis): boolean {
    const decor = this.editableDecor()
    if (!decor) return false
    if (this.beginFrameDrag(this.decorFrame, point)) return true
    // A shape is painted over the scenery: a press on one in front of the selected object is for the shape, as the pointer says.
    if (this.ufoElement.shapeAt(point.x, point.y, EMPTY_SOURCE_IDS)) return false
    if (!this.grabsDecor(event, point, decor)) return false
    const ndc = this.ndcOf(event)
    const start = DecorBase.viewOf(this.placedByAuthor(decor), this.ufoElement.currentTime)
    const grabHeightM = ndc ? this.sceneElement.decorGrabHeightAt?.(decor.id, ndc.x, ndc.y) ?? 0 : 0
    const ground = ndc && this.sceneElement.decorGroundPointAt(decor.id, ndc.x, ndc.y, grabHeightM)
    if (!ndc || !ground) return false
    this.dragState = {
      kind: "decor-move", id: decor.id, startGround: ground, grabHeightM, axis,
      startAltitudeM: start.altitudeM, startNdcY: ndc.y,
      metresPerNdcY: this.sceneElement.decorMetresPerNdcY?.(decor.id) ?? 0,
      startEastM: start.eastM, startNorthM: start.northM
    }
    // A click on one of its windows picks that window, and on the window picked takes it back; a click elsewhere on it deselects it.
    const window = this.sceneElement.pickFacadeWindowAt(ndc.x, ndc.y)
    const onWindow = window?.decorId === decor.id ? window : undefined
    this.pressOnSelected = { x: event.clientX, y: event.clientY, deselect: () => onWindow ? this.toggleWindow(onWindow) : this.deselectDecor() }
    this.setCanvasCursor("move")
    this.startDragListening()
    return true
  }

  private onDecorMovePointerMove(event: PointerEvent): void {
    const drag = this.dragState
    if (drag?.kind !== "decor-move") return
    const ndc = this.ndcOf(event)
    if (!ndc) return
    const ground = this.sceneElement.decorGroundPointAt(drag.id, ndc.x, ndc.y, drag.grabHeightM)
    if (!ground && drag.axis !== "up") return
    // x is east and z is south: the ground moved by the pointer, from where it was grabbed.
    this.commitDecorBase(view => {
      if (ground && (drag.axis === "ground" || drag.axis === "east")) view.eastM = this.roundedMeters(drag.startEastM + ground.x - drag.startGround.x)
      if (ground && (drag.axis === "ground" || drag.axis === "north")) view.northM = this.roundedMeters(drag.startNorthM - (ground.z - drag.startGround.z))
      if (drag.axis === "up") view.altitudeM = this.roundedMeters(drag.startAltitudeM + (ndc.y - drag.startNdcY) * drag.metresPerNdcY)
    }, "eastM")
  }

  private beginCameraDrag(startPointer: { x: number; y: number }, pressedDecorId?: string, pressedBodyId?: string): void {
    this.cameraDragState = {
      pressedDecorId,
      pressedBodyId,
      moved: false,
      startPointer,
      startHeadingDeg: this.numberOrUndefined(this.headingInput.value) ?? 0,
      startPitchDeg: this.numberOrUndefined(this.pitchInput.value) ?? 0
    }
    // The compass and the degrees come only once the drag turns the view (see showOrientation). Inside a building or a vehicle too,
    // the drag turns the pose's heading and pitch, which orient the gaze there (see SceneRenderer.updateDecorAnchoring).
    // The only drag whose cursor differs from the hover cursor that led to it: hovering empty
    // canvas offers the landscape to grab ("pan"), pressing actually closes the hand on it.
    this.setCanvasCursor("panning")
    this.startDragListening()
  }

  /** Whether the recording observer is currently positioned inside a decor object — see
   * DecorObject.observerSide's own doc comment. Mirrors SceneRenderer.updateDecorAnchoring's own
   * `inhabited` lookup exactly (same canHoldObserver gate) so this always agrees with which view
   * is actually being rendered. */
  private isObserverInsideDecor(): boolean {
    return this.ufoElement.sighting.decor.some(d => d.observerSide !== undefined && canHoldObserver(d.kind))
  }

  /** Whether the witness sits in a vehicle: their seat is where they stay, so the arrows that step in a building's room do not move
   * them, while their gaze follows the track's heading and pitch as anyone's does. */
  private isObserverInVehicle(): boolean {
    return this.ufoElement.sighting.decor.some(d => d.observerSide !== undefined && canHoldObserver(d.kind) && d.kind !== "building")
  }


  /** Shared by beginDrag/beginCameraDrag — document-level (not canvas-level, and not
   * Element.setPointerCapture) so a drag ends correctly even if the pointer leaves the canvas or
   * window before release, without depending on setPointerCapture's availability. */
  private startDragListening(): void {
    document.addEventListener("pointermove", this.handleDragPointerMove)
    document.addEventListener("pointerup", this.handleDragPointerUp)
    document.addEventListener("pointercancel", this.handleDragPointerCancel)
  }

  private onDragPointerMove(event: PointerEvent): void {
    if (this.referenceDragState) {
      this.onReferenceDragPointerMove(event)
      return
    }
    if (this.dragState?.kind === "body") {
      this.onBodyDragPointerMove(event)
      return
    }
    if (this.dragState?.kind === "frame-resize" || this.dragState?.kind === "frame-rotate") {
      this.onFrameDragPointerMove(event)
      return
    }
    if (this.dragState?.kind === "decor-move") {
      this.onDecorMovePointerMove(event)
      return
    }
    if (this.cameraDragState) {
      this.onCameraDragPointerMove(event)
      return
    }
    if (!this.dragState) return
    const point = this.canvasPointFromEvent(event)
    if (!point) return
    const t = this.ufoElement.currentTime
    // Writes straight through, spreading each original shape's appearance fields unchanged —
    // never routes through applyAppearanceAtPlayhead/buildAppearanceShape, so a
    // move/resize/rotate can't accidentally touch color/transparency/halo/preset.
    if (this.dragState.kind === "move") {
      const { sources, startPointer } = this.dragState
      const dx = point.x - startPointer.x
      const dy = point.y - startPointer.y
      const shapes = sources.map(({ sourceId, original }) => ({
        sourceId,
        shape: { ...original, bounds: { ...original.bounds, x: original.bounds.x + dx, y: original.bounds.y + dy } }
      }))
      this.commitShapes(t, shapes)
    } else if (this.dragState.kind === "group-resize") {
      const { group, handle } = this.dragState
      this.commitShapes(t, group.resize(handle, point))
    } else if (this.dragState.kind === "group-rotate") {
      const { group, startPointer } = this.dragState
      this.commitShapes(t, group.rotate(point, startPointer))
    } else if (this.dragState.kind === "vertex") {
      const { sourceId, original, vertexIndex } = this.dragState
      const shape = ShapeHandles.moveVertex(original, vertexIndex, point)
      this.commitShapes(t, [{ sourceId, shape }])
    } else {
      const { kind, sourceId, original, handle } = this.dragState
      const shape = kind === "resize" ? ShapeHandles.resizeShape(original, handle, point) : ShapeHandles.rotateShape(original, point)
      this.commitShapes(t, [{ sourceId, shape }])
    }
    this.ufoElement.refresh()
  }

  private onCameraDragPointerMove(event: PointerEvent): void {
    if (!this.cameraDragState) return
    const point = this.canvasPointFromEvent(event)
    if (!point) return
    const { startPointer, startHeadingDeg, startPitchDeg } = this.cameraDragState
    // A click's own jitter must not turn the view, or clicking a building would nudge the heading.
    if (!this.cameraDragState.moved) {
      if (Math.hypot(point.x - startPointer.x, point.y - startPointer.y) < CAMERA_DRAG_CLICK_TOLERANCE_PX) return
      this.cameraDragState.moved = true
    }
    // Computed from the fixed drag-start reference every time, not incrementally frame-to-frame —
    // see cameraDragState's own doc comment on why (avoids drift and misbehaving at the 360->0
    // heading wrap). Left/right drags the view right/left (a "grab the sky and pan it" feel);
    // up/down looks up/down, matching pitchDeg's own "positive = above horizontal" convention.
    const headingDeg = startHeadingDeg + (point.x - startPointer.x) * CAMERA_DRAG_DEG_PER_PX
    const pitchDeg = Math.max(-90, Math.min(90, startPitchDeg - (point.y - startPointer.y) * CAMERA_DRAG_DEG_PER_PX))
    // Feeds the same field-parsing path updateObserver() already uses for typed input —
    // wrapDegrees() (called from within updateObserver) both normalizes headingDeg into [0,360)
    // and reflects that back into headingInput.value, so an unwrapped/out-of-range intermediate
    // value here (e.g. 372, or -15) is exactly as valid an input as anything a user could type.
    // A tenth of a degree is about a pixel across this canvas, and the drag recomputes from its own
    // fixed start reference every move (see above), so rounding what is shown cannot accumulate.
    this.headingInput.value = String(this.rounded(headingDeg))
    this.pitchInput.value = String(this.rounded(pitchDeg))
    this.updateObserver()
    if (this.rounded(headingDeg) !== this.rounded(startHeadingDeg)) this.cameraDragState.headingTurned = true
    if (this.rounded(pitchDeg) !== this.rounded(startPitchDeg)) this.cameraDragState.pitchTurned = true
    this.showOrientation(this.cameraDragState.headingTurned ? headingDeg : undefined, this.cameraDragState.pitchTurned ? pitchDeg : undefined)
    // Alt held: the view of this instant alone (see ObserverKeyframe.viewOnly), the camera's turn to and from it left out of the picture —
    // a pose drawn over a camera whipped round between keys a tenth of a second apart smeared the whole scene. Let go: a key like any other.
    this.showViewDragHint(event.altKey)
    const track = this.ufoElement.sighting.observerTrack
    const t = this.ufoElement.currentTime
    const key = track.allKeyframes.find(keyframe => keyframe.t === t)
    if (key && (key.viewOnly === true) !== event.altKey) {
      track.setViewOnly(t, event.altKey)
      this.ufoElement.refresh()
    }
  }

  /** From this long a pose, s, what Alt does to a view turned by a drag is said (see showViewDragHint). */
  private static readonly TRAILING_EXPOSURE_S = 1

  /**
   * Says over the scene, while its view is turned by a drag, what Alt does to the key the drag sets (see ObserverKeyframe.viewOnly): the one
   * thing about the gesture that nothing else on the screen tells. Only through a device whose shutter stays open long enough for the turn
   * to show on its picture: an eye, or a snapshot, has no trail to leave out. `altKey` undefined takes the saying away, at the end of the drag.
   */
  private showViewDragHint(altKey: boolean | undefined): void {
    const hint = this.shadow.getElementById("view-drag-hint")
    if (!hint) return
    const sighting = this.ufoElement.sighting
    const t = this.ufoElement.currentTime
    const trails = sighting.instrumentAt(t).category !== "eye" && (sighting.exposureAt(t) ?? 0) >= SightingEditorElement.TRAILING_EXPOSURE_S
    hint.hidden = altKey === undefined || !trails
    if (altKey === undefined || !trails) return
    hint.textContent = altKey ? this.messages.viewDragHintHeld : this.messages.viewDragHint
    hint.toggleAttribute("data-held", altKey)
  }

  private endDrag(): void {
    if (this.referenceDragState) {
      this.endReferenceDrag()
      return
    }
    if (!this.dragState && !this.cameraDragState) return
    const viewTurned = this.cameraDragState !== undefined
    this.showViewDragHint(undefined)
    this.dragState = undefined
    this.cameraDragState = undefined
    // Back to what the fields alone show: the compass while the heading is being typed, the horizon while the tilt is (see refreshSceneField).
    if (viewTurned) this.refreshSceneField()
    // Back to whatever the pointer was over before the drag started (see hoverCursor) — the next
    // real pointermove re-tests it properly, but a release with no move at all must not leave the
    // drag's own cursor behind (a grabbing hand over a landscape nobody is dragging any more).
    this.setCanvasCursor(this.hoverCursor)
    document.removeEventListener("pointermove", this.handleDragPointerMove)
    document.removeEventListener("pointerup", this.handleDragPointerUp)
    document.removeEventListener("pointercancel", this.handleDragPointerCancel)
  }

  /**
   * What the arrow keys move: only what is selected on the canvas, which is what the open group shows framed or with its handles (see
   * canvasMode) — the shapes selected in the Phenomenon group, the decor object framed in the Environment group, the body framed in the
   * Bodies part — and the observer when nothing is. A picture being lined up is not moved by them, nor is anything else under it.
   */
  private arrowKeyTarget(): "shapes" | "decor" | "body" | "observer" | undefined {
    switch (this.canvasMode()) {
      case "picture":
        return undefined
      case "shape":
        return this.selectedMembers().length > 0 ? "shapes" : "observer"
      case "decor":
        return "decor" // canvasMode says "decor" only while one is selected (see editableDecor)
      case "body":
        return this.selectedBodyId() !== undefined ? "body" : "observer"
      default:
        return "observer"
    }
  }

  /**
   * The arrows carry the selected decor object over the ground, as the view sees it: up away from the observer along their heading, down
   * back towards them, left and right sideways, a stride a press (tenfold with Shift) — written as a drag of it writes (see
   * onDecorMovePointerMove), so that an undo takes it back.
   */
  private moveSelectedDecor(event: KeyboardEvent): void {
    event.preventDefault() // arrow keys otherwise scroll the page
    if (this.isRecording || this.ufoElement.playbackState === "playing" || !this.editableDecor()) return
    const stepM = WALK_STEP_M * (event.shiftKey ? STEP_SHIFT_FACTOR : 1)
    const heading = (this.numberOrUndefined(this.headingInput.value) ?? 0) * Math.PI / 180
    const forward = event.key === "ArrowUp" ? stepM : event.key === "ArrowDown" ? -stepM : 0
    const right = event.key === "ArrowRight" ? stepM : event.key === "ArrowLeft" ? -stepM : 0
    const east = Math.sin(heading) * forward + Math.cos(heading) * right
    const north = Math.cos(heading) * forward - Math.sin(heading) * right
    this.commitDecorBase(view => {
      view.eastM = this.roundedMeters(Number(view.eastM ?? 0) + east)
      view.northM = this.roundedMeters(Number(view.northM ?? 0) + north)
    }, "eastM")
  }

  /** The arrows turn the selected body round the observer (left, right) and raise or lower it in their sky (up, down), a degree a press
   * (tenfold with Shift) — the direction a drag of it changes (see onBodyDragPointerMove), written the same way. */
  private moveSelectedBody(event: KeyboardEvent): void {
    event.preventDefault() // arrow keys otherwise scroll the page
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    const reading = this.bodyEditor?.readingNow()
    if (!reading) return
    const stepDeg = BODY_KEY_STEP_DEG * (event.shiftKey ? STEP_SHIFT_FACTOR : 1)
    const turn = event.key === "ArrowRight" ? stepDeg : event.key === "ArrowLeft" ? -stepDeg : 0
    const rise = event.key === "ArrowUp" ? stepDeg : event.key === "ArrowDown" ? -stepDeg : 0
    this.bodyEditor?.dragTo(reading.azimuthDeg + turn, reading.altitudeDeg + rise)
  }

  /**
   * The arrows walk the observer through the scene, as a game does: up a step forward along their heading, down a step back, left and right a
   * turn. Written into the place and the heading as typing them would (see updateObserver), so it is the recording's own pose that moves, at the
   * playhead, and an undo takes it back. Not while playing or recording, nor from a car, whose seat is fixed. In a room, a step is taken
   * within its walls (see walkOrTurnInRoom).
   */
  private walkOrTurn(event: KeyboardEvent): void {
    event.preventDefault() // arrow keys otherwise scroll the page
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    const factor = event.shiftKey ? STEP_SHIFT_FACTOR : 1
    const headingDeg = this.numberOrUndefined(this.headingInput.value) ?? 0
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      this.headingInput.value = String(this.rounded(headingDeg + (event.key === "ArrowRight" ? 1 : -1) * TURN_STEP_DEG * factor))
      this.updateObserver()
      return
    }
    // A seat is where the witness stays: up and down step only in a building's room.
    if (this.isObserverInVehicle()) return
    if (this.isObserverInsideDecor()) {
      this.stepInRoom(event, headingDeg)
      return
    }
    const lat = this.numberOrUndefined(this.latInput.value)
    const lng = this.numberOrUndefined(this.lngInput.value)
    if (lat === undefined || lng === undefined) return
    const stepM = (event.key === "ArrowUp" ? 1 : -1) * WALK_STEP_M * factor
    const heading = headingDeg * Math.PI / 180
    const to = localMetersToGeo(Math.sin(heading) * stepM, -Math.cos(heading) * stepM, lat, lng)
    this.latInput.value = to.lat.toFixed(7)
    this.lngInput.value = to.lng.toFixed(7)
    const from = this.plantingCentre()
    this.updateObserver()
    this.keepDecorInPlace(from, this.plantingCentre())
    // A step is more of the same ground, not another place: see SurroundingsPlanter.walked.
    this.surroundings.walked(to.lat, to.lng, headingDeg)
  }

  /**
   * Up and down in the room of the window the witness stands at: a step where they look (`headingDeg`, the track's own), written where they
   * stand (see DecorObject.observerStand), within the room's walls. Left and right turn them as outdoors (see walkOrTurn).
   */
  private stepInRoom(event: KeyboardEvent, headingDeg: number): void {
    const building = this.witnessBuilding()
    if (!building) return
    const factor = event.shiftKey ? STEP_SHIFT_FACTOR : 1
    const windowHeadingDeg = DecorSystem.occupantView(building, resolveDecorPlacementAt(building, this.ufoElement.currentTime).headingDeg).headingDeg
    const stand = DecorSystem.stepInRoom(building, headingDeg - windowHeadingDeg, (event.key === "ArrowUp" ? 1 : -1) * SightingEditorElement.ROOM_STEP_M * factor)
    if (!stand) return
    const round = (value: number) => Math.round(value * 100) / 100
    const sighting = this.ufoElement.sighting
    sighting.decor = DecorEdits.map(sighting.decor, object => object === building ? { ...object, observerStand: { acrossM: round(stand.acrossM), backM: round(stand.backM) } } : object)
    this.ufoElement.refresh()
    this.dispatchEvent(new CustomEvent("sightingchange"))
  }

  /** A step in a room, metres: a short one, since a room is a few steps across. */
  private static readonly ROOM_STEP_M = 0.25

  /**
   * The decor stands in the world, not round the observer, but is measured from where the recording sets off: moved from `from` to `to` (a walk
   * that moves where it sets off), every object is moved back by as much, which leaves each where it stood. Nothing when where it sets off stays.
   */
  private keepDecorInPlace(from: { lat: number, lng: number } | undefined, to: { lat: number, lng: number } | undefined): void {
    if (!from || !to) return
    const moved = geoToLocalMeters(to.lat, to.lng, from.lat, from.lng)
    const east = moved.x
    const north = -moved.z
    if (Math.hypot(east, north) < 1e-6) return
    const back = (value: number, by: number) => Math.round((value - by) * 1000) / 1000
    const sighting = this.ufoElement.sighting
    const shift = (p: { eastM: number, northM: number }) => ({ eastM: back(p.eastM, east), northM: back(p.northM, north) })
    const rebase = (object: DecorObject): DecorObject => ({
      ...object, ...shift(object),
      ...(object.localEdit && { localEdit: { ...object.localEdit, ...shift(object.localEdit) } }),
      ...(object.historicalCorrection?.surveyPosition && { historicalCorrection: {
        ...object.historicalCorrection, surveyPosition: shift(object.historicalCorrection.surveyPosition)
      } }),
      ...(object.track ? { track: object.track.map(keyframe => ({ ...keyframe, eastM: back(keyframe.eastM, east), northM: back(keyframe.northM, north) })) } : {})
    })
    sighting.decor = sighting.decor.map(rebase)
    sighting.decorRemovals = sighting.decorRemovals?.map(rebase)
    this.ufoElement.refresh()
  }

  /** Arrow keys nudge the selected shape's position; Shift+arrow resizes it instead — the
   * keyboard equivalent of dragging the body vs. a resize handle. Resize is center-anchored (grows/
   * shrinks both edges equally) rather than keeping one edge fixed: with no handle actually being
   * dragged there's no natural "which edge stays put" to mirror, and growing from the center reads
   * as the more predictable default for a symmetric shape. Same guards as every other shape edit
   * (no-op while recording or playing) and writes through addKeyframe at the current playhead,
   * exactly like a pointer drag would. */
  /** Applies the same plain-move or shift-resize delta this method already computes for one
   * shape's bounds to a whole ShapeBounds — shared by the single-shape and group-nudge branches
   * below (the group branch applies it to the group's own shared bbox, then scales every member
   * to match, via ShapeGroup — see moveOrResizeSelectedShapes). */
  private nudgeBounds(bounds: ShapeBounds, event: KeyboardEvent): ShapeBounds {
    const next: ShapeBounds = { ...bounds }
    if (event.shiftKey) {
      switch (event.key) {
        case "ArrowLeft":
          next.width = Math.max(MIN_SHAPE_SIZE, next.width - ARROW_KEY_STEP_PX)
          break
        case "ArrowRight":
          next.width += ARROW_KEY_STEP_PX
          break
        case "ArrowUp":
          next.height = Math.max(MIN_SHAPE_SIZE, next.height - ARROW_KEY_STEP_PX)
          break
        case "ArrowDown":
          next.height += ARROW_KEY_STEP_PX
          break
      }
      next.x -= (next.width - bounds.width) / 2
      next.y -= (next.height - bounds.height) / 2
    } else {
      switch (event.key) {
        case "ArrowLeft":
          next.x -= ARROW_KEY_STEP_PX
          break
        case "ArrowRight":
          next.x += ARROW_KEY_STEP_PX
          break
        case "ArrowUp":
          next.y -= ARROW_KEY_STEP_PX
          break
        case "ArrowDown":
          next.y += ARROW_KEY_STEP_PX
          break
      }
    }
    return next
  }

  /** Arrow keys nudge the selection's position; Shift+arrow resizes it instead — the keyboard
   * equivalent of dragging the body vs. a resize handle. Resize is center-anchored (grows/shrinks
   * both edges equally) rather than keeping one edge fixed: with no handle actually being dragged
   * there's no natural "which edge stays put" to mirror, and growing from the center reads as the
   * more predictable default for a symmetric shape (or, for a multi-selection, the group as a
   * whole). Same guards as every other shape edit (no-op while recording or playing) and writes
   * through addKeyframe at the current playhead, exactly like a pointer drag would. A single
   * selected shape is just the size-1 case of the same group-bounds math. */
  private moveOrResizeSelectedShapes(event: KeyboardEvent): void {
    if (this.isRecording || this.ufoElement.playbackState === "playing") return
    const t = this.ufoElement.currentTime
    const members = this.selectedMembers()
    if (members.length === 0) return
    event.preventDefault() // arrow keys otherwise scroll the page
    if (members.length === 1) {
      const { sourceId, shape } = members[0]
      // Writes straight through, spreading the original shape's appearance fields unchanged —
      // same reasoning as onDragPointerMove's own identical comment.
      this.commitShapes(t, [{ sourceId, shape: { ...shape, bounds: this.nudgeBounds(shape.bounds, event) } }])
    } else {
      const group = new ShapeGroup(members)
      const target = this.nudgeBounds(group.bounds(), event)
      this.commitShapes(t, group.scaleTo(target))
    }
    this.ufoElement.refresh()
  }

  /** Points the canvas's own `data-cursor` at whatever the pointer is over, so the cursor itself
   * advertises what a press would do there (move a shape, resize/rotate it, drag a vertex, pan
   * the view, ...) before the user commits to it. The stylesheet owns the actual cursor shapes —
   * this only ever names the target (see CanvasCursor). Skipped while recording (the whole canvas
   * is a drawing surface then, cursor already set once by toggleRecording) and for a drag's whole
   * duration (see hoverCursor). */
  private updateHoverCursor(event: PointerEvent): void {
    if (this.isRecording || this.dragState || this.cameraDragState) return
    this.hoverCursor = this.hoverCursorAt(event)
    this.setCanvasCursor(this.hoverCursor)
  }

  /**
   * What a pointerdown at this event's position would actually start — deliberately mirrors
   * onPointerDown's own hit-testing order and guards step for step (group handles before single-
   * shape ones, vertices before the bounding box they sit on, shapes before decor, decor before
   * the landscape behind it), since a cursor that promises an interaction the press then doesn't
   * deliver is worse than no cursor at all. While playing, every edit is refused (onPointerDown
   * returns early) and only selection remains, hence "select" rather than move/resize/rotate.
   */
  private hoverCursorAt(event: PointerEvent): CanvasCursor | undefined {
    const point = this.canvasPointFromEvent(event)
    if (!point) return undefined
    const mode = this.canvasMode()
    const timeline = this.ufoElement.sighting.timeline
    const t = this.ufoElement.currentTime
    const editable = this.ufoElement.playbackState !== "playing"
    if (mode === "picture") return editable ? "pan" : undefined
    if (mode === "body") {
      const bounds = editable ? this.bodyCanvasBounds() : undefined
      const handle = bounds && ShapeHandles.hitTestHandle({ bounds, angle: 0 }, point)
      if (handle) return this.cursorForHandle(handle, 0)
      const ndc = this.ndcOf(event)
      const over = ndc && this.bodyEditor ? this.sceneElement.pickPlacedBodyAt(ndc.x, ndc.y) : undefined
      return editable && over ? "move" : editable ? "pan" : undefined
    }
    if (mode === "decor" && editable && this.decorMoveAxis(event)) {
      const bounds = this.decorCanvasBounds()
      const handle = bounds && ShapeHandles.hitTestPoints(this.frameHandlePoints(this.decorFrame, bounds), point)
      if (handle) return this.cursorForHandle(handle, 0)
      const selected = this.editableDecor()
      if (selected && !this.ufoElement.shapeAt(point.x, point.y, EMPTY_SOURCE_IDS) && this.grabsDecor(event, point, selected)) return "move"
    }
    const shapeMode = mode === "shape"
    if (editable && shapeMode) {
      if (this.selectedSourceIds.size > 1) {
        const handle = ShapeHandles.hitTestHandle({ bounds: new ShapeGroup(this.selectedMembers()).bounds(), angle: 0 }, point)
        // The group's own bounding box is never rotated (see ShapeHandles.groupBoundsFor), so its
        // handles resize along plain screen axes whatever its members' individual angles are.
        if (handle) return this.cursorForHandle(handle, 0)
      } else if (this.selectedSourceIds.has(this.currentSourceId)) {
        const selected = timeline.getInterpolatedShapeAt(t, this.currentSourceId)
        if (selected?.kind === "polygon" && ShapeHandles.hitTestVertex(selected, point) !== undefined) return "vertex"
        const handle = selected && ShapeHandles.hitTestHandle(selected, point)
        if (selected && handle) return this.cursorForHandle(handle, selected.angle)
      }
    }
    if (timeline.hitTest(t, point.x, point.y)) return editable && shapeMode ? "move" : "select"
    // Over decor the view still turns by dragging (see the canvas's pointerdown), and a click still
    // selects it: the hand says the first, as it does over bare ground.
    if (this.pickDecorAt(event) !== undefined) return editable ? "pan" : "select"
    return editable ? "pan" : undefined
  }

  private cursorForHandle(handle: HandleId, angle: number): CanvasCursor {
    return handle === "rotate" ? "rotate" : `resize-${ShapeHandles.resizeAxisFor(handle, angle)}`
  }

  /** Writes (or clears) the canvas's `data-cursor` — the single place this component touches the
   * cursor at all, so every cursor it can show is declared in one CSS block rather than scattered
   * across inline styles. */
  private setCanvasCursor(cursor: CanvasCursor | undefined): void {
    const canvas = this.ufoElement.canvasElement
    if (cursor) canvas.dataset.cursor = cursor
    else delete canvas.dataset.cursor
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.isRecording) {
      this.updateHoverCursor(event)
      return
    }
    const canvas = this.ufoElement.canvasElement
    const rect = canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    this.recorder?.onPointerMove(x, y)
    this.ufoElement.renderer.clear(canvas.width, canvas.height)
    this.ufoElement.renderer.paintShape(
      moveShapeTo(this.buildPrototype({ x: 0, y: 0, width: DEFAULT_SHAPE_SIZE.width, height: DEFAULT_SHAPE_SIZE.height }), x, y)
    )
  }

  /** Converts a pointer event's CSS-pixel position into the canvas's fixed internal 640x360
   * drawing space (where Shape.bounds/hitTest/hitTestHandle operate), correcting for the
   * canvas being displayed responsively at a different CSS size — unlike onPointerMove's
   * recording-drag math above, which doesn't correct for this (pre-existing, left as is). */
  private canvasPointFromEvent(event: MouseEvent): { x: number; y: number } | undefined {
    const canvas = this.ufoElement.canvasElement
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return undefined
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height
    }
  }
}

/** Which message heads each group of the draft report — see showNarrativeReport. */
const BASIS_HEADINGS = {
  // A draft measures nothing and establishes nothing: what it may say was measured or established, it read in the account, as
  // anything stated. Nor does it fit anything: a drafter has no hypothesis to turn a knob for, and says "assumed" instead.
  established: "narrativeStated",
  measured: "narrativeStated",
  stated: "narrativeStated",
  derived: "narrativeDerived",
  assumed: "narrativeAssumed",
  fitted: "narrativeAssumed"
} as const satisfies Record<Basis, keyof SightingEditorMessages>

/** What a part of the Sky group made from a kind edits with (see SightingEditorElement.buildSkyParts). */
interface SkyPartEditor {
  sync(): void
  refresh(): void
  setTime?(t: number): void
  setLanguage(language: string): Promise<void>
}

/** A part of the Sky group made from a kind of the registry (see SightingEditorElement.buildSkyParts). */
interface SkyPart {
  key: string
  id: string
  category: "interpretation" | "skyEvent"
  /** The kind it was made from: another one under the same key (a module replaced) makes another part. */
  kind: object
  /** What its tab is called, in the editor's language (see nameSkyPart). */
  titles: MessageCatalog<{ title: string }>
  create(): Promise<(container: HTMLElement) => SkyPartEditor>
  tab: HTMLButtonElement
  label: HTMLElement
  panel: HTMLElement
  editor?: SkyPartEditor
  loading?: Promise<SkyPartEditor>
}

export const ELEMENT_NAME = "rr0-sighting-editor"

export function register(): void {
  registerDateInput()
  registerPositionInput()
  registerInputFile()
  registerPopoverPicker()
  registerProviderSettings()
  registerDurationInput()
  registerUfo()
  if (!customElements.get(ELEMENT_NAME)) {
    customElements.define(ELEMENT_NAME, SightingEditorElement)
  }
}
