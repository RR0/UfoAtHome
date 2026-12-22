import {
  BufferGeometry, DoubleSide, HalfFloatType, Line, LinearFilter, FloatType, Matrix4, Mesh, NearestFilter, Object3D,
  OrthographicCamera, PerspectiveCamera, PlaneGeometry, Points, RGBAFormat, Scene, ShaderMaterial, Sprite, Vector2, Vector3, WebGLRenderTarget,
  type WebGLRenderer
} from "three"
import { Thermal, type ThermalDisplay, type ThermalMedium, type ThermalSurface } from "../engine/instrument/Thermal.js"
import { SRGB_ENCODE_GLSL, type UnfinishedFrame } from "./colorSpace.js"
import { EquidistantProjectionPass } from "./EquidistantProjectionPass.js"
import { TerrainReach } from "./terrain/TerrainReach.js"

/**
 * The air and the surface a thermal scene is drawn in (see ThermalPass.render).
 */
export interface ThermalConditions {
  /** The air at the surface, kelvins: what every height's air is drawn from (see Thermal.airTemperatureK). */
  surfaceAirK: number
  /** The sea's skin, kelvins: what open water is drawn at. */
  seaK: number
  /** Water vapour at the surface, g/m³: what closes the windows (see Thermal.extinctionAtSeaLevelPerM). */
  vapourGm3: number
  /** The scene's height of sea level: −(the site's elevation), since the scene's ground under its origin is at 0. */
  seaLevelY: number
  /** Where the ground curves away from, in the scene (x, z): the far ring's centre, as the relief is built round (see TerrainMeshBuilder). */
  curveCentre: { x: number, z: number }
  /** Toward the Sun, in the scene's frame (y up), and its altitude, degrees. */
  sunDirection: Vector3
  sunAltitudeDeg: number
  /** The weather's cloud cover (0 to 1), wind (m/s) and dew point (°C): the sky's emissivity, the wind's cooling, the sea's roughness. */
  cloudCover: number
  windMs: number
  dewPointC: number
}

/**
 * What an object of the scene is in a thermal picture: a surface at a temperature, or nothing at all ("hidden": the stars, the sky's dome
 * and glows, the lens's flare, what only exists in visible light), or whatever its parent is ("inherit"), or, for it and everything under
 * it, at the temperature of the air wherever it is at this frame ("in-air": what moves, a phenomenon's body, a bird), unless a part
 * states its own (`userData.thermal`, a ThermalSurface: an engine's exhaust).
 */
export type ThermalRole = ThermalSurface | "hidden" | "inherit" | "in-air"

/** What moves, at the air's temperature where it is at each frame, over it by `excessK`. */
interface InAir {
  inAir: true
  excessK: number
  emissivity: number
}

/** A ground mesh: drawn as a surface, except where it lies under the sea, which the pass draws itself (see ThermalPass). */
export interface ThermalGround extends ThermalSurface {
  ground: true
}

const RADIANCE_GLSL = `
uniform float uLambda;
uniform float uSurfaceAirK;
uniform float uSeaK;
uniform float uSeaY;
uniform float uVapourK0;
uniform float uHazeK0;
/** The Sun: its direction, its band radiance above the air (0 under the horizon), the cosine of its half-width; its irradiance at the
 * ground (W/m²), and what the scene's surfaces answer it and the sky with (see Thermal.surfaceExcessK, Thermal.seaSlopeVariance). */
uniform vec3 uSunDir;
uniform float uSunL;
uniform float uSunCos;
uniform float uSunE;
uniform float uSkyEps;
uniform float uConvection;
uniform float uSlopeVar;
/** The radiance and the temperature every pixel is written relative to (see packed): the surface air's. */
uniform float uRefL;
uniform float uRefK;
const float VAPOUR_H = ${Thermal.VAPOUR_SCALE_HEIGHT_M.toFixed(1)};
const float HAZE_H = ${Thermal.HAZE_SCALE_HEIGHT_M.toFixed(1)};
const float LAPSE = ${Thermal.LAPSE_RATE_K_PER_M};
const float TROPOPAUSE = ${Thermal.TROPOPAUSE_M.toFixed(1)};
const float R0 = ${Thermal.WATER_NORMAL_REFLECTANCE};
/** The Earth's radius a line of sight bends round (see TerrainReach.SIGHT_EARTH_RADIUS_M), and where the ground curves away from. */
const float EARTH_R = ${TerrainReach.SIGHT_EARTH_RADIUS_M.toFixed(1)};
uniform vec2 uCurveCentre;
/** How far under the plane of the scene the sea is at a point, by the Earth's curve. */
float curveDrop(vec2 xz) {
  vec2 d = xz - uCurveCentre;
  return dot(d, d) / (2.0 * EARTH_R);
}

float planck(float t) {
  return 1.191042e8 / (pow(uLambda, 5.0) * (exp(14387.77 / (uLambda * max(t, 1.0))) - 1.0));
}
float airK(float h) {
  return uSurfaceAirK - LAPSE * clamp(h, 0.0, TROPOPAUSE);
}
float depthOf(float k0, float scale, float len, float h1, float h2) {
  float a = exp(-max(h1, 0.0) / scale);
  float dh = h2 - h1;
  if (abs(dh) < 1.0) return k0 * len * a;
  float b = exp(-max(h2, 0.0) / scale);
  return k0 * len * scale * (a - b) / dh;
}
/** What the air between heights h1 and h2, len metres apart, lets through, and what it adds of its own glow. */
vec2 path(float h1, float h2, float len) {
  float tau = exp(-depthOf(uVapourK0, VAPOUR_H, len, h1, h2) - depthOf(uHazeK0, HAZE_H, len, h1, h2));
  float e1 = exp(-max(h1, 0.0) / VAPOUR_H);
  float e2 = exp(-max(h2, 0.0) / VAPOUR_H);
  float hw = (h1 * e1 + h2 * e2) / (e1 + e2);
  return vec2(tau, (1.0 - tau) * planck(airK(hw)));
}
/** What the air above height h lets through to space along a direction whose sine of elevation is s (a plane-parallel air, its path
 * lengthened toward the horizon but bounded there). */
float toSpace(float h, float s) {
  float m = 1.0 / max(s, 0.035);
  return exp(-(uVapourK0 * VAPOUR_H * exp(-max(h, 0.0) / VAPOUR_H) + uHazeK0 * HAZE_H * exp(-max(h, 0.0) / HAZE_H)) * m);
}
/** The sky's radiance from height h, along a direction whose sine of elevation is s: the air above, to space. */
float sky(float h, float s) {
  float tau = toSpace(h, s);
  // The glow comes mostly from the first scale height of vapour above h.
  return (1.0 - tau) * planck(airK(h + 0.5 * VAPOUR_H));
}
/**
 * What a pixel holds: its radiance relative to the surface air's (red), and its brightness temperature less the surface air's (green) and
 * that squared (blue), whose averages are the frame's mean and mean square, for the gain (see GAIN_FRAGMENT). Relative to the surface
 * air rather than as they are, because a half float keeps three decimal digits: a mean square of radiances a thousand times their
 * spread loses the spread altogether, and the gain read from it jumped from frame to frame.
 */
vec4 packed(float l) {
  float k = 14387.77 / (uLambda * log(1.0 + 1.191042e8 / (pow(uLambda, 5.0) * max(l, 1e-12)))) - uRefK;
  return vec4(l / uRefL - 1.0, k, k * k, 1.0);
}
float waterEmissivity(float cosi) {
  return 1.0 - (R0 + (1.0 - R0) * pow(1.0 - clamp(cosi, 0.0, 1.0), 5.0));
}
/**
 * The Sun's glint off a wavy water surface whose mean normal is n, seen along v (from the eye), at height h: the facets turned to send it
 * along v, as many as Cox and Munk's slopes for the wind give (uSlopeVar), each a Fresnel mirror. The Sun's disc is small enough to
 * count as its irradiance (radiance times its solid angle).
 */
float glint(vec3 v, vec3 n, float h) {
  if (uSunL <= 0.0) return 0.0;
  vec3 toEye = -v;
  vec3 hv = normalize(toEye + uSunDir);
  float cosb = dot(hv, n);
  if (cosb <= 0.0 || dot(uSunDir, n) <= 0.0) return 0.0;
  float cosv = max(dot(toEye, n), 0.02);
  float tan2 = (1.0 - cosb * cosb) / (cosb * cosb);
  float p = exp(-tan2 / uSlopeVar) / (3.14159265 * uSlopeVar);
  float cosi = clamp(dot(hv, uSunDir), 0.0, 1.0);
  float r = R0 + (1.0 - R0) * pow(1.0 - cosi, 5.0);
  float solidAngle = 6.8e-5;
  return r * uSunL * toSpace(h, uSunDir.y) * solidAngle * p / (4.0 * cosv * pow(cosb, 4.0));
}
/** The sea seen at height hs, from a direction whose sine of elevation is -s (s > 0 looking down), its own glow and the sky it mirrors. */
float sea(float hs, float s) {
  float eps = waterEmissivity(s);
  return eps * planck(uSeaK) + (1.0 - eps) * sky(hs, s);
}
`

const SURFACE_VERTEX = `
#include <common>
#include <batching_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vWorld;
varying vec3 vNormalWorld;
void main() {
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vec4 world = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    world = batchingMatrix * world;
  #endif
  #ifdef USE_INSTANCING
    world = instanceMatrix * world;
  #endif
  world = modelMatrix * world;
  vWorld = world.xyz;
  vNormalWorld = inverseTransformDirection(transformedNormal, viewMatrix);
}
`

const SURFACE_FRAGMENT = `
precision highp float;
${RADIANCE_GLSL}
uniform float uTempK;
uniform float uEmissivity;
uniform float uWater;
uniform float uGround;
uniform float uBalance;
uniform float uAlbedo;
uniform float uInertia;
uniform float uStoredK;
varying vec3 vWorld;
varying vec3 vNormalWorld;
void main() {
  // Heights above the sea where it is: the ground curves away with the Earth (see TerrainReach.curvatureDropM), and so does the sea.
  float h = vWorld.y - uSeaY + curveDrop(vWorld.xz);
  // A ground mesh under sea level is the sea's floor, which the sea hides: the background draws the sea there.
  if (uGround > 0.5 && h < -0.3) discard;
  vec3 toSurface = vWorld - cameraPosition;
  float len = length(toSurface);
  vec3 v = toSurface / max(len, 1e-6);
  vec3 n = normalize(vNormalWorld);
  if (dot(n, v) > 0.0) n = -n;
  float cosi = clamp(-dot(n, v), 0.0, 1.0);
  float eps = uWater > 0.5 ? waterEmissivity(cosi) : uEmissivity;
  vec3 r = reflect(v, n);
  float t = uTempK;
  if (uBalance > 0.5) {
    // Its own balance with the Sun and the sky (see Thermal.surfaceExcessK), from the face the eye sees.
    float skyView = 0.5 + 0.5 * n.y;
    float radiating = 4.0 * uEmissivity * 5.670374e-8 * t * t * t;
    float lost = uEmissivity * 5.670374e-8 * t * t * t * t * (1.0 - uSkyEps) * skyView;
    float taken = (1.0 - uAlbedo) * (uSunE * max(dot(n, uSunDir), 0.0) + 0.15 * uSunE * skyView);
    t += ((1.0 - uInertia) * taken - lost) / (uConvection + radiating) + uStoredK;
  }
  float own = eps * planck(t) + (1.0 - eps) * sky(max(h, 0.0), max(r.y, 0.0)) + (uWater > 0.5 ? glint(v, n, max(h, 0.0)) : 0.0);
  vec2 air = path(cameraPosition.y - uSeaY + curveDrop(cameraPosition.xz), h, len);
  float l = air.x * own + air.y;
  gl_FragColor = packed(l);
}
`

const BACKGROUND_FRAGMENT = `
precision highp float;
${RADIANCE_GLSL}
uniform mat4 uInverseViewProjection;
uniform vec3 uCamera;
varying vec2 vUv;
void main() {
  #ifdef USE_REVERSED_DEPTH_BUFFER
    vec4 far = uInverseViewProjection * vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
  #else
    vec4 far = uInverseViewProjection * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  #endif
  vec3 dir = normalize(far.xyz / far.w - uCamera);
  float h0 = uCamera.y - uSeaY + curveDrop(uCamera.xz);
  float l;
  // The sea, a sphere of the Earth's radius under the scene's origin: what a downward look meets where no mesh is drawn.
  vec3 centre = vec3(uCurveCentre.x, uSeaY - EARTH_R, uCurveCentre.y);
  vec3 oc = uCamera - centre;
  float b = dot(oc, dir);
  float c = dot(oc, oc) - EARTH_R * EARTH_R;
  float disc = b * b - c;
  if (disc > 0.0 && -b - sqrt(disc) > 0.0) {
    float t = -b - sqrt(disc);
    vec3 hit = uCamera + t * dir;
    vec3 up = normalize(hit - centre);
    float s = clamp(-dot(dir, up), 0.0, 1.0);
    vec2 air = path(h0, 0.0, t);
    l = air.x * (sea(0.0, s) + glint(dir, up, 0.0)) + air.y;
  } else {
    l = sky(h0, dir.y);
    // The Sun's disc, through the air above the eye.
    if (uSunL > 0.0 && dot(dir, uSunDir) > uSunCos) l += uSunL * toSpace(h0, dir.y);
  }
  gl_FragColor = packed(l);
}
`

const QUAD_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

/**
 * The display's gain, as a camera's automatic gain follows its frame: the mean temperature of this frame, its mean square, its coldest and
 * its warmest (the radiance target read on a 160 by 90 grid, in one pixel, so nothing is read back to the processor: fine enough that the
 * Sun's disc, ten pixels across in a 50° field, is not missed), let into the gain held so far by `uFollow`, the share of the way a
 * display's gain goes in the time since the last frame (see ThermalPass.GAIN_FOLLOW_S).
 */
const GAIN_FRAGMENT = `
precision highp float;
uniform sampler2D uRadiance;
uniform sampler2D uPrevious;
uniform float uFollow;
const int COLUMNS = 160;
const int ROWS = 90;
void main() {
  vec2 sum = vec2(0.0);
  float low = 1e9;
  float high = -1e9;
  for (int j = 0; j < ROWS; j++) {
    for (int i = 0; i < COLUMNS; i++) {
      vec2 k = texture2D(uRadiance, (vec2(float(i), float(j)) + 0.5) / vec2(float(COLUMNS), float(ROWS))).gb;
      sum += k;
      low = min(low, k.x);
      high = max(high, k.x);
    }
  }
  vec4 now = vec4(sum / float(COLUMNS * ROWS), low, high);
  vec4 before = texture2D(uPrevious, vec2(0.5));
  gl_FragColor = mix(before, now, uFollow);
}
`

/** How many classes of temperature the equalizing gain counts the frame in (see HISTOGRAM_FRAGMENT). */
const BINS = 128

/**
 * The scale the equalizing gain's classes are drawn on: a temperature's distance from the frame's mean in spreads, compressed beyond a
 * spread or two (asinh: straight near the mean, logarithmic far from it). The classes span the frame's coldest to its warmest, so that
 * the scene keeps classes fine enough for its few kelvins and the Sun at 650 °C and its glint at 150 °C still fall in classes of their
 * own: on a straight scale a thermal core needs thousands of classes for that, on this one a hundred do.
 */
const SCALE_GLSL = `
float scaleOf(float k, vec4 gain) {
  float spread = max(sqrt(max(gain.y - gain.x * gain.x, 0.0)), 0.5);
  return asinh((k - gain.x) / spread);
}
`

/**
 * The equalizing gain's histogram (see ThermalGainMode): one pixel per class of temperature, counting the share of the frame's grid in it,
 * clipped at a plateau so that no one temperature (a sky, a sea) takes all the greys, then let into the histogram held so far as the
 * gain is (see GAIN_FRAGMENT). The classes cover the frame's coldest to its warmest on a compressed scale (see SCALE_GLSL).
 */
const HISTOGRAM_FRAGMENT = `
precision highp float;
uniform sampler2D uRadiance;
uniform sampler2D uGain;
uniform sampler2D uPrevious;
uniform float uFollow;
uniform float uPlateau;
const int COLUMNS = 64;
const int ROWS = 36;
const float BINS = ${BINS}.0;
${SCALE_GLSL}
void main() {
  vec4 gain = texture2D(uGain, vec2(0.5));
  float low = scaleOf(gain.z, gain);
  float width = max(scaleOf(gain.w, gain) - low, 1e-3) / BINS;
  float bin = floor(gl_FragCoord.x);
  float count = 0.0;
  for (int j = 0; j < ROWS; j++) {
    for (int i = 0; i < COLUMNS; i++) {
      float k = texture2D(uRadiance, (vec2(float(i), float(j)) + 0.5) / vec2(float(COLUMNS), float(ROWS))).g;
      float b = clamp(floor((scaleOf(k, gain) - low) / width), 0.0, BINS - 1.0);
      count += b == bin ? 1.0 : 0.0;
    }
  }
  float share = min(count / float(COLUMNS * ROWS), uPlateau / BINS);
  float before = texture2D(uPrevious, vec2((bin + 0.5) / BINS, 0.5)).r;
  gl_FragColor = vec4(mix(before, share, uFollow), 0.0, 0.0, 1.0);
}
`

/**
 * The display: the radiance turned back into the temperature the sensor reads, blurred as its optics blur, grained as its detector is,
 * and spread over the greys by its automatic gain, from the frame's own mean and spread (see GAIN_FRAGMENT, so nothing is read
 * back to the processor), lighter for warmer or for colder as its polarity says. Then whatever is laid over the scene, as on any picture.
 */
const FINISH_FRAGMENT = `
precision highp float;
${SRGB_ENCODE_GLSL}
uniform float uLambda;
uniform sampler2D uRadiance;
uniform sampler2D uOverlay;
uniform float uHasOverlay;
uniform sampler2D uGain;
uniform float uRefL;
uniform float uRefK;
uniform vec2 uTexel;
uniform float uSigmaPx;
uniform float uNetdK;
uniform float uBlackHot;
uniform float uSeed;
/** 0 for "auto", 1 for "manual", 2 for "equalized" (see ThermalGainMode). */
uniform float uGainMode;
uniform float uLevelK;
uniform float uSpanK;
uniform sampler2D uHistogram;
const float BINS = ${BINS}.0;
${SCALE_GLSL}
varying vec2 vUv;
float brightnessK(float l) {
  return 14387.77 / (uLambda * log(1.0 + 1.191042e8 / (pow(uLambda, 5.0) * max(l, 1e-12))));
}
float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423) + uSeed);
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
float decodeSrgb(float c) {
  return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4);
}
void main() {
  // The optics' blur: a Gaussian of sigma uSigmaPx, sampled on a 7 by 7 grid stretched to cover it.
  float step = max(1.0, uSigmaPx * 0.75);
  float sum = 0.0;
  float weights = 0.0;
  for (int j = -3; j <= 3; j++) {
    for (int i = -3; i <= 3; i++) {
      vec2 o = vec2(float(i), float(j)) * step;
      float w = exp(-dot(o, o) / (2.0 * uSigmaPx * uSigmaPx + 1e-6));
      sum += w * texture2D(uRadiance, vUv + o * uTexel).r;
      weights += w;
    }
  }
  float l = uRefL * (1.0 + sum / weights);
  vec2 moments = texture2D(uGain, vec2(0.5)).rg;
  float meanK = uRefK + moments.x;
  float spreadK = max(sqrt(max(moments.y - moments.x * moments.x, 0.0)), 0.5);
  float noise = (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 7.1) - 1.0) * 2.45 * uNetdK;
  float k = brightnessK(l) + noise;
  float g;
  if (uGainMode > 1.5) {
    // Equalized: the share of the (clipped) histogram below this temperature, the class it falls in counted in proportion, half and half
    // with where it stands on the compressed scale (ASSUMED share): the rank alone gives the scene its detail but puts the Sun and its
    // glint, a few pixels each at the top of the ranks, at the same black; the scale keeps them in their order.
    vec4 gain = texture2D(uGain, vec2(0.5));
    float kRel = k - uRefK;
    float low = scaleOf(gain.z, gain);
    float range = max(scaleOf(gain.w, gain) - low, 1e-3);
    float position = clamp((scaleOf(kRel, gain) - low) / range, 0.0, 1.0);
    float x = position * BINS;
    float below = 0.0;
    float total = 0.0;
    for (int i = 0; i < ${BINS}; i++) {
      float share = texture2D(uHistogram, vec2((float(i) + 0.5) / BINS, 0.5)).r;
      below += share * clamp(x - float(i), 0.0, 1.0);
      total += share;
    }
    g = 0.5 * (total > 0.0 ? below / total : 0.5) + 0.5 * position;
  } else if (uGainMode > 0.5) {
    // Manual: the operator's level at mid-grey, their span from black to white.
    g = clamp(0.5 + (k - uLevelK) / uSpanK, 0.0, 1.0);
  } else {
    // Auto: the frame's mean at mid-grey, three spreads from it to either end (ASSUMED, a linear gain's usual reach).
    g = clamp(0.5 + (k - meanK) / (6.0 * spreadK), 0.0, 1.0);
  }
  if (uBlackHot > 0.5) g = 1.0 - g;
  vec4 overlay = texture2D(uOverlay, vUv) * uHasOverlay;
  vec3 linear = vec3(decodeSrgb(g)) * (1.0 - overlay.a) + overlay.rgb;
  gl_FragColor = vec4(encodeSrgb(linear), 1.0);
}
`

/**
 * A frame through a thermal camera (see Thermal): the scene's surfaces at their temperatures, through the air, over a sky and a sea the
 * pass draws itself, then the camera's display.
 *
 * Drawn apart from everything the eye's frame does, because nothing of the visible light applies: no Sun, no Moon, no lamps, no
 * exposure, no lens flare. Every mesh is drawn with one material, which reads the temperature and emissivity of each object (see
 * ThermalRole) as three draws it. Loaded only when a recording's instrument is a thermal one.
 */
export class ThermalPass {
  static readonly SAMPLES = 4

  private readonly radiance: WebGLRenderTarget
  private readonly overlay: WebGLRenderTarget
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly backgroundScene = new Scene()
  private readonly finishScene = new Scene()
  private readonly surface: ShaderMaterial
  private readonly background: ShaderMaterial
  private readonly finish: ShaderMaterial
  private readonly surfaces = new Map<Object3D, ThermalSurface | ThermalGround>()
  private readonly hidden: Object3D[] = []
  private readonly inverseViewProjection = new Matrix4()
  private frameCount = 0
  /** The gain held from frame to frame (see GAIN_FRAGMENT): two one-pixel targets, one read while the other is written. */
  private readonly gains: [WebGLRenderTarget, WebGLRenderTarget]
  private readonly gainScene = new Scene()
  private readonly gain: ShaderMaterial
  private lastFrameMs?: number
  /** The equalizing gain's histogram, held as the gain is (see HISTOGRAM_FRAGMENT): two targets one class wide each. */
  private readonly histograms: [WebGLRenderTarget, WebGLRenderTarget]
  private readonly histogramScene = new Scene()
  private readonly histogram: ShaderMaterial

  /**
   * The plateau the equalizing gain clips each class of its histogram at, in times the share one class would have if the frame's
   * temperatures were spread evenly (ASSUMED: thermal cores set it at a few times that; at one, the gain is linear again).
   */
  static readonly PLATEAU = 3

  /**
   * How long the display's gain takes to go about two thirds of the way to a new frame's, seconds (ASSUMED: a turret's automatic gain
   * settles in about a second; a gain that followed every frame made the picture breathe as the horizon moved in it).
   */
  static readonly GAIN_FOLLOW_S = 0.4

  constructor(width: number, height: number) {
    this.radiance = new WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
      type: HalfFloatType, format: RGBAFormat, samples: ThermalPass.SAMPLES, minFilter: LinearFilter, magFilter: LinearFilter
    })
    this.overlay = new WebGLRenderTarget(Math.max(1, width), Math.max(1, height), { type: HalfFloatType, samples: ThermalPass.SAMPLES })
    const shared = {
      uLambda: { value: 4 }, uSurfaceAirK: { value: 288 }, uSeaK: { value: 288 }, uSeaY: { value: 0 },
      uVapourK0: { value: 0 }, uHazeK0: { value: 0 }, uRefL: { value: 1 }, uRefK: { value: 288 },
      uSunDir: { value: new Vector3(0, 1, 0) }, uSunL: { value: 0 }, uSunCos: { value: Math.cos(Thermal.SUN_RADIUS_RAD) }, uSunE: { value: 0 },
      uCurveCentre: { value: new Vector2() }, uSkyEps: { value: 0.8 }, uConvection: { value: Thermal.convection(0) }, uSlopeVar: { value: Thermal.seaSlopeVariance(0) }
    }
    const one = () => new WebGLRenderTarget(1, 1, { type: FloatType, format: RGBAFormat, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter })
    this.gains = [one(), one()]
    this.gain = new ShaderMaterial({
      uniforms: { uRadiance: { value: this.radiance.texture }, uPrevious: { value: this.gains[0].texture }, uFollow: { value: 1 } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: GAIN_FRAGMENT,
      depthTest: false,
      depthWrite: false
    })
    this.gainScene.add(new Mesh(new PlaneGeometry(2, 2), this.gain))
    const row = () => new WebGLRenderTarget(BINS, 1, { type: FloatType, format: RGBAFormat, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter })
    this.histograms = [row(), row()]
    this.histogram = new ShaderMaterial({
      uniforms: {
        uRadiance: { value: this.radiance.texture }, uGain: { value: this.gains[1].texture }, uPrevious: { value: this.histograms[0].texture },
        uFollow: { value: 1 }, uPlateau: { value: ThermalPass.PLATEAU }
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: HISTOGRAM_FRAGMENT,
      depthTest: false,
      depthWrite: false
    })
    this.histogramScene.add(new Mesh(new PlaneGeometry(2, 2), this.histogram))
    this.surface = new ShaderMaterial({
      uniforms: { ...shared, uTempK: { value: 288 }, uEmissivity: { value: Thermal.DEFAULT_EMISSIVITY }, uWater: { value: 0 }, uGround: { value: 0 },
        uBalance: { value: 0 }, uAlbedo: { value: 0 }, uInertia: { value: 0 }, uStoredK: { value: 0 } },
      vertexShader: SURFACE_VERTEX,
      fragmentShader: SURFACE_FRAGMENT,
      side: DoubleSide
    })
    this.surface.onBeforeRender = (_renderer, _scene, _camera, _geometry, object) => this.setSurfaceOf(object)
    this.background = new ShaderMaterial({
      uniforms: { ...shared, uInverseViewProjection: { value: this.inverseViewProjection }, uCamera: { value: new Vector3() } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: BACKGROUND_FRAGMENT,
      depthTest: false,
      depthWrite: false
    })
    this.finish = new ShaderMaterial({
      uniforms: {
        uLambda: { value: 4 }, uRadiance: { value: this.radiance.texture }, uOverlay: { value: this.overlay.texture }, uHasOverlay: { value: 0 },
        uGain: { value: this.gains[1].texture }, uRefL: { value: 1 }, uRefK: { value: 288 },
        uGainMode: { value: 0 }, uLevelK: { value: 288 }, uSpanK: { value: 20 }, uHistogram: { value: this.histograms[1].texture }, uTexel: { value: [1, 1] }, uSigmaPx: { value: 1 }, uNetdK: { value: 0 }, uBlackHot: { value: 0 }, uSeed: { value: 0 }
      },
      vertexShader: QUAD_VERTEX,
      fragmentShader: FINISH_FRAGMENT,
      depthTest: false,
      depthWrite: false
    })
    this.backgroundScene.add(new Mesh(new PlaneGeometry(2, 2), this.background))
    this.finishScene.add(new Mesh(new PlaneGeometry(2, 2), this.finish))
  }

  /**
   * Draws `scene` through `camera` as `medium` records it, under `conditions`, each object as `roleOf` says, then `overlays` onto a layer
   * of their own, and finishes both onto whatever is being drawn to.
   *
   * `into` is not supported: a thermal frame is one instant (see SceneRenderer.developingExposure), and is drawn straight.
   */
  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, medium: ThermalMedium, display: Required<ThermalDisplay>,
         conditions: ThermalConditions, roleOf: (object: Object3D) => ThermalRole, overlays?: () => void, _into?: UnfinishedFrame): void {
    const destination = renderer.getRenderTarget()
    const band = Thermal.BANDS[medium.band]
    const extinction = Thermal.extinctionAtSeaLevelPerM(medium.band, conditions.vapourGm3)
    for (const material of [this.surface, this.background]) {
      const u = material.uniforms
      u.uLambda.value = band.wavelengthUm
      u.uSurfaceAirK.value = conditions.surfaceAirK
      u.uSeaK.value = conditions.seaK
      u.uSeaY.value = conditions.seaLevelY
      u.uVapourK0.value = extinction.vapour
      u.uHazeK0.value = extinction.haze
      u.uRefL.value = Thermal.radiance(band.wavelengthUm, conditions.surfaceAirK)
      u.uRefK.value = conditions.surfaceAirK
    }
    // Shared by both materials (one set of uniform objects): the Sun and what the surfaces answer it with.
    const su = this.surface.uniforms
    ;(su.uSunDir.value as Vector3).copy(conditions.sunDirection)
    const sunUp = conditions.sunAltitudeDeg > -Thermal.SUN_RADIUS_RAD * 180 / Math.PI
    su.uSunL.value = sunUp ? Thermal.radiance(band.wavelengthUm, Thermal.SUN_K) * (1 - 0.75 * conditions.cloudCover ** 3.4) : 0
    su.uSunE.value = Thermal.sunIrradiance(conditions.sunAltitudeDeg, conditions.cloudCover)
    su.uSkyEps.value = Thermal.skyEmissivity(conditions.dewPointC, conditions.cloudCover)
    su.uConvection.value = Thermal.convection(conditions.windMs)
    su.uSlopeVar.value = Thermal.seaSlopeVariance(conditions.windMs)
    ;(su.uCurveCentre.value as Vector2).set(conditions.curveCentre.x, conditions.curveCentre.z)
    camera.updateMatrixWorld()
    this.inverseViewProjection.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    ;(this.background.uniforms.uCamera.value as Vector3).setFromMatrixPosition(camera.matrixWorld)

    this.sortScene(scene, roleOf, conditions)
    const background = scene.background
    const autoClear = renderer.autoClear
    scene.background = null
    renderer.setRenderTarget(this.radiance)
    renderer.clear()
    renderer.autoClear = false
    renderer.render(this.backgroundScene, this.quadCamera)
    scene.overrideMaterial = this.surface
    renderer.render(scene, camera)
    scene.overrideMaterial = null
    scene.background = background
    for (const object of this.hidden) object.visible = true
    this.hidden.length = 0
    this.surfaces.clear()

    this.overlay.setSize(this.radiance.width, this.radiance.height)
    if (overlays) {
      EquidistantProjectionPass.clearTransparent(renderer, this.overlay)
      renderer.setRenderTarget(this.overlay)
      overlays()
    }
    // The gain: this frame's let into the one held, by the time since the last frame (the first frame, or one long after, takes its own).
    const now = performance.now()
    const elapsedS = this.lastFrameMs === undefined ? Infinity : (now - this.lastFrameMs) / 1000
    this.lastFrameMs = now
    const [previous, next] = this.gains
    this.gain.uniforms.uPrevious.value = previous.texture
    this.gain.uniforms.uFollow.value = elapsedS > 2 ? 1 : 1 - Math.exp(-elapsedS / ThermalPass.GAIN_FOLLOW_S)
    renderer.setRenderTarget(next)
    renderer.render(this.gainScene, this.quadCamera)
    this.gains.reverse()
    const [previousHistogram, nextHistogram] = this.histograms
    if (display.gain === "equalized") {
      this.histogram.uniforms.uGain.value = next.texture
      this.histogram.uniforms.uPrevious.value = previousHistogram.texture
      this.histogram.uniforms.uFollow.value = this.gain.uniforms.uFollow.value
      renderer.setRenderTarget(nextHistogram)
      renderer.render(this.histogramScene, this.quadCamera)
      this.histograms.reverse()
    }
    renderer.autoClear = autoClear
    renderer.setRenderTarget(destination)

    const u = this.finish.uniforms
    u.uGain.value = next.texture
    u.uHistogram.value = nextHistogram.texture
    u.uGainMode.value = display.gain === "equalized" ? 2 : display.gain === "manual" ? 1 : 0
    u.uLevelK.value = display.levelC + Thermal.ZERO_C_K
    u.uSpanK.value = Math.max(display.spanK, 0.01)
    u.uRefL.value = this.surface.uniforms.uRefL.value
    u.uRefK.value = conditions.surfaceAirK
    const width = this.radiance.width
    const height = this.radiance.height
    u.uLambda.value = band.wavelengthUm
    u.uHasOverlay.value = overlays ? 1 : 0
    u.uTexel.value = [1 / width, 1 / height]
    // The blur is stated in the sensor's own pixels; the canvas has its own number of them across the same frame.
    u.uSigmaPx.value = medium.blurFwhmPx / 2.355 * width / medium.widthPx
    u.uNetdK.value = medium.netdK
    u.uBlackHot.value = display.polarity === "black-hot" ? 1 : 0
    u.uSeed.value = (this.frameCount++ % 997) / 997
    renderer.render(this.finishScene, this.quadCamera)
  }

  /**
   * Finds what every object is, as the tree inherits it: a surface to draw with its temperature, or hidden for this frame (restored once
   * the frame is drawn). What cannot be drawn as a surface (points, lines, sprites) is hidden whatever its role.
   */
  private sortScene(scene: Scene, roleOf: (object: Object3D) => ThermalRole, conditions: ThermalConditions): void {
    const visit = (object: Object3D, inherited: ThermalSurface | InAir | undefined): void => {
      if (!object.visible) return
      // Under what moves, nothing is asked of the scene's own roles: only what a body states of its surface (BodyJson.thermal, carried
      // on its holder), or a part of its own temperature.
      let role: ThermalRole | InAir
      if (inherited && "inAir" in inherited) {
        const own = object.userData.thermal as ThermalSurface | undefined
        const body = object.userData.thermalInAir as { excessK?: number, emissivity?: number } | undefined
        role = own ?? (body ? { inAir: true, excessK: body.excessK ?? 0, emissivity: body.emissivity ?? Thermal.DEFAULT_EMISSIVITY } : inherited)
      } else {
        const asked = roleOf(object)
        role = asked === "in-air" ? ThermalPass.AIR : asked
      }
      if (role === "hidden" || object instanceof Points || object instanceof Line || object instanceof Sprite) {
        object.visible = false
        this.hidden.push(object)
        return
      }
      const surface = role === "inherit" ? inherited : role
      if (object instanceof Mesh) {
        if (!surface) {
          object.visible = false
          this.hidden.push(object)
          return
        }
        this.surfaces.set(object, "inAir" in surface
          ? {
            temperatureK: Thermal.airTemperatureK(conditions.surfaceAirK, object.matrixWorld.elements[13] - conditions.seaLevelY) + surface.excessK,
            emissivity: surface.emissivity
          }
          : surface)
      }
      for (const child of object.children) visit(child, surface)
    }
    for (const child of scene.children) visit(child, undefined)
  }

  /** What moves and says nothing of its surface: at the air's temperature where it is. */
  private static readonly AIR: InAir = { inAir: true, excessK: 0, emissivity: Thermal.DEFAULT_EMISSIVITY }

  private setSurfaceOf(object: Object3D): void {
    const surface = this.surfaces.get(object)
    if (!surface) return
    const u = this.surface.uniforms
    u.uTempK.value = surface.temperatureK
    u.uEmissivity.value = surface.emissivity
    u.uWater.value = surface.water ? 1 : 0
    u.uGround.value = (surface as ThermalGround).ground ? 1 : 0
    const balance = surface.balance
    u.uBalance.value = balance ? 1 : 0
    if (balance) {
      u.uAlbedo.value = balance.albedo
      u.uInertia.value = balance.inertia
      u.uStoredK.value = balance.storedK
    }
    this.surface.uniformsNeedUpdate = true
  }

  resize(width: number, height: number): void {
    this.radiance.setSize(Math.max(1, width), Math.max(1, height))
    this.overlay.setSize(Math.max(1, width), Math.max(1, height))
  }

  dispose(): void {
    this.radiance.dispose()
    this.overlay.dispose()
    this.surface.dispose()
    this.background.dispose()
    this.finish.dispose()
    this.gain.dispose()
    this.histogram.dispose()
    for (const target of this.histograms) target.dispose()
    ;((this.histogramScene.children[0] as Mesh).geometry as BufferGeometry).dispose()
    for (const target of this.gains) target.dispose()
    ;((this.gainScene.children[0] as Mesh).geometry as BufferGeometry).dispose()
    for (const scene of [this.backgroundScene, this.finishScene]) ((scene.children[0] as Mesh).geometry as BufferGeometry).dispose()
  }
}
