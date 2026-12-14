import { AlwaysDepth, BackSide, Color, Data3DTexture, DepthTexture, HalfFloatType, LessEqualDepth, LinearFilter, Mesh, NearestFilter, NoBlending, RedFormat,
  RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Vector3, Vector4, WebGLRenderTarget } from "three"
import type { Camera, WebGLRenderer } from "three"
import type { CloudInstance, CloudLayer } from "../engine/model/CloudLayer.js"
import { cloudInstanceStands, MAX_LENTICULAR_PLATES } from "../engine/model/CloudLayer.js"
import { LightPollutionAround } from "../engine/atmosphere/LightPollutionAround.js"

export const CLOUD_EARTH_RADIUS_M = 6371000
const NOISE_SIZE = 64
/** How many of a layer's own individual clouds its field can be carved around — a uniform array's
 * size, fixed at compile time. */
export const MAX_HOLES = 8
/** How many beams of light sent up from the ground a deck can be lit by at once (see CloudLight) — a uniform array's size, fixed at compile
 * time. A four-headed skytracker and two roses of four are twelve. */
export const MAX_CLOUD_LIGHTS = 16

/**
 * A beam of light sent up at the clouds from the ground (a searchlight, a skytracker), as a deck is lit by it from below: where it leaves,
 * which way it goes, how it spreads, and how bright it is. In the scene's metres, relative to nothing: a deck takes it relative to the eye.
 */
export interface CloudLight {
  x: number
  y: number
  z: number
  /** Which way its axis goes, a unit vector of the scene. */
  axis: { x: number, y: number, z: number }
  /** How wide its beam is, full width at half its peak intensity, radians. */
  fwhmRad: number
  /** Its peak intensity, per channel, in the scene's own light (candelas × the scene's relative scale × its colour, of unit luminance, × what
   * the air lets through of it to the clouds). */
  rgb: readonly [number, number, number]
  /** What the clouds below a height of the scene let through of it along its axis, when something lower may have taken some: 1 when absent. */
  throughCloudsBelow?(y: number): number
}

/**
 * Whether a deck says how far its clouds really are. A deck is drawn on a shell round the eye, some twenty kilometres out, and its fragments
 * are tested at that distance: fine looking up, where nothing in the scene stands between the eye and a cloud, and wrong looking down, where
 * the ground under a cloud nearer than the shell hid it, along a line that followed the edge of what stood within the shell's radius.
 * Only for a deck below the eye, since a fragment that writes its own depth is no longer spared when something opaque is in front of it.
 */
export class CloudDepth {
  /** Sets it on a deck's material, which is compiled again only when the deck goes from one side of the eye to the other. */
  static below(material: ShaderMaterial, below: boolean): void {
    if (below === (material.defines?.CLOUDS_BELOW_EYE !== undefined)) return
    material.defines ??= {}
    if (below) material.defines.CLOUDS_BELOW_EYE = 1
    else delete material.defines.CLOUDS_BELOW_EYE
    material.needsUpdate = true
  }
}
/** The shader's SLICE: the one slice of the noise every layer reads its weather from. */
const WEATHER_SLICE = 0.2787

/** Stable hash, independent of array order or frame number. */
export function cloudSeed(layer: CloudLayer): number {
  if (layer.seed !== undefined) return layer.seed
  let hash = 2166136261
  for (const char of layer.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}

/** The octaves of the noise: the period of each, and its weight. */
const NOISE_OCTAVES: readonly (readonly [number, number])[] = [[4, 0.65], [8, 0.25], [16, 0.1]]

/** The noise's bytes, worked out the first time they are asked for: they depend on nothing but the
 * constants above, so every scene of a page can read the same ones. A page of six scenes worked the
 * same quarter-million voxels out six times, a long task apiece. */
let cloudNoiseBytes: Uint8Array | undefined

function buildCloudNoiseBytes(): Uint8Array {
  const bytes = new Uint8Array(NOISE_SIZE ** 3)
  const hash = (x: number, y: number, z: number, period: number): number => {
    let h = Math.imul(x % period + 1, 374761393) ^ Math.imul(y % period + 1, 668265263) ^ Math.imul(z % period + 1, 1274126177)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  const smooth = (v: number) => v * v * (3 - 2 * v)
  const noise = (x: number, y: number, z: number, period: number): number => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z)
    const fx = smooth(x - ix), fy = smooth(y - iy), fz = smooth(z - iz)
    let value = 0
    for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      value += hash(ix + dx, iy + dy, iz + dz, period) * (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
    }
    return value
  }
  for (let z = 0; z < NOISE_SIZE; z++) for (let y = 0; y < NOISE_SIZE; y++) for (let x = 0; x < NOISE_SIZE; x++) {
    let value = 0
    for (const [period, weight] of NOISE_OCTAVES) {
      value += noise(x / NOISE_SIZE * period, y / NOISE_SIZE * period, z / NOISE_SIZE * period, period) * weight
    }
    bytes[x + NOISE_SIZE * (y + NOISE_SIZE * z)] = Math.round(value * 255)
  }
  return bytes
}

/** A small, periodic density texture shared by the layers of one renderer. Its bytes are shared by
 * every renderer of the page (see cloudNoiseBytes); the texture is the renderer's own, since each
 * has its own graphics context to upload it into. */
export function createCloudNoise(): Data3DTexture {
  cloudNoiseBytes ??= buildCloudNoiseBytes()
  const texture = new Data3DTexture(cloudNoiseBytes, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE)
  texture.format = RedFormat
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.needsUpdate = true
  return texture
}

/** Nearest shell interval in front of the eye, stopping at the planet. Stable sphere roots
 * avoid subtracting two Earth-radius squares, including for a tangent ray at the horizon.
 */
export function cloudRayInterval(dy: number, eyeM: number, baseM: number, thicknessM: number): [number, number] | undefined {
  const roots = (height: number): [number, number] | undefined => {
    const b = (CLOUD_EARTH_RADIUS_M + eyeM) * dy
    const c = (eyeM - height) * (2 * CLOUD_EARTH_RADIUS_M + eyeM + height)
    const discriminant = b * b - c
    if (discriminant < 0) return undefined
    const q = -b - (b >= 0 ? 1 : -1) * Math.sqrt(discriminant)
    const other = q === 0 ? 0 : c / q
    return [Math.min(q, other), Math.max(q, other)]
  }
  const outer = roots(baseM + thicknessM)
  if (!outer || outer[1] <= 0) return undefined
  let start = Math.max(0, outer[0]), end = outer[1]
  const inner = roots(baseM)
  if (inner) {
    if (start >= inner[0] && start < inner[1]) start = inner[1]
    else if (inner[0] > start) end = Math.min(end, inner[0])
  }
  const ground = roots(0)
  if (ground && ground[0] >= 0) end = Math.min(end, ground[0])
  return end > start ? [start, end] : undefined
}

const VERTEX = `varying vec3 vCloudDirection;
void main() {
  vCloudDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const FRAGMENT = `precision highp float;
precision highp sampler3D;
varying vec3 vCloudDirection;
uniform sampler3D noiseMap;
uniform vec3 sunDir, sunColor, ambientColor, hazeColor;
uniform vec3 offsetM, seedOffset;
uniform vec3 localCenter, localSize;
uniform float localRotation;
// An individual cloud shaped as a lens (see CloudForm), and how many plates it is stacked of.
uniform float lens, lensPlates;
uniform float baseM, thicknessM, eyeM, coverage, sizeM, density, darkness, flatness;
// Where this layer's own individual clouds stand: the field is carved out there, because each of
// them is drawn by a deck of its own, and drawing the field under it too would sum the two.
const int MAX_HOLES = 8;
uniform int holeCount;
uniform vec3 holeCenter[MAX_HOLES];
uniform vec3 holeSize[MAX_HOLES];
uniform float holeRotation[MAX_HOLES];
const float R = 6371000.0;
// The slice of the noise the weather (where cloud is) is read from — one for every seed, because
// each slice of the small texture has a distribution of its own and the threshold below is fitted
// to this one; a seed shifts the pattern sideways (seedOffset.xz) and picks the billows' slice.
const float SLICE = 0.2787;
// A coverage is the fraction of sky covered, so the threshold is a quantile — the same logistic
// form as the surface deck's coverageThreshold (see CloudSystem), but fitted to what a RAY finds,
// not to the field's values at a point: a ray crosses the whole thickness and every sample above
// the threshold adds to it, then the billows erode the mass again, so the plane's own quantile
// (mean 0.567, spread 0.21) still covered 66% at 55%. Measured instead as the fraction of three
// thousand directions the CPU twin leaves less than half transparent, at seven thresholds: half
// the sky at 0.645 (0.564 since), a logistic scale of 0.23 (0.2516 since) (0.5513 being sqrt(3)/pi) — a tenth of the sky at
// 12%, three tenths at 30%, three quarters at 80%. With 1 - coverage, 55% had covered 78%.
// Refitted the same way once heaped clouds narrowed towards their tops (see dome in densityAt),
// which took a tenth of the sky back: at the old fit 30, 55 and 80% covered 21, 39 and 67%.
float coverageThreshold(float coverage) {
  float c = clamp(coverage, 0.001, 0.999);
  return 0.564 - 0.2516 * 0.5513 * log(c / (1.0 - c));
}
// Where a point is in a box's own frame, turned with it, in units of its half sizes: within [-1, 1] inside it.
vec3 localCoords(vec3 p, float alt, vec3 center, vec3 size, float rotation) {
  vec3 relative = vec3(p.x + offsetM.x - center.x, alt - center.y, p.z + offsetM.z - center.z);
  float c = cos(rotation), s = sin(rotation);
  relative.xz = vec2(c * relative.x - s * relative.z, s * relative.x + c * relative.z);
  return relative / (size * 0.5);
}
// How far a point is from an ellipsoid's centre in units of its semi-axes: 1 on its surface.
float ellipsoidRadius(vec3 p, float alt, vec3 center, vec3 size, float rotation) {
  return length(localCoords(p, alt, center, size, rotation));
}
vec2 roots(float dy, float height) {
  float b = (R + eyeM) * dy;
  float c = (eyeM - height) * (2.0 * R + eyeM + height);
  float d = b * b - c;
  if (d < 0.0) return vec2(1.0, -1.0);
  float q = -b - (b >= 0.0 ? 1.0 : -1.0) * sqrt(d);
  float other = abs(q) < 0.0001 ? 0.0 : c / q;
  return vec2(min(q, other), max(q, other));
}
float altitude(vec3 p) {
  float y = eyeM + p.y;
  float delta = 2.0 * R * y + dot(vec3(p.x, y, p.z), vec3(p.x, y, p.z));
  return delta / (sqrt(max(0.0, R * R + delta)) + R);
}
vec2 clipLocal(vec3 dir, vec2 interval) {
  if (localSize.x <= 0.0) return interval;
  vec3 center = localCenter - offsetM - vec3(0.0, eyeM, 0.0);
  center.y -= dot(center.xz, center.xz) / (2.0 * R);
  float radius = length(localSize) * 0.5 + 25.0;
  float b = dot(dir, center);
  float d = b * b - dot(center, center) + radius * radius;
  if (d < 0.0) return vec2(1.0, -1.0);
  return vec2(max(interval.x, b - sqrt(d)), min(interval.y, b + sqrt(d)));
}
// An individual cloud (localSize set) is a piece of its layer's own field — the same noise at the
// same scale, seed and offset, under the same threshold — told apart from its neighbours by
// nothing but where it stands and how big it is: inside its ellipsoid the field is lifted to a
// full cloud, and past the rim it is nothing. The layer's deck carves the same rim out (see
// holeCenter), so the two meet without summing.
float densityAt(vec3 p) {
  float alt = altitude(p);
  float h = (alt - baseM) / thicknessM;
  bool local = localSize.x > 0.0;
  if (h <= 0.0 || h >= 1.0 || (coverage <= 0.0 && !local)) return 0.0;
  float radius = local ? ellipsoidRadius(p, alt, localCenter, localSize, localRotation) : 0.0;
  if (radius > 1.3) return 0.0;
  vec3 uv = (p + offsetM) / (sizeM * 4.0) + seedOffset;
  // Independent scales and an oblique domain break the small texture's visible tiling.
  // Read at level 0 explicitly: the noise has no mipmaps, so this is what texture() returns, but
  // texture() takes screen-space derivatives, which are undefined inside the ray march's
  // early-exit loops. Direct3D (ANGLE, i.e. Chrome and Firefox on Windows) warns about it (X3595),
  // on a Windows machine that showed no deck but the cirrus, the one drawn without this loop.
  vec3 warpUV = vec3(uv.x * 0.173, SLICE, uv.z * 0.173);
  uv.x += (textureLod(noiseMap, warpUV + vec3(0.13, 0.27, 0.41), 0.0).r - 0.5) * 1.3;
  uv.z += (textureLod(noiseMap, warpUV + vec3(0.67, 0.53, 0.19), 0.0).r - 0.5) * 1.3;
  vec2 oblique = vec2(uv.x * 0.731 + uv.z * 0.682, -uv.x * 0.682 + uv.z * 0.731) * 1.371;
  float weather = smoothstep(0.20, 0.80,
    textureLod(noiseMap, vec3(uv.x, SLICE, uv.z), 0.0).r * 0.65 +
    textureLod(noiseMap, vec3(oblique.x, SLICE + 0.37, oblique.y), 0.0).r * 0.35);
  // Subpixel distant masses converge to mean cover rather than aliasing into horizontal bands.
  float distant = smoothstep(8000.0, 40000.0, length(p));
  // Past 40 km both are their mean, which they are mixed into: read only short of it.
  float billow = 0.5, detail = 0.5;
  if (distant < 1.0) {
    billow = mix(textureLod(noiseMap, uv * vec3(2.0, 3.0, 2.0), 0.0).r, 0.5, distant);
    detail = mix(textureLod(noiseMap, uv * 7.0, 0.0).r, 0.5, distant);
  }
  // A lenticular is no piece of the field: a lens, its thickness falling off to a sharp rim (rho, the distance from its
  // axis in units of its half width, 1 at the rim). Smooth, as air
  // condensing in a laminar wave is: no billows, only thin layers stacked in its height (the noise read along the height,
  // which the wind slides through it), and its edge barely frayed. Stacked of plates, clear air parts each from the next.
  // It does not fade with the distance: smooth, it does not alias, and a lens is seen from fifty kilometres.
  if (local && lens > 0.5) {
    vec3 q = localCoords(p, alt, localCenter, localSize, localRotation);
    // Each plate is a lens of its own, as wide as the stack's envelope at its height, in the middle seven tenths of its slice.
    float slot = clamp((q.y * 0.5 + 0.5) * lensPlates, 0.0, lensPlates - 0.0001);
    float k = floor(slot);
    float plateHalf = lensPlates > 1.5 ? 0.35 : 0.5;
    float y = (slot - k - 0.5) / plateHalf;
    float reach = sqrt(max(0.05, 1.0 - pow(abs((k + 0.5) / lensPlates * 2.0 - 1.0), 0.6667)));
    // Thickness falling off as (1 - rho^2)^1.5: an almond, its tips drawn out, not a parabola's blunt ones.
    float r = sqrt(dot(q.xz, q.xz) / (reach * reach) + pow(min(abs(y), 1.5), 0.6667)) + (detail - 0.5) * 0.04;
    float shape = 1.0 - smoothstep(0.9, 1.0, r);
    if (shape < 0.001) return 0.0;
    // Thin layers stacked in its height, as the photographs show them: the noise read fast along the height, slowly across.
    float lamina = textureLod(noiseMap, vec3(uv.x * 0.25, 0.5 + q.y * 1.6 * lensPlates, uv.z * 0.25), 0.0).r;
    return shape * (0.55 + 0.9 * lamina) * density;
  }
  float threshold = coverageThreshold(coverage);
  float carve = 1.0, core = 0.0;
  if (local) {
    float r = radius + (billow - 0.5) * 0.18;
    core = 1.0 - smoothstep(0.35, 1.0, r);
    carve = 1.0 - smoothstep(0.85, 1.15, r);
    weather = mix(weather, 1.0, core);
    // A cloud someone placed is at least as full as a half-covered sky's, whatever its layer's cover.
    threshold = min(threshold, coverageThreshold(0.5));
  }
  for (int i = 0; i < MAX_HOLES; i++) {
    if (i >= holeCount) break;
    carve *= smoothstep(0.85, 1.15, ellipsoidRadius(p, alt, holeCenter[i], holeSize[i], holeRotation[i]) + (billow - 0.5) * 0.18);
  }
  if (carve < 0.001) return 0.0;
  // A heaped cloud narrows as it rises: the threshold climbs with height, so the flat base is the
  // widest slice and each mass rounds into a dome whose flanks the billows break. With one weather
  // slice for every height and nothing else, each cloud was that slice extruded, walls as straight
  // as a column's. Layered types (flatness) keep their straight sides.
  float dome = (1.0 - flatness) * 0.3 * h * h;
  float mask = smoothstep(threshold - 0.10 + dome, threshold + 0.10 + dome, weather + (billow - 0.5) * 0.12 * h);
  mask = mix(mask, 1.0, smoothstep(0.92, 1.0, coverage));
  mask = mix(mask, max(coverage, core), distant);
  if (mask < 0.001) return 0.0;
  float top = mix(0.45 + 0.55 * billow, 0.96, flatness);
  float profile = smoothstep(0.0, 0.09, h) * (1.0 - smoothstep(top - 0.22, top, h));
  float erosion = mix(max(0.0, mask - (1.0 - billow) * 0.38 - (1.0 - detail) * 0.10), mask * 0.8, flatness);
  // A deck thins away with the distance rather than stopping where its averaged cover can no longer
  // pay for the billows' bite, which left a hard line of cloud at thirty kilometres (Valensole). A
  // deck closing up to overcast keeps its far part: that is a ceiling, and a ceiling reaches the
  // horizon.
  float fade = mix(1.0 - distant, 1.0, smoothstep(0.5, 0.92, coverage));
  return profile * erosion * density * carve * fade;
}
// What only the drawn deck needs, not the phenomena's own reading of the field (see cloudTransmissionShader).
#ifdef CLOUDS_BELOW_EYE
uniform mat4 projectionMatrix;
#endif
// The beams sent up at the deck from the ground (see CloudLight): where each leaves, relative to the eye, its axis, how sharp its profile is
// (4 ln 2 over its full width at half maximum squared, a Gaussian), and its peak intensity in the scene's light.
const int MAX_LIGHTS = 16;
uniform int lightCount;
uniform vec3 lightOrigin[MAX_LIGHTS];
uniform vec3 lightAxis[MAX_LIGHTS];
uniform float lightSharpness[MAX_LIGHTS];
uniform vec3 lightIntensity[MAX_LIGHTS];
// How a real cloud takes a beam (the deck's field is drawn for how a cloud looks, and lets a light through 170 m of it): a stratocumulus takes
// 30 to 50 of a light per kilometre (BEAM_OPACITY times the drawn field's), and its droplets throw what they scatter forward (CLOUD_ASYMMETRY,
// g of 0.85 for drops of ten micrometres).
const float BEAM_OPACITY = 5.0;
const float CLOUD_ASYMMETRY = 0.85;
// The light the towns send up at the deck, as the base of a cloud lit by it from below shows it (a luminance in the scene's light, see
// LayeredCloudSystem.setLightFromBelow): what makes a low overcast over a town an orange grey and not a black, the base the most lit.
uniform vec3 belowColor;
// How much more of the towns' light comes up under each point of the base than under the place (LightPollutionAround.cloudTable):
// [azimuth][distance], the azimuths clockwise from north, beyond the last distance the last. All ones where the recording has no map.
uniform float townsRatio[${LightPollutionAround.AZIMUTHS * LightPollutionAround.RADII_M.length}];
const float TOWNS_RADII[${LightPollutionAround.RADII_M.length}] = float[](${LightPollutionAround.RADII_M.map(r => r.toFixed(1)).join(", ")});
float townsColumn(int k, float r) {
  const int N = ${LightPollutionAround.RADII_M.length};
  if (r <= TOWNS_RADII[0]) return mix(1.0, townsRatio[k * N], r / TOWNS_RADII[0]);
  for (int i = 1; i < N; i++) {
    if (r <= TOWNS_RADII[i]) return mix(townsRatio[k * N + i - 1], townsRatio[k * N + i], (r - TOWNS_RADII[i - 1]) / (TOWNS_RADII[i] - TOWNS_RADII[i - 1]));
  }
  return townsRatio[k * N + N - 1];
}
// Under the point of the base the eye's ray meets (or, from above, the one it goes down to): once a ray, the deck's base being lit by what
// is under it, a few kilometres off, and not by where along the ray a sample falls.
float townsUnder(vec3 dir) {
  vec2 base = roots(dir.y, baseM);
  float toBase = base.x <= base.y ? (base.x > 0.0 ? base.x : base.y) : -1.0;
  if (toBase <= 0.0) return 1.0;
  vec3 seen = dir * toBase;
  float at = fract(atan(seen.x, -seen.z) / 6.283185307179586) * ${LightPollutionAround.AZIMUTHS}.0;
  int below = int(floor(at)) % ${LightPollutionAround.AZIMUTHS};
  int above = (below + 1) % ${LightPollutionAround.AZIMUTHS};
  float r = length(seen.xz);
  return mix(townsColumn(below, r), townsColumn(above, r), fract(at));
}
// What the base of the deck sends back of the beams sent up at it, where the eye's ray meets the base: a luminance, as belowColor is.
// A beam does not light a spot of the cloud as wide as itself, deep in it. Its light goes into the cloud, is scattered there many times,
// mostly forward, and comes back out of the base round where it went in, over about the cloud's transport length (the mean free path over
// 1 - g: 100 to 250 m in a stratocumulus, ten times a beam's width at a kilometre): the light of a point let into a deep scattering medium,
// coming back out of its surface (the dipole of diffusion theory, R(rho) = z0 / 2pi (z0^2 + rho^2)^3/2, all of it over the surface). A flat,
// pale patch of the base, a few hundred metres across, with no depth and no beam seen going in: what a skytracker shows of itself from
// kilometres off. What comes back of the beam's flux is the deck's diffuse albedo, from its optical thickness (two streams); the beam's own
// width is added to the spread.
vec3 beamsPatch(vec3 dir) {
  vec3 light = vec3(0.0);
  vec2 base = roots(dir.y, baseM);
  float toBase = base.x <= base.y ? (base.x > 0.0 ? base.x : base.y) : -1.0;
  if (toBase <= 0.0) return light;
  vec3 seen = dir * toBase;
  float reduced = 0.006 * BEAM_OPACITY * density * (1.0 - CLOUD_ASYMMETRY);
  if (reduced <= 0.0) return light;
  float z0 = 1.0 / reduced;
  float albedo = reduced * thicknessM / (1.3333333 + reduced * thicknessM);
  for (int k = 0; k < MAX_LIGHTS; k++) {
    if (k >= lightCount) break;
    vec3 a = lightAxis[k];
    if (a.y < 0.02) continue;
    vec3 o = lightOrigin[k];
    // Where the axis meets the base: as on a flat ground, then again for the Earth's curve there.
    float along = (baseM - altitude(o)) / a.y;
    if (along <= 0.0) continue;
    along += (baseM - altitude(o + a * along)) / a.y;
    vec3 hit = o + a * along;
    vec3 aside = seen - hit;
    // The beam's own width there (its Gaussian's variance, both ways), added to the transport length's.
    float spread2 = z0 * z0 + along * along / lightSharpness[k];
    float rho2 = dot(aside, aside);
    float back = sqrt(spread2) / (6.2831853 * pow(spread2 + rho2, 1.5));
    // The beam's flux, I pi / sharpness for a Gaussian, sent back over the surface, and its luminance as a matt surface (over pi).
    light += lightIntensity[k] * (albedo * back / lightSharpness[k]);
  }
  return light;
}
void main() {
  vec3 dir = normalize(vCloudDirection);
  vec2 outer = roots(dir.y, baseM + thicknessM);
  float start = max(0.0, outer.x), end = outer.y;
  if (end <= start) discard;
  vec2 inner = roots(dir.y, baseM);
  if (inner.x <= inner.y) {
    if (start >= inner.x && start < inner.y) start = inner.y;
    else if (inner.x > start) end = min(end, inner.x);
  }
  vec2 ground = roots(dir.y, 0.0);
  if (ground.x <= ground.y && ground.x >= 0.0) end = min(end, ground.x);
  if (end <= start) discard;
  vec2 localInterval = clipLocal(dir, vec2(start, end));
  start = localInterval.x; end = localInterval.y;
  if (end <= start) discard;
  // Atmospheric extinction hides distant detail continuously; no vertical cutoff wall.
  // At grazing incidence only the nearest few kilometres affect transmission significantly.
  end = min(end, start + 18000.0);
  float ds = (end - start) / 48.0;
  float transmission = 1.0;
  vec3 radiance = vec3(0.0);
  float firstM = -1.0;
  vec3 beamPatch = lightCount > 0 ? beamsPatch(dir) : vec3(0.0);
  vec3 towns = belowColor * (belowColor.r > 0.0 ? townsUnder(dir) : 1.0);
  for (int i = 0; i < 48; i++) {
    vec3 p = dir * (start + (float(i) + 0.5) * ds);
    float d = densityAt(p);
    if (d > 0.001) {
      if (firstM < 0.0) firstM = start + (float(i) + 0.5) * ds;
      // Cloud droplets throw most of what they scatter forward: two Henyey-Greenstein lobes (g 0.6
      // forward, -0.3 back, 7:3), relative to an even scattering. Seen against the Sun, a cloud's
      // thin sunward edges shine (a silver lining) while its core, which the light must cross,
      // stays dark; the former pow(cos, 8) term gave that edge a fifth of the light, and nothing
      // on the sunward side stood out.
      float cosSun = dot(dir, sunDir);
      float phase = mix(0.64 / pow(1.36 - 1.2 * cosSun, 1.5), 0.91 / pow(1.09 + 0.6 * cosSun, 1.5), 0.3);
      // Whether the Sun is above this sample's own horizon, which dips with its height: sunColor is
      // not scaled by the Sun's altitude (see LayeredCloudSystem.sunVisibility, its CPU twin), so a
      // cloud keeps its sunset light a little after the ground has lost it, and loses it at night.
      vec3 up = normalize(vec3(p.x, R + eyeM + p.y, p.z));
      float dip = sqrt(2.0 * max(0.0, altitude(p)) / R);
      float sunUp = smoothstep(-dip - 0.0147, -dip + 0.0052, dot(sunDir, up));
      // How much the light reaching the sample through the cloud (the march towards the Sun or the Moon below) can change it: at most
      // this, between a sample in full light and one in the cloud's full shade. Under a Moon or none, where the sky's own light and the
      // towns' make the cloud, it is a few thousandths of what the cloud shows, and the march (three readings of the field for each of the
      // ray's samples, three quarters of the deck's cost) is spent on nothing the eye can see: under a hundredth of the rest, the middle
      // of that span is taken, wrong by at most half that hundredth. Under the Sun the march is always made.
      vec3 direct = sunColor * sunUp * 0.8 * (0.5 + 0.5 * phase);
      vec3 shown = ambientColor * 0.35 * mix(1.0, 0.32, darkness) + towns;
      float sunTransmission = 0.5;
      if (dot(direct, vec3(0.2126, 0.7152, 0.0722)) > 0.01 * dot(shown, vec3(0.2126, 0.7152, 0.0722))) {
        float lightDepth = 0.0;
        // A lens is lit through its width, not its height: a low Sun crosses kilometres of it to reach its core, which is why
        // its thick middle stays dark at sunset while its thin rim glows. Three steps of a third of its thickness never left it.
        float lightStep = lens > 0.5 ? max(thicknessM, 0.5 * max(localSize.x, localSize.z) * (1.0 - abs(sunDir.y))) / 3.0 : thicknessM / 3.0;
        for (int j = 0; j < 3; j++) {
          lightDepth += densityAt(p + sunDir * ((float(j) + 0.5) * lightStep)) * lightStep;
        }
        sunTransmission = exp(-lightDepth * 0.006);
      }
      // The sky's own light on a cloud is a fraction of the Sun's: at 0.65 of the horizon's colour
      // plus 0.22 of the Sun in every sample, the shaded side already reached three quarters of the
      // lit one, and a low Sun's reddened cloud saturated to one flat cream from any side.
      vec3 lit = ambientColor * 0.35 + sunColor * sunUp * (0.12 + sunTransmission * 0.8 * (0.5 + 0.5 * phase));
      float clear = exp(-length(p) / 55000.0);
      lit = mix(hazeColor, lit, clear);
      lit *= mix(1.0, 0.32, darkness);
      // The towns' light, after the deck's darkness, which is how the Sun's light is drawn and would take a fifth of it: what the base
      // shows of the towns is what a cloud's base sends back of them, belowColor itself (see SceneRenderer.TOWNS_UNDER_OVERCAST). Seen from
      // under the deck, the whole of it: what the eye sees first of a cloud from below IS its base, however deep in the march's first sample
      // falls (a step looking slantwise is a hundred metres; attenuated from where it fell, the base came out black, the clouds darker than the
      // sky between them). Seen from above, the light that went through the cloud from below, which the cloud's own depth there takes.
      // The beams' patches likewise: what the base sends back of them (see beamsPatch).
      lit += eyeM < baseM ? towns + beamPatch : (towns + beamPatch) * exp(-d * max(0.0, altitude(p) - baseM) * 0.006);
      float opacity = 1.0 - exp(-d * ds * 0.006);
      radiance += transmission * opacity * lit;
      transmission *= 1.0 - opacity;
      // What is left past here is taken as cloud, all of it: a ray that stopped with 1.5% of the sky still behind it showed a star of
      // magnitude 0 at +4.6 through an overcast, which no overcast lets through.
      if (transmission < 0.015) { transmission = 0.0; break; }
    }
  }
  float alpha = 1.0 - transmission;
  // Into the deck's small picture (see CloudPicture), the light times its cover: what a picture read between its pixels must hold, for the
  // edge of a cloud not to be mixed with the black of the clear sky beside it.
  gl_FragColor = alpha < 0.002 ? vec4(0.0) : vec4(radiance, alpha);
#ifdef CLOUDS_BELOW_EYE
  // Where the cloud is, not where its shell is: looking down, the ground under a cloud is behind it however near the shell's radius says.
  // Never deeper than the shell, which the bodies of the sky stand behind.
  vec4 cloudClip = projectionMatrix * viewMatrix * vec4(cameraPosition + dir * max(firstM, 1.0), 1.0);
  gl_FragDepth = firstM > 0.0 ? min(gl_FragCoord.z, 0.5 * cloudClip.z / cloudClip.w + 0.5) : gl_FragCoord.z;
#endif
}`

/** Lays a deck's small picture (see CloudPicture) over the scene, on the deck's own shell: where it is in the scene's order, hidden by what
 * the shell is hidden by. */
const PICTURE_FRAGMENT = `precision highp float;
uniform sampler2D cloudPicture;
// The part of the drawing the camera's view fills, in its pixels: where it starts and how wide and high it is.
uniform vec4 pictureView;
#ifdef CLOUDS_BELOW_EYE
uniform sampler2D cloudDepth;
#endif
void main() {
  vec2 uv = (gl_FragCoord.xy - pictureView.xy) / pictureView.zw;
  vec4 cloud = texture2D(cloudPicture, uv);
  if (cloud.a < 0.002) discard;
  gl_FragColor = vec4(cloud.rgb / cloud.a, cloud.a);
#ifdef CLOUDS_BELOW_EYE
  gl_FragDepth = min(gl_FragCoord.z, texture2D(cloudDepth, uv).r);
#endif
}`

/**
 * A deck's march, drawn apart into a small picture of the camera's view, which the deck then lays over the scene (PICTURE_FRAGMENT).
 *
 * WHY. The march is what a frame costs: at every pixel of the sky, some fifty readings of the field and three more towards the Sun for each
 * that found cloud (183 of the 194 ms of the clouds' test sky at 2.7 million pixels). A cloud has nothing as fine as a pixel to show: what
 * its field holds finest is fifty metres across, a third of a degree at ten kilometres, and what is further is averaged on purpose (see
 * `distant`). Marched at half the pixels each way and read between them, the picture is the same cloud at a quarter of the cost.
 *
 * Its order among the scene's draws, what hides it and what it hides are untouched: the deck's shell is still drawn where it was, with the
 * same blending, and only reads the picture. The picture is drawn when the shell is about to be (onBeforeRender), through the camera the
 * shell is drawn through, so every way the scene is drawn gets its own: the eye's widened view, each face of a wide field's cube, a
 * reflection's probe. Drawn once for the draws that look through the same camera at the same deck: the stars' cover (see PointLayerPass)
 * reads the picture the frame was drawn with.
 */
export class CloudPicture {
  /** Pixels of the picture, as a share of the drawing's, on each side. */
  static scale = 0.5
  private readonly scene = new Scene()
  private readonly marcher: Mesh<SphereGeometry, ShaderMaterial>
  private target?: WebGLRenderTarget
  /** What the picture was last drawn of (see stateOf), and what it is asked for now. */
  private drawn = new Float32Array(0)
  private drawnCount = -1
  private asked = new Float32Array(1024)
  private readonly view = new Vector4()
  private readonly scissor = new Vector4()
  private readonly clearColour = new Color()

  constructor(private readonly shell: Mesh<SphereGeometry, ShaderMaterial>, readonly march: ShaderMaterial) {
    this.marcher = new Mesh(shell.geometry, march)
    this.marcher.frustumCulled = false
    this.marcher.matrixAutoUpdate = false
    this.scene.add(this.marcher)
    this.scene.matrixAutoUpdate = false
    // How a measurement finds it (see forget).
    shell.userData.cloudPicture = this
    shell.onBeforeRender = (renderer, _scene, camera, _geometry, material) => {
      // Drawn with something else than its own material (a pass that overrides them all), the shell reads no picture.
      if (material === shell.material) this.draw(renderer, camera)
    }
  }

  /** Whether the deck's fragments say their own depth (see CloudDepth): the march then writes it into the picture's. */
  set below(below: boolean) {
    CloudDepth.below(this.march, below)
    CloudDepth.below(this.shell.material, below)
    this.march.depthTest = this.march.depthWrite = below
    this.march.depthFunc = below ? AlwaysDepth : LessEqualDepth
  }

  private draw(renderer: WebGLRenderer, camera: Camera): void {
    const drawing = renderer.getRenderTarget()
    renderer.getCurrentViewport(this.view)
    const scissored = drawing ? drawing.scissorTest : renderer.getScissorTest()
    if (drawing) this.scissor.copy(drawing.scissor)
    else renderer.getScissor(this.scissor).multiplyScalar(renderer.getPixelRatio())
    const width = Math.max(1, Math.ceil(this.view.z * CloudPicture.scale)), height = Math.max(1, Math.ceil(this.view.w * CloudPicture.scale))
    const uniforms = this.shell.material.uniforms
    uniforms.pictureView.value.copy(this.view)
    const count = this.stateOf(camera, scissored)
    const target = this.target
    if (target && target.width >= width && target.height >= height && count === this.drawnCount && CloudPicture.same(this.asked, this.drawn, count)) return
    if (!target) {
      this.target = new WebGLRenderTarget(width, height, { type: HalfFloatType, depthBuffer: true })
      this.target.depthTexture = new DepthTexture(width, height)
      this.target.depthTexture.minFilter = this.target.depthTexture.magFilter = NearestFilter
      uniforms.cloudPicture.value = this.target.texture
      uniforms.cloudDepth.value = this.target.depthTexture
    } else if (target.width !== width || target.height !== height) target.setSize(width, height)
    const picture = this.target!
    picture.scissorTest = scissored
    if (scissored) {
      // The part of the view that is asked for, and a pixel round it for what is read between two.
      const kx = width / this.view.z, ky = height / this.view.w
      const x0 = Math.max(0, Math.floor((this.scissor.x - this.view.x) * kx) - 1), y0 = Math.max(0, Math.floor((this.scissor.y - this.view.y) * ky) - 1)
      const x1 = Math.min(width, Math.ceil((this.scissor.x + this.scissor.z - this.view.x) * kx) + 1)
      const y1 = Math.min(height, Math.ceil((this.scissor.y + this.scissor.w - this.view.y) * ky) + 1)
      picture.scissor.set(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0))
    }
    // The shell's place in the world, into `matrix`: three works the world's out again from it.
    this.marcher.matrix.copy(this.shell.matrixWorld)
    this.marcher.matrixWorldNeedsUpdate = true
    const face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel()
    const autoClear = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate
    const alpha = renderer.getClearAlpha()
    renderer.getClearColor(this.clearColour)
    renderer.autoClear = false
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(picture)
    renderer.setClearColor(0x000000, 0)
    renderer.clear(true, true, false)
    renderer.render(this.scene, camera)
    renderer.setClearColor(this.clearColour, alpha)
    renderer.autoClear = autoClear
    renderer.shadowMap.autoUpdate = shadows
    renderer.setRenderTarget(drawing, face, level)
    if (this.drawn.length !== this.asked.length) this.drawn = new Float32Array(this.asked.length)
    this.drawn.set(this.asked)
    this.drawnCount = count
  }

  /**
   * Writes into `asked` everything the picture depends on, and says how many numbers that is: the camera, the shell's place, the part of
   * the view asked for, and every number the march is given. Compared with what the picture was drawn of, rather than counting on every
   * setter of a uniform to say it changed something: the uniforms are public, and set from several places.
   */
  private stateOf(camera: Camera, scissored: boolean): number {
    let n = 0
    const put = (value: number) => {
      if (n >= this.asked.length) {
        const longer = new Float32Array(this.asked.length * 2)
        longer.set(this.asked)
        this.asked = longer
      }
      this.asked[n++] = value
    }
    const putAll = (values: ArrayLike<number>) => { for (let i = 0; i < values.length; i++) put(values[i]) }
    const putValue = (value: unknown) => {
      if (typeof value === "number") put(value)
      else if (value instanceof Vector3) { put(value.x); put(value.y); put(value.z) }
      else if (value instanceof Color) { put(value.r); put(value.g); put(value.b) }
      else if (value instanceof Float32Array) putAll(value)
      else if (Array.isArray(value)) value.forEach(putValue)
    }
    putAll(camera.projectionMatrix.elements)
    putAll(camera.matrixWorld.elements)
    putAll(this.shell.matrixWorld.elements)
    put(this.march.defines?.CLOUDS_BELOW_EYE !== undefined ? 1 : 0)
    put(scissored ? 1 : 0)
    if (scissored) { put(this.scissor.x - this.view.x); put(this.scissor.y - this.view.y); put(this.scissor.z / this.view.z); put(this.scissor.w / this.view.w) }
    for (const uniform of Object.values(this.march.uniforms)) putValue(uniform.value)
    return n
  }

  /** Has the picture drawn again whatever it holds: what times the march itself on a still frame drawn again and again, which would
   * otherwise keep its picture (see scripts/perf/gpu-breakdown.mjs). */
  forget(): void {
    this.drawnCount = -1
  }

  private static same(a: Float32Array, b: Float32Array, count: number): boolean {
    for (let i = 0; i < count; i++) if (a[i] !== b[i]) return false
    return true
  }

  dispose(): void {
    this.target?.depthTexture?.dispose()
    this.target?.dispose()
    this.march.dispose()
  }
}

/** Generate a namespaced transmission function using exactly the displayed density field.
 * A finite distance stops sampling at a phenomenon; clouds behind it cannot hide it.
 */
export function cloudTransmissionShader(prefix: string): string {
  const definitions = FRAGMENT.slice(0, FRAGMENT.indexOf("// What only the drawn deck needs"))
    .replace("varying vec3 vCloudDirection;", "")
  const body = `
float transmissionAt(vec3 dir, float distanceM) {
  vec2 outer = roots(dir.y, baseM + thicknessM);
  float start = max(0.0, outer.x), end = outer.y;
  if (end <= start) return 1.0;
  vec2 inner = roots(dir.y, baseM);
  if (inner.x <= inner.y) {
    if (start >= inner.x && start < inner.y) start = inner.y;
    else if (inner.x > start) end = min(end, inner.x);
  }
  vec2 ground = roots(dir.y, 0.0);
  if (ground.x <= ground.y && ground.x >= 0.0) end = min(end, ground.x);
  vec2 localInterval = clipLocal(dir, vec2(start, end));
  start = localInterval.x; end = localInterval.y;
  end = min(end, min(distanceM, start + 18000.0));
  if (end <= start) return 1.0;
  float ds = (end - start) / 48.0;
  float transmission = 1.0;
  for (int i = 0; i < 48; i++) {
    transmission *= exp(-densityAt(dir * (start + (float(i) + 0.5) * ds)) * ds * 0.006);
    if (transmission < 0.015) return 0.0;
  }
  return transmission;
}`
  const names = /\b(noiseMap|sunDir|sunColor|ambientColor|hazeColor|offsetM|seedOffset|localCenter|localSize|localRotation|lens|lensPlates|baseM|thicknessM|eyeM|coverage|sizeM|density|darkness|flatness|SLICE|MAX_HOLES|holeCount|holeCenter|holeSize|holeRotation|R|roots|altitude|coverageThreshold|localCoords|ellipsoidRadius|clipLocal|densityAt|transmissionAt)\b/g
  return (definitions + body).replace(names, name => prefix + name)
}

/** A real metre-based density volume displayed on an observer-centred proxy shell.
 * The proxy is only a rasterization surface: ray/shell intersections set the cloud distance.
 */
export class VolumetricCloudLayer {
  /** The shader's BEAM_OPACITY and CLOUD_ASYMMETRY (see beamsPatch). */
  static readonly BEAM_OPACITY = 5
  static readonly CLOUD_ASYMMETRY = 0.85
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>
  readonly uniforms

  constructor(texture: Data3DTexture, radius: number) {
    this.uniforms = {
      noiseMap: { value: texture },
      sunDir: { value: new Vector3(0, 1, 0) }, sunColor: { value: new Color(1, 1, 1) },
      ambientColor: { value: new Color(0.4, 0.45, 0.5) }, hazeColor: { value: new Color(0.5, 0.6, 0.7) },
      offsetM: { value: new Vector3() }, seedOffset: { value: new Vector3() },
      localCenter: { value: new Vector3() }, localSize: { value: new Vector3() }, localRotation: { value: 0 },
      lens: { value: 0 }, lensPlates: { value: 1 },
      holeCount: { value: 0 },
      holeCenter: { value: Array.from({ length: MAX_HOLES }, () => new Vector3()) },
      holeSize: { value: Array.from({ length: MAX_HOLES }, () => new Vector3()) },
      holeRotation: { value: new Array<number>(MAX_HOLES).fill(0) },
      baseM: { value: 1000 }, thicknessM: { value: 650 }, eyeM: { value: 1.6 },
      coverage: { value: 0.5 }, sizeM: { value: 1400 }, density: { value: 1 }, darkness: { value: 0 }, flatness: { value: 0 },
      belowColor: { value: new Color(0, 0, 0) },
      townsRatio: { value: new Float32Array(LightPollutionAround.AZIMUTHS * LightPollutionAround.RADII_M.length).fill(1) },
      lightCount: { value: 0 },
      lightOrigin: { value: Array.from({ length: MAX_CLOUD_LIGHTS }, () => new Vector3()) },
      lightAxis: { value: Array.from({ length: MAX_CLOUD_LIGHTS }, () => new Vector3(0, 1, 0)) },
      lightSharpness: { value: new Array<number>(MAX_CLOUD_LIGHTS).fill(1) },
      lightIntensity: { value: Array.from({ length: MAX_CLOUD_LIGHTS }, () => new Vector3()) }
    }
    // The march is drawn apart, into a small picture the shell lays over the scene (see CloudPicture).
    const march = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      blending: NoBlending, depthWrite: false, depthTest: false, side: BackSide })
    const material = new ShaderMaterial({
      uniforms: { cloudPicture: { value: null }, cloudDepth: { value: null }, pictureView: { value: new Vector4(0, 0, 1, 1) } },
      vertexShader: VERTEX, fragmentShader: PICTURE_FRAGMENT, transparent: true, depthWrite: false, depthTest: true, side: BackSide })
    this.mesh = new Mesh(new SphereGeometry(radius, 32, 16), material)
    this.mesh.frustumCulled = false
    this.picture = new CloudPicture(this.mesh, march)
  }

  private readonly picture: CloudPicture

  /** `instance` makes this deck one individual cloud of `layer`'s field; `holes` are the individual
   * clouds a LAYER's deck leaves room for, each drawn by a deck of its own. */
  update(layer: CloudLayer, eyeM: number, instance?: CloudInstance, holes: readonly CloudInstance[] = []): void {
    const u = this.uniforms
    u.localSize.value.set(instance?.widthM ?? 0, instance?.thicknessM ?? 0, instance?.depthM ?? 0)
    this.center.set(instance?.eastM ?? 0, instance ? instance.baseM + instance.thicknessM / 2 : 0, -(instance?.northM ?? 0))
    this.stands = instance !== undefined && cloudInstanceStands(instance)
    u.localRotation.value = (instance?.rotationDeg ?? 0) * Math.PI / 180
    u.lens.value = instance?.form === "lenticular" ? 1 : 0
    u.lensPlates.value = Math.max(1, Math.min(MAX_LENTICULAR_PLATES, Math.round(instance?.plates ?? 1)))
    u.holeCount.value = Math.min(MAX_HOLES, holes.length)
    holes.slice(0, MAX_HOLES).forEach((hole, i) => {
      this.holeCenters[i].set(hole.eastM, hole.baseM + hole.thicknessM / 2, -hole.northM)
      this.holeStands[i] = cloudInstanceStands(hole)
      u.holeSize.value[i].set(hole.widthM, hole.thicknessM, hole.depthM)
      u.holeRotation.value[i] = hole.rotationDeg * Math.PI / 180
    })
    this.placeStanding()
    u.baseM.value = Math.max(0, layer.baseM)
    u.thicknessM.value = Math.max(10, layer.thicknessM)
    u.coverage.value = Math.max(0, Math.min(1, layer.coverage))
    u.sizeM.value = Math.max(50, layer.sizeM)
    u.density.value = Math.max(0, Math.min(2, layer.density))
    u.darkness.value = Math.max(0, Math.min(1, layer.darkness ?? 0))
    u.eyeM.value = Math.max(0.1, eyeM)
    u.flatness.value = layer.type === "stratus" ? 1 : layer.type === "stratocumulus" ? 0.45 : 0
    const seed = cloudSeed(layer)
    u.seedOffset.value.set((seed % 97) / 97, (seed % 61) / 61, (seed % 37) / 37)
    // An individual cloud stands whatever its layer's cover, nought included.
    this.mesh.visible = u.density.value > 0 && (instance !== undefined || u.coverage.value > 0)
    this.picture.below = layer.baseM < eyeM
  }

  /**
   * Moves the deck's field with its layer's wind: `x`, `z`, how far the wind has carried it since time zero, in metres. A cloud that stands
   * (a lenticular, see CloudForm) is not carried: it is placed in the field as far back as the field went forward, and stays where it is.
   */
  setOffset(x: number, z: number): void {
    this.uniforms.offsetM.value.set(x, 0, z)
    this.placeStanding()
  }

  /** The centres of this deck's cloud and of its holes, in the field, those that stand moved back by what the wind has carried the field. */
  private placeStanding(): void {
    const u = this.uniforms, offset = u.offsetM.value
    u.localCenter.value.copy(this.center)
    if (this.stands) u.localCenter.value.add(offset)
    for (let i = 0; i < u.holeCount.value; i++) {
      u.holeCenter.value[i].copy(this.holeCenters[i])
      if (this.holeStands[i]) u.holeCenter.value[i].add(offset)
    }
  }

  /** Where this deck's own cloud is centred at time zero (see placeStanding), and whether it stands. */
  private readonly center = new Vector3()
  private stands = false
  private readonly holeCenters = Array.from({ length: MAX_HOLES }, () => new Vector3())
  private readonly holeStands = new Array<boolean>(MAX_HOLES).fill(false)

  /**
   * Lights the deck from below with `lights` (see CloudLight), seen from `eye`: the first MAX_CLOUD_LIGHTS, each as bright as what the
   * clouds under this deck's base let through of it. None turns the lighting off, which costs nothing then.
   */
  setLights(lights: readonly CloudLight[], eye: { x: number, y: number, z: number }): void {
    const u = this.uniforms
    const shown = lights.slice(0, MAX_CLOUD_LIGHTS)
    u.lightCount.value = shown.length
    shown.forEach((light, i) => {
      u.lightOrigin.value[i].set(light.x - eye.x, light.y - eye.y, light.z - eye.z)
      u.lightAxis.value[i].set(light.axis.x, light.axis.y, light.axis.z).normalize()
      u.lightSharpness.value[i] = 4 * Math.LN2 / Math.max(1e-6, light.fwhmRad) ** 2
      const through = light.throughCloudsBelow?.(u.baseM.value) ?? 1
      u.lightIntensity.value[i].set(light.rgb[0] * through, light.rgb[1] * through, light.rgb[2] * through)
    })
  }

  /**
   * The CPU twin of beamsPatch in the shader, for the tests: what the base of the deck sends back of `lights` towards the eye along
   * `direction` (a unit vector from the eye), a luminance per channel in the scene's light.
   */
  beamsPatchAt(direction: { x: number, y: number, z: number }): [number, number, number] {
    const u = this.uniforms
    const R = CLOUD_EARTH_RADIUS_M, eyeM = u.eyeM.value, baseM = u.baseM.value
    const altitude = (p: { x: number, y: number, z: number }) => {
      const y = eyeM + p.y
      const delta = 2 * R * y + p.x ** 2 + y ** 2 + p.z ** 2
      return delta / (Math.sqrt(R * R + delta) + R)
    }
    const light: [number, number, number] = [0, 0, 0]
    // The ray's crossing of the base, as the shader's roots finds it.
    const b = (R + eyeM) * direction.y
    const c = (eyeM - baseM) * (2 * R + eyeM + baseM)
    const discriminant = b * b - c
    if (discriminant < 0) return light
    const q = -b - (b >= 0 ? 1 : -1) * Math.sqrt(discriminant)
    const other = Math.abs(q) < 0.0001 ? 0 : c / q
    const near = Math.min(q, other), far = Math.max(q, other)
    const toBase = near > 0 ? near : far
    if (toBase <= 0) return light
    const seen = { x: direction.x * toBase, y: direction.y * toBase, z: direction.z * toBase }
    const reduced = 0.006 * VolumetricCloudLayer.BEAM_OPACITY * u.density.value * (1 - VolumetricCloudLayer.CLOUD_ASYMMETRY)
    if (reduced <= 0) return light
    const z0 = 1 / reduced
    const albedo = reduced * u.thicknessM.value / (4 / 3 + reduced * u.thicknessM.value)
    for (let k = 0; k < u.lightCount.value; k++) {
      const a = u.lightAxis.value[k], o = u.lightOrigin.value[k]
      if (a.y < 0.02) continue
      const at = (s: number) => ({ x: o.x + a.x * s, y: o.y + a.y * s, z: o.z + a.z * s })
      let along = (baseM - altitude(o)) / a.y
      if (along <= 0) continue
      along += (baseM - altitude(at(along))) / a.y
      const hit = at(along)
      const spread2 = z0 * z0 + along * along / u.lightSharpness.value[k]
      const rho2 = (seen.x - hit.x) ** 2 + (seen.y - hit.y) ** 2 + (seen.z - hit.z) ** 2
      const back = Math.sqrt(spread2) / (2 * Math.PI * (spread2 + rho2) ** 1.5)
      const factor = albedo * back / u.lightSharpness.value[k]
      const intensity = u.lightIntensity.value[k]
      light[0] += intensity.x * factor
      light[1] += intensity.y * factor
      light[2] += intensity.z * factor
    }
    return light
  }

  /** The shader's own coverageThreshold. */
  static thresholdFor(coverage: number): number {
    const c = Math.min(0.999, Math.max(0.001, coverage))
    return 0.564 - 0.2516 * (Math.sqrt(3) / Math.PI) * Math.log(c / (1 - c))
  }

  /** CPU twin of densityAt, for celestial light transmission (not colour/shadow shading). */
  densityAt(point: { x: number; y: number; z: number }): number {
    const u = this.uniforms
    const smooth = (a: number, b: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
      return t * t * (3 - 2 * t)
    }
    const mix = (a: number, b: number, t: number) => a + (b - a) * t
    const y = u.eyeM.value + point.y
    const delta = 2 * CLOUD_EARTH_RADIUS_M * y + point.x ** 2 + y ** 2 + point.z ** 2
    const altitude = delta / (Math.sqrt(CLOUD_EARTH_RADIUS_M ** 2 + delta) + CLOUD_EARTH_RADIUS_M)
    const h = (altitude - u.baseM.value) / u.thicknessM.value
    const local = u.localSize.value.x > 0
    if (h <= 0 || h >= 1 || (u.coverage.value <= 0 && !local)) return 0
    const localCoords = (center: Vector3, size: Vector3, rotation: number): [number, number, number] => {
      const x = point.x + u.offsetM.value.x - center.x
      const z = point.z + u.offsetM.value.z - center.z
      const c = Math.cos(rotation), s = Math.sin(rotation)
      return [(c * x - s * z) / (size.x * 0.5), (altitude - center.y) / (size.y * 0.5), (s * x + c * z) / (size.z * 0.5)]
    }
    const ellipsoidRadius = (center: Vector3, size: Vector3, rotation: number): number => Math.hypot(...localCoords(center, size, rotation))
    const radius = local ? ellipsoidRadius(u.localCenter.value, u.localSize.value, u.localRotation.value) : 0
    if (radius > 1.3) return 0
    const uv = [point.x, point.y, point.z].map((v, i) =>
      (v + u.offsetM.value.getComponent(i)) / (u.sizeM.value * 4) + u.seedOffset.value.getComponent(i))
    const data = u.noiseMap.value.image.data as Uint8Array
    const sample = (x: number, y: number, z: number) => {
      const xyz = [x, y, z].map(v => ((v % 1 + 1) % 1) * NOISE_SIZE - 0.5)
      const ints = xyz.map(Math.floor), f = xyz.map((v, i) => v - ints[i])
      let result = 0
      for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const ix = (ints[0] + dx + NOISE_SIZE) % NOISE_SIZE
        const iy = (ints[1] + dy + NOISE_SIZE) % NOISE_SIZE
        const iz = (ints[2] + dz + NOISE_SIZE) % NOISE_SIZE
        result += data[ix + NOISE_SIZE * (iy + NOISE_SIZE * iz)] / 255 *
          (dx ? f[0] : 1 - f[0]) * (dy ? f[1] : 1 - f[1]) * (dz ? f[2] : 1 - f[2])
      }
      return result
    }
    const warpUV = [uv[0] * 0.173, WEATHER_SLICE, uv[2] * 0.173]
    uv[0] += (sample(warpUV[0] + 0.13, warpUV[1] + 0.27, warpUV[2] + 0.41) - 0.5) * 1.3
    uv[2] += (sample(warpUV[0] + 0.67, warpUV[1] + 0.53, warpUV[2] + 0.19) - 0.5) * 1.3
    const ox = (uv[0] * 0.731 + uv[2] * 0.682) * 1.371
    const oz = (-uv[0] * 0.682 + uv[2] * 0.731) * 1.371
    let weather = smooth(0.2, 0.8, sample(uv[0], WEATHER_SLICE, uv[2]) * 0.65 + sample(ox, WEATHER_SLICE + 0.37, oz) * 0.35)
    const distant = smooth(8000, 40000, Math.hypot(point.x, point.y, point.z))
    const billow = mix(sample(uv[0] * 2, uv[1] * 3, uv[2] * 2), 0.5, distant)
    const detail = mix(sample(uv[0] * 7, uv[1] * 7, uv[2] * 7), 0.5, distant)
    if (local && u.lens.value > 0.5) {
      const [qx, qy, qz] = localCoords(u.localCenter.value, u.localSize.value, u.localRotation.value)
      const plates = u.lensPlates.value
      const slot = Math.min(plates - 0.0001, Math.max(0, (qy * 0.5 + 0.5) * plates))
      const k = Math.floor(slot)
      const half = plates > 1.5 ? 0.35 : 0.5
      const y = (slot - k - 0.5) / half
      const reach = Math.sqrt(Math.max(0.05, 1 - Math.abs((k + 0.5) / plates * 2 - 1) ** 0.6667))
      const r = Math.sqrt((qx * qx + qz * qz) / (reach * reach) + Math.min(Math.abs(y), 1.5) ** 0.6667) + (detail - 0.5) * 0.04
      const shape = 1 - smooth(0.9, 1, r)
      if (shape < 0.001) return 0
      const lamina = sample(uv[0] * 0.25, 0.5 + qy * 1.6 * plates, uv[2] * 0.25)
      return shape * (0.55 + 0.9 * lamina) * u.density.value
    }
    let threshold = VolumetricCloudLayer.thresholdFor(u.coverage.value)
    let carve = 1, core = 0
    if (local) {
      const r = radius + (billow - 0.5) * 0.18
      core = 1 - smooth(0.35, 1, r)
      carve = 1 - smooth(0.85, 1.15, r)
      weather = mix(weather, 1, core)
      threshold = Math.min(threshold, VolumetricCloudLayer.thresholdFor(0.5))
    }
    for (let i = 0; i < u.holeCount.value; i++) {
      carve *= smooth(0.85, 1.15, ellipsoidRadius(u.holeCenter.value[i], u.holeSize.value[i], u.holeRotation.value[i]) + (billow - 0.5) * 0.18)
    }
    if (carve < 0.001) return 0
    const dome = (1 - u.flatness.value) * 0.3 * h * h
    let mask = smooth(threshold - 0.1 + dome, threshold + 0.1 + dome, weather + (billow - 0.5) * 0.12 * h)
    mask = mix(mask, 1, smooth(0.92, 1, u.coverage.value))
    mask = mix(mask, Math.max(u.coverage.value, core), distant)
    if (mask < 0.001) return 0
    const top = mix(0.45 + 0.55 * billow, 0.96, u.flatness.value)
    const profile = smooth(0, 0.09, h) * (1 - smooth(top - 0.22, top, h))
    const erosion = mix(Math.max(0, mask - (1 - billow) * 0.38 - (1 - detail) * 0.1), mask * 0.8, u.flatness.value)
    const fade = mix(1 - distant, 1, smooth(0.5, 0.92, u.coverage.value))
    return profile * erosion * u.density.value * carve * fade
  }

  transmissionAt(direction: { x: number; y: number; z: number }, distanceM = Infinity): number {
    const u = this.uniforms
    const interval = cloudRayInterval(direction.y, u.eyeM.value, u.baseM.value, u.thicknessM.value)
    if (!interval) return 1
    let [start, far] = interval
    if (u.localSize.value.x > 0) {
      const center = u.localCenter.value.clone().sub(u.offsetM.value)
      center.y -= u.eyeM.value + (center.x ** 2 + center.z ** 2) / (2 * CLOUD_EARTH_RADIUS_M)
      const radius = u.localSize.value.length() * 0.5 + 25
      const b = direction.x * center.x + direction.y * center.y + direction.z * center.z
      const d = b * b - center.lengthSq() + radius * radius
      if (d < 0) return 1
      start = Math.max(start, b - Math.sqrt(d))
      far = Math.min(far, b + Math.sqrt(d))
    }
    const end = Math.min(far, distanceM, start + 18000)
    if (end <= start) return 1
    const ds = (end - start) / 48
    let transmission = 1
    for (let i = 0; i < 48; i++) {
      const d = start + (i + 0.5) * ds
      transmission *= Math.exp(-this.densityAt({ x: direction.x * d, y: direction.y * d, z: direction.z * d }) * ds * 0.006)
      // As the drawn deck: past this, all cloud.
      if (transmission < 0.015) return 0
    }
    return transmission
  }

  dispose(): void {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.picture.dispose()
  }
}
