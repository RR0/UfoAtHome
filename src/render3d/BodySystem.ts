import { TreeGroup } from "./TreeGroup.js"
import {
  AnimationAction, AnimationMixer, LoopOnce, Box3, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Material, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Points, type PointsMaterial, Quaternion, Raycaster, SkinnedMesh, SphereGeometry, Sprite, SpriteMaterial,
  TorusGeometry, Vector2, Vector3
} from "three"
import { BodyConfrontation } from "../engine/interpretation/BodyConfrontation.js"
import type { BodyState } from "../engine/interpretation/BodyPlacement.js"
import { BODY_PRIMITIVES } from "../engine/interpretation/Interpretation.js"
import type { BodyPrimitive } from "../engine/interpretation/Interpretation.js"
import type { DecorModelRef } from "../engine/model/Decor.js"
import { FlameEffect } from "./FlameEffect.js"
import type { NearEmitter } from "./EmitterLights.js"
import { LightFromAloft } from "./LightFromAloft.js"
import { LightFromBelow } from "./LightFromBelow.js"
import { ShownArea } from "./ShownArea.js"
import { ThinLight } from "./ThinLight.js"
import { DecorSystem } from "./DecorSystem.js"
import { disposeGltfScene } from "./decor/loadGltfScene.js"
import { LitFromWithin } from "./LitFromWithin.js"
import type { ModelParameters } from "../engine/model/DecorTraits.js"
import type { DecorObject } from "../engine/model/Decor.js"
import { GroundPlume } from "./GroundPlume.js"
import { Photometry } from "./Photometry.js"
import { Veil } from "./Veil.js"
import { PointSources } from "./PointSources.js"
import { magnitudeToBrightness, STAR_BRIGHTNESS_TIERS, starBrightnessTierIndex } from "./skyColors.js"
import { GlassMaterial } from "./GlassMaterial.js"
import type { Reflector } from "./Reflections.js"
import type { LuminanceDisplay } from "./Photometry.js"
export type { LuminanceDisplay } from "./Photometry.js"
import type { SmokeSource } from "../engine/interpretation/Interpretation.js"
import { FigureSkeleton } from "./FigureSkeleton.js"
import { PosedPicking } from "./PosedPicking.js"
import { FigureWalk } from "./FigureWalk.js"
import { clone as cloneWithSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js"
import { RenderLayers } from "./RenderLayers.js"

const DEG_TO_RAD = Math.PI / 180

/** Loads the glTF scene a model reference names, with the credit it must be shown with — or nothing,
 * when it cannot be had. Supplied by the renderer, which already resolves the decor's. */
export type BodyModelLoader = (ref: DecorModelRef) => Promise<{ scene: Object3D, credit: unknown, headingOffsetDeg?: number, bindings?: ModelParameters["bindings"] } | undefined>

/**
 * Why a body's model could not be had, thrown by a BodyModelLoader that can tell: `retryable` when asking again may bring it (the
 * catalogue or the file could not be reached), not when it is known not to exist (a catalogue that was read and has no such model).
 */
export class BodyModelError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message)
    this.name = "BodyModelError"
  }
}

/** A body drawn without the model it names: which body, which model, and whether asking again may bring it (see BodyModelError). */
export interface BodyModelFailure {
  readonly bodyId: string
  readonly modelId?: string
  readonly retryable: boolean
}


/** A material of a loaded model that glows of itself: what a body's stated luminance sets the
 * brightness of (see BodyAppearance.luminanceCdM2). */
interface Glow {
  material: MeshStandardMaterial
  /** The colour the model gave it, which is read for its hue alone. */
  hue: readonly [number, number, number]
  /**
   * How bright it is beside the brightest thing this model says glows, 0-1 — and so what share of
   * the ONE luminance the recording states is its own. A model saying its windows are lit and its
   * hull faintly aglow keeps saying it: the recording states the windows' luminance, and the hull
   * burns at its own fraction of it.
   */
  share: number
  /** Its material's name in the model: what a track names a light by (see BodyKeyframe.lights). */
  name: string
  /** The meshes it is the material of: where the light is, and how big. */
  meshes: Mesh[]
}

/** Where the frame bodies are placed in stands in the scene: its origin's position, and the ground
 * height there that the bodies' own heights are counted from (see BodyPlacement.Ground). */
export interface BodyFrame {
  originX: number
  originZ: number
  originGroundY: number
  /** Where the eye is, for what depends on how far away a body is (a flame's glare). */
  eye?: Vector3
  /** What stands in the scene between the eye and a body's light and may hide it — the decor.
   * The body's own hull hides its lights too, and is always counted. */
  occluders?: readonly Object3D[]
  /** The ground's height at a point of the scene — where a flame's dust rises from. */
  groundYAt?: (x: number, z: number) => number
  /** The wind, m/s along the scene's x (east) and z (south) — what carries dust and smoke. */
  wind?: { x: number, z: number }
  /** What the scene's lights make of a white matt surface, linear — what dust and smoke, which
   * are not lit by the scene's own shading, are multiplied by (see SceneRenderer.plumeLight). */
  light?: readonly [number, number, number]
  /** How much of a light at a point of the scene reaches the eye, per channel — the air between
   * (see AerialFog). What draws itself additively, outside the fog, is dimmed by it here: a flame
   * and a glare take their airlight from what is already behind them, and need only lose theirs. */
  transmittance?: (x: number, y: number, z: number) => readonly [number, number, number]
  /** The angle one pixel of the picture covers, radians: under it, a body that glows is drawn as a point source (see BodySystem.points). */
  pixelRad?: number
  /**
   * The light falling on what is in the air, in the scene's units: the Sun's (or the Moon's) irradiance on a surface facing it and the way
   * to it, and the sky's and the ground's, averaged round. What a body that does not glow sends back is drawn from, as a point, when it is
   * under a pixel (see shineReflected).
   */
  daylight?: {
    towardSun: Vector3, sun: readonly [number, number, number], round: readonly [number, number, number]
    /** The irradiance the sky gives a surface facing up, and the ground one facing down: what a mirror shows of each is this over π. */
    sky: readonly [number, number, number], ground: readonly [number, number, number]
  }
  /**
   * The Sun a body high in the air sees beyond what the scene's own light gives it, in the scene's units, at a point metres east, north and
   * up from the ground at the origin: the Sun still up there once the ground has lost it, through the air above that height alone (see
   * SceneRenderer.sunAloft). What a weather balloon at thirty kilometres shines by, white against a sky already dark. None when it gives
   * nothing more there.
   */
  sunAloft?: {
    towardSun: Vector3
    beamAt(eastM: number, northM: number, upM: number): readonly [number, number, number] | undefined
  }
}

/**
 * The layer every part of a body is ALSO on, so that its silhouette can be cut out of the pictures
 * of the place (see SceneRenderer.renderBodiesOverReferences). A body is in the scene, and a picture
 * laid over the scene covers it like everything else of the scene: a photograph at half opacity
 * showed the observer's phenomenon at half strength, the one thing in the picture that was not
 * supposed to be the picture's.
 */
export const BODY_OVER_LAYER = RenderLayers.bodyOver

/**
 * The bodies of an interpretation, standing in the scene — see InterpretationJson.
 *
 * Unlike the account's phenomena (PhenomenonSystem), these are real objects of the scene: they
 * are drawn in the main pass, lit by the sun, casting shadows and receiving them, and hidden by
 * whatever stands in front of them, the ground included. That is the point of them. A plane facing
 * the observer asserts nothing about what is behind it; a body in metres asserts everything, and the
 * scene gets to say what follows.
 *
 * Every body is built at one metre in each direction and stretched to its size each frame, so a
 * body whose size changes along its track is the same mesh throughout. A model is fitted into that
 * same metre (see fit), and so obeys the size stated like a primitive does.
 *
 * Axes: across is +X, up is +Y and forward is -Z, as for the decor; heading turns about Y clockwise
 * from north, pitch raises the nose, roll lowers the right side.
 */
export class BodySystem {
  readonly group = new Group()
  /** `whole`: a model that glows all over (see BodySystem.GLOWS_WHOLE), whose light is the body's own rather than its parts'. */
  private readonly built = new Map<string, { holder: Group, signature: string, modelKey?: string, material?: MeshStandardMaterial, glowing?: Glow[], whole?: boolean, motions?: Map<string, AnimationAction>, parts?: Map<string, { node: Object3D, rest: Quaternion } | undefined>, loaded?: boolean, litAloft?: boolean }>()
  /** Bumped whenever the set of bodies is replaced, so a model arriving for a previous one is
   * dropped. */
  private token = 0
  /** Marks the ellipsoid a body holds while its model is on its way, or for good when it never comes: held, never shown (see build). */
  private static readonly STAND_IN = "bodyStandIn"
  /** Each body whose model could not be had, by id (see modelFailures). */
  private readonly failed = new Map<string, BodyModelFailure>()
  /** Called whenever the bodies drawn without their model change (see modelFailures): the player says so, and offers to ask again. */
  onModelFailures: (failures: BodyModelFailure[]) => void = () => {}

  /**
   * The bodies on show that are drawn without the model they name. Such a body is not drawn at all: its stand-in, an ellipsoid of its
   * size, read as a flying saucer where the reading said a helicopter (Cussac, the Alouette II of Maillot's reading, when the page came
   * from the offline copy that did not have it yet), which is worse than an error saying the model is missing.
   */
  get modelFailures(): BodyModelFailure[] {
    return [...this.failed.values()].filter(failure => this.built.has(failure.bodyId))
  }

  /** Asks again for the models that could not be had and may come this time (see BodyModelError.retryable). */
  retryModels(): void {
    const retried = [...this.failed.values()].filter(failure => failure.retryable)
    if (retried.length === 0) return
    for (const { bodyId } of retried) {
      this.failed.delete(bodyId)
      this.remove(bodyId)
    }
    this.onModelFailures(this.modelFailures)
    if (this.lastSet) this.set(...this.lastSet)
  }
  private readonly credits = new Map<string, unknown>()
  /** The flames being thrown, by body id — see BodyFlame. */
  private readonly flames = new Map<string, FlameEffect>()
  /** The bloom round each body that gives out light of its own — see BodyAppearance.luminanceCdM2. */
  private readonly glares = new Map<string, Veil>()
  /** The veil round each of a body's named lights, by body id and light name — see shineLights. */
  private readonly lightVeils = new Map<string, Veil>()
  private readonly lightRay = new Raycaster()
  private readonly boxHit = new Vector3()
  /** The dust each flame raises, by body id. */
  private readonly dust = new Map<string, GroundPlume>()
  /** The smoke of what burns on the ground, one plume per source. */
  private smoke: GroundPlume[] = []
  private readonly scratch = new Vector3()
  /** Which way a flame's node points, and the direction it was read from, reused frame after frame. */
  private readonly aim = new Quaternion()
  private readonly down = new Vector3()
  /** The frame of the last `set` — what turns the scene's coordinates back into the bodies' own. */
  private frame?: BodyFrame
  /** The last instant set, to set again when a model arrives. */
  private lastSet?: [BodyState[], BodyFrame, number, LuminanceDisplay | undefined, readonly string[]]

  /**
   * @param sceneUnitsPerLux What a lux of illuminance is in this scene's own light units — how a body's veil and points are drawn in the
   *   same light as the sun's (see shine).
   * @param emit Where what the bodies give out goes, each `set`: their glow and their flames, as lights of what is round them (see
   *   EmitterLights).
   */
  constructor(private readonly loadModel: BodyModelLoader, private readonly onModelArrived: () => void, private readonly sceneUnitsPerLux: () => number = () => 0,
    private readonly emit: (emitters: NearEmitter[]) => void = () => {}) {
    this.group.name = "bodies"
  }

  /** Each model asked for, loaded once, by its reference (see modelFor): kept as it came, never drawn itself. */
  private readonly models = new Map<string, Promise<Awaited<ReturnType<BodyModelLoader>>>>()
  private readonly removedModels = new Set<string>()

  /** After the whole change, so a body replaced by another wearing the same model keeps it.
   * Hidden bodies are still in built, ready for a rewind. */
  private releaseUnusedModels(): void {
    if (!this.removedModels.size) return
    for (const { modelKey } of this.built.values()) if (modelKey) this.removedModels.delete(modelKey)
    for (const key of this.removedModels) {
      const file = this.models.get(key)
      this.models.delete(key)
      void file?.then(loaded => { if (loaded) disposeGltfScene(loaded.scene) }, () => {})
    }
    this.removedModels.clear()
  }

  /**
   * A body's own copy of its model: the model loaded once for every body drawn as it, then copied for each, materials and all, since each
   * body glows, is tinted and is faded on its own. A dozen lanterns used to load and read the same file a dozen times, each drawn as an
   * oval while it did, the moment it was let go.
   */
  private async modelFor(ref: DecorModelRef, key: string): ReturnType<BodyModelLoader> {
    let loading = this.models.get(key)
    if (!loading) {
      loading = this.loadModel(ref)
      this.models.set(key, loading)
      // A model that could not be had is asked for again by the next body, rather than never.
      const forget = () => { if (this.models.get(key) === loading) this.models.delete(key) }
      loading.then(loaded => { if (!loaded) forget() }, forget)
    }
    const loaded = await loading
    if (!loaded || this.models.get(key) !== loading) return undefined
    // Cloned with its skeleton: a figure that crouches is a skinned mesh (see scripts/people/build_people.py), which a plain clone leaves
    // bound to the original's bones, so that two beings of one model would crouch as one.
    const scene = cloneWithSkeleton(loaded.scene)
    scene.traverse(child => {
      if (!(child instanceof Mesh)) return
      child.material = Array.isArray(child.material) ? child.material.map(material => material.clone()) : child.material.clone()
      child.userData.sharedGeometry = true
    })
    return { ...loaded, scene }
  }

  /** The irradiance from below a body states (see BodyJson.lightFromBelow), in the scene's light units, its colour at a luminance of one. */
  private belowOf(below: { lux: number, color?: string }): [number, number, number] {
    const colour = new Color(below.color ?? "#ffffff")
    const luminance = 0.2126 * colour.r + 0.7152 * colour.g + 0.0722 * colour.b || 1
    const scale = Math.max(0, below.lux) * this.sceneUnitsPerLux() / luminance
    return [colour.r * scale, colour.g * scale, colour.b * scale]
  }

  /** The credits of every model on show — beside the decor's in the info panel. */
  get modelCredits(): unknown[] {
    return [...this.credits.values()]
  }

  /**
   * Stands every body where its state says, lights the flames they throw at `seconds` into the
   * recording, as bright as `display` says, and builds what is new.
   *
   * `ids` are ALL the bodies of the interpretation, including those that do not exist at this
   * instant (before their first keyframe): those are hidden, not taken down, so that a body whose
   * model took a second to arrive does not fetch and build it again every time the playhead crosses
   * the instant it appears. Only a body the interpretation no longer has is removed.
   */
  set(states: BodyState[], frame: BodyFrame, seconds = 0, display?: LuminanceDisplay, ids: readonly string[] = states.map(state => state.id)): void {
    this.frame = frame
    this.lastSet = [states, frame, seconds, display, ids]
    this.pointLights.clear()
    this.shapeShares.clear()
    this.specksShown.clear()
    this.metered.clear()
    this.sunlitAloft.clear()
    const seen = new Set<string>()
    const emitters: NearEmitter[] = []
    for (const stated of states) {
      const state = stated.flicker ? BodySystem.flickered(stated, seconds) : stated
      seen.add(state.id)
      const signature = BodySystem.signatureOf(state)
      let entry = this.built.get(state.id)
      if (!entry || entry.signature !== signature) {
        if (entry) this.remove(state.id)
        entry = this.build(state)
        this.built.set(state.id, entry)
        this.group.add(entry.holder)
      }
      const { holder, material, glowing, whole } = entry
      holder.visible = true
      holder.position.set(frame.originX + state.eastM, frame.originGroundY + state.upM, frame.originZ - state.northM)
      holder.rotation.set(state.attitude.pitchDeg * DEG_TO_RAD, -state.attitude.headingDeg * DEG_TO_RAD, -state.attitude.rollDeg * DEG_TO_RAD, "YXZ")
      holder.scale.set(state.sizeM.widthM, state.sizeM.heightM, state.sizeM.lengthM)
      if (material) BodySystem.paint(material, state, display)
      BodySystem.fade(holder, state.appearance.transparency)
      if (glowing) BodySystem.light(glowing, state, display)
      const skeleton = state.steps && FigureSkeleton.of(holder)
      skeleton?.rest()
      if (state.turns) BodySystem.unturn(entry, holder, state.turns)
      if (entry.motions) BodySystem.move(entry.motions, state.motions ?? {})
      if (skeleton) FigureWalk.pose(skeleton, state.steps!)
      if (state.turns) BodySystem.turn(entry, state.turns)
      if (state.lightFromBelow && entry.loaded) LightFromBelow.set(holder, this.belowOf(state.lightFromBelow))
      // What a thermal camera reads of it, relative to the air where it is (see ThermalPass's "in-air").
      holder.userData.thermalInAir = state.thermal
      this.lightAloft(entry, state, frame)
      this.shine(state, holder, whole ? undefined : glowing, frame)
      if (whole && glowing) this.hideSpecks(holder, glowing, frame)
      // Drawn as a point under a pixel or two (see shine), its shape shows only its share of the light, and none at all under a pixel and a
      // half: hit or missed by the rasteriser, it lit a pixel with its whole luminance one frame and nothing the next.
      const shape = this.shapeShares.get(state.id) ?? 1
      for (const child of holder.children) child.visible = shape > 0 && child.userData[BodySystem.STAND_IN] !== true
      if (shape < 1) BodySystem.fade(holder, 1 - (1 - state.appearance.transparency) * shape)
      // A device setting its own exposure follows the light over a second or so, not a flame's wavering (see BodyJson.flicker).
      const metered = this.metered.get(state.id)
      if (metered && state !== stated && state.appearance.luminanceCdM2 > 0) {
        metered.luminanceCdM2 *= stated.appearance.luminanceCdM2 / state.appearance.luminanceCdM2
      }
      this.shineLights(state, holder, whole ? undefined : glowing, frame, emitters)
      this.throwFlame(state, holder, seconds, display, frame.eye, emitters)
      // What glows whole lights what is round it, its flame's wavering and all: the luminance it shows over the area it shows sideways.
      if (state.appearance.luminanceCdM2 > 0 && (whole || !glowing?.length)) {
        emitters.push({
          position: holder.position,
          candela: state.appearance.luminanceCdM2 * (1 - state.appearance.transparency) * state.sizeM.widthM * state.sizeM.heightM,
          colour: BodySystem.rgbOf(state.appearance.color)
        })
      }
    }
    // Lit by the scene's one pool of lights for what glows (see EmitterLights), as everything that gives out light is.
    this.emit(emitters)
    for (const [id, speck] of this.specks) if (!this.specksShown.has(id)) speck.visible = false
    const kept = new Set(ids)
    for (const [id, { holder }] of [...this.built]) {
      if (seen.has(id)) continue
      if (kept.has(id)) {
        holder.visible = false
        this.flames.get(id)?.putOut()
        this.glares.get(id)?.hide()
        this.hideLights(id)
      } else {
        this.remove(id)
      }
    }
    this.releaseUnusedModels()
    if (ids.length === 0 && !states.length) this.disposePoints()
    else this.drawPoints()
  }

  /** The light of each body too small for a pixel, by its id, as an illuminance at the eye in the scene's own units (see shine). */
  private readonly pointLights = new Map<string, { position: Vector3, light: readonly [number, number, number] }>()
  /** How much of each glowing body's light its shape shows rather than its point, by its id (see shine): 1 for one many pixels across. */
  private readonly shapeShares = new Map<string, number>()
  /** How many pixels across a glowing body starts showing its shape, and shows it whole, the point it is drawn as below giving way to it. */
  private static readonly SHAPE_FROM_PIXELS = 1.5
  /** Where a faded body is drawn among what is transparent (see fade): after the relief, its water and its roads, before a flame and the
   * clouds; the decor's panes' own order (see DecorSystem), so that a pane and a faded body are drawn by distance, the farther first. */
  static readonly FADED_RENDER_ORDER = 2
  private static readonly SHAPE_FULL_PIXELS = 3
  /** How many pixels wide a light's narrowest side is when its shape starts showing, and shows whole (see ThinLight): a strip under half
   * a pixel wide is drawn through its points alone, one over a pixel and a half by its shape alone. */
  private static readonly THIN_FROM_PIXELS = 0.5
  private static readonly THIN_FULL_PIXELS = 1.5
  /** How thin each glowing part is, and its points (see ThinLight), worked out once. */
  private static readonly thins = new WeakMap<Glow, ReturnType<typeof ThinLight.of>>()

  private static thinOf(glow: Glow): ReturnType<typeof ThinLight.of> {
    let thin = BodySystem.thins.get(glow)
    if (!thin) BodySystem.thins.set(glow, thin = ThinLight.of(glow.meshes))
    return thin
  }

  /** The share of a light its shape shows at `pixels` across: none under `from`, all over `full`. */
  private static shapeShare(pixels: number, from = BodySystem.SHAPE_FROM_PIXELS, full = BodySystem.SHAPE_FULL_PIXELS): number {
    return Math.min(1, Math.max(0, (pixels - from) / (full - from)))
  }
  /**
   * Each body that glows whole, by its id: where it stands, its luminance and the solid angle it fills — what a device that sets its own
   * exposure meters of it, with the sky (see SceneRenderer.applyMedium).
   */
  readonly metered = new Map<string, { position: Vector3, luminanceCdM2: number, solidAngleSr: number, bounds: Box3 }>()

  /** The point sources drawn for the bodies under a pixel — for what draws them at the picture's own pixels (see PointLayerPass). */
  get pointSources(): readonly Points[] {
    return this.points ?? []
  }

  /**
   * Apparent discs and glare belong to the viewer. Sampling them in a low-resolution probe spreads a
   * distant lamp over a whole texel and feeds it back as ambient light. The model remains available
   * to reflections, and EmitterLights still lights nearby surfaces from the source itself.
   */
  get screenOnly(): Object3D[] {
    const objects: Object3D[] = [...this.pointSources, ...this.specks.values()]
    for (const veil of this.glares.values()) objects.push(veil.mesh)
    for (const veil of this.lightVeils.values()) objects.push(veil.mesh)
    return objects
  }

  /** The point sources the bodies under a pixel are drawn as, one set per tier of size, as the stars are (see STAR_BRIGHTNESS_TIERS). */
  private points?: Points[]

  /**
   * Draws each body too small for a pixel as a point source, by the light it sends. The tier says only how wide its disc is drawn, the light
   * being the same whatever the width (see PointSources): it is taken from the magnitude of that light, as a star's is.
   */
  private drawPoints(): void {
    if (this.pointLights.size === 0 && !this.points) return
    this.points ??= STAR_BRIGHTNESS_TIERS.map(tier => {
      const points = new Points(new BufferGeometry(), PointSources.material(tier.size, false))
      PointSources.track(points)
      points.frustumCulled = false
      points.name = "body-points"
      this.group.add(points)
      return points
    })
    const perLux = this.sceneUnitsPerLux()
    const byTier: { position: Vector3, light: readonly [number, number, number] }[][] = this.points.map(() => [])
    for (const point of this.pointLights.values()) {
      const lux = Math.max(...point.light) / (perLux || 1)
      const magnitude = lux > 0 ? -14.18 - 2.5 * Math.log10(lux) : Infinity
      byTier[Math.max(0, starBrightnessTierIndex(magnitudeToBrightness(magnitude)))].push(point)
    }
    this.points.forEach((points, index) => {
      const entries = byTier[index]
      const positions = new Float32Array(entries.length * 3)
      const colors = new Float32Array(entries.length * 3)
      entries.forEach((entry, i) => {
        positions.set([entry.position.x, entry.position.y, entry.position.z], i * 3)
        colors.set(entry.light, i * 3)
      })
      points.geometry.dispose()
      const geometry = new BufferGeometry()
      geometry.setAttribute("position", new BufferAttribute(positions, 3))
      geometry.setAttribute("color", new BufferAttribute(colors, 3))
      points.geometry = geometry
    })
  }

  /**
   * The bloom round a body that gives out light of its own, or none.
   *
   * The same glare a flame wears, and for the same reason: what reaches an eye from something
   * bright is its glare as much as its outline, and a sphere as bright as the Sun with a hard edge
   * and nothing around it does not read as bright at all, it reads as a white disc.
   *
   * How far it reaches is what says HOW bright, because the screen cannot: past a certain luminance
   * every colour is already at the top of the scale and a brighter thing cannot be painted brighter,
   * only wider. So the bloom runs from about the body's own size, where what it gives out barely
   * tells against the sky, out to the width that carries its whole light at the cap, where it is
   * all the eye has left — which is what a observer means by "we could not look at it".
   */
  private shine(state: BodyState, holder: Group, glowing: Glow[] | undefined, frame: BodyFrame): void {
    const eye = frame.eye
    const luminanceCdM2 = state.appearance.luminanceCdM2
    let veil = this.glares.get(state.id)
    // Only a body that glows WHOLE throws a veil from its middle. A model whose windows alone are
    // lit would wear one at the centre of its hull, where nothing glows: its parts are too small to
    // matter at the distances they are seen from.
    if (!(luminanceCdM2 > 0) || !eye || (glowing && glowing.length > 0)) {
      veil?.hide()
      // What it sends back of the light on it, whether or not some part of it also glows: a weather balloon carrying an unlit lamp, a drone's
      // hull by day beside its LEDs. Its lit parts are drawn for themselves (see shineLights).
      if (!(luminanceCdM2 > 0) && eye) this.shineReflected(state, holder, frame, eye)
      return
    }
    if (!veil) {
      // In the eye, so over the relief and everything else drawn (see Veil.OVER_EVERYTHING).
      veil = new Veil(`body-veil:${state.id}`, Veil.OVER_EVERYTHING)
      this.glares.set(state.id, veil)
      this.group.add(veil.mesh)
    }
    // The veiling glare in the eye (see Veil): what the body sends, its luminance over the solid
    // angle it fills, as an illuminance at the eye — held over the body's own disc, which is drawn
    // for itself at its luminance. It used to be a bloom whose width grew with how close to white
    // the body was, and in light that bloom was a white ball several times the body's size.
    // The size it has IN THE EYE: the area it shows, turned as it is and seen from where the eye is — not its width or its height, which left
    // the glare as it was when the length of a long body was changed, or when it turned end-on or side-on.
    const radiusM = this.apparentRadiusM(state, holder, eye)
    const distanceM = Math.max(holder.position.distanceTo(eye), radiusM * 1.01)
    const angularRadius = Math.asin(radiusM / distanceM)
    // A body behind the relief gives the eye no glare: it is not seen. One in front of it does, over the relief as over everything.
    let clear = this.reliefClearShare(eye, holder.position, radiusM)
    // Nor does one behind a building or a tree of the decor: the same lines, looked along through the decor's own meshes (see clearShare).
    if (clear > 0 && frame.occluders && frame.occluders.length > 0) clear *= this.decorClearShare(holder, eye, frame.occluders)
    if (clear <= 0) {
      veil.hide()
      return
    }
    const solidAngle = 2 * Math.PI * (1 - Math.cos(angularRadius)) * clear
    // A model's own brightest glowing part says what colour the veil is; a primitive's own colour does.
    const hue = glowing?.find(glow => glow.share >= 1)?.hue ?? BodySystem.rgbOf(state.appearance.color)
    // From the luminance itself, as a star's illuminance and a model's own lights' are (see shineLights): never from the colour as shown. The
    // screen's response is compressed — a body ten times brighter is only a little lighter on it — so a veil taken from that stayed as faint as
    // the first few hundred cd/m² made it, whatever the luminance was raised to, and the body's glare never grew beyond its own disc.
    const lux = luminanceCdM2 * solidAngle * this.sceneUnitsPerLux()
    const peak = Math.max(...hue) || 1
    const light = this.throughAir([hue[0] / peak * lux, hue[1] / peak * lux, hue[2] / peak * lux], holder.position)
    // A body that is fading out takes its glare with it, and the halo is how far that glare reaches.
    const seen = 1 - state.appearance.transparency
    const reach = state.appearance.haloScale
    if (!(seen > 0) || !(reach > 0)) {
      veil.hide()
      return
    }
    veil.shine(holder.position, [light[0] * seen, light[1] * seen, light[2] * seen], (angularRadius * 180) / Math.PI * reach)
    // With the box it fills in the world: what of it the frame holds is what a device metering its frame reads of it (see SceneRenderer.meteredBodies).
    this.metered.set(state.id, { position: holder.position.clone(), luminanceCdM2: luminanceCdM2 * seen, solidAngleSr: solidAngle, bounds: new Box3().setFromObject(holder) })
    // Under a pixel its disc is hit or missed by the rasteriser, and its light with it: a lantern two kilometres off was a point one frame
    // and nothing the next, or nothing at all. It is then drawn as a star is, by the light it sends (see PointSources). A few pixels
    // across, a shape shows only some of that light, without the spread a star's has: it is drawn as both, the point's share going as the
    // shape's comes (see SHAPE_FROM_PIXELS), so that a lantern drifting off does not brighten all at once as it passes under a pixel.
    const pixels = frame.pixelRad !== undefined ? 2 * angularRadius / frame.pixelRad : Infinity
    const shape = Math.min(1, Math.max(0, (pixels - BodySystem.SHAPE_FROM_PIXELS) / (BodySystem.SHAPE_FULL_PIXELS - BodySystem.SHAPE_FROM_PIXELS)))
    this.shapeShares.set(state.id, shape)
    if (shape < 1) {
      const point = seen * (1 - shape)
      this.pointLights.set(state.id, { position: holder.position.clone(), light: [light[0] * point, light[1] * point, light[2] * point] })
    }
  }


  /**
   * Draws as glass whatever a model says transmits light (KHR_materials_transmission, which three
   * reads into a MeshPhysicalMaterial's `transmission`) — see GlassMaterial on why not three's own.
   * Glass that thin casts next to no shadow, so it casts none. The decor's models are glazed the same
   * way (a van's windscreen, see SceneRenderer).
   */
  static glaze(scene: Object3D): void {
    scene.traverse(child => {
      if (!(child instanceof Mesh)) return
      const material = child.material
      if (!(material instanceof MeshPhysicalMaterial) || !(material.transmission > 0)) return
      child.material = new GlassMaterial(material.ior)
      material.dispose()
      child.castShadow = false
    })
  }

  /** A colour a light at `at` gives out, as it arrives at the eye through the air. */
  /**
   * How much of the body `id` the object `occluder` hides from the eye, 0 to 1: what the author needs to be told of a building that stands
   * in front of a body (the scene decides it from where each stands, it is no choice), or undefined where the body is not on show.
   */
  maskedShare(id: string, occluder: Object3D): number | undefined {
    const holder = this.built.get(id)?.holder
    const eye = this.frame?.eye
    if (!holder || !eye || !holder.visible) return undefined
    return 1 - this.decorClearShare(holder, eye, [occluder])
  }

  /** The share of a body that the eye sees past the decor's buildings and trees: its box, looked at as the lights of a model are. */
  private decorClearShare(holder: Group, eye: Vector3, decor: readonly Object3D[]): number {
    holder.updateMatrixWorld(true)
    const box = new Box3().setFromObject(holder)
    const own: Mesh[] = []
    holder.traverse(child => { if (child instanceof Mesh) own.push(child) })
    const occluders = decor.map(TreeGroup.occluder)
    return this.clearShare(eye, box, box.getCenter(new Vector3()), own, occluders)
  }

  /**
   * The radius of the disc that has the area the body shows to the eye, metres: an ellipsoid of semi-axes a, b, c seen along a direction whose
   * components on them are (x, y, z) shows π·√((b·c·x)² + (a·c·y)² + (a·b·z)²). A model or a box is not an ellipsoid, and shows about as much.
   */
  private apparentRadiusM(state: BodyState, holder: Group, eye: Vector3): number {
    const a = state.sizeM.widthM / 2, b = state.sizeM.heightM / 2, c = state.sizeM.lengthM / 2
    const toEye = this.scratch.subVectors(eye, holder.position)
    // In the body's own axes.
    const local = toEye.length() > 0 ? toEye.applyQuaternion(holder.quaternion.clone().invert()).normalize() : toEye.set(0, 0, 1)
    // The area over π, which is the square of the radius of the disc that has it.
    const areaOverPi = Math.sqrt((b * c * local.x) ** 2 + (a * c * local.y) ** 2 + (a * b * local.z) ** 2)
    return Math.max(Math.sqrt(areaOverPi), 1e-6)
  }

  /**
   * The share of a body — its middle, its top and its bottom — that the eye sees over the ground: the line from the eye to each is
   * followed, and one that the ground rises above anywhere on the way is hidden by it. Whether a body is in front of or behind the
   * horizon is a matter of this, of how far it is along its direction against how far the relief is along the same one, and not of
   * where it stands on the map.
   */
  private reliefClearShare(eye: Vector3, centre: Vector3, radiusM: number): number {
    const groundYAt = this.frame?.groundYAt
    if (!groundYAt) return 1
    let clear = 0
    const points = [centre, new Vector3(centre.x, centre.y + radiusM, centre.z), new Vector3(centre.x, centre.y - radiusM, centre.z)]
    for (const point of points) {
      const length = point.distanceTo(eye)
      const steps = Math.max(8, Math.min(200, Math.ceil(length / 25)))
      let hidden = false
      // Not as far as the point itself: the ground it stands on (or its own hill) does not hide it.
      for (let i = 1; i < steps && !hidden; i++) {
        const f = i / steps
        const x = eye.x + (point.x - eye.x) * f
        const z = eye.z + (point.z - eye.z) * f
        hidden = groundYAt(x, z) > eye.y + (point.y - eye.y) * f + 0.5
      }
      if (!hidden) clear++
    }
    return clear / points.length
  }

  /** The Sun's beam beyond the scene's on each body, by its id, this instant (see lightAloft): what its speck adds (see shineReflected). */
  private readonly aloft = new Map<string, readonly [number, number, number]>()
  /**
   * Lights a body with the Sun it sees high in the air, over what the scene's light already gives it (see BodyFrame.sunAloft): on the side it
   * turns to it, the other left to the sky's light (see LightFromAloft). Lit alike all over, a weather balloon looked at through a telescope
   * was a flat white disc. What glows of itself is left alone.
   */
  private lightAloft(entry: { holder: Group, glowing?: Glow[], litAloft?: boolean }, state: BodyState, frame: BodyFrame): void {
    const beam = frame.sunAloft?.beamAt(state.eastM, state.northM, state.upM)
    if (beam) this.aloft.set(state.id, beam)
    else this.aloft.delete(state.id)
    if (!beam && !entry.litAloft) return
    entry.litAloft = !!beam
    this.watchAloft(entry.holder, state, frame, beam)
    LightFromAloft.set(entry.holder, frame.sunAloft?.towardSun, beam, new Set(entry.glowing?.map(glow => glow.material)))
  }

  /**
   * The bodies lit by a Sun the ground has lost, by id: where each is, what its sunlit side sends the eye, in the scene's units, and how wide it
   * is, degrees. What an eye looking at one adapts to (see SceneRenderer.gazeGain).
   */
  readonly sunlitAloft = new Map<string, { position: Vector3, luminance: number, widthDeg: number }>()

  private watchAloft(holder: Group, state: BodyState, frame: BodyFrame, beam: readonly [number, number, number] | undefined): void {
    if (!beam || !frame.eye || !frame.sunAloft) return
    const radiusM = this.apparentRadiusM(state, holder, frame.eye)
    const distanceM = Math.max(holder.position.distanceTo(frame.eye), radiusM * 1.01)
    // Its mean over the disc it shows, by its phase (see shineReflected), over the share of that disc that is lit.
    const toEye = this.scratch.copy(frame.eye).sub(holder.position).normalize()
    const cosPhase = Math.min(1, Math.max(-1, toEye.dot(frame.sunAloft.towardSun)))
    const beta = Math.acos(cosPhase)
    const phase = (Math.sin(beta) + (Math.PI - beta) * cosPhase) / Math.PI
    const lit = Math.max(0.05, (1 + cosPhase) / 2)
    const through = this.throughAir([beam[0], beam[1], beam[2]], holder.position)
    // A matt ball's whole disc, full, sends back two thirds of what a flat face would.
    const luminance = 2 / 3 * state.appearance.albedo / Math.PI * phase / lit * (0.2126 * through[0] + 0.7152 * through[1] + 0.0722 * through[2])
    this.sunlitAloft.set(state.id, { position: holder.position.clone(), luminance, widthDeg: 2 * Math.asin(radiusM / distanceM) * 180 / Math.PI })
  }

  /** The specks of the bodies that give out no light and are under a pixel or two, by body id (see shineReflected). */
  private readonly specks = new Map<string, Sprite>()
  /** The specks set this instant: the others are hidden. */
  private readonly specksShown = new Set<string>()
  /** What the eye resolves, radians: a minute of arc (see PhenomenonSystem.legible, which draws the account's shapes the same way). */
  private static readonly ACUITY_RAD = Math.PI / 180 / 60
  /** The width of the eye's area of complete summation by day (Riccò's law), radians: some six minutes of arc. */
  private static readonly SUMMATION_RAD = 6 * Math.PI / 180 / 60

  /**
   * A body that gives out no light, under a pixel or two: drawn as a speck a pixel and a half wide of the colour it shows, lit, against what
   * is behind it, at the contrast an eye gives what it cannot resolve: its area against a minute of arc's square (Riccò's law, see below),
   * and what the air between takes of it. Dark against the snow, light against a forest: as a shape it was hit or missed by the rasteriser,
   * or not drawn at all, and as the point of the light it sends back (what a body that glows is drawn as, see shine) it could only lighten
   * what is behind it. Kenneth Arnold's craft, edge-on at twenty-six kilometres, and the pelicans of the other reading, were nothing.
   *
   * Its colour is a matt sphere's of its albedo and colour: the sky's light all round, and the Sun's by the share of its disc the eye sees
   * lit, Lambert's phase law (sin α + (π − α) cos α) / π at the phase angle α between the Sun and the eye seen from it. A wing or a hull
   * tilted to the Sun flashes far more than this mean: it is the steady look, not the flash.
   */
  private shineReflected(state: BodyState, holder: Group, frame: BodyFrame, eye: Vector3): void {
    const daylight = frame.daylight
    if (!daylight || frame.pixelRad === undefined) return
    const radiusM = this.apparentRadiusM(state, holder, eye)
    const distanceM = Math.max(holder.position.distanceTo(eye), radiusM * 1.01)
    const pixels = 2 * Math.asin(radiusM / distanceM) / frame.pixelRad
    if (pixels >= BodySystem.SHAPE_FULL_PIXELS) return
    let clear = this.reliefClearShare(eye, holder.position, radiusM)
    if (clear > 0 && frame.occluders && frame.occluders.length > 0) clear *= this.decorClearShare(holder, eye, frame.occluders)
    const shape = Math.min(1, Math.max(0, (pixels - BodySystem.SHAPE_FROM_PIXELS) / (BodySystem.SHAPE_FULL_PIXELS - BodySystem.SHAPE_FROM_PIXELS)))
    this.shapeShares.set(state.id, shape)
    if (clear <= 0) return
    // How wide and how tall it looks, turned as it is: what the eye's contrast for it goes by.
    const projection = BodyConfrontation.projectionOf(state, {
      eastM: eye.x - frame.originX, northM: frame.originZ - eye.z, upM: eye.y - frame.originGroundY
    })
    if (!projection) return
    // Riccò's law: under the eye's area of complete summation (some six minutes across by day) what it sees of a thing is its contrast times
    // its area, the same as a minute-wide speck's at that product. Arnold's craft, edge-on, a "black thin line" 2.4 minutes long and a tenth
    // of one thick: as thick as it is narrower than a minute alone, and as long as it is not longer, it was drawn at a tenth of its contrast.
    const summed = (deg: number) => Math.min(BodySystem.SUMMATION_RAD, deg * Math.PI / 180) / BodySystem.ACUITY_RAD
    const contrast = Math.min(1, summed(projection.angular.widthDeg) * summed(projection.angular.heightDeg))
    const toEye = this.scratch.copy(eye).sub(holder.position).normalize()
    const alpha = Math.acos(Math.min(1, Math.max(-1, toEye.dot(daylight.towardSun))))
    const phase = (Math.sin(alpha) + (Math.PI - alpha) * Math.cos(alpha)) / Math.PI
    const hue = BodySystem.rgbOf(state.appearance.color)
    const luminance = 0.2126 * hue[0] + 0.7152 * hue[1] + 0.0722 * hue[2] || 1
    const plate = BodySystem.faceOf(state, holder)
    const radiance = state.appearance.finish === "mirror"
      ? this.mirrored(state, holder, toEye, daylight, hue, luminance)
      : plate
        ? this.plateLit(plate, toEye, daylight, state.appearance.albedo, hue, luminance)
        : [0, 1, 2].map(c => state.appearance.albedo * hue[c] / luminance / Math.PI * (daylight.sun[c] * phase + daylight.round[c]))
    // The Sun it sees high up that the ground no longer does, by its phase from there (see lightAloft).
    const aloft = this.aloft.get(state.id)
    if (aloft && frame.sunAloft) {
      const beta = Math.acos(Math.min(1, Math.max(-1, toEye.dot(frame.sunAloft.towardSun))))
      const sunPhase = (Math.sin(beta) + (Math.PI - beta) * Math.cos(beta)) / Math.PI
      for (let c = 0; c < 3; c++) radiance[c] += state.appearance.albedo * hue[c] / luminance / Math.PI * aloft[c] * sunPhase
    }
    // The air takes the contrast it has with what is behind it as it takes its light: by its transmittance.
    const through = this.frame?.transmittance?.(holder.position.x, holder.position.y, holder.position.z) ?? [1, 1, 1]
    const air = (through[0] + through[1] + through[2]) / 3
    let speck = this.specks.get(state.id)
    if (!speck) {
      speck = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false, sizeAttenuation: true, fog: false }))
      speck.name = `body-speck:${state.id}`
      // After the relief, which is drawn among what is transparent (the far ring's fading edge): drawn before it, a speck writing no depth
      // was painted over by the mountain behind it, and Arnold's chain went out wherever it crossed Rainier's snow.
      speck.renderOrder = BodySystem.FADED_RENDER_ORDER
      this.specks.set(state.id, speck)
      this.group.add(speck)
    }
    speck.position.copy(holder.position)
    // In metres at its distance, the angle of a pixel and a half of the picture: a size in the camera's own terms (no attenuation) was one
    // in the terms of whichever camera drew it, and the eye's picture is drawn through a wider one and resampled (see
    // EquidistantProjectionPass): Arnold's specks came out a quarter of the size, and a black one darkened its pixel by a sixth.
    speck.scale.setScalar(distanceM * frame.pixelRad * BodySystem.LEGIBLE_PIXELS)
    speck.material.color.setRGB(radiance[0], radiance[1], radiance[2])
    speck.material.opacity = Math.min(1, contrast * air * clear * (1 - shape) * (1 - state.appearance.transparency))
    speck.visible = speck.material.opacity > 0
    this.specksShown.add(state.id)
  }

  /**
   * What a polished body under a pixel shows the eye: the sky or the ground, as its face turned to the eye reflects the eye's line to one
   * or the other, by its albedo and colour. Its face is the plane across its smallest axis (a plate, a disc, a wing); the Sun's glint is
   * no part of this, being a flash that its luminance states.
   */
  private mirrored(state: BodyState, holder: Group, toEye: Vector3, daylight: NonNullable<BodyFrame["daylight"]>, hue: number[], luminance: number): number[] {
    const normal = BodySystem.axisOf(state, holder)
    if (normal.dot(toEye) < 0) normal.negate()
    // The eye's line, from the eye to it, turned back off its face.
    const line = toEye.clone().negate()
    const reflected = line.sub(normal.multiplyScalar(2 * line.dot(normal)))
    const source = reflected.y >= 0 ? daylight.sky : daylight.ground
    return [0, 1, 2].map(c => state.appearance.albedo * hue[c] / luminance / Math.PI * source[c])
  }

  /** The direction of a body's smallest axis, in the scene: across the face of a plate, a disc, a wing. */
  private static axisOf(state: BodyState, holder: Group): Vector3 {
    const { widthM, lengthM, heightM } = state.sizeM
    const axis = heightM <= widthM && heightM <= lengthM ? new Vector3(0, 1, 0) : widthM <= lengthM ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1)
    return axis.applyQuaternion(holder.quaternion).normalize()
  }

  /** How much thinner than its other two axes a body is to be lit as a plate rather than as a ball (see plateLit). */
  private static readonly PLATE_SHARE = 0.25

  /** The axis across its face when a body is flat enough to be a plate, else nothing. */
  private static faceOf(state: BodyState, holder: Group): Vector3 | undefined {
    const sizes = [state.sizeM.widthM, state.sizeM.lengthM, state.sizeM.heightM].sort((a, b) => a - b)
    return sizes[0] <= BodySystem.PLATE_SHARE * sizes[1] ? BodySystem.axisOf(state, holder) : undefined
  }

  /**
   * A matt plate under a pixel: the face the eye sees, lit by the Sun only if it faces the Sun, and by the sky and the ground as it faces
   * them. A ball shows the eye its sunlit side by its phase; a plate seen from below with the Sun above shows its shaded underside, lit by
   * the ground alone. Arnold's craft, ninety metres above him, edge-on, were drawn as balls lit to the sky's own brightness and could not be
   * seen; he saw "just a black thin line".
   */
  private plateLit(axis: Vector3, toEye: Vector3, daylight: NonNullable<BodyFrame["daylight"]>, albedo: number, hue: number[], luminance: number): number[] {
    const normal = axis.clone()
    if (normal.dot(toEye) < 0) normal.negate()
    const sunlit = Math.max(0, normal.dot(daylight.towardSun))
    // A hemisphere's light on a face: the sky's when it faces up, the ground's when down, as three.js lights it.
    const up = 0.5 + 0.5 * normal.y
    return [0, 1, 2].map(c => albedo * hue[c] / luminance / Math.PI
      * (daylight.sun[c] * sunlit + daylight.ground[c] + (daylight.sky[c] - daylight.ground[c]) * up))
  }

  /**
   * How wide a speck is drawn, pixels (see shineReflected): wide enough to cover a whole pixel wherever it falls. At a pixel and a half it
   * straddled two to four and covered none, and what it took off each, through the eye's response and the screen's encoding, showed a
   * fraction of its contrast: a black speck at full opacity darkened the sky by a sixth.
   */
  private static readonly LEGIBLE_PIXELS = 2.5

  private throughAir(rgb: readonly [number, number, number], at: Vector3): [number, number, number] {
    const transmittance = this.frame?.transmittance?.(at.x, at.y, at.z) ?? [1, 1, 1]
    return [rgb[0] * transmittance[0], rgb[1] * transmittance[1], rgb[2] * transmittance[2]]
  }

  private static rgbOf(css: string): [number, number, number] {
    const colour = new Color(css)
    return [colour.r, colour.g, colour.b]
  }

  /**
   * Puts a body's flame on the node its model names for it, pointing the way the body points — or
   * puts it out. Not a child of the body: the body is stretched to its size axis by axis, and a
   * flame stated in metres must not be stretched with it.
   */
  private throwFlame(state: BodyState, holder: Group, seconds: number, display: LuminanceDisplay | undefined, eye: Vector3 | undefined,
    emitters: NearEmitter[]): void {
    let effect = this.flames.get(state.id)
    if (!effect && state.throwsFlame) {
      effect = new FlameEffect()
      this.flames.set(state.id, effect)
      this.group.add(effect.mesh, effect.glow)
    }
    if (!effect) return
    const flame = state.flame
    if (!flame) {
      effect.putOut()
      this.dust.get(state.id)?.set(0, 0, 0, seconds, { x: 0, z: 0 }, 0)
      return
    }
    holder.updateMatrixWorld(true)
    const node = holder.getObjectByName(flame.node ?? BodySystem.EXHAUST_NODE)
    if (node) node.getWorldPosition(this.scratch)
    else holder.localToWorld(this.scratch.set(0, -0.5, 0))
    // A flame leaves its node the way that node points: a model whose exhaust faces astern throws
    // its flame astern, where one that says nothing throws it down the body, as an underside does.
    // Taken as the direction the node's own down comes out at rather than as its rotation, because
    // a body stretched to a size its model was not built at has no rotation to read.
    effect.place(this.scratch, node ? BodySystem.pointing(node, this.down, this.aim) : holder.quaternion, flame.lengthM, flame.widthM)
    const light = (css: string): readonly [number, number, number] => {
      const colour = new Color(css)
      return this.throughAir(BodySystem.shown([colour.r, colour.g, colour.b], flame.luminanceCdM2, display), this.scratch)
    }
    effect.set(light(flame.color), light(flame.tipColor ?? flame.color), seconds)
    // It lights what is round it, from the middle of its brightest part (see EmitterLights).
    emitters.push({ position: effect.lightAt(new Vector3()), candela: BodySystem.luminousIntensityCd(flame), colour: BodySystem.lightColourOf(flame) })
    const glow = FlameEffect.glowFor(flame, eye ? effect.mesh.position.distanceTo(eye) : 0)
    const mixed = new Color(flame.color).lerp(new Color(flame.tipColor ?? flame.color), 0.5)
    effect.shine(glow.radiusM, this.throughAir(BodySystem.shown([mixed.r, mixed.g, mixed.b], glow.luminanceCdM2, display), this.scratch))
    this.raiseDust(state.id, flame, seconds)
  }

  /**
   * Dust where a flame meets the ground: from the point under its nozzle, as thick as the flame is
   * near — none at all when the ground is further than the flame reaches and a metre more.
   */
  private raiseDust(id: string, flame: { lengthM: number, raisesDust?: boolean }, seconds: number): void {
    const frame = this.frame
    if (!flame.raisesDust || !frame?.groundYAt) {
      this.dust.get(id)?.set(0, 0, 0, seconds, { x: 0, z: 0 }, 0)
      return
    }
    let plume = this.dust.get(id)
    if (!plume) {
      plume = new GroundPlume(GroundPlume.DUST)
      this.dust.set(id, plume)
      this.group.add(plume.points)
    }
    const { x, y, z } = this.scratch
    const groundY = frame.groundYAt(x, z)
    const strength = Math.max(0, Math.min(1, 1 - (y - groundY) / (flame.lengthM + 1)))
    plume.set(x, groundY, z, seconds, frame.wind ?? { x: 0, z: 0 }, strength, frame.light)
  }

  /**
   * The smoke of what an interpretation sets burning, at `seconds` into the recording — each source
   * a plume from its own instant on (see SmokeSource).
   */
  setSmoke(sources: readonly SmokeSource[], seconds: number): void {
    const frame = this.frame
    while (this.smoke.length > sources.length) {
      const plume = this.smoke.pop()!
      plume.points.removeFromParent()
      plume.dispose()
    }
    while (this.smoke.length < sources.length) {
      const plume = new GroundPlume(GroundPlume.SMOKE)
      this.smoke.push(plume)
      this.group.add(plume.points)
    }
    this.smoke.forEach((plume, index) => {
      const source = sources[index]
      const t = seconds * 1000
      const burning = source !== undefined && frame !== undefined && t >= source.fromT && (source.untilT === undefined || t < source.untilT)
      if (!burning) {
        plume.set(0, 0, 0, seconds, { x: 0, z: 0 }, 0)
        return
      }
      const x = frame.originX + source.eastM
      const z = frame.originZ - source.northM
      // Catching over its first two seconds, then dying down to a smoulder.
      const ageS = (t - source.fromT) / 1000
      const strength = Math.min(1, ageS / 2) * (0.1 + 0.9 * Math.pow(2, -ageS / (source.halfLifeS ?? 20)))
      plume.set(x, frame.groundYAt ? frame.groundYAt(x, z) : frame.originGroundY, z, seconds, frame.wind ?? { x: 0, z: 0 }, strength, frame.light)
    })
  }

  /**
   * A flame's luminous intensity, candela: its luminance times the area it shows, which for a plume
   * of this outline (see FlameEffect) is some seven tenths of the width-by-length rectangle around
   * it. Seen side-on, which is how the ground around it sees it.
   */
  static luminousIntensityCd(flame: { lengthM: number, widthM: number, luminanceCdM2: number }): number {
    return flame.luminanceCdM2 * 0.7 * flame.widthM * flame.lengthM
  }

  /** The colour of the light a flame gives: its two colours averaged, scaled to a luminance of one
   * so that the intensity alone says how much. */
  private static lightColourOf(flame: { color: string, tipColor?: string }): [number, number, number] {
    const a = new Color(flame.color)
    const b = new Color(flame.tipColor ?? flame.color)
    const rgb: [number, number, number] = [(a.r + b.r) / 2, (a.g + b.g) / 2, (a.b + b.b) / 2]
    const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    return luminance > 0 ? [rgb[0] / luminance, rgb[1] / luminance, rgb[2] / luminance] : [1, 1, 1]
  }

  /** Which way a node's own downward axis comes out in the world, as a turn from straight down. */
  private static pointing(node: Object3D, direction: Vector3, into: Quaternion): Quaternion {
    direction.set(0, -1, 0).transformDirection(node.matrixWorld).normalize()
    return into.setFromUnitVectors(BodySystem.DOWN, direction)
  }

  private static readonly DOWN = new Vector3(0, -1, 0)

  /** How many pixels across a small glowing part of a body that glows whole must show to be drawn for itself (see hideSpecks). */
  private static readonly SPECK_PIXELS = 2

  /**
   * Hides the small glowing parts of a body that glows whole — a lantern's flame — while they show less than a couple of pixels across.
   * Under a pixel, the rasteriser hits or misses such a part from one frame to the next, and when it hits gives the whole pixel its
   * luminance: a flame of 5 000 cd/m² four centimetres wide lit a pixel a hundred metres off with far more light than it sends, which burnt
   * out and threw ghosts, and was gone the next frame. Its light is the body's anyway, in its glare and its point far off (see shine).
   */
  private hideSpecks(holder: Group, glowing: Glow[], frame: BodyFrame): void {
    const eye = frame.eye
    holder.updateMatrixWorld(true)
    const whole = new Box3().setFromObject(holder).getSize(new Vector3())
    const largest = Math.max(whole.x, whole.y, whole.z)
    for (const glow of glowing) {
      const box = new Box3()
      for (const mesh of glow.meshes) box.expandByObject(mesh)
      const size = box.getSize(new Vector3())
      const across = Math.max(size.x, size.y, size.z)
      // Only what is small beside the body: its paper is the body, which shine draws as a point when it is under a pixel.
      if (across >= largest / 4) continue
      const distance = eye ? box.getCenter(new Vector3()).distanceTo(eye) : 0
      const shown = frame.pixelRad === undefined || distance <= 0 || across / distance >= BodySystem.SPECK_PIXELS * frame.pixelRad
      for (const mesh of glow.meshes) mesh.visible = shown
    }
  }

  /**
   * The body at `seconds` with its light wavering as its flicker says (see BodyJson.flicker): three waves of a few hertz, out of step with
   * each other and with every other body's (their phases drawn from its id), summed — so the same at the same instant every time.
   */
  private static flickered(state: BodyState, seconds: number): BodyState {
    let seed = 0
    for (let i = 0; i < state.id.length; i++) seed = (Math.imul(seed, 31) + state.id.charCodeAt(i)) >>> 0
    const phase = (k: number) => ((Math.imul(seed ^ k, 2654435761) >>> 0) / 4294967296) * 2 * Math.PI
    const wave = (Math.sin(2 * Math.PI * 2.3 * seconds + phase(1)) + Math.sin(2 * Math.PI * 5.1 * seconds + phase(2))
      + Math.sin(2 * Math.PI * 8.7 * seconds + phase(3))) / 3
    const share = Math.max(0, 1 + state.flicker! * wave)
    const lights = state.lights ? Object.fromEntries(Object.entries(state.lights).map(([name, value]) => [name, value * share])) : undefined
    return { ...state, appearance: { ...state.appearance, luminanceCdM2: state.appearance.luminanceCdM2 * share }, lights }
  }

  /**
   * What a model's scene says, among its extras, when it glows all over, as a sky lantern's paper does, rather than in parts, as a craft's
   * windows do: its glare and, under a pixel, its point are then the whole body's, from the luminance and the colour it is given, as a
   * primitive's are, and its lights only say how its parts glow when it is seen close.
   */
  static readonly GLOWS_WHOLE = "glowsWhole"

  /** Where a model says a flame comes out, unless the flame names another node. */
  static readonly EXHAUST_NODE = "exhaust"

  /**
   * The veiling glare round each light a track names (see BodyKeyframe.lights), from its own
   * luminance and size: a light a metre wide a kilometre and a half away is far under a pixel, and
   * what the eye sees of it is its glare, as of a star.
   *
   * The veil is drawn over everything (see Veil), since it is in the eye; so what stands in front of
   * the light is looked for here, along the line from the eye to five points of it — its middle and
   * the corners of its box — and the veil keeps the share of them that are clear. A light behind the
   * body's own hull is hidden by it; one passing behind the edge of a bridge's deck goes out as the
   * edge covers it, not all at once.
   */
  private shineLights(state: BodyState, holder: Group, glowing: Glow[] | undefined, frame: BodyFrame, emitters: NearEmitter[]): void {
    const eye = frame.eye
    const named = state.lights
    if (!glowing || !named || !eye) {
      this.hideLights(state.id)
      return
    }
    holder.updateMatrixWorld(true)
    // Only what could stand between is looked through, mesh by mesh: most of the decor is nowhere
    // near the line from the eye to the body (a wood, a road behind the observer), and testing its
    // every mesh cost 7 ms an image at Silly-le-Long. The boxes are taken once per image.
    let occluders: { object: Object3D, box: Box3 }[] | undefined
    for (const glow of glowing) {
      const key = `${state.id}\u0000${glow.name}`
      const luminanceCdM2 = named[glow.name]
      let veil = this.lightVeils.get(key)
      if (!(luminanceCdM2 > 0) || glow.meshes.length === 0) {
        veil?.hide()
        continue
      }
      const box = new Box3()
      for (const mesh of glow.meshes) box.expandByObject(mesh)
      const centre = box.getCenter(new Vector3())
      const size = box.getSize(new Vector3())
      const radiusM = Math.max(size.x, size.y, size.z) / 2
      // It lights what is round it, whether the eye sees it or not: the ground under a craft's lights, the field a triangle hovers over. By
      // the area it shows on average from all round (see ShownArea).
      emitters.push({ position: centre.clone(), candela: luminanceCdM2 * ShownArea.of(glow.meshes), colour: glow.hue })
      const distanceM = Math.max(centre.distanceTo(eye), radiusM * 1.01, 1e-3)
      occluders ??= [holder, ...(frame.occluders ?? [])].map(TreeGroup.occluder)
      // What reaches the eye is its luminance over the area it shows the eye, not over a disc as wide as its largest side: right for an LED,
      // three to four times too much for a blimp's sign or a lightship's envelope (see ShownArea). The veil's source is the disc of that area.
      const shown = ShownArea.of(glow.meshes, this.scratch.copy(eye).sub(centre).normalize())
      const angularRadius = Math.asin(Math.min(1, Math.sqrt(shown / Math.PI) / distanceM))
      // A light under a pixel is looked at through its middle alone: its five points all fall in the same pixel, and looking along each
      // through a drone's own hull cost 5.7 ms an image for the 46 LEDs of nine drones.
      const clear = this.clearShare(eye, box, centre, glow.meshes, occluders, frame.pixelRad !== undefined && 2 * angularRadius < frame.pixelRad)
      if (clear <= 0) {
        veil?.hide()
        continue
      }
      if (!veil) {
        veil = new Veil(`body-light:${state.id}:${glow.name}`, Veil.OVER_EVERYTHING)
        this.lightVeils.set(key, veil)
        this.group.add(veil.mesh)
      }
      const solidAngle = 2 * Math.PI * (1 - Math.cos(angularRadius)) * clear
      // The illuminance it gives at the eye, in lux, in the scene's own units, as a star's is (see
      // SceneRenderer.arrivingIlluminance) — never from its colour as shown: the screen's response
      // is compressed, and a pure red, whose luminance is a fifth of its peak channel, came out
      // with next to no glare at all beside a white of the same luminance.
      // Its colour at its peak, so that a red's glare reaches as far as a white's of the same
      // luminance: scaled to a luminance of one, a pure red was 3.7 times stronger at its peak and
      // its glare swallowed the white light beside it.
      const lux = luminanceCdM2 * solidAngle * this.sceneUnitsPerLux()
      const peak = Math.max(...glow.hue) || 1
      const hue = [glow.hue[0] / peak, glow.hue[1] / peak, glow.hue[2] / peak]
      const light = this.throughAir([hue[0] * lux, hue[1] * lux, hue[2] * lux], centre)
      veil.shine(centre, light, (angularRadius * 180) / Math.PI)
      // Under a pixel or two, it is also drawn as a star is, by the light it sends (see drawPoints), as a body that glows whole is (see shine):
      // its veil alone, a faint ring degrees wide, left an anti-hail balloon's torch as bright as Venus all but unseen at 3 km.
      // A light thinner than a pixel is too, however long (a strip of LEDs round a kite), along its length (see ThinLight): drawn by its shape,
      // the rasteriser lit it only where it crossed a pixel's middle, in dots. Its shape shows only the share of its light the points do not.
      if (frame.pixelRad !== undefined) {
        const pixels = 2 * angularRadius / frame.pixelRad
        const thin = BodySystem.thinOf(glow)
        const widthPixels = ThinLight.widthInWorld(thin.widthM, glow.meshes[0]) / distanceM / frame.pixelRad
        const shape = Math.min(BodySystem.shapeShare(pixels), BodySystem.shapeShare(widthPixels, BodySystem.THIN_FROM_PIXELS, BodySystem.THIN_FULL_PIXELS))
        if (shape < 1) {
          const left = 1 - shape
          const extentPixels = 2 * radiusM / distanceM / frame.pixelRad
          // Along it, two points a pixel, when it is longer than a point is wide; at its middle otherwise.
          const along = extentPixels > BodySystem.SHAPE_FULL_PIXELS ? ThinLight.every(thin.points, Math.ceil(2 * extentPixels)) : []
          if (along.length === 0) {
            this.pointLights.set(key, { position: centre.clone(), light: [light[0] * left, light[1] * left, light[2] * left] })
          } else {
            const each = left / along.length
            along.forEach((point, i) => this.pointLights.set(`${key}\u0000${i}`, {
              position: point.local.clone().applyMatrix4(point.mesh.matrixWorld), light: [light[0] * each, light[1] * each, light[2] * each]
            }))
          }
          glow.material.emissive.multiplyScalar(shape)
        }
      }
    }
  }

  /** The share of five points of a light — its middle and its box's corners, drawn a little in —
   * that the eye sees: nothing but the light itself between. Its middle alone when `middleOnly`. */
  private clearShare(eye: Vector3, box: Box3, centre: Vector3, own: readonly Mesh[], occluders: readonly { object: Object3D, box: Box3 }[], middleOnly = false): number {
    const points = [centre]
    if (!middleOnly) for (const [fx, fz] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) {
      points.push(new Vector3(
        box.min.x + (box.max.x - box.min.x) * fx,
        centre.y + (fx < 0.5 ? -1 : 1) * (box.max.y - box.min.y) * 0.3,
        box.min.z + (box.max.z - box.min.z) * fz))
    }
    const direction = new Vector3()
    let clear = 0
    for (const point of points) {
      direction.subVectors(point, eye)
      const far = direction.length()
      this.lightRay.set(eye, direction.normalize())
      this.lightRay.far = far
      const crossed = occluders.filter(({ box: bounds }) => {
        const hit = this.lightRay.ray.intersectBox(bounds, this.boxHit)
        return hit !== null && hit.distanceTo(eye) < far
      }).map(({ object }) => object)
      const blocked = crossed.length > 0 && this.lightRay.intersectObjects(crossed, true)
        // Glass is looked through, as the Sun's and the Moon's are (see SceneRenderer.isOccludedToward): the windscreen of the van the eye is
        // in took every light seen through it out of the eye's glare.
        .some(hit => hit.object instanceof Mesh && !own.includes(hit.object) && !BodySystem.seeThrough(hit.object.material)
          // Nor does a lamp of the decor hide anything: it is drawn as wide as its glare, seventeen metres of radius at eight kilometres.
          && !(hit.object.userData as { lightId?: string }).lightId && hit.distance < far - 0.05)
      if (!blocked) clear++
    }
    return clear / points.length
  }

  /**
   * Whether the eye sees through a surface: glass (see GlassMaterial), and a pane a model draws as merely see-through, mostly clear (the
   * windows of a light aircraft's cabin, whose file states no glass but an opacity of a few tenths).
   */
  private static seeThrough(material: Material | Material[]): boolean {
    const first = Array.isArray(material) ? material[0] : material
    return first instanceof GlassMaterial || (first.transparent && first.opacity < 0.5)
  }

  private hideLights(id: string): void {
    const prefix = `${id}\u0000`
    for (const [key, veil] of this.lightVeils) if (key.startsWith(prefix)) veil.hide()
  }

  /** Takes a body's bloom out of the scene — only when the body itself goes. */
  private dropGlare(id: string): void {
    const glare = this.glares.get(id)
    if (!glare) return
    this.group.remove(glare.mesh)
    glare.dispose()
    this.glares.delete(id)
  }

  /** Takes a body's flame and its light out of the scene — only when the body itself goes. */
  private dropFlame(id: string): void {
    const effect = this.flames.get(id)
    if (!effect) return
    effect.mesh.removeFromParent()
    effect.glow.removeFromParent()
    effect.dispose()
    this.flames.delete(id)
    const dust = this.dust.get(id)
    if (dust) {
      dust.points.removeFromParent()
      dust.dispose()
      this.dust.delete(id)
    }
  }

  /**
   * Points of the surface of `node` of a body's model, in the frame bodies are placed in (east,
   * north, up from the origin's ground) — what the confrontation measures its outline by. Undefined
   * until the model is there, or when it has no such node. Thinned to a few hundred points: an
   * outline needs its extremes, not every vertex.
   */
  outlineOf(id: string, node: string): { eastM: number, northM: number, upM: number }[] | undefined {
    const holder = this.built.get(id)?.holder
    const frame = this.frame
    const part = holder?.getObjectByName(node)
    if (!holder || !frame || !part) return undefined
    holder.updateMatrixWorld(true)
    const points: { eastM: number, northM: number, upM: number }[] = []
    part.traverse(child => {
      if (!(child instanceof Mesh)) return
      const position = child.geometry.getAttribute("position")
      const step = Math.max(1, Math.floor(position.count / 400))
      for (let i = 0; i < position.count; i += step) {
        this.scratch.fromBufferAttribute(position, i).applyMatrix4(child.matrixWorld)
        points.push({ eastM: this.scratch.x - frame.originX, northM: frame.originZ - this.scratch.z, upM: this.scratch.y - frame.originGroundY })
      }
    })
    return points.length > 0 ? points : undefined
  }

  /** How far the furthest body on show stands from `from` — what the camera's far plane must reach. */
  /** Where a body on show stands, as the box round it in the world — what the editor frames it
   * with on the picture. */
  boxOf(id: string, into: Box3): Box3 | undefined {
    const holder = this.built.get(id)?.holder
    return holder?.visible ? into.setFromObject(holder) : undefined
  }

  /** The body on show a ray meets first, by id — what a press on the editor's picture grabs. */
  pick(raycaster: Raycaster): string | undefined {
    return this.pickHit(raycaster)?.id
  }

  /** As {@link pick}, with how far along the ray it was met: what tells a body in front of a decor object from one behind it. */
  pickHit(raycaster: Raycaster): { id: string, distance: number } | undefined {
    const shown = [...this.built.entries()].filter(([, { holder }]) => holder.visible)
    const hit = raycaster.intersectObjects(shown.map(([, { holder }]) => holder), true)[0]
    if (!hit) return undefined
    let object: Object3D | null = hit.object
    while (object && !shown.some(([, { holder }]) => holder === object)) object = object.parent
    const id = shown.find(([, { holder }]) => holder === object)?.[0]
    return id === undefined ? undefined : { id, distance: hit.distance }
  }

  /** How far from `from`, level, the bodies on show reach: the furthest centre plus half its
   * largest side — what the sun's shadow box has to take in (see SceneRenderer.fitShadowToBodies). */
  reachFrom(from: Vector3): number {
    let reach = 0
    for (const { holder } of this.built.values()) {
      if (!holder.visible) continue
      const level = Math.hypot(holder.position.x - from.x, holder.position.z - from.z)
      reach = Math.max(reach, level + Math.max(holder.scale.x, holder.scale.y, holder.scale.z) / 2)
    }
    return reach
  }

  furthestFrom(from: Vector3): number {
    let furthest = 0
    for (const { holder } of this.built.values()) {
      if (holder.visible) furthest = Math.max(furthest, holder.position.distanceTo(from))
    }
    return furthest
  }

  /** Stand-ins for temporarily faded, normally opaque meshes. Share the
   * linked program and vertex layout without moving a model or its children. */
  prepareOpaque(draw: (parts: Group) => void): void {
    const parts = new Group()
    const faded = new Map<Material, boolean>()
    this.group.traverse(child => {
      if (!(child instanceof Mesh) || Object.getPrototypeOf(child) !== Mesh.prototype || child.morphTargetInfluences) return
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        const own = material.userData.bodyOpacity
        if (!material.transparent || own?.transparent !== false || faded.has(material)) continue
        faded.set(material, material.depthWrite)
        const proxy = new Mesh(child.geometry, material)
        proxy.frustumCulled = false
        proxy.receiveShadow = child.receiveShadow
        parts.add(proxy)
      }
    })
    if (!faded.size) return
    try {
      for (const material of faded.keys()) {
        material.transparent = false
        material.depthWrite = material.userData.bodyOpacity.depthWrite
        material.needsUpdate = true
      }
      draw(parts)
    } finally {
      for (const [material, depthWrite] of faded) {
        material.transparent = true
        material.depthWrite = depthWrite
        material.needsUpdate = true
      }
    }
  }

  /** Every body on show, for the reflections to photograph its surroundings from (see Reflections). */
  get reflectors(): Reflector[] {
    return [...this.built.entries()].filter(([, { holder }]) => holder.visible)
      .map(([id, { holder }]) => ({ id, holder, shiny: BodySystem.isShiny(holder) }))
  }

  /** Glass, or a surface smooth or metallic enough to mirror a shape rather than a blur — see
   * Reflector.shiny. */
  private static isShiny(holder: Object3D): boolean {
    let shiny = false
    holder.traverse(child => {
      const material = (child as { material?: unknown }).material
      for (const each of Array.isArray(material) ? material : [material]) {
        if (each instanceof GlassMaterial) shiny = true
        else if (each instanceof MeshStandardMaterial && (each.roughness < BodySystem.SHINY_ROUGHNESS || each.metalness > BodySystem.SHINY_METALNESS)) shiny = true
      }
    })
    return shiny
  }

  /** Below this roughness a mirrored lamp or cloud keeps a shape; above this metalness a surface is
   * mostly mirror whatever its roughness. */
  private static readonly SHINY_ROUGHNESS = 0.6
  private static readonly SHINY_METALNESS = 0.3

  /** Puts every part of a body on BODY_OVER_LAYER as well as the main one. */
  private static overlay(holder: Group): void {
    holder.traverse(object => object.layers.enable(BODY_OVER_LAYER))
  }

  /** Whether any body is on show. */
  get any(): boolean {
    return [...this.built.values()].some(({ holder }) => holder.visible)
  }

  clear(): void {
    this.token++
    for (const id of [...this.built.keys()]) this.remove(id)
    this.releaseUnusedModels()
    this.setSmoke([], 0)
    this.lastSet = undefined
    this.frame = undefined
    this.metered.clear()
    this.specksShown.clear()
    this.shapeShares.clear()
    this.pointLights.clear()
    this.disposePoints()
  }

  private disposePoints(): void {
    for (const points of this.points ?? []) {
      points.geometry.dispose()
      ;(points.material as PointsMaterial).dispose()
      points.removeFromParent()
    }
    this.points = undefined
  }

  private build(state: BodyState): { holder: Group, signature: string, modelKey?: string, material?: MeshStandardMaterial } {
    const holder = new Group()
    holder.name = `body:${state.id}`
    const signature = BodySystem.signatureOf(state)
    const primitive = BodySystem.primitiveOf(state.model)
    if (primitive === "figure") {
      // The decor's own figure, fitted into the unit cube like a model and painted in one colour:
      // what a observer saw at a distance is a silhouette in coveralls, not a face.
      const material = new MeshStandardMaterial({ roughness: 0.7, metalness: 0 })
      BodySystem.paint(material, state)
      const figure = DecorSystem.build({ id: state.id, kind: "entity", eastM: 0, northM: 0 } as DecorObject, false)
      figure.traverse(child => {
        if (!(child instanceof Mesh)) return
        child.material = material
        child.castShadow = true
        child.receiveShadow = true
      })
      holder.add(BodySystem.fit(figure, 0))
      BodySystem.overlay(holder)
      return { holder, signature, material }
    }
    if (primitive) {
      const material = new MeshStandardMaterial({ roughness: 0.45, metalness: 0 })
      BodySystem.paint(material, state)
      const mesh = new Mesh(BodySystem.unitGeometry(primitive), material)
      mesh.castShadow = true
      mesh.receiveShadow = true
      holder.add(mesh)
      BodySystem.overlay(holder)
      return { holder, signature, material }
    }
    // A model arrives later. Until then the body holds its bounding ellipsoid, which is what the confrontation measures it by and what
    // pointing at it finds, but does not show it: drawn, it passed for the body's shape, a saucer for a helicopter, and stayed one when
    // the model never came (see modelFailures).
    const material = new MeshStandardMaterial({ roughness: 0.45, metalness: 0 })
    BodySystem.paint(material, state)
    const placeholder = new Mesh(BodySystem.unitGeometry("ellipsoid"), material)
    placeholder.visible = false
    placeholder.userData[BodySystem.STAND_IN] = true
    placeholder.castShadow = state.shadow !== false
    placeholder.receiveShadow = true
    holder.add(placeholder)
    BodySystem.overlay(holder)
    const token = this.token
    const fail = (error: unknown) => {
      if (token !== this.token || this.built.get(state.id)?.holder !== holder) return
      const retryable = error instanceof BodyModelError ? error.retryable : error !== undefined
      if (error !== undefined && !(error instanceof BodyModelError)) console.warn(`No model for body "${state.id}":`, error)
      this.failed.set(state.id, { bodyId: state.id, modelId: state.model.id, retryable })
      this.onModelFailures(this.modelFailures)
    }
    const modelKey = JSON.stringify(state.model)
    void this.modelFor(state.model, modelKey).then(loaded => {
      if (!loaded) return fail(undefined)
      if (token !== this.token || this.built.get(state.id)?.holder !== holder) return
      holder.remove(placeholder)
      placeholder.geometry.dispose()
      material.dispose()
      DecorSystem.applyModelParameters(loaded.scene, state.modelParameters, loaded.bindings)
      LitFromWithin.apply(loaded.scene)
      if (state.lightFromBelow) LightFromBelow.apply(loaded.scene)
      BodySystem.glaze(loaded.scene)
      PosedPicking.follow(loaded.scene)
      FigureSkeleton.read(holder, loaded.scene, loaded.headingOffsetDeg ?? state.model.headingOffsetDeg ?? 0)
      holder.add(BodySystem.fit(loaded.scene, loaded.headingOffsetDeg ?? state.model.headingOffsetDeg ?? 0, state.shadow !== false))
      BodySystem.overlay(holder)
      this.credits.set(state.id, loaded.credit)
      const entry = this.built.get(state.id)
      if (entry) {
        entry.material = undefined
        entry.glowing = BodySystem.glowingOf(loaded.scene)
        entry.whole = loaded.scene.userData[BodySystem.GLOWS_WHOLE] === true
        entry.motions = BodySystem.motionsOf(loaded.scene)
        // Its parts are found again in the model that has just arrived.
        entry.parts = undefined
        entry.loaded = true
      }
      // The instant is set again on the model that has just arrived: its exhaust node turns the
      // flame astern and its lit parts glow, and until this the first frame kept the flame the
      // ellipsoid had thrown down its underside — Chiles's craft a "T" until playback moved on.
      if (this.lastSet) this.set(...this.lastSet)
      this.onModelArrived()
    }).catch(fail)
    return { holder, signature, modelKey, material }
  }

  /**
   * The model, turned so its nose faces -Z and fitted into a one-metre cube centred on the origin:
   * the holder's scale then stretches it to the size stated, axis by axis, like a primitive.
   */
  private static fit(scene: Object3D, headingOffsetDeg: number, castsShadow = true): Object3D {
    const turned = new Group()
    scene.rotation.y = -headingOffsetDeg * DEG_TO_RAD
    turned.add(scene)
    turned.updateMatrixWorld(true)
    const box = new Box3().setFromObject(turned)
    const size = box.getSize(new Vector3())
    const centre = box.getCenter(new Vector3())
    const fitted = new Group()
    turned.position.sub(centre)
    fitted.add(turned)
    fitted.scale.set(1 / Math.max(size.x, 1e-6), 1 / Math.max(size.y, 1e-6), 1 / Math.max(size.z, 1e-6))
    scene.traverse(child => {
      if (!(child instanceof Mesh)) return
      child.castShadow = castsShadow
      child.receiveShadow = true
    })
    return fitted
  }

  /**
   * Its colour as a hue and its albedo as how much light it sends back: the colour is scaled so
   * that its luminance IS the albedo. A white albedo 0.1 hull is a dark grey, and a red one is a
   * dark red, which is what a reflectance means.
   */
  private static paint(material: MeshStandardMaterial, state: BodyState, display?: LuminanceDisplay): void {
    const color = new Color(state.appearance.color)
    const luminance = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b
    if (luminance > 0) color.multiplyScalar(state.appearance.albedo / luminance)
    color.r = Math.min(1, color.r)
    color.g = Math.min(1, color.g)
    color.b = Math.min(1, color.b)
    if (!material.color.equals(color)) material.color.copy(color)
    // And what it gives out of itself, if it gives out anything: its own colour at the brightness
    // stated, read through the scene's photometry exactly as a flame's is.
    const hue = new Color(state.appearance.color)
    const brightest = Math.max(hue.r, hue.g, hue.b)
    BodySystem.glow(material, brightest > 0 ? [hue.r / brightest, hue.g / brightest, hue.b / brightest] : [1, 1, 1],
      state.appearance.luminanceCdM2, display)
  }

  /**
   * How much of what is behind a body shows through it, on every surface it is made of — a primitive's and
   * a model's alike. What a material was before (a model's own glass, its own opacity) is kept the first time
   * it is touched, so that a body made opaque again is what its file said and not a flat 1.
   *
   * Faded, it is drawn with what is transparent, which three sorts by render order before distance, and it no longer writes the depth: the
   * ground's patches, its water and its roads are transparent too (they cross-fade), at orders above 1, and were drawn after it and over
   * it, whatever stood in front. A reflection on a pane at 30 % went from a white disc to nothing at all (the Concorde's). So it is drawn
   * after them (see FADED_RENDER_ORDER), and back at its own order once opaque.
   */
  private static fade(holder: Object3D, transparency: number): void {
    const seen = 1 - Math.min(1, Math.max(0, transparency))
    holder.traverse(child => {
      if (!(child instanceof Mesh)) return
      const order = (child.userData.bodyRenderOrder ??= child.renderOrder) as number
      child.renderOrder = seen < 1 ? Math.max(order, BodySystem.FADED_RENDER_ORDER) : order
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        if (!(material instanceof Material)) continue
        const own = (material.userData.bodyOpacity ??= { transparent: material.transparent, opacity: material.opacity, depthWrite: material.depthWrite }) as
          { transparent: boolean, opacity: number, depthWrite: boolean }
        const wanted = own.opacity * seen
        const faded = seen < 1
        if (material.opacity === wanted && material.transparent === (own.transparent || faded)) continue
        material.transparent = own.transparent || faded
        material.opacity = wanted
        material.depthWrite = faded ? false : own.depthWrite
        material.needsUpdate = true
      }
    })
  }

  /** The brightness a body's stated luminance gives whatever its model already says glows. */
  private static light(glowing: Glow[], state: BodyState, display?: LuminanceDisplay): void {
    for (const { material, hue, share, name } of glowing) {
      BodySystem.glow(material, hue, state.lights?.[name] ?? state.appearance.luminanceCdM2 * share, display)
    }
  }

  /** Sets what a surface gives out: nothing at all below a candela, and otherwise its own colour at
   * the brightness the scene's photometry makes of that many candela per square metre. A part that
   * glows less than another is given less LUMINANCE, never a darker colour: the colour is the
   * account's. */
  private static glow(material: MeshStandardMaterial, hue: readonly [number, number, number], luminanceCdM2: number, display?: LuminanceDisplay): void {
    if (!(luminanceCdM2 > 0)) {
      if (material.emissive.r !== 0 || material.emissive.g !== 0 || material.emissive.b !== 0) material.emissive.setRGB(0, 0, 0)
      return
    }
    const rgb = BodySystem.shown(hue, luminanceCdM2, display)
    material.emissive.setRGB(rgb[0], rgb[1], rgb[2])
  }

  /**
   * The movements a model carries (its glTF animations), each ready to be put at any point along
   * itself: held there rather than played, since the recording's clock and not the renderer's says
   * where it is (see move).
   */
  private static motionsOf(scene: Object3D): Map<string, AnimationAction> | undefined {
    if (scene.animations.length === 0) return undefined
    const mixer = new AnimationMixer(scene)
    const actions = new Map<string, AnimationAction>()
    for (const clip of scene.animations) {
      const action = mixer.clipAction(clip)
      // Once and held at its end: set to the end of a clip that repeats, a movement would wrap
      // round to its start (see move, which does the repeating itself).
      action.setLoop(LoopOnce, 1)
      action.clampWhenFinished = true
      action.play()
      action.paused = true
      actions.set(clip.name, action)
    }
    return actions
  }

  /**
   * Puts each part the track turns (see BodyKeyframe.turns) back where its model has it, before its movements are set: a part a movement
   * also moves takes the movement's place, then the turn on top of it; one no movement moves would otherwise turn a little more each frame.
   * A part the model has not (or not yet: the ellipsoid that stands for it while it loads) is left out, and said once.
   */
  private static unturn(entry: { parts?: Map<string, { node: Object3D, rest: Quaternion } | undefined>, loaded?: boolean }, holder: Object3D, turns: Record<string, number>): void {
    entry.parts ??= new Map()
    for (const name of Object.keys(turns)) {
      if (!entry.parts.has(name)) {
        const node = holder.getObjectByName(name)
        if (node) entry.parts.set(name, { node, rest: node.quaternion.clone() })
        else if (entry.loaded) {
          entry.parts.set(name, undefined)
          console.warn(`Body model has no part "${name}" to turn`)
        }
      }
      const part = entry.parts.get(name)
      if (part) part.node.quaternion.copy(part.rest)
    }
  }

  /** Turns each part about its own upright axis (its Y) by what the track says, clockwise seen from its top. */
  private static turn(entry: { parts?: Map<string, { node: Object3D, rest: Quaternion } | undefined> }, turns: Record<string, number>): void {
    for (const [name, degrees] of Object.entries(turns)) {
      const part = entry.parts?.get(name)
      if (!part) continue
      part.node.quaternion.multiply(BodySystem.TURN.setFromAxisAngle(BodySystem.UP, -degrees * DEG_TO_RAD))
    }
  }

  private static readonly TURN = new Quaternion()
  private static readonly UP = new Vector3(0, 1, 0)

  /**
   * Puts each movement where the track says (see BodyKeyframe.motions): a progress of 0 to 1 along
   * it, and on past 1 for one that repeats — whose whole turns are its end, not its start again.
   */
  private static move(actions: Map<string, AnimationAction>, motions: Record<string, number>): void {
    let mixer: AnimationMixer | undefined
    for (const [name, action] of actions) {
      const progress = Math.max(0, motions[name] ?? 0)
      const along = progress - Math.floor(progress)
      const share = progress > 0 && along === 0 ? 1 : along
      action.time = share * action.getClip().duration
      mixer = action.getMixer()
    }
    mixer?.update(0)
  }

  /** See Photometry.shown — kept here under its old name for the callers of this class. */
  static shown(colour: readonly [number, number, number], luminanceCdM2: number, display?: LuminanceDisplay): [number, number, number] {
    return Photometry.shown(colour, luminanceCdM2, display)
  }

  /**
   * Every material of a loaded model that glows of itself, with the colour the model gave it,
   * scaled against the brightest of them.
   *
   * Each with its share of the brightest, because the photometry keeps a colour's HUE and decides
   * its brightness itself: handing it a darker blue would not make the hull glow less than the
   * windows, only make it bluer. What makes it glow less is being given less of the luminance.
   */
  private static glowingOf(scene: Object3D): Glow[] {
    const materials: MeshStandardMaterial[] = []
    const meshesOf = new Map<MeshStandardMaterial, Mesh[]>()
    scene.traverse(child => {
      if (!(child instanceof Mesh)) return
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        if (!(material instanceof MeshStandardMaterial)) continue
        const meshes = meshesOf.get(material)
        if (meshes) {
          meshes.push(child)
          continue
        }
        meshesOf.set(material, [child])
        if (Math.max(material.emissive.r, material.emissive.g, material.emissive.b) > 0) materials.push(material)
      }
    })
    const magnitude = (m: MeshStandardMaterial) => Math.max(m.emissive.r, m.emissive.g, m.emissive.b)
    const brightest = Math.max(...materials.map(magnitude), 0)
    if (brightest <= 0) return []
    return materials.map(material => ({
      material,
      hue: [material.emissive.r, material.emissive.g, material.emissive.b] as const,
      share: magnitude(material) / brightest,
      name: material.name,
      meshes: meshesOf.get(material) ?? []
    }))
  }

  private static primitiveOf(model: DecorModelRef): BodyPrimitive | undefined {
    return model.url === undefined && (BODY_PRIMITIVES as readonly string[]).includes(model.id ?? "")
      ? model.id as BodyPrimitive
      : undefined
  }

  /** What the body is built from: its model and the settings applied to it once, as it arrives. */
  private static signatureOf(state: BodyState): string {
    return `${state.model.id ?? ""}|${state.model.url ?? ""}|${state.modelParameters ? JSON.stringify(state.modelParameters) : ""}|${state.lightFromBelow ? "below" : ""}|${state.shadow === false ? "unshadowed" : ""}`
  }

  /** A primitive, one metre along each axis and centred on the origin. */
  static unitGeometry(primitive: BodyPrimitive): BufferGeometry {
    let geometry: BufferGeometry
    switch (primitive) {
      case "ellipsoid":
      case "sphere":
        geometry = new SphereGeometry(0.5, 48, 24)
        break
      case "disc": {
        // A lens: two shallow caps meeting at a sharp rim, the saucer of a thousand drawings.
        const profile: Vector2[] = []
        const steps = 24
        for (let i = 0; i <= steps; i++) {
          const r = 0.5 * Math.sin((i / steps) * Math.PI)
          const y = 0.5 * Math.cos((i / steps) * Math.PI)
          profile.push(new Vector2(r, Math.sign(y) * y * y * 2))
        }
        geometry = new LatheGeometry(profile.reverse(), 64)
        break
      }
      case "cylinder":
        geometry = new CylinderGeometry(0.5, 0.5, 1, 48)
        break
      case "cone":
        geometry = new ConeGeometry(0.5, 1, 48)
        break
      case "box":
        geometry = new BoxGeometry(1, 1, 1)
        break
      case "torus":
        geometry = new TorusGeometry(0.35, 0.15, 24, 64)
        geometry.rotateX(Math.PI / 2)
        break
      case "figure":
        // Built from the decor's own (see build); an ellipsoid wherever a bare geometry is asked for.
        geometry = new SphereGeometry(0.5, 24, 12)
        break
    }
    geometry.computeBoundingBox()
    const box = geometry.boundingBox!
    const size = box.getSize(new Vector3())
    const centre = box.getCenter(new Vector3())
    geometry.translate(-centre.x, -centre.y, -centre.z)
    geometry.scale(1 / size.x, 1 / size.y, 1 / size.z)
    geometry.computeVertexNormals()
    return geometry
  }

  private remove(id: string): void {
    const speck = this.specks.get(id)
    if (speck) {
      speck.removeFromParent()
      speck.material.dispose()
      this.specks.delete(id)
    }
    const entry = this.built.get(id)
    if (!entry) return
    if (entry.modelKey) this.removedModels.add(entry.modelKey)
    entry.holder.removeFromParent()
    entry.holder.traverse(child => {
      if (!(child instanceof Mesh)) return
      if (child instanceof SkinnedMesh) child.skeleton.dispose()
      // A model's shape is shared by every body drawn as it (see modelFor): it stays.
      if (!child.userData.sharedGeometry) child.geometry.dispose()
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      for (const material of materials) material.dispose()
    })
    this.built.delete(id)
    this.credits.delete(id)
    this.aloft.delete(id)
    if (this.failed.delete(id)) this.onModelFailures(this.modelFailures)
    this.dropFlame(id)
    this.dropGlare(id)
    const prefix = `${id}\u0000`
    for (const [key, veil] of [...this.lightVeils]) {
      if (!key.startsWith(prefix)) continue
      this.group.remove(veil.mesh)
      veil.dispose()
      this.lightVeils.delete(key)
    }
  }
}
