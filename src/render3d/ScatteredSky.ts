import { BackSide, GLSL3, ShaderMaterial, Vector2, Vector3, Vector4, type WebGLRenderer } from "three"
import { AtmosphereProfile, type AtmosphereConditions } from "../engine/atmosphere/AtmosphereProfile.js"
import { EyeAdaptation, type DisplayRgb } from "../engine/atmosphere/EyeAdaptation.js"
import { NightSkyBrightness } from "../engine/atmosphere/NightSkyBrightness.js"
import { LightPollutionAround } from "../engine/atmosphere/LightPollutionAround.js"
import { AerialPerspective } from "../engine/atmosphere/AerialPerspective.js"
import type { AerialVolume } from "./AerialVolume.js"
import { AtmosphereTables, type SkyViewComponents } from "./AtmosphereTables.js"

export interface ScatteredSkyState {
  /** The observer's eye above sea level. */
  readonly altitudeM: number
  /** The zenith of a moonless night at this place, mag/arcsec², when the recording states one (see
   * Sighting.lightPollution); undefined for a natural sky. */
  readonly lightPollution?: number
  /** Which way the towns lie round the place (see Sighting.lightPollutionAround): their glow brighter low towards them. Undefined: the same
   * all round. */
  readonly townsAround?: LightPollutionAround
  readonly sun: { readonly altitudeDeg: number; readonly azimuthDeg: number; readonly magnitude: number }
  /** The share of the Sun's light the sky is lit with by the beam itself, 1 when nothing is in front of it: an eclipse's (see SolarEclipse.beamFraction). */
  readonly sunLight?: number
  /**
   * What the zenith keeps at totality whatever the beam says, cd/m²: the light of the air beyond the Moon's shadow (see
   * SolarEclipse.UMBRA_ZENITH_CD_M2). In absolute terms because it is a measurement; the share of this sky's own day
   * zenith that comes to is worked out from its tables.
   */
  readonly zenithFloorCdM2?: number
  /**
   * The light the horizon keeps at each of SolarEclipse.HORIZON_AZIMUTHS azimuths evenly round from north (see
   * SolarEclipse.horizonShare), as a share of the day sky's horizon: what the sky keeps all over already (see
   * zenithFloorCdM2) is taken off it, and what is left is added as a glow of its own, of the colour `tint` — light
   * that has crossed tens of kilometres of air, as XYZ with a luminance of one.
   */
  readonly umbra?: { readonly share: readonly number[]; readonly tint: readonly [number, number, number] }
  readonly moon: { readonly altitudeDeg: number; readonly azimuthDeg: number; readonly magnitude: number; readonly phaseAngleDeg: number }
  /**
   * The brightest source in the sky that is neither the Sun nor the Moon, when there is one bright enough to light the air: a bolide, a
   * re-entry. Its magnitude is above the air, as theirs are.
   */
  readonly flare?: { readonly altitudeDeg: number; readonly azimuthDeg: number; readonly magnitude: number }
}

/** Linear, unexposed XYZ + scotopic radiance; adapted RGB terms must never be added here. */
export interface SkyRadianceSource {
  readonly view: SkyViewComponents
  readonly azimuth: Vector2
  /** Native source factor (including the Sun sky floor), NOT local cloud transmission. */
  readonly scale: number
}

export interface SkyRadianceComponents {
  readonly sun: SkyRadianceSource
  readonly moon: SkyRadianceSource
  readonly flare?: SkyRadianceSource
  /** Independent native terms. Their directional functions remain in the native sky shader. */
  readonly other: {
    readonly airglow: Vector4
    readonly artificial: Vector4
    readonly townsGlow: readonly number[]
    readonly umbraGlow: number
    readonly umbraExcess: readonly number[]
    readonly umbraTint: Vector3
    readonly umbraReferenceUv: Vector2
  }
  readonly horizonDip: number
  readonly adaptation: { readonly rodShare: number, readonly inverseSemiSaturation: number, readonly exposureScale: number }
}

/** The colours the rest of the scene takes from the sky: its ambient light, and the air's — all of it
 * as light relative to the eye's semi-saturation (see EyeAdaptation.relativeOf), which is how
 * everything is drawn before the frame is finished. */
export interface SkyAmbient {
  readonly zenith: DisplayRgb
  readonly horizon: DisplayRgb
  /**
   * The horizon as the low air makes it: the Sun's and the Moon's light scattered into the line of
   * sight, without the upper atmosphere's own glow. What the air between an eye and a distant thing
   * lays over it (see AerialFog) — the same as the horizon by day, when scattering is all there is,
   * and far darker on a moonless night, when the horizon's glow is emitted ninety kilometres up and
   * the air a few kilometres off has nothing to send back.
   */
  readonly airlight: DisplayRgb
  /** Departures from the mean low-air radiance, in linear RGB clockwise from north. */
  readonly airlightOffsets?: Float32Array
  readonly volume?: AerialVolume
  /**
   * The sky's light falling on a level surface, ∫ L cos θ dω over the upper hemisphere, relative
   * like the rest: what a HemisphereLight's sky colour is, three.js dividing it by π on a white
   * Lambertian surface as the physics does.
   */
  readonly skyIrradiance: DisplayRgb
  /** What the eye's relative units are, in candela per square metre: σ over the exposure. */
  readonly scale: number
}

/**
 * The sky dome drawn from scattered light rather than from a table of colours.
 *
 * Three sources of light, added as light: the Sun's sky and the Moon's sky out of AtmosphereTables
 * (the same scattering, each laid out round its own source), and the airglow — the upper atmosphere
 * glowing on its own, the floor of every moonless night (NightSkyBrightness.AIRGLOW_MAG_PER_ARCSEC2),
 * brighter toward the horizon because a low line of sight crosses more of the glowing layer (van
 * Rhijn's factor for a layer ninety kilometres up) and dimmed by the air in front of it. And a fourth
 * when the recording states one: the towns' lamps scattered back by the low air (see
 * NightSkyBrightness.artificialNanolamberts), which unlike the airglow is also the AIR's light, and so
 * part of the airlight laid over the distance. And a fifth when something far and bright is in the sky
 * (ScatteredSkyState.flare): its own sky, the same scattering again laid out round it. The Chelyabinsk
 * superbolide, brighter than the Sun at 30 km up, turned a sunrise sky to day for the seconds it burned,
 * and every dashcam filmed the sky lighting up, not only the ground. Tens of kilometres up, it is above
 * almost all the air that scatters its light, so it lights that air as a source at infinity does; that
 * its light is a meteor's and not the Sun's spectrum is not modelled (the tables fold in the Sun's).
 * What an eye
 * adapted to that sky makes of the sum is EyeAdaptation's business, done here per pixel.
 *
 * The eye's adaptation is set by the sky itself: the log-average luminance of the upper hemisphere,
 * read back from the sky views after each redraw (asynchronously — a frame late costs nothing a
 * observer could see) and, until the first read-back, the zenith that NightSkyBrightness predicts.
 * The same read-back gives the scene its ambient colours, so fog, skylight and cloud shading take
 * their colour from the sky actually drawn.
 */
export class ScatteredSky {
  static readonly AIRGLOW_LAYER_ALTITUDE_M = 90e3
  /** Magnitude of the Sun, for scaling the Moon's sky against it. */
  static readonly SUN_MAGNITUDE = -26.74

  readonly tables: AtmosphereTables
  readonly material: ShaderMaterial
  private readonly onChange: () => void
  private state?: ScatteredSkyState
  private drawnKey = ""
  private componentsRequested = false
  private hasViews = false
  private adaptingLuminance = 1

  /** The luminance the eye is adapted to, cd/m² — what decides how bright anything that glows
   * comes out, and so what a glow worked out ahead of time has to be worked out again for. */
  get adaptation(): number {
    return this.adaptingLuminance * this.exposureScale
  }

  /** The scene's own adapting luminance, cd/m², before any instrument's gain: what a device that
   * sets its own exposure meters (see RecordingMedium.autoExposure). */
  get sceneAdaptation(): number {
    return this.adaptingLuminance
  }
  /** Only the scene owner can establish that every fog consumer has zero
   * transmitted weight. Re-enable before handing a nonzero weight to materials. */
  setAerialNeeded(needed: boolean): void {
    this.deferAerial = !needed
    if (needed) this.tables.prepareAerial()
  }
  private deferAerial = false
  private ambientColours?: SkyAmbient
  private reading = false
  /** How much more light the instrument gathers than an eye, as a factor (see setInstrument). */
  private exposureScale = 1
  /** The share of the light a filter in front of the instrument lets through (see setInstrument): 1 for none. */
  private filterScale = 1
  /** Whether what is shown was seen by an eye — rods, Purkinje — or recorded by a camera. */
  private seenByEye = true
  private readAgain = false

  constructor(renderer: WebGLRenderer, onChange: () => void, private readonly behindLoader = () => false) {
    this.onChange = onChange
    this.tables = new AtmosphereTables(renderer)
    this.tables.setMedium(new AtmosphereProfile())
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      side: BackSide,
      depthWrite: false,
      uniforms: {
        uSunView: { value: this.tables.sunViewTexture },
        uMoonView: { value: this.tables.moonViewTexture },
        uSunAzimuth: { value: new Vector2(0, -1) },
        uMoonAzimuth: { value: new Vector2(0, -1) },
        uMoonScale: { value: 0 },
        uSunScale: { value: 1 },
        uFlareView: { value: this.tables.flareViewTexture },
        uFlareAzimuth: { value: new Vector2(0, -1) },
        uFlareScale: { value: 0 },
        uUmbraGlow: { value: 0 },
        uUmbraExcess: { value: new Array<number>(ScatteredSky.UMBRA_AZIMUTHS).fill(0) },
        uUmbraTint: { value: new Vector3(0, 1, 0) },
        uUmbraRefUv: { value: new Vector2(0.5, 0.5) },
        uHorizonDip: { value: 0 },
        uAirglow: { value: new Vector4(...ScatteredSky.airglowXyzs()) },
        uArtificial: { value: new Vector4(0, 0, 0, 0) },
        uTownsGlow: { value: new Float32Array(ScatteredSky.TOWNS_GLOW_SIZE).fill(1) },
        uRodShare: { value: 0 },
        uInverseSemiSaturation: { value: 1 },
        uExposureScale: { value: 1 }
      },
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: ScatteredSky.fragment()
    })
  }

  /** Shared with a thin cloud when its foreground must be composed before eye adaptation. */
  static radianceShader(): string {
    return `
        uniform sampler2D uSunView;
        uniform sampler2D uMoonView;
        uniform vec2 uSunAzimuth;
        uniform vec2 uMoonAzimuth;
        uniform float uMoonScale;
        uniform float uSunScale;
        uniform sampler2D uFlareView;
        uniform vec2 uFlareAzimuth;
        uniform float uFlareScale;
        uniform float uUmbraGlow;
        uniform float uUmbraExcess[${ScatteredSky.UMBRA_AZIMUTHS}];
        uniform vec3 uUmbraTint;
        uniform vec2 uUmbraRefUv;
        uniform float uHorizonDip;
        uniform vec4 uAirglow;
        uniform vec4 uArtificial;
        // LightPollutionAround.glowTable: [azimuth][altitude], the towns' glow that way against the same all round.
        uniform float uTownsGlow[${ScatteredSky.TOWNS_GLOW_SIZE}];
        const float TOWNS_ALTITUDES[${LightPollutionAround.ALTITUDES_DEG.length}] = float[](${LightPollutionAround.ALTITUDES_DEG.map(a => a.toFixed(1)).join(", ")});

        /** LightPollutionAround.shownGlowFactor: between the azimuths and altitudes of the table, linearly, 1 at the zenith. */
        float townsColumn(int k, float altitude) {
          const int ROWS = ${LightPollutionAround.ALTITUDES_DEG.length};
          for (int j = 1; j < ROWS; j++) {
            if (altitude <= TOWNS_ALTITUDES[j]) {
              float u = (altitude - TOWNS_ALTITUDES[j - 1]) / (TOWNS_ALTITUDES[j] - TOWNS_ALTITUDES[j - 1]);
              return mix(uTownsGlow[k * ROWS + j - 1], uTownsGlow[k * ROWS + j], u);
            }
          }
          return mix(uTownsGlow[k * ROWS + ROWS - 1], 1.0, (altitude - TOWNS_ALTITUDES[ROWS - 1]) / (90.0 - TOWNS_ALTITUDES[ROWS - 1]));
        }
        float townsFactor(vec3 dir) {
          // Every azimuth column has the same analytic zenith limit; atan(0, 0) is undefined.
          if (dir.y >= 1.0) return 1.0;
          float altitude = degrees(asin(clamp(dir.y, 0.0, 1.0)));
          // Round the horizon by azimuth: north is -z and east +x (see azimuthVector).
          float at = fract(atan(dir.x, -dir.z) / 6.283185307179586) * ${LightPollutionAround.AZIMUTHS}.0;
          int below = int(floor(at)) % ${LightPollutionAround.AZIMUTHS};
          int above = (below + 1) % ${LightPollutionAround.AZIMUTHS};
          return mix(townsColumn(below, altitude), townsColumn(above, altitude), fract(at));
        }
        uniform float uRodShare;
        uniform float uInverseSemiSaturation;
        uniform float uExposureScale;
        const float PI = 3.141592653589793;
        const float UMBRA_GLOW_SCALE_DEG = ${ScatteredSky.UMBRA_GLOW_SCALE_DEG.toFixed(2)};
        const float AIRGLOW_RATIO = ${(AtmosphereProfile.GROUND_RADIUS_M / (AtmosphereProfile.GROUND_RADIUS_M + ScatteredSky.AIRGLOW_LAYER_ALTITUDE_M)).toFixed(6)};
        const float EXTINCTION = ${NightSkyBrightness.EXTINCTION_PER_AIR_MASS.toFixed(4)};
        const float ARTIFICIAL_ZENITH_FRACTION = ${NightSkyBrightness.scatteredFraction(90).toFixed(6)};
        const vec2 VIEW_SIZE = vec2(${AtmosphereTables.SKY_VIEW_WIDTH}.0, ${AtmosphereTables.SKY_VIEW_HEIGHT}.0);
        const vec3 SCOTOPIC_TINT = vec3(${EyeAdaptation.SCOTOPIC_TINT.map(value => value.toFixed(4)).join(", ")});

        /** AtmosphereTables.skyViewUv, for a source standing at \`sourceAzimuth\` (a unit vector in x, z). */
        vec2 viewUv(vec3 dir, vec2 sourceAzimuth) {
          float beta = 0.5 * PI - uHorizonDip;
          float zenithHorizon = 0.5 * PI + uHorizonDip;
          float zenithAngle = acos(clamp(dir.y, -1.0, 1.0));
          float v = zenithAngle < zenithHorizon
            ? 0.5 * (1.0 - sqrt(max(1.0 - zenithAngle / zenithHorizon, 0.0)))
            : 0.5 + 0.5 * sqrt(min((zenithAngle - zenithHorizon) / beta, 1.0));
          float across = length(dir.xz);
          float u = across > 1e-6 ? acos(clamp(dot(dir.xz / across, sourceAzimuth), -1.0, 1.0)) / PI : 0.0;
          return vec2(u, v);
        }

        /** By hand: float textures are not guaranteed a filter. */
        vec4 fetchView(sampler2D view, vec2 uv) {
          vec2 x = clamp(uv * VIEW_SIZE - 0.5, vec2(0.0), VIEW_SIZE - 1.0);
          vec2 x0 = floor(x);
          ivec2 a = ivec2(x0);
          ivec2 b = ivec2(min(x0 + 1.0, VIEW_SIZE - 1.0));
          vec2 f = x - x0;
          return mix(
            mix(texelFetch(view, a, 0), texelFetch(view, ivec2(b.x, a.y), 0), f.x),
            mix(texelFetch(view, ivec2(a.x, b.y), 0), texelFetch(view, b, 0), f.x),
            f.y
          );
        }

        /** EyeAdaptation.relativeOf. */
        vec3 relativeOf(vec3 xyz, float scotopic) {
          float luminance = (1.0 - uRodShare) * xyz.y + uRodShare * scotopic;
          float response = max(luminance, 0.0) * uInverseSemiSaturation;
          vec3 rgb = mat3(3.2406, -0.9689, 0.0557, -1.5372, 1.8758, -0.2040, -0.4986, 0.0415, 1.0570) * xyz;
          vec3 tint = SCOTOPIC_TINT / dot(SCOTOPIC_TINT, vec3(0.2126, 0.7152, 0.0722));
          return max(vec3(0.0), (1.0 - uRodShare) * rgb / max(xyz.y, 1e-12) + uRodShare * tint) * response;
        }

        /** Native independent sky contributions, still linear XYZ + scotopic. */
        vec4 skyUmbraRadiance(vec3 dir) {
            // The day sky's own horizon, at a quarter of the way round from the Sun, as the glow's measure: the
            // light that comes from lit air beyond the Moon's shadow, a hundred kilometres off.
            vec4 reference = fetchView(uSunView, uUmbraRefUv);
            float glowProfile = exp(-degrees(asin(clamp(dir.y, 0.0, 1.0))) / UMBRA_GLOW_SCALE_DEG);
            // Round the horizon by azimuth: north is -z and east +x (see azimuthVector).
            float turns = fract(atan(dir.x, -dir.z) / (2.0 * PI));
            float at = turns * float(${ScatteredSky.UMBRA_AZIMUTHS});
            int below = int(floor(at));
            int above = below + 1 == ${ScatteredSky.UMBRA_AZIMUTHS} ? 0 : below + 1;
            float excess = mix(uUmbraExcess[below], uUmbraExcess[above], fract(at));
            return excess * glowProfile * vec4(reference.y * uUmbraTint, reference.w);

        }
        vec4 skyAirglowRadiance(float vanRhijn, float airMass) {
          return uAirglow * vanRhijn * pow(10.0, -0.4 * EXTINCTION * (airMass - 1.0));
        }
        vec4 skyArtificialRadiance(vec3 dir, float airMass) {
          return uArtificial * townsFactor(dir) * (1.0 - pow(10.0, -0.4 * EXTINCTION * airMass)) / ARTIFICIAL_ZENITH_FRACTION;
        }

        vec4 nativeLight(vec3 dir) {
          vec4 light = uSunScale * fetchView(uSunView, viewUv(dir, uSunAzimuth)) + uMoonScale * fetchView(uMoonView, viewUv(dir, uMoonAzimuth));
          if (uFlareScale > 0.0) light += uFlareScale * fetchView(uFlareView, viewUv(dir, uFlareAzimuth));
          if (dir.y > 0.0 && uUmbraGlow > 0.0) light += skyUmbraRadiance(dir);
          if (dir.y > 0.0) {
            float sinZenith2 = 1.0 - dir.y * dir.y;
            float vanRhijn = inversesqrt(max(1.0 - AIRGLOW_RATIO * AIRGLOW_RATIO * sinZenith2, 1e-4));
            float airMass = inversesqrt(max(1.0 - 0.96 * sinZenith2, 1e-3));
            light += skyAirglowRadiance(vanRhijn, airMass);
            // NightSkyBrightness.artificialShape: the scattered fraction here over the zenith's.
            // Times how much more of the towns lies that way (LightPollutionAround), only where there are any.
            if (uArtificial.y > 0.0) light += skyArtificialRadiance(dir, airMass);
          }
          return light;
        }
    `
  }

  static fragment(shadow = ""): string {
    return `
        precision highp float;
        precision highp sampler2D;
        layout(location = 0) out highp vec4 pc_fragColor;
        #define gl_FragColor pc_fragColor
        varying vec3 vDirection;
        ${ScatteredSky.radianceShader()}
        ${shadow}
        void main() {
          vec3 dir = normalize(vDirection);
          vec4 light = nativeLight(dir);
          ${shadow ? "if (dir.y >= -sin(uHorizonDip)) light -= lossAt(shaftUv(dir));" : ""}
          light *= uExposureScale;
          gl_FragColor = vec4(relativeOf(light.xyz, light.w), 1.0);
          #include <colorspace_fragment>
        }
      `
  }

  /** Opt-in physical source views. Unsupported five-output hardware returns false.
   * The current display keeps its legacy total and arithmetic; no readback is added. */
  enableRadianceComponents(): boolean {
    if (this.componentsRequested) return true
    if (!this.tables.skyViewComponentsSupported) return false
    this.tables.enableSkyViewComponents("sun")
    this.tables.enableSkyViewComponents("moon")
    if (this.state?.flare) this.tables.enableSkyViewComponents("flare")
    this.componentsRequested = true
    this.drawnKey = ""
    if (this.state && this.tables.ready) this.draw(this.state)
    return true
  }

  disableRadianceComponents(): void {
    if (!this.componentsRequested) return
    this.componentsRequested = false
    for (const source of ["sun", "moon", "flare"] as const) this.tables.disableSkyViewComponents(source)
    this.drawnKey = ""
    if (this.state && this.tables.ready) this.draw(this.state)
  }

  /** Cached, same-view component textures and the CURRENT native source/adaptation parameters.
   * XYZ is cd/m²; alpha is scotopic cd/m², before source scale/exposure/adaptation.
   * A missing view is unavailable, not a zero single-scattering contribution. */
  get radianceComponents(): SkyRadianceComponents | undefined {
    const sun = this.tables.skyViewComponents("sun"), moon = this.tables.skyViewComponents("moon")
    if (!sun || !moon) return
    const u = this.material.uniforms, flare = this.tables.skyViewComponents("flare")
    const flareVisible = (u.uFlareScale.value as number) > 0
    if (flareVisible && !flare) return
    return {
      sun: { view: sun, azimuth: (u.uSunAzimuth.value as Vector2).clone(), scale: u.uSunScale.value as number },
      moon: { view: moon, azimuth: (u.uMoonAzimuth.value as Vector2).clone(), scale: u.uMoonScale.value as number },
      flare: flareVisible && flare ? { view: flare, azimuth: (u.uFlareAzimuth.value as Vector2).clone(), scale: u.uFlareScale.value as number } : undefined,
      other: {
        airglow: (u.uAirglow.value as Vector4).clone(), artificial: (u.uArtificial.value as Vector4).clone(),
        townsGlow: Array.from(u.uTownsGlow.value as ArrayLike<number>), umbraGlow: u.uUmbraGlow.value as number, umbraExcess: [...u.uUmbraExcess.value as number[]],
        umbraTint: (u.uUmbraTint.value as Vector3).clone(), umbraReferenceUv: (u.uUmbraRefUv.value as Vector2).clone()
      },
      horizonDip: u.uHorizonDip.value as number,
      adaptation: { rodShare: u.uRodShare.value as number, inverseSemiSaturation: u.uInverseSemiSaturation.value as number, exposureScale: u.uExposureScale.value as number }
    }
  }

  get supported(): boolean {
    return this.tables.supported
  }

  /**
   * Whether the dome can be drawn from scattered light: once sky views exist, and still while tables
   * for different air are being built — the views drawn from the previous air stand until the new
   * ones replace them, rather than the scene falling back to the gradient for a second every time the
   * humidity crosses a step.
   */
  get ready(): boolean {
    return this.hasViews
  }

  /** The colours the rest of the scene should take from this sky, once it has been read back. */
  get ambient(): SkyAmbient | undefined {
    return this.ready ? this.ambientColours : undefined
  }

  /**
   * What the sky is shown through. An EYE (`recordsOnMedium` false) sees it as EyeAdaptation says,
   * rods and all. A CAMERA has no rods and keeps the colours an eye loses in the dark — a long
   * exposure of a moonlit sky really is blue — and gathers `gainMagnitudes` more than an eye
   * (LimitingMagnitude.gainFor): that light enters the same response, as if the sky were that much
   * brighter. Automatic exposure is not modelled apart from the response's own partial adaptation.
   */
  setInstrument(recordsOnMedium: boolean, gainMagnitudes: number, filterDensity = 0): void {
    // A filter dims what is LOOKED AT and not what the eye is adapted to: whoever wears eclipse
    // glasses stands in daylight, adapted to it, and sees the sky black through them — which is why
    // it is a separate factor from the exposure, which a camera's adaptation does follow.
    const scale = recordsOnMedium ? 10 ** (0.4 * gainMagnitudes) : 1
    const filter = 10 ** -filterDensity
    if (scale === this.exposureScale && filter === this.filterScale && this.seenByEye === !recordsOnMedium) return
    this.exposureScale = scale
    this.filterScale = filter
    this.seenByEye = !recordsOnMedium
    this.material.uniforms.uExposureScale.value = scale * filter
    this.applyAdaptation(this.adaptingLuminance)
    this.onChange()
  }

  setConditions(conditions: AtmosphereConditions): void {
    this.tables.setMedium(new AtmosphereProfile(conditions))
    // New air, new views as soon as its tables exist; the old views stay on the dome until then.
    if (!this.tables.ready) {
      this.drawnKey = ""
      this.readKey = ""
    }
  }

  /** Builds at most `draws` more blocks of the tables; draws the views as soon as they exist. */
  advance(draws: number): void {
    if (!this.supported || this.tables.ready) return
    if (this.tables.advance(draws) && this.state) this.draw(this.state)
  }

  /** After a lost context: the tables' contents went with it. */
  invalidate(): void {
    this.tables.invalidate()
    this.drawnKey = ""
    this.readKey = ""
    this.hasViews = false
  }

  /**
   * Keeps the eye's (or the device's) adaptation as it is while the sky is put into the instants of a pose: one photograph has one
   * exposure. Adapting to each instant, and announcing it, asked for the photograph again: at dusk the first and last instants of a
   * 20-second pose read more than a hundredth apart (see alike), and it was developed again and again for ever.
   */
  holdAdaptation(held: boolean): void {
    this.adaptationHeld = held
  }

  private adaptationHeld = false
  /** The sky last read back for the adaptation, as draw names it: the views held through a pose have not been. */
  private readKey = ""

  update(state: ScatteredSkyState): void {
    this.state = state
    if (this.tables.ready) this.draw(state)
    // Before any views, the photometry's zenith is the best guess at the eye's state; once there are
    // views, the eye stays adapted to them until the new air's arrive.
    else if (!this.hasViews) this.applyAdaptation(ScatteredSky.predictedZenithLuminance(state))
  }

  dispose(): void {
    this.tables.dispose()
    this.material.dispose()
  }

  private draw(state: ScatteredSkyState): void {
    const key = [state.altitudeM.toFixed(0), state.sun.altitudeDeg.toFixed(3), state.moon.altitudeDeg.toFixed(3), state.lightPollution ?? "",
      this.townsKey(state.townsAround)].join(":")
    const uniforms = this.material.uniforms
    uniforms.uArtificial.value.set(...ScatteredSky.artificialXyzs(state.lightPollution))
    uniforms.uTownsGlow.value = state.townsAround?.glowTable() ?? ScatteredSky.EVEN_TOWNS
    uniforms.uSunAzimuth.value.copy(ScatteredSky.azimuthVector(state.sun.azimuthDeg))
    uniforms.uMoonAzimuth.value.copy(ScatteredSky.azimuthVector(state.moon.azimuthDeg))
    uniforms.uMoonScale.value = 10 ** (-0.4 * (state.moon.magnitude - ScatteredSky.SUN_MAGNITUDE))
    const sunScale = this.effectiveSunScale(state)
    uniforms.uSunScale.value = sunScale
    const excess = ScatteredSky.excessOf(state, sunScale)
    const glow = excess.reduce((sum, value) => sum + value, 0)
    uniforms.uUmbraGlow.value = glow
    if (state.umbra) {
      uniforms.uUmbraExcess.value = excess
      uniforms.uUmbraTint.value.set(...state.umbra.tint)
      const reference = ScatteredSky.umbraReferenceUv(state)
      uniforms.uUmbraRefUv.value.set(reference.u, reference.v)
    }
    const flare = state.flare
    const flareScale = flare ? ScatteredSky.flareScaleOf(flare.magnitude) : 0
    uniforms.uFlareScale.value = flareScale
    if (flare) uniforms.uFlareAzimuth.value.copy(ScatteredSky.azimuthVector(flare.azimuthDeg))
    const redrawn = key !== this.drawnKey
    // Its own view, drawn again only when it has climbed or sunk enough to light the air differently: a bolide crosses tens of degrees
    // in seconds, and its brightness and azimuth alone are uniforms.
    const flareRedrawn = flare !== undefined && (redrawn || this.drawnFlareAltitude === undefined
      || Math.abs(flare.altitudeDeg - this.drawnFlareAltitude) > ScatteredSky.FLARE_REDRAW_DEG)
    if (flareRedrawn) {
      if (this.componentsRequested) this.tables.enableSkyViewComponents("flare")
      this.tables.renderFlareView(state.altitudeM, flare.altitudeDeg)
      this.drawnFlareAltitude = flare.altitudeDeg
      if (!redrawn && !this.adaptationHeld) void this.readBack()
    }
    if (!flare) this.drawnFlareAltitude = undefined
    if (redrawn) {
      this.tables.renderSkyViews(state.altitudeM, state.sun.altitudeDeg, state.moon.altitudeDeg)
      const first = !this.hasViews
      this.hasViews = true
      this.drawnKey = key
      // The loader already waits for ambient colours before taking the
      // first eye photograph. Let terrain preparation overlap the GPU
      // read in that case. An immediate draw still needs its light now.
      if (first && !this.ambientColours && (this.adaptationHeld || !this.behindLoader())) {
        this.adaptFromViews(this.tables.readSkyViewNow("sun"), this.tables.readSkyViewNow("moon"), state, flare ? this.tables.readSkyViewNow("flare") : undefined)
      }
    }
    // This is the initial reading behind the loader. On an immediate
    // draw it also confirms the synchronous measurement above.
    if (key !== this.readKey && !this.adaptationHeld) {
      this.readKey = key
      void this.readBack()
    }
    if (this.adaptationHeld) return
    // A Sun that has dimmed or come back without moving (an eclipse) changes no key above, and the
    // views it is drawn from are the same: only what the eye makes of them is stale.
    // A turn at constant altitude rotates the scattering pattern without
    // changing the sky textures. Reuse the CPU views, even after a held pose.
    const last = this.airlightAzimuths
    const turned = last && (ScatteredSky.azimuthBetween(state.sun.azimuthDeg, last[0]) > ScatteredSky.TURN_RAD
      || ScatteredSky.azimuthBetween(state.moon.azimuthDeg, last[1]) > ScatteredSky.TURN_RAD
      || (flare && ScatteredSky.azimuthBetween(flare.azimuthDeg, last[2]) > ScatteredSky.TURN_RAD))
    if (turned || sunScale !== this.drawnSunScale || glow !== this.drawnGlow || flareScale !== this.drawnFlareScale) {
      this.drawnSunScale = sunScale
      this.drawnGlow = glow
      this.drawnFlareScale = flareScale
      // A flare whose view was just drawn again is adapted to when that view is read back.
      if (this.views && !redrawn && !flareRedrawn) this.adaptFromViews(this.views.sun, this.views.moon, state, this.views.flare)
    }
    this.onChange()
  }

  /** Refresh within a sixteenth of an azimuth bin, including across north. */
  private static readonly TURN_RAD = 2 * Math.PI / (16 * AerialPerspective.AZIMUTHS)
  private airlightAzimuths?: [number, number, number]
  private drawnSunScale = 1
  private drawnGlow = 0
  private drawnFlareScale = 0
  /** The altitude the flare's view was last drawn for, degrees; undefined when there is no flare. */
  private drawnFlareAltitude?: number
  /** How far a flare climbs or sinks, degrees, before its view is drawn again: its sky changes little over a degree. */
  static readonly FLARE_REDRAW_DEG = 1

  /** A flare's sky, as a share of the Sun's for the same height: how much fainter or brighter it is, above the air. */
  static flareScaleOf(magnitude: number): number {
    return 10 ** (-0.4 * (magnitude - ScatteredSky.SUN_MAGNITUDE))
  }
  /** The day sky's own zenith under this Sun, cd/m², once the views are known: what an absolute floor is a share of. */
  private dayZenithY?: number

  /**
   * The share of the Sun's light the whole sky is lit with: the beam's, or at least what the zenith keeps at
   * totality (a measurement in cd/m², so a share of THIS sky's day zenith, not of an assumed one).
   */
  private effectiveSunScale(state: ScatteredSkyState): number {
    const beam = state.sunLight ?? 1
    if (!state.zenithFloorCdM2) return beam
    return Math.max(beam, state.zenithFloorCdM2 / (this.dayZenithY ?? ScatteredSky.ASSUMED_DAY_ZENITH_CD_M2))
  }

  /** Before the views say, a clear day's zenith with the Sun well up. */
  private static readonly ASSUMED_DAY_ZENITH_CD_M2 = 3000

  /** What the horizon keeps beyond the whole sky's own light, by azimuth (see ScatteredSkyState.umbra). */
  private static excessOf(state: ScatteredSkyState, sunScale: number): number[] {
    return state.umbra ? state.umbra.share.map(share => Math.max(0, share - sunScale)) : []
  }

  /** The azimuths the umbra's excess is stated at (see SolarEclipse.HORIZON_AZIMUTHS). */
  static readonly UMBRA_AZIMUTHS = 24
  /** The towns' glow's table for the shader (see LightPollutionAround.glowTable), and the one of a glow the same all round. */
  static readonly TOWNS_GLOW_SIZE = LightPollutionAround.AZIMUTHS * LightPollutionAround.ALTITUDES_DEG.length
  private static readonly EVEN_TOWNS = new Float32Array(ScatteredSky.TOWNS_GLOW_SIZE).fill(1)
  private townsSeen = new WeakMap<LightPollutionAround, number>()
  private townsCount = 0

  /** A key that changes when the map round the place does: the sky is redrawn for it as for the Sun moving. */
  private townsKey(around: LightPollutionAround | undefined): string {
    if (!around) return ""
    let id = this.townsSeen.get(around)
    if (id === undefined) this.townsSeen.set(around, id = ++this.townsCount)
    return String(id)
  }

  /** The excess at this azimuth, degrees from north, linear between the stated ones round the ring. */
  private static excessAt(excess: readonly number[], azimuthDeg: number): number {
    const n = excess.length
    const at = ((((azimuthDeg / 360) * n) % n) + n) % n
    const below = Math.floor(at)
    const fraction = at - below
    return excess[below] * (1 - fraction) + excess[(below + 1) % n] * fraction
  }

  /** How high, in degrees, the horizon's glow at totality reaches before it is a third of what it is on the horizon. */
  static readonly UMBRA_GLOW_SCALE_DEG = 5

  /** Where in the sun's sky view the glow is measured: one degree above the horizon, 100° of azimuth round from the Sun. */
  private static umbraReferenceUv(state: ScatteredSkyState): { u: number; v: number } {
    return AtmosphereTables.skyViewUv(state.altitudeM, (89 * Math.PI) / 180, ScatteredSky.azimuthBetween(state.sun.azimuthDeg + 100, state.sun.azimuthDeg))
  }

  /** Reads the views back for the eye's adaptation and the ambient colours; one read at a time. */
  private async readBack(): Promise<void> {
    if (this.reading) {
      this.readAgain = true
      return
    }
    this.reading = true
    let failed = false
    try {
      const withFlare = this.state?.flare !== undefined
      const initial = !this.ambientColours
      const [sun, moon, flare] = await this.tables.readSkyViews(withFlare, initial)
      const state = this.state
      // Terrain can replace the observer altitude during the first read.
      // Wait for the queued replacement before releasing the held frame.
      if (state && !(initial && this.readAgain && this.behindLoader())) {
        this.adaptFromViews(sun, moon, state, state.flare ? flare : undefined)
      }
    } catch {
      // The context was lost under the read: a card scrolled out of a page of many skies gives its
      // context back (see SceneRenderer.releaseContext) while the read it had asked for is still on
      // its way, and the read then comes back rejected, with nothing in it. There is nobody left to
      // adapt: the views are drawn again, and read again, when the context comes back.
      failed = true
      this.drawnKey = ""
      this.readKey = ""
    } finally {
      this.reading = false
    }
    if (failed) {
      this.readAgain = false
      return
    }
    if (this.readAgain) {
      this.readAgain = false
      void this.readBack()
    }
  }

  /**
   * What an eye standing in the scene as DRAWN adapts to, cd/m² — the log-average of the upper
   * hemisphere measured on the eye's own photograph (see ProbeIrradiance), clouds and all. Kept as a
   * factor on the clear sky's, so that it follows the clear sky between two photographs as the Sun
   * moves. Returns whether the eye's state changed enough to be worth redrawing.
   */
  adaptToSurroundings(luminance: number): boolean {
    if (!(luminance > 0) || !(this.clearAdaptation > 0)) return false
    const factor = luminance / this.clearAdaptation
    if (Math.abs(Math.log(factor / this.surroundingsFactor)) < 0.05) return false
    this.surroundingsFactor = factor
    if (this.views && this.state) this.adaptFromViews(this.views.sun, this.views.moon, this.state, this.views.flare)
    else this.applyAdaptation(this.clearAdaptation * factor)
    return true
  }

  /** Forgets the drawn scene's own adaptation — a different scene, or a jump in time. */
  resetSurroundings(): void {
    this.surroundingsFactor = 1
  }

  /** See adaptToSurroundings. */
  private surroundingsFactor = 1
  /** What the clear sky alone would adapt an eye to, cd/m². */
  private clearAdaptation = 0
  private views?: { sun: Float32Array, moon: Float32Array, flare?: Float32Array }

  private adaptFromViews(sun: Float32Array, moon: Float32Array, state: ScatteredSkyState, flareView?: Float32Array): void {
    this.views = { sun, moon, flare: flareView }
    const moonScale = 10 ** (-0.4 * (state.moon.magnitude - ScatteredSky.SUN_MAGNITUDE))
    const flare = flareView && state.flare ? { view: flareView, scale: ScatteredSky.flareScaleOf(state.flare.magnitude), azimuthDeg: state.flare.azimuthDeg } : undefined
    // What the zenith of this Sun's day sky is: what an absolute floor at totality is a share of.
    const zenith = AtmosphereTables.skyViewUv(state.altitudeM, 0, 0)
    this.dayZenithY = ScatteredSky.bilinear(sun, zenith.u, zenith.v)[1]
    const sunScale = this.effectiveSunScale(state)
    const umbra = state.umbra ? { excess: ScatteredSky.excessOf(state, sunScale), tint: state.umbra.tint } : undefined
    let umbraReference: number[] | undefined
    if (umbra && umbra.excess.some(value => value > 0)) {
      const uv = ScatteredSky.umbraReferenceUv(state)
      umbraReference = ScatteredSky.bilinear(sun, uv.u, uv.v)
    }
    const airglow = ScatteredSky.airglowXyzs()
    const artificial = ScatteredSky.artificialXyzs(state.lightPollution)
    const lightAt = (altitudeDeg: number, azimuthDeg: number, withAirglow = true, residual = false): [number, number, number, number] => {
      const zenith = ((90 - altitudeDeg) * Math.PI) / 180
      const sunUv = AtmosphereTables.skyViewUv(state.altitudeM, zenith, ScatteredSky.azimuthBetween(azimuthDeg, state.sun.azimuthDeg))
      const moonUv = AtmosphereTables.skyViewUv(state.altitudeM, zenith, ScatteredSky.azimuthBetween(azimuthDeg, state.moon.azimuthDeg))
      const s = ScatteredSky.bilinear(sun, sunUv.u, sunUv.v)
      const m = ScatteredSky.bilinear(moon, moonUv.u, moonUv.v)
      const flareUv = flare && AtmosphereTables.skyViewUv(state.altitudeM, zenith, ScatteredSky.azimuthBetween(azimuthDeg, flare.azimuthDeg))
      const f = flare && flareUv ? ScatteredSky.bilinear(flare.view, flareUv.u, flareUv.v) : undefined
      const glow = withAirglow && altitudeDeg > 0 ? ScatteredSky.airglowFactor(altitudeDeg) : 0
      const towns = altitudeDeg > 0 ? NightSkyBrightness.artificialShape(altitudeDeg) * (state.townsAround?.shownGlowFactor(altitudeDeg, azimuthDeg) ?? 1) : 0
      // The ring of lit air beyond the Moon's shadow, at totality: the day sky's horizon, three thousandths of it, the colour of a long path of air.
      const umbraGlow = umbraReference && umbra && altitudeDeg > 0
        ? ScatteredSky.excessAt(umbra.excess, azimuthDeg) * Math.exp(-altitudeDeg / ScatteredSky.UMBRA_GLOW_SCALE_DEG)
        : 0
      const fromUmbra = (c: number): number => !umbraReference || !umbra ? 0 : umbraGlow * (c < 3 ? umbraReference[1] * umbra.tint[c] : umbraReference[3])
      const fromFlare = (c: number): number => flare && f ? flare.scale * f[c] : 0
      return [0, 1, 2, 3].map(c => (residual ? 0 : sunScale * s[c] + moonScale * m[c]) + airglow[c] * glow + artificial[c] * towns + fromUmbra(c) + fromFlare(c)) as [number, number, number, number]
    }
    // The eye adapts to the upper hemisphere, weighted by solid angle, in log.
    let logSum = 0
    let weightSum = 0
    for (let altitude = 5; altitude < 90; altitude += 10) {
      const weight = Math.cos((altitude * Math.PI) / 180)
      for (let azimuth = 0; azimuth < 360; azimuth += 30) {
        logSum += weight * Math.log(Math.max(lightAt(altitude, azimuth)[1], 1e-9))
        weightSum += weight
      }
    }
    this.clearAdaptation = Math.exp(logSum / weightSum)
    this.applyAdaptation(this.clearAdaptation * this.surroundingsFactor)
    const relative = ([x, y, z, s]: readonly number[]) => {
      const scale = this.exposureScale * this.filterScale
      const adapted = this.adaptingLuminance * this.exposureScale
      // Photopic: the rods' shift is the finish's, on the whole picture (see EYE_RESPONSE_GLSL).
      return EyeAdaptation.relativeOf([x * scale, y * scale, z * scale], s * scale, adapted, 0)
    }
    const displayAt = (altitudeDeg: number, azimuthDeg: number, withAirglow = true) => relative(lightAt(altitudeDeg, azimuthDeg, withAirglow))
    // The sky on a level surface: every direction of the upper hemisphere, weighted by its solid
    // angle and by the cosine of its slant onto the surface.
    const irradiance = [0, 0, 0, 0]
    const step = (5 * Math.PI) / 180
    const azimuthStep = (20 * Math.PI) / 180
    for (let altitude = 2.5; altitude < 90; altitude += 5) {
      const radians = (altitude * Math.PI) / 180
      const weight = Math.sin(radians) * Math.cos(radians) * step * azimuthStep
      for (let azimuth = 10; azimuth < 360; azimuth += 20) {
        const light = lightAt(altitude, azimuth)
        for (let c = 0; c < 4; c++) irradiance[c] += light[c] * weight
      }
    }
    const horizon: DisplayRgb = [0, 0, 0]
    for (let azimuth = 0; azimuth < 360; azimuth += 20) {
      const colour = displayAt(2, azimuth)
      for (let c = 0; c < 3; c++) horizon[c] += colour[c] / 18
    }
    // Keep the 2° horizon proxy, excluding high-altitude airglow. Sample
    // the existing views more finely here to resolve forward scattering.
    const { mean: airlight, offsets: airlightOffsets } = AerialPerspective.horizon(azimuth => displayAt(2, azimuth, false))
    const texture = this.tables.aerialTexture(state.sun.azimuthDeg, state.moon.azimuthDeg, sunScale, moonScale, this.deferAerial)
    let volume: AerialVolume | undefined
    if (texture) {
      // Only remove the Sun and Moon. A flare, towns and the eclipse rim
      // retain their old angular model. High-altitude airglow stays excluded.
      const other = flare || umbraReference || artificial.some(v => v !== 0)
        ? AerialPerspective.horizon(az => relative(lightAt(2, az, false, true))) : undefined
      volume = {
        texture, altitudeM: Math.max(state.altitudeM, 2), scale: this.relativeScale,
        replaced: airlight.map((v, i) => v - (other?.mean[i] ?? 0)) as DisplayRgb, residual: other?.offsets
      }
    }
    this.airlightAzimuths = [state.sun.azimuthDeg, state.moon.azimuthDeg, flare?.azimuthDeg ?? 0]
    const previous = this.ambientColours
    const previousAdaptation = this.announcedAdaptation
    this.ambientColours = { zenith: displayAt(90, 0), horizon, airlight, airlightOffsets, volume, skyIrradiance: relative(irradiance), scale: this.relativeScale }
    this.announcedAdaptation = this.adaptingLuminance
    // Only a sky that reads differently is news. A read-back that finds what the last one found says
    // nothing new, and announcing it anyway restarted a long pose: every instant of the pose redraws
    // the sky, the read-back of each came back a moment later and asked for a new frame, and the
    // photograph was developed again from its first instant, over and over, while nothing moved —
    // the read-backs alternating between the sky of the pose's first instant and of its last.
    if (previous && ScatteredSky.alike(previousAdaptation, this.adaptingLuminance)
      && previous.zenith.every((value, c) => ScatteredSky.alike(value, this.ambientColours!.zenith[c]))
      && previous.horizon.every((value, c) => ScatteredSky.alike(value, horizon[c]))) return
    this.onChange()
  }

  /** The adaptation last announced — see adaptFromViews. */
  private announcedAdaptation = 0

  /** Two readings that no eye would tell apart: within a hundredth of each other, under the one or
   * two hundredths of a difference in brightness an eye can just see. The first and last instants of
   * a 20-second pose read 0.3 % apart in adaptation and 0.7 % in colour, and alternated for ever. */
  private static alike(a: number, b: number): boolean {
    return a === b || Math.abs(a - b) <= 1e-2 * Math.max(Math.abs(a), Math.abs(b))
  }


  /**
   * A surface giving out `luminanceCdM2` of light of this colour, as the scene draws light: relative
   * to the same eye, adapted to the same sky, as the sky itself (see EyeAdaptation.relativeOf). What
   * lets something that glows (a flame, see BodySystem) be as bright as it would be against THIS sky:
   * a flame that reads white-hot at dusk is a pale smudge at noon, and so it should be.
   *
   * The colour sets the chromaticity only; the luminance sets how much of it there is. Scotopic
   * luminance is taken equal to photopic, which is what a warm-to-white source is near enough.
   */
  relativeOfLuminance(linearRgb: readonly [number, number, number], luminanceCdM2: number): DisplayRgb {
    const [r, g, b] = linearRgb
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    const k = y > 0 ? luminanceCdM2 / y : 0
    const xyz: [number, number, number] = [
      k * (0.4124 * r + 0.3576 * g + 0.1805 * b),
      luminanceCdM2,
      k * (0.0193 * r + 0.1192 * g + 0.9505 * b)
    ]
    const scale = this.exposureScale * this.filterScale
    const adapted = this.adaptingLuminance * this.exposureScale
    return EyeAdaptation.relativeOf(
      [xyz[0] * scale, xyz[1] * scale, xyz[2] * scale], xyz[1] * scale, adapted, 0)
  }

  /** Whether the picture is recorded on a medium (a sensor, a film) rather than seen by an eye (see setInstrument). */
  get recorded(): boolean {
    return !this.seenByEye
  }

  /** The share of the seeing the rods do, for the eye as adapted now; none for a camera. */
  get rodShare(): number {
    const adapted = this.adaptingLuminance * this.exposureScale
    return this.seenByEye ? EyeAdaptation.rodShare(adapted) : 0
  }

  /** What one relative unit of the scene's light is worth in lux or candela: the exposure over the
   * eye's semi-saturation. A light of the scene given in physical units is multiplied by this. */
  get relativeScale(): number {
    const adapted = this.adaptingLuminance * this.exposureScale
    return (this.exposureScale * this.filterScale) / EyeAdaptation.semiSaturation(adapted)
  }

  /** `adaptingLuminance` is the sky's own; what the eye or the film adapts to is that times the exposure. */
  private applyAdaptation(adaptingLuminance: number): void {
    this.adaptingLuminance = adaptingLuminance
    const adapted = adaptingLuminance * this.exposureScale
    // The rods' shift is the finish's (see EYE_RESPONSE_GLSL): the dome writes photopic light.
    this.material.uniforms.uRodShare.value = 0
    this.material.uniforms.uInverseSemiSaturation.value = 1 / EyeAdaptation.semiSaturation(adapted)
  }

  /** Before anything has been read back: the zenith as the photometry has it, in cd/m². */
  private static predictedZenithLuminance(state: ScatteredSkyState): number {
    const separation = (from: { altitudeDeg: number; azimuthDeg: number }) => 90 - from.altitudeDeg
    const mag = NightSkyBrightness.magPerArcsec2(
      { altitudeDeg: state.sun.altitudeDeg, separationDeg: separation(state.sun) },
      { phaseAngleDeg: state.moon.phaseAngleDeg, altitudeDeg: state.moon.altitudeDeg, separationDeg: separation(state.moon) },
      90,
      state.lightPollution
    )
    return NightSkyBrightness.toNanolamberts(mag) * ScatteredSky.CANDELAS_PER_NANOLAMBERT
  }

  /** A nanolambert is 10⁻⁹ lambert, and a lambert is 10⁴/π cd/m². */
  static readonly CANDELAS_PER_NANOLAMBERT = 1e-5 / Math.PI

  /** The moonless night's floor as light: XYZ in cd/m² and scotopic luminance. No colour is claimed
   * for it (it is shown neutral), and its scotopic luminance is taken equal to its photopic one. */
  static airglowXyzs(): [number, number, number, number] {
    const y = NightSkyBrightness.toNanolamberts(NightSkyBrightness.AIRGLOW_MAG_PER_ARCSEC2) * ScatteredSky.CANDELAS_PER_NANOLAMBERT
    // D65 white: x 0.3127, y 0.3290.
    return [(y * 0.3127) / 0.329, y, (y * (1 - 0.3127 - 0.329)) / 0.329, y]
  }

  /**
   * The towns' glow at the zenith as light: XYZ in cd/m² and scotopic luminance, zero for a natural
   * sky (see NightSkyBrightness.artificialZenithNanolamberts).
   *
   * Given the colour of a 3000 K lamp, a warm-white LED streetlight, rather than the orange of the
   * sodium lamps before them: a colour has to be claimed to draw one and the recording does not state
   * it, so this is a CHOICE, not a measurement. For an account from the sodium years it is too white,
   * which a reader sees as a sky a little less orange than the one remembered, not as a brighter one:
   * the brightness is the stated figure whatever the colour. Its scotopic luminance is taken equal to its photopic one,
   * as the airglow's is.
   */
  static artificialXyzs(lightPollution: number | undefined): [number, number, number, number] {
    const y = NightSkyBrightness.artificialZenithNanolamberts(lightPollution) * ScatteredSky.CANDELAS_PER_NANOLAMBERT
    // Planckian locus at 3000 K: x 0.4369, y 0.4041.
    return [(y * 0.4369) / 0.4041, y, (y * (1 - 0.4369 - 0.4041)) / 0.4041, y]
  }

  /** The zenith is where the airglow floor was measured, so it is 1 there. */
  static airglowFactor(altitudeDeg: number): number {
    const sinZenith2 = Math.cos((altitudeDeg * Math.PI) / 180) ** 2
    const ratio = AtmosphereProfile.GROUND_RADIUS_M / (AtmosphereProfile.GROUND_RADIUS_M + ScatteredSky.AIRGLOW_LAYER_ALTITUDE_M)
    const vanRhijn = 1 / Math.sqrt(Math.max(1 - ratio * ratio * sinZenith2, 1e-4))
    const airMass = 1 / Math.sqrt(Math.max(1 - 0.96 * sinZenith2, 1e-3))
    return vanRhijn * 10 ** (-0.4 * NightSkyBrightness.EXTINCTION_PER_AIR_MASS * (airMass - 1))
  }

  /** An azimuth as a unit vector in the scene's own x, z (north −z, east +x — see horizontalToCartesian). */
  private static azimuthVector(azimuthDeg: number): Vector2 {
    const azimuth = (azimuthDeg * Math.PI) / 180
    return new Vector2(Math.sin(azimuth), -Math.cos(azimuth))
  }

  private static azimuthBetween(a: number, b: number): number {
    const difference = Math.abs(a - b) % 360
    return ((difference > 180 ? 360 - difference : difference) * Math.PI) / 180
  }

  private static bilinear(view: Float32Array, u: number, v: number): number[] {
    const width = AtmosphereTables.SKY_VIEW_WIDTH
    const height = AtmosphereTables.SKY_VIEW_HEIGHT
    const x = Math.min(Math.max(u * width - 0.5, 0), width - 1)
    const y = Math.min(Math.max(v * height - 0.5, 0), height - 1)
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const x1 = Math.min(x0 + 1, width - 1)
    const y1 = Math.min(y0 + 1, height - 1)
    const fx = x - x0
    const fy = y - y0
    const at = (row: number, column: number, c: number) => view[(row * width + column) * 4 + c]
    return [0, 1, 2, 3].map(
      c => (at(y0, x0, c) * (1 - fx) + at(y0, x1, c) * fx) * (1 - fy) + (at(y1, x0, c) * (1 - fx) + at(y1, x1, c) * fx) * fy
    )
  }
}
