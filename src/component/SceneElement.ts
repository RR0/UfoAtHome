import { LongPress } from "./LongPress.js"
import type { MissingDecor } from "../render3d/terrain/LiveScenery.js"
import { DecorRoads } from "../engine/model/DecorRoads.js"
import type { StatedRoad } from "../engine/model/Road.js"
import type { RoadWay } from "../render3d/terrain/RoadProvider.js"
import { VariantTransform, type VariantParameters } from "../engine/witness/VariantTransform.js"
import { QuantityElement } from "./QuantityElement.js"
import { FormatVersion } from "../engine/persistence/FormatVersion.js"
import { RoadGrade } from "../engine/place/RoadGrade.js"
import type { AircraftKind } from "../engine/traffic/AircraftModels.js"
import { resolveCloudLayers } from "../engine/model/CloudLayer.js"
import type { CloudRendering } from "../render3d/LayeredCloudSystem.js"
import { cloudOffsetAt, cloudPrerollAt } from "../render3d/CloudMotion.js"
import { html, css } from "./sceneTemplate.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"
import { UfoElement, registerUfo, UFO_ELEMENT_NAME, OBSERVER_MAP_ATTRIBUTE, MILESTONES_ATTRIBUTE, MINIFIED_ATTRIBUTE, MINIFIED_RESET_EVENT } from "./UfoElement.js"
import { SceneRenderer } from "../render3d/SceneRenderer.js"
import { SeekPreview } from "./SeekPreview.js"
import type { PreviewableScene } from "./SeekPreview.js"
import type { TerrainProviders } from "../render3d/terrain/defaultTerrainProviders.js"
import { defaultTerrainProviders } from "../render3d/terrain/defaultTerrainProviders.js"
import { SnapshotTerrain } from "../render3d/terrain/snapshot/SnapshotTerrain.js"
import type { SnapshotMapImagery } from "../render3d/terrain/snapshot/ImageryAnnex.js"
import { SnapshotAnnexes } from "../render3d/terrain/snapshot/SnapshotAnnexes.js"
import { SnapshotGroups } from "../engine/model/Snapshots.js"
import type { Snapshots } from "../engine/model/Snapshots.js"
import type { PictureFailure } from "../engine/reference/PictureFetch.js"
import { FilmStocks } from "../engine/instrument/FilmStock.js"
import { SnapshotUpperAirProvider } from "../engine/traffic/SnapshotUpperAirProvider.js"
import type { UpperAirAnnexData, UpperAirHeard } from "../engine/traffic/SnapshotUpperAirProvider.js"
import type { DecorModelProvider } from "../render3d/decor/DecorModelProvider.js"
import type { DecorModelCredit } from "../engine/model/Decor.js"
import type { DecorSunlight, SceneAstronomy, SceneComet, SceneNova } from "../render3d/SceneRenderer.js"
import { StarCatalogs, STAR_CATALOG_MAGNITUDE_LIMIT, DEEP_STAR_CATALOG_MAGNITUDE_LIMIT } from "../render3d/StarCatalog.js"
import type { StarCatalogTier } from "../render3d/StarCatalog.js"
import type { StarCatalog } from "../render3d/StarCatalog.js"
import {
  computeBodyMagnitude,
  computeBodyPosition,
  computeMoonPhase,
  sightingTimeToDate,
  TRACKED_PLANETS
} from "../engine/astronomy/CelestialPositions.js"
import type { CelestialBody, ObserverGeo } from "../engine/astronomy/CelestialPositions.js"
import { SkyBodyAspects } from "../engine/astronomy/SkyBodyAspect.js"
import { SkyBodyTooltip } from "./SkyBodyTooltip.js"
import { ShapeTooltip } from "./ShapeTooltip.js"
import { LunarLimb } from "../engine/astronomy/LunarLimb.js"
import type { LimbProfile, LunarRelief } from "../engine/astronomy/LunarLimb.js"
import { LunarReliefLoader } from "../engine/astronomy/LunarReliefLoader.js"
import { ObserverProviders } from "../engine/observer/ObserverProviders.js"
import { Filters } from "../engine/instrument/Filter.js"
import { LunarDisc } from "../engine/astronomy/LunarDisc.js"
import { SolarEclipse } from "../engine/astronomy/SolarEclipse.js"
import { geoToLocalMeters } from "../render3d/terrain/GeoProjection.js"
import { resolveActualWeatherAt, resolveObserverPoseAt, resolveWeatherAt, statedPoseAt } from "../engine/model/Sighting.js"
import { Gait } from "../engine/place/Gait.js"
import type { Sighting } from "../engine/model/Sighting.js"
import { EstimateInputs } from "./EstimateInputs.js"
import type { ObserverPose } from "../engine/model/ObserverTrack.js"
import type { Weather } from "../engine/model/Weather.js"
import type { LinkedReading } from "../engine/persistence/caseJson.js"
import type { SightingRecordingJson } from "../engine/persistence/sightingJson.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { loadSceneNames, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import type { UfoLanguage } from "./messages/index.js"
import { SceneNaming } from "./messages/SceneNames.js"
import type { FilmOptions } from "./FilmChrome.js"
import type { FilmedScene } from "./VideoExport.js"
import { RailwayTooltip } from "./RailwayTooltip.js"
import { ScenePoster } from "./ScenePoster.js"
import { SceneCredits } from "./SceneCredits.js"
import { SaidTexts } from "../engine/model/SaidText.js"
import type { InvestigatorTrace } from "../engine/model/Trace.js"
import { WeatherAudio } from "../render3d/WeatherAudio.js"
import { AmbientNoise } from "../engine/traffic/AmbientNoise.js"
import { AroundNoise } from "../engine/traffic/AroundNoise.js"
import { DecorNoise } from "../engine/traffic/DecorNoise.js"
import { HeardNoises, type HeardNoise } from "../engine/traffic/HeardNoise.js"
import { SaidPositions } from "../engine/model/SaidPosition.js"
import { Comets } from "../engine/astronomy/Comets.js"
import { BRIGHT_COMETS } from "../engine/astronomy/cometCatalog.js"
import { Novae } from "../engine/astronomy/Novae.js"
import { MeteorShowers } from "../engine/astronomy/MeteorShowers.js"
import { MeteorFall } from "../engine/astronomy/MeteorFall.js"
import { Sporadics } from "../engine/astronomy/Sporadics.js"
import { LightningSchedule } from "../engine/weather/LightningSchedule.js"
import type { LightningFlash } from "../engine/weather/LightningSchedule.js"
import { TleArchive } from "../engine/astronomy/TleArchive.js"
import type { TleCoverage, TleSnapshot } from "../engine/astronomy/TleArchive.js"
import type { SatellitePosition, SatellitePass, SatellitePasses } from "../engine/astronomy/SatellitePasses.js"
import type { SceneSatellite } from "../render3d/SatelliteField.js"
import { SizeEstimate } from "../engine/shape/SizeEstimate.js"
import type { MeterRange, SizeBasis } from "../engine/shape/SizeEstimate.js"
import { ApparentSize } from "../engine/shape/ApparentSize.js"
import { Instruments } from "../engine/instrument/Instrument.js"
import { LimitingMagnitude } from "../engine/instrument/LimitingMagnitude.js"
import { visibleMagnitudeLimit } from "../render3d/skyColors.js"
import { ImageProjection } from "../engine/instrument/ImageProjection.js"
import { Viewing } from "../engine/instrument/Viewing.js"
import { SightingShapes } from "../engine/persistence/SightingShapes.js"
import { SkyDrift } from "../engine/astronomy/SkyDrift.js"
import { ExposureSampling } from "../engine/model/ExposureSampling.js"
import { type ApproachEstimate, ShapeDistance } from "../engine/shape/ShapeDistance.js"
import { PhenomenonDepth } from "../engine/shape/PhenomenonDepth.js"
import type { ResolvedDepth } from "../engine/shape/PhenomenonDepth.js"
import type { Shape, ShapeAim } from "../engine/shape/Shape.js"
import { PhenomenonSystem } from "../render3d/PhenomenonSystem.js"
import type { PlacedPhenomenon } from "../render3d/PhenomenonSystem.js"
import { Vector3 } from "three"
import type { SeenInSky } from "../engine/place/PhenomenonBearings.js"
import { WitnessLook } from "../engine/place/WitnessLook.js"
import { BodyPlacement } from "../engine/interpretation/BodyPlacement.js"
import { BodyPlaces } from "../engine/interpretation/BodyPlaces.js"
import { GlassWetting, LensGhosts } from "../engine/instrument/LensGhost.js"
import { ReentrySighting } from "../modules/sky-events/reentries/Reentry.js"
import type { GeoPoint, ReentryDetonation, ReentryJson, SkyPoint } from "../modules/sky-events/reentries/Reentry.js"
import { AIRCRAFT_SOURCES } from "../modules/providers/traffic/aircraftSources.js"
import { ModelCatalogues } from "../modules/models/ModelCatalogues.js"
import { ModuleRegistry } from "../modules/ModuleRegistry.js"
import { SKY_EVENT_SOURCES } from "../modules/sky-events/skyEventSources.js"
import { SkyEventKinds } from "../modules/sky-events/SkyEventKind.js"
import type { SkyEventsJson } from "../engine/model/SkyEvents.js"
import type { SkyEventKind, SkyEventKindMessages, SkyEventSimulation } from "../modules/sky-events/SkyEventKind.js"
import type { AircraftProvider, AircraftProblem, AircraftTrafficPart } from "../engine/traffic/AircraftProvider.js"
import { AircraftSighting } from "../engine/traffic/AircraftSighting.js"
import { AircraftLighting } from "../engine/traffic/AircraftLighting.js"
import type { AircraftModel } from "../engine/traffic/AircraftModels.js"
import type { AircraftDescription, AircraftPoint, AircraftTrack } from "../engine/traffic/AircraftProvider.js"
import type { TrafficInfo } from "../engine/traffic/TrafficInfo.js"
import type { ContrailTrail } from "../engine/traffic/AircraftContrails.js"
import type { UpperAirProvider, UpperAirSample, UpperAirSource } from "../engine/traffic/UpperAirProvider.js"
import { TrafficIds } from "../engine/traffic/TrafficIds.js"
import type { TrafficDecorSet } from "../engine/traffic/TrafficDecor.js"
import type { DecorObject, FacadeWindowPlace } from "../engine/model/Decor.js"
import { DecorSystem } from "../render3d/DecorSystem.js"
import { Obstacles } from "../modules/interpretations/Obstacles.js"
import type { SceneWind } from "../modules/interpretations/Obstacles.js"
import { Boarding } from "../engine/place/Boarding.js"
import { DecorAircraft, resolveDecorLitAt, resolveDecorPlacementAt, resolveDecorSeatAt } from "../engine/model/Decor.js"
import { ObserverRide } from "../engine/place/ObserverRide.js"
import { SightingPositions } from "../engine/persistence/SightingPositions.js"
import type { DataSource } from "../engine/source/DataSource.js"
import type { PlaceMeshProvider } from "../render3d/terrain/PlaceMeshProvider.js"
import { PlaceMeshHides } from "../engine/model/PlaceMeshHides.js"
import { FireballArchive } from "../engine/astronomy/FireballArchive.js"
import { GeomagneticArchive } from "../engine/astronomy/GeomagneticArchive.js"
import { Geomagnetism } from "../engine/astronomy/Geomagnetism.js"
import type { AuroraJson } from "../modules/sky-events/auroras/Aurora.js"
import type { FireballRecord } from "../engine/astronomy/FireballArchive.js"
import type { BodyState, Ground } from "../engine/interpretation/BodyPlacement.js"
import { BodyConfrontation } from "../engine/interpretation/BodyConfrontation.js"
import { DecorMasks } from "../engine/interpretation/DecorMasks.js"
import { BodyGlare } from "../engine/interpretation/BodyGlare.js"
import type { ConfrontationReading, ConfrontationTolerance } from "../engine/interpretation/BodyConfrontation.js"
import type { BodyAppearance, BodyAttitude, BodyJson, BodySize, InterpretationJson } from "../engine/interpretation/Interpretation.js"

registerUfo()

/** Fired by a scene when the element sets of its recording have arrived, or turned out not to exist. */import { Indicators } from "../engine/model/Indicators.js"
import { Headlights } from "../engine/model/Headlights.js"
import type { HeadlightMode } from "../engine/model/Headlights.js"
import { InterpretationKinds } from "../modules/interpretations/InterpretationKind.js"
import type { InterpretationKind } from "../modules/interpretations/InterpretationKind.js"
import { InterpretationRegistry } from "../modules/interpretations/interpretationSources.js"
import { LightPollutionTrack } from "../engine/atmosphere/LightPollutionTrack.js"

export const SATELLITES_CHANGE_EVENT = "satellites-change"
/** Fired by a scene when the fireballs on record for its recording have arrived — see fireballState. */
export const FIREBALLS_CHANGE_EVENT = "fireballs-change"
/** Sent when a picture of the place has arrived, or could not be had (see referenceFailure). */
export const REFERENCES_CHANGE_EVENT = "references-change"
/** One flight of the air traffic around the observer, as a list reads it at one instant (see SceneElement.aircraftFlights). */
export interface AircraftFlightView {
  key: string
  /** What it is, as far as the record says: the type's name, else its designator. */
  type?: string
  registration?: string
  /** Where it is in the observer's sky at that instant; undefined when it is not in it: not recorded then, or under the horizon. */
  sky?: SkyPoint
  altitudeFt?: number
  /** The first instant of the recording it is recorded at, ms from its start; undefined when it is only recorded outside the recording. */
  firstMs?: number
  /** Whether it is among the aircraft the scene draws, which are the nearest few of a busy record. */
  drawn: boolean
  /**
   * Whether the recording itself declares it in its decor (a Concorde whose path was fitted on a film) rather than a record of traffic
   * reporting it: a fact the author stated, not a candidate.
   */
  declared?: boolean
}

/** Fired by a scene when the air traffic recorded around its observer for its recording has arrived — see aircraftState. */
export const AIRCRAFT_CHANGE_EVENT = "aircraft-change"
/** Fired whenever what the interpretation on show says against the account changes — see
 * SceneElement.confrontation. */
export const CONFRONTATION_EVENT = "rr0-confrontation"

/** The module of what draws the aircraft of a record, as it is once loaded. */
type TrafficRuntime = typeof import("./trafficRuntime.js")
type VehicleRuntime = typeof import("./vehicleRuntime.js")

/** What the player's picture controls say: the whole, and for several pictures each one's own view. */
interface ReferenceViewDetail {
  shown: boolean
  opacity: number
  views?: Record<string, { shown: boolean, opacity: number }>
}

export type SatelliteStatus = "none" | "loading" | "outside" | "unavailable" | "ready"

/** How SceneRenderer keys a comet's own body mesh — see its buildComet. Kept here beside the names
 * it is used with rather than exported from the renderer, which has no interest in what the rest of
 * the key means. */
const COMET_KEY_PREFIX = "comet:"
/** The same, for a nova's — see SceneRenderer.buildNovae. */
const NOVA_KEY_PREFIX = "nova:"

/** Where the star catalog asset (see scripts/build-star-catalog.ts) is fetched from by default —
 * resolved relative to this module's own URL so it works both from this package's own demo and
 * once bundled/consumed by another site, without hardcoding a site-relative path. Overridable via
 * the star-catalog-src attribute for a consuming site that hosts its own copy. */
/** The Moon's limb relief, built from NASA's LOLA shape map by scripts/build-lunar-limb.ts. */
const DEFAULT_LUNAR_RELIEF_URL = new URL("../assets/lunar-relief.bin.gz", import.meta.url).href
const DEFAULT_STAR_CATALOG_URL = new URL("../assets/stars-mag7.5.bin", import.meta.url).href

/** And where the deep tier is — the stars between magnitude 7.5 and 9, which only a recording made
 * through optics that reach past 7.5 ever asks for (see StarCatalogs.upTo). 900 kB, emitted beside
 * the base asset and downloaded by nobody else. Overridable the same way. */
const DEFAULT_DEEP_STAR_CATALOG_URL = new URL("../assets/stars-mag7.5-9.bin", import.meta.url).href

/** The Sun far enough down that nothing it does can lower the threshold further — where
 * visibleMagnitudeLimit flattens, and so the deepest this recording could ever be asked to draw. */
const DARKEST_SKY_SUN_ALTITUDE_DEG = -18

/** A neutral dusk-ish sky with no Moon/planets/stars, used when a sighting has no recorded
 * date+place to compute real astronomy from. */
const DEFAULT_ASTRONOMY: SceneAstronomy = {
  sun: { altitudeDeg: -3, azimuthDeg: 180, magnitude: -26.7 },
  moon: { altitudeDeg: -90, azimuthDeg: 0, phase: { phaseFraction: 0, illuminatedFraction: 0 }, magnitude: -12.7 },
  planets: []
}

/** Applied to the camera when a sighting has no resolvable observer pose at all (no
 * observerTrack and no place[0]) — leaves heading undefined so setObserverPose doesn't snap the
 * camera to a default compass direction. */
const DEFAULT_OBSERVER_POSE: ObserverPose = { lat: 0, lng: 0, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 }

/** A body at one instant, as the editor shows it — see SceneElement.bodyReading. */
export interface BodyReading {
  azimuthDeg: number
  altitudeDeg: number
  distanceM: number
  eastM: number
  northM: number
  aboveGroundM: number
  sizeM: BodySize
  attitude: Required<BodyAttitude>
  appearance: Required<BodyAppearance>
}

/**
 * Vanilla Web Component rendering a 3D "decor" (sky/horizon/stars, see
 * SceneRenderer) — named generically (not "ufo-scene") because the decor
 * itself has nothing UFO-specific about it; it could back other kinds of
 * reconstructions later. For now it composes a nested, transparent-
 * background `<rr0-ufo>` on top for the common case (see this project's
 * README: the shape is what the observer reported, possibly a
 * misidentification or optical effect, so it's deliberately never
 * "upgraded" to a 3D-interpreted object; only the surrounding environment,
 * which is independently computable from real astronomy, gets rendered in
 * 3D). A fully generic (slot-based, any overlay content) version is a
 * natural follow-up, not done yet — see the README's roadmap.
 *
 * This is the heaviest of the three bundles (pulls in Three.js) — pages
 * that only need playback should use `<rr0-ufo>` directly instead.
 *
 * Astronomy (Sun/Moon/planet positions, real star catalog, sky color) is derived from the
 * sighting's own `time` plus the observer's pose at the current playback instant — see
 * engine/astronomy/CelestialPositions.ts and resolveObserverPoseAt (engine/model/Sighting.ts),
 * which prefers the sighting's `observerTrack` and falls back to the legacy static `place[0]`.
 * Recomputed on every playback tick/seek (via the nested `<rr0-ufo>`'s own `timeupdate` event,
 * not a separate animation loop of its own), so the sky, and the camera's own heading/pitch/fov,
 * both follow the observer as they change over the sighting's timeline.
 */
/** What is under a point of the picture: what kind of thing, which one, and what it is called. */
export interface ScenePick {
  kind: "sky" | "body" | "decor" | "beam" | "skyEvent" | "ghost" | "afterimage" | "drop" | "railway" | "traffic" | "plume" | "satellite" | "reentry" | "aurora" | "optics" | "star"
  /** The sky body's key, the interpretation body's id or the decor object's id, when it has one. */
  id?: string
  name: string
  /** What the hover tooltip says in addition to the name while Alt is held: a decor object's size and distance. Asked for only then: measuring costs, and most hovers do not want it. */
  detail?: () => string
  /** For a ghost of the lens: where it is and where its light is, in normalised device coordinates — what the path drawn between them joins. */
  path?: { from: { x: number, y: number }, to: { x: number, y: number } }
}

export class SceneElement extends HTMLElement {
  private creditsButton!: HTMLButtonElement

  /**
   * Whether this scene shows its credits behind its own button — true alone, false inside an
   * element that lists them in a panel of its own (`<rr0-sighting>`'s info panel).
   */
  set ownCredits(own: boolean) {
    this.creditsButton.hidden = !own
  }

  static get observedAttributes(): string[] {
    return ["src", "star-catalog-src", "deep-star-catalog-src", "show-compass", "max-pixel-ratio", OBSERVER_MAP_ATTRIBUTE, MILESTONES_ATTRIBUTE, MINIFIED_ATTRIBUTE]
  }

  private readonly shadow: ShadowRoot
  private readonly stageElement: HTMLElement
  private readonly frameElement: HTMLElement
  private readonly sceneCanvas: HTMLCanvasElement
  private readonly busyElement: HTMLElement
  private readonly busyNote: HTMLElement
  /** The sentence under the loader's spinner, once the reader's names have come. */
  private readonly loaderNote: HTMLElement
  /** The one above the spinner: what the picture is not. */
  private readonly loaderNotVideo: HTMLElement
  /** Exposed (not private) so a composing wrapper — e.g. SightingEditorElement, which nests a
   * `<rr0-scene>` instead of a bare `<rr0-ufo>` so the sky renders live behind the shape being
   * authored — can reach through to the same UfoElement instance this element already drives,
   * rather than needing a separate sightingData-relay to keep two copies in sync. Same
   * "expose the nested element to a composing wrapper" precedent as UfoElement's own
   * sighting/canvasElement/renderer getters. */
  readonly ufoElement: UfoElement
  private readonly sceneRenderer: SceneRenderer
  private editingScene = false
  private readonly hoverTooltip: HTMLElement
  /** The way from a ghost of the lens pointed at to its light — see showGhostPath. */
  private readonly ghostPath: SVGSVGElement
  private readonly flightMark: SVGSVGElement
  /** The flight the author chose, which a ring follows on the picture (see markFlight). */
  private markedFlight?: string
  /** Whether the loader's black screen is up: what is under it is not to be looked at, named or captioned yet. */
  private holding = false
  private resizeObserver?: ResizeObserver
  /** One accumulating estimate per shape — see sizeRangeOf. Keyed by sourceId, and dropped whole
   * whenever a different recording is loaded (see sizeEstimatesFor). */
  private readonly sizeEstimates = new Map<string, SizeEstimate>()
  /** Which Sighting the estimates above were accumulated against. Tracked by identity rather than
   * cleared from this element's own `sightingData` setter, because that setter is not the only way
   * in: SightingEditorElement composes this element but delegates its own sightingData straight to the
   * nested `<rr0-ufo>`, so a recording loaded through the editor never passes through here at
   * all. Keying on the instance catches every path — loading a file replaces the Sighting (see
   * UfoElement's own setter), and a stale estimate carried across recordings is worse than none:
   * bounds only ever tighten, so one wrong crossing from a previous case would poison the next. */
  private sizeEstimatesFor?: Sighting
  /**
   * What of the recording the estimates were read from, besides which one it is: the decor (a new array at every edit of it), where each shape
   * was drawn and how wide, and where the observer stood. Bounds only tighten, so a crossing read before an edit (the shape dragged elsewhere,
   * a building moved, a mask declared) stays for good unless this changes: the estimates are then read again from the instants played since.
   */
  private estimateDecor?: readonly DecorObject[]
  private estimateInputs?: EstimateInputs
  /**
   * What the observer's own approach establishes of each shape (see ShapeDistance.of), and what of the recording it was worked out from:
   * the instants, the shapes' widths and directions there, and where the observer was. It reads the whole recording, every pair of its
   * instants, and nothing of the instant on show: worked out at every frame, it was 45 ms of each on Mount Rainier (619 instants, nine
   * shapes). An edit of any of that changes the key, and it is worked out again.
   */
  private readonly approaches = new Map<string, ApproachEstimate | undefined>()
  /** A distance a reader is trying a phenomenon at, by sourceId — see PhenomenonDepth's
   * "hypothesis" and setDistanceHypothesis. Never part of the recording; dropped with the
   * estimates when another recording is loaded. */
  private readonly distanceHypotheses = new Map<string, number>()
  /** How far each phenomenon was last drawn, and why — see depthOf. */
  private depths = new Map<string, ResolvedDepth>()
  private readonly directionScratch = new Vector3()
  /** The sighting the meteor fall was worked out for, so it is scheduled once per recording rather
   * than every tick — the schedule is deterministic (see MeteorFall) and must not be re-drawn
   * underneath a paused scene or a long exposure. */
  /** What the standing meteor schedule was built from — see meteorInputsOf. A string, never the
   * Sighting itself: the editor edits ONE instance in place. */
  private meteorScheduleFor?: string
  /** What the lightning schedule was last worked out from — see ensureLightningSchedule. */
  private lightningScheduleFor?: string
  private lightningFlashes: LightningFlash[] = []
  /** The recording time the last ordinary frame was drawn at, to tell which flashes playback has just
   * crossed. */
  private lastLightningT?: number
  private lastTimeMs = 0
  /** The interpretation whose bodies stand in the scene, if one does — see `interpretation`. */
  private interpretationShown?: InterpretationJson
  /** A variant of the account on show over it (see CandidatesView), before or without being kept: see `variant`. */
  private variantShown?: VariantTransform
  /** What its bodies say against the account at the instant on show — see `confrontation`. */
  private confrontationReadings: ConfrontationReading[] = []
  /**
   * What contradicts a stated value when an interpretation is set against the account: the laws of an error model, when whoever holds
   * this scene has one (the editor, see WitnessErrorView); the fixed tolerances of BodyConfrontation otherwise.
   */
  confrontationTolerance?: ConfrontationTolerance
  private confrontationSignature = ""
  /** Whether the account is shown beside the interpretation, and measured against it — see
   * `compareAccount`. */
  private comparing = false
  /** Whether a recording is drawn the way its observer gave it — see `accountInTheRound`. */
  private inTheRound = true
  /** What the sky now standing was computed from — see applySceneAt. */
  private lastSkyKey?: string
  private starCatalog?: StarCatalog
  /** The stars the scene has loaded, brightest first; undefined until they have come (see loadStars). */
  get stars(): StarCatalog | undefined {
    return this.starCatalog
  }
  /** Which loadStars() call is the current one — see loadStars on why the last ASK wins rather than
   * the last arrival. */
  private starCatalogRequest = 0

  /** One archive for every scene on the page, so two embedded recordings of the same week share
   * the weeks they fetched. */
  private static readonly tleArchive = new TleArchive()
  /** The observation start the satellites below were loaded for, as a comparable value. */
  private satellitesFor?: string
  private satelliteRequest = 0
  private satelliteStatus: SatelliteStatus = "none"
  private satellites?: { snapshot: TleSnapshot; passes: SatellitePasses }
  private satellitePassesMemo?: { key: string; passes: SatellitePass[] }
  /** One archive of recorded fireballs for every scene on the page — see FireballArchive. */
  private static readonly fireballArchive = new FireballArchive()
  /** The fireballs on record during this recording, for the start and span they were asked for:
   * `records` once they came (empty for none), absent while loading or when nothing could be asked. */
  private fireballs?: { key: string; status: "loading" | "ready" | "outside" | "unavailable"; records?: FireballRecord[]; reentries: ReentryJson[] }
  /** One archive of the planetary index Kp for every scene on the page — see GeomagneticArchive. */
  private static readonly geomagneticArchive = new GeomagneticArchive()
  /** The aurora the archived Kp implies over this recording, for the start, span and place it was asked for (see ensureAurora). */
  private archivedAurora?: { key: string; aurora?: AuroraJson }
  /** One provider per source for every scene on the page, so two embedded recordings of the same hour
   * share the tiles they fetched. */
  private static readonly aircraftProviders = new Map<string, AircraftProvider>()
  /** How far before a recording the record of air traffic is asked for: the time the sound of an aircraft a hundred kilometres off takes to arrive, near enough. */
  private static readonly SOUND_LOOKBACK_MS = 300_000
  /**
   * How far before a recording the aircraft whose trails may still be in its sky are asked for: a trail in supersaturated air lasts hours
   * and spreads for all of them (see ContrailGrowth), so an aircraft that flew over an hour before still marks the sky. Asked apart from the
   * aircraft that are drawn, and only for their trails: a record that does not hold that hour leaves the trails of the recording's own.
   */
  private static readonly TRAIL_LOOKBACK_MS = 3_600_000
  /** The most aircraft whose trails are drawn: the nearest, as for the aircraft themselves. */
  private static readonly TRAIL_MAX_AIRCRAFT = 60
  private static readonly NO_CONTRAILS: readonly ContrailTrail[] = []
  private static readonly upperAirProviders = new Map<string, UpperAirProvider>()
  private static readonly NO_PRESENCE: ReadonlyMap<string, { fromMs: number; untilMs: number }> = new Map()
  /** Where the air traffic is read from — see AircraftProvider. The editor's picker changes it. */
  private aircraftSource: DataSource<AircraftProvider> = AIRCRAFT_SOURCES[0]
  /** The air traffic recorded around the observer during this recording, for the source, window and place it was asked for. */
  /** What draws, labels and hears the aircraft of a record: brought in on the first aircraft found, and never by a scene that has none —
   * see trafficRuntime. Shared by every scene of the page once it has come. */
  private static vehicleRuntimeLoading?: Promise<VehicleRuntime>
  private static vehicleRuntime?: VehicleRuntime
  private static loadVehicleRuntime(): Promise<VehicleRuntime> {
    SceneElement.vehicleRuntimeLoading ??= import("./vehicleRuntime.js").then(runtime => (SceneElement.vehicleRuntime = runtime))
    SceneElement.vehicleRuntimeLoading.catch(() => { SceneElement.vehicleRuntimeLoading = undefined })
    return SceneElement.vehicleRuntimeLoading
  }
  private static trafficRuntimeLoading?: Promise<TrafficRuntime>
  private static trafficRuntime?: TrafficRuntime
  private static loadTrafficRuntime(): Promise<TrafficRuntime> {
    SceneElement.trafficRuntimeLoading ??= import("./trafficRuntime.js").then(runtime => (SceneElement.trafficRuntime = runtime))
    SceneElement.trafficRuntimeLoading.catch(() => { SceneElement.trafficRuntimeLoading = undefined })
    return SceneElement.trafficRuntimeLoading
  }
  private traffic?: { key: string; status: "loading" | "ready" | "outside" | "unavailable" | "byHand"; problem?: AircraftProblem; partial?: AircraftTrafficPart; creditsSpent?: number; nearestPassKm?: Map<string, number>; set?: TrafficDecorSet; startMs?: number; observer?: { lat: number; lng: number }; tracks?: AircraftTrack[]; models?: Map<string, AircraftModel>; descriptions?: Map<string, AircraftDescription>; audible?: Set<string>; air?: UpperAirSample[]; airSource?: UpperAirSource; contrails?: ContrailTrail[]; trailSet?: TrafficDecorSet }
  /** Where the Sun stood at the last restatement of the sky, from the observer: what the aircraft are lit by, each from its own place. */
  private lastSun?: { altitudeDeg: number; azimuthDeg: number }
  /** The instant and place the sky was last drawn for, none for a sky with no date: what the Sun, the Moon and the planets pointed at with
   * Alt held are worked out for (see skyBodyPick). */
  private skyFrame?: { date: Date, observer: ObserverGeo }

  /**
   * The Sun's altitude at the instant on show, once the sky has been worked out: what switches a lamp on its photocell (see switchedByPhotocell).
   * The renderer's, which is the one the lamps are drawn with: this element's own copy is only kept on one of the ways the sky is worked out, and
   * a lamp drawn lit was shown off in the editor when it had not been taken.
   */
  get sunAltitudeDeg(): number | undefined {
    return this.sceneRenderer.sunAltitudeDeg ?? this.lastSun?.altitudeDeg
  }
  /** The decor the recording states plus the traffic, rebuilt only when either changes: the renderer
   * rebuilds every group when the list it is given is not the one it had. */
  private decorMemo?: { base: DecorObject[]; traffic: DecorObject[]; merged: DecorObject[] }
  private seatedMemo?: { base: DecorObject[]; seats: string; seated: DecorObject[] }
  private signalledMemo?: { base: DecorObject[]; signalled: DecorObject[] }
  /** How faint the catalogue now loaded goes — what ensureStarsDeepEnough compares this recording's
   * own optics against. Zero until the first load, which is "nothing loaded" rather than a depth. */
  private starCatalogDepth = 0
  /** Owned here, not by SceneRenderer — the renderer stays audio-agnostic (see its own
   * onLightningFlash callback param), this is the one place that already orchestrates a non-
   * rendering side effect alongside pure rendering (see the terrain-attribution label above). */
  private weatherAudio: WeatherAudio
  /** The vehicles the observer hears, once there are any: its code comes with them (see vehicleRuntime). */
  private vehicleAudio?: InstanceType<VehicleRuntime["VehicleAudio"]>
  /** The sound of the aircraft of a record, once there are any: its code comes with them (see trafficRuntime). */
  private aircraftAudio?: InstanceType<TrafficRuntime["AircraftAudio"]>
  private vehicleHearing?: InstanceType<VehicleRuntime["VehicleHearing"]>
  /** The aircraft the recording places in its decor, heard like those of a record — see DecorAircraftHearing. */
  private decorAircraftHearing?: InstanceType<TrafficRuntime["DecorAircraftHearing"]>
  /** The bodies of the interpretation on show, heard — see BodyHearing. */
  private bodyHearing?: InstanceType<TrafficRuntime["BodyHearing"]>
  /** What each catalogue model says of the noise it makes in flight, once the catalogue has been asked. */
  private readonly decorModelSounds = new Map<string, AircraftKind | "silent" | undefined>()
  /** The models of the decor whose sound the catalogue has been asked and has not answered yet: until it does, nothing is loaded for them. */
  private readonly decorModelsAsked = new Set<string>()

  private thunderTimeoutId?: number

  /** Bound once so document.removeEventListener (disconnectedCallback) can actually find it. */
  private readonly handleFullscreenChange = () => {
    this.resizeToStage()
    // Whatever was open in the top layer went under the stage the moment it entered fullscreen, and would have stayed there: shut, so
    // that the next hover (or the next click on the credits) puts it back on top. See showHoverTooltip.
    this.hoverTooltip.hidden = true
    for (const panel of [this.hoverTooltip, this.shadow.getElementById("credits-panel")]) {
      if (panel && typeof panel.hidePopover === "function" && panel.matches(":popover-open")) panel.hidePopover()
    }
    this.tooltipOver = this.screenFiller
  }

  /** What fills the screen from the top layer: the browser's fullscreen element, or the stage when it stands in for it (see
   * UfoElement.enterSimulatedFullscreen). */
  private get screenFiller(): Element | null {
    return document.fullscreenElement ?? (this.stageElement.hasAttribute("popover") ? this.stageElement : null)
  }

  /** Identifies whatever's under the pointer (see pickAt) — a celestial body, a decor object, or (checked
   * first) a visible UFO shape — and shows/moves/hides a text label next to it — an on-demand
   * identification aid, not a rendering change (see pickBodyAt's own doc comment on why body
   * hit-testing uses a bigger invisible area than the real, true-to-scale visible disc). The
   * compass labels (see show-compass) come with the pointer over the canvas too; the editor
   * draws its own instead (see SightingEditorElement.showOrientation). Listens on the nested `<rr0-ufo>`'s own canvas (not the 3D
   * scene-canvas directly) since that transparent overlay always sits on top and would otherwise
   * swallow every pointer event before the 3D layer ever saw them.
   *
   * A visible (non-occluded) shape, if the pointer is over one, wins over both a body and decor —
   * it's painted on top of everything else here (same visual stacking the occlusion feature
   * relies on), so whatever's behind it isn't what the pointer is actually hovering. That shape's
   * own name (if it has one) is UfoElement's own tooltip's job, not this one's — this method just
   * steps aside (hides its own tooltip) rather than duplicating that lookup. */
  private readonly handlePointerMove = (event: PointerEvent) => {
    this.lastHover = { clientX: event.clientX, clientY: event.clientY, altKey: event.altKey }
    this.ghostMissedSinceMs = undefined
    // At once, then at most once more per frame shown, for where the pointer last was: a mouse reports several moves a frame, and what is
    // under it may be read back from the picture, which waits for the picture being drawn to be done.
    // Alt pressed or let go asks something else of the same point (see detail): that is answered at once.
    if (this.hoverFrame !== undefined && event.altKey === this.hoverAlt) {
      this.hoverPending = true
      return
    }
    this.hoverAlt = event.altKey
    this.hoverAt(this.lastHover)
    if (this.hoverFrame !== undefined) return
    this.hoverFrame = requestAnimationFrame(() => {
      this.hoverFrame = undefined
      if (this.hoverPending && this.lastHover) this.hoverAt(this.lastHover)
      this.hoverPending = false
    })
  }

  /** The account of the witness of the case standing under the pointer: what the tooltip names there, and nothing under the cover. */
  private witnessAt(event: MouseEvent): string | undefined {
    const witnesses = this.ufoElement.caseWitnesses
    if (!witnesses || this.holding || this.poster.up) return undefined
    const canvas = this.ufoElement.canvasElement
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return undefined
    const [x, y] = [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height]
    if (this.ufoElement.hasVisibleShapeAt(x * canvas.width, y * canvas.height)) return undefined
    return this.witnessPicked(this.pickAt(x * 2 - 1, 1 - y * 2))
  }

  private witnessPicked(pick: ScenePick | undefined): string | undefined {
    const witnesses = this.ufoElement.caseWitnesses
    if (!witnesses || pick?.kind !== "decor") return undefined
    const figure = this.ufoElement.sighting.decor.find(object => object.id === pick.id)
    return figure && witnesses.accountOf(figure)?.key
  }

  /** The hand over a witness a click opens the menu of. An editor says its own cursors on the same canvas, and has no case to open. */
  private pointAtWitness(key: string | undefined): void {
    const canvas = this.ufoElement.canvasElement
    if (key !== undefined) canvas.dataset.cursor = "select"
    else if (this.ufoElement.caseWitnesses && canvas.dataset.cursor === "select") delete canvas.dataset.cursor
  }

  /** Where the last press on the picture began: a look round that ends on a witness (see PlayerInspection) is not a click on them. */
  private pressedAt?: { x: number, y: number }
  /** How far a press wanders and is still a click, in CSS pixels: a finger more than a mouse. */
  private static readonly CLICK_PX = 8

  /** A click on a witness opens their menu, and then neither plays nor pauses; where nobody has one to open, it is any other click. */
  private readonly handleWitnessClick = (event: MouseEvent): void => {
    const pressed = this.pressedAt
    if (this.ufoElement.minified || pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > SceneElement.CLICK_PX) return
    if (this.askWitnessMenu(event, this.witnessAt(event))) event.stopImmediatePropagation()
  }

  private askWitnessMenu(event: MouseEvent, key: string | undefined): boolean {
    const answered = this.ufoElement.askWitnessMenu(event, key)
    if (answered) this.hoverTooltip.hidden = true
    return answered
  }

  /** Since when the picture, read, has not shown the ghost under the still pointer while playing, if it has not (see ghostStillUnder). */
  private ghostMissedSinceMs?: number
  /** How long a ghost named under a still pointer is kept while playing though it is not found there: see ghostStillUnder. */
  private static readonly GHOST_KEPT_MS = 600

  /**
   * Whether what is under a still pointer over a playing scene is to be asked again: yes when a ghost is found there, or when none has been
   * for a while. While a long pose plays, the picture its ghosts are read from is made again at each frame, a few instants at a time, and at
   * another size when the device lags (see AdaptiveResolution): a ghost that has not moved is now and then not found in it for a few tenths
   * of a second, and its name went out the moment the pointer stood on it. A ghost that has truly gone is let go after GHOST_KEPT_MS.
   */
  private ghostStillUnder(event: { clientX: number, clientY: number }, now: number): boolean {
    const rect = this.ufoElement.canvasElement.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return true
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const ndcY = 1 - ((event.clientY - rect.top) / rect.height) * 2
    // Read between two pictures, nothing is known: neither found nor gone.
    if (!this.sceneRenderer.ghostsReadableAt(ndcX, ndcY)) return false
    if (this.sceneRenderer.pickGhostAt(ndcX, ndcY)) {
      this.ghostMissedSinceMs = undefined
      return true
    }
    this.ghostMissedSinceMs ??= now
    return now - this.ghostMissedSinceMs > SceneElement.GHOST_KEPT_MS
  }

  /** The frame the next hover waits for, if one does, and whether the pointer moved meanwhile (see handlePointerMove). */
  private hoverFrame?: number
  private hoverPending = false
  private hoverAlt = false
  /** When what is under a still pointer was last asked again while playing (see handleTimeUpdate). */
  private lastPlayingHoverMs = 0
  /** How often it is: often enough for a ghost's way to its light to follow them, seldom enough not to wait on the picture at every frame. */
  private static readonly PLAYING_HOVER_MS = 150

  /** Where the pointer last was over the picture, while it is: what is under it is asked again at each frame drawn while playing, a ghost
   * and its light moving under a still pointer (see handleTimeUpdate). */
  private lastHover?: { clientX: number, clientY: number, altKey: boolean }
  /** What was fullscreen when the hover label last entered the top layer: it has to enter it again above a new one (see showHoverTooltip). */
  private tooltipOver: Element | null = null

  private hoverAt(event: { clientX: number, clientY: number, altKey: boolean }): void {
    this.showCompassFor({ hovered: true })
    // Nothing is named under the cover either (dicté : « quand la couverture est affichée il ne doit plus y avoir de tooltips ») : what
    // the pointer is over is the scene behind it, which the reader does not see.
    if (this.holding || this.poster.up) {
      this.hoverTooltip.hidden = true
      return
    }
    const canvas = this.ufoElement.canvasElement
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const canvasX = ((event.clientX - rect.left) / rect.width) * canvas.width
    const canvasY = ((event.clientY - rect.top) / rect.height) * canvas.height
    if (this.ufoElement.hasVisibleShapeAt(canvasX, canvasY)) {
      this.hoverTooltip.hidden = true
      this.pointAtWitness(undefined)
      return
    }
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const ndcY = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
    // A ghost named while the picture is being made again (see SceneRenderer.ghostsReadableAt) stays named: nothing is known of it until
    // the picture is there, and it used to go out the moment the pointer stood on it.
    if (!this.ghostPath.hasAttribute("hidden") && !this.sceneRenderer.ghostsReadableAt(ndcX, ndcY)) return
    // With Alt, what the pointer is on includes the drops on the glass: a wet glass would otherwise answer for everything behind it.
    const pick = this.pickAt(ndcX, ndcY, true, event.altKey)
    if (pick) this.showHoverTooltip(event, event.altKey && pick.detail ? pick.detail() : pick.name)
    else this.hoverTooltip.hidden = true
    this.pointAtWitness(this.witnessPicked(pick))
    this.showGhostPath(pick?.path, rect)
  }

  /**
   * Draws the way from a ghost of the lens pointed at to the light that makes it (see pickAt): a dotted line from one to the other, through
   * the centre of the picture they lie on either side of, the centre marked and the light circled — the geometry that tells a ghost from a
   * light, shown on the picture itself. Hidden when the pointer is on anything else.
   */
  private showGhostPath(path: ScenePick["path"], canvasRect: DOMRect): void {
    if (!path) {
      this.ghostPath.toggleAttribute("hidden", true)
      return
    }
    const stage = this.stageElement.getBoundingClientRect()
    const toStage = (point: { x: number, y: number }) => ({
      x: canvasRect.left - stage.left + (point.x + 1) / 2 * canvasRect.width,
      y: canvasRect.top - stage.top + (1 - point.y) / 2 * canvasRect.height
    })
    const from = toStage(path.from), to = toStage(path.to), centre = toStage({ x: 0, y: 0 })
    this.ghostPath.setAttribute("viewBox", `0 0 ${stage.width} ${stage.height}`)
    const [line, halo, mark, source] = Array.from(this.ghostPath.children) as SVGElement[]
    for (const stroke of [line, halo]) {
      stroke.setAttribute("x1", String(from.x))
      stroke.setAttribute("y1", String(from.y))
      stroke.setAttribute("x2", String(to.x))
      stroke.setAttribute("y2", String(to.y))
    }
    mark.setAttribute("cx", String(centre.x))
    mark.setAttribute("cy", String(centre.y))
    source.setAttribute("cx", String(to.x))
    source.setAttribute("cy", String(to.y))
    this.ghostPath.toggleAttribute("hidden", false)
  }

  /**
   * What is under a point of the picture, and what it is called: the one answer the hover tooltip gives and a click on the picture
   * takes — so that what a click selects is always what the tooltip said it was pointing at, and never another thing standing
   * behind (a craft on its platform) or a different test of the same thing (an exact hit on the craft, where the tooltip allows a
   * little around it).
   *
   * In the order a pointer means them: a celestial body, then what the account says was there (a craft, a being) by the name the
   * interpretation gives it, then a decor object, a railway, an aircraft of the air traffic, a satellite and last a star — a shape is painted over
   * all of these, and is looked for by whoever asks (see handlePointerMove) before this.
   */
  pickAt(ndcX: number, ndcY: number, ghosts = true, drops = false): ScenePick | undefined {
    const naming = this.naming
    const names = naming.names
    // A drop on the glass the picture is taken through, when asked for: nearer than anything of the scene, which it deforms, but on a wet
    // glass everywhere, so that it is looked for only on demand (Alt held, see handlePointerMove).
    if (drops && this.sceneRenderer.pickDropAt(ndcX, ndcY)) {
      const texts = names.ghostTooltip
      const name = texts.drop[this.ufoElement.sighting.lens?.glass ?? "lens"]
      return { kind: "drop", name, detail: () => texts.dropDetail.replace("{name}", name) }
    }
    const bodyKey = this.sceneRenderer.pickBodyAt(ndcX, ndcY)
    if (bodyKey) return this.skyBodyPick(bodyKey)
    // What the account says was there — a craft, a being, a person — by the name the interpretation gives it.
    const standing = this.interpretationShown ? this.sceneRenderer.pickInterpretationBodyAt(ndcX, ndcY) : undefined
    const standingBody = standing ? this.interpretationShown?.bodies.find(body => body.id === standing) : undefined
    const standingName = standingBody
      ? this.said.read(standingBody.title) || this.explainedName(standingBody.explains) || this.kindName(standingBody)
      : undefined
    if (standing !== undefined && standingName) return { kind: "body", id: standing, name: standingName }
    // An event of the sky that stands in the scene (a beam of light, see SkyEventsJson), before the decor it passes in front of: thin, and
    // found only a few pixels round its line.
    const standingEvent = this.skyEventPickAt(ndcX, ndcY, (_kind, simulation) => !simulation.inSky)
    if (standingEvent) return standingEvent
    // A ghost of the lens, laid over whatever is behind it: a disc in the sky where nothing is, named after the light that makes it.
    const ghost = ghosts ? this.ghostPick(ndcX, ndcY) : undefined
    if (ghost) return ghost
    // The eye's afterimage, in the eye and not in the world: over whatever is behind it, as a ghost is over the picture.
    if (this.sceneRenderer.pickAfterimageAt(ndcX, ndcY)) {
      const texts = this.naming.names.afterimageTooltip
      // The retinal image can overlap the bright trail that caused it. Name both while they coincide.
      const trail = this.skyEventPickAt(ndcX, ndcY, kind => kind.pickKind === "reentry")
      if (trail) return {
        ...trail, name: [trail.name, texts.name].join(" · "),
        detail: () => [trail.detail?.() ?? trail.name, texts.detail.replace("{name}", texts.name)].join(" · ")
      }
      return { kind: "afterimage", name: texts.name, detail: () => texts.detail.replace("{name}", texts.name) }
    }
    // A lamp, small however near, or its image in the window's glass (see SceneRenderer.pickLampAt): the classic light seen floating outside.
    const lamp = this.sceneRenderer.pickLampAt(ndcX, ndcY)
    const lampDecor = lamp ? this.ufoElement.sighting.decor.find(d => d.id === lamp.id) : undefined
    if (lamp?.reflected && lampDecor) {
      const lampName = this.said.read(lampDecor.title) || naming.decorKind(lampDecor.kind)
      const texts = names.reflectionTooltip
      return { kind: "decor", id: lampDecor.id, name: texts.name.replace("{name}", lampName), detail: () => texts.detail.replace("{name}", lampName) }
    }
    const decorId = lampDecor?.id ?? this.pickDecorAt(ndcX, ndcY) ?? this.sceneRenderer.pickPeakAt(ndcX, ndcY)
    const decor = decorId ? this.ufoElement.sighting.decor.find(d => d.id === decorId) : undefined
    if (decor) {
      const name = this.said.read(decor.title) || naming.decorKind(decor.kind)
      return { kind: "decor", id: decor.id, name, detail: () => this.decorTooltip(decor, name) }
    }
    // A railway: the ground of the place, as the decor is, and what explains a light at night as often as an aircraft (see RailwayTooltip).
    const railway = this.sceneRenderer.pickRailwayAt(ndcX, ndcY)
    if (railway) {
      const texts = names.railwayTooltip
      return {
        kind: "railway", id: railway.line.id, name: RailwayTooltip.name(railway.line, texts),
        detail: () => RailwayTooltip.detail(railway, texts, metres => this.distanceText(metres))
      }
    }
    // Last of the four, and deliberately: a shape is painted over everything, a planet is a better
    // answer than the star behind it, and a building stands between the observer and the whole sky.
    // A star is what is left when nothing nearer is under the pointer.
    // Before the stars: a satellite crossing in front of a star is the moving light the reader is
    // most likely pointing at.
    // An aircraft of the record of air traffic: moving, and a candidate for what was seen.
    const traffic = this.trafficTooltipAt(ndcX, ndcY)
    if (traffic) return { kind: "traffic", name: traffic }
    // An event on the sky's shell: a rocket's plume, lit by a Sun the ground no longer sees (see LaunchJson), what the launch is called, and
    // with Alt which of what the stage let go this is, how far and how high.
    const skyEvent = this.skyEventPickAt(ndcX, ndcY, (kind, simulation) => simulation.inSky === true && !kind.pickedAfterSatellites)
    if (skyEvent) return skyEvent
    const satellite = this.sceneRenderer.pickSatelliteAt(ndcX, ndcY)
    if (satellite) {
      return {
        kind: "satellite",
        name: names.satelliteTooltip
          .replace("{name}", satellite.name)
          .replace("{mag}", satellite.magnitude.toLocaleString(undefined, { maximumFractionDigits: 1 }))
          .replace("{height}", QuantityElement.say(Math.round(satellite.heightKm), "km"))
      }
    }
    // A burning piece of a re-entry or a fireball, or one of the fragments it shed: what the recording calls it, how bright, how high, how far.
    const crossing = this.skyEventPickAt(ndcX, ndcY, (kind, simulation) => simulation.inSky === true && kind.pickedAfterSatellites === true)
    if (crossing) return crossing
    // A ring, an arc or a sundog of the ice display: where the traced display has light, named for what made it.
    const optics = this.sceneRenderer.pickOpticsAt(ndcX, ndcY)
    if (optics) {
      // The name alone by default, and what it is and what makes it with Alt held — the same two depths a decor object's tooltip
      // has. Each text is "name — explanation", so the name is what comes before the dash.
      const full = names.opticsTooltips[optics.id].replace("{angle}", String(Math.round(optics.angleDeg ?? 0)))
      return { kind: "optics", id: optics.id, name: full.split(" — ")[0], detail: () => full }
    }
    const star = this.sceneRenderer.pickStarAt(ndcX, ndcY)
    if (star) {
      // toLocaleString with the page's own locale, like every other number this project prints —
      // a French page writes 0,03 and not 0.03. Two decimals below magnitude 1 and one above, the
      // same rule the apparent-size readout already applies to degrees, and here for the same
      // reason: a single decimal printed the four brightest stars as "mag 0,0" and "mag -0", which
      // read like a field that failed to fill rather than like Vega, the star the whole scale was
      // originally anchored on.
      const magnitude = star.star.mag
      const altitudeDeg = star.altitudeDeg
      const template = altitudeDeg < 0
        ? names.starTooltipBelow
        : names.starTooltip
      const name = naming.star(star.star)
      // The name alone by default, and its magnitude and height with Alt held: the two depths every other tooltip of the scene has.
      return {
        kind: "star",
        name,
        detail: () => template
          .replace("{name}", name)
          .replace("{mag}", magnitude.toLocaleString(undefined, { maximumFractionDigits: Math.abs(magnitude) < 1 ? 2 : 1 }))
          .replace("{alt}", String(Math.round(Math.abs(altitudeDeg))))
      }
    }
    return undefined
  }

  /** The light last found where a ghost's light is, by the cell of the picture it is in, and when: see lightOfGhost. */
  private readonly ghostLights = new Map<string, { light: ScenePick | null, atMs: number }>()
  /** How long a light found for a ghost is kept: a still pointer over a playing scene asks again several times a second. */
  private static readonly GHOST_LIGHT_KEPT_MS = 1000

  /**
   * The light at a point where a ghost's light is: the picture is brightest there, which a lamp's small head, or a light seen as its glare,
   * may only nearly cover. A shining lamp of the decor close to it first, which is cheap to find and what most ghosts are of; else what the
   * pointer would find there or a few pixels round (the Moon, a body), each such look costing milliseconds, so few of them; else a lamp of
   * the decor further off, too far to be hit at all; a star last, the pointer being generous with stars and a lamp's head small. Kept a
   * moment for the same cell of the picture: looking up to 81 points round it at every hover cost 26 ms, a frozen frame or two.
   */
  private lightOfGhost(ndcX: number, ndcY: number): ScenePick | null {
    const canvas = this.ufoElement.canvasElement
    const step = { x: 8 / Math.max(1, canvas.clientWidth), y: 8 / Math.max(1, canvas.clientHeight) }
    const key = `${Math.round(ndcX / step.x)}:${Math.round(ndcY / step.y)}`
    const now = performance.now()
    const kept = this.ghostLights.get(key)
    if (kept && now - kept.atMs < SceneElement.GHOST_LIGHT_KEPT_MS) return kept.light
    let light: ScenePick | undefined = this.shiningDecorNear(ndcX, ndcY, 2 * Math.max(step.x, step.y))
    let star: ScenePick | undefined
    if (!light) {
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const found = this.pickAt(ndcX + dx * step.x, ndcY + dy * step.y, false)
        if (found?.kind === "star") star ??= found
        else if (found) {
          light = found
          break
        }
      }
    }
    light ??= this.shiningDecorNear(ndcX, ndcY, 6 * Math.max(step.x, step.y))
    light ??= star
    if (this.ghostLights.size > 256) this.ghostLights.clear()
    this.ghostLights.set(key, { light: light ?? null, atMs: now })
    return light ?? null
  }

  /**
   * The ghost of the lens under a point of the picture (see SceneRenderer.pickGhostAt), named by what it is (a ghost, a halo, a double) and
   * by the light that makes it, as the pointer would name that light; with Alt why it is there and where, against its light.
   */
  private ghostPick(ndcX: number, ndcY: number): ScenePick | undefined {
    const hit = this.sceneRenderer.pickGhostAt(ndcX, ndcY)
    if (!hit) return undefined
    const texts = this.naming.names.ghostTooltip
    // The light the picture could not hold is the Sun, maybe out of the frame: named as such, not looked for in the picture.
    const light = hit.beyond ? { kind: "sky" as const, id: "sun", name: this.bodyName("sun") } : this.lightOfGhost(hit.source.x, hit.source.y) ?? undefined
    // A star's label carries its magnitude and height: its name is what comes before them.
    const lightName = (light?.kind === "star" ? light.name.split(" — ")[0] : light?.name) ?? texts.unnamed
    const ghost = hit.ghost
    const template = LensGhosts.scatters(ghost) ? texts.halo : ghost.cause === "glass" ? texts.double : texts.ghost
    const name = template.replace("{name}", lightName)
    const where = ghost.scale < 0 ? texts.opposite : ghost.scale === 1 ? texts.around : texts.sameSide
    return {
      kind: "ghost", id: light?.id, name,
      detail: () => texts.detail.replace("{name}", name).replace("{cause}", texts.causes[ghost.cause ?? "lens"]).replace("{where}", where),
      // From the ghost's own centre, which is its light's place scaled about the centre of the picture: the pointer is only somewhere on
      // it, and the ghost moves with its light.
      path: { from: { x: 2 * (ghost.offset?.[0] ?? 0) + ghost.scale * hit.source.x, y: 2 * (ghost.offset?.[1] ?? 0) + ghost.scale * hit.source.y }, to: hit.source }
    }
  }

  /** The decor object that gives light (a streetlight, a traffic light, a lit vehicle, anything with lamps) whose outline on the screen
   * comes nearest a point, within `reachNdc`; none when none does. */
  private shiningDecorNear(ndcX: number, ndcY: number, reachNdc: number): ScenePick | undefined {
    let best: { distance: number, pick: ScenePick } | undefined
    for (const decor of this.ufoElement.sighting.decor) {
      const shines = decor.kind === "streetlight" || decor.kind === "trafficlight" || (decor.lights?.length ?? 0) > 0 || (decor.kind === "vehicle" && decor.lit)
      if (!shines) continue
      const box = this.sceneRenderer.decorScreenBox(decor.id)
      if (!box) continue
      const distance = Math.hypot(Math.max(box.minX - ndcX, 0, ndcX - box.maxX), Math.max(box.minY - ndcY, 0, ndcY - box.maxY))
      if (distance > reachNdc || (best && distance >= best.distance)) continue
      const name = this.said.read(decor.title) || this.naming.decorKind(decor.kind)
      best = { distance, pick: { kind: "decor", id: decor.id, name } }
    }
    return best?.pick
  }

  /** The drops the rain has landed on the outermost glass of the instrument (see GlassWetting), worked out once per recording, weather and
   * glass, and again when any of them changes. */
  private glassWettingOf(sighting: Sighting): GlassWetting {
    const key = JSON.stringify([sighting.lens, sighting.instrumentId, sighting.weatherTrack.allKeyframes.map(frame => [frame.t, frame.weather.precipitationType,
      frame.weather.precipitationIntensity, frame.weather.windDirectionDeg, frame.weather.windSpeed])])
    if (this.glassWetting?.sighting !== sighting || this.glassWetting.key !== key) {
      // How many drops land each second: from the rain then, and how square it met the glass then, the way the observer looked.
      const wetting = new GlassWetting(s => {
        // Only on the glass of the recording's own instrument, while it is the one looked through (see Sighting.lensAt).
        if (!LensGhosts.records(sighting.instrumentAt(s * 1000)) || !LensGhosts.falling(sighting.lensAt(s * 1000))) return 0
        // The rain as it falls, starting and stopping as rain does: what the scene draws falling is what lands.
        const weather = resolveActualWeatherAt(sighting, s * 1000)
        const pose = resolveObserverPoseAt(sighting, s * 1000)
        return (weather.precipitationAmount ?? 1) * LensGhosts.impactRate(weather, sighting.lens?.glass, pose && {
          headingDeg: pose.headingDeg ?? 0, pitchDeg: pose.pitchDeg, windFromDeg: weather.windDirectionDeg, windSpeedMS: weather.windSpeed
        })
      })
      this.glassWetting = { sighting, key, wetting }
    }
    return this.glassWetting.wetting
  }

  private glassWetting?: { sighting: Sighting, key: string, wetting: GlassWetting }

  /** The events of the sky as the scene shows them: the recording's, with the fireballs a camera network recorded while it runs (see
   * ensureFireballs) among its re-entries. The same object while neither changes, for the renderer to know nothing did. */
  private get skyEventsShown(): SkyEventsJson | undefined {
    return this.skyEventsOf(this.ufoElement.sighting)
  }

  /** The real instant the recording on show starts at, as the last tick read it. */
  private skyEventsStartDate?: Date

  private skyEventsMerged?: { stated?: SkyEventsJson, fireballs?: readonly ReentryJson[], aurora?: AuroraJson, shown?: SkyEventsJson }

  /** The events of the account and of the reading on show together, the same object while neither changes. */
  private skyEventsRead?: { account?: SkyEventsJson, reading?: SkyEventsJson, both?: SkyEventsJson }

  /** The events of the sky `sighting` states, with those the reading on show brings from a recording of its own (see LinkedReading). */
  private withReadingEvents(account: SkyEventsJson | undefined): SkyEventsJson | undefined {
    const reading = (this.interpretationAsked as LinkedReading | undefined)?.skyEvents
    if (!reading) return account
    const known = this.skyEventsRead
    if (known && known.account === account && known.reading === reading) return known.both
    const both = { ...account } as Record<string, unknown[] | undefined>
    for (const [kind, events] of Object.entries(reading)) both[kind] = [...both[kind] ?? [], ...events as unknown[]]
    this.skyEventsRead = { account, reading, both: both as SkyEventsJson }
    return this.skyEventsRead.both
  }

  private skyEventsOf(sighting: Sighting): SkyEventsJson | undefined {
    const stated = this.withReadingEvents(sighting.skyEvents)
    const fireballs = this.fireballs?.reentries
    // The archive's aurora only where the recording states none: one it states is what was there.
    const aurora = stated?.auroras?.length ? undefined : this.archivedAurora?.aurora
    const merged = this.skyEventsMerged
    if (merged && merged.stated === stated && merged.fireballs === fireballs && merged.aurora === aurora) return merged.shown
    let shown = !fireballs?.length ? stated : { ...stated, reentries: [...(stated?.reentries ?? []), ...fireballs] }
    if (aurora) shown = { ...shown, auroras: [aurora] }
    this.skyEventsMerged = { stated, fireballs, aurora, shown }
    return shown
  }

  /** The texts of the kinds of events of the sky, in the scene's language, by kind (see SkyEventKind.messages). */
  private readonly skyEventTexts = new Map<SkyEventKind, SkyEventKindMessages>()
  private skyEventTextsLanguage?: string

  /** Loads the texts of `kinds` in the scene's language, once each; those of another language are forgotten when the language changes. */
  private loadSkyEventTexts(kinds: readonly SkyEventKind[]): void {
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES)
    if (language !== this.skyEventTextsLanguage) {
      this.skyEventTexts.clear()
      this.skyEventTextsLanguage = language
    }
    for (const kind of kinds) {
      if (this.skyEventTexts.has(kind)) continue
      void kind.messages.load(language).then(texts => {
        if (this.skyEventTextsLanguage !== language || this.skyEventTexts.has(kind)) return
        this.skyEventTexts.set(kind, texts)
        if (this.lastHover) this.hoverAt(this.lastHover)
      }, () => undefined)
    }
  }

  /**
   * The event of the sky under a point of the picture, among the kinds `which` takes, named by its kind (see SkyEventKind.describe): the
   * events the recording states, with the fireballs a camera network recorded while it runs (see skyEventsShown).
   */
  private skyEventPickAt(ndcX: number, ndcY: number, which: (kind: SkyEventKind, simulation: SkyEventSimulation) => boolean): ScenePick | undefined {
    const skyEvents = this.skyEventsShown
    if (!skyEvents) return undefined
    const hit = this.sceneRenderer.pickSkyEventAt(ndcX, ndcY, which)
    const kind = hit ? SKY_EVENT_SOURCES.map(source => SkyEventKinds.of(source)).find(candidate => candidate.key === hit.kind) : undefined
    const event = hit && kind ? SkyEventKinds.eventsOf(skyEvents, kind).find(candidate => candidate.id === hit.id) : undefined
    if (!hit || !kind || !event) return undefined
    // The first hover may precede the localized labels. Retry it when they arrive.
    const texts = this.skyEventTexts.get(kind)
    if (!texts) {
      this.loadSkyEventTexts([kind])
      return undefined
    }
    const name = this.said.read(event.title) || texts.name
    const described = kind.describe?.(event, hit, { said: this.said, texts, name, distance: m => this.distanceText(m) })
    const detail = described?.detail ?? (hit.distanceM !== undefined ? `${name}, ${this.distanceText(hit.distanceM)}` : undefined)
    return {
      kind: (kind.pickKind ?? "skyEvent") as ScenePick["kind"], id: event.id, name: described?.name ?? name,
      ...(detail !== undefined ? { detail: () => detail } : {})
    }
  }

  /** A distance from the eye as the page writes it: "540 m", "1,7 km". */
  private distanceText(distanceM: number): string {
    // In the system the reader shows lengths in (see QuantityElement): "1,772 ft", "1.1 mi" once feet were chosen.
    return QuantityElement.distance(distanceM)
  }

  /** The name of a decor object with what it measures and how far it stands from the eye: "Tree 19 — 2 × 2 × 11.8 m, 540 m away". */
  private decorTooltip(decor: DecorObject, name: string): string {
    // Each in the unit the reader shows lengths in (see QuantityElement).
    const metres = (value: number) => QuantityElement.say(value, "m", value < 10 ? 1 : 0)
    const size = DecorSystem.sizeOf(decor)
    const distance = this.sceneRenderer.decorDistanceM(decor.id)
    const far = distance === undefined ? "" : this.distanceText(distance)
    const template = this.naming.names.decorTooltip
    const text = template.replace("{name}", name).replace("{size}", `${metres(size.widthM)} × ${metres(size.lengthM)} × ${metres(size.heightM)}`)
    const note = this.said.read(decor.note)
    return note ? `${text.replace("{distance}", far)}. ${note}` : text.replace("{distance}", far)
  }

  /** The kind that computed each body of the interpretation on show that one did (birds, flares, lanterns), by the body's id. */
  private computedKinds = new Map<string, InterpretationKind>()
  /** Each kind's texts in the reader's language, once come: what one of its bodies with no name is called. */
  private readonly computedKindTexts = new Map<InterpretationKind, { name?: string }>()
  /** What the catalogue says each model of a body pointed at is (an entity, a vehicle...), once it has been asked (see kindName). */
  private readonly bodyModelKinds = new Map<string, string | undefined>()

  /** Puts `interpretation` on show, its computed bodies with it, and asks for what names its bodies under the pointer. */
  private showInterpretation(interpretation: InterpretationJson | undefined): void {
    const kinds = InterpretationRegistry.kinds()
    const obstacles = this.obstaclesOf(this.ufoElement.sighting.decor)
    this.interpretationObstacles = obstacles
    const { interpretation: expanded, kindOf } = InterpretationKinds.expandWithKinds(interpretation, kinds, { obstacles, wind: this.sceneWind() })
    this.interpretationAsked = interpretation
    this.interpretationShown = expanded
    this.sceneRenderer.bodyLightTracks = expanded?.bodies
    this.computedKinds = kindOf
    this.loadComputedKindTexts()
    if (InterpretationKinds.loaded(interpretation, kinds)) return
    // The code of a kind it states comes the first time one is shown (see InterpretationKind.compute); the first frame waits for it, as
    // it waits for a model, and then shows its bodies — unless another interpretation was asked for meanwhile.
    const loading = InterpretationKinds.load(interpretation, kinds)
    this.sceneRenderer.holdUntil(loading)
    void loading.then(() => {
      if (this.interpretationAsked !== interpretation || !InterpretationKinds.loaded(interpretation, kinds)) return
      this.showInterpretation(interpretation)
      this.ufoElement.refreshSoundControls()
      this.updateAstronomy(this.lastTimeMs)
      this.ufoElement.repaintChrome()
    })
  }

  /** The interpretation last asked to be shown, before its computed bodies are added (see showInterpretation). */
  private interpretationAsked?: InterpretationJson
  /** The solid decor the computed bodies on show were computed among, and the decor list it was made from (see obstaclesOf). */
  private interpretationObstacles = Obstacles.NONE
  /**
   * What the account says hid each phenomenon, for an interpretation to be measured by (see DecorMasks): made again when the decor is. Each
   * object at the size it is drawn, on the relief the renderer holds when it is asked, the one the bodies stand on (see placeBodiesAt).
   */
  private decorMasksMadeOf?: { decor: readonly DecorObject[], masks: DecorMasks }

  private decorMasksOf(decor: readonly DecorObject[]): DecorMasks {
    if (this.decorMasksMadeOf?.decor !== decor) {
      const ground: Ground = { heightAt: (eastM, northM) => this.sceneRenderer.bodyGround.heightAt(eastM, northM) }
      this.decorMasksMadeOf = { decor, masks: new DecorMasks(decor, ground, object => DecorSystem.sizeOf(object)) }
    }
    return this.decorMasksMadeOf.masks
  }

  private obstaclesMadeOf?: { decor: readonly DecorObject[], obstacles: Obstacles }

  /** The solid decor of `decor` (see Obstacles), made again only when the list itself is another (decor is replaced wholesale on edit). */
  private obstaclesOf(decor: readonly DecorObject[]): Obstacles {
    if (this.obstaclesMadeOf?.decor !== decor) this.obstaclesMadeOf = { decor, obstacles: Obstacles.of(decor, object => DecorSystem.sizeOf(object)) }
    return this.obstaclesMadeOf.obstacles
  }

  /**
   * What the reading on show computes is computed again when the decor it moves among is no longer the same: a survey of the place come
   * after it was shown, a building added in the editor. Asked at every tick; a comparison of the decor list, most of the time.
   */
  private recomputeAmongNewDecor(): void {
    const asked = this.interpretationAsked
    if (!asked || !InterpretationKinds.computes(asked, InterpretationRegistry.kinds())) return
    if (this.obstaclesOf(this.ufoElement.sighting.decor).signature === this.interpretationObstacles.signature) return
    this.showInterpretation(asked)
    this.ufoElement.refreshSoundControls()
  }

  /**
   * `interpretation` with the bodies its kinds compute, as the scene would draw them among its decor, and the known phenomenon of Poher's
   * matrix each computed one is an instance of (see InterpretationKinds.expandWithKinds): what the candidate search follows and assesses
   * it with. Its kinds' code is asked for when it has not come; `loaded` settles once it has, the bodies it computes being missing until then.
   */
  computedInterpretation(interpretation: InterpretationJson): { interpretation: InterpretationJson, phenomenonOf: Map<string, string>, loaded: Promise<void> } {
    const kinds = InterpretationRegistry.kinds()
    const loaded = InterpretationKinds.loaded(interpretation, kinds) ? Promise.resolve() : InterpretationKinds.load(interpretation, kinds)
    const { interpretation: expanded, phenomenonOf } = InterpretationKinds.expandWithKinds(interpretation, kinds, { obstacles: this.obstaclesOf(this.ufoElement.sighting.decor), wind: this.sceneWind() })
    return { interpretation: expanded ?? interpretation, phenomenonOf, loaded }
  }

  /** The weather's wind at the ground over the recording, as what a kind computes may follow (see ComputeContext.wind). */
  private sceneWind(): SceneWind {
    const track = this.ufoElement.sighting.weatherTrack
    return {
      at: t => {
        const weather = track.getInterpolatedWeatherAt(t)
        return weather ? { towardDeg: weather.windDirectionDeg, speedMS: weather.windSpeed } : undefined
      }
    }
  }

  /** The texts of the kinds that computed bodies on show, in the language of the scene's names: asked again when that language comes. */
  private loadComputedKindTexts(): void {
    const language = this.namesLanguage
    if (!language) return
    for (const kind of new Set(this.computedKinds.values())) {
      if (this.computedKindTexts.has(kind)) continue
      void kind.messages.load(language).then(texts => {
        if (language === this.namesLanguage) this.computedKindTexts.set(kind, texts)
      }).catch(() => undefined)
    }
  }

  /**
   * What a body of the reading is called when neither it nor what it explains has a name: what computed it (a bird, a decoy flare), else
   * what the catalogue says its model is (Cussac's beings are an entity), else nothing.
   */
  private kindName(body: BodyJson): string | undefined {
    const computed = this.computedKinds.get(body.id)
    const texts = computed ? this.computedKindTexts.get(computed) : undefined
    if (texts?.name) return texts.name
    const id = body.model.id
    if (id === "figure") return this.naming.decorKind("entity")
    if (!id || body.model.url !== undefined) return undefined
    // Asked of the catalogue the first time one is pointed at: named on the next move.
    if (!this.bodyModelKinds.has(id)) {
      this.bodyModelKinds.set(id, undefined)
      void this.sceneRenderer.entryOfDecorModel(id).then(entry => this.bodyModelKinds.set(id, [entry?.kind].flat()[0])).catch(() => undefined)
      return undefined
    }
    const kind = this.bodyModelKinds.get(id)
    return kind ? this.naming.decorKind(kind as Parameters<SceneNaming["decorKind"]>[0]) || undefined : undefined
  }

  /**
   * What a body of the reading is called when the reading gives it no name: the phenomena it explains, by the names the account gives them.
   * Mount Rainier's nine craft are each one of the witness's nine objects, and were named nothing under the pointer.
   */
  private explainedName(explains: readonly string[] | undefined): string | undefined {
    if (!explains?.length) return undefined
    const keyframes = this.ufoElement.sighting.timeline.allKeyframes
    const names = explains.map(sourceId => {
      for (const keyframe of keyframes) {
        const title = this.said.read(keyframe.shapes.find(state => state.sourceId === sourceId)?.shape.title)
        if (title) return title
      }
      return undefined
    }).filter((name): name is string => !!name)
    return names.length ? names.join(", ") : undefined
  }

  /**
   * The Sun, the Moon or a planet pointed at: its name, and with Alt held its phase or how much of it is lit, its height, azimuth and size
   * at the instant on show (see SkyBodyTooltip). A comet or a nova says its name only.
   */
  private skyBodyPick(bodyKey: string): ScenePick {
    const name = this.bodyName(bodyKey)
    const body = SceneElement.CELESTIAL_BODIES[bodyKey]
    const frame = this.skyFrame
    if (!body || !frame || !this.naming.loaded) return { kind: "sky", id: bodyKey, name }
    return {
      kind: "sky", id: bodyKey, name,
      detail: () => SkyBodyTooltip.detail(name, SkyBodyAspects.of(body, frame.date, frame.observer), this.naming.names.skyBodyTooltip,
        azimuthDeg => this.naming.point(azimuthDeg))
    }
  }

  /**
   * How many times larger a shape's halo and blur are drawn than the account drew them, at `t`: once, but through a window onto the sky
   * (see Sighting.viewing), where a degree is not the pixels it was when they were drawn. Both are a size in the picture's pixels (see
   * CanvasRenderer.paintExtent), and what a witness could not place is an angle of their sky: kept in degrees, not in pixels.
   */
  private glowScaleAt(sighting: Sighting, t: number): number {
    const viewing = sighting.viewing
    const stated = viewing && Viewing.appliesTo(sighting.instrumentAt(t)) ? statedPoseAt(sighting, t) : undefined
    if (!viewing || !stated) return 1
    const height = ApparentSize.CANVAS_HEIGHT_PX
    const drawn = new ImageProjection(Instruments.byId(sighting.instrumentId).projection, height, stated.fovDeg).degToPx(1)
    return new ImageProjection(viewing.projection, height, viewing.fovDeg).degToPx(1) / drawn
  }

  /**
   * What a shape pointed at with Alt held says besides its name (see UfoElement.shapeDetail): where it stands in the witness's sky (the
   * direction the recording states for it, else the one its place on the picture names), how big it looks, and how far it was, where the
   * scene established it from what it passed behind or in front of (see distanceRangeAt).
   */
  private shapeDetail(sourceId: string, shape: Shape, title: string): string | undefined {
    if (!this.naming.loaded) return undefined
    const t = this.ufoElement.currentTime
    const canvas = this.ufoElement.canvasElement
    if (!shape.aim && (canvas.width === 0 || canvas.height === 0)) return undefined
    // Where it is painted, not where the timeline keeps it: the picture may be turned, or larger than the frame (see UfoElement.frameShiftPx).
    const shift = this.ufoElement.frameShiftPx
    const aim = shape.aim ?? this.aimOfCanvasPoint((shape.bounds.x + shift.x + shape.bounds.width / 2) / canvas.width, (shape.bounds.y + shift.y + shape.bounds.height / 2) / canvas.height)
    const projection = this.projectionAt(t)
    return ShapeTooltip.detail(title, {
      aim,
      widthDeg: shape.angular?.widthDeg ?? projection.pxToDeg(shape.bounds.width),
      heightDeg: shape.angular?.heightDeg ?? projection.pxToDeg(shape.bounds.height),
      distance: this.distanceRangeAt(sourceId, t)
    }, this.naming.names.shapeTooltip, azimuthDeg => this.naming.point(azimuthDeg), metres => this.distanceText(metres))
  }

  /** The direction in the witness's sky of a point of the picture, in fractions of it from its top left. */
  private aimOfCanvasPoint(x: number, y: number): ShapeAim {
    // The scene's axes: x east, y up, z south.
    const direction = this.sceneRenderer.directionAt(x * 2 - 1, 1 - y * 2)
    const altitudeDeg = Math.asin(Math.max(-1, Math.min(1, direction.y))) * 180 / Math.PI
    return { altitudeDeg, azimuthDeg: ((Math.atan2(direction.x, -direction.z) * 180 / Math.PI) + 360) % 360 }
  }

  /** The bodies of the sky the scene draws, by the key it picks them by (see SceneRenderer.pickBodyAt). */
  private static readonly CELESTIAL_BODIES: Readonly<Record<string, CelestialBody>> = {
    sun: "Sun", moon: "Moon", Venus: "Venus", Mars: "Mars", Jupiter: "Jupiter", Saturn: "Saturn"
  }

  /** What to call the thing under the pointer. The comets are not in BODY_NAMES because there are
   * two dozen of them and they carry their own names in the catalog — a comet is a dated event
   * rather than a fixed body, which is also why the key names the apparition. */
  private bodyName(bodyKey: string): string {
    const cometId = bodyKey.startsWith(COMET_KEY_PREFIX) ? bodyKey.slice(COMET_KEY_PREFIX.length) : undefined
    const comet = cometId ? BRIGHT_COMETS.find(apparition => apparition.id === cometId) : undefined
    if (comet) return this.naming.comet(comet)
    const nova = bodyKey.startsWith(NOVA_KEY_PREFIX) ? Novae.byId(bodyKey.slice(NOVA_KEY_PREFIX.length)) : undefined
    if (nova) return this.naming.nova(nova)
    return this.naming.body(bodyKey)
  }

  /**
   * What this reader calls the things in the scene, and what it says of them: blank until their language's names have come (see
   * SceneNaming), in their language alone.
   *
   * The lookups it serves are synchronous (a hover tooltip, a compass label drawn into a frame), so
   * the names are asked for as soon as the language is known (see loadSceneNames, on connection) and
   * kept; whatever was drawn meanwhile is redone when they land.
   */
  get naming(): SceneNaming {
    return this.sceneNaming
  }

  private sceneNaming = new SceneNaming()

  /** The language sceneNaming was last asked for — so that a reconnection deciding the same one does
   * not fetch again, and a decision overtaken by a later one is dropped. */
  private namesLanguage?: UfoLanguage

  /** Settled once the scene's names, in its reader's language, are on show (see naming). */
  ready: Promise<void> = Promise.resolve()

  private async loadSceneNames(): Promise<void> {
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    if (language === this.namesLanguage) return
    this.namesLanguage = language
    const names = await loadSceneNames(language)
    if (language !== this.namesLanguage) return
    this.applySceneNaming(new SceneNaming(names))
    this.computedKindTexts.clear()
    this.loadComputedKindTexts()
  }

  /**
   * The two sentences of the loader, each letter in a span of its own so that they light up one after
   * the other, left to right, the second sentence picking up where the first ends. Words stay whole
   * (an inline block each) so that a narrow picture wraps between them, and the sentence is read out
   * once, as a label, rather than letter by letter.
   */
  /**
   * Puts a spinner over the picture while something it is made of is being fetched (the scenery of a place: a few seconds), and says what. Not the
   * loader of the first frame, which holds the picture and the clock back: this one only tells the reader that what they see is not final yet.
   */
  /** Holds the roads of the scene till the buildings asked for have come, or lets them be asked (see SceneRenderer.holdRoads). */
  holdRoads(held: boolean): void {
    this.sceneRenderer?.holdRoads?.(held)
  }

  setBusy(busy: boolean, label = ""): void {
    this.busyElement.hidden = !busy
    this.busyNote.textContent = busy ? label : ""
    this.busyElement.setAttribute("aria-label", label)
    this.busyElement.setAttribute("aria-busy", String(busy))
  }

  private renderLoaderText(notAVideo: string, simulation: string): void {
    let index = 0
    const fill = (element: HTMLElement, text: string): void => {
      element.setAttribute("aria-label", text)
      element.replaceChildren()
      text.split(" ").forEach((word, position) => {
        if (position > 0) element.append(" ")
        const wordElement = document.createElement("span")
        wordElement.className = "scene-loader-word"
        wordElement.setAttribute("aria-hidden", "true")
        for (const letter of word) {
          const span = document.createElement("span")
          span.className = "scene-loader-letter"
          span.style.setProperty("--i", String(index++))
          span.textContent = letter
          wordElement.append(span)
        }
        element.append(wordElement)
        index++
      })
    }
    fill(this.loaderNotVideo, notAVideo)
    index += 6
    fill(this.loaderNote, simulation)
  }

  private applySceneNaming(naming: SceneNaming): void {
    this.sceneNaming = naming
    if (!naming.loaded) return
    this.creditsButton.title = naming.names.credits
    this.creditsButton.setAttribute("aria-label", naming.names.credits)
    this.loader.setAttribute("aria-label", naming.names.loadingScene)
    this.renderLoaderText(naming.names.notAVideo, naming.names.isASimulation)
    this.sceneRenderer.setCompassPoints(naming.names.compassPoints)
  }

  private showHoverTooltip(event: { clientX: number, clientY: number }, text: string): void {
    const tooltip = this.hoverTooltip
    tooltip.textContent = text
    tooltip.hidden = false
    // In the top layer, once open: hidden stays what hides it again. Not every browser, nor the tests' DOM, has popovers: it is then only a fixed box, and the
    // selector below would throw.
    if (typeof tooltip.showPopover === "function") {
      // The top layer is a stack in the order things entered it, and going fullscreen puts the stage in it AFTER this popover — which
      // stays open between hovers, since leaving only sets `hidden`. The label was then painted UNDER the fullscreen stage, that is to
      // say nowhere. Shown again when the fullscreen element has changed, it re-enters the top layer above it.
      const over = this.screenFiller
      if (tooltip.matches(":popover-open") && over !== this.tooltipOver) tooltip.hidePopover()
      if (!tooltip.matches(":popover-open")) tooltip.showPopover()
      this.tooltipOver = over
    }
    const { innerWidth, innerHeight } = window
    // Beside the pointer, and kept in the window: to its left near the right edge, above it near the bottom, the pointer staying on the spot it names.
    const gap = 12
    const margin = 4
    const left = Math.min(event.clientX + gap, innerWidth - tooltip.offsetWidth - margin)
    const below = event.clientY + gap
    const top = below + tooltip.offsetHeight + margin > innerHeight ? event.clientY - gap - tooltip.offsetHeight : below
    tooltip.style.left = `${Math.max(margin, left)}px`
    tooltip.style.top = `${Math.max(margin, top)}px`
  }

  /** A stationary pointer sends no pointermove when Alt alone changes. */
  private readonly handleHoverAlt = (event: KeyboardEvent) => {
    if (event.key !== "Alt" || !this.lastHover || this.lastHover.altKey === event.altKey) return
    this.lastHover.altKey = this.hoverAlt = event.altKey
    this.hoverAt(this.lastHover)
  }

  private readonly handlePointerLeave = () => {
    this.lastHover = undefined
    this.hoverTooltip.hidden = true
    this.pointAtWitness(undefined)
    this.ghostPath.toggleAttribute("hidden", true)
    this.showCompassFor({ hovered: false })
  }

  /**
   * The detonations of the fireballs and re-entries of the recording, heard as playback reaches them (see ReentrySighting.detonationsOf):
   * worked out again only when the re-entries or the observer's place change, and like thunder, only on an ordinary frame while playing:
   * a seek does not set one off.
   */
  private hearDetonations(reentries: readonly ReentryJson[], t: number, observer: GeoPoint, withinPose: boolean): void {
    const key = `${observer.lat.toFixed(4)},${observer.lng.toFixed(4)}`
    // The list is made again every frame; the re-entries in it are the recording's own objects, the same while it is not edited.
    const known = this.detonationsFor
    if (!known || key !== known.key || reentries.length !== known.reentries.length || reentries.some((reentry, i) => reentry !== known.reentries[i])) {
      this.detonationsFor = { reentries: [...reentries], key, detonations: reentries.length ? ReentrySighting.detonationsOf(reentries, observer) : [] }
    }
    const detonations = this.detonationsFor!.detonations
    if (withinPose) return
    const previous = this.lastDetonationT
    this.lastDetonationT = t
    if (previous === undefined || t < previous || t - previous > SceneElement.DETONATION_JUMP_MS || this.ufoElement.playbackState !== "playing") return
    for (const detonation of detonations) {
      if (detonation.t > previous && detonation.t <= t) this.weatherAudio.playDetonation(detonation.loudness)
    }
  }

  /**
   * Whether a fireball or a re-entry of the recording is heard as a detonation where the observer stands (see ReentrySighting.detonationsOf):
   * something to hear, so the player's sound is not shown off. Chelyabinsk's thunder was, with its button greyed as for a silent recording.
   */
  private detonates(sighting: Sighting): boolean {
    const reentries = [...(sighting.skyEvents?.reentries ?? []), ...(this.fireballs?.reentries ?? [])]
    const pose = resolveObserverPoseAt(sighting, 0)
    const place = sighting.event.place?.[0]
    const lat = pose?.lat ?? place?.lat
    const lng = pose?.lng ?? place?.lng
    // Not kept: the editor changes a recording in place, and the fireballs of the archive arrive after it. Cheap enough, asked only when
    // the player's button is drawn, the pieces themselves being kept per re-entry (see ReentrySighting.piecesOf).
    return reentries.length > 0 && lat !== undefined && lng !== undefined
      && ReentrySighting.detonationsOf(reentries, { lat, lng, heightM: this.altitudeOf(pose) }).length > 0
  }

  /** The detonations last worked out, and what from (see hearDetonations). */
  private detonationsFor?: { reentries: readonly ReentryJson[], key: string, detonations: ReentryDetonation[] }
  private lastDetonationT?: number
  /** Longer than this between two frames is a seek, not playback: nothing it skipped over is heard. */
  private static readonly DETONATION_JUMP_MS = 2000

  /** A flash has just started on screen: its thunder follows after the time sound takes to cover
   * the distance it struck at (see LightningSchedule.thunderDelayMs). Applied here, where both the
   * flash and the audio are known; a plain timeout, since it is one delay and not per-frame state,
   * and cleared by a pause like everything else still in flight. */
  private handleLightningFlash(flash: LightningFlash): void {
    clearTimeout(this.thunderTimeoutId)
    // A film is made faster or slower than the observation went: its thunder is due at an instant of the recording (see filmFrameAt).
    if (this.filmSound) {
      this.filmThunderAtMs = this.lastTimeMs + LightningSchedule.thunderDelayMs(flash) * this.ufoElement.playbackRate
      return
    }
    this.thunderTimeoutId = window.setTimeout(() => this.weatherAudio.playThunder(), LightningSchedule.thunderDelayMs(flash))
  }

  /** Unlocks weather audio on the very first interaction with the scene, anywhere in it — needed even for a
   * read-only `<rr0-scene>` embed with no editing UI at all (e.g. a published case page whose
   * sighting.json already sets rain/wind), which has no "weather control" to hang resume() off of
   * the way SightingEditorElement's own updateWeather() does. Re-applies the current weather right
   * after resuming, since any setWeather() call made *before* this (e.g. from the sightingData
   * setter at load) was itself a no-op audio-wise while the context didn't exist yet — otherwise a
   * scene loaded with rain already set would render visible rain but never actually start the
   * sound until weather changed again, which it might never do. */
  private readonly handleFirstInteraction = () => {
    this.weatherAudio.resume()
    this.vehicleAudio?.resume()
    this.aircraftAudio?.resume()
    if (this.interacted) return
    this.interacted = true
    this.setWeather(resolveActualWeatherAt(this.ufoElement.sighting, this.lastTimeMs))
  }

  private interacted = false

  /** The player's volume and mute button over every sound this scene plays: the weather, the vehicles, the aircraft. */
  private applyLevel(): void {
    // A film's sound is at its own level, whatever the reader's.
    if (this.filmSound) return
    const level = this.ufoElement.level
    this.weatherAudio.setLevel(level)
    this.vehicleAudio?.setLevel(level)
    this.aircraftAudio?.setLevel(level)
  }

  /**
   * A gesture anywhere on the page counts while the recording plays: a replay that starts on its own (the player's page, from the
   * button that loads it, which is outside this element) must not stay silent until the reader happens to press inside the scene. Not
   * for one that is paused, which is not asking for any sound: a page of many scenes does not open them all on the first click.
   */
  private readonly handlePageGesture = () => {
    if (this.ufoElement.playbackState === "playing") this.handleFirstInteraction()
  }

  /** The reader has already pressed something on this page, which lets sound start without another gesture where the browser says so (sticky user activation). */
  private unlockIfAlreadyActivated(): void {
    if (this.interacted) return
    if ((navigator as { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) this.handleFirstInteraction()
  }

  private static readonly GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"]

  /** Reuses the nested <rr0-ufo>'s own playback clock (it already dispatches this on every
   * Player tick and every seek, mirroring <video>'s timeupdate) instead of running a second,
   * separate animation loop just for astronomy. */
  private readonly handleTimeUpdate = (event: Event) => {
    // Loading the overlay emits a seek to zero before the new interpretation,
    // frame and requested start are known. Only prepare the actual opening view.
    if (this.installingRecording) return
    this.lastTimeMs = (event as CustomEvent<{ time: number }>).detail.time
    this.syncAnimationsToPlayback()
    this.updateAstronomy(this.lastTimeMs)
    // One drawn frame per tick of playback, once everything the tick restated is in: the setters
    // above only mark the frame dirty (see SceneRenderer.render). A seek while paused is drawn by
    // the renderer's own one-shot frame request instead, so that a drag's many seeks per frame
    // still cost one drawing.
    if (this.ufoElement.playbackState === "playing") {
      // Use the display timestamp even if preparing this particular
      // instant took longer than the previous one.
      const refresh = this.ownerDocument.timeline?.currentTime
      this.sceneRenderer.frame(typeof refresh === "number" ? refresh : performance.now(), true)
      // Track moving ghosts and re-entry trails under a still pointer. A pick can read the picture back, so throttle it.
      const now = performance.now()
      if (this.lastHover && now - this.lastPlayingHoverMs >= SceneElement.PLAYING_HOVER_MS) {
        this.lastPlayingHoverMs = now
        const ghost = !this.ghostPath.hasAttribute("hidden")
        if (ghost ? this.ghostStillUnder(this.lastHover, now) : this.skyEventsShown?.reentries?.length) this.hoverAt(this.lastHover)
      }
    }
    this.placeFlightMark()
    // What the player laid over the picture from a body was measured before the body moved.
    this.ufoElement.repaintChrome()
  }

  /**
   * Makes the weather follow the player: rain falls, clouds drift, lightning strikes and the beds
   * are heard only while the observation's own clock is running. Pause a replay and it is one
   * frozen instant of a sighting — weather still going on over it would be the reader's own room,
   * not the observer's evening.
   *
   * Driven from timeupdate so a play tick, a seek and the forced repaint on pause share the
   * player's clock. Vision changes immediately on playbackchange, before the first tick.
   */
  private syncAnimationsToPlayback(): void {
    // Paused is paused, in the editor as anywhere: the picture, the weather and the sound all stop
    // with the clock. An editor once kept the weather moving over a paused recording so that an
    // author stating it could see it, and that is not the observation: a sky that moves while no
    // time passes is wrong, and it kept the editor redrawing, and its graphics card busy, for as
    // long as the page was open. Playing is how the weather is seen to move.
    const playing = this.ufoElement.playbackState === "playing"
    // While playing, the player's own tick is the frame clock (see handleTimeUpdate) and the
    // renderer runs no loop beside it. While filming, the film's own clock is (see film): the
    // weather moves as it would have been seen to, and the sound stays with the player.
    const animated = playing || this.filming
    this.sceneRenderer.setAnimationsRunning(animated, animated)
    const heard = playing || this.filmSound !== undefined
    this.weatherAudio.setPaused(!heard)
    this.vehicleAudio?.setPaused(!heard)
    this.aircraftAudio?.setPaused(!heard)
    if (playing) this.unlockIfAlreadyActivated()
    // A thunderclap is deliberately delayed by the distance sound travels (see
    // handleLightningFlash); one still in flight belongs to a flash that is no longer happening.
    if (!playing) clearTimeout(this.thunderTimeoutId)
  }

  constructor() {
    super()
    this.shadow = this.attachShadow({ mode: "open" })
    const template = document.createElement("template")
    template.innerHTML = `<style>${css}</style>${html}`
    this.shadow.appendChild(template.content.cloneNode(true))

    this.stageElement = this.shadow.getElementById("stage")!
    // The aspect-ratio-constrained box that actually gets rendered into — distinct from #stage,
    // which is what goes browser-fullscreen and gets forced to fill the whole viewport
    // regardless of aspect ratio (see sceneTemplate.ts's `.stage:fullscreen .frame` rule).
    // Resizing must track *this* element's box, not #stage's or the host's own.
    this.frameElement = this.shadow.getElementById("frame")!
    this.sceneCanvas = this.shadow.getElementById("scene-canvas") as HTMLCanvasElement
    this.sceneRenderer = new SceneRenderer(this.sceneCanvas)
    this.sceneRenderer.onReferencesSettled = () => this.dispatchEvent(new CustomEvent(REFERENCES_CHANGE_EVENT))
    const loader = this.shadow.getElementById("scene-loader")!
    this.loaderNote = this.shadow.getElementById("scene-loader-note")!
    this.loaderNotVideo = this.shadow.getElementById("scene-loader-not-video")!
    this.busyElement = this.shadow.getElementById("scene-busy")!
    this.busyNote = this.shadow.getElementById("scene-busy-note")!
    this.loader = loader
    this.poster = new ScenePoster(this.shadow.getElementById("scene-poster") as HTMLImageElement, () => {
      // The poster goes while the scene still waits: the loader comes at once, with no pause before its first appearance.
      this.loader.style.animationDelay = !this.poster.up && this.holding ? "0s" : ""
      this.applyHold()
    })
    this.sceneRenderer.onContextChange = lost => {
      this.dispatchEvent(new CustomEvent("scenecontextchange", { bubbles: true, composed: true, detail: { lost } }))
    }
    const showProgress = (percent: number) => {
      loader.setAttribute("aria-valuenow", String(percent))
      loader.style.setProperty("--progress", `${percent}%`)
    }
    this.sceneRenderer.onFirstFrameProgress = showProgress
    this.sceneRenderer.onFirstFrameHold = holding => {
      showProgress(holding ? 0 : 100)
      this.holding = holding
      this.applyHold()
    }
    this.hoverTooltip = this.shadow.getElementById("hover-tooltip")!
    this.ghostPath = this.shadow.getElementById("ghost-path") as unknown as SVGSVGElement
    this.flightMark = this.shadow.getElementById("flight-mark") as unknown as SVGSVGElement

    // Created imperatively rather than left inline in the template markup — see
    // SightingEditorElement's constructor for why (an inline tag parsed from
    // template.content.cloneNode(true) isn't upgraded to its class instance yet at this point).
    this.ufoElement = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    this.weatherAudio = new WeatherAudio(undefined, () => this.sceneRenderer.impactSurface(), this.ufoElement.liveAudioOutput)
    this.ufoElement.classList.add("ufo-overlay")
    // The phenomena stand in the scene below, not on the overlay — see UfoElement.paintsShapes.
    this.ufoElement.paintsShapes = false
    this.ufoElement.observerMapSnapshotSource = snapshots => this.snapshotMapOf(snapshots)
    this.ufoElement.addressOf = src => this.sceneRenderer.documentRelative(src)
    // Attributes set before this element upgraded are already on it — attributeChangedCallback has
    // not fired for them, since the nested player did not exist yet.
    this.forwardPlayerAttributes()
    // The map is drawn by the nested player, but only this element can turn a view: it owns the 3D.
    this.ufoElement.seenInSkyAt = t => this.seenInSkyAt(t)
    this.ufoElement.addEventListener("lookat", event => this.lookToward((event as CustomEvent).detail))
    this.ufoElement.style.setProperty("--ufo-canvas-background", "transparent")
    this.ufoElement.style.setProperty("--ufo-canvas-border", "none")
    // Otherwise the nested <rr0-ufo>'s own fullscreen button would fullscreen just its own stage
    // (its transparent overlay canvas + toolbar), hiding the 3D backdrop — a sibling outside it.
    this.ufoElement.fullscreenTarget = this.stageElement
    this.ufoElement.bindPlaybackKeys(this)
    // The overlay widened to the screen, or narrowed back: the sky follows (see applyFrameFormat).
    this.ufoElement.addEventListener(UfoElement.FRAME_FORMAT_EVENT, () => this.applyFrameFormat())
    // There is a scene around the phenomenon to look round, from the witness's place (see PlayerInspection).
    this.ufoElement.addEventListener("playbackchange", () => this.syncVision())
    // A press gives us the down-to-click interval. External controls enter directly
    // through startPlaybackClock. Only the subsequent timeupdate starts the voices.
    this.ufoElement.addEventListener("playintent", () => {
      if (this.filmSound) return
      this.unlockIfAlreadyActivated()
      this.vehicleAudio?.prepare()
      this.aircraftAudio?.prepare()
    })
    this.ufoElement.inspectionScene = {
      setLookOffset: (yawDeg, pitchDeg) => this.setLookOffset(yawDeg, pitchDeg),
      roadGradeDeg: () => this.roadGradeDeg,
      horizonPointAt: azimuthDeg => this.horizonPointAt(azimuthDeg),
      directionAt: (ndcX, ndcY) => this.directionAt(ndcX, ndcY),
      compassPoint: azimuthDeg => this.naming.point(azimuthDeg),
      setInspecting: active => this.syncVision(active),
      setUnclipped: unclipped => this.sceneRenderer.setUnclipped(unclipped),
      turningView: change => this.sceneRenderer.turningView(change)
    }
    this.shadow.getElementById("ufo-slot")!.replaceWith(this.ufoElement)
    // The credits: this element lists them behind its own button (see ownCredits), so the map
    // never prints its licence over the ground.
    this.ufoElement.creditShownExternally = true
    this.creditsButton = this.shadow.getElementById("credits-button") as HTMLButtonElement
    const creditsPanel = this.shadow.getElementById("credits-panel")!
    const creditsList = this.shadow.getElementById("credits-list")!
    creditsPanel.addEventListener("beforetoggle", event => {
      if ((event as ToggleEvent).newState === "open") SceneCredits.fill(creditsList, this)
    })
    this.sceneRenderer.onMapSubjectBounds = bounds => this.ufoElement.setMapSubjectBounds(bounds)
    this.sceneRenderer.observerMapOpen = this.ufoElement.observerMapOpen
    this.ufoElement.onObserverMapVisibility = open => { this.sceneRenderer.observerMapOpen = open }
    // A body whose model could not be had is said, not drawn as a shape it is not (see BodySystem.modelFailures).
    this.sceneRenderer.onBodyModelFailures = failures => this.ufoElement.showModelFailures(failures.map(({ bodyId, retryable }) => ({
      title: this.interpretationShown?.bodies.find(body => body.id === bodyId)?.title ?? bodyId, retryable
    })), () => this.sceneRenderer.retryBodyModels())
    this.ufoElement.addEventListener("timeupdate", this.handleTimeUpdate)
    // Playing is what takes the cover away — the scene behind it is shown at once if whole, else behind the loader.
    this.ufoElement.addEventListener("revealrequest", () => this.poster.release())
    // A thumbnail the mouse has left is paused, under its cover again.
    this.ufoElement.addEventListener(MINIFIED_RESET_EVENT, () => this.poster.restore())
    this.ufoElement.seekPreviewPainter = (t, canvas) => this.seekPreviewOf(canvas).paint(t, canvas)
    // A film of the recording, where the browser can encode one (see film).
    if (typeof VideoEncoder !== "undefined" && typeof OffscreenCanvas !== "undefined") {
      this.ufoElement.filmer = {
        film: (options, onProgress, signal) => this.film(options, onProgress, signal),
        generativeKit: (options, onProgress, signal) => this.generativeKit(options, onProgress, signal),
        fileName: () => this.filmFileName(),
        kitFileName: () => this.filmFileName().replace(/\.mp4$/, " - kit.zip"),
        pictureSize: () => this.filmPictureSize(),
        hasMap: () => this.ufoElement.hasObserverMap,
        durationS: () => this.ufoElement.seekableDuration / this.filmRate() / 1000,
        positionS: () => this.ufoElement.currentTime / this.filmRate() / 1000
      }
    }
    // The weather is heard through this element, the button that silences it is the player's.
    this.ufoElement.addEventListener("mutedchange", () => this.applyLevel())
    // What the player's sound button must also answer for: the van's engine, an aircraft of the decor in flight, a body of the reading on
    // show that is heard, the rain and the wind (see UfoElement.ambientSound). Each asks what the scene asks before it plays it, or the
    // button said there was nothing to hear while the Concorde roared (its aircraft states no engine: what flies is heard by itself).
    this.ufoElement.ambientSound = sighting => ObserverRide.of(sighting) !== undefined
      || sighting.decor.some(decor => decor.engine !== undefined)
      || sighting.decor.some(decor => DecorAircraft.kindOf(decor, this.decorModelSounds.get(decor.model?.id ?? "")) !== undefined)
      || this.interpretationShown?.bodies.some(body => body.sound) === true
      || sighting.weatherTrack.allKeyframes.some(frame => frame.weather.precipitationType !== "none" || frame.weather.windSpeed > 1)
      || this.detonates(sighting)
      // The aircraft of a record of traffic, once some of them are found to be within hearing.
      || (this.traffic?.audible?.size ?? 0) > 0
    this.ufoElement.addEventListener("referenceview", event => this.applyReferenceView((event as CustomEvent<ReferenceViewDetail>).detail))
    this.ufoElement.addEventListener("traceview", event => this.sceneRenderer.setTracesShown((event as CustomEvent<{ shown: boolean }>).detail.shown))
    this.ufoElement.canvasElement.addEventListener("pointermove", this.handlePointerMove)
    // The same menu for a right click or a finger held. First: the click that may end that touch is not one on the witness.
    new LongPress(this.ufoElement.canvasElement, event => this.witnessAt(event), (event, key) => this.askWitnessMenu(event, key))
    this.ufoElement.canvasElement.addEventListener("contextmenu", event => this.askWitnessMenu(event, this.witnessAt(event)))
    // Before the click plays or pauses (see UfoElement).
    this.ufoElement.canvasElement.addEventListener("pointerdown", event => { this.pressedAt = { x: event.clientX, y: event.clientY } }, true)
    this.ufoElement.canvasElement.addEventListener("click", this.handleWitnessClick, true)
    this.ufoElement.shapeDetail = (hit, title) => this.shapeDetail(hit.sourceId, hit.shape, title)
    this.ufoElement.canvasElement.addEventListener("pointerleave", this.handlePointerLeave)
    // On the element itself and while capturing, so any press inside it counts: the play button
    // of the playback bar above all, which is how a reader starts a replay, and which a listener on
    // the canvas alone never heard. A storm replayed from its own button was silent. Events from the
    // shadow trees inside are composed and reach this element retargeted.
    // Kept, not removed after the first: a phone counts only a touch's END (or a click) as the gesture
    // that unlocks sound, and unlocks it again after an interruption — see AudioUnlock.
    for (const type of SceneElement.GESTURES) {
      this.addEventListener(type, this.handleFirstInteraction, true)
    }
  }

  /**
   * Which of a recording's languages this reader reads — see SaidText.
   *
   * Built on demand and cached, not at construction: it reads the nearest `[lang]` ancestor, and
   * an element still being upgraded has none yet. Dropped on connection, so that moving this
   * element into a section that declares another language is honoured.
   */
  private get said(): SaidTexts {
    return this.saidTexts ??= new SaidTexts(HostLocale.preferencesFor(this))
  }

  private saidTexts?: SaidTexts

  /** The names of the investigator's lines in this reader's language, held until the traces or the
   * language change so that the renderer is handed the same map every tick. */
  private traceLabelsFor?: { traces: unknown; language: string; labels: ReadonlyMap<string, string> }

  /**
   * How the lights of the vehicle the witness sits in are set at t, and which way it goes: the witness's own beam, which the renderer gives the
   * shadows the beams of the other vehicles go without (see HeadlightSystem). Its lamps are set as any vehicle's of the decor (see
   * resolveDecorHeadlightsAt), "auto" going by the Sun. Nothing where they sit in none, or in a machine that is flown: an airliner's cockpit has no
   * dipped beam on a road, and the two spot lights given to Duboc's A320 left every lit surface of the scene undrawn, its flight deck first.
   */
  private observerHeadlightsAt(sighting: Sighting, t: number): { setting: HeadlightMode | "auto", headingDeg: number } | undefined {
    const vehicle = ObserverRide.decorOf(sighting, t)
    if (vehicle?.kind !== "vehicle") return undefined
    // A vehicle driven that says nothing of its lights has them as a driver does, "auto" (see ObserverVehicle.headlights); one that says it is lit
    // or not, as it says.
    const stated = Headlights.at<HeadlightMode | "auto">(vehicle.headlights, vehicle.headlightKeyframes, t)
    const setting = stated ?? (vehicle.lit === undefined && !vehicle.litKeyframes?.length ? "auto" : resolveDecorLitAt(vehicle, t) ? "dipped" : "off")
    const headingDeg = vehicle.track?.length ? resolveDecorPlacementAt(vehicle, t).headingDeg ?? this.travelHeadingAt(sighting, t) : this.travelHeadingAt(sighting, t)
    return { setting, headingDeg }
  }

  /** The way the observer is going at t, degrees clockwise from north: that of his move over the next moments, or the one he faces where he does not move. */
  private travelHeadingAt(sighting: Sighting, t: number): number {
    const here = resolveObserverPoseAt(sighting, t)
    if (!here) return 0
    for (const step of [400, -400]) {
      const there = resolveObserverPoseAt(sighting, t + step)
      if (!there || here.lat === undefined || here.lng === undefined || there.lat === undefined || there.lng === undefined) break
      const move = geoToLocalMeters(there.lat, there.lng, here.lat, here.lng)
      if (Math.hypot(move.x, move.z) < 0.8) continue
      // Along the way he goes: ahead in time, or back from where he came.
      const degrees = Math.atan2(move.x, -move.z) * 180 / Math.PI + (step < 0 ? 180 : 0)
      return (degrees + 360) % 360
    }
    return here.headingDeg ?? 0
  }

  /** The places of a recording's track, for the ground to know which way the observer goes: nothing for an observer who stands still. Kept while the track is. */
  private routeCache?: { track: unknown, count: number, route: { lat: number; lng: number }[] | undefined }

  private routeOf(track: { allKeyframes: ReadonlyArray<{ pose: { lat?: number; lng?: number } }> }): { lat: number; lng: number }[] | undefined {
    const frames = track.allKeyframes
    if (this.routeCache?.track === track && this.routeCache.count === frames.length) return this.routeCache.route
    const places = frames.flatMap(frame => frame.pose.lat !== undefined && frame.pose.lng !== undefined ? [{ lat: frame.pose.lat, lng: frame.pose.lng }] : [])
    const route = places.length >= 2 ? places : undefined
    this.routeCache = { track, count: frames.length, route }
    return route
  }

  private traceLabels(traces: InvestigatorTrace[]): ReadonlyMap<string, string> {
    const language = HostLocale.preferencesFor(this).join()
    if (this.traceLabelsFor?.traces !== traces || this.traceLabelsFor.language !== language) {
      const labels = new Map<string, string>()
      for (const trace of traces) {
        const name = this.said.read(trace.title)
        if (name) labels.set(trace.id, name)
      }
      this.traceLabelsFor = { traces, language, labels }
    }
    return this.traceLabelsFor.labels
  }

  connectedCallback(): void {
    ModuleRegistry.changes.addEventListener("change", this.onModulesChanged)
    this.saidTexts = undefined
    this.ready = this.loadSceneNames()
    this.sceneRenderer.restoreContext()
    this.resizeToStage()
    if (!this.sceneRenderer.recordingPending) this.updateAstronomy(this.lastTimeMs)
    void this.loadStars()

    // Keeps the 3D canvas' backing resolution matched to its actual displayed size (e.g. a
    // responsive page width change, or entering/exiting fullscreen) — observing #frame (not the
    // host element) is what actually changes size in both cases; the host's own layout box
    // doesn't necessarily change just because a shadow-DOM-nested descendant goes fullscreen.
    this.resizeObserver = new ResizeObserver(() => this.resizeToStage())
    this.resizeObserver.observe(this.frameElement)
    this.watchVisibility()
    // Belt-and-suspenders: ResizeObserver timing around fullscreen transitions is inconsistent
    // across browsers (some fire a frame late, or with an intermediate size mid-transition) —
    // explicitly reacting to fullscreenchange too removes any doubt. Same event UfoElement
    // already listens to for its own button icon sync.
    document.addEventListener("fullscreenchange", this.handleFullscreenChange)
    document.addEventListener("keydown", this.handleHoverAlt, true)
    document.addEventListener("keyup", this.handleHoverAlt, true)
    window.addEventListener("blur", this.handlePointerLeave)
    for (const type of SceneElement.GESTURES) document.addEventListener(type, this.handlePageGesture, true)

    const src = this.getAttribute("src")
    if (src) {
      void this.loadFromSrc(src)
    }
  }

  /**
   * Suspends the scene while it is out of the reader's sight (scrolled past, in a closed panel, in a
   * hidden tab of the page) and wakes it when it comes back: nothing is drawn or computed for a
   * picture nobody sees, which is most of what an open editor or a long catalogue page cost.
   * Playback is paused, not just hidden: a replay going on behind the reader's back is a clock
   * running for nobody, with its sound still on. It stays paused when the scene returns, the way the
   * catalogue's own cards do (see DemosPage); the play button is where it starts again.
   *
   * A margin around the viewport, so that the first frame is drawn before the scene arrives rather
   * than after.
   *
   * Not for a scene that is out of sight ON PURPOSE, which is drawn from all the same: the one the seek
   * bar's preview is taken from stands outside the page (see SeekPreview) and, watched like the rest, was
   * suspended at once, drew no frame, and the picture over the bar never came. It says so with the
   * attribute `always-live`.
   */
  private watchVisibility(): void {
    this.visibilityObserver?.disconnect()
    if (typeof IntersectionObserver === "undefined" || this.hasAttribute("always-live")) return
    this.visibilityObserver = new IntersectionObserver(entries => {
      const visible = entries[entries.length - 1].isIntersecting
      if (visible) {
        this.sceneRenderer.resume()
        return
      }
      this.ufoElement.pause()
      this.sceneRenderer.suspend()
    }, { rootMargin: "100px" })
    this.visibilityObserver.observe(this)
  }

  private visibilityObserver?: IntersectionObserver

  disconnectedCallback(): void {
    ModuleRegistry.changes.removeEventListener("change", this.onModulesChanged)
    this.visibilityObserver?.disconnect()
    this.resizeObserver?.disconnect()
    document.removeEventListener("fullscreenchange", this.handleFullscreenChange)
    document.removeEventListener("keydown", this.handleHoverAlt, true)
    document.removeEventListener("keyup", this.handleHoverAlt, true)
    window.removeEventListener("blur", this.handlePointerLeave)
    for (const type of SceneElement.GESTURES) document.removeEventListener(type, this.handlePageGesture, true)
    // Otherwise the twinkle animation loop (a continuous requestAnimationFrame chain, unlike the
    // one-shot renders before it) keeps running forever into a detached canvas after unmount.
    this.sceneRenderer.stopTwinkle()
    clearTimeout(this.thunderTimeoutId)
    this.weatherAudio.dispose()
    this.vehicleAudio?.dispose()
    this.aircraftAudio?.dispose()
    this.seekPreview?.dispose()
    this.seekPreview = undefined
    // The graphics context goes back to the browser once it is clear this element is not merely
    // being moved (a move is a disconnection and a reconnection in the same task) — see
    // SceneRenderer.releaseContext.
    queueMicrotask(() => {
      if (!this.isConnected) this.sceneRenderer.releaseContext()
    })
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string): void {
    if (name === "src" && newValue && newValue !== oldValue && this.isConnected) {
      void this.loadFromSrc(newValue)
    }
    if ((name === "star-catalog-src" || name === "deep-star-catalog-src") && newValue !== oldValue && this.isConnected) {
      void this.loadStars()
    }
    if (name === "show-compass" && newValue !== oldValue) {
      this.sceneRenderer.setShowCompass(this.hasAttribute("show-compass"))
    }
    // How many device pixels per CSS pixel at most — the display's own when absent. The scene
    // adapts below it while its frames are late; see SceneRenderer.setMaxPixelRatio.
    if (name === "max-pixel-ratio" && newValue !== oldValue) {
      const ratio = Number(newValue)
      this.sceneRenderer.setMaxPixelRatio(Number.isFinite(ratio) && ratio > 0 ? ratio : Math.min(window.devicePixelRatio || 1, 2))
    }
    if ((name === OBSERVER_MAP_ATTRIBUTE || name === MILESTONES_ATTRIBUTE || name === MINIFIED_ATTRIBUTE) && newValue !== oldValue) {
      this.forwardPlayerAttributes()
    }
    // A thumbnail has no credits button nor names under the pointer: its own chrome is the player's three (see MINIFIED_ATTRIBUTE).
    if (name === MINIFIED_ATTRIBUTE) this.stageElement.classList.toggle("minified", newValue !== null)
  }

  /** Passes the page's own instructions about the player's overlays down to the `<rr0-ufo>` that
   * owns them — they live on the nested player's stage, but a page embedding this element has never
   * heard of that player and writes the tag it actually wrote. Same for `<rr0-sighting>` above. */
  private forwardPlayerAttributes(): void {
    for (const attribute of [OBSERVER_MAP_ATTRIBUTE, MILESTONES_ATTRIBUTE, MINIFIED_ATTRIBUTE]) {
      // The value too, not only the presence: `show-observer-map="false"` says something.
      const value = this.getAttribute(attribute)
      if (value === null) this.ufoElement.removeAttribute(attribute)
      else this.ufoElement.setAttribute(attribute, value)
    }
  }

  /** Shows the compass labels whether or not the pointer is over the scene — see
   * SceneRenderer.setCompassForced's own doc comment. A direct method rather than another
   * observed attribute since it's meant to change far more often than `show-compass`'s one-time setup. */
  setCompassForced(forced: boolean): void {
    this.showCompassFor({ forced })
  }

  /** Why the compass labels (see show-compass) are shown, if they are: the pointer over the scene, or setCompassForced. */
  private compassHovered = false
  private compassForced = false

  private showCompassFor(reason: { hovered?: boolean, forced?: boolean }): void {
    this.compassHovered = reason.hovered ?? this.compassHovered
    this.compassForced = reason.forced ?? this.compassForced
    this.sceneRenderer.setCompassForced(this.compassForced || this.compassHovered)
  }

  /**
   * Turns the view until a place on the observer's map is in front of the reader.
   *
   * A look-around, never an edit: what the observer stated they faced stays exactly as recorded, and
   * this is added on top of it (see SceneRenderer.setLookOffset). Clicking the observer's own dot
   * puts it back — "show me what he was looking at" is the one thing a reader can want that has no
   * bearing of its own.
   *
   * Level with the horizon rather than aimed down at the ground: everything the map carries is a
   * thing standing ON that ground, a few metres tall at most and tens or hundreds of metres away,
   * so the angle down to its feet is a fraction of a degree and pitching by it would only tilt the
   * horizon for no gain.
   */
  private lookToward(detail: { kind: string; lat: number; lng: number; azimuthDeg?: number; altitudeDeg?: number }): void {
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, this.lastTimeMs)
    if (detail.kind === "observer" || pose?.lat === undefined || pose.lng === undefined || pose.headingDeg === undefined) {
      this.setLookOffset(0, 0)
      return
    }
    // A phenomenon is looked at where it was seen, at its height too.
    if (detail.azimuthDeg !== undefined) {
      return this.setLookOffset(((((detail.azimuthDeg - pose.headingDeg) % 360) + 540) % 360) - 180, (detail.altitudeDeg ?? 0) - pose.pitchDeg)
    }
    const { x, z } = geoToLocalMeters(detail.lat, detail.lng, pose.lat, pose.lng)
    if (Math.hypot(x, z) < 1) return this.setLookOffset(0, 0)
    // Local metres are east and SOUTH-positive (see GeoProjection), so north is -z — the same
    // conversion setObserverPose's own heading uses, read the other way round.
    const bearingDeg = (((Math.atan2(x, -z) * 180) / Math.PI) + 360) % 360
    this.setLookOffset(((((bearingDeg - pose.headingDeg) % 360) + 540) % 360) - 180, -pose.pitchDeg)
  }

  /** Turns the 3D view and the overlay painted on it together — one is the observer's field of view
   * and the other is what they saw in it, so they cannot be aimed separately. */
  private setLookOffset(yawDeg: number, pitchDeg: number): void {
    // Asked for before the turn asks to be drawn, so that the next frame restates the scene and then draws it, not the other way round.
    this.restateAfterTurn()
    // The view turns, the world stays: see SceneRenderer.turningView.
    this.sceneRenderer.turningView(() => {
      this.sceneRenderer.setLookOffset(yawDeg, pitchDeg)
      this.ufoElement.setLookOffset(yawDeg, pitchDeg)
    })
  }

  private turnRestateFrame?: number

  /**
   * Restates the scene once at the next frame, however many turns came before it: what is hidden of the phenomena is read where they are
   * painted, which a turn moves (see pushPhenomenaAt). It was restated at every turn, and a drag turns the view twice for each move of the
   * pointer (see PlayerInspection.keepUnder): from Silly's van, four restatements of the whole scene for each, forty milliseconds a frame.
   */
  private restateAfterTurn(): void {
    if (this.turnRestateFrame !== undefined) return
    this.turnRestateFrame = requestAnimationFrame(() => {
      this.turnRestateFrame = undefined
      if (this.isConnected) this.sceneRenderer.turningView(() => this.updateAstronomy(this.lastTimeMs))
    })
  }


  /** Applies a weather condition to both the visual renderer and the ambient/wind audio — called
   * every tick from updateAstronomy() (weather is now itself resolved per-instant from a keyframe
   * track, see Sighting.resolveWeatherAt, same as observer pose) as well as once explicitly from
   * handleFirstInteraction (to re-apply whatever's current the moment audio unlocks). Callers
   * always pass an already-resolved Weather — resolveWeatherAt itself never returns undefined, it
   * falls all the way through to DEFAULT_WEATHER — so this takes a required Weather, not an
   * optional one to default here. */
  /** Rendering preference only; the cloud model remains on the weather timeline. */
  setCloudRendering(mode: CloudRendering): void {
    this.sceneRenderer.setCloudRendering(mode)
  }

  setWeather(weather: Weather): void {
    this.sceneRenderer.setWeather(weather)
    // Muffled by whatever the observer rides in, which is why rain on a closed van is a patter and not the roar it is outside it.
    this.weatherAudio.setOutsideHeard(ObserverRide.transmission(ObserverRide.of(this.ufoElement.sighting, this.ufoElement.currentTime)))
    this.weatherAudio.setAmbient(weather.precipitationType, weather.precipitationIntensity * (weather.precipitationAmount ?? 1),
      weather.windSpeed, weather.precipitationSize, weather.precipitationBounce)
    // And what is heard of the things that make a noise where the observer is, whose traffic is a bed as the wind is (see HeardNoise).
    const heard = this.heardAt(this.ufoElement.sighting, this.ufoElement.currentTime)
    this.weatherAudio.setAround(AmbientNoise.aroundBedRms(heard), AmbientNoise.aroundBedShape(heard) ?? [])
  }

  /**
   * What the observer hears at `t` of the things that make a noise (see HeardNoise): what the decor gives off, from where they are then (a
   * witness who walks away from a road hears less of it, see DecorNoise), and what the recording counts around them (see AroundNoise).
   */
  heardAt(sighting: Sighting, t: number): HeardNoise {
    return HeardNoises.sum(DecorNoise.at(sighting.decor, this.listenerAt(sighting, t), t), AroundNoise.heard(sighting.around))
  }

  /** Where the observer is at `t`, in metres east and north of the observer's place at t=0. */
  private listenerAt(sighting: Sighting, t: number): { eastM: number, northM: number } {
    const pose = resolveObserverPoseAt(sighting, t)
    const origin = SightingPositions.originOf(sighting)
    return pose?.lat !== undefined && pose.lng !== undefined && origin ? SaidPositions.toLocal({ lat: pose.lat, lng: pose.lng }, origin) : { eastM: 0, northM: 0 }
  }

  /**
   * The quietest the things that make a noise are where the observer goes: at the start and at each of their keyframes. What can be heard
   * against nothing louder is all that can be heard at all.
   */
  private quietestHeard(sighting: Sighting): HeardNoise {
    const times = [0, ...sighting.observerTrack.allKeyframes.map(keyframe => keyframe.t)]
    return times.map(t => this.heardAt(sighting, t)).reduce((quietest, heard) => HeardNoises.dbA(heard) < HeardNoises.dbA(quietest) ? heard : quietest)
  }

  /** The roads of the decor as the renderer draws them, kept while the decor is the same array (see DecorRoads.stated). */
  private statedRoadsOf(decor: readonly DecorObject[], removed?: readonly DecorObject[]): StatedRoad[] {
    if (this.statedRoads?.decor !== decor || this.statedRoads.removed !== removed) {
      const adopted = DecorRoads.adopted(decor)
      for (const object of removed ?? []) if (object.wayId) adopted.add(object.wayId)
      this.statedRoads = { decor, removed, roads: DecorRoads.stated(decor), adopted }
    }
    return this.statedRoads.roads
  }

  private statedRoads?: { decor: readonly DecorObject[], removed?: readonly DecorObject[], roads: StatedRoad[], adopted: ReadonlySet<string> }

  /** The roads the survey reports round the place, which an author can adopt into the decor (see SceneRenderer.surveyedRoads). */
  surveyedRoads(): { ways: readonly RoadWay[], attribution?: string } | undefined {
    return this.sceneRenderer.surveyedRoads()
  }

  /** Optional editing tools share the renderer's actual projection and cloud density. */
  pickCloudAt(ndcX: number, ndcY: number) {
    return this.sceneRenderer.pickCloudAt(ndcX, ndcY)
  }

  cloudDirectionAt(ndcX: number, ndcY: number) {
    return this.sceneRenderer.cloudDirectionAt(ndcX, ndcY)
  }

  /** Finds which decor object (if any) sits under normalized device coordinates — a thin
   * passthrough to SceneRenderer.pickDecorAt, same "expose one method, not the whole renderer"
   * convention as setWeather/currentTerrainAttribution above. Used by SightingEditorElement's own
   * right-click handler (see its onContextMenu) to offer "view this observer's account". */
  pickDecorAt(ndcX: number, ndcY: number): string | undefined {
    // A lamp is found near where it is drawn, and so is its image in the glass, which picks the lamp (see SceneRenderer.pickLampAt).
    return this.sceneRenderer.pickLampAt(ndcX, ndcY)?.id ?? this.sceneRenderer.pickDecorAt(ndcX, ndcY)
  }

  /** The window of a building's facade under a point of the picture — see SceneRenderer.pickFacadeWindowAt. */
  pickFacadeWindowAt(ndcX: number, ndcY: number): { decorId: string, place: FacadeWindowPlace } | undefined {
    return this.sceneRenderer.pickFacadeWindowAt(ndcX, ndcY)
  }

  /** Where the glass of a window of a building is on the picture — see SceneRenderer.windowScreenQuad. */
  windowScreenQuad(decorId: string, place: FacadeWindowPlace): Array<{ x: number, y: number }> | undefined {
    return this.sceneRenderer.windowScreenQuad(decorId, place)
  }

  /** The rectangle a decor object covers on the picture — see SceneRenderer.decorScreenBox. */
  decorScreenBox(id: string): { minX: number, minY: number, maxX: number, maxY: number } | undefined {
    return this.sceneRenderer.decorScreenBox(id)
  }

  /** A decor object's box as the picture bends it, with the points its handles stand on — see SceneRenderer.decorScreenFrame. */
  decorScreenFrame(id: string): ReturnType<SceneRenderer["decorScreenFrame"]> {
    return this.sceneRenderer.decorScreenFrame?.(id)
  }

  /** How far from where it was put a decor object is drawn — see SceneRenderer.decorDrawnOffset. */
  decorDrawnOffset(id: string): { eastM: number, northM: number } | undefined {
    return this.sceneRenderer.decorDrawnOffset(id)
  }

  /** Where a point of the picture meets the ground the decor object stands on — see
   * SceneRenderer.decorGroundPointAt. */
  decorGroundPointAt(id: string, ndcX: number, ndcY: number, heightM = 0): { x: number, z: number } | undefined {
    return this.sceneRenderer.decorGroundPointAt(id, ndcX, ndcY, heightM)
  }

  /** Metres per unit of normalised picture height at a decor object — see SceneRenderer.decorMetresPerNdcY. */
  decorMetresPerNdcY(id: string): number {
    return this.sceneRenderer.decorMetresPerNdcY(id)
  }

  /** How high above its base a decor object is pressed — see SceneRenderer.decorGrabHeightAt. */
  decorGrabHeightAt(id: string, ndcX: number, ndcY: number): number {
    return this.sceneRenderer.decorGrabHeightAt(id, ndcX, ndcY)
  }

  /** The rectangle a body covers on the picture — see SceneRenderer.bodyScreenBox. */
  bodyScreenBox(id: string): { minX: number, minY: number, maxX: number, maxY: number } | undefined {
    return this.sceneRenderer.bodyScreenBox(id)
  }

  /** Which of the interpretation's bodies stands under a point of the picture — see
   * SceneRenderer.pickPlacedBodyAt. */
  pickPlacedBodyAt(ndcX: number, ndcY: number): string | undefined {
    return this.sceneRenderer.pickPlacedBodyAt(ndcX, ndcY)
  }

  /** Unlocks weather audio — see WeatherAudio.resume's own doc comment on why this needs a real
   * user gesture. SightingEditorElement calls this from its own weather toolbar's first interaction
   * (handleFirstInteraction covers the other case: a read-only embed with no editing UI at all). */
  resumeWeatherAudio(): void {
    this.weatherAudio.resume()
    this.vehicleAudio?.resume()
    this.aircraftAudio?.resume()
  }

  /** Fetches a SightingRecordingJson from `url` and loads it — what the `src` attribute uses. */
  async loadFromSrc(url: string): Promise<void> {
    const fetching = SightingFetch.recording(url)
    this.holdForNewScene(fetching)
    const json = (await fetching) as SightingRecordingJson
    this.documentUrl = new URL(url, location.href).href
    // Its cover picture, if it has one, stands in for the loader until play is asked — see showPoster.
    this.showPoster(json.image, this.documentUrl, !this.ufoElement.playRequested)
    this.sightingData = json
  }

  private loader!: HTMLElement
  private poster!: ScenePoster
  private transitionCover?: HTMLImageElement | HTMLCanvasElement

  /**
   * Shows the recording's cover picture at once, in place of the loader, until the reader asks to play; the scene is prepared behind it.
   * Without a picture the loader shows as always. Set it AFTER `sightingData`'s hold has begun or before: either way, it is the poster
   * that stands while the scene waits. With `up` false (play already asked) the picture is only kept, for a thumbnail the mouse leaves.
   */
  showPoster(image: string | undefined, base?: string, up = true): void {
    this.poster.show(image, base, up)
  }

  /** Puts on screen what the hold on the first frame asks for: the loader, or the poster standing in for it. */
  private applyHold(): void {
    const holding = this.holding
    const covered = this.poster.up
    if (!holding) this.loader.classList.remove("immediate")
    if (!holding && this.transitionCover) {
      this.transitionCover.remove()
      this.transitionCover = undefined
    }
    this.loader.hidden = !holding || covered || this.transitionCover instanceof HTMLImageElement
    // Nothing of the scene under the black screen or the cover is named: not an object's tooltip, not the account's first moment
    if (holding || covered) this.hoverTooltip.hidden = true
    this.ufoElement.namesHeld = holding || covered
    // The sentence saying what this is not (a video) has the picture to itself while it waits: the
    // account's first moment would be printed over it, both centred, and neither could be read.
    // The poster is no different: it has neither the caption nor the controls over it.
    this.ufoElement.captionHeld = holding || covered
    // Nor are the controls: on a phone they stood over the sentence saying what this is.
    this.ufoElement.controlsHeld = holding || covered
    // And the clock: the observation does not begin behind the loader.
    this.ufoElement.holdClock(holding)
  }

  /** Give a manual selection immediate feedback for the current or upcoming hold.
   * Never show anything once the picture is ready, even on a synchronous switch. */
  requestImmediateLoader(): void {
    this.loader.classList.add("immediate")
  }

  /**
   * Shows the loader, and keeps the frame on screen, until the recording about to be set is drawn
   * whole — see SceneRenderer.holdForNewScene. For loading a new recording, never for an edit of
   * the one on show: an edit is seen as it is made.
   */
  holdForNewScene(arrival?: Promise<unknown>, cover?: HTMLImageElement | "keep-frame"): void {
    const immediate = this.loader.classList.contains("immediate")
    const delayFrom = cover === "keep-frame" && !immediate && (this.loader.hidden || !this.loader.classList.contains("delayed"))
      ? performance.now() : undefined
    if (arrival) {
      // Repeated holds (case, witness, terrain) share the same animation and deadline.
      this.loader.classList.toggle("delayed", cover === "keep-frame" && !immediate)
      this.loader.style.animationDelay = ""
      if (cover === "keep-frame") {
        // A second selection during a hold still has the same outgoing frame.
        if (!immediate && !this.transitionCover) this.transitionCover = this.keepFrame()
      } else {
        this.transitionCover?.remove()
        this.transitionCover = cover
        if (cover) {
          cover.className = "scene-poster"
          this.frameElement.append(cover)
        }
      }
    }
    this.sceneRenderer.holdForNewScene(arrival)
    if (delayFrom !== undefined) {
      // Start the CSS delay at the request. Preparing the new pose can take hundreds
      // of milliseconds before the browser gets its next opportunity to paint.
      const fade = this.loader.getAnimations?.().find(animation => (animation as CSSAnimation).animationName === "scene-loader-appear")
      if (fade) fade.startTime = delayFrom
    }
  }

  /** Changing the recording's aspect ratio clears the WebGL canvas. Redraw and
   * copy it in the same task, once per switch, without preserving every frame. */
  private keepFrame(): HTMLCanvasElement | undefined {
    const renderer = this.sceneRenderer
    if (this.holding || !renderer.framesDrawn) return undefined
    const drawn = renderer.framesDrawn
    renderer.render()
    renderer.frame(performance.now())
    if (renderer.framesDrawn === drawn) return undefined
    const frame = document.createElement("canvas")
    frame.width = this.sceneCanvas.width
    frame.height = this.sceneCanvas.height
    const context = frame.getContext("2d")
    if (!context) return undefined
    context.drawImage(this.sceneCanvas, 0, 0)
    const overlay = this.ufoElement.canvasElement
    if (overlay.width && overlay.height) context.drawImage(overlay, 0, 0, frame.width, frame.height)
    frame.className = "scene-transition"
    frame.setAttribute("aria-hidden", "true")
    // Outside the resizing frame, so the outgoing picture keeps its own proportions.
    this.stageElement.append(frame)
    return frame
  }

  /** Where the recording on show was read from, which the addresses it states (a model's `url`) are
   * relative to — see SceneRenderer.documentUrl. Set it BEFORE `sightingData` when loading from an
   * address by any other way than `src`; loading a recording does not change it. */
  get documentUrl(): string | undefined {
    return this.sceneRenderer.documentUrl
  }

  set documentUrl(url: string | undefined) {
    this.sceneRenderer.documentUrl = url
  }

  get playbackSample() {
    return this.sceneRenderer.playbackSample
  }

  get sightingData(): SightingRecordingJson {
    return this.ufoElement.sightingData
  }

  set sightingData(readable: SightingRecordingJson) {
    this.setRecording(readable)
  }

  private installingRecording = false

  /** Install a recording directly at its requested in-point, including its initial terrain. */
  setRecording(readable: SightingRecordingJson, startMs = 0): void {
    // One version of the format is read, and a file of any other is refused rather than misread (see FormatVersion).
    const json = FormatVersion.recording(readable)
    // The title of the interpretation the previous recording was played as is not this one's: a carousel's rocket was called after the
    // lanterns shown before it. Cleared before the recording is set, which draws its title.
    this.ufoElement.playerTitle = undefined
    this.installingRecording = true
    try {
      this.ufoElement.sightingData = json
    } finally {
      this.installingRecording = false
    }
    this.requireModules(json.modules)
    this.requireLiveScenery()
    this.upperAirHeardLive = undefined
    this.seekPreview?.recordingChanged(json)
    // An interpretation is OF one recording: another one's bodies have nothing to stand for here.
    // What the new one starts as is its observer's own account of what it was, if they gave one.
    // Its salvoes of flares and its lanterns, if it states any, are computed into bodies here (see DecoyFlare, SkyLantern).
    this.showInterpretation(this.inTheRound ? this.ufoElement.sighting.interpretation : undefined)
    this.syncAccountHidden()
    // A loaded recording may have been made through something with a format of its own.
    this.applyFrameFormat(Math.min(startMs, this.ufoElement.seekableDuration))
    // A recording is a new set of shaders (its clouds, its optics, its stars): compiled off the
    // thread before the first frame rather than on it, so a page mounting scenes as it scrolls
    // keeps scrolling — see SceneRenderer.compileNextFrameOffThread.
    this.sceneRenderer.compileNextFrameOffThread()
    if (startMs > 0) {
      this.ufoElement.currentTime = startMs
    } else {
      this.lastTimeMs = 0
      this.syncAnimationsToPlayback()
      this.updateAstronomy(0)
      this.ufoElement.repaintChrome()
    }
  }

  /**
   * Asks the survey a recording names for its scenery, when it asks it at every play rather than holding it (see LiveScenery), the frame held
   * meanwhile; what comes late (the furniture of the streets) is added when it comes. Says when the survey did not answer, or no longer gives
   * what the recording names, under the player's ⚠ with what else did not play as written. A chunk of its own, loaded only for a recording that asks. The editor, which gives the recording to the player
   * itself, calls it too, and is told what was planted (see onLiveScenery).
   */
  requireLiveScenery(): void {
    this.ufoElement.setSceneIssues([])
    const sighting = this.ufoElement.sighting
    const survey = sighting.snapshots?.decor
    if (survey?.live !== true || !survey.survey) return
    const path = "snapshots.decor.survey"
    const ready = import("../render3d/terrain/LiveScenery.js").then(async ({ LiveScenery }) => {
      const result = await LiveScenery.plant(sighting,
        async (id, lat, lng) => (await import("../modules/providers/terrain/surroundingsSources.js")).SurroundingsSources.providerFor(id, lat, lng),
        kind => this.naming.decorKind(kind))
      if (this.ufoElement.sighting !== sighting) return
      const source = result.sourceName ?? survey.survey!.source
      if (result.planted > 0) this.ufoElement.refresh()
      this.onLiveScenery?.()
      // What the recording names may be among what comes late: said missing only once all of it has come.
      const report = (missing: readonly MissingDecor[]) => {
        if (this.ufoElement.sighting !== sighting) return
        this.ufoElement.setSceneIssues(missing.map(({ path, id }) => ({ kind: "decor-not-found", path, found: id, expected: source })))
      }
      if (result.failed) this.ufoElement.setSceneIssues([{ kind: "survey-unanswered", path, expected: source }])
      else if (!result.late) report(result.missing)
      void result.late?.then(count => {
        if (this.ufoElement.sighting !== sighting) return
        if (count > 0) {
          this.ufoElement.refresh()
          this.onLiveScenery?.()
        }
        report(LiveScenery.missing(sighting))
      })
    })
    this.sceneRenderer.holdUntil(ready)
  }

  /** Told when the scenery asked of a survey at every play was put in the recording on show (see requireLiveScenery). */
  onLiveScenery?: () => void

  /** A kind of event of the sky a module brought or took away is drawn, or no longer, at once. */
  private readonly onModulesChanged = (event: Event): void => {
    if ((event as CustomEvent<string>).detail === "skyEvents") this.sceneRenderer.setSkyEvents(this.skyEventsShown, true, this.skyEventsStartDate)
  }

  /**
   * Loads the modules a recording names (see SightingRecordingJson.modules), the frame held meanwhile, then resolves its models again:
   * a model id a module's catalogue gives was drawn as its primitive until the catalogue was there. A chunk of its own, loaded only for
   * a recording that names one. The editor, which gives the recording to the player itself, calls it too.
   */
  requireModules(modules: readonly string[] | undefined): void {
    if (!modules?.length) return
    const base = this.documentUrl
    const ready = import("../modules/ModuleSession.js")
      .then(({ ModuleSession }) => ModuleSession.shared.require(modules, base))
      .then(() => this.sceneRenderer.setDecorModelProvider(new ModelCatalogues()))
    this.sceneRenderer.holdUntil(ready)
  }

  /** The picture over the seek bar's pointer, drawn by a second scene — see SeekPreview. Built the
   * first time it is asked for. */
  private seekPreview?: SeekPreview

  private seekPreviewOf(canvas: HTMLCanvasElement): SeekPreview {
    // The preview has the picture's own proportions, whatever the recording's format is.
    const aspect = this.sceneCanvas.width > 0 && this.sceneCanvas.height > 0 ? this.sceneCanvas.width / this.sceneCanvas.height : 16 / 9
    const height = Math.round(canvas.width / aspect)
    if (canvas.height !== height) canvas.height = height
    return this.seekPreview ??= new SeekPreview(this as unknown as PreviewableScene, () => document.createElement(SCENE_ELEMENT_NAME) as unknown as PreviewableScene)
  }

  /** Puts the scene at an instant of the recording, for whoever draws it from a second scene — see
   * SeekPreview. The frame itself is asked for by snapshotTo. */
  showAt(t: number): void {
    this.ufoElement.currentTime = t
    this.framesAtAsk = this.sceneRenderer.framesDrawn
  }

  private framesAtAsk = 0

  /** Draws the scene into `target` if a frame has been drawn since showAt, and says whether it was.
   * Copied in the very task the frame is drawn in: the drawing buffer is not kept past it. */
  snapshotTo(target: HTMLCanvasElement): boolean {
    this.sceneRenderer.frame(performance.now())
    if (this.sceneRenderer.framesDrawn === this.framesAtAsk) return false
    const context = target.getContext("2d")
    if (!context) return false
    context.imageSmoothingQuality = "high"
    context.drawImage(this.sceneCanvas, 0, 0, target.width, target.height)
    return true
  }

  /** What the film of the recording is called, without its extension: the observation's title, given by the element showing it (see
   * SightingElement.updateAccountLine). */
  filmName?: string

  /** What the film of the recording is saved as: its name, without what a file name cannot hold. */
  private filmFileName(): string {
    const name = (this.filmName ?? "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim()
    return `${name || "observation"}.mp4`
  }

  /** Whether a film is being made of the recording (see film): the animations then follow the film's clock. */
  private filming = false

  /**
   * The film of the whole recording, made frame by frame (see VideoExport), at the size the scene is drawn at and at every pixel it may
   * have. The player is paused meanwhile, and put back where it was after.
   */
  private async film(options: FilmOptions, onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
    // Loaded only for a film: few readers make one.
    const [{ VideoExport }, { FilmChrome }] = await Promise.all([import("./VideoExport.js"), import("./FilmChrome.js")])
    const logo = await FilmChrome.loadLogo()
    return this.filmScene(options, scene => VideoExport.film({
      ...scene,
      frameAt: (timeMs, clockMs, target) => {
        if (!scene.frameAt(timeMs, clockMs, target)) return false
        // What the reader chose to keep of what the player lays over the picture, never its controls.
        FilmChrome.paint(target, this.ufoElement.filmChrome(options), logo)
        return true
      }
    }, onProgress, signal))
  }

  /**
   * The kit for a video generator (see GenerativeKit): the same film, at the same size and over the same part of the observation, but with
   * nothing laid over its picture (no words, no map, no logo, no photograph of the place: a generator would redraw them as part of the
   * scene), and its depth and masks alongside.
   */
  private async generativeKit(options: FilmOptions, onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
    // Loaded only for a kit: fewer readers still make one.
    const [{ GenerativeKit }, { generativeKitMessages }, { toSightingJson }] = await Promise.all([
      import("./GenerativeKit.js"),
      import("./messages/GenerativeKitMessages.js"),
      import("../engine/persistence/sightingJson.js")
    ])
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES)
    const [texts] = await Promise.all([generativeKitMessages.load(language), this.sceneRenderer.loadControlPasses()])
    const referencesShown = this.sceneRenderer.areReferencesShown
    this.sceneRenderer.setReferencesShown(false)
    try {
      return await this.filmScene({ ...options, caption: false, time: false, map: false }, scene => GenerativeKit.make({
        film: scene,
        drawControlPasses: () => this.sceneRenderer.drawControlPasses(),
        recording: toSightingJson(this.ufoElement.sighting),
        title: this.filmName ?? "",
        source: scene.about?.source,
        language
      }, texts, onProgress, signal))
    } finally {
      this.sceneRenderer.setReferencesShown(referencesShown)
    }
  }

  /**
   * Makes something of the recording frame by frame (a film, a kit) through `make`, given the scene as it is filmed: at the height asked for,
   * or at every pixel the screen has, over the part of the observation asked for. The player is paused meanwhile, and put back where it
   * was after.
   */
  private async filmScene<T>(options: FilmOptions, make: (scene: FilmedScene) => Promise<T>): Promise<T> {
    if (this.filming) throw new Error("Already filming")
    const player = this.ufoElement
    const wasAtMs = player.currentTime
    player.pause()
    // At the height asked for, or at every pixel the screen has; the width in the picture's proportions as they are on screen.
    const css = { width: this.sceneCanvas.clientWidth, height: this.sceneCanvas.clientHeight }
    const ratio = options.height && css.height > 0 ? options.height / css.height : this.sceneRenderer.maxPixelRatio
    this.filming = true
    this.syncVision()
    this.sceneRenderer.holdPixelRatio(ratio)
    player.filmMap(options.map)
    this.syncAnimationsToPlayback()
    try {
      const height = options.height ?? this.sceneCanvas.height
      const width = options.height && css.height > 0 ? Math.round(options.height * css.width / css.height) : this.sceneCanvas.width
      // The start and end are in the observation's seconds, as the counter reads them; the film goes over the recording's own.
      const rate = this.filmRate()
      const toMs = Math.min(player.seekableDuration, options.toS !== undefined ? options.toS * 1000 * rate : player.seekableDuration)
      const fromMs = Math.min(toMs, Math.max(0, (options.fromS ?? 0) * 1000 * rate))
      return await make({
        fromMs,
        toMs,
        rate,
        width,
        height,
        frameAt: (timeMs, clockMs, target) => this.filmFrameAt(timeMs, clockMs, target),
        hearInto: context => this.hearInto(context),
        about: {
          title: this.filmName,
          description: player.filmDescription,
          source: this.documentUrl ? new URL(this.documentUrl, location.href).href : undefined
        }
      })
    } finally {
      this.filming = false
      this.syncVision()
      this.sceneRenderer.holdPixelRatio(undefined)
      player.filmMap(undefined)
      player.currentTime = wasAtMs
      this.syncAnimationsToPlayback()
    }
  }

  /** How many of the recording's ms pass in one of the observation's: what a film's start and end are converted with. */
  private filmRate(): number {
    const rate = this.ufoElement.playbackRate
    return rate > 0 ? rate : 1
  }

  /** The picture's size on screen, in device pixels: what a film is made at by default. */
  private filmPictureSize(): { width: number, height: number } {
    const ratio = this.sceneRenderer.maxPixelRatio
    return { width: Math.round(this.sceneCanvas.clientWidth * ratio), height: Math.round(this.sceneCanvas.clientHeight * ratio) }
  }

  /** The context a film's sound is played into, while one is made (see hearInto). */
  private filmSound?: BaseAudioContext
  /** The reader's own players of the scene's sounds, kept aside meanwhile. */
  private liveSound?: { weather: WeatherAudio, vehicle?: SceneElement["vehicleAudio"], aircraft?: SceneElement["aircraftAudio"] }
  /** The instant of the recording a thunderclap heard in a film is due at (see handleLightningFlash). */
  private filmThunderAtMs?: number

  /**
   * Plays every sound of the scene into `context`, the recording's own and the scene's (the weather, the vehicles, the aircraft), as they
   * play to the reader while the recording runs; or back to the reader's speakers with undefined. See FilmedScene.hearInto.
   */
  private hearInto(context: BaseAudioContext | undefined): void {
    if (context) {
      this.liveSound ??= { weather: this.weatherAudio, vehicle: this.vehicleAudio, aircraft: this.aircraftAudio }
      this.filmSound = context
      this.weatherAudio = new WeatherAudio(context, () => this.sceneRenderer.impactSurface())
      const vehicles = SceneElement.vehicleRuntime
      this.vehicleAudio = this.liveSound.vehicle && vehicles ? this.newVehicleAudio(vehicles) : undefined
      const runtime = SceneElement.trafficRuntime
      this.aircraftAudio = this.liveSound.aircraft && runtime ? this.newAircraftAudio(runtime) : undefined
    } else if (this.liveSound) {
      this.weatherAudio.dispose()
      this.vehicleAudio?.dispose()
      this.aircraftAudio?.dispose()
      this.weatherAudio = this.liveSound.weather
      this.vehicleAudio = this.liveSound.vehicle
      this.aircraftAudio = this.liveSound.aircraft
      this.liveSound = undefined
      this.filmSound = undefined
      this.filmThunderAtMs = undefined
    }
    this.ufoElement.hearInto(context)
    this.syncAnimationsToPlayback()
  }

  /** Draws the recording at `timeMs` with its animations at `clockMs`, and copies the picture into `target` — see FilmedScene.frameAt. */
  private filmFrameAt(timeMs: number, clockMs: number, target: OffscreenCanvasRenderingContext2D): boolean {
    if (this.ufoElement.currentTime !== timeMs) this.ufoElement.currentTime = timeMs
    if (this.filmThunderAtMs !== undefined && timeMs >= this.filmThunderAtMs) {
      this.filmThunderAtMs = undefined
      this.weatherAudio.playThunder()
    }
    // Asked for even where nothing has changed since the last instant: the drawing buffer is not kept, there is a frame to draw.
    this.sceneRenderer.render()
    const drawn = this.sceneRenderer.framesDrawn
    this.sceneRenderer.frame(clockMs)
    if (this.sceneRenderer.framesDrawn === drawn) return false
    target.drawImage(this.sceneCanvas, 0, 0, target.canvas.width, target.canvas.height)
    return true
  }

  /** A loaded picture's width over its height, undefined until it has arrived — see
   * SceneRenderer.referenceAspect. */
  referenceAspect(id: string): number | undefined {
    return this.sceneRenderer.referenceAspect(id)
  }

  /** Where a world direction lands on the picture, in normalised device coordinates, or undefined
   * behind the camera — see SceneRenderer.screenPointOf. */
  screenPointOf(direction: Vector3): { ndcX: number; ndcY: number } | undefined {
    return this.sceneRenderer.screenPointOf(direction)
  }

  /** Where a point of the horizon, `azimuthDeg` clockwise from north, lands on the picture as it is now drawn, in fractions of it from its
   * top left, or undefined behind the camera (see screenPointOf). What the editor draws the compass and the horizon over the scene with. */
  horizonPointAt(azimuthDeg: number): { x: number; y: number } | undefined {
    const point = this.sceneRenderer.screenPointOf(this.sceneRenderer.horizonDirection(azimuthDeg))
    return point && { x: (point.ndcX + 1) / 2, y: (1 - point.ndcY) / 2 }
  }

  /** The world direction a point of the picture names, in normalised device coordinates (-1..1,
   * +y up) — see SceneRenderer.directionAt. */
  directionAt(ndcX: number, ndcY: number): Vector3 {
    return this.sceneRenderer.directionAt(ndcX, ndcY)
  }

  /** Why a picture's bytes could not be had, if they could not — what the editor tells its author. */
  referenceFailure(src: string): PictureFailure | undefined {
    return this.sceneRenderer.referenceFailure(src)
  }

  /** What the reader wants of the pictures of the place — the player's own toggle and slider,
   * applied to every picture the recording carries (see SceneReference and UfoElement). */
  private applyReferenceView(view: ReferenceViewDetail): void {
    this.sceneRenderer.setReferencesShown(view.shown)
    for (const reference of this.ufoElement.sighting.references) {
      // With several pictures each has its own view: one hidden is one drawn at no opacity.
      const own = view.views?.[reference.id]
      this.sceneRenderer.setReferenceView(reference.id, { opacity: own ? (own.shown ? own.opacity : 0) : view.opacity })
    }
  }

  /** Undefined until a real, location-accurate terrain relief patch has finished its async build
   * (see SceneRenderer.setTerrainOrigin) — exposed for a composing wrapper's own on-demand credit
   * display (see SightingElement's info panel) rather than this element painting a permanent
   * corner label itself; a real-time pull (not push/cached) since it can resolve at any time. */
  get currentTerrainAttribution(): string | undefined {
    return this.sceneRenderer.currentTerrainAttribution
  }

  /** The same, for the roads laid on that patch — and it is owed for more than a licence: it is
   * where a reader is told that those roads are a survey of TODAY and not of the day the account
   * is about (see RoadProvider.contemporary). Undefined while none has been drawn. */
  get currentRoadAttribution(): string | undefined {
    return this.sceneRenderer.currentRoadAttribution
  }

  /** The same, for the water laid on that patch. Undefined while none has been drawn. */
  get currentWaterAttribution(): string | undefined {
    return this.sceneRenderer.currentWaterAttribution
  }

  /** The railways' credit (see SceneRenderer.currentRailwayAttribution). */
  get currentRailwayAttribution(): string | undefined {
    return this.sceneRenderer.currentRailwayAttribution
  }

  /** The crops' credit (see SceneRenderer.currentCropAttribution). */
  get currentCropAttribution(): string | undefined {
    return this.sceneRenderer.currentCropAttribution
  }

  /** What the crops' credit adds in the reader's language: that their look is supposed, or what the recording states of it. */
  get cropsAssumed(): string {
    const { cropsAssumed, cropsStated, cropStages } = this.naming.names
    const stage = this.ufoElement.sighting.crops?.stage
    return stage ? cropsStated?.replace("{stage}", cropStages[stage]) : cropsAssumed
  }

  /** Relays a change of terrain source through to the renderer — see its setTerrainProviders.
   * Same "expose the nested renderer to a composing wrapper" arrangement as the getters above. */
  setTerrainProviders(providers: TerrainProviders): void {
    this.liveTerrainProviders = providers
    this.snapshotKey = undefined
    this.applySnapshots(this.ufoElement.sighting.snapshots)
  }

  /**
   * Draws the place as the mesh `source` streams (see PlaceMeshProvider), or with none. Resolves to why it could not be opened, if it
   * could not (no key); a key the service refuses is said later, to `onRefused`, as the renderer goes back to the relief.
   */
  async setPlaceMeshSource(source: DataSource<PlaceMeshProvider>, onRefused?: (error: Error) => void): Promise<string | undefined> {
    const token = ++this.placeMeshToken
    try {
      const mesh = await source.create().open()
      if (token !== this.placeMeshToken) {
        mesh?.dispose()
        return undefined
      }
      if (mesh && onRefused) mesh.onError(onRefused)
      this.placeMeshSourceId = mesh ? source.id : undefined
      this.sceneRenderer.setPlaceMeshHides(PlaceMeshHides.of(this.ufoElement.sighting.placeMeshHides, this.placeMeshSourceId))
      this.sceneRenderer.setPlaceMesh(mesh)
      return undefined
    } catch (error) {
      if (token === this.placeMeshToken) this.sceneRenderer.setPlaceMesh(undefined)
      return error instanceof Error ? error.message : String(error)
    }
  }

  private placeMeshToken = 0
  /** The source of the mesh of the place drawn, if one is: what the recording's placeMeshHides is read for. */
  private placeMeshSourceId?: string

  /** The id of the source of the mesh of the place drawn, if one is (see setPlaceMeshSource). */
  get currentPlaceMeshSourceId(): string | undefined {
    return this.placeMeshSourceId
  }

  /** The sources the ground is asked of live: the editor's choice, or the renderer's default. What a group the recording froze replaces. */
  private liveTerrainProviders?: TerrainProviders
  /** What the ground was last composed from (see applySnapshots): the recording's frozen data, its address, and what the page holds unsaved. */
  private snapshotKey?: string = "none"

  /**
   * Has the ground read from the recording's annexes what the recording froze, and asked live for the rest (see SnapshotTerrain). Cheap when
   * nothing changed, and nothing is rebuilt then: called at every tick, as an edit of the file may change it.
   */
  private applySnapshots(snapshots: Snapshots | undefined): void {
    const key = SnapshotGroups.isEmpty(snapshots) ? "none" : `${JSON.stringify(snapshots)}\n${this.documentUrl ?? ""}\n${SnapshotAnnexes.generation}`
    if (key === this.snapshotKey) return
    const refreshUpperAir = this.snapshotKey !== undefined && this.traffic?.set !== undefined
    this.snapshotKey = key
    this.sceneRenderer.setTerrainProviders(SnapshotTerrain.providers(snapshots, this.documentUrl, this.liveTerrainProviders ?? defaultTerrainProviders()))
    // The observer map's photograph too, which the map otherwise asks Esri for whenever it opens.
    this.ufoElement.observerMapSnapshot = this.snapshotMapOf(snapshots)
    // The air aloft may now be another annex's, or asked live.
    if (refreshUpperAir) {
      this.traffic = undefined
      this.decorMemo = undefined
    }
  }

  /** The observer map's frozen photograph, one per annex and per state of what the page holds unsaved: the map keeps the one it has otherwise. */
  private snapshotMapOf(snapshots: Snapshots | undefined): SnapshotMapImagery | undefined {
    const group = SnapshotGroups.held(snapshots, "map")
    if (!group) return undefined
    const key = `${SnapshotAnnexes.address(group.src, this.documentUrl)}\n${SnapshotAnnexes.generation}`
    if (this.snapshotMap?.key !== key) this.snapshotMap = { key, imagery: SnapshotTerrain.map(group, this.documentUrl) }
    return this.snapshotMap.imagery
  }

  private snapshotMap?: { key: string, imagery: SnapshotMapImagery }

  /** Relays a change of 3D-model catalogue through to the renderer — see its
   * setDecorModelProvider. Same arrangement as setTerrainProviders above. */
  setDecorModelProvider(provider: DecorModelProvider): void {
    this.sceneRenderer.setDecorModelProvider(provider)
  }

  /** The credit of every 3D model currently showing in the decor — see
   * SceneRenderer.currentDecorModelCredits, and DataSource on why a credit that isn't displayed
   * isn't a licence. */
  get decorModelCredits(): DecorModelCredit[] {
    // Once each: forty aircraft drawn with one A320 model are one credit, not forty lines of it.
    const once = new Map(this.sceneRenderer.currentDecorModelCredits.map(credit => [`${credit.title}|${credit.author ?? ""}|${credit.license}|${credit.sourceUrl ?? ""}`, credit]))
    return [...once.values()]
  }

  /**
   * Gives the rendered frame the shape of the picture this recording was made in — the same format
   * the shape canvas takes (see UfoElement.applyFrameFormat), so the sky and the shapes drawn over
   * it are one picture rather than two.
   *
   * Letterboxed rather than stretched, which is what the frame box already did for fullscreen: a
   * square 126 frame or a phone held upright leaves the stage's own space unused to either side,
   * and that emptiness is honest — it is sky the device never recorded.
   *
   * Public because a composing editor changes the instrument from outside (see
   * SightingEditorElement's instrument picker) and the frame has to follow at that moment; everything
   * else that changes it goes through this element's own load path.
   */
  /** The instrument whose frame the scene was last given (see applyFrameFormat): the frame changes when the one looked through does. */
  private framedInstrumentId?: string
  private expandedFrame = false

  applyFrameFormat(t: number = this.ufoElement.currentTime): void {
    const instrument = this.ufoElement.sighting.instrumentAt(t)
    this.framedInstrumentId = instrument.id
    // The overlay's size, not the instrument's frame alone: in fullscreen an eye's picture takes the screen's shape (see
    // UfoElement.displayFrameSizePx), and the sky has to follow the shapes painted over it. A taller picture holds more field at the
    // same scale, so the camera's field grows with it.
    const { width, height } = this.ufoElement.displayFrameSizePx(t)
    // PlaybackNetwork covers the recorded field in frames up to 2:1, including the usual 16:9.
    this.expandedFrame = width > 2 * ApparentSize.CANVAS_HEIGHT_PX || height > ApparentSize.CANVAS_HEIGHT_PX
    this.sceneRenderer.setFieldStretch(height / ApparentSize.CANVAS_HEIGHT_PX)
    // The ResizeObserver on this very element then resizes the 3D canvas and its camera's aspect,
    // so nothing else has to be told.
    this.frameElement.style.setProperty("--frame-aspect", `${width} / ${height}`)
  }

  private resizeToStage(): void {
    const rect = this.frameElement.getBoundingClientRect()
    const width = Math.max(1, Math.round(rect.width))
    const height = Math.max(1, Math.round(rect.height))
    this.sceneCanvas.width = width
    this.sceneCanvas.height = height
    this.sceneRenderer.resize(width, height)
  }

  /**
   * Fetches the star catalog asset once (or again, if either src attribute changes) — rendering
   * proceeds without stars until this resolves, then repaints at the current playback position.
   *
   * WHICH TIER depends on the recording's own optics, not on the sky it is drawn under: the deep
   * one is asked for whenever this instrument could reach past the base cut on the darkest night it
   * could have (see needsDeepStars). Deliberately not "past the cut under THIS sky", which would
   * fetch 900 kB somewhere in the middle of a dusk and rebuild the whole star field as the Sun went
   * down.
   */
  private async loadStars(): Promise<void> {
    const tiers: StarCatalogTier[] = [
      {
        magnitudeLimit: STAR_CATALOG_MAGNITUDE_LIMIT,
        url: this.getAttribute("star-catalog-src") ?? DEFAULT_STAR_CATALOG_URL
      },
      {
        magnitudeLimit: DEEP_STAR_CATALOG_MAGNITUDE_LIMIT,
        url: this.getAttribute("deep-star-catalog-src") ?? DEFAULT_DEEP_STAR_CATALOG_URL
      }
    ]
    const reach = this.instrumentReach()
    // A second call can overtake a first (an instrument changed while the deep tier was in flight),
    // and the one that lands must be the one that asked last rather than the one that finished
    // last.
    const asked = ++this.starCatalogRequest
    // Set BEFORE awaiting: the per-tick check below would otherwise fire again on every frame drawn
    // while the 900 kB is in flight, and each of those would start another one.
    this.starCatalogDepth = reach > STAR_CATALOG_MAGNITUDE_LIMIT ? DEEP_STAR_CATALOG_MAGNITUDE_LIMIT : STAR_CATALOG_MAGNITUDE_LIMIT
    const catalog = await StarCatalogs.upTo(tiers, reach)
    if (asked !== this.starCatalogRequest) return
    this.starCatalog = catalog
    // Three tiers of stars are three programs this context has not compiled yet.
    this.sceneRenderer.compileNextFrameOffThread()
    this.updateAstronomy(this.lastTimeMs)
  }

  /**
   * Fetches the deeper tier the moment this recording starts needing one — a loaded file, an
   * instrument picked in the editor, a shutter opened from a two-hundred-and-fiftieth to twenty
   * seconds.
   *
   * Checked here, on every astronomy tick, rather than hooked onto each of those events: they are
   * three different code paths in two elements, and a recording that quietly draws the eye's own
   * stars through an f/2 lens looks exactly like a recording that has nothing more to draw. Cheap,
   * and it cannot loop — the depth only ever grows, and it stops at the deepest tier there is.
   */
  private ensureStarsDeepEnough(): void {
    if (!this.starCatalog || this.starCatalogDepth >= DEEP_STAR_CATALOG_MAGNITUDE_LIMIT) return
    if (this.instrumentReach() <= this.starCatalogDepth) return
    void this.loadStars()
  }

  /**
   * The faintest magnitude this recording's own optics could ever record, over the whole night.
   *
   * Asked against the DARKEST sky rather than the current one, because it decides which catalogue
   * files to fetch: the answer must not change as the Sun sets, or a scene would pull 900 kB
   * somewhere in the middle of a dusk and rebuild its whole star field mid-playback. An eye's own
   * 6.5 never reaches the base cut, which is why every sighting made before instruments existed
   * here still loads 400 kB and nothing more.
   */
  private instrumentReach(): number {
    const sighting = this.ufoElement.sighting
    // The farthest any of its instruments reaches, for one that looked and then photographed: each keyframe naming another is one more.
    const instants = [0, ...sighting.observerTrack.allKeyframes.filter(keyframe => keyframe.pose.instrument !== undefined).map(keyframe => keyframe.t)]
    const gain = Math.max(...instants.map(t => LimitingMagnitude.gainFor(sighting.instrumentAt(t), {
      fNumber: resolveObserverPoseAt(sighting, t)?.fNumber,
      fieldOfViewDeg: SightingShapes.fovOf(sighting, t),
      exposureSeconds: sighting.exposureAt(t)
    })))
    return visibleMagnitudeLimit(DARKEST_SKY_SUN_ALTITUDE_DEG, gain)
  }

  /** Resolves the observer's pose and, whenever *any* date/time information is known (even just an
   * hour, with no date at all — see sightingTimeToDate's own reference-date fallback), real Sun/
   * Moon/planet/star positions at playback instant `t` (milliseconds since the recording started —
   * added on top of the sighting's own recorded start time, so a multi-minute sighting's sky can
   * itself advance during playback). Falls back to a neutral DEFAULT_ASTRONOMY sky only when
   * there's nothing at all to compute from. Partial information renders a "good enough" preview
   * rather than nothing: a known time but no real lat/lng yet (e.g. mid-authoring in
   * `<rr0-sighting-editor>`, where the observer's heading/time might be set before their location is)
   * still renders real astronomy, using DEFAULT_OBSERVER_POSE's lat/lng (0,0) purely as a
   * *rendering* fallback — this is never written back into the sighting's own data, it just means
   * a date/time or heading edit gives live visual feedback before a location is entered. The
   * observer's own heading/pitch/fov always applies to the camera regardless, since that part
   * doesn't need a date or a location either. */
  private updateAstronomy(t: number): void {
    this.ensureStarsDeepEnough()
    this.applySceneAt(t)
    // How long the shutter was open, and therefore how many instants this frame is: a photograph is
    // everything that crossed the frame while it was, and over a pose of any length the thing that
    // crosses it is the SKY — the Earth turns under it and every star draws its arc (see SkyDrift).
    // The shape's own trail is drawn by <rr0-ufo> on its own canvas and starts far sooner (a
    // fiftieth of a second is enough to smear a moving object); the sky needs a pose long enough to
    // move a whole pixel, which is tens of seconds.
    // The pose BEHIND the instant, ending on it — see ExposureSampling.windowEndingAt.
    const sighting = this.ufoElement.sighting
    const window = ExposureSampling.windowEndingAt(t, sighting.exposureAt(t) ?? 0)
    const exposureSeconds = window.seconds
    const degPerPixel = this.degreesPerPixelAt(t)
    // Two demands, and the pose is drawn at the coarser: what the SKY did (SkyDrift) and what the
    // scene standing against it did — an aircraft crossing the frame, a strobe flashing while it
    // crosses (ExposureSampling). The second is the whole point of the Gennevilliers photograph:
    // the sky drifts one pixel in ten seconds and would ask for two instants, while the aeroplane
    // that made the picture crosses hundreds and flashes ten times.
    const sky = SkyDrift.instants(exposureSeconds, degPerPixel)
    // Three demands now, and the pose is drawn at the coarsest: what the SKY did, what the scene
    // standing against it did, and what the observer's own phenomenon did — which used to have its
    // own streak on the overlay and is now drawn in this scene like everything else, so its travel
    // has to be sampled here too (see UfoElement.exposureTimes for how it is counted).
    const reentries = exposureSeconds > 0 ? this.skyEventsShown?.reentries : undefined
    const pose = reentries?.length ? resolveObserverPoseAt(sighting, t) : undefined
    const instants = Math.max(
      sky,
      reentries && pose?.lat !== undefined && pose.lng !== undefined
        ? ExposureSampling.reentryInstants(reentries, { lat: pose.lat, lng: pose.lng, heightM: this.altitudeOf(pose) }, window.fromMs, t, degPerPixel)
        : 1,
      this.ufoElement.exposureTimes(t).length,
      ExposureSampling.instants(
        this.decorWithTraffic(this.ufoElement.sighting),
        resolveObserverPoseAt(this.ufoElement.sighting, t)?.elevationM ?? 0,
        window.fromMs,
        exposureSeconds,
        degPerPixel
      ),
      ExposureSampling.bodyInstants(this.interpretationShown?.bodies ?? [], resolveObserverPoseAt(this.ufoElement.sighting, t)?.elevationM ?? 0,
        window.fromMs, t, degPerPixel)
    )
    if (instants <= 1) {
      this.sceneRenderer.setExposure(1)
      return
    }
    // Same convention as the shape's own accumulation (see UfoElement.exposureTimes): from the
    // shutter's opening to the instant itself, that last one included.
    //
    // What sampling instants cannot catch, said out loud: anything SHORTER than the gap between two
    // of them — a meteor of half a second in a ten-minute pose — is drawn only if an instant happens
    // to land on it, where real film would have caught every one. The decor lights already solve
    // exactly this for a strobe by integrating the lit fraction of an interval rather than asking
    // "is it on?" (see LightRig's lightOnFractionBetween); the sky has no equivalent yet, and until
    // it does a long pose under a shower under-reports the meteors it would really hold.
    // A turn of the camera that comes from a key set for its instant alone (see ObserverKeyframe.viewOnly) is not part of the picture:
    // the camera stands still through the pose, pointed as it is at the instant shown.
    const viewAt = this.ufoElement.sighting.observerTrack.turnIsViewOnly(window.fromMs, t) ? t : undefined
    const last = instants - 1
    const skyStep = (instant: number): number => Math.floor((instant * sky) / instants)
    // The instant the sky now stands at: the one shown, which is the last of the pose.
    let skyAt = last
    this.sceneRenderer.setExposure(instants, instant => {
      const restated = skyStep(instant) !== skyStep(skyAt) || (instant === last && skyAt !== last)
      if (restated) skyAt = instant
      this.applySceneAt(window.fromMs + (window.ms * instant) / last, {
        viewAt,
        // The sky is restated only on the instants the SKY asks for, which is what makes a
        // scene-driven pose affordable at all: restating it costs about 8 ms and moving the decor
        // costs a twentieth of one, and a pose sampled 300 times for an aeroplane must not rebuild
        // 300 skies to draw a drift of four pixels. And when the renderer comes back to the instant shown,
        // between two frames of the pose, or goes on from it.
        sky: restated,
        stepMs: window.ms / instants
      })
    })
  }

  /** The scale of the image, in degrees of sky per pixel — what turns the sky's drift into a length
   * on the picture. Taken from the drawing buffer's own height and the field being rendered, so a
   * narrow lens (where a trail is longest) and a wide eye each get their own answer. */
  private degreesPerPixelAt(t: number): number {
    const height = this.sceneCanvas.height
    if (height <= 0) return 0
    return SightingShapes.fovOf(this.ufoElement.sighting, t) / height
  }

  /** The grade of the road under the observer at `t`, in degrees, uphill positive — see RoadGrade. */
  roadGradeAt(sighting: Sighting, t: number): number {
    return sighting.observerTrack.allKeyframes.length < 2 ? 0 : RoadGrade.at(sighting, t, this.sceneRenderer.bodyGround)
  }

  /** The grade of the road at the instant on show: what the summary's Tilt adds to the pose's own. */
  get roadGradeDeg(): number {
    return this.roadGradeAt(this.ufoElement.sighting, this.ufoElement.currentTime)
  }

  /** Everything the scene has to be told to stand at one instant — the whole of what this element
   * pushes into the renderer. Called once for an ordinary frame, and once per instant of a pose long
   * enough that the sky itself moved across it (see updateAstronomy). */
  private applySceneAt(t: number, instant?: { sky: boolean; stepMs: number; viewAt?: number }): void {
    const sighting = this.ufoElement.sighting
    if (!instant) this.sceneRenderer.setRecordingTime(t)
    // Resolved here (not left to the sightingData setter's one-time call, or an explicit nudge on
    // edit) since weather is now itself keyframed over time — see Sighting.resolveWeatherAt. Cheap
    // even every tick: setWeather/SceneRenderer.setWeather both dedupe on actual field values, not
    // just call frequency (see SceneRenderer.setWeather's own doc comment).
    this.setWeather(resolveActualWeatherAt(sighting, t))
    // Pushed every tick like the pose and the weather, and for the same reason: the recording it
    // describes can be swapped or edited under this element at any moment, and an instrument left
    // over from the previous one would render the whole scene through the wrong optics (see
    // Instrument.ts). Cheap — SceneRenderer.setInstrument stores two numbers. At the aperture it is set
    // to now, which decides whether its blades put a star on the Sun (see Instruments.bladesShowing).
    // The one looked through at `t`: a witness who looked, then photographed, is seen through his eyes and then through the camera.
    const instrument = sighting.instrumentAt(t)
    const recorded = statedPoseAt(sighting, t)
    // Estimate tracking from the recording, independently of playback cadence and reader zoom.
    const earlier = Math.max(0, t - 20)
    const prior = recorded && earlier < t && this.skyEventsShown?.reentries?.length && instant?.viewAt === undefined
      && !sighting.observerTrack.turnIsViewOnly(earlier, t) ? statedPoseAt(sighting, earlier) : undefined
    this.sceneRenderer.setInstrument(instrument, recorded?.fNumber, recorded?.fovDeg, sighting.exposureAt(t),
      prior && recorded ? { from: prior, to: recorded, seconds: (t - earlier) / 1000 } : undefined)
    if (sighting.changesInstrument && instrument.id !== this.framedInstrumentId) this.applyFrameFormat(t)
    // The towns' glow where the observer is at `t`, if the recording states one (see LightPollutionTrack): the sky it brightens is
    // restated by the setAstronomy below, and the stars with it. Only when the figure changes, which a sample at a time it rarely does.
    this.sceneRenderer.setLightPollution(LightPollutionTrack.at(sighting, t))
    // Which way the towns lie, for an observer who stays where it was read: one whose figure changes along the way would carry it with them.
    this.sceneRenderer.setLightPollutionAround(sighting.lightPollutionTrack ? undefined : sighting.lightPollutionAround)
    // Heard at the instant shown, not at each instant of a pose being developed.
    if (!instant) this.pushVehicleSound(sighting, t)
    if (!instant) this.pushAircraftSound(sighting, t)
    this.updateMeteorShower(sighting, t)
    this.updateLightning(sighting, t, instant !== undefined)
    this.sceneRenderer.setDecor(this.seatedDecor(this.signalledDecor(this.decorWithTraffic(sighting)), t))
    this.recomputeAmongNewDecor()
    this.sceneRenderer.setDecorPresence(this.traffic?.set?.presence ?? SceneElement.NO_PRESENCE)
    this.sceneRenderer.setDecorSunlight(this.trafficSunlight(t))
    this.sceneRenderer.setContrails(this.traffic?.contrails ?? SceneElement.NO_CONTRAILS)
    this.sceneRenderer.setContrailSunlight(this.contrailSunlight(t))
    const pose = resolveObserverPoseAt(sighting, t)
    // Where the observer is, so a picture taken from somewhere else fades — see SceneReference.from.
    this.sceneRenderer.setReferences(sighting.references,
      pose?.lat !== undefined && pose.lng !== undefined ? { lat: pose.lat, lng: pose.lng } : undefined)
    // A video follows the timeline itself. Not the instants of a long pose, which are not where the reader is.
    if (!instant) this.sceneRenderer.setReferencesTime({ t, playing: this.ufoElement.playbackState === "playing", timeScale: this.ufoElement.playbackRate })
    const cloudOrigin = resolveObserverPoseAt(sighting, 0)
    const initialWeather = resolveWeatherAt(sighting, 0)
    // A record knows how much of the sky each layer covered, not where: its clouds are drifted along
    // the day by its wind (see CloudPreroll). A layer holding clouds somebody placed is left where
    // they put them, which is the same time zero as the instances' own positions.
    const cloudStart = sightingTimeToDate(sighting.event.time ?? {}, pose?.lng ?? DEFAULT_OBSERVER_POSE.lng!, sighting.event.utcOffsetHours)
    const preroll = sighting.weatherSource !== undefined && cloudStart ? cloudPrerollAt(cloudStart) : undefined
    const layerOffsets = Object.fromEntries(resolveCloudLayers(resolveWeatherAt(sighting, t)).map(layer =>
      [layer.id, cloudOffsetAt(t, sighting.weatherTrack, initialWeather, cloudOrigin, pose, layer.id,
        layer.instances?.length ? undefined : preroll)]))
    this.sceneRenderer.setCloudOffset(cloudOffsetAt(t, sighting.weatherTrack, initialWeather, cloudOrigin, pose, undefined, preroll), layerOffsets, Math.max(0, t) / 1000,
      sighting.weatherTrack.allKeyframes)
    // The view is raised by the grade of the road being driven (see RoadGrade): the file says where they looked in the
    // vehicle's frame, and a climb tilts that whole frame.
    // Pointed as at the instant shown, for an instant of a pose whose turn is not part of the picture (see updateAstronomy): where it is
    // is where it is then, the way it looks is the instant's.
    const view = instant?.viewAt !== undefined ? resolveObserverPoseAt(sighting, instant.viewAt) : undefined
    const looking = pose && view ? { ...pose, headingDeg: view.headingDeg, pitchDeg: view.pitchDeg, rollDeg: view.rollDeg, fovDeg: view.fovDeg } : pose
    // Both the camera angles and the decor offset need this instant's
    // sway, including after a dropped frame or a seek.
    this.sceneRenderer.setGait(Gait.bodyAt(sighting, t, this.ufoElement.steadyBody, this.ufoElement.statedLook))
    this.sceneRenderer.setObserverPose(looking ? { ...looking, pitchDeg: looking.pitchDeg + this.roadGradeAt(sighting, instant?.viewAt ?? t) } : DEFAULT_OBSERVER_POSE)
    this.sceneRenderer.setMagnification(sighting.magnification)
    this.sceneRenderer.setLensOptics(this.lensOpticsAt(t))
    // What that instrument could actually have RECORDED, which is a second thing entirely from how
    // it maps an angle: an Instamatic's ninetieth of a second reaches two magnitudes short of the
    // observer holding it, and the same tripod at f/2 for twenty seconds reaches three past them.
    // Pushed every tick like the rest, since the aperture is a pose field and a zoom moves under it.
    this.sceneRenderer.setInstrumentGain(
      LimitingMagnitude.gainFor(instrument, {
        fNumber: pose?.fNumber,
        fieldOfViewDeg: SightingShapes.fovOf(sighting, t),
        exposureSeconds: sighting.exposureAt(t)
      }),
      // A film or a sensor — anything with a grain — records the sky; an eye sees it (see
      // ScatteredSky.setInstrument).
      instrument.detailUm !== undefined,
      Filters.byId(pose?.filter).opticalDensity
    )
    // And how the picture answers it: a film's own curve at the exposure it was given, not an
    // eye's adapting response (see RecordingMedium).
    this.sceneRenderer.setMedium(FilmStocks.mediumOf(instrument.medium, FilmStocks.byId(sighting.filmAt(t))), sighting.exposureAt(t), pose?.fNumber ?? instrument.fNumber, sighting.isoAt(t), sighting.meteringAt(t), sighting.thermalDisplayAt(t))
    // And the ghosts its glass lays over every light of the picture, when it records one, at the aperture it is set to, with those of what
    // it was taken through and the halos of what is on that glass — the drops of the rain falling now among them (see LensGhosts.optics).
    this.sceneRenderer.setLensGhosts(LensGhosts.optics(instrument, pose?.fNumber ?? instrument.fNumber, sighting.lensAt(t),
      this.glassWettingOf(sighting).stateAt(t / 1000), t))
    // And how the observer's own vision bends what an eye receives of it (see ObserverProvider).
    this.sceneRenderer.setPerception(ObserverProviders.perceptionOf(sighting.account?.observerPerception))
    // Keeps decor anchored to its own real-world spot rather than sliding along with a moving
    // observer — see SceneRenderer.updateDecorAnchoring's own doc comment. The reference pose is
    // always the recording's own t=0, regardless of what t is being rendered right now.
    this.sceneRenderer.witnessLookAt = at => WitnessLook.at(sighting, at)
    this.sceneRenderer.updateDecorAnchoring(resolveObserverPoseAt(sighting, 0), pose, t)
    // On the same origin as the decor, so right after it.
    this.placeBodiesAt(t, instant === undefined)
    // A streetlight/vehicle's own lit state can change mid-recording (a photocell at dusk, a
    // driver's headlights) — see Decor.ts's own resolveDecorLitAt.
    this.sceneRenderer.updateDecorLitState(t, instant?.stepMs ?? 0)
    // Raw pose's own lat/lng (possibly undefined), never the astronomy fallback below — a real
    // terrain patch must only ever build from a real recorded location, never (0,0).
    //
    // And once it is built, the bodies are stood again on it. They were placed just above, on
    // whatever relief was there before this one arrived — the flat plane, or the LAST recording's
    // patch — and a paused reader gets no further tick to put them right: Valensole's machine
    // opened hanging two and a half metres over its field after Wilcox, and came down only when
    // play was pressed. The decor is re-anchored by the renderer itself at that moment (see
    // SceneRenderer.setTerrainOrigin); the bodies are this element's, so this is where it happens.
    this.applySnapshots(sighting.snapshots)
    if (sighting.viewing || this.ufoElement.inspecting || this.expandedFrame) this.sceneRenderer.exploreNetwork()
    // What the mesh of the place shows already, as the recording says (see Sighting.placeMeshHides): read at every tick, as an edit may change it.
    this.sceneRenderer.setPlaceMeshHides(PlaceMeshHides.of(sighting.placeMeshHides, this.placeMeshSourceId))
    this.sceneRenderer.setObserverRoute(this.routeOf(sighting.observerTrack))
    this.sceneRenderer.setObserverHeadlights(this.observerHeadlightsAt(sighting, t))
    // Before the patch is asked for: what of today's roads and railways is drawn depends on the recording's day (see SurveyEra).
    this.sceneRenderer.setCropStage?.(sighting.crops?.stage)
    this.sceneRenderer.setSurveyDate?.(this.surveyDateOf(sighting))
    this.sceneRenderer.setTerrainOrigin(pose?.lat, pose?.lng, () => {
      this.placeBodiesAt(this.lastTimeMs, true)
      this.sceneRenderer.render()
    }, !instant && this.ufoElement.playbackState === "playing"
      ? () => resolveObserverPoseAt(sighting, t + 2000)
      : undefined)
    // The roads of the decor, what the account's own plan draws as opposed to what a survey of today reports (see DecorRoads). Cheap to
    // call every tick: worked out again only when the decor is another, and the renderer keeps the array it was last given.
    this.sceneRenderer.setStatedRoads(this.statedRoadsOf(sighting.decor, sighting.decorRemovals))
    this.sceneRenderer.setAdoptedRoads(this.statedRoads!.adopted)
    this.sceneRenderer.setTraces(sighting.traces, this.traceLabels(sighting.traces))
    // Last, once the camera and the decor stand where this instant puts them: what the decor says
    // along a line of sight is read from exactly that state (see pushPhenomenaAt).
    this.pushPhenomenaAt(t)

    const lat = pose?.lat ?? DEFAULT_OBSERVER_POSE.lat!
    const lng = pose?.lng ?? DEFAULT_OBSERVER_POSE.lng!
    const stated = sightingTimeToDate(sighting.event.time ?? {}, lng, sighting.event.utcOffsetHours)
    // A variant on show is the sky the observer would have seen it in: later or earlier by its clock offset and date shift.
    // So is a reading that brings events of the sky of its own, at the hour it supposes (see LinkedReading.startsAtMs).
    const readingStartMs = (this.interpretationAsked as LinkedReading | undefined)?.startsAtMs
    const shiftMs = this.variantOnShow?.skyShiftMs ?? (stated && readingStartMs !== undefined ? readingStartMs - stated.getTime() : 0)
    const startDate = stated && shiftMs !== 0 ? new Date(stated.getTime() + shiftMs) : stated
    const observer: ObserverGeo = { lat, lng, elevationM: this.altitudeOf(pose) }
    // Every instant, like the decor: a satellite crosses a pixel in a fraction of a frame, and a pose
    // long enough to trail the stars trails a satellite across the whole picture.
    this.pushSatellitesAt(startDate, t, observer)
    // What happened in the sky while it runs (see SkyEventsJson): the recording's own, drawn whatever interpretation is on show, or none, and
    // those the reading on show brings with it.
    // The re-entries every instant too: a piece crosses degrees a second. Placed on the Earth, so seen from the observer's real place, not
    // the scene's origin. And the fireballs a camera network recorded during it, drawn the same way at their real instant.
    this.ensureFireballs(startDate)
    this.ensureAurora(startDate, lat, lng)
    const sky = this.skyEventsOf(sighting)
    const burning = sky?.reentries ?? []
    // And what they were at any earlier instant, for the eye's afterimages to be replayed after a jump (see SceneRenderer.setRetinaHistory):
    // of those bright enough to leave one only. Placing the forty pieces of a break-up at every step of a replay cost a tenth of a second at
    // every seek, for a re-entry that cannot dazzle anybody.
    this.hearDetonations(burning, t, { lat, lng, heightM: observer.elevationM }, instant !== undefined)
    const dazzling = burning.filter(reentry => ReentrySighting.mayDazzle(reentry))
    this.sceneRenderer.setRetinaHistory(dazzling.length === 0 ? undefined : at => {
      const then = resolveObserverPoseAt(sighting, at)
      const place = { lat: then?.lat ?? lat, lng: then?.lng ?? lng, heightM: then ? this.altitudeOf(then) : observer.elevationM }
      return { views: ReentrySighting.viewsAt(dazzling, at, place), pose: then }
    }, sighting, Math.max(0, ...dazzling.flatMap(event => [
      event.track.at(-1)?.t ?? 0, ...event.fragments.map(piece => piece.untilT ?? piece.track?.at(-1)?.t ?? 0)
    ])))
    // The events of the sky drawn by their kinds (see SkyEventKind): the launches, the beams, the re-entries, and any a module brought; placed
    // and lit by the renderer at this instant, which knows where its scene and its observer stand, what its air is and what date it is.
    this.skyEventsStartDate = startDate
    this.sceneRenderer.setSkyEvents(sky, false, startDate)
    // What their tooltips say, ready before the pointer comes.
    if (sky) this.loadSkyEventTexts(SKY_EVENT_SOURCES.map(source => SkyEventKinds.of(source)).filter(kind => SkyEventKinds.eventsOf(sky, kind).length > 0 && !this.skyEventTexts.has(kind)))

    // Everything above moves with the instant and costs almost nothing; the sky below costs about
    // 8 ms to restate, and an instant that only carries an aeroplane a few pixels further has no
    // reason to pay for it — see updateAstronomy, which says which instants the sky itself asks for.
    if (instant && !instant.sky) return

    // With no date the sky is a placeholder: a camera meters it rather than record its made-up light.
    this.sceneRenderer.setSkyUnknown(!startDate)
    if (!startDate) {
      this.skyFrame = undefined
      this.sceneRenderer.setAstronomy(DEFAULT_ASTRONOMY)
      return
    }

    const date = new Date(startDate.getTime() + t)
    // The sky is a function of the moment and the place, and restating it costs about 8 ms — which
    // is most of a frame, and which every editing gesture was paying: a shape dragged across the
    // canvas fires a tick per pointer move at the SAME instant, and the sky was recomputed for each.
    // Skipped when nothing it depends on has changed; a seek, a pose edit or a new catalogue still
    // restate it, and so does every instant of a long pose (each has its own date).
    //
    // And skipped while the sky has not visibly moved: it turns fifteen arcseconds a second, and a
    // frame of ordinary playback is a sixtieth of one — restating the whole star field (29 ms on a
    // deep catalogue) for a drift of a thousandth of a pixel is what held the airliner demo to
    // eight frames a second. The instant is quantised to a quarter of a pixel of drift, which at
    // 1× is seconds of the recording; a pose's own sky instants are a pixel apart by construction
    // (SkyDrift.instants) and still each get their own restatement.
    const quantumMs = Math.max(1, Math.round((0.25 * this.degreesPerPixelAt(t)) / SkyDrift.DEG_PER_SECOND * 1000))
    // A walking observer changes lat/lng every frame too. Exact coordinates defeat the time
    // cache and rebuild the sky (including shader materials) for centimetres of movement.
    // Bound each geographic angle to a tenth of a display pixel; use the actual position
    // when refreshing. Terrain, gait, clouds and decor above still update at every instant.
    const positionQuantumDeg = Math.max(1e-8, this.degreesPerPixelAt(t) * 0.1)
    const skyKey = `${Math.floor(date.getTime() / quantumMs)}|${Math.round(lat / positionQuantumDeg)}|${Math.round(lng / positionQuantumDeg)}|${Math.round(observer.elevationM)}|${this.starCatalog ? this.starCatalogDepth : 0}`
    if (skyKey === this.lastSkyKey) {
      // Restating the sky was also what drew the frame; everything above it — the pose, the decor,
      // the phenomena — still has to reach the canvas.
      this.sceneRenderer.render()
      return
    }
    this.lastSkyKey = skyKey
    this.skyFrame = { date, observer }
    const sunPosition = computeBodyPosition("Sun", date, observer)
    const moonPosition = computeBodyPosition("Moon", date, observer)
    // Worked out for every date and place, never declared: the ephemeris is only asked once the two
    // discs are within a degree of each other, which is a handful of minutes in a year.
    let eclipse: SceneAstronomy["eclipse"] = SolarEclipse.separationOf(sunPosition, moonPosition) < 1 ? SolarEclipse.viewAt(date, observer) : undefined
    if (eclipse) {
      const sunFromMoon = SolarEclipse.offsetOf(sunPosition, moonPosition, eclipse.separationDeg)
      // Near totality the edge of the Moon is not a circle: its valleys are Baily's beads. Asked for only then.
      if (eclipse.obscuration > SceneElement.LIMB_FROM_OBSCURATION) {
        const limb = this.limbFor(date, observer)
        if (limb) {
          eclipse = { ...eclipse, obscuration: 1 - LunarLimb.uncoveredFraction(limb, eclipse.sunRadiusDeg, sunFromMoon), limb }
        }
      }
      // And the horizon, which sees the eclipse from the ground round it (twenty microseconds).
      eclipse = {
        ...eclipse,
        horizonShare: SolarEclipse.horizonShare(eclipse, sunFromMoon, sunPosition.altitudeDeg, sunPosition.azimuthDeg,
          LunarDisc.distanceKm(date, observer))
      }
    }
    // What reaches the observer is what the Moon leaves of the Sun's disc (plus the corona).
    const sun = {
      ...sunPosition,
      magnitude: computeBodyMagnitude("Sun", date) - 2.5 * Math.log10(SolarEclipse.beamFraction(eclipse))
    }
    this.lastSun = { altitudeDeg: sun.altitudeDeg, azimuthDeg: sun.azimuthDeg }
    const moon = {
      ...moonPosition,
      phase: computeMoonPhase(date),
      magnitude: computeBodyMagnitude("Moon", date),
      radiusDeg: LunarDisc.apparentRadiusDeg(date, observer)
    }
    const planets = TRACKED_PLANETS.map(body => ({
      body,
      position: computeBodyPosition(body, date, observer),
      magnitude: computeBodyMagnitude(body, date)
    }))

    this.sceneRenderer.setAstronomy({
      sun,
      moon,
      planets,
      // Recomputed every tick like the planets, and for the same reason: it moves with the date,
      // and near a close approach it moves fast enough to matter within a single recording. Cheap —
      // in all but a couple of dozen months of the last century there is no comet to compute at all
      // (see Comets.aroundDate).
      comet: this.cometAt(date, observer),
      // Every one whose light curve covers the instant, not the brightest: two do overlap (HR Del
      // was still up when LV Vul peaked), and unlike a comet a faint nova beside a bright one is not
      // a competing claim about what was seen, just another star.
      novae: Novae.appearancesAt(date, observer).map(({ outburst, position, magnitude }): SceneNova => ({ id: outburst.id, position, magnitude })),
      stars: this.starCatalog ? { catalog: this.starCatalog, date, observer } : undefined,
      // The same date and place again, and deliberately not folded into `stars`: the Milky Way and
      // the zodiacal light need no catalog to arrive first (see SceneAstronomy.frame).
      frame: { date, observer },
      // The clock, not the Sun: the offset the recording states (summer time included), else the place's own meridian.
      localHour: (((date.getUTCHours() + date.getUTCMinutes() / 60 + (sighting.event.utcOffsetHours ?? Math.round(lng / 15))) % 24) + 24) % 24,
      eclipse
    })
    // The player's own map borrows a daytime photograph of this ground whatever hour the account is
    // about, so it has to be told what hour that was — see UfoElement.setSunAltitude. Told from
    // here because this is where the real Sun is already computed; the player carries no astronomy
    // of its own and must not start.
    this.ufoElement.setSunAltitude(sun.altitudeDeg)
  }

  /** Above this share of the Sun hidden, the Moon's ragged edge is worked out: under it, a limb a few seconds of arc out of round shows in nothing. */
  private static readonly LIMB_FROM_OBSCURATION = 0.98
  /** The relief of the Moon's limb (see LunarRelief), once it has come; asked for the first time an eclipse comes near totality. */
  private limbRelief?: LunarRelief
  private limbRequested = false
  /** The edge last worked out, kept for the seconds in which it does not move: 70 ms of arithmetic is not for every frame. */
  private limbCache?: { profile: LimbProfile; atMs: number; lat: number; lng: number; elevationM: number }

  private limbFor(date: Date, observer: ObserverGeo): LimbProfile | undefined {
    if (!this.limbRelief) {
      if (!this.limbRequested) {
        this.limbRequested = true
        void LunarReliefLoader.load(DEFAULT_LUNAR_RELIEF_URL).then(relief => {
          this.limbRelief = relief
          // The sky was last stated without it.
          this.lastSkyKey = ""
          if (relief && this.isConnected) this.updateAstronomy(this.lastTimeMs)
        })
      }
      return undefined
    }
    const cached = this.limbCache
    if (cached && Math.abs(date.getTime() - cached.atMs) < 5000 && cached.lat === observer.lat && cached.lng === observer.lng && cached.elevationM === observer.elevationM) {
      return cached.profile
    }
    const profile = LunarLimb.profile(date, observer, this.limbRelief)
    this.limbCache = { profile, atMs: date.getTime(), lat: observer.lat, lng: observer.lng, elevationM: observer.elevationM }
    return profile
  }

  /**
   * Stands the satellites of that instant in the scene — the ones in sunlight, above the horizon,
   * with a known brightness. Loads the element sets for the observation's start first, if that has
   * not been done for it (see ensureSatellites); until they arrive the sky simply has none.
   */
  private pushSatellitesAt(startDate: Date | undefined, t: number, observer: ObserverGeo): void {
    this.ensureSatellites(startDate)
    if (!startDate || !this.satellites) {
      this.sceneRenderer.setSatellites([])
      return
    }
    const date = new Date(startDate.getTime() + t)
    const drawn: SceneSatellite[] = []
    for (const position of this.satellites.passes.positionsAt(date, observer, -1)) {
      if (position.magnitude === undefined) continue
      drawn.push({
        norad: position.object.norad,
        name: position.object.name,
        position: { altitudeDeg: position.altitudeDeg, azimuthDeg: position.azimuthDeg },
        magnitude: position.magnitude,
        heightKm: position.heightKm
      })
    }
    this.sceneRenderer.setSatellites(drawn)
  }

  /**
   * Fetches the fireballs on record that began during this recording, once per start and span — see
   * FireballArchive. Nothing is asked for a date before the archive begins, which is nearly every
   * recording here.
   */
  private ensureFireballs(startDate: Date | undefined): void {
    const sighting = this.ufoElement.sighting
    const spanMs = Math.max((sighting.event.durationSeconds ?? 0) * 1000, this.ufoElement.seekableDuration)
    const startMs = startDate?.getTime()
    // A sky entered by hand asks no archive (see Sighting.skySources).
    const sourced = sighting.skySources !== false
    const key = startMs === undefined || !sourced ? "" : `${startMs}+${spanMs}`
    if (this.fireballs?.key === key) return
    if (!sourced) {
      this.fireballs = { key, status: "outside", reentries: [] }
      return
    }
    if (startMs === undefined || !FireballArchive.mayCover(startMs + spanMs)) {
      this.fireballs = { key, status: "outside", reentries: [] }
      return
    }
    const asked: NonNullable<SceneElement["fireballs"]> = { key, status: "loading", reentries: [] }
    this.fireballs = asked
    void SceneElement.fireballArchive.between(startMs, startMs + spanMs).then(records => {
      asked.status = records ? "ready" : "unavailable"
      asked.records = records ?? []
      asked.reentries = asked.records.map(record => FireballArchive.asReentry(record, startMs))
      if (this.fireballs !== asked || !this.isConnected) return
      this.dispatchEvent(new CustomEvent(FIREBALLS_CHANGE_EVENT))
      if (asked.reentries.length > 0) this.updateAstronomy(this.lastTimeMs)
    })
  }

  /**
   * Fetches the planetary index Kp that the GFZ archived over this recording, once per start, span and place, and makes it the aurora the
   * scene shows where the recording states none (see GeomagneticArchive). Nothing is asked within twenty degrees of the magnetic equator,
   * where no storm on record ever brought an aurora into sight, nor for a sky entered by hand (see Sighting.skySources), nor for a recording
   * in daylight from start to end.
   */
  private ensureAurora(startDate: Date | undefined, lat: number, lng: number): void {
    const sighting = this.ufoElement.sighting
    const spanMs = Math.max((sighting.event.durationSeconds ?? 0) * 1000, this.ufoElement.seekableDuration)
    const startMs = startDate?.getTime()
    const key = startMs === undefined || sighting.skySources === false ? "" : `${startMs}+${spanMs}@${lat.toFixed(1)},${lng.toFixed(1)}`
    if (this.archivedAurora?.key === key) return
    const asked: NonNullable<SceneElement["archivedAurora"]> = { key }
    this.archivedAurora = asked
    if (startMs === undefined || key === "" || !GeomagneticArchive.mayCover(startMs + spanMs) || Math.abs(Geomagnetism.latitudeOf(lat, lng, startDate!)) < 20) return
    // Nor in daylight from start to end, where no aurora is drawn (see AuroraSimulation.DAYLIGHT_DEG).
    const dark = (ms: number) => computeBodyPosition("Sun", new Date(ms), { lat, lng, elevationM: 0 }).altitudeDeg < -4
    if (!dark(startMs) && !dark(startMs + spanMs)) return
    void SceneElement.geomagneticArchive.between(startMs, startMs + spanMs).then(keys => {
      if (this.archivedAurora !== asked || !this.isConnected || !keys) return
      asked.aurora = GeomagneticArchive.asAurora(keys, startMs)
      this.updateAstronomy(this.lastTimeMs)
    })
  }

  /**
   * The decor the recording states, with the aircraft the record of air traffic puts around its observer
   * at the hour of the recording (see TrafficDecor). The traffic is never part of the recording: it is
   * looked up, as the weather is, and not saved with it.
   */
  /** The day of the recording, to the month: what of a survey of today stood then is all it decides (see SurveyEra). None for a recording with no year. */
  private surveyDateOf(sighting: Sighting): Date | undefined {
    const time = sighting.event.time
    return time?.year === undefined ? undefined : new Date(Date.UTC(time.year, (time.month ?? 1) - 1, time.day ?? 1))
  }

  private decorWithTraffic(sighting: Sighting): DecorObject[] {
    const carried = this.carriedDecor(sighting)
    const set = this.ensureTraffic(sighting)
    if (!set || set.objects.length === 0) return carried
    const memo = this.decorMemo
    if (memo && memo.base === carried && memo.traffic === set.objects) return memo.merged
    const merged = [...carried, ...set.objects]
    this.decorMemo = { base: carried, traffic: set.objects, merged }
    return merged
  }

  /**
   * The decor with the vehicle the witness sits in going where they go, when it states no way of its own (see ObserverRide.carriedTrack): the
   * same array as long as neither the decor nor the witness's track changes, and the decor itself when no such vehicle is in it.
   */
  private carriedDecor(sighting: Sighting): DecorObject[] {
    const decor = sighting.decor
    const ride = ObserverRide.decorOf(sighting)
    if (!ride || ride.track?.length) return decor
    const keyframes = sighting.observerTrack.allKeyframes
    const stamp = keyframes.map(keyframe => `${keyframe.t}:${keyframe.pose.lat}:${keyframe.pose.lng}:${keyframe.pose.elevationM}`).join(";")
    const memo = this.carriedMemo
    if (memo && memo.base === decor && memo.stamp === stamp) return memo.carried
    const origin = SightingPositions.originOf(sighting)
    const track = origin ? ObserverRide.carriedTrack(ride, keyframes, origin) : undefined
    const carried = track ? decor.map(object => object === ride ? { ...object, track } : object) : decor
    this.carriedMemo = { base: decor, stamp, carried }
    return carried
  }

  private carriedMemo?: { base: DecorObject[], stamp: string, carried: DecorObject[] }

  /**
   * The decor as it stands at t for the one thing about it that CHANGES the object: who is inside.
   * An object whose seat is keyframed (see DecorObject.observerKeyframes) is handed on with the seat
   * the observer is in at t, which is what lets the renderer build the cabin around them while they
   * drive and take it away when they step out.
   *
   * The array is kept as long as nobody changes seat, because the renderer rebuilds every object when
   * it is given a different one: a car driven for seventy seconds is one array, and the rebuild
   * happens twice, when its driver gets in and when they get out.
   */
  /**
   * The decor with the lamps its vehicles' indicators blink (see Indicators.lamps), drawn as any lamp of theirs is. Worked out once for a decor, the lamps
   * switching by their own keyframes: a new array would rebuild every object of the scene.
   */
  private signalledDecor(decor: DecorObject[]): DecorObject[] {
    if (!decor.some(object => object.indicators !== undefined || object.indicatorKeyframes?.length)) return decor
    if (this.signalledMemo?.base === decor) return this.signalledMemo.signalled
    const signalled = decor.map(object => {
      const lamps = object.kind === "vehicle" ? Indicators.lamps(object) : []
      return lamps.length ? { ...object, lights: [...(object.lights ?? []), ...lamps] } : object
    })
    this.signalledMemo = { base: decor, signalled }
    return signalled
  }

  private seatedDecor(decor: DecorObject[], t: number): DecorObject[] {
    if (!decor.some(object => object.observerKeyframes?.length)) return decor
    const seats = decor.map(object => {
      if (!object.observerKeyframes?.length) return ""
      const seat = Boarding.seatAt(object, t)
      return `${seat.side ?? "-"}/${seat.facing ?? "-"}`
    }).join("|")
    const memo = this.seatedMemo
    if (memo && memo.base === decor && memo.seats === seats) return memo.seated
    const seated = decor.map(object => {
      if (!object.observerKeyframes?.length) return object
      const seat = Boarding.seatAt(object, t)
      return { ...object, observerSide: seat.side, observerFacing: seat.facing }
    })
    this.seatedMemo = { base: decor, seats, seated }
    return seated
  }

  /**
   * Asks the air traffic source for the aircraft around the observer during this recording, once per
   * source, window and place. Nothing is asked without a date and a recorded place, nor for dates the
   * source cannot hold (nearly every recording here is older than any record of air traffic).
   */
  private ensureTraffic(sighting: Sighting): TrafficDecorSet | undefined {
    const pose = resolveObserverPoseAt(sighting, 0)
    const startDate = pose?.lng === undefined ? undefined : sightingTimeToDate(sighting.event.time ?? {}, pose.lng, sighting.event.utcOffsetHours)
    const spanMs = Math.max((sighting.event.durationSeconds ?? 0) * 1000, this.ufoElement.seekableDuration)
    const startMs = startDate?.getTime()
    const key = startMs === undefined || pose?.lat === undefined || pose.lng === undefined ? ""
      : `${this.aircraftSource.id}|${startMs}+${spanMs}|${pose.lat.toFixed(3)},${pose.lng.toFixed(3)}|${Math.round(pose.elevationM ?? 0)}|${Math.round(this.sceneRenderer.groundAltitudeM)}`
    // A sky entered by hand has no aircraft a record gives (see Sighting.skySources): those the witness saw are in its decor.
    if (sighting.skySources === false) {
      if (this.traffic?.status !== "byHand") {
        this.traffic = { key: "byHand", status: "byHand" }
        this.upperAirHeardLive = undefined
      }
      return undefined
    }
    if (this.traffic?.key === key) return this.traffic.set
    // What was heard of the air aloft was heard for other aircraft, at another place or time: an editor that loaded another recording would
    // otherwise freeze the last one's air into this one.
    this.upperAirHeardLive = undefined
    if (key === "" || startMs === undefined || pose?.lat === undefined || pose.lng === undefined) {
      this.traffic = { key, status: "outside" }
      return undefined
    }
    let provider = SceneElement.aircraftProviders.get(this.aircraftSource.id)
    if (!provider) SceneElement.aircraftProviders.set(this.aircraftSource.id, provider = this.aircraftSource.create())
    if (provider.mayCover && !provider.mayCover(startMs + spanMs)) {
      this.traffic = { key, status: "outside" }
      return undefined
    }
    const asked: NonNullable<SceneElement["traffic"]> = { key, status: "loading", startMs, observer: { lat: pose.lat, lng: pose.lng } }
    this.traffic = asked
    // The aircraft are placed from the ground under the observer, which is what the decor's heights are measured from, whoever stands higher on it.
    const observer = { lat: pose.lat, lng: pose.lng, heightM: this.sceneRenderer.groundAltitudeM }
    // A minute after the recording, and five before. An aircraft heard only a few seconds after it begins was there before,
    // and the still image of a paused scene at its first instant would otherwise be an empty sky: a minute is the longest gap
    // across which a track is still one flight. And the sound of an aircraft is the sound that left it long before: one forty
    // kilometres off is heard as it was two minutes ago, and one a hundred off five (see AircraftHearing), so what it was doing
    // then has to be in the record asked for.
    const after = AircraftSighting.MAX_GAP_S * 1000
    const before = SceneElement.SOUND_LOOKBACK_MS
    const geo = { lat: pose.lat, lng: pose.lng, elevationM: this.altitudeOf(pose) }
    const build = (runtime: TrafficRuntime, models?: Map<string, AircraftModel>) =>
      runtime.TrafficDecor.from(asked.tracks ?? [], observer, startMs, runtime.TrafficDecor.MAX_OBJECTS, { models, sunElevationAt: point => this.sunElevationAt(point, geo) })
    void provider.between(observer, startMs - before, startMs + spanMs + after).then(async answer => {
      if (this.traffic !== asked) return
      if (answer.status !== "found") {
        asked.status = answer.status === "outside" ? "outside" : "unavailable"
        if (answer.status === "failed") {
          asked.problem = answer.problem
          asked.creditsSpent = answer.creditsSpent
        }
        this.announceTraffic()
        return
      }
      // The code that draws them is only fetched now that there are aircraft to draw.
      let runtime: TrafficRuntime
      try {
        runtime = await SceneElement.loadTrafficRuntime()
      } catch {
        if (this.traffic === asked) {
          asked.status = "unavailable"
          this.announceTraffic()
        }
        return
      }
      if (this.traffic !== asked) return
      asked.status = "ready"
      asked.tracks = answer.tracks
      asked.partial = answer.partial
      asked.creditsSpent = answer.creditsSpent
      asked.set = build(runtime)
      this.startAircraftSound(asked, runtime)
      this.announceTraffic()
      void this.describeTraffic(provider, asked, runtime, build)
      // Only for a sky that has aircraft: with none there is no trail to work out, and the air is not asked for.
      if (asked.set.shown > 0) {
        void this.readUpperAir(asked, runtime, startMs - before, startMs + spanMs + after)
        void this.readTrailTraffic(provider, asked, runtime, observer, startMs - SceneElement.TRAIL_LOOKBACK_MS, startMs + spanMs + after)
      }
    })
    return undefined
  }

  /**
   * Where the Sun stands for each aircraft in the sky at `t`: its height, and the Sun's elevation over the horizon of the
   * place it really is at — which is not the observer's (see AircraftLighting). Empty until the sky has been stated once.
   */
  private trafficSunlight(t: number): Map<string, DecorSunlight> {
    const sunlight = new Map<string, DecorSunlight>()
    const traffic = this.traffic
    const set = traffic?.set
    const sun = this.lastSun
    if (!set || !sun || traffic.startMs === undefined || !traffic.observer) return sunlight
    for (const [id, presence] of set.presence) {
      if (t < presence.fromMs || t > presence.untilMs) continue
      const flight = set.flights.get(id)
      const at = flight ? AircraftSighting.positionAt(flight, traffic.startMs + t) : undefined
      if (at) sunlight.set(id, { heightM: at.geo.heightM, sunElevationDeg: AircraftLighting.sunElevationDeg(sun, traffic.observer, at.geo) })
    }
    return sunlight
  }

  /** What is said of the aircraft under that point of the screen, if there is one. */
  private trafficTooltipAt(ndcX: number, ndcY: number): string | undefined {
    const id = this.sceneRenderer.pickTrafficAt(ndcX, ndcY)
    const info = id ? this.trafficInfoAt(id) : undefined
    if (!info) return undefined
    const naming = this.naming
    const runtime = SceneElement.trafficRuntime
    return runtime?.TrafficTooltip.text(info, naming.names.trafficTooltip, azimuth => naming.towards(azimuth))
  }

  /**
   * What is known of one aircraft drawn from the record of air traffic, as the observer has it at the instant shown: who it is
   * as far as the record says, how it flies, where it is in their sky, and how it sounds. Undefined for an id that is not an
   * aircraft of the record, or one that is not in the sky then.
   */
  trafficInfoAt(id: string): TrafficInfo | undefined {
    const traffic = this.traffic
    const flight = traffic?.set?.flights.get(id)
    if (!traffic || !flight || traffic.startMs === undefined || !traffic.observer) return undefined
    const runtime = SceneElement.trafficRuntime
    if (!runtime) return undefined
    const description = traffic.descriptions?.get(TrafficIds.keyOf(flight))
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, this.lastTimeMs)
    const here = { lat: traffic.observer.lat, lng: traffic.observer.lng, heightM: this.altitudeOf(pose) }
    // Against the same ambient noise as what is played, so that the label and the sound say the same.
    const weather = resolveActualWeatherAt(this.ufoElement.sighting, this.lastTimeMs)
    const heard = this.heardAt(this.ufoElement.sighting, this.lastTimeMs)
    const ambientDbA = runtime.AmbientNoise.dbA(weather, heard)
    const info = runtime.TrafficInfos.at(flight, description, here, traffic.startMs + this.lastTimeMs, { ambientDbA, ambientShapeDb: runtime.AmbientNoise.shapeDb(weather, heard) })
    const contrail = info && this.contrailAt(id, this.lastTimeMs)
    return info && contrail ? { ...info, contrail } : info
  }

  /** What the air makes of the exhaust of that aircraft at `t` (ms from the start), when it leaves a trail there: the last position of the flight at which it formed one. */
  private contrailAt(id: string, t: number): TrafficInfo["contrail"] {
    const trail = this.traffic?.contrails?.find(candidate => candidate.id === id)
    if (!trail) return undefined
    let here: (typeof trail.points)[number] | undefined
    for (const point of trail.points) {
      if (point.tMs > t) break
      here = point
    }
    return here?.forms ? { persistent: here.persistent, iceRelativeHumidity: here.iceRelativeHumidity } : undefined
  }

  /**
   * Starts the sound of the aircraft of a record: the player is made, and unlocked and set to the clock exactly as it would have been had it been
   * there from the start; and which aircraft could be heard at all is sorted out, once.
   */
  private startAircraftSound(asked: NonNullable<SceneElement["traffic"]>, runtime: TrafficRuntime): void {
    this.aircraftAudio ??= this.newAircraftAudio(runtime)
    this.sortOutAudible(asked, runtime)
  }

  /** Which of the aircraft could be heard at all, from the nearest each comes — the only ones worked out at every instant. */
  private sortOutAudible(asked: NonNullable<SceneElement["traffic"]>, runtime: TrafficRuntime): void {
    if (!asked.set || !asked.observer) return
    // Against the quietest the place could be: the weather only ever adds to it, so what cannot be heard there cannot be heard at all. What is
    // around is there whatever the weather, at its quietest where the observer goes (see quietestHeard).
    const calm = { windSpeed: 0, precipitationType: "none", precipitationIntensity: 0 }
    const quietest = this.quietestHeard(this.ufoElement.sighting)
    asked.audible = runtime.TrafficSound.candidates(asked.set.flights, asked.descriptions ?? new Map(), TrafficIds.keyOf, { ...asked.observer, heightM: this.sceneRenderer.groundAltitudeM }, { ambientDbA: runtime.AmbientNoise.dbA(calm, quietest), ambientShapeDb: runtime.AmbientNoise.shapeDb(calm, quietest) })
    // The button was drawn before the traffic was known: a scene with aircraft to hear and nothing else has a sound to set the volume of now.
    this.ufoElement.refreshSoundControls()
  }

  /**
   * Plays the aircraft that are heard at `t`, if there are any to be: the loudest few of those that could be heard, each as it sounded when its
   * sound left it. Nothing is worked out for a scene with no aircraft, and a scene that had some and has none now is silenced.
   */
  private pushAircraftSound(sighting: Sighting, t: number): void {
    this.startDecorAircraftSound(sighting)
    this.startBodySound()
    this.startRideSound(sighting)
    const audio = this.aircraftAudio
    if (!audio) return
    const runtime = SceneElement.trafficRuntime
    if (!runtime) {
      audio.setVoices([])
      return
    }
    const pose = resolveObserverPoseAt(sighting, t)
    const weather = resolveActualWeatherAt(sighting, t)
    // Against the weather and what is around the observer (see Around): a town's traffic masks what a calm field would let through.
    const heard = this.heardAt(sighting, t)
    const outside = {
      ambientDbA: runtime.AmbientNoise.dbA(weather, heard),
      referenceAmplitude: runtime.AmbientNoise.referenceAmplitude(weather, heard),
      // A road masks the mids and leaves the rumble, as the quiet outdoors does not; and where a bed is played, it masks what is faint.
      ambientShapeDb: runtime.AmbientNoise.shapeDb(weather, heard),
      expandUnderKnee: !runtime.AmbientNoise.bedPlays(weather, heard)
    }
    // Aboard an aircraft, the cabin is the loudest thing there is: it is what everything else outside has to stand against, and its shell
    // takes the highs off whatever gets through (see ObserverRide). A road vehicle's own noise is VehicleAudio's, but its cabin muffles too.
    // A recording that says nothing of a ride, but stands its observer inside an aircraft of its decor (a pilot in their cockpit), rides that one.
    const origin = sighting.event.place?.[0]
    const here = { lat: pose?.lat ?? origin?.lat, lng: pose?.lng ?? origin?.lng }
    const ear = here.lat !== undefined && here.lng !== undefined ? { lat: here.lat, lng: here.lng, heightM: pose?.elevationM ?? 0 } : undefined
    const modelSound = (decor: DecorObject) => this.decorModelSounds.get(decor.model?.id ?? "")
    const ridden = ObserverRide.of(sighting, t)
    const aboard = !ridden && ear ? runtime.DecorAircraftHearing.ridden(sighting, t, ear, modelSound) : undefined
    const ride = ridden ?? (aboard ? { kind: aboard.kind } : undefined)
    const cabin = ride ? runtime.CabinHearing.voice(ride, outside) : undefined
    const options = {
      ...outside,
      ambientDbA: Math.max(outside.ambientDbA, cabin?.levelDbA ?? 0),
      ...(ride ? { throughDb: ObserverRide.insulationDb(ride) } : {})
    }
    const voices = this.trafficVoices(t, pose, options, runtime)
    // The aircraft the recording places itself are heard like those of a record, and by the same ear: together the loudest few.
    if (ear) {
      this.decorAircraftHearing ??= new runtime.DecorAircraftHearing()
      // Over the ground, not above the sea, as the heights of the decor are: this is the one ear that is not given an altitude (see DecorAircraftHearing.voices).
      voices.push(...this.decorAircraftHearing.voices(sighting, t, ear, options, modelSound))
      voices.push(...this.bodyVoices(sighting, t, options, runtime))
      if (cabin) voices.push(cabin)
      voices.sort((a, b) => b.levelDbA - a.levelDbA)
      voices.length = Math.min(voices.length, 4)
    }
    audio.setVoices(voices, pose?.headingDeg ?? 0)
  }

  /** Whether the recording has a road vehicle to hear: the undrawn one the observer drove, or one of its decor running (see VehicleHearing). */
  private static hearsVehicles(sighting: Sighting): boolean {
    return ObserverRide.roadOf(ObserverRide.of(sighting)) !== undefined || sighting.decor.some(decor => decor.engine !== undefined || SceneElement.ticks(decor))
  }

  /** Whether the witness may hear this vehicle's indicators tick: they sit in it at some instant, and its indicators blink at some instant. */
  private static ticks(decor: DecorObject): boolean {
    return decor.kind === "vehicle" && (decor.observerSide !== undefined || decor.observerKeyframes?.some(keyframe => keyframe.side !== undefined) === true)
      && (decor.indicators !== undefined && decor.indicators !== "off" || decor.indicatorKeyframes?.some(keyframe => keyframe.mode !== "off") === true)
  }

  /** How far ahead the relay's clicks are scheduled: more than a frame can last, so that none is missed between two. */
  private static readonly TICK_LOOKAHEAD_MS = 250

  /** Hears the vehicles of the recording at `t`, bringing their code in on the first one (see vehicleRuntime); a recording without any loads none. */
  private pushVehicleSound(sighting: Sighting, t: number): void {
    if (!SceneElement.hearsVehicles(sighting)) {
      this.vehicleAudio?.setVoices([])
      return
    }
    const runtime = SceneElement.vehicleRuntime
    if (!runtime) {
      void SceneElement.loadVehicleRuntime().catch(() => undefined)
      return
    }
    this.vehicleHearing ??= new runtime.VehicleHearing()
    this.vehicleAudio ??= this.newVehicleAudio(runtime)
    this.vehicleAudio.setVoices(this.vehicleHearing.at(sighting, t))
    // The relay of the indicators of the vehicle the witness is in, in time with its lamps, drawn or not.
    const inside = sighting.decor.find(decor => SceneElement.ticks(decor) && resolveDecorSeatAt(decor, t).side !== undefined)
    const id = inside?.id
    const rate = this.filmSound ? 1 : this.ufoElement.playbackRate || 1
    const ahead = SceneElement.TICK_LOOKAHEAD_MS * rate
    this.vehicleAudio.setTicks(inside ? Indicators.clicks(inside, t, t + ahead).map(click => ({ key: `${id}:${click.t}`, inS: (click.t - t) / 1000 / rate, on: click.on })) : [])
  }

  private newVehicleAudio(runtime: VehicleRuntime): InstanceType<VehicleRuntime["VehicleAudio"]> {
    const audio = new runtime.VehicleAudio(this.filmSound, this.ufoElement.liveAudioOutput)
    if (!this.filmSound) audio.setLevel(this.ufoElement.level)
    if (this.interacted || this.filmSound) audio.resume()
    audio.setPaused(this.ufoElement.playbackState !== "playing" && !this.filmSound)
    return audio
  }

  /** Readies the sound player when the observer rides an aircraft, whose cabin they hear all through the observation (see CabinHearing). */
  private startRideSound(sighting: Sighting): void {
    if (this.aircraftAudio || ObserverRide.aircraftOf(ObserverRide.of(sighting)) === undefined) return
    if (SceneElement.trafficRuntime) this.aircraftAudio = this.newAircraftAudio(SceneElement.trafficRuntime)
    else void SceneElement.loadTrafficRuntime().catch(() => undefined)
  }

  /** Readies the sound player when the interpretation on show has a body that makes a sound (see BodyHearing). */
  private startBodySound(): void {
    if (this.aircraftAudio || !this.interpretationShown?.bodies.some(body => body.sound)) return
    if (SceneElement.trafficRuntime) this.aircraftAudio = this.newAircraftAudio(SceneElement.trafficRuntime)
    else void SceneElement.loadTrafficRuntime().catch(() => undefined)
  }

  /** The bodies of the interpretation on show that are heard at `t`: where each stands over the recording, heard from where the ear is now. */
  private bodyVoices(sighting: Sighting, t: number, options: { ambientDbA: number, referenceAmplitude: number }, runtime: TrafficRuntime): ReturnType<TrafficRuntime["TrafficSound"]["voices"]> {
    const interpretation = this.interpretationShown
    const origin = sighting.event.place?.[0]
    if (!interpretation || !origin || !interpretation.bodies.some(body => body.sound)) return []
    const ground = this.sceneRenderer.bodyGround
    const eyeAt = (at: number) => BodyPlacement.eyeOf(sighting, at, ground)
    const eye = eyeAt(t)
    if (!eye) return []
    // Placed only when a body's journey is worked out, which is once per reading (see BodyHearing.trackOf).
    const placements = new Map<string, BodyPlacement>()
    const positionAt = (body: BodyJson, at: number) => {
      let placement = placements.get(body.id)
      if (!placement) placements.set(body.id, placement = new BodyPlacement(body, ground, eyeAt))
      return placement.at(at)
    }
    this.bodyHearing ??= new runtime.BodyHearing()
    const spanMs = Math.max(sighting.observerTrack.duration, (sighting.event.durationSeconds ?? 0) * 1000)
    return this.bodyHearing.voices(interpretation.bodies, positionAt, eye, origin, t, spanMs, options)
  }

  /** The aircraft of the record of air traffic that are heard at `t`, if there are any to be. */
  private trafficVoices(t: number, pose: ReturnType<typeof resolveObserverPoseAt>, options: { ambientDbA: number, referenceAmplitude: number },
    runtime: TrafficRuntime): ReturnType<TrafficRuntime["TrafficSound"]["voices"]> {
    const traffic = this.traffic
    const set = traffic?.set
    if (!traffic || !set || !traffic.audible || traffic.startMs === undefined || !traffic.observer) return []
    // Heard against the weather the scene plays, and in proportion to it: an aircraft at the level of the wind is played as loud as the wind bed is.
    // Not only the aircraft that are in the record now: the sound of one that has left it is still arriving.
    const observer = { lat: traffic.observer.lat, lng: traffic.observer.lng, heightM: this.altitudeOf(pose) }
    return runtime.TrafficSound.voices(traffic.audible, set.flights, traffic.descriptions ?? new Map(), TrafficIds.keyOf, observer, traffic.startMs + t, options)
  }

  /**
   * Makes the sound player for the aircraft a recording places in its decor, which no record of traffic brings: like a vehicle, one that
   * flies is heard. The code of the sound comes with the first of them (see trafficRuntime), and what the catalogue says of the models is asked once each.
   */
  private startDecorAircraftSound(sighting: Sighting): void {
    const flying = sighting.decor.filter(decor => decor.kind === "aircraft" && decor.track?.some(keyframe => (keyframe.altitudeM ?? 0) > 0))
    if (flying.length === 0) return
    for (const decor of flying) {
      const id = decor.model?.id
      if (decor.aircraftSound || !id || decor.model?.url !== undefined || this.decorModelSounds.has(id)) continue
      this.decorModelSounds.set(id, undefined)
      this.decorModelsAsked.add(id)
      void this.sceneRenderer.entryOfDecorModel(id).then(entry => {
        this.decorModelSounds.set(id, entry?.parameters?.sound)
        this.decorModelsAsked.delete(id)
        // The button was drawn before the catalogue answered: a model that says it is silent takes it away again.
        this.ufoElement.refreshSoundControls()
        // And one that makes a noise brings the code of the sound now.
        this.startDecorAircraftSound(sighting)
      })
    }
    // The code of the sound comes only for an aircraft that is heard: not for a stand-in of a phenomenon, silent, nor before its model has said.
    const heard = flying.some(decor => {
      if (decor.aircraftSound) return decor.aircraftSound !== "silent"
      const id = decor.model?.id
      if (!id || decor.model?.url !== undefined) return true
      return !this.decorModelsAsked.has(id) && this.decorModelSounds.get(id) !== "silent"
    })
    if (!heard) return
    if (this.aircraftAudio || SceneElement.trafficRuntime) {
      if (!this.aircraftAudio && SceneElement.trafficRuntime) this.aircraftAudio = this.newAircraftAudio(SceneElement.trafficRuntime)
      return
    }
    void SceneElement.loadTrafficRuntime().catch(() => undefined)
  }

  private newAircraftAudio(runtime: TrafficRuntime): InstanceType<TrafficRuntime["AircraftAudio"]> {
    const audio = new runtime.AircraftAudio(this.filmSound, this.ufoElement.liveAudioOutput)
    if (!this.filmSound) audio.setLevel(this.ufoElement.level)
    if (this.interacted || this.filmSound) audio.resume()
    audio.setPaused(this.ufoElement.playbackState !== "playing" && !this.filmSound)
    return audio
  }

  /**
   * The flights of the record, nearest pass first, as they stand at the instant on show. For a list that has to say who was there and where to
   * look, since an aircraft in a bright sky is a pixel or two. The order does not depend on the instant, so that the list holds still as it plays.
   */
  get aircraftFlights(): AircraftFlightView[] {
    return [...this.declaredFlights, ...this.recordedFlights]
  }

  /**
   * The aircraft the recording declares in its decor and that fly, first: whatever a record says, they are what the recording is about.
   * Their decor clamps them at both ends of their track, so they are in the sky all along; where is read off the scene (see decorSkyPoint).
   */
  private get declaredFlights(): AircraftFlightView[] {
    return this.ufoElement.sighting.decor
      .filter(decor => decor.kind === "aircraft" && DecorAircraft.flies(decor))
      .map(decor => {
        const seen = this.sceneRenderer.decorSkyPoint(decor.id)
        return {
          key: TrafficIds.declaredKeyOf(decor.id),
          type: this.said.read(decor.title) || this.naming.decorKind(decor.kind),
          // Below the horizon too: a witness who flies sees an aircraft under them, and the scene draws it there.
          sky: seen?.sky,
          altitudeFt: seen ? seen.altitudeM / 0.3048 : undefined,
          firstMs: 0,
          drawn: seen !== undefined,
          declared: true
        }
      })
  }

  /** The flights of a record of traffic, nearest pass first. */
  private get recordedFlights(): AircraftFlightView[] {
    const traffic = this.traffic
    if (!traffic?.tracks || traffic.startMs === undefined || !traffic.observer) return []
    const startMs = traffic.startMs
    const observer = this.observerAt(this.lastTimeMs, traffic.observer)
    const drawn = new Set([...(traffic.set?.flights.values() ?? [])].map(flight => TrafficIds.keyOf(flight)))
    const nearest = traffic.nearestPassKm ??= new Map(traffic.tracks.map(track => [
      TrafficIds.keyOf(track),
      Math.min(...track.points.map(point => AircraftSighting.groundDistanceKm(traffic.observer!, point)))
    ]))
    const durationMs = this.ufoElement.seekableDuration
    return [...traffic.tracks]
      .sort((a, b) => nearest.get(TrafficIds.keyOf(a))! - nearest.get(TrafficIds.keyOf(b))!)
      .map(track => {
        const key = TrafficIds.keyOf(track)
        const description = traffic.descriptions?.get(key)
        const model = traffic.models?.get(key)
        const seen = AircraftSighting.seenFrom(track, observer, startMs + this.lastTimeMs)
        const firstMs = track.points.find(point => point.t >= startMs)?.t
        return {
          key,
          type: model?.basis === "type" ? model.name : description?.type,
          registration: description?.registration,
          sky: seen?.sky,
          altitudeFt: seen?.altitudeFt,
          firstMs: firstMs !== undefined && firstMs - startMs <= durationMs ? firstMs - startMs : undefined,
          drawn: drawn.has(key)
        }
      })
  }

  /**
   * Turns the view toward a flight as it stands at `atMs` from the start of the recording. A look-around, never an edit (see lookToward).
   * False when it is not in the observer's sky then.
   */
  lookAtFlight(key: string, atMs = this.lastTimeMs): boolean {
    const traffic = this.traffic
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, atMs)
    const declared = TrafficIds.declaredIdOf(key)
    if (declared !== undefined) {
      // Where it is drawn now: a declared aircraft is in the sky all along (see declaredFlights), so the instant is the one on show.
      const seen = this.sceneRenderer.decorSkyPoint(declared)
      if (!seen || pose?.headingDeg === undefined) return false
      this.setLookOffset(((((seen.sky.azimuthDeg - pose.headingDeg) % 360) + 540) % 360) - 180, seen.sky.altitudeDeg - (pose.pitchDeg ?? 0))
      return true
    }
    const track = traffic?.tracks?.find(candidate => TrafficIds.keyOf(candidate) === key)
    if (!traffic?.observer || traffic.startMs === undefined || !track || pose?.headingDeg === undefined) return false
    const seen = AircraftSighting.seenFrom(track, this.observerAt(atMs, traffic.observer), traffic.startMs + atMs)
    if (!seen) return false
    this.setLookOffset(((((seen.sky.azimuthDeg - pose.headingDeg) % 360) + 540) % 360) - 180, seen.sky.altitudeDeg - (pose.pitchDeg ?? 0))
    return true
  }

  /**
   * Rings a flight on the picture, or none. An aircraft can be under a pixel where it really is, and this says where to look without drawing it any
   * bigger: the ring is laid over the picture, so that it is in no image taken of the scene. Asked for by the editor alone.
   */
  markFlight(key: string | undefined): void {
    this.markedFlight = key
    this.placeFlightMark()
  }

  private placeFlightMark(): void {
    const key = this.markedFlight
    const point = key === undefined ? undefined : this.sceneRenderer.flightScreenPoint(key)
    this.flightMark.toggleAttribute("hidden", !point)
    if (!point) return
    const canvas = this.sceneCanvas.getBoundingClientRect()
    const stage = this.stageElement.getBoundingClientRect()
    const x = canvas.left - stage.left + (point.ndcX + 1) / 2 * canvas.width
    const y = canvas.top - stage.top + (1 - point.ndcY) / 2 * canvas.height
    for (const circle of Array.from(this.flightMark.children)) {
      circle.setAttribute("cx", String(x))
      circle.setAttribute("cy", String(y))
    }
  }

  /**
   * How high the observer is above the sea, which is what anything computed from where things are in the world has to be told. A pose's `elevationM` is not that: it is
   * the height over the ground under them, 0 for someone standing on it, and the scene knows the ground's altitude once its relief has come.
   */
  private altitudeOf(pose: { elevationM?: number } | undefined): number {
    return this.sceneRenderer.groundAltitudeM + (pose?.elevationM ?? 0)
  }

  /** Where the observer stands at `atMs`, who may be walking or driving; the place the traffic was asked for when that says nothing. */
  private observerAt(atMs: number, asked: { lat: number; lng: number }): GeoPoint {
    const pose = resolveObserverPoseAt(this.ufoElement.sighting, atMs)
    return { lat: pose?.lat ?? asked.lat, lng: pose?.lng ?? asked.lng, heightM: this.altitudeOf(pose) }
  }

  /** Tells whoever listens that the traffic changed, and draws it. */
  private announceTraffic(): void {
    if (!this.isConnected) return
    this.dispatchEvent(new CustomEvent(AIRCRAFT_CHANGE_EVENT))
    this.updateAstronomy(this.lastTimeMs)
  }

  /**
   * Asks the record what the aircraft it drew are — their type and category — and draws them again as what they are: the
   * size of a real A320, the rotor and lamps of a helicopter, the lamps a light aircraft carries only from dusk. They are
   * drawn at once as a generic airliner and refined when the answer comes, which leaves their ids and their presence as
   * they were.
   */
  private async describeTraffic(provider: AircraftProvider, asked: NonNullable<SceneElement["traffic"]>, runtime: TrafficRuntime, build: (runtime: TrafficRuntime, models?: Map<string, AircraftModel>) => TrafficDecorSet): Promise<void> {
    if (!provider.describe || !asked.set || !asked.tracks) return
    const shown = new Set([...asked.set.flights.values()].map(flight => TrafficIds.keyOf(flight)))
    const wanted = asked.tracks.filter(track => shown.has(TrafficIds.keyOf(track)) && track.points.length > 0)
    const models = new Map<string, AircraftModel>()
    const descriptions = new Map<string, AircraftDescription>()
    await Promise.all(wanted.map(async track => {
      const day = new Date(track.points[0].t).toISOString().slice(0, 10)
      const description = await provider.describe!(track, day).catch(() => undefined)
      if (!description) return
      descriptions.set(TrafficIds.keyOf(track), description)
      models.set(TrafficIds.keyOf(track), runtime.AircraftModels.of(description))
    }))
    if (this.traffic !== asked || models.size === 0) return
    asked.descriptions = descriptions
    asked.models = models
    asked.set = build(runtime, models)
    this.planContrails(asked, runtime)
    this.sortOutAudible(asked, runtime)
    this.announceTraffic()
  }

  /**
   * Asks the record of air traffic for the aircraft whose trails may still be in the sky, from an hour before the recording (see
   * TRAIL_LOOKBACK_MS): only those that climbed high enough to leave one, described as the drawn ones are, and drawn as nothing but their
   * trails. A trail of an aircraft that is drawn takes its id, so that what is said of it is said of that aircraft.
   */
  private async readTrailTraffic(provider: AircraftProvider, asked: NonNullable<SceneElement["traffic"]>, runtime: TrafficRuntime, observer: { lat: number; lng: number; heightM: number }, fromMs: number, untilMs: number): Promise<void> {
    if (asked.startMs === undefined) return
    const answer = await provider.between(observer, fromMs, untilMs).catch(() => undefined)
    if (this.traffic !== asked || answer?.status !== "found") return
    const high = answer.tracks.filter(track => track.points.some(point => point.altitudeFt >= runtime.AircraftContrails.MIN_ALTITUDE_FT))
    const models = new Map(asked.models ?? [])
    if (provider.describe) {
      await Promise.all(high.filter(track => track.points.length > 0 && !models.has(TrafficIds.keyOf(track))).map(async track => {
        const description = await provider.describe!(track, new Date(track.points[0].t).toISOString().slice(0, 10)).catch(() => undefined)
        if (description) models.set(TrafficIds.keyOf(track), runtime.AircraftModels.of(description))
      }))
    }
    if (this.traffic !== asked || asked.startMs === undefined) return
    const trails = runtime.TrafficDecor.from(high, observer, asked.startMs, SceneElement.TRAIL_MAX_AIRCRAFT, { models })
    asked.trailSet = SceneElement.alignTrailIds(trails, asked.set)
    asked.models = new Map([...models, ...(asked.models ?? [])])
    this.planContrails(asked, runtime)
    this.announceTraffic()
  }

  /**
   * The trails' set with the ids of the drawn aircraft they belong to: the same aircraft asked over a longer time may have its flight cut
   * into more runs, numbered otherwise. A drawn aircraft the hour's nearest pushed out of the trails' set is put back: whatever is drawn
   * leaves its trail.
   */
  private static alignTrailIds(trails: TrafficDecorSet, drawn: TrafficDecorSet | undefined): TrafficDecorSet {
    if (!drawn) return trails
    const ids = new Map<string, string>()
    for (const [id, flight] of drawn.flights) {
      const presence = drawn.presence.get(id)
      if (!presence) continue
      for (const [trailId, trailFlight] of trails.flights) {
        const trailPresence = trails.presence.get(trailId)
        if (!trailPresence || TrafficIds.keyOf(trailFlight) !== TrafficIds.keyOf(flight)) continue
        if (trailPresence.fromMs <= presence.untilMs && presence.fromMs <= trailPresence.untilMs) ids.set(trailId, id)
      }
    }
    const idOf = (id: string) => ids.get(id) ?? `${id}-trail`
    const kept = new Set(ids.values())
    const missing = drawn.objects.filter(object => !kept.has(object.id))
    return {
      ...trails,
      objects: [...trails.objects.map(object => ({ ...object, id: idOf(object.id) })), ...missing],
      presence: new Map([...[...trails.presence].map(([id, presence]) => [idOf(id), presence] as const), ...missing.map(object => [object.id, drawn.presence.get(object.id)!] as const)]),
      flights: new Map([...[...trails.flights].map(([id, flight]) => [idOf(id), flight] as const), ...missing.map(object => [object.id, drawn.flights.get(object.id)!] as const)])
    }
  }

  /**
   * Asks the record of the air aloft for the temperature, humidity and wind at the levels the aircraft fly at, and, once it has come, works out
   * which of them leave a trail and where it goes (see AircraftContrails). Nothing is drawn of a trail the record cannot state.
   */
  private async readUpperAir(asked: NonNullable<SceneElement["traffic"]>, runtime: TrafficRuntime, fromMs: number, untilMs: number): Promise<void> {
    if (!asked.observer) return
    const held = SnapshotGroups.held(this.ufoElement.sighting.snapshots, "upperAir")
    let provider: UpperAirProvider | undefined
    if (held) {
      const address = SnapshotAnnexes.address(held.src, this.documentUrl)
      provider = SceneElement.upperAirProviders.get(address)
      if (!provider) SceneElement.upperAirProviders.set(address, provider = new SnapshotUpperAirProvider(SnapshotAnnexes.json<UpperAirAnnexData>(address)))
    } else {
      const source = this.upperAirSource ?? runtime.UPPER_AIR_SOURCES[0]
      provider = SceneElement.upperAirProviders.get(source.id)
      if (!provider) SceneElement.upperAirProviders.set(source.id, provider = source.create())
    }
    const observer = { lat: asked.observer.lat, lng: asked.observer.lng }
    const answer = await provider.between(observer, fromMs, untilMs)
    if (this.traffic !== asked || answer.status !== "found") return
    // Asked live, and answered: what an editor freezes at the next save (see upperAirHeard).
    if (!held) this.upperAirHeardLive = { ...observer, startMs: fromMs, endMs: untilMs, answer }
    asked.air = answer.samples
    asked.airSource = answer.source
    this.planContrails(asked, runtime)
    this.announceTraffic()
  }

  private planContrails(asked: NonNullable<SceneElement["traffic"]>, runtime: TrafficRuntime): void {
    const set = asked.trailSet ?? asked.set
    if (!set || !asked.air || asked.startMs === undefined) return
    asked.contrails = runtime.AircraftContrails.plan(set, asked.models, asked.air, asked.startMs)
  }

  /**
   * Where the Sun stands for each aircraft that leaves a trail, at the place it was at `t`, or at the end of its flight in the record once it
   * has left it: the trail stays lit, as the Sun at that height lights it (see SceneRenderer.setContrailSunlight).
   */
  private contrailSunlight(t: number): Map<string, DecorSunlight> {
    const sunlight = new Map<string, DecorSunlight>()
    const traffic = this.traffic
    const set = traffic?.trailSet ?? traffic?.set
    const sun = this.lastSun
    if (!traffic || !set || !sun || !traffic.contrails?.length || traffic.startMs === undefined || !traffic.observer) return sunlight
    for (const trail of traffic.contrails) {
      const presence = set.presence.get(trail.id)
      const flight = set.flights.get(trail.id)
      if (!presence || !flight) continue
      const at = AircraftSighting.positionAt(flight, traffic.startMs + Math.min(presence.untilMs, Math.max(presence.fromMs, t)))
      if (at) sunlight.set(trail.id, { heightM: at.geo.heightM, sunElevationDeg: AircraftLighting.sunElevationDeg(sun, traffic.observer, at.geo) })
    }
    return sunlight
  }

  /** The Sun's elevation over the horizon at the place of an aircraft, at the instant of one of its positions. */
  private sunElevationAt(point: AircraftPoint, observer: ObserverGeo): number {
    const sun = computeBodyPosition("Sun", new Date(point.t), observer)
    return AircraftLighting.sunElevationDeg(sun, observer, point)
  }

  /** Where the air aloft the trails are worked out from is read: the first of the registry's unless it is pointed elsewhere (see UpperAirProvider). */
  private upperAirSource?: DataSource<UpperAirProvider>

  private upperAirHeardLive?: UpperAirHeard

  /** The last answer of a live record of the air aloft, with what it was asked: what an editor freezes (see SnapshotUpperAirProvider). */
  get upperAirHeard(): UpperAirHeard | undefined {
    return this.upperAirHeardLive
  }

  /** Points the scene at another record of the air aloft, and works the trails out again. */
  setUpperAirSource(source: DataSource<UpperAirProvider>): void {
    if (source.id === this.upperAirSource?.id) return
    this.upperAirSource = source
    this.traffic = undefined
    this.decorMemo = undefined
    this.updateAstronomy(this.lastTimeMs)
  }

  /**
   * Points the scene at another source of air traffic and asks it again — see AircraftProvider. `again` asks even the same source, whose
   * answer has changed with the key it was just given.
   */
  setAircraftSource(source: DataSource<AircraftProvider>, again = false): void {
    if (!again && source.id === this.aircraftSource.id) return
    this.aircraftSource = source
    this.traffic = undefined
    this.decorMemo = undefined
    this.updateAstronomy(this.lastTimeMs)
  }

  /**
   * What is known of the air traffic around the observer during this recording, for a readout and the
   * credits: `outside` what the source holds, still `loading`, `unavailable`, or `ready` — with how many
   * aircraft the record gave and how many are drawn (a record of an hour near a big airport holds
   * more than is worth drawing).
   */
  get aircraftState(): { status: "none" | "loading" | "ready" | "outside" | "unavailable" | "byHand"; problem?: AircraftProblem; partial?: AircraftTrafficPart; creditsSpent?: number; total: number; shown: number; credit: string; creditUrl: string; trailCredit?: { credit: string; creditUrl: string } } {
    // Where the air the trails were worked out from comes from, once there are trails.
    const trailSource = this.traffic?.contrails?.length ? this.upperAirSource ?? SceneElement.trafficRuntime?.UPPER_AIR_SOURCES[0] : undefined
    return {
      trailCredit: trailSource && { credit: trailSource.credit, creditUrl: trailSource.creditUrl },
      status: this.traffic?.status ?? "none",
      problem: this.traffic?.problem,
      partial: this.traffic?.partial,
      creditsSpent: this.traffic?.creditsSpent,
      total: this.traffic?.set?.total ?? 0,
      shown: this.traffic?.set?.shown ?? 0,
      credit: this.aircraftSource.credit,
      creditUrl: this.aircraftSource.creditUrl
    }
  }

  /**
   * What is known of the fireballs recorded during this recording, for a readout: `outside` the
   * archive's dates, still `loading`, `unavailable`, or `ready` with the records (possibly none).
   */
  /** Whether the scene shows the aurora the archived geomagnetic activity implies (see ensureAurora): what owes the GFZ its credit. */
  get archivedAuroraShown(): boolean {
    return this.archivedAurora?.aurora !== undefined && !this.ufoElement.sighting.skyEvents?.auroras?.length
  }

  get fireballState(): { status: "none" | "loading" | "ready" | "outside" | "unavailable"; records: readonly FireballRecord[] } {
    return { status: this.fireballs?.status ?? "none", records: this.fireballs?.records ?? [] }
  }

  /**
   * Fetches the element sets nearest the observation's start, once per start.
   *
   * The elements are those of the START for the whole recording: a set is good for days either side
   * of its epoch, and no recording here lasts more than hours. Not keyed on the place, which the
   * elements do not depend on; the passes computed from them are (see satellitePassesDuring).
   */
  private ensureSatellites(startDate: Date | undefined): void {
    // A sky entered by hand has no satellite it does not state (see Sighting.skySources).
    if (this.ufoElement.sighting.skySources === false) startDate = undefined
    const key = startDate ? String(startDate.getTime()) : ""
    if (key === this.satellitesFor) return
    this.satellitesFor = key
    this.satellites = undefined
    this.satellitePassesMemo = undefined
    const request = ++this.satelliteRequest
    if (!startDate) {
      this.satelliteStatus = "none"
      return
    }
    this.satelliteStatus = "loading"
    // The answer is kept whatever happens, but announced only to an element still in a document:
    // one removed while the archive was in flight has nobody listening, and a test environment torn
    // down in the meantime has no events left to construct (CI caught exactly that).
    const settle = (status: SatelliteStatus) => {
      if (request !== this.satelliteRequest) return
      this.satelliteStatus = status
      if (this.isConnected) this.dispatchEvent(new CustomEvent(SATELLITES_CHANGE_EVENT))
    }
    const archive = SceneElement.tleArchive
    void (async () => {
      if (!(await archive.covers(startDate))) return settle("outside")
      // The propagator is loaded only now, for a date the archive holds: every recording before 2021,
      // which is nearly all of them, never downloads it.
      const [snapshot, module] = await Promise.all([archive.at(startDate), import("../engine/astronomy/SatellitePasses.js")])
      if (request !== this.satelliteRequest) return
      if (!snapshot) return settle("unavailable")
      this.satellites = { snapshot, passes: new module.SatellitePasses(snapshot.objects) }
      settle("ready")
      if (this.isConnected) this.updateAstronomy(this.lastTimeMs)
    })().catch(() => settle("unavailable"))
  }

  /**
   * What is known of the satellites of this recording, for a readout.
   *
   * `outside` means the archive holds no element sets for that date at all (it starts in February
   * 2021); `unavailable` that it could not be reached. Both are different answers from `ready` with
   * no pass, which says the sets were there and nothing lit crossed this sky.
   */
  get satelliteState(): { status: SatelliteStatus; coverage?: TleCoverage[]; credit?: string; creditUrl?: string } {
    const snapshot = this.satellites?.snapshot
    return { status: this.satelliteStatus, coverage: snapshot?.coverage, credit: snapshot?.credit, creditUrl: snapshot?.creditUrl }
  }

  /**
   * Every pass — above the horizon and in sunlight — during the observation, from its start over
   * `durationMs`, for the place the observer stood at its start. Brightness is stated, visibility is
   * not: that is the reader's comparison against the sky's own limit.
   *
   * Scanned every ten seconds, or coarser beyond a hundred minutes so a long night stays under a
   * second of work; capped at four hours, past which "during the observation" stops meaning a moment.
   */
  /** The re-entries the recording states, and the fireballs a camera network recorded during it: what the candidate search follows (see CandidatesView). */
  burningCandidates(): { reentries: ReentryJson[], fireballs: ReentryJson[] } {
    return { reentries: this.ufoElement.sighting.skyEvents?.reentries ?? [], fireballs: this.fireballs?.reentries ?? [] }
  }

  /**
   * The aircraft the traffic record gave around the observer, with what is known of each (its type, its category), and the start of the
   * recording in ms UTC: what the candidate search follows. Undefined while there is no record.
   */
  trafficCandidates(): { tracks: AircraftTrack[], startMs: number, describe(track: AircraftTrack): AircraftDescription | undefined } | undefined {
    const traffic = this.traffic
    if (traffic?.status !== "ready" || !traffic.tracks || traffic.startMs === undefined) return undefined
    return { tracks: traffic.tracks, startMs: traffic.startMs, describe: track => traffic.descriptions?.get(TrafficIds.keyOf(track)) }
  }

  /**
   * Where each orbiting object stood from the observer at `date`, when the satellite archive is loaded: what the candidate search follows
   * a pass with (see CandidatesView). Undefined when there is no archive or no place.
   */
  satellitePositionsAt(date: Date): SatellitePosition[] | undefined {
    const satellites = this.satellites
    const sighting = this.ufoElement.sighting
    const pose = resolveObserverPoseAt(sighting, 0)
    const place = sighting.event.place?.[0]
    const lat = pose?.lat ?? place?.lat
    const lng = pose?.lng ?? place?.lng
    if (!satellites || lat === undefined || lng === undefined) return undefined
    return satellites.passes.positionsAt(date, { lat, lng, elevationM: this.altitudeOf(pose) })
  }

  satellitePassesDuring(durationMs: number): SatellitePass[] {
    const satellites = this.satellites
    const sighting = this.ufoElement.sighting
    const pose = resolveObserverPoseAt(sighting, 0)
    const place = sighting.event.place?.[0]
    const lat = pose?.lat ?? place?.lat
    const lng = pose?.lng ?? place?.lng
    if (!satellites || lat === undefined || lng === undefined) return []
    const startDate = sightingTimeToDate(sighting.event.time ?? {}, lng, sighting.event.utcOffsetHours)
    if (!startDate) return []
    const spanMs = Math.min(Math.max(durationMs, 0), 4 * 3_600_000)
    const observer = { lat, lng, elevationM: this.altitudeOf(pose) }
    const key = JSON.stringify([this.satellitesFor, startDate.getTime(), lat, lng, observer.elevationM, spanMs])
    if (this.satellitePassesMemo?.key === key) return this.satellitePassesMemo.passes
    const stepS = Math.max(10, Math.ceil(spanMs / 1000 / 600))
    const passes = satellites.passes.passesDuring(startDate, new Date(startDate.getTime() + spanMs), observer, stepS)
    this.satellitePassesMemo = { key, passes }
    return passes
  }

  /**
   * The brightest comet standing in that sky, if any was — in the form the renderer wants it.
   *
   * The brightest rather than a list: two apparitions overlap only in the odd year (1957, 1970),
   * and a scene showing both would be stating that a observer could have confused either, which is a
   * conclusion rather than a fact. The one that was actually conspicuous is the one to draw.
   *
   * Nothing is filtered on here — not the horizon, not the twilight. Whether the comet was
   * observable is the renderer's own visibility rule, applied to every body in this sky alike, and
   * the readout in the editor says so in words.
   */
  private cometAt(date: Date, observer: ObserverGeo): SceneComet | undefined {
    const appearance = Comets.brightestAt(date, observer)
    if (!appearance) return undefined
    return {
      id: appearance.apparition.id,
      position: appearance.position,
      tailEnd: appearance.tailEnd,
      magnitude: appearance.magnitude
    }
  }

  /**
   * Stands every phenomenon in the scene at this instant — see PhenomenonSystem for what a plane
   * there asserts and does not, and PhenomenonDepth for where its distance comes from.
   *
   * This is also where the recording's crossings are read (see SizeEstimate): the camera, the
   * observer's own position and the decor are posed for exactly this instant, which is the only
   * state in which "what stood along that line of sight" means anything — so it runs from
   * applySceneAt, after everything else has been posed, and once per instant of a long pose.
   *
   * The shapes go in as the overlay would have painted them — canvas pixels, the reader's own turn
   * of the view and the observer's gait already applied — so the scene puts each one where the
   * picture had it, and the decor's own depth then hides whatever part of it a car or a shack
   * stood in front of. That is the whole of what changed hands: the picture is the same, and who
   * decides what hides it is not.
   */
  /** See approaches. */
  private approachOf(sighting: Sighting, sourceId: string): ApproachEstimate | undefined {
    if (!this.approaches.has(sourceId)) this.approaches.set(sourceId, ShapeDistance.of(sighting, sourceId))
    return this.approaches.get(sourceId)
  }

  private pushPhenomenaAt(t: number): void {
    const sighting = this.ufoElement.sighting
    if (sighting !== this.sizeEstimatesFor) {
      this.sizeEstimates.clear()
      this.distanceHypotheses.clear()
      this.sizeEstimatesFor = sighting
      this.estimateInputs = undefined
    }
    const change = this.estimateInputs ? this.estimateInputs.change(sighting) : "approach"
    if (change) this.estimateInputs = new EstimateInputs(sighting)
    if (change === "approach") this.approaches.clear()
    if (change || this.estimateDecor !== sighting.decor) {
      this.sizeEstimates.clear()
      this.estimateDecor = sighting.decor
    }
    const timeline = this.comparing && this.replacesAccount && this.comparisonTimeline ? this.comparisonTimeline : sighting.timeline
    const canvas = this.ufoElement.canvasElement
    const shift = this.ufoElement.frameShiftPx
    const projection = this.projectionAt(t)
    const shapes = new Map<string, Shape>()
    const depths = new Map<string, ResolvedDepth>()
    /** Shapes with no stated direction whose pixel is outside the picture: they were not painted
     * before and must not be stood anywhere now. */
    const offScreen = new Set<string>()
    const variant = this.variantOnShow
    const glowScale = this.glowScaleAt(sighting, t)
    for (const sourceId of timeline.sourceIds) {
      const seen = timeline.getSeenShapeAt(variant ? variant.accountT(t) : t, sourceId)
      if (!seen) continue
      const said = glowScale === 1 ? seen : { ...seen, haloScale: seen.haloScale * glowScale, ...(seen.blur ? { blur: seen.blur * glowScale } : {}) }
      // A variant on show draws the account as it reads it: each direction and size moved by the biases it invokes.
      const shape: Shape = variant ? {
        ...said, ...(said.aim ? { aim: variant.aim(said.aim) } : {}), ...(said.angular ? { angular: variant.angular(said.angular) } : {})
      } as Shape : said
      const shifted: Shape = { ...shape, bounds: { ...shape.bounds, x: shape.bounds.x + shift.x, y: shape.bounds.y + shift.y } }
      shapes.set(sourceId, shifted)
      // Where on the picture the shape is: from its own stated direction when it has one, which
      // holds behind the observer's back, where the pixel the overlay kept for it is clamped a
      // hundred thousand wide off the canvas (see SightingShapes.toPosition) and means nothing.
      const point = shape.aim
        ? this.sceneRenderer.screenPointOf(PhenomenonSystem.directionOf(shape.aim, this.directionScratch))
        : {
            ndcX: ((shifted.bounds.x + shifted.bounds.width / 2) / canvas.width) * 2 - 1,
            ndcY: -(((shifted.bounds.y + shifted.bounds.height / 2) / canvas.height) * 2 - 1)
          }
      const onScreen = point !== undefined && Math.abs(point.ndcX) <= 1 && Math.abs(point.ndcY) <= 1
      // The same ray, asked the only question a account can answer about distance: not "how far"
      // but "behind what, and in front of what". Accumulated across every instant the playhead
      // visits — see SizeEstimate, and sizeRangeOf's own comment on why that accumulation is the
      // honest shape for this. Only for a shape that is IN the picture: a thing behind the observer
      // crosses nothing they can see, and a ray cast for it would hit whatever stood nearest.
      const crossing = onScreen ? this.sceneRenderer.decorDistancesAt(point.ndcX, point.ndcY, sourceId) : {}
      offScreen.add(sourceId)
      if (onScreen || shape.aim) offScreen.delete(sourceId)
      const widthDeg = shape.angular?.widthDeg ?? projection.pxToDeg(shape.bounds.width)
      const estimate = this.sizeEstimateOf(sourceId)
      estimate.add(widthDeg, crossing, t)
      // What the observer's own walk establishes, read at this instant's apparent width — see
      // ShapeDistance, which says what it assumes.
      const approach = this.approachOf(sighting, sourceId)
      depths.set(
        sourceId,
        PhenomenonDepth.resolve({
          hypothesisM: this.distanceHypotheses.get(sourceId),
          derivedM: approach && widthDeg > 0 ? ApparentSize.distanceMAt(approach.widthM, widthDeg) : undefined,
          range: estimate.distanceRangeAt(widthDeg),
          crossing
        })
      )
    }
    // A phenomenon drawn in several parts is one thing: Socorro's red insignia is painted ON its
    // craft, and standing the craft at five hundred metres while the insignia stayed five metres
    // out would float it in front of the bodywork. Anything drawn wholly inside another shape
    // stands where that shape stands — a hair nearer, so that it is drawn on it and not in it.
    for (const [sourceId, shape] of shapes) {
      for (const [carrierId, carrier] of shapes) {
        if (carrierId === sourceId) continue
        // A carrier is something SEEN, and bigger: an invisible shape drawn to the same box (Socorro's
        // flame is kept at the craft's own box while it is not burning) is not something the craft
        // is painted on, and two equal boxes would otherwise each stand where the other stands.
        if (carrier.transparency >= 1) continue
        if (carrier.bounds.width * carrier.bounds.height <= shape.bounds.width * shape.bounds.height) continue
        const inside =
          shape.bounds.x >= carrier.bounds.x &&
          shape.bounds.y >= carrier.bounds.y &&
          shape.bounds.x + shape.bounds.width <= carrier.bounds.x + carrier.bounds.width &&
          shape.bounds.y + shape.bounds.height <= carrier.bounds.y + carrier.bounds.height
        if (!inside) continue
        const depth = depths.get(carrierId)
        if (depth) depths.set(sourceId, { distanceM: depth.distanceM * 0.999, basis: depth.basis })
        break
      }
    }
    this.depths = depths
    const order = timeline.sourceIds
    const placed: PlacedPhenomenon[] = []
    for (const [sourceId, shape] of shapes) {
      placed.push({
        sourceId,
        shape,
        distanceM: depths.get(sourceId)!.distanceM,
        renderOrder: order.indexOf(sourceId),
        aim: shape.aim,
        // With an interpretation on show, the account is not what is drawn: it is either absent,
        // or beside it as outlines to compare with — and then all of it, what no body claims to be
        // included (an insignia, a flame), since that too is what the interpretation must answer.
        // But only what was SEEN at this instant: a shape the account makes invisible (Silly-le-Long's
        // rear rectangles, not seen before the bridge) has no outline to answer, and drew one where
        // nothing was.
        hidden: offScreen.has(sourceId) || (this.replacesAccount && (!this.comparing || shape.transparency >= 1)),
        ghost: this.replacesAccount && this.comparing
      })
    }
    // The instrument's own aperture and roll, which the painter needs for a dazzling light's spikes
    // — the same numbers the overlay used, so a starburst turns with the camera here as it did
    // there (see CanvasRenderer.setRoll).
    const pose = resolveObserverPoseAt(sighting, t)
    const rollDeg = (pose?.rollDeg ?? 0) + Gait.bodyAt(sighting, t, this.ufoElement.steadyBody, this.ufoElement.statedLook).rollDeg
    this.sceneRenderer.setPhenomena(placed, {
      projection,
      canvasWidthPx: canvas.width,
      canvasHeightPx: canvas.height,
      // Painted at the picture's own resolution, so a shape is as sharp in the scene as the overlay
      // drew it — and no sharper, since the picture is what the reader is looking at.
      scale: Math.max(1, this.sceneCanvas.height / Math.max(1, canvas.height)),
      starPoints: Instruments.starPointsOf(sighting.instrumentAt(t), pose?.fNumber),
      rollRad: (rollDeg * Math.PI) / 180
    })
  }

  /**
   * Draws `sourceId` at this distance until told otherwise — a reader's hypothesis, never the
   * recording's (see PhenomenonDepth). A hypothesis outranks what the data establishes on purpose:
   * it is tested by watching it fail, a craft set at five hundred metres going behind the patrol
   * car it was drawn in front of. `undefined` withdraws it.
   */
  /**
   * The interpretation to replay the account with — its bodies standing in the scene in place of
   * the account's phenomena, which come back as outlines only when compared with (see
   * `compareAccount`) — or undefined for the raw account. See InterpretationJson. Never part of the recording this element shows: the player
   * chooses it, from the recording's own or from the case's.
   */
  get interpretation(): InterpretationJson | undefined {
    return this.interpretationShown
  }

  set interpretation(interpretation: InterpretationJson | undefined) {
    this.showInterpretation(interpretation)
    // What is played is then the interpretation, and is called so.
    this.ufoElement.playerTitle = interpretation?.title
    // A reading whose bodies are heard brings its own sound, which the player's button answers for (see ambientSound).
    this.ufoElement.refreshSoundControls()
    this.syncAccountHidden()
    this.updateAstronomy(this.lastTimeMs)
    // The bodies have just stood where this interpretation puts them; what the player laid over the picture from them was measured before (see handleTimeUpdate).
    this.ufoElement.repaintChrome()
    this.ufoElement.repaintObserverMap()
  }

  /**
   * A variant of the account to show (see CandidatesView, VariantTransform): the phenomenon drawn where and as the observer would have seen
   * it had they erred the way the variant says, in the sky of the instant it moves the account to. Undefined, and the account is drawn as
   * given (or as a kept variant on show as the interpretation reads it).
   */
  set variant(parameters: VariantParameters | undefined) {
    this.variantShown = parameters ? new VariantTransform(parameters) : undefined
    this.updateAstronomy(this.lastTimeMs)
    this.ufoElement.repaintChrome()
    this.ufoElement.repaintObserverMap()
  }

  /** The variant the account is drawn as: the one on show, else the one the interpretation on show keeps (see VariantJson). */
  private get variantOnShow(): VariantTransform | undefined {
    if (this.variantShown) return this.variantShown
    const kept = this.interpretationShown?.variant?.parameters
    return kept ? new VariantTransform(kept) : undefined
  }

  /**
   * Whether the interpretation on show stands in place of the account: one with bodies does; a variant of a body of the sky has none, the sky
   * has it, and the account is then drawn as the variant reads it.
   */
  /** Read-only outlines from a separate account, never serialized into the reading. */
  comparisonTimeline?: Sighting["timeline"]

  private get replacesAccount(): boolean {
    const shown = this.interpretationShown
    return shown !== undefined && !(shown.variant && shown.bodies.length === 0)
  }

  /** Draws the events of the sky again (see SkyEventsJson): an editor has just written one, which the instant on show must show. */
  redrawSky(): void {
    this.updateAstronomy(this.lastTimeMs)
  }

  /**
   * Whether the account stands beside the interpretation on show, as the outlines of what the
   * observer saw, and is measured against it (see `confrontation`). Off, the interpretation is shown
   * alone, as the world it claims — which is how it has to be looked at before it can be judged.
   * Meaningless for the raw account, which is always what is drawn then.
   */
  /**
   * Whether a recording whose observer said what it was (its own `interpretation`) is drawn that way,
   * in the round, rather than as the angles they saw — true unless a composing element says
   * otherwise. The editor does: what it edits is the angles, and drawing bodies over them would hide
   * the very thing being drawn. Read when a recording is set.
   */
  /** The account's shapes are not drawn when an interpretation stands alone, and they then name nothing under the pointer either. */
  private syncAccountHidden(): void {
    this.ufoElement.accountHidden = this.replacesAccount && !this.comparing
  }

  get objectiveView(): boolean {
    return this.sceneRenderer.objectiveView
  }

  set editing(active: boolean) {
    this.editingScene = active
    this.syncVision()
  }

  /** Only a still being edited or inspected bypasses the witness's vision. A film follows playback. */
  private syncVision(inspecting = this.ufoElement.inspecting): void {
    this.sceneRenderer.objectiveView = (this.editingScene || inspecting) && !this.filming && this.ufoElement.playbackState !== "playing"
  }

  get accountInTheRound(): boolean {
    return this.inTheRound
  }

  set accountInTheRound(inTheRound: boolean) {
    this.inTheRound = inTheRound
  }

  get compareAccount(): boolean {
    return this.comparing
  }

  set compareAccount(comparing: boolean) {
    // Said again with every tab the editor opens (see SightingEditorElement.syncBodiesShown): restated, it redrew the whole scene for
    // nothing, its reflections included, and a heavy scene took a second to let the tab open.
    if (comparing === this.comparing) return
    this.comparing = comparing
    this.syncAccountHidden()
    this.updateAstronomy(this.lastTimeMs)
    this.ufoElement.repaintChrome()
    this.ufoElement.repaintObserverMap()
  }

  /** What the bodies of the interpretation on show look like from the observer's eye, against what
   * the observer said, at the instant on show — see BodyConfrontation. Empty for the raw account,
   * and while the account is not being compared with. */
  get confrontation(): ConfrontationReading[] {
    return this.confrontationReadings
  }

  /**
   * How far along a line of sight from the observer's eye at `t` the ground is, on the relief the
   * scene holds — undefined when the line clears it. What stands a body on the ground rather than
   * under it (see SightingEditorElement.newBodyStart).
   */
  groundAlong(azimuthDeg: number, altitudeDeg: number, t: number): number | undefined {
    const ground = this.sceneRenderer.bodyGround
    const eye = BodyPlacement.eyeOf(this.ufoElement.sighting, t, ground)
    return eye ? BodyPlacement.lineOfSightMeetsGround(eye, azimuthDeg, altitudeDeg, ground) : undefined
  }

  /**
   * A body as it stands at `t`, in both of the forms a keyframe can state it (see BodyKeyframe):
   * from the observer's eye (direction and distance to its middle) and in the world (east and north
   * of where the observer started, and how high its base is over the ground there) — with its size
   * and attitude. What the editor's fields show at the playhead. Undefined when it is not placed.
   */
  bodyMaskedBy(bodyId: string, decorId: string): number | undefined {
    return this.sceneRenderer.bodyMaskedByDecor(bodyId, decorId)
  }

  /** (see bodyMaskedBy) */
  bodyReading(body: BodyJson, t: number): BodyReading | undefined {
    const ground = this.sceneRenderer.bodyGround
    const sighting = this.ufoElement.sighting
    const eyeAt = (at: number) => BodyPlacement.eyeOf(sighting, at, ground)
    const state = new BodyPlacement(body, ground, eyeAt).at(t)
    const eye = eyeAt(t)
    if (!state || !eye) return undefined
    const eastM = state.eastM - eye.eastM, northM = state.northM - eye.northM, upM = state.upM - eye.upM
    const horizontalM = Math.hypot(eastM, northM)
    return {
      azimuthDeg: ((Math.atan2(eastM, northM) * 180) / Math.PI + 360) % 360,
      altitudeDeg: (Math.atan2(upM, horizontalM) * 180) / Math.PI,
      distanceM: Math.hypot(horizontalM, upM),
      eastM: state.eastM,
      northM: state.northM,
      aboveGroundM: state.upM - state.sizeM.heightM / 2 - ground.heightAt(state.eastM, state.northM),
      sizeM: state.sizeM,
      attitude: state.attitude,
      appearance: state.appearance
    }
  }

  /**
   * How a body looks from the observer's eye at `t` — its direction and its angles — or undefined when it is not there then (or the eye
   * is inside it): what the candidate search follows an interpretation with (see CandidatesView), as BodyConfrontation measures it.
   */
  bodyProjectionAt(body: BodyJson, t: number): { aim: { azimuthDeg: number, altitudeDeg: number }, angular: { widthDeg: number, heightDeg: number } } | undefined {
    const ground = this.sceneRenderer.bodyGround
    const sighting = this.ufoElement.sighting
    const eyeAt = (at: number) => BodyPlacement.eyeOf(sighting, at, ground)
    const state = new BodyPlacement(body, ground, eyeAt).at(t)
    const eye = eyeAt(t)
    return state && eye ? BodyConfrontation.projectionOf(state, eye) : undefined
  }

  /**
   * What is seen in the witness's sky at `t` when it is not their account as recorded, for the map to say which way it is: the bodies of the
   * reading drawn in its place that stand for something of it (all of them, where none says so), or the account as a variant reads it.
   */
  private seenInSkyAt(t: number): Map<string, SeenInSky> | undefined {
    const seen = new Map<string, SeenInSky>()
    if (this.replacesAccount) {
      const bodies = this.interpretationShown!.bodies
      const explaining = bodies.filter(body => body.explains?.length)
      const ground = this.sceneRenderer.bodyGround
      const eyeAt = (at: number) => BodyPlacement.eyeOf(this.ufoElement.sighting, at, ground)
      const eye = eyeAt(t)
      for (const body of explaining.length > 0 ? explaining : bodies) {
        const state = eye && new BodyPlacement(body, ground, eyeAt).at(t)
        const projection = state && BodyConfrontation.projectionOf(state, eye)
        if (projection) seen.set(body.id, { ...projection, transparency: state.appearance.transparency, title: body.title, place: this.placeKnown(body, t) ? { eastM: state.eastM, northM: state.northM } : undefined })
      }
      return seen
    }
    const variant = this.variantOnShow
    if (!variant) return undefined
    const { timeline } = this.ufoElement.sighting
    for (const sourceId of timeline.sourceIds) {
      const shape = timeline.getSeenShapeAt(variant.accountT(t), sourceId)
      if (shape) seen.set(sourceId, { aim: shape.aim && variant.aim(shape.aim), angular: shape.angular && variant.angular(shape.angular), transparency: shape.transparency, title: shape.title })
    }
    return seen
  }

  /** Whether where a body of the reading on show is at `t` is known, and not supposed: by the recording's own provenance for its own reading, which an editor changes in place. */
  private placeKnown(body: BodyJson, t: number): boolean {
    const { interpretation, hasWitnessReading, provenance } = this.ufoElement.sighting
    const index = interpretation?.bodies.indexOf(body) ?? -1
    return index < 0 ? BodyPlaces.known(body, t)
      : BodyPlaces.knownIn(provenance, `${hasWitnessReading ? "witnessReading" : "interpretation"}.bodies.${index}`, body.track, t)
  }

  /**
   * The direction from the observer's eye to the middle of a body at `t`, or at its first keyframe
   * when it is not there at `t` — where to turn to look at it. Undefined for a body with no
   * keyframe, or one the eye stands inside.
   */
  /** Where a decor object stands in the observer's sky as the scene draws it now (see SceneRenderer.directionToDecor). */
  directionToDecor(id: string): { azimuthDeg: number, altitudeDeg: number } | undefined {
    return this.sceneRenderer.directionToDecor(id)
  }

  directionToBody(body: BodyJson, t: number): { azimuthDeg: number, altitudeDeg: number } | undefined {
    const ground = this.sceneRenderer.bodyGround
    const sighting = this.ufoElement.sighting
    const eyeAt = (at: number) => BodyPlacement.eyeOf(sighting, at, ground)
    const placement = new BodyPlacement(body, ground, eyeAt)
    const at = placement.at(t) ? t : body.track[0]?.t
    const state = at === undefined ? undefined : placement.at(at)
    const eye = at === undefined ? undefined : eyeAt(at)
    if (!state || !eye) return undefined
    const eastM = state.eastM - eye.eastM, northM = state.northM - eye.northM, upM = state.upM - eye.upM
    const horizontalM = Math.hypot(eastM, northM)
    if (horizontalM === 0 && upM === 0) return undefined
    return {
      azimuthDeg: ((Math.atan2(eastM, northM) * 180) / Math.PI + 360) % 360,
      altitudeDeg: (Math.atan2(upM, horizontalM) * 180) / Math.PI
    }
  }

  /**
   * Where the body of the reading on show that stands for a phenomenon of the account is in the witness's sky at `t` (see GazeFollow): the
   * first one there then that explains it, or that is it. Asked for at every pose resolved, so the last answer is kept for its instant.
   */
  private readonly gazeTargetAt = (phenomenon: string, t: number): { azimuthDeg: number, altitudeDeg: number } | undefined => {
    const last = this.lastGazeTarget
    if (last && last.phenomenon === phenomenon && last.t === t && last.interpretation === this.interpretationShown) return last.aim
    let aim: { azimuthDeg: number, altitudeDeg: number } | undefined
    for (const body of this.interpretationShown?.bodies ?? []) {
      if (body.id !== phenomenon && !body.explains?.includes(phenomenon)) continue
      aim = this.bodyProjectionAt(body, t)?.aim
      if (aim) break
    }
    this.lastGazeTarget = { phenomenon, t, interpretation: this.interpretationShown, aim }
    return aim
  }

  private lastGazeTarget?: { phenomenon: string, t: number, interpretation: unknown, aim?: { azimuthDeg: number, altitudeDeg: number } }

  /**
   * Stands the interpretation's bodies where it puts them at `t`, on the relief the renderer holds,
   * and reads them against the account. Placed afresh every instant rather than once: the relief
   * arrives after the recording does, and a body on the ground must stand on the ground that is
   * there now, not the flat plane that was there before.
   */
  private placeBodiesAt(t: number, announce: boolean): void {
    const interpretation = this.interpretationShown
    const sighting = this.ufoElement.sighting
    // A witness looks where the reading on show puts what they followed (see followedAt): over their account as over a reading's own file.
    // An account showing its own interpretation, or none, is the witness's own look: the eyes then follow the phenomenon where the account
    // has it (see followed).
    sighting.gazeTarget = !interpretation || (sighting.account && interpretation === sighting.interpretation) ? undefined : this.gazeTargetAt
    let states: BodyState[] = []
    let readings: ConfrontationReading[] = []
    const ground = this.sceneRenderer.bodyGround
    const eyeAt = (at: number) => BodyPlacement.eyeOf(sighting, at, ground)
    if (interpretation) {
      states = interpretation.bodies
        .map(body => new BodyPlacement(body, ground, eyeAt).at(t))
        .filter((state): state is BodyState => state !== undefined)
    }
    // Stood first, so that the outline read below is the one of this instant.
    // What carries dust and smoke: the recording's wind at this instant, which blows TOWARDS its
    // direction (see Weather.windDirectionDeg), in the scene's axes (x east, z south).
    const weather = resolveWeatherAt(sighting, t)
    const towards = (weather.windDirectionDeg * Math.PI) / 180
    const wind = { x: weather.windSpeed * Math.sin(towards), z: -weather.windSpeed * Math.cos(towards) }
    this.sceneRenderer.setBodies(states, t / 1000, interpretation?.bodies.map(body => body.id) ?? [], interpretation?.smoke ?? [], wind)
    const eye = interpretation && this.comparing ? eyeAt(t) : undefined
    if (eye) {
      readings = new BodyConfrontation(sighting.timeline, this.confrontationTolerance, BodyConfrontation.statedBases(sighting.timeline, sighting.provenance, at => sighting.resolutionDegAt(at)), BodyGlare.seeingOf(sighting),
        this.decorMasksOf(sighting.decor)).at(t, states, eye,
        state => state.outlineNode ? this.sceneRenderer.bodyOutline?.(state.id, state.outlineNode) : undefined)
    }
    this.confrontationReadings = readings
    if (!announce) return
    const signature = JSON.stringify(readings)
    if (signature === this.confrontationSignature) return
    this.confrontationSignature = signature
    this.dispatchEvent(new CustomEvent(CONFRONTATION_EVENT, { detail: readings }))
  }

  /**
   * A picture of the scene at `t`, `width` pixels across, as a JPEG data URL: for a report (see CaseReportExport), from a scene of its own
   * kept out of the page and drawn all the same (`always-live`), as the seek bar's preview is (see SeekPreview). Undefined when no frame
   * comes within a while, which a report says rather than waiting for ever.
   *
   * Asked twice: the first frame is the viewfinder, and the pose develops a moment after (see SceneRenderer.startExposure).
   */
  async pictureAt(t: number, width = 640): Promise<string | undefined> {
    const target = document.createElement("canvas")
    target.width = width
    target.height = Math.round(width * (this.sceneCanvas.height || 9) / (this.sceneCanvas.width || 16))
    let drawn = false
    for (const settle of [1200, 0]) {
      this.showAt(t)
      drawn = false
      for (let frames = 0; frames < 900 && !drawn; frames++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
        drawn = this.snapshotTo(target)
      }
      if (!drawn) return undefined
      if (settle) await new Promise(resolve => setTimeout(resolve, settle))
    }
    return target.toDataURL("image/jpeg", 0.85)
  }

  setDistanceHypothesis(sourceId: string, distanceM: number | undefined): void {
    if (distanceM === undefined || !(distanceM > 0)) this.distanceHypotheses.delete(sourceId)
    else this.distanceHypotheses.set(sourceId, distanceM)
    this.updateAstronomy(this.lastTimeMs)
  }

  /** How far `sourceId` is drawn right now, and on what basis — see PhenomenonDepth. Undefined
   * for a shape not on screen at this instant. */
  depthOf(sourceId: string): ResolvedDepth | undefined {
    return this.depths.get(sourceId)
  }

  /**
   * How wide this shape's object really was, in meters, as far as anything in the scene has been
   * able to establish — empty ranges included, which is the usual answer and the correct one.
   *
   * Accumulated from the instants the playhead has actually visited rather than scanned ahead: a
   * crossing only means anything with the camera, the observer's own position and the decor all
   * posed for that exact instant, which is the state render() puts them in and nothing else does.
   * Playing a recording through therefore establishes everything it can establish; scrubbing
   * establishes what was scrubbed past. Bounds only ever tighten, so nothing is lost by arriving
   * at them gradually.
   */
  sizeRangeOf(sourceId: string): MeterRange {
    return this.sizeEstimateOf(sourceId).sizeRange
  }

  /** How far that object must have been at time `t`, read back from its established size through
   * the angle it subtends then — see SizeEstimate.distanceRangeAt. Empty whenever the size is. */
  distanceRangeAt(sourceId: string, t: number): MeterRange {
    const shape = this.ufoElement.sighting.timeline.getInterpolatedShapeAt(t, sourceId)
    if (!shape) return {}
    const widthDeg = shape.angular?.widthDeg ?? this.projectionAt(t).pxToDeg(shape.bounds.width)
    return this.sizeEstimateOf(sourceId).distanceRangeAt(widthDeg)
  }

  /** Whether what the recording states about this object cannot all be true at once — see
   * SizeEstimate.contradictory. */
  /** What set each bound of that object's size: the decor it passed behind or in front of, when, and how far that stood (see SizeEstimate). */
  sizeBasisOf(sourceId: string): { lower?: SizeBasis, upper?: SizeBasis } {
    const estimate = this.sizeEstimateOf(sourceId)
    return { lower: estimate.lowerBasis, upper: estimate.upperBasis }
  }

  sizeContradictory(sourceId: string): boolean {
    return this.sizeEstimateOf(sourceId).contradictory
  }

  /**
   * Works out which shower was falling, and drops it into the sky.
   *
   * Scheduled ONCE per recording rather than per tick, for the reason MeteorFall exists: the fall
   * has to be the same sky every time the recording is played, so that pausing freezes it and a
   * long exposure can integrate it without meteors appearing out of the sampling itself.
   *
   * Everything about it is a fact of the date and the place — no lookup, no network, and no
   * coverage floor, which is what makes a shower the one candidate explanation available for every
   * case this project reconstructs. When no shower is running, or its radiant has not risen, the
   * sky simply stays empty.
   */
  private updateMeteorShower(sighting: Sighting, t: number): void {
    this.ensureMeteorSchedule(sighting)
    this.sceneRenderer.updateMeteors(t)
  }

  /**
   * The storm's flashes at this instant, and the thunder of any flash playback has just reached.
   *
   * Only an ordinary frame hears thunder, and only while playing: a seek or one instant of a long
   * pose does not set off a clap.
   */
  private updateLightning(sighting: Sighting, t: number, withinPose: boolean): void {
    this.ensureLightningSchedule(sighting)
    this.sceneRenderer.updateLightning(t)
    if (withinPose) return
    const previous = this.lastLightningT
    this.lastLightningT = t
    if (previous === undefined || t < previous || this.ufoElement.playbackState !== "playing") return
    const struck = this.lightningFlashes.filter(flash => flash.t > previous && flash.t <= t).pop()
    if (struck && resolveWeatherAt(sighting, struck.t).storm) this.handleLightningFlash(struck)
  }

  /** Works the flashes out again when the recording's start or length has changed — the same
   * inputs, and the same reasoning, as the meteors (see ensureMeteorSchedule). */
  private ensureLightningSchedule(sighting: Sighting): void {
    const intensity = resolveWeatherAt(sighting, 0).precipitationIntensity
    const inputs = `${this.meteorInputsOf(sighting)}|${intensity}`
    if (inputs === this.lightningScheduleFor) return
    this.lightningScheduleFor = inputs
    const time = sighting.event.time
    const place = sighting.event.place?.[0]
    const date = time?.year !== undefined ? sightingTimeToDate(time, place?.lng ?? 0, sighting.event.utcOffsetHours) : undefined
    const durationMs = (sighting.event.durationSeconds ?? 0) * 1000 || sighting.timeline.duration || 20_000
    // Offset from the meteors' seed, so a stormy night's flashes are not tied to its meteors.
    const seed = Math.round((date?.getTime() ?? 0) / 1000) + Math.round((place?.lat ?? 0) * 1000) + 7
    this.lightningFlashes = LightningSchedule.schedule({ durationMs, seed, intensity })
    this.sceneRenderer.setLightning(this.lightningFlashes)
  }

  /**
   * Rebuilds the fall whenever anything it was computed FROM has moved.
   *
   * This used to compare the Sighting by identity, which quietly meant "never": the editor edits
   * one instance in place, so typing a date, locating a place or setting a duration left the very
   * first schedule standing — and the first one is computed before any of those exist, so it is
   * empty. The readout, which recomputes from the shower tables directly, would then announce a
   * hundred and forty-six meteors an hour over a sky that had none, and the button offering to show
   * one stayed hidden because there was genuinely nothing to show. Every "je ne vois rien" came
   * through here.
   *
   * Called from the render path AND from nextMeteor, so the answer is current whichever asks first:
   * the toolbar refreshing its sky line does not depend on having been run after the scene.
   */
  private ensureMeteorSchedule(sighting: Sighting): void {
    const inputs = this.meteorInputsOf(sighting)
    if (inputs === this.meteorScheduleFor) return
    this.meteorScheduleFor = inputs
    this.scheduleMeteors(sighting)
  }

  /** Everything scheduleMeteors actually reads, as one comparable value. Anything added to the
   * scheduling below has to be added here too, or editing it will silently leave the old sky up. */
  private meteorInputsOf(sighting: Sighting): string {
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    return JSON.stringify([
      place?.lat,
      place?.lng,
      time?.year,
      time?.month,
      time?.day,
      time?.hour,
      time?.minute,
      time?.second,
      sighting.event.utcOffsetHours,
      sighting.event.durationSeconds,
      sighting.timeline.duration,
      sighting.skySources
    ])
  }

  /**
   * Works out what falls during this recording — the shower, if one is running, and the sporadic
   * background, which is always.
   *
   * Both go into ONE list, because a observer does not see two skies. The shower's meteors radiate
   * from its radiant; each sporadic carries its own (see MeteorFall.scheduleSporadic), and the
   * renderer reads whichever applies.
   *
   * The sporadics are what makes a night with no shower stop rendering as an empty sky. Most
   * showers, most nights, are weaker than the background they fall against.
   */
  private scheduleMeteors(sighting: Sighting): void {
    const place = sighting.event.place?.[0]
    const time = sighting.event.time
    const date = place?.lat !== undefined && place.lng !== undefined && time?.year !== undefined
      ? sightingTimeToDate(time, place.lng, sighting.event.utcOffsetHours)
      : undefined
    // A sky entered by hand has no meteor it does not state (see Sighting.skySources): those it saw are its re-entries.
    if (!date || place?.lat === undefined || place.lng === undefined || sighting.skySources === false) {
      this.sceneRenderer.setMeteorShower([], 0, 0)
      return
    }
    const observer = { lat: place.lat, lng: place.lng, elevationM: 0 }
    const durationMs = (sighting.event.durationSeconds ?? 0) * 1000 || sighting.timeline.duration || 20_000
    // Seeded from the observation itself, so the same recording always drops the same meteors and
    // two different ones never share a sky by accident.
    const seed = Math.round(date.getTime() / 1000) + Math.round(place.lat * 1000)
    const sporadics = Sporadics.schedule({
      ratePerHour: Sporadics.observedRatePerHour(Sporadics.apexPosition(date, observer).altitudeDeg),
      durationMs,
      velocityKmS: Sporadics.TYPICAL_VELOCITY_KM_S,
      seed
    })
    const best = MeteorShowers.activeAt(date)
      .map(entry => {
        const position = MeteorShowers.radiantPosition(entry.shower, date, observer)
        return { entry, position, rate: MeteorShowers.observedRatePerHour(entry.zhr, position.altitudeDeg, entry.shower.populationIndex) }
      })
      .sort((a, b) => b.rate - a.rate)[0]
    if (!best || best.rate <= 0) {
      this.sceneRenderer.setMeteorShower(sporadics, 0, 0)
      return
    }
    const shower = MeteorFall.schedule({
      ratePerHour: best.rate,
      durationMs,
      velocityKmS: best.entry.shower.velocityKmS,
      // Offset from the sporadics' seed so the two populations are independent draws rather than
      // the same meteors twice over.
      seed: seed + 1
    })
    this.sceneRenderer.setMeteorShower([...shower, ...sporadics], best.position.altitudeDeg, best.position.azimuthDeg)
  }

  /** Whether the ground, plain or relief, stands in front of that direction from the eye — what a
   * control turning the observer to something has to ask first. See SceneRenderer.groundHidesDirection. */
  groundHides(altitudeDeg: number, azimuthDeg: number): boolean {
    return this.sceneRenderer.groundHidesDirection(altitudeDeg, azimuthDeg)
  }

  /** Changes when the ground groundHides reads does. */
  get groundKey(): string {
    return this.sceneRenderer.groundKey
  }

  /**
   * The rank-th brightest meteor the playhead can be moved to, and where in the sky to look for
   * it — what a control offering to show one needs, and the whole difference between stating that
   * a shower was running and letting anybody actually see it.
   *
   * Ranked rather than chronological, and reachable-only; both reasons are in the body. Pure: the
   * same rank always gives the same answer, so a toolbar can ask for rank 0 just to find out
   * whether to offer the control at all.
   *
   * Wraps, so a reader who reaches the faintest goes round again rather than being told there is
   * nothing.
   */
  meteorByRank(rank: number, magnitudeLimit = Number.POSITIVE_INFINITY): { t: number; altitudeDeg: number; azimuthDeg: number } | undefined {
    // Asked by the toolbar, which may well run before the scene next paints: schedule on demand
    // rather than answer "no meteors" from a sky that simply has not been worked out yet.
    this.ensureMeteorSchedule(this.ufoElement.sighting)
    // Only what the playhead can actually be moved to. The fall covers the DECLARED observation,
    // which is routinely far longer than what was recorded of it — a five-minute sighting with
    // forty seconds of drawn track puts most of its meteors beyond the end of the timeline, and
    // seeking to one of those clamps to the last frame, where nothing is burning. The sky itself
    // is left alone: those meteors really did fall, after the recording stops.
    const reachable = [...this.sceneRenderer.meteorSchedule]
      .filter(meteor => meteor.t + meteor.durationMs <= this.ufoElement.seekableDuration)
      // Bright enough for that sky: a streak fainter than its limit is one nobody saw.
      .filter(meteor => MeteorFall.magnitudeOf(meteor) <= magnitudeLimit)
      // And only what is above the ground: a sporadic whose radiant is below the horizon can throw
      // its streak over it or keep it under, and one behind a hill is a slope to look at.
      .filter(meteor => {
        const where = this.sceneRenderer.meteorMidpoint(meteor)
        return where !== undefined && !this.sceneRenderer.groundHidesDirection(where.altitudeDeg, where.azimuthDeg)
      })
      // Brightest first. Chronological order sounds like the natural one and is the wrong one
      // here: brightness is a cubed draw, so most of a shower is close to the threshold of being
      // seen at all, and walking the night in order opens on whatever happened to fall first —
      // which, measured, was one at brightness 0.007, three times dimmer than the stars around it.
      // The sky is untouched; only the order the examples are offered in. A control that says
      // "show me one" owes the reader one they can see.
      .sort((a, b) => b.brightness - a.brightness)
    if (reachable.length === 0) return undefined
    const meteor = reachable[rank % reachable.length]
    const where = this.sceneRenderer.meteorMidpoint(meteor)
    if (!where) return undefined
    // Mid-flight, where the streak is longest and brightest rather than just appearing.
    return { t: Math.round(meteor.t + meteor.durationMs * 0.45), ...where }
  }

  /**
   * The lens this recording was made through, as the depth-of-field pass needs it — or undefined
   * where the question does not arise.
   *
   * It arises only for a device that has BOTH a frame and an aperture: without a frame there is no
   * focal length to work from (a camera nobody identified), and without an aperture there is no
   * depth of field at all in this model (an eye). Anything else would be guessing at a blur.
   *
   * A phone HAS one — fixed, round and f/1.8 — so it comes through here too. What it does not have
   * is a noticeable blur: a 5.7 mm lens puts everything past about two metres inside its own depth
   * of field, and the pass costs nothing to look at (see DepthOfFieldPass, whose shader drops any
   * pixel whose circle of confusion is under three quarters of a pixel).
   */
  private lensOpticsAt(t: number):
    | { focalLengthMm: number; fNumber: number; focusDistance: number; frameHeightMm: number }
    | undefined {
    const sighting = this.ufoElement.sighting
    const instrument = sighting.instrumentAt(t)
    const frame = instrument.frame
    const pose = resolveObserverPoseAt(sighting, t)
    const fNumber = pose?.fNumber ?? instrument.fNumber
    if (!frame || fNumber === undefined) return undefined
    const focalLengthMm = Instruments.focalLengthMmFor(instrument, SightingShapes.fovOf(sighting, t))
    if (focalLengthMm === undefined) return undefined
    return {
      focalLengthMm,
      fNumber,
      // Zero says "at infinity", which is what an unstated focus means — see ObserverPose.
      focusDistance: pose?.focusDistanceM ?? 0,
      frameHeightMm: frame.heightMm
    }
  }

  /** How this recording's own instrument turns an angle into a pixel at time `t` — rebuilt per call
   * rather than cached, since both the instrument and the pose's field of view can change under it
   * and a stale projection is a silently wrong size. */
  private projectionAt(t: number): ImageProjection {
    const sighting = this.ufoElement.sighting
    return ImageProjection.of(sighting.instrumentAt(t), ApparentSize.CANVAS_HEIGHT_PX, SightingShapes.fovOf(sighting, t))
  }

  private sizeEstimateOf(sourceId: string): SizeEstimate {
    let estimate = this.sizeEstimates.get(sourceId)
    if (!estimate) {
      estimate = new SizeEstimate()
      this.sizeEstimates.set(sourceId, estimate)
    }
    return estimate
  }

}

export const SCENE_ELEMENT_NAME = "rr0-scene"

export function registerScene(): void {
  registerUfo()
  if (!customElements.get(SCENE_ELEMENT_NAME)) {
    customElements.define(SCENE_ELEMENT_NAME, SceneElement)
  }
}
