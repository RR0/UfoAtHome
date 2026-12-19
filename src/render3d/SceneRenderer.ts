import type { CropStage } from "../engine/model/Crops.js"
import { RailwayCuttings } from "./RailwayCuttings.js"
import { PlaybackQueue } from "./PlaybackQueue.js"
import { OcclusionCandidates } from "./OcclusionCandidates.js"
import { TreeInstances } from "./TreeInstances.js"
import { LayeredCloudSystem } from "./LayeredCloudSystem.js"
import { FilmExposure } from "../engine/instrument/FilmExposure.js"
import { Thermal, type ThermalDisplay, type ThermalMedium } from "../engine/instrument/Thermal.js"
import type { CloudRendering } from "./LayeredCloudSystem.js"
// Named imports (not `import * as THREE`) so Rollup can tree-shake the unused 95% of
// three.js — a namespace import defeats tree-shaking since property access on it isn't
// statically analyzable, which was the difference between an ~850KB and an ~180KB bundle here.
import {
  AdditiveBlending,
  BoxGeometry,
  DoubleSide,
  CustomBlending,
  ZeroFactor,
  BackSide,
  Box3,
  Frustum,
  Sphere,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Fog,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  Matrix3,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  Plane,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Points,
  Euler,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer, WebGLRenderTarget, Matrix4, Ray } from "three"
import type { Material, Texture } from "three"
import type { ControlPasses, ControlPassFrame } from "./ControlPasses.js"
import { ExposureAccumulation } from "./ExposureAccumulation.js"
import {
  atmosphericTint,
  cartesianToHorizontal,
  horizontalToCartesian,
  magnitudeToBrightness,
  skyColorForPosition,
  skyColorsForAltitude,
  starBrightnessTierIndex,
  starColorScale,
  visibleMagnitudeLimit,
  STAR_BRIGHTNESS_TIERS
} from "./skyColors.js"
import type { RgbColor } from "./skyColors.js"
import { HorizontalFrame } from "../engine/astronomy/CelestialPositions.js"
import { Compass } from "../engine/astronomy/Compass.js"
import type { CelestialBody, HorizontalPosition, MoonPhase, ObserverGeo } from "../engine/astronomy/CelestialPositions.js"
import type { ObserverPose } from "../engine/model/ObserverTrack.js"
import type { GaitOffset } from "../engine/place/Gait.js"
import type { StarCatalog } from "./StarCatalog.js"
import { PointSources } from "./PointSources.js"
import { Veil } from "./Veil.js"
import { ProbeIrradiance } from "./ProbeIrradiance.js"
import { FrameMeter } from "./FrameMeter.js"
import { CutoutCoverage } from "./CutoutCoverage.js"
import { FiniteLight } from "./FiniteLight.js"
import { RetinalBleaching, type BleachingSource } from "./RetinalBleaching.js"
import { EmitterLights, type FarEmitter, type NearEmitter } from "./EmitterLights.js"
import type { FacadeWindowSource } from "./FacadeGeometry.js"
import { PhoneDevelopment } from "../engine/instrument/PhoneDevelopment.js"
import { BRIGHT_STARS } from "../engine/astronomy/brightStarCatalog.js"
import type { BrightStar } from "../engine/astronomy/brightStarCatalog.js"
import { defaultTerrainProviders } from "./terrain/defaultTerrainProviders.js"
import type { TerrainProviders } from "./terrain/defaultTerrainProviders.js"
import type { TerrainPatchIndex } from "./terrain/snapshot/SnapshotPatches.js"
import { TerrainReach } from "./terrain/TerrainReach.js"
import { TerrainAhead } from "./terrain/TerrainAhead.js"
import { NearRelief } from "./terrain/NearRelief.js"
import { RollingTerrain } from "./terrain/RollingTerrain.js"
import { updateCanopy } from "./terrain/AutomaticCanopy.js"
import { boundsAroundObserver, buildTerrainMesh } from "./terrain/TerrainMeshBuilder.js"
import { RoadSystem } from "./RoadSystem.js"
import { StreetFacades } from "./StreetFacades.js"
import { DecorFadeIn } from "./DecorFadeIn.js"
import type { Footprint } from "./StreetFacades.js"
import type { RoadsAsked, RoadWay } from "./terrain/RoadProvider.js"
import type { GeoBounds } from "./terrain/GeoBounds.js"
import type { WaterSurface } from "./terrain/WaterProvider.js"
import type { RailwayLine } from "./terrain/RailwayProvider.js"
import type { RailwaySystem } from "./RailwaySystem.js"
import type { WaterSystem } from "./WaterSystem.js"
import type { CropSystem } from "./CropSystem.js"
import type { CropField } from "./terrain/CropProvider.js"
import type { StatedRoad } from "../engine/model/Road.js"
import type { InvestigatorTrace } from "../engine/model/Trace.js"
import type { TraceSystem } from "./TraceSystem.js"
import type { ContrailSystem } from "./ContrailSystem.js"
import { SKY_EVENT_SOURCES } from "../modules/sky-events/skyEventSources.js"
import { SkyEventKinds } from "../modules/sky-events/SkyEventKind.js"
import type { SkyEventCloudLight, SkyEventClouds, SkyEventFrame, SkyEventHit, SkyEventJson, SkyEventKind, SkyEventPickContext, SkyEventSimulation } from "../modules/sky-events/SkyEventKind.js"
import { CloudDimming } from "./CloudDimming.js"
import type { SkyEventsJson } from "../engine/model/SkyEvents.js"
import type { ContrailTrail } from "../engine/traffic/AircraftContrails.js"
import { geoToLocalMeters, localMetersToGeo } from "./terrain/GeoProjection.js"
import { RoadsSeen } from "./terrain/RoadsSeen.js"
import type { SeenWall } from "./terrain/RoadsSeen.js"
import { DEFAULT_CLOUD_BASE_M, DEFAULT_ICE_CRYSTAL_ALIGNMENT, DEFAULT_WEATHER } from "../engine/model/Weather.js"
import type { PrecipitationType, Weather } from "../engine/model/Weather.js"
import { buildRainSystem } from "./RainSystem.js"
import type { RainSystem } from "./RainSystem.js"
import { buildCloudGeometry, buildCloudMaterial } from "./CloudSystem.js"
import { SkyGlowEffect } from "./SkyGlowEffect.js"
import { SkyFrames } from "../engine/astronomy/SkyFrames.js"
import { LightPollutionAround, type LightPollutionAroundJson } from "../engine/atmosphere/LightPollutionAround.js"
import { NightSkyBrightness } from "../engine/atmosphere/NightSkyBrightness.js"
import { LampColour } from "./LampColour.js"
import type { CloudUniforms } from "./CloudSystem.js"
import { CloudField } from "./CloudSystem.js"
import { buildLensFlare } from "./LensFlareEffect.js"
import { EquidistantProjectionPass } from "./EquidistantProjectionPass.js"
import { VolumetricCloudLayer } from "./VolumetricClouds.js"
import type { PointLayerHost } from "./PointLayerPass.js"
import { DepthOfFieldPass } from "./DepthOfFieldPass.js"
import { FinishPass } from "./FinishPass.js"
import { GhostPass, type BrightSource, type GhostHit } from "./GhostPass.js"
import { LensGhosts, type LensOptics } from "../engine/instrument/LensGhost.js"
import { EYE_UNIFORMS, type UnfinishedFrame } from "./colorSpace.js"
import { Perceptions, type Perception } from "../engine/observer/Perception.js"
import { AdaptiveResolution } from "./AdaptiveResolution.js"
import { IceHalos } from "../engine/atmosphere/IceHalos.js"
import { Rainbows } from "../engine/atmosphere/Rainbows.js"
import { CometTail } from "./CometTail.js"
import { SatelliteField } from "./SatelliteField.js"
import type { ReentryFragmentView, SkyPoint } from "../modules/sky-events/reentries/Reentry.js"
import { LightningBolt } from "./LightningBolt.js"
import { LightningSchedule } from "../engine/weather/LightningSchedule.js"
import type { LightningFlash } from "../engine/weather/LightningSchedule.js"
import type { SceneSatellite } from "./SatelliteField.js"
import type { OpticsFeature } from "../engine/atmosphere/HaloFeatures.js"
import { IceHaloEffect } from "./IceHaloEffect.js"
import { RainbowEffect } from "./RainbowEffect.js"
import { MeteorSystem } from "./MeteorSystem.js"
import type { Meteor } from "../engine/astronomy/MeteorFall.js"
import { Instruments } from "../engine/instrument/Instrument.js"
import type { Instrument, MeteringMode, ProjectionKind, RecordingMedium } from "../engine/instrument/Instrument.js"
import type { LensFlareSystem } from "./LensFlareEffect.js"
import { WindowLighting } from "./WindowLighting.js"
import { DecorSystem, type RoomBox, type RoomPane } from "./DecorSystem.js"
import { CabinSky } from "./CabinSky.js"
import { MirrorSystem } from "./MirrorSystem.js"
import { GlassMaterial } from "./GlassMaterial.js"
import { CabinMask } from "./CabinMask.js"
import { SurveyEra } from "./terrain/SurveyEra.js"
import { StreetFurnitureGeometry } from "./StreetFurnitureGeometry.js"
import type { DecorObject, FacadeWindowPlace, StreetLampSpec } from "../engine/model/Decor.js"
import { resolveDecorGazeAt, resolveDecorHeadlightsAt, resolveDecorLitAt, resolveDecorPlacementAt, canHoldObserver, decorModelOf, DEFAULT_DECOR_MODEL } from "../engine/model/Decor.js"
import type { DecorModelCredit, DecorModelRef } from "../engine/model/Decor.js"
import type { DecorDistances } from "../engine/shape/SizeEstimate.js"
import type { DecorModelEntry, DecorModelProvider } from "./decor/DecorModelProvider.js"
import { ModelCatalogues } from "../modules/models/ModelCatalogues.js"
import { loadGltfScene } from "./decor/loadGltfScene.js"
import { BodySystem, BodyModelError, BODY_OVER_LAYER } from "./BodySystem.js"
import type { BodyFrame, BodyModelFailure } from "./BodySystem.js"
import type { BodyState, Ground } from "../engine/interpretation/BodyPlacement.js"
import type { SmokeSource } from "../engine/interpretation/Interpretation.js"
import { PhenomenonSystem, PHENOMENON_LAYER } from "./PhenomenonSystem.js"
import { clone as cloneWithSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js"
import type { ReferenceClock, ReferenceSystem, ReferenceView } from "./ReferenceSystem.js"
import type { PictureFailure } from "../engine/reference/PictureFetch.js"
import type { SceneReference } from "../engine/model/Reference.js"
import type { PhenomenonFrame, PlacedPhenomenon } from "./PhenomenonSystem.js"
import { ScatteredSky, type SkyAmbient } from "./ScatteredSky.js"
import { AtmosphereTables } from "./AtmosphereTables.js"
import { EyeAdaptation } from "../engine/atmosphere/EyeAdaptation.js"
import { HumidHaze } from "../engine/atmosphere/HumidHaze.js"
import { AerialPerspective } from "../engine/atmosphere/AerialPerspective.js"
import type { Rgb } from "../engine/atmosphere/AerialPerspective.js"
import { AerialFog } from "./AerialFog.js"
import type { PlaceMesh } from "./terrain/PlaceMeshProvider.js"
import { LunarDisc } from "../engine/astronomy/LunarDisc.js"
import type { LimbProfile } from "../engine/astronomy/LunarLimb.js"
import { SolarEclipse, type SolarEclipseView } from "../engine/astronomy/SolarEclipse.js"
import { EclipsedSun, SolarCorona } from "./EclipsedSun.js"
import { ForwardDiffraction } from "../engine/atmosphere/ForwardDiffraction.js"
import { AircraftLighting } from "../engine/traffic/AircraftLighting.js"
import { Daylight } from "../engine/astronomy/Daylight.js"
import { Headlights } from "../engine/model/Headlights.js"
import type { HeadlightMode } from "../engine/model/Headlights.js"
import type { HeadlightSystem } from "./HeadlightSystem.js"
import { TrafficIds } from "../engine/traffic/TrafficIds.js"
import { AtmosphereProfile } from "../engine/atmosphere/AtmosphereProfile.js"
import { SourceDiffraction } from "./SourceDiffraction.js"
import { Reflections } from "./Reflections.js"
import { Photometry } from "./Photometry.js"
import { MeshRaycast } from "./MeshRaycast.js"
import { RenderLayers } from "./RenderLayers.js"

/** Plain field-by-field comparison — see setWeather's own doc comment on why reference equality
 * stopped being enough once weather started being resolved fresh every tick from a keyframe
 * track. */
function weatherEquals(a: Weather, b: Weather): boolean {
  return (
    JSON.stringify(a.cloudLayers) === JSON.stringify(b.cloudLayers) &&
    a.cloudCover === b.cloudCover &&
    a.cloudDarkness === b.cloudDarkness &&
    a.cloudBaseM === b.cloudBaseM &&
    // Anything added to Weather has to be added here too, or a change to it alone leaves this
    // returning early and the renderer holding the previous sky. That is exactly how the ice deck
    // arrived: the value reached resolveWeatherAt correctly and never got past this line.
    a.highCloudCover === b.highCloudCover &&
    a.iceCrystalAlignment === b.iceCrystalAlignment &&
    a.rareIceCrystals === b.rareIceCrystals &&
    a.lowerCloudCover === b.lowerCloudCover &&
    a.relativeHumidity === b.relativeHumidity &&
    a.visibilityKm === b.visibilityKm &&
    a.temperatureC === b.temperatureC &&
    a.seaSurfaceTemperatureC === b.seaSurfaceTemperatureC &&
    a.precipitationType === b.precipitationType &&
    a.precipitationIntensity === b.precipitationIntensity &&
    a.precipitationAmount === b.precipitationAmount &&
    a.windDirectionDeg === b.windDirectionDeg &&
    a.windSpeed === b.windSpeed &&
    a.storm === b.storm
  )
}

const SKY_RADIUS = 900
/** How many pieces each edge of a decor object's frame is drawn in, so that a wide field's projection bends it (see decorScreenFrame). */
const DECOR_FRAME_SAMPLES_PER_EDGE = 16
/** The layer the decor's solid parts are ALSO on, so that they alone can be drawn into the depth
 * the phenomena are tested against — see renderPhenomenaPass. */
const DECOR_DEPTH_LAYER = RenderLayers.decorDepth
/** The Sun's dazzle alone, for drawing it onto a picture resampled from the cube — see renderDazzleOnResample. */
const DAZZLE_LAYER = RenderLayers.dazzle
/** The compass: the screen's, not the world's — drawn with the overlays, over the eye's response to
 * the scene rather than in it (see FINISH_GLSL), and never in a reflection. */
const HUD_LAYER = RenderLayers.hud
/** See decorDistancesAt — filters out a spurious near-camera self-intersection with decor
 * geometry built close to the observer, well inside the camera's own near plane. */
const UFO_OCCLUSION_MIN_DISTANCE_M = 0.5
const GROUND_RADIUS = TerrainReach.GROUND_RADIUS_M

/** How far the ground disc has to reach for a observer at `elevationM` — see TerrainReach.groundRadiusFor. */
function groundRadiusFor(elevationM: number): number {
  return TerrainReach.groundRadiusFor(elevationM)
}
const GROUND_ALBEDO = 0.5
const STAR_RADIUS = 850
/**
 * How close the pointer has to come to a named star, as a fraction of the vertical field.
 *
 * A fraction and not an angle, so it stays the same distance ON SCREEN whatever the instrument:
 * 1.8 degrees through an eye's 60-degree field, 0.2 through a 210 mm's 6.5. The same reasoning as
 * BODY_HOVER_REACH_FIELD_FRACTION for the bodies, which a star cannot use — those are individual meshes
 * with an oversized invisible proxy each, and there is no proxy to give a point in a Points cloud.
 */
const STAR_HOVER_FIELD_FRACTION = 0.03
/** How near the pointer has to be to a body of the interpretation, as a fraction of the field: half a star's, since there are few of them and they stand close together. */
const BODY_HOVER_FIELD_FRACTION = 0.015
const BODY_PLACEMENT_RADIUS = 850
/** How far in front of and behind the shadow box's centre the sun's shadow map records depth,
 * metres — enough for the ±120 m box at any angle and the relief standing in it. */
const SHADOW_DEPTH_HALF_RANGE_M = 300
/** Half the side of the sun's shadow box, metres, round the observer: where decor and relief sit. */
const SHADOW_HALF_EXTENT_M = 120
/** How far it is widened, at most, for the bodies of an interpretation standing further out — past
 * this their shadows would be too coarse to read, and a map this wide already costs 2048². */
const SHADOW_MAX_HALF_EXTENT_M = 700
/** How far a surface is pushed towards the light before it is tested against the shadow map. */
const SHADOW_BIAS_M = 0.03
/** The sun's shadow box in a cabin: half its side, half the depth it covers, and its bias (see fitShadowToCabin). */
const SHADOW_CABIN_HALF_EXTENT_M = 3.5
const SHADOW_CABIN_DEPTH_HALF_RANGE_M = 20
const SHADOW_CABIN_BIAS_M = 0.004
/** And how far along its own normal, which is what keeps grazing relief from shadowing itself. */
const SHADOW_NORMAL_BIAS_M = 0.04
/** The sine of the Sun's elevation (15 degrees) from which that bias is applied whole, and under which it is scaled down with it. */
const SHADOW_FULL_BIAS_SINE = 0.26
/** Sized to match the Sun/Moon's real ~0.53deg angular diameter at BODY_PLACEMENT_RADIUS
 * (radius = R*tan(0.265deg) =~ 3.9) — this is a simulation, not an illustration: rendering them
 * bigger or artificially brighter than they'd really appear would defeat the actual point (e.g.
 * judging whether a reported light could realistically have been Venus). If they end up small and
 * easy to miss on screen, that's accurate, not a bug — a real observer can misjudge/miss them too. */
const SUN_MOON_VISUAL_RADIUS = 4
/** Real planets are angularly far smaller than this (arcseconds, genuinely point-like to the naked
 * eye) — this is already a floor for basic renderability (three.js can't usefully rasterize a
 * true-to-scale sub-pixel sphere), not a stylistic choice, so it's kept as small as still renders. */
const PLANET_VISUAL_RADIUS = 1.5
const BELOW_HORIZON_CUTOFF_DEG = -1
/** Where the Sun's and the Moon's discs are drawn in an eclipse: unit directions and angular radii, radians. */
export interface EclipseDiscs {
  sun: Vector3
  moon: Vector3
  sunRadiusRad: number
  moonRadiusRad: number
}

/**
 * How far outside a body's drawn disc the pointer still names it, as a share of the field of view.
 *
 * Real Sun/Moon/planet discs are too small to point at exactly (the Sun is half a degree across, a
 * planet a point), so hover and click detection (see pickBodyAt) are forgiving. A fraction of the FIELD
 * and not a multiple of the disc, so that the reach stays the same few pixels on screen whatever the
 * instrument, as a star's does (see STAR_HOVER_FIELD_FRACTION): a multiple of the disc made the Sun's
 * reach grow with the zoom until it named empty sky, through a long lens, and shrink to nothing
 * through a wide one.
 */
const BODY_HOVER_REACH_FIELD_FRACTION = 0.01
/** Sun/Moon/planet meshes stop being built once this far below the horizon — well past the point
 * the opaque ground plane would occlude them anyway, so there's no point paying for the geometry. */
const BODY_HIDE_BELOW_DEG = -4

/**
 * The light a halo's or a bow's gain was set for, relative (see ScatteredSky.relativeScale): those
 * gains were chosen in screen terms, against a daylit sky, and this turns them into light — a
 * source giving this illuminance draws the display as it was drawn before. A tenth of the day's
 * Sun, and the factor the eye's response steepens by near a daylit sky's brightness, together.
 *
 * It replaces the share a lunar display used to be given (a fifth, "the honest middle"): a lunar
 * display is now as much fainter than a solar one as the Moon is, and the eye's adaptation to the
 * night decides how much of it is still seen, as it does for everything else.
 */
const BENT_LIGHT_REFERENCE = 2
/**
 * The same for a bow, ten times higher, and measured rather than argued. A bow stands on a rain
 * curtain the Sun lights as a whole — the bow is that curtain's own light gathered to one angle —
 * and the scene draws the drops' streaks but not the curtain's glow: against the dark rain cloud
 * left behind it, at the halo's reference the test sky's primary burned to white at four times
 * the brightness round it. Here it doubles it, the contrast a bow has on a lit shower.
 */
const BOW_LIGHT_REFERENCE = 20

/** How far above the observer the ice deck is projected, in this scene's own units. Cirrus lives
 * between six and twelve kilometres; what matters here is only that it is several times the water
 * deck's height, so its features come out correspondingly larger and slower across the sky. */
const CIRRUS_LAYER_HEIGHT = 2600


/** How much of the light a fully covered patch of each deck stops. A water deck is very nearly
 * opaque — a observer under overcast sees a bright patch where the Sun is and no disc at all — while
 * an ice veil takes only a little, which is exactly why a halo can form behind one. Mirrors the two
 * decks' own alphas in the cloud shader. */
const WATER_DECK_OPACITY = 0.97
const ICE_DECK_OPACITY = 0.38
/** Same threshold as BODY_HIDE_BELOW_DEG, named separately for updateCelestialLight's own use —
 * a body that isn't even rendered shouldn't be lighting anything either. */
/** Where the Sun stands for one thing that flies: its height above the sea, metres, and the Sun's elevation over its own horizon, degrees. */
export interface DecorSunlight {
  heightM: number
  sunElevationDeg: number
}

const CELESTIAL_LIGHT_MIN_ALTITUDE_DEG = BODY_HIDE_BELOW_DEG
/** A streetlight's lamp, candela below it: a 10 000 lumen road lamp throws about this much down. */
/**
 * How many streetlights get a real light: every one of them is a point light for every pixel of everything the scene draws, and a town surveyed
 * brings a hundred and fifty. The nearest few light the ground and walls round the observer, the rest are the glowing heads they are, which at
 * their distance is all a lamp is. Only the nearest two cast a shadow, which is a cube of renders each.
 */
const STREETLIGHT_REAL_LIGHTS = 8
const STREETLIGHT_SHADOWING_LIGHTS = 2
const STREETLIGHT_CANDELA = 1500
/** Where the lamps are on a vehicle: how high over the road, how far back from the front, and how far from the middle, metres (the last as a share of the width for a decor vehicle). */
const HEADLIGHT_HEIGHT_M = 0.7
const HEADLIGHT_SETBACK_M = 0.3
const HEADLIGHT_HALF_TRACK_SHARE = 0.32
/** The observer's own vehicle, a van: its lamps are this far either side of the middle. */
const OBSERVER_HEADLIGHT_HALF_TRACK_M = 0.65
/** The observer's own vehicle: the eye is in the cab, and the lamps are this far ahead of it and this far under it. */
const OBSERVER_HEADLIGHT_AHEAD_M = 2.4
const OBSERVER_HEADLIGHT_BELOW_EYE_M = 0.9
/** Where a streetlight's light is let go of: under a hundredth of a lux, well under a full Moon's. */
const STREETLIGHT_LIGHT_DISTANCE = 400

/** Clockwise from north, matching this project's own azimuth convention (0deg = north, increasing
 * clockwise). Shown on the horizon in "edit mode" (see SceneElement's show-compass attribute, set
 * by SightingEditorElement) so a observer's heading can be set/checked against a real compass
 * reference instead of a bare number. Labelled with every other one of the sixteen points the
 * reader's language names (see setCompassPoints), English until told otherwise. */
const COMPASS_AZIMUTHS: readonly number[] = [0, 45, 90, 135, 180, 225, 270, 315]
/**
 * Blocks of the scattered sky's multiple-scattering table drawn per frame while it is being built:
 * four milliseconds of GPU apiece on an M3 Pro, measured, so eight a frame and about two seconds for
 * the whole table. A count and not a clock, because the clock on this side of the GPU's queue measures
 * nothing but how fast the draws were submitted.
 */
const SCATTERED_SKY_DRAWS_PER_FRAME = 2
/** The same while the scene's very first frame is held for its sky (see skyHoldUntilMs): no frame is
 * being drawn then, so the tables may take the whole of it. */
const SCATTERED_SKY_DRAWS_WHILE_HELD = 16
/**
 * How long a scene's first frame may wait for everything it is made of before what is there is shown
 * anyway. A reader saw Chiles-Whitted come up with an airless gradient and the scattered sky replace
 * it half a second later; holding the first frame turns that jump into the sky simply arriving. The
 * same held for what came after the sky: Mission Viejo was seen building itself in the second after
 * it appeared (a dusk sky, then a black one over pale trees, then green ones, then the night), as
 * the relief, the models and the eye's adaptation arrived one by one. See SceneRenderer.sceneSettled.
 */
const SKY_HOLD_MS = 4000

const COMPASS_PLACEMENT_RADIUS = 880 // just inside the sky dome, reading as "on the horizon"
/** How big a compass label is drawn, in world units at COMPASS_PLACEMENT_RADIUS — sized for the
 * unaided sixty-degree field this project draws an eye through, and then held to that SIZE ON
 * SCREEN whatever field the instrument has (see updateCompassScale). */
const COMPASS_SPRITE_SIZE = 40
const COMPASS_REFERENCE_FOV_DEG = 60
/** Higher than every other mesh's default renderOrder (0) — combined with the sprite material's
 * own depthTest:false, this guarantees compass labels paint over the ground/terrain regardless of
 * scene-graph insertion order or actual distance, matching their own "fixed HUD reference" intent
 * (see buildCompassLabels). Without this, a real terrain patch — genuinely closer to the camera
 * than the compass's own placement radius — would win the normal opaque depth test and occlude the
 * label, even though the label ignores depth when rendering itself: renderOrder controls *when*
 * something draws, depthTest only controls whether *that* draw respects what's already there. */
const COMPASS_RENDER_ORDER = 10
/** See setTerrainOrigin's use of this — must stay between groundMesh's default renderOrder (0) and
 * COMPASS_RENDER_ORDER. */
const TERRAIN_RENDER_ORDER = 1

type RoadView = { patch: Mesh, eye: { x: number, z: number }, eyeY: number }
/** See setTerrainOrigin's use of this — a moving ObserverTrack (multiple keyframes at different
 * lat/lng) interpolates a fractionally-different position on essentially every animation frame
 * during playback; rebuilding (an 18-tile fetch) on exact inequality would mean refetching on
 * every single frame while the observer is in motion. 150m is comfortably inside the terrain
 * patch's own 900m radius, so the old patch still visibly covers the observer's surroundings for a
 * while after a rebuild, rather than needing to be pixel-perfect the instant they've moved at all. */
const TERRAIN_REBUILD_DISTANCE_M = TerrainReach.REBUILD_DISTANCE_M

/**
 * Where the Sun's disc is sampled to ask what is standing in front of it — its centre and eight
 * points round its rim, in degrees from the centre.
 *
 * Its own angular radius, which is what makes the answer a real fraction of a real disc rather
 * than a softening chosen to look right.
 */
const SUN_ANGULAR_RADIUS_DEG = 0.265
const SUN_DISC_SAMPLES: readonly [number, number][] = [
  [0, 0],
  ...Array.from({ length: 8 }, (_, index): [number, number] => {
    const angle = (index * Math.PI) / 4
    return [Math.cos(angle) * SUN_ANGULAR_RADIUS_DEG, Math.sin(angle) * SUN_ANGULAR_RADIUS_DEG]
  })
]

const CLOUD_RADIUS = 700 // inside STAR_RADIUS/BODY_PLACEMENT_RADIUS (850) so clouds occlude stars/bodies, matching real sky layering
/** Scene units per real meter of vertical distance to the cloud deck. Fixed by continuity: this
 * project rendered its layer at a hardcoded 250 units, described as standing in for a mid-low real
 * cloud base — so DEFAULT_CLOUD_BASE_M (1000 m) maps to exactly that, and any stated base scales
 * from there. Purely a rendering scale for the deck's own perspective compression, unrelated to the
 * real meters terrain and decor are placed in. */
const CLOUD_UNITS_PER_METRE = 250 / DEFAULT_CLOUD_BASE_M
/** Never lets the deck collapse onto the observer: at a vertical distance of zero the projection
 * that gives it its perspective degenerates, and a observer INSIDE cloud is a whiteout this renderer
 * doesn't model anyway. */
const CLOUD_MIN_LAYER_UNITS = 12
/** How solid the deck has to be in a given direction before it hides what's behind it. Matches the
 * shader's own alpha for "cloud rather than gap" — below it you are looking through the thin,
 * ragged edge of a billow, which a real observer sees through too. */
/** Between TERRAIN_RENDER_ORDER (1) and COMPASS_RENDER_ORDER (10) — clouds are part of the
 * astronomically-positioned scene (unlike the compass HUD), but must never be hidden behind the
 * ground/terrain (irrelevant since they're always above it) and must stay under the compass labels. */
const CLOUD_RENDER_ORDER = 5
/**
 * Above the terrain patch (1) and the cloud deck (5), below the compass HUD (10) — because falling
 * precipitation is, by construction, the nearest thing in the scene to the observer's face.
 *
 * Not a nicety: the terrain patch's own material is `transparent` (it fades out at the patch edge,
 * see TerrainMeshBuilder), so it lands in three.js's transparent pass alongside every precipitation
 * material, where renderOrder — not distance — decides who draws first. At the default 0 the rain
 * drew BEFORE the terrain, and since precipitation writes no depth (depthWrite:false, so overlapping
 * drops don't clip each other), the terrain then painted straight over every drop in front of it.
 * The symptom was rain visible against the sky and nowhere else: a downpour that stopped at the
 * horizon.
 */
const PRECIPITATION_RENDER_ORDER = 6
const CLOUD_LIGHT_COLOR: [number, number, number] = [0.92, 0.92, 0.95]
const CLOUD_DARK_COLOR: [number, number, number] = [0.15, 0.15, 0.19]

/** Rain is not in this map — it's rendered by the GPU shader-based RainSystem (see RainSystem.ts
 * and buildRain/updateRain below), not this CPU/PointsMaterial path. Real snowflakes/hailstones are
 * round, so they don't need RainSystem's streak-specific machinery (GPU recycling + UV squash);
 * they kept the simpler, already-working approach. */
type CpuPrecipitationType = Exclude<PrecipitationType, "none" | "rain">

interface PrecipitationTypeConfig {
  fallSpeedMPerS: number
  size: number
  color: Color
  /** 0-1 multiplier on how much windSpeed drives this type's horizontal drift — hail is heavy and
   * resists wind, snow drifts more freely. */
  driftSensitivity: number
  /** Per-type volume, not a shared constant — see snow's own comment on why: bringing a slow-falling
   * type's volume closer to the camera raises its apparent angular speed (parallax) without lying
   * about its real fallSpeedMPerS, the same lever RainSystem uses (RAIN_RADIUS_M/HEIGHT_M) for
   * exactly the same reason. */
  radiusM: number
  topYM: number
  /** Base alpha (0-1), before the depth-cue haze/blur dimming already applied in the fragment
   * shader — real hail is dense, solid ice and should read as noticeably more opaque/solid than
   * snow's soft, translucent aggregated crystals. */
  opacity: number
  /** Max CPU-updated particle pool for this type — per-type (not a shared constant) since a user
   * can ask to raise one type's density without the other: snow bumped on its own request while
   * hail's own pool stayed put, which a single shared PRECIPITATION_POOL_SIZE couldn't express. A
   * per-frame position update over even the larger of these two is still comfortably sub-millisecond
   * (same "cheap enough not to bother measuring" territory as the star-twinkle loop), so there's no
   * real cost pressure keeping the two in lockstep either. */
  poolSize: number
}
/** Real, physically-driven fall speeds throughout — see radiusM/topYM's own comment for how slow
 * real speeds (snow) still read as motion without inflating them. Hail ~9-30 m/s depending on
 * stone size, using a mid-size-stone figure here; snow ~1-2 m/s (low mass/drag ratio). */
const PRECIPITATION_CONFIG: Record<CpuPrecipitationType, PrecipitationTypeConfig> = {
  // size dropped 2.6->0.5->0.3 to compensate for radiusM shrinking 150->25 (see below): PointsMaterial's
  // sizeAttenuation scales on-screen size inversely with distance, so bringing the volume ~6x closer
  // without shrinking `size` to match made flakes render too big on screen — the parallax speed
  // boost from a closer volume shouldn't come bundled with giant flakes as a side effect. Reduced a
  // second time after user feedback that 0.5 still read as too large.
  // opacity lowered from the old shared 0.85 — real snow is soft, translucent, aggregated ice
  // crystals with air gaps, and should read as less solid than hail's dense ice (see hail's own
  // opacity comment below). Raised slightly again, 0.65->0.75, on direct request — still kept
  // clearly under hail's own 0.95 so the ice-vs-crystal ordering stays intact.
  // poolSize doubled 1200->2400 on direct request to raise snow's own max density further — kept
  // independent of hail's own pool (see PrecipitationTypeConfig.poolSize's own comment).
  snow: { fallSpeedMPerS: 2, size: 0.3, color: new Color(1, 1, 1), driftSensitivity: 1, radiusM: 25, topYM: 20, opacity: 0.75, poolSize: 2400 },
  // radiusM/topYM shrunk 150/80 -> 25/10 after user feedback that hail read as much too slow (and,
  // after an initial 25/18 attempt, still not close enough to rain's own cycle rate) — the real
  // fallSpeedMPerS (14, already faster than rain's own real max of 9) was never the problem: the old
  // 80m-tall volume meant a full fall cycle took ~5.75s (80.5/14) regardless of that real speed being
  // high, exactly the same "real physics number, but the volume it falls through is too big for it to
  // ever read as fast" trap RainSystem.ts's own overallSpeed fix already diagnosed and solved for
  // rain. At (25,10), cycle time is ~0.75s — close to rain's own ~0.39s (GPU-driven, a fundamentally
  // faster-cycling system, so not expected to match exactly) without inflating the real 14 m/s
  // figure. size dropped 1.6->0.35 to compensate for the closer volume (same reasoning as snow's own
  // radiusM-shrink-needs-a-size-cut comment), then raised to 0.5 after user feedback that hail
  // stones — real, dense ice, not fluffy aggregated crystals — need to stay clearly bigger than
  // snow's own 0.3, not land almost indistinguishably close to it. opacity raised above snow's own
  // 0.65 for the same real-physical reason: solid ice is less translucent than soft, airy crystals.
  hail: { fallSpeedMPerS: 14, size: 0.5, color: new Color(0.95, 0.98, 1), driftSensitivity: 0.25, radiusM: 25, topYM: 10, opacity: 0.95, poolSize: 1200 }
}
/** Matches groundMesh.position.y (real ground level, world y=0 — see buildGround's own doc
 * comment) — a particle reaching real ground height respawns. Shared across every precipitation
 * type (rain, snow, hail alike) — ground level doesn't vary by weather type, unlike radiusM/
 * topYM/fallSpeedMPerS which do. */
const PRECIPITATION_RESPAWN_Y_MIN = 0
/** Matches groundMesh.position.y (real ground level, world y=0 — see buildGround's own doc
 * comment) — decor's own parts are all built resting on y=0 within their own group (see
 * DecorSystem's addPart calls), so the group itself must sit at real ground height too, or every
 * object floats visibly above the ground with its own cast shadow (correctly projected onto the
 * real ground plane) reading as detached from its base. */
const DECOR_GROUND_Y = 0
/** How far out a cultivated field is still drawn as plants rather than left to the ground photograph
 * underneath it — see updateDecorAnchoring, where it is applied and where the measurement is. */
const CROP_VISIBLE_DISTANCE_M = 150
/** RainSystem tuning — see RainSystem.ts's own doc comment for why rain gets a completely separate,
 * much tighter volume than the old shared 150m-radius CPU pool: a small, camera-hugging volume is
 * what actually reads as a dense downpour (parallax — see PrecipitationTypeConfig.radiusM's own
 * comment, the same lever now also applied to snow), matching the reference project's own scale
 * (radius 20, height 15 in its units). */
/** GPU-recycled Points draw cost is dominated by draw-call overhead, not per-vertex work, so this can
 * be pushed well past what a CPU-updated pool (see PrecipitationTypeConfig.poolSize) would tolerate.
 * Bumped 1500->3000 after user feedback that even full intensity read as too sparse — same feedback
 * that also bumped the CPU snow/hail pool at the time, "les deux" (both rain and snow). */
const RAIN_POOL_SIZE = 3000
const RAIN_RADIUS_M = 20
const RAIN_HEIGHT_M = 15
const RAIN_BOTTOM_Y_M = PRECIPITATION_RESPAWN_Y_MIN
/** Drives RainSystemConfig.overallSpeed — see that field's own comment for why this is deliberately
 * NOT a real m/s figure. At RAIN_HEIGHT_M=15 and this rate, a full recycle cycle (before per-particle
 * ±15% jitter) takes 15/40 ≈ 0.375s — fast enough that the field visibly refreshes continuously
 * rather than reading as a slow, trackable loop. Tuned by eye; not derived from any physical formula,
 * unlike rainFallSpeedMPerS below (which drives the streak-length illusion only, not this). */
const RAIN_OVERALL_SPEED = 40
/** Real terminal velocity depends only on drop diameter (source: scnat.ch's rain physics primer),
 * and diameter genuinely correlates with intensity — a drizzle isn't just sparser than a downpour,
 * its individual drops are physically smaller and slower:
 *  - Drizzle (<0.5mm): ~1 m/s (3.6 km/h) — dominated by air resistance relative to their tiny mass.
 *  - Medium drops (1-2mm): ~4-6 m/s (14-22 km/h).
 *  - Large storm drops (5mm): up to ~9 m/s (32.4 km/h) — the real maximum: beyond ~5-6mm, air
 *    resistance shreds a drop into smaller fragments before it can fall any faster, so 9 m/s isn't
 *    an arbitrary cap, it's the real physical ceiling.
 * Modeled as a straight linear interpolation between the two extremes by
 * weather.precipitationIntensity (0-1) — see rainFallSpeedMPerS; a straight line already lands
 * medium intensity (0.5) at 5 m/s, matching the real 4-6 m/s medium-drop range without needing a
 * fancier curve. This also feeds RAIN_STREAK_REFERENCE_SPEED_M_PER_S's speedStreak calculation, so a
 * drizzle's streaks read shorter too, not just sparser — another real effect this correlation gives
 * for free, not a separate rule. */
const RAIN_FALL_SPEED_MIN_M_PER_S = 1
const RAIN_FALL_SPEED_MAX_M_PER_S = 9
function rainFallSpeedMPerS(intensity: number): number {
  return RAIN_FALL_SPEED_MIN_M_PER_S + (RAIN_FALL_SPEED_MAX_M_PER_S - RAIN_FALL_SPEED_MIN_M_PER_S) * intensity
}
const RAIN_COLOR = new Color(0.75, 0.82, 0.92)
/** The real fallSpeedMPerS a streak needs to hit for RainSystemConfig.speedStreak to reach 1 (streak
 * fills the whole point sprite, no motion-blur compression) — see speedStreak's own doc comment for
 * the mechanism. Originally set to hail's own 14 m/s for a "physically consistent" partial streak,
 * but that read as too short — lowered close to rain's own real speed so its streaks read as long,
 * confident lines rather than short dashes (still not exactly 1:1, so the mechanism isn't fully
 * degenerate — a real fallSpeedMPerS below this would still compress visibly shorter). */
const RAIN_STREAK_REFERENCE_SPEED_M_PER_S = 10
/** Floor so even a light drizzle's streak stays a visible short *dash*, not a near-round dot — a
 * genuinely correct fall speed (see rainFallSpeedMPerS) can still read as "barely moving" if its
 * own shape gives no visual motion cue at all; a compressed-but-still-elongated mark keeps that cue
 * without touching the real physical speed itself. Bumped 0.3->0.5 after a user report that light
 * rain read as much slower than its real ~2 m/s — a round-ish dot (0.3's actual look) doesn't carry
 * a "this is falling" cue the way even a short dash does, regardless of how correct the underlying
 * per-frame displacement is. */
const RAIN_STREAK_MIN_FACTOR = 0.5
function speedStreakFactor(fallSpeedMPerS: number): number {
  return clamp(fallSpeedMPerS / RAIN_STREAK_REFERENCE_SPEED_M_PER_S, RAIN_STREAK_MIN_FACTOR, 1)
}

/** Ground-splash ring pool for rain impacts — a deliberate approximation, not a literal per-drop
 * impact simulation. RainSystem's own falling drops are positioned entirely inside the vertex
 * shader (see RainSystem.ts's own doc comment) and never read back to the CPU, so there's no way
 * to know exactly when or where any specific modeled drop reaches the ground. Instead, a small,
 * independent CPU-driven pool of ring sprites spawns/respawns at random ground positions within
 * the same RAIN_RADIUS_M volume rain itself falls through, at a rate that scales with
 * precipitationIntensity via the same precipitationVisibleCount mechanism already used for the
 * falling particles' own density. Visually this reads as "more splashes during a downpour, almost
 * none during a drizzle" — which is what actually matters — without needing genuine per-drop
 * impact tracking, the same kind of pragmatic simplification already documented for hail's reused
 * audio bed. */
const RAIN_SPLASH_POOL_SIZE = 200
/** Each splash re-rolls its own duration on every respawn (same "per-event, not per-slot" random
 * reasoning as HAIL_BOUNCE_HEIGHT/DURATION) — a quick, near-instant ripple, not a lingering puddle
 * mark. */
const RAIN_SPLASH_MIN_DURATION_S = 0.18
const RAIN_SPLASH_MAX_DURATION_S = 0.32
/** Ring diameter at the very end of its life (it starts at 0 and grows to this) — small relative
 * to RAIN_RADIUS_M, a real raindrop's impact ripple is a modest, localized disturbance, not a
 * wide splash. */
const RAIN_SPLASH_MAX_SIZE_M = 0.35
const RAIN_SPLASH_COLOR = new Color(0.85, 0.9, 0.98)

/** Depth cues shared by every precipitation type (rain's own RainSystem.ts, and the CPU snow/hail
 * material below) — see RainSystem.ts's own doc comment for the two distinct physical effects this
 * approximates (near-camera optical defocus + distance atmospheric haze) and why a full post-process
 * depth-of-field pass (three.js's real `BokehPass`) was deliberately not used: it would blur the
 * whole scene (sky/terrain/stars), not just precipitation, for a real architecture/bundle cost this
 * project doesn't otherwise need. Near-focus distance is about the *eye*, not the weather volume, so
 * it's one constant shared by every type/system; haze distance scales with each type's own volume
 * radius (a type with a wider volume should stay clear farther out), computed per-call, not shared. */
const PRECIPITATION_NEAR_FOCUS_DISTANCE_M = 5
/** Haze reaches full strength at this fraction of a type's own radiusM — see
 * PRECIPITATION_NEAR_FOCUS_DISTANCE_M's own comment for why this scales per-type instead of being a
 * single shared constant. */
const PRECIPITATION_HAZE_DISTANCE_RATIO = 0.85
/** How many of a pool (RAIN_POOL_SIZE, RAIN_SPLASH_POOL_SIZE, or a CPU type's own poolSize) are
 * actually drawn, as a fraction of the pool,
 * at a given weather.precipitationIntensity (0-1) — this is what "light drizzle" vs. "downpour"
 * should mean, not a dimmer/brighter render of the same fixed density (see RainSystemConfig's own
 * visibleCount comment). The floor keeps intensity=0 from reading as "nothing selected" once a type
 * IS selected — a few visible drops/flakes, not zero. Lowered twice (0.2->0.05->0.01) after user
 * feedback that intensity=0 still looked too dense for the lightest possible drizzle/flurry. */
const PRECIPITATION_INTENSITY_COUNT_FLOOR = 0.01
function precipitationVisibleCount(poolSize: number, intensity: number, amount = 1): number {
  return Math.round(poolSize * (PRECIPITATION_INTENSITY_COUNT_FLOOR + (1 - PRECIPITATION_INTENSITY_COUNT_FLOOR) * intensity) * amount)
}

/** Whether two weathers have the same clouds — every field the decks, the cirrus, the haloes and
 * the corona are built from. Anything added to Weather that clouds are made from has to be added
 * here too, or a change to it alone leaves the previous sky standing. */
function cloudsEqual(a: Weather, b: Weather): boolean {
  return JSON.stringify(a.cloudLayers) === JSON.stringify(b.cloudLayers) &&
    a.cloudCover === b.cloudCover &&
    a.cloudDarkness === b.cloudDarkness &&
    a.cloudBaseM === b.cloudBaseM &&
    a.highCloudCover === b.highCloudCover &&
    a.iceCrystalAlignment === b.iceCrystalAlignment &&
    a.lowerCloudCover === b.lowerCloudCover
}
/** Numerator of `gl_PointSize = uPixelSize / -mvPosition.z` (see RainSystem.ts's vertex shader) —
 * tuned by eye against this project's own camera (60deg fov) and RAIN_RADIUS_M. Scaled down from an
 * earlier 340 (tuned for a since-abandoned 30m radius) to roughly track RAIN_RADIUS_M's own 30->20m
 * reduction, then re-verified visually rather than trusted as an exact proportional derivation. */
const RAIN_PIXEL_SIZE = 230
/** At a steep camera pitch, shrinks the streak's on-screen size and squashes its texture UV toward
 * the center column (see updateRain) — ported from the reference project's own
 * minAngleSizeScale/minAngleUvSquash, same values (not re-tuned; they already read correctly here). */
const RAIN_MIN_ANGLE_SIZE_SCALE = 0.7
const RAIN_MIN_ANGLE_UV_SQUASH = 0.05
/** Real snowflakes flutter side-to-side (and front-to-back — see the 2-axis wobble in
 * updatePrecipitation) as they fall (low mass/high drag), unlike rain or hail which fall in a
 * near-straight line — a per-particle sinusoidal wobble on top of the wind drift, not a substitute
 * for it. These are BASE values only — actual per-particle frequency/amplitude are these times
 * precipitationWobbleFreqJitter/AmpJitter (see their own comment), not applied directly. Amplitude
 * lowered 1.4->0.7 after user feedback that the wobble read as an exaggerated zigzag with no wind
 * to compete against; frequency/amplitude picked by eye, same as every other "real effect, tuned
 * for legibility" constant in this file. Only snow uses this — see
 * updatePrecipitation. */
const SNOW_WOBBLE_FREQUENCY_HZ = 0.6
const SNOW_WOBBLE_AMPLITUDE_M_PER_S = 0.7
/** A brief, subtle rebound when a hailstone hits the ground — real hard ice genuinely bounces on
 * impact, unlike snow (settles) or rain (splashes, a different effect not attempted here). Quick and
 * small ("un léger rebond", not a physically simulated multi-bounce decay) — see
 * updatePrecipitation's own bounce state machine for the mechanism. */
const HAIL_BOUNCE_DURATION_S = 0.15
const HAIL_BOUNCE_HEIGHT_M = 0.35
// Base horizontal scatter speed for a bounce at the *average* rolled height (see bounceVelX/Z's own
// comment) — a stone landing at an angle skids/scatters sideways on impact, it doesn't just pop
// straight up in place. Scaled per-bounce by how high that particular hop rolled, so a bigger bounce
// (more impact energy) also travels farther, not just higher — the two should correlate physically.
const HAIL_BOUNCE_SCATTER_M_PER_S = 3
/** Upper bound on one animation step's dt — see startTwinkle's tick() for why. 1/12s is generous
 * (equivalent to a completely smooth 12fps, well below any real frame rate) while still being far
 * smaller than every precipitation type's full fall cycle (even hail's fastest, ~5.75s), so a single
 * clamped step can never move a particle past the ground in one go. */
const MAX_ANIMATION_DT_SECONDS = 1 / 12

/** Lightning only fires once the storm reads as one — reuses cloudDarkness rather than adding a
 * second "is it stormy" concept, since that's already what darkness encodes. */
const LIGHTNING_MIN_DARKNESS = 0.5
/** The colour of the light a flash throws on everything: the bluish white of a hot channel. */
const LIGHTNING_COLOR = new Color(0.82, 0.86, 1)
/** The distance at which a flash lights the scene at full strength; nearer is no brighter (the
 * scene is already white), further falls off as the square of the distance, down to a tenth for the
 * furthest one worth hearing. */
const LIGHTNING_FULL_LIGHT_M = 2500
/** How much a flash at full strength adds to the old colour-table sky dome's colour, as a factor. */
const LIGHTNING_SKY_GAIN = 1.6
/**
 * What a flash at full strength puts on the ground, lux: a return stroke peaks at the order of a
 * hundred million candela, and at LIGHTNING_FULL_LIGHT_M that is some fifteen lux — a hundred times
 * a full Moon for a few hundredths of a second, which is what takes a storm-dark landscape to a
 * pale grey, and nothing an eye adapted to daylight notices.
 */
const LIGHTNING_ILLUMINANCE_LUX = 15

const PLANET_COLORS: Partial<Record<CelestialBody, Color>> = {
  Venus: new Color(1, 0.96, 0.85),
  Mars: new Color(1, 0.55, 0.4),
  Jupiter: new Color(0.95, 0.87, 0.72),
  Saturn: new Color(0.92, 0.86, 0.68)
}

interface StarTier {
  readonly points: Points
  readonly colorAttribute: BufferAttribute
  readonly brightness: Float32Array
  /** Each star's illuminance at the eye, lux, per channel, through the air above it. */
  readonly illuminance: Float32Array
  readonly phase: Float32Array
  readonly speedFactor: Float32Array
}

export interface ScenePlanet {
  body: CelestialBody
  position: HorizontalPosition
  /** Real apparent visual magnitude — scales how large/bright the planet's marker renders, the
   * same way star magnitude drives the starfield, so e.g. Venus reads as distinctly more
   * prominent than Saturn instead of both being identical dots. */
  magnitude: number
}

/**
 * A comet standing in that sky, if one was.
 *
 * Worked out by SceneElement from the sighting's own date and place (see engine/astronomy/Comets),
 * the same division of labour the Sun and the planets follow: this renderer is told where a thing
 * is and how bright, and knows nothing about orbits.
 *
 * `tailEnd` is absent for an apparition with no recorded tail length — half the catalog — and such
 * a comet draws as a bright point and nothing more, which is exactly what its file supports.
 */
export interface SceneComet {
  /** The apparition's own id, so a hover can name it. */
  id: string
  position: HorizontalPosition
  /** Where the far end of the tail stands, already projected from its real length in space. */
  tailEnd?: HorizontalPosition
  /** Real apparent visual magnitude, as modelled from what was recorded at the time. */
  magnitude: number
}

/**
 * A nova or supernova standing in that sky, if its light curve covers the instant.
 *
 * Worked out by SceneElement (see engine/astronomy/Novae), like the comet: this renderer is told
 * where and how bright, and knows nothing about light curves. A new star is drawn as a star — a
 * point, with the same glare as a planet of its magnitude — because that is what it looked like.
 */
export interface SceneNova {
  /** The outburst's own id, so a hover can name it. */
  id: string
  position: HorizontalPosition
  /** Visual magnitude on that night, interpolated from the recorded light curve. */
  magnitude: number
}

/** Everything needed to render one instant's sky: real Sun/Moon/planet positions (already
 * resolved by SceneElement via engine/astronomy/CelestialPositions.ts) plus the star catalog and
 * the date/observer needed to place its fixed RA/dec entries in the sky right now. `stars` is
 * undefined until the (lazily fetched) catalog asset has loaded — the sky renders without stars
 * until then. */
export interface SceneAstronomy {
  sun: HorizontalPosition & { magnitude: number }
  moon: HorizontalPosition & {
    phase: MoonPhase
    magnitude: number
    /** Angular radius of its disc from here, degrees: from 0.245 at apogee to 0.279 at perigee (see LunarDisc). Absent, its mean. */
    radiusDeg?: number
  }
  planets: ReadonlyArray<ScenePlanet>
  comet?: SceneComet
  /** Usually empty: a naked-eye nova is up a few weeks in a decade. */
  novae?: ReadonlyArray<SceneNova>
  stars?: { catalog: StarCatalog; date: Date; observer: ObserverGeo }
  /**
   * The instant and the place themselves, for the things in the sky that are not objects but whole
   * planes — the Milky Way and the zodiacal light, which are turned to face the observer rather than
   * placed (see SkyFrames).
   *
   * Separate from `stars` even though that field already carries the same pair, because `stars` is
   * absent until a catalog asset has come down off the network and these two need nothing
   * downloaded at all. Tying them to it would have meant a sky whose Milky Way arrives late for no
   * reason it could name.
   */
  frame?: { date: Date; observer: ObserverGeo }
  /** The hour on the clock at the observer's place (0 up to 24), which decides how many windows are lit: see WindowLighting. Absent where it is not known. */
  localHour?: number
  /**
   * The Moon's disc over the Sun's, when the two are close enough to touch (see SolarEclipse). The Sun's
   * magnitude above is already the dimmed one: what the Moon leaves of the disc, which is what reaches
   * the observer. This tells the renderer how to cut the disc and when to show the corona.
   */
  eclipse?: SolarEclipseView & {
    /** The light the horizon keeps in each direction round it (see SolarEclipse.horizonShare). */
    horizonShare?: number[]
    /** The Moon's edge as the observer sees it, when the eclipse is close to total and the relief of the Moon has arrived (see LunarLimb). */
    limb?: LimbProfile
  }
}

/**
 * Renders the "decor" (sky, horizon, sun/moon/planets, stars) behind a sighting's 2D shape
 * layer — see SceneElement, which composites this underneath a transparent-background
 * <rr0-ufo>. A vertex-colored sky dome (now azimuth-aware, not just altitude-aware — see
 * skyColorForPosition), a flat haze-blended ground plane (an aeronautical horizon, not a literal
 * terrain), self-illuminated Sun/Moon/planet discs (no THREE.Light: astronomically the Sun isn't
 * "lit by" anything, and a self-illuminated MeshBasicMaterial disc is already visible without
 * one — see the milestone plan for why a real light is deliberately out of scope here), and a
 * real star field from a catalog once loaded.
 */
export class SceneRenderer {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  /** The observer's own phenomena, standing in the scene — see PhenomenonSystem and setPhenomena. */
  private readonly phenomena = new PhenomenonSystem(this.scene)
  /** The pictures of the place laid over it — see ReferenceSystem and setReferences. Loaded with the first picture: a scene that has none
   * never fetches what draws them. A picture whose bytes arrive after the frame was drawn asks for the frame again. */
  private references?: ReferenceSystem
  private referencesLoading?: Promise<ReferenceSystem>
  /** What the reader asked of the pictures before they were loaded: applied once they are. */
  private referencesShown = true
  private readonly referenceViews = new Map<string, ReferenceView>()
  private pendingReferences?: { references: SceneReference[], observerAt?: { lat: number; lng: number } }
  /** Where the timeline stood last, for pictures that follow it and have not arrived yet — see setReferencesTime. */
  private referenceClock?: ReferenceClock
  /** Told whenever a picture has arrived or could not be had — see SceneElement.REFERENCES_CHANGE_EVENT. */
  onReferencesSettled?: () => void

  /** Told whenever the bodies drawn without the model they name change — see BodySystem.modelFailures. */
  set onBodyModelFailures(listener: (failures: BodyModelFailure[]) => void) {
    this.bodySystem.onModelFailures = listener
  }

  /** Asks again for the bodies' models that could not be had and may come this time — see BodySystem.retryModels. */
  retryBodyModels(): void {
    this.bodySystem.retryModels()
  }

  private readonly camera: PerspectiveCamera

  /** Everything that is, physically, at infinity: the sky dome, the stars, the Sun/Moon/planets
   * and their glares, the compass ring. All of it is built on a shell of a few hundred units
   * around ITS OWN CENTRE, so that centre has to travel with the observer — otherwise an observer
   * high enough above the ground ends up OUTSIDE the shell, and since the sky sphere is drawn
   * BackSide-only and every star sits on a 850-unit sphere around the origin, both simply vanish:
   * Chiles-Whitted's own observers, at their DC-3's real 1500 m, were left with a pure black sky
   * (measured: not one lit pixel in the upper half of the canvas, against 583k at ground level).
   * The ground, terrain, decor and weather stay in world space, where they belong — from up there
   * they really are far below. */
  private readonly celestialGroup = new Group()

  private skyMesh?: Mesh
  /** The dome's own vertex-coloured material: the old colour table, shown until the scattered sky's
   * tables exist, and for good on a device that cannot build them. */
  private skyGradientMaterial?: MeshBasicMaterial
  /**
   * The sky drawn from scattered light — see ScatteredSky. Undefined on a device without float render
   * targets, where the gradient stays.
   */
  private scatteredSky?: ScatteredSky
  /** The astronomy last stated, for re-applying the sky's colours when the scattered sky reports new ones. */
  private lastAstronomy?: SceneAstronomy

  /** The Sun's altitude of the sky last set, which the public lamps on their photocell are switched by (see updateDecorLitState): undefined before any. */
  get sunAltitudeDeg(): number | undefined {
    return this.lastAstronomy?.sun.altitudeDeg
  }
  /** Set when the scattered sky has new colours or has become drawable; applied before the next draw. */
  private skyColoursStale = false
  private scatteredSkyFrameId: number | null = null
  /**
   * Until when the first frame waits for the scattered sky and the eye's adaptation to it — see
   * SKY_HOLD_MS. Null once anything has been drawn: the hold is for the arrival of a scene, never
   * for a sky that changes later.
   */
  private skyHoldUntilMs: number | null | undefined = undefined

  /**
   * Told when the scene's first frame starts and stops waiting to be whole — see sceneSettled —
   * so the element around it can say something is being computed rather than show an empty frame.
   */
  onFirstFrameHold?: (holding: boolean) => void

  /**
   * Whether everything the first frame's sky is made of can be shown whole: the scattered sky and
   * the eye's adaptation to it, and an ice display if the sky has one. Each of these used to arrive
   * a second after the scene, visibly — a gradient replaced by the scattered sky, a grainy halo
   * sharpening round a Sun it did not seem centred on.
   */
  private firstFrameReady(): boolean {
    return (!this.scatteredSky || this.scatteredSky.ambient !== undefined) && !this.iceHalos?.awaitingFirstDisplay
  }

  /**
   * Whether the held first frame can be shown as it will stay: its sky (see firstFrameReady), the
   * ground, roads and models it was waiting for (see awaitArrival), and an eye adapted to all of it
   * — the eye's probe photographed since the last of them arrived, and measuring nothing new on it
   * (see measureSurroundings). Until then the eye's probe is photographed behind the loader, where
   * it used to be photographed on screen, one visible step at a time.
   *
   * Not "photographed at the scene as it now is": a scene loaded playing (the front page's carousel)
   * is a new version at every tick, and would never be.
   */
  private sceneSettled(): boolean {
    return this.firstFrameReady() && this.arrivalsPending === 0 && this.eyeSettledVersion >= this.lastArrivalVersion
  }

  /** How many of the things a held first frame waits for are still on their way — see awaitArrival. */
  private arrivalsPending = 0
  /** The scene version at which the eye last measured its surroundings and found nothing to adapt
   * to, -1 when its last measure moved it — see sceneSettled. */
  private eyeSettledVersion = -1
  /** The scene version when the hold started or the last thing it waited for arrived: the eye has to
   * have seen the scene since. */
  private lastArrivalVersion = 0

  /**
   * Has the first frame wait for `arrival` (a relief patch, the roads, a model), which then shows
   * with the scene instead of appearing in it a moment later. A frame already shown waits for
   * nothing: what arrives after it arrives in view, as it always did.
   *
   * @param patienceMs How long the frame waits for this one, if less than the whole hold: the roads
   *   of a place nobody archived come from a live service that answers in tens of seconds (see
   *   ArchivedRoadProvider), and a scene is not held that long for its streets.
   */
  private awaitArrival<T>(arrival: Promise<T>, patienceMs?: number): Promise<T> {
    if (this.skyHoldUntilMs === null) return arrival
    this.arrivalsPending++
    let counted = true
    const stopWaiting = () => {
      if (!counted) return
      counted = false
      this.arrivalsPending--
      // Whatever the arrival changed has been render()ed by now (the relief's build, loadDecorModel),
      // so a photograph at this version or after has it in.
      this.lastArrivalVersion = this.sceneVersion
      if (this.skyHoldUntilMs) this.redrawHeld()
    }
    const timer = patienceMs === undefined ? undefined : setTimeout(stopWaiting, patienceMs)
    // A frame held for something that is allowed to take longer than the hold itself is held that
    // long: the hold's own ceiling (SKY_HOLD_MS) is for a scene that never settles, not for ground
    // and roads that are on their way. Otherwise a slow tile server meant a scene shown bare at four
    // seconds and the ground arriving under it a moment after.
    if (patienceMs !== undefined) {
      this.arrivalDeadlineMs = Math.max(this.arrivalDeadlineMs, performance.now() + patienceMs)
      if (this.skyHoldUntilMs && this.arrivalDeadlineMs > this.skyHoldUntilMs) {
        this.skyHoldUntilMs = this.arrivalDeadlineMs
        setTimeout(() => this.render(), patienceMs + 20)
      }
    }
    return arrival.finally(() => {
      clearTimeout(timer)
      stopWaiting()
    })
  }

  /** How long a held frame waits for its roads — see awaitArrival. An archived square of ground is
   * two small files away; the live survey is not. */
  private static readonly ROADS_PATIENCE_MS = 4000
  /** How long a held frame waits for its relief and the photograph of the ground: tiles from servers
   * that answer in a second or two, and sometimes ten. Past this the scene is shown on the flat
   * ground, which it always falls back to. */
  private static readonly TERRAIN_PATIENCE_MS = 12000
  /** The latest moment a frame held for ground or roads has been promised to wait until — see awaitArrival. */
  private arrivalDeadlineMs = 0

  /** Asks the held frame to look again at whether it can be shown, WITHOUT counting as a change of
   * the scene (see render): what it was waiting for may have come to nothing, or to no change. */
  private redrawHeld(): void {
    this.frameDirty = true
    if (this.animationFrameId !== null || this.framesDriven || this.flushFrameId !== null) return
    this.flushFrameId = requestAnimationFrame(() => {
      this.flushFrameId = null
      this.drawIfDirty()
    })
  }

  /**
   * Holds the frames of a scene about to be loaded until it is whole, behind the loader — what the
   * element's very first scene does on its own (see setAstronomy), for the next one loaded into the
   * same element: the front page's carousel, a player switching observers. Until it is whole, the
   * last frame of the scene before stays on screen.
   *
   * @param arrival The recording itself when it is still being fetched: until it is here, the scene
   *   on show is the one before, however settled it looks.
   */
  holdForNewScene(arrival?: Promise<unknown>): void {
    this.surroundings = undefined
    this.scatteredSky?.resetSurroundings()
    this.startHold()
    if (arrival) void this.awaitArrival(arrival).catch(() => undefined)
  }

  private startHold(): void {
    // Not before a ground or roads fetch that began earlier has had the patience it was promised.
    this.skyHoldUntilMs = Math.max(performance.now() + SKY_HOLD_MS, this.arrivalDeadlineMs)
    this.eyeSettledVersion = -1
    this.lastArrivalVersion = this.sceneVersion + 1
    this.iceHalos?.setUrgent(true)
    this.skyGlow?.setWithheld(true)
    this.onFirstFrameHold?.(true)
    // The hold ends on its own even if the scene never settles (a context lost mid-build, a tile
    // server that does not answer).
    setTimeout(() => this.render(), SKY_HOLD_MS + 20)
  }
  private groundMesh?: Mesh
  /** Location-accurate relief+imagery patch built by setTerrainOrigin(), layered on top of the
   * flat groundMesh disc (which keeps rendering underneath/beyond it unconditionally — see
   * setTerrainOrigin's own doc comment for why that's the permanent fallback, not something this
   * replaces). Undefined until a real observer location resolves and the async build finishes. */
  private terrainMesh?: Mesh
  private terrainProviders: TerrainProviders
  /** Where the patch last ASKED FOR is centred: what decides whether the observer has driven far enough for another (see setTerrainOrigin). Not where the patch on screen is. */
  private terrainOrigin?: { lat: number; lng: number }
  /**
   * Where the patch ON SCREEN is centred, which is what places it: a patch is offset by the distance between its own origin and the observer, and
   * `terrainOrigin` is already the next one's from the moment it is asked for, a second or two before it arrives. Placing the patch standing by the origin
   * of the patch coming made the whole ground jump a hundred and fifty metres at every request (and back, when the new one landed and was placed right).
   */
  private terrainMeshOrigin?: { lat: number; lng: number }
  private terrainBuildToken = 0
  private terrainAttribution?: string
  /** The roads laid on the patch, and the credit their survey requires — see RoadSystem. */
  private roadSystem = new RoadSystem()
  /** The mesh of the place streamed instead of the relief and its imagery, when one is chosen (see setPlaceMesh). */
  private placeMesh?: PlaceMesh
  /** Where the place mesh was last laid on the relief, and whether it was laid with tiles still coming (see alignPlaceMesh). */
  private placeMeshAlignedAt?: { lat: number, lng: number, settled: boolean }
  private placeMeshObserver?: { lat: number, lng: number }
  private roadAttribution?: string
  /** The ways last fetched, and the place they were fetched for. A patch is rebuilt far more often
   * than a observer moves to another county, and Overpass is a free service answering in tens of
   * seconds: the same square of ground is asked for once. Laid round (lat, lng); asked `radiusM` round (askedLat, askedLng), which a patch a few
   * metres off did not ask again (see roadsServe). */
  private roadWays?: { lat: number; lng: number; radiusM: number; ways: RoadWay[]; askedLat?: number; askedLng?: number }
  /** What of the survey's roads is the decor's now (see setAdoptedRoads). */
  private adoptedWays: ReadonlySet<string> = new Set()
  /** The rivers, lakes and ponds laid on the patch, the module that draws them (loaded the first time a place has any, see buildWater), and their credit. */
  private waterSystem?: WaterSystem
  private waterSystemLoading?: Promise<WaterSystem>
  private waterAttribution?: string
  /** The water last fetched, and the place it was fetched for, as roadWays. */
  private waterSurfaces?: { lat: number; lng: number; radiusM: number; surfaces: WaterSurface[] }
  /** The crops standing round the patch and the module that draws them (loaded the first time a place has any, see buildCrops), and their credit. */
  private cropSystem?: CropSystem
  private cropSystemLoading?: Promise<CropSystem>
  private cropAttribution?: string
  /** The fields last fetched, the place and the year they were fetched for, as roadWays. */
  private cropFields?: { lat: number; lng: number; radiusM: number; year: number; fields: CropField[] }
  /** The tracks laid on the patch, loaded the first time a scene has any (see RailwaySystem), what they were laid from, and their credit. */
  private railwaySystem?: RailwaySystem
  private railwayDrapeToken = 0
  private railwayPreparing = false
  private railwayAttribution?: string
  private railwayLines?: { lat: number; lng: number; radiusM: number; lines: RailwayLine[] }
  /** The roads the recording itself states — held so a rebuilt patch can be re-draped with them. */
  private statedRoads: StatedRoad[] = []
  /** What an investigator drew over the place, and the module that draws it — loaded the first time
   * a recording carries any (see setTraces). */
  private traces: InvestigatorTrace[] = []
  private traceLabels: ReadonlyMap<string, string> = new Map()
  private tracesShown = true
  private traceSystem?: TraceSystem
  private traceSystemLoading?: Promise<void>
  private readonly traceResolution = new Vector2()
  /** Which catalogue resolves a recording's named 3D models — swappable exactly like the terrain's
   * own providers (see setDecorModelProvider), and built from the registry's first entry by
   * default so nothing has to configure it. */
  private decorModelProvider: DecorModelProvider = new ModelCatalogues()
  /** Bumped on every setDecor, so a model still being fetched for a decor list that has since been
   * replaced is dropped instead of being applied to a group that no longer exists. */
  private decorModelToken = 0
  /** The credit of every model actually SHOWING, keyed by decor id — read by the info panel, which
   * is the only thing that makes a licence a licence (see DataSource's own doc comment). Entries
   * appear as models land and disappear with the objects that named them. */
  private readonly decorModelCredits = new Map<string, DecorModelCredit>()
  /** The bodies of the interpretation being replayed, if one is — see setBodies. */
  /** Every light of what gives out light in the scene, but the sky's, the Sun's and the Moon's (see EmitterLights). */
  private readonly emitterLights = new EmitterLights(this.scene, () => this.relativeScale, {
    halfExtentM: SHADOW_HALF_EXTENT_M, depthHalfRangeM: SHADOW_DEPTH_HALF_RANGE_M, biasM: SHADOW_BIAS_M, normalBiasM: SHADOW_NORMAL_BIAS_M, mapSize: 1024
  })
  private readonly bodySystem = new BodySystem(ref => this.awaitArrival(this.loadBodyModel(ref)), () => this.render(), () => this.relativeScale,
    emitters => this.emitterLights.set("bodies", emitters))
  /** Where the frame bodies (and the decor) are placed in stands in the world this tick — the t=0
   * reference as seen from the observer, set by updateDecorAnchoring. */
  private bodyOrigin = { x: 0, z: 0 }
  private starTiers: StarTier[] = []
  private readonly bodyMeshes = new Map<string, Mesh | Sprite | Points>()
  /** Invisible (opacity 0), larger-than-the-real-disc proxies used only for pickBodyAt's hover/
   * click hit-testing — see BODY_HOVER_REACH_FIELD_FRACTION. Never rendered/visible, so this doesn't
   * change how anything looks, only how forgiving it is to point at. */
  private readonly hitAreas = new Map<string, Sprite>()
  /** Additive-blended glare halos — real ocular/lens dazzle around a very bright body, driven by
   * its true magnitude (see glareStrength in skyColors.ts). Only ever non-empty for the Sun,
   * a bright-enough Moon, or Venus at its historical brightest — everything else's glareStrength
   * is 0, so no sprite is built for it at all. */
  private readonly glareSprites = new Map<string, Veil>()
  /** The last decor list actually built — reference-checked in setDecor to skip a needless rebuild
   * (SceneElement calls setDecor every setAstronomy tick, same as setWeather/setTerrainOrigin,
   * but unlike weather's per-tick-resolved keyframe track, decor is a static list: the editor
   * always writes a fresh array on add/remove/edit, so reference equality alone is enough — no
   * per-tick allocation, unlike weatherEquals' field-by-field compare). */
  private decorObjects: DecorObject[] = []
  /** The terraces as placed at this instant, in the scene's frame: where ground is raised (see groundYUnder). */
  private terraces: { x: number, z: number, cos: number, sin: number, halfWidthM: number, halfLengthM: number, levelY: number, bankM: number }[] = []
  private readonly decorGroups = new Map<string, Group>()
  /** When each decor object that exists only for a while is there, ms from the recording's start, by id:
   * the aircraft a record of air traffic gives (see TrafficDecor). Outside its span an object is not
   * drawn, instead of standing frozen where its first or last position left it. Absent means always
   * there, which is what every object a recording states is. */
  private decorPresence: ReadonlyMap<string, { fromMs: number; untilMs: number }> = new Map()
  /** Where the Sun stands for each decor object that flies, by id — see setDecorSunlight. */
  private decorSunlight: ReadonlyMap<string, DecorSunlight> = new Map()
  /**
   * The model of an aircraft of the record of air traffic is fetched only when it is near enough for its shape to be seen: further off it is a few
   * pixels, and the built-in shape and its lamps say all there is to see. That is a distance in proportion to its length: within 133 times it
   * (5 km for an A320, 10 km for an A380) an aircraft spans some twenty pixels or more in a frame 60 degrees across. What waits for it is here,
   * by id; what has been fetched stays (an aircraft that has gone out again is not unloaded, to be fetched anew when it comes back).
   */
  private static readonly TRAFFIC_MODEL_RANGE_PER_METRE = 133
  /** The length of the aircraft a range is worked out for when the object does not say, m: an A320's. */
  private static readonly TRAFFIC_MODEL_DEFAULT_LENGTH_M = 37.6
  private static trafficModelRangeM(object: DecorObject): number {
    return (object.sizeM?.lengthM ?? SceneRenderer.TRAFFIC_MODEL_DEFAULT_LENGTH_M) * SceneRenderer.TRAFFIC_MODEL_RANGE_PER_METRE
  }
  private readonly pendingTrafficModels = new Map<string, DecorObject>()
  /** The trails the aircraft of a record leave, and what draws them: brought in with the first trail, never for a scene without one. */
  private contrails: readonly ContrailTrail[] = []
  private contrailSystem?: ContrailSystem
  private contrailSystemLoading?: Promise<void>
  /** The events of the sky the recording states, drawn by the kinds of the registry (see setSkyEvents). */
  private skyEventsStated?: SkyEventsJson
  /** The real instant the recording starts at, which the instant of a tick is counted from; undefined for a recording with no date. */
  private skyEventsStart?: Date
  /** Each kind of event of the sky the scene has had an event of: its events, and its drawing once its code has come. */
  private readonly skyEventLayers = new Map<string, { kind: SkyEventKind, events: readonly SkyEventJson[], simulation?: SkyEventSimulation, loading?: Promise<void> }>()
  /** The beams each kind of event of the sky lights the clouds with from below (see SkyEventFrame.lightClouds), by kind. */
  private readonly skyEventCloudLights = new Map<string, readonly SkyEventCloudLight[]>()
  /** Where the Sun stands for each trail, by the id of its aircraft — see setContrailSunlight. */
  private contrailSunlight: ReadonlyMap<string, DecorSunlight> = new Map()
  /** The Sun's beam on the ground the scene stands on, per channel, in the units of its lights: what the scene's own
   * directional light already gives every object. Zero when the light is the Moon's, or when no light is on. */
  private sceneSunBeam: [number, number, number] = [0, 0, 0]
  /** Last anchoring inputs, retained because terrain arrives asynchronously. Once it does, the
   * camera and every object must be placed again against the real mesh rather than the flat
   * fallback they were initially shown on. */
  private decorReferencePose?: ObserverPose
  private decorCurrentPose?: ObserverPose
  private decorTime = 0
  /** The real shadow-casting light standing in for whichever of the Sun/Moon is actually up (see
   * updateCelestialLight) — only one at a time, matching how real moonlight is only ever visible
   * when the (far brighter) Sun isn't: no real scene needs both casting shadows simultaneously.
   * `castShadow` is toggled off whenever there's no decor at all (nothing to receive/cast a real
   * shadow), so a plain sighting with no decor pays no shadow-map render cost. */
  private readonly celestialLight = new DirectionalLight(0xffffff, 0)
  /** DirectionalLight.target must itself be in the scene graph for Three.js to keep its
   * matrixWorld current — see updateCelestialLight, which points the light at the observer's own
   * position (this target sits fixed at the origin) from whichever direction the Sun/Moon
   * currently sits at, mirroring how setBodyMesh places the body meshes themselves. */
  private readonly celestialLightTarget = new Object3D()
  /** Soft, non-shadow-casting ambient fill (sky color above / ground-reflected color below) so
   * decor's shadowed side doesn't read as pure black — real skylight does exactly this job for a
   * real observer. Color/intensity driven by the same sky/ground colors setAstronomy already
   * computes for the sky dome and flat ground disc (see updateCelestialLight). */
  private readonly skyLight = new HemisphereLight(0xffffff, 0x000000, 0)
  /** One real PointLight per currently-lit streetlight decor object, keyed by DecorObject.id —
   * see setDecor's own streetlight branch. Vehicle headlights deliberately do NOT get a real
   * light of their own (only "artificiels: lampadaires" was asked for) — they stay a purely
   * visual emissive color, same as before. */
  private readonly streetlightLights = new Map<string, PointLight>()
  /** The beams of the vehicles: loaded when a scene has one (see loadHeadlights), and not before. */
  private headlightSystem?: HeadlightSystem
  private headlightLoading?: Promise<void>
  /** How each decor vehicle's lights are set, as the last tick resolved them (see aimBeams). */
  private readonly headlightSettings = new Map<string, HeadlightMode>()
  /** How the observer's own vehicle's lights are set, and which way it is going: from the recording (see setObserverHeadlights). */
  private observerHeadlights?: { setting: HeadlightMode | "auto", headingDeg: number }
  private compassSprites: Sprite[] = []
  private showCompass = false
  /** See setCompassForced's own doc comment. */
  private compassForced = false
  private animationFrameId: number | null = null
  /** How many device pixels the scene is drawn at — see AdaptiveResolution and applyPixelRatio. */
  private readonly resolution: AdaptiveResolution
  /** The canvas's own size in CSS pixels, as last told by resize(): what a change of ratio reapplies. */
  private readonly cssSize = { width: 1, height: 1 }
  /** Whether a frame has been asked for since the last one drawn — see render(). */
  private frameDirty = false
  /** The one-shot frame request that draws a dirty frame while no loop is running — see render(). */
  private flushFrameId: number | null = null
  /** Whether a caller advances the frames itself while the animations run — see setAnimationsRunning. */
  private framesDriven = false
  private playbackQueue?: PlaybackQueue
  /** The clock of the previous animation frame, for the animations' own time step — see frame(). */
  private lastFrameTimeMs: number | undefined
  private readonly raycaster = new Raycaster()

  private weather: Weather = DEFAULT_WEATHER
  /** The cloud-layer shell (see buildCloudMaterial) — undefined whenever weather.cloudCover is 0. */
  /** The observer's own height above the ground, as last set by setObserverPose — the cloud deck is
   * the one thing that needs it beyond the camera itself (see cloudLayerOffset). */
  private observerElevationM = 0
  /**
   * The ground's own height above sea level where the observer stands, from the terrain patch's
   * elevation source — zero until one has answered, or where there is no patch at all. The scene is
   * drawn relative to the ground and never needed it; the scattered sky does, because the air above
   * Socorro's 1 400 m mesa is a sixth thinner than the air above the sea.
   */
  private siteElevationM = 0
  /** The air between the eye and the scene, from the weather of this instant — see AerialFog. */
  private air = new AerialPerspective()
  /** Radius the ground disc was last built at — compared against groundRadiusFor on every pose so
   * a climb rebuilds it, and only a climb does. */
  private groundRadius = GROUND_RADIUS
  /** Radius the terrain patch was last built at, so a real change of altitude refetches it at the
   * span the observer can now see, while a small drift doesn't. */
  private terrainRadius = GROUND_RADIUS
  /** Volumes by default: the flat surface deck is the lightweight option a page asks for, not what
   * a reader gets. A recording written before there were layers (Valensole: cover, base and darkness
   * from ERA5, no cloudLayers) is drawn as volumes too, resolveCloudLayers adapting its fields. */
  private cloudRendering: CloudRendering = "volume"
  private layeredClouds?: LayeredCloudSystem
  private cloudLayerOffsetsM: Record<string, { x: number; z: number }> = {}
  private cloudAgeS = 0
  private readonly cloudOffsetM = new Vector3()
  private readonly cloudFieldOffset = new Vector3()
  private cloudMesh?: Mesh
  /** The ICE deck, drawn separately from the water one and never mixed with it: it sits at its own
   * height, it is translucent, and it must not take part in occlusion — a cirrus veil hides nothing
   * (see buildCirrus). */
  private cirrusMesh?: Mesh
  private cirrusMaterial?: ShaderMaterial
  private cirrusUniforms?: CloudUniforms
  private cloudMaterial?: ShaderMaterial
  private cloudUniforms?: CloudUniforms
  private precipitationPoints?: Points
  /** Direct reference into precipitationPoints' own position BufferAttribute array — mutated in
   * place every frame (see updatePrecipitation), never reallocated, matching the star field's own
   * zero-per-frame-allocation discipline. */
  private precipitationPositions?: Float32Array
  /** Per-particle random phase offset (seeded, built alongside precipitationPositions) driving
   * snow's wobble term in updatePrecipitation — without a per-particle offset every flake would
   * wobble in lockstep, reading as one rigid sheet oscillating rather than independent flakes. */
  private precipitationPhase?: Float32Array
  /** Per-particle fall-speed multiplier (seeded, built alongside precipitationPositions) — real
   * snowflakes vary noticeably in size and therefore fall speed, unlike a uniform sheet all dropping
   * at the exact same rate; ±30% jitter around config.fallSpeedMPerS keeps that visible. */
  private precipitationSpeedJitter?: Float32Array
  /** Per-particle wobble frequency/amplitude multipliers (seeded, built alongside
   * precipitationPositions) — a phase offset alone only shifts *when* in the cycle each flake is,
   * every flake still traces the exact same sine shape just time-shifted, which reads as
   * suspiciously uniform ("they all do the same move"). Varying the frequency and amplitude
   * per-particle too makes each flake's own flutter path genuinely different, not just offset. */
  private precipitationWobbleFreqJitter?: Float32Array
  private precipitationWobbleAmpJitter?: Float32Array
  /** Per-particle countdown (seconds remaining) for hail's brief post-impact hop — 0 means "falling
   * normally, not currently bouncing". Only hail uses this (see updatePrecipitation's own comment on
   * why a bounce doesn't make sense for rain/snow); allocated for every CPU type regardless, same as
   * the other jitter arrays, since a type switch reuses the same pool/build path. */
  private precipitationBounceRemaining?: Float32Array
  /** The height/duration actually used by a hailstone's *current* bounce (see
   * precipitationBounceRemaining) — deliberately re-rolled with `Math.random()` fresh each time a
   * bounce starts (not a fixed per-particle-slot value like the other jitter arrays above), so two
   * consecutive impacts from the *same* pool slot don't repeat the identical hop — every individual
   * bounce is its own random event, not just every particle. Allocated lazily alongside
   * precipitationBounceRemaining but only ever written at the moment a bounce begins. */
  private precipitationBounceHeight?: Float32Array
  private precipitationBounceDuration?: Float32Array
  /** Horizontal scatter velocity (m/s) for the hailstone's *current* bounce — same "rolled fresh at
   * impact, not a fixed per-slot jitter" reasoning as precipitationBounceHeight/Duration. Without
   * this a bounce only drifted sideways as far as wind pushed it during its brief hop, landing right
   * back where it started under no-wind conditions — real stones scatter outward from where they
   * struck regardless of wind. */
  private precipitationBounceVelX?: Float32Array
  private precipitationBounceVelZ?: Float32Array
  /** The live CPU snow/hail material's own uniforms — kept so updatePrecipitation can refresh
   * uHazeColor every frame (the sky's own color changes continuously through a sighting's time of
   * day) without needing to reach into precipitationPoints.material and re-cast it each time. */
  private precipitationUniforms?: CpuPrecipitationUniforms
  /** GPU shader-based rain — see RainSystem.ts's own doc comment for why rain gets a separate system
   * from the CPU snow/hail pool above. Undefined whenever precipitationType isn't "rain". */
  private rainSystem?: RainSystem
  /** Ground-splash ring pool for rain impacts — see RAIN_SPLASH_POOL_SIZE's own comment for why
   * this is a separate CPU-driven approximation rather than tracking RainSystem's own GPU-computed
   * drop positions. Built/disposed in lockstep with rainSystem itself (buildRain/disposeRain), so
   * it's undefined exactly whenever rainSystem is. */
  private rainSplashSystem?: RainSplashSystem
  /** Scratch vector reused every updateRain call (avoids a per-frame allocation) — holds the
   * camera's current look direction, used to detect how steeply the observer is looking up/down. */
  private readonly rainCameraDirection = new Vector3()
  private rainLastVerticalFacing = -1
  private readonly rainViewportSize = new Vector2()
  private lightningArmed = false
  /** The storm's flashes, on the recording's clock — see setLightning. */
  private lightningFlashes: readonly LightningFlash[] = []
  /** How much flash light the scene is under right now, 0 when none: added to the clouds' ambient
   * light by updateCloudLighting, and to the sky and the lights by updateLightning. */
  private lightningLevel = 0
  private lightningBolt?: LightningBolt
  /** The light a flash throws from where it struck, so the ground and the decor face it. */
  private readonly lightningLight = new DirectionalLight(0xffffff, 0)
  /** The real (non-flashing) fog color from the most recent setAstronomy() tick — what
   * updateLightning lerps away from/restores to, since a flash must revert exactly to "whatever
   * the sky actually looks like right now", not a hardcoded color, and the RAF loop driving the
   * flash runs independently of (usually faster than) setAstronomy's own per-playback-tick calls. */
  private baseFogColor: [number, number, number] = [0, 0, 0]
  /** Last real sun position from setAstronomy — lets a freshly rebuilt cloud pool (buildClouds,
   * triggered by setWeather, which setAstronomy is NOT called from) seed its lighting uniforms
   * immediately instead of sitting at buildCloudMaterial's arbitrary construction defaults (sunlight
   * from straight up) until the next real setAstronomy tick. The old flat-tinted sprites didn't need
   * this — their construction default (plain white) was already close to CLOUD_LIGHT_COLOR — but a
   * real directional-lit material looks visibly wrong from an arbitrary default. */
  private lastSunPosition?: HorizontalPosition
  /** The Sun's dazzle (see LensFlareEffect.ts), built lazily by setBodyMesh("sun", ...) the first time the Sun is actually visible —
   * same always-on spirit as setGlare's own halo: an eye is dazzled as a lens is. Once built,
   * stays built (just hidden via updateLensFlarePosition whenever the Sun isn't visible) rather
   * than being torn down and rebuilt on every horizon crossing. */
  private lensFlare?: LensFlareSystem
  /** How much of the Sun's disc is clear of the ground, the terrain and any building, 0 to 1 — see
   * sunVisibleFraction. */
  private sunUnhiddenFraction = 1
  /** The Sun's current world position/visibility, as last set by setBodyMesh("sun", ...) — what
   * updateLensFlarePosition projects to screen space every render(). Kept separately from
   * bodyMeshes.get("sun") since the flare only needs the position, not the mesh itself. */
  private readonly sunWorldPosition = new Vector3()
  private sunVisible = false
  /** Scratch vector reused every updateLensFlarePosition call (avoids a per-frame allocation) —
   * first holds the Sun's camera-space position (to test it's in front of the camera), then gets
   * overwritten with its projected NDC screen position once that test passes. */
  private readonly lensFlareScratch = new Vector3()
  /** Dedicated raycaster for isSunOccluded — separate from the hover/click `raycaster` above
   * (pickBodyAt) since both could in principle be mid-use the same render() call, and reusing one
   * instance across two independent purposes would just invite a subtle future bug for no real
   * gain (raycasters are cheap to own one of each). */
  private readonly occluders = new OcclusionCandidates()
  private readonly sunOcclusionRaycaster = new Raycaster()
  /** Scratch vector reused every isSunOccluded call — the camera->Sun ray direction, avoiding a
   * per-frame allocation (same discipline as lensFlareScratch). */
  private readonly sunOcclusionDirectionScratch = new Vector3()
  /** Two more scratch vectors, for stepping across the Sun's disc — see sunVisibleFraction. */
  private readonly sunOcclusionRightScratch = new Vector3()
  private readonly sunOcclusionUpScratch = new Vector3()
  /** Dedicated raycaster for isScreenPointOccluded — same "don't share a raycaster across
   * independent purposes" reasoning as sunOcclusionRaycaster above. */
  private readonly ufoOcclusionRaycaster = new Raycaster()
  /** How this recording's own instrument maps a direction onto its image — see Instrument.ts. A
   * lens photographs `tan θ`, which three.js's camera does natively; an eye perceives `θ`, which
   * needs the resampling pass below. */
  private projectionKind: ProjectionKind = "rectilinear"
  /** How many spikes the instrument's aperture puts on a bright light — see setInstrument. */
  private starPoints = 0
  /** The named stars above the horizon and bright enough to be drawn right now, with the direction
   * they are drawn in — rebuilt with the star field itself, since it is the same sky. Only 499
   * stars are named at all (see brightStarCatalog), so this is a few hundred entries at most and
   * a linear scan over it costs nothing on a pointer move. */
  private namedStars: { star: BrightStar; direction: Vector3; altitudeDeg: number }[] = []
  /** Built on first equidistant frame and kept — a render target is not worth allocating for a
   * recording made through a lens, which is most of them once real photographs are in. */
  private equidistantPass?: EquidistantProjectionPass
  /** Built the first time a lens is stopped somewhere that actually blurs something — see
   * setLensOptics. An eye never builds one. */
  private depthOfFieldPass?: DepthOfFieldPass
  /** The frame no lens reshapes or blurs — see FinishPass. */
  private finishPass?: FinishPass
  /** The ghosts of the instrument's lens, laid over every picture it takes — see setLensGhosts. */
  private ghostPass?: GhostPass
  private ghostOptics: LensOptics = LensGhosts.NONE
  /** The film a long pose is added up on — built the first time a recording states an exposure long
   * enough for the sky to move a pixel, which is a rare and deliberate thing (see ExposureAccumulation). */
  private exposureAccumulation?: ExposureAccumulation
  /** How this frame is to be drawn: one instant, or several added together. Set by setExposure and
   * consulted by render(), so that EVERY repaint of the scene — a hover, a resize, a seek — shows
   * the same photograph, rather than the accumulated one flickering back to a snapshot whenever
   * something other than the playhead asked for a frame. */
  private exposureInstants = 1
  /** Whether this scene draws its frames as a pose rather than as an instant — see setExposure. */
  private get developingExposure(): boolean {
    // A thermal sensor integrates for a few milliseconds whatever its video's frame rate: its frames are instants (see ThermalPass).
    return this.exposureInstants > 1 && this.exposureInstantAt !== undefined && this.medium?.kind !== "thermal"
  }

  /** How long one animation frame may spend adding instants to the film. Long enough to make real
   * progress (a sky rebuild is about 8 ms, so this is one or two of them), short enough that the
   * frame it borrows is not one the observer notices. */
  private static readonly EXPOSURE_BUDGET_MS = 12

  /**
   * How many instants one frame may add to the film, by the size of the picture.
   *
   * The budget above is main-thread time, and an instant costs the main thread a fifth of a
   * millisecond: sixty of them fitted the budget, and each was a full-size drawing queued for the
   * graphics card — a second of its time per frame at Retina hero size, which is what held the
   * airliner demo at seven frames a second whatever the thread was doing. Three instants of a
   * 2.7-megapixel picture, thirty of a small card's.
   */
  private static exposureInstantsPerFrame(pixels: number): number {
    return Math.max(3, Math.round(6e6 / Math.max(1, pixels)))
  }
  /** The frame request developing the pose, if one is in flight — see startExposure. */
  private exposureFrameId: number | null = null
  /** How many instants of the pose are already on the film. */
  private exposureInstantsDone = 0
  /** Applies the scene's own state at instant `index` of the pose. Held rather than passed because
   * render() is called from everywhere and has to be able to redraw the whole exposure on its own —
   * only SceneElement knows what the sky looked like at each instant (see its updateAstronomy). */
  private exposureInstantAt?: (index: number) => void
  /** True while the instants of one exposure are being restated, so the dozen setters each of them
   * touches do not each repaint: a pose of 40 instants would otherwise cost hundreds of frames. */
  private restatingExposure = false
  /** The lens this scene is being drawn through, or undefined for an eye and for any camera whose
   * own settings leave everything sharp. */
  private lensOptics?: { focalLengthMm: number; fNumber: number; focusDistance: number; frameHeightMm: number }
  /** Magnitudes deeper (or shallower) than an eye that this recording's own optics reach — see
   * setInstrumentGain. Zero until told otherwise, which is an eye, which is what a recording that
   * says nothing was made with. */
  private instrumentMagnitudeGain = 0
  /** See setLightPollution. */
  private lightPollution?: number
  /** Which way the towns lie round the place, as the recording maps it (see setLightPollutionAround), and its spread over this figure. */
  private lightPollutionAround?: LightPollutionAroundJson
  private townsAround?: LightPollutionAround
  /** The shower falling in this sky, if any — see MeteorSystem. Built once and kept: an empty
   * shower draws nothing, so there is no reason to tear it down between recordings. */
  private meteorSystem?: MeteorSystem
  /** The comet's tail, if this sky has ever had one — built once and kept, like the meteors. */
  private cometTail?: CometTail
  /** The satellites standing in this sky, if the recording's date has element sets — see
   * setSatellites. Built on first use and kept. */
  private satelliteField?: SatelliteField
  /** What ice crystals did to the light of the Sun or Moon — see IceHaloEffect. */
  private iceHalos?: IceHaloEffect
  /** The aureole and corona round the Moon — see SourceDiffraction. */
  private lunarDiffraction?: SourceDiffraction
  /** The cut the Moon makes in the Sun's disc, and the corona seen when it is whole (see EclipsedSun). */
  private readonly eclipsedSun = new EclipsedSun()
  /**
   * Where the two discs of an eclipse are drawn, for telling them apart under the pointer: the Moon's
   * disc is over the Sun's, and the hit areas of the two bodies are far larger than either and lie on
   * one another, so it is the discs' own geometry that says which one is pointed at. Undefined out of
   * an eclipse (see placeEclipse).
   */
  private eclipseDiscs?: EclipseDiscs
  private solarCorona?: SolarCorona
  /** The beam's share the Moon leaves, and the Sun's disc radiance in the scene's units: what the corona is a millionth of. */
  private sunBeamFraction = 1
  private sunDiscRadiance: [number, number, number] = [0, 0, 0]
  /** What the Moon's glow was last worked out for, so it is only worked out again when that changes. */
  private lunarDiffractionKey = ""
  /** What falling water did to it — see RainbowEffect. The two are independent and a sky may
   * honestly show both: a shower under a cirrus veil is an ordinary afternoon. */
  private rainbow?: RainbowEffect
  /** The Milky Way and the zodiacal light standing in it — see SkyGlowEffect. Built once and
   * kept, like the bows: the maps behind it are the same for every sky there has ever been. */
  private skyGlow?: SkyGlowEffect
  /** The body-mesh key of the comet currently drawn, so buildPlanets' own sweep can be told to
   * leave it alone and so a change of apparition takes the old one down. */
  private cometKey?: string
  /** The body-mesh keys of the novae currently drawn — seeded into buildPlanets' sweep for the same
   * reason as the comet's. */
  private novaKeys = new Set<string>()
  constructor(
    canvas: HTMLCanvasElement,
    terrainProviders: TerrainProviders = defaultTerrainProviders()
  ) {
    // Before any material is compiled: the leaves of a tree stay as covered afar as up close.
    CutoutCoverage.install()
    // And no material writes more than the picture holds, nor "not a number" (see FiniteLight).
    FiniteLight.install()
    // Lines of sight through the decor at every frame: through a tree of its triangles, not each of them (see MeshRaycast).
    MeshRaycast.install()
    this.renderer = new WebGLRenderer({ canvas, antialias: true })
    // The display's own ratio at most, and less while the frames are late — see AdaptiveResolution.
    this.resolution = new AdaptiveResolution(Math.min(window.devicePixelRatio || 1, 2), this.renderer.getContext())
    this.renderer.setPixelRatio(this.resolution.pixelRatio)
    // What a window's glass gives back is cut to that window (see SceneRenderer.throughPane): only those materials carry planes.
    this.renderer.localClippingEnabled = true
    this.renderer.shadowMap.enabled = true
    // PCFSoftShadowMap (this project's original choice) is no longer its own WebGL shadow
    // algorithm in this three.js version (^0.185) — WebGLRenderer silently substitutes
    // PCFShadowMap for it anyway and logs a deprecation warning; setting it directly here gets
    // the identical rendered result without that warning.
    this.renderer.shadowMap.type = PCFShadowMap
    this.camera = new PerspectiveCamera(60, canvas.width / Math.max(canvas.height, 1), 0.1, SKY_RADIUS * 1.2)
    this.camera.position.set(0, 1.6, 0)
    this.terrainProviders = terrainProviders

    // Shadow camera frustum sized around where decor/terrain relief actually sit (a sighting's
    // own local area, at most a couple hundred meters out — see DecorObject.eastM/northM's own
    // doc comment), not the full ~900-unit sky radius: a tighter box means more shadow-map texels
    // per real meter, i.e. crisper shadow edges for the same mapSize. near/far instead DO need to
    // span the light's own placement distance (up to BODY_PLACEMENT_RADIUS, ~850) down to just
    // past the origin, since celestialLight.position sits at the real Sun/Moon distance away.
    this.celestialLight.shadow.mapSize.set(1024, 1024)
    this.celestialLight.shadow.camera.left = -SHADOW_HALF_EXTENT_M
    this.celestialLight.shadow.camera.right = SHADOW_HALF_EXTENT_M
    this.celestialLight.shadow.camera.top = SHADOW_HALF_EXTENT_M
    this.celestialLight.shadow.camera.bottom = -SHADOW_HALF_EXTENT_M
    // Depth only as deep as what can cast or receive: the box above, seen from the light's own
    // distance. The bias below is a fraction of THIS range, and over the thousand metres it used to
    // span, -0.0015 was a metre and a half along the light: under a low sun every shadow started a
    // metre past what cast it — a tyre's a hand-span from the tyre, a craft's a metre from the craft.
    this.celestialLight.shadow.camera.near = BODY_PLACEMENT_RADIUS - SHADOW_DEPTH_HALF_RANGE_M
    this.celestialLight.shadow.camera.far = BODY_PLACEMENT_RADIUS + SHADOW_DEPTH_HALF_RANGE_M
    // A few centimetres of depth, and a few along the surface's own normal: what keeps a surface
    // from shadowing itself in stripes (acne) without detaching a shadow from its caster.
    this.celestialLight.shadow.bias = -SHADOW_BIAS_M / (2 * SHADOW_DEPTH_HALF_RANGE_M)
    this.celestialLight.shadow.normalBias = SHADOW_NORMAL_BIAS_M
    this.celestialLight.target = this.celestialLightTarget
    this.lightningLight.color.copy(LIGHTNING_COLOR)
    this.scene.add(this.celestialLight, this.celestialLightTarget, this.skyLight, this.lightningLight)
    this.scene.add(this.celestialGroup)
    this.scene.add(this.bodySystem.group)
    this.scene.add(this.roadSystem.group)
    // The paint of the roads comes a moment after them, from code fetched when there is a road to paint: a new program to compile, and a picture to draw again.
    this.roadSystem.onMarkings = () => {
      this.compileGroundChange(this.roadSystem.group)
      this.render()
    }
    const scatteredSky = new ScatteredSky(this.renderer, () => {
      this.skyColoursStale = true
      this.render()
    })
    if (scatteredSky.supported) this.scatteredSky = scatteredSky
    else scatteredSky.dispose()
  }

  /** Verbatim attribution text required by the currently active imagery provider's license, once a
   * real terrain patch has been built — undefined until then (see setTerrainOrigin). */
  get currentTerrainAttribution(): string | undefined {
    const mesh = this.placeMesh && this.placeMeshAlignedAt ? this.placeMesh.attribution() : undefined
    return mesh ? (this.terrainAttribution ? `${mesh}; ${this.terrainAttribution}` : mesh) : this.terrainAttribution
  }

  /**
   * Draws the place as `mesh` streams it instead of the relief and its imagery (see PlaceMeshProvider), or as before with none. The
   * relief is still built and still what everything stands on: only its surfaces are hidden while the mesh is shown (see
   * showProceduralGround), and they come back as they were when it is taken away or refused.
   */
  setPlaceMesh(mesh: PlaceMesh | undefined): void {
    if (this.placeMesh === mesh) return
    if (this.placeMesh) {
      this.scene.remove(this.placeMesh.group)
      this.placeMesh.dispose()
    }
    this.placeMesh = mesh
    this.placeMeshAlignedAt = undefined
    if (mesh) {
      this.scene.add(mesh.group)
      mesh.onChange(() => {
        if (this.placeMesh === mesh) this.render()
      })
      mesh.onError(error => {
        console.warn("The mesh of the place was refused:", error.message)
        if (this.placeMesh === mesh) this.setPlaceMesh(undefined)
      })
      if (this.placeMeshObserver) mesh.placeAt(this.placeMeshObserver.lat, this.placeMeshObserver.lng)
    }
    this.showProceduralGround(true)
    if (this.placeMeshHiddenSurveys.size > 0) this.reanchorDecor()
    else this.render()
  }

  /**
   * Lays the place mesh so that its ground under the observer is the relief's there (see PlaceMesh.groundUnderObserver): again when
   * the observer has moved a few metres, and until the tiles under them have stopped coming (a coarser tile has its ground metres off).
   */
  private alignPlaceMesh(): void {
    const mesh = this.placeMesh
    const observer = this.placeMeshObserver
    if (!mesh || !observer) return
    const last = this.placeMeshAlignedAt
    const moved = last ? Math.hypot(geoToLocalMeters(observer.lat, observer.lng, last.lat, last.lng).x, geoToLocalMeters(observer.lat, observer.lng, last.lat, last.lng).z) : Infinity
    if (last && last.settled && moved < SceneRenderer.PLACE_MESH_REALIGN_M) return
    // The mesh's heights are over the ellipsoid, the relief's over the geoid: the ground under the observer is expected at the relief's
    // own height there, give or take the geoid's undulation (within a hundred metres everywhere on Earth).
    const reliefY = this.groundYUnder(0, 0)
    const expectedM = this.siteElevationM + reliefY
    const ground = mesh.groundUnderObserver(expectedM, SceneRenderer.PLACE_MESH_GEOID_TOLERANCE_M)
    if (ground === undefined) {
      // Until then, laid as if the geoid were the ellipsoid: near enough for the tiles the camera needs to be chosen and come.
      if (!last) mesh.alignTo(reliefY - expectedM)
      return
    }
    mesh.alignTo(reliefY - ground)
    const shownBefore = last !== undefined
    this.placeMeshAlignedAt = { lat: observer.lat, lng: observer.lng, settled: !mesh.loading }
    this.showProceduralGround(false)
    if (!shownBefore && this.placeMeshHiddenSurveys.size > 0) this.reanchorDecor()
  }

  private static readonly PLACE_MESH_REALIGN_M = 5
  /** How far the geoid is from the ellipsoid at most (−106 to +85 m), with a margin. */
  private static readonly PLACE_MESH_GEOID_TOLERANCE_M = 150

  /** The surfaces of the relief, its imagery and what is laid on it, which the place mesh replaces while it is shown. */
  private showProceduralGround(visible: boolean): void {
    for (const mesh of [this.terrainMesh, this.farRing?.mesh, this.lookPatch?.mesh, this.fadingTerrain?.mesh, this.groundMesh]) {
      if (mesh) mesh.visible = visible
    }
    this.roadSystem.group.visible = visible
    if (this.waterSystem) this.waterSystem.group.visible = visible
    if (this.railwaySystem) this.railwaySystem.group.visible = visible
    if (this.cropSystem) this.cropSystem.group.visible = visible
  }

  /** The same, for the roads drawn on that patch — and it carries more than a licence: it is where
   * a reader is told that the roads they are looking at are a survey of TODAY, not of the day the
   * account is about (see RoadProvider.contemporary). Undefined while no road has been drawn. */
  get currentRoadAttribution(): string | undefined {
    return this.roadAttribution
  }

  /** The same, for the water drawn on that patch. Undefined while none has been drawn. */
  get currentWaterAttribution(): string | undefined {
    return this.waterAttribution
  }

  /** The same, for the railways drawn on that patch. Undefined while none has been drawn. */
  get currentRailwayAttribution(): string | undefined {
    return this.railwayAttribution
  }

  /** The same, for the crops drawn on that patch. Undefined while none has been drawn. */
  get currentCropAttribution(): string | undefined {
    return this.cropAttribution
  }

  resize(width: number, height: number): void {
    this.cssSize.width = width
    this.cssSize.height = height
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / Math.max(height, 1)
    this.camera.updateProjectionMatrix()
    // The bodies are sized in pixels of the picture (see setBodies): stood while the element was still
    // hidden, one pixel tall, a speck "2.5 pixels wide" was a pale disc over half the sky until the next tick.
    if (this.lastBodies) this.setBodies(...this.lastBodies)
    this.render()
  }
  /** What setBodies was last given, to stand them again at a new size of the picture — see resize. */
  private lastBodies?: Parameters<SceneRenderer["setBodies"]>

  /** Move the sampled cloud field, in world metres, without rebuilding either deck. */
  setCloudRendering(mode: CloudRendering): void {
    if (mode === this.cloudRendering) return
    this.cloudTransmissionMemo.clear()
    this.cloudRendering = mode
    this.layeredClouds?.dispose()
    this.layeredClouds = undefined
    this.buildClouds()
    this.buildCirrus()
    this.render()
  }

  /** ageS: the seconds since the recording's start, over which the clouds have changed as well as moved (see VolumetricCloudLayer.setAge). */
  setCloudOffset(offsetM: { x: number; z: number }, layersM: Record<string, { x: number; z: number }> = {}, ageS = 0): void {
    this.cloudOffsetM.set(offsetM.x, 0, offsetM.z)
    this.cloudLayerOffsetsM = layersM
    this.cloudAgeS = ageS
    this.layeredClouds?.setOffsets(offsetM, layersM, ageS)
    this.cloudFieldOffset.set(offsetM.x * CLOUD_UNITS_PER_METRE, 0, offsetM.z * CLOUD_UNITS_PER_METRE)
    for (const uniforms of [this.cloudUniforms, this.cirrusUniforms]) {
      uniforms?.fieldOffset.value.copy(this.cloudFieldOffset)
    }
    this.iceHalos?.setCloudOffset(this.layeredClouds?.cirrusMask?.offset ?? this.cloudFieldOffset)
  }

  /** Orients the camera to the observer's current heading/pitch/field of view — turning the
   * observer's head changes what part of the (fixed, real-world-positioned) sky is in view, it
   * never moves any of the sky/star/body positions themselves. `elevationM` nudges the camera's
   * own world-space height, since a observer standing higher up plausibly sees a lower horizon.
   * `headingDeg` undefined (unknown heading) leaves the camera's current yaw untouched rather
   * than snapping it to a default. */
  setObserverPose(pose: ObserverPose): void {
    this.updateLookPatch(pose)
    // YXZ, so the third component is a rotation about the camera's OWN forward axis once heading
    // and pitch have aimed it — which is exactly what roll is.
    //
    // The sign is the one thing here worth checking against the world rather than against
    // intuition, and the first attempt had it backwards. The pose states how the INSTRUMENT was
    // held, so tilting it clockwise leaves the scene where it is and swings the frame: a level
    // horizon then comes out running UPHILL to the right, by the same angle.
    //
    // The walking cycle's own share of it is added here in all three senses — see setGait, and
    // GaitOffset.rollDeg for why it is a fraction of a degree through an eye and the whole of it
    // through a camera. Discarded for a observer sitting inside a decor object, whose whole camera
    // rotation updateDecorAnchoring overwrites a moment later.
    //
    // A reader turning to look at something is added on top of the pose, never written into it —
    // see setLookOffset. What the observer said they faced is the record; where somebody browsing it
    // has pointed the view is not.
    this.lookFrom(pose.headingDeg === undefined ? undefined : pose.headingDeg + this.gaitOffset.yawDeg,
      pose.pitchDeg + this.gaitOffset.pitchDeg, (pose.rollDeg ?? 0) + this.gaitOffset.rollDeg)
    if (pose.elevationM !== this.observerElevationM) {
      this.observerElevationM = pose.elevationM
      // Climbing changes where the deck is relative to the observer — and possibly which side of it
      // they are on — without the weather itself changing at all, so buildClouds (driven by
      // setWeather) would never hear about it.
      this.syncCloudLayer()
      // Same for the ground: how far it has to reach depends on how high up you are — and so does
      // how far the camera can see, or the far plane clips the very ground just added and leaves
      // the clear colour showing through (a black void below the horizon, at 1500 m).
      if (Math.abs(groundRadiusFor(pose.elevationM) - this.groundRadius) > 1) {
        this.buildGround()
        // The celestial shells grow with it, keeping the sky dome BEYOND the ground rather than
        // in front of it: everything they hold sits on a sphere around the observer, so scaling
        // them changes nothing angular — the same stars in the same places — while making sure the
        // dome's own underside can't paint over ground that is now kilometres away. Without this
        // the dome, fixed at 900 units, was simply the nearest thing in every downward direction.
        this.celestialGroup.scale.setScalar(this.groundRadius / GROUND_RADIUS)
        this.camera.far = Math.max(SKY_RADIUS * 1.2, this.groundRadius * 2.5)
        this.camera.updateProjectionMatrix()
      }
    }
    // The ground stays where the ground is. The patch is built around one point (see
    // setTerrainOrigin) and everything else in this renderer is drawn relative to where the observer
    // is NOW, so the patch has to be offset by the distance between the two exactly as decor is
    // (see updateDecorAnchoring) — otherwise it travels with the observer while the scenery standing
    // on it does not, and a walk of eighty metres sank Masse's own clapier four metres into ground
    // that had quietly slid out from under it.
    if (pose.lat !== undefined && pose.lng !== undefined) {
      this.placeTerrain(pose.lat, pose.lng, 0, 0)
      this.placeMeshObserver = { lat: pose.lat, lng: pose.lng }
      this.placeMesh?.placeAt(pose.lat, pose.lng)
    }
    // And the eye stands on it: 1.6 m above whatever soil is under it, not 1.6 m above a fixed
    // plane. The observer climbs what the ground climbs, which is a metre over Masse's own approach
    // and eleven hundred over Zamora's drive, and is nothing at all wherever the ground is level —
    // a patch reads zero at its own origin, so a observer who never moves is exactly where they were.
    // Kept as its own field so the gait's rise can be added to it absolutely rather than
    // incrementally — see setGait, applied in updateDecorAnchoring a moment later.
    // Someone flying at an altitude above the sea (see ObserverPose.altitudeM) is put at it over whatever relief is drawn under them; what
    // the cabin round them was stated against is the height over the ground the file had (see poseStatedElevationM).
    this.poseStatedElevationM = pose.elevationM
    this.poseAltitudeM = pose.altitudeM
    this.poseElevationM = pose.altitudeM !== undefined ? Math.max(0, pose.altitudeM - this.siteElevationM - this.groundYUnder(0, 0)) : pose.elevationM
    this.poseCameraY = this.groundYUnder(0, 0) + 1.6 + this.poseElevationM
    this.camera.position.y = this.poseCameraY
    // Keeps the observer at the centre of their own sky, whatever altitude they are at — see
    // celestialGroup. x/z never move (this renderer keeps the camera on the vertical axis and
    // shifts the world around it instead — see updateDecorAnchoring), so only y is tracked.
    this.celestialGroup.position.y = this.camera.position.y
    this.poseFovDeg = pose.fovDeg
    this.applyField()
  }

  /** The vertical field the recording states, before any stretch (see setFieldStretch). */
  private poseFovDeg?: number
  /** How many times the frame's height the picture is (see setFieldStretch). */
  private fieldStretch = 1

  /**
   * Makes the picture that many times the frame's height, at the same scale: the camera takes in that much more field above and below.
   * What an eye's picture does in fullscreen on a screen narrower than its frame (see UfoElement.displayFrameSizePx).
   */
  setFieldStretch(stretch: number): void {
    if (stretch === this.fieldStretch) return
    this.fieldStretch = stretch
    this.applyField()
  }

  /** The camera's field: the stated one, stretched (see setFieldStretch) the way the picture spreads its angles. */
  private applyField(): void {
    const fovDeg = this.displayedFovDeg(this.poseFovDeg ?? this.camera.fov)
    if (this.camera.fov === fovDeg) return
    this.camera.fov = fovDeg
    this.camera.updateProjectionMatrix()
    this.updateCompassScale()
  }

  /** A stated vertical field as the picture shows it, stretched: evenly in angle for an eye resampled to its own projection (see
   * EquidistantProjectionPass), in the tangent of one through a pinhole. */
  private displayedFovDeg(fovDeg: number): number {
    const stretch = this.fieldStretch
    if (stretch === 1) return fovDeg
    const evenly = fovDeg * stretch
    if (this.projectionKind === "equidistant" && !this.lensOptics && evenly > SceneRenderer.EYE_LENS_MAX_FOV_DEG) return evenly
    return 2 * Math.atan(stretch * Math.tan((fovDeg / 2) * DEG_TO_RAD)) / DEG_TO_RAD
  }

  /**
   * Fetches and swaps in a location-accurate terrain patch (relief + photo imagery) around
   * (lat, lng), replacing nothing — the existing flat groundMesh disc built by buildGround() keeps
   * rendering as the permanent far-horizon/offline fallback (see its own doc comment). This is the
   * first network-dependent feature in an otherwise fully local renderer, so failures here are
   * deliberately silent to the viewer: no real location known, a fetch error, a CORS failure, or
   * being offline all just leave terrainMesh unset and log a console.warn — never an exception the
   * caller has to handle, and never a visible change from today's disc-only look.
   *
   * Safe to call every frame: no-ops unless (lat, lng) has moved more than
   * TERRAIN_REBUILD_DISTANCE_M from the last real build, so SceneElement can call this
   * unconditionally from its own per-tick updateAstronomy() even for a moving ObserverTrack (see
   * that constant's own comment on why exact-equality dedup isn't enough once the observer is
   * animating between keyframes rather than sitting at one fixed pose).
   *
   * `onSettled` fires once the async build finishes (success or failure) — SceneElement uses it to
   * refresh its attribution overlay right when currentTerrainAttribution actually changes, since
   * relying solely on its own per-tick polling would miss the update entirely whenever playback
   * isn't actively running at that moment (e.g. a scene sitting idle at t=0, never re-ticking after
   * the initial render that kicked the build off).
   */
  /** Points the terrain at a different elevation/imagery source, and drops the patch already
   * built so the next setTerrainOrigin() rebuilds from it — otherwise the new source would only
   * take effect once the observer happened to move far enough to trigger a rebuild anyway (see
   * setTerrainOrigin's own distance check), which for a stationary observer is never. Not readonly
   * for exactly this: the editor now lets the sources be chosen (see its Data sources group). */
  setTerrainProviders(providers: TerrainProviders): void {
    this.stopTerrainFade()
    this.discardAhead()
    this.terrainProviders = providers
    this.disposeMesh(this.terrainMesh)
    this.terrainMesh = undefined
    this.dropFarRing()
    this.dropLookPatch()
    this.terrainOrigin = undefined
    this.terrainMeshOrigin = undefined
    this.terrainAttribution = undefined
    this.roadSystem.clear()
    this.lampNudges.clear()
    this.roadAttribution = undefined
    this.roadWays = undefined
    this.clearWater()
    this.waterSurfaces = undefined
    this.clearCrops()
    this.cropFields = undefined
    this.clearRailways()
    this.railwayLines = undefined
    // The flat disc is the only ground again until the next build lands (see applyGroundDepthWrite).
    this.applyGroundDepthWrite()
    // Any build still in flight is about the old source now.
    this.terrainBuildToken++
  }

  /** The far ring of ground round the patch of the place, where one is needed (see buildFarRing), and the place it was built round. */
  private farRing?: { mesh: Mesh, origin: { lat: number, lng: number } }
  /** How far the far ring reaches from its centre, metres. */
  private farRingRadiusM = 0
  /** Bumped at each ring asked for, so that one that lands after another was asked for is dropped. */
  private farRingToken = 0

  /** The list of frozen patches a build is waiting for, so that it is waited for once (see setTerrainOrigin). */
  private patchesAwaited?: TerrainPatchIndex
  /** Where the observer was last asked to have ground under them while that list was awaited: what is built once it arrives (see setTerrainOrigin). */
  private patchesAwaitedFor?: { lat: number, lng: number, onSettled?: () => void }

  /** The way the observer goes, as the recording's track gives it: what a bridge is to the ground depends on it (see ElevationHints). */
  private observerRoute?: readonly { lat: number; lng: number }[]

  /** Tells the ground which way the observer goes, for the next patch built: the one on screen is not rebuilt for it. */
  setObserverRoute(route: readonly { lat: number; lng: number }[] | undefined): void {
    if (this.observerRoute !== route) this.discardAhead()
    this.observerRoute = route
    this.decorTerrainRadiusM = SceneRenderer.terrainReachFor(this.decorObjects, route)
  }

  /** The radius the patch of real ground is built for where the scenery goes farther than the observer's reach, 0 where it does not: see terrainReachFor. */
  private decorTerrainRadiusM = 0

  /**
   * How wide the patch of real ground has to be for the scenery of a still observer to stand on it: the farthest of the objects that stand on the ground, and the
   * ground round it, out to where the patch begins to fade (see TerrainMeshBuilder), and at most 3 km. Nothing for an observer who goes somewhere (a drive's patches
   * follow it, and what is out of reach now is within reach later), for scenery that is all near, and for what flies.
   */
  static terrainReachFor(decor: readonly DecorObject[], route: readonly { lat: number; lng: number }[] | undefined): number {
    return TerrainReach.decorReachFor(decor, route)
  }

  /**
   * Offsets the patch on screen, and the one fading out under it, by the distance between each one's own origin and where the observer is now.
   * Each by ITS OWN origin: the fading patch is still the ground of the place it was built for, and a patch left where it stood when it was
   * replaced travelled with the car for the second it took to fade.
   */
  private placeTerrain(lat: number, lng: number, eastGaitM: number, northGaitM: number): void {
    const place = (mesh: Mesh, origin: { lat: number, lng: number }) => {
      const drift = geoToLocalMeters(origin.lat, origin.lng, lat, lng)
      mesh.position.x = drift.x - eastGaitM
      mesh.position.z = drift.z + northGaitM
    }
    if (this.terrainMesh && this.terrainMeshOrigin) place(this.terrainMesh, this.terrainMeshOrigin)
    if (this.fadingTerrain) place(this.fadingTerrain.mesh, this.fadingTerrain.origin)
    if (this.farRing) {
      const y = this.farRing.mesh.position.y
      place(this.farRing.mesh, this.farRing.origin)
      this.farRing.mesh.position.y = y
    }
    if (this.lookPatch) place(this.lookPatch.mesh, this.lookPatch.origin)
  }

  /** The sharp ground round the point someone flying looks at — see TerrainReach.lookPatchFor. */
  private lookPatch?: { mesh: Mesh, origin: { lat: number, lng: number }, radiusM: number }
  private lookPatchToken = 0
  private lookPatchAsked?: { lat: number, lng: number, radiusM: number }
  /** How far what is looked at may move, as a share of the patch's radius, before another is built round it. */
  private static readonly LOOK_PATCH_KEPT_SHARE = 0.3
  /** Over the patch of the place. */
  private static readonly LOOK_PATCH_RENDER_ORDER = TERRAIN_RENDER_ORDER + 0.1

  /** Builds, keeps or takes down the sharp ground under what is looked at. Plain arithmetic at each pose, until there is something to build. */
  private updateLookPatch(pose: ObserverPose): void {
    if (pose.lat === undefined || pose.lng === undefined || !this.terrainMesh || this.terrainProviders.patches) return
    const wanted = TerrainReach.lookPatchFor(pose.elevationM ?? 0, pose.pitchDeg, this.terrainRadius)
    if (!wanted) {
      this.lookPatchAsked = undefined
      this.lookPatchToken++
      if (this.lookPatch) {
        this.disposeMesh(this.lookPatch.mesh)
        this.lookPatch = undefined
        this.render()
      }
      return
    }
    const headingRad = (pose.headingDeg ?? 0) * Math.PI / 180
    const lat = pose.lat + wanted.distanceM * Math.cos(headingRad) / 111_320
    const lng = pose.lng + wanted.distanceM * Math.sin(headingRad) / (111_320 * Math.cos(pose.lat * Math.PI / 180))
    const asked = this.lookPatchAsked
    if (asked) {
      const moved = geoToLocalMeters(lat, lng, asked.lat, asked.lng)
      if (Math.hypot(moved.x, moved.z) < asked.radiusM * SceneRenderer.LOOK_PATCH_KEPT_SHARE) return
    }
    this.lookPatchAsked = { lat, lng, radiusM: wanted.radiusM }
    const token = ++this.lookPatchToken
    const providers = this.terrainProviders
    void buildTerrainMesh(lat, lng, { elevation: providers.elevation, imagery: providers.imagery }, wanted.radiusM, undefined, {
      innerM: 0,
      referenceElevationM: this.siteElevationM
    }).then(({ mesh }) => {
      if (token !== this.lookPatchToken || this.terrainProviders !== providers || !this.terrainMesh) {
        this.disposeMesh(mesh)
        return
      }
      if (this.lookPatch) this.disposeMesh(this.lookPatch.mesh)
      mesh.renderOrder = SceneRenderer.LOOK_PATCH_RENDER_ORDER
      mesh.position.y = this.terrainMesh.position.y
      const material = mesh.material as MeshLambertMaterial
      material.polygonOffset = true
      material.polygonOffsetFactor = -2
      material.polygonOffsetUnits = -8
      this.lookPatch = { mesh, origin: { lat, lng }, radiusM: wanted.radiusM }
      const drift = geoToLocalMeters(lat, lng, pose.lat!, pose.lng!)
      mesh.position.x = drift.x
      mesh.position.z = drift.z
      this.scene.add(mesh)
      this.compileNextFrameOffThread()
      this.render()
    }, error => console.warn("No sharp ground under what is looked at:", error))
  }

  private ahead?: TerrainAhead
  private lastPredictionMs = -Infinity

  private discardAhead(): void {
    this.ahead?.discard(mesh => this.disposeMesh(mesh))
    this.ahead = undefined
    this.lastPredictionMs = -Infinity
  }

  /** Look only along a playing track, never while seeking or for a still. A frozen patch has
   * an exact address, independent of the playback speed or the frame that crosses its edge. */
  private anticipateTerrain(future: () => ObserverPose | undefined): void {
    const patches = this.terrainProviders.patches
    const base = this.terrainMesh
    const origin = this.terrainMeshOrigin
    const route = this.observerRoute
    if (this.ahead && (this.decorTime < this.lastPredictionMs || this.decorTime - this.lastPredictionMs > 2500)) {
      this.discardAhead()
    }
    if (!patches || !route || !base || !origin || this.ahead || this.contextReleased || this.suspended ||
      origin.lat !== this.terrainOrigin?.lat || origin.lng !== this.terrainOrigin.lng ||
      Math.abs(this.decorTime - this.lastPredictionMs) < 200) return
    this.lastPredictionMs = this.decorTime
    const pose = future()
    if (pose?.lat === undefined || pose.lng === undefined || TerrainReach.flying(pose.elevationM)) return
    const next = patches.forRoute ? patches.forRoute(pose.lat, pose.lng, route) : patches.nearest(pose.lat, pose.lng)
    if (!next || next.radiusM !== this.terrainRadius || next.flying || next.far) return
    const offset = geoToLocalMeters(next.lat, next.lng, origin.lat, origin.lng)
    const distance = Math.hypot(offset.x, offset.z)
    if (distance < TerrainReach.rebuildDistanceFor(next.radiusM) || distance > next.radiusM / 2) return
    const ground = buildTerrainMesh(next.lat, next.lng, this.terrainProviders, next.radiusM, { route })
    const ahead = this.ahead = new TerrainAhead(next, base, ground)
    const eye = geoToLocalMeters(pose.lat, pose.lng, next.lat, next.lng)
    void this.prepareTerrain(ahead, eye, pose.elevationM).catch(() => {
      // A speculative failure must not block playback. Retry normally at the crossing.
      if (this.ahead === ahead) this.discardAhead()
    })
  }

  private async prepareTerrain(ahead: TerrainAhead, eye: { x: number, z: number }, elevation: number): Promise<void> {
    const { lat, lng, radiusM } = ahead.patch
    const { roads, railways } = this.terrainProviders
    const { mesh } = await ahead.ground
    if (!await ahead.nextFrame()) return
    if (!RollingTerrain.join(ahead.base, mesh)) return
    ahead.joined = true
    const at = (x: number, z: number) => this.groundYOfPatch(mesh, x, z)
    const spacing = this.patchSpacingM(mesh)
    const targets = new Set<Object3D>([mesh])
    if (roads?.fixedPatches && !this.roadsHeld && (!roads.contemporary || SurveyEra.stood(this.surveyDate))) {
      const reach = TerrainReach.roadsRadiusFor(radiusM)
      const ways = await roads.getRoads(boundsAroundObserver(lat, lng, reach))
      if (!await ahead.nextFrame()) return
      const system = new RoadSystem(this.roadSystem)
      const view = { patch: mesh, eye, eyeY: at(eye.x, eye.z) + 1.6 + elevation }
      try {
        const steps = this.surveyedSteps(system, mesh, ways, lat, lng, roads.contemporary, reach, view)
        if (!await ahead.run(steps)) return
        ahead.roads = { system, ways }
      } finally {
        if (!ahead.roads) system.dispose()
      }
      targets.add(system.group)
    }
    if (railways) {
      const reach = TerrainReach.networkRadiusFor(radiusM)
      const lines = await railways.getRailways(boundsAroundObserver(lat, lng, reach))
      const shown = railways.contemporary === false ? lines : lines.filter(line => SurveyEra.stood(this.surveyDate, line.since, line.until))
      if (this.railwaySystem || shown.some(line => line.level >= 0)) {
        const { RailwaySystem } = await import("./RailwaySystem.js")
        if (!await ahead.nextFrame()) return
        const system = new RailwaySystem()
        const lattice = RailwayCuttings.sourcePosition(mesh)
        system.setGroundSpacing(spacing, lattice.getX(0), lattice.getZ(0), NearRelief.of(mesh))
        system.setCrossingRoads(ahead.roads?.ways ?? this.roadWays?.ways ?? [], lat, lng)
        try {
          if (!await ahead.run(system.layInSteps(shown, lat, lng, at, reach))) return
          if (!await ahead.run(system.fitGroundInSteps(mesh), 8)) return
          ahead.rails = { system, lines }
        } finally {
          if (!ahead.rails) system.dispose()
        }
        Reflections.reflectOn(system.group)
        targets.add(system.group)
      }
    }
    if (!await ahead.nextFrame() || this.contextReleased) return
    const map = (mesh.material as MeshLambertMaterial).map
    if (map) this.renderer.initTexture(map)
    if (!await ahead.nextFrame() || this.contextReleased) return
    await this.compileOffThread(targets)
    ahead.compiled = true
  }

  private installRoads(prepared: NonNullable<TerrainAhead["roads"]>, lat: number, lng: number, radiusM: number): void {
    const old = this.roadSystem
    const { system, ways } = prepared
    system.group.visible = old.group.visible
    system.onMarkings = old.onMarkings
    old.group.removeFromParent()
    old.dispose()
    this.roadSystem = system
    this.scene.add(system.group)
    this.roadWays = { lat, lng, radiusM: TerrainReach.roadsRadiusFor(radiusM), ways, askedLat: lat, askedLng: lng }
    this.roadWalls = { lat, lng, walls: this.wallsOf(this.decorObjects, lat, lng) }
    this.lampsToKerb(lat, lng)
    this.roadAttribution = ways.length ? this.terrainProviders.roads?.attribution : undefined
  }

  private installRailways(prepared: NonNullable<TerrainAhead["rails"]>, lat: number, lng: number, radiusM: number): void {
    const { system, lines } = prepared
    // The eye may have moved while this detached network was being prepared.
    if (this.terrainMesh) system.group.position.copy(this.terrainMesh.position)
    system.group.visible = this.railwaySystem?.group.visible ?? true
    this.railwaySystem?.group.removeFromParent()
    this.railwaySystem?.dispose()
    this.railwaySystem = system
    this.railwayDrapeToken++
    this.railwayPreparing = false
    this.scene.add(system.group)
    this.railwayLines = { lat, lng, radiusM: TerrainReach.networkRadiusFor(radiusM), lines }
    this.railwayAttribution = system.count ? this.terrainProviders.railways?.attribution : undefined
  }

  setTerrainOrigin(lat?: number, lng?: number, onSettled?: () => void, future?: () => ObserverPose | undefined): void {
    if (lat === undefined || lng === undefined) return
    // Where the ground was frozen, prefer one frozen patch for the whole drive, otherwise the nearest (see TerrainPatchIndex), and
    // nothing is built until the list of them is in hand.
    const patches = this.terrainProviders.patches
    let snapshotRadiusM: number | undefined
    if (patches) {
      if (!patches.loaded) {
        // For the LAST place asked for, not the first: a recording opened at a later instant asks first for its start, then for where the observer
        // is by then, and a paused scene asks nothing more (Socorro opened at 87 s stood on flat ground, a kilometre from the patch of its start).
        this.patchesAwaitedFor = { lat, lng, onSettled }
        // Asked once per list, not at every tick it is awaited; and held for, as the patch itself is (see awaitArrival).
        if (this.patchesAwaited !== patches) {
          this.patchesAwaited = patches
          const providers = this.terrainProviders
          // The build asked from within the wait, so that the frame held for the list is still held for the patch.
          void this.awaitArrival(patches.ready.then(() => {
            const asked = this.patchesAwaitedFor
            this.patchesAwaitedFor = undefined
            if (this.terrainProviders === providers && asked) this.setTerrainOrigin(asked.lat, asked.lng, asked.onSettled)
          }), SceneRenderer.TERRAIN_PATIENCE_MS)
        }
        return
      }
      const patch = this.observerRoute && patches.forRoute
        ? patches.forRoute(lat, lng, this.observerRoute)
        : patches.nearest(lat, lng)
      if (patch) {
        lat = patch.lat
        lng = patch.lng
        snapshotRadiusM = patch.radiusM
      }
    }
    // How much ground the observer can actually see is what the patch has to cover: 900 m standing
    // on it, tens of kilometres from an aircraft. Built at the flat disc's own radius (see
    // groundRadiusFor), so real relief and imagery reach the horizon instead of stopping a few
    // hundred metres out and leaving the rest of the visible ground a flat haze — the providers
    // pick a coarser zoom for the wider span on their own (see TileMath.chooseZoomForTileEdge).
    // From an aircraft that alone made the ground a blur: see TerrainReach.patchRadiusFor.
    // The ground disc, the sky and the haze keep the radius of the observer's reach; the patch of real ground may be wider where a still observer has scenery out
    // beyond it (see terrainReachFor), so that what stands there stands on the relief and not on the flat disc.
    const radiusM = snapshotRadiusM ?? Math.max(TerrainReach.patchRadiusFor(this.groundRadius, this.observerElevationM), this.decorTerrainRadiusM)
    if (this.terrainOrigin && Math.abs(this.terrainRadius - radiusM) < radiusM * 0.1) {
      const { x, z } = geoToLocalMeters(lat, lng, this.terrainOrigin.lat, this.terrainOrigin.lng)
      // Scaled to the patch itself: 150 m matters for a 900 m patch and is meaningless for a 30 km one.
      if (Math.sqrt(x * x + z * z) < TERRAIN_REBUILD_DISTANCE_M * (radiusM / GROUND_RADIUS)) {
        if (future) this.anticipateTerrain(future)
        return
      }
    }
    const previousRadius = this.terrainRadius
    // The patch on screen, and where it is centred: what a patch coming is anchored to when it lands, which is not the last ASKED FOR (a second one
    // can be asked for before the first lands).
    const shownOrigin = this.terrainMeshOrigin
    const drifted = shownOrigin !== undefined && Math.hypot(geoToLocalMeters(lat, lng, shownOrigin.lat, shownOrigin.lng).x, geoToLocalMeters(lat, lng, shownOrigin.lat, shownOrigin.lng).z) <= previousRadius
    // Whatever roads are standing belong to the patch about to be replaced, and if this build is
    // for somewhere else they are another county's network. Taken down now rather than when the
    // new ones arrive: Overpass answers in tens of seconds, and a reader should not spend those
    // looking at the streets of the last recording they opened. But not for a drive on: the roads
    // of the patch the observer is leaving are the roads under him still, and they are laid again on the next patch at once
    // (see buildRoads) instead of vanishing, for the time the next ones take, at every hundred and fifty metres.
    if (!drifted) {
      this.roadSystem.clear()
      this.lampNudges.clear()
      this.roadAttribution = undefined
      this.clearWater()
      this.clearCrops()
      this.clearRailways()
    }
    this.terrainOrigin = { lat, lng }
    this.terrainRadius = radiusM
    const token = ++this.terrainBuildToken
    const prepared = this.ahead?.matches(lat, lng, radiusM, this.terrainMesh) ? this.ahead : undefined
    if (prepared) {
      prepared.stop()
      this.ahead = undefined
    } else this.discardAhead()
    const build = () => buildTerrainMesh(lat, lng, this.terrainProviders, radiusM, { route: this.observerRoute })
    const ground = prepared ? prepared.ground.catch(error => {
      if (token !== this.terrainBuildToken) throw error
      return build()
    }) : build()
    this.awaitArrival(ground, SceneRenderer.TERRAIN_PATIENCE_MS)
      .then(({ mesh, attribution, originElevationM, water, waterLater }) => {
        if (token !== this.terrainBuildToken) {
          prepared?.roads?.system.dispose()
          prepared?.rails?.system.dispose()
          this.disposeMesh(mesh)
          return
        }
        this.setSiteElevation(originElevationM ?? 0)
        // A patch reads zero at its own origin: it is built from real elevations with the observer's
        // own subtracted (see TerrainMeshBuilder). So a fresh patch would put the ground back at
        // zero under a observer who has spent a kilometre climbing, and the whole world with them.
        // Carrying the height the OUTGOING patch had at the new patch's own centre is what keeps a
        // long drive continuous instead of stepping every hundred and fifty metres.
        //
        // Only across a DRIFT, never across a jump. A patch that moved because the observer walked
        // out of the old one shares ground with it and has to line up with it; one built because the
        // page was pointed at another recording entirely shares nothing, and carrying a height over
        // would have opened Valensole a hundred metres up in the air on the strength of Socorro's
        // mesa. The old patch's own reach is the test, and it is the same reach the reading below
        // is clamped to.
        this.anchorGrassTo(mesh, lat, lng)
        const outgoing = this.terrainMesh
        const outgoingOrigin = this.terrainMeshOrigin
        const outgoingY = outgoing?.position.y ?? 0
        const centre = outgoingOrigin ? geoToLocalMeters(lat, lng, outgoingOrigin.lat, outgoingOrigin.lng) : undefined
        const nearby = centre && Math.hypot(centre.x, centre.z) <= previousRadius
        if (outgoing && nearby && !TerrainReach.flying(this.observerElevationM) && (prepared?.joined || RollingTerrain.join(outgoing, mesh))) {
          this.stopTerrainFade()
          this.disposeMesh(outgoing)
        } else if (outgoing && outgoingOrigin && centre && nearby) {
          // A change of scale, incompatible grid or long seek has no common lattice.
          mesh.position.y = outgoing.position.y + this.groundYOfPatch(outgoing, centre.x, centre.z)
          this.crossfadeTerrain(mesh, outgoing, outgoingOrigin)
        } else {
          this.stopTerrainFade()
          this.disposeMesh(outgoing)
        }
        // Higher than groundMesh's default (0), lower than the compass labels' (see
        // COMPASS_RENDER_ORDER) — draws after the flat disc it is laid over, and still under the
        // compass HUD. The disc's own depth is what would otherwise decide that layering, and at
        // these distances it cannot (see applyGroundDepthWrite).
        mesh.renderOrder = TERRAIN_RENDER_ORDER
        // No manual color.setRGB(...this.baseFogColor) tint here anymore (unlike before this
        // session) — the mesh is real-lit now (see TerrainMeshBuilder's own material doc comment),
        // so celestialLight/skyLight (already current from the last setAstronomy tick, since those
        // don't depend on this async fetch resolving) light it correctly the instant it's added,
        // day or night, with no risk of a stale/wrong color needing a later re-tint.
        this.terrainMesh = mesh
        this.terrainMeshOrigin = { lat, lng }
        // The relief's own material is new to this context: compiled off the thread, see render().
        if (prepared?.roads) this.installRoads(prepared.roads, lat, lng, radiusM)
        if (prepared?.rails) this.installRailways(prepared.rails, lat, lng, radiusM)
        if (!prepared?.compiled) {
          this.compileGroundChange(mesh)
          if (prepared?.roads) this.compileGroundChange(prepared.roads.system.group)
          if (prepared?.rails) this.compileGroundChange(prepared.rails.system.group)
        }
        this.terrainAttribution = attribution
        this.scene.add(mesh)
        this.applyGroundDepthWrite()
        if (this.decorCurrentPose) {
          this.setObserverPose(this.decorCurrentPose)
          this.updateDecorAnchoring(this.decorReferencePose, this.decorCurrentPose, this.decorTime)
        }
        // After the patch, never before: a road is laid on the relief, and there is no relief to
        // lay it on until this point.
        if (!prepared?.roads) this.buildRoads(lat, lng, radiusM)
        // The water too, which the relief was pressed down to if it came in time: its level is the relief's in its bed.
        this.buildWater(lat, lng, radiusM, water, waterLater)
        if (!prepared?.rails) this.buildRailways(lat, lng, radiusM)
        // The fields of the patch before stand where they stood, until those of this one are worked out.
        if (centre && nearby) this.cropSystem?.shift(-centre.x, outgoingY - mesh.position.y, -centre.z)
        this.buildCrops(lat, lng, radiusM)
        // The stated ones need no fetch and no permission: they are in the file already.
        this.drapeStatedRoads()
        this.drapeTraces()
        this.buildFarRing(lat, lng, radiusM, mesh, originElevationM)
        this.render()
        onSettled?.()
      })
      .catch(error => {
        console.warn("Terrain build failed, keeping the flat ground fallback:", error)
        onSettled?.()
      })
  }

  /**
   * Builds, keeps or takes down the far ring of ground round the patch of the place just built (see TerrainReach.needsFarRing): coarse relief and
   * photograph out to what the air lets anyone see, open in its middle where the patch is, on the patch's own zero and a metre under it, so that
   * where the two overlap the patch is the ground. Without it, from a hill, the land past the patch's edge was the sky below the horizon, a band
   * of blue taken for a sea; and a beam of light shot across a valley went off the edge of the ground.
   *
   * A ring is kept while the patch stays near its centre: it is the far ground, and a car's drive across the patch changes nothing of it. Where the
   * ground was frozen, the ring is the one frozen round this patch, or none: a frozen scene asks nobody for anything.
   */
  private buildFarRing(lat: number, lng: number, nearRadiusM: number, nearMesh: Mesh, referenceElevationM: number | undefined): void {
    nearMesh.geometry.computeBoundingBox()
    const lowestY = nearMesh.position.y + (nearMesh.geometry.boundingBox?.min.y ?? 0)
    const eyeAboveLowestM = this.camera.position.y - lowestY
    const beamReachM = this.skyEventReachM({ lat, lng })
    const wantedM = TerrainReach.farRingRadiusFor(this.weather.visibilityKm)
    if (!TerrainReach.needsFarRing(nearRadiusM, eyeAboveLowestM, beamReachM, wantedM)) {
      this.dropFarRing()
      return
    }
    if (this.farRing && this.farRingRadiusM === wantedM) {
      const { x, z } = geoToLocalMeters(lat, lng, this.farRing.origin.lat, this.farRing.origin.lng)
      if (Math.hypot(x, z) < nearRadiusM * SceneRenderer.FAR_RING_KEPT_SHARE) return
    }
    const patches = this.terrainProviders.patches
    const snapshots = patches?.farRingOf?.(lat, lng)
    if (patches && !snapshots) {
      this.dropFarRing()
      return
    }
    const radiusM = snapshots?.radiusM ?? wantedM
    const token = ++this.farRingToken
    const providers = this.terrainProviders
    // Waited for as the patch is (see awaitArrival): a scene shown before it came showed the band of blue the ring is there to cover, and its first
    // picture, the cover of a recording, kept it.
    void this.awaitArrival(buildTerrainMesh(lat, lng, { elevation: providers.elevation, imagery: providers.imagery, woodland: providers.woodland }, radiusM, undefined, {
      innerM: nearRadiusM * SceneRenderer.FAR_RING_OPEN_SHARE,
      referenceElevationM,
      gridSize: TerrainReach.farRingGridFor(radiusM)
    }), SceneRenderer.TERRAIN_PATIENCE_MS).then(({ mesh }) => {
      if (token !== this.farRingToken || this.terrainProviders !== providers) {
        this.disposeMesh(mesh)
        return
      }
      this.dropFarRing()
      this.farRingToken = token
      mesh.renderOrder = SceneRenderer.FAR_RING_RENDER_ORDER
      mesh.position.y = nearMesh.position.y - SceneRenderer.FAR_RING_DROP_M
      const material = mesh.material as MeshLambertMaterial
      material.polygonOffset = true
      material.polygonOffsetFactor = 2
      material.polygonOffsetUnits = 8
      // The opening is not drawn at all, depth included: drawn transparent, it still hid the patch wherever the ring's coarse relief stood over it,
      // and the sky showed through the ground in pale blue holes.
      material.alphaTest = 0.5
      this.farRing = { mesh, origin: { lat, lng } }
      this.farRingRadiusM = radiusM
      this.applyGroundDepthWrite()
      this.scene.add(mesh)
      // Built round the patch's own centre: where the patch stands now is where the ring stands (and placeTerrain moves both from here on).
      mesh.position.x = nearMesh.position.x
      mesh.position.z = nearMesh.position.z
      // The far plane reaches the ring now, not at the next anchoring of the decor (see updateDecorAnchoring): built after it, on a scene left
      // paused, the ring stood past a far plane 2 km out, and a mountain 68 km off (Rainier from Tacoma) was nowhere.
      const needed = radiusM * Math.SQRT2 * 1.05
      if (needed > this.camera.far) {
        this.camera.far = needed
        this.camera.updateProjectionMatrix()
      }
      this.compileNextFrameOffThread()
      this.render()
    }, error => console.warn("Far ground unavailable, the patch of the place stays the only ground:", error))
  }

  private dropLookPatch(): void {
    this.lookPatchToken++
    this.lookPatchAsked = undefined
    if (!this.lookPatch) return
    this.disposeMesh(this.lookPatch.mesh)
    this.lookPatch = undefined
  }

  private dropFarRing(): void {
    if (!this.farRing) return
    this.disposeMesh(this.farRing.mesh)
    this.farRing = undefined
  }

  /** Inside this share of the patch's radius the ring is open: the patch is whole to 7/9 of it, and fades from there to its edge, where the ring is. */
  private static readonly FAR_RING_OPEN_SHARE = 0.75
  /** How far the patch may move from the ring's centre before the opening is no longer under it. */
  private static readonly FAR_RING_KEPT_SHARE = 0.3
  /** Under the patch of the place, a few metres (the depth buffer, kilometres out, cannot tell less apart): where the two overlap the patch is drawn. */
  private static readonly FAR_RING_DROP_M = 3
  /** Over the flat disc, under the patch. */
  private static readonly FAR_RING_RENDER_ORDER = 0.5

  /** The point the grain of the grass is measured from, for as long as the recording stays near it (see GrassDetail). */
  private grassReference?: { lat: number, lng: number }

  /**
   * Tells a new patch of ground where its own origin stands from the one fixed point the grass's grain is
   * measured from, so that the next patch of a long drive carries on the same grain instead of starting
   * another (and the crossfade between the two does not shimmer). The point is the first patch's, and a
   * recording somewhere else entirely starts over from its own.
   */
  private anchorGrassTo(mesh: Mesh, lat: number, lng: number): void {
    if (this.grassReference) {
      const from = geoToLocalMeters(this.grassReference.lat, this.grassReference.lng, lat, lng)
      if (Math.hypot(from.x, from.z) > 20000) this.grassReference = undefined
    }
    this.grassReference ??= { lat, lng }
    const origin = geoToLocalMeters(this.grassReference.lat, this.grassReference.lng, lat, lng)
    const grassOrigin = (mesh.material as { userData?: { grassOrigin?: { set: (x: number, y: number) => void } } }).userData?.grassOrigin
    grassOrigin?.set(origin.x, origin.z)
  }

  /** How long a new patch of ground takes to replace the one the observer drove out of. */
  private static readonly TERRAIN_CROSSFADE_MS = 1200
  /** The patch being faded out, if one is. */
  private fadingTerrain?: { mesh: Mesh, origin: { lat: number, lng: number }, frameId: number }

  /**
   * Brings a new patch in over the one it replaces, instead of swapping them in one frame.
   *
   * A moving observer rebuilds the ground every hundred and fifty metres (see setTerrainOrigin),
   * and the new patch is never quite the old one: its vertices stand on another grid, so the relief
   * and its shading shift; its photograph is resampled; its edge, where the photograph gives way to
   * the haze, has jumped forward. Swapped at once, all of it changed in a frame, at every rebuild —
   * the ground's pattern and colour jumping under a car that was only driving along.
   *
   * The new patch is drawn over the old, pulled forward in depth so the two near-coincident
   * surfaces do not fight, and faded in; the old one goes once it is covered.
   */
  private crossfadeTerrain(incoming: Mesh, outgoing: Mesh, outgoingOrigin: { lat: number, lng: number }): void {
    // A fade still running is overtaken: its outgoing patch goes now.
    this.stopTerrainFade()
    const material = incoming.material as MeshLambertMaterial
    material.opacity = 0
    material.polygonOffset = true
    material.polygonOffsetFactor = -1
    material.polygonOffsetUnits = -4
    const start = performance.now()
    const step = () => {
      const f = Math.min(1, (performance.now() - start) / SceneRenderer.TERRAIN_CROSSFADE_MS)
      material.opacity = f * f * (3 - 2 * f)
      this.render()
      if (f < 1 && this.fadingTerrain) {
        this.fadingTerrain.frameId = requestAnimationFrame(step)
        return
      }
      material.polygonOffset = false
      material.opacity = 1
      if (this.fadingTerrain) this.disposeMesh(this.fadingTerrain.mesh)
      this.fadingTerrain = undefined
      this.render()
    }
    this.fadingTerrain = { mesh: outgoing, origin: outgoingOrigin, frameId: requestAnimationFrame(step) }
  }

  /** Ends a fade at once, the patch it was fading out gone. */
  private stopTerrainFade(): void {
    if (!this.fadingTerrain) return
    cancelAnimationFrame(this.fadingTerrain.frameId)
    this.disposeMesh(this.fadingTerrain.mesh)
    this.fadingTerrain = undefined
    const material = this.terrainMesh?.material as MeshLambertMaterial | undefined
    if (material) {
      material.opacity = 1
      material.polygonOffset = false
    }
  }

  /**
   * Asks the road provider for the ways over the patch just built, and lays them on it.
   *
   * Separate from the terrain build and awaited by nobody: a scene whose roads are still in flight
   * is a scene with no roads, which is what every scene was until now. A refusal, an offline
   * browser or a busy Overpass endpoint is therefore not an error state — it is one fewer thing
   * drawn, reported once to the console and never to the reader.
   */
  // Someone flying gets no roads at all (see TerrainReach.flying): they see thirty kilometres of ground, on which a carriageway is a hairline
  // nobody reported, and what they look at is the pattern of the ground, which the photograph under the scene already shows.

  private buildRoads(lat: number, lng: number, radiusM: number): void {
    const provider = this.terrainProviders.roads
    // Nor for a recording older than today's network (see SurveyEra): not one of its ways stood then, and OpenStreetMap dates hardly any road.
    const older = provider?.contemporary === true && !SurveyEra.stood(this.surveyDate)
    if (!provider || older || TerrainReach.flying(this.observerElevationM)) {
      this.roadSystem.clear()
      this.lampNudges.clear()
      this.roadAttribution = undefined
      return
    }
    // Only as far as a road can be seen (see TerrainReach.ROADS_SEEN_M), not the whole patch.
    const roadsM = TerrainReach.roadsRadiusFor(radiusM)
    const held = this.roadWays
    if (held && SceneRenderer.roadsServe(held, lat, lng, roadsM)) {
      // Same ground, new relief: re-drape what is already in hand rather than ask again. A witness climbing down from a window has a patch every
      // few centimetres of height, all round the same spot (Lubbock's Hart: eighteen, from 5 km down to 900 m), and each asked Overpass for the
      // same three kilometres of town again, a thousand ways each time: what was asked round a place serves any patch near it that asks no further.
      this.roadWays = { ...held, lat, lng }
      this.drapeRoads(held.ways, lat, lng, provider.contemporary)
      return
    }
    // The roads of the ground the observer has driven on from are still the roads round him: laid on this patch now, in its frame, until the ones for
    // this place come (Overpass takes tens of seconds). Nothing in hand (another recording, or the first patch) and there is nothing to lay.
    if (!provider.fixedPatches && held && Math.hypot(geoToLocalMeters(lat, lng, held.lat, held.lng).x, geoToLocalMeters(lat, lng, held.lat, held.lng).z) <= held.radiusM) {
      this.drapeRoads(held.ways, lat, lng, provider.contemporary)
    }
    if (this.roadsHeld) {
      // The buildings of the place are on their way (see holdRoads): what they hide is not asked for, so nothing is asked before they stand.
      this.roadsWaiting = { lat, lng, radiusM }
      return
    }
    // A snapshot is indexed by the terrain centre. Even a small eye offset can move
    // the requested square outside the archive. Visibility is still applied in drapeRoads.
    const { bounds, asked } = provider.fixedPatches
      ? { bounds: boundsAroundObserver(lat, lng, roadsM), asked: undefined }
      : this.roadsAskedAround(lat, lng, roadsM)
    this.awaitArrival(provider.getRoads(bounds, asked), SceneRenderer.ROADS_PATIENCE_MS)
      .then(ways => {
        // Against the PLACE, not against the build token. A patch is rebuilt for reasons that have
        // nothing to do with where it is — a change of source, a observer walking a hundred and
        // fifty metres — and a fetch that takes Overpass twenty seconds would lose every one of
        // those races and quietly draw nothing. What makes these roads wrong is the scene having
        // moved somewhere else, and that is what this asks.
        if (this.terrainOrigin?.lat !== lat || this.terrainOrigin?.lng !== lng) return
        this.roadWays = { lat, lng, radiusM: roadsM, ways, askedLat: lat, askedLng: lng }
        this.drapeRoads(ways, lat, lng, provider.contemporary)
        // Railways may arrive first. Re-evaluate only actual road crossings once the
        // road survey is known, instead of treating a DEM crown as an overbridge.
        const rails = this.railwayLines
        if (rails) void this.drapeRailways(rails.lines, lat, lng, rails.radiusM)
      })
      .catch(error => {
        console.warn("Roads unavailable, drawing none:", error)
      })
  }

  /**
   * The ground the eye sees round it, among the buildings of the decor (see RoadsSeen), on the patch roads are laid round (lat, lng) on: in the frame
   * of the eye's foot, which the second answer gives in the patch's frame. Open where there is no patch to stand the buildings on.
   */
  private roadsSeenAround(lat: number, lng: number, roadsM: number, view?: RoadView): { seen: RoadsSeen, eye: { x: number, z: number } } {
    const patch = view?.patch ?? this.terrainMesh
    if (!patch) return { seen: RoadsSeen.open(roadsM), eye: { x: 0, z: 0 } }
    const eye = view?.eye ?? { x: this.camera.position.x - patch.position.x, z: this.camera.position.z - patch.position.z }
    const ground = (x: number, z: number) => this.groundYOfPatch(patch, x + eye.x, z + eye.z)
    const from = this.decorOriginInRoads(lat, lng)
    const walls: SeenWall[] = this.decorObjects.filter(object => object.kind === "building" && !object.observerSide && !object.track).map(object => {
      const natural = DecorSystem.naturalSize(object.kind, object.floors, object.lamp?.shade)
      const heading = (object.headingDeg ?? 0) * Math.PI / 180
      const x = from.x + object.eastM - eye.x
      const z = from.z - object.northM - eye.z
      return {
        x, z, alongX: Math.sin(heading), alongZ: -Math.cos(heading),
        halfAlongM: (object.sizeM?.lengthM ?? natural.lengthM) / 2, halfAcrossM: (object.sizeM?.widthM ?? natural.widthM) / 2,
        topY: ground(x, z) + (object.sizeM?.heightM ?? natural.heightM)
      }
    })
    const eyeY = view?.eyeY ?? (this.camera.position.y - patch.position.y)
    return { seen: RoadsSeen.around(walls, eyeY, roadsM, ground), eye }
  }

  /** What to ask the road survey for round (lat, lng): the square the ground seen fits in, that ground, and the minor ways of the block only. */
  private roadsAskedAround(lat: number, lng: number, roadsM: number): { bounds: GeoBounds, asked: RoadsAsked } {
    const { seen, eye } = this.roadsSeenAround(lat, lng, roadsM)
    const geo = (x: number, z: number) => localMetersToGeo(x + eye.x, z + eye.z, lat, lng)
    const extent = seen.extent()
    const near = seen.minorM
    const asked: RoadsAsked = {
      minorWithin: { north: geo(0, -near).lat, south: geo(0, near).lat, east: geo(near, 0).lng, west: geo(-near, 0).lng },
      ...(seen.whole ? {} : { seen: seen.ring().map(point => geo(point.x, point.z)) })
    }
    const bounds = { north: geo(0, -extent.north).lat, south: geo(0, extent.south).lat, east: geo(extent.east, 0).lng, west: geo(-extent.west, 0).lng }
    return { bounds, asked }
  }

  /** The ways of a survey that are seen from the eye (see RoadsSeen.keeps), the minor ones near it only. */
  private seenRoadsOf(ways: RoadWay[], lat: number, lng: number, roadsM: number, view?: RoadView): RoadWay[] {
    if (ways.length === 0) return ways
    const { seen, eye } = this.roadsSeenAround(lat, lng, roadsM, view)
    return ways.filter(way => seen.keeps(way.points.map(point => {
      const local = geoToLocalMeters(point.lat, point.lng, lat, lng)
      return { x: local.x - eye.x, z: local.z - eye.z }
    }), way.minor))
  }

  /** Whether the roads are held till the buildings asked for have come (see holdRoads), and the patch that asked for them meanwhile. */
  private roadsHeld = false
  private roadsWaiting?: { lat: number, lng: number, radiusM: number }
  private roadsHoldTimer?: ReturnType<typeof setTimeout>
  /** How long the roads wait for buildings that do not come: a survey that hangs is not a reason for a scene with no roads at all. */
  private static readonly ROADS_HOLD_MAX_MS = 45000

  /**
   * Holds the roads while the buildings of the place are being asked for (true), and asks them, if a patch wanted them meanwhile, once those have
   * come (false): the roads are asked for the ground the houses leave in sight (see RoadsSeen), which is not known before the houses are.
   */
  holdRoads(held: boolean): void {
    clearTimeout(this.roadsHoldTimer)
    this.roadsHeld = held
    if (held) {
      this.roadsHoldTimer = setTimeout(() => this.holdRoads(false), SceneRenderer.ROADS_HOLD_MAX_MS)
      return
    }
    const waiting = this.roadsWaiting
    this.roadsWaiting = undefined
    if (waiting && this.terrainOrigin?.lat === waiting.lat && this.terrainOrigin.lng === waiting.lng) this.buildRoads(waiting.lat, waiting.lng, waiting.radiusM)
  }

  /** How far a patch may be from where the roads in hand were asked round and still be served by them: a sliver of their edge, nobody sees. */
  private static readonly ROADS_SAME_PLACE_M = 25

  /** Whether the roads in hand, asked `held.radiusM` round where they were asked, hold all that a patch at (lat, lng) asks `radiusM` round. */
  private static roadsServe(held: { lat: number, lng: number, radiusM: number, askedLat?: number, askedLng?: number }, lat: number, lng: number, radiusM: number): boolean {
    const from = geoToLocalMeters(lat, lng, held.askedLat ?? held.lat, held.askedLng ?? held.lng)
    const moved = Math.hypot(from.x, from.z)
    return moved <= SceneRenderer.ROADS_SAME_PLACE_M && radiusM <= held.radiusM + SceneRenderer.ROADS_SAME_PLACE_M - moved
  }

  /**
   * Lays the rivers, lakes and ponds over the patch just built (see WaterSystem): those the relief was pressed down to (see WaterBeds), or else asks
   * the water provider, as for the roads: awaited by nobody but a held first frame, and a refusal is one fewer thing drawn. For someone flying (see TerrainReach.flying)
   * nothing is drawn: from an aircraft the photograph under the scene already shows a lake, and a county's ponds are a large download.
   */
  private buildWater(lat: number, lng: number, patchRadiusM: number, built?: WaterSurface[], later?: Promise<WaterSurface[]>): void {
    const provider = this.terrainProviders.water
    if (!provider || TerrainReach.flying(this.observerElevationM)) {
      this.clearWater()
      return
    }
    const radiusM = TerrainReach.networkRadiusFor(patchRadiusM)
    if (built) {
      this.waterSurfaces = { lat, lng, radiusM, surfaces: built }
      this.awaitArrival(this.drapeWater(built, lat, lng, radiusM), SceneRenderer.ROADS_PATIENCE_MS)
        .catch(error => console.warn("Water not drawn:", error))
      return
    }
    const held = this.waterSurfaces
    if (held && held.lat === lat && held.lng === lng && held.radiusM === radiusM) {
      void this.drapeWater(held.surfaces, lat, lng, radiusM)
      return
    }
    // What was in hand for the ground the observer drove on from is still the water round them until this place's comes, as for the roads.
    if (held && Math.hypot(geoToLocalMeters(lat, lng, held.lat, held.lng).x, geoToLocalMeters(lat, lng, held.lat, held.lng).z) <= held.radiusM) {
      void this.drapeWater(held.surfaces, lat, lng, radiusM)
    }
    this.awaitArrival((later ?? provider.getWater(boundsAroundObserver(lat, lng, radiusM)))
      .then(surfaces => {
        // Against the place, as for the roads (see buildRoads).
        if (this.terrainOrigin?.lat !== lat || this.terrainOrigin?.lng !== lng) return
        this.waterSurfaces = { lat, lng, radiusM, surfaces }
        return this.drapeWater(surfaces, lat, lng, radiusM)
      }), SceneRenderer.ROADS_PATIENCE_MS)
      .catch(error => {
        console.warn("Water unavailable, drawing none:", error)
      })
  }

  /** Lays surfaces already in hand on the relief as it stands now, loading what draws them the first time there are any. */
  private async drapeWater(surfaces: WaterSurface[], lat: number, lng: number, radiusM: number): Promise<void> {
    if (surfaces.length === 0 && !this.waterSystem) return
    const system = await this.loadWaterSystem()
    const patch = this.terrainMesh
    if (!patch) return
    system.group.position.copy(patch.position)
    system.set(surfaces, lat, lng, (x, z) => this.groundYOfPatch(patch, x, z), radiusM, this.patchSpacingM(patch))
    Reflections.reflectOn(system.group)
    this.waterAttribution = system.count > 0 ? this.terrainProviders.water?.attribution : undefined
    this.compileGroundChange(system.group)
    this.render()
  }

  private loadWaterSystem(): Promise<WaterSystem> {
    return this.waterSystemLoading ??= import("./WaterSystem.js").then(({ WaterSystem }) => {
      const system = new WaterSystem()
      this.scene.add(system.group)
      this.waterSystem = system
      return system
    })
  }

  private clearWater(): void {
    this.waterSystem?.clear()
    this.waterAttribution = undefined
  }

  /**
   * Stands the crops of the year on the patch just built (see CropSystem): the fields of the register, as they look on the day of the recording. As far as
   * the roads are asked, past which a field is the photograph's. None with no date, nor for someone flying.
   */
  private buildCrops(lat: number, lng: number, patchRadiusM: number): void {
    const provider = this.terrainProviders.crops
    const date = this.surveyDate
    if (!provider || !date || TerrainReach.flying(this.observerElevationM)) {
      this.clearCrops()
      return
    }
    const radiusM = TerrainReach.roadsRadiusFor(patchRadiusM)
    const year = date.getUTCFullYear()
    const held = this.cropFields
    if (held && held.year === year) {
      const { x, z } = geoToLocalMeters(lat, lng, held.lat, held.lng)
      // What was in hand for the ground the observer drove on from still stands round them until this place's comes, as for the water.
      if (Math.hypot(x, z) <= held.radiusM) void this.drapeCrops(held.fields, lat, lng, radiusM)
      if (held.lat === lat && held.lng === lng && held.radiusM === radiusM) return
    } else {
      this.clearCrops()
    }
    this.awaitArrival(provider.getCrops(boundsAroundObserver(lat, lng, radiusM), year)
      .then(fields => {
        // Against the place and the day, as for the roads (see buildRoads).
        if (this.terrainOrigin?.lat !== lat || this.terrainOrigin?.lng !== lng || this.surveyDate?.getUTCFullYear() !== year) return
        this.cropFields = { lat, lng, radiusM, year, fields }
        return this.drapeCrops(fields, lat, lng, radiusM)
      }), SceneRenderer.ROADS_PATIENCE_MS)
      .catch(error => {
        console.warn("Crops unavailable, drawing none:", error)
      })
  }

  /** Stands fields already in hand on the relief as it is now, loading what draws them the first time there are any. */
  private async drapeCrops(fields: CropField[], lat: number, lng: number, radiusM: number): Promise<void> {
    const laying = ++this.cropLaying
    if (fields.length === 0 && !this.cropSystem) return
    const system = await this.loadCropSystem()
    const patch = this.terrainMesh
    const date = this.surveyDate
    if (laying !== this.cropLaying || !patch || !date) return
    const lattice = RailwayCuttings.sourcePosition(patch)
    const from = this.grassReference ?? { lat, lng }
    const steps = system.laying(fields, { date, lat, lng, eyeM: SceneRenderer.CROP_EYE_M + this.observerElevationM, stage: this.cropStage }, {
      heightAt: (x, z) => this.groundYOfPatch(patch, x, z), radiusM, grain: geoToLocalMeters(from.lat, from.lng, lat, lng),
      lattice: { spacingM: this.patchSpacingM(patch), x: lattice.getX(0), z: lattice.getZ(0), near: NearRelief.of(patch) }
    })
    // At once where none stands yet, a few milliseconds a frame where those of the last patch still do: somebody who drives is not stopped for them.
    const budgetMs = system.count > 0 ? SceneRenderer.CROPS_BUDGET_MS : Infinity
    let deadline = performance.now() + budgetMs
    while (!steps.next().done) {
      if (performance.now() < deadline) continue
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      if (laying !== this.cropLaying) return
      deadline = performance.now() + budgetMs
    }
    system.group.position.copy(patch.position)
    this.cropAttribution = system.count > 0 ? this.terrainProviders.crops?.attribution : undefined
    this.compileGroundChange(system.group)
    this.render()
  }

  /** The eyes of somebody standing, over the ground under them. */
  private static readonly CROP_EYE_M = 1.6
  /** How long of a frame the fields of a next patch may take. */
  private static readonly CROPS_BUDGET_MS = 4
  /** The last laying of the fields asked for: one it is not any more stops. */
  private cropLaying = 0

  private loadCropSystem(): Promise<CropSystem> {
    return this.cropSystemLoading ??= import("./CropSystem.js").then(({ CropSystem }) => {
      const system = new CropSystem()
      this.scene.add(system.group)
      this.cropSystem = system
      return system
    })
  }

  /** The state the recording says the fields were in (see Crops). */
  private cropStage?: CropStage

  /** Says what state the fields were in, or that nothing does: those in hand are laid again when it changes. Cheap to call every tick. */
  setCropStage(stage: CropStage | undefined): void {
    if (stage === this.cropStage) return
    this.cropStage = stage
    const held = this.cropFields
    const origin = this.terrainOrigin
    if (held && origin && held.lat === origin.lat && held.lng === origin.lng) void this.drapeCrops(held.fields, held.lat, held.lng, held.radiusM)
  }

  private clearCrops(): void {
    this.cropLaying++
    this.cropSystem?.clear()
    this.cropAttribution = undefined
  }

  /**
   * Lays the railways over the patch just built (see RailwaySystem), as the roads are: asked of the provider, awaited by nobody but a held first
   * frame, and a refusal is one fewer thing drawn. None for someone flying (see TerrainReach.flying): from an aircraft the photograph under the scene shows the line.
   */
  /** The day of the recording, which decides what of a survey of today is drawn (see SurveyEra). */
  private surveyDate?: Date

  /**
   * Says which day the scene is of, for what of today's surveys stood then (see SurveyEra): the roads and railways in hand are laid again when
   * that changes what is drawn. Cheap to call every tick.
   */
  setSurveyDate(date: Date | undefined): void {
    if (date?.getTime() === this.surveyDate?.getTime()) return
    const month = (d?: Date) => d === undefined ? undefined : d.getUTCFullYear() * 12 + d.getUTCMonth()
    if (month(date) === month(this.surveyDate)) {
      // The roads stand from one month to another, a crop turns in a week.
      this.surveyDate = date
      if (this.terrainOrigin) this.buildCrops(this.terrainOrigin.lat, this.terrainOrigin.lng, this.terrainRadius)
      return
    }
    const roadsBefore = SurveyEra.stood(this.surveyDate)
    this.discardAhead()
    this.surveyDate = date
    const origin = this.terrainOrigin
    if (!origin) return
    // Today's roads are asked only for a recording of their time (see buildRoads): asked, or taken away, when the day crosses it.
    if (SurveyEra.stood(date) !== roadsBefore) this.buildRoads(origin.lat, origin.lng, this.terrainRadius)
    const roads = this.roadWays
    const provider = this.terrainProviders.roads
    if (roads && provider && roads.lat === origin.lat && roads.lng === origin.lng) this.drapeRoads(roads.ways, roads.lat, roads.lng, provider.contemporary)
    this.buildCrops(origin.lat, origin.lng, this.terrainRadius)
    const rails = this.railwayLines
    if (rails && rails.lat === origin.lat && rails.lng === origin.lng) void this.drapeRailways(rails.lines, rails.lat, rails.lng, rails.radiusM)
  }

  private buildRailways(lat: number, lng: number, patchRadiusM: number): void {
    const provider = this.terrainProviders.railways
    if (!provider || TerrainReach.flying(this.observerElevationM)) {
      this.clearRailways()
      return
    }
    const radiusM = TerrainReach.networkRadiusFor(patchRadiusM)
    const held = this.railwayLines
    if (held && held.lat === lat && held.lng === lng && held.radiusM === radiusM) {
      void this.drapeRailways(held.lines, lat, lng, radiusM)
      return
    }
    // What was in hand for the ground the observer drove on from is still the track round them until this place's comes, as for the roads.
    if (held && Math.hypot(geoToLocalMeters(lat, lng, held.lat, held.lng).x, geoToLocalMeters(lat, lng, held.lat, held.lng).z) <= held.radiusM) {
      void this.drapeRailways(held.lines, lat, lng, radiusM)
    }
    this.awaitArrival(provider.getRailways(boundsAroundObserver(lat, lng, radiusM))
      .then(lines => {
        // Against the place, as for the roads (see buildRoads).
        if (this.terrainOrigin?.lat !== lat || this.terrainOrigin?.lng !== lng) return
        this.railwayLines = { lat, lng, radiusM, lines }
        return this.drapeRailways(lines, lat, lng, radiusM)
      }), SceneRenderer.ROADS_PATIENCE_MS)
      .catch(error => {
        console.warn("Railways unavailable, drawing none:", error)
      })
  }

  /** Lays lines already in hand on the relief as it stands now, loading what draws them the first time there are any above the ground. */
  private async drapeRailways(all: RailwayLine[], lat: number, lng: number, radiusM: number): Promise<void> {
    // Only the lines that were there on the recording's day (see SurveyEra).
    const lines = this.terrainProviders.railways?.contemporary === false ? all : all.filter(line => SurveyEra.stood(this.surveyDate, line.since, line.until))
    const token = ++this.railwayDrapeToken
    this.railwayPreparing = false
    if (!this.railwaySystem && !lines.some(line => line.level >= 0)) return
    const patch = this.terrainMesh
    if (!patch) return
    this.railwayPreparing = true
    const { RailwaySystem } = await import("./RailwaySystem.js")
    const system = new RailwaySystem()
    let installed = false
    const active = () => token === this.railwayDrapeToken && patch === this.terrainMesh && !this.contextReleased &&
      this.terrainOrigin?.lat === lat && this.terrainOrigin?.lng === lng
    try {
      system.group.position.copy(patch.position)
      const lattice = RailwayCuttings.sourcePosition(patch)
      system.setGroundSpacing(this.patchSpacingM(patch), lattice.getX(0), lattice.getZ(0), NearRelief.of(patch))
      system.setCrossingRoads(this.roadWays?.ways ?? [], lat, lng)
      // Read the original lattice, not the previous cutting, while the replacement
      // is prepared. Keep both the old track and terrain intact until it is ready.
      const steps = (function* (ground: (x: number, z: number) => number) {
        yield* system.layInSteps(lines, lat, lng, ground, radiusM)
        yield* system.fitGroundInSteps(patch)
      })(this.heightSampler(patch))
      let deadline = performance.now() + 8
      try {
        while (active()) {
          if (steps.next().done) break
          if (performance.now() < deadline) continue
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
          deadline = performance.now() + 8
        }
      } finally { steps.return(undefined) }
      if (!active()) return
      this.installRailways({ system, lines: all }, lat, lng, radiusM)
      installed = true
      Reflections.reflectOn(system.group)
      this.compileGroundChange(system.group)
      if (this.decorCurrentPose) this.updateDecorAnchoring(this.decorReferencePose, this.decorCurrentPose, this.decorTime)
      this.render()
    } finally {
      if (!installed) system.dispose()
      if (token === this.railwayDrapeToken) this.railwayPreparing = false
    }
  }

  private clearRailways(): void {
    this.railwayDrapeToken++
    this.railwayPreparing = false
    const patch = this.terrainMesh
    if (patch) this.railwaySystem?.restoreGround(patch)
    this.railwaySystem?.clear()
    if (patch) this.railwaySystem?.fitGround(patch)
    this.railwayAttribution = undefined
  }

  /** Lays ways already in hand on the relief as it stands right now — see RoadSystem.set on why
   * this is done again for every patch rather than skipped when nothing about the roads changed. */
  /**
   * The roads the recording's own plan draws — see StatedRoad.
   *
   * Laid as soon as there is relief to lay them on, and re-laid with every patch, exactly like the
   * surveyed ones: a carriageway belongs to the ground under it.
   */
  /**
   * The ways of the survey the author adopted as roads of the decor (see DecorObject.wayId), which its network no longer draws: laid again without
   * them when they change.
   */
  setAdoptedRoads(ids: ReadonlySet<string>): void {
    if (ids.size === this.adoptedWays.size && [...ids].every(id => this.adoptedWays.has(id))) return
    this.discardAhead()
    this.adoptedWays = ids
    const held = this.roadWays
    const provider = this.terrainProviders.roads
    if (held && provider && this.terrainOrigin?.lat === held.lat && this.terrainOrigin?.lng === held.lng) this.drapeRoads(held.ways, held.lat, held.lng, provider.contemporary)
  }

  /** The roads the survey reports round the place, as it reported them, and whose they are: what an author can adopt (see DecorRoads.fromSurveyed). */
  surveyedRoads(): { ways: readonly RoadWay[], attribution?: string } | undefined {
    const held = this.roadWays
    return held ? { ways: held.ways, attribution: this.terrainProviders.roads?.attribution } : undefined
  }

  setStatedRoads(roads: StatedRoad[]): void {
    if (roads === this.statedRoads) return
    this.statedRoads = roads
    this.drapeStatedRoads()
    this.render()
  }

  private drapeStatedRoads(): void {
    const patch = this.terrainMesh
    if (!patch) return
    this.roadSystem.group.position.copy(patch.position)
    this.roadSystem.setGroundSpacing(this.patchSpacingM(patch), NearRelief.of(patch))
    this.roadSystem.setStated(this.statedRoads, (x, z) => this.groundYOfPatch(patch, x, z))
  }

  /**
   * What an investigator drew over the place — see InvestigatorTrace. Cheap to call every tick: the
   * renderer keeps the array it was last given, and loads the module that draws them only when
   * there is something to draw.
   */
  setTraces(traces: InvestigatorTrace[], labels: ReadonlyMap<string, string> = new Map()): void {
    if (traces === this.traces && labels === this.traceLabels) return
    this.traces = traces
    this.traceLabels = labels
    if (traces.length === 0 && !this.traceSystem) return
    void this.loadTraceSystem().then(() => {
      this.drapeTraces()
      this.render()
    })
  }

  /** Shows or hides the traces without forgetting them. */
  setTracesShown(shown: boolean): void {
    if (shown === this.tracesShown) return
    this.tracesShown = shown
    this.drapeTraces()
    this.render()
  }

  private loadTraceSystem(): Promise<void> {
    return this.traceSystemLoading ??= import("./TraceSystem.js").then(({ TraceSystem }) => {
      const system = new TraceSystem(HUD_LAYER)
      this.scene.add(system.group)
      this.traceSystem = system
    })
  }

  private drapeTraces(): void {
    const system = this.traceSystem
    const patch = this.terrainMesh
    const origin = this.terrainMeshOrigin
    if (!system || !patch || !origin) return
    system.group.position.copy(patch.position)
    system.set(this.tracesShown ? this.traces : [], this.traceLabels, origin.lat, origin.lng, this.siteElevationM, (x, z) => this.groundYOfPatch(patch, x, z))
  }

  /**
   * The footprints of the buildings of the decor, in the frame of roads laid round (lat, lng): where the walls of the streets stand (see
   * StreetFacades). Nothing that moves, and nothing the observer is inside of.
   */
  private buildingFootprints(lat: number, lng: number): Footprint[] {
    const from = this.decorOriginInRoads(lat, lng)
    return this.decorObjects.filter(object => object.kind === "building" && !object.observerSide && !object.track).map(object => {
      const natural = DecorSystem.naturalSize(object.kind, object.floors, object.lamp?.shade)
      const heading = (object.headingDeg ?? 0) * Math.PI / 180
      return {
        x: from.x + object.eastM, z: from.z - object.northM, alongX: Math.sin(heading), alongZ: -Math.cos(heading),
        halfAlongM: (object.sizeM?.lengthM ?? natural.lengthM) / 2, halfAcrossM: (object.sizeM?.widthM ?? natural.widthM) / 2
      }
    })
  }

  /** Where the decor's reference stands in the frame of roads laid round (lat, lng): decor is placed from it (see updateDecorAnchoring). */
  private decorOriginInRoads(lat: number, lng: number): { x: number, z: number } {
    const reference = this.decorReferencePose
    return reference?.lat !== undefined && reference.lng !== undefined ? geoToLocalMeters(reference.lat, reference.lng, lat, lng) : { x: 0, z: 0 }
  }

  /** The public lamps of the decor that stand where somebody put them, in the frame of roads laid round (lat, lng): not the supposed ones (see StreetLampSpec.supposed). */
  private surveyedLamps(lat: number, lng: number): { x: number, z: number }[] {
    const from = this.decorOriginInRoads(lat, lng)
    return this.decorObjects.filter(object => object.kind === "streetlight" && !object.lamp?.supposed && !object.track)
      .map(object => ({ x: from.x + object.eastM, z: from.z - object.northM }))
  }

  /**
   * How far each supposed lamp is drawn from where it was put, east and north: to the kerb of the street it stands in as the roads are laid (see
   * RoadSystem.atKerb). A supposed lamp was put a guessed width from a line of another survey, and fell in the carriageway as often as not.
   */
  private readonly lampNudges = new Map<string, { eastM: number, northM: number }>()

  private lampsToKerb(lat: number, lng: number): void {
    this.lampNudges.clear()
    const from = this.decorOriginInRoads(lat, lng)
    for (const object of this.decorObjects) {
      if (object.kind !== "streetlight" || !object.lamp?.supposed || object.track) continue
      const x = from.x + object.eastM
      const z = from.z - object.northM
      const kerb = this.roadSystem.atKerb(x, z)
      if (kerb.x !== x || kerb.z !== z) this.lampNudges.set(object.id, { eastM: kerb.x - x, northM: -(kerb.z - z) })
    }
  }

  /** Whether `next` is `previous` with nothing changed but where each object stands: the same objects, in the same order, each otherwise the same. */
  private static onlyMoved(previous: readonly DecorObject[], next: readonly DecorObject[]): boolean {
    if (previous.length !== next.length || previous.length === 0) return false
    return previous.every((before, at) => SceneRenderer.sameButWhere(before, next[at]))
  }

  /** Whether `after` is `before` with nothing changed but where it stands. */
  private static sameButWhere(before: DecorObject, after: DecorObject): boolean {
    if (before.id !== after.id || (before.track?.length ?? -1) !== (after.track?.length ?? -1)) return false
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    for (const key of keys) {
      if (key === "eastM" || key === "northM" || key === "track") continue
      if ((before as unknown as Record<string, unknown>)[key] !== (after as unknown as Record<string, unknown>)[key]) return false
    }
    return true
  }

  /**
   * Lays the streets again when the buildings or the lamps of the decor were planted, moved or taken away (see StreetFacades): where they stand in
   * the WORLD, not from where the recording sets off, which an observer walking moves at every step without anything moving.
   */
  private layStreetsIfWallsMoved(decor: readonly DecorObject[]): void {
    const held = this.roadWays
    const provider = this.terrainProviders.roads
    if (!held || !provider) return
    const walls = this.wallsOf(decor, held.lat, held.lng)
    const before = this.roadWalls
    // A tenth of a metre: what a walk's rounding of the decor moves it by over a long way, and a wall moved by less is not a street laid otherwise.
    const same = before?.lat === held.lat && before.lng === held.lng && before.walls.length === walls.length
      && before.walls.every((wall, at) => wall.what === walls[at].what && Math.hypot(wall.x - walls[at].x, wall.z - walls[at].z) < 0.1)
    if (!same) this.drapeRoads(held.ways, held.lat, held.lng, provider.contemporary)
  }

  /** The buildings and lamps of the decor, each what it is and where it stands in the frame of roads laid round (lat, lng), the one their walls are read in. */
  private wallsOf(decor: readonly DecorObject[], lat: number, lng: number): { what: string, x: number, z: number }[] {
    const from = this.decorOriginInRoads(lat, lng)
    return decor.filter(object => object.kind === "building" || object.kind === "streetlight").map(object => ({
      what: `${object.kind}:${object.lamp?.supposed ? "s" : ""}${object.headingDeg ?? 0}:${object.sizeM?.widthM ?? ""}:${object.sizeM?.lengthM ?? ""}`,
      x: from.x + object.eastM, z: from.z - object.northM
    }))
  }

  /** Where the buildings and lamps of the decor stood when the roads round (lat, lng) were last laid by them: others, and the streets are laid again. */
  private roadWalls?: { lat: number, lng: number, walls: { what: string, x: number, z: number }[] }

  private drapeRoads(all: RoadWay[], lat: number, lng: number, contemporary: boolean): void {
    const patch = this.terrainMesh
    if (!patch) return
    const steps = this.surveyedSteps(this.roadSystem, patch, all, lat, lng, contemporary, TerrainReach.roadsRadiusFor(this.terrainRadius))
    while (!steps.next().done) { /* The current patch needs its streets immediately. */ }
    this.roadWalls = { lat, lng, walls: this.wallsOf(this.decorObjects, lat, lng) }
    this.lampsToKerb(lat, lng)
    this.roadAttribution = all.length > 0 ? this.terrainProviders.roads?.attribution : undefined
    this.compileGroundChange(this.roadSystem.group)
    this.render()
  }

  private surveyedSteps(system: RoadSystem, patch: Mesh, all: RoadWay[], lat: number, lng: number, contemporary: boolean, reach: number, view?: RoadView): Generator<void> {
    // Today's network, of which only what stood on the recording's day (see SurveyEra): all of it stays in hand, for the author to adopt a way.
    const ways = contemporary ? all.filter(way => SurveyEra.stood(this.surveyDate, way.since, way.until)) : all
    // In the PATCH's own frame, not the world's: see the doc comment on the line that carries the
    // patch's position over to the road group.
    system.group.position.copy(patch.position)
    system.setGroundSpacing(this.patchSpacingM(patch), NearRelief.of(patch))
    // A way the author adopted is a road of the decor now, drawn whole with the others (see setStatedRoads): not again, faint, under it.
    const adopted = this.adoptedWays.size === 0 ? ways : ways.filter(way => !this.adoptedWays.has(way.id))
    // Only what can be seen, from wherever the survey came (see RoadsSeen): a frozen snapshot or an archive answers a whole square, a live survey
    // asked for the ground seen only, and the scene is the same picture either way.
    const surveyed = this.seenRoadsOf(adopted, lat, lng, reach, view)
    return system.layInSteps(surveyed, lat, lng, (x, z) => this.groundYOfPatch(patch, x, z), contemporary, reach,
      new StreetFacades(this.buildingFootprints(lat, lng), this.surveyedLamps(lat, lng)))
  }

  /** Enables/disables the N/NE/E/SE/S/SO/O/NO horizon labels feature — a fixed compass reference,
   * unrelated to astronomy/time, so it's built once and left alone rather than rebuilt on every
   * setAstronomy() call the way the sky/stars are. Building them doesn't make them visible on its
   * own — they start hidden until setCompassForced(true), see its own doc comment. */
  setShowCompass(show: boolean): void {
    if (this.showCompass === show) return
    this.showCompass = show
    this.disposeCompassLabels()
    if (show) this.buildCompassLabels()
    this.render()
  }

  /** The sixteen points of the compass as the reader's language names them (see Compass), or
   * undefined for English — what the horizon labels are drawn with. Relabels them when they are
   * already built: the names arrive after the scene is up (see SceneElement.naming). */
  setCompassPoints(points: readonly string[] | undefined): void {
    if (this.compassPoints === points) return
    this.compassPoints = points
    if (!this.showCompass) return
    this.disposeCompassLabels()
    this.buildCompassLabels()
    this.render()
  }

  private compassPoints?: readonly string[]

  /**
   * Sets how far the Sun's dazzle actually reaches, from how much of its light is arriving.
   *
   * The chain is every real thing standing between the Sun and the retina, and none of it is a
   * dial: the atmosphere it shone through (five magnitudes' worth at the horizon — see
   * atmosphericExtinctionMag), the cloud in front of it, and how much of its disc is behind the
   * ground or a roof. The reader's own intensity dial multiplies all of that, and is the only part
   * that is a preference.
   *
   * Because the veil goes as the inverse square of the angle, the blazing core's radius comes out
   * as the SQUARE ROOT of this — so a Sun a hundred times dimmed at the horizon does not vanish,
   * it shrinks tenfold, which is the sunset a reader was asking for and the opposite of a light
   * being switched off.
   */
  /**
   * The Sun's veil, from the light arriving: Stiles and Holladay's k·E/θ² (see Veil), E what the
   * air, the cloud and the ground in front of the disc let through.
   *
   * CHECKED AGAINST PHOTOGRAPHS, which came with their own ruler: a 22-degree halo is a known
   * angle, and two halo photographs put the Sun's white core at about two and a half degrees of
   * radius. With the Sun high in a clear sky, a hundred thousand lux, the law reaches nine tenths of
   * the eye's response at three degrees and nineteen twentieths at under two: the same core, with
   * no number chosen for it. The display-space calibration this replaces (a veil reaching white at
   * 2.05 degrees) was set to that same measurement.
   */
  private applyDazzleStrength(): void {
    if (!this.lensFlare) return
    // Already through the air and the cloud (see setBodyMesh); what the ground or a roof hides of
    // the disc is taken here.
    const [r, g, b] = this.sunArriving
    const green = Math.max(g, 1e-30)
    this.lensFlare.uniforms.uDazzleColour.value.setRGB(r / green, 1, b / green)
    // Scattered by an eye's media, or by a lens when the picture is a recording's (see Veil.LENS_K).
    this.lensFlare.uniforms.uVeilStrength.value = (this.medium ? Veil.LENS_K : Veil.K) * g * this.sunUnhiddenFraction
  }

  /** What arrives of the Sun's light at the eye, relative, per channel — see arrivingIlluminance. */
  private sunArriving: [number, number, number] = [0, 0, 0]

  /** Shows/hides the compass labels built by setShowCompass — cheap visibility toggle, never
   * rebuilds the sprites. A observer's heading matters while it is being set, not as an overlay
   * competing with the scene the rest of the time: SceneElement shows them while the pointer is
   * over the scene, or when told to (see SceneElement.setCompassForced). The editor draws its own,
   * over the picture (see SightingEditorElement.showOrientation). */
  setCompassForced(forced: boolean): void {
    if (this.compassForced === forced) return
    this.compassForced = forced
    this.updateCompassVisibility()
  }

  private updateCompassVisibility(): void {
    const visible = this.compassForced
    if (!this.compassSprites.some(sprite => sprite.visible !== visible)) return
    for (const sprite of this.compassSprites) sprite.visible = visible
    // Hover changes a viewing aid, not the observation. Keep the film and its progress intact: but not while playing, when the film is not
    // what is shown (see poseFollows), and showing it flashed an old pose over the playing picture.
    if (this.developingExposure && !this.framesDriven) {
      if (this.exposureInstantsDone > 0) this.presentExposure()
    } else this.render()
  }

  /**
   * Applies the weather condition at the current playhead — unlike the static single condition
   * this used to always be, weather is now itself resolved per-tick from a keyframe track (see
   * Sighting.resolveWeatherAt), so this method is now called every tick from setAstronomy just
   * like setObserverPose/setTerrainOrigin are. That means it can no longer dedupe on reference
   * equality (resolveWeatherAt/getInterpolatedWeatherAt allocate a fresh object every call, even
   * when every field is unchanged) — see weatherEquals, a plain field-by-field comparison, which
   * is what actually gates the expensive part below (cloud/precipitation geometry rebuilds) so a
   * per-tick call while weather is holding steady stays a cheap no-op. Cloud *lighting* still
   * needs the sun's current position every tick regardless (see updateCloudLighting, also called
   * from setAstronomy) since it must keep reacting to sunrise/sunset independent of this.
   */
  setWeather(weather: Weather): void {
    // Called every tick: the memo is forgotten only when the weather really changed, or it would
    // never outlive a single frame.
    if (weatherEquals(this.weather, weather)) return
    this.cloudTransmissionMemo.clear()
    const previous = this.weather
    this.weather = weather
    // Each part of the sky is restated only when what it is made from has changed. A weather
    // blending between two keyframes changes some field on every frame, and restating everything
    // re-seeded the rain and restarted its clock each time: during any transition, of the clouds as
    // much as of the rain, the drops stood still on the image — and halos and bows were rebuilt at
    // every frame for nothing.
    const clouds = !cloudsEqual(previous, weather)
    const precipitationKind = previous.precipitationType !== weather.precipitationType
    const precipitationAmount = previous.precipitationIntensity !== weather.precipitationIntensity
      || previous.precipitationAmount !== weather.precipitationAmount
    // A day that lets one see farther, or less far, than the far ring reaches: the ring is built again to that reach (see buildFarRing).
    if (previous.visibilityKm !== weather.visibilityKm && this.terrainMesh && this.terrainMeshOrigin
      && TerrainReach.farRingRadiusFor(weather.visibilityKm) !== TerrainReach.farRingRadiusFor(previous.visibilityKm)) {
      this.buildFarRing(this.terrainMeshOrigin.lat, this.terrainMeshOrigin.lng, this.terrainRadius, this.terrainMesh, this.siteElevationM)
    }
    if (previous.relativeHumidity !== weather.relativeHumidity || previous.visibilityKm !== weather.visibilityKm || precipitationKind || precipitationAmount) {
      // The same haze that makes the sky milky makes the distance pale, and what is falling
      // thins it further: one air for both.
      this.restateHaze()
    }
    if (clouds) {
      this.buildClouds()
      this.buildCirrus()
    }
    if (precipitationKind) this.buildPrecipitation()
    else if (precipitationAmount) this.updatePrecipitationDensity()
    // The ice display and the bows are the weather's as much as the clouds are — how much cirrus,
    // how its crystals fall, whether it rains — and they were only restated with the sky: a weather
    // track that tumbled the crystals over nine seconds reached the display at a single instant of
    // them, whenever the sky next happened to be restated.
    if (this.lastAstronomy) {
      if (clouds) {
        this.buildIceHalos(this.lastAstronomy.sun, this.lastAstronomy.moon)
        // And the Moon's corona, which is the new cloud's as much as the Moon's: without this, a
        // veil that arrived after the sky was last restated left the glow of the sky before it.
        this.buildLunarDiffraction(this.lastAstronomy.moon)
      }
      if (clouds || precipitationKind || precipitationAmount) this.buildRainbow(this.lastAstronomy.sun, this.lastAstronomy.moon)
    }
    this.lightningArmed = weather.storm && weather.cloudDarkness >= LIGHTNING_MIN_DARKNESS
    this.syncAnimationLoop()
    this.render()
  }

  /** Rebuilds the decor scenery (buildings/trees/streetlights/vehicles/other observers) whenever
   * the list itself changes — see decorObjects' own doc comment on why reference equality is
   * enough here, unlike setWeather. Full rebuild rather than diffing every edit, but for the two
   * changes a walk makes over and over to a town of hundreds of objects: all of them moved (see
   * onlyMoved) and more of them planted at the end (see addDecor).
   *
   * Deliberately does NOT set group.position here (unlike before this session) — see
   * updateDecorAnchoring, called separately every tick right after this, which is now the single
   * place decor group positions are ever set. Building at (0,0,0) here is just a harmless default
   * until that runs moments later in the same tick, before the next real render(). */
  setDecor(decor: DecorObject[]): void {
    if (this.decorObjects === decor) return
    this.discardAhead()
    if (SceneRenderer.onlyMoved(this.decorObjects, decor)) {
      // The same objects, each where it was moved to (an observer walking keeps the world where it is by moving all of it back: see
      // SightingEditorElement.keepDecorInPlace): their groups are placed afresh at every tick anyway, and rebuilding the four hundred of a town at
      // every step was most of what a step cost.
      this.decorObjects = decor
      this.decorTerrainRadiusM = SceneRenderer.terrainReachFor(decor, this.observerRoute)
      this.layStreetsIfWallsMoved(decor)
      return
    }
    const added = SceneRenderer.appendedTo(this.decorObjects, decor)
    if (added && this.addDecor(decor, added)) return
    this.decorObjects = decor
    this.decorTerrainRadiusM = SceneRenderer.terrainReachFor(decor, this.observerRoute)
    this.decorModelToken++
    this.decorModelCredits.clear()
    this.pendingTrafficModels.clear()
    for (const group of this.decorGroups.values()) {
      group.removeFromParent()
      DecorSystem.dispose(group)
    }
    this.occluders?.reset()
    this.decorGroups.clear()
    this.mirrors.clear()
    this.streetlightLights.clear()
    this.headlightSystem?.clear(true)
    this.headlightSettings.clear()
    const lighted = SceneRenderer.streetlightsLitOf(decor)
    for (const object of decor) {
      const group = this.buildDecorGroup(object)
      // Built regardless of the object's own *initial* lit state (unlike before this session) —
      // lit can now change mid-recording (see Decor.ts's own resolveDecorLitAt), so a streetlight
      // that starts off but switches on later still needs a real light waiting to be revealed,
      // not one that was never created at all. updateDecorLitState toggles light.visible per tick.
      if (object.kind === "streetlight" && lighted.includes(object)) this.addStreetlightLight(object.id, group, lighted.indexOf(object) < STREETLIGHT_SHADOWING_LIGHTS, object.lamp)
    }
    this.decorLamps = SceneRenderer.lampsOf(this.decorGroups.values())
    this.facadeMeshes = SceneRenderer.facadesOf(this.decorGroups.values())
    // The room the witness is in: the room behind their window, or the cabin of their car (see DecorSystem.describeRoom).
    this.findWitnessRoom()
    this.witnessFacade = undefined
    if (!this.roomReflection.parent) this.scene.add(this.roomReflection)
    this.layStreetsIfWallsMoved(decor)
    // The code of the beams comes in only for a scene that has a vehicle, and a scene that has none never asks for it.
    if (decor.some(candidate => candidate.kind === "vehicle")) void this.loadHeadlights()
    this.syncHeadlightBeams()
    // Toggled here too (not just in updateCelestialLight, which only runs on the next
    // setAstronomy tick): adding the sighting's first-ever decor object shouldn't have to wait an
    // extra tick before it starts actually casting a shadow.
    this.celestialLight.castShadow = this.decorGroups.size > 0 || this.bodySystem.any
    // A lamp built is dark until it is written for the eye: written now, at the instant last drawn, so that a lamp planted on a paused scene (a
    // survey that answers late) is the lamp it is in the very photograph the eye measures next.
    if (this.decorLitAt) this.updateDecorLitState(this.decorLitAt.t, this.decorLitAt.stepMs)
  }

  /**
   * Builds the group of one object of the decor into the scene, and asks for its model: the primitive is in the scene at once and is a complete,
   * correct answer on its own, so a model that takes a second to arrive (or never arrives) costs the viewer nothing but detail (see loadDecorModel).
   */
  private buildDecorGroup(object: DecorObject): Group {
    const group = DecorSystem.build(object, object.lit ?? false)
    this.scene.add(group)
    this.decorGroups.set(object.id, group)
    // What it is made of, for a thermal camera (see thermalRoleOf).
    group.userData.decorKind = object.kind
    if (object.model && object.id.startsWith(TrafficIds.ID_PREFIX)) {
      this.pendingTrafficModels.set(object.id, object)
      // Until it is near enough for its own model, it is drawn as the kind's generic model rather
      // than as the built-in shape (see DEFAULT_DECOR_MODEL).
      void this.awaitArrival(this.loadDecorModel(object, this.decorModelToken, true))
    }
    else if (!this.reuseLoadedDecorModel(object, group)) void this.awaitArrival(this.loadDecorModel(object, this.decorModelToken))
    return group
  }

  /**
   * Builds only what was added at the end of the decor, the rest standing as it was: false, and nothing done, where that would not be the scene a
   * rebuild of the whole decor gives (see setDecor), which then does it.
   *
   * A walk through a town plants what stands ahead as the survey answers (see SurroundingsPlanter.walked), a few dozen buildings at a time onto the
   * four hundred already there; rebuilt whole at every answer, the town cost some fifty milliseconds of a frame each time, every building of it
   * made again, for the few that were new. Vehicles and the traffic are left to the rebuild: their beams and their models are set up for the whole
   * scene at once (see syncHeadlightBeams, pendingTrafficModels).
   */
  private addDecor(decor: DecorObject[], added: readonly DecorObject[]): boolean {
    if (added.some(object => object.kind === "vehicle" || object.id.startsWith(TrafficIds.ID_PREFIX) || this.decorGroups.has(object.id))) return false
    if (new Set(added.map(object => object.id)).size !== added.length) return false
    const previous = this.decorObjects
    this.decorObjects = decor
    const groups = added.map(object => this.buildDecorGroup(object))
    if (!this.retargetStreetlightLights(SceneRenderer.streetlightsLitOf(decor))) {
      for (const object of added) {
        const group = this.decorGroups.get(object.id)
        this.decorGroups.delete(object.id)
        this.pendingTrafficModels.delete(object.id)
        if (group) {
          group.removeFromParent()
          DecorSystem.dispose(group)
        }
      }
      this.decorObjects = previous
      return false
    }
    this.decorTerrainRadiusM = SceneRenderer.terrainReachFor(decor, this.observerRoute)
    this.decorLamps = SceneRenderer.lampsOf(this.decorGroups.values())
    this.facadeMeshes = SceneRenderer.facadesOf(this.decorGroups.values())
    this.findWitnessRoom()
    this.layStreetsIfWallsMoved(decor)
    this.celestialLight.castShadow = this.decorGroups.size > 0 || this.bodySystem.any
    if (this.decorLitAt) this.updateDecorLitState(this.decorLitAt.t, this.decorLitAt.stepMs)
    this.fadeInDecor(groups)
    this.render()
    return true
  }

  /**
   * Brings the groups just added to the decor in over a moment rather than in one frame (see DecorFadeIn): a walk through a town plants what stands
   * ahead as the survey answers, and each answer was a row of houses popping up a hundred metres off. Driven by the time it has been on, so that a
   * scene drawn at a frame a second (a pane out of sight) ends it as soon, and a decor built again meanwhile only leaves it fading groups no longer
   * in the scene.
   */
  private fadeInDecor(groups: readonly Group[]): void {
    if (groups.length === 0) return
    const fades = groups.map(group => new DecorFadeIn(group))
    // The dithered materials are programs of their own the first time: compiled off the thread rather than in the frame they first show in.
    this.compileNextFrameOffThread()
    const start = performance.now()
    const step = () => {
      const share = (performance.now() - start) / DecorFadeIn.DURATION_MS
      for (const fade of fades) share < 1 ? fade.set(share) : fade.end()
      this.render()
      if (share < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  /** The streetlights given a real light: the nearest to where the recording sets off, the nearest of them casting shadows. */
  private static streetlightsLitOf(decor: readonly DecorObject[]): DecorObject[] {
    return decor.filter(object => object.kind === "streetlight")
      .sort((a, b) => Math.hypot(a.eastM, a.northM) - Math.hypot(b.eastM, b.northM)).slice(0, STREETLIGHT_REAL_LIGHTS)
  }

  /**
   * What `next` has more than `previous`, when it is `previous` (each object where it stands now, see onlyMoved) with objects added at its end:
   * undefined otherwise, or when nothing was added.
   */
  private static appendedTo(previous: readonly DecorObject[], next: readonly DecorObject[]): readonly DecorObject[] | undefined {
    if (previous.length === 0 || next.length <= previous.length) return undefined
    return previous.every((before, at) => SceneRenderer.sameButWhere(before, next[at])) ? next.slice(previous.length) : undefined
  }

  /**
   * Tells where the Sun stands for the decor objects that fly: for each, its height above the sea and the Sun's
   * elevation over ITS horizon (see AircraftLighting). The scene's own light is the Sun as the ground sees it, and
   * an aircraft at cruising height keeps the Sun after the ground has lost it, and sees it through the thin air
   * above it, whiter by day and redder at the end of it than the ground does: what it is lit by is worked out
   * again for each, at every tick (see lightFromAbove).
   */
  setDecorSunlight(sunlight: ReadonlyMap<string, DecorSunlight>): void {
    this.decorSunlight = sunlight
  }

  /**
   * Draws the trails the aircraft of a record leave (see AircraftContrails). Cheap to call at every tick: the renderer keeps the array it was
   * last given, and loads the code that draws them only when there is a trail to draw.
   */
  setContrails(trails: readonly ContrailTrail[]): void {
    if (trails === this.contrails) return
    this.contrails = trails
    if (trails.length === 0 && !this.contrailSystem) return
    void this.loadContrailSystem().then(() => {
      this.contrailSystem?.set(this.contrails)
      // At the instant already shown: a still scene has no next tick to draw them at.
      this.updateContrails()
      this.render()
    })
  }

  /**
   * Tells where the Sun stands for the aircraft that leave trails, by id: unlike a decor object's (see setDecorSunlight), the trail is there
   * after its aircraft has gone, and is lit by the Sun at the height it was left at.
   */
  setContrailSunlight(sunlight: ReadonlyMap<string, DecorSunlight>): void {
    this.contrailSunlight = sunlight
  }

  private loadContrailSystem(): Promise<void> {
    return this.contrailSystemLoading ??= import("./ContrailSystem.js").then(({ ContrailSystem }) => {
      const system = new ContrailSystem()
      this.scene.add(system.group)
      this.contrailSystem = system
    })
  }

  /**
   * What a trail of ice scatters of the Sun that reaches it, per channel, in the scene's own units: the light of the Sun at the height of its
   * aircraft, through the air above that height alone and over every cloud there is (see lightFromAbove), and the sky's own light on it.
   * Nothing once the Sun has set for that height: a trail is not a lamp.
   *
   * Single scattering by a thin sheet, not a white body: the light it sends back per unit of its opacity is the irradiance over 4 pi (the same in
   * every direction), which is a third of what a white surface lit by the same Sun would send. Lighting it as a body made it so much brighter
   * than the sky that the faintest, oldest part of a trail was as white on the screen as the youngest, and none seemed to fade.
   */
  private contrailTint(id: string): [number, number, number] {
    const sunlight = this.contrailSunlight.get(id)
    const sun = this.lastAstronomy?.sun
    const k = SceneRenderer.CONTRAIL_SCATTERING
    const sky = this.skyLight.color
    const tint: [number, number, number] = [sky.r * k * 0.5, sky.g * k * 0.5, sky.b * k * 0.5]
    if (sunlight && sun) {
      const lit = AircraftLighting.litFraction(sunlight.sunElevationDeg, sunlight.heightM)
      if (lit > 0) {
        const through = this.air.transmittanceFromSpace(sunlight.heightM, sunlight.sunElevationDeg)
        const illuminance = ForwardDiffraction.illuminanceOf(sun.magnitude) * this.relativeScale
        for (let c = 0; c < 3; c++) tint[c] += k * illuminance * through[c] * lit
      }
    }
    return tint
  }

  private static readonly CONTRAIL_SCATTERING = 1 / (4 * Math.PI)

  /**
   * Draws the events of the sky the recording states (see SkyEventsJson), each kind by its own code (see SkyEventKind): a laser shot across a
   * city, a searchlight, or a kind a module brought. Cheap to call at every tick, as setContrails: a kind whose events did not change is not
   * touched, and the code of a kind is loaded only when there is an event of it to draw. `force` reads the registry again, for a kind a module
   * brought or took away after the events were set.
   */
  setSkyEvents(events: SkyEventsJson | undefined, force = false, startDate?: Date): void {
    this.skyEventsStart = startDate
    if (events === this.skyEventsStated && !force) return
    this.skyEventsStated = events
    let reachChanged = false
    const known = new Set<string>()
    for (const source of SKY_EVENT_SOURCES) {
      const kind = SkyEventKinds.of(source)
      known.add(kind.key)
      const stated = SkyEventKinds.eventsOf(events, kind)
      let layer = this.skyEventLayers.get(kind.key)
      if (layer?.kind !== kind && layer) {
        // The same key, now drawn by another kind's code (a module replaced): the old drawing goes.
        this.disposeSkyEventLayer(kind.key, layer)
        layer = undefined
      }
      if (!layer && stated.length === 0) continue
      if (!layer) {
        layer = { kind, events: stated }
        this.skyEventLayers.set(kind.key, layer)
      } else if (layer.events === stated) continue
      layer.events = stated
      reachChanged ||= kind.reachM !== undefined
      this.loadSkyEventSimulation(layer)
    }
    // A kind no longer in the registry is no longer drawn.
    for (const [key, layer] of this.skyEventLayers) {
      if (known.has(key)) continue
      this.disposeSkyEventLayer(key, layer)
      reachChanged ||= layer.kind.reachM !== undefined
    }
    // The ground has to reach as far as they go (see buildFarRing).
    if (reachChanged && this.terrainMesh && this.terrainMeshOrigin) this.buildFarRing(this.terrainMeshOrigin.lat, this.terrainMeshOrigin.lng, this.terrainRadius, this.terrainMesh, this.siteElevationM)
  }

  private loadSkyEventSimulation(layer: { kind: SkyEventKind, events: readonly SkyEventJson[], simulation?: SkyEventSimulation, loading?: Promise<void> }): void {
    if (layer.simulation) {
      this.updateSkyEvents()
      this.render()
      return
    }
    layer.loading ??= layer.kind.simulation().then(create => {
      // Gone meanwhile: a kind removed, a scene disposed.
      if (this.skyEventLayers.get(layer.kind.key) !== layer) return
      const simulation = create()
      ;(simulation.inSky ? this.celestialGroup : this.scene).add(simulation.object)
      layer.simulation = simulation
      this.updateSkyEvents()
      this.render()
    }, () => undefined)
    // The first frame of a recording waits for it, as it waits for a model: a superbolide that came a moment after the sky did was a sky
    // without it, then a flash.
    this.holdUntil(layer.loading)
  }

  /** A kind's drawing gone, with the light and the glare it gave. */
  private disposeSkyEventLayer(key: string, layer: { simulation?: SkyEventSimulation }): void {
    layer.simulation?.dispose()
    this.skyEventLayers.delete(key)
    this.skyEventLight(key, [])
    this.skyEventGlare(key, [])
    this.skyEventCloudLight(key, [])
  }

  /** Lights the clouds from below with the beams a kind of event of the sky gives (see SkyEventFrame.lightClouds). */
  private skyEventCloudLight(key: string, lights: readonly SkyEventCloudLight[]): void {
    if (lights.length === 0) this.skyEventCloudLights.delete(key)
    else this.skyEventCloudLights.set(key, lights)
    this.layeredClouds?.setLights([...this.skyEventCloudLights.values()].flat(), this.camera.position)
  }

  /** The clouds drawn in volume, as the events of the sky see them (see SkyEventClouds); undefined without any. */
  private skyEventClouds(): SkyEventClouds | undefined {
    const volumes = this.layeredClouds?.volumes ?? []
    if (volumes.length === 0) return undefined
    const eye = this.camera.position
    const point = { x: 0, y: 0, z: 0 }
    return {
      bottomY: Math.min(...volumes.map(volume => volume.uniforms.baseM.value)),
      topY: Math.max(...volumes.map(volume => volume.uniforms.baseM.value + volume.uniforms.thicknessM.value)),
      // The decks' own extinction (see VolumetricClouds' EXTINCTION, a metre per unit of density), at a point taken relative to the eye they are drawn round.
      extinctionAt: (x, y, z) => {
        point.x = x - eye.x
        point.y = y - eye.y
        point.z = z - eye.z
        let density = 0
        for (const volume of volumes) density += volume.densityAt(point)
        return density * VolumetricCloudLayer.EXTINCTION
      },
      dim: material => CloudDimming.apply(material, volumes)
    }
  }

  /** Lights the ground and the sky with the far sources a kind of event of the sky gives (see SkyEventFrame.lightFrom). */
  private skyEventLight(key: string, sources: readonly { position: HorizontalPosition, magnitude: number }[]): void {
    this.emitterLights.set(`skyEvent:${key}`, [], sources.map(source => this.farEmitterOf(source.position, source.magnitude)).filter(emitter => emitter !== undefined))
    this.refreshSkyFlare()
  }

  /** The eye's glare round the bright sources a kind of event of the sky gives (see SkyEventFrame.glareFrom). */
  private skyEventGlare(key: string, sources: readonly { key: string, position: HorizontalPosition, magnitude: number, fade: number }[]): void {
    const prefix = `skyEvent:${key}:`
    const glared = new Set<string>()
    for (const source of sources) {
      const glareKey = prefix + source.key
      const { x, y, z } = horizontalToCartesian(source.position.altitudeDeg, source.position.azimuthDeg, BODY_PLACEMENT_RADIUS)
      const [r, g, b] = this.arrivingIlluminance(source.position, source.magnitude, this.cloudTransmission(source.position))
      this.setGlare(glareKey, x, y, z, [r * source.fade, g * source.fade, b * source.fade], 0, SceneRenderer.POINT_VEIL_HOLD_DEG)
      glared.add(glareKey)
    }
    for (const glareKey of [...this.glareSprites.keys()]) if (glareKey.startsWith(prefix) && !glared.has(glareKey)) this.disposeGlare(glareKey)
  }

  /** How far from `centre` the events of the sky go, metres: the farthest any kind says its events reach. */
  private skyEventReachM(centre: { lat: number, lng: number }): number {
    let reach = 0
    for (const layer of this.skyEventLayers.values()) {
      if (layer.events.length > 0 && layer.kind.reachM) reach = Math.max(reach, layer.kind.reachM(layer.events, centre))
    }
    return reach
  }

  /** How many things the kind `key` draws now (stretches of beam, for the beams). */
  skyEventDrawnCount(key: string): number {
    return this.skyEventLayers.get(key)?.simulation?.drawnCount ?? 0
  }

  /** How many stretches of beam are drawn — see setSkyEvents. */
  get beamSegmentCount(): number {
    return this.skyEventDrawnCount("beams")
  }

  /** Builds the events of the sky as they are at the instant the decor was last placed at, seen from where the eye is now. */
  private updateSkyEvents(): void {
    const reference = this.decorReferencePose
    if (this.skyEventLayers.size === 0 || reference?.lat === undefined || reference.lng === undefined) return
    const current = this.decorCurrentPose
    const observer = {
      lat: current?.lat ?? reference.lat, lng: current?.lng ?? reference.lng,
      heightM: this.siteElevationM + (current?.lat !== undefined ? current.elevationM ?? 0 : reference.elevationM ?? 0)
    }
    const date = this.skyEventsStart ? new Date(this.skyEventsStart.getTime() + this.decorTime) : undefined
    const magnitudeLimit = this.lastAstronomy ? this.magnitudeLimitOf(this.lastAstronomy) : visibleMagnitudeLimit(-90, this.instrumentMagnitudeGain)
    let frame: Omit<SkyEventFrame, "lightFrom" | "glareFrom" | "lightClouds"> | undefined
    for (const [key, layer] of this.skyEventLayers) {
      if (!layer.simulation) continue
      frame ??= {
        observer, date, magnitudeLimit,
        cloudTransmission: position => this.cloudTransmission(position),
        arrivingIlluminance: (position, magnitude, through) => this.arrivingIlluminance(position, magnitude, through),
        transmittanceFromSpace: position => this.air.transmittanceFromSpace(this.siteElevationM + this.observerElevationM, position.altitudeDeg),
        reference: { lat: reference.lat, lng: reference.lng },
        origin: this.bodyOrigin,
        eastScale: this.bodyEastScale,
        siteElevationM: this.siteElevationM,
        eye: this.camera.position,
        pixelRad: this.contrailPixelRad(),
        relativeScale: this.relativeScale,
        air: this.air,
        transmittanceTo: (x, y, z) => this.transmittanceTo(x, y, z),
        groundYAt: (x, z) => this.groundYUnder(x, z),
        clouds: this.skyEventClouds(),
        // Towards where it blows (see Weather.windDirectionDeg).
        wind: {
          eastMS: Math.sin(this.weather.windDirectionDeg * DEG_TO_RAD) * this.weather.windSpeed,
          northMS: Math.cos(this.weather.windDirectionDeg * DEG_TO_RAD) * this.weather.windSpeed
        }
      }
      layer.simulation.update(layer.events, this.decorTime, {
        ...frame,
        lightFrom: sources => this.skyEventLight(key, sources),
        glareFrom: sources => this.skyEventGlare(key, sources),
        lightClouds: lights => this.skyEventCloudLight(key, lights)
      })
    }
    this.render()
  }

  /** Builds the trails as they stand at the instant the decor was last placed at. */
  private updateContrails(): void {
    const sun = this.lastAstronomy?.sun
    this.contrailSystem?.update(this.decorTime, {
      origin: this.bodyOrigin, eye: this.camera.position, pixelRad: this.contrailPixelRad(),
      sun: sun ? horizontalToCartesian(sun.altitudeDeg, sun.azimuthDeg, 1) : undefined
    }, id => this.contrailTint(id))
  }

  /** The angle of one pixel of the picture, radians: what a trail is never drawn thinner than. */
  private contrailPixelRad(): number {
    const heightPx = Math.max(1, this.renderer.getDrawingBufferSize(this.bloomSize).y)
    return Math.max(this.lampBloomRadiusRad() ?? 0, ((this.camera.fov * Math.PI) / 180) / heightPx)
  }

  /** Tells which decor objects are there only for a while, and when — see decorPresence. Applied at the next
   * updateDecorAnchoring, which every tick runs. */
  setDecorPresence(presence: ReadonlyMap<string, { fromMs: number; untilMs: number }>): void {
    this.decorPresence = presence
  }

  /**
   * Points the decor at a different model catalogue, and rebuilds what is already showing from it.
   *
   * Same shape and same reason as setTerrainProviders: choosing a source is the editor's to do (see
   * decorModelSources.ts), and a choice that only took effect on the next unrelated change would
   * read as no choice at all.
   */
  entryOfDecorModel(id: string): Promise<DecorModelEntry | undefined> {
    return this.decorModelProvider.entry(id).catch(() => undefined)
  }

  /** (see entryOfDecorModel) */
  /**
   * Keeps the first frame of a recording held until `arrival` settles too: what it needs before it can be drawn whole that is not the
   * scene's own to fetch (the modules it names, see ModuleSession).
   */
  holdUntil(arrival: Promise<unknown>): void {
    void this.awaitArrival(arrival).catch(() => undefined)
  }

  setDecorModelProvider(provider: DecorModelProvider): void {
    this.decorModelProvider = provider
    const decor = this.decorObjects
    // Rebuilt through setDecor rather than re-fetched in place: a group whose primitive was already
    // replaced by the previous catalogue's model has nothing left to fall back to.
    this.decorObjects = []
    this.setDecor(decor)
  }

  /** Every model credit currently on screen — what the info panel shows beside the recording's own
   * sources. Empty while nothing named a model, or while none has arrived yet. */
  get currentDecorModelCredits(): DecorModelCredit[] {
    return [...this.decorModelCredits.values(), ...this.bodySystem.modelCredits as DecorModelCredit[]]
  }

  /**
   * The relief, as bodies are placed on it (see BodyPlacement.Ground): east and north from the
   * recording's t=0 position, up from the ground there. Read off the same patch the decor stands
   * on, as it stands this tick — so call it after updateDecorAnchoring.
   */
  /**
   * Where a decor object stands in the sky of the eye as drawn now: the middle of what is drawn of it, seen from the camera, degrees from
   * true north and above the horizon. Read off the scene rather than worked out again from the recording, so that it is wherever the
   * relief, the observer's height above the ground and the object's own size put it. Undefined when it is not drawn (not built yet, or
   * outside its span), or where the eye is.
   */
  directionToDecor(id: string): { azimuthDeg: number, altitudeDeg: number } | undefined {
    const group = this.decorGroups.get(id)
    if (!group || !group.visible) return undefined
    group.updateWorldMatrix(true, true)
    const box = new Box3().setFromObject(group)
    if (box.isEmpty()) return undefined
    const centre = box.getCenter(new Vector3())
    const eye = this.camera.getWorldPosition(new Vector3())
    const eastM = centre.x - eye.x, northM = eye.z - centre.z, upM = centre.y - eye.y
    const horizontalM = Math.hypot(eastM, northM)
    if (horizontalM === 0 && upM === 0) return undefined
    return {
      azimuthDeg: ((Math.atan2(eastM, northM) * 180) / Math.PI + 360) % 360,
      altitudeDeg: (Math.atan2(upM, horizontalM) * 180) / Math.PI
    }
  }

  get bodyGround(): Ground {
    const { x, z } = this.bodyOrigin
    const originY = this.groundYUnder(x, z)
    const eastScale = this.bodyEastScale
    // The ground is built curving away round the centre of the widest patch drawn, where it is wide enough to (see TerrainMeshBuilder).
    const curved = this.farRing?.mesh ?? (this.terrainMesh && this.terrainRadius > TerrainReach.ROADS_MAX_RADIUS_M ? this.terrainMesh : undefined)
    const dropAt = curved
      ? (sceneX: number, sceneZ: number) => TerrainReach.curvatureDropM(Math.hypot(sceneX - curved.position.x, sceneZ - curved.position.z))
      : undefined
    return {
      heightAt: (eastM, northM) => this.groundYUnder(x + eastM * eastScale, z - northM) - originY,
      ...(dropAt ? { dropAt: (eastM: number, northM: number) => dropAt(x + eastM * eastScale, z - northM) - dropAt(x, z) } : {})
    }
  }

  /**
   * A body is placed in the frame of where the recording started (its east is metres of that latitude's longitude), while the scene is laid
   * out in the frame of the latitude it is at now (see updateDecorAnchoring): 9 m apart after ten kilometres flown, which is the distance
   * a spot of light 0.5 m from the eye of an airline pilot must not drift by. What turns the one into the other.
   */
  private get bodyEastScale(): number {
    const reference = this.decorReferencePose
    const current = this.decorCurrentPose
    if (reference?.lat === undefined || current?.lat === undefined) return 1
    return Math.cos(current.lat * DEG_TO_RAD) / Math.cos(reference.lat * DEG_TO_RAD)
  }

  /** How much of the body `bodyId` the decor object `decorId` hides from the observer, 0 to 1; undefined if either is not on show. */
  bodyMaskedByDecor(bodyId: string, decorId: string): number | undefined {
    const group = this.decorGroups.get(decorId)
    return group ? this.bodySystem.maskedShare(bodyId, group) : undefined
  }

  /**
   * Stands the bodies of an interpretation in the scene — or none, which is the raw account. See
   * BodySystem. Called every tick after updateDecorAnchoring, whose origin it shares.
   */
  setBodies(states: BodyState[], seconds = 0, ids: readonly string[] = states.map(state => state.id), smoke: readonly SmokeSource[] = [], wind?: { x: number, z: number }): void {
    this.lastBodies = [states, seconds, ids, smoke, wind]
    const { x, z } = this.bodyOrigin
    const sky = this.scatteredSky
    const eastScale = this.bodyEastScale
    if (Math.abs(eastScale - 1) > 1e-9) states = states.map(state => ({ ...state, eastM: state.eastM * eastScale }))
    this.bodySystem.set(states, {
      originX: x, originZ: z, originGroundY: this.groundYUnder(x, z), eye: this.camera.position,
      groundYAt: (px, pz) => this.groundYUnder(px, pz), wind, light: this.plumeLight(),
      occluders: [...this.decorGroups.values()],
      transmittance: (px, py, pz) => this.transmittanceTo(px, py, pz),
      pixelRad: (this.camera.fov * Math.PI) / 180 / Math.max(1, this.renderer.getDrawingBufferSize(this.bloomSize).y),
      daylight: this.daylightOnBodies(),
      sunAloft: this.sunAloft()
    }, seconds, sky ? Object.assign((rgb: readonly [number, number, number], luminance: number) => sky.relativeOfLuminance(rgb, luminance), { recorded: sky.recorded }) : undefined, ids)
    this.bodySystem.setSmoke(smoke, seconds)
    // Something is there to cast a shadow, whatever the decor says.
    if (this.bodySystem.any) this.celestialLight.castShadow = true
    this.fitShadowToBodies()
    // Only ever widened here, over what updateDecorAnchoring has just sized for the decor and the
    // sky: an aircraft of an interpretation 8 km out is as far as one of the decor.
    const needed = this.bodySystem.furthestFrom(this.camera.position) * 1.2
    if (needed > this.camera.far) {
      this.camera.far = needed
      this.camera.updateProjectionMatrix()
    }
  }

  /**
   * What the scene's sun and sky make of a white matt surface at this instant, linear: what dust and
   * smoke are multiplied by (see GroundPlume). The same arithmetic three.js applies to a Lambert
   * surface — each light's irradiance times the albedo over π — for a puff lit on half its surface
   * by the sun and all round by the sky and the ground.
   */
  /** The light falling on what is in the air, for a body under a pixel (see BodyFrame.daylight): the Sun's beam, and the sky's and the ground's. */
  private daylightOnBodies(): BodyFrame["daylight"] {
    const sun = this.celestialLight.color, sunI = this.celestialLight.intensity
    const sky = this.skyLight.color, ground = this.skyLight.groundColor, skyI = this.skyLight.intensity
    return {
      towardSun: this.lightDirection,
      sun: [sun.r * sunI, sun.g * sunI, sun.b * sunI],
      round: [(sky.r + ground.r) / 2 * skyI, (sky.g + ground.g) / 2 * skyI, (sky.b + ground.b) / 2 * skyI],
      sky: [sky.r * skyI, sky.g * skyI, sky.b * skyI],
      ground: [ground.r * skyI, ground.g * skyI, ground.b * skyI]
    }
  }

  /**
   * The Sun a body sees high in the air beyond the scene's own (see BodyFrame.sunAloft), worked out as for an aircraft of the traffic (see
   * lightFromAbove): how high the Sun stands over the horizontal where the body is (tilted from the observer's by its distance over the curved
   * Earth, see AircraftLighting.sunElevationDeg), the share of its disc above that height's horizon, the air above that height alone, and the
   * clouds unless it is over them all. None without a Sun.
   */
  private sunAloft(): BodyFrame["sunAloft"] {
    const sun = this.lastAstronomy?.sun
    if (!sun) return undefined
    const { x, y, z } = horizontalToCartesian(sun.altitudeDeg, sun.azimuthDeg, 1)
    const towardSun = new Vector3(x, y, z)
    const illuminance = ForwardDiffraction.illuminanceOf(sun.magnitude) * this.relativeScale
    const sinAlt = Math.sin(sun.altitudeDeg * DEG_TO_RAD), cosAlt = Math.cos(sun.altitudeDeg * DEG_TO_RAD)
    const towardEast = Math.sin(sun.azimuthDeg * DEG_TO_RAD), towardNorth = Math.cos(sun.azimuthDeg * DEG_TO_RAD)
    const ground = this.sceneSunBeam
    let clouds: number | undefined
    return {
      towardSun,
      beamAt: (eastM, northM, upM) => {
        const heightM = this.siteElevationM + Math.max(0, upM)
        // The body's vertical leans from the observer's by the angle its distance makes at the Earth's centre, towards where it is.
        const tilt = (towardEast * eastM + towardNorth * northM) / SceneRenderer.EARTH_RADIUS_M
        const elevationDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt + cosAlt * tilt))) / DEG_TO_RAD
        const lit = AircraftLighting.litFraction(elevationDeg, heightM)
        if (lit <= 0) return undefined
        const through = this.air.transmittanceFromSpace(heightM, elevationDeg)
        const over = heightM >= SceneRenderer.ABOVE_CLOUD_M ? 1 : (clouds ??= this.cloudTransmission(sun))
        const extra: [number, number, number] = [0, 0, 0]
        for (let c = 0; c < 3; c++) extra[c] = Math.max(0, illuminance * through[c] * lit * over - ground[c])
        return extra[0] > 0 || extra[1] > 0 || extra[2] > 0 ? extra : undefined
      }
    }
  }

  private static readonly EARTH_RADIUS_M = 6371000

  private plumeLight(): [number, number, number] {
    const sun = this.celestialLight.color
    const sunI = this.celestialLight.intensity * 0.5
    const sky = this.skyLight.color
    const ground = this.skyLight.groundColor
    const skyI = this.skyLight.intensity
    const channel = (s: number, a: number, g: number) => (s * sunI + ((a + g) / 2) * skyI) / Math.PI
    return [channel(sun.r, sky.r, ground.r), channel(sun.g, sky.g, ground.g), channel(sun.b, sky.b, ground.b)]
  }

  /** Points of a node of a body's model, in the bodies' own frame — see BodySystem.outlineOf. */
  bodyOutline(id: string, node: string): { eastM: number, northM: number, upM: number }[] | undefined {
    return this.bodySystem.outlineOf(id, node)
  }

  /**
   * The address of the recording being shown, when it was read from one: what a model's own `url`
   * is relative to. Set before the recording, since its models are fetched as soon as it is.
   * Undefined for a recording that lives nowhere (pasted, built by script), whose relative
   * addresses can only mean the page's.
   */
  documentUrl?: string

  /** A model's own `url`, read relative to the file that states it rather than to the page showing
   * it: a sighting.json and the craft.gltf beside it then work together from any page, with no
   * catalogue and no particular host. */
  private modelUrl(ref: DecorModelRef): string | undefined {
    return ref.url ? this.documentRelative(ref.url) : undefined
  }

  /** An address a recording states, read relative to the recording itself (see documentUrl) — a
   * model's `url`, a picture's `src`. A `data:` URL or an absolute address comes back unchanged. */
  private documentRelative(address: string): string {
    if (address.startsWith("data:")) return address
    const base = this.documentUrl ?? (typeof location === "undefined" ? undefined : location.href)
    return base ? new URL(address, base).href : address
  }

  /** A body's model, the way a decor object's is fetched (see loadDecorModel): by catalogue entry
   * or by url, and refused without a credit. */
  private async loadBodyModel(ref: DecorModelRef): Promise<{ scene: Object3D, credit: DecorModelCredit, headingOffsetDeg?: number, bindings?: NonNullable<DecorModelEntry["parameters"]>["bindings"] } | undefined> {
    const entry = ref.url ? undefined : ref.id ? await this.decorModelProvider.entry(ref.id) : undefined
    const url = this.modelUrl(ref) ?? entry?.url
    const credit = ref.credit ?? entry?.credit
    if (!url || !credit) {
      // No catalogue could be read at all (offline): asking again may bring it. A catalogue read without this model will not.
      const reachable = await this.decorModelProvider.entries().then(entries => entries.length > 0, () => false)
      throw new BodyModelError(`No model "${ref.id ?? ref.url}"${reachable ? " in the catalogue" : ": no catalogue could be read"}`, !reachable)
    }
    try {
      return { scene: await loadGltfScene(url), credit, headingOffsetDeg: ref.headingOffsetDeg ?? entry?.headingOffsetDeg, bindings: entry?.parameters?.bindings }
    } catch (error) {
      throw new BodyModelError(`Model "${ref.id ?? url}" could not be loaded: ${error instanceof Error ? error.message : String(error)}`, true)
    }
  }

  /**
   * Fetches the model a decor object names, and puts it in the primitive's place once it is there.
   *
   * Every failure here ends the same way — the primitive stays — and that is the design, not a
   * consolation: a catalogue that is offline, a licence-bearing URL that has rotted, a file that
   * isn't valid glTF are all "no model today", and a reconstruction whose scenery vanished because
   * a CDN was down would be worse than one drawn as boxes. Only a genuinely unexpected failure is
   * worth a word in the console, and even that is a warning.
   */
  /** What a decor object's model resolved to the last time it was loaded, by object id, so that
   * rebuilding the decor for an unrelated edit (a heading, a colour, a size) does not show the
   * built-in shape again for as long as the file takes to come back. Valid only while the object
   * names the same model (see reuseLoadedDecorModel). */
  private readonly loadedDecorModels = new Map<string, { ref: string, scene: Object3D, headingOffsetDeg?: number, depictedSizeM?: DecorModelEntry["sizeM"], credit: DecorModelCredit, bindings?: NonNullable<DecorModelEntry["parameters"]>["bindings"], cabin?: DecorModelEntry["cabin"] }>()

  /** Draws the object's model at once from what a previous build loaded, when it is still the
   * model the object names. The scene is cloned, not moved: the old group is disposed with the
   * rebuild, and its meshes' geometry and materials are shared, which is what the flag on them
   * tells DecorSystem.dispose to leave alone. */
  private reuseLoadedDecorModel(object: DecorObject, group: Object3D): boolean {
    const loaded = this.loadedDecorModels.get(object.id)
    if (!loaded || loaded.ref !== JSON.stringify(decorModelOf(object)) || !DecorSystem.usesModel(object, loaded.cabin)) return false
    this.applyLoadedDecorModel(object, group, loaded)
    return true
  }

  private applyLoadedDecorModel(object: DecorObject, group: Object3D, loaded: { scene: Object3D, headingOffsetDeg?: number, depictedSizeM?: DecorModelEntry["sizeM"], credit: DecorModelCredit, bindings?: NonNullable<DecorModelEntry["parameters"]>["bindings"], cabin?: DecorModelEntry["cabin"] }): void {
    // cloned with its skeleton: a figure's head is a joint (see scripts/people/split_head.py), which a plain clone would leave bound to the original's
    const copy = cloneWithSkeleton(loaded.scene)
    copy.traverse(child => {
      if (child instanceof Mesh) child.userData.sharedModel = true
    })
    // What the model publishes as settings (a costume colour, the landing gear) reaches its parts.
    DecorSystem.applyModelParameters(copy, object.modelParameters, loaded.bindings)
    DecorSystem.applyModel(group, object, copy, { headingOffsetDeg: loaded.headingOffsetDeg, depictedSizeM: loaded.depictedSizeM, cabin: loaded.cabin })
    // The room the witness sits in is now the model's, the kind's went with the shape it replaced, and the eye is at its seat: at once,
    // not at the next instant played, or a still scene kept the eye where the kind's cabin had it, over the model's roof.
    this.findWitnessRoom()
    if (this.facadeRoom?.userData.seatEye && this.decorCurrentPose) this.updateDecorAnchoring(this.decorReferencePose, this.decorCurrentPose, this.decorTime)
    // What the model says is a mirror shows what is behind it (a van's door mirror, see MirrorSystem).
    this.mirrors.adopt(copy)
    this.decorModelCredits.set(object.id, loaded.credit)
  }

  /** The mirrors of the decor's models — see MirrorSystem. */
  private readonly mirrors = new MirrorSystem()
  /** The frame asked for once the mirrors may be drawn again, when the last one kept their picture. */
  private mirrorCatchUp: ReturnType<typeof setTimeout> | undefined

  /** The generic models drawn in the place of the exact ones still to come, by address: one parsed file
   * shared by every aircraft waiting for its own. */
  private readonly standInScenes = new Map<string, Promise<Object3D>>()

  /**
   * Draws a decor object's model; with `standIn`, the default model of its kind in the place of the
   * one it names, for an object whose own is not worth fetching yet (see TRAFFIC_MODEL_RANGE_PER_METRE).
   * A stand-in never replaces a model that has arrived since.
   */
  private async loadDecorModel(object: DecorObject, token: number, standIn = false): Promise<void> {
    const ref = standIn ? DEFAULT_DECOR_MODEL[object.kind] : decorModelOf(object)
    if (!ref) return
    try {
      const entry = ref.url ? undefined : ref.id ? await this.decorModelProvider.entry(ref.id) : undefined
      // usesModel, not just "does it name one": a model is the EXTERIOR, and an object the observer is inside of is being looked at from
      // within, which only a model that says what its inside is can be (see its own doc comment).
      if (!DecorSystem.usesModel(object, standIn ? undefined : entry?.cabin)) return
      const url = this.modelUrl(ref) ?? entry?.url
      const credit = ref.credit ?? entry?.credit
      // A bare url with no credit is refused rather than drawn: an unattributed model is not a
      // model this project can show (see DecorModelRef.credit).
      if (!url || !credit) return
      // A tree is one of a few models standing a hundred times: parsed and uploaded once, cloned for each
      // (see applyLoadedDecorModel), not read again for every trunk of a wood.
      const scene = standIn || object.kind === "tree" ? await this.standInScene(url) : await loadGltfScene(url)
      // The decor list may have been replaced entirely while this was in flight, and a stand-in is
      // too late once the object's own model is on its way.
      if (token !== this.decorModelToken || (standIn && !this.pendingTrafficModels.has(object.id))) return
      const group = this.decorGroups.get(object.id)
      if (!group) return
      // What stands round it, for whatever of it is shiny — see Reflections.
      if (!standIn && object.kind !== "tree") {
        // A vehicle's windows, which a model says are glass, are drawn as glass, as a body's are (see BodySystem.glaze): seen from the
        // seat, the grey film a model paints for them veiled the whole night through the windscreen.
        BodySystem.glaze(scene)
        Reflections.reflectOn(scene)
      }
      // Only the catalogue can say what the real thing is; a bare url states a file and nothing
      // about what it depicts (see DecorModelEntry.sizeM and DecorSystem.applyModel).
      const loaded = { ref: JSON.stringify(ref), scene, headingOffsetDeg: ref.headingOffsetDeg ?? entry?.headingOffsetDeg, depictedSizeM: entry?.sizeM, credit, bindings: entry?.parameters?.bindings, cabin: standIn ? undefined : entry?.cabin }
      if (!standIn) this.loadedDecorModels.set(object.id, loaded)
      this.applyLoadedDecorModel(object, group, loaded)
      this.render()
    } catch (error) {
      console.warn(`Keeping the built-in shape for decor "${object.id}":`, error)
    }
  }

  private standInScene(url: string): Promise<Object3D> {
    let scene = this.standInScenes.get(url)
    if (!scene) {
      scene = loadGltfScene(url).then(loaded => {
        // Leaves and bark are not shiny: nothing to reflect, and a shared scene is reflected on once.
        if (!/jungle-jim-realistic-trees/.test(url)) Reflections.reflectOn(loaded)
        return loaded
      })
      this.standInScenes.set(url, scene)
    }
    return scene
  }

  /** Keeps every decor object anchored to its own fixed real-world spot as the observer moves,
   * instead of sliding along with them — the bug this fixes: every other part of this renderer
   * treats the *camera* as sitting permanently at local (0, elevation, 0), re-centering the whole
   * 3D world on the observer's CURRENT position each tick (see setObserverPose's own doc comment
   * and setTerrainOrigin's rebuild-on-drift logic) — decor's own (eastM, northM), if applied
   * as a raw fixed local offset the way it used to be, would then implicitly move WITH that
   * re-centering too, i.e. visibly follow the observer around like scenery glued to the camera
   * instead of a real building would.
   *
   * The fix: eastM/northM are authored relative to the observer's pose at the *start* of the
   * recording (t=0), not the origin of "wherever the camera happens to sit right now". Every
   * tick, this re-derives how far the current pose has drifted from that t=0 reference — in real
   * local meters via geoToLocalMeters, only possible when BOTH poses have a real lat/lng — and
   * offsets every decor group by exactly that drift, canceling out the world's own re-centering.
   * A sighting with no real lat/lng at all gets offset {x:0, z:0} (no-op): the camera itself never
   * translates in that case either (setObserverPose only ever touches rotation/elevation), so
   * decor staying at its raw authored offset is already correct, not a fallback approximation.
   *
   * Also handles "being inside a decor object" (a decor object with observerSide set — see
   * Decor.ts's own doc comment): the SAME anchoring trick that keeps decor fixed under a drifting
   * observer also lets the observer's own viewpoint move INTO a decor object, without the camera
   * itself ever moving off its permanently-fixed local (0, elevation, 0) — see setObserverPose's
   * own doc comment on why camera x/z never move. Instead, once the inhabited object's own exact
   * standing spot (DecorSystem.occupantView, world-rotated by the object's headingDeg) is known,
   * an EXTRA uniform shift is added on top of the usual drift offset — for every decor group,
   * itself included — that lands that exact spot at world (0, z=0), i.e. exactly where the camera
   * already permanently sits. The camera's own heading/pitch/height are overridden to match
   * (overwriting whatever setObserverPose, called just before this each tick, set from the
   * observer's own OUTSIDE pose) — view.eyeY is set directly (not "1.6 + something", the OUTSIDE
   * convention setObserverPose itself uses — see occupantView's own doc comment on why building/
   * vehicle can't share that formula); view.headingDeg/0 pitch is only the CENTERED look direction
   * (straight out through the chosen window); the track's own heading and pitch turn it, and a reader
   * looking round turns it further, as outdoors (see lookFrom). */
  updateDecorAnchoring(referencePose: ObserverPose | undefined, currentPose: ObserverPose | undefined, t = 0): void {
    this.decorReferencePose = referencePose
    this.decorCurrentPose = currentPose
    this.decorTime = t
    const offset =
      referencePose?.lat !== undefined && referencePose.lng !== undefined && currentPose?.lat !== undefined && currentPose?.lng !== undefined
        ? geoToLocalMeters(referencePose.lat, referencePose.lng, currentPose.lat, currentPose.lng)
        : { x: 0, z: 0 }
    const inhabited = this.decorObjects.find(object => object.observerSide !== undefined && canHoldObserver(object.kind))
    // Terrain and scenery share the eye's horizontal displacement. Otherwise every footstep
    // slides the plants over the height field and needlessly deforms the entire crop geometry.
    if (this.terrainMesh && currentPose?.lat !== undefined && currentPose.lng !== undefined) {
      this.placeTerrain(currentPose.lat, currentPose.lng, inhabited ? 0 : this.gaitOffset.eastM, inhabited ? 0 : this.gaitOffset.northM)
      // A carriageway is part of the ground it is laid on, so it rides with the patch rather than
      // being rebuilt: the ribbons are built in the patch's OWN frame (see drapeRoads), which is
      // what makes carrying its position over enough. Without this, a observer who walks eleven
      // hundred metres drags the whole network out from under the relief it was draped on.
      this.roadSystem.group.position.copy(this.terrainMesh.position)
      this.waterSystem?.group.position.copy(this.terrainMesh.position)
      this.railwaySystem?.group.position.copy(this.terrainMesh.position)
      this.cropSystem?.group.position.copy(this.terrainMesh.position)
      this.traceSystem?.group.position.copy(this.terrainMesh.position)
    }
    if (!inhabited) {
      // The walking eye's own displacement, turned into the same "how far has the world moved under
      // the camera" that the drift above already is — and subtracted, not added: offset holds where
      // the t=0 reference sits AS SEEN FROM the observer, so carrying the observer a centimetre east
      // moves everything else a centimetre west. z is the negated north axis (see GeoProjection).
      //
      // Small enough to look pointless and it is not: this is the whole of the parallax that
      // separates near scenery from far, and it is near scenery that carries it. The rise below
      // moves a hedge two metres off by about a degree, and the horizon by nothing at all.
      offset.x -= this.gaitOffset.eastM
      offset.z += this.gaitOffset.northM
      this.camera.position.y = this.poseCameraY + this.gaitOffset.upM
      // The sky rides with the eye rather than against it: everything in celestialGroup sits on a
      // shell around the observer, and a body's own three centimetres must not give the stars a
      // parallax that a hundred kilometres of the Earth's own motion would barely give them.
      this.celestialGroup.position.y = this.camera.position.y
    }
    const shift = { x: 0, z: 0 }
    let furthestDecorM = 0
    let seatEyeY: number | undefined
    if (inhabited) {
      // Where the object IS at this instant, not where it was first put: a car that drives carries
      // its occupant with it, and its heading turns the view (see DecorObject.observerKeyframes).
      // Read off eastM/northM/headingDeg, this was only ever right for a car that stands.
      const placed = resolveDecorPlacementAt(inhabited, t)
      const view = DecorSystem.occupantView(inhabited, placed.headingDeg)
      // In a model that says where the eye is at this seat, it is there (see DecorSystem.modelRoom).
      const seatEye = this.decorGroups.get(inhabited.id)?.getObjectByName(DecorSystem.ROOM_NAME)?.userData.seatEye as [number, number, number] | undefined
      if (seatEye) [view.x, view.eyeY, view.z] = seatEye
      // Rotates the occupant's own LOCAL (x,z) by the inhabited object's world rotation (same
      // "-headingDeg, clockwise from north" convention DecorSystem.build applies to the whole
      // group) to get the world-space delta from that object's own anchor point to its exact
      // standing spot — same rotation math setObserverPose/DecorSystem.build both already use.
      const rotationRad = -(placed.headingDeg ?? 0) * DEG_TO_RAD
      const worldDx = view.x * Math.cos(rotationRad) + view.z * Math.sin(rotationRad)
      const worldDz = -view.x * Math.sin(rotationRad) + view.z * Math.cos(rotationRad)
      const anchorX = placed.eastM + offset.x
      const anchorZ = -placed.northM + offset.z
      shift.x = -(anchorX + worldDx)
      shift.z = -(anchorZ + worldDz)
      // Above the ground the object itself stands on, not above the observer's own — see
      // groundYUnder. A observer sitting in a car parked on a rise looks out from that rise, and one
      // sitting in an aircraft from the height it flies at, as the aircraft itself is drawn there.
      this.camera.position.y = this.groundYUnder(anchorX, anchorZ) + placed.altitudeM + view.eyeY
      seatEyeY = view.eyeY
      // Inside, the witness turns their head as anyone outdoors does: the track's own heading and pitch say where they
      // look, the window or the seat only where they are. A witness in a car that turns turns with it, as their track says.
      const posed = currentPose?.headingDeg !== undefined
      const headingDeg = posed ? currentPose.headingDeg! : view.headingDeg
      const pitchDeg = posed ? currentPose.pitchDeg : 0
      // And how the instrument was held, as outdoors (see setObserverPose): a film shot from an aircraft's seat keeps its tilt, or the film laid over
      // the view comes out turned against it, its edge showing.
      const rollDeg = posed ? currentPose.rollDeg ?? 0 : 0
      this.lookFrom(headingDeg, pitchDeg, rollDeg)
    }
    this.bodyOrigin = { x: offset.x + shift.x, z: offset.z + shift.z }
    const cabin = this.findCabin(t, offset, shift)
    this.fitShadowToCabin(cabin.length > 0)
    this.dimCabinSky(cabin)
    this.placeShadowFrustum()
    this.placeTerraces(t, offset, shift)
    // What the ground under a footprint was read against: a terrace moved, resized or re-levelled
    // changes it, and a tree standing on it must read it again, not keep the relief it first saw.
    const terraceStamp = this.terraces.map(terrace => [terrace.x, terrace.z, terrace.cos, terrace.sin, terrace.halfWidthM,
      terrace.halfLengthM, terrace.levelY].map(v => v.toFixed(3)).join(",")).join(";")
    if (!inhabited && this.terraces.length > 0) {
      // The eye stands on the ground as it is NOW, terraces included: setObserverPose read it before the terraces were
      // put where this instant's frame has them, one tick behind, and a witness walking along a terrace had his eye
      // a metre too low until the next tick (and for good on a paused one).
      if (this.poseAltitudeM !== undefined) this.poseElevationM = Math.max(0, this.poseAltitudeM - this.siteElevationM - this.groundYUnder(0, 0))
      this.poseCameraY = this.groundYUnder(0, 0) + 1.6 + this.poseElevationM
      this.camera.position.y = this.poseCameraY + this.gaitOffset.upM
      this.celestialGroup.position.y = this.camera.position.y
    }
    for (const object of this.decorObjects) {
      // Laid on the ground by placeTerraces, which has to come first: everything else stands on them.
      if (object.kind === "terrace") continue
      const group = this.decorGroups.get(object.id)
      if (!group) continue
      // Resolved rather than read straight off the object: scenery stays where it was put, but an
      // aircraft crossing the sky or a car driving past states a whole track (see
      // resolveDecorPlacementAt). Altitude joins the two horizontal axes here — it is the one thing
      // ground-bound scenery never needed and a flying object cannot do without.
      const placement = resolveDecorPlacementAt(object, t)
      // A supposed lamp is drawn at the kerb of its street (see lampsToKerb).
      const nudge = this.lampNudges.get(object.id)
      const x = placement.eastM + (nudge?.eastM ?? 0) + offset.x + shift.x
      const z = -(placement.northM + (nudge?.northM ?? 0)) + offset.z + shift.z
      // Read once per resting place, not once per frame: the ground under an object depends on where
      // it stands ON THE PATCH, and the patch is re-anchored under a walking observer together with
      // the object (the offset above), so a still object keeps its answer while the observer moves.
      // The four hundred ground readings a footprint takes were a tenth of every frame of Valensole.
      const terrain = this.terrainMesh
      const footprintKey = `${terrain?.geometry.uuid}:${(x - (terrain?.position.x ?? 0)).toFixed(3)}:`
        + `${(z - (terrain?.position.z ?? 0)).toFixed(3)}:${(terrain?.position.y ?? 0).toFixed(3)}:`
        + `${placement.headingDeg}:${placement.altitudeM}:${terraceStamp}`
      if (group.userData.footprintKey !== footprintKey) {
        if (object.kind === "wire") {
          // A span stands on the ground at each of its two poles, not on the highest of the ground along it (see DecorSystem.wireGround).
          const ends = DecorSystem.wireGround(object, x, z, placement.headingDeg, (px, pz) => this.groundYUnder(px, pz))
          group.userData.footprintGroundY = ends.startY
          DecorSystem.shearWire(group, DecorSystem.sizeOf(object).lengthM, ends.dropM)
        } else if (object.kind === "crossing") {
          // Paint on the road: at the ground under its middle, and each band's corners at the ground under them (see StreetFurnitureGeometry.drape).
          const centreY = this.groundYUnder(x, z)
          const theta = -(placement.headingDeg ?? 0) * DEG_TO_RAD
          const cos = Math.cos(theta)
          const sin = Math.sin(theta)
          group.userData.footprintGroundY = centreY
          StreetFurnitureGeometry.drape(DecorSystem.bodyOf(group), (lx, lz) => this.groundYUnder(x + lx * cos + lz * sin, z - lx * sin + lz * cos) - centreY)
        } else {
          group.userData.footprintGroundY = this.groundUnderFootprint(object, x, z, placement.headingDeg, placement.altitudeM)
        }
        group.userData.footprintKey = footprintKey
      }
      // What is in the cabin the eye is in stands on the SAME ground as the eye (poseCameraY less the eye's own height, whatever the order the tick read
      // the terrain and set the pose in: a ground read here again could be a tick off the camera's), not on the ground under its own footprint: for objects a
      // metre apart, forty metres a second over a hilly country, those are two heights that differ by a few centimetres and by the second: the man in the
      // seat moved up and down on it.
      const sharesTheEye = placement.altitudeM > SceneRenderer.AIRBORNE_M && Math.hypot(x, z) < SceneRenderer.CABIN_MATE_RANGE_M
      // A lamp in a building stands on its floors, whose ground is the building's (see floorGroundUnder), not the relief under the lamp's own point.
      const floorY = object.kind === "lamp" ? this.floorGroundUnder(x, z, t) : undefined
      const groundY = floorY ?? (sharesTheEye ? this.poseCameraY - 1.6 - this.poseStatedElevationM : group.userData.footprintGroundY)
      const y = object.id.startsWith(TrafficIds.ID_PREFIX) ? SceneRenderer.trafficHeight(placement.altitudeM, group.userData.footprintGroundY) : groundY + placement.altitudeM
      group.position.set(x, y, z)
      let visible = true
      if (object.kind === "crop") {
        const distance = Math.hypot(x, z)
        visible = distance <= CROP_VISIBLE_DISTANCE_M
      }
      const presence = this.decorPresence.get(object.id)
      const absent = presence !== undefined && (t < presence.fromMs || t > presence.untilMs)
      if (presence) visible = !absent
      // What the place mesh shows already, when the recording says so (see Sighting.placeMeshHides).
      const underMesh = this.hiddenUnderPlaceMesh(object)
      group.userData.underPlaceMesh = underMesh
      group.visible = visible && !underMesh
      const sunlight = this.decorSunlight.get(object.id)
      if (sunlight && !absent) this.lightFromAbove(group, sunlight)
      if (placement.headingDeg !== undefined) group.rotation.y = -placement.headingDeg * DEG_TO_RAD
      const gaze = resolveDecorGazeAt(object, t)
      if (gaze !== undefined) SceneRenderer.turnHead(group, placement.headingDeg ?? 0, gaze)
      if (object.kind === "crop" && group.visible) {
        const terrain = this.terrainMesh
        const key = [terrain?.geometry.uuid, x - (terrain?.position.x ?? 0),
          z - (terrain?.position.z ?? 0), group.position.y - (terrain?.position.y ?? 0),
          placement.headingDeg, placement.altitudeM].map(v => typeof v === "number" ? v.toFixed(4) : v).join(":")
        if (group.userData.cropGroundKey !== key) {
          DecorSystem.fitCropToGround(group, (px, pz) => this.groundYUnder(px, pz) + placement.altitudeM)
          group.userData.cropGroundKey = key
        }
      }
      // Not for one that is not there: its resting place would push the far plane out for nothing.
      if (!absent) {
        const distanceM = group.position.distanceTo(this.camera.position)
        furthestDecorM = Math.max(furthestDecorM, distanceM)
        // Near enough now for its model to be worth fetching — see TRAFFIC_MODEL_RANGE_PER_METRE. Not awaited: nothing is held for it.
        if (distanceM < SceneRenderer.trafficModelRangeM(object) && this.pendingTrafficModels.delete(object.id)) void this.loadDecorModel(object, this.decorModelToken)
      }
    }
    // Once every vehicle stands where it is now: a lamp carried aboard one goes with it (see carryAboard).
    for (const object of this.decorObjects) {
      const group = object.aboard && this.decorGroups.get(object.id)
      if (group) this.carryAboard(object, group)
    }
    // The seat is on the object, and the object stands where the loop above put it: on the HIGHEST
    // ground under its footprint (a car must not have a wheel in a slope), which on a hillside is
    // higher than the ground under its seat. An eye measured from the ground under the seat then sat
    // below the cabin's own floor, looking up at the car's wheels from underneath.
    if (inhabited && seatEyeY !== undefined) {
      const seatGroup = this.decorGroups.get(inhabited.id)
      if (seatGroup) this.camera.position.y = seatGroup.position.y + seatEyeY
    }
    this.updateContrails()
    this.updateSkyEvents()
    // Decor used to be local scenery, a couple of hundred meters out at most, so a far plane sized
    // for the sky and the ground was always enough. An aircraft is 5 to 10 km away, and would be
    // clipped away entirely. Widened here rather than in setObserverPose because a moving object's
    // distance changes every tick, not only when the observer does.
    // The real ground as far as it is built (a square: its corners are √2 out), the far ring round it, and the beams of light: a beam shot 8 km
    // across a valley, and the ring of ground under it, were cut off by a far plane 2 km out.
    const farGroundM = Math.max(this.terrainMesh ? this.terrainRadius : 0, this.farRing ? this.farRingRadiusM : 0) * Math.SQRT2
    const beamM = this.terrainMeshOrigin ? this.skyEventReachM(this.terrainMeshOrigin) : 0
    const needed = Math.max(SKY_RADIUS * 1.2, this.groundRadius * 2.5, furthestDecorM * 1.2, farGroundM * 1.05, beamM * 1.2)
    if (Math.abs(this.camera.far - needed) > 1) {
      this.camera.far = needed
      this.camera.updateProjectionMatrix()
    }
  }

  /**
   * The height of the real ground under a decor object, so it stands ON the terrain rather than on
   * the flat plane the observer happens to be standing on.
   *
   * DECOR_GROUND_Y (0) is the observer's OWN ground level, and it was enough for as long as the
   * only ground was a flat disc. It stopped being enough the moment a recording sat on real relief:
   * at Socorro, once the case was placed on the mesa where its own sketch puts it rather than on
   * the flat a kilometre and a half north, the ground under the dynamite shack a hundred meters out
   * is 2.7 m higher than under the observer — and a 2.2 m shack pinned to y=0 was entirely
   * underground. Nothing about that is visible as a bug; the object is simply not there.
   *
   * Read straight off the patch that is actually DRAWN rather than out of the elevation source, so
   * an object placed against it can never sit at a height the viewer cannot see.
   *
   * READ, not raycast, and that is the whole of what makes a field possible. The patch is a regular
   * square grid of vertices — regular in latitude and longitude, and therefore regular in metres too,
   * since the projection scales both axes by constants (see GeoProjection) — so the height at any
   * point is four vertices and the containing triangle, found by arithmetic. Casting a ray at it instead
   * meant walking thirty thousand triangles per object, and a walking observer invalidated every
   * object's cached answer every half metre: seventy rows of lavender cost 3.7 ms a frame that way,
   * which is what stood between this scene and a field big enough to have a far side.
   *
   * Falls back to 0 with no patch, and outside the patch's own edge (a building beyond it, an object
   * placed kilometres out) — which is exactly where decor stood before any of this existed.
   */
  /**
   * Where the ground and the sea curve away from in the scene (x, z): the centre of the widest patch of relief built curving (see bodyGround,
   * TerrainMeshBuilder), or, with none, the eye's.
   */
  private curveCentre(): { x: number, z: number } {
    const curved = this.farRing?.mesh ?? (this.terrainMesh && this.terrainRadius > TerrainReach.ROADS_MAX_RADIUS_M ? this.terrainMesh : undefined)
    return curved ? { x: curved.position.x, z: curved.position.z } : { x: this.camera.position.x, z: this.camera.position.z }
  }

  /** The height of the sea's surface at (x, z) of the scene: sea level, lowered by the Earth's curve away from the curve's centre. */
  private seaSurfaceYAt(x: number, z: number): number {
    const centre = this.curveCentre()
    return -this.siteElevationM - TerrainReach.curvatureDropM(Math.hypot(x - centre.x, z - centre.z))
  }

  /**
   * The ground a building whose footprint holds this point of the scene stands on (see groundUnderFootprint), which its floors are counted from:
   * undefined out of every building. Where it stands now, as the frame places it.
   */
  private floorGroundUnder(x: number, z: number, t: number): number | undefined {
    for (const building of this.decorObjects) {
      if (building.kind !== "building") continue
      const group = this.decorGroups.get(building.id)
      if (!group) continue
      const size = DecorSystem.sizeOf(building)
      const heading = (resolveDecorPlacementAt(building, t).headingDeg ?? 0) * DEG_TO_RAD
      const dx = x - group.position.x
      const dz = z - group.position.z
      // Into the building's own frame, which build turns by -heading round Y.
      const lx = dx * Math.cos(heading) + dz * Math.sin(heading)
      const lz = -dx * Math.sin(heading) + dz * Math.cos(heading)
      if (Math.abs(lx) > size.widthM / 2 || Math.abs(lz) > size.lengthM / 2) continue
      return (group.userData.footprintGroundY as number | undefined) ?? this.groundUnderFootprint(building, group.position.x, group.position.z, resolveDecorPlacementAt(building, t).headingDeg, 0)
    }
    return undefined
  }

  private groundYUnder(x: number, z: number): number {
    // Nothing stands under the sea: offshore, the relief is the seabed (Terrarium's bathymetry), and an island, a ship, an aircraft's height
    // above the ground stand on and count from the sea's surface, which curves away with the Earth as the relief does (see seaSurfaceYAt).
    // An aircraft 5.8 km up over a sea 34 m deep was 34 m lower than said. Land under sea level (a polder, the shore of the Dead Sea) is
    // lifted to it too: rare in a case, where an island drowned on its seabed was not.
    const terrain = this.terrainYUnder(x, z)
    // Curvature can only lower sea level. Most samples are already above its upper bound.
    const relief = terrain >= -this.siteElevationM ? terrain : Math.max(terrain, this.seaSurfaceYAt(x, z))
    // A terrace is part of the ground its people stand on: what stands on it (an observer, a body, a
    // cabin) stands on its top, which is the relief raised by the level's own height (see fitTerrace).
    let raised = relief
    for (const terrace of this.terraces) {
      const dx = x - terrace.x
      const dz = z - terrace.z
      const lx = dx * terrace.cos - dz * terrace.sin
      const lz = dx * terrace.sin + dz * terrace.cos
      if (Math.abs(lx) <= terrace.halfWidthM && Math.abs(lz) <= terrace.halfLengthM) {
        // Flat along the whole of it but the two ends, which come down to the ground as a bank (see fitTerrace).
        const into = Math.min(1, Math.max(0, (terrace.halfWidthM - Math.abs(lx)) / terrace.bankM))
        const eased = into * into * (3 - 2 * into)
        raised = Math.max(raised, eased * terrace.levelY + (1 - eased) * Math.min(terrace.levelY, relief))
      }
    }
    return raised
  }

  /**
   * Lays every terrace on the relief and registers it as ground (see groundYUnder). Before all the
   * other decor, which stands on them. The wall is re-laid only when the terrace, or the patch under
   * it, has moved: reading the relief every few metres of a long wall is not a per-frame job.
   */
  private placeTerraces(t: number, offset: { x: number, z: number }, shift: { x: number, z: number }): void {
    this.terraces = []
    const terrain = this.terrainMesh
    for (const object of this.decorObjects) {
      if (object.kind !== "terrace") continue
      const group = this.decorGroups.get(object.id)
      if (!group) continue
      const placement = resolveDecorPlacementAt(object, t)
      const x = placement.eastM + offset.x + shift.x
      const z = -placement.northM + offset.z + shift.z
      const size = DecorSystem.sizeOf(object)
      const theta = -(placement.headingDeg ?? 0) * DEG_TO_RAD
      const cos = Math.cos(theta)
      const sin = Math.sin(theta)
      const key = `${terrain?.geometry.uuid}:${(x - (terrain?.position.x ?? 0)).toFixed(3)}:${(z - (terrain?.position.z ?? 0)).toFixed(3)}:`
        + `${(terrain?.position.y ?? 0).toFixed(3)}:${placement.headingDeg}:${size.widthM}:${size.lengthM}:${size.heightM}`
      group.position.set(x, 0, z)
      if (placement.headingDeg !== undefined) group.rotation.y = theta
      if (group.userData.terraceKey !== key) {
        // The terrace's own frame to the world's: a point (lx, lz) of it lies at x + lx cos + lz sin, z - lx sin + lz cos.
        group.userData.terraceLevelY = DecorSystem.fitTerrace(group, object, (lx, lz) => this.terrainYUnder(x + lx * cos + lz * sin, z - lx * sin + lz * cos))
        group.userData.terraceKey = key
      }
      this.terraces.push({ x, z, cos, sin, halfWidthM: size.widthM / 2, halfLengthM: size.lengthM / 2, levelY: group.userData.terraceLevelY as number, bankM: Math.min(10, size.widthM / 4) })
    }
  }

  /** The relief alone, with no terrace on it: what a terrace is laid on. */
  private terrainYUnder(x: number, z: number): number {
    const mesh = this.terrainMesh
    if (!mesh) return DECOR_GROUND_Y
    // The patch stands where its own origin really is relative to the observer (see setObserverPose),
    // so a world position has to be brought into the patch's own frame before its grid can be read.
    return mesh.position.y + this.groundYOfPatch(mesh, x - mesh.position.x, z - mesh.position.z)
  }

  /**
   * How high the ground stands, degrees, looking out along that bearing from the eye: the horizon a
   * target has to clear to be seen at all. A hill, a mesa, a valley's far side all raise it above
   * the flat 0° a level plain gives, and a control that turns the observer to a meteor behind one
   * lands on a slope. Read on both the patch and the far ring, with the Earth's bulge (and the usual
   * refraction) taken off what stands far away. -Infinity where there is no ground drawn that way.
   *
   * Marched once per half-degree of bearing and kept until the ground, or the eye, moves: asked of
   * every meteor of a night by toolbars that ask often.
   */
  horizonAltitudeDeg(azimuthDeg: number): number {
    const eye = this.camera.position
    const key = `${this.terrainMesh?.uuid}|${this.farRing?.mesh.uuid}|${Math.round(eye.x)}|${Math.round(eye.y * 10)}|${Math.round(eye.z)}`
    if (key !== this.horizonFor) {
      this.horizonFor = key
      this.horizonByBearing.fill(Number.NaN)
    }
    const buckets = this.horizonByBearing.length
    const bucket = Math.round((((azimuthDeg % 360) + 360) % 360) / (360 / buckets)) % buckets
    let altitudeDeg = this.horizonByBearing[bucket]
    if (Number.isNaN(altitudeDeg)) altitudeDeg = this.horizonByBearing[bucket] = this.marchHorizon((bucket * 360) / buckets)
    return altitudeDeg
  }

  /** Whether the ground stands in front of that direction — below the plain's horizon, or behind
   * relief — with a little clearance, since what grazes the skyline is lost in its haze anyway. */
  groundHidesDirection(altitudeDeg: number, azimuthDeg: number): boolean {
    return altitudeDeg < Math.max(0, this.horizonAltitudeDeg(azimuthDeg)) + SceneRenderer.HORIZON_CLEARANCE_DEG
  }

  private static readonly HORIZON_CLEARANCE_DEG = 1
  private readonly horizonByBearing = new Float32Array(720).fill(Number.NaN)
  private horizonFor?: string

  private marchHorizon(azimuthDeg: number): number {
    const near = this.terrainMesh
    if (!near) return Number.NEGATIVE_INFINITY
    const eye = this.camera.position
    const azimuth = (azimuthDeg * Math.PI) / 180
    // North is -z, east is +x (see horizontalToCartesian).
    const dx = Math.sin(azimuth)
    const dz = -Math.cos(azimuth)
    const far = this.farRing?.mesh
    const end = Math.max(this.terrainRadius, far ? this.farRingRadiusM : 0)
    const firstStepM = Math.min(Math.max(this.patchSpacingM(near), 1), 50)
    let best = Number.NEGATIVE_INFINITY
    // Finer near the eye, where a metre of ground is a degree of sky, coarser far off, where it is not.
    for (let d = firstStepM; d <= end; d = Math.max(d + firstStepM, d * 1.02)) {
      const x = eye.x + dx * d
      const z = eye.z + dz * d
      const groundY = d <= this.terrainRadius
        ? this.terrainYUnder(x, z)
        : far!.position.y + this.groundYOfPatch(far!, x - far!.position.x, z - far!.position.z)
      // The ground is built curving away already where it reaches far enough for it to matter (see TerrainReach.curvatureDropM).
      best = Math.max(best, Math.atan2(groundY - eye.y, d))
    }
    return (best * 180) / Math.PI
  }

  /** What the ground the horizon is read from is, for a caller that keeps answers derived from it. */
  get groundKey(): string {
    return `${this.terrainMesh?.uuid ?? ""}|${this.farRing?.mesh.uuid ?? ""}`
  }

  /** How far apart the vertices of a patch stand, metres: what a ribbon laid on it has to be finer than. */
  private patchSpacingM(patch: Mesh): number {
    const position = RailwayCuttings.sourcePosition(patch)
    return position && position.count >= 2 ? Math.abs(position.getX(1) - position.getX(0)) : Infinity
  }

  /** The relief a given patch carries at a point of its OWN frame, before whatever height that patch
   * has been placed at — see groundYUnder, which is this plus that. */
  private groundYOfPatch(mesh: Mesh, x: number, z: number): number {
    const ground = this.heightSampler(mesh)(x, z)
    return this.railwaySystem?.groundAt(mesh, x, z, ground) ?? ground
  }

  private heightSampler(mesh: Mesh): (x: number, z: number) => number {
    const position = RailwayCuttings.sourcePosition(mesh)
    const version = "version" in position ? position.version : position.data.version
    let grid = this.heightGrid
    if (!grid || grid.position !== position || grid.version !== version) {
      grid = SceneRenderer.heightGridOf(position, version)
      // The ground drawn finer round its centre, where this patch has it.
      const near = NearRelief.of(mesh)
      if (near) {
        const coarse = grid.sample
        grid.sample = (x, z) => near.heightAt(x, z) ?? coarse(x, z)
      }
      this.heightGrid = grid
    }
    return grid.sample
  }

  // A footprint can sample the same lattice hundreds of times. Cache the bounds, never heights.
  private heightGrid?: ReturnType<typeof SceneRenderer.heightGridOf>

  private static heightGridOf(position: ReturnType<BufferGeometry["getAttribute"]>, version: number) {
    const side = Math.round(Math.sqrt(position.count))
    if (side < 2 || side * side !== position.count) return { position, version, sample: () => DECOR_GROUND_Y }
    // The grid runs west to east along a row and north to south down the columns (see
    // TerrainMeshBuilder), so its own two extreme vertices give the whole mapping.
    const west = position.getX(0)
    const east = position.getX(side - 1)
    const north = position.getZ(0)
    const south = position.getZ((side - 1) * side)
    const sample = (x: number, z: number) => {
      // Clamped to the patch rather than refused outside it. The refusal was harmless while the whole
      // world sat at zero and it stopped being so the moment the ground carried a real height: on
      // Zamora's drive the mesa climbs thirty-two metres, and a shack half a kilometre past the
      // patch's edge would have been dropped thirty-two metres into the air below him. The nearest
      // ground the patch actually holds is the best answer available, and it is continuous.
      const col = clamp(((x - west) / (east - west)) * (side - 1), 0, side - 1)
      const row = clamp(((z - north) / (south - north)) * (side - 1), 0, side - 1)
      if (!Number.isFinite(col) || !Number.isFinite(row)) return DECOR_GROUND_Y
      const col0 = Math.min(Math.floor(col), side - 2)
      const row0 = Math.min(Math.floor(row), side - 2)
      const fx = col - col0
      const fz = row - row0
      // Same diagonal as TerrainMeshBuilder. Read only the three corners of the hit triangle.
      const i = row0 * side + col0
      const b = position.getY(i + 1)
      const c = position.getY(i + side)
      if (fx + fz <= 1) {
        const a = position.getY(i)
        return a + (b - a) * fx + (c - a) * fz
      }
      const d = position.getY(i + side + 1)
      return d + (c - d) * (1 - fx) + (b - d) * (1 - fz)
    }
    return { position, version, sample }
  }

  /** The highest local ground under the whole footprint of a decor object.
   *
   * Centre-and-corners sampling is insufficient on a triangulated height field: a grid vertex or
   * triangle ridge can pass through the middle of a car between all five samples. That is exactly
   * what happened to Zamora's moving patrol car while it climbed at 17:51:11. Sample the complete
   * oriented footprint at sub-metre intervals, so every ground-bound object is lifted onto the
   * terrain at its current interpolated position. The cap keeps an unusually large building cheap;
   * its samples are then evenly spread over the full extent rather than concentrated at one end.
   * Crops receive their finer per-plant fit immediately afterwards. Altitude is added by the caller.
   */
  private groundUnderFootprint(object: DecorObject, x: number, z: number, headingDeg: number | undefined, altitudeM = 0): number {
    const mesh = this.terrainMesh
    if (!mesh || this.terraces.length) {
      return DecorSystem.groundUnderFootprint(object, x, z, headingDeg, (px, pz) => this.groundYUnder(px, pz), altitudeM)
    }
    // The grid and its placement are invariant throughout one footprint. Keep every sample,
    // including the sea floor correction at the coast.
    const sample = this.heightSampler(mesh)
    const origin = mesh.position
    return DecorSystem.groundUnderFootprint(object, x, z, headingDeg, (px, pz) => {
      const terrain = origin.y + sample(px - origin.x, pz - origin.z)
      return terrain >= -this.siteElevationM ? terrain : Math.max(terrain, this.seaSurfaceYAt(px, pz))
    }, altitudeM)
  }

  /**
   * How far a reader has turned the view away from the pose, degrees — see setLookOffset. Looking round is not the same act as stating where
   * somebody looked, so it is never written into the pose.
   */
  private lookYawDeg = 0
  private lookPitchDeg = 0

  /** Where the pose alone puts the eye, before the gait is added — see setGait. */
  private poseCameraY = 1.6
  private poseElevationM = 0
  /** The pose's own `elevationM`, as the file states it: what the decor of the cabin the eye is in was stated against (see setObserverPose). */
  private poseStatedElevationM = 0
  /** The pose's altitude above the sea, for someone flying who states one (see ObserverPose.altitudeM). */
  private poseAltitudeM?: number

  /**
   * How far the observer's own walking has carried their eye off the path at this instant, metres —
   * see Gait, which derives it from the recorded path and states what it refuses to derive.
   *
   * On top of the pose and never written into it, exactly as setLookOffset is: a recording states
   * where the observer was, and a body moving between two of those points is an inference from it,
   * not a further thing the file said.
   *
   * Applied in updateDecorAnchoring rather than here, because that is where this renderer knows
   * whether the observer is on their own feet at all: a observer sitting inside a decor object has no
   * gait, and their viewpoint is that object's, not their legs' (see the inhabited branch there).
   */
  setGait(offset: GaitOffset): void {
    this.gaitOffset = offset
  }

  private gaitOffset: GaitOffset = { eastM: 0, northM: 0, upM: 0, rollDeg: 0, pitchDeg: 0, yawDeg: 0 }

  /** Turns the view without touching the record — what a click on the observer map's own scenery
   * does, and what returns to zero when the reader asks for the observer's own gaze again. */
  setLookOffset(yawDeg: number, pitchDeg: number): void {
    this.lookYawDeg = yawDeg
    this.lookPitchDeg = pitchDeg
    // Turned now, from the gaze last aimed at: what is asked of the view next (see SceneElement.directionAt) sees the turn before the scene
    // is restated.
    const aim = this.lastAim
    if (aim) this.lookFrom(aim.headingDeg, aim.pitchDeg, aim.rollDeg)
    this.render()
  }

  /** The gaze lookFrom last aimed the eye at, before the reader's look round: what setLookOffset turns from. */
  private lastAim?: { headingDeg: number | undefined, pitchDeg: number, rollDeg: number }

  /**
   * Aims the eye where the witness looks, degrees: their gaze, and the reader's look round on top of it (see setLookOffset). The same for a
   * witness on their feet and one seated in a vehicle or at a window (see updateDecorAnchoring): only what the heading is reckoned from differs,
   * the vehicle carrying the witness along with it. Looked round from the seat, the view kept to the heading the track states: there was a
   * second look for the inside, which nothing turned any more, and a drag round Silly's sky from the van turned the heading said over the
   * picture and never the picture. An undefined heading keeps the one the eye has.
   */
  private lookFrom(headingDeg: number | undefined, pitchDeg: number, rollDeg: number): void {
    this.lastAim = { headingDeg, pitchDeg, rollDeg }
    const yawRad = headingDeg === undefined ? this.camera.rotation.y : -(headingDeg + this.lookYawDeg) * DEG_TO_RAD
    this.camera.rotation.set((pitchDeg + this.lookPitchDeg) * DEG_TO_RAD, yawRad, rollDeg * DEG_TO_RAD, "YXZ")
  }

  /** Resolves and applies each decor object's current lit state at time t — see Decor.ts's own
   * resolveDecorLitAt for the hold-last-keyframe semantics (mirrors setWeather/setObserverPose:
   * called every tick, cheap enough not to need its own dedup check given how few decor objects
   * a sighting ever has). Retints the emissive parts in place (DecorSystem.setLit) rather than
   * rebuilding the group, and toggles a streetlight's own real PointLight (built once, up front,
   * in setDecor) visible/invisible to match — never disposed/recreated, since the light itself
   * doesn't change, only whether it's currently switched on. */
  /** Whether the sky's light is a placeholder rather than the observation's own — see setSkyUnknown. */
  private skyUnknown = false

  /**
   * Says that the sky is not the observation's: with no date there is no Sun to light it, and the
   * neutral sky drawn instead has a luminance nobody stated. A film or sensor exposed by a fixed
   * shutter and aperture would then record whatever that placeholder happens to be (a black frame
   * in a blank editor), so such a device meters the scene as a phone does until a date is given.
   */
  setSkyUnknown(unknown: boolean): void {
    if (unknown === this.skyUnknown) return
    this.skyUnknown = unknown
    this.render()
  }

  /** How the observer's own vision bends the picture — see setPerception. */
  private perception: Perception = Perceptions.NONE

  /**
   * How the observer's own vision changes what an eye receives (colour deficiency, lowered contrast
   * sensitivity): applied by the finish to an eye's picture and to nothing a medium records. The
   * identity for an observer nothing bends, which costs the finish one matrix product it already
   * paid the arithmetic for.
   */
  setPerception(perception: Perception): void {
    if (JSON.stringify(perception) === JSON.stringify(this.perception)) return
    this.perception = perception
    this.render()
  }

  /** What the picture is recorded on and how it was exposed — see setMedium. */
  private medium?: { kind: RecordingMedium["kind"], iso: number, autoExposure: boolean, maxIso?: number, metering: MeteringMode, exposureSeconds: number, fNumber: number,
    development?: RecordingMedium["development"], exposureFollowMs?: number, print?: RecordingMedium["print"], monochrome?: boolean, thermal?: RecordingMedium["thermal"],
    display?: ThermalDisplay }

  /**
   * What the picture is recorded on, and the exposure it was given: the shutter, the f-number and
   * the film's speed. Undefined for an eye, which answers light with its own response. A film's
   * answer is the same whatever the sky (see RecordingMedium): the exposure a relative unit gives it
   * is worked out from those three, in middle greys, when the picture is finished (applyMedium).
   */
  setMedium(medium: RecordingMedium | undefined, exposureSeconds: number | undefined, fNumber: number | undefined, iso?: number, metering?: MeteringMode,
            display?: ThermalDisplay): void {
    // A speed stated for a device that sets its own is the device set by hand (a phone's manual mode): it then meters nothing.
    const next = medium && exposureSeconds !== undefined && exposureSeconds > 0 && fNumber !== undefined && fNumber > 0
      ? {
        kind: medium.kind, iso: iso ?? medium.iso, autoExposure: medium.autoExposure === true && iso === undefined, maxIso: medium.maxIso,
        metering: metering ?? medium.metering ?? "average", exposureSeconds, fNumber, development: medium.development,
        exposureFollowMs: medium.exposureFollowMs, print: medium.print, monochrome: medium.monochrome, thermal: medium.thermal,
        display: medium.thermal ? display : undefined
      }
      : undefined
    if (JSON.stringify(next) === JSON.stringify(this.medium)) return
    this.medium = next
    this.render()
  }

  /**
   * Whether the reader asks to see the frame without what the device's exposure burns out (an inspection's key, see PlayerInspection):
   * the exposure then put where the brightest thing in the frame (a lamp, the Moon's disc, the brightest zone of the sky) just reaches
   * full, so that a phase, a shape or a colour lost in white can be looked at. A way of looking at the scene, never the picture the device
   * took: only for a medium that records (an eye's picture is answered by the eye).
   */
  private unclipped = false

  setUnclipped(unclipped: boolean): void {
    if (unclipped === this.unclipped) return
    this.unclipped = unclipped
    this.render()
  }

  /** The Moon's lit disc as last drawn: its direction in the world and its luminance, relative (see setMoonMesh). */
  private moonDisc?: { direction: Vector3, luminance: number }

  /**
   * The luminance of the brightest thing in the frame, relative: a body glowing whole that the frame holds, the Moon's disc when it is in
   * it, the brightest zone a device metering its frame read (see unclipped).
   */
  private brightestInFrame(frame: { brightest: number } | undefined): number {
    const relativeScale = Math.max(this.relativeScale, 1e-30)
    const camera = this.camera
    camera.updateMatrixWorld()
    const seen = new Vector3()
    let brightest = (frame?.brightest ?? 0) * relativeScale
    for (const { position, luminanceCdM2, bounds } of this.bodySystem.metered.values()) {
      seen.copy(position).project(camera)
      if (seen.z < 1 && this.frameShareOf(bounds, seen) > 0) brightest = Math.max(brightest, luminanceCdM2 * relativeScale)
    }
    const moon = this.moonDisc
    const point = moon && this.screenPointOf(moon.direction)
    if (moon && point && Math.abs(point.ndcX) <= 1 && Math.abs(point.ndcY) <= 1) brightest = Math.max(brightest, moon.luminance)
    return brightest
  }

  /**
   * The finish's medium uniforms, for this scene (see EYE_UNIFORMS). The exposure at the film is
   * ISO 12232's H = q L t / N², with q = 0.65 for the lens's transmission and its fall-off, and a
   * middle grey needs 10 / ISO lux-seconds of it; the scene's luminance L is the relative value
   * over this scene's relativeScale. A device that sets its own exposure puts its middle grey at the
   * light the scene is adapted to instead.
   */
  private applyMedium(): void {
    const medium = this.medium
    const relativeScale = Math.max(this.relativeScale, 1e-30)
    // The observer's own vision bends what an eye receives, never what a film records.
    const perception = medium ? Perceptions.NONE : (this.perception ?? Perceptions.NONE)
    EYE_UNIFORMS.uColorVision.value.set(...(perception.colorMatrix as [number, number, number, number, number, number, number, number, number]))
    EYE_UNIFORMS.uContrast.value = perception.contrastGain
    if (!medium) {
      EYE_UNIFORMS.uMedium.value = 0
      return
    }
    // A thermal picture has no exposure: its display sets its own gain from the frame (see ThermalPass).
    if (medium.kind === "thermal") return
    const developed = medium.kind === "sensor" && medium.development === "computational"
    EYE_UNIFORMS.uMedium.value = medium.kind === "negative" ? 1 : medium.kind === "slide" ? 2 : developed ? 4 : 3
    // A device setting its own exposure reads its own frame (see FrameMeter); until it has, and for a sky nobody stated, the light the
    // scene is adapted to.
    const frame = medium.autoExposure ? this.frameLight : undefined
    const sky = medium.autoExposure || this.skyUnknown ? frame?.mean ?? this.scatteredSky?.sceneAdaptation : undefined
    const bodies = sky === undefined ? undefined : this.meteredBodies()
    const metered = sky === undefined ? undefined : sky + bodies!.mean
    // The exposure one relative unit of the scene gives the film (see FilmExposure.middleGreys).
    const set = (iso: number) => FilmExposure.middleGreys(1 / relativeScale, medium.exposureSeconds, iso, medium.fNumber, this.filterTransmittance)
    let exposure = metered !== undefined && metered > 0 ? 1 / (relativeScale * metered) : undefined
    // Kept from burning out the brightest light that takes up a fair part of the frame: that light then at the share of full the sensor
    // keeps it at (see recorded, in EYE_RESPONSE_GLSL: a relative exposure h is shown as 0.18 h, full at 1).
    if (exposure !== undefined && medium.metering === "highlights" && bodies!.brightest > 0) {
      exposure = Math.min(exposure, SceneRenderer.HIGHLIGHT_KEPT_AT / (0.18 * relativeScale * bodies!.brightest))
    }
    // And from burning out the brightest zone of its frame: the aureole round a Sun seen through ice, the sky by a lamp.
    if (exposure !== undefined && medium.metering === "highlights" && frame && frame.brightest > 0) {
      exposure = Math.min(exposure, SceneRenderer.ZONE_KEPT_AT / (0.18 * relativeScale * frame.brightest))
    }
    // A device exposing itself follows the light only as far as its sensor's gain goes.
    let exposed = exposure !== undefined
      ? Math.min(exposure, medium.maxIso !== undefined ? set(medium.maxIso) : Infinity)
      : set(medium.iso)
    // Looked at without what burns out (see unclipped): the brightest thing in the frame just at full, a relative exposure h shown as 0.18 h.
    if (this.unclipped) {
      const brightest = this.brightestInFrame(frame ?? this.frameLight)
      if (brightest > 0) exposed = Math.min(exposed, 1 / (0.18 * brightest))
    }
    EYE_UNIFORMS.uMediumExposure.value = exposed
    // A phone then develops what that exposure left under a middle grey back up to one (see PhoneDevelopment): nothing to do when
    // nothing held its exposure down, a night's whole lift when its sensor's gain ran out.
    EYE_UNIFORMS.uPhoneStrength.value = developed && metered !== undefined && metered > 0
      ? PhoneDevelopment.strengthFor(PhoneDevelopment.MID_GREY * exposed * relativeScale * metered)
      : 0
  }

  /**
   * Where a device keeping its highlights (see MeteringMode) puts the mean luminance of the brightest light that takes up a fair part of
   * its frame, as a share of full: ASSUMED, under a third, low enough for an orange to keep its colour, so that what is brighter than its mean (a lantern's paper by its flame) still
   * burns out and what is dimmer keeps its colour.
   */
  private static readonly HIGHLIGHT_KEPT_AT = 0.3
  /**
   * Where a device keeping its highlights puts the brightest zone of its frame (see FrameMeter), as a share of full: past it, the zone
   * itself a little burned out, as a phone lets the few degrees round the Sun go white to keep the rest of a bright sky. Not
   * HIGHLIGHT_KEPT_AT, which keeps a lantern's colour: a zone is a mean over some six degrees, and kept that low (0.85 was tried) it put the
   * sky twenty degrees off the Sun at two thirds of the brightness a phone's photograph gives it. ASSUMED, then set on that photograph (the
   * halo demo, Royan, 29 October 2026): a white core of 1.6 degrees against its 1.4, the sky at two degrees off 235 against 236.
   */
  private static readonly ZONE_KEPT_AT = 1.6
  /**
   * The share of the frame a light must take up for a device keeping its highlights to keep it whole: ASSUMED, a fiftieth of a percent,
   * which a lantern a metre tall fills up to some fifty metres off through a phone's main camera. A light taking up less is kept less, as
   * the square of its share (ASSUMED: the fewer pixels it burns out, the less they weigh in what the device reads), so that a lantern drifting
   * off goes from orange to a bright point as it goes, never all at once, and one some hundreds of metres off, like a star, a speck of the
   * frame, is hardly kept at all.
   */
  private static readonly HIGHLIGHT_SHARE = 0.0002

  /**
   * What a device that sets its own exposure meters of the bodies that glow whole in its frame, beside the sky: the mean luminance they add
   * to the picture, cd/m² (the light of each, its luminance times the solid angle it fills, over the frame's own), and the luminance one
   * keeping its highlights holds back for: the brightest, each weighed by how much of the frame it takes up (see HIGHLIGHT_SHARE).
   */
  private meteredBodies(): { mean: number, brightest: number } {
    if (this.bodySystem.metered.size === 0) return { mean: 0, brightest: 0 }
    const camera = this.camera
    camera.updateMatrixWorld()
    const vertical = (camera.fov * Math.PI) / 180
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * camera.aspect)
    const frame = 4 * Math.asin(Math.sin(horizontal / 2) * Math.sin(vertical / 2))
    const seen = new Vector3()
    let sum = 0, brightest = 0
    for (const { position, luminanceCdM2, solidAngleSr, bounds } of this.bodySystem.metered.values()) {
      seen.copy(position).project(camera)
      if (!(seen.z < 1)) continue
      // The part of it the frame holds, not whether its centre is in it: a lantern a little cut by the edge was metered whole, then not at
      // all once its centre crossed it, and a phone's own exposure jumped by stops for a tenth of a degree's turn (issue 2). Read on the box
      // it fills as the picture draws it, not on a disc of its solid angle, which a lantern standing tall overhangs.
      const inFrame = this.frameShareOf(bounds, seen)
      if (!(inFrame > 0)) continue
      const shown = solidAngleSr * inFrame
      sum += luminanceCdM2 * shown
      brightest = Math.max(brightest, luminanceCdM2 * Math.min(1, shown / (SceneRenderer.HIGHLIGHT_SHARE * frame)) ** 2)
    }
    return { mean: sum / frame, brightest }
  }

  private readonly frameShareCorner = new Vector3()

  /**
   * The share of the picture of a box in the world that lies within the frame, from the rectangle its corners span in normalised device
   * coordinates; whether its centre (`centre`, already projected) is in the frame when a corner is behind the camera, where no rectangle is.
   */
  private frameShareOf(bounds: Box3, centre: Vector3): number {
    const inside = Math.abs(centre.x) <= 1 && Math.abs(centre.y) <= 1 ? 1 : 0
    if (bounds.isEmpty()) return inside
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (let corner = 0; corner < 8; corner++) {
      const point = this.frameShareCorner.set(
        corner & 1 ? bounds.max.x : bounds.min.x, corner & 2 ? bounds.max.y : bounds.min.y, corner & 4 ? bounds.max.z : bounds.min.z
      ).project(this.camera)
      if (!(point.z < 1)) return inside
      minX = Math.min(minX, point.x)
      maxX = Math.max(maxX, point.x)
      minY = Math.min(minY, point.y)
      maxY = Math.max(maxY, point.y)
    }
    const area = (maxX - minX) * (maxY - minY)
    if (!(area > 0)) return inside
    const overlapX = Math.max(0, Math.min(1, maxX) - Math.max(-1, minX))
    const overlapY = Math.max(0, Math.min(1, maxY) - Math.max(-1, minY))
    return overlapX * overlapY / area
  }

  /** What a recording medium resolves, when the instrument has one — see lampBloomRadiusRad. */
  private grain?: { detailUm: number, frameHeightMm: number }

  /**
   * The angular radius a lamp's glare is drawn at: an eye's (DecorSystem's default) or, through an
   * instrument with a grain, the grain's own angle behind the lens now in use, never under a pixel
   * of the picture. A 35 mm frame's 20 micrometres behind a 50 mm lens are 0.023 degrees. Under a
   * pixel, a lamp is hit or missed by the rasteriser, and on a pose, whose instants land two pixels
   * apart (ExposureSampling.PIXELS_PER_INSTANT), its line broke into faint beads.
   */
  private lampBloomRadiusRad(): number | undefined {
    if (!this.grain) return undefined
    const fovRad = (this.camera.fov * Math.PI) / 180
    const focalMm = this.grain.frameHeightMm / (2 * Math.tan(fovRad / 2))
    const heightPx = Math.max(1, this.renderer.getDrawingBufferSize(this.bloomSize).y)
    return Math.max((this.grain.detailUm * 1e-3) / focalMm, fovRad / heightPx)
  }

  private readonly bloomSize = new Vector2()

  /** What the air lets through of the light of a lamp on that group, per channel, along the line from the eye to it. */
  private lampTransmittance(group: Group): [number, number, number] {
    const from = this.siteElevationM + this.camera.position.y
    const to = this.siteElevationM + group.position.y
    return this.air.transmittance(from, to, group.position.distanceTo(this.camera.position))
  }

  /** The instant the decor's lamps were last written for (see updateDecorLitState), which they are written for again when the eye adapts. */
  private decorLitAt?: { t: number, stepMs: number }

  updateDecorLitState(t: number, stepMs = 0): void {
    this.decorLitAt = { t, stepMs }
    const bloomRadiusRad = this.lampBloomRadiusRad()
    for (const object of this.decorObjects) {
      const lampGroup = this.decorGroups.get(object.id)
      // Declared lamps first, and for every kind: an aircraft's strobes, a car's hazards, a
      // streetlamp. Sized against the group's own distance from the camera — see
      // DecorSystem.setLights on why a point source cannot be drawn true to size.
      if (lampGroup && object.lights?.length) {
        DecorSystem.setLights(
          lampGroup,
          object.lights,
          t,
          lampGroup.position.distanceTo(this.camera.position),
          // Zero for an ordinary frame (a blink stays a blink); an instant of a pose passes its own
          // length, so the lamp is INTEGRATED over it — see DecorSystem.setLights.
          stepMs,
          this.relativeScale,
          bloomRadiusRad,
          this.lampTransmittance(lampGroup),
          this.camera.position
        )
      }
      if (object.kind !== "streetlight" && object.kind !== "vehicle" && object.kind !== "lamp") continue
      const group = this.decorGroups.get(object.id)
      if (!group) continue
      // A vehicle's lights are a setting (see HeadlightMode), and its lamps show whenever it is any but off. A public lamp a survey brought is on its
      // photocell (see switchedByPhotocell), which the Sun of this instant switches.
      const headlights = object.kind === "vehicle" ? resolveDecorHeadlightsAt(object, t, this.lastAstronomy?.sun.altitudeDeg) : undefined
      const lit = headlights !== undefined ? Headlights.lamps(headlights) : resolveDecorLitAt(object, t, this.lastAstronomy?.sun.altitudeDeg)
      DecorSystem.setLit(group, object.kind, lit, this.relativeScale, object.lamp, object.kind === "lamp" ? object.color : undefined)
      if (object.kind === "lamp") this.lampsLit.set(object.id, lit)
      const light = this.streetlightLights.get(object.id)
      if (light) light.visible = lit
      if (headlights !== undefined) {
        this.headlightSettings.set(object.id, headlights)
        this.aimDecorBeam(object, group, headlights)
      }
    }
    this.aimObserverBeam()
  }

  /**
   * Brings in the code of the vehicles' beams, once, for the first scene that has a vehicle. Until it is here the vehicles have the lamps they always had; when
   * it arrives the beams of the vehicles already there are made and aimed. A scene with no vehicle, on foot or in the sky, never loads it.
   */
  private loadHeadlights(): Promise<void> {
    if (this.headlightSystem) return Promise.resolve()
    return this.headlightLoading ??= import("./HeadlightSystem.js").then(({ HeadlightSystem }) => {
      this.headlightSystem ??= new HeadlightSystem(this.scene)
      this.syncHeadlightBeams()
      // New lights are new programs, compiled off the thread (see compileNextFrameOffThread).
      this.compileNextFrameOffThread()
      this.render()
    })
  }

  /** Gives a beam to each vehicle the scene has, once there is a system to give them. */
  private syncHeadlightBeams(): void {
    const system = this.headlightSystem
    if (!system) return
    // The vehicle the witness sits in has their own beam (see setObserverHeadlights), not one of the decor's.
    for (const object of this.decorObjects) {
      if (object.kind !== "vehicle") continue
      if (object.observerSide === undefined) system.add(object.id)
      else system.remove(object.id)
    }
    if (this.observerHeadlights) system.add("observer")
    this.aimBeams()
  }

  /**
   * Puts every beam where its vehicle is NOW, which is not where it was when the tick set it: a patch of ground arriving lifts or lowers the eye and the
   * decor with it, a second or two after the tick, and a beam left where the tick had put it lit the ground from under it.
   */
  private aimBeams(): void {
    if (!this.headlightSystem || this.headlightSystem.size === 0) return
    for (const object of this.decorObjects) {
      const mode = this.headlightSettings.get(object.id)
      const group = this.decorGroups.get(object.id)
      if (mode !== undefined && group) this.aimDecorBeam(object, group, mode)
    }
    this.aimObserverBeam()
  }

  /** What the air scatters of a beam, per metre, at the eye: from the extinction of the air the scene is drawn through (a fog scatters far more than a clear night). */
  private headlightScatterPerM(): number {
    const height = this.siteElevationM + this.camera.position.y
    const distanceM = 200
    const transmittance = this.air.transmittance(height, height, distanceM)[1]
    return transmittance > 0 ? -Math.log(Math.min(1, transmittance)) / distanceM : 0.05
  }

  /** A decor vehicle's beam, from where its group stands and which way its front (towards -Z, see buildVehicle) points. */
  private aimDecorBeam(object: DecorObject, group: Group, mode: HeadlightMode): void {
    if (!this.headlightSystem?.has(object.id)) return
    group.updateMatrixWorld(true)
    const forward = new Vector3(0, 0, -1).transformDirection(group.matrixWorld)
    forward.y = 0
    if (forward.lengthSq() < 1e-9) return
    forward.normalize()
    const lengthM = DecorSystem.sizeOf(object).lengthM
    const origin = group.getWorldPosition(new Vector3()).addScaledVector(forward, lengthM / 2 - HEADLIGHT_SETBACK_M)
    origin.y += HEADLIGHT_HEIGHT_M
    const widthM = DecorSystem.sizeOf(object).widthM
    this.headlightSystem.aim(object.id, mode, origin, forward, widthM * HEADLIGHT_HALF_TRACK_SHARE, this.relativeScale, this.headlightScatterPerM())
  }

  /**
   * Tells how the lights of the observer's own vehicle are set and which way it goes (degrees clockwise from north): "auto" is the dipped beam from the dusk
   * on and nothing by day. Undefined for a recording with no vehicle: then there is no beam at all.
   */
  setObserverHeadlights(headlights: { setting: HeadlightMode | "auto", headingDeg: number } | undefined): void {
    this.observerHeadlights = headlights
    if (headlights) void this.loadHeadlights()
    if (!this.headlightSystem) return
    if (headlights) this.headlightSystem.add("observer")
    else this.headlightSystem.remove("observer")
    this.aimObserverBeam()
  }

  private aimObserverBeam(): void {
    const headlights = this.observerHeadlights
    if (!headlights || !this.headlightSystem?.has("observer")) return
    const mode = headlights.setting === "auto" ? (this.lastAstronomy ? Headlights.auto(this.lastAstronomy.sun.altitudeDeg) : "off") : headlights.setting
    const heading = headlights.headingDeg * Math.PI / 180
    const forward = new Vector3(Math.sin(heading), 0, -Math.cos(heading))
    // The scene keeps the eye on the vertical through its own origin and moves the world round it: the lamps are ahead of it and under it.
    const origin = new Vector3(forward.x * OBSERVER_HEADLIGHT_AHEAD_M, this.camera.position.y - OBSERVER_HEADLIGHT_BELOW_EYE_M, forward.z * OBSERVER_HEADLIGHT_AHEAD_M)
    this.headlightSystem.aim("observer", mode, origin, forward, OBSERVER_HEADLIGHT_HALF_TRACK_M, this.relativeScale, this.headlightScatterPerM())
  }

  /** The walls of the buildings drawn with a facade, whose lit windows light what they look at (see castWindowLight). */
  private facadeMeshes: Mesh[] = []
  /** The room the witness is in, if any: behind the window they stand at (see DecorSystem.addFacadeRoom), or their car's cabin. */
  private facadeRoom?: Object3D

  /** The room the witness is in, built with the decor or with the model that came for it since (see DecorSystem.modelRoom). */
  private findWitnessRoom(): void {
    this.facadeRoom = [...this.decorGroups.values()].map(group => group.getObjectByName(DecorSystem.ROOM_NAME)).find(room => room !== undefined)
  }

  /**
   * What an eye adapts to in the witness's room with its lamp lit, from what it adapts to outside (`outside`, cd/m²): the room fills the half of the
   * world they face but the window, and the eye adapts to the logarithmic mean of what it sees. Seen from a room lit at some fifty candela a square
   * metre, a street at a hundredth of one is black: which is why who looks out at night puts the light out.
   */
  private adaptedInRoom(outside: number): number {
    const room = this.roomSeenLuminance ?? DecorSystem.roomWallLuminance
    if (!this.facadeRoom || room <= 0 || !(outside > 0)) return outside
    const share = Math.min(Math.max(this.facadeRoom.userData.outsideShare as number, 0), 1)
    return Math.exp(share * Math.log(outside) + (1 - share) * Math.log(room))
  }

  private static facadesOf(groups: Iterable<Group>): Mesh[] {
    const facades: Mesh[] = []
    for (const group of groups) group.traverse(part => {
      if (part instanceof Mesh && part.userData.facade && part.geometry.userData.windows) facades.push(part)
    })
    return facades
  }

  /**
   * The lit windows light the street they look at, as surfaces that face out (see EmitterLights.FACING), each of the intensity its glass shows
   * (see DecorSystem.windowCandela): the ones that light round the eye most, which a town's thousands of windows are not all. And the room of the
   * window the witness stands at is lit by its lamp when the window is lit (see DecorSystem.setRoomLight). The windows lit are the ones the facades
   * draw lit, at the same share.
   */
  private castWindowLight(): void {
    const share = DecorSystem.litShare
    const eye = this.camera.position
    const best: { score: number, candela: number, window: FacadeWindowSource, mesh: Mesh }[] = []
    let witness: FacadeWindowSource | undefined
    for (const mesh of this.facadeMeshes) {
      if (!mesh.visible || !mesh.parent?.visible) continue
      const windows = mesh.geometry.userData.windows as readonly FacadeWindowSource[]
      mesh.updateWorldMatrix(true, false)
      const m = mesh.matrixWorld.elements
      for (const window of windows) {
        if (window.witness) {
          witness = window
          this.witnessFacade = mesh
        }
        const candela = DecorSystem.windowCandela(window, share)
        if (candela <= 0) continue
        const dx = m[0] * window.x + m[4] * window.y + m[8] * window.z + m[12] - eye.x
        const dy = m[1] * window.x + m[5] * window.y + m[9] * window.z + m[13] - eye.y
        const dz = m[2] * window.x + m[6] * window.y + m[10] * window.z + m[14] - eye.z
        const score = candela / Math.max(dx * dx + dy * dy + dz * dz, 1)
        if (best.length === EmitterLights.FACING && score <= best[best.length - 1].score) continue
        best.push({ score, candela, window, mesh })
        best.sort((a, b) => b.score - a.score)
        if (best.length > EmitterLights.FACING) best.pop()
      }
    }
    const roomLit = this.lightRoom(witness, share)
    // The witness's window shows the room its own lamps light, when it has some: their light on its walls, through its glass and its curtain.
    if (roomLit !== undefined && witness) {
      const entry = best.find(candidate => candidate.window === witness)
      const candela = DecorSystem.roomWindowCandela(witness, roomLit)
      if (entry) entry.candela = candela
      // The window the eye is at lights round it most of all.
      else if (candela > 0 && this.witnessFacade) {
        best.unshift({ score: Infinity, candela, window: witness, mesh: this.witnessFacade })
        if (best.length > EmitterLights.FACING) best.pop()
      }
    }
    this.emitterLights.set("windows", best.filter(({ candela }) => candela > 0).map(({ candela, window, mesh }) => {
      // On the glass, a little out of the wall, so that the wall round it is not lit by it at all.
      const [ox, oz] = window.outward
      const position = new Vector3(window.x + ox * SceneRenderer.WINDOW_LIGHT_PROUD_M, window.y, window.z + oz * SceneRenderer.WINDOW_LIGHT_PROUD_M).applyMatrix4(mesh.matrixWorld)
      return { position, candela, colour: DecorSystem.windowTint(window), facing: new Vector3(ox, 0, oz).transformDirection(mesh.matrixWorld) }
    }))
  }

  private static readonly WINDOW_LIGHT_PROUD_M = 0.05

  /** The facade the window the witness stands at is in (see castWindowLight). */
  private witnessFacade?: Mesh
  /** What the eye sees of the witness's room lit by its own lamps, cd/m², or undefined when none lights it (see adaptedInRoom). */
  private roomSeenLuminance?: number
  /** Whether each lamp of the decor is lit at the instant last drawn (see updateDecorLitState). */
  private readonly lampsLit = new Map<string, boolean>()

  /**
   * Lights the witness's room with its own lamps, the lamps of the decor that stand in it, and the others where they stand: each lamp lights the
   * walls straight (see DecorSystem.setRoomLamps), and the room spreads what its walls give back (see DecorSystem.setRoomLightFromLamps). A room
   * that has none is lit as its window is said to be (see DecorSystem.setRoomLight). Returns the luminance of the room's walls, cd/m², when its
   * lamps light it, undefined when it has none. Also keeps the room's reflection in the glass where the room and its lamps are (see reflectRoom).
   */
  private lightRoom(witness: FacadeWindowSource | undefined, share: number): number | undefined {
    const room = this.facadeRoom
    const inRoom: { position: Vector3, light: RgbColor, hue: RgbColor, lumens: number, group: Group }[] = []
    const outside: NearEmitter[] = []
    if (room) room.updateWorldMatrix(true, false)
    const local = new Vector3()
    for (const object of this.decorObjects) {
      if (object.kind !== "lamp") continue
      const group = this.decorGroups.get(object.id)
      if (!group || !group.visible) continue
      const position = group.getWorldPosition(new Vector3())
      const lit = this.lampsLit.get(object.id) ?? false
      const lumens = lit ? DecorSystem.roomLampLumens(object.lamp) : 0
      // A coloured bulb gives all its light coloured; a lampshade colours the glow of its cloth, and the room is lit mostly by what leaves by its
      // open ends (see DecorSystem.filtered).
      const hue = object.lamp?.shade ? DecorSystem.roomLampHue(object.lamp) : DecorSystem.filtered(DecorSystem.roomLampHue(object.lamp), object.color)
      const inside = room && SceneRenderer.isInRoom(room, room.worldToLocal(local.copy(position)))
      // Held up by what a lamp in a room stands on or hangs from, between its floor and its ceiling (see DecorSystem.describeRoom). A lamp a
      // vehicle carries is one of its fittings (see DecorObject.aboard), set in its roof or its dashboard: nothing holds it up.
      const box = inside && !object.aboard ? room.userData.box as RoomBox : undefined
      DecorSystem.holdLamp(group, !!object.lamp?.shade, box ? local.y - box.min[1] : undefined, box ? box.max[1] - local.y : undefined)
      if (inside) {
        const candela = lumens / (4 * Math.PI) * this.relativeScale
        inRoom.push({ position, light: [hue[0] * candela, hue[1] * candela, hue[2] * candela], hue, lumens, group })
      }
      // A model's inside is drawn with the model's own materials, which only the scene's lights light: within the room, its light lights the room
      // only (see NearEmitter.reachM). What leaves by a lit window is a light of its own (see the "windows" emitters).
      if ((!inside || room.userData.modelled) && lumens > 0) {
        const reachM = inside ? SceneRenderer.ROOM_REACH * SceneRenderer.farthestCorner(room.userData.box as RoomBox, local) : undefined
        outside.push({ position, candela: lumens / (4 * Math.PI), colour: hue, reachM })
      }
    }
    this.emitterLights.set("lamps", outside)
    this.reflectRoom(room, inRoom.map(lamp => lamp.group))
    if (!room || inRoom.length === 0) {
      DecorSystem.setRoomLamps([])
      DecorSystem.setRoomLight(witness, share, this.relativeScale)
      this.roomSeenLuminance = undefined
      this.placeCabinSky(room)
      return undefined
    }
    // The ones that light the room most straight are the brightest: past ROOM_LAMPS, they light it only through its walls.
    const ranked = [...inRoom].sort((a, b) => b.lumens - a.lumens)
    DecorSystem.setRoomLamps(ranked.slice(0, DecorSystem.ROOM_LAMPS))
    const flux: RgbColor = [0, 0, 0]
    for (const lamp of inRoom) for (let c = 0; c < 3; c++) flux[c] += lamp.hue[c] * lamp.lumens
    DecorSystem.setRoomLightFromLamps(flux, room.userData.size, this.relativeScale, room.userData.albedo)
    // What the eye adapts to is what it sees of the room, the walls near it lit straight by the lamps (see DecorSystem.roomSeenLuminance). Its lamps
    // all out, it adapts to what it sees outside (see adaptedInRoom): an unlit room is not a room seen at the floor of that mean.
    this.roomSeenLuminance = DecorSystem.roomWallLuminance <= 0 ? undefined : DecorSystem.roomSeenLuminance(room.userData.box as RoomBox, room.worldToLocal(this.camera.getWorldPosition(new Vector3())),
      inRoom.map(lamp => ({ position: room.worldToLocal(lamp.position.clone()), lumens: lamp.lumens })), DecorSystem.roomWallLuminance, room.userData.albedo)
    this.placeCabinSky(room)
    return DecorSystem.roomWallLuminance
  }

  /**
   * How far past the room's farthest corner a lamp's light goes, as a share of that distance: three fades a light to nothing at its distance, and
   * at a half more the room's far corner still has some two thirds of its light.
   */
  private static readonly ROOM_REACH = 1.5

  /** The distance from a point of a room, in its frame, to the corner of the room farthest from it. */
  private static farthestCorner(box: RoomBox, local: Vector3): number {
    let squared = 0
    for (let axis = 0; axis < 3; axis++) {
      const point = local.getComponent(axis)
      squared += Math.max(point - box.min[axis], box.max[axis] - point) ** 2
    }
    return Math.sqrt(squared)
  }

  /**
   * Inside the model the witness sits in, wherever the model is now: the sky that comes by its windows, and the light its walls give back of its lamps
   * (see CabinSky).
   */
  private placeCabinSky(room: Object3D | undefined): void {
    if (room?.userData.modelled && room.parent) CabinSky.place(room.parent, room, room.userData.outsideShare as number, DecorSystem.roomLightOverPi)
  }

  /**
   * Puts a lamp where the vehicle that carries it is (see DecorObject.aboard), turned as it is: once the vehicle is placed for this instant, or a
   * lamp in a car that drives would follow it a frame late.
   */
  private carryAboard(object: DecorObject, group: Group): void {
    const aboard = object.aboard!
    const host = this.decorGroups.get(aboard.id)
    if (!host) return
    host.updateWorldMatrix(true, false)
    const at = new Vector3(aboard.acrossM ?? 0, aboard.heightM ?? 0, -(aboard.forwardM ?? 0)).applyMatrix4(host.matrixWorld)
    group.parent?.worldToLocal(at)
    group.position.copy(at)
    group.quaternion.copy(host.quaternion)
    group.visible = group.visible && host.visible
  }

  /** Whether a point in the room's own frame is inside it (see DecorSystem.describeRoom). */
  private static isInRoom(room: Object3D, local: Vector3): boolean {
    const box = room.userData.box as RoomBox | undefined
    return !!box && [local.x, local.y, local.z].every((value, axis) => value >= box.min[axis] && value <= box.max[axis])
  }

  /** What a window's glass mirrors a point of the scene to, in the scene: the plane of its glass, in the room's frame (see RoomPane). */
  private static mirrorOf(room: Object3D, pane: RoomPane, target: Matrix4): Matrix4 {
    const [nx, ny, nz] = pane.normal
    const d = nx * pane.center[0] + ny * pane.center[1] + nz * pane.center[2]
    const local = new Matrix4().set(
      1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * nz, 2 * d * nx,
      -2 * ny * nx, 1 - 2 * ny * ny, -2 * ny * nz, 2 * d * ny,
      -2 * nz * nx, -2 * nz * ny, 1 - 2 * nz * nz, 2 * d * nz,
      0, 0, 0, 1)
    return target.multiplyMatrices(room.matrixWorld, local).multiply(room.matrixWorld.clone().invert())
  }

  /**
   * What is seen through a window from `eye`, all in the scene: the side of its glass away from the room, within the four planes through the eye
   * and each of its edges. What a window's glass gives back is seen through that window only: through the next one, another glass, at another
   * angle, gives back the room otherwise.
   */
  private static throughPane(room: Object3D, pane: RoomPane, eye: Vector3, planes: Plane[]): void {
    const c = new Vector3(...pane.center), u = new Vector3(...pane.u), v = new Vector3(...pane.v)
    const corners = [c.clone().sub(u).sub(v), c.clone().add(u).sub(v), c.clone().add(u).add(v), c.clone().sub(u).add(v)].map(corner => corner.applyMatrix4(room.matrixWorld))
    const middle = c.clone().applyMatrix4(room.matrixWorld)
    // What the eye sees through the middle of the glass, past it: along the glass's normal instead, a raked windscreen's (tilted 47 degrees
    // in a 1965 car) put that point above the plane of its top edge, and cut away everything seen through it.
    const beyond = middle.clone().multiplyScalar(2).sub(eye)
    for (let i = 0; i < 4; i++) {
      planes[i].setFromCoplanarPoints(eye, corners[i], corners[(i + 1) % 4])
      if (planes[i].distanceToPoint(beyond) < 0) planes[i].negate()
    }
    planes[4].setFromNormalAndCoplanarPoint(new Vector3(...pane.normal).transformDirection(room.matrixWorld), middle)
  }

  /**
   * The room and its lamps as each window's glass gives them back to whom is in the room (see DecorSystem.GLASS_REFLECTANCE): the same walls and
   * lamps, mirrored through that glass, added to what is seen through it. The classic mistake: a lamp of the room seen floating in the night.
   * Drawn only for an eye in the room, behind a closed window: from outside, and with the window open, there is no such image.
   */
  private reflectRoom(room: Object3D | undefined, lamps: readonly Group[]): void {
    const reflection = this.roomReflection
    if (reflection.userData.room !== room) {
      for (const image of [...reflection.children]) {
        for (const copy of [...image.children]) SceneRenderer.disposeReflected(copy)
        image.removeFromParent()
      }
      reflection.userData.room = room
      const panes = (room?.userData.panes ?? []) as RoomPane[]
      if (room) for (const pane of panes) if (pane.glazed) {
        // One image a window: its own mirror, by which its copies are placed and lit (see DecorSystem.roomLitMaterial), and its own planes.
        const image = new Group()
        image.userData = { pane, mirror: { value: new Matrix4() }, planes: Array.from({ length: 5 }, () => new Plane()), lamps: new Map<Group, Object3D>() }
        for (const panel of room.children) if (panel instanceof Mesh && panel.userData.reflected && panel.geometry instanceof BoxGeometry) {
          const face = SceneRenderer.innerFaceOf(panel as Mesh<BoxGeometry>, room.userData.box as RoomBox)
          if (!face) continue
          const copy = new Mesh(face, SceneRenderer.reflectedMaterial(panel.material as Material, image))
          copy.matrixAutoUpdate = false
          // Its face is drawn in the room's frame (see innerFaceOf).
          copy.userData.source = room
          copy.userData.ownGeometry = true
          SceneRenderer.drawnLast(copy)
          image.add(copy)
        }
        reflection.add(image)
      }
    }
    for (const image of reflection.children) {
      const copies = image.userData.lamps as Map<Group, Object3D>
      // A lamp whose pole or cord was made again (see DecorSystem.holdLamp) is copied again with it.
      for (const [source, copy] of copies) if (!lamps.includes(source) || copy.userData.holderKey !== source.userData.holderKey) {
        copies.delete(source)
        SceneRenderer.disposeReflected(copy)
      }
      for (const source of lamps) if (!copies.has(source)) {
        const copy = source.clone(true)
        copy.matrixAutoUpdate = false
        copy.userData.source = source
        copy.traverse(part => {
          part.matrixAutoUpdate = part === copy ? false : part.matrixAutoUpdate
          if (part instanceof Mesh) part.material = SceneRenderer.reflectedMaterial(part.material as Material, image)
        })
        copies.set(source, copy)
        SceneRenderer.drawnLast(copy)
        image.add(copy)
      }
    }
    const eye = room?.worldToLocal(this.camera.position.clone())
    reflection.visible = !!room && room.visible && reflection.children.length > 0 && !!eye && SceneRenderer.isInRoom(room, eye)
    if (!reflection.visible || !room) return
    for (const image of reflection.children) {
      const { pane, mirror, planes } = image.userData as { pane: RoomPane, mirror: { value: Matrix4 }, planes: Plane[] }
      SceneRenderer.mirrorOf(room, pane, mirror.value)
      SceneRenderer.throughPane(room, pane, this.camera.position, planes)
      for (const copy of image.children) {
        const source = copy.userData.source as Object3D
        source.updateWorldMatrix(true, true)
        copy.matrix.multiplyMatrices(mirror.value, source.matrixWorld)
        copy.visible = source.visible
        // A lamp's glow follows its lamp, lit or not (see DecorSystem.setLit), at what the glass gives back of it; what the room lights is lit by it.
        if (copy !== source && !(copy instanceof Mesh)) {
          const parts: Mesh[] = []
          copy.traverse(part => { if (part instanceof Mesh) parts.push(part) })
          const originals: Mesh[] = []
          source.traverse(part => { if (part instanceof Mesh) originals.push(part) })
          parts.forEach((part, i) => {
            const from = originals[i]?.material as Material | undefined
            if (from) SceneRenderer.reflectGlow(from, part.material as Material)
          })
        }
      }
    }
  }

  /**
   * What the glass gives back of a lamp's part `from`, put on its image `to`: its colour and its own light both, at GLASS_REFLECTANCE. A lamp that
   * is only its light carries it in its colour; one that is a glass or a cloth lit by the room (see DecorSystem's buildRoomLamp) carries it in its
   * emissive, and the image of a bulb switched off kept the light it had when it was copied, shining in the fields with nothing left to give it.
   */
  static reflectGlow(from: Material, to: Material): void {
    if (to.userData.roomLit) return
    const source = from as Partial<MeshLambertMaterial>, image = to as Partial<MeshLambertMaterial>
    if (source.color && image.color) image.color.copy(source.color).multiplyScalar(DecorSystem.GLASS_REFLECTANCE)
    if (source.emissive && image.emissive) image.emissive.copy(source.emissive).multiplyScalar(DecorSystem.GLASS_REFLECTANCE)
  }

  /** The glass's image of the room and its lamps (see reflectRoom), out of the eye's photograph as the room is. */
  private readonly roomReflection = (() => {
    const group = new Group()
    group.name = "room-reflection"
    group.visible = false
    return group
  })()

  /** The material of what the glass gives back of a surface: its light at GLASS_REFLECTANCE, added to what is seen through the glass. */
  private static reflectedMaterial(source: Material, image: Object3D): Material {
    const { mirror, planes } = image.userData as { mirror: { value: Matrix4 }, planes: Plane[] }
    const material = source.userData.roomLit && source instanceof MeshLambertMaterial
      ? DecorSystem.roomLitMaterial(source.color.clone().multiplyScalar(DecorSystem.GLASS_REFLECTANCE).toArray() as RgbColor, DoubleSide, mirror)
      : source.clone()
    // Seen through its own window only (see throughPane).
    material.clippingPlanes = planes
    material.transparent = true
    material.blending = AdditiveBlending
    material.depthWrite = false
    return material
  }

  /**
   * Drawn after everything else, the glass's pane included (see DecorSystem.addFacadeRoom): an image added over what is seen through the glass,
   * which foliage drawn after it painted over, a tree twenty metres away hiding a lamp's image four metres off.
   */
  private static readonly REFLECTION_RENDER_ORDER = 10

  private static drawnLast(copy: Object3D): void {
    copy.traverse(part => { part.renderOrder = SceneRenderer.REFLECTION_RENDER_ORDER })
  }

  private static disposeReflected(copy: Object3D): void {
    copy.removeFromParent()
    copy.traverse(part => { if (part instanceof Mesh) (part.material as Material).dispose() })
    if (copy instanceof Mesh && copy.userData.ownGeometry) copy.geometry.dispose()
  }

  /**
   * The face of a panel of the room that looks into it, in the room's own frame, cut to the room's inside: what the glass gives back of a wall is
   * its face, which meets the next one at the corner and does not run past it. The panels' thickness, and their faces run to the panels' ends,
   * were added twice where two walls meet, and drew the corners of the mirrored room as lines brighter than its walls.
   */
  private static innerFaceOf(panel: Mesh<BoxGeometry>, box: RoomBox): BufferGeometry | undefined {
    const { width, height, depth } = panel.geometry.parameters
    const size = [width, height, depth]
    const centre = panel.position.toArray()
    // Its thin side is the way it faces; it is the face of the box on the side of the room it stands on.
    const axis = size.indexOf(Math.min(...size))
    const atMax = centre[axis] > (box.min[axis] + box.max[axis]) / 2
    const at = atMax ? box.max[axis] : box.min[axis]
    const [a, b] = [0, 1, 2].filter(other => other !== axis)
    const low = (i: number) => Math.max(centre[i] - size[i] / 2, box.min[i]), high = (i: number) => Math.min(centre[i] + size[i] / 2, box.max[i])
    if (high(a) <= low(a) || high(b) <= low(b)) return undefined
    const corner = (ua: number, ub: number): number[] => {
      const point = [0, 0, 0]
      point[axis] = at
      point[a] = ua
      point[b] = ub
      return point
    }
    const p = [corner(low(a), low(b)), corner(high(a), low(b)), corner(high(a), high(b)), corner(low(a), high(b))]
    const normal = [0, 0, 0]
    normal[axis] = atMax ? -1 : 1
    // Wound to face into the room.
    const e1 = new Vector3(...p[1]).sub(new Vector3(...p[0])), e2 = new Vector3(...p[2]).sub(new Vector3(...p[0]))
    const order = e1.cross(e2).dot(new Vector3(...normal)) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
    const face = new BufferGeometry()
    face.setAttribute("position", new Float32BufferAttribute(p.flat(), 3))
    face.setAttribute("normal", new Float32BufferAttribute([...normal, ...normal, ...normal, ...normal], 3))
    face.setIndex(order)
    return face
  }

  /** Places a real PointLight at a lit streetlight's own lamp-head position, as a CHILD of the
   * decor group rather than a direct scene child at a one-time-computed world position — parented
   * this way, it automatically tracks the group's own position every time updateDecorAnchoring
   * moves it (a plain world-space snapshot would otherwise go stale the moment the observer moves
   * away from their t=0 reference position). local position, not world: `light.position` is
   * interpreted relative to whichever object it's added to, so copying the lamp mesh's own
   * (already-local) position is correct without any conversion. */
  private addStreetlightLight(id: string, group: Group, shadows: boolean, lamp?: StreetLampSpec): void {
    const light = new PointLight(0xffcc66, 0, STREETLIGHT_LIGHT_DISTANCE)
    light.shadow.mapSize.set(512, 512)
    light.shadow.bias = -0.002
    this.hangStreetlightLight(light, id, group, shadows, lamp)
  }

  /**
   * Hangs a streetlight's real light at the head of the lamp `group` is, of its colour and flux: a light just made, or one taken from a lamp that is no
   * longer among the nearest (see retargetStreetlightLights). A light that stays hung in place of another keeps the count of the scene's lights, and
   * with it every program three compiled for that count.
   */
  private hangStreetlightLight(light: PointLight, id: string, group: Group, shadows: boolean, lamp?: StreetLampSpec): boolean {
    // The lamp head sits inside the body group the stated size scales (see DecorSystem.BODY_NAME),
    // one level below where this used to look — and its position is in that group's own scaled
    // space, so a streetlight stated taller than the primitive puts its real light at the top of
    // the pole rather than partway up it.
    const body = DecorSystem.bodyOf(group)
    const lampHead = body.children.find(child => child.userData.emissive)
    if (!lampHead) return false
    // Of the lamp's own colour and flux where its inventory says them (see DecorObject.lamp), the warm white road lamp otherwise.
    const candela = STREETLIGHT_CANDELA * DecorSystem.lampShare(lamp)
    light.intensity = candela * this.relativeScale
    if (lamp?.colorTemperatureK) light.color.setRGB(...DecorSystem.lampHue(lamp))
    else light.color.set(0xffcc66)
    light.userData.candela = candela
    light.position.copy(lampHead.position).multiply(body.scale)
    light.castShadow = shadows
    group.add(light)
    this.streetlightLights.set(id, light)
    return true
  }

  /**
   * Moves the real lights of the streetlights to the ones now nearest (see streetlightsLitOf), as a rebuild of the whole decor would have put them,
   * without making or taking away any: false, and nothing moved, when the nearest are not as many as the lights there are (a scene with fewer lamps
   * than the lights it may have), since a light more or fewer is every program of the scene compiled again, and that is the rebuild's to do.
   */
  private retargetStreetlightLights(lighted: readonly DecorObject[]): boolean {
    if (lighted.length !== this.streetlightLights.size) return false
    const wanted = new Set(lighted.map(object => object.id))
    const freed = [...this.streetlightLights].filter(([id]) => !wanted.has(id))
    if (lighted.some(object => !this.streetlightLights.has(object.id) && !DecorSystem.bodyOf(this.decorGroups.get(object.id)!).children.some(child => child.userData.emissive))) return false
    for (const [id, light] of freed) {
      light.removeFromParent()
      this.streetlightLights.delete(id)
    }
    lighted.forEach((object, rank) => {
      const shadows = rank < STREETLIGHT_SHADOWING_LIGHTS
      const light = this.streetlightLights.get(object.id)
      if (light) light.castShadow = shadows
      else this.hangStreetlightLight(freed.shift()![1], object.id, this.decorGroups.get(object.id)!, shadows, object.lamp)
    })
    return true
  }

  /** How many windows are lit: by the hour on the clock and how dark it is (see WindowLighting), one number every facade reads. */
  private applyWindowGlow(): void {
    const astronomy = this.lastAstronomy
    DecorSystem.setLitWindowShare(astronomy ? WindowLighting.share(astronomy.sun.altitudeDeg, astronomy.localHour) : 0)
  }

  setAstronomy(astronomy: SceneAstronomy): void {
    // A jump — another scene, a seek — makes what was measured round the observer someone else's.
    if (!this.lastAstronomy || Math.abs(this.lastAstronomy.sun.altitudeDeg - astronomy.sun.altitudeDeg) > 2) {
      this.surroundings = undefined
      this.scatteredSky?.resetSurroundings()
    }
    this.lastAstronomy = astronomy
    this.applyWindowGlow()
    this.scatteredSky?.update(this.scatteredSkyState(astronomy))
    if (this.skyHoldUntilMs === undefined) this.startHold()
    this.pumpScatteredSky()
    this.lastSunPosition = astronomy.sun
    this.buildSky(astronomy.sun)
    this.buildGround()
    // What that sky allowed to be seen — ONE rule, applied to every body in it. The star field has
    // always gone through this; the Moon, the planets and the comet now do too, and the difference
    // is not cosmetic: a magnitude-one Mars was being drawn at two in the afternoon. The Sun is the
    // only thing exempt, for the obvious reason.
    //
    // TWO TERMS, and the second one is the instrument's: the sky says what an eye could have picked
    // out, and the device standing in for that eye moves it (see setInstrumentGain). Computed once
    // here and handed down, rather than each builder asking again, so that a star, a planet and the
    // comet beside them can never be drawn against three different thresholds.
    const magnitudeLimit = this.magnitudeLimitOf(astronomy)
    this.buildStars(astronomy.stars, magnitudeLimit)
    this.placeBodies(astronomy, magnitudeLimit)
    this.buildIceHalos(astronomy.sun, astronomy.moon)
    this.buildRainbow(astronomy.sun, astronomy.moon)
    this.applySkyColours(astronomy)
    // buildStars() above already called syncAnimationLoop(), but that ran before setBodyMesh("sun",
    // ...) updated sunVisible — needsAnimationLoop() needs re-checking now that it's current, so the
    // loop actually starts/stops the instant the Sun crosses the horizon during pure-daylight
    // scrubbing (no stars/precipitation/lightning to otherwise keep it alive).
    this.syncAnimationLoop()
    this.render()
  }

  /**
   * The old colour table's sky, drawn as the scene now draws light: each colour the light whose
   * response it is (see EyeAdaptation.relativeOfResponse), and the level surface under it lit as by a
   * uniform sky of its zenith, π times its radiance. Only what a device with no scattered sky gets.
   */
  private static relativeSkyOf(colours: { zenith: RgbColor; horizon: RgbColor }, scale: number): SkyAmbient {
    const relative = (rgb: RgbColor): [number, number, number] => {
      const luminance = Photometry.luminanceOf(rgb)
      if (!(luminance > 0)) return [0, 0, 0]
      const k = EyeAdaptation.relativeOfResponse(luminance) / luminance
      return [rgb[0] * k, rgb[1] * k, rgb[2] * k]
    }
    const zenith = relative(colours.zenith)
    const horizon = relative(colours.horizon)
    return { zenith, horizon, airlight: horizon, skyIrradiance: [zenith[0] * Math.PI, zenith[1] * Math.PI, zenith[2] * Math.PI], scale }
  }

  /**
   * Everything in the scene that takes its colour from the sky: the fog, the clouds' ambient light,
   * the skylight and the diffuse glows' reference. From the scattered sky once it has been read back,
   * and from the old colour table until then.
   */
  /** The Sun, the Moon, the planets, a comet and any nova, at what arrives of their light. */
  private placeBodies(astronomy: SceneAstronomy, magnitudeLimit: number): void {
    this.bodiesScale = this.relativeScale
    this.sunBeamFraction = SolarEclipse.beamFraction(astronomy.eclipse)
    this.setBodyMesh("sun", astronomy.sun, SUN_MOON_VISUAL_RADIUS, new Color(1, 0.96, 0.88), astronomy.sun.magnitude)
    this.placeEclipse(astronomy)
    this.setMoonMesh(astronomy.moon, magnitudeLimit)
    this.buildPlanets(astronomy.planets, magnitudeLimit)
    this.buildComet(astronomy.comet, magnitudeLimit)
    this.buildNovae(astronomy.novae ?? [], magnitudeLimit)
  }

  /**
   * The Moon in front of the Sun: cuts its disc, and shows the corona once nothing but the Moon is in
   * the way of it. The two discs are drawn at the Sun's drawn size (see SUN_MOON_VISUAL_RADIUS), their
   * radii and the distance between their centres all scaled by the same factor from the real ones, so
   * that however the drawn Sun differs from the true one on the day, what the Moon covers of it is
   * what SolarEclipse worked out.
   */
  private placeEclipse(astronomy: SceneAstronomy): void {
    const view = astronomy.eclipse
    if (!view || astronomy.sun.altitudeDeg < BODY_HIDE_BELOW_DEG) {
      this.eclipsedSun.setMoon(undefined)
      this.eclipseDiscs = undefined
      this.solarCorona?.show(undefined, [0, 0, 0])
      return
    }
    const drawnRadiusDeg = (SUN_MOON_VISUAL_RADIUS / BODY_PLACEMENT_RADIUS) * (180 / Math.PI)
    const scale = drawnRadiusDeg / view.sunRadiusDeg
    const sun = horizontalToCartesian(astronomy.sun.altitudeDeg, astronomy.sun.azimuthDeg, 1)
    const moon = horizontalToCartesian(astronomy.moon.altitudeDeg, astronomy.moon.azimuthDeg, 1)
    // The Moon's drawn centre: along the arc from the Sun to the Moon, as far as the scaled separation.
    const angle = Math.acos(clamp(sun.x * moon.x + sun.y * moon.y + sun.z * moon.z, -1, 1))
    const along = angle > 1e-9 ? clamp((view.separationDeg * scale * DEG_TO_RAD) / angle, 0, 2) : 0
    const sinAngle = Math.sin(angle)
    const [from, to] = angle > 1e-9
      ? [Math.sin((1 - along) * angle) / sinAngle, Math.sin(along * angle) / sinAngle]
      : [1, 0]
    const centre = { x: sun.x * from + moon.x * to, y: sun.y * from + moon.y * to, z: sun.z * from + moon.z * to }
    const moonRadiusDeg = view.moonRadiusDeg * scale
    this.eclipseDiscs = {
      sun: new Vector3(sun.x, sun.y, sun.z).normalize(),
      moon: new Vector3(centre.x, centre.y, centre.z).normalize(),
      sunRadiusRad: drawnRadiusDeg * DEG_TO_RAD,
      moonRadiusRad: moonRadiusDeg * DEG_TO_RAD
    }
    // The two directions the edge's position angles are measured from, on the sky at the Sun: up, and
    // towards increasing azimuth — found by stepping the Sun's own altitude and azimuth, which is the
    // one way to be right about which way the scene's axes run.
    const step = 0.01
    const around = (dAlt: number, dAz: number) => horizontalToCartesian(astronomy.sun.altitudeDeg + dAlt, astronomy.sun.azimuthDeg + dAz, 1)
    const up = { x: around(step, 0).x - around(-step, 0).x, y: around(step, 0).y - around(-step, 0).y, z: around(step, 0).z - around(-step, 0).z }
    const right = { x: around(0, step).x - around(0, -step).x, y: around(0, step).y - around(0, -step).y, z: around(0, step).z - around(0, -step).z }
    this.eclipsedSun.setMoon(centre, moonRadiusDeg, view.limb ? { profile: view.limb, scale, up, right } : undefined)
    // Under nine tenths hidden the corona is a millionth of a light that is still there: nothing to draw.
    if (view.obscuration < 0.9) {
      this.solarCorona?.show(undefined, [0, 0, 0])
      return
    }
    if (!this.solarCorona) {
      this.solarCorona = new SolarCorona((drawnRadiusDeg * Math.PI) / 180, this.eclipsedSun.cut)
      this.celestialGroup.add(this.solarCorona.object)
    }
    this.solarCorona.show(sun, this.sunDiscRadiance)
  }

  /** The relative scale the bodies were last placed at: a body is drawn from its light in the
   * scene's relative units, so an eye adapting anew redraws them. */
  private bodiesScale = 0

  private applySkyColours(astronomy: SceneAstronomy): void {
    this.skyColoursStale = false
    if (this.bodiesScale !== this.relativeScale) {
      this.placeBodies(astronomy, this.magnitudeLimitOf(astronomy))
      this.applyDazzleStrength()
      // The halos and the bows are the bodies' light too (see bentLight): drawn at a stale scale,
      // a halo worked out before the sky was first read back came out four thousand times too
      // bright, and the eye measured on it adapted to a sky of three million candela.
      this.buildIceHalos(astronomy.sun, astronomy.moon)
      this.buildRainbow(astronomy.sun, astronomy.moon)
      this.updateSkyEvents()
    }
    const sky = this.scatteredSky?.ambient ?? SceneRenderer.relativeSkyOf(skyColorsForAltitude(astronomy.sun.altitudeDeg), this.relativeScale)
    const skyColors = sky
    // The air's own light is what it scatters of what falls on it: the Sun's beam as the clear sky
    // was worked out with, as far as the clouds let the beam through, and under the clouds the light
    // they send down — measured round the observer (see measureSurroundings), a level surface's
    // irradiance over π being the radiance of an evenly lit sky. An overcast day's haze is the grey
    // of its deck, not the glare of the clear sky above it.
    const underClouds = this.lightUnderClouds(astronomy)
    const shade = (colour: readonly number[]): [number, number, number] => underClouds
      ? [0, 1, 2].map(c => colour[c] * underClouds.through + underClouds.radiance[c] * (1 - underClouds.through)) as [number, number, number]
      : [colour[0], colour[1], colour[2]]
    // The air only: the clouds' own shading keeps the clear sky's horizon for its ambient and haze.
    // Handed the measured light too, a deck lit by what the probe saw of the deck fed itself, and
    // an overcast Cussac ran away to ten million lux in a few photographs.
    this.baseFogColor = [skyColors.horizon[0], skyColors.horizon[1], skyColors.horizon[2]]
    this.airlight = shade(skyColors.airlight)
    if (this.skyMesh && this.skyGradientMaterial) {
      this.skyMesh.material = this.scatteredSky?.ready ? this.scatteredSky.material : this.skyGradientMaterial
    }
    // Real lights (celestialLight/skyLight, see updateCelestialLight) now carry ground/terrain/
    // decor's day-night color grading via normal Lambertian shading — unlike before this session,
    // groundMesh/terrainMesh/decor materials no longer need their own per-frame color.setRGB
    // retint, since they're no longer self-illuminated MeshBasicMaterial (see buildGround/
    // DecorSystem.build's own doc comments on why this changed: a manually multiplied flat color
    // can never receive a real shadow, since there's no actual light for something to block).
    this.updateCelestialLight(astronomy, sky)
    this.updateCloudLighting(astronomy.sun, this.baseFogColor)
    PointSources.setEye(this.scatteredSky?.rodShare ?? 0, this.relativeScale)
    this.updateTwinkle(this.twinkleSeconds)
    for (const light of this.streetlightLights.values()) light.intensity = ((light.userData.candela as number | undefined) ?? STREETLIGHT_CANDELA) * this.relativeScale
    // And the lamps that shine for the eye (a streetlight's globe, a traffic light's lenses), which are written in the eye's relative units at the
    // instant last drawn: left as they were when the eye adapted again, they kept the luminance of the eye before. On a paused scene nothing else
    // writes them again, and the eye's probe, reading a lamp lit for an eye adapted to the dark as one a hundred times brighter, adapted the eye
    // further up, which made them brighter still: Notre-Dame by night ran away to 33 000 cd/m², the square burnt out until the time was changed.
    if (this.decorLitAt) this.updateDecorLitState(this.decorLitAt.t, this.decorLitAt.stepMs)
    this.buildSkyGlow(astronomy, skyColors.zenith)
    // The air between the eye and everything real, with the horizon this sky has just been given
    // as the light it lays over a distant thing — see AerialFog.
    this.applyAir()
    // After the sky's adaptation, which decides how bright the Moon's glow comes out.
    this.buildLunarDiffraction(astronomy.moon)
  }

  /** What every shiny surface of the scene mirrors — see Reflections. Made with the first frame. */
  private reflections?: Reflections
  /** Bumped by every change asked for (see render()): a probe photographed at this count has
   * nothing new to photograph. */
  private sceneVersion = 0
  /** A redraw asked for by a probe still waiting its turn, while the scene itself is still. */
  private reflectionTimer?: ReturnType<typeof setTimeout>


  /**
   * The Moon's aureole and corona: its light diffracted by the haze's coarse particles and by the
   * droplets of whatever thin water cloud lies across it — see ForwardDiffraction.
   *
   * The Moon's own illuminance from its magnitude, the haze's depth from the humidity the sky uses
   * (thinner over a high site, as the sky's is), and the cloud's from the water decks alone along
   * the Moon's own line: the cirrus that makes a halo does not make a corona. What the eye sees of
   * it is the scene's photometry of that many candela, in the colour the diffraction gives: the
   * corona's rings keep their red and blue at night, as a bright one does to an eye.
   *
   * The Sun's would follow from the same code and is not drawn: its glare already covers the
   * degrees where an aureole is, and a corona round it is seen only with the Sun hidden.
   */
  private buildLunarDiffraction(moon: HorizontalPosition & { magnitude: number }): void {
    const display = this.scatteredSky?.ready ? this.scatteredSky : undefined
    if (moon.altitudeDeg < -0.5 || !display) {
      this.lunarDiffraction?.show(undefined)
      this.lunarDiffractionKey = ""
      return
    }
    const haze = (this.hazeOpticalDepth() ?? AtmosphereProfile.DEFAULT_AEROSOL_OPTICAL_DEPTH)
      * AtmosphereProfile.aerosolDensity(this.siteElevationM + this.observerElevationM)
    const throughAll = this.cloudTransmission(moon)
    const cloud = -Math.log(Math.max(this.cloudTransmission(moon, true), 1e-4))
    const aureole = ForwardDiffraction.aureoleScale(haze, ForwardDiffraction.airMass(moon.altitudeDeg)) * throughAll
    const corona = ForwardDiffraction.coronaScale(cloud)
    const illuminance = ForwardDiffraction.illuminanceOf(moon.magnitude)
    const key = [moon.altitudeDeg.toFixed(1), moon.azimuthDeg.toFixed(1), moon.magnitude.toFixed(2), aureole.toExponential(2),
      corona.toExponential(2), Math.log10(Math.max(display.adaptation, 1e-12)).toFixed(2)].join(":")
    if (key === this.lunarDiffractionKey) return
    this.lunarDiffractionKey = key
    if (!this.lunarDiffraction) {
      this.lunarDiffraction = new SourceDiffraction()
      this.celestialGroup.add(this.lunarDiffraction.object)
    }
    const hazeProfile = ForwardDiffraction.profile(ForwardDiffraction.HAZE_COARSE_MODE)
    const cloudProfile = ForwardDiffraction.profile(ForwardDiffraction.CLOUD_DROPLETS)
    const tint = atmosphericTint(moon.altitudeDeg)
    const shown = new Float32Array(ForwardDiffraction.STEPS * 3)
    let brightest = 0
    for (let step = 0; step < ForwardDiffraction.STEPS; step++) {
      const at = step * 3
      const light: [number, number, number] = [0, 1, 2].map(channel =>
        illuminance * tint[channel] * (aureole * hazeProfile[at + channel] + corona * cloudProfile[at + channel])) as [number, number, number]
      const colour = Photometry.shown(light, Photometry.luminanceOf(light), (rgb, luminance) => display.relativeOfLuminance(rgb, luminance))
      shown.set(colour, at)
      brightest = Math.max(brightest, Photometry.response(colour))
    }
    const { x, y, z } = horizontalToCartesian(moon.altitudeDeg, moon.azimuthDeg, 1)
    // Under a two-hundredth of the screen's scale it is nothing anyone would see, and not drawn.
    this.lunarDiffraction.show(brightest > 1 / 200 ? { x, y, z } : undefined, shown)
  }

  /**
   * Hands the scene's fog the air of this instant, and the light the air lays over a distant thing:
   * the horizon as the low air makes it (see SkyAmbient.airlight) — the horizon itself by day, and
   * on a moonless night almost nothing, since what makes that horizon glow is emitted ninety
   * kilometres up and the air a few kilometres from the eye does not share it.
   */
  private applyAir(): void {
    if (!(this.scene.fog instanceof AerialFog)) this.scene.fog = new AerialFog()
    ;(this.scene.fog as AerialFog).setAir(this.air, this.siteElevationM, this.airlight)
  }

  /** The light the air lays over a distant thing, on screen — see applyAir. */
  private airlight: [number, number, number] = [0, 0, 0]


  /**
   * How much of a light at this point of the scene reaches the eye, per channel: the air of
   * AerialFog, for what draws itself without it — a flame, a glare — being additive, and so taking
   * the airlight from whatever is already behind it.
   */
  transmittanceTo(x: number, y: number, z: number): Rgb {
    const eye = this.camera.position
    return this.air.transmittance(this.siteElevationM + eye.y, this.siteElevationM + y, Math.hypot(x - eye.x, y - eye.y, z - eye.z))
  }

  /** Sea horizon, independent of intervening ridges. The tangent to the terrain model
   * y = -h - d²/(2R) has slope -sqrt(2h/R), including standard refraction. */
  static horizonSlope(eyeAltitudeM: number): number {
    return Math.sqrt(2 * Math.max(0, eyeAltitudeM) / TerrainReach.SIGHT_EARTH_RADIUS_M)
  }

  horizonDirection(azimuthDeg: number): Vector3 {
    const slope = SceneRenderer.horizonSlope(this.siteElevationM + this.camera.position.y)
    const azimuth = azimuthDeg * Math.PI / 180
    return new Vector3(Math.sin(azimuth), -slope, -Math.cos(azimuth)).normalize()
  }

  /** The altitude of the ground under the observer, metres above the sea: what a height over that ground has to be added to, to be an altitude. 0 until the relief has come. */
  get groundAltitudeM(): number {
    return this.siteElevationM
  }

  /**
   * How high an aircraft of a record is drawn, against the ground under the observer (see TrafficDecor.offsetOf): at its altitude and not over the ground beneath
   * it, which it already includes. Never in the ground, though: what is recorded is a barometric altitude, off by the pressure of the day, and one landing at an
   * airfield higher than the observer can read lower than the runway.
   */
  static trafficHeight(altitudeM: number, groundY: number): number {
    return Math.max(altitudeM, groundY)
  }

  /**
   * The haze's vertical optical depth this recording's weather states or implies — a visibility read at the ground it was stated for,
   * else the humidity's guess (see AerialPerspective.aerosolOpticalDepthOf) — undefined when it says neither.
   */
  private hazeOpticalDepth(): number | undefined {
    return AerialPerspective.aerosolOpticalDepthOf(this.weather, this.siteElevationM)
  }

  /** The air and the sky made again from the haze of the weather and of the ground it stands on. */
  private restateHaze(): void {
    this.air = AerialPerspective.of(this.weather, this.siteElevationM)
    this.applyAir()
    const depth = this.hazeOpticalDepth()
    const step = HumidHaze.OPTICAL_DEPTH_STEP
    this.scatteredSky?.setConditions({ aerosolOpticalDepth: depth === undefined ? undefined : Math.round(depth / step) * step })
    this.pumpScatteredSky()
  }

  private setSiteElevation(elevationM: number): void {
    if (Math.abs(elevationM - this.siteElevationM) < 1) return
    this.siteElevationM = elevationM
    // A stated visibility is read at this ground (see hazeOpticalDepth); a humidity's guess is not, and only the air needs restating.
    if (this.weather.visibilityKm !== undefined) this.restateHaze()
    this.applyAir()
    if (this.lastAstronomy) this.scatteredSky?.update(this.scatteredSkyState(this.lastAstronomy))
  }

  /**
   * The colour of the light that comes in over the horizon at totality, as XYZ with a luminance of one: what is left of
   * white after a hundred kilometres of the scene's own air and haze, which is orange.
   */
  private umbraTint(): [number, number, number] {
    const eye = this.siteElevationM + this.observerElevationM + 1.6
    const [r, g, b] = this.air.transmittance(eye, eye, SceneRenderer.UMBRA_PATH_M)
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return y > 0
      ? [(0.4124 * r + 0.3576 * g + 0.1805 * b) / y, 1, (0.0193 * r + 0.1192 * g + 0.9505 * b) / y]
      : [0.9505, 1, 1.089]
  }
  private static readonly UMBRA_PATH_M = 80_000

  /** What the horizon keeps beyond the sky's own dimming, round the ring — nothing worth stating until it is more than a thousandth. */
  private umbraOf(astronomy: SceneAstronomy): { share: number[]; tint: [number, number, number] } | undefined {
    const shares = astronomy.eclipse?.horizonShare
    // Under a tenth of the day's it is the beam's own dimming that decides, which the sky has all over.
    return shares && Math.max(...shares) < 0.1 ? { share: shares, tint: this.umbraTint() } : undefined
  }

  /** The scattered sky's view of this astronomy: the eye's height above sea level, the Sun and the Moon. */
  private scatteredSkyState(astronomy: SceneAstronomy) {
    return {
      altitudeM: this.siteElevationM + this.observerElevationM + 1.6,
      lightPollution: this.lightPollution,
      townsAround: this.townsAround,
      sun: { altitudeDeg: astronomy.sun.altitudeDeg, azimuthDeg: astronomy.sun.azimuthDeg, magnitude: astronomy.sun.magnitude },
      sunLight: SolarEclipse.beamFraction(astronomy.eclipse),
      // The sky keeps more of its light than the beam does: the air beyond the Moon's shadow still lights it.
      zenithFloorCdM2: astronomy.eclipse ? SolarEclipse.UMBRA_ZENITH_CD_M2 : undefined,
      umbra: this.umbraOf(astronomy),
      moon: {
        altitudeDeg: astronomy.moon.altitudeDeg,
        azimuthDeg: astronomy.moon.azimuthDeg,
        magnitude: astronomy.moon.magnitude,
        phaseAngleDeg: NightSkyBrightness.phaseAngleOf(astronomy.moon.phase.illuminatedFraction)
      },
      flare: this.skyFlare
    }
  }

  /**
   * Builds the scattered sky's tables a few milliseconds per frame, on a loop of its own: a paused
   * scene runs no animation loop, and its sky must still arrive.
   */
  private pumpScatteredSky(): void {
    const sky = this.scatteredSky
    if (!sky || sky.tables.ready || this.scatteredSkyFrameId !== null || this.contextReleased || this.suspended) return
    this.scatteredSkyFrameId = requestAnimationFrame(() => {
      this.scatteredSkyFrameId = null
      if (this.contextReleased) return
      sky.advance(this.skyHoldUntilMs ? SCATTERED_SKY_DRAWS_WHILE_HELD : SCATTERED_SKY_DRAWS_PER_FRAME)
      this.pumpScatteredSky()
    })
  }

  private cancelScatteredSkyPump(): void {
    if (this.scatteredSkyFrameId === null) return
    cancelAnimationFrame(this.scatteredSkyFrameId)
    this.scatteredSkyFrameId = null
  }

  /**
   * Stands these satellites in the sky, at this instant.
   *
   * Apart from setAstronomy, and called at every frame and every instant of a pose, because a
   * satellite moves a degree a second near the zenith while the rest of the sky is restated only
   * once it has turned a fraction of a pixel. Settled against the same magnitude limit as the stars
   * (the Sun of the last restatement, a fraction of a pixel old, and the instrument's own gain), so a
   * Starlink is drawn exactly when a star of its magnitude beside it would be.
   */
  setSatellites(satellites: ReadonlyArray<SceneSatellite>): void {
    if (satellites.length === 0 && !this.satelliteField?.count) return
    if (!this.satelliteField) {
      this.satelliteField = new SatelliteField(STAR_RADIUS)
      // In the celestial group, at infinity with the stars: a satellite hundreds of kilometres away
      // shows no parallax against a observer's few metres of eye height.
      this.celestialGroup.add(this.satelliteField.object)
    }
    const magnitudeLimit = this.lastAstronomy
      ? this.magnitudeLimitOf(this.lastAstronomy)
      : visibleMagnitudeLimit(-90, this.instrumentMagnitudeGain)
    this.satelliteField.set(satellites, magnitudeLimit, position => this.cloudTransmission(position),
      (position, magnitude) => this.arrivingIlluminance(position, magnitude, 1))
    this.render()
  }

  /** How many puffs of a launch's plume are drawn (see LaunchSimulation). */
  get plumePuffCount(): number {
    return this.skyEventDrawnCount("launches")
  }

  /** How many burning pieces of a re-entry are drawn (see ReentrySimulation). */
  get reentryCount(): number {
    return this.skyEventDrawnCount("reentries")
  }

  /**
   * Where a decor object is in the observer's sky as it is drawn now, and how high above the sea: read off the scene rather than worked out
   * again from its track, because what puts it there (the ground under it, the patch moved under a walking observer) is the scene's.
   * Undefined when it is not drawn.
   */
  decorSkyPoint(id: string): { sky: SkyPoint; altitudeM: number } | undefined {
    const group = this.decorGroups.get(id)
    if (!group?.visible) return undefined
    const toward = new Vector3().copy(group.position).sub(this.camera.position)
    const distanceM = toward.length()
    if (distanceM === 0) return undefined
    const azimuthDeg = ((Math.atan2(toward.x, -toward.z) * 180 / Math.PI) + 360) % 360
    const altitudeDeg = Math.asin(toward.y / distanceM) * 180 / Math.PI
    return { sky: { azimuthDeg, altitudeDeg, distanceKm: distanceM / 1000 }, altitudeM: this.siteElevationM + group.position.y }
  }

  /** Where the aircraft `key` (see TrafficIds.keyOf, TrafficIds.declaredKeyOf) is on the picture; undefined when it is not on it: absent then, out of the frame, or behind the ground. */
    flightScreenPoint(key: string): { ndcX: number; ndcY: number } | undefined {
    const declared = TrafficIds.declaredIdOf(key)
    if (declared !== undefined) {
      const group = this.decorGroups.get(declared)
      if (!group?.visible) return undefined
      const toward = new Vector3().copy(group.position).sub(this.camera.position)
      const point = this.screenPointOf(toward.clone().normalize())
      // Hidden only by ground before it: a witness who flies sees an aircraft below with the ground behind it.
      return point && Math.abs(point.ndcX) <= 1 && Math.abs(point.ndcY) <= 1 && !this.groundHides(point.ndcX, point.ndcY, toward.length()) ? point : undefined
    }
    const prefix = `${TrafficIds.ID_PREFIX}${key}-`
    for (const [id, group] of this.decorGroups) {
      if (!group.visible || !id.startsWith(prefix)) continue
      const point = this.screenPointOf(new Vector3().copy(group.position).sub(this.camera.position).normalize())
      if (point && Math.abs(point.ndcX) <= 1 && Math.abs(point.ndcY) <= 1 && !this.groundHides(point.ndcX, point.ndcY)) return point
    }
    return undefined
  }

  /**
   * The aircraft of a record of air traffic under a screen point, by the id of its decor: the one whose direction is nearest the
   * pointer's, within the same angle as a star's. By angle and not by hit: an aircraft ten kilometres off is under a pixel across,
   * and a ray never meets it, so it could never be pointed at.
   */
  pickTrafficAt(ndcX: number, ndcY: number): string | undefined {
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const aim = this.raycaster.ray.direction
    const thresholdCos = Math.cos((STAR_HOVER_FIELD_FRACTION * this.camera.fov * Math.PI) / 180)
    let best: string | undefined
    let bestCos = thresholdCos
    const toward = new Vector3()
    for (const [id, group] of this.decorGroups) {
      if (!group.visible || !id.startsWith(TrafficIds.ID_PREFIX)) continue
      toward.copy(group.position).sub(this.camera.position).normalize()
      const cos = toward.dot(aim)
      if (cos > bestCos) {
        bestCos = cos
        best = id
      }
    }
    return best && !this.groundHides(ndcX, ndcY) ? best : undefined
  }

  /** The drawn satellite under a screen point, the same angular nearest-neighbour as pickStarAt. */
  pickSatelliteAt(ndcX: number, ndcY: number): SceneSatellite | undefined {
    if (!this.satelliteField?.count) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const thresholdCos = Math.cos((STAR_HOVER_FIELD_FRACTION * this.camera.fov * Math.PI) / 180)
    const satellite = this.satelliteField.nearest(this.raycaster.ray.direction, thresholdCos)
    return satellite && this.groundHides(ndcX, ndcY) ? undefined : satellite
  }

  /** Points the one real shadow-casting light at whichever of the Sun/Moon is currently above
   * CELESTIAL_LIGHT_MIN_ALTITUDE_DEG (same threshold setBodyMesh already hides the body mesh
   * below), preferring the Sun — real moonlight only ever matters once the (vastly brighter) Sun
   * has set. `skyZenith`/`groundColor` (the same colors the sky dome/flat ground disc are built
   * from) feed the non-shadow-casting HemisphereLight, so a decor object's shadowed side reads as
   * ambient-lit sky/ground bounce instead of pure black — real skylight does exactly this for a
   * real observer. `castShadow` is gated on there being any decor at all: an empty sighting has
   * nothing to receive or cast a real shadow, so it costs nothing extra. */
  /**
   * The lights of the sky, in the scene's relative units (see ScatteredSky.relativeScale): the Sun's
   * or the Moon's beam from its magnitude through the air above the eye, and the sky's own light on
   * a level surface, with the ground's light thrown back up from below.
   */
  private updateCelestialLight(astronomy: SceneAstronomy, sky: SkyAmbient): void {
    const scale = this.relativeScale
    const useSun = astronomy.sun.altitudeDeg >= CELESTIAL_LIGHT_MIN_ALTITUDE_DEG
    const useMoon = !useSun && astronomy.moon.altitudeDeg >= CELESTIAL_LIGHT_MIN_ALTITUDE_DEG
    const body = useSun ? astronomy.sun : astronomy.moon
    const beam: [number, number, number] = [0, 0, 0]
    const level = Math.max(0, Math.sin(Math.max(body.altitudeDeg, 0) * DEG_TO_RAD))
    // What lights the ground and what stands on it is the body whose disc is above the horizon of the place (see Daylight): the Sun with its
    // disc under it lights nothing, however near, and the Moon, if it is up, is what is left. The scene used to light the ground with the Sun down
    // to four degrees under, which is where it stopped being drawn and not where it stops lighting: walls turned to it glowed a deep orange in
    // a dusk that was already dark, with a thread of the same colour at the foot of every wall and trunk the relief's shadow did not quite reach.
    const heightM = this.siteElevationM + this.observerElevationM
    let lighting = body
    let reaching = useSun || useMoon ? Daylight.directFraction(body.altitudeDeg, heightM) : 0
    if (useSun && reaching <= 0 && astronomy.moon.altitudeDeg >= CELESTIAL_LIGHT_MIN_ALTITUDE_DEG) {
      lighting = astronomy.moon
      reaching = Daylight.directFraction(lighting.altitudeDeg, heightM)
    }
    const lightingLevel = Math.max(0, Math.sin(Math.max(lighting.altitudeDeg, 0) * DEG_TO_RAD))
    // What the clouds take out of the beam they send down again, scattered: the two-stream answer
    // for a deck of that optical depth, whose total transmission is 1 / (1 + ¾(1 − g)τ) with the
    // droplets' forward asymmetry g = 0.85, less the beam that went straight through.
    const direct = useSun || useMoon ? this.cloudTransmission(body) : 1
    const depth = -Math.log(Math.max(direct, 1e-6))
    const scattered = Math.max(0, 1 / (1 + 0.1125 * depth) - direct)
    const diffuse: [number, number, number] = [0, 0, 0]
    if (useSun || useMoon) {
      const illuminance = ForwardDiffraction.illuminanceOf(body.magnitude) * scale
      const through = this.air.transmittanceFromSpace(heightM, body.altitudeDeg)
      for (let c = 0; c < 3; c++) {
        diffuse[c] = illuminance * through[c] * scattered * level
        this.cloudBeam[c] = illuminance * through[c]
      }
      const { x, y, z } = horizontalToCartesian(body.altitudeDeg, body.azimuthDeg, 1)
      this.cloudBeamDirection.set(x, y, z)
      // What reaches the ground is the beam of whichever of the two still has its disc above the horizon, by the share that is. The clouds above
      // keep the Sun's own light, as above: theirs is far higher, and lit long after the ground's dusk.
      if (reaching > 0) {
        const lightIlluminance = ForwardDiffraction.illuminanceOf(lighting.magnitude) * scale
        const lightThrough = lighting === body ? through : this.air.transmittanceFromSpace(heightM, lighting.altitudeDeg)
        const lightDirect = lighting === body ? direct : this.cloudTransmission(lighting)
        for (let c = 0; c < 3; c++) beam[c] = lightIlluminance * lightThrough[c] * lightDirect * reaching
      }
    } else this.cloudBeam.fill(0)
    const around = this.surroundings
    if (around) {
      // What is drawn round the observer, measured (see measureSurroundings): the clouds as they are,
      // the ground as it is lit.
      this.skyLight.color.setRGB(around.up[0] * scale, around.up[1] * scale, around.up[2] * scale)
      this.skyLight.groundColor.setRGB(around.down[0] * scale, around.down[1] * scale, around.down[2] * scale)
    } else {
      // Until the eye's surroundings have been photographed: the clear sky's own light, coming down
      // through the clouds as their holes and thin parts let it, and what they scatter.
      const skyThrough = this.skyCloudTransmission()
      const clear = sky.skyIrradiance
      const irradiance = [0, 1, 2].map(c => clear[c] * skyThrough + diffuse[c]) as [number, number, number]
      this.skyLight.color.setRGB(irradiance[0], irradiance[1], irradiance[2])
      // A level ground of the sky's own albedo, lit by the sky and the beam, lights what faces down.
      const albedo = AtmosphereTables.GROUND_ALBEDO
      this.skyLight.groundColor.setRGB(
        albedo * (irradiance[0] + beam[0] * lightingLevel), albedo * (irradiance[1] + beam[1] * lightingLevel), albedo * (irradiance[2] + beam[2] * lightingLevel))
    }
    this.skyLight.intensity = 1
    this.sceneSunBeam = lighting === astronomy.sun ? [beam[0], beam[1], beam[2]] : [0, 0, 0]
    if ((!useSun && !useMoon) || reaching <= 0) {
      this.celestialLight.intensity = 0
      return
    }
    const { x, y, z } = horizontalToCartesian(lighting.altitudeDeg, lighting.azimuthDeg, 1)
    this.lightDirection.set(x, y, z)
    // The push along the normal is what keeps relief from shadowing itself, and it moves where a surface is
    // tested UP, by SHADOW_NORMAL_BIAS_M: which under a low sun is a long way TOWARDS the light along the
    // ground (4 cm up is 1.3 m along it at 1.8 degrees), so a shadow began that far from the foot of what
    // threw it, and a trunk's did not seem to touch the ground at all. A low sun lights level ground so
    // slightly (its elevation's sine) that nothing shows of the acne the push was against.
    this.celestialLight.shadow.normalBias = SHADOW_NORMAL_BIAS_M * clamp(y / SHADOW_FULL_BIAS_SINE, 0.1, 1)
    this.placeShadowFrustum()
    const peak = Math.max(beam[0], beam[1], beam[2], 1e-30)
    this.celestialLight.color.setRGB(beam[0] / peak, beam[1] / peak, beam[2] / peak)
    this.celestialLight.intensity = peak
    this.celestialLight.castShadow = this.decorGroups.size > 0 || this.bodySystem.any
  }

  /** The share of the light that falls on a body that a surface turned any way takes: the mean of the cosine over the lit half. */
  private static readonly MEAN_COSINE = 0.5
  /** Above this height an aircraft is over every deck of cloud there is: the Sun reaches it whatever the observer's sky holds. */
  private static readonly ABOVE_CLOUD_M = 8000

  /**
   * Lights an aircraft with the Sun it sees, over what the scene's light already gives it.
   *
   * The scene lights everything with the Sun as the observer's ground has it: out when it is under their horizon,
   * reddened by all the air it crosses, dimmed by the clouds over their head. An aircraft is lit by another Sun:
   * still up after the ground has lost it (see AircraftLighting.litFraction), seen through the air above its own
   * height alone (see AerialPerspective.transmittanceFromSpace) — which is why its body is orange against a dusk
   * sky that is already dark — and, above the clouds, through none. What the scene does not already give it is
   * added as an emissive term of the body, per channel, as the Lambert light that body would take on average:
   * albedo / pi times the beam, over a surface turned any way. Never subtracted: where the scene lights it more than
   * this would, the scene's light stays, so that at noon on a clear day nothing changes at all.
   *
   * Uniform over the body, which has no side in the dark: an aircraft that is a few pixels across has none worth
   * drawing, and one close enough to show its shaded side is a case this does not yet serve.
   */
  private lightFromAbove(group: Group, sunlight: DecorSunlight): void {
    const sun = this.lastAstronomy?.sun
    const extra: [number, number, number] = [0, 0, 0]
    if (sun) {
      const lit = AircraftLighting.litFraction(sunlight.sunElevationDeg, sunlight.heightM)
      if (lit > 0) {
        const through = this.air.transmittanceFromSpace(sunlight.heightM, sunlight.sunElevationDeg)
        const illuminance = ForwardDiffraction.illuminanceOf(sun.magnitude) * this.relativeScale
        const clouds = sunlight.heightM >= SceneRenderer.ABOVE_CLOUD_M ? 1 : this.cloudTransmission(sun)
        for (let c = 0; c < 3; c++) extra[c] = Math.max(0, illuminance * through[c] * lit * clouds - this.sceneSunBeam[c])
      }
    }
    group.traverse(object => {
      const material = (object as Mesh).material
      // The built-in shapes are Lambert, a model's own is physically based: both take an emissive colour, which is how the Sun the aircraft sees
      // is added to the scene's. A model's colour is mostly its texture, so the texture is what the emissive colour is multiplied by.
      if (!(material instanceof MeshLambertMaterial || material instanceof MeshStandardMaterial) || (object.userData as { emissive?: boolean }).emissive) return
      if (material.map && !material.emissiveMap) {
        material.emissiveMap = material.map
        material.needsUpdate = true
      }
      const k = SceneRenderer.MEAN_COSINE / Math.PI
      material.emissive.setRGB(material.color.r * extra[0] * k, material.color.g * extra[1] * k, material.color.b * extra[2] * k)
    })
  }

  /** Where the Sun or the Moon lighting the scene stands, a unit vector. */
  private readonly lightDirection = new Vector3(0, 1, 0)

  /**
   * Stands the shadow camera round the observer, its grid of texels fixed to the WORLD.
   *
   * The world moves under the eye as a observer walks (see updateDecorAnchoring), and a shadow
   * camera left still round the origin saw it slide by a fraction of a texel at every step: every
   * shadow edge was rasterised afresh each frame, and a field of lavender twinkled as Masse walked
   * towards the craft. So the frustum is moved with the world by the fraction of a texel it has
   * slid, across the light's own two axes, and each texel keeps covering the same ground.
   */
  private placeShadowFrustum(): void {
    const direction = this.lightDirection
    const camera = this.celestialLight.shadow.camera
    const texel = (camera.right - camera.left) / this.celestialLight.shadow.mapSize.x
    // The light camera's own axes, as three's lookAt builds them from the up vector.
    const right = this.shadowAxisX.crossVectors(this.shadowUp, direction)
    if (right.lengthSq() < 1e-8) right.set(1, 0, 0)
    right.normalize()
    const up = this.shadowAxisY.crossVectors(direction, right).normalize()
    const world = this.shadowWorld.set(this.bodyOrigin.x, this.cabinShadow ? this.camera.position.y : 0, this.bodyOrigin.z)
    const along = (axis: Vector3) => {
      const units = world.dot(axis) / texel
      return (units - Math.round(units)) * texel
    }
    const centre = this.celestialLightTarget.position.set(0, this.cabinShadow ? this.camera.position.y : 0, 0)
      .addScaledVector(right, along(right)).addScaledVector(up, along(up))
    this.celestialLightTarget.updateMatrixWorld()
    this.celestialLight.position.copy(centre).addScaledVector(direction, this.shadowLightDistanceM)
  }

  /**
   * The sun's shadow box, tightened round the eye while the observer is inside a decor object (a flight deck), and given back to the bodies'
   * sizing when they come out.
   *
   * The box is sized for the decor's couple of hundred metres and sits at the ground (y = 0), which is wrong twice for a cabin: a flight deck
   * at 11 700 m is outside it altogether (it had no shadow whatever: the back of the captain was lit through his seat), and with a texel of
   * a fifth of a metre the shadow of a seat back, a few centimetres thick, could not have been drawn in any case. In a cabin the box is a few
   * metres on a side, centred on the eye, in a 2048 map (a few millimetres a texel), with a bias to match.
   */
  private fitShadowToCabin(inside: boolean): void {
    if (inside === this.cabinShadow) return
    this.cabinShadow = inside
    const shadow = this.celestialLight.shadow
    if (!inside) {
      this.shadowHalfExtentM = -1          // not the size it was: the next fitShadowToBodies (every tick) sets the box, the map and the bias again
      return
    }
    // Drawn every frame like any other. A cabin is rigid with the eye, so its shadows could be drawn less often, and were (once a second, or when the Sun
    // moved): it saved seven frames a second of fifty, and each redraw was seen as a change of the light, on the back of the man in the seat
    const camera = shadow.camera
    const half = SHADOW_CABIN_HALF_EXTENT_M
    camera.left = -half
    camera.right = half
    camera.top = half
    camera.bottom = -half
    this.shadowHalfExtentM = half
    this.shadowLightDistanceM = SHADOW_CABIN_DEPTH_HALF_RANGE_M + 5
    camera.near = this.shadowLightDistanceM - SHADOW_CABIN_DEPTH_HALF_RANGE_M
    camera.far = this.shadowLightDistanceM + SHADOW_CABIN_DEPTH_HALF_RANGE_M
    camera.updateProjectionMatrix()
    shadow.bias = -SHADOW_CABIN_BIAS_M / (2 * SHADOW_CABIN_DEPTH_HALF_RANGE_M)
    if (shadow.mapSize.x !== 2048) {
      shadow.mapSize.set(2048, 2048)
      shadow.map?.dispose()
      shadow.map = null
    }
  }

  /** What share of the sky's light (the environment map the glossy materials take, see Reflections) reaches the inside of a cabin: the windows' share. */
  private static readonly CABIN_SKY_SHARE = 0.3

  /**
   * Dims the sky's light on the materials of the decor the eye is inside of. The environment map of a material is the whole sky seen from the eye,
   * with nothing in front of it: a flight deck lit so was lit from behind, through its own seat backs, as if it had no roof and no walls.
   */
  private dimCabinSky(cabin: readonly Object3D[]): void {
    for (const group of cabin) {
      group.traverse(child => {
        const material = (child as { material?: Material | Material[] }).material
        for (const each of Array.isArray(material) ? material : material ? [material] : []) {
          const lit = each as MeshStandardMaterial
          if (lit.isMeshStandardMaterial && lit.envMapIntensity !== SceneRenderer.CABIN_SKY_SHARE) lit.envMapIntensity = SceneRenderer.CABIN_SKY_SHARE
        }
      })
    }
  }

  private cabinShadow = false

  /**
   * Widens the sun's shadow box to take in the bodies standing further out than the decor does,
   * and narrows it back when they go. Sized for the decor's couple of hundred metres, it left an
   * airliner 250 m off without a shadow at all. The depth range and the light's distance follow
   * the box (a body's shadow falls up to a box's diagonal away under a low sun), the map doubles
   * past twice the decor's box so a texel stays under a third of a metre up to 320 m, and the
   * bias stays the same few centimetres (see SHADOW_BIAS_M).
   */
  private fitShadowToBodies(): void {
    if (this.cabinShadow) return          // the box is the cabin's while the eye is in one (see fitShadowToCabin)
    const reach = this.bodySystem.reachFrom(this.camera.position)
    const half = Math.min(SHADOW_MAX_HALF_EXTENT_M, Math.max(SHADOW_HALF_EXTENT_M, Math.ceil((reach * 1.25) / 20) * 20))
    if (half === this.shadowHalfExtentM) return
    this.shadowHalfExtentM = half
    const shadow = this.celestialLight.shadow
    const camera = shadow.camera
    camera.left = -half
    camera.right = half
    camera.top = half
    camera.bottom = -half
    const depth = Math.max(SHADOW_DEPTH_HALF_RANGE_M, half * (SHADOW_DEPTH_HALF_RANGE_M / SHADOW_HALF_EXTENT_M))
    this.shadowLightDistanceM = Math.max(BODY_PLACEMENT_RADIUS, depth + 10)
    camera.near = this.shadowLightDistanceM - depth
    camera.far = this.shadowLightDistanceM + depth
    camera.updateProjectionMatrix()
    shadow.bias = -SHADOW_BIAS_M / (2 * depth)
    const size = half > 2 * SHADOW_HALF_EXTENT_M ? 2048 : 1024
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size)
      shadow.map?.dispose()
      shadow.map = null
    }
    this.placeShadowFrustum()
  }

  private shadowHalfExtentM = SHADOW_HALF_EXTENT_M
  private shadowLightDistanceM = BODY_PLACEMENT_RADIUS
  private readonly shadowUp = new Vector3(0, 1, 0)
  private readonly shadowAxisX = new Vector3()
  private readonly shadowAxisY = new Vector3()
  private readonly shadowWorld = new Vector3()

  /** How much of the clear sky's light on a level surface the clouds let through: their
   * transmission over the upper hemisphere, weighted as the light on a level surface is. */
  private skyCloudTransmission(): number {
    let through = this.cloudTransmission({ altitudeDeg: 90, azimuthDeg: 0 })
    let weight = 1
    for (const altitudeDeg of [20, 45, 70]) {
      const radians = altitudeDeg * DEG_TO_RAD
      const w = Math.sin(radians) * Math.cos(radians) * 2
      for (let azimuthDeg = 0; azimuthDeg < 360; azimuthDeg += 60) {
        through += w * this.cloudTransmission({ altitudeDeg, azimuthDeg })
        weight += w
      }
    }
    return through / weight
  }

  /** The beam lighting the clouds, relative: the Sun's or the Moon's through the air alone — a
   * deck shades itself (see VolumetricClouds). Its direction beside it. */
  private readonly cloudBeam: [number, number, number] = [0, 0, 0]
  private readonly cloudBeamDirection = new Vector3(0, 1, 0)

  /** What a lux or a candela is in the scene's own light — see ScatteredSky.relativeScale. Without
   * the scattered sky (a device with no float targets), an eye adapted to a day sky. */
  private get relativeScale(): number {
    return this.scatteredSky?.relativeScale ?? 1 / EyeAdaptation.semiSaturation(EyeAdaptation.DAYLIGHT_ANCHOR_CD_M2)
  }


  /**
   * The meteor shower falling in this sky, and where its radiant stands.
   *
   * Pushed rather than computed here: which shower is running follows from the sighting's own date
   * and place (see MeteorShowers), which this renderer knows nothing about — the same division as
   * the Sun and the planets, whose positions arrive through setAstronomy.
   */
  setMeteorShower(meteors: Meteor[], radiantAltitudeDeg: number, radiantAzimuthDeg: number): void {
    if (!this.meteorSystem) {
      this.meteorSystem = new MeteorSystem()
      // In the celestial group, so it follows the observer's own eye height like the stars do.
      this.celestialGroup.add(this.meteorSystem.object)
    }
    if (meteors.length) this.emitterLights.prepareFar()
    this.meteorSystem.setShower(meteors, radiantAltitudeDeg, radiantAzimuthDeg)
  }

  /** The fall this sky is currently showing — the single copy of it, so nothing can hold a stale
   * one (an earlier version kept a second list in SceneElement, and the two drifted apart the
   * moment a recording without a shower emptied one and not the other). */
  get meteorSchedule(): readonly Meteor[] {
    return this.meteorSystem?.schedule ?? []
  }

  /** Where one of this shower's meteors sits in the sky — see MeteorSystem.midpointOf. */
  meteorMidpoint(meteor: Meteor): { altitudeDeg: number; azimuthDeg: number } | undefined {
    return this.meteorSystem?.midpointOf(meteor)
  }

  /** Places the shower at the recording's own instant. Driven by the recording's clock and never by
   * a wall clock, so a paused scene freezes — the rule the whole scene follows. */
  updateMeteors(t: number): void {
    if (!this.meteorSystem) return
    this.meteorSystem.update(t)
    // A bright one lights the ground, as the Moon does, for the second it lasts.
    this.emitterLights.set("meteors", [], this.meteorSystem.heads.map(head => this.farEmitterOf(head, head.magnitude)).filter(emitter => emitter !== undefined))
    this.refreshSkyFlare()
  }

  /** What something far up gives the observer's ground (see EmitterLights): its direction, and its light through the air and the cloud,
   * lux. Nothing from under the horizon. */
  private farEmitterOf(position: HorizontalPosition, magnitude: number): FarEmitter | undefined {
    if (!(position.altitudeDeg > 0) || !Number.isFinite(magnitude)) return undefined
    const scale = Math.max(this.relativeScale, 1e-30)
    const arriving = this.arrivingIlluminance(position, magnitude, this.cloudTransmission(position))
    const { x, y, z } = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, 1)
    return {
      direction: new Vector3(x, y, z),
      lux: [arriving[0] / scale, arriving[1] / scale, arriving[2] / scale],
      sky: { altitudeDeg: position.altitudeDeg, azimuthDeg: position.azimuthDeg, magnitude }
    }
  }

  /** The far emitter the sky is lit with now, if any (see EmitterLights.brightestInSky). */
  private skyFlare?: FarEmitter["sky"]

  /** Lights the sky with the brightest far emitter, when it has changed: a bolide turning the morning to day (see ScatteredSky). */
  private refreshSkyFlare(): void {
    const flare = this.emitterLights.brightestInSky
    if (flare === this.skyFlare || (!flare && !this.skyFlare)) return
    this.skyFlare = flare
    if (this.lastAstronomy) this.scatteredSky?.update(this.scatteredSkyState(this.lastAstronomy))
  }

  /**
   * Declares what the observation was made through. Changing it changes the geometry of every frame
   * from here on — see Instrument.ts on why that is a property of the sighting and not a display
   * preference — and now the LOOK of every bright light too.
   *
   * The star on the Sun is not a style. It is diffraction at the straight edges of an aperture, so
   * it belongs to the thing that has an aperture: six spikes through a six-bladed lens, ten through
   * a five-bladed one, and NONE at all through an eye, which is round and has no edges to diffract
   * at. Drawing the same star whatever the sighting was made with is the same mistake as rendering
   * every observer through a camera lens, which this class already stopped making.
   */
  setInstrument(instrument: Instrument, fNumber?: number): void {
    this.projectionKind = instrument.projection
    this.grain = instrument.detailUm !== undefined && instrument.frame
      ? { detailUm: instrument.detailUm, frameHeightMm: instrument.frame.heightMm }
      : undefined
    // The STAR a bright light grows through glass, derived from the device rather than dialled:
    // from the aperture's blades (an even count gives that many spikes, an odd one twice as many, a
    // round opening none at all), and none from a lens wide open, whose ghosts are round by the same
    // rule (see Instruments.bladesShowing). The GHOSTS a lens throws are its own (see setLensGhosts).
    const points = Instruments.starPointsOf(instrument, fNumber)
    if (points === this.starPoints) return
    this.starPoints = points
    if (this.lensFlare) this.lensFlare.uniforms.uStarPoints.value = points
    this.render()
  }

  /**
   * How many magnitudes past a naked eye this observation could reach — the OTHER half of what an
   * instrument decides, and the half this class was drawing as though it did not exist.
   *
   * Not folded into setInstrument above, because it is not a property of the device alone: the same
   * SLR is 5.4 magnitudes apart from itself between a daylight snapshot and a twenty-second pose at
   * f/2, and the aperture, the shutter and the focal length that settle it are the recording's (see
   * LimitingMagnitude.gainFor). Stored rather than acted on: the sky is restated on the very next
   * setAstronomy tick, which is where every threshold in it is decided.
   */
  /**
   * The faintest thing this sky let be seen, through this instrument: the twilight, less what the
   * Moon and the towns took off it (see NightSkyBrightness.starLossMagnitudes), plus the instrument's
   * gain. The one threshold every star, planet, comet and satellite is drawn against.
   */
  private magnitudeLimitOf(astronomy: SceneAstronomy): number {
    const skyLoss = NightSkyBrightness.starLossMagnitudes(astronomy.sun.altitudeDeg, {
      phaseAngleDeg: NightSkyBrightness.phaseAngleOf(astronomy.moon.phase.illuminatedFraction),
      altitudeDeg: astronomy.moon.altitudeDeg
    }, this.lightPollution)
    return visibleMagnitudeLimit(astronomy.sun.altitudeDeg, this.instrumentMagnitudeGain, skyLoss)
  }

  /**
   * The zenith of a moonless night at this place, in magnitudes per square arcsecond, as the
   * recording states it (see Sighting.lightPollution) — undefined for a natural sky. Stored like the
   * instrument's gain and acted on at the next setAstronomy, except that the dome is told at once,
   * so that a change in the editor shows without waiting for the Sun to move.
   */
  setLightPollution(lightPollution: number | undefined): void {
    if (lightPollution === this.lightPollution) return
    this.lightPollution = lightPollution
    this.townsAround = LightPollutionAround.of(this.lightPollutionAround, lightPollution)
    if (this.lastAstronomy) this.scatteredSky?.update(this.scatteredSkyState(this.lastAstronomy))
    // The towns light the base of the clouds too (see townsUnderClouds).
    if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
  }

  /**
   * Which way the towns lie round the place (see Sighting.lightPollutionAround): the low sky and the base of the clouds brighter towards
   * them, darker away, the zenith on the stated figure. Undefined: the towns' glow the same all round, as before any map.
   */
  setLightPollutionAround(around: LightPollutionAroundJson | undefined): void {
    if (around === this.lightPollutionAround) return
    this.lightPollutionAround = around
    this.townsAround = LightPollutionAround.of(around, this.lightPollution)
    if (this.lastAstronomy) this.scatteredSky?.update(this.scatteredSkyState(this.lastAstronomy))
    if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
  }

  setInstrumentGain(gain: number, recordsOnMedium = false, filterDensity = 0): void {
    const instrumentGain = Number.isFinite(gain) ? gain : 0
    // A filter takes magnitudes off everything that is looked at: 2.5 for each unit of density, so
    // that no star is drawn through a solar filter, and the Sun alone is left.
    this.instrumentMagnitudeGain = instrumentGain - 2.5 * filterDensity
    this.filterTransmittance = 10 ** -filterDensity
    this.scatteredSky?.setInstrument(recordsOnMedium, instrumentGain, filterDensity)
  }

  /** The share of the light a filter in front of the instrument lets through (see Filters). */
  private filterTransmittance = 1

  /**
   * Asks for the scene to be drawn — once, at the next animation frame, however many times it is
   * asked before then.
   *
   * Every setter asks, and one tick of playback touches a dozen of them. Drawn on the spot, as this
   * used to, one picture was rendered three to five times over per frame; with the volumetric
   * clouds a picture is most of what the graphics card can do in a sixtieth of a second, so the
   * front page's own scene ran at fifteen frames a second on a laptop. A request now only marks
   * the frame dirty. It is drawn by frame(), which the animation loop or the player calls once per
   * animation frame, or by a one-shot frame request when neither is running (a paused scene being
   * resized, hovered or sought).
   *
   * A pose is drawn in two moves: the VIEWFINDER now (one instant, a twentieth of a millisecond)
   * and the photograph as the scene settles (see startExposure). Drawing the whole pose here
   * instead is what made the editor crawl — the dozen setters one tick touches would each have
   * rebuilt a sky forty times over, at 7.8 ms a rebuild, for a picture only the last of them was
   * going to leave on screen.
   */
  render(): void {
    if (this.restatingExposure) return
    // A change of the view alone leaves the world the eye's probe photographed as it was (see turningView).
    if (this.viewTurning === 0) this.sceneVersion++
    this.frameDirty = true
    // A change, which the ambient motions (see animate) are not: see AdaptiveResolution.noteChange.
    this.resolution.noteChange(performance.now())
    // Out of sight, a change is only remembered: resume() draws it.
    if (this.suspended) return
    // What moves on its own may have changed with this (the camera turned to the Sun, or away).
    this.syncAnimationLoop()
    this.flushChange()
  }

  /** Draws, at the next animation frame, the change asked for while no loop draws the frames: see followStillChanges. */
  private flushChange(): void {
    if (this.animationFrameId !== null || this.framesDriven || this.flushFrameId !== null) return
    this.flushFrameId = requestAnimationFrame(timeMs => {
      this.flushFrameId = null
      this.followStillChanges(timeMs)
      this.drawIfDirty()
    })
  }

  /** When the last frame drawn for a change outside the animation loop was: see followStillChanges. */
  private lastStillChangeMs: number | undefined
  private stillSettleTimer: ReturnType<typeof setTimeout> | undefined

  /**
   * Lets the pixel ratio follow what frames cost while the picture is changed with no animation loop running: a reader dragging the sky of
   * a paused recording round (see PlayerInspection), whose every frame is a change and none is an animation. Only the loop's frames did
   * (see frame), so on a Retina display such a drag drew every one of Duboc's frames at every pixel, clouds walked through twice over,
   * where the same drag while playing came down to three quarters of them. Once the changes stop, the picture holds still and is drawn
   * again at every pixel (see AdaptiveResolution.SETTLE_MS): with no loop, nothing else would draw it.
   */
  private followStillChanges(timeMs: number): void {
    if (this.animationsRunning || this.pixelRatioHeld) return
    const intervalMs = this.lastStillChangeMs === undefined ? 0 : timeMs - this.lastStillChangeMs
    this.lastStillChangeMs = timeMs
    const ratio = this.resolution.ratioFor(timeMs, intervalMs)
    if (ratio !== this.renderer.getPixelRatio()) this.applyPixelRatio(ratio)
    clearTimeout(this.stillSettleTimer)
    this.stillSettleTimer = undefined
    if (ratio >= this.resolution.maximum) return
    this.stillSettleTimer = setTimeout(() => {
      this.stillSettleTimer = undefined
      // Not a change (see render): the same picture, at every pixel.
      this.frameDirty = true
      this.flushChange()
    }, AdaptiveResolution.SETTLE_MS + SceneRenderer.SETTLE_MARGIN_MS)
  }

  /** How long after AdaptiveResolution.SETTLE_MS the still picture is drawn again, so that the changes are seen to have stopped. */
  private static readonly SETTLE_MARGIN_MS = 50

  private cancelStillSettle(): void {
    clearTimeout(this.stillSettleTimer)
    this.stillSettleTimer = undefined
  }

  /** How many turningView calls are under way: see render. */
  private viewTurning = 0

  /**
   * Runs `change`, which only turns the view or narrows its field (a reader looking round, or magnifying, from the witness's place): what it
   * asks to draw is drawn, but the world round the eye is the one its probe already photographed, all round and from the same place. Each
   * draw a turn asks for made it out of date, and its next photograph and measure (six renders of the scene and a wait for the card, 50 ms
   * over an airliner's clouds) came four times a second: a drag round Duboc's sky jerked at forty frames a second.
   */
  turningView(change: () => void): void {
    this.viewTurning++
    try {
      change()
    } finally {
      this.viewTurning--
    }
  }

  /** Draws the frame that render() asked for, if any — the single place the scene is drawn from
   * outside an exposure. */
  private drawIfDirty(): void {
    if (!this.frameDirty || this.contextReleased || this.suspended) return
    if (this.skyColoursStale && this.lastAstronomy) this.applySkyColours(this.lastAstronomy)
    if (this.compileBeforeNextDraw) {
      // See compileNextFrameOffThread: the frame stays dirty and is drawn once the programs exist.
      this.compileBeforeNextDraw = false
      const compiling = this.compileOffThread().then(() => {
        if (this.compiling !== compiling) return
        this.compiling = undefined
        this.render()
      })
      this.compiling = compiling
      return
    }
    if (this.compiling) return
    if (this.skyHoldUntilMs) {
      if (!this.sceneSettled() && performance.now() < this.skyHoldUntilMs) {
        // The eye adapts behind the loader: its probe is photographed and measured with no frame
        // drawn, and measureSurroundings asks for the next pass until nothing moves.
        // Not while something is still on its way: a photograph taken now is older than the arrival
        // (see lastArrivalVersion), so the eye would have to take another, and each is six renders
        // of the whole scene. The arrival asks for the next pass itself (see awaitArrival).
        if (this.firstFrameReady() && this.arrivalsPending === 0) this.refreshReflections(true)
        return
      }
      this.skyHoldUntilMs = null
      this.skyGlow?.setWithheld(false)
      this.iceHalos?.setUrgent(false)
      this.onFirstFrameHold?.(false)
      if (this.skyColoursStale && this.lastAstronomy) this.applySkyColours(this.lastAstronomy)
    }
    this.frameDirty = false
    // The instant itself: its pictures where their registration puts them (a pose holds them on the screen while it is added up).
    this.references?.release()
    this.refreshReflections()
    this.resolution.beginDrawing()
    try {
      const ghosts = this.usableGhostPass()
      if (ghosts) {
        // Drawn as light, then finished with the lens's ghosts over it (see GhostPass).
        this.exposureSubjectBounds = []
        this.renderOnce(ghosts.frame)
        // Shown until the pose started just below has a film to show (see presentExposure): then not what is shown, and not read back by a
        // pick (the ghost a still pointer named was not found in it).
        ghosts.setFilmPrint(this.medium?.print, this.decorTime, this.camera.aspect, this.medium?.monochrome)
        ghosts.develop(this.renderer, ghosts.frame, this.ghostOptics, 1, this.sunBeyondPicture(), !this.poseFollows)
        this.onMapSubjectBounds?.(this.exposureSubjectBounds)
      } else {
        this.renderOnce()
      }
      this.drawn++
    } finally {
      this.resolution.endDrawing()
    }
    if (this.poseFollows) this.startExposure()
  }

  /**
   * Whether the frame just drawn is followed by its pose, developed over the next frames (see startExposure): when the scene draws a pose,
   * and is not being played. Played, the pose would start again at every frame and never get past its first instant or two, a picture
   * of scattered beads gained up to its exposure, flashing between the instant drawn whole and that, frame after frame: the instant is
   * shown instead, exposed as the pose, and the pose is developed once the playing stops.
   */
  private get poseFollows(): boolean {
    return this.developingExposure && !this.framesDriven
  }

  private drawn = 0

  /** How many frames have been drawn — what a caller that needs "a frame since I asked" compares. */
  get framesDrawn(): number {
    return this.drawn
  }

  /** Sampled only while a reader records playback diagnostics. */
  get playbackSample() {
    const canvas = this.renderer.domElement
    return { drawn: this.drawn, ratio: this.renderer.getPixelRatio(), width: canvas.width, height: canvas.height,
      terrainLoaded: !!this.terrainMesh, railwayPreparing: this.railwayPreparing, programs: this.renderer.info.programs?.length }
  }

  private compileBeforeNextDraw = false
  private changedGround?: Set<Object3D>

  /** Replacement terrain and its networks carry no lights. Only their materials can be new.
   * Keep a full compile requested by any other change, in either order. */
  private compileGroundChange(root: Object3D): void {
    if (!this.drawn) return this.compileNextFrameOffThread()
    if (this.compileBeforeNextDraw && !this.changedGround) return
    this.changedGround ??= new Set()
    this.changedGround.add(root)
    this.compileBeforeNextDraw = true
  }
  /** Only bound while compiling, never drawn into: what has the programs for drawing off the screen compiled (see compileOffThread). */
  private readonly compileTarget = new WebGLRenderTarget(1, 1)
  private compiling?: Promise<void>

  /** How long a frame waits for its shaders before drawing with whatever is ready. */
  private static readonly COMPILE_WAIT_MS = 1500

  /**
   * Compiles every program the scene needs and resolves once the browser reports them linked —
   * three.js's own compileAsync, minus what made it unsafe here: it polls each material's program
   * and throws on one that has gone (a body's material disposed as the sky was restated, a context
   * given back while a card left the page), and a throw inside its timer leaves the promise pending
   * for ever — and this renderer waiting for it, drawing nothing again. Here a material without a
   * program counts as done, and a wait longer than COMPILE_WAIT_MS draws with what is there.
   */
  private compileOffThread(detached?: Set<Object3D>): Promise<void> {
    const changed = detached ?? this.changedGround
    if (!detached) this.changedGround = undefined
    // A traversal list only. Group.add would detach the objects from the live scene.
    // The target scene supplies the lights, fog and environment for the new materials.
    const subject = changed ? new Group() : this.scene
    if (changed) subject.children = detached ? [...detached] : [...changed].filter(object => object.parent)
    const materials = new Set<Material>()
    const compile = () => {
      for (const material of this.renderer.compile(subject, this.camera, this.scene)) materials.add(material)
    }
    // The ground is drawn into a linear target before the finish pass. A full compile
    // also includes the canvas for materials used directly on the finished picture.
    const drawing = this.renderer.getRenderTarget()
    if (!changed) compile()
    try {
      this.renderer.setRenderTarget(this.compileTarget)
      compile()
    } finally {
      this.renderer.setRenderTarget(drawing)
    }
    if (!this.renderer.extensions.get("KHR_parallel_shader_compile")) return Promise.resolve()
    const properties = this.renderer.properties as {
      get(material: Material): { programs?: Map<string, { isReady(): boolean }> } | undefined
    }
    const until = performance.now() + SceneRenderer.COMPILE_WAIT_MS
    return new Promise(resolve => {
      const check = () => {
        if (this.contextReleased) return resolve()
        for (const material of materials) {
          // Every variant of it, the canvas's and the target's, not only the one compiled last.
          const programs = properties.get(material)?.programs
          if (!programs || [...programs.values()].every(program => program.isReady())) materials.delete(material)
        }
        if (materials.size === 0 || performance.now() > until) resolve()
        else setTimeout(check, 10)
      }
      check()
    })
  }

  /**
   * Has the next frame's shaders compiled off the main thread before it is drawn.
   *
   * A scene just loaded is a dozen programs to compile, the cloud volume's alone a tenth of a
   * second, and drawing compiles them on the spot: a card of the catalogue coming into view was a
   * quarter of a second of frozen page, and the front page's next slide most of one. Where the
   * browser can compile in parallel (KHR_parallel_shader_compile, every current one) the frame is
   * held until the programs are ready and the page keeps scrolling meanwhile; where it cannot,
   * this costs one frame of delay and nothing else. Only what is in the scene when the frame is
   * drawn: what arrives later (the relief patch, a deeper star catalogue) compiles as before, and
   * the caller asks again for those it knows about.
   */
  compileNextFrameOffThread(): void {
    this.changedGround = undefined
    this.compileBeforeNextDraw = true
  }

  private contextReleased = false

  /**
   * Gives the graphics context back to the browser while this scene is out of the document, and
   * takes it again when it returns — see SceneElement's connection callbacks.
   *
   * A browser hands out about sixteen contexts and silently kills the oldest past that, and a
   * removed element's context lived on until the garbage collector found it: a catalogue page that
   * takes cards down as the reader scrolls (it does, see DemosPage) was still counting on that
   * collector, and a scene the reader was looking at could go black for one they had scrolled past.
   * Everything the context held (programs, buffers, textures, the film of a pose) is rebuilt on the
   * first frame after restoring, which three.js does on its own for a context lost and found.
   */
  releaseContext(): void {
    if (this.contextReleased) return
    this.discardAhead()
    this.playbackQueue?.clear()
    this.contextReleased = true
    this.stopTwinkle()
    this.cancelFlush()
    this.cancelStillSettle()
    this.cancelExposure()
    this.compiling = undefined
    this.cancelScatteredSkyPump()
    // Tables half built are given up with the context that held them, and the page's other scenes are no longer told to wait for them
    // (see AtmosphereTables.shared): a case's first player, replaced as the case opens, kept the mark, and the player that took its
    // place never drew its sky views, nor adapted its eye to them.
    this.scatteredSky?.invalidate()
    this.renderer.forceContextLoss()
  }

  restoreContext(): void {
    if (!this.contextReleased) return
    this.contextReleased = false
    this.renderer.forceContextRestore()
    this.scatteredSky?.invalidate()
    this.pumpScatteredSky()
    this.compileNextFrameOffThread()
    this.syncAnimationLoop()
    this.render()
  }

  /** Whether the scene is out of sight, and so draws and computes nothing — see suspend. */
  private suspended = false

  /**
   * Stops everything this scene does on its own while it is out of the reader's sight: the animation
   * loop, the frame a change asked for, the pose being developed, the sky's tables being built, the
   * wait for the next reflection. The graphics context is kept, unlike in releaseContext: a scene
   * scrolled past comes back, and rebuilding its programs and textures at that moment would be
   * worse than holding them. Changes made meanwhile are remembered (the frame stays dirty) and
   * drawn once, by {@link resume}.
   */
  suspend(): void {
    if (this.suspended) return
    this.suspended = true
    this.stopTwinkle()
    this.cancelFlush()
    this.cancelStillSettle()
    this.cancelExposure()
    this.cancelScatteredSkyPump()
    clearTimeout(this.reflectionTimer)
    this.reflectionTimer = undefined
  }

  resume(): void {
    if (!this.suspended) return
    this.suspended = false
    this.pumpScatteredSky()
    this.syncAnimationLoop()
    this.render()
  }

  private cancelFlush(): void {
    if (this.flushFrameId === null) return
    cancelAnimationFrame(this.flushFrameId)
    this.flushFrameId = null
  }

  /**
   * One animation frame: the animations advanced to `timeMs` (the frame's own clock, as
   * requestAnimationFrame hands it out), and the scene drawn if anything asked for it.
   *
   * Called by this renderer's own loop while the animations run on their own, and by the player at
   * every tick of playback (see setAnimationsRunning), so that the sky the player has just restated
   * and the twinkle of the same instant land in ONE drawn frame rather than two.
   */
  frame(timeMs: number, playback = false): void {
    let queue: PlaybackQueue | undefined
    if (playback && this.framesDriven && !this.skyHoldUntilMs && !this.contextReleased && !this.suspended) {
      queue = this.playbackQueue ??= new PlaybackQueue(this.renderer.getContext() as WebGL2RenderingContext)
      // Keep the frame dirty. The next tick uses the latest pose and the full elapsed time.
      if (queue.full()) return
    }
    if (this.animationsRunning) {
      const intervalMs = this.lastFrameTimeMs === undefined ? 0 : timeMs - this.lastFrameTimeMs
      this.lastFrameTimeMs = timeMs
      if (this.hasAnimations()) this.animate(timeMs, intervalMs)
      // Frames coming in late is what the pixel count answers to, and only while the picture is
      // being changed: a still one is drawn at every pixel, whatever twinkles in it — see
      // AdaptiveResolution.ratioFor.
      if (!this.pixelRatioHeld) {
        const ratio = this.resolution.ratioFor(timeMs, intervalMs)
        if (ratio !== this.renderer.getPixelRatio()) this.applyPixelRatio(ratio)
      }
    }
    const drawn = this.drawn
    this.drawIfDirty()
    if (this.drawn !== drawn) queue?.submitted()
  }

  /** The most device pixels per CSS pixel the scene is drawn at when nothing holds it: the display's own, at most 2. See AdaptiveResolution. */
  get maxPixelRatio(): number {
    return this.resolution.maximum
  }

  /** Whether the pixel ratio stays where holdPixelRatio put it, whatever the frames cost. */
  private pixelRatioHeld = false

  /**
   * Draws the scene at `ratio` device pixels per CSS pixel, however late its frames are, or lets the ratio follow them again with
   * undefined. A film made frame by frame (see VideoExport) waits for each of its frames, at the size it was asked for: a picture whose
   * sharpness followed how busy the machine was while it was being made would not be the observation's, and the encoder wants every frame
   * the same size. The ratio may then be above the display's own: a film is not bound to the screen it is made on.
   */
  holdPixelRatio(ratio: number | undefined): void {
    this.pixelRatioHeld = ratio !== undefined
    const wanted = ratio ?? this.resolution.maximum
    if (this.renderer.getPixelRatio() !== wanted) this.applyPixelRatio(wanted)
  }

  /**
   * The frame as it is now, drawn at once, with its control passes (see ControlPasses): the picture as a PNG (read in the same task as it
   * is drawn, so the canvas needs no preserved buffer), how far each pixel is, and where the phenomenon is. Undefined when the scene is not
   * ready to draw (its loader still up, its shaders compiling): asked again later. What scripts/generative-assets exports a film from.
   */
  async controlFrame(): Promise<({ image: string } & ControlPassFrame) | undefined> {
    await this.loadControlPasses()
    this.render()
    const drawn = this.drawn
    this.drawIfDirty()
    if (this.drawn === drawn) return undefined
    const image = this.renderer.domElement.toDataURL("image/png")
    return { image, ...this.drawControlPasses() }
  }

  /** Loads what drawControlPasses needs: few readers ever ask for it. */
  async loadControlPasses(): Promise<void> {
    if (this.controlPasses) return
    const { ControlPasses } = await import("./ControlPasses.js")
    this.controlPasses ??= new ControlPasses()
  }

  /**
   * The control passes of the frame last drawn (see ControlPasses), the scene being as it was drawn: what the camera saw, where the phenomena
   * stood. Called once loadControlPasses has resolved; between two frames of a film, say, nothing having moved the scene meanwhile.
   */
  drawControlPasses(): ControlPassFrame {
    if (!this.controlPasses) throw new Error("The control passes are not loaded: see loadControlPasses")
    return this.controlPasses.draw({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      equidistant: this.usableEquidistantPass(),
      sky: [this.celestialGroup, ...this.pointLayerHost.clouds(), ...(this.lensFlare ? [this.lensFlare.mesh] : [])],
      isSolid: mesh => SceneRenderer.isSolidSurface(mesh),
      drawPhenomena: camera => this.renderPhenomenaPass(camera)
    })
  }

  private controlPasses?: ControlPasses

  /**
   * The decor the eye is inside of (a flight deck, say, whose box contains the eye), except what the observer is declared to inhabit (observerSide
   * of a building or a vehicle): see fitShadowToCabin.
   *
   * It is kept OUT of the photograph of the eye's surroundings, which lights every glossy thing in the scene (Reflections): a flight deck photographed
   * from its own seat is lit by its own photograph, which is lit by the one before, and the light of the whole thing pulsed with every new photograph;
   * and six views of it were the whole of a frame's cost before it was cut in cells. What lights it instead is the sky, dimmed to what reaches
   * the inside of a cabin (see dimCabinSky): the windows, not the whole of the sky.
   */
  private cabinDecor(): Object3D[] {
    return this.cabinGroups
  }

  /**
   * The aircraft and vehicles whose box holds the eye as they stand now, whatever the last tick found (see findCabin): what the eye's
   * photograph of its surroundings must leave out even before the first tick has placed the scene. Photographed with the eye inside it, a
   * cabin is lit by the photograph and lights the next: behind the loader, where the photographs follow one another with no delay, the
   * light round Arnold ran away to a hundred times the sky's, and his windscreen mirrored it in white veils over the country.
   */
  private enclosingDecor(): Object3D[] {
    const eye = this.camera.getWorldPosition(this.enclosingEye)
    return this.decorObjects
      .filter(object => object.kind === "aircraft" || object.kind === "vehicle")
      .map(object => this.decorGroups.get(object.id))
      .filter((group): group is Group => group !== undefined && this.enclosingBox.setFromObject(group).containsPoint(eye))
  }

  private readonly enclosingEye = new Vector3()
  private readonly enclosingBox = new Box3()

  private cabinGroups: Object3D[] = []

  /**
   * The aircraft or the vehicle the eye is inside of (a flight deck, a van's cab), found on where each one IS at the instant being drawn: its placement, resolved now, against the eye, and not
   * on the bounds the last frame left. Those are where the object was, which after a jump in the timeline, or an aperçu drawn at another moment, is far from
   * the eye: the cabin was left and entered again at every one, its shadow box and its map resized each time, the light pulsing.
   * A terrace or a wall whose box holds the eye is only where the observer stands. (What the observer is declared to inhabit, a room or a car, has its own
   * drawing: see observerSide.)
   */
  private findCabin(t: number, offset: { x: number, z: number }, shift: { x: number, z: number }): Object3D[] {
    const inside: Object3D[] = []
    for (const object of this.decorObjects) {
      if ((object.kind !== "aircraft" && object.kind !== "vehicle") || (object.observerSide !== undefined && canHoldObserver(object.kind))) continue
      const group = this.decorGroups.get(object.id)
      if (!group) continue
      const placement = resolveDecorPlacementAt(object, t)
      const x = placement.eastM + offset.x + shift.x
      const z = -placement.northM + offset.z + shift.z
      const size = DecorSystem.sizeOf(object)
      const reachM = Math.max(size.widthM, size.lengthM) / 2
      // Within the airframe's half length of the eye, across and along, and at its height (the eye is 1.6 m above the pose's elevation)
      if (Math.hypot(x, z) < reachM && Math.abs(placement.altitudeM - this.poseStatedElevationM - 1.6) < reachM) inside.push(group)
    }
    this.cabinGroups = inside
    return inside
  }

  /**
   * How near the eye, in metres, an object in the air stands as one that shares the eye's flight: the flight deck it is in and the man in the other seat (see
   * updateDecorAnchoring: they stand on the ground the eye stands on, not on one they read for themselves). Decided from where the object IS (its placement,
   * resolved at this very instant), never from the bounds the last frame left: after a jump in the timeline those are where the object was.
   */
  private static readonly CABIN_MATE_RANGE_M = 4
  /** Above this height an object is in the air, in metres. */
  private static readonly AIRBORNE_M = 100

  /**
   * Photographs the one reflection probe that is most out of date, if any is — see Reflections —
   * and, while others are still waiting their turn on a scene that has stopped changing, asks for
   * the frames that give it to them. A still scene whose probes have all seen it asks for nothing.
   */
  private refreshReflections(holding = false): void {
    this.reflections ??= new Reflections(this.renderer)
    // The veils are in the eye, not in the world: nothing mirrors them.
    // Nor the specks a body under a pixel is drawn as (see BodySystem.shineReflected): a pixel and a half of the picture, not a thing of
    // the world. Photographed, the pelicans' lit the light round Arnold three times over, and his windscreen mirrored it in a pale veil.
    // Nor the discs of the Sun and the Moon: each is a light of the scene, whose glint three draws on every glossy surface (the column of
    // light on water); in the probe as well, it was counted twice, and the blurred photograph of a hundred and twenty-eight pixels made of
    // it a bright square in the water under the column. Glass, which mirrors the photograph sharp, is given the discs themselves (see
    // GlassMaterial.setDisc).
    const discs: Object3D[] = (["sun", "moon"] as const).flatMap(key => this.bodyMeshes.get(key) ?? [])
    const screenOnly: Object3D[] = [...this.compassSprites, ...(this.lensFlare ? [this.lensFlare.mesh] : []), ...discs,
      ...[...this.glareSprites.values()].map(veil => veil.mesh),
      ...this.bodySystem.group.children.filter(child => child.name.startsWith("body-speck:"))]
    // The points the eye resolves stars and planets to carry more light than they send (see
    // PointSources): kept out of the photograph the eye's surroundings are measured on.
    // Nor what is falling: in a probe of a hundred and twenty-eight pixels a side, the drops within
    // a metre of the eye cover the whole sky, and a moonbow night measured as a lit wall of rain
    // adapted the eye to three candela, three hundred times the night it was.
    // Nor what states its light to the emitters' lights (see EmitterLights): the bodies of the account (a sky lantern, a craft), the
    // meteors and the re-entries. Their light reaches the scene from where they are, as lights; photographed too, they lit it twice, once
    // as lights and once spread round the observer by the probe — which is all the light a bolide gave the ground before those lights,
    // with no direction and no illuminance of its own. And for the reason the decor's lamps are not (see decorLamps): a lantern a few
    // metres off, flickering and rising, was caught by each photograph in another state, and the light round the observer jumped by up to
    // three times between photographs, the terrace it was let go from lighting up and going dark as the lanterns rose. A device's meter
    // reads the same photograph (see FrameMeter): it meters the bodies on their own (see meteredBodies), as it always did.
    // Nor the room of the witness's window, lit by its own lamp (see DecorSystem.setRoomLight): photographed, its walls lit the whole street as
    // much as the room, the wall across it brighter than the windows in it. The eye adapts to it all the same (see adaptedInRoom).
    const eyeHidden: Object3D[] = [...this.starTiers.map(tier => tier.points),
      ...[...this.bodyMeshes.values()].filter(mesh => mesh instanceof Points),
      ...[this.rainSystem?.points, this.precipitationPoints, this.rainSplashSystem?.points].filter((object): object is Points => object !== undefined),
      ...this.cabinDecor(), ...this.enclosingDecor(), ...this.decorLamps, ...(this.facadeRoom ? [this.facadeRoom, this.roomReflection] : []), ...this.bodySystem.group.children.filter(holder => holder.name.startsWith("body:")),
      ...([this.meteorSystem?.object] as (Object3D | undefined)[]).filter((object): object is Object3D => object !== undefined),
      ...[...this.skyEventLayers.values()].filter(layer => layer.simulation?.hiddenFromEye).map(layer => layer.simulation!.object)]
    const scale = this.relativeScale
    const version = this.sceneVersion
    const atMs = this.recordingTimeMs
    // Behind the loader nothing is on screen to spare the GPU for: the eye's probe is taken as soon
    // as the scene has changed, rather than a quarter of a second later.
    const waiting = this.reflections.refresh(this.renderer, this.scene, this.camera.position, this.bodySystem.reflectors,
      screenOnly, [...this.decorGroups.values(), ...(this.waterSystem ? [this.waterSystem.group] : []), ...(this.railwaySystem ? [this.railwaySystem.group] : [])], version, eyeHidden, photograph => this.measureSurroundings(photograph, scale, version, atMs),
      holding ? 0 : Reflections.REFRESH_MS)
    if (waiting === undefined || this.reflectionTimer) return
    this.reflectionTimer = setTimeout(() => {
      this.reflectionTimer = undefined
      this.frameDirty = true
      if (this.animationFrameId !== null || this.framesDriven || this.flushFrameId !== null) return
      this.flushFrameId = requestAnimationFrame(() => {
        this.flushFrameId = null
        this.drawIfDirty()
      })
    }, waiting)
  }

  /**
   * Measures the light round the observer on the eye's photograph (see ProbeIrradiance): the
   * hemisphere light takes it, and the eye adapts to it. Kept in candela, lux — the photograph was
   * taken at `scale` — so that it stays right however the eye adapts after.
   */
  /**
   * What the eye adapts to, cd/m²: the sky's log-average (see ProbeIrradiance), or what the ground throws up where that is brighter.
   *
   * The sky alone was what an eye adapted to, which is right in a field at night and by day, where the sky outshines the ground. Under the lamps of
   * a town square it is not: the sky is black and the ground round the eye, lit by them, some ten to thirty candela a square metre, so an eye
   * adapted to the sky's 0.05 saw everything the lamps lit at the top of its response, white (Notre-Dame by night, 2026-10-19, once the city's
   * lamps gave their real flux). An eye looking at the horizon has half its field below it: half the mean luminance below is what it adapts to
   * when that is the more. Where the sky is brighter (in the country, by day), nothing changes.
   */
  static adaptingLuminance(skyLogAverage: number, down: readonly number[]): number {
    const below = (0.2126 * down[0] + 0.7152 * down[1] + 0.0722 * down[2]) / Math.PI
    return Math.max(skyLogAverage, SceneRenderer.GROUND_ADAPTATION_SHARE * below)
  }

  /** The share of the eye's field below the horizon when it looks at it: see adaptingLuminance. */
  static readonly GROUND_ADAPTATION_SHARE = 0.5

  private measureSurroundings(photograph: Texture, scale: number, version: number, atMs: number): void {
    const astronomy = this.lastAstronomy
    if (!astronomy) return
    this.probeIrradiance ??= new ProbeIrradiance()
    // The same photograph is what a device setting its own exposure meters, over its frame (see meterFrame).
    this.framePhotograph = { texture: photograph, scale, atMs }
    const sources = [astronomy.sun, astronomy.moon]
      .filter(body => body.altitudeDeg > -2)
      .map(body => horizontalToCartesian(body.altitudeDeg, body.azimuthDeg, 1))
    this.probeIrradiance.measure(this.renderer, photograph, sources, light => {
      const physical = (rgb: readonly number[]) => rgb.map(value => value / scale) as [number, number, number]
      // A photograph holding something that is not a number gives no light to adapt to: the eye stays as it was (see FiniteLight).
      if (![...light.up, ...light.down, light.logAverage].every(Number.isFinite)) {
        this.eyeSettledVersion = version
        if (this.skyHoldUntilMs) this.redrawHeld()
        return
      }
      const before = this.surroundings
      const next = { up: physical(light.up), down: physical(light.down) }
      // Redrawn only for a change an eye would see: a redraw is a new photograph, and a photograph
      // that changed nothing must not ask for another.
      const moved = (a: readonly number[], b: readonly number[]) =>
        a.some((value, c) => Math.abs(value - b[c]) > 0.03 * Math.max(Math.abs(value), Math.abs(b[c]), 1e-12))
      const lit = !before || moved(before.up, next.up) || moved(before.down, next.down)
      if (lit) this.surroundings = next
      this.eyeSettledVersion = -1
      const adapted = this.scatteredSky?.adaptToSurroundings(this.adaptedInRoom(SceneRenderer.adaptingLuminance(Math.exp(light.logAverage) / scale, next.down))) ?? false
      if (!lit && !adapted) {
        this.eyeSettledVersion = version
        // A held frame may have been waiting for exactly this answer; and one photographed at a
        // version that has moved on since is photographed again (see sceneSettled).
        if (this.skyHoldUntilMs) this.redrawHeld()
        return
      }
      this.skyColoursStale = true
      this.render()
    })
  }

  /**
   * Under clouds, what the air is lit by: the share of the beam they let through, and the radiance
   * of the light they send down in its place, relative. Nothing to say before the surroundings have
   * been measured, or with no Sun or Moon up to be hidden.
   */
  private lightUnderClouds(astronomy: SceneAstronomy): { through: number, radiance: [number, number, number] } | undefined {
    const around = this.surroundings
    if (!around) return undefined
    const body = astronomy.sun.altitudeDeg >= CELESTIAL_LIGHT_MIN_ALTITUDE_DEG ? astronomy.sun
      : astronomy.moon.altitudeDeg >= CELESTIAL_LIGHT_MIN_ALTITUDE_DEG ? astronomy.moon : undefined
    if (!body) return undefined
    const scale = this.relativeScale / Math.PI
    return { through: this.cloudTransmission(body), radiance: [around.up[0] * scale, around.up[1] * scale, around.up[2] * scale] }
  }

  private probeIrradiance?: ProbeIrradiance

  /**
   * Meters the frame of a device that sets its own exposure (see FrameMeter), on the latest photograph of the surroundings, and asks for a
   * picture again when what it reads has moved: the exposure follows a frame late, as a device's own does.
   */
  private meterFrame(): void {
    const photograph = this.framePhotograph
    if (!this.medium?.autoExposure || !photograph) return
    this.frameMeter ??= new FrameMeter()
    const sun = this.lastAstronomy?.sun
    const source = sun && sun.altitudeDeg > -2 ? horizontalToCartesian(sun.altitudeDeg, sun.azimuthDeg, 1) : undefined
    const followMs = this.medium.exposureFollowMs ?? SceneRenderer.EXPOSURE_FOLLOW_MS
    this.frameMeter.measure(this.renderer, photograph.texture, this.camera, source, light => {
      const read = { mean: light.mean / photograph.scale, brightest: light.brightest / photograph.scale }
      // A reading that is not a number is no reading: kept, it would hold the exposure there for good.
      if (!Number.isFinite(read.mean) || !Number.isFinite(read.brightest)) return
      const before = this.frameLight
      const at = photograph.atMs
      // Followed as a device's exposure follows its meter, not jumped to: by a share of the way in the ratio for the recording's time since
      // the last reading (see RecordingMedium.exposureFollowMs). A bolide flaring burns the frame white until the exposure catches up, and
      // a paused instant shows the exposure the device had then, not the one it would reach later. A jump (a seek, a new scene) has no
      // history: the exposure is the reading's, and stays its own until the photograph of the new instant has come in.
      const elapsed = before ? at - before.atMs : Infinity
      const jumped = elapsed < 0 || elapsed > SceneRenderer.EXPOSURE_JUMP_MS
      const share = jumped || (elapsed === 0 && before?.jumped) ? 1 : 1 - Math.exp(-elapsed / followMs)
      const toward = (from: number, to: number) => from > 0 && to > 0 ? from * (to / from) ** share : to
      const next = {
        mean: toward(before?.mean ?? 0, read.mean), brightest: toward(before?.brightest ?? 0, read.brightest), atMs: at,
        jumped: jumped || (elapsed === 0 && (before?.jumped ?? false))
      }
      this.frameLight = next
      const moved = (a: number, b: number) => Math.abs(a - b) > 0.01 * Math.max(a, b)
      if (!before || moved(before.mean, next.mean) || moved(before.brightest, next.brightest)) this.render()
    })
  }

  /** How fast a device's exposure follows its meter when its medium does not say (see RecordingMedium.exposureFollowMs): the time to go
   * about two thirds of the way, ms. ASSUMED, a phone's settling. */
  private static readonly EXPOSURE_FOLLOW_MS = 300
  /** Past this much of the recording between two readings, or back in it, the instant is another's (a seek): no exposure to follow from. */
  private static readonly EXPOSURE_JUMP_MS = 2000

  /** The eye's afterimages (see RetinalBleaching): none until something bright enough has been seen. */
  private retina?: RetinalBleaching

  /**
   * Brings the eye's afterimages to the instant on show, and hands them to the finish (see EYE_UNIFORMS, shared by every scene of the
   * page, so set by each). A medium has no retina: a camera records the bolide, it is not dazzled by it.
   */
  private bleachRetina(): void {
    EYE_UNIFORMS.uRetinaOn.value = 0
    if (this.medium) return
    const sources: BleachingSource[] = []
    for (const emitter of this.emitterLights.farEmitters) {
      const point = this.screenPointOf(emitter.direction)
      if (!point || Math.abs(point.ndcX) > 1.2 || Math.abs(point.ndcY) > 1.2) continue
      sources.push({ ndcX: point.ndcX, ndcY: point.ndcY, lux: Photometry.luminanceOf(emitter.lux) })
    }
    const size = this.renderer.getDrawingBufferSize(this.retinaSize)
    const aspect = size.x / Math.max(size.y, 1)
    const field = { width: this.camera.fov * aspect, height: this.camera.fov }
    const last = this.retina?.atMs
    const jumped = last === undefined || this.recordingTimeMs < last || this.recordingTimeMs - last > RetinalBleaching.JUMP_MS
    // A jump in the recording (a seek, either way, or a scene opened part way through) is brought to as the recording made it, when the
    // scene can say what it was (see setRetinaHistory): its past, replayed.
    if (jumped && this.retinaHistory && this.recordingTimeMs > 0) {
      this.retina ??= new RetinalBleaching()
      this.retina.replay(0, this.recordingTimeMs, at => this.historicBleachingAt(at, aspect), field, this.retinaHistoryOf)
    } else {
      if (!this.retina && sources.length === 0) return
      this.retina ??= new RetinalBleaching()
      this.retina.advance(this.recordingTimeMs, sources, field)
    }
    if (!this.retina.any) return
    EYE_UNIFORMS.uRetina.value = this.retina.texture
    EYE_UNIFORMS.uRetinaOn.value = 1
    EYE_UNIFORMS.uRetinaViewport.value.copy(size)
  }

  private readonly retinaSize = new Vector2()

  /** What the recording held at any of its instants, for the eye's afterimages to be replayed after a jump (see setRetinaHistory). */
  private retinaHistory?: (atMs: number) => { views: readonly ReentryFragmentView[], pose?: { headingDeg?: number, pitchDeg: number, rollDeg?: number, fovDeg?: number } }

  /**
   * How the scene can tell what bleached the eye before the instant on show: the re-entries at any instant of the recording, and the
   * observer's pose then (where they looked, so where on the retina it fell). The meteors of a shower are left out, never bright enough
   * to bleach anything (see EmitterLights.SKY_LIGHTING_MAGNITUDE); a look turned by hand, which the recording does not hold, too.
   */
  setRetinaHistory(history: typeof this.retinaHistory, of?: unknown): void {
    this.retinaHistory = history
    this.retinaHistoryOf = of
  }

  /** The recording `retinaHistory` tells the past of: the retinas a replay kept are forgotten when it changes. */
  private retinaHistoryOf?: unknown

  /** What bleached the eye at a past instant of the recording, where it fell on the picture as the observer then looked. */
  private historicBleachingAt(atMs: number, aspect: number): BleachingSource[] {
    const past = this.retinaHistory?.(atMs)
    if (!past || past.views.length === 0) return []
    const pose = past.pose
    const orientation = this.historicQuaternion.setFromEuler(this.historicEuler.set(
      (pose?.pitchDeg ?? 0) * DEG_TO_RAD, -(pose?.headingDeg ?? 0) * DEG_TO_RAD, (pose?.rollDeg ?? 0) * DEG_TO_RAD, "YXZ")).invert()
    const fovDeg = pose?.fovDeg !== undefined ? this.displayedFovDeg(pose.fovDeg) : this.camera.fov
    const sources: BleachingSource[] = []
    for (const view of past.views) {
      const emitter = this.farEmitterOf(view.head, view.magnitude)
      if (!emitter) continue
      const point = this.screenPointIn(this.historicDirection.copy(emitter.direction).applyQuaternion(orientation), fovDeg, aspect)
      if (!point || Math.abs(point.ndcX) > 1.2 || Math.abs(point.ndcY) > 1.2) continue
      sources.push({ ndcX: point.ndcX, ndcY: point.ndcY, lux: Photometry.luminanceOf(emitter.lux) })
    }
    return sources
  }

  private readonly historicQuaternion = new Quaternion()
  private readonly historicEuler = new Euler()
  private readonly historicDirection = new Vector3()

  /** Whether the eye's afterimage (see RetinalBleaching) darkens a point of the picture enough to be seen: a tenth or more of the pigment
   * gone. Never through a camera, which has none. */
  pickAfterimageAt(ndcX: number, ndcY: number): boolean {
    return !this.medium && this.retina !== undefined && this.retina.any && this.retina.leftAt(ndcX, ndcY) < SceneRenderer.AFTERIMAGE_SEEN_BELOW
  }

  /** The share of pigment left under which an afterimage is named on the picture: see pickAfterimageAt. */
  private static readonly AFTERIMAGE_SEEN_BELOW = 0.9

  /** The recording's own instant on show, ms (see setRecordingTime). */
  private recordingTimeMs = 0

  /** The recording's instant now on show, ms: the clock a device's exposure follows on, and the eye's afterimages fade on. */
  setRecordingTime(ms: number): void {
    this.recordingTimeMs = ms
  }

  private frameMeter?: FrameMeter
  /** The latest photograph of the surroundings, and the relative scale it was taken at (see measureSurroundings). */
  private framePhotograph?: { texture: Texture, scale: number, atMs: number }
  /** What a device setting its own exposure last read of its frame, cd/m² (see meterFrame). */
  private frameLight?: { mean: number, brightest: number, atMs: number, jumped: boolean }
  /**
   * The lamps of the decor (a streetlamp's head, a car's headlamps, a declared light): kept out of the eye's probe, as the stars are. Each
   * is a speck in it, under a pixel of its 128, which the rasteriser hit or missed as the eye moved by a few centimetres, and with it its
   * whole light: the light round the observer, and the eye's adaptation, jumped tenfold with every step a walker took, the ground and the
   * sky going light and dark with them (the Capitol, walked towards). Nor is a lamp's light a light round the observer, which lights every
   * surface of the scene alike: what a lamp lights is the ground and the walls round it, which stay in the probe.
   */
  private decorLamps: Object3D[] = []

  /** The lamps of decor groups (see decorLamps): the meshes DecorSystem marks as giving out light of their own. */
  private static lampsOf(groups: Iterable<Object3D>): Object3D[] {
    const lamps: Object3D[] = []
    for (const group of groups) group.traverse(object => { if (object.userData.emissive === true) lamps.push(object) })
    return lamps
  }
  /** The light round the observer as last measured on the eye's photograph, lux — see
   * measureSurroundings. */
  private surroundings?: { up: [number, number, number], down: [number, number, number] }

  /** Moves everything that moves on its own on to the frame's clock — see frame(). */
  private animate(timeMs: number, intervalMs: number): void {
    // Clamped, not raw (timeMs - lastTimeMs) — a backgrounded/throttled tab can deliver a huge gap
    // between two rAF callbacks (minimized window, tab switch, OS deprioritizing a hidden tab).
    // updatePrecipitation does per-frame Euler integration (position -= speed*dt); an unclamped
    // multi-second dt would move every particle's Y by more than the whole fall range in one step,
    // so all 400 would cross the ground threshold in that same frame and respawn simultaneously —
    // permanently locking the whole pool into one Y-synchronized sheet (found by testing hail,
    // whose fast fall speed made it reproduce fastest, but the same overshoot can hit any type).
    // MAX_ANIMATION_DT_SECONDS keeps a single step small enough that even hail's fastest cycle
    // can't be skipped over.
    const dtSeconds = Math.min(intervalMs / 1000, MAX_ANIMATION_DT_SECONDS)
    this.twinkleSeconds = timeMs / 1000
    this.updateTwinkle(this.twinkleSeconds)
    this.updatePrecipitation(timeMs / 1000, dtSeconds)
    this.updateRain(dtSeconds)
    if (this.lensFlare) this.lensFlare.uniforms.uTime.value = timeMs / 1000
    // Not while a pose is being developed. Everything this loop animates — a star's twinkle, a
    // falling drop, a flash — lasts a fraction of a second, and a pose of minutes AVERAGES those
    // away rather than showing any one of them; the film already samples them as it fills. Asking
    // for a frame here would also restart that film sixty times a second, which is exactly how a
    // five-minute pose left the editor redrawing forever and never finishing a picture.
    if (!this.developingExposure) this.frameDirty = true
  }

  /**
   * The most device pixels per CSS pixel this scene may be drawn at — the display's own by default,
   * and never more than 2. A page may ask for less for a scene it knows to be small or many: the
   * ratio then adapts below that, never above it. See AdaptiveResolution.
   */
  setMaxPixelRatio(maxRatio: number): void {
    this.resolution.maximum = maxRatio
    if (this.renderer.getPixelRatio() > this.resolution.maximum) this.applyPixelRatio(this.resolution.maximum)
  }

  private applyPixelRatio(ratio: number): void {
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(this.cssSize.width, this.cssSize.height, false)
    // Whatever draws into a target of its own (the passes, the film) sizes it from the drawing
    // buffer as it draws, so a new ratio reaches them with the next frame.
    this.frameDirty = true
  }

  /**
   * States how many instants this frame is made of, and how to put the scene into each of them.
   *
   * The renderer knows nothing of dates: `instantAt` is SceneElement's own per-instant restatement
   * of the sky (see its updateAstronomy), so what gets added up here is the real Sun, Moon, planets
   * and stars of each moment the shutter was open — not one sky nudged sideways.
   *
   * Kept as STATE rather than taken as an argument to render(), because a frame is repainted by
   * everything from a resize to a hover, and a photograph that reverted to a snapshot whenever the
   * pointer moved would be a lie told intermittently.
   */
  setExposure(instants: number, instantAt?: (index: number) => void): void {
    const steps = instantAt ? Math.max(1, Math.round(instants)) : 1
    if (steps === this.exposureInstants && (steps === 1 || instantAt === this.exposureInstantAt)) {
      this.exposureInstantAt = instantAt
      return
    }
    this.exposureInstants = steps
    this.exposureInstantAt = instantAt
    if (steps === 1) {
      // Nothing to add up any more: the film is a pair of full-size half-float targets, and a
      // recording that has gone back to a snapshot should not still be holding them.
      this.cancelExposure()
      this.exposureAccumulation?.dispose()
      this.exposureAccumulation = undefined
    }
    this.render()
  }

  /** One instant, straight to the canvas — the ordinary frame, and what every recording drew before
   * poses long enough to move the sky existed. */
  private renderOnce(target?: UnfinishedFrame): void {
    const horizonSlope = SceneRenderer.horizonSlope(this.siteElevationM + this.camera.position.y)
    this.layeredClouds?.setHorizonSlope(horizonSlope)
    if (this.cloudMesh && this.cloudUniforms) this.cloudUniforms.rimDrop.value = CLOUD_RADIUS * horizonSlope * this.cloudMesh.scale.y
    if (this.cirrusUniforms) this.cirrusUniforms.rimDrop.value = CLOUD_RADIUS * 1.04 * horizonSlope
    const canopyPixels = this.renderer.domElement.height
    if (updateCanopy(this.terrainMesh, this.camera, canopyPixels)) this.frameDirty = true
    if (updateCanopy(this.farRing?.mesh, this.camera, canopyPixels)) this.frameDirty = true
    this.aimBeams()
    if (this.placeMesh) {
      this.camera.updateMatrixWorld()
      this.placeMesh.update(this.camera, this.renderer)
      this.alignPlaceMesh()
      // A patch built since (see setTerrainOrigin) is shown by default: hidden again while the mesh is.
      if (this.placeMeshAlignedAt) this.showProceduralGround(false)
    }
    // A lit window is in candelas, which the eye's adaptation turns into the scene's light anew at every frame (see DecorSystem.setWindowLuminance).
    DecorSystem.setWindowLuminance(this.relativeScale)
    if (this.onMapSubjectBounds) {
      const bounds = this.mapSubjectBounds()
      if (target) this.exposureSubjectBounds.push(...bounds)
      else this.onMapSubjectBounds(bounds)
    }
    const pass = this.usableEquidistantPass()
    // After the pass exists and before the camera is widened for it: a pixel names a direction
    // under the projection the pass implements, at the field the recording states.
    this.phenomena.setCloudLayers(this.layeredClouds?.volumes ?? [])
    this.castWindowLight()
    // Every light of what glows (see EmitterLights), from where the eye is now.
    this.emitterLights.cast(this.camera.position)
    this.phenomena.place(
      this.camera,
      (ndcX, ndcY, into) => this.directionAtScreenPoint(ndcX, ndcY, into),
      direction => this.screenPointOf(direction)
    )
    this.references?.place(this.camera)
    const furthestPhenomenonM = Math.max(this.phenomena.furthestM, this.references?.furthestM ?? 0) * 1.2
    if (furthestPhenomenonM > this.camera.far) {
      this.camera.far = furthestPhenomenonM
      this.camera.updateProjectionMatrix()
    }
    this.hideVeilsBehindDecor()
    // What a mirror in view shows, the phenomena included: drawn before the frame that shows it (see MirrorSystem).
    if (this.mirrors.any && !this.mirrors.render(this.renderer, this.scene, this.camera, this.phenomena.any ? [PHENOMENON_LAYER] : [], !target)) {
      this.mirrorCatchUp ??= setTimeout(() => {
        this.mirrorCatchUp = undefined
        this.render()
      }, MirrorSystem.INTERVAL_MS)
    }
    // This scene's eye, for the finish every picture of the page shares (see EYE_UNIFORMS).
    EYE_UNIFORMS.uRodShare.value = this.scatteredSky?.rodShare ?? 0
    EYE_UNIFORMS.uRelativeScale.value = this.relativeScale
    this.meterFrame()
    this.applyMedium()
    this.bleachRetina()
    // What flies over the water, mirrored in it (see WaterSystem.reflectBodies), from the eye as the pass will draw it.
    this.waterSystem?.reflectBodies(this.renderer, this.scene, this.camera, BODY_OVER_LAYER, this.bodySystem.any, pass && EquidistantProjectionPass.supports(this.camera.fov, this.camera.aspect, pass.kind) ? pass.sourceFovDeg(this.camera.fov, this.camera.aspect) : undefined)
    const overlaid = !!this.references?.any || this.phenomena.any || this.compassSprites.some(sprite => sprite.visible)
    EYE_UNIFORMS.uHasOverlay.value = overlaid ? 1 : 0
    const overlays = overlaid ? (camera?: PerspectiveCamera) => this.renderOverlayPasses(camera) : undefined
    // Every path draws light into targets of its own and finishes it once (see FinishPass); the
    // sky's glow is therefore always added to linear light, never to an encoded canvas.
    this.skyGlow?.setDestinationEncoded(false)
    if (this.medium?.thermal) {
      this.renderThermal(this.medium.thermal, this.medium.display, overlays)
      return
    }
    const trees: Object3D[] = []
    for (const object of this.decorObjects) {
      if (object.kind !== "tree") continue
      const group = this.decorGroups.get(object.id)
      if (group) trees.push(group)
    }
    this.treeInstances.draw(this.scene, trees, () => {
      if (!pass) {
        this.updateLensFlarePosition()
        const blur = this.usableDepthOfFieldPass()
        if (blur) blur.render(this.renderer, this.scene, this.camera, overlays, target)
        else this.usableFinishPass().render(this.renderer, this.scene, this.camera, overlays, undefined, target)
        return
      }
      // The flare is repositioned from inside, once the camera has been widened for the offscreen
      // render — see the pass's own onCameraWidened.
      pass.render(
        this.renderer,
        this.scene,
        this.camera,
        this.camera.fov,
        () => this.updateLensFlarePosition(),
        overlays,
        // A flare is a picture of the Sun laid on ONE frame; on six faces it would be laid six times,
        // at six wrong places. It is kept off the faces and laid on the resampled picture instead.
        cube => {
          if (this.lensFlare) this.lensFlare.mesh.visible = cube ? false : this.sunVisible
        },
        () => this.renderDazzleOnResample(),
        target,
        this.pointLayerHost
      )
    })
  }

  private readonly treeInstances = new TreeInstances()

  /** What the eye's picture needs to draw the scene's point sources at its own pixels — see
   * PointLayerPass. */
  private readonly pointLayerHost: PointLayerHost = {
    points: () => {
      const found: (Points | Mesh)[] = []
      this.celestialGroup.traverse(object => {
        if ((object instanceof Points && object.userData.pointSource) || (object instanceof Mesh && object.userData.skyRibbon)) found.push(object)
      })
      // And the bodies too small for a pixel, drawn as stars are (see BodySystem.drawPoints).
      return [...found, ...this.bodySystem.pointSources]
    },
    clouds: () => [...(this.layeredClouds?.meshes ?? []), ...(this.cloudMesh ? [this.cloudMesh] : []), ...(this.cirrusMesh ? [this.cirrusMesh] : [])],
    sky: this.celestialGroup
  }

  /**
   * Draws the observer's own phenomena into the picture the scene was just drawn in, hidden by the
   * DECOR and by nothing else.
   *
   * The ground and the terrain must not hide them, and this is why they are not simply meshes in
   * the main pass. A shape drawn low in the frame is a distant thing near the horizon, the ordinary
   * way to draw one — never a thing underground — and the distance it is drawn at is a parameter
   * of the picture (see PhenomenonDepth), so a relief patch at thirty-metre resolution winning a
   * depth test against it would be the relief deciding what the observer saw. Socorro is the case
   * that showed it: the craft its observer placed a hundred feet away, in the arroyo below the road,
   * sank two metres under a terrain that cannot know the arroyo is there. What a car or a shack
   * stood in front of, on the other hand, is exactly what the depth buffer is for.
   *
   * So: the depth is cleared, the decor alone is drawn again into it — colour untouched, through
   * an override material that writes nothing but depth — and the phenomena are then drawn tested
   * against that. Three cheap draws, since the decor is a few boxes and the phenomena a few planes.
   * Shadow maps are not redrawn for them; they were drawn for the frame already.
   */
  /** What is drawn over the scene once it is drawn, in order: the pictures of the place, then the
   * observer's own phenomena over them — see renderReferencesPass and renderPhenomenaPass. */
  private renderOverlayPasses(camera: PerspectiveCamera = this.camera): void {
    this.renderReferencesPass(camera)
    this.renderBodiesOverReferences(camera)
    this.renderPhenomenaPass(camera)
    this.renderHudPass(camera)
  }

  private renderHudPass(camera: PerspectiveCamera): void {
    const traces = this.traceSystem?.any && this.tracesShown
    if (!traces && !this.compassSprites.some(sprite => sprite.visible)) return
    if (traces) this.traceSystem!.setView(this.renderer.getDrawingBufferSize(this.traceResolution), camera.fov)
    const autoClear = this.renderer.autoClear
    const shadows = this.renderer.shadowMap.autoUpdate
    this.renderer.autoClear = false
    this.renderer.shadowMap.autoUpdate = false
    camera.layers.set(HUD_LAYER)
    this.renderer.render(this.scene, camera)
    camera.layers.set(0)
    this.renderer.autoClear = autoClear
    this.renderer.shadowMap.autoUpdate = shadows
  }

  /**
   * Keeps the pictures laid on the scene from covering the 3D bodies.
   *
   * A picture is laid over everything and is not hidden by anything (see renderReferencesPass), which
   * includes the 3D bodies: they are in the scene, so a photograph at half opacity left them at half
   * strength — Cussac's sphere behind its 1968 view, McMinnville's model behind Trent's print — where
   * the pictures' point is to be compared WITH the phenomenon. The bodies are not drawn again: what
   * is laid over the picture is already an eye's picture, premultiplied (see FINISH_GLSL), and a body
   * drawn there in the scene's own luminance came out white, and past the trees it should be behind,
   * since that layer has no depth of the scene's. Instead the bodies' silhouettes are cut out of the
   * pictures' layer — everything it holds there goes to nothing — so that the scene's own pixels show
   * through: the body as the scene drew it, hidden by whatever stands in front of it as the scene drew
   * that too.
   */
  private renderBodiesOverReferences(camera: PerspectiveCamera): void {
    if (!this.references?.any || !this.bodySystem.any) return
    const autoClear = this.renderer.autoClear
    const shadows = this.renderer.shadowMap.autoUpdate
    this.renderer.autoClear = false
    this.renderer.shadowMap.autoUpdate = false
    camera.layers.set(BODY_OVER_LAYER)
    this.scene.overrideMaterial = this.bodyCutOutMaterial
    this.renderer.render(this.scene, camera)
    this.scene.overrideMaterial = null
    camera.layers.set(0)
    this.renderer.autoClear = autoClear
    this.renderer.shadowMap.autoUpdate = shadows
  }

  /** Writes nothing, colour and alpha, wherever it is drawn: what a body's silhouette cuts out of the pictures' layer. */
  private readonly bodyCutOutMaterial = new MeshBasicMaterial({
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: ZeroFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: ZeroFactor,
    toneMapped: false
  })

  /**
   * Lays the pictures of the place over the picture the scene was just drawn in — over everything,
   * hidden by nothing, at their own opacity — and under the phenomena drawn next, so that what the
   * observer reported stands over what the place looks like (see SceneReference for why a picture
   * is neither hidden by the scene nor hides it). One draw of a few panels, with the depth buffer
   * left exactly as it was for the phenomena's own pass.
   */
  private renderReferencesPass(camera: PerspectiveCamera): void {
    if (!this.references?.any) return
    const autoClear = this.renderer.autoClear
    const shadows = this.renderer.shadowMap.autoUpdate
    this.renderer.autoClear = false
    this.renderer.shadowMap.autoUpdate = false
    camera.layers.set(this.references.layer)
    this.renderer.render(this.scene, camera)
    camera.layers.set(0)
    this.renderer.autoClear = autoClear
    this.renderer.shadowMap.autoUpdate = shadows
  }

  /** The pictures of the place to lay over the scene — see ReferenceSystem.set. Cheap to call
   * every tick: a picture already standing at the same registration is left alone. */
  setReferences(references: SceneReference[], observerAt?: { lat: number; lng: number }): void {
    const relative = references.map(reference => {
      const src = this.documentRelative(reference.src)
      return src === reference.src ? reference : { ...reference, src }
    })
    if (this.references) {
      this.references.set(relative, undefined, observerAt)
      return
    }
    if (relative.length === 0) {
      this.pendingReferences = undefined
      return
    }
    // The latest set asked for wins when the code arrives, as it would have if it had been there.
    this.pendingReferences = { references: relative, observerAt }
    this.referencesLoading ??= import("./ReferenceSystem.js").then(({ ReferenceSystem }) => {
      const system = new ReferenceSystem(this.scene, () => {
        this.render()
        this.onReferencesSettled?.()
      })
      this.references = system
      system.onFrame = () => this.render()
      if (this.referenceClock) system.setTime(this.referenceClock)
      for (const [id, view] of this.referenceViews) system.setView(id, view)
      system.setShown(this.referencesShown)
      const pending = this.pendingReferences
      this.pendingReferences = undefined
      if (pending) system.set(pending.references, undefined, pending.observerAt)
      this.render()
      return system
    })
  }

  /** Where the timeline stands, for a video of the place — see ReferenceSystem.setTime. Marks no frame: whoever moved the timeline does. */
  setReferencesTime(clock: ReferenceClock): void {
    this.referenceClock = clock
    this.references?.setTime(clock)
  }

  /** A loaded picture's aspect — see ReferenceSystem.aspectOf. */
  referenceAspect(id: string): number | undefined {
    return this.references?.aspectOf(id)
  }

  /** The world direction a point of the visible image stands for, under the instrument's own
   * projection — what a click on the picture names. */
  directionAt(ndcX: number, ndcY: number): Vector3 {
    // The camera as last turned, not as last drawn: asked between a turn and the frame that draws it (an inspection holding the sky
    // under the pointer, see PlayerInspection), its world matrix was a turn behind. As screenPointOf, its inverse, does.
    this.camera.updateMatrixWorld()
    return this.directionAtScreenPoint(ndcX, ndcY, new Vector3())
  }

  /** Why a picture's bytes could not be had, if they could not — see ReferenceSystem.failureOf. */
  referenceFailure(src: string): PictureFailure | undefined {
    return this.references?.failureOf(this.documentRelative(src))
  }

  /** Whether the pictures of the place are laid over the scene now (see setReferencesShown). */
  get areReferencesShown(): boolean {
    return this.referencesShown
  }

  /** Whether the reader has the pictures on at all — the player's own toggle. */
  setReferencesShown(shown: boolean): void {
    this.referencesShown = shown
    this.references?.setShown(shown)
    this.render()
  }

  /** The reader's own opacity for one picture — see ReferenceView. */
  setReferenceView(id: string, view: ReferenceView): void {
    this.referenceViews.set(id, view)
    this.references?.setView(id, view)
    this.render()
  }

  private renderPhenomenaPass(camera: PerspectiveCamera): void {
    if (!this.phenomena.any) return
    camera.updateMatrixWorld()
    const box = this.phenomena.screenBox(camera)
    if (box && (box.x0 > 1 || box.x1 < -1 || box.y0 > 1 || box.y1 < -1)) return
    const autoClear = this.renderer.autoClear
    const shadows = this.renderer.shadowMap.autoUpdate
    this.renderer.autoClear = false
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.clearDepth()
    // Only what may stand in front of a phenomenon: within the part of the picture they cover, and nearer than the furthest of them. The trees
    // behind a shape over a wood hide nothing of it, and a decor drawn for nothing is not free: a second drawing into the eye's picture, after
    // the first, cost 30 ms there (Maffliers' thousand trees), whatever it drew. Only chosen through that narrow view: drawn through the
    // camera itself, or the phenomena would be drawn through it too, blown up to the whole picture.
    const view = box ? this.narrowTo(camera, box) : camera
    const frustum = this.phenomenaFrustum.setFromProjectionMatrix(this.phenomenaViewProjection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse))
    const furthestM = this.phenomena.furthestM
    let occluders = 0
    for (const object of this.decorObjects) {
      const group = this.decorGroups.get(object.id)
      if (!group) continue
      // A crop row is a filler laid down by the score, not a thing anybody placed (see DecorKind's
      // "crop"), and decorDistancesAt leaves it out of every crossing for the same reason: a row
      // that hid the feet of Masse's craft would be the generator deciding what he saw.
      const occludes = object.kind !== "crop" && !group.userData.underPlaceMesh && this.mayHide(group, camera, frustum, furthestM)
      SceneRenderer.markDecorDepth(group, occludes)
      if (occludes) occluders++
    }
    // The place mesh hides a phenomenon behind its trees and roofs as the decor does (see setPlaceMesh).
    if (this.placeMeshShown) {
      this.placeMesh!.group.traverseVisible(object => {
        if (object instanceof Mesh) object.layers.enable(DECOR_DEPTH_LAYER)
      })
      occluders++
    }
    if (occluders > 0) {
      camera.layers.set(DECOR_DEPTH_LAYER)
      this.scene.overrideMaterial = this.decorDepthMaterial
      this.renderer.render(this.scene, camera)
      this.scene.overrideMaterial = null
    }
    camera.layers.set(PHENOMENON_LAYER)
    this.renderer.render(this.scene, camera)
    // The decor's depth was there to hide the phenomena, and nothing else: left, it was the distance the lens blurred everything laid over
    // the scene by (see DepthOfFieldPass), a film as much as a phenomenon. A cabin round the eye covers every pixel, a metre away, and the
    // Concorde's film came out as blurred as a thing a metre from the lens. So the depth is the phenomena's own again: cleared, and theirs
    // written once more, colour untouched (a few planes).
    if (occluders > 0) {
      this.renderer.clearDepth()
      const colour = this.renderer.state.buffers.color
      colour.setMask(false)
      colour.setLocked(true)
      this.renderer.render(this.scene, camera)
      colour.setLocked(false)
      colour.setMask(true)
    }
    camera.layers.set(0)
    this.renderer.autoClear = autoClear
    this.renderer.shadowMap.autoUpdate = shadows
  }

  private readonly phenomenaFrustum = new Frustum()
  private readonly phenomenaViewProjection = new Matrix4()
  private readonly occluderSphere = new Sphere()
  private readonly occluderEye = new Vector3()
  /** Each decor group's bounds in its own frame, and how many objects it held when they were taken: a model arrives after its group. */
  private readonly localBounds = new WeakMap<Object3D, { sphere: Sphere, objects: number }>()

  /** Whether a decor group may stand in front of a phenomenon: within the frustum, and some of it nearer than `furthestM`. */
  private mayHide(group: Object3D, camera: PerspectiveCamera, frustum: Frustum, furthestM: number): boolean {
    let objects = 0
    group.traverse(() => objects++)
    let bounds = this.localBounds.get(group)
    if (!bounds || bounds.objects !== objects) {
      group.updateMatrixWorld(true)
      const box = new Box3().setFromObject(group)
      if (box.isEmpty()) return false
      const sphere = box.getBoundingSphere(new Sphere()).applyMatrix4(new Matrix4().copy(group.matrixWorld).invert())
      bounds = { sphere, objects }
      this.localBounds.set(group, bounds)
    }
    const sphere = this.occluderSphere.copy(bounds.sphere).applyMatrix4(group.matrixWorld)
    // Where the camera is in the world, not in what holds it: the eye's own camera hangs from a rig, and its local position, the origin, put
    // Kenneth Arnold's cabin 2 km from his eye, too far to hide anything, and his account was drawn over its windscreen's frame.
    if (sphere.center.distanceTo(camera.getWorldPosition(this.occluderEye)) - sphere.radius > furthestM) return false
    return frustum.intersectsSphere(sphere)
  }

  /** A camera that sees only a box of the picture `camera` draws (normalized device coordinates) and a few pixels round it: what may hide a phenomenon is chosen through it (see renderPhenomenaPass). */
  private narrowTo(camera: PerspectiveCamera, box: { x0: number, y0: number, x1: number, y1: number }): PerspectiveCamera {
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    const margin = SceneRenderer.PHENOMENA_VIEW_MARGIN_PX * this.renderer.getPixelRatio()
    const x0 = Math.max(0, Math.floor(((Math.max(-1, box.x0) + 1) / 2) * size.x - margin))
    const y0 = Math.max(0, Math.floor(((Math.max(-1, box.y0) + 1) / 2) * size.y - margin))
    const x1 = Math.min(size.x, Math.ceil(((Math.min(1, box.x1) + 1) / 2) * size.x + margin))
    const y1 = Math.min(size.y, Math.ceil(((Math.min(1, box.y1) + 1) / 2) * size.y + margin))
    const narrow = this.narrowCamera.copy(camera)
    // Where the camera is and looks in the world, not in what holds it: a face of the eye's cube hangs from the cube, turned with the eye, and
    // its own local turn looked elsewhere, so that the cabin round the eye was never taken as what may hide the account, and the account was
    // drawn over its windscreen's frame.
    camera.getWorldPosition(narrow.position)
    camera.getWorldQuaternion(narrow.quaternion)
    // A view offset is counted from the top left.
    narrow.setViewOffset(size.x, size.y, x0, size.y - y1, Math.max(1, x1 - x0), Math.max(1, y1 - y0))
    narrow.updateMatrixWorld()
    return narrow
  }

  private readonly narrowCamera = new PerspectiveCamera()

  /** How far round the phenomena what may hide them is looked for, CSS pixels: their halos and blur are inside their planes, this is only slack. */
  private static readonly PHENOMENA_VIEW_MARGIN_PX = 4

  /** Writes nothing but depth — see renderPhenomenaPass. */
  /** Both sides, as the decor hides from either: from inside a cabin, its roof and pillars are the backs of a shell modelled for outside. */
  private readonly decorDepthMaterial = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide })

  /** How far a neck turns, either way from where the body points, degrees. */
  private static readonly HEAD_TURN_LIMIT_DEG = 85

  /** Turns the head of a figure (the node of its model named "head", see scripts/people/split_head.py) to face the compass azimuth `gazeDeg`, its body pointing at `headingDeg`. */
  private static turnHead(group: Object3D, headingDeg: number, gazeDeg: number): void {
    const head = group.getObjectByName("head")
    if (!head) return
    const relative = ((((gazeDeg - headingDeg) % 360) + 540) % 360) - 180
    const turned = Math.max(-SceneRenderer.HEAD_TURN_LIMIT_DEG, Math.min(SceneRenderer.HEAD_TURN_LIMIT_DEG, relative))
    head.rotation.y = -turned * DEG_TO_RAD
  }

  /** Whether a surface hides what is behind it: it writes depth, and is not a glow added on top. Anything that
   * is not a mesh (a sprite, say) is taken as solid, as a crossing always was. */
  private static isSolidSurface(object: Object3D): boolean {
    if (!(object instanceof Mesh)) return true
    const material = Array.isArray(object.material) ? object.material[0] : object.material
    return material.depthWrite !== false && material.blending !== AdditiveBlending
  }

  /** Puts a decor object's SOLID parts on the layer the phenomena are depth-tested against — its
   * body, its walls, its window panes, a real model's hull — and keeps its light off it: a lamp's
   * glow is drawn without depth and added, and a glow that hid a phenomenon would be the one thing
   * about a lamp that is not solid. Re-walked every frame rather than once, because a real model
   * arrives asynchronously under a group that was built before it (see DecorSystem.applyModel). */
  private static markDecorDepth(group: Object3D, occludes: boolean): void {
    group.traverse(object => {
      if (!(object instanceof Mesh)) return
      const solid = occludes && SceneRenderer.isSolidSurface(object)
      if (solid) object.layers.enable(DECOR_DEPTH_LAYER)
      else object.layers.disable(DECOR_DEPTH_LAYER)
    })
  }

  /**
   * Starts (or restarts) developing the pose: the scene put into each of its instants, drawn, and
   * added onto one film — a few instants per animation frame, never all of them in one go.
   *
   * Each instant carries its own share of the light (see ExposureAccumulation), so the picture stays
   * exposed as it was and the sky's own movement shows as the trail it really is. What is spread
   * over several frames is only the COST: a five-minute pose is 37 skies to rebuild at about 8 ms
   * apiece, and doing that inside one call froze the editor for a third of a second every time
   * anything at all asked for a frame. Now the film is shown as it fills, gained up to stay properly
   * exposed (see develop), so the picture goes from beady to smooth rather than from black to
   * bright — and anything the observer does interrupts it and starts it again.
   */
  private startExposure(): void {
    this.cancelExposure()
    // The pictures laid over the scene stay where the instant just drawn put them on the screen (see ReferenceSystem.hold).
    this.references?.hold(this.camera)
    this.exposureSubjectBounds = []
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    const width = Math.max(1, Math.round(size.x))
    const height = Math.max(1, Math.round(size.y))
    if (!this.exposureAccumulation) this.exposureAccumulation = new ExposureAccumulation(width, height)
    this.exposureAccumulation.resize(width, height)
    this.exposureAccumulation.open(this.renderer)
    this.exposureInstantsDone = 0
    this.exposureFrameId = requestAnimationFrame(() => this.developExposure())
  }

  /** One frame's worth of the pose — as many instants as fit in the budget, then the film as it
   * stands, then a request for the next frame if any are left. */
  private developExposure(): void {
    this.exposureFrameId = null
    const instantAt = this.exposureInstantAt
    const film = this.exposureAccumulation
    if (!instantAt || !film) return
    const share = 1 / this.exposureInstants
    // One frame's worth of instants is one drawing to the card, as far as the ratio is concerned.
    this.resolution.beginDrawing()
    const until = performance.now() + SceneRenderer.EXPOSURE_BUDGET_MS
    const atMost = SceneRenderer.exposureInstantsPerFrame(film.instantTarget.scene.width * film.instantTarget.scene.height)
    let added = 0
    do {
      this.restateAt(instantAt, this.exposureInstantsDone)
      // Compass captions belong to the viewer, never to the accumulated photograph.
      const visibility = this.compassSprites.map(sprite => sprite.visible)
      for (const sprite of this.compassSprites) sprite.visible = false
      try {
        this.renderOnce(film.instantTarget)
      } finally {
        this.compassSprites.forEach((sprite, i) => { sprite.visible = visibility[i] })
      }
      film.add(this.renderer, share)
      this.exposureInstantsDone++
      added++
    } while (this.exposureInstantsDone < this.exposureInstants && performance.now() < until && added < atMost)
    // Back to the instant the recording is actually at, the last of the pose (see
    // ExposureSampling.windowEndingAt), EVERY time round: everything that ASKS the scene rather than drawing it — the shape occlusion raycasts, the decor distances behind
    // SceneElement's own size estimates, the hover picks — reads the scene graph where this leaves
    // it, and between two frames of this that reader is the observer moving their pointer.
    this.restateAt(instantAt, this.exposureInstants - 1)
    this.presentExposure()
    this.resolution.endDrawing()
    if (this.exposureInstantsDone < this.exposureInstants) {
      this.exposureFrameId = requestAnimationFrame(() => this.developExposure())
    }
  }

  /** Redisplay the existing film, then its compass captions, without sampling the scene again. */
  private presentExposure(): void {
    EYE_UNIFORMS.uRodShare.value = this.scatteredSky?.rodShare ?? 0
    // The film's overlay layer was cleared and added up with the rest: it is always read.
    EYE_UNIFORMS.uHasOverlay.value = 1
    EYE_UNIFORMS.uRelativeScale.value = this.relativeScale
    this.applyMedium()
    const gain = this.exposureInstants / this.exposureInstantsDone
    const ghosts = this.usableGhostPass()
    ghosts?.setFilmPrint(this.medium?.print, this.decorTime, this.camera.aspect, this.medium?.monochrome)
    if (ghosts && this.exposureAccumulation) ghosts.develop(this.renderer, this.exposureAccumulation.developed, this.ghostOptics, gain, this.sunBeyondPicture())
    else this.exposureAccumulation?.develop(this.renderer, gain)
    this.onMapSubjectBounds?.(this.exposureSubjectBounds)
    if (!this.compassSprites.some(sprite => sprite.visible)) return
    const overlay = new Scene()
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
    const size = COMPASS_SPRITE_SIZE / (COMPASS_PLACEMENT_RADIUS * Math.tan(COMPASS_REFERENCE_FOV_DEG * DEG_TO_RAD / 2))
    for (const sprite of this.compassSprites) {
      if (!sprite.visible) continue
      const direction = sprite.getWorldPosition(new Vector3()).sub(this.camera.position).normalize()
      const point = this.screenPointOf(direction)
      if (!point) continue
      // The temporary sprite borrows the caption material; it owns no GPU resource to dispose.
      const caption = new Sprite(sprite.material)
      caption.position.set(point.ndcX, point.ndcY, -1)
      caption.scale.set(size / this.camera.aspect, size, 1)
      overlay.add(caption)
    }
    const autoClear = this.renderer.autoClear
    this.renderer.autoClear = false
    try {
      this.renderer.render(overlay, camera)
    } finally {
      this.renderer.autoClear = autoClear
    }
  }

  onMapSubjectBounds?: (bounds: ReadonlyArray<{ x: number; y: number; width: number; height: number }>) => void
  private exposureSubjectBounds: Array<{ x: number; y: number; width: number; height: number }> = []

  /**
   * Nothing a reader is looking AT stands this close. Past it, the object is what the observer is
   * standing beside — and at Socorro that is Zamora's own patrol car, two and a half metres away,
   * whose box covers two and a half frames and therefore both corners at once. The map read that
   * as "the subject is everywhere" and hid itself for the whole account, coming back only at the
   * end when he had run from the car.
   */
  private static readonly MAP_SUBJECT_NEAREST_M = 8

  /** Project moving decor and vehicles as subjects, excluding scenery such as crop fields.
   * Exposure rendering collects these same boxes at each sampled instant, including both ends. */
  private mapSubjectBounds(): Array<{ x: number; y: number; width: number; height: number }> {
    const bounds: Array<{ x: number; y: number; width: number; height: number }> = []
    const box = new Box3()
    const direction = new Vector3()
    const forward = this.camera.getWorldDirection(new Vector3())
    // What moves: a decor object on a track, an aircraft or a vehicle — and every body of the
    // interpretation, which is the phenomenon itself in 3D (Socorro's craft went behind the map
    // before it was hidden, the map knowing only of the decor).
    const moving = this.decorObjects
      .filter(object => object.track?.length || object.kind === "aircraft" || object.kind === "vehicle")
      .map(object => this.decorGroups.get(object.id))
    const bodies = this.bodySystem.reflectors.map(reflector => reflector.holder)
    for (const group of [...moving, ...bodies]) {
      if (!group?.visible) continue
      box.setFromObject(group)
      if (box.isEmpty()) continue
      // See MAP_SUBJECT_NEAREST_M: the box's nearest point, so a long vehicle counts by the end
      // that is closest.
      if (box.distanceToPoint(this.camera.position) < SceneRenderer.MAP_SUBJECT_NEAREST_M) continue
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        direction.set(x, y, z).sub(this.camera.position).normalize()
        // Only what is in front of the eye. An eye's projection places even what is behind it,
        // far outside the picture and on every side at once: Masse's tractor, ninety metres behind
        // him, made a box wider than the whole frame, and the map hid itself for most of Valensole.
        if (direction.dot(forward) <= 0) continue
        const point = this.screenPointOf(direction)
        if (!point) continue
        const px = (point.ndcX + 1) / 2, py = (1 - point.ndcY) / 2
        left = Math.min(left, px); right = Math.max(right, px)
        top = Math.min(top, py); bottom = Math.max(bottom, py)
      }
      // What the picture shows of it: a subject beside the frame covers no corner of it.
      left = Math.max(left, 0); right = Math.min(right, 1)
      top = Math.max(top, 0); bottom = Math.min(bottom, 1)
      if (right >= left && bottom >= top) bounds.push({ x: left, y: top, width: right - left, height: bottom - top })
    }
    return bounds
  }

  /** Puts the scene into one instant of the pose without painting anything: restating it touches a
   * dozen setters, every one of which would otherwise paint a frame of its own — and one of them
   * asks for the whole pose again, which would recurse. */
  private restateAt(instantAt: (index: number) => void, instant: number): void {
    this.restatingExposure = true
    this.scatteredSky?.holdAdaptation(true)
    try {
      instantAt(instant)
    } finally {
      this.scatteredSky?.holdAdaptation(false)
      this.restatingExposure = false
    }
  }

  private cancelExposure(): void {
    if (this.exposureFrameId === null) return
    cancelAnimationFrame(this.exposureFrameId)
    this.exposureFrameId = null
  }

  /** The resampling pass, if this recording needs one AND its field is narrow enough for a single
   * rectilinear source to hold. A field too wide falls back to rendering straight to the canvas:
   * a frame that is merely projected like a camera is wrong in a way this project can name and
   * measure, where a frame with black corners is just broken. */
  /**
   * States the lens the scene is being drawn through — see DepthOfFieldPass.
   *
   * Undefined for an eye, which has no aperture in this project's model and whose depth of field is
   * not what a reconstruction of a SIGHTING turns on. Undefined too whenever the settings would
   * blur nothing anyway, so a scene never pays for a pass that cannot show.
   */
  setLensOptics(optics: { focalLengthMm: number; fNumber: number; focusDistance: number; frameHeightMm: number } | undefined): void {
    const was = this.lensOptics
    this.lensOptics = optics
    const changed =
      (was === undefined) !== (optics === undefined) ||
      (was &&
        optics &&
        (was.focalLengthMm !== optics.focalLengthMm ||
          was.fNumber !== optics.fNumber ||
          was.focusDistance !== optics.focusDistance ||
          was.frameHeightMm !== optics.frameHeightMm))
    if (!changed) return
    if (optics && this.depthOfFieldPass) {
      this.depthOfFieldPass.setLens(optics.focalLengthMm, optics.fNumber, optics.focusDistance, optics.frameHeightMm)
    }
    this.render()
  }

  /**
   * The eye as a lens, when it looks through a field narrow enough for a pinhole to draw it (see eyeAsLens): focused on what it watches,
   * far off, its pupil as wide as the light it is adapted to makes it, so that what is near (a cockpit's frame) is out of focus as it is
   * to an eye looking out past it. Moon & Spencer (1944): D = 4.9 − 3 tanh(0.4 log₁₀ L) mm; the reduced eye's 17 mm.
   */
  private eyeOptics(): { focalLengthMm: number; fNumber: number; focusDistance: number; frameHeightMm: number } | undefined {
    if (!this.eyeAsLens) return undefined
    const adapted = Math.max(1e-6, this.scatteredSky?.sceneAdaptation ?? 1000)
    const pupilMm = 4.9 - 3 * Math.tanh(0.4 * Math.log10(adapted))
    const focalLengthMm = SceneRenderer.EYE_FOCAL_MM
    return {
      focalLengthMm,
      fNumber: focalLengthMm / pupilMm,
      focusDistance: 0,
      frameHeightMm: 2 * focalLengthMm * Math.tan(this.camera.fov * DEG_TO_RAD / 2)
    }
  }

  /** The reduced eye's focal length, mm. */
  private static readonly EYE_FOCAL_MM = 17
  /** Up to this vertical field an eye's picture is drawn through a pinhole and its lens (see eyeOptics): the equidistant projection it
   * would otherwise be drawn in parts from it by under 0.3 % at the corners of 16:9. */
  private static readonly EYE_LENS_MAX_FOV_DEG = 20

  /** Whether the eye is drawn through its lens rather than resampled to an equidistant picture: a narrow field. */
  private get eyeAsLens(): boolean {
    return this.projectionKind === "equidistant" && !this.lensOptics && this.camera.fov <= SceneRenderer.EYE_LENS_MAX_FOV_DEG
  }

  private usableDepthOfFieldPass(): DepthOfFieldPass | undefined {
    const optics = this.lensOptics ?? this.eyeOptics()
    if (!optics) return undefined
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    const width = Math.max(1, Math.round(size.x))
    const height = Math.max(1, Math.round(size.y))
    if (!this.depthOfFieldPass) {
      this.depthOfFieldPass = new DepthOfFieldPass(width, height)
    }
    this.depthOfFieldPass.resize(width, height)
    this.depthOfFieldPass.setLens(optics.focalLengthMm, optics.fNumber, optics.focusDistance, optics.frameHeightMm)
    this.depthOfFieldPass.setAir(this.weather.visibilityKm !== undefined ? this.weather.visibilityKm * 1000 : undefined, this.camera.fov)
    return this.depthOfFieldPass
  }

  /**
   * States the ghosts the instrument's lens lays over its pictures, and the halos of what is on its glass (see LensGhosts.optics): none for
   * an eye, which then finishes its pictures as it always has.
   */
  setLensGhosts(optics: LensOptics): void {
    if (JSON.stringify(optics) === JSON.stringify(this.ghostOptics)) return
    this.ghostOptics = optics
    if (optics.ghosts.length === 0) {
      this.ghostPass?.dispose()
      this.ghostPass = undefined
    }
    this.render()
  }

  /**
   * The ghost of the lens under a point of the picture, and where the light that makes it is (see GhostPass.pickAt) — what a reader pointing
   * at a red disc in the sky is pointing at, and what it is the ghost of. None for an eye, or where no ghost shows.
   */
  /**
   * Whether the ghosts of the picture can be read back now round a point (see GhostPass.holdsPictureAt): when not, what a pick says of them
   * there is not known.
   */
  ghostsReadableAt(ndcX: number, ndcY: number): boolean {
    return this.ghostPass?.holdsPictureAt(this.renderer, ndcX, ndcY) ?? false
  }

  pickGhostAt(ndcX: number, ndcY: number): GhostHit | undefined {
    if (!this.ghostPass || !this.ghostOptics.ghosts.length) return undefined
    return this.ghostPass.pickAt(this.renderer, ndcX, ndcY, this.ghostOptics, EYE_UNIFORMS.uMediumExposure.value, this.sunBeyondPicture())
  }

  /** Whether a drop on the glass the picture is taken through is under a point of it (see GhostPass.dropAt): what then stands between the
   * pointer and everything of the scene, deforming it. */
  pickDropAt(ndcX: number, ndcY: number): boolean {
    if (!this.ghostPass || (this.ghostOptics.impacts <= 0 && this.ghostOptics.drops <= 0)) return false
    return this.ghostPass.dropAt(this.renderer, ndcX, ndcY) > 0.5
  }

  private usableGhostPass(): GhostPass | undefined {
    // A thermal camera's ghosts are of its own (its optics' narcissus, the hot spot in the middle of PURSUE's pictures), not modelled.
    if (!this.ghostOptics?.ghosts.length || this.medium?.thermal) return undefined
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    if (!this.ghostPass) this.ghostPass = new GhostPass(size.x, size.y)
    else this.ghostPass.resize(size.x, size.y)
    return this.ghostPass
  }

  private usableFinishPass(): FinishPass {
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    if (!this.finishPass) this.finishPass = new FinishPass(size.x, size.y)
    else this.finishPass.resize(size.x, size.y)
    return this.finishPass
  }

  /** The thermal camera's pass (see ThermalPass), loaded the first time a recording's instrument is a thermal one. */
  private thermalPass?: import("./ThermalPass.js").ThermalPass
  private thermalPassLoading?: Promise<void>
  /** What each object that does not move is in a thermal picture (see thermalRoleOf): kept, since the decor's heights never change. */
  private thermalRoles = new WeakMap<Object3D, import("./ThermalPass.js").ThermalRole>()
  private thermalRolesKey = ""

  /**
   * Draws the frame as a thermal camera records it (see ThermalPass). Until the pass's chunk has arrived, the frame is left black: what a
   * thermal camera shows is no part of the visible frame, which would flash for nothing.
   */
  private renderThermal(medium: ThermalMedium, stated: ThermalDisplay | undefined, overlays?: (camera?: PerspectiveCamera) => void): void {
    if (!this.thermalPass) {
      this.thermalPassLoading ??= import("./ThermalPass.js").then(({ ThermalPass }) => {
        const size = this.renderer.getDrawingBufferSize(new Vector2())
        this.thermalPass = new ThermalPass(size.x, size.y)
        this.render()
      })
      this.renderer.setRenderTarget(null)
      this.renderer.clear()
      return
    }
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    this.thermalPass.resize(size.x, size.y)
    const airC = this.weather.temperatureC ?? Thermal.DEFAULT_AIR_C
    const conditions = {
      surfaceAirK: airC + Thermal.ZERO_C_K,
      seaK: (this.weather.seaSurfaceTemperatureC ?? airC) + Thermal.ZERO_C_K,
      vapourGm3: this.weather.relativeHumidity !== undefined ? Thermal.vapourDensity(airC, this.weather.relativeHumidity) : Thermal.DEFAULT_VAPOUR_G_M3,
      seaLevelY: -this.siteElevationM,
      curveCentre: this.curveCentre(),
      sunDirection: this.thermalSun.copy(this.lastAstronomy ? SceneRenderer.directionOf(this.lastAstronomy.sun) : this.thermalSun.set(0, -1, 0)),
      sunAltitudeDeg: this.lastAstronomy?.sun.altitudeDeg ?? -90,
      cloudCover: this.weather.cloudCover,
      windMs: this.weather.windSpeed,
      dewPointC: Thermal.dewPointC(airC, this.weather.relativeHumidity ?? SceneRenderer.THERMAL_DEFAULT_HUMIDITY)
    }
    const key = `${conditions.surfaceAirK} ${conditions.seaK} ${conditions.seaLevelY}`
    if (key !== this.thermalRolesKey) {
      this.thermalRoles = new WeakMap()
      this.thermalRolesKey = key
    }
    this.thermalPass.render(this.renderer, this.scene, this.camera, medium, Thermal.displayOf(medium, stated, airC), conditions, object => this.thermalRoleOf(object, conditions),
      overlays ? () => overlays() : undefined)
  }


  /**
   * What `object` is in a thermal picture (see ThermalRole). Nothing of the sky's visible light (the stars, the sky's dome and glows, the
   * clouds as drawn for an eye, the lens's flare) is drawn: the pass draws its own sky and sea. The ground is the air's temperature at
   * the surface, and the sea where it lies under sea level; water is the sea's; a phenomenon's body, and everything else, the air's at its
   * own height, as anything left long in it is at night, unless it states its own (`userData.thermal`).
   */
  /** Whether an ancestor of `object` was found to be a surface (see thermalRoleOf), which it then is part of. */
  private thermalSurfaceAbove(object: Object3D): boolean {
    for (let parent = object.parent; parent; parent = parent.parent) {
      const role = this.thermalRoles.get(parent)
      if (role !== undefined && role !== "inherit") return true
    }
    return false
  }

  private thermalRoleOf(object: Object3D, conditions: import("./ThermalPass.js").ThermalConditions): import("./ThermalPass.js").ThermalRole {
    const stated = object.userData.thermal as import("./ThermalPass.js").ThermalRole | undefined
    if (stated) return stated
    const known = this.thermalRoles.get(object)
    if (known) return known
    let role: import("./ThermalPass.js").ThermalRole
    if (object === this.celestialGroup || object === this.lensFlare?.mesh || object === this.cloudMesh || object === this.cirrusMesh
      || this.layeredClouds?.meshes.includes(object as Mesh)) role = "hidden"
    else if (object === this.groundMesh || object === this.terrainMesh || object === this.farRing?.mesh || object === this.lookPatch?.mesh) {
      role = { temperatureK: conditions.surfaceAirK, emissivity: SceneRenderer.GROUND_EMISSIVITY, ground: true, balance: Thermal.MATERIALS.ground } as import("./ThermalPass.js").ThermalGround
    } else if (object === this.cropSystem?.group) {
      role = { temperatureK: conditions.surfaceAirK, emissivity: Thermal.DEFAULT_EMISSIVITY, balance: Thermal.MATERIALS.leaves }
    } else if (object === this.waterSystem?.group) role = { temperatureK: conditions.seaK, emissivity: 1, water: true }
    // A body moves: the air it is in is read where it is at each frame (see ThermalPass).
    else if (object === this.bodySystem.group) role = "in-air"
    // What the decor is made of, at the air's temperature where it stands, moved by the Sun and the sky (see Thermal.surfaceExcessK).
    else if (object === this.roadSystem.group || object.userData.decorKind !== undefined) {
      role = {
        temperatureK: Thermal.airTemperatureK(conditions.surfaceAirK, object.matrixWorld.elements[13] - conditions.seaLevelY),
        emissivity: Thermal.DEFAULT_EMISSIVITY,
        balance: object === this.roadSystem.group ? Thermal.MATERIALS.asphalt : SceneRenderer.thermalMaterialOf(object.userData.decorKind as string)
      }
    }
    // Under something that has a surface already: that surface (a building's walls, a road's markings).
    else if (this.thermalSurfaceAbove(object)) role = "inherit"
    else if (!(object instanceof Mesh)) role = "inherit"
    else {
      role = {
        temperatureK: Thermal.airTemperatureK(conditions.surfaceAirK, object.matrixWorld.elements[13] - conditions.seaLevelY),
        emissivity: Thermal.DEFAULT_EMISSIVITY, balance: Thermal.MATERIALS.stone
      }
    }
    // Kept for the next frames, since none of it moves; the temperatures it holds are the weather's, so a new weather forgets them all.
    this.thermalRoles.set(object, role)
    return role
  }

  /** Sand, soil, a field: nearly black in the thermal infrared (0.9 to 0.95). */
  static readonly GROUND_EMISSIVITY = 0.93

  /** The relative humidity a thermal scene's sky is drawn with when its weather states none (a temperate 75%). */
  static readonly THERMAL_DEFAULT_HUMIDITY = 0.75

  private readonly thermalSun = new Vector3()

  /** What each kind of decor is made of, to a thermal camera (see Thermal.MATERIALS). */
  private static thermalMaterialOf(kind: string | undefined): import("../engine/instrument/Thermal.js").SurfaceBalance {
    switch (kind) {
      case "tree": case "shrub": case "crop": return Thermal.MATERIALS.leaves
      case "wall": case "terrace": case "bridge": case "mound": return Thermal.MATERIALS.stone
      case "streetlight": case "lamp": case "trafficlight": case "roadsign": case "wire": case "entity": return Thermal.MATERIALS.metal
      case "crossing": return Thermal.MATERIALS.asphalt
      default: return Thermal.MATERIALS.building
    }
  }

  private usableEquidistantPass(): EquidistantProjectionPass | undefined {
    if (!this.resampled) return undefined
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    if (!this.equidistantPass) this.equidistantPass = new EquidistantProjectionPass(size.x, size.y)
    else this.equidistantPass.resize(size.x, size.y)
    this.equidistantPass.kind = this.projectionKind === "cylindrical" ? "cylindrical" : "equidistant"
    return this.equidistantPass
  }

  /** Whether the picture is resampled from a pinhole render rather than drawn through one: an eye's beyond its lens's field, or a curved
   * screen's (see EquidistantProjectionPass). */
  private get resampled(): boolean {
    return this.projectionKind === "cylindrical" || (this.projectionKind === "equidistant" && !this.eyeAsLens)
  }

  /**
   * Points `raycaster` at whatever the viewer sees at this point of the image — every hit-test in
   * this class goes through it (occlusion, decor distances, and the two hover picks).
   *
   * three.js's own setFromCamera reads a point through the pinhole camera, which is right only when
   * that is also what the viewer is looking at. Under the eye's projection the visible image is a
   * resampling of a wider render, so the same point stands for a different direction — and a
   * hit-test that skipped this would test the wrong part of the scene, silently, and only
   * noticeably towards the frame's edges.
   */
  private aimAtScreenPoint(raycaster: Raycaster, ndcX: number, ndcY: number): void {
    this.aimStraightAtScreenPoint(raycaster, ndcX, ndcY)
    // The pointer's ray, and only it, goes on through a mirror (see MirrorSystem.reflect), unless the cabin stands in front of the glass.
    // Where a phenomenon is drawn and what hides it are what the eye sees straight, never what it sees in a mirror.
    if (raycaster === this.raycaster && this.mirrors.any) {
      this.mirrors.reflect(raycaster, distance => {
        const cabin = SceneRenderer.firstSolid(raycaster.intersectObjects(this.cabinGroups, true))
        return !cabin || cabin.distance >= distance - 1e-3 || this.mirrors.isMirror(cabin.object)
      })
    }
  }

  private aimStraightAtScreenPoint(raycaster: Raycaster, ndcX: number, ndcY: number): void {
    const pass = this.resampled ? this.equidistantPass : undefined
    const direction = pass?.directionFor(ndcX, ndcY, this.camera.fov)
    if (!pass || !direction) {
      raycaster.setFromCamera(new Vector2(ndcX, ndcY), this.camera)
      return
    }
    this.camera.updateMatrixWorld()
    raycaster.ray.origin.setFromMatrixPosition(this.camera.matrixWorld)
    raycaster.ray.direction.set(direction.x, direction.y, direction.z).applyQuaternion(this.camera.quaternion).normalize()
    // Setting the ray by hand skips what setFromCamera would also have done: name the camera. A
    // Sprite cannot be raycast without it — it has no fixed orientation of its own, so three needs
    // the camera to know which way the sprite is facing — and pickBodyAt tests against sprites,
    // which made it throw on every single pointer move over the canvas, taking the hover tooltip
    // down with it.
    raycaster.camera = this.camera
  }

  pickCloudAt(ndcX: number, ndcY: number) {
    return this.layeredClouds?.pickInstance(this.cloudDirectionAt(ndcX, ndcY))
  }

  cloudDirectionAt(ndcX: number, ndcY: number): Vector3 {
    return this.directionAtScreenPoint(ndcX, ndcY, new Vector3())
  }

  /** The world direction a point of the visible image stands for — aimAtScreenPoint's own answer,
   * as a vector rather than a ray, for what has to be PUT there rather than tested there (see
   * PhenomenonSystem.place). */
  private directionAtScreenPoint(ndcX: number, ndcY: number, into: Vector3): Vector3 {
    this.aimAtScreenPoint(this.ufoOcclusionRaycaster, ndcX, ndcY)
    return into.copy(this.ufoOcclusionRaycaster.ray.direction)
  }

  /**
   * The point of the visible image a world direction lands on, under whichever projection the
   * instrument declares — the inverse of directionAtScreenPoint — or undefined for a direction
   * behind the camera. Beyond ±1 the direction is outside the frame.
   *
   * What a shape that states its own direction (BaseShape.aim) is tested against the decor at: the
   * pixel the overlay kept for it is clamped far off the canvas once the observer turns their back,
   * and a ray through a pixel a hundred thousand wide lands anywhere at all.
   */
  screenPointOf(direction: Vector3): { ndcX: number; ndcY: number } | undefined {
    this.camera.updateMatrixWorld()
    const local = this.screenPointScratch.copy(direction).applyQuaternion(this.screenPointQuaternion.copy(this.camera.quaternion).invert())
    const size = this.renderer.getDrawingBufferSize(this.screenPointSize)
    const aspect = size.x / Math.max(size.y, 1)
    // An eye's picture can hold what is beside and even behind the axis, once its field is wide
    // enough to be drawn through the cube; only a pinhole's cannot.
    return this.screenPointIn(local, this.camera.fov, aspect)
  }

  /** Where a direction in the camera's own frame lands on the picture, for a vertical field of `fovDeg` (see screenPointOf). */
  private screenPointIn(local: Vector3, fovDeg: number, aspect: number): { ndcX: number; ndcY: number } | undefined {
    if (this.resampled && this.equidistantPass) {
      return EquidistantProjectionPass.ndcFor(local, fovDeg, aspect, this.equidistantPass.kind)
    }
    if (local.z >= 0) return undefined
    const tanHalf = Math.tan((fovDeg / 2) * DEG_TO_RAD)
    return { ndcX: local.x / -local.z / (aspect * tanHalf), ndcY: local.y / -local.z / tanHalf }
  }

  private readonly screenPointScratch = new Vector3()
  private readonly screenPointQuaternion = new Quaternion()
  private readonly screenPointSize = new Vector2()

  /** Projects the Sun's real world position (see setBodyMesh's "sun" branch) to screen space for
   * the lens flare, every render() call — not just on setAstronomy ticks, since the camera itself
   * can turn independent of astronomy (see setObserverPose) and the flare must track wherever the
   * Sun actually sits on screen right now. A no-op whenever the flare hasn't been built yet
   * (this.lensFlare undefined, i.e. the Sun has never been visible this session). Explicitly
   * refreshes the camera's own world matrices first: they're otherwise only guaranteed current
   * *during* renderer.render() itself, which runs after this. */
  private updateLensFlarePosition(): void {
    const flare = this.lensFlare
    if (!flare) return
    if (!this.sunVisible) {
      flare.mesh.visible = false
      return
    }
    this.camera.updateMatrixWorld()
    this.lensFlareScratch.copy(this.sunWorldPosition).applyMatrix4(this.camera.matrixWorldInverse)
    if (this.lensFlareScratch.z > 0) {
      // Behind the camera (a perspective camera looks down its own local -Z) — projecting would
      // give a meaningless mirrored screen position.
      flare.mesh.visible = false
      return
    }
    // The flare mesh is a screen-space overlay (depthTest:false, see LensFlareEffect.ts's own doc
    // comment on why — its geometry has no meaningful 3D depth of its own) so the GPU's own z-buffer
    // can never hide it behind the ground/terrain/decor the way it does for the Sun's small disc
    // mesh above. Raycasting the disc by hand is what makes the dazzle actually go behind the
    // horizon or a building — and asking for a FRACTION rather than a yes is what makes it go
    // rather than being cut.
    const unhidden = this.sunVisibleFraction()
    if (unhidden <= 0) {
      flare.mesh.visible = false
      return
    }
    flare.mesh.visible = true
    this.sunUnhiddenFraction = unhidden
    this.applyDazzleStrength()
    const projected = this.lensFlareScratch.copy(this.sunWorldPosition).project(this.camera)
    flare.uniforms.uLensPosition.value.set(projected.x, projected.y)
    const width = this.renderer.domElement.width
    const height = this.renderer.domElement.height
    flare.uniforms.uResolution.value.set(width, height)
    // The camera's field AS IT STANDS RIGHT NOW, which is not the recording's own: an equidistant
    // recording renders through a deliberately widened camera and resamples afterwards (see
    // EquidistantProjectionPass), and this runs from inside that widened pass. Reading the
    // recording's field here instead put the dazzle's angles out by half.
    flare.uniforms.uTanHalfFov.value = Math.tan((this.camera.fov * Math.PI) / 360)
  }

  /**
   * The Sun as a light the picture cannot hold (see BrightSource): its disc is drawn at the most a pixel takes (BRIGHTEST_RELATIVE), less
   * than half of what it is on a clear day, and its ghosts, made from the picture's light, carried only what was drawn. What is beyond
   * that most, over its disc, is given back to them, as the
   * same ghosts (see BrightSource). A Sun out of the picture still strikes the glass, as much as the lens lets it in (see
   * LensGhosts.offFrameShare). Undefined when the Sun is behind the camera, or hidden, or no brighter than a pixel holds — the only light
   * that ever is.
   */
  private sunBeyondPicture(): BrightSource | undefined {
    const flare = this.lensFlare
    if (!flare || !flare.mesh.visible) return undefined
    const excess = this.sunDiscRadiance.map(light => Math.max(0, light - SceneRenderer.BRIGHTEST_RELATIVE) * this.sunUnhiddenFraction)
    if (excess[1] <= 0) return undefined
    // Its disc's radius as a share of the picture's height: its angle through the camera's own field.
    const radius = Math.tan(flare.uniforms.uSourceRadiusDeg.value * Math.PI / 180) / flare.uniforms.uTanHalfFov.value / 2
    const area = Math.PI * radius * radius
    const position = flare.uniforms.uLensPosition.value
    const tanHalfFov = flare.uniforms.uTanHalfFov.value
    const aspect = this.camera.aspect
    const share = LensGhosts.offFrameShare(
      Math.atan(Math.hypot(position.x * aspect, position.y) * tanHalfFov) * 180 / Math.PI,
      Math.atan(Math.hypot(aspect, 1) * tanHalfFov) * 180 / Math.PI,
      this.ghostOptics.reachDeg
    )
    if (share <= 0) return undefined
    return { x: position.x, y: position.y, radius, flux: [excess[0] * area * share, excess[1] * area * share, excess[2] * area * share] }
  }

  /**
   * The Sun's dazzle on a picture drawn through the cube: placed where the equidistant picture puts
   * the Sun, its angles read equidistantly, drawn alone into the resampled target.
   *
   * Not optional decoration. The dazzle IS the Sun a reader sees — the disc under it is a true-scale
   * half degree — and leaving it off the faces, as the cube's first version did, took the Sun out of
   * the middle of its own halo.
   */
  private renderDazzleOnResample(): void {
    const flare = this.lensFlare
    if (!flare || !this.sunVisible) return
    const unhidden = this.sunVisibleFraction()
    if (unhidden <= 0) return
    this.sunUnhiddenFraction = unhidden
    this.applyDazzleStrength()
    const point = this.screenPointOf(this.lensFlareScratch.copy(this.sunWorldPosition).sub(this.camera.position).normalize())
    if (!point) return
    const size = this.renderer.getDrawingBufferSize(this.screenPointSize)
    flare.uniforms.uLensPosition.value.set(point.ndcX, point.ndcY)
    flare.uniforms.uResolution.value.set(size.x, size.y)
    flare.uniforms.uEquidistant.value = this.projectionKind === "cylindrical" ? 2 : 1
    flare.uniforms.uHalfFovRad.value = (this.camera.fov * Math.PI) / 360
    const tanHalfFov = flare.uniforms.uTanHalfFov.value
    flare.uniforms.uTanHalfFov.value = Math.tan((this.camera.fov * Math.PI) / 360)
    const autoClear = this.renderer.autoClear
    this.renderer.autoClear = false
    flare.mesh.visible = true
    flare.mesh.layers.enable(DAZZLE_LAYER)
    this.camera.layers.set(DAZZLE_LAYER)
    this.renderer.render(this.scene, this.camera)
    this.camera.layers.set(0)
    flare.mesh.visible = false
    flare.uniforms.uEquidistant.value = 0
    flare.uniforms.uTanHalfFov.value = tanHalfFov
    this.renderer.autoClear = autoClear
  }

  /** True when the ground/terrain/decor sits between the camera and the Sun's real world
   * position — see updateLensFlarePosition's own doc comment for why this manual check exists at
   * all (the flare mesh it gates skips the z-buffer entirely). Cheap: a handful of occluder
   * objects (groundMesh always, terrainMesh once loaded, a few decor groups at most), one ray. */
  /**
   * What fraction of the Sun's disc the ground, the terrain or a building is standing in front of.
   *
   * A yes-or-no answer put the dazzle out in one frame the moment the Sun's CENTRE crossed a
   * horizon it takes two minutes to sink behind, and a reader saw exactly that: the light being cut
   * rather than going out. The Sun is half a degree wide and its edge sets before its middle does,
   * so the honest answer is a fraction — sampled across the disc, which is also what makes a
   * rooftop edge slice the dazzle down instead of switching it off.
   */
  private sunVisibleFraction(): number {
    // The scene's own matrices, not just the camera's. This runs BEFORE renderer.render(), which is
    // what normally refreshes them, so every decor object tested would otherwise be where it was on
    // the PREVIOUS frame — fine while nothing moves, and wrong exactly while something does. The
    // ground and the terrain are re-anchored under a moving observer every tick (see
    // updateDecorAnchoring), so during a drag this was raycasting against a world one frame out of
    // date. Once for all the samples: a walk of the whole scene is not free either.
    const decor = this.occludingDecor()
    let visible = 0
    for (const sample of SUN_DISC_SAMPLES) {
      if (!this.isOccludedToward(this.sunWorldPosition, sample[0], sample[1], decor)) visible++
    }
    return visible / SUN_DISC_SAMPLES.length
  }

  /**
   * The decor a ray may be asked about, which is all of it except a cultivated field.
   *
   * A field is excluded on two counts, and the second is what makes it a rule rather than a
   * shortcut. It cannot hide anything anyone is looking at: it is ground cover a third of a metre
   * tall, and a observer's eye, the Sun, and every phenomenon this project reconstructs are above it.
   * And it is enormous — one patch is ten thousand triangles, a field is ninety of them, and this is
   * asked nine times a frame for the Sun's own disc alone. Masse's field cost 2.4 ms a frame of
   * being asked a question whose answer is always no.
   */
  private raycastableDecor(): Object3D[] {
    const groups: Object3D[] = []
    for (const object of this.decorObjects) {
      if (object.kind === "crop") continue
      const group = this.decorGroups.get(object.id)
      if (group && !group.userData.underPlaceMesh) groups.push(group)
    }
    return groups
  }

  private occludingDecor(): Object3D[] {
    const decor = this.raycastableDecor()
    if (decor.length) {
      this.scene.updateMatrixWorld()
      this.occluders.reset()
    }
    return this.cabinMask.any ? decor.filter(group => !this.cabinGroups.includes(group)) : decor
  }

  /**
   * Whether the ground, the terrain or the decor stands between the eye and `target` (world), or a point of a disc round it `offsetRightDeg`
   * and `offsetUpDeg` across the line of sight. Glass is looked through, not at: the windscreen of the van the eye is in hides nothing.
   */
  private isOccludedToward(target: Vector3, offsetRightDeg: number, offsetUpDeg: number, decor: Object3D[]): boolean {
    if (!this.groundMesh && !this.terrainMesh && !this.placeMeshShown && !this.cabinMask.any && decor.length === 0) return false
    const direction = this.sunOcclusionDirectionScratch.copy(target).sub(this.camera.position)
    const distanceToSun = direction.length()
    direction.normalize()
    if (offsetRightDeg !== 0 || offsetUpDeg !== 0) {
      // A point of the disc's rim rather than its centre: nudged across the line of sight by its own
      // angular radius, which is all "the edge of the Sun" means.
      const toRadians = Math.PI / 180
      const right = this.sunOcclusionRightScratch.set(direction.z, 0, -direction.x)
      if (right.lengthSq() < 1e-9) right.set(1, 0, 0)
      right.normalize()
      const up = this.sunOcclusionUpScratch.crossVectors(right, direction).normalize()
      direction
        .addScaledVector(right, offsetRightDeg * toRadians)
        .addScaledVector(up, offsetUpDeg * toRadians)
        .normalize()
    }
    // The ground by its own height grid (see groundBlocks); only the decor, a few boxes and models,
    // is worth a real raycast. Matrices are refreshed by the caller, see sunVisibleFraction.
    if (this.groundBlocks(this.camera.position, direction, distanceToSun)) return true
    // The place's own mesh, its trees and roofs, when it is drawn instead of the relief (see setPlaceMesh).
    if (this.placeMeshBlocks(this.camera.position, direction, distanceToSun)) return true
    // The cabin the eye is in by its silhouette (see CabinMask), the rest of the decor by a ray.
    if (this.cabinMask.hides(direction)) return true
    if (decor.length === 0) return false
    this.sunOcclusionRaycaster.set(this.camera.position, direction)
    const around = this.occluders.along(decor, this.sunOcclusionRaycaster.ray)
    const hit = this.sunOcclusionRaycaster.intersectObjects(around, true).find(each => !((each.object as Mesh).material instanceof GlassMaterial))
    return hit !== undefined && hit.distance < distanceToSun
  }

  /**
   * Dims each veil in the eye (see Veil) by how much of its source the decor and the ground leave in sight, as the Sun's dazzle is (see
   * sunVisibleFraction). The veils are drawn over everything, with no depth: without this the Moon's glare shone through the roof of the van
   * the observer was driving, its disc hidden and its halo not. Asked again whenever the world has changed (see sceneVersion), since what
   * hides a source is what moves: the eye, the van. Not for a turn of the view alone (see turningView), which moves none of them: twenty
   * rays walked over the relief at every frame of a drag round Silly's sky, seven milliseconds each, for shares that were the same.
   */
  private hideVeilsBehindDecor(): void {
    this.cabinMask.update(this.renderer, this.cabinGroups[0], this.camera.position)
    if (this.veilsVersion === this.sceneVersion) return
    this.veilsVersion = this.sceneVersion
    let decor: Object3D[] | undefined
    for (const veil of this.glareSprites.values()) {
      if (!veil.mesh.visible) continue
      decor ??= this.occludingDecor()
      const target = veil.mesh.getWorldPosition(this.veilTargetScratch)
      const radiusDeg = veil.mesh.material.uniforms.uSourceDeg.value as number
      // The disc's centre and four points of its rim, or its centre alone for a point.
      const samples = radiusDeg > 0.05 ? SceneRenderer.VEIL_SAMPLES : SceneRenderer.VEIL_SAMPLES.slice(0, 1)
      let seen = 0
      for (const [right, up] of samples) if (!this.isOccludedToward(target, right * radiusDeg, up * radiusDeg, decor)) seen++
      veil.share = seen / samples.length
    }
  }

  private static readonly VEIL_SAMPLES: readonly [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
  /** The world's version the veils' shares were last read at: see hideVeilsBehindDecor. */
  private veilsVersion = -1
  /** What the cabin the eye is in hides of the sky — see CabinMask. */
  private readonly cabinMask = new CabinMask()
  private readonly veilTargetScratch = new Vector3()

  /**
   * Whether the ground — the flat disc, or the relief patch — stands between `origin` and the
   * point `maxDistance` away along `direction`.
   *
   * Not a mesh raycast. The disc is a plane, so it answers exactly; the relief is a height grid
   * (see groundYOfPatch), so the ray is walked across the patch half a cell at a time and compared
   * with the ground under each step — a few hundred lookups, where the raycast tested each of the
   * patch's eight thousand triangles. Nine rays per frame for the Sun's disc alone (see
   * sunVisibleFraction) made that a third of the main thread on the Socorro demo. What a walk can
   * miss is a ridge thinner than half a cell between two steps, which no thirty-metre relief has.
   */
  private groundBlocks(origin: Vector3, direction: Vector3, maxDistance: number, minDistance = 0): boolean {
    const disc = this.groundMesh
    if (disc && direction.y < 0) {
      const t = (disc.position.y - origin.y) / direction.y
      if (t > minDistance && t < maxDistance) {
        const x = origin.x + direction.x * t - disc.position.x
        const z = origin.z + direction.z * t - disc.position.z
        if (Math.hypot(x, z) <= this.groundRadius) return true
      }
    }
    const terrain = this.terrainMesh
    if (!terrain) return false
    const position = RailwayCuttings.sourcePosition(terrain)
    const side = Math.round(Math.sqrt(position.count))
    if (side < 2 || side * side !== position.count) return false
    const xs = [terrain.position.x + position.getX(0), terrain.position.x + position.getX(side - 1)]
    const zs = [terrain.position.z + position.getZ(0), terrain.position.z + position.getZ((side - 1) * side)]
    const cellM = Math.min(Math.abs(xs[1] - xs[0]), Math.abs(zs[1] - zs[0])) / (side - 1)
    if (!(cellM > 0)) return false
    // Only the stretch of the ray above the patch's footprint can meet it.
    let from = minDistance
    let to = maxDistance
    for (const [o, d, bounds] of [[origin.x, direction.x, xs], [origin.z, direction.z, zs]] as const) {
      const low = Math.min(bounds[0], bounds[1])
      const high = Math.max(bounds[0], bounds[1])
      if (Math.abs(d) < 1e-12) {
        if (o < low || o > high) return false
        continue
      }
      const t0 = (low - o) / d
      const t1 = (high - o) / d
      from = Math.max(from, Math.min(t0, t1))
      to = Math.min(to, Math.max(t0, t1))
    }
    if (!(to > from)) return false
    const horizontal = Math.hypot(direction.x, direction.z)
    const steps = Math.min(4096, Math.max(8, Math.ceil(((to - from) * horizontal) / (cellM / 2))))
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps
      const x = origin.x + direction.x * t
      const y = origin.y + direction.y * t
      const z = origin.z + direction.z * t
      if (y <= this.groundYUnder(x, z)) return true
    }
    return false
  }

  /**
   * Stands the observer's own phenomena in the scene — see PhenomenonSystem for what a plane there
   * asserts and does not, and PhenomenonDepth for where its distance comes from.
   *
   * Placed at render time and not here: where a pixel looks depends on the instrument's projection
   * pass, which is built by the frame that first needs it (see renderOnce).
   */
  setPhenomena(placed: PlacedPhenomenon[], frame: PhenomenonFrame): void {
    this.phenomena.set(placed, frame)
  }

  /**
   * How far the decor stands along the exact line of sight to this screen point, split by which
   * side of the shape each piece of it is on — the raw material of the only distance statement a
   * account can make.
   *
   * A recording holds no distance (see BaseShape.angular). What it can hold is a relationship the
   * observer actually saw: the object passed BEHIND that hangar, or in FRONT of that tree. Since
   * the decor's own position is known (DecorObject.eastM/northM, built into real geometry here),
   * each such crossing turns into an inequality — at least this far, or at most that far — and
   * that is the entire basis on which meters are ever attached to an object (see SizeEstimate).
   *
   * `behindM` is the LARGEST such floor and `inFrontM` the SMALLEST such ceiling, since every
   * crossing constrains the same object and the tightest one wins. Both read the NEAREST face of
   * each piece of decor, which is exact for a ceiling and deliberately conservative for a floor:
   * something beyond a hangar is beyond its far wall too, but claiming only the near one can never
   * be wrong.
   *
   * Which side a crossing is on is NOT geometry's to decide — it is DecorObject.occludesSourceIds,
   * i.e. what the observer reported, for exactly the reasons that field's own comment gives. Decor
   * this shape is not listed as hidden by, but whose silhouette it crosses, is decor it passed in
   * front of.
   */
  decorDistancesAt(ndcX: number, ndcY: number, sourceId: string): DecorDistances {
    this.aimAtScreenPoint(this.ufoOcclusionRaycaster, ndcX, ndcY)
    this.ufoOcclusionRaycaster.near = UFO_OCCLUSION_MIN_DISTANCE_M
    let behindM: number | undefined
    let inFrontM: number | undefined
    let behindId: string | undefined
    let inFrontId: string | undefined
    for (const object of this.decorObjects) {
      if (object.kind === "crop") continue
      const group = this.decorGroups.get(object.id)
      if (!group || group.userData.underPlaceMesh) continue
      // Only what hides a phenomenon in the picture too (see markDecorDepth): a cockpit's window panes are the
      // nearest thing on every ray through them, and counting them put a phenomenon seen THROUGH the glass in
      // front of the pillar beside it.
      const hit = this.ufoOcclusionRaycaster.intersectObject(group, true).find(candidate => SceneRenderer.isSolidSurface(candidate.object))
      if (!hit) continue
      if (object.occludesSourceIds?.includes(sourceId)) {
        if (behindM === undefined || hit.distance > behindM) {
          behindM = hit.distance
          behindId = object.id
        }
      } else if (inFrontM === undefined || hit.distance < inFrontM) {
        inFrontM = hit.distance
        inFrontId = object.id
      }
    }
    return { behindM, inFrontM, behindId, inFrontId }
  }



  /** Finds which celestial body (if any) sits under normalized device coordinates (each in
   * [-1,1], of the VISIBLE image — see aimAtScreenPoint, which is what turns that into a direction
   * under whichever projection the recording's instrument declares) — for hover/click identification, not
   * anything that changes rendering. Tests the pointer's direction against each body's drawn disc, with the
   * room BODY_HOVER_REACH_FIELD_FRACTION gives (see nearestBody). Returns the same key setBodyMesh/setMoonMesh
   * were called with (e.g. "sun", "moon", "Venus"). */
  pickBodyAt(ndcX: number, ndcY: number): string | undefined {
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const origin = this.raycaster.ray.origin
    const aim = this.raycaster.ray.direction
    const reachRad = (BODY_HOVER_REACH_FIELD_FRACTION * this.camera.fov * Math.PI) / 180
    const bodies = [...this.hitAreas.entries()].map(([key, sprite]) => {
      const toBody = sprite.getWorldPosition(new Vector3()).sub(origin)
      return { key, direction: toBody.clone().normalize(), radiusRad: Math.atan2(sprite.scale.x / 2, toBody.length()) }
    })
    // An eclipse has its own discs, which the two bodies' do not tell apart (see sunOrMoonAt).
    const eclipse = this.eclipseDiscs
    const sunAndMoon = eclipse
      ? [{ key: "sun", direction: eclipse.sun, radiusRad: eclipse.sunRadiusRad }, { key: "moon", direction: eclipse.moon, radiusRad: eclipse.moonRadiusRad, inFront: true }]
      : []
    const key = SceneRenderer.nearestBody(aim, [...bodies.filter(body => !eclipse || (body.key !== "sun" && body.key !== "moon")), ...sunAndMoon], reachRad)
    if (!key) return undefined
    // Bodies are built down to four degrees below the horizon, where the ground already hides
    // them — see groundHides.
    return this.groundHides(ndcX, ndcY) ? undefined : key
  }

  /**
   * The optical feature of the ice display (a ring, a sundog, an arc) under a point of the visible image, if the
   * display is up and has light there — what a hover tooltip names. The ground hides it like it hides a star.
   */
  pickOpticsAt(ndcX: number, ndcY: number): OpticsFeature | undefined {
    if (!this.iceHalos) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const feature = this.iceHalos.featureAt(this.raycaster.ray.direction)
    return feature && !this.groundHides(ndcX, ndcY) ? feature : undefined
  }

  /**
   * Which body the pointer is on or nearest to: the one it is inside of, and failing that the one whose
   * edge it is nearest to, if within `reachRad` of it. Inside takes precedence over near, and where two discs
   * both hold the pointer the one `inFront` wins (the Moon over the Sun it covers), else the smaller (a
   * planet against the Sun's disc).
   */
  static nearestBody(aim: Vector3, bodies: readonly { key: string; direction: Vector3; radiusRad: number; inFront?: boolean }[], reachRad: number): string | undefined {
    let best: string | undefined
    let bestEdge = Infinity
    let bestRadius = Infinity
    let bestFront = false
    for (const body of bodies) {
      const edge = Math.acos(clamp(body.direction.dot(aim), -1, 1)) - body.radiusRad
      if (edge > reachRad) continue
      const inside = edge <= 0
      const bestInside = bestEdge <= 0
      const front = body.inFront === true
      const better = inside !== bestInside
        ? inside
        : inside ? (front !== bestFront ? front : body.radiusRad < bestRadius) : edge < bestEdge
      if (better) {
        best = body.key
        bestEdge = edge
        bestRadius = body.radiusRad
        bestFront = front
      }
    }
    return best
  }

  /**
   * Finds which of the interpretation's bodies (a craft, a being, a person) is under the pointer,
   * by its `id` — the nearest within a small angle of it, or nothing.
   *
   * An angular nearest for what is a few pixels across, as for a star, rather than a raycast on the mesh: a figure a hundred metres
   * off is impossible to point at exactly. What is wider than the pointer's reach is pointed at on its own mesh, through its empty
   * parts. And hidden by the decor in front of it, as it is hidden in the picture: a being behind a hedge is not what the pointer is over.
   */
  pickInterpretationBodyAt(ndcX: number, ndcY: number): string | undefined {
    const holders = this.bodySystem.group.children.filter(holder => holder.visible && holder.name.startsWith("body:"))
    if (holders.length === 0) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const aim = this.raycaster.ray.direction
    const origin = this.raycaster.ray.origin
    const fieldRad = (BODY_HOVER_FIELD_FRACTION * this.camera.fov * Math.PI) / 180
    const decor = [...this.decorGroups.values()]
    const blocker = decor.length > 0 ? SceneRenderer.firstSolid(this.raycaster.intersectObjects(decor, true))?.distance : undefined
    // Of the bodies the pointer is over, the smallest on screen: a being standing against a craft is
    // the being, when the pointer is over it, though the craft's own outline covers it too.
    let best: string | undefined
    let bestReach = Infinity
    const box = new Box3()
    const centre = new Vector3()
    for (const holder of holders) {
      box.setFromObject(holder)
      if (box.isEmpty()) continue
      box.getCenter(centre)
      const radiusM = box.getSize(new Vector3()).length() / 2
      const toBody = centre.clone().sub(origin)
      const distanceM = toBody.length()
      if (distanceM === 0 || toBody.dot(aim) <= 0) continue
      // Hidden: something of the decor is nearer along this very ray than the body's near side.
      if (blocker !== undefined && blocker < distanceM - radiusM) continue
      const angle = Math.acos(Math.min(1, toBody.normalize().dot(aim)))
      const size = Math.atan(radiusM / distanceM)
      // A body wider on the picture than the pointer's reach is pointed at where it IS: its box and the circle round it cover the empty
      // sky beside a triangle, which hid an aircraft standing behind it. A smaller one is a few pixels, and is found by nearness.
      if (size > fieldRad) {
        const hit = this.raycaster.intersectObject(holder, true)[0]
        if (!hit || (blocker !== undefined && blocker < hit.distance)) continue
      } else if (angle > fieldRad) continue
      if (size < bestReach) {
        bestReach = size
        best = holder.name.slice("body:".length)
      }
    }
    return best
  }

  /**
   * Finds which named star (if any) sits under normalized device coordinates — the nearest one
   * within STAR_HOVER_FIELD_FRACTION of the field, or nothing.
   *
   * An angular nearest-neighbour rather than a raycast, because there is nothing to raycast: the
   * sky is one Points cloud of up to 25 791 vertices, and giving each an invisible hit proxy the
   * way the six bodies have one is out of the question. Tested against the named list alone, which
   * is also what makes it cheap — and what makes the answer meaningful, since a star with no name
   * has nothing to tell a observer anyway.
   *
   * Returns the star and how high it stood, because a name alone identifies without explaining:
   * what makes a bright point a candidate for a misidentification is that it was low, or bright,
   * or both.
   */
  pickStarAt(ndcX: number, ndcY: number): { star: BrightStar; altitudeDeg: number } | undefined {
    if (this.namedStars.length === 0) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const aim = this.raycaster.ray.direction
    const thresholdCos = Math.cos((STAR_HOVER_FIELD_FRACTION * this.camera.fov * Math.PI) / 180)
    let best: { star: BrightStar; altitudeDeg: number } | undefined
    let bestCos = thresholdCos
    for (const candidate of this.namedStars) {
      const cos = candidate.direction.dot(aim)
      if (cos > bestCos) {
        bestCos = cos
        best = { star: candidate.star, altitudeDeg: candidate.altitudeDeg }
      }
    }
    return best && this.groundHides(ndcX, ndcY) ? undefined : best
  }

  /**
   * Whether the ground stands between the observer and whatever this screen point aims at.
   *
   * The hover tests are pure direction arithmetic — a star is picked by how close the pointer comes
   * to the direction it is DRAWN in, which says nothing about whether anything is in front of it.
   * The sky is built a little below the horizon on purpose (see BELOW_HORIZON_CUTOFF_DEG and
   * BODY_HIDE_BELOW_DEG), so a star at −1° or a Moon at −3° really is in the scene, really is
   * hidden behind the opaque ground, and really did answer to the pointer — naming, with its own
   * readout, a star nobody could see, "−1° above the horizon" and all.
   *
   * Raycasting the ground rather than testing an altitude, because the horizon is not a number
   * here: a real relief patch rises and falls, and a star two degrees up behind a hill is just as
   * unseeable as one below the flat horizon. Asking the geometry is the only answer that covers
   * both, and it is one cast, only once a candidate has been found.
   */
  private groundHides(ndcX: number, ndcY: number, distanceM = Infinity): boolean {
    if (!this.terrainMesh && !this.groundMesh && !this.placeMeshShown) return false
    this.aimAtScreenPoint(this.ufoOcclusionRaycaster, ndcX, ndcY)
    const ray = this.ufoOcclusionRaycaster.ray
    return this.groundBlocks(ray.origin, ray.direction, distanceM, UFO_OCCLUSION_MIN_DISTANCE_M)
      || this.placeMeshBlocks(ray.origin, ray.direction, distanceM, UFO_OCCLUSION_MIN_DISTANCE_M)
  }

  /** The surveys whose objects are not drawn while the place mesh is (see Sighting.placeMeshHides, setPlaceMeshHides). */
  private placeMeshHiddenSurveys: ReadonlySet<string> = new Set()

  /** Hides the objects of the surveys `surveys` while the place mesh is on screen (see Sighting.placeMeshHides). */
  setPlaceMeshHides(surveys: ReadonlySet<string>): void {
    const same = surveys.size === this.placeMeshHiddenSurveys.size && [...surveys].every(survey => this.placeMeshHiddenSurveys.has(survey))
    if (same) return
    this.placeMeshHiddenSurveys = surveys
    this.reanchorDecor()
  }

  private hiddenUnderPlaceMesh(object: DecorObject): boolean {
    return object.origin !== undefined && this.placeMeshShown && this.placeMeshHiddenSurveys.has(object.origin)
  }

  /** The decor placed again where it is, its visibility with it: what decides it changed without the observer moving. */
  private reanchorDecor(): void {
    if (this.decorCurrentPose) this.updateDecorAnchoring(this.decorReferencePose, this.decorCurrentPose, this.decorTime)
    this.render()
  }

  /** Whether the place mesh is on screen in the stead of the relief (see alignPlaceMesh). */
  private get placeMeshShown(): boolean {
    return this.placeMesh !== undefined && this.placeMeshAlignedAt !== undefined
  }

  /**
   * Whether the place mesh (see setPlaceMesh) stands between `origin` and the point `maxDistance` away along `direction`: a crown, a
   * roof, a hill of the photograph. Through the tiles' own hierarchy and the tree of boxes each tile is given (see MeshRaycast), so a
   * line visits a few tiles and a few dozen boxes in each.
   */
  private placeMeshBlocks(origin: Vector3, direction: Vector3, maxDistance: number, minDistance = 0): boolean {
    if (!this.placeMeshShown) return false
    const raycaster = this.placeMeshRaycaster
    raycaster.set(origin, direction)
    raycaster.near = minDistance
    raycaster.far = maxDistance
    return raycaster.intersectObject(this.placeMesh!.group, true).length > 0
  }

  /** Its own, for firstHitOnly: the nearest crossing is all an occlusion asks. */
  private readonly placeMeshRaycaster = Object.assign(new Raycaster(), { firstHitOnly: true })

  /** Finds which decor object (if any) sits under normalized device coordinates — same NDC
   * convention as pickBodyAt, for the editor's own right-click "view this observer's account"
   * menu (see SightingEditorElement.onContextMenu). Tests every real mesh recursively (decor has no
   * separate oversized hit-area sprite the way bodies do — its parts are already human-sized, not
   * a tiny true-to-scale astronomical disc needing a more forgiving target) and walks back up from
   * whichever part was actually hit (e.g. a building's own wall mesh) to the top-level group
   * stored in decorGroups, since that's what carries the DecorObject's own id. */
  /**
   * The rectangle a body of the interpretation covers on the picture, in normalised device
   * coordinates: its box's eight corners, each seen from the eye. Undefined when it is not on show,
   * or when a corner is where the picture cannot put it (behind a pinhole).
   */
  bodyScreenBox(id: string): { minX: number, minY: number, maxX: number, maxY: number } | undefined {
    const box = this.bodySystem.boxOf(id, this.bodyBoxScratch)
    if (!box) return undefined
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (let corner = 0; corner < 8; corner++) {
      const point = this.bodyCornerScratch.set(
        corner & 1 ? box.max.x : box.min.x, corner & 2 ? box.max.y : box.min.y, corner & 4 ? box.max.z : box.min.z)
      const ndc = this.screenPointOf(point.sub(this.camera.position).normalize())
      if (!ndc) return undefined
      minX = Math.min(minX, ndc.ndcX)
      maxX = Math.max(maxX, ndc.ndcX)
      minY = Math.min(minY, ndc.ndcY)
      maxY = Math.max(maxY, ndc.ndcY)
    }
    return { minX, minY, maxX, maxY }
  }
  private readonly bodyBoxScratch = new Box3()
  private readonly bodyCornerScratch = new Vector3()
  private readonly decorFrameScratch = new Matrix4()
  private readonly decorFaceCentreScratch = new Vector3()
  private readonly decorFaceNormalScratch = new Vector3()
  private readonly decorPartMatrix = new Matrix4()
  private readonly decorPartScratch = new Box3()

  /** Which of the interpretation's bodies stands under a point of the picture, by id — see
   * BodySystem.pick. */
  pickPlacedBodyAt(ndcX: number, ndcY: number): string | undefined {
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    return this.bodySystem.pick(this.raycaster)
  }

  /**
   * The rectangle a decor object covers on the picture, in the same normalised device coordinates as bodyScreenBox — what the editor
   * frames it with. Its box is its own, turned with it: the box of the world's axes round an aircraft heading south-east, seen from
   * 150 m, stood out of it by half its height above and below, and the frame grew and shrank by more than the aircraft as it was carried.
   * Undefined when any corner of its box is behind the eye.
   */
  decorScreenBox(id: string): { minX: number, minY: number, maxX: number, maxY: number } | undefined {
    const group = this.decorGroups.get(id)
    const box = group && this.decorOwnBox(group)
    if (!group || !box) return undefined
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (let corner = 0; corner < 8; corner++) {
      const point = this.bodyCornerScratch.set(
        corner & 1 ? box.max.x : box.min.x, corner & 2 ? box.max.y : box.min.y, corner & 4 ? box.max.z : box.min.z).applyMatrix4(group.matrixWorld)
      const ndc = this.screenPointOf(point.sub(this.camera.position).normalize())
      if (!ndc) return undefined
      minX = Math.min(minX, ndc.ndcX)
      maxX = Math.max(maxX, ndc.ndcX)
      minY = Math.min(minY, ndc.ndcY)
      maxY = Math.max(maxY, ndc.ndcY)
    }
    return { minX, minY, maxX, maxY }
  }

  /**
   * The decor object's own box as the picture draws it, in normalised device coordinates: its twelve edges, each sampled along its
   * length so that a projection that bends straight lines (an eye's or a fisheye's wide field, see EquidistantProjectionPass) bends
   * them as it bends the object, each told hidden when both faces it borders turn away from the eye (the box's own back, drawn
   * dashed by the editor; what stands in front of it is not looked at), and the points its handles stand on — the highest middle of an edge of its top and the lowest of its bottom (raise), the
   * leftmost and rightmost middles of its sides (stretch), the leftmost and rightmost corners of its top and bottom (size). What the
   * editor frames the selected object with, in place of the upright rectangle of decorScreenBox. Undefined when any point of it is
   * behind the eye.
   */
  decorScreenFrame(id: string, samplesPerEdge = DECOR_FRAME_SAMPLES_PER_EDGE): {
    edges: Array<{ points: Array<{ ndcX: number, ndcY: number }>, hidden: boolean }>,
    handles: Record<"nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w", { ndcX: number, ndcY: number }>
  } | undefined {
    const group = this.decorGroups.get(id)
    const box = group && this.decorOwnBox(group)
    if (!group || !box) return undefined
    const project = (x: number, y: number, z: number) =>
      this.screenPointOf(this.bodyCornerScratch.set(x, y, z).applyMatrix4(group.matrixWorld).sub(this.camera.position).normalize())
    const { min, max } = box
    const cx = (min.x + max.x) / 2, cy = (min.y + max.y) / 2, cz = (min.z + max.z) / 2
    // Which of the six faces turn towards the eye: bit 1 is x, 2 is y, 4 is z, and a face is on the low or the high side of its axis.
    const eye = this.camera.position
    const facesEye = (axis: number, high: boolean) => {
      const centre = this.decorFaceCentreScratch.set(
        axis === 1 ? (high ? max.x : min.x) : cx, axis === 2 ? (high ? max.y : min.y) : cy, axis === 4 ? (high ? max.z : min.z) : cz)
      const outward = this.decorFaceNormalScratch.set(axis === 1 ? (high ? 1 : -1) : 0, axis === 2 ? (high ? 1 : -1) : 0, axis === 4 ? (high ? 1 : -1) : 0)
        .add(centre).applyMatrix4(group.matrixWorld)
      centre.applyMatrix4(group.matrixWorld)
      outward.sub(centre)
      return outward.dot(centre.sub(eye)) < 0
    }
    const edges: Array<{ points: Array<{ ndcX: number, ndcY: number }>, hidden: boolean }> = []
    for (let corner = 0; corner < 8; corner++) {
      for (const axis of [1, 2, 4]) {
        if (corner & axis) continue // each edge once, from its corner nearer the minimum
        const borders = [1, 2, 4].filter(other => other !== axis)
        const hidden = !borders.some(other => facesEye(other, (corner & other) !== 0))
        const edge: Array<{ ndcX: number, ndcY: number }> = []
        for (let step = 0; step <= samplesPerEdge; step++) {
          const along = step / samplesPerEdge
          const at = (bit: number, low: number, high: number) => bit === axis ? low + (high - low) * along : corner & bit ? high : low
          const ndc = project(at(1, min.x, max.x), at(2, min.y, max.y), at(4, min.z, max.z))
          if (!ndc) return undefined
          edge.push(ndc)
        }
        edges.push({ points: edge, hidden })
      }
    }
    // The middles of the edges of the top and of the bottom: the highest of the top's and the lowest of the bottom's are on the box's
    // outline, where the face centres sit inside it whenever the face is not seen (a roof from below).
    const topMiddles = [project(cx, max.y, min.z), project(cx, max.y, max.z), project(min.x, max.y, cz), project(max.x, max.y, cz)]
    const bottomMiddles = [project(cx, min.y, min.z), project(cx, min.y, max.z), project(min.x, min.y, cz), project(max.x, min.y, cz)]
    if ([...topMiddles, ...bottomMiddles].some(point => !point)) return undefined
    const top = topMiddles.reduce((a, b) => b!.ndcY > a!.ndcY ? b : a)
    const bottom = bottomMiddles.reduce((a, b) => b!.ndcY < a!.ndcY ? b : a)
    const sides = [project(min.x, cy, cz), project(max.x, cy, cz), project(cx, cy, min.z), project(cx, cy, max.z)]
    const topCorners = [project(min.x, max.y, min.z), project(max.x, max.y, min.z), project(min.x, max.y, max.z), project(max.x, max.y, max.z)]
    const bottomCorners = [project(min.x, min.y, min.z), project(max.x, min.y, min.z), project(min.x, min.y, max.z), project(max.x, min.y, max.z)]
    if (!top || !bottom || [...sides, ...topCorners, ...bottomCorners].some(point => !point)) return undefined
    const leftmost = (points: Array<{ ndcX: number, ndcY: number } | undefined>) => points.reduce((a, b) => b!.ndcX < a!.ndcX ? b : a)!
    const rightmost = (points: Array<{ ndcX: number, ndcY: number } | undefined>) => points.reduce((a, b) => b!.ndcX > a!.ndcX ? b : a)!
    return {
      edges,
      handles: {
        n: top, s: bottom, w: leftmost(sides), e: rightmost(sides),
        nw: leftmost(topCorners), ne: rightmost(topCorners), sw: leftmost(bottomCorners), se: rightmost(bottomCorners)
      }
    }
  }

  /** A decor object's box in its own frame (turned with it), the union of its visible parts', with its world matrix brought up to date;
   * undefined when it is hidden or has nothing to draw. */
  private decorOwnBox(group: Object3D): Box3 | undefined {
    if (!group.visible) return undefined
    group.updateWorldMatrix(true, true)
    const toGroup = this.decorFrameScratch.copy(group.matrixWorld).invert()
    const box = this.bodyBoxScratch.makeEmpty()
    group.traverse(object => {
      const geometry = (object as { geometry?: { boundingBox: Box3 | null, computeBoundingBox(): void } }).geometry
      if (!geometry || !object.visible) return
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      if (!geometry.boundingBox) return
      box.union(this.decorPartScratch.copy(geometry.boundingBox).applyMatrix4(this.decorPartMatrix.multiplyMatrices(toGroup, object.matrixWorld)))
    })
    return box.isEmpty() ? undefined : box
  }

  /** How far from where it was put a decor object is drawn, east and north: a supposed lamp drawn at the kerb of its street (see lampsToKerb). */
  decorDrawnOffset(id: string): { eastM: number, northM: number } | undefined {
    return this.lampNudges.get(id)
  }

  /** Where a point of the picture meets the horizontal level `heightM` above the one the decor object
   * stands on, as scene metres (x east, z south), or undefined when the ray goes up or never reaches it.
   * Dragging an object across the ground is the difference between two of these. At its base (0) a press
   * on the upper part of a tree meets the ground far behind it, and a few pixels throw it a hundred
   * metres: grabbed at the height where it was pressed, the object follows the pointer one to one. */
  decorGroundPointAt(id: string, ndcX: number, ndcY: number, heightM = 0): { x: number, z: number } | undefined {
    const group = this.decorGroups.get(id)
    if (!group) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const hit = this.raycaster.ray.intersectPlane(this.decorPlaneScratch.setComponents(0, 1, 0, -(group.position.y + heightM)), this.decorHitScratch)
    return hit ? { x: hit.x, z: hit.z } : undefined
  }

  /** How far a decor object stands from the eye on the ground, metres, or undefined when it is not in the scene. */
  decorDistanceM(id: string): number | undefined {
    const group = this.decorGroups.get(id)
    return group ? Math.hypot(group.position.x - this.camera.position.x, group.position.z - this.camera.position.z) : undefined
  }

  /** How many metres one unit of normalised picture height spans at the distance of a decor object: what
   * turns a vertical drag of the pointer into a rise or a fall of that object. */
  decorMetresPerNdcY(id: string): number {
    const group = this.decorGroups.get(id)
    if (!group) return 0
    return group.position.distanceTo(this.camera.position) * Math.tan(this.camera.fov * DEG_TO_RAD / 2)
  }

  /** How high above its base the decor object is pressed at a point of the picture: where the ray meets
   * the upright plane through the object that faces the eye, kept within the object. 0 when it misses. */
  decorGrabHeightAt(id: string, ndcX: number, ndcY: number): number {
    const group = this.decorGroups.get(id)
    if (!group) return 0
    const top = this.bodyBoxScratch.setFromObject(group).max.y - group.position.y
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const toEye = this.decorHitScratch.set(this.camera.position.x - group.position.x, 0, this.camera.position.z - group.position.z)
    if (toEye.lengthSq() < 1e-6) return 0
    toEye.normalize()
    const plane = this.decorPlaneScratch.setFromNormalAndCoplanarPoint(toEye, group.position)
    const hit = this.raycaster.ray.intersectPlane(plane, this.decorHitScratch)
    return hit ? Math.min(Math.max(hit.y - group.position.y, 0), Math.max(top, 0)) : 0
  }
  private readonly decorPlaneScratch = new Plane()
  private readonly decorHitScratch = new Vector3()

  /**
   * The first thing a ray meets that one cannot see through: a pane of glass, a veil, anything drawn
   * mostly transparent is not what the pointer is over, what lies behind it is. Pointing through a
   * windscreen at a hill named "the patrol car" would be naming the glass.
   */
  static firstSolid<T extends { object: Object3D }>(hits: readonly T[]): T | undefined {
    return hits.find(hit => {
      const material = (hit.object as Mesh).material
      const materials = Array.isArray(material) ? material : [material]
      // Glass is looked through whatever its opacity says (see GlassMaterial): from the driver's seat, what is pointed at through the
      // windscreen is what is outside, not the van.
      return !materials.some(each => each && ((each.transparent && each.opacity < SceneRenderer.SEE_THROUGH_BELOW) || each instanceof GlassMaterial))
    })
  }

  /** Below this opacity a surface is looked through, and a pointer goes through it with the eye. */
  private static readonly SEE_THROUGH_BELOW = 0.9

  /**
   * The named summit (see DecorKind "peak") whose mountain is under a point of the picture: the pointer on its top, or on the mountain
   * below it, as broad at its foot as `sizeM.widthM` says and rising some thirty degrees, as a volcano's flanks do. Its top stands where
   * the relief has it, the far ring's included: the summits a witness names are far off.
   */
  pickPeakAt(ndcX: number, ndcY: number): string | undefined {
    const size = this.renderer.getDrawingBufferSize(new Vector2())
    const pixelRad = (this.camera.fov * DEG_TO_RAD) / Math.max(1, size.y)
    const eye = this.camera.getWorldPosition(new Vector3())
    let best: { id: string, score: number } | undefined
    for (const object of this.decorObjects) {
      if (object.kind !== "peak") continue
      const group = this.decorGroups.get(object.id)
      if (!group) continue
      const top = group.getWorldPosition(new Vector3())
      top.y = this.reliefYAt(top.x, top.z)
      const distanceM = top.distanceTo(eye)
      // Where the picture has it: an eye's picture is not a pinhole's (see screenPointOf), and off its middle the two part by the more
      // the wider the field: at 75 degrees the tooltip came on well under the summit.
      const projected = this.screenPointOf(top.clone().sub(eye).normalize())
      if (!projected) continue
      const dxPx = (ndcX - projected.ndcX) * size.x / 2
      const belowPx = (projected.ndcY - ndcY) * size.y / 2
      const halfPx = Math.max(10, ((object.sizeM?.widthM ?? 2000) / 2 / Math.max(distanceM, 1)) / pixelRad)
      // Down to where its flanks reach at that width, and a little over its top.
      if (belowPx < -8 || belowPx > halfPx * 0.6) continue
      const reach = halfPx * Math.max(0.15, belowPx / (halfPx * 0.6))
      if (Math.abs(dxPx) > Math.max(10, reach)) continue
      const score = Math.abs(dxPx) + Math.abs(belowPx)
      if (!best || score < best.score) best = { id: object.id, score }
    }
    return best?.id
  }

  /** The relief's height at a point of the scene: the patch of the place within its reach, the far ring past it. */
  private reliefYAt(x: number, z: number): number {
    const near = this.terrainMesh
    if (near && Math.hypot(x - near.position.x, z - near.position.z) <= this.terrainRadius) return this.terrainYUnder(x, z)
    const far = this.farRing?.mesh
    return far ? far.position.y + this.groundYOfPatch(far, x - far.position.x, z - far.position.z) : 0
  }

  /** Where the glass of a window of a building's facade is on the picture, as its four corners in normalised device coordinates; undefined
   * when any is behind the eye. What the editor frames the window it shows with. */
  windowScreenQuad(decorId: string, place: FacadeWindowPlace): Array<{ x: number, y: number }> | undefined {
    const group = this.decorGroups.get(decorId)
    const object = this.decorObjects.find(candidate => candidate.id === decorId)
    const corners = group && object && DecorSystem.windowCorners(object, place)
    if (!group || !corners) return undefined
    const body = DecorSystem.bodyOf(group)
    body.updateWorldMatrix(true, false)
    const points: Array<{ x: number, y: number }> = []
    for (const corner of corners) {
      const ndc = this.screenPointOf(corner.applyMatrix4(body.matrixWorld).sub(this.camera.position).normalize())
      if (!ndc) return undefined
      points.push({ x: ndc.ndcX, y: ndc.ndcY })
    }
    return points
  }

  /** The window of a building's facade under a point of the picture, if the first thing there is a facade's wall (see DecorSystem.windowAt). */
  pickFacadeWindowAt(ndcX: number, ndcY: number): { decorId: string, place: FacadeWindowPlace } | undefined {
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const entries = [...this.decorGroups.entries()]
    const intersection = SceneRenderer.firstSolid(this.raycaster.intersectObjects(entries.map(([, group]) => group), true))
    if (!intersection?.object.userData.facade) return undefined
    let owner: Object3D | null = intersection.object
    while (owner && !entries.some(([, group]) => group === owner)) owner = owner.parent
    const decorId = entries.find(([, group]) => group === owner)?.[0]
    const object = decorId === undefined ? undefined : this.decorObjects.find(candidate => candidate.id === decorId)
    const place = object && DecorSystem.windowAt(object, intersection.object, intersection.point)
    return decorId !== undefined && place ? { decorId, place } : undefined
  }

  /**
   * The lamp of the decor under a point of the picture (see DecorKind "lamp"), or its image in the window's glass (see reflectRoom): a lampshade
   * is a few pixels across from the far side of a room, and a bare bulb one, so either is found within LAMP_REACH_PX of where it is drawn, as a
   * phenomenon is. Not one that something solid hides from the eye.
   */
  pickLampAt(ndcX: number, ndcY: number): { id: string, reflected: boolean } | undefined {
    const canvas = this.renderer.domElement
    const halfWidth = (canvas.clientWidth || canvas.width) / 2
    const halfHeight = (canvas.clientHeight || canvas.height) / 2
    const eye = this.camera.position
    const up = new Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion)
    const candidates: { id: string, reflected: boolean, at: Vector3, radiusM: number }[] = []
    const images = this.roomReflection.visible ? this.roomReflection.children : []
    for (const object of this.decorObjects) {
      if (object.kind !== "lamp") continue
      const group = this.decorGroups.get(object.id)
      if (!group?.visible) continue
      // As big as it is drawn: a dial of a few centimetres is not found a hand's breadth round its image, nor a lampshade only at its middle.
      const size = DecorSystem.sizeOf(object)
      const radiusM = Math.max(size.widthM, size.heightM, size.lengthM) / 2
      candidates.push({ id: object.id, reflected: false, at: group.getWorldPosition(new Vector3()), radiusM })
      // Its image in each window's glass, where that window shows it (see throughPane); but none of a lamp out, which is a bulb still and gives
      // the glass nothing to give back that the night would show.
      if (this.lampsLit.get(object.id) === false) continue
      for (const image of images) {
        const copy = (image.userData.lamps as Map<Group, Object3D>).get(group)
        const at = copy?.visible ? new Vector3().setFromMatrixPosition(copy.matrix) : undefined
        if (at && (image.userData.planes as Plane[]).every(plane => plane.distanceToPoint(at) >= 0)) candidates.push({ id: object.id, reflected: true, at, radiusM })
      }
    }
    let best: { id: string, reflected: boolean, px: number } | undefined
    for (const { id, reflected, at, radiusM } of candidates) {
      const to = at.clone().sub(eye)
      const distanceM = to.length()
      if (distanceM < 0.05) continue
      const point = this.screenPointOf(to.clone().divideScalar(distanceM))
      const rim = this.screenPointOf(at.clone().addScaledVector(up, radiusM).sub(eye).normalize())
      if (!point || !rim) continue
      const px = Math.hypot((point.ndcX - ndcX) * halfWidth, (point.ndcY - ndcY) * halfHeight)
      const radiusPx = Math.hypot((rim.ndcX - point.ndcX) * halfWidth, (rim.ndcY - point.ndcY) * halfHeight)
      if (px > Math.max(radiusPx, SceneRenderer.LAMP_REACH_PX) || (best && px >= best.px)) continue
      // Hidden by what stands between: for an image in the glass, the wall round the window, which is all of the room but its glass.
      this.raycaster.set(eye, to.clone().divideScalar(distanceM))
      const hit = SceneRenderer.firstSolid(this.raycaster.intersectObjects([...this.decorGroups.values()], true))
      const own = this.decorGroups.get(id)
      let ofLamp = false
      for (let part: Object3D | null = hit?.object ?? null; part; part = part.parent) if (part === own) ofLamp = true
      if (hit && !ofLamp && hit.distance < distanceM - radiusM) continue
      best = { id, reflected, px }
    }
    return best && { id: best.id, reflected: best.reflected }
  }

  /** How near a lamp, or its image, the pointer finds it at least, pixels, however small it is drawn. */
  private static readonly LAMP_REACH_PX = 8

  pickDecorAt(ndcX: number, ndcY: number): string | undefined {
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const entries = [...this.decorGroups.entries()]
    const intersection = SceneRenderer.firstSolid(this.raycaster.intersectObjects(
      entries.map(([, group]) => group),
      true
    ))
    if (!intersection) return undefined
    // A body in front of it is what the pointer is over, and this object — the ground it stands on, a platform under a craft —
    // is behind it: not the one to hand back.
    const body = this.bodySystem.pickHit(this.raycaster)
    if (body !== undefined && body.distance < intersection.distance) return undefined
    let object: Object3D | null = intersection.object
    while (object && !entries.some(([, group]) => group === object)) object = object.parent
    return entries.find(([, group]) => group === object)?.[0]
  }

  /**
   * The railway under a point of the picture, with how far its hit is from the eye and the height of its contact wire where it has one: what its
   * hover tooltip says. The ballast, a rail, a mast or a wire hit, the line is the one whose centre line is nearest (see RailwaySystem.lineAt);
   * the ground in front of it (the side of a cutting, a hill) hides it, as it hides a star.
   */
  /** How high over the ground a ray may still meet a railway line: its masts and contact wires, with room to spare. */
  private static readonly RAILWAY_PICK_ABOVE_M = 15

  pickRailwayAt(ndcX: number, ndcY: number): { line: RailwayLine, distanceM: number, contactM?: number } | undefined {
    const system = this.railwaySystem
    if (!system || system.count === 0) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const ray = this.raycaster.ray
    // Only a ray that may meet a line is tried against its triangles (see RailwaySystem.mayMeet).
    system.group.updateMatrixWorld()
    const localRay = new Ray().copy(ray).applyMatrix4(new Matrix4().copy(system.group.matrixWorld).invert())
    const toWorld = system.group.matrixWorld
    const groundAt = (x: number, z: number) => {
      const world = new Vector3(x, 0, z).applyMatrix4(toWorld)
      return this.groundYUnder(world.x, world.z) - toWorld.elements[13]
    }
    if (!system.mayMeet(localRay.origin, localRay.direction, groundAt, SceneRenderer.RAILWAY_PICK_ABOVE_M)) return undefined
    const hit = SceneRenderer.firstSolid(this.raycaster.intersectObject(system.group, true))
    if (!hit) return undefined
    if (this.terrainMesh && this.groundBlocks(ray.origin, ray.direction, hit.distance - SceneRenderer.RAILWAY_GROUND_MARGIN_M, UFO_OCCLUSION_MIN_DISTANCE_M)) return undefined
    const local = system.group.worldToLocal(hit.point.clone())
    const line = system.lineAt(local.x, local.z)
    if (!line) return undefined
    const contactM = system.contactHeightM(line)
    return { line, distanceM: hit.distance, ...(contactM !== undefined ? { contactM } : {}) }
  }

  /**
   * The event of the sky under a point of the picture (a beam of light, see BeamSystem.pickAt), within a few pixels of what is drawn of it, and
   * how far it is there; not one the ground or what stands on it hides.
   */
  pickSkyEventAt(ndcX: number, ndcY: number, which: (kind: SkyEventKind, simulation: SkyEventSimulation) => boolean = () => true): ({ kind: string } & SkyEventHit) | undefined {
    const simulations = [...this.skyEventLayers.values()].filter(layer => layer.simulation?.pick && layer.simulation.drawnCount > 0 && which(layer.kind, layer.simulation))
    if (simulations.length === 0) return undefined
    this.aimAtScreenPoint(this.raycaster, ndcX, ndcY)
    const ray = this.raycaster.ray
    const context: SkyEventPickContext = {
      toleranceRad: SceneRenderer.BEAM_PICK_PIXELS * this.contrailPixelRad(),
      nearestCos: Math.cos((STAR_HOVER_FIELD_FRACTION * this.camera.fov * Math.PI) / 180),
      skyLightTowards: direction => this.skyLightTowards(direction)
    }
    // What stands in the scene at a known distance is taken before what is on the sky's shell behind it.
    let hit: ({ kind: string } & SkyEventHit) | undefined
    for (const layer of simulations) {
      const found = layer.simulation!.pick!(ray.origin, ray.direction, context)
      if (!found) continue
      if (!hit || (found.distanceM ?? Infinity) < (hit.distanceM ?? Infinity)) hit = { kind: layer.kind.key, ...found }
    }
    if (!hit) return undefined
    if (hit.distanceM === undefined) return this.groundHides(ndcX, ndcY) ? undefined : hit
    if (this.terrainMesh && this.groundBlocks(ray.origin, ray.direction, hit.distanceM - 1, UFO_OCCLUSION_MIN_DISTANCE_M)) return undefined
    const decor = SceneRenderer.firstSolid(this.raycaster.intersectObjects([...this.decorGroups.values()], true))
    if (decor && decor.distance < hit.distanceM) return undefined
    return hit
  }

  /**
   * The light of the sky towards a direction, in the scene's relative units, luminance only: from the horizon's to the zenith's as the
   * direction rises (see SkyAmbient). Nothing before the scattered sky has been worked out, which is to say every faint thing stands out.
   */
  private skyLightTowards(direction: { x: number; y: number; z: number }): number {
    const ambient = this.scatteredSky?.ambient
    if (!ambient) return 0
    const luminance = (rgb: readonly [number, number, number]) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    const length = Math.hypot(direction.x, direction.y, direction.z) || 1
    const rise = Math.max(0, Math.min(1, direction.y / length))
    return luminance(ambient.horizon) + (luminance(ambient.zenith) - luminance(ambient.horizon)) * Math.sqrt(rise)
  }

  /** How many pixels either side of a beam's line the pointer finds it: a line one or two pixels wide is otherwise hard to land on. */
  private static readonly BEAM_PICK_PIXELS = 6

  /** How far short of a railway's hit the ground is looked for: the ballast lies a few centimetres over the ground it is laid on. */
  private static readonly RAILWAY_GROUND_MARGIN_M = 1

  dispose(): void {
    this.railwayDrapeToken++
    this.railwayPreparing = false
    this.setPlaceMesh(undefined)
    this.stopTerrainFade()
    this.stopTwinkle()
    this.cancelFlush()
    this.cancelStillSettle()
    clearTimeout(this.mirrorCatchUp)
    this.cabinMask.dispose()
    this.phenomena.clear()
    this.references?.disposeAll()
    this.discardAhead()
    this.terrainBuildToken++ // discard any terrain build still in flight
    this.cancelScatteredSkyPump()
    // The dome may be wearing the scattered sky's material, which is not the mesh's to dispose.
    if (this.skyMesh && this.skyGradientMaterial) this.skyMesh.material = this.skyGradientMaterial
    this.scatteredSky?.dispose()
    this.scatteredSky = undefined
    this.retina?.dispose()
    this.disposeMesh(this.skyMesh)
    this.disposeMesh(this.groundMesh)
    this.disposeMesh(this.terrainMesh)
    this.dropFarRing()
    this.playbackQueue?.clear()
    this.treeInstances.dispose()
    this.roadSystem.dispose()
    this.waterSystem?.dispose()
    this.railwaySystem?.dispose()
    this.cropSystem?.dispose()
    this.traceSystem?.dispose()
    this.contrailSystem?.dispose()
    this.contrailSystem = undefined
    for (const layer of this.skyEventLayers.values()) layer.simulation?.dispose()
    this.skyEventLayers.clear()
    this.skyEventsStated = undefined
    this.disposeCloudSystem()
    this.disposeCirrus()
    this.disposePrecipitationPoints()
    this.disposeRain()
    this.disposeStarTiers()
    // Both were being left behind: every other subsystem here is released explicitly, and these two
    // hold a geometry and a material apiece.
    this.meteorSystem?.dispose()
    this.meteorSystem = undefined
    this.iceHalos?.dispose()
    this.iceHalos = undefined
    this.rainbow?.dispose()
    this.rainbow = undefined
    this.skyGlow?.dispose()
    this.skyGlow = undefined
    this.depthOfFieldPass?.dispose()
    this.finishPass?.dispose()
    this.ghostPass?.dispose()
    this.ghostPass = undefined
    this.depthOfFieldPass = undefined
    this.cancelExposure()
    this.exposureAccumulation?.dispose()
    this.exposureAccumulation = undefined
    this.cometTail?.dispose()
    this.cometTail = undefined
    this.satelliteField?.dispose()
    this.satelliteField = undefined
    this.lightningBolt?.dispose()
    this.lightningBolt = undefined
    for (const mesh of this.bodyMeshes.values()) {
      this.disposeMesh(mesh)
    }
    this.bodyMeshes.clear()
    this.novaKeys.clear()
    for (const key of [...this.hitAreas.keys()]) {
      this.disposeHitArea(key)
    }
    for (const key of [...this.glareSprites.keys()]) {
      this.disposeGlare(key)
    }
    this.disposeCompassLabels()
    for (const group of this.decorGroups.values()) {
      DecorSystem.dispose(group)
    }
    this.occluders?.reset()
    this.decorGroups.clear()
    this.mirrors.clear()
    this.decorLamps = []
    this.streetlightLights.clear()
    if (this.lensFlare) {
      this.lensFlare.mesh.removeFromParent()
      this.lensFlare.mesh.geometry.dispose()
      ;(this.lensFlare.mesh.material as ShaderMaterial).dispose()
      this.lensFlare = undefined
    }
    this.compileTarget.dispose()
    this.renderer.dispose()
  }

  /**
   * Whether the observation's own clock is running. Everything animated here — falling rain, a
   * drifting cloud deck, twinkling stars, lightning, the lens flare — is part of the observed
   * scene, and an observation that is paused did not go on happening: a observer who stops the
   * replay to look at a frame is looking at ONE instant, not at a still object under live weather.
   * So the whole loop stops with playback (see needsAnimationLoop), and the last frame stays on
   * screen; every state change repaints through render() as it already did.
   *
   * Starts false: nothing has been played yet at construction, and the scene is a still until
   * someone presses Play. SceneElement drives it from the nested player's own state.
   */
  private animationsRunning = false

  /** Starts the shared per-frame animation loop — idempotent, and a no-op when nothing needs it
   * (see syncAnimationLoop). Originally just star twinkle; now also drives falling/drifting
   * precipitation and lightning scheduling, since all three are cheap enough to share one RAF loop
   * rather than each running their own — and, since every frame is drawn from frame(), the drawing
   * itself. Exposed (not private) so SceneElement can still call stopTwinkle() on disconnect
   * without needing its own timer. */
  startTwinkle(): void {
    if (this.animationFrameId !== null || !this.needsAnimationLoop()) return
    // The loop draws every frame from now on; a one-shot still pending would draw the same frame twice.
    this.cancelFlush()
    const tick = (timeMs: number) => {
      this.animationFrameId = null
      this.frame(timeMs)
      // Asked again after the frame, not assumed: drawing it can have shown that nothing is left to
      // animate (the Sun's flare gone out of the picture), and the loop then ends here. A frame that
      // started a loop of its own (syncAnimationLoop) has already set the next one.
      if (this.animationFrameId === null && this.needsAnimationLoop()) this.animationFrameId = requestAnimationFrame(tick)
    }
    this.animationFrameId = requestAnimationFrame(tick)
  }

  /**
   * Runs or freezes every animation in the scene, following the player (see animationsRunning).
   *
   * `driven` says that the caller will call frame() itself at every animation frame for as long as
   * the animations run — which the player does, from its own tick — so this renderer runs no loop of
   * its own beside it: two loops meant two drawings of every frame. Left false, this renderer's own
   * loop advances the animations (nothing in this package asks for that now: the scene's weather
   * moves only while the recording plays, see SceneElement.syncAnimationsToPlayback).
   *
   * Lightning is not among these: its flashes are on the recording's clock (see setLightning).
   */
  setAnimationsRunning(running: boolean, driven = false): void {
    const drivenNow = running && driven
    if (running === this.animationsRunning && drivenNow === this.framesDriven) return
    const wasRunning = this.animationsRunning
    this.animationsRunning = running
    this.framesDriven = drivenNow
    if (!drivenNow) this.playbackQueue?.clear()
    if (running && !wasRunning) {
      this.lastFrameTimeMs = undefined
      this.resolution.reset()
    }
    // A still is drawn once and can afford every pixel: with no loop left to raise the ratio, the
    // one the last motion had lowered it to would otherwise stay on it for good.
    const resized = !running && this.renderer.getPixelRatio() !== this.resolution.maximum
    if (resized) this.applyPixelRatio(this.resolution.maximum)
    // Stopped, a pose is developed again from the instant the playing stopped at (see poseFollows).
    if (!running && this.developingExposure) this.render()
    this.syncAnimationLoop()
    // The loop is what normally repaints; with it stopped, this is what leaves a coherent still —
    // and a frame asked for while a loop or a driver was expected to draw it must not wait forever
    // now that neither will.
    if (!running || this.frameDirty) this.render()
    // Resizing the drawing buffer cleared it, and render() only asks for the next animation frame:
    // until then the page showed through the empty canvas, a white flash at the end of every replay
    // on a light page. The still is drawn now, in the same task that cleared it.
    if (resized) this.drawIfDirty()
  }

  stopTwinkle(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  private needsAnimationLoop(): boolean {
    return this.animationsRunning && !this.framesDriven && !this.suspended && this.hasAnimations()
  }

  /** Whether anything in the scene moves on its own between two instants of the recording. */
  private hasAnimations(): boolean {
    return (
      // Tiers can exist with no star in them (all of them below what the sky lets an eye pick out, by day),
      // and a tier of nothing twinkles nothing.
      this.starTiers.some(tier => tier.brightness.length > 0) ||
      this.precipitationPoints !== undefined ||
      this.rainSystem !== undefined ||
      this.flareMayShow()
    )
  }

  /** Scratch for flareMayShow, which asks on every change of the scene. */
  private readonly flareAimScratch = new Vector3()

  /**
   * Whether the Sun's flare could be on the picture, which is the only time its shimmer (the
   * artifacts turn with the clock) is something to redraw for.
   *
   * It used to be asked as "is there a Sun mesh", which stays true a few degrees under the horizon
   * and wherever the camera is turned away from it: an editor opened on an empty observation then
   * redrew the whole picture every frame, forever, of a flare that was not in it. Here it is the
   * Sun above the horizon and in front of the camera; whether something stands in front of the disc
   * is left to the draw, which costs a raycast and has to be right, where this only has to be
   * cheap and never say no to a flare that is drawn.
   */
  private flareMayShow(): boolean {
    if (this.lensFlare === undefined || !this.sunVisible) return false
    const sun = this.lastAstronomy?.sun
    if (sun !== undefined && sun.altitudeDeg < SceneRenderer.FLARE_ANIMATION_MIN_ALTITUDE_DEG) return false
    this.camera.getWorldDirection(this.flareAimScratch)
    return this.flareAimScratch.dot(this.lensFlareScratch.copy(this.sunWorldPosition).sub(this.camera.position)) > 0
  }

  /** Below this the Sun is under the horizon whatever the relief: refraction lifts it by about a
   * half degree, and an observer on a height sees a little further. */
  private static readonly FLARE_ANIMATION_MIN_ALTITUDE_DEG = -3

  /** Starts/stops the shared RAF loop based on the combined "does anything need animating" state —
   * replaces buildStars' own direct startTwinkle()/stopTwinkle() calls, since stars becoming empty
   * must no longer unconditionally stop the loop if precipitation or an armed lightning schedule
   * still need it (and vice versa: precipitation/lightning turning off must not leave the loop
   * running for no reason if there are also no stars). */
  private syncAnimationLoop(): void {
    if (this.needsAnimationLoop()) this.startTwinkle()
    else this.stopTwinkle()
  }

  private buildSky(sun: HorizontalPosition): void {
    // A FULL sphere, deliberately: its lower half is what the eye meets past the far edge of the
    // ground disc, and it is coloured by the same per-direction sky/ground gradient as the rest
    // (skyColorForPosition below the horizon = the ground haze), so the two meet in one continuous
    // colour. Clipping it to a hemisphere leaves a hard-edged void there instead — a finite disc
    // can never reach the horizon from any altitude at all, since a ray approaching horizontal
    // meets the ground plane arbitrarily far away.
    const geometry = this.skyMesh?.geometry ?? new SphereGeometry(SKY_RADIUS, 32, 16)
    const position = geometry.attributes.position
    const colors = geometry.getAttribute("color") ?? new Float32BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let i = 0; i < position.count; i++) {
      const { altitudeDeg, azimuthDeg } = cartesianToHorizontal(position.getX(i), position.getY(i), position.getZ(i))
      const color = skyColorForPosition(altitudeDeg, azimuthDeg, sun.azimuthDeg, sun.altitudeDeg)
      colors.setXYZ(i, color[0], color[1], color[2])
    }
    // Astronomy changes the gradient, not the dome topology or its GPU program. In particular,
    // successive instants of a long exposure must not dispose and recompile this material.
    colors.needsUpdate = true
    if (this.skyMesh) return
    geometry.setAttribute("color", colors)
    // A BACKDROP, not a shell 900 m away. Written as ordinary geometry it filled the depth buffer
    // at its own radius, so anything further off — an aircraft at cruising altitude above all — was
    // hidden BEHIND the sky, invisible for no reason a viewer could ever guess. Drawn first and
    // writing no depth, it is what every other thing in the scene is painted over, whatever its
    // distance. The Sun, Moon and stars sit inside it and are unaffected: they are drawn afterwards
    // against a depth buffer the sky left untouched.
    const material = new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false })
    this.skyGradientMaterial = material
    this.skyMesh = new Mesh(geometry, material)
    this.skyMesh.renderOrder = -1
    // The sky tables split at v=0.5. Project that boundary at the same apparent sea
    // horizon as the overlay, even when the camera moves between atmosphere updates.
    this.skyMesh.onBeforeRender = () => {
      if (this.scatteredSky) {
        const slope = SceneRenderer.horizonSlope(this.siteElevationM + this.camera.position.y)
        this.scatteredSky.material.uniforms.uHorizonDip.value = Math.atan(slope)
      }
    }
    this.celestialGroup.add(this.skyMesh)
  }

  /** A neutral (not sky/horizon-tinted) base color, unlike before this session — day/night color
   * grading now comes entirely from celestialLight/skyLight actually lighting this material (see
   * updateCelestialLight), not from a manual per-frame color.setRGB. Baking the same horizon tint
   * into *both* the material and the light color/intensity would double-darken every night scene
   * (two already-dim multipliers compounding), so the material only ever needs one fixed neutral
   * albedo — GROUND_ALBEDO's own 0.5 keeps a plain-gray "unremarkable ground" reading whether it's
   * lit by full daylight or the Moon's own dim glow. */
  private buildGround(): void {
    const radius = groundRadiusFor(this.observerElevationM)
    // Lighting is carried by the scene lights; only a radius change needs another disc.
    if (this.groundMesh && radius === this.groundRadius) return
    this.disposeMesh(this.groundMesh)
    this.groundRadius = radius
    const geometry = new CircleGeometry(this.groundRadius, 48)
    const material = new MeshLambertMaterial({ color: new Color(GROUND_ALBEDO, GROUND_ALBEDO, GROUND_ALBEDO), fog: true })
    // The air no longer hides the disc's edge — at 900 m it takes a tenth of the light, not all of
    // it — so the disc fades out over its last quarter by itself, into the sky drawn behind it.
    AerialFog.fadeRim(material, this.groundRadius * 0.75, this.groundRadius)
    this.groundMesh = new Mesh(geometry, material)
    this.groundMesh.rotation.x = -Math.PI / 2
    // World y=0 is real ground level — the camera's own y=1.6 (see the constructor/
    // setObserverPose) is what actually represents eye height above it, not an arbitrary offset
    // baked in here. Ground previously sat at y=-0.5 with no documented reason (an unexplained
    // leftover from this scene's very first commit) — that quietly made true eye height 1.6-(-0.5)
    // = 2.1m instead of the realistic 1.6m the camera's own constant was clearly meant to express,
    // and left every decor object floating 0.5 units above the ground it visually cast a shadow
    // onto. y=0 is the real, physically-meaningful ground plane; nothing needs an offset anymore.
    this.groundMesh.position.y = 0
    this.groundMesh.receiveShadow = true
    this.scene.add(this.groundMesh)
    // The disc is rebuilt from scratch whenever its radius changes, so whatever the current terrain
    // patch implies about its depth has to be re-applied to the new material.
    this.applyGroundDepthWrite()
  }

  /**
   * Lets the flat haze disc write depth only while it is the ONLY ground there is.
   *
   * The disc and the real terrain patch are two versions of the same surface, laid one over the
   * other: the patch is built at the disc's own radius and covers every direction the disc does
   * (a square of half-side radius contains the circle of that radius — see boundsAroundObserver),
   * so wherever a patch exists the disc contributes nothing but a colour under the patch's own
   * alpha fade. Its DEPTH, though, was actively harmful: two coplanar ground surfaces hundreds of
   * meters out, which the depth buffer cannot separate, so the patch lost the test in large
   * clean-edged holes. That was worked around by taking the patch out of the depth test entirely —
   * which fixed the holes and, in exchange, made the patch repaint every decor object standing on
   * it (see TerrainMeshBuilder's own material comment for what that looked like).
   *
   * Dropping the disc's depth write instead removes the ambiguity at its source: only one ground
   * surface writes depth, so the patch can be depth-tested like the real geometry it is, and a car
   * eight meters away occludes the ground behind it the way it should. With no patch (a build
   * still in flight, or a failed fetch) the disc is the real ground again and keeps its depth —
   * which is what stops a star below the horizon showing through it.
   */
  private applyGroundDepthWrite(): void {
    const material = this.groundMesh?.material as MeshLambertMaterial | undefined
    if (!material) return
    const depthWrite = this.terrainMesh === undefined
    if (material.depthWrite !== depthWrite) {
      material.depthWrite = depthWrite
      material.needsUpdate = true
    }
    // With a patch the disc is a backdrop under it, and it has to BE under it. Its plane is at the height of the
    // observer's ground, and a hillside falls away under that: a terrace, a clump of trees, a craft standing metres
    // lower than the observer are then below the plane, which is nearer the eye than they are, and the disc (drawn
    // after the opaque scene, tested against its depth) was drawn over every part of them below it — cutting them
    // off flat and grey at the same height. So it goes down to just under the lowest ground within reach.
    const terrain = this.terrainMesh
    let lowest = 0
    if (terrain) {
      const position = terrain.geometry.getAttribute("position")
      lowest = Infinity
      for (let i = 0; i < position.count; i++) {
        if (Math.abs(position.getX(i) + terrain.position.x) > 600 || Math.abs(position.getZ(i) + terrain.position.z) > 600) continue
        lowest = Math.min(lowest, position.getY(i) + terrain.position.y)
      }
      lowest = Number.isFinite(lowest) ? Math.min(0, lowest) - 1 : 0
    }
    // And under the far ring within its own reach: the ring curves away with the Earth (see TerrainReach.curvatureDropM), forty metres at
    // 25 km, and its valleys went under the disc, which was drawn over them in dark streaks across the country seen from the air.
    const ring = this.farRing?.mesh
    if (ring) {
      const position = ring.geometry.getAttribute("position")
      let under = Infinity
      for (let i = 0; i < position.count; i++) {
        if (Math.hypot(position.getX(i) + ring.position.x, position.getZ(i) + ring.position.z) > this.groundRadius) continue
        under = Math.min(under, position.getY(i) + ring.position.y)
      }
      if (Number.isFinite(under)) lowest = Math.min(lowest, under - 1)
    }
    this.groundMesh!.position.y = lowest
    this.groundMesh!.renderOrder = 0
    material.depthTest = true
    material.needsUpdate = true
  }

  /**
   * How much of a body's light reaches the observer through the cloud between them, 0 to 1.
   *
   * A gap the whole scene had: an overcast deck was drawn, and the Sun went on blazing through it at
   * full strength with its dazzle intact — a sky that could not happen. Cloud is what a observer
   * mostly does NOT see through, and for a project about what somebody could have seen that is not
   * a detail.
   *
   * Read from the same CPU mirror of the cloud field the shape occlusion already uses, at the body's
   * own direction, so the Sun dims exactly where the deck is thick and shows through where it is
   * broken — the real behaviour of a Sun behind moving cloud, rather than an average.
   *
   * The ice deck attenuates too, but only slightly, and that is the point of it being separate: you
   * see the Sun THROUGH cirrus, which is why it can make a halo at all.
   */
  private cloudTransmission(position: HorizontalPosition, waterOnly = false): number {
    // A tenth of a degree of direction and ten metres of drift: the deck's structure is hundreds of
    // metres across, and the walk through it (48 samples of a noise field per body) was a fifth of
    // the main thread on a night whose Moon moved a pixel a frame. Forgotten with the weather (see
    // setWeather) and when the memo outgrows a sky's worth of bodies.
    const key = `${position.altitudeDeg.toFixed(1)}:${position.azimuthDeg.toFixed(1)}:`
      + `${Math.round(this.cloudOffsetM.x / 10)}:${Math.round(this.cloudOffsetM.z / 10)}:${Math.round(this.cloudAgeS / 10)}:${Math.round(this.observerElevationM)}:`
      + Object.entries(this.cloudLayerOffsetsM).map(([id, o]) => `${id}=${Math.round(o.x / 10)},${Math.round(o.z / 10)}`).join(";")
      + (waterOnly ? ":water" : "")
    const known = this.cloudTransmissionMemo.get(key)
    if (known !== undefined) return known
    if (this.cloudTransmissionMemo.size > 256) this.cloudTransmissionMemo.clear()
    const through = this.computeCloudTransmission(position, waterOnly)
    this.cloudTransmissionMemo.set(key, through)
    return through
  }

  private readonly cloudTransmissionMemo = new Map<string, number>()

  /** @param waterOnly Through the water decks alone, leaving the ice out — what a corona needs. */
  private computeCloudTransmission(position: HorizontalPosition, waterOnly = false): number {
    const direction = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, 1)
    if (this.layeredClouds) return this.layeredClouds.transmissionAt(direction, waterOnly)
    let through = 1
    const water = this.lowerCloudCover()
    if (water > 0) {
      through *= 1 - CloudField.alphaAt(direction, Math.abs(this.cloudLayerOffset()), water, this.cloudFieldOffset) * WATER_DECK_OPACITY
    }
    const ice = waterOnly ? 0 : this.weather.highCloudCover ?? 0
    if (ice > 0) {
      // The cirrus deck's own fibre field, where it is drawn: it drifts with the same offset as the water.
      through *= 1 - CloudField.iceAlphaAt(direction, CIRRUS_LAYER_HEIGHT, ice, this.cloudFieldOffset) * ICE_DECK_OPACITY
    }
    return Math.max(0, Math.min(1, through))
  }

  /** Places (or updates) a single self-illuminated, true-to-scale disc mesh, keyed by name so
   * repeated calls (Sun each update, or one call per tracked planet) reuse/replace the same slot
   * instead of accumulating duplicates. Also places a matching invisible hitArea (see
   * BODY_HOVER_REACH_FIELD_FRACTION) and, when the body is bright enough, a real glare halo (see setGlare)
   * so it stays practical to hover/click despite being small, and reads with the same dazzle a
   * human observer would actually perceive. `color` is tinted by the body's own current altitude
   * (see atmosphericTint) before being applied, so it warms near the horizon the same way a real
   * low Sun/bright planet does — independent of the sky's own ambient color. */
  private setBodyMesh(key: string, position: HorizontalPosition, visualRadius: number, color: Color, magnitude: number): void {
    if (position.altitudeDeg < BODY_HIDE_BELOW_DEG) {
      // Well below the horizon: skip building a mesh at all rather than pay for geometry that
      // the opaque ground plane would occlude anyway.
      this.disposeMesh(this.bodyMeshes.get(key))
      this.bodyMeshes.delete(key)
      this.disposeHitArea(key)
      this.disposeGlare(key)
      if (key === "sun") {
        this.sunVisible = false
        GlassMaterial.setDisc("sun", undefined)
      }
      return
    }
    const { x, y, z } = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, BODY_PLACEMENT_RADIUS)
    // What arrives of its light: through the air above the eye and whatever cloud stands in front
    // of it (see cloudTransmission), in the scene's own relative units.
    const through = this.cloudTransmission(position)
    const arriving = this.arrivingIlluminance(position, magnitude, through)
    const hue = SceneRenderer.unitLuminance(color)
    // Kept, moved and scaled, not rebuilt: the sky is restated up to once per frame, and a body
    // rebuilt at each restatement was a material disposed and compiled again each time — one
    // shader compilation per frame, a third of the main thread on the comet demo. A unit sphere
    // scaled to the size of the moment, because a planet's size follows its brightness, which
    // follows the sky's own brightness, which changes at every restatement.
    let mesh = this.bodyMeshes.get(key)
    if (key === "sun") {
      // The Sun's disc is resolved: its illuminance over its own solid angle is its luminance.
      const solidAngle = Math.PI * (visualRadius / BODY_PLACEMENT_RADIUS) ** 2
      // The luminance of the disc is the same in an eclipse as out of it: the Moon takes away part of
      // the disc, not light from each of its points. What arrives is what the Moon left, so the disc's
      // own light is that over the share left (and the corona is a millionth of this one).
      const fullDisc = [0, 1, 2].map(c => (hue[c] * arriving[c]) / (this.sunBeamFraction * solidAngle)) as [number, number, number]
      this.sunDiscRadiance = fullDisc
      const shown = fullDisc.map(light => Math.min(SceneRenderer.BRIGHTEST_RELATIVE, light))
      if (!(mesh instanceof Mesh)) {
        this.disposeMesh(mesh)
        mesh = new Mesh(new SphereGeometry(1, 16, 16), this.eclipsedSun.material())
        this.celestialGroup.add(mesh)
        this.bodyMeshes.set(key, mesh)
      }
      ;(mesh.material as MeshBasicMaterial).color.setRGB(shown[0], shown[1], shown[2])
      mesh.scale.setScalar(visualRadius)
      // Glass mirrors the disc itself, sharp, where the probe no longer has it (see refreshReflections).
      GlassMaterial.setDisc("sun", { direction: [x / BODY_PLACEMENT_RADIUS, y / BODY_PLACEMENT_RADIUS, z / BODY_PLACEMENT_RADIUS],
        radiusRad: Math.atan(visualRadius / BODY_PLACEMENT_RADIUS), radiance: shown as [number, number, number] })
    } else {
      // Everything else is a point to the eye, drawn from its illuminance (see PointSources).
      if (!(mesh instanceof Points)) {
        this.disposeMesh(mesh)
        const geometry = new BufferGeometry()
        geometry.setAttribute("position", new BufferAttribute(new Float32Array(3), 3))
        geometry.setAttribute("color", new BufferAttribute(new Float32Array(3), 3))
        // A planet shows a disc of seconds of arc, which averages the turbulence out: planets do not
        // twinkle, which is how an observer tells one from a star.
        mesh = new Points(geometry, PointSources.material(STAR_BRIGHTNESS_TIERS[STAR_BRIGHTNESS_TIERS.length - 1].size, false))
        PointSources.track(mesh)
        this.celestialGroup.add(mesh)
        this.bodyMeshes.set(key, mesh)
      }
      const colours = mesh.geometry.getAttribute("color") as BufferAttribute
      // A comet's head is not a point: its magnitude is a coma's, spread over minutes of arc at the
      // least, and it gets no fovea's contrast — its light over the frame's pixel, not over the
      // eye's minute (see PointSources, which divides by the latter). Drawn as a point, Ikeya-Seki's
      // head was a lamp at the end of its tail.
      const extended = key.startsWith("comet:") ? this.pointToPixel() : 1
      colours.setXYZ(0, hue[0] * arriving[0] * extended, hue[1] * arriving[1] * extended, hue[2] * arriving[2] * extended)
      colours.needsUpdate = true
    }
    mesh.position.set(x, y, z)
    this.setHitArea(key, x, y, z, visualRadius)
    // The Sun's own dazzle comes entirely from the lens-flare mesh below (its always-on glareOut
    // term — see LensFlareEffect.ts's own doc comment), not this sprite-based halo: setGlare's
    // opacity is a fixed function of real magnitude, so calling it for "sun" too would put a
    // second, differently-derived halo on top of the veil that already has the Sun's photometry in
    // it. Every other tracked body (Moon, Venus, ...) still gets the ordinary sprite halo.
    // The glare goes with the light that causes it: a magnitude of cloud is a magnitude less dazzle.
    // Adding 2.5·log10 rather than scaling the colour, because that is what the halo's own strength
    // function is written in terms of.
    if (key === "sun") {
      this.sunArriving = arriving
    }
    // A planet, a comet's head, a nova: points, whose veil is held over the point's own image.
    // Nor does a coma throw a point's veil: its light is spread over the head itself.
    if (key.startsWith("comet:")) this.disposeGlare(key)
    else if (key !== "sun") this.setGlare(key, x, y, z, arriving, (visualRadius / BODY_PLACEMENT_RADIUS) * (180 / Math.PI), SceneRenderer.POINT_VEIL_HOLD_DEG)
    if (key === "sun") {
      this.sunVisible = true
      const celestialScale = this.celestialGroup.scale.x
      this.sunWorldPosition.set(x * celestialScale, y * celestialScale + this.celestialGroup.position.y, z * celestialScale)
      if (!this.lensFlare) {
        // Built here, unconditionally, the same way setGlare's own halo already was above for
        // every other body: an eye is dazzled as a lens is (see LensFlareEffect.ts).
        this.lensFlare = buildLensFlare()
        this.lensFlare.uniforms.uStarPoints.value = this.starPoints
        this.scene.add(this.lensFlare.mesh)
      }
      // Its colour and strength are the Sun's light as it arrives, already reddened by the air (see sunArriving).
      this.applyDazzleStrength()
    }
  }

  /** The Moon needs a real crescent/gibbous *shape*, not just a dimmed flat color — a sphere lit
   * from an arbitrary angle can't produce that without a real light (deliberately out of scope,
   * see this class's own doc comment), so it's a camera-facing Sprite with a procedurally-drawn
   * phase texture instead (see createMoonPhaseTexture) — accurate for how the Moon actually looks
   * from Earth (its phase doesn't meaningfully depend on the camera's viewing angle around it).
   * `material.color` (which multiplies against the texture) carries the same altitude-based
   * atmospheric tint as setBodyMesh, so a low Moon reddens the same way a real moonrise does. */
  private setMoonMesh(position: HorizontalPosition & { phase: MoonPhase; magnitude: number; radiusDeg?: number }, magnitudeLimit: number): void {
    const key = "moon"
    // The Moon passes this at almost every phase — it is magnitude -10 at the quarter, six
    // magnitudes clear of what a daylit sky hides, which is exactly why a daytime Moon is an
    // ordinary sight. Only a sliver a day or so from new falls under it, and that one really is
    // lost next to the Sun.
    if (position.magnitude > magnitudeLimit || position.altitudeDeg < BODY_HIDE_BELOW_DEG) {
      this.disposeMesh(this.bodyMeshes.get(key))
      this.bodyMeshes.delete(key)
      this.disposeHitArea(key)
      this.disposeGlare(key)
      this.moonDisc = undefined
      GlassMaterial.setDisc("moon", undefined)
      return
    }
    const { x, y, z } = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, BODY_PLACEMENT_RADIUS)
    // Resolved like the Sun's: what arrives of its light over the solid angle of its LIT part, which
    // is what its magnitude already counts, is the luminance of that part.
    const through = this.cloudTransmission(position)
    const arriving = this.arrivingIlluminance(position, position.magnitude, through)
    // Its own size on the day: a disc 14 % wider at perigee than at apogee, with the same light over it
    // spread on that much more sky (the magnitude it is drawn from already counts the distance).
    const radiusDeg = position.radiusDeg ?? LunarDisc.MEAN_RADIUS_DEG
    const radius = BODY_PLACEMENT_RADIUS * Math.tan(radiusDeg * DEG_TO_RAD)
    const lit = Math.max(clamp(position.phase.illuminatedFraction, 0, 1), 0.01) * Math.PI * (radius / BODY_PLACEMENT_RADIUS) ** 2
    const tintColor = new Color(...arriving.map(value => Math.min(SceneRenderer.BRIGHTEST_RELATIVE, value / lit)) as [number, number, number])
    // Glass mirrors it from here, the probe leaving it out (see refreshReflections): its light over its whole disc.
    const wholeDisc = Math.PI * (radius / BODY_PLACEMENT_RADIUS) ** 2
    GlassMaterial.setDisc("moon", { direction: [x / BODY_PLACEMENT_RADIUS, y / BODY_PLACEMENT_RADIUS, z / BODY_PLACEMENT_RADIUS],
      radiusRad: radiusDeg * DEG_TO_RAD, radiance: arriving.map(value => Math.min(SceneRenderer.BRIGHTEST_RELATIVE, value / wholeDisc)) as [number, number, number] })
    // The disc is drawn again only once its lit part has moved by a fifth of a percent of its
    // width, a quarter of a pixel of the 128 px texture: the phase turns a thirtieth per day, so a
    // recording of minutes keeps one drawing where it used to draw and upload one per restatement.
    const phaseKey = `${position.phase.phaseFraction < 0.5}:${Math.round(clamp(position.phase.illuminatedFraction, 0, 1) * 500)}`
    let sprite = this.bodyMeshes.get(key)
    if (!(sprite instanceof Sprite)) {
      this.disposeMesh(sprite)
      // ADDED to the sky, not laid over it: the glow of the air is between the eye and the Moon, so it
      // is still there over the Moon's dark part. An opaque disc cut a black hole in a bright dusk sky
      // where a thin crescent (a sliver a fraction of a pixel wide) left only its dark side to be seen.
      sprite = new Sprite(new SpriteMaterial({ map: createMoonPhaseTexture(position.phase), color: tintColor, fog: false, blending: AdditiveBlending, depthWrite: false }))
      sprite.userData.phaseKey = phaseKey
      this.celestialGroup.add(sprite)
      this.bodyMeshes.set(key, sprite)
    } else {
      if (sprite.userData.phaseKey !== phaseKey) {
        sprite.material.map?.dispose()
        sprite.material.map = createMoonPhaseTexture(position.phase)
        sprite.userData.phaseKey = phaseKey
      }
      sprite.material.color.copy(tintColor)
    }
    sprite.scale.set(radius * 2, radius * 2, 1)
    sprite.position.set(x, y, z)
    // Its luminance as the eye's luminance weighs the three channels, for what is looked at without what burns out (see unclipped).
    this.moonDisc = { direction: new Vector3(x, y, z).normalize(), luminance: (0.2126 * arriving[0] + 0.7152 * arriving[1] + 0.0722 * arriving[2]) / lit }
    this.setHitArea(key, x, y, z, radius)
    this.setGlare(key, x, y, z, arriving, radiusDeg)
  }

  /**
   * The light a halo or a bow bends, from its source: how much, as a share of the light the
   * displays' gains were set for (see BENT_LIGHT_REFERENCE), and its colour through the air.
   */
  private bentLight(source: HorizontalPosition, magnitude: number, reference = BENT_LIGHT_REFERENCE): { scale: number, tint: [number, number, number] } {
    const [r, g, b] = this.arrivingIlluminance(source, magnitude, 1)
    const green = Math.max(g, 1e-30)
    return { scale: g / reference, tint: [r / green, 1, b / green] }
  }

  /** A colour of what is falling as the scene draws it: its shade times the light round it — the
   * horizon's, which is what a drop or a flake has most of around it. */
  private static litBySky(shade: Color, horizon: readonly [number, number, number]): Color {
    return SceneRenderer.litScratch.setRGB(shade.r * horizon[0], shade.g * horizon[1], shade.b * horizon[2])
  }
  private static readonly litScratch = new Color()

  /** What turns a point's light over the fovea's minute of arc into the same light over one pixel
   * of this frame: the ratio of the two solid angles, the pixel's read off the field and the
   * drawing buffer's height. */
  private pointToPixel(): number {
    const height = Math.max(1, this.renderer.getDrawingBufferSize(this.pointScratch).y)
    const pixel = ((this.camera.fov * Math.PI) / 180 / height) ** 2
    return Math.min(1, PointSources.CONE_SOLID_ANGLE / pixel)
  }
  private readonly pointScratch = new Vector2()

  /** How far round a point its veil is held, degrees: about the point's own drawn disc. */
  private static readonly POINT_VEIL_HOLD_DEG = 0.25

  /** The most a pixel is ever given, relative: under a half float's largest, which is 65 504. */
  private static readonly BRIGHTEST_RELATIVE = 60000

  /**
   * A body's illuminance at the eye, per channel and relative (see relativeScale), from its
   * magnitude above the atmosphere: through the air above the eye at its altitude, and the share
   * `through` the clouds let past.
   */
  private arrivingIlluminance(position: HorizontalPosition, magnitude: number, through: number): [number, number, number] {
    const air = this.air.transmittanceFromSpace(this.siteElevationM + this.observerElevationM, position.altitudeDeg)
    const illuminance = ForwardDiffraction.illuminanceOf(magnitude) * through * this.relativeScale
    return [air[0] * illuminance, air[1] * illuminance, air[2] * illuminance]
  }

  /** A colour scaled to a luminance of one: the hue alone. */
  private static unitLuminance(color: Color): [number, number, number] {
    const luminance = Photometry.luminanceOf([color.r, color.g, color.b])
    return luminance > 0 ? [color.r / luminance, color.g / luminance, color.b / luminance] : [1, 1, 1]
  }

  private setHitArea(key: string, x: number, y: number, z: number, visualRadius: number): void {
    let hitArea = this.hitAreas.get(key)
    if (!hitArea) {
      const material = new SpriteMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })
      hitArea = new Sprite(material)
      this.celestialGroup.add(hitArea)
      this.hitAreas.set(key, hitArea)
    }
    hitArea.position.set(x, y, z)
    // Only a record of the disc's size: the pointer is tested by angle (see pickBodyAt), not by casting at it.
    const size = visualRadius * 2
    hitArea.scale.set(size, size, 1)
  }

  private disposeHitArea(key: string): void {
    const hitArea = this.hitAreas.get(key)
    if (!hitArea) return
    hitArea.removeFromParent()
    hitArea.material.dispose()
    this.hitAreas.delete(key)
  }

  /** Stands (or removes) the veiling glare round a body in the eye — see Veil. `illuminance` is
   * what arrives of its light, relative; `sourceDeg` its disc's own angular radius. */
  private setGlare(key: string, x: number, y: number, z: number, illuminance: readonly [number, number, number], sourceDeg: number, innerDeg = 0): void {
    if (Veil.radiusDeg(Veil.K * Math.max(...illuminance)) <= Math.max(sourceDeg, innerDeg)) {
      this.disposeGlare(key)
      return
    }
    // Updated in place rather than disposed and rebuilt: this runs on every astronomy tick.
    let veil = this.glareSprites.get(key)
    if (!veil) {
      veil = new Veil(`veil:${key}`)
      this.celestialGroup.add(veil.mesh)
      this.glareSprites.set(key, veil)
    }
    veil.shine({ x, y, z }, illuminance, sourceDeg, innerDeg)
  }

  private disposeGlare(key: string): void {
    const veil = this.glareSprites.get(key)
    if (!veil) return
    veil.mesh.removeFromParent()
    veil.dispose()
    this.glareSprites.delete(key)
  }


  /**
   * Places the comet standing in this sky, head and tail.
   *
   * The head goes through setBodyMesh like any other bright point, which gives it the same real
   * glare, the same atmospheric reddening near the horizon and the same hover target as a planet.
   * That is the honest treatment: no coma diameter is on record in the catalog, so drawing a disc
   * of some chosen size would be inventing the one thing that separates a comet's head from a star.
   * What separates them here is the tail, which has a source (see CometTail).
   *
   * Held to the same visibility limit as everything else in this sky: a comet fainter than the sky
   * it stands in is not drawn. Several of these reached their recorded peak while inside the Sun's
   * own glare, and a reconstruction that painted them there anyway would be showing the reader
   * something nobody could have seen — while Ikeya-Seki, at magnitude -9, clears a daylit sky and
   * IS drawn, exactly as it was seen.
   */
  private buildComet(comet: SceneComet | undefined, magnitudeLimit: number): void {
    const key = comet && `comet:${comet.id}`
    if (!comet || !key || comet.magnitude > magnitudeLimit) {
      this.disposeComet()
      return
    }
    // A different apparition than last tick — two only ever overlap in the odd year, but when they
    // do the one that stops being brightest has to come down.
    if (this.cometKey && this.cometKey !== key) this.disposeComet()
    const brightness = magnitudeToBrightness(comet.magnitude, magnitudeLimit)
    const scale = starColorScale(brightness)
    this.cometKey = key
    this.setBodyMesh(key, comet.position, PLANET_VISUAL_RADIUS * (0.5 + 0.5 * brightness), new Color(scale, scale, scale), comet.magnitude)
    if (!this.cometTail) {
      this.cometTail = new CometTail(BODY_PLACEMENT_RADIUS)
      // In the celestial group with everything else at infinity, so it follows the observer's own
      // eye height the way the stars do.
      this.celestialGroup.add(this.cometTail.object)
    }
    // Drawn from the head even when the head itself is below the horizon, which is not an oversight:
    // a comet whose head has set can still stand its tail up out of the twilight, and several of
    // these were first noticed exactly that way.
    this.cometTail.set(comet.position, comet.tailEnd, brightness)
  }

  /**
   * Puts the ice display around whichever light source can make one.
   *
   * The Sun when it is up, and the MOON when it is not — moon halos and moondogs are the same
   * physics on a source a hundred thousand times fainter, and they are reported as often as the
   * solar ones because a ring around the Moon at night is a stranger sight than one around the Sun.
   *
   * Driven by the weather that was looked up: the high deck is the ice, the lower decks are what
   * stands between it and the observer. A sky with no cirrus draws nothing at all, which is most
   * skies, and a hand-authored sky that never stated its ice cloud also draws nothing rather than
   * inventing some.
   */
  private buildIceHalos(sun: HorizontalPosition, moon: HorizontalPosition & { magnitude: number }): void {
    if (!this.iceHalos) {
      this.iceHalos = new IceHaloEffect()
      this.iceHalos.setCloudOffset(this.cloudFieldOffset)
      // A display is traced over a second or so of frames, and a reader who has PAUSED to look at
      // the sky is exactly the reader waiting for it — so it asks for the repaint itself rather
      // than waiting for an animation loop that only runs during playback.
      this.iceHalos.onReady = () => this.render()
      this.celestialGroup.add(this.iceHalos.object)
    }
    // Traced as fast as the thread allows while the first frame waits for it — there is no frame to keep.
    this.iceHalos.setUrgent(Boolean(this.skyHoldUntilMs))
    const ice = this.highCloudCover()
    const cirrusMask = this.layeredClouds?.cirrusMask
    this.iceHalos.setCloudOffset(cirrusMask?.offset ?? this.cloudFieldOffset)
    this.layeredClouds?.hostHalo(this.iceHalos)
    if (ice === undefined) {
      this.iceHalos.update({ x: 0, y: 1, z: 0 }, -1, 0, [1, 1, 1], { cover: 0, layerHeight: CIRRUS_LAYER_HEIGHT }, 0)
      return
    }
    // The real lower decks when the record gave them, and the total cover as a stand-in when
    // nobody asked — never the total minus the ice, which the decks overlapping makes unsound.
    const lower = this.lowerCloudCover()
    // The Sun while the ice deck can still see it, which outlasts the observer's own sunset: the
    // crystals are eight kilometres up and stay in sunlight for minutes after the ground is in
    // shadow. That interval is exactly when pillars are photographed, so cutting the display at
    // the observer's horizon would throw away the sight the form is famous for.
    const lit = // The deck's REAL height, not the scene-unit one just above: this has to come out as an angle,
    // and CIRRUS_LAYER_HEIGHT is a look. Passing that one put the ice at 2.6 km and cut a quarter of
    // an hour of pillar off the end of the day.
    IceHalos.deckLitUntilDeg(IceHalos.DECK_HEIGHT_M)
    const source = sun.altitudeDeg > -lit ? sun : moon
    const light = this.bentLight(source, source === sun ? ScatteredSky.SUN_MAGNITUDE : moon.magnitude)
    const strength = IceHalos.strength(ice, lower, source.altitudeDeg, lit) * light.scale
    const { x, y, z } = horizontalToCartesian(source.altitudeDeg, source.azimuthDeg, 1)
    // The very veil that is drawn, so the display is broken exactly where the sky is clear.
    this.iceHalos.update(
      { x, y, z },
      source.altitudeDeg,
      strength,
      light.tint,
      { cover: cirrusMask?.cover ?? ice, layerHeight: cirrusMask?.layerHeight ?? CIRRUS_LAYER_HEIGHT },
      cirrusMask?.iceCrystalAlignment ?? this.weather.iceCrystalAlignment ?? DEFAULT_ICE_CRYSTAL_ALIGNMENT,
      this.weather.rareIceCrystals
    )
  }

  /**
   * Puts the bows of falling water opposite whichever light source could have made them.
   *
   * The Sun when it is up, and the MOON when it is not: a moonbow is the same physics on a source
   * hundreds of thousands of times fainter, it is reported by people who did not know such a thing
   * existed, and it comes out WHITE — see RainbowEffect.MOON_SATURATION. Unlike the ice display, this
   * weighs the moon's PHASE, because a moonbow is only ever seen within a day or two of full while a
   * ring round a half moon is an ordinary sight.
   *
   * Driven by the weather that was looked up, and by two ingredients that are BOTH in the record for
   * once (see Rainbows.strength): water falling, and a source that can reach it. A sky with no rain
   * draws nothing at all, which is most skies.
   */
  private buildRainbow(sun: HorizontalPosition, moon: HorizontalPosition & { magnitude: number }): void {
    if (!this.rainbow) {
      this.rainbow = new RainbowEffect()
      this.celestialGroup.add(this.rainbow.object)
    }
    // Only water makes a bow. Snow and hail are ice, and irregular ice at that: they make the halo
    // family or they make nothing, and neither is this.
    const rain = this.weather.precipitationType === "rain" ? this.weather.precipitationIntensity * (this.weather.precipitationAmount ?? 1) : 0
    const bySun = sun.altitudeDeg > 0
    const source = bySun ? sun : moon
    // The deck that stands between the source and the rain, which is what "the Sun broke through"
    // is about — the same reading the ice display takes of the same field, and for the same reason:
    // the total cover would count a cirrus veil as a blocker, and a veil dims a bow rather than
    // preventing it.
    const blocking = this.lowerCloudCover()
    const light = this.bentLight(source, bySun ? ScatteredSky.SUN_MAGNITUDE : moon.magnitude, BOW_LIGHT_REFERENCE)
    const strength = Rainbows.strength(rain, blocking, source.altitudeDeg) * light.scale
    if (strength <= 0) {
      this.rainbow.update({ x: 0, y: 1, z: 0 }, 0, [1, 1, 1], true)
      return
    }
    const { x, y, z } = horizontalToCartesian(source.altitudeDeg, source.azimuthDeg, 1)
    this.rainbow.update({ x, y, z }, strength, light.tint, bySun)
  }

  /**
   * Turns the Galaxy and the dust of the Solar System to face the observer, and says how bright the
   * sky they stand in was.
   *
   * Nothing is placed here and nothing is decided here — see SkyGlowEffect, which owns both models
   * and the one question that matters about them (whether the sky was dark enough). What this does
   * is the part only a renderer can: build the two frames out of directions in THIS scene, from
   * the same transform the star field's own positions come through.
   *
   * The galactic frame is a full basis, three axes, because a band that wraps the whole sky has to
   * know which way round it goes. The ecliptic frame is two directions only — the pole, and where
   * the Sun's own longitude lies in the plane — because the dust cloud is symmetric about both
   * planes it has, so there is no third thing to know.
   */
  private buildSkyGlow(astronomy: SceneAstronomy, skyZenith: RgbColor): void {
    if (!astronomy.frame) {
      this.skyGlow?.hide()
      return
    }
    if (!this.skyGlow) {
      this.skyGlow = new SkyGlowEffect()
      this.skyGlow.setWithheld(Boolean(this.skyHoldUntilMs))
      // A map arriving a second after the sky it belongs to still has to be shown, and a reader who
      // has paused on a night scene has no animation loop running to show it — the same reason the
      // ice display asks for its own repaint.
      this.skyGlow.onReady = () => this.render()
      this.celestialGroup.add(this.skyGlow.object)
    }
    const { date, observer } = astronomy.frame
    const axes = SkyFrames.galactic(date, observer)
    const centre = SceneRenderer.directionOf(axes.centre)
    const rotation = SceneRenderer.directionOf(axes.rotation)
    const pole = SceneRenderer.directionOf(axes.pole)
    // Rows, not columns: multiplying a scene direction by this gives its coordinates IN the
    // galactic frame, which is what the shader wants.
    const galactic = new Matrix3().set(
      centre.x, centre.y, centre.z,
      rotation.x, rotation.y, rotation.z,
      pole.x, pole.y, pole.z
    )
    const eclipticPole = SceneRenderer.directionOf(SkyFrames.eclipticPole(date, observer))
    const sun = SceneRenderer.directionOf(astronomy.sun)
    // The Sun's own longitude: itself, with the part of it that sticks out of the ecliptic taken
    // away. The Sun is never more than a fraction of a degree off that plane anyway, so this is
    // very nearly the Sun's own direction — it is written as a projection because near the poles of
    // the sky the difference between "toward the Sun" and "toward the Sun's longitude" is the
    // difference between the cone standing up and lying down.
    const sunLongitude = sun.clone().addScaledVector(eclipticPole, -sun.dot(eclipticPole)).normalize()
    this.skyGlow.update({
      galactic,
      eclipticPole,
      sunLongitude,
      sunDirection: sun,
      sunAltitudeDeg: astronomy.sun.altitudeDeg,
      moon: {
        direction: SceneRenderer.directionOf(astronomy.moon),
        altitudeDeg: astronomy.moon.altitudeDeg,
        phaseAngleDeg: NightSkyBrightness.phaseAngleOf(astronomy.moon.phase.illuminatedFraction)
      },
      lightPollution: this.lightPollution,
      // What this renderer is ACTUALLY painting the sky with right now, which is the reference the
      // glows are stated against: they are added as a fraction of its brightness, so a band stays
      // exactly as many times brighter than its background as the physics says, whatever the colour
      // table happens to be doing. Taken at the zenith and used over the whole dome — a band low
      // down therefore reads weaker against a horizon the table paints brighter, which is also what
      // a observer sees, and the extinction the shader applies pushes the same way.
      skyColor: new Vector3(skyZenith[0], skyZenith[1], skyZenith[2])
    })
  }

  /** A position in the sky as a unit direction in this scene's own axes. */
  private static directionOf(position: HorizontalPosition): Vector3 {
    const { x, y, z } = horizontalToCartesian(position.altitudeDeg, position.azimuthDeg, 1)
    return new Vector3(x, y, z).normalize()
  }

  /** Takes down whatever comet was drawn, head, halo, hover target and tail. */
  /**
   * Places the novae standing in this sky.
   *
   * Through setBodyMesh like a planet, which is what a new star brighter than every star around it
   * is owed: the same glare, the same reddening near the horizon, a hover target. White, as a nova
   * near its peak is; the colour it takes on weeks later is too faint for an eye to see.
   *
   * Held to the one visibility limit of this sky, so SN 1006 at magnitude -7.5 is drawn beside a
   * daylit Sun and a magnitude-five nova is drawn only for a dark sky or a long exposure.
   */
  private buildNovae(novae: ReadonlyArray<SceneNova>, magnitudeLimit: number): void {
    const drawn = new Set<string>()
    for (const nova of novae) {
      if (nova.magnitude > magnitudeLimit) continue
      const key = `nova:${nova.id}`
      drawn.add(key)
      const brightness = magnitudeToBrightness(nova.magnitude, magnitudeLimit)
      const scale = starColorScale(brightness)
      this.setBodyMesh(key, nova.position, PLANET_VISUAL_RADIUS * (0.5 + 0.5 * brightness), new Color(scale, scale, scale), nova.magnitude)
    }
    for (const key of this.novaKeys) {
      if (drawn.has(key)) continue
      this.disposeMesh(this.bodyMeshes.get(key))
      this.bodyMeshes.delete(key)
      this.disposeHitArea(key)
      this.disposeGlare(key)
    }
    this.novaKeys = drawn
  }

  private disposeComet(): void {
    this.cometTail?.set(undefined, undefined, 0)
    if (!this.cometKey) return
    this.disposeMesh(this.bodyMeshes.get(this.cometKey))
    this.bodyMeshes.delete(this.cometKey)
    this.disposeHitArea(this.cometKey)
    this.disposeGlare(this.cometKey)
    this.cometKey = undefined
  }

  private buildPlanets(planets: ReadonlyArray<ScenePlanet>, magnitudeLimit: number): void {
    // The comet's key is seeded in because this sweep removes every body mesh it does not
    // recognise, and buildComet runs after it: without this the comet would be disposed and rebuilt
    // on every single tick, taking its glare halo with it.
    const seen = new Set<string>(["sun", "moon", ...(this.cometKey ? [this.cometKey] : []), ...this.novaKeys])
    for (const planet of planets) {
      // Venus at its brightest is the only planet that clears a daylit sky, which is precisely the
      // one people do report seeing by day — and take for something else. Mars and Saturn at
      // magnitude one do not, and were being drawn in broad daylight until this line.
      if (planet.magnitude > magnitudeLimit) continue
      seen.add(planet.body)
      const brightness = magnitudeToBrightness(planet.magnitude, magnitudeLimit)
      const scale = starColorScale(brightness)
      const baseColor = PLANET_COLORS[planet.body] ?? new Color(1, 1, 1)
      const color = new Color(baseColor.r * scale, baseColor.g * scale, baseColor.b * scale)
      const radius = PLANET_VISUAL_RADIUS * (0.5 + 0.5 * brightness)
      this.setBodyMesh(planet.body, planet.position, radius, color, planet.magnitude)
    }
    for (const key of [...this.bodyMeshes.keys()]) {
      if (!seen.has(key)) {
        this.disposeMesh(this.bodyMeshes.get(key))
        this.bodyMeshes.delete(key)
        this.disposeHitArea(key)
        this.disposeGlare(key)
      }
    }
  }

  /** Builds the real star field: filters the catalog to what's actually visible right now (above
   * the horizon, and brighter than visibleMagnitudeLimit's sky-glare threshold), transforms each
   * surviving star's fixed J2000 RA/dec to today's alt/az via HorizontalFrame (precessed), and buckets by
   * magnitudeToBrightness into the same size tiers/twinkle machinery as before — only the source
   * of positions/brightness changed, not how they're rendered. */
  private buildStars(stars: SceneAstronomy["stars"], magnitudeLimit: number): void {
    this.namedStars = []
    if (!stars || stars.catalog.count === 0) {
      this.disposeStarTiers()
      this.syncAnimationLoop() // stars gone, but precipitation/lightning may still need the loop
      return
    }
    const { catalog, date, observer } = stars
    const horizontalFrame = new HorizontalFrame(date, observer)
    // Seeds only the twinkle jitter now (real positions/brightness come from the catalog) — kept
    // deterministic so a star's twinkle phase doesn't jump around between renders.
    const jitterRandom = mulberry32(1337)

    const visibleStars: { x: number; y: number; z: number; brightness: number; illuminance: readonly number[]; phase: number; speedFactor: number }[] = []
    const eyeAltitudeM = this.siteElevationM + this.observerElevationM
    for (let i = 0; i < catalog.count; i++) {
      const mag = catalog.mag[i]
      // BREAK, not continue: the catalogue is sorted brightest first (see StarCatalogs), so the
      // first star too faint to record is the end of the work rather than one row to skip. It is
      // what lets the deeper tier be carried for the recordings that need it without every other
      // scene paying to walk past 57 000 stars it will never draw.
      //
      // Measured on one recording with the whole 83 479-star catalogue in memory, so the only thing
      // changing is the threshold: 14 ms to restate the sky at a two-hundred-and-fiftieth of a
      // second, 19 ms for the eye, 50 ms at twenty seconds — where 3 087 star pixels are drawn
      // against the eye's 348. The cost follows what is DRAWN, which is the only thing it should
      // follow.
      if (mag > magnitudeLimit) break
      const { altitudeDeg, azimuthDeg } = horizontalFrame.position(catalog.ra[i], catalog.dec[i])
      if (altitudeDeg < BELOW_HORIZON_CUTOFF_DEG) continue
      const { x, y, z } = horizontalToCartesian(altitudeDeg, azimuthDeg, STAR_RADIUS)
      visibleStars.push({
        x,
        y,
        z,
        brightness: magnitudeToBrightness(mag, magnitudeLimit),
        illuminance: this.air.transmittanceFromSpace(eyeAltitudeM, altitudeDeg).map(through => through * ForwardDiffraction.illuminanceOf(mag)),
        phase: jitterRandom() * Math.PI * 2,
        speedFactor: 0.7 + jitterRandom() * 0.6
      })
    }

    // The same sky, walked a second time over the 499 stars that have a name — under the same two
    // filters, so nothing is offered for hovering that is not actually drawn: a star below the
    // horizon, or one the daylight has washed out, must not answer to the pointer.
    for (const star of BRIGHT_STARS) {
      if (star.mag > magnitudeLimit) continue
      const { altitudeDeg, azimuthDeg } = horizontalFrame.position(star.raHours, star.decDeg)
      if (altitudeDeg < BELOW_HORIZON_CUTOFF_DEG) continue
      const { x, y, z } = horizontalToCartesian(altitudeDeg, azimuthDeg, STAR_RADIUS)
      this.namedStars.push({ star, direction: new Vector3(x, y, z).normalize(), altitudeDeg })
    }

    this.starTiers = STAR_BRIGHTNESS_TIERS.map((tier, tierIndex) => {
      const tierStars = visibleStars.filter(star => starBrightnessTierIndex(star.brightness) === tierIndex)
      const positions = new Float32Array(tierStars.length * 3)
      const brightness = new Float32Array(tierStars.length)
      const illuminance = new Float32Array(tierStars.length * 3)
      const phase = new Float32Array(tierStars.length)
      const speedFactor = new Float32Array(tierStars.length)
      tierStars.forEach((star, i) => {
        positions[i * 3] = star.x
        positions[i * 3 + 1] = star.y
        positions[i * 3 + 2] = star.z
        brightness[i] = star.brightness
        illuminance.set(star.illuminance, i * 3)
        phase[i] = star.phase
        speedFactor[i] = star.speedFactor
      })
      const geometry = new BufferGeometry()
      geometry.setAttribute("position", new BufferAttribute(positions, 3))
      // Each star's own scintillation seed (see PointSources.SCINTILLATION_GLSL): its drawn phase,
      // so that it keeps twinkling its own way across rebuilds.
      geometry.setAttribute("seed", new BufferAttribute(phase.map(value => value / (2 * Math.PI)), 1))
      const colorAttribute = new BufferAttribute(new Float32Array(tierStars.length * 3), 3)
      geometry.setAttribute("color", colorAttribute)
      // The stars move and may change tier, but the tier's shader stays identical. Retain its
      // material across exposure samples so updating positions does not recompile round points.
      let points = this.starTiers[tierIndex]?.points
      if (points) {
        points.geometry.dispose()
        points.geometry = geometry
      } else {
        points = new Points(geometry, PointSources.material(tier.size))
        PointSources.track(points)
        this.celestialGroup.add(points)
      }
      return { points, colorAttribute, brightness, illuminance, phase, speedFactor }
    })
    // Populates real initial colors synchronously (single source of truth for the color
    // formula — see updateTwinkle) before the very first render(), which setAstronomy() calls
    // right after buildStars() returns — otherwise that first frame would show default black.
    this.starColoursRelative = Number.NaN
    this.updateTwinkle(this.twinkleSeconds)
    this.startTwinkle()
  }

  /** Rewrites each star tier's per-vertex color buffer for the current time — the CPU-side
   * "twinkle": no shader needed at these star counts (a few thousand Math.sin calls and a
   * small buffer re-upload per frame, well under a millisecond of work). */
  /** Where the twinkle last was, so a change of adaptation redraws the stars at the same instant. */
  private twinkleSeconds = 0

  /** The adaptation the stars' colours were last written for — see updateTwinkle. */
  private starColoursRelative = Number.NaN

  /**
   * Moves the twinkle on, and rewrites the stars' light only when the eye's adaptation changed.
   *
   * The twinkle itself is the GPU's now (see PointSources.SCINTILLATION_GLSL), physical rather than
   * one slow wave: this used to rewrite and upload every star's colour at every frame.
   */
  private updateTwinkle(timeSeconds: number): void {
    PointSources.setTime(timeSeconds)
    const relative = this.relativeScale
    if (relative === this.starColoursRelative) return
    this.starColoursRelative = relative
    for (const tier of this.starTiers) {
      const colors = tier.colorAttribute.array as Float32Array
      for (let i = 0; i < tier.brightness.length; i++) {
        colors[i * 3] = tier.illuminance[i * 3] * relative
        colors[i * 3 + 1] = tier.illuminance[i * 3 + 1] * relative
        colors[i * 3 + 2] = tier.illuminance[i * 3 + 2] * relative
      }
      tier.colorAttribute.needsUpdate = true
    }
  }

  /** Rebuilds the cloud shell from scratch on every call (same "full rebuild, no dirty tracking"
   * style as buildSky/buildGround/buildStars) — cheap, one mesh. Picks a static base color — the
   * CLOUD_LIGHT_COLOR/CLOUD_DARK_COLOR lerp by cloudDarkness, computed once here since darkness
   * doesn't change without a new weather object (see setWeather's own doc comment). Sun-driven
   * lighting is applied separately and continuously by updateCloudLighting, called every
   * setAstronomy tick. */
  private buildClouds(): void {
    if (this.cloudRendering === "volume" || this.weather.cloudLayers !== undefined) {
      if (!this.layeredClouds) {
        this.disposeCloudSystem()
        this.layeredClouds = new LayeredCloudSystem(this.celestialGroup, CLOUD_RADIUS, this.cloudRendering)
      }
      this.disposeCirrus()
      this.layeredClouds.hostHalo(this.iceHalos)
      this.layeredClouds.update(this.weather, this.observerElevationM + 1.6)
      this.layeredClouds.setOffsets(this.cloudOffsetM, this.cloudLayerOffsetsM, this.cloudAgeS)
      if (this.skyEventCloudLights.size > 0) this.layeredClouds.setLights([...this.skyEventCloudLights.values()].flat(), this.camera.position)
      if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
      return
    }
    // The water deck only. Driven by the lower cover where the record gave one, because the ice now
    // has a deck of its own and adding the total would draw the cirrus twice.
    const cover = this.lowerCloudCover()
    if (cover <= 0) {
      this.disposeCloudSystem()
      return
    }
    const darkness = this.weather.cloudDarkness
    const baseColor = new Color(
      CLOUD_LIGHT_COLOR[0] + (CLOUD_DARK_COLOR[0] - CLOUD_LIGHT_COLOR[0]) * darkness,
      CLOUD_LIGHT_COLOR[1] + (CLOUD_DARK_COLOR[1] - CLOUD_LIGHT_COLOR[1]) * darkness,
      CLOUD_LIGHT_COLOR[2] + (CLOUD_DARK_COLOR[2] - CLOUD_LIGHT_COLOR[2]) * darkness
    )
    // Interpolated weather changes on every tick. Keep the surface and its GPU program;
    // coverage, colour and altitude are uniforms, not reasons to compile another material.
    if (this.cloudMesh && this.cloudUniforms) {
      this.cloudUniforms.coverage.value = cover
      this.cloudUniforms.baseColor.value.copy(baseColor)
      this.syncCloudLayer()
      if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
      return
    }
    this.disposeCloudSystem()
    const { material, uniforms } = buildCloudMaterial(baseColor, cover, Math.abs(this.cloudLayerOffset()))
    this.cloudMaterial = material
    this.cloudUniforms = uniforms
    uniforms.fieldOffset.value.copy(this.cloudFieldOffset)
    uniforms.uBelowM.value = this.observerElevationM - (this.weather.cloudBaseM ?? DEFAULT_CLOUD_BASE_M)
    // Seeds real lighting immediately from the last known sun position — see lastSunPosition's own
    // comment for why this can't just wait for the next setAstronomy tick.
    if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
    const geometry = buildCloudGeometry(CLOUD_RADIUS)
    this.cloudMesh = new Mesh(geometry, material)
    // Above the deck? Turn the same shell upside down, so its dome opens downwards and the observer
    // looks at the TOP of the cloud layer — the one thing a ground-anchored dome could never show.
    this.faceCloudDeck(this.cloudMesh, this.cloudLayerOffset())
    // In the celestial group, i.e. centred on the observer, for a reason that is the cloud
    // shader's own: it shades each vertex from the direction between the DOME'S CENTRE and that
    // vertex, then projects it onto a flat layer (see CloudSystem's CLOUD_LAYER_HEIGHT). That is
    // only the view ray if the camera sits at that centre. Left at ground level, a observer merely
    // climbing a few hundred metres broke the assumption and the layer came out bent into a
    // fish-eye arc, then vanished entirely once past the dome's own 700-unit radius.
    this.celestialGroup.add(this.cloudMesh)
  }

  /** How much of the sky the WATER decks covered — the record's own figure where there is one, and
   * the total as a stand-in when a scene was written by hand. */
  private lowerCloudCover(): number {
    if (this.weather.cloudLayers) return 1 - this.weather.cloudLayers.filter(layer => layer.type !== "cirrus")
      .reduce((clear, layer) => clear * (1 - layer.coverage), 1)
    return this.weather.lowerCloudCover ?? this.weather.cloudCover
  }

  /** Approximate aggregate for the legacy optical-effect strength model, not reported total cover. */
  private highCloudCover(): number | undefined {
    if (this.weather.cloudLayers) return 1 - this.weather.cloudLayers.filter(layer => layer.type === "cirrus")
      .reduce((clear, layer) => clear * (1 - layer.coverage), 1)
    return this.weather.highCloudCover
  }

  /**
   * The ice deck, drawn as what it is.
   *
   * Its own mesh rather than a setting on the water one, because almost everything about it differs:
   * it sits three or four times higher, it is fibrous instead of billowy, it is translucent enough
   * to see the Sun through — which is the whole reason it can make a halo — and it occludes nothing,
   * so it stays out of the CPU-side field the shape occlusion reads.
   *
   * Until this existed, describing a cirrus veil produced a halo and no cloud: the ice was an
   * invisible ingredient. Worse, when a hand-authored scene put the ONE deck up at cirrus height,
   * the water shading drew it as a field of white dots that a reader took for stars at midday.
   */
  private buildCirrus(): void {
    const cover = this.weather.highCloudCover ?? 0
    if (this.layeredClouds || cover <= 0) {
      this.disposeCirrus()
      return
    }
    if (this.cirrusMesh && this.cirrusUniforms) {
      this.cirrusUniforms.coverage.value = cover
      if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
      return
    }
    const { material, uniforms } = buildCloudMaterial(new Color(...CLOUD_LIGHT_COLOR), cover, CIRRUS_LAYER_HEIGHT, 1)
    this.cirrusMaterial = material
    this.cirrusUniforms = uniforms
    uniforms.uBelowM.value = this.observerElevationM - 8000
    uniforms.fieldOffset.value.copy(this.cloudFieldOffset)
    if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
    this.cirrusMesh = new Mesh(buildCloudGeometry(CLOUD_RADIUS * 1.04), material)
    // Behind the water deck, and behind the ice optics, so a lower cloud paints over it.
    this.cirrusMesh.renderOrder = CLOUD_RENDER_ORDER - 1
    this.celestialGroup.add(this.cirrusMesh)
  }

  private disposeCirrus(): void {
    if (this.cirrusMesh) {
      this.cirrusMesh.removeFromParent()
      this.cirrusMesh.geometry.dispose()
    }
    this.cirrusMaterial?.dispose()
    this.cirrusMesh = undefined
    this.cirrusMaterial = undefined
    this.cirrusUniforms = undefined
  }

  /**
   * Where the cloud deck sits relative to the observer's own eye, in scene units: positive when the
   * deck is overhead (the usual case), negative when the observer is above it — an aircraft, a
   * mountain top. Both the deck's own perspective compression (the shader's layerHeight) and which
   * way its shell has to face come from this one number, so a recording stating a real cloud base
   * and a real observer altitude gets the right side of the deck for free.
   */
  /** Re-aims an already-built deck at the observer's current altitude: how compressed it looks and
   * which way its shell faces, no geometry rebuild. */
  private syncCloudLayer(): void {
    this.layeredClouds?.update(this.weather, this.observerElevationM + 1.6)
    const offset = this.cloudLayerOffset()
    if (this.cloudUniforms) {
      this.cloudUniforms.layerHeight.value = Math.abs(offset)
      this.cloudUniforms.uBelowM.value = this.observerElevationM - (this.weather.cloudBaseM ?? DEFAULT_CLOUD_BASE_M)
    }
    if (this.cirrusUniforms) this.cirrusUniforms.uBelowM.value = this.observerElevationM - 8000
    if (this.cloudMesh) this.faceCloudDeck(this.cloudMesh, offset)
  }

  /** Which way the legacy deck's shell faces, and where it draws: under the eye it also stands
   * between the eye and any rain beneath it, so it goes over the rainbow — the same rule the
   * layered decks follow in LayeredCloudSystem.deckOrder. */
  private faceCloudDeck(mesh: Mesh, offset: number): void {
    const below = offset < 0
    mesh.scale.y = below ? -1 : 1
    mesh.renderOrder = below ? LayeredCloudSystem.deckOrder(true, 0, 1) : CLOUD_RENDER_ORDER
  }

  private cloudLayerOffset(): number {
    const baseM = this.weather.cloudBaseM ?? DEFAULT_CLOUD_BASE_M
    const units = (baseM - this.observerElevationM) * CLOUD_UNITS_PER_METRE
    return Math.sign(units || 1) * Math.max(Math.abs(units), CLOUD_MIN_LAYER_UNITS)
  }

  /** Cheap per-tick uniform refresh (no geometry rebuild) — updates only the time-varying lighting
   * terms (sun direction/color, ambient) on cloudUniforms, driven by the app's real current sun
   * position/atmosphericTint instead of a hardcoded time-of-day color table. */
  private updateCloudLighting(_sun: HorizontalPosition, groundColor: [number, number, number]): void {
    // Whichever decks exist, and NOT gated on the water one: a sky with cirrus and nothing below it
    // used to leave the ice deck unlit, because this returned early on the water deck's absence.
    const decks = [this.cloudUniforms, this.cirrusUniforms].filter((deck): deck is CloudUniforms => deck !== undefined)
    if (decks.length === 0 && !this.layeredClouds) return
    const direction = this.cloudBeamDirection
    // The beam as light on a white surface facing it, E/π, in the scene's relative units: what the
    // decks' own shading, written for a light of one, multiplies. The Sun's by day, the Moon's by
    // night (see updateCelestialLight) — Chiles-Whitted's clouds are lit by the Moon or by nothing.
    const [r, g, b] = this.cloudBeam.map(value => value / Math.PI)
    // A flash lights the deck from inside and below, evenly: an ambient term, not a direction.
    // Lit from inside and below: the flash's light on a white surface, E/π.
    const flash = (this.lightningLevel * LIGHTNING_ILLUMINANCE_LUX * this.relativeScale) / Math.PI
    const ambient = new Color(groundColor[0] + LIGHTNING_COLOR.r * flash, groundColor[1] + LIGHTNING_COLOR.g * flash, groundColor[2] + LIGHTNING_COLOR.b * flash)
    // The layered decks are not scaled by the height of the source: a cloud's side faces it, and
    // only the Earth's curve takes a low Sun from it (see LayeredCloudSystem.sunVisibility).
    if (this.layeredClouds) {
      // The clear sky integrated over the hemisphere, independent of the light
      // measured under this very cloud. Keep lightning in both ambient terms.
      const sky = this.scatteredSky?.ambient?.skyIrradiance
      const diffuse = sky ? new Color(sky[0] / Math.PI + LIGHTNING_COLOR.r * flash,
        sky[1] / Math.PI + LIGHTNING_COLOR.g * flash, sky[2] / Math.PI + LIGHTNING_COLOR.b * flash) : ambient
      this.layeredClouds.setLighting(direction.clone(), new Color(r, g, b), ambient, diffuse)
    }
    this.layeredClouds?.setLightFromBelow(this.townsUnderClouds(), this.townsAround?.cloudTable())
    const level = Math.max(0, direction.y)
    for (const deck of decks) {
      deck.sunDir.value.copy(direction)
      deck.sunColor.value.setRGB(r * level, g * level, b * level)
      deck.ambientColor.value.copy(ambient)
    }
  }



  /**
   * How many times brighter than the towns' glow of a clear zenith the base of a low overcast over them is. Kyba et al. (2011), "Cloud coverage
   * acts as an amplifier for ecological light pollution in urban ecosystems", PLoS ONE 6(3): e17307, measured overcast skies over Berlin up to
   * ten times as bright as clear ones; the same follows from the light itself: the clear zenith is what a few tenths of an optical depth of
   * air scatter back of the towns' light going up, the base of a cloud is what a surface of albedo 0.7 sends back of all of it.
   */
  static readonly TOWNS_UNDER_OVERCAST = 10
  /** The colour the towns' glow is drawn in (see ScatteredSky.artificialXyzs): their lamps' mix, a 3 000 K white. */
  private static readonly TOWNS_KELVINS = 3000

  /**
   * The light of the towns on the base of the clouds, as the base shows it, in the scene's light: the recording's light pollution (see
   * Sighting.lightPollution), its artificial zenith made TOWNS_UNDER_OVERCAST times brighter, in the towns' colour. Black for a natural sky.
   * Without it, a low overcast over the suburbs of a city was drawn black at night, and a searchlight's patches lit a cloud nobody could see.
   */
  private townsUnderClouds(): [number, number, number] {
    const candelas = NightSkyBrightness.artificialZenithNanolamberts(this.lightPollution) * ScatteredSky.CANDELAS_PER_NANOLAMBERT
    if (candelas <= 0) return [0, 0, 0]
    const level = candelas * SceneRenderer.TOWNS_UNDER_OVERCAST * this.relativeScale
    const colour = LampColour.ofTemperature(SceneRenderer.TOWNS_KELVINS)
    return [colour[0] * level, colour[1] * level, colour[2] * level]
  }

  private disposeCloudSystem(): void {
    this.layeredClouds?.dispose()
    this.layeredClouds = undefined
    if (this.cloudMesh) {
      this.cloudMesh.removeFromParent()
      this.cloudMesh.geometry.dispose()
    }
    this.cloudMaterial?.dispose()
    this.cloudMesh = undefined
    this.cloudMaterial = undefined
    this.cloudUniforms = undefined
  }

  /** Removes+disposes the current precipitation Points/geometry/material. Unlike disposeMesh, this
   * never touches the texture referenced by uniforms.uTexture — that's one of the shared/cached
   * procedural textures from getPrecipitationTexture, reused across every future buildPrecipitation()
   * call (including after a type switch, e.g. snow -> hail -> snow again); disposing it here would
   * leave the module-level cache holding a reference to an already-disposed GPU texture, and the next
   * getPrecipitationTexture(type) call would return that same dead object instead of rebuilding it,
   * rendering blank. (ShaderMaterial.dispose() itself never cascades into uniform textures anyway —
   * this is about never adding that behavior later, not undoing something dispose() already does.) */
  private disposePrecipitationPoints(): void {
    if (this.precipitationPoints) {
      this.precipitationPoints.removeFromParent()
      this.precipitationPoints.geometry.dispose()
      ;(this.precipitationPoints.material as ShaderMaterial).dispose()
    }
    this.precipitationPoints = undefined
    this.precipitationPositions = undefined
    this.precipitationPhase = undefined
    this.precipitationSpeedJitter = undefined
    this.precipitationWobbleFreqJitter = undefined
    this.precipitationWobbleAmpJitter = undefined
    this.precipitationBounceRemaining = undefined
    this.precipitationBounceHeight = undefined
    this.precipitationBounceDuration = undefined
    this.precipitationBounceVelX = undefined
    this.precipitationBounceVelZ = undefined
    this.precipitationUniforms = undefined
  }

  /** Rebuilds whichever precipitation system the current weather.precipitationType needs — the GPU
   * RainSystem for "rain" (see buildRain), or the CPU Points pool below for "snow"/"hail". Always
   * disposes both first: switching type must tear down whichever one is currently live, not just
   * build the new one on top. No-ops (leaves both undefined) for "none", which is also what
   * needsAnimationLoop checks to know whether the shared RAF loop still needs to run at all. */
  /** How many of a pool of drops are falling now: the kind of rain's own density, times how much
   * of it has started (see Weather.precipitationAmount). */
  private precipitationCount(poolSize: number): number {
    return precipitationVisibleCount(poolSize, this.weather.precipitationIntensity, this.weather.precipitationAmount ?? 1)
  }

  /** Follows a shower starting or stopping without rebuilding anything: more or fewer of the same
   * drops, still falling where they were — see setWeather. */
  private updatePrecipitationDensity(): void {
    const pools: [Points | undefined, number | undefined][] = [
      [this.rainSystem?.points, RAIN_POOL_SIZE],
      [this.rainSplashSystem?.points, RAIN_SPLASH_POOL_SIZE],
      [this.precipitationPoints, this.weather.precipitationType === "none" || this.weather.precipitationType === "rain" ? undefined : PRECIPITATION_CONFIG[this.weather.precipitationType].poolSize]
    ]
    for (const [points, pool] of pools) if (points && pool !== undefined) points.geometry.setDrawRange(0, this.precipitationCount(pool))
    if (this.rainSystem) this.rainSystem.uniforms.uSpeedStreak.value = speedStreakFactor(rainFallSpeedMPerS(this.weather.precipitationIntensity))
  }

  private buildPrecipitation(): void {
    this.disposePrecipitationPoints()
    this.disposeRain()
    const type = this.weather.precipitationType
    if (type === "none") return
    if (type === "rain") {
      this.buildRain()
      return
    }
    const config = PRECIPITATION_CONFIG[type]
    const poolSize = config.poolSize
    const random = mulberry32(9001)
    const positions = new Float32Array(poolSize * 3)
    const phase = new Float32Array(poolSize)
    const speedJitter = new Float32Array(poolSize)
    const wobbleFreqJitter = new Float32Array(poolSize)
    const wobbleAmpJitter = new Float32Array(poolSize)
    const bounceRemaining = new Float32Array(poolSize) // starts at 0 — not bouncing
    // Not seeded/pre-filled — see precipitationBounceHeight/DurationJitter's own comment: these are
    // only ever written with a fresh Math.random() roll at the moment a bounce actually starts.
    const bounceHeight = new Float32Array(poolSize)
    const bounceDuration = new Float32Array(poolSize)
    const bounceVelX = new Float32Array(poolSize)
    const bounceVelZ = new Float32Array(poolSize)
    for (let i = 0; i < poolSize; i++) {
      const angle = random() * Math.PI * 2
      const radius = random() * config.radiusM
      positions[i * 3] = Math.cos(angle) * radius
      // Spread through the full height range on initial build (not all starting at the top) so it
      // doesn't visibly look like precipitation "just started" the instant it's turned on.
      positions[i * 3 + 1] = PRECIPITATION_RESPAWN_Y_MIN + random() * (config.topYM - PRECIPITATION_RESPAWN_Y_MIN)
      positions[i * 3 + 2] = Math.sin(angle) * radius
      phase[i] = random() * Math.PI * 2
      // ±30% around config.fallSpeedMPerS — see precipitationSpeedJitter's own comment.
      speedJitter[i] = 0.7 + random() * 0.6
      // See precipitationWobbleFreqJitter/AmpJitter's own comment on why phase alone wasn't enough.
      wobbleFreqJitter[i] = 0.6 + random() * 0.8
      wobbleAmpJitter[i] = 0.4 + random() * 1.2
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(positions, 3))
    // Density (how many flakes/stones are visible), not opacity, is what should track intensity —
    // see PRECIPITATION_INTENSITY_COUNT_FLOOR's own comment. Positions/phase are still built and
    // updated for the full pool regardless (updatePrecipitation doesn't consult drawRange), so
    // raising intensity later just reveals more of an already-simulated pool, not newly-spawned ones.
    geometry.setDrawRange(0, this.precipitationCount(poolSize))
    // uScale approximates PointsMaterial's own internal sizeAttenuation scale factor (tied to the
    // real render target's pixel height) — not required to be bit-exact, this material replaced
    // PointsMaterial for the depth-cue effect below, not to change the already-tuned base size.
    const uniforms: CpuPrecipitationUniforms = {
      uSize: { value: config.size },
      uScale: { value: 0.5 * this.renderer.domElement.height },
      uOpacity: { value: config.opacity },
      // A shared/cached procedural texture per type (see getPrecipitationTexture) — snow a soft
      // fluffy puff, hail a small bright hard-ish drop — reads as real precipitation instead of a
      // uniform flat square.
      uColor: { value: config.color.clone() },
      uHazeColor: { value: new Color(...this.baseFogColor) },
      uTexture: { value: getPrecipitationTexture(type) },
      uNearFocusDistance: { value: PRECIPITATION_NEAR_FOCUS_DISTANCE_M },
      uHazeDistance: { value: config.radiusM * PRECIPITATION_HAZE_DISTANCE_RATIO }
    }
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: CPU_PRECIPITATION_VERTEX_SHADER,
      fragmentShader: CPU_PRECIPITATION_FRAGMENT_SHADER,
      transparent: true,
      // depthWrite:false — a Points sprite's quad is always its full square footprint, even though
      // the texture itself is mostly transparent (a soft round puff/drop). With depth writing on, a
      // nearer flake's fully-opaque-in-the-depth-buffer square quad occludes farther flakes wherever
      // the squares overlap — including the texture's transparent corners — which reads as a hard
      // square silhouette cutting through flakes behind it. Turning depth writing off lets alpha
      // blending combine overlapping flakes/drops normally, the same fix already applied to clouds'
      // own depthTest (a related but distinct z-fighting issue, not this one — see buildClouds).
      depthWrite: false
    })
    this.precipitationUniforms = uniforms
    const points = new Points(geometry, material)
    points.renderOrder = PRECIPITATION_RENDER_ORDER
    this.scene.add(points)
    this.precipitationPoints = points
    this.precipitationPositions = positions
    this.precipitationPhase = phase
    this.precipitationSpeedJitter = speedJitter
    this.precipitationWobbleFreqJitter = wobbleFreqJitter
    this.precipitationWobbleAmpJitter = wobbleAmpJitter
    this.precipitationBounceRemaining = bounceRemaining
    this.precipitationBounceHeight = bounceHeight
    this.precipitationBounceDuration = bounceDuration
    this.precipitationBounceVelX = bounceVelX
    this.precipitationBounceVelZ = bounceVelZ
  }

  /** Falls each particle by its type's real terminal velocity and drifts it horizontally by wind —
   * see PRECIPITATION_CONFIG; weather.windSpeed is already real m/s, so it drives drift directly,
   * scaled only by driftSensitivity (how much this precipitation type gets blown around). Respawns
   * (not destroys/recreates) any particle that
   * reaches ground level or drifts outside the precipitation volume's radius, picking a fresh random
   * top-of-volume position — plain Math.random() here (unlike buildPrecipitation's seeded initial
   * layout) since respawn timing is already effectively random/non-reproducible unless the whole
   * scene time is frozen, so there's nothing determinism would actually buy here. Rain doesn't reach
   * this method at all — see updateRain, driven entirely by the GPU shader's own uTime uniform. */
  private updatePrecipitation(nowSeconds: number, dtSeconds: number): void {
    if (!this.precipitationPoints || !this.precipitationPositions || !this.precipitationPhase || !this.precipitationSpeedJitter) return
    // Keeps the haze target in sync with the sky's own current color — see updateRain's identical
    // comment. Refreshed even when dtSeconds<=0 (the very first tick), unlike the fall/drift work
    // below, since it's cheap and shouldn't wait an extra frame.
    this.precipitationUniforms?.uHazeColor.value.setRGB(...this.baseFogColor)
    const type = this.weather.precipitationType
    if (type === "none" || type === "rain") return
    const config = PRECIPITATION_CONFIG[type]
    // A flake or a hailstone gives out nothing: it is the light around it, the sky's, thrown back.
    this.precipitationUniforms?.uColor.value.copy(SceneRenderer.litBySky(config.color, this.baseFogColor))
    if (dtSeconds <= 0) return
    const windRad = this.weather.windDirectionDeg * DEG_TO_RAD
    const driftX = Math.sin(windRad) * this.weather.windSpeed * config.driftSensitivity
    const driftZ = -Math.cos(windRad) * this.weather.windSpeed * config.driftSensitivity
    const positions = this.precipitationPositions
    const phase = this.precipitationPhase
    const speedJitter = this.precipitationSpeedJitter
    const wobbleFreqJitter = this.precipitationWobbleFreqJitter
    const wobbleAmpJitter = this.precipitationWobbleAmpJitter
    const bounceRemaining = this.precipitationBounceRemaining
    const bounceHeight = this.precipitationBounceHeight
    const bounceDuration = this.precipitationBounceDuration
    const bounceVelX = this.precipitationBounceVelX
    const bounceVelZ = this.precipitationBounceVelZ
    // Only snow flutters — real rain/hail are dense/heavy enough to fall in a near-straight line
    // relative to the wind, unlike a fluttering snowflake (see SNOW_WOBBLE_* constants' own comment).
    const wobbling = type === "snow" && wobbleFreqJitter && wobbleAmpJitter
    // Only hail bounces on impact — real snow settles/doesn't rebound, and real rain splashes rather
    // than bouncing (a genuinely different effect, not attempted here); a hard ice stone hitting the
    // ground is the one case where a real, visible rebound is physically expected.
    const bouncy = type === "hail" && bounceRemaining && bounceHeight && bounceDuration && bounceVelX && bounceVelZ
    for (let i = 0, p = 0; i < positions.length; i += 3, p++) {
      if (bouncy && bounceRemaining[p] > 0) {
        // Mid-hop: skip the normal gravity/respawn logic below entirely for this particle this
        // frame — the hop itself, not gravity, owns positions[i+1] until it finishes.
        bounceRemaining[p] -= dtSeconds
        if (bounceRemaining[p] <= 0) {
          // Hop finished — respawn at the top, identical to the non-bouncing respawn branch below.
          const angle = Math.random() * Math.PI * 2
          const radius = Math.sqrt(Math.random()) * config.radiusM
          positions[i] = Math.cos(angle) * radius
          positions[i + 1] = config.topYM
          positions[i + 2] = Math.sin(angle) * radius
          bounceRemaining[p] = 0
        } else {
          // A half-sine arc: 0 at the moment of impact, peaks at HAIL_BOUNCE_HEIGHT_M halfway
          // through, back to 0 (ground level) right as the hop ends — a small, quick rebound, not a
          // real multi-bounce decay (the user asked for "un léger rebond", not a physically
          // simulated bounce-and-settle). Horizontal drift/wrap keeps applying during the hop so it
          // doesn't look frozen in X/Z while airborne, PLUS a per-bounce scatter velocity
          // (bounceVelX/Z) so the stone visibly lands away from where it struck, not just
          // wind-drifted in place — see HAIL_BOUNCE_SCATTER_M_PER_S's own comment.
          const t = 1 - bounceRemaining[p] / bounceDuration[p]
          positions[i + 1] = PRECIPITATION_RESPAWN_Y_MIN + Math.sin(Math.PI * t) * bounceHeight[p]
          positions[i] = wrapPrecipitationAxis(positions[i] + (driftX + bounceVelX[p]) * dtSeconds, config.radiusM)
          positions[i + 2] = wrapPrecipitationAxis(positions[i + 2] + (driftZ + bounceVelZ[p]) * dtSeconds, config.radiusM)
        }
        continue
      }
      let wobbleX = 0
      let wobbleZ = 0
      if (wobbling) {
        // A quarter-turn phase offset between the X and Z terms traces a loose elliptical drift
        // instead of a flat side-to-side sway — real snowflakes flutter in both horizontal
        // directions, not just left-right, since they tumble rather than simply swinging like a
        // pendulum. Frequency/amplitude are ALSO per-particle (not just phase) — a phase offset alone
        // only shifts when in the cycle each flake is, every flake still traces the identical sine
        // shape, which read as suspiciously uniform ("they all do the same move").
        const freq = SNOW_WOBBLE_FREQUENCY_HZ * wobbleFreqJitter[p]
        const amp = SNOW_WOBBLE_AMPLITUDE_M_PER_S * wobbleAmpJitter[p]
        wobbleX = Math.sin(nowSeconds * freq * Math.PI * 2 + phase[p]) * amp
        wobbleZ = Math.sin(nowSeconds * freq * Math.PI * 2 + phase[p] + Math.PI / 2) * amp
      }
      positions[i] += (driftX + wobbleX) * dtSeconds
      // speedJitter (±30%) keeps flakes/stones from falling as one rigid, uniform-speed sheet —
      // see precipitationSpeedJitter's own comment.
      positions[i + 1] -= config.fallSpeedMPerS * speedJitter[p] * dtSeconds
      positions[i + 2] += (driftZ + wobbleZ) * dtSeconds
      // Wraps X/Z into a [-radiusM, radiusM] box every frame (a torus, not "exit the circle -> pick
      // a brand-new random spot") — a real distribution bug, not just a visual nitpick: under any
      // constant wind, every particle drifts the same direction, so ones that happen to spawn near
      // the upwind edge have to cross almost the entire volume before they'd ever exit, while ones
      // already near the downwind edge exit almost immediately. In steady state that produces a real
      // density GRADIENT toward the downwind side (particles spend more of their "lifetime" — time
      // between respawns — near the downwind edge, provable directly from the flux/continuity math,
      // not just intuition), which is exactly the "no longer evenly distributed under wind" bug a
      // user reported from a screenshot. A true wrap keeps density uniform regardless of wind speed
      // or direction — the same technique RainSystem.ts's own uWindOffset already uses (see its
      // `wrap` helper in updateRain), just applied per-particle here since this pool is CPU-driven.
      positions[i] = wrapPrecipitationAxis(positions[i], config.radiusM)
      positions[i + 2] = wrapPrecipitationAxis(positions[i + 2], config.radiusM)
      if (positions[i + 1] < PRECIPITATION_RESPAWN_Y_MIN) {
        if (bouncy) {
          // Starts the hop instead of respawning immediately — rolls a FRESH random height/duration
          // for THIS specific bounce (not a fixed per-particle-slot value like the other jitter
          // arrays), so two consecutive impacts from the same pool slot don't repeat the identical
          // hop — see precipitationBounceHeight/Duration's own comment. Clamp to ground level; the
          // branch above takes over next frame while bounceRemaining[p] > 0.
          // Widened after user feedback that a 0.5-1.5x spread wasn't visually distinguishable
          // between stones ("on dirait qu'ils tombent tous sur la même toile tendue") — real hail
          // impacts vary a lot more than that in practice depending on stone size/shape/how it lands;
          // this keeps the same average (still centered on the base constants, still "léger" overall)
          // but with individual bounces ranging from barely-there to clearly visible.
          bounceHeight[p] = HAIL_BOUNCE_HEIGHT_M * (0.2 + Math.random() * 1.6)
          bounceDuration[p] = HAIL_BOUNCE_DURATION_S * (0.5 + Math.random())
          bounceRemaining[p] = bounceDuration[p]
          // Scatter direction is a fresh random angle each impact (a stone doesn't always skid the
          // same way); scatter SPEED scales with this bounce's own rolled height (bounceHeight[p] /
          // HAIL_BOUNCE_HEIGHT_M is 1 at the "average" roll) so a bigger, higher-energy bounce also
          // travels visibly farther from the impact point — not an independent random roll.
          const scatterAngle = Math.random() * Math.PI * 2
          const scatterSpeed = HAIL_BOUNCE_SCATTER_M_PER_S * (bounceHeight[p] / HAIL_BOUNCE_HEIGHT_M)
          bounceVelX[p] = Math.cos(scatterAngle) * scatterSpeed
          bounceVelZ[p] = Math.sin(scatterAngle) * scatterSpeed
          positions[i + 1] = PRECIPITATION_RESPAWN_Y_MIN
          continue
        }
        // Ground-level respawn only resets Y and picks a fresh X/Z — unlike the old wind-driven
        // exit case above, falling to the ground isn't position-dependent (every particle falls at
        // a roughly constant rate regardless of where it is horizontally), so a fresh random pick
        // here introduces no directional bias the way the old circular respawn did.
        const angle = Math.random() * Math.PI * 2
        const radius = Math.sqrt(Math.random()) * config.radiusM
        positions[i] = Math.cos(angle) * radius
        positions[i + 1] = config.topYM
        positions[i + 2] = Math.sin(angle) * radius
      }
    }
    ;(this.precipitationPoints.geometry.attributes.position as BufferAttribute).needsUpdate = true
  }

  /** Builds the GPU shader-based rain system — see RainSystem.ts's own doc comment for the technique
   * and why rain gets a separate system from the CPU snow/hail pool above. */
  private buildRain(): void {
    // Real fallSpeedMPerS drives ONLY the streak-length illusion below (speedStreak) — the actual
    // fall/recycle animation runs at RAIN_OVERALL_SPEED, a deliberately unrelated, faster rate. See
    // RainSystemConfig.overallSpeed's own comment for why conflating the two made rain read as far
    // too slow, especially at low intensity.
    const fallSpeedMPerS = rainFallSpeedMPerS(this.weather.precipitationIntensity)
    this.rainSystem = buildRainSystem({
      count: RAIN_POOL_SIZE,
      radiusM: RAIN_RADIUS_M,
      heightM: RAIN_HEIGHT_M,
      bottomYM: RAIN_BOTTOM_Y_M,
      overallSpeed: RAIN_OVERALL_SPEED,
      color: RAIN_COLOR.clone(),
      opacity: 0.85,
      visibleCount: this.precipitationCount(RAIN_POOL_SIZE),
      speedStreak: speedStreakFactor(fallSpeedMPerS),
      pixelSize: RAIN_PIXEL_SIZE,
      seed: 9001,
      nearFocusDistanceM: PRECIPITATION_NEAR_FOCUS_DISTANCE_M,
      hazeDistanceM: RAIN_RADIUS_M * PRECIPITATION_HAZE_DISTANCE_RATIO,
      hazeColor: new Color(...this.baseFogColor)
    })
    this.rainLastVerticalFacing = -1 // forces the first updateRain call to (re)apply size/UV-squash
    this.syncRainSlant()
    this.rainSystem.points.renderOrder = PRECIPITATION_RENDER_ORDER
    this.scene.add(this.rainSystem.points)
    this.buildRainSplashes()
  }

  /** See RAIN_SPLASH_POOL_SIZE's own comment for why this is a separate CPU-driven pool rather than
   * tracking RainSystem's own GPU-computed drop positions. Structurally mirrors buildPrecipitation's
   * seeded-initial-layout + per-particle-jitter-arrays pattern, just for a much simpler "ring
   * growing/fading over its own lifetime" effect instead of falling/drifting. */
  private buildRainSplashes(): void {
    const random = mulberry32(4242)
    const positions = new Float32Array(RAIN_SPLASH_POOL_SIZE * 3)
    const life = new Float32Array(RAIN_SPLASH_POOL_SIZE)
    const duration = new Float32Array(RAIN_SPLASH_POOL_SIZE)
    const lifeFraction = new Float32Array(RAIN_SPLASH_POOL_SIZE)
    for (let p = 0; p < RAIN_SPLASH_POOL_SIZE; p++) {
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random()) * RAIN_RADIUS_M
      positions[p * 3] = Math.cos(angle) * radius
      positions[p * 3 + 1] = RAIN_BOTTOM_Y_M
      positions[p * 3 + 2] = Math.sin(angle) * radius
      duration[p] = randomBetween(RAIN_SPLASH_MIN_DURATION_S, RAIN_SPLASH_MAX_DURATION_S)
      // Staggered start — a fresh random point within [0, duration) rather than every splash
      // starting at life=0 on the very first frame, so the whole pool doesn't visibly pulse in sync
      // the instant rain is turned on (same reasoning as buildPrecipitation's own "spread through
      // the full height range on initial build" comment).
      life[p] = random() * duration[p]
      lifeFraction[p] = life[p] / duration[p]
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(positions, 3))
    const lifeAttribute = new BufferAttribute(lifeFraction, 1)
    geometry.setAttribute("aLife", lifeAttribute)
    // Same "density, not opacity, tracks intensity" convention as every other precipitation pool —
    // a downpour shows many concurrent splashes, a drizzle shows almost none.
    geometry.setDrawRange(0, this.precipitationCount(RAIN_SPLASH_POOL_SIZE))
    const material = new ShaderMaterial({
      uniforms: {
        uMaxSize: { value: RAIN_SPLASH_MAX_SIZE_M },
        uScale: { value: 0.5 * this.renderer.domElement.height },
        uColor: { value: RAIN_SPLASH_COLOR.clone() },
        uTexture: { value: getRainSplashTexture() }
      },
      vertexShader: RAIN_SPLASH_VERTEX_SHADER,
      fragmentShader: RAIN_SPLASH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false // same overlapping-ripples reasoning as every other precipitation material
    })
    const points = new Points(geometry, material)
    // Splashes land ON the ground, so they need to outdraw the terrain for the same reason the
    // drops above them do.
    points.renderOrder = PRECIPITATION_RENDER_ORDER
    this.scene.add(points)
    this.rainSplashSystem = { points, positions, life, duration, lifeAttribute }
  }

  /** Doesn't dispose material.map — RainSystem's own texture is shared/cached at module scope
   * (getRainStreakTexture), same reasoning as disposePrecipitationPoints not disposing its own
   * shared textures. */
  private disposeRain(): void {
    if (this.rainSystem) {
      this.rainSystem.points.removeFromParent()
      this.rainSystem.points.geometry.dispose()
      ;(this.rainSystem.points.material as ShaderMaterial).dispose()
    }
    this.rainSystem = undefined
    this.disposeRainSplashes()
  }

  /** Same shared/cached-texture caveat as disposeRain — getRainSplashTexture is cached at module
   * scope, but ShaderMaterial.dispose() never cascades into its uniform textures regardless, so no
   * special-case skip is actually needed here (see disposeRain's own comment for the general rule). */
  private disposeRainSplashes(): void {
    if (this.rainSplashSystem) {
      this.rainSplashSystem.points.removeFromParent()
      this.rainSplashSystem.points.geometry.dispose()
      ;(this.rainSplashSystem.points.material as ShaderMaterial).dispose()
    }
    this.rainSplashSystem = undefined
  }

  /** Advances the GPU rain system's own clock/wind offset and keeps its size/UV-squash uniforms
   * matched to how steeply the camera is currently looking up/down — see RainSystem's fragment
   * shader for why UV-squash matters, and the reference project's own identical technique (this
   * method is a near-direct port of its RainSystem.update()). Unlike updatePrecipitation, this does
   * no per-particle CPU work at all — the whole pool's fall/recycling is computed by the vertex
   * shader from uTime, so an arbitrarily large dt (e.g. after a throttled/backgrounded tab, see
   * startTwinkle's own dt-clamp comment) is inherently safe here: mod() is well-defined for any
   * input, there's no "if past threshold, reset" branch to desync. */
  /**
   * States the velocity each streak leans along, and the aspect the lean is measured in.
   *
   * Called when the rain is BUILT as well as on every animated frame, and that is the whole point
   * of it being its own method: this scene freezes when the recording is not playing (its
   * animation loop stops with it), so anything set only in updateRain is never set at all for a
   * paused sighting — which is most of them, and every screenshot. Rain stated with an 8 m/s wind
   * would have sat there falling straight down until somebody pressed play.
   */
  private syncRainSlant(): void {
    const rain = this.rainSystem
    if (!rain) return
    const windRad = this.weather.windDirectionDeg * DEG_TO_RAD
    // The vertical component is the drop's real terminal speed at this intensity, so the lean is
    // the true ratio of the two: 5 m/s of wind against a 9 m/s fall is a 29-degree slant.
    rain.uniforms.uDropVelocity.value.set(
      Math.sin(windRad) * this.weather.windSpeed,
      -rainFallSpeedMPerS(this.weather.precipitationIntensity),
      -Math.cos(windRad) * this.weather.windSpeed
    )
    const size = this.renderer.getSize(this.rainViewportSize)
    rain.uniforms.uAspect.value = size.x / Math.max(size.y, 1)
  }

  private updateRain(dtSeconds: number): void {
    const rain = this.rainSystem
    if (!rain) return
    rain.uniforms.uTime.value += dtSeconds
    // Keeps the haze target in sync with the sky's own current color (baseFogColor changes every
    // setAstronomy tick, e.g. as a sighting's playhead moves through dusk) — cheap (one Color write),
    // so refreshed unconditionally every frame rather than only when setAstronomy itself ticks.
    rain.uniforms.uHazeColor.value.setRGB(...this.baseFogColor)
    // A drop gives out nothing: it is the light around it, the sky's, bent and thrown back.
    rain.uniforms.uColor.value.copy(SceneRenderer.litBySky(RAIN_COLOR, this.baseFogColor))
    const splash = (this.rainSplashSystem?.points.material as ShaderMaterial | undefined)?.uniforms?.uColor
    if (splash) splash.value.copy(SceneRenderer.litBySky(RAIN_SPLASH_COLOR, this.baseFogColor))

    const windRad = this.weather.windDirectionDeg * DEG_TO_RAD
    const driftX = Math.sin(windRad) * this.weather.windSpeed
    const driftZ = -Math.cos(windRad) * this.weather.windSpeed
    const halfWidth = RAIN_RADIUS_M
    const wrap = (value: number): number => (((value % (halfWidth * 2)) + halfWidth * 3) % (halfWidth * 2)) - halfWidth
    rain.uniforms.uWindOffset.value.set(wrap(rain.uniforms.uWindOffset.value.x + driftX * dtSeconds), wrap(rain.uniforms.uWindOffset.value.y + driftZ * dtSeconds))
    this.syncRainSlant()

    this.camera.getWorldDirection(this.rainCameraDirection)
    const verticalFacing = Math.abs(this.rainCameraDirection.y)
    if (Math.abs(verticalFacing - this.rainLastVerticalFacing) > 0.001) {
      this.rainLastVerticalFacing = verticalFacing
      const sizeScale = RAIN_MIN_ANGLE_SIZE_SCALE + (1 - RAIN_MIN_ANGLE_SIZE_SCALE) * (1 - verticalFacing)
      const uvSquash = RAIN_MIN_ANGLE_UV_SQUASH + (1 - RAIN_MIN_ANGLE_UV_SQUASH) * (1 - verticalFacing)
      rain.uniforms.uUvSquash.value = uvSquash
      rain.uniforms.uPixelSize.value = RAIN_PIXEL_SIZE * sizeScale * (0.5 + 0.5 * uvSquash)
    }
    this.updateRainSplashes(dtSeconds)
  }

  /** Ages every splash ring by dtSeconds and respawns any that finished their ripple at a fresh
   * random ground position with a freshly rolled duration (re-rolled per event, same "no two
   * splashes look identical" reasoning as hail's own bounceHeight/Duration) — plain Math.random()
   * here, not the seeded generator buildRainSplashes uses for the initial layout, since respawn
   * timing is already non-reproducible moment to moment. */
  private updateRainSplashes(dtSeconds: number): void {
    const splash = this.rainSplashSystem
    if (!splash || dtSeconds <= 0) return
    const { positions, life, duration, lifeAttribute } = splash
    const lifeFraction = lifeAttribute.array as Float32Array
    for (let i = 0, p = 0; i < positions.length; i += 3, p++) {
      life[p] += dtSeconds
      if (life[p] >= duration[p]) {
        const angle = Math.random() * Math.PI * 2
        const radius = Math.sqrt(Math.random()) * RAIN_RADIUS_M
        positions[i] = Math.cos(angle) * radius
        positions[i + 2] = Math.sin(angle) * radius
        duration[p] = randomBetween(RAIN_SPLASH_MIN_DURATION_S, RAIN_SPLASH_MAX_DURATION_S)
        life[p] = 0
      }
      lifeFraction[p] = life[p] / duration[p]
    }
    ;(splash.points.geometry.attributes.position as BufferAttribute).needsUpdate = true
    lifeAttribute.needsUpdate = true
  }

  /**
   * The flashes of this recording's storm — see LightningSchedule. Worked out by SceneElement from
   * the recording's own seed and length, like the meteors; drawn only while the weather at that
   * instant is a storm dark enough to be one.
   */
  setLightning(flashes: readonly LightningFlash[]): void {
    this.lightningFlashes = flashes
  }

  /**
   * Lights the scene with whatever flash is burning at recording time `t`.
   *
   * A flash is first of all LIGHT: at night it shows the whole landscape and the underside of the
   * clouds for a few hundredths of a second, and that is what people remember; the channel itself is
   * seen only when it reaches the ground in front of them. So the light goes everywhere the scene
   * takes light from: the clouds' ambient term (lit from inside and below), the sky dome, the fog,
   * and a directional light from where it struck for the ground and the decor. Strength falls with
   * the square of the distance past LIGHTNING_FULL_LIGHT_M; a flash inside the cloud lights it but
   * shows no channel.
   *
   * Called at every instant, playing or not: paused on a stroke, the stroke stays lit.
   */
  updateLightning(t: number): void {
    let flash: LightningFlash | undefined
    let brightness = 0
    if (this.lightningArmed) {
      for (const candidate of this.lightningFlashes) {
        if (candidate.t > t) break
        const b = LightningSchedule.brightnessAt(candidate, t)
        if (b > brightness) {
          flash = candidate
          brightness = b
        }
      }
    }
    const reach = flash ? Math.min(1, Math.max(0.1, (LIGHTNING_FULL_LIGHT_M / flash.distanceM) ** 2)) : 0
    const level = brightness * reach * (flash?.cloudToGround ? 1 : 0.6)
    if (level === this.lightningLevel && !flash?.cloudToGround) return
    this.lightningLevel = level
    if (this.scene.fog) {
      const fog = this.scene.fog as Fog
      // From the air's own light, not the horizon's, which at night is far brighter than the air:
      // a flash lights the air for an instant — its light scattered back, E/π — and between flashes
      // it goes back to what it was.
      const lit = (level * LIGHTNING_ILLUMINANCE_LUX * this.relativeScale) / Math.PI
      fog.color.setRGB(
        this.airlight[0] + LIGHTNING_COLOR.r * lit,
        this.airlight[1] + LIGHTNING_COLOR.g * lit,
        this.airlight[2] + LIGHTNING_COLOR.b * lit
      )
    }
    // Only a sky that IS a colour: the scattered sky is a shader computing its own radiance, and
    // has no colour to raise (a flash does not light it yet — it lights the fog, the ground and the
    // decor below). Reading one off it threw on every frame of a storm, which is what
    // sky-test-storm did.
    const skyColour = (this.skyMesh?.material as MeshBasicMaterial | undefined)?.color
    if (skyColour) {
      const gain = level * LIGHTNING_SKY_GAIN
      skyColour.setRGB(1 + gain * LIGHTNING_COLOR.r, 1 + gain * LIGHTNING_COLOR.g, 1 + gain * LIGHTNING_COLOR.b)
    }
    if (this.lastSunPosition) this.updateCloudLighting(this.lastSunPosition, this.baseFogColor)
    this.lightningLight.intensity = level * LIGHTNING_ILLUMINANCE_LUX * this.relativeScale
    if (flash) {
      const { x, y, z } = horizontalToCartesian(25, flash.azimuthDeg, BODY_PLACEMENT_RADIUS)
      this.lightningLight.position.set(x, y, z)
    }
    if (!this.lightningBolt) {
      this.lightningBolt = new LightningBolt(BODY_PLACEMENT_RADIUS * 0.95)
      this.celestialGroup.add(this.lightningBolt.object)
    }
    const cloudBaseM = this.weather.cloudBaseM ?? 1500
    this.lightningBolt.set(flash, brightness, cloudBaseM)
    this.render()
  }

  private buildCompassLabels(): void {
    this.compassSprites = COMPASS_AZIMUTHS.map(azimuthDeg => {
      const label = Compass.point(azimuthDeg, this.compassPoints)
      // depthTest/fog off: these are a fixed HUD-like reference, not part of the astronomically
      // positioned scene — they should read clearly against the sky/fog regardless of altitude.
      const material = new SpriteMaterial({ map: createCompassLabelTexture(label), depthTest: false, fog: false })
      const sprite = new Sprite(material)
      const { x, y, z } = horizontalToCartesian(0, azimuthDeg, COMPASS_PLACEMENT_RADIUS)
      sprite.position.set(x, y, z)
      sprite.scale.set(COMPASS_SPRITE_SIZE, COMPASS_SPRITE_SIZE, 1)
      sprite.renderOrder = COMPASS_RENDER_ORDER
      sprite.layers.set(HUD_LAYER)
      sprite.visible = this.compassForced
      this.celestialGroup.add(sprite)
      return sprite
    })
    // Built at the reference size above; this puts them at the size the CURRENT field needs.
    this.updateCompassScale()
  }

  /**
   * Keeps the compass labels the same size ON SCREEN however narrow the instrument's field is.
   *
   * They are not in the sky. Everything else this scene draws is a thing at an angle — a star, a
   * cloud, a building — and a narrow field is SUPPOSED to magnify all of it, which is what a
   * telephoto lens does. A cardinal point is a caption: it says which way the observer is facing,
   * and a caption that grew ninefold when the recording changed to a 210 mm lens (as this one did)
   * was reading as part of the picture instead of as a note on it.
   *
   * The screen size of a fixed-size thing goes as one over the tangent of the half-field, so
   * scaling by that tangent holds it still. Referred to the unaided sixty degrees the labels were
   * drawn for.
   */
  private updateCompassScale(): void {
    const half = (this.camera.fov * Math.PI) / 360
    const reference = (COMPASS_REFERENCE_FOV_DEG * Math.PI) / 360
    const size = (COMPASS_SPRITE_SIZE * Math.tan(half)) / Math.tan(reference)
    for (const sprite of this.compassSprites) {
      sprite.scale.set(size, size, 1)
    }
  }

  private disposeCompassLabels(): void {
    for (const sprite of this.compassSprites) {
      sprite.removeFromParent()
      sprite.material.map?.dispose()
      sprite.material.dispose()
    }
    this.compassSprites = []
  }

  private disposeStarTiers(): void {
    for (const tier of this.starTiers) {
      this.disposeMesh(tier.points)
    }
    this.starTiers = []
  }

  /** Sprite has no `.geometry` of its own (three.js shares one internally, not ours to dispose) —
   * only its material (and, for Sprites we built with a per-instance texture, that texture) needs
   * cleanup. */
  private disposeMesh(object?: Mesh | Points | Sprite): void {
    if (!object) return
    // Detaches from whatever actually holds it, not from the scene: sky, stars, bodies, glares,
    // hit areas, the compass and the cloud deck all live in celestialGroup now (see its own doc
    // comment), and scene.remove() silently does nothing for a child of a group. Every rebuild
    // was therefore LEAVING the previous one in the scene — one more sky dome, one more star
    // field, one more cloud deck per astronomy tick, piling up on top of each other. It showed as
    // a cloud cover that could be raised but never lowered: the denser deck was still there
    // underneath the new one.
    object.removeFromParent()
    if ("geometry" in object) {
      object.geometry.dispose()
    }
    const materials = object.material as Material | Material[]
    for (const material of Array.isArray(materials) ? materials : [materials]) {
      // Only terrainMesh's MeshBasicMaterial carries a `.map` today (the stitched imagery
      // CanvasTexture) — everything else disposeMesh handles is untextured — but checking
      // generically means a future textured mesh doesn't silently leak its texture here too.
      const map = (material as Material & { map?: Texture | null }).map
      if (map) map.dispose()
      material.dispose()
    }
  }
}

const DEG_TO_RAD = Math.PI / 180

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

/** Wraps `value` into `[-halfWidth, halfWidth]` (a torus, not a clamp) — see
 * updatePrecipitation's own comment on why this replaced a "pick a new random position on exit"
 * respawn for the CPU snow/hail pool's horizontal wind drift. Mirrors RainSystem.ts's own inline
 * `wrap` helper in updateRain, factored out here since two unrelated call sites (X and Z) both need
 * it in the same loop. */
function wrapPrecipitationAxis(value: number, halfWidth: number): number {
  return ((value % (halfWidth * 2)) + halfWidth * 3) % (halfWidth * 2) - halfWidth
}

let sharedSnowflakeTexture: CanvasTexture | undefined
let sharedHailDropTexture: CanvasTexture | undefined

/** Returns the shared, cached procedural texture for one CPU-driven precipitation type — see
 * buildPrecipitation for why each type gets a distinct shape rather than reusing one plain dot. Rain
 * isn't handled here — see RainSystem.ts's own getRainStreakTexture. */
function getPrecipitationTexture(type: CpuPrecipitationType): CanvasTexture {
  switch (type) {
    case "snow":
      return getSnowflakeTexture()
    case "hail":
      return getHailDropTexture()
  }
}

/** A single soft, fluffy radial blob — real snowflakes read as diffuse puffs at any distance a
 * observer would view them from, not sharp discs. */
function getSnowflakeTexture(): CanvasTexture {
  if (sharedSnowflakeTexture) return sharedSnowflakeTexture
  const size = 64
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")!
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, "rgba(255,255,255,0.95)")
  gradient.addColorStop(0.5, "rgba(255,255,255,0.55)")
  gradient.addColorStop(1, "rgba(255,255,255,0)")
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  sharedSnowflakeTexture = new CanvasTexture(canvas)
  return sharedSnowflakeTexture
}

/** A small, bright, comparatively hard-edged core — hail reads as a dense, glinting ice pellet, not
 * a soft blob like snow or a thin streak like rain. */
function getHailDropTexture(): CanvasTexture {
  if (sharedHailDropTexture) return sharedHailDropTexture
  const size = 64
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")!
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, "rgba(255,255,255,1)")
  gradient.addColorStop(0.55, "rgba(255,255,255,0.95)")
  gradient.addColorStop(0.8, "rgba(255,255,255,0.4)")
  gradient.addColorStop(1, "rgba(255,255,255,0)")
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  sharedHailDropTexture = new CanvasTexture(canvas)
  return sharedHailDropTexture
}

let sharedRainSplashTexture: CanvasTexture | undefined

/** A soft expanding ring, not a solid growing disc — a real raindrop impact briefly displaces a
 * thin circular ripple of water outward from the point of impact. Transparent at both the center
 * and the outer edge, opaque along a mid-radius band. */
function getRainSplashTexture(): CanvasTexture {
  if (sharedRainSplashTexture) return sharedRainSplashTexture
  const size = 64
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")!
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, "rgba(255,255,255,0)")
  gradient.addColorStop(0.4, "rgba(255,255,255,0)")
  gradient.addColorStop(0.6, "rgba(255,255,255,0.9)")
  gradient.addColorStop(0.8, "rgba(255,255,255,0.25)")
  gradient.addColorStop(1, "rgba(255,255,255,0)")
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  sharedRainSplashTexture = new CanvasTexture(canvas)
  return sharedRainSplashTexture
}

/** Vertex/fragment pair for the rain-splash ring pool (see RAIN_SPLASH_POOL_SIZE's own comment) —
 * each point's own size grows from 0 to uMaxSize over its lifetime (aLife: 0 at spawn -> 1 at the
 * end) while its opacity fades the opposite way, so a splash reads as a ring expanding outward and
 * dissolving, not a static dot that pops in and out. Reimplements the same basic size-attenuation
 * formula as CPU_PRECIPITATION_VERTEX_SHADER below (`size * scale / -mvPosition.z`), for the same
 * "don't fight Material.onBeforeCompile's undocumented internals" reason. */
const RAIN_SPLASH_VERTEX_SHADER = `
uniform float uMaxSize;
uniform float uScale;
attribute float aLife;
varying float vOpacity;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float dist = max(1.0, -mvPosition.z);
  gl_PointSize = uMaxSize * aLife * uScale / dist;
  vOpacity = 1.0 - aLife;
  gl_Position = projectionMatrix * mvPosition;
}
`
const RAIN_SPLASH_FRAGMENT_SHADER = `
uniform vec3 uColor;
uniform sampler2D uTexture;
varying float vOpacity;

void main() {
  vec4 tex = texture2D(uTexture, gl_PointCoord);
  float alpha = tex.a * vOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`

/** Small custom ShaderMaterial for the CPU snow/hail pool — replaces plain PointsMaterial so it can
 * carry the same near-defocus/distance-haze depth cues as rain's own RainSystem.ts (see that
 * module's doc comment for the two physical effects this approximates and why not a full post-process
 * DOF pass). Positions are still owned and updated every frame by SceneRenderer's own CPU loop
 * (updatePrecipitation) — only the *material* changes here, not the simulation. Reimplements
 * PointsMaterial's basic size-attenuation formula (`size * scale / -mvPosition.z`) rather than
 * fighting `Material.onBeforeCompile`'s undocumented, version-fragile internal chunk names to inject
 * the same effect into the stock shader. */
const CPU_PRECIPITATION_VERTEX_SHADER = `
uniform float uSize;
uniform float uScale;
uniform float uNearFocusDistance;
uniform float uHazeDistance;
varying float vNearBlur;
varying float vHaze;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float dist = max(1.0, -mvPosition.z);
  vNearBlur = clamp(1.0 - dist / uNearFocusDistance, 0.0, 1.0);
  vHaze = clamp(dist / uHazeDistance, 0.0, 1.0);
  // Real physical flake/stone size is uniform (uSize) — only perspective (1/dist) should make one
  // look bigger or smaller than another; a random per-particle size multiplier read as physically
  // wrong (a user directly caught it: darker/hazier — i.e. farther — particles could randomly end up
  // as big or bigger than closer, less-hazy ones, since the old random jitter had no relationship to
  // distance at all). Only vNearBlur adds to size — real optical defocus genuinely spreads a
  // too-close point into a bigger, softer disc; vHaze does NOT add size (real atmospheric haze dims
  // and desaturates a distant object, it doesn't enlarge it — see the fragment shader, which still
  // uses vHaze for color/opacity, just not size). max(1.0, ...) is a hard floor: the farthest
  // particles genuinely bottom out at a single pixel rather than shrinking to an invisible/flickery
  // fractional size.
  gl_PointSize = max(1.0, uSize * uScale / dist + vNearBlur * 12.0);
  gl_Position = projectionMatrix * mvPosition;
}
`
const CPU_PRECIPITATION_FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D uTexture;
uniform vec3 uColor;
uniform vec3 uHazeColor;
uniform float uOpacity;
varying float vNearBlur;
varying float vHaze;

void main() {
  vec4 tex = texture2D(uTexture, gl_PointCoord);
  vec3 color = mix(uColor, uHazeColor, vHaze * 0.55);
  float blur = max(vNearBlur, vHaze);
  gl_FragColor = vec4(color, tex.a * uOpacity * (1.0 - blur * 0.5));
}
`

/** State for the rain ground-splash pool (see RAIN_SPLASH_POOL_SIZE's own comment) — positions is
 * the same Float32Array backing the geometry's "position" attribute (X/Z respawn on impact, Y is
 * fixed at ground level); life/duration are this-splash's own elapsed/total seconds (life resets
 * to 0 and duration is re-rolled every respawn); lifeAttribute is the geometry's own "aLife"
 * BufferAttribute, whose backing array updateRainSplashes writes life[p]/duration[p] into each
 * frame. */
interface RainSplashSystem {
  readonly points: Points
  readonly positions: Float32Array
  readonly life: Float32Array
  readonly duration: Float32Array
  readonly lifeAttribute: BufferAttribute
}

interface CpuPrecipitationUniforms {
  [uniform: string]: { value: unknown }
  uSize: { value: number }
  uScale: { value: number }
  uOpacity: { value: number }
  uColor: { value: Color }
  uHazeColor: { value: Color }
  uTexture: { value: CanvasTexture }
  uNearFocusDistance: { value: number }
  uHazeDistance: { value: number }
}

/**
 * Draws the Moon's real crescent/gibbous silhouette (not just a dimmed flat disc) using the
 * standard two-arc terminator technique: a fixed half-circle for the permanently-facing-the-
 * illuminated-side edge, and an ellipse (whose width tracks illuminatedFraction) for the other,
 * curved edge — concave for a crescent (illuminatedFraction < 0.5), convex for a gibbous (> 0.5).
 * `phaseFraction < 0.5` (waxing, i.e. growing toward full) picks which side is lit; real accuracy
 * of *which compass direction* the bright limb faces (a function of the Sun-Moon-observer
 * geometry, not just waxing/waning) is a further-out follow-up, not attempted here.
 */
function createMoonPhaseTexture(phase: MoonPhase): CanvasTexture {
  const size = 128
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")!
  const r = size / 2 - 2
  const cx = size / 2
  const cy = size / 2
  // The unlit part is lit only by the Earth, a few ten-thousandths of the sunlit part: the least an
  // eight-bit canvas holds. A grey here would glow at night once the disc is drawn as light.
  const DARK = "#010101"
  const LIGHT = "#f4f1e2"

  context.fillStyle = DARK
  context.beginPath()
  context.arc(cx, cy, r, 0, Math.PI * 2)
  context.fill()

  const k = clamp(phase.illuminatedFraction, 0, 1)
  const waxing = phase.phaseFraction < 0.5
  const rx = r * Math.abs(1 - 2 * k)
  const crescent = k < 0.5

  context.save()
  context.beginPath()
  context.arc(cx, cy, r, 0, Math.PI * 2)
  context.clip()
  context.fillStyle = LIGHT
  context.beginPath()
  if (waxing) {
    context.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false)
    context.ellipse(cx, cy, rx, r, 0, Math.PI / 2, -Math.PI / 2, crescent)
  } else {
    context.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false)
    context.ellipse(cx, cy, rx, r, 0, -Math.PI / 2, Math.PI / 2, crescent)
  }
  context.fill()
  context.restore()

  return new CanvasTexture(canvas)
}

/** Procedurally draws a compass direction label (e.g. "NE") onto a small canvas, the same way
 * everything else in this renderer is generated rather than loaded from an image/font asset. A
 * translucent dark disc behind the text keeps it legible against both a bright day sky and a dark
 * night one. */
function createCompassLabelTexture(label: string): CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext("2d")!
  context.fillStyle = "rgba(0, 0, 0, 0.55)"
  context.beginPath()
  context.arc(64, 64, 60, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = "#ffffff"
  context.font = "bold 52px sans-serif"
  context.textAlign = "center"
  context.textBaseline = "middle"
  context.fillText(label, 64, 68)
  return new CanvasTexture(canvas)
}

/** Small deterministic PRNG (no dependency) so star twinkle jitter looks the same across re-renders. */
function mulberry32(seed: number): () => number {
  let a = seed
  return function random(): number {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
