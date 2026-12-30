import { DirectionalLight, PointLight, SpotLight, type Object3D, Vector3 } from "three"
import type { BodyJson } from "../engine/interpretation/Interpretation.js"

/**
 * Something that gives out light near enough to light what is round it from where it is: a sky lantern, a craft's flame. What it is, where
 * it is and how much it gives, nothing about how it is drawn.
 */
export interface NearEmitter {
  /** Where its light comes from, in the scene. */
  readonly position: Vector3
  /** Its luminous intensity, candela: its luminance times the area it shows. */
  readonly candela: number
  /** The colour of its light, any scale (only the hue is kept). */
  readonly colour: readonly [number, number, number]
  /**
   * The way a luminous surface looks out (a lit window), a unit vector in the scene: it gives its `candela` straight out, that times cos θ at an
   * angle θ from it, and nothing behind it. Absent, it gives the same all round (a lantern, a flame).
   */
  readonly facing?: Vector3
  /**
   * How far its light goes, metres: a lamp shut in a room or a car's cabin lights its walls, and no further (see SceneRenderer.lightRoom). A
   * scene's light has no shadow, and without this one a radio's dial lit the trees thirty metres off through the dashboard and the bonnet.
   * Absent, it goes as far as it is seen.
   */
  readonly reachM?: number
}

/**
 * Something that gives out light from so far that only its direction and the light it gives the observer count: a bolide, a re-entry, a
 * hundred kilometres up. It lights the ground as the Moon does.
 */
export interface FarEmitter {
  /** Towards it, from the observer, a unit vector in the scene. */
  readonly direction: Vector3
  /** The illuminance it gives at the observer, lux, per channel, through the air already. */
  readonly lux: readonly [number, number, number]
  /** Where it is in the sky and its magnitude above the air: what the sky is lit with (see ScatteredSkyState.flare). */
  readonly sky: { readonly altitudeDeg: number; readonly azimuthDeg: number; readonly magnitude: number }
}

/** The box a far light's shadow is drawn in, as the Sun's is: half its side and half its depth, metres, the bias, and the map's side. */
export interface FarShadow {
  readonly halfExtentM: number
  readonly depthHalfRangeM: number
  readonly biasM: number
  readonly normalBiasM: number
  readonly mapSize: number
}

/**
 * Every light in the scene that is not the sky's, the Sun's or the Moon's: what gives out light lights what is round it, whatever it is,
 * without anybody having to say so.
 *
 * A renderer such as three.js draws a luminous surface luminous but lights nothing with it: only its lights light. So every system that
 * draws something luminous used to need a light of its own, wired by hand, and one that was not wired lit nothing: a lantern let go from a
 * terrace drew orange and left the terrace dark. Here each such system states what it gives out (see set), and all of it is lit by one
 * pool of lights: point lights for what is near, given to the ones that light the observer most, and directional ones for what is far.
 * EmitterLights.SYSTEMS says, for every system that draws, how its light reaches the scene, and a test holds every system to saying it.
 * What states its light here is kept out of the photograph the eye's probe takes of the surroundings (see SceneRenderer.refreshReflections):
 * photographed as well, it would light the scene a second time, spread round the observer.
 *
 * The pools are a fixed number of lights, built once, the first time anything glows, and never taken out of the scene again but put out:
 * three.js compiles every material for the number of lights, and a light that came and went would recompile the scene each time.
 *
 * The brightest far emitter also lights the sky (see brightestInSky and ScatteredSky): the air scatters its light as it does the Sun's.
 *
 * The brightest far emitter casts a shadow, as the Sun does: a far light is a directional one, so its shadow is the scene drawn once more,
 * not six times as a point light's is — and a bolide brighter than the Sun swings every shadow round as it crosses the sky (Chelyabinsk). Its
 * shadow is always there, for the same reason as the lights (turning one on recompiles the scene), but drawn only while something far is
 * alight.
 *
 * The near one that lights the observer most casts one too: a craft's light goes out on the road and on a car's bonnet as the pines come before it.
 * All round it would be a cube of six more drawings: its shadow is one, of what stands between it and the observer's surroundings
 * (NEAR_SHADOW_REACH_M), and past them it lights without a shadow. The other near ones cast none.
 */
export class EmitterLights {
  /** How many near emitters light the scene at once: the ones that light the observer most. Past them, a further one lights it a hundredth as much. */
  static readonly NEAR = 4
  /**
   * How many near surfaces that look one way (lit windows) light the scene at once: the ones nearest the observer for what they give, which light
   * the street they look at. Spot lights opened to a half-space with a full penumbra, which falls off as 3cos²θ - 2cos³θ: within a tenth of a
   * lit surface's cos θ but at grazing angles.
   */
  static readonly FACING = 4
  /** How many far ones: a bolide and a re-entry at the same instant is already rare. */
  static readonly FAR = 2
  /** How far off a far emitter's light is put, in the direction it comes from: past anything it lights. */
  private static readonly FAR_DISTANCE = 1000

  /**
   * How every system that draws reaches the scene with its light, by its file name: "emitters" when it states its emitters here, otherwise
   * why not. A system that draws and is not here fails the test that holds this list (EmitterLights.test).
   */
  static readonly SYSTEMS: Readonly<Record<string, string>> = {
    BodySystem: "emitters: the bodies that glow whole, the named lights of a model (a craft's lights), and their flames",
    MeteorSystem: "emitters: the heads of meteors, far, from their magnitude",
    ReentrySystem: "emitters: the heads of re-entries, far, from their magnitude",
    PhenomenonSystem: "none yet: a phenomenon states no luminance, only a colour as seen and a 0..1 dazzle, which say nothing of the light it gives",
    BeamSystem: "none: a laser beam is a thread of scattered light, too faint to light the ground; where it ends lit is in the sky",
    SearchlightSystem: "none of the scene's lights: its beams light the clouds' base themselves, in the decks' shader (see SkyEventFrame.lightClouds); NOT YET the ground round the lamp",
    PlumeSystem: "none: a launch plume is lit by the Sun, it gives out no light of its own",
    AuroraSystem: "emitters: an aurora, far, as one source where it is brightest, of the magnitude its whole sky gives (see AuroraSimulation.lightGround)",
    CloudSystem: "none: clouds are lit, they do not give out light",
    SolarField: "none: this is the transmission of existing sunlight through the cloud layers",
    LayeredCloudSystem: "none: clouds are lit, they do not give out light",
    DecorSystem: "own lights: the streetlamps, with shadows for the nearest (SceneRenderer.addStreetlightLight); emitters: the lit windows of facades, facing out (see SceneRenderer.castWindowLight), and the room of the witness's window lit by its lamp (DecorSystem.setRoomLight); NOT YET its lesser lamps (traffic lights, a car's rear lights), drawn lit but lighting nothing",
    RoadSystem: "own lights: the lamps it places along a street are the decor's streetlamps (see DecorSystem)",
    RailwaySystem: "none: rails mirror the lamps, they give out no light",
    ContrailSystem: "none: a contrail is lit by the Sun, it gives out no light",
    WaterSystem: "none: water mirrors, it gives out no light",
    CropSystem: "none: a field is lit, it gives out no light",
    TraceSystem: "none: a trace on the ground is lit, it gives out no light",
    ReferenceSystem: "none: a photograph laid over the scene, not in it",
    MirrorSystem: "none: a mirror shows the scene's light, it gives out none",
    HeadlightSystem: "own lights: a vehicle's headlamps are spot lights, aimed",
    FlameEffect: "emitters: through BodySystem, which states each flame",
    LensFlareEffect: "none: a dazzle in the eye, nothing in the world",
    IceHaloEffect: "none: sunlight bent by ice, seen, not cast on the ground",
    RainbowEffect: "none: sunlight bent by drops, seen, not cast on the ground",
    SkyGlowEffect: "none: the Milky Way and the zodiacal light are in the sky's own light (ScatteredSky)",
    PrecipitationSystem: "none: precipitation reflects the sky",
    SatelliteField: "none: a satellite is a speck of reflected sunlight, far too faint to light anything"
  }

  /** How far round the observer the shadow of the near emitter that lights them most is drawn, metres. */
  private static readonly NEAR_SHADOW_REACH_M = 120
  /** The widest its map looks, half the angle, radians: past it, a texel would be too coarse. */
  private static readonly NEAR_SHADOW_MAX_HALF_ANGLE = Math.PI / 3
  /** Nothing nearer to an emitter than this share of its distance to the observer shades them: what it is on, or in, is there. */
  private static readonly NEAR_SHADOW_CLEAR_SHARE = 0.15
  /** Near emitters no farther apart than this share of their distance light the observer as one: a craft and the flame under it. */
  private static readonly NEAR_TOGETHER_SHARE = 0.2

  /** The near light that casts a shadow, when the scene has a box for one: a spot light opened all round, whose shadow alone is a cone. */
  private shadowed?: SpotLight
  private near?: PointLight[]
  private facing?: SpotLight[]
  private far?: DirectionalLight[]
  private readonly nearBy = new Map<string, readonly NearEmitter[]>()
  private readonly farBy = new Map<string, readonly FarEmitter[]>()

  /**
   * @param parent Where the lights are put: the scene.
   * @param sceneUnitsPerLux What a lux of illuminance is in this scene's own light units (see SceneRenderer.relativeScale): a candela at a metre.
   * @param shadow The box the brightest far light's shadow is drawn in, round the observer, as the Sun's (see SceneRenderer).
   */
  constructor(private readonly parent: Object3D, private readonly sceneUnitsPerLux: () => number, private readonly shadow: FarShadow = EmitterLights.NO_SHADOW) {}

  /** No shadow box: what a scene with nothing to cast or receive one passes (and a test). */
  static readonly NO_SHADOW: FarShadow = { halfExtentM: 0, depthHalfRangeM: 0, biasM: 0, normalBiasM: 0, mapSize: 0 }

  /** What `source` gives out now, replacing what it gave before: kept until it says otherwise, whatever the frames drawn meanwhile. */
  set(source: string, near: readonly NearEmitter[], far: readonly FarEmitter[] = []): void {
    this.nearBy.set(source, near.filter(emitter => emitter.candela > 0))
    this.farBy.set(source, far.filter(emitter => Math.max(...emitter.lux) > 0))
  }

  /** Three specializes all lit materials for the light counts. Reserve
   * the slots before compilation, without lighting the first eye probe. */
  prepareNear(litWindows: boolean, bodies?: readonly Pick<BodyJson, "track">[]): void {
    if (litWindows) this.reserveFacing()
    // A light may switch on only after the first frame. Changing the number of
    // point lights then would recompile every lit material during playback.
    if (!this.near && bodies?.some(body => body.track.some(frame =>
      (frame.appearance?.luminanceCdM2 ?? 0) > 0 || (frame.flame?.luminanceCdM2 ?? 0) > 0 ||
      (frame.lights && Object.values(frame.lights).some(value => value > 0))
    ))) this.reserveNear()
    for (const emitters of this.nearBy.values()) {
      if (!this.near && emitters.some(e => !e.facing)) this.reserveNear()
      if (!this.facing && emitters.some(e => e.facing)) this.reserveFacing()
    }
  }

  private reserveFacing(): SpotLight[] {
    return this.facing ??= this.build(EmitterLights.FACING, () => new SpotLight(0xffffff, 0, 0, Math.PI / 2, 1, 2))
  }

  private reserveNear(): PointLight[] {
    if (!this.near && this.shadow.mapSize > 0) {
      // Open to the whole sphere (its cone's cosine is -1), so that what is outside its shadow's map is lit as by a point light.
      const light = this.shadowed = this.build(1, () => new SpotLight(0xffffff, 0, 0, Math.PI, 0.01, 2))[0]
      light.castShadow = true
      light.shadow.mapSize.set(this.shadow.mapSize, this.shadow.mapSize)
      light.shadow.normalBias = this.shadow.normalBiasM
      light.shadow.bias = -0.0005
      light.shadow.autoUpdate = false
      // Even at zero intensity the shadow sampler needs a valid depth texture.
      light.shadow.needsUpdate = true
    }
    return this.near ??= this.build(EmitterLights.NEAR, () => new PointLight(0xffffff, 0, 0, 2))
  }

  /** Lights the scene, shadows included, with the emitters that light `eye` most, gathered as one, and returns the others. */
  private castShadowed(ranked: readonly NearEmitter[], eye: Vector3 | undefined, perLux: number): readonly NearEmitter[] {
    const light = this.shadowed
    if (!light) return ranked
    const lead = ranked[0]
    // A lamp shut in a cabin lights its walls, and needs no shadow to stay there.
    const alight = !!eye && !!lead && lead.reachM === undefined
    light.shadow.autoUpdate = alight
    if (!alight) {
      light.intensity = 0
      return ranked
    }
    const distance = lead.position.distanceTo(eye)
    const together = ranked.filter(({ position, reachM }) => reachM === undefined && position.distanceTo(lead.position) <= distance * EmitterLights.NEAR_TOGETHER_SHARE)
    const colour = [0, 0, 0]
    let candela = 0
    light.position.set(0, 0, 0)
    for (const emitter of together) {
      candela += emitter.candela
      light.position.addScaledVector(emitter.position, emitter.candela)
      const luminance = EmitterLights.luminanceOf(emitter.colour)
      emitter.colour.forEach((value, channel) => colour[channel] += value / luminance * emitter.candela)
    }
    light.position.divideScalar(candela)
    light.color.setRGB(colour[0] / candela, colour[1] / candela, colour[2] / candela)
    light.intensity = candela * perLux
    light.target.position.copy(eye)
    light.target.updateMatrixWorld()
    const away = Math.max(light.position.distanceTo(eye), 0.1)
    const halfAngle = Math.min(EmitterLights.NEAR_SHADOW_MAX_HALF_ANGLE, Math.atan(EmitterLights.NEAR_SHADOW_REACH_M / away))
    // three takes the map's angle as a share of the light's own, which is all round.
    light.shadow.focus = halfAngle / light.angle
    const { camera } = light.shadow
    const [nearM, farM] = [Math.max(0.2, away * EmitterLights.NEAR_SHADOW_CLEAR_SHARE), away + 2 * EmitterLights.NEAR_SHADOW_REACH_M]
    if (camera.near !== nearM || camera.far !== farM) {
      camera.near = nearM
      camera.far = farM
      camera.updateProjectionMatrix()
    }
    return ranked.filter(emitter => !together.includes(emitter))
  }

  /** Lights the scene with what every source gives out, the near ones that light `eye` most first. */
  cast(eye: Vector3 | undefined): void {
    const near = [...this.nearBy.values()].flat()
    const far = [...this.farBy.values()].flat()
    const perLux = this.sceneUnitsPerLux()
    const atEye = (emitter: NearEmitter) => eye ? emitter.candela / Math.max(emitter.position.distanceToSquared(eye), 1e-6) : emitter.candela
    const facing = near.filter(emitter => emitter.facing)
    if (facing.length > 0 || this.facing) {
      const ranked = facing.sort((a, b) => atEye(b) - atEye(a))
      this.reserveFacing().forEach((light, index) => {
        const emitter = ranked[index]
        if (!emitter) {
          light.intensity = 0
          return
        }
        light.position.copy(emitter.position)
        light.target.position.copy(emitter.position).add(emitter.facing!)
        light.target.updateMatrixWorld()
        const luminance = EmitterLights.luminanceOf(emitter.colour)
        light.color.setRGB(emitter.colour[0] / luminance, emitter.colour[1] / luminance, emitter.colour[2] / luminance)
        light.intensity = emitter.candela * perLux
      })
    }
    const all = near.filter(emitter => !emitter.facing)
    if (all.length > 0 || this.near) {
      const lights = this.reserveNear()
      const ranked = this.castShadowed(all.sort((a, b) => atEye(b) - atEye(a)), eye, perLux)
      lights.forEach((light, index) => {
        const emitter = ranked[index]
        if (!emitter) {
          light.intensity = 0
          return
        }
        light.position.copy(emitter.position)
        // three's own cut-off: the inverse square, faded to nothing at that distance.
        light.distance = emitter.reachM ?? 0
        const luminance = EmitterLights.luminanceOf(emitter.colour)
        light.color.setRGB(emitter.colour[0] / luminance, emitter.colour[1] / luminance, emitter.colour[2] / luminance)
        light.intensity = emitter.candela * perLux
      })
    }
    if (far.length > 0 || this.far) {
      this.far ??= this.buildFar()
      const ranked = EmitterLights.gathered(far)
      this.far.forEach((light, index) => {
        const emitter = ranked[index]
        // Its shadow drawn only while it lights anything.
        if (light.castShadow) light.shadow.autoUpdate = emitter !== undefined
        if (!emitter) {
          light.intensity = 0
          return
        }
        light.position.copy(emitter.direction).multiplyScalar(EmitterLights.FAR_DISTANCE).add(eye ?? EmitterLights.ORIGIN)
        light.target.position.copy(eye ?? EmitterLights.ORIGIN)
        light.target.updateMatrixWorld()
        const luminance = EmitterLights.luminanceOf(emitter.lux)
        light.color.setRGB(emitter.lux[0] / luminance, emitter.lux[1] / luminance, emitter.lux[2] / luminance)
        light.intensity = luminance * perLux
      })
    }
  }

  /** The cosine of the angle (25 degrees) within which far emitters light the ground as one: a bolide's pieces strung along its path. */
  private static readonly TOGETHER = Math.cos(25 * Math.PI / 180)

  /**
   * The far emitters as the ground is lit by them, the brightest first: those that stand close together in the sky (the pieces of a bolide
   * that breaks up) as one, of all their light, from between them. Only the first casts a shadow (see buildFar), and the light of a second
   * piece beside it went through the bodies: it lit the ground under a car.
   */
  private static gathered(emitters: readonly FarEmitter[]): Pick<FarEmitter, "direction" | "lux">[] {
    const groups: { lead: Vector3, direction: Vector3, lux: [number, number, number] }[] = []
    for (const { direction, lux } of [...emitters].sort((a, b) => EmitterLights.luminanceOf(b.lux) - EmitterLights.luminanceOf(a.lux))) {
      const weight = EmitterLights.luminanceOf(lux)
      const group = groups.find(({ lead }) => lead.dot(direction) > EmitterLights.TOGETHER)
      if (group) {
        group.direction.addScaledVector(direction, weight)
        lux.forEach((value, channel) => group.lux[channel] += value)
      } else groups.push({ lead: direction, direction: direction.clone().multiplyScalar(weight), lux: [...lux] })
    }
    for (const { direction } of groups) direction.normalize()
    return groups.sort((a, b) => EmitterLights.luminanceOf(b.lux) - EmitterLights.luminanceOf(a.lux))
  }

  /**
   * How bright, magnitude above the air, a far emitter has to be to light the sky: past it, its sky is fainter than a moonless night's
   * own glow, and drawing it again as it moves would cost a frame something for nothing to see.
   */
  static readonly SKY_LIGHTING_MAGNITUDE = -8

  /** Every far emitter now stated, whatever its source. */
  get farEmitters(): readonly FarEmitter[] {
    return [...this.farBy.values()].flat()
  }

  /** The brightest far emitter, as the sky sees it, if it is bright enough to light it (see SKY_LIGHTING_MAGNITUDE). */
  get brightestInSky(): FarEmitter["sky"] | undefined {
    let brightest: FarEmitter["sky"] | undefined
    for (const emitter of [...this.farBy.values()].flat()) {
      if (emitter.sky.magnitude < (brightest?.magnitude ?? EmitterLights.SKY_LIGHTING_MAGNITUDE)) brightest = emitter.sky
    }
    return brightest
  }

  /** The lights, for what has to leave them out (none until something glowed). */
  get all(): readonly (PointLight | SpotLight | DirectionalLight)[] {
    return [...(this.shadowed ? [this.shadowed] : []), ...(this.near ?? []), ...(this.facing ?? []), ...(this.far ?? [])]
  }

  /** Reserve the lights before the first frame when a scheduled meteor will need them.
   * Keep their intensity at zero until cast() has a source for them. */
  prepareFar(): void {
    this.far ??= this.buildFar()
  }

  /** The far lights, the first of which (the brightest, once ranked) casts the shadow. */
  private buildFar(): DirectionalLight[] {
    const lights = this.build(EmitterLights.FAR, () => new DirectionalLight(0xffffff, 0))
    const box = this.shadow
    if (box.mapSize > 0) {
      const shadow = lights[0].shadow
      lights[0].castShadow = true
      shadow.mapSize.set(box.mapSize, box.mapSize)
      const camera = shadow.camera
      camera.left = -box.halfExtentM
      camera.right = box.halfExtentM
      camera.top = box.halfExtentM
      camera.bottom = -box.halfExtentM
      camera.near = EmitterLights.FAR_DISTANCE - box.depthHalfRangeM
      camera.far = EmitterLights.FAR_DISTANCE + box.depthHalfRangeM
      camera.updateProjectionMatrix()
      shadow.bias = -box.biasM / (2 * box.depthHalfRangeM)
      shadow.normalBias = box.normalBiasM
      shadow.autoUpdate = false
      // Even at zero intensity the shadow sampler needs a valid depth texture.
      shadow.needsUpdate = true
    }
    return lights
  }

  private build<T extends PointLight | SpotLight | DirectionalLight>(count: number, make: () => T): T[] {
    return Array.from({ length: count }, () => {
      const light = make()
      light.name = "emitter-light"
      this.parent.add(light)
      if (light instanceof DirectionalLight || light instanceof SpotLight) this.parent.add(light.target)
      return light
    })
  }

  private static luminanceOf(rgb: readonly [number, number, number]): number {
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] || 1
  }

  private static readonly ORIGIN = new Vector3()
}
