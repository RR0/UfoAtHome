import { DepthBuffer } from "./DepthBuffer.js"
import { AlwaysDepth, BackSide, Color, Data3DTexture, DepthTexture, HalfFloatType, LinearFilter, Mesh, NearestFilter, NoBlending, RedFormat,
  RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Vector3, Vector4, WebGLRenderTarget } from "three"
import type { Camera, WebGLRenderer } from "three"
import type { CloudInstance, CloudLayer } from "../engine/model/CloudLayer.js"
import { cloudInstanceStands, MAX_LENTICULAR_PLATES } from "../engine/model/CloudLayer.js"
import { LightPollutionAround } from "../engine/atmosphere/LightPollutionAround.js"

export const CLOUD_EARTH_RADIUS_M = 6371000
export const CLOUD_AIR_LENGTH_M = 55000
const NOISE_SIZE = 64
const EXTINCTION_PER_M = 0.03
const DIRECT_SAMPLES = 48
// At this optical depth even the direct solar beam (~1.6e9 cd/m²) contributes less
// than 0.00003 cd/m². Accumulate depth, with a single exponential at the end.
const DIRECT_DEPTH_LIMIT = 32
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
  // One pair of interpolated lattice values serves a whole run along x. Reuse
  // the right endpoint as the next left one, including the periodic seam.
  const row = new Float64Array(NOISE_SIZE)
  const octaves = NOISE_OCTAVES.map(([period, weight]) => {
    const span = NOISE_SIZE / period
    const blend = Float64Array.from({ length: span }, (_, i) => smooth(i / span))
    return { period, weight, span, blend }
  })
  let out = 0
  for (let z = 0; z < NOISE_SIZE; z++) for (let y = 0; y < NOISE_SIZE; y++) {
    row.fill(0)
    for (const { period, weight, span, blend } of octaves) {
      let column = 0
      const iy = Math.floor(y / span), iz = Math.floor(z / span)
      const fy = blend[y % span], fz = blend[z % span]
      let left = 0
      for (let x = 0; x <= period; x++) {
        const near = hash(x, iy, iz, period) * (1 - fy) + hash(x, iy + 1, iz, period) * fy
        const far = hash(x, iy, iz + 1, period) * (1 - fy) + hash(x, iy + 1, iz + 1, period) * fy
        const right = near * (1 - fz) + far * fz
        if (x > 0) for (let i = 0; i < span; i++) {
          row[column++] += (left * (1 - blend[i]) + right * blend[i]) * weight
        }
        left = right
      }
    }
    for (let x = 0; x < NOISE_SIZE; x++) bytes[out++] = Math.round(row[x] * 255)
  }
  return bytes
}

/** The detail noise's size, and the cells along it of each of its octaves, with its weight. */
const DETAIL_SIZE = 48
const DETAIL_OCTAVES: readonly (readonly [number, number])[] = [[3, 0.625], [6, 0.25], [12, 0.125]]
let cloudDetailBytes: Uint8Array | undefined

/**
 * The bytes of the noise the edges of a cloud are carved with: rounded bumps, one to a cell, at three sizes (a cellular noise, after
 * Worley; summed as Schneider's "Real-time Volumetric Cloudscapes of Horizon: Zero Dawn", 2015, sums them). 1 at the middle of a bump,
 * falling to 0 between bumps: what is kept of a cloud where it is high is a heap of round turrets, as convection makes them, and what is
 * kept where it is low, read the other way round, is the ragged shreds its base evaporates into. Periodic, and worked out once for the page.
 */
function buildCloudDetailBytes(): Uint8Array {
  const bytes = new Uint8Array(DETAIL_SIZE ** 3)
  const values = new Float32Array(DETAIL_SIZE ** 3)
  const hash = (x: number, y: number, z: number, salt: number): number => {
    let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(z + 1, 1274126177) ^ Math.imul(salt + 1, 2246822519)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  // A centre contributes only within one cell. Visit the voxels in that
  // box instead of looking up 27 periodic neighbours for every voxel.
  const nearest = new Float64Array(bytes.length)
  for (const [cells, weight] of DETAIL_OCTAVES) {
    nearest.fill(1)
    const span = DETAIL_SIZE / cells
    // Include a copy of the boundary cells across each periodic seam. Keep
    // the original single-precision offsets and sample at voxel centres.
    const centre = (x: number, y: number, z: number, axis: number) =>
      Math.fround(hash((x + cells) % cells, (y + cells) % cells, (z + cells) % cells, cells * 7 + axis))
    for (let iz = -1; iz <= cells; iz++) for (let iy = -1; iy <= cells; iy++) for (let ix = -1; ix <= cells; ix++) {
      const cx = ix + centre(ix, iy, iz, 0), cy = iy + centre(ix, iy, iz, 1), cz = iz + centre(ix, iy, iz, 2)
      const x0 = Math.ceil((cx - 1) * span - 0.5), y0 = Math.ceil((cy - 1) * span - 0.5), z0 = Math.ceil((cz - 1) * span - 0.5)
      const x1 = Math.min(DETAIL_SIZE, x0 + 2 * span), y1 = Math.min(DETAIL_SIZE, y0 + 2 * span), z1 = Math.min(DETAIL_SIZE, z0 + 2 * span)
      for (let z = Math.max(0, z0); z < z1; z++) for (let y = Math.max(0, y0); y < y1; y++) {
        const ry = cy - (y + 0.5) / span, rz = cz - (z + 0.5) / span
        if (ry * ry + rz * rz >= 1) continue
        const row = DETAIL_SIZE * (y + DETAIL_SIZE * z)
        for (let x = Math.max(0, x0); x < x1; x++) {
          const rx = cx - (x + 0.5) / span
          nearest[row + x] = Math.min(nearest[row + x], rx * rx + ry * ry + rz * rz)
        }
      }
    }
    for (let i = 0; i < values.length; i++) values[i] += (1 - Math.sqrt(nearest[i])) * weight
  }
  for (let i = 0; i < values.length; i++) bytes[i] = Math.round(Math.max(0, Math.min(1, values[i])) * 255)
  return bytes
}

/** The detail noise as a texture of one renderer, over the page's bytes (see buildCloudDetailBytes). */
export function createCloudDetail(): Data3DTexture {
  cloudDetailBytes ??= buildCloudDetailBytes()
  const texture = new Data3DTexture(cloudDetailBytes, DETAIL_SIZE, DETAIL_SIZE, DETAIL_SIZE)
  texture.format = RedFormat
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.needsUpdate = true
  return texture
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
export function cloudRayInterval(dy: number, eyeM: number, baseM: number, thicknessM: number, seaM = 0): [number, number] | undefined {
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
  const ground = roots(seaM)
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
// The rounded bumps a cloud's edges are carved with (see buildCloudDetailBytes).
uniform sampler3D detailMap;
uniform vec3 sunDir, sunColor, ambientColor, skyRadiance;
uniform vec3 offsetM, seedOffset;
uniform vec3 localCenter, localSize;
uniform float localRotation;
// An individual cloud shaped as a lens (see CloudForm), and how many plates it is stacked of.
uniform float lens, lensPlates;
// How far the two readings of the weather have slid against each other, see densityAt.
uniform float evolution;
// How thin the deck's clouds are, from 0, a low cumulus (a gram of water in two cubic metres, an edge crossed in tens of metres), to 1,
// a cloud of the middle levels (a third of that water, in colder air: an altocumulus lets the Sun's disc through its edges, and
// has no outline one could draw). See VolumetricCloudLayer.update.
uniform float thinness;
uniform float baseM, thicknessM, seaM, eyeM, coverage, sizeM, density, darkness, flatness;
// A lens keeps what it was drawn to take of a light, a fifth of a heaped cloud's at the same density: a thin veil of small drops, which the
// Sun is seen through.
const float LENS_DENSITY = 0.2;
// How far out of a frayed cloud its veil reaches, in the weather's own units (a quarter of a kilometre for a cloud of 1400 m), and how
// dense it is at the cloud's edge, as a fraction of the cloud: 1.5 per kilometre, a tenth of the sky hidden through a hundred metres of it.
const float GATHERING = 1.6;
const float VEIL_REACH = 0.25;
const float VEIL_DENSITY = 0.05;
const float FAR_GAP_MEAN = 0.0004;
const float FAR_GAP_SEEN = 0.0016;
// How far the bumps push a cloud's edge, in the weather's own units (a tenth is some 150 m of a field whose clouds are 1 400 m across), the
// larger and the finer; the most both can together; and the detail noise's mean.
const float CARVE = 0.30, CARVE_FINE = 0.16, CARVE_MOST = 0.23, DETAIL_MEAN = 0.485;
// Where this layer's own individual clouds stand: the field is carved out there, because each of
// them is drawn by a deck of its own, and drawing the field under it too would sum the two.
const int MAX_HOLES = 8;
uniform int holeCount;
uniform vec3 holeCenter[MAX_HOLES];
uniform vec3 holeSize[MAX_HOLES];
uniform float holeRotation[MAX_HOLES];
const float R = 6371000.0;
// What a cloud takes of a light, a metre, at a density of 1: a visibility of a hundred metres inside it. Water clouds measure 20 to 60 per
// kilometre (their liquid water, 0.2 to 0.4 g/m3 in drops of 10 micrometres across: 3 LWC / 2 rho r), which is what makes a cumulus a thing
// with a surface: its edge is crossed in tens of metres. At the 6 per kilometre this was drawn with, an edge faded over half a kilometre and
// every cloud was a wad of cotton wool.
const float EXTINCTION = ${EXTINCTION_PER_M};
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
// And again once a cloud took of a light what a real one does (see EXTINCTION), which made cloud of every thin edge a ray had gone
// through: half the sky at 0.664, a scale of 0.129, over three seeds (at the fit before, 55% covered 70%).
// And once more when the field was no longer levelled off at its ends (see weather in densityAt): half the sky at 0.680, a scale of
// 0.141, and under a tenth of the sky a tail of its own, thinner than a logistic's (0.7% of the sky at 1.15, where the line said 2%).
// And when its clouds were gathered (see GATHERING), over five seeds: half the sky at 0.693, a scale of 0.152, the line good down to 2%
// of the sky and its tail thinner under it (0.2% at 1.5).
float coverageThreshold(float coverage) {
  float c = clamp(coverage, 0.001, 0.999);
  float odds = log(c / (1.0 - c));
  return odds < -4.0 ? 1.301 - 0.089 * (odds + 4.0) : 0.693 - 0.152 * odds;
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
vec2 rootsFrom(float dy, float height, float along, float radiusSquared) {
  float b = (R + eyeM) * dy + along;
  float c = (eyeM - height) * (2.0 * R + eyeM + height) + radiusSquared;
  float d = b * b - c;
  if (d < 0.0) return vec2(1.0, -1.0);
  float q = -b - (b >= 0.0 ? 1.0 : -1.0) * sqrt(d);
  float other = abs(q) < 0.0001 ? 0.0 : c / q;
  return vec2(min(q, other), max(q, other));
}
vec2 roots(float dy, float height) {
  return rootsFrom(dy, height, 0.0, 0.0);
}
float altitude(vec3 p) {
  float y = eyeM + p.y;
  float delta = 2.0 * R * y + dot(vec3(p.x, y, p.z), vec3(p.x, y, p.z));
  return delta / (sqrt(max(0.0, R * R + delta)) + R);
}
vec2 clipLocalFrom(vec3 dir, vec2 interval, vec3 origin) {
  if (localSize.x <= 0.0) return interval;
  vec3 center = localCenter - offsetM - vec3(0.0, eyeM, 0.0);
  center.y -= dot(center.xz, center.xz) / (2.0 * R);
  center -= origin;
  float radius = length(localSize) * 0.5 + 25.0;
  float b = dot(dir, center);
  float d = b * b - dot(center, center) + radius * radius;
  if (d < 0.0) return vec2(1.0, -1.0);
  return vec2(max(interval.x, b - sqrt(d)), min(interval.y, b + sqrt(d)));
}
vec2 clipLocal(vec3 dir, vec2 interval) {
  return clipLocalFrom(dir, interval, vec3(0.0));
}
// An individual cloud (localSize set) is a piece of its layer's own field — the same noise at the
// same scale, seed and offset, under the same threshold — told apart from its neighbours by
// nothing but where it stands and how big it is: inside its ellipsoid the field is lifted to a
// full cloud, and past the rim it is nothing. The layer's deck carves the same rim out (see
// holeCenter), so the two meet without summing.
// fine: how the edges are carved, see carved below.
#ifdef PROCEDURAL_DECK
#define localSize vec3(0.0)
#define holeCount 0
#define lens 0.0
#endif
float densityAt(vec3 p, float fine, out float column) {
  column = 0.0;
  float alt = altitude(p);
  float h = (alt - baseM) / thicknessM;
  if (h <= 0.0 || h >= 1.0 || (coverage <= 0.0 && localSize.x <= 0.0)) return 0.0;
  float radius = localSize.x > 0.0 ? ellipsoidRadius(p, alt, localCenter, localSize, localRotation) : 0.0;
  if (radius > 1.3) return 0.0;
  vec3 uv = (p + offsetM) / (sizeM * 4.0) + seedOffset;
  // Independent scales and an oblique domain break the small texture's visible tiling.
  // Read at level 0 explicitly: the noise has no mipmaps, so this is what texture() returns, but
  // texture() takes screen-space derivatives, which are undefined inside the ray march's
  // early-exit loops. Direct3D (ANGLE, i.e. Chrome and Firefox on Windows) warns about it (X3595),
  // on a Windows machine that showed no deck but the cirrus, the one drawn without this loop.
  vec3 warpUV = vec3(uv.x * 0.173, SLICE, uv.z * 0.173);
  float patchy = textureLod(noiseMap, warpUV + vec3(0.13, 0.27, 0.41), 0.0).r;
  uv.x += (patchy - 0.5) * 1.3;
  float gathered = textureLod(noiseMap, warpUV + vec3(0.67, 0.53, 0.19), 0.0).r;
  uv.z += (gathered - 0.5) * 1.3;
  // A field of cloud does not only drift: its clouds grow, thin away and form again elsewhere, a cumulus within the eight minutes its
  // air takes to turn over (its size at three metres a second), a sheet over the best part of an hour. The weather is the sum of two readings of the noise:
  // slid against each other (evolution, how far in the field's own units, see VolumetricCloudLayer.setAge), each stays the pattern it
  // was while their sum becomes another, and once they have slid by a cloud's width no cloud is where one was. Each reading stays in the
  // slice the threshold is fitted to, so the cover stays the one stated; shared out by their weights, the slide carries the field nowhere.
  vec2 slide = evolution * vec2(0.6, 0.8);
  vec2 lagging = uv.xz - 0.65 * slide;
  uv.xz += 0.35 * slide;
  vec2 oblique = vec2(lagging.x * 0.731 + lagging.y * 0.682, -lagging.x * 0.682 + lagging.y * 0.731) * 1.371;
  // Not levelled off at its ends: a heaped cloud is as tall as the field is high over the threshold (see dome), and the masses of a
  // sparse deck are the field's very peaks. Levelled off at 1 (a smoothstep), each of those peaks was a plateau, and the cloud over it
  // a slab cut flat at one height with upright sides: seen from the side, far off, boxes. As steep as that smoothstep was at its middle.
  float weather = 0.5 + 2.5 * (
    textureLod(noiseMap, vec3(uv.x, SLICE, uv.z), 0.0).r * 0.65 +
    textureLod(noiseMap, vec3(oblique.x, SLICE + 0.37, oblique.y), 0.0).r * 0.35 - 0.5)
    // Clouds do not stand evenly over a country: they gather over some kilometres and leave as many clear, in clusters and streets
    // several clouds across, and come in every size from a shred to a bank (their numbers fall as a power of their size). The field
    // alone has one size and one spacing, and its sky was a pattern: it is raised and lowered over six times a cloud's width.
    + GATHERING * (gathered - 0.5);
  // A cumulus deck is seen until the Earth's curve takes it, a hundred and forty kilometres off for a base at 1500 m, and each cloud
  // of it stays a dozen pixels wide there. What goes under a pixel is the ground between one cloud and the next, seen ever more aslant:
  // its angle, the clouds' spacing times the deck's height above the eye over the square of the distance. The field stays itself while
  // that is a pixel or more (a milliradian), and is its mean cover where it is a fraction of one: there a picture of the field itself
  // is grain, each pixel a cloud's top, a base or a gap by chance.
  float span = max(abs(baseM + 0.5 * thicknessM - eyeM), 0.5 * thicknessM);
  float distant = 1.0 - smoothstep(FAR_GAP_MEAN, FAR_GAP_SEEN, sizeM * span / max(dot(p, p), 1.0));
  bool local = localSize.x > 0.0;
  float threshold = coverageThreshold(coverage);
  // A heaped cloud narrows as it rises: the threshold climbs with height, so the flat base is the
  // widest slice and each mass rounds into a dome whose flanks the billows break. With one weather
  // slice for every height and nothing else, each cloud was that slice extruded, walls as straight
  // as a column's. Layered types (flatness) keep their straight sides.
  float dome = (1.0 - flatness) * 0.3 * h * h;
  // Clear air, whatever the billows would add to the weather there (six hundredths at most): nothing more is read of it.
  // Round a cloud, the air it has mixed with: what is left of the edges it had and of the shreds it shed, drops evaporating in
  // air not quite saturated, thin enough to see the sky through and a few hundred metres deep. Not round every cloud alike: a turret
  // still growing has an edge as hard as a cauliflower's, a cloud that has stopped growing frays all round, and the two stand side by
  // side in one sky (patchy, the noise read several clouds across, tells which). Without it every cloud was one opaque thing
  // cut out of a clear sky, as in a drawing.
  float frayed = mix(mix(0.35, 1.0, smoothstep(0.25, 0.55, patchy)), 1.0, thinness) * (1.0 - distant);
  float reach = VEIL_REACH * frayed;
  // Over how much of the weather a cloud goes from nothing to itself: wider for a thin one.
  float edge = 0.10 + 0.15 * thinness;
  if (!local && coverage < 0.92 && distant <= 0.0 && weather + 0.06 + CARVE_MOST < threshold - edge - reach + dome) return 0.0;
  // Far off it is its mean, which it is mixed into: read only short of it.
  float billow = 0.5;
  // The billows turn over as the cloud does, twice as fast as it is replaced: read deeper into the noise as the time goes.
  if (distant < 1.0) billow = mix(textureLod(noiseMap, uv * vec3(2.0, 3.0, 2.0) + vec3(0.0, 1.5 * evolution, 0.0), 0.0).r, 0.5, distant);
  float detail = 0.5;
  // The edges, pushed out and in by rounded bumps at two sizes (a cellular noise, after Schneider 2015, and Fishypants' Cloudscape, MIT):
  // a cloud's outline is as rough at a hundred metres as at a kilometre (Lovejoy 1982 measured one fractal dimension, 1.35, from one
  // kilometre to a thousand), where the field alone is smooth under three hundred metres. High in the cloud its edge follows the bumps,
  // which heaps it of round turrets, as convection does; at its base it follows the hollows between them, which leaves it ragged. A sheet
  // (flatness) is pushed less: no convection heaps it. Added to the weather as the billows are, so what is pushed out is pushed in elsewhere
  // and the cover stays what it was. Not carved (fine 0): the shape alone, which is all the light crossing the cloud on its way to a sample
  // has to know of it. Widest (fine 2): pushed out everywhere by the most the bumps can, which is where a march looks for a cloud.
  float carved = 0.0, crest = 0.0;
  if (fine > 1.5) carved = CARVE_MOST;
  else if (fine > 0.5 && distant < 1.0 && lens < 0.5) {
    float amount = mix(1.0, 0.35, flatness) * (1.0 - distant);
    // The bumps rise through the cloud at the speed its air does (see VolumetricCloudLayer.setAge, whose evolution this is 3.3 times
    // of, in the bumps' own units): a cloud's outline boils, its turrets pushing up and new ones following from below, and the small
    // ones are gone within a minute where the cloud lasts eight. That is most of what one sees change of a cloud watched for two.
    vec3 q = (p + offsetM) / (sizeM * 1.2) + seedOffset.zxy - vec3(0.0, 3.3 * evolution, 0.0);
    float turrets = smoothstep(0.04, 0.30, h) * 2.0 - 1.0;
    float bumps = (textureLod(detailMap, q, 0.0).r - DETAIL_MEAN) * turrets;
    // The finer ones only where a pixel can show them: further, they are their mean.
    float near = 1.0 - smoothstep(3000.0, 12000.0, length(p));
    float fineBumps = near > 0.0 ? (textureLod(detailMap, q * 4.7 + vec3(0.31, 0.57, 0.13), 0.0).r - DETAIL_MEAN) * turrets * near : 0.0;
    carved = (bumps * CARVE + fineBumps * CARVE_FINE) * amount;
    crest = (bumps * 0.5 + fineBumps * 0.2) * amount;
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
    return shape * (0.55 + 0.9 * lamina) * density * LENS_DENSITY;
  }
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
  float over = weather + (billow - 0.5) * 0.12 * h + carved - threshold - dome;
  float mask = smoothstep(-edge, edge, over);
  mask = mix(mask, 1.0, smoothstep(0.92, 1.0, coverage));
  mask = mix(mask, max(coverage, core), distant);
  float top = mix(0.45 + 0.55 * billow + crest, 0.96 + crest * 0.2, flatness);
  // Full cover fills the mask, but the water above each sample still varies.
  // Estimate its column from the same drifting field, billows and evolving edges
  // as the cloud itself. No extra texture reads. Unresolved variations fade away.
  float water = mix(0.5, weather, 1.0 - distant) + 1.5 * (billow - 0.5) + 3.0 * carved;
  column = max(0.0, top - h) * mix(0.2, 1.0, smoothstep(0.0, 1.0, water));
  float profile = smoothstep(0.0, 0.09, h) * (1.0 - smoothstep(top - 0.22, top, h));
  // Thinning outwards from the cloud's edge, and thinner the higher: a cloud's top is where it grows, and is hard.
  float veil = reach > 0.0 ? smoothstep(-edge - reach, 0.0, over) : 0.0;
  veil = VEIL_DENSITY * veil * veil * frayed * (1.0 - 0.6 * h) * profile * carve * mix(0.4, 1.0, h) * density;
  if (mask < 0.001) return veil;
  float erosion = mix(max(0.0, mask - (1.0 - billow) * 0.38), mask * 0.8, flatness);
  // Far off, where the deck is its mean: what stops a ray there is not a haze of droplets spread through the layer but whole clouds,
  // opaque ones, met by chance. Of clouds covering a fraction c of the sky and half their spacing across, a ray meets c of one for each
  // half spacing it crosses: that rate is the mean deck's extinction, and it gives a broken deck its real chance of showing the sky
  // between its clouds at the horizon (one in eight through thirty kilometres of a tenth of cover) where a mean of droplets hid it
  // whole, and the far clouds closing up into a band as they do. A deck closing up to overcast keeps its own: a ceiling has no gaps.
  float thin = mix(2.0 / (EXTINCTION * sizeM), 1.0, smoothstep(0.5, 0.92, coverage));
  float shape = profile * mix(erosion, mask * thin, distant) * carve;
  if (shape < 0.001) return veil;
  // A cloud is not thin air growing slowly thicker towards its middle, but neither is its edge a wall inside a haze: the dry air it
  // takes in dilutes its outer hundred metres or so, shreds of which no pixel resolves, and what one sees is an edge going from
  // see-through to opaque over that width. So its water rises slowly at first from the veil's, then fast. Its water grows with the height above its base, as that of air lifted and cooled does (the adiabatic liquid water content,
  // linear in the height): a cumulus is thin at its base and densest under its top. Far off, where the field is its mean, the mean is kept.
  float full = smoothstep(0.0, mix(0.5, 0.9, thinness), shape);
  float body = mix(full * mix(full, 1.0, thinness), shape, distant);
  return max(veil, body * mix(0.4, 1.0, h) * density * mix(1.0, 0.35, thinness));
}
float densityAt(vec3 p, float fine) {
  float unused;
  return densityAt(p, fine, unused);
}
float densityAt(vec3 p) { return densityAt(p, 1.0); }
// What only the drawn deck needs, not the phenomena's own reading of the field (see cloudTransmissionShader).
uniform mat4 projectionMatrix;
// The beams sent up at the deck from the ground (see CloudLight): where each leaves, relative to the eye, its axis, how sharp its profile is
// (4 ln 2 over its full width at half maximum squared, a Gaussian), and its peak intensity in the scene's light.
const int MAX_LIGHTS = 16;
uniform int lightCount;
uniform vec3 lightOrigin[MAX_LIGHTS];
uniform vec3 lightAxis[MAX_LIGHTS];
uniform float lightSharpness[MAX_LIGHTS];
uniform vec3 lightIntensity[MAX_LIGHTS];
// A cloud's droplets throw what they scatter forward (g of 0.85 for drops of ten micrometres).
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
  float reduced = EXTINCTION * density * (1.0 - CLOUD_ASYMMETRY);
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
// The long strides a ray's way through the deck is cut into, the most steps it takes in all, and the shortest step, metres (a third of
// what a cloud takes all of a light in: see EXTINCTION).
const int STRIDES = 40;
const int MARCH_STEPS = 120;
const float SHORT_STEP_M = 12.0;
void main() {
  vec3 dir = normalize(vCloudDirection);
  // Before any discard or divergent march: angular height of one cloud texel.
  float pixelRise = length(vec2(dFdx(dir.y), dFdy(dir.y)));
  vec2 outer = roots(dir.y, baseM + thicknessM);
  float start = max(0.0, outer.x), end = outer.y;
  if (end <= start) discard;
  vec2 inner = roots(dir.y, baseM);
  if (inner.x <= inner.y) {
    if (start >= inner.x && start < inner.y) start = inner.y;
    else if (inner.x > start) end = min(end, inner.x);
  }
  vec2 ground = roots(dir.y, seaM);
  if (ground.x <= ground.y && ground.x >= 0.0) end = min(end, ground.x);
  if (end <= start) discard;
  vec2 localInterval = clipLocal(dir, vec2(start, end));
  start = localInterval.x; end = localInterval.y;
  if (end <= start) discard;
  // To where the ray leaves the deck, however far: the clouds are drawn until the Earth's curve hides them, and the air between
  // (clearAir, below) is what takes them, as it does a real deck's. Stopped eighteen kilometres in, and thinned to nothing from eight,
  // the sky ended in a pale band without a cloud in it over the horizon.
  // Long strides through clear air, and short ones through cloud. A cloud's edge is crossed in tens of metres (see EXTINCTION), where
  // an even stride through eighteen kilometres of a deck seen aslant is four hundred: each cloud then began at one of fifty distances, and
  // the far ones came out in slices. A stride that finds cloud is taken again from where the one before stood, in steps short enough to
  // find the edge within a few pixels (four thousandths of the distance) and to cross it in a few steps; after a few of them in clear air,
  // the long strides again.
  // Seen from inside the deck the ray stays in it to the horizon: there the strides lengthen with the distance instead (a twenty-fifth
  // of it, under what a cloud measures in the picture), and what is left of them is spent near.
  float even = (end - start) / float(STRIDES);
  float stride = min(even, max(450.0, 0.04 * start));
  float transmission = 1.0;
  // How much of the picture the clouds are, which is less than what they stop where the air between has taken them (see clearAir).
  float kept = 0.0;
  vec3 radiance = vec3(0.0);
  float firstM = -1.0;
  vec3 beamPatch = lightCount > 0 ? beamsPatch(dir) : vec3(0.0);
  vec3 towns = belowColor * (belowColor.r > 0.0 ? townsUnder(dir) : 1.0);
  // Cloud droplets throw most of what they scatter forward: two Henyey-Greenstein lobes (g 0.6
  // forward, -0.3 back, 7:3), relative to an even scattering. Seen against the Sun, a cloud's
  // thin sunward edges shine (a silver lining) while its core, which the light must cross,
  // stays dark.
  float cosSun = dot(dir, sunDir);
  float phase = mix(0.64 / pow(1.36 - 1.2 * cosSun, 1.5), 0.91 / pow(1.09 + 0.6 * cosSun, 1.5), 0.3);
  // An unbroken, optically thick deck receives the beam on its horizontal
  // surface. Use this estimate for its underside, fading it out as the eye
  // rises into the layer. From above, keep the sunlit edges and shadows, as
  // for isolated masses and decks with explicit openings.
  float depth = EXTINCTION * density * thicknessM * mix(1.0, 0.35, thinness);
  float sheet = localSize.x > 0.0 || holeCount > 0 ? 0.0 :
    smoothstep(0.92, 1.0, coverage) * smoothstep(3.0, 10.0, depth)
    * (1.0 - smoothstep(baseM, baseM + 0.5 * thicknessM, eyeM));
  // At grazing incidence adjacent rays can cross the base hundreds of metres apart.
  // Differentiate the sphere intersection w.r.t. dir.y, including the Earth's curvature.
  // Average only unresolved variations of a continuous deck's illumination. Its silhouette,
  // optical depth, explicit openings and the air in front of it are still marched as before.
  float footprint = start * pixelRise / max(abs(dir.y + start / (R + eyeM)), 1e-5);
  float unresolved = smoothstep(0.05, 0.35, footprint / sizeM);
  float t = start;
  // Never retrace a stretch already sampled in short steps. At grazing angles half
  // a stride can exceed four such steps: backing up that far after each probe
  // would keep the ray at the base until it ran out of steps, leaving a clear band.
  float refinedUntil = start;
  bool inCloud = even <= SHORT_STEP_M;
  int clear = 0;
  for (int i = 0; i < MARCH_STEPS; i++) {
    if (t >= end) break;
    if (!inCloud) {
      if (densityAt(dir * (t + 0.5 * stride), 2.0) > 0.0) {
        inCloud = true;
        clear = 0;
        t = max(refinedUntil, t - 0.5 * stride);
      } else {
        t += stride;
        stride = min(even, max(450.0, 0.04 * t));
      }
      continue;
    }
    // A thin cloud has no edge to find within a few metres: its steps are as much longer as it is thinner.
    float ds = min(even, max(SHORT_STEP_M, t * 0.004) * (1.0 + 1.5 * thinness));
    vec3 p = dir * (t + 0.5 * ds);
    float column;
    float d = densityAt(p, 1.0, column);
    // Through a cloud's veil, which changes over hundreds of metres and not tens, steps three times as long.
    bool veiled = d > 0.001 && d <= VEIL_DENSITY;
    if (veiled) ds = min(even, 3.0 * ds);
    t += ds;
    if (d <= 0.001) {
      if (++clear >= 4 && even > SHORT_STEP_M) {
        refinedUntil = t;
        inCloud = false;
        stride = min(even, max(450.0, 0.04 * t));
      }
      continue;
    }
    clear = 0;
    if (firstM < 0.0) firstM = max(0.0, t - 0.5 * ds);
    float h = clamp((altitude(p) - baseM) / thicknessM, 0.0, 1.0);
    // Whether the Sun is above this sample's own horizon, which dips with its height: sunColor is
    // not scaled by the Sun's altitude (see LayeredCloudSystem.sunVisibility, its CPU twin), so a
    // cloud keeps its sunset light a little after the ground has lost it, and loses it at night.
    vec3 up = normalize(vec3(p.x, R + eyeM + p.y, p.z));
    float dip = sqrt(2.0 * max(0.0, altitude(p)) / R);
    float sunUp = smoothstep(-dip - 0.0147, -dip + 0.0052, dot(sunDir, up));
    // The sky's own light on the sample, a fraction of the Sun's, and less of it the deeper under the cloud's top: what comes down through
    // a cloud is what a layer that scatters without absorbing lets through of a diffuse light, 1 / (1 + 3/4 (1 - g) tau) (two streams; g, how
    // far forward a drop scatters, 0.85), taking the cloud above the sample as dense as it is here. The top of a cloud takes the whole sky,
    // its base what its own depth lets down to it, which is why a base is grey.
    float above = d * EXTINCTION * thicknessM * (1.0 - h);
    vec3 skylight = ambientColor * (0.16 + 0.34 / (1.0 + 0.1125 * above));
    // How much the light reaching the sample through the cloud (the march towards the Sun or the Moon below) can change it: at most
    // this, between a sample in full light and one in the cloud's full shade. Under a Moon or none, where the sky's own light and the
    // towns' make the cloud, it is a few thousandths of what the cloud shows, and the march (five readings of the field for each of the
    // ray's samples) is spent on nothing the eye can see: under a hundredth of the rest, the middle
    // of that span is taken, wrong by at most half that hundredth. Under the Sun the march is always made.
    vec3 direct = sunColor * sunUp * (0.5 * phase + 0.67);
    vec3 shown = skylight * mix(1.0, 0.32, darkness) + towns;
    float sunDepth = 2.0 / EXTINCTION;
    // A veil stops next to nothing. A closed sheet uses the column below
    // instead of the five probes, which cannot reach its top at low Sun.
    if (sheet == 1.0 || veiled) sunDepth = 0.0;
    else if (dot(direct, vec3(0.2126, 0.7152, 0.0722)) > 0.01 * dot(shown, vec3(0.2126, 0.7152, 0.0722))) {
      // What the cloud holds between the sample and the Sun: five steps, each twice the one before, to one and a half times the cloud's
      // thickness, the two nearest read with the cloud's bumps (what shades a hollow between two of them is the bump beside it), the
      // others of the shape alone. A lens is lit through its width, not its height: a low Sun crosses kilometres of it to reach
      // its core, which is why its thick middle stays dark at sunset while its thin rim glows.
      float reach = lens > 0.5 ? max(thicknessM, 0.5 * max(localSize.x, localSize.z) * (1.0 - abs(sunDir.y))) : 1.5 * thicknessM;
      float lightStep = reach / 31.0;
      float along = 0.0;
      sunDepth = 0.0;
      for (int j = 0; j < 5; j++) {
        sunDepth += densityAt(p + sunDir * (along + 0.5 * lightStep), j < 2 ? 1.0 : 0.0) * lightStep;
        along += lightStep;
        lightStep *= 2.0;
      }
    }
    // What a sample sends on of the Sun's light: what reaches it straight through the cloud, thrown mostly forward (the silver lining of
    // an edge seen against the Sun), and what reaches it scattered many times on the way, which is most of a cloud's light: drops absorb
    // nothing, so the light that does not come straight comes round, less of it the deeper (the same two streams as the sky's). That is
    // what makes a cloud white on the Sun's side, grey on the other and never black, and its hollows darker than its bumps. The weights
    // give a thick cloud facing the Sun 0.85 of a white wall's light, a cumulus' albedo.
    float sunTau = sunDepth * EXTINCTION;
    vec3 lit = skylight + sunColor * sunUp * (0.5 * phase * exp(-sunTau) + 0.67 / (1.0 + 0.1125 * sunTau));
    // A low Sun delivers little flux to a horizontal deck. The diffuse
    // illumination is the whole sky, weighted by incidence, even at sunrise.
    // The column above the sample attenuates both on their way to the base.
    if (sheet > 0.0) {
      // Same column as densityAt with the field and the billows at their mean (0.5).
      float meanColumn = 0.6 * max(0.0, mix(0.725, 0.96, flatness) - h);
      column = mix(column, meanColumn, unresolved);
      float incident = max(0.0, dot(sunDir, up));
      vec3 down = skyRadiance + sunColor * (sunUp * incident * 0.67);
      lit = mix(lit, down / (1.0 + 0.1125 * depth * column), sheet);
    }
    // What the air between takes of the sample: its light is replaced, with the distance, by the air's own, which is the light of
    // the sky seen in that direction behind it (the same air, lit the same way, and near the horizon as much of it as the eye can see
    // through). So a far cloud is not painted with a colour of haze, which was one colour all round the horizon and never the sky's
    // there (a cream band under Valensole's clouds, against a blue-grey sky): it lets the sky drawn behind it through, and fades into it.
    float clearAir = exp(-length(p) / ${CLOUD_AIR_LENGTH_M}.0);
    lit *= mix(1.0, 0.32, darkness);
    // The towns' light, after the deck's darkness, which is how the Sun's light is drawn and would take a fifth of it: what the base
    // shows of the towns is what a cloud's base sends back of them, belowColor itself (see SceneRenderer.TOWNS_UNDER_OVERCAST). Seen from
    // under the deck, the whole of it: what the eye sees first of a cloud from below IS its base, however deep in the march's first sample
    // falls. Seen from above, the light that went through the cloud from below, which the cloud's own depth there takes.
    // The beams' patches likewise: what the base sends back of them (see beamsPatch).
    lit += eyeM < baseM ? towns + beamPatch : (towns + beamPatch) * exp(-d * max(0.0, altitude(p) - baseM) * EXTINCTION);
    float opacity = 1.0 - exp(-d * ds * EXTINCTION);
    radiance += transmission * opacity * clearAir * lit;
    kept += transmission * opacity * clearAir;
    transmission *= 1.0 - opacity;
    // This pass shades the diffuse sky. Resolved sources integrate their own direct
    // transmission, independently of this much earlier stopping point.
    if (transmission < 0.015) break;
  }
  // Fade the last unresolved background into the deck continuously. A hard switch
  // to full cover here used to make even the diffuse sky jump by 1.5%.
  float tail = 1.0 - smoothstep(0.015, 0.03, transmission);
  float normalization = 1.0 + tail * transmission / max(1.0 - transmission, 0.97);
  radiance *= normalization;
  kept *= normalization;
  float alpha = kept;
  // Into the deck's small picture (see CloudPicture), the light times its cover: what a picture read between its pixels must hold, for the
  // edge of a cloud not to be mixed with the black of the clear sky beside it.
  gl_FragColor = alpha < 0.002 ? vec4(0.0) : vec4(radiance, alpha);
  // Physical distance in every view: a building beyond the display shell can still be in front of this cloud.
  // Never clamp to the display shell: scenery beyond it must still hide the cloud.
  vec4 cloudClip = projectionMatrix * viewMatrix * vec4(cameraPosition + dir * max(firstM, 1.0), 1.0);
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_FragDepth = firstM >= 0.0 ? clamp(cloudClip.z / cloudClip.w, 0.0, 1.0) : 0.0;
  #else
    gl_FragDepth = firstM >= 0.0 ? clamp(0.5 * cloudClip.z / cloudClip.w + 0.5, 0.0, 1.0) : 1.0;
  #endif
}`

/** Lays a deck's small picture (see CloudPicture) over the scene, on the deck's own shell: where it is in the scene's order, hidden by what
 * the cloud is hidden by, using the march's physical depth rather than the shell radius. */
export const cloudPictureFragment = (foreground = "") => `precision highp float;
${foreground}
varying vec3 vCloudDirection;
uniform sampler2D cloudPicture;
// The part of the drawing the camera's view fills, in its pixels: where it starts and how wide and high it is.
uniform vec4 pictureView;
uniform sampler2D cloudDepth;
void main() {
  vec2 uv = (gl_FragCoord.xy - pictureView.xy) / pictureView.zw;
  vec4 cloud = texture2D(cloudPicture, uv);
  if (cloud.a < 0.002) discard;
  vec3 color = cloud.rgb / cloud.a;
  ${foreground ? `
  // The march fades each sample by exp(-distance/55 km). Factor out only the
  // common path below the lowest cloud, now integrated by the spectral pass.
  vec3 dir = normalize(vCloudDirection);
  if (dir.y >= -sin(uHorizonDip)) {
    cloud.a = min(1., cloud.a * textureLod(uThrough, shaftUv(dir), 0.).a);
    color = withForeground(dir, color, cloud.a);
  }` : ""}
  gl_FragColor = vec4(color, cloud.a);
  gl_FragDepth = texture2D(cloudDepth, uv).r;
}`

/**
 * A deck's march, drawn apart into a small picture of the camera's view, which the deck then lays over the scene (cloudPictureFragment).
 *
 * WHY. The march is what a frame costs: at every pixel of the sky, some fifty readings of the field and three more towards the Sun for each
 * that found cloud (183 of the 194 ms of the clouds' test sky at 2.7 million pixels). A cloud has nothing as fine as a pixel to show: what
 * its field holds finest is fifty metres across, a third of a degree at ten kilometres, and what is further is averaged on purpose (see
 * `distant`). Marched at half the pixels each way and read between them, the picture is the same cloud at a quarter of the cost.
 *
 * The deck's shell keeps its draw order and blending, and reads the picture's light and physical depth. The picture is drawn when the shell is about to be (onBeforeRender), through the camera the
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
    // This private producer must also draw when its caller uses a specialised camera layer.
    this.marcher.layers.enableAll()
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
    DepthBuffer.target(this.target!, renderer.capabilities.reversedDepthBuffer, true)
    uniforms.cloudDepth.value = this.target!.depthTexture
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

  release(): void {
    this.forget()
    this.target?.depthTexture?.dispose()
    this.target?.dispose()
    this.target = undefined
  }

  dispose(): void {
    this.release()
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
float integrateCloud(vec3 origin, vec3 dir, float start, float end) {
  vec2 localInterval = clipLocalFrom(dir, vec2(start, end), origin);
  start = localInterval.x; end = localInterval.y;
  if (end <= start) return 1.0;
  float ds = (end - start) / ${DIRECT_SAMPLES}.0;
  float tau = 0.0;
  for (int i = 0; i < ${DIRECT_SAMPLES}; i++) {
    tau += densityAt(origin + dir * (start + (float(i) + 0.5) * ds)) * ds * EXTINCTION;
    if (tau >= ${DIRECT_DEPTH_LIMIT}.0) return 0.0;
  }
  return exp(-tau);
}
float transmissionFrom(vec2 origin, vec3 dir, float distanceM) {
  float along = dot(origin, dir.xz);
  float r2 = dot(origin, origin);
  vec2 outer = rootsFrom(dir.y, baseM + thicknessM, along, r2);
  float start = max(0.0, outer.x), end = outer.y;
  if (end <= start) return 1.0;
  vec2 inner = rootsFrom(dir.y, baseM, along, r2);
  if (inner.x <= inner.y) {
    if (start >= inner.x && start < inner.y) start = inner.y;
    else if (inner.x > start) end = min(end, inner.x);
  }
  vec2 ground = rootsFrom(dir.y, seaM, along, r2);
  if (ground.x <= ground.y && ground.x >= 0.0) end = min(end, ground.x);
  return integrateCloud(vec3(origin.x, 0., origin.y), dir, start, min(end, distanceM));
}
float transmissionAt(vec3 dir, float distanceM) {
  return transmissionFrom(vec2(0.0), dir, distanceM);
}`
  const names = /\b(noiseMap|sunDir|sunColor|ambientColor|skyRadiance|offsetM|seedOffset|localCenter|localSize|localRotation|lens|lensPlates|evolution|thinness|baseM|thicknessM|seaM|eyeM|coverage|sizeM|density|darkness|flatness|SLICE|EXTINCTION|LENS_DENSITY|CARVE|CARVE_FINE|CARVE_MOST|DETAIL_MEAN|FAR_GAP_MEAN|FAR_GAP_SEEN|VEIL_REACH|VEIL_DENSITY|GATHERING|detailMap|MAX_HOLES|holeCount|holeCenter|holeSize|holeRotation|R|rootsFrom|roots|altitude|coverageThreshold|localCoords|ellipsoidRadius|clipLocalFrom|clipLocal|densityAt|integrateCloud|transmissionFrom|transmissionAt)\b/g
  return (definitions + body).replace(names, name => prefix + name)
}

/** A real metre-based density volume displayed on an observer-centred proxy shell.
 * The proxy is only a rasterization surface: ray/shell intersections set the cloud distance.
 */
export class VolumetricCloudLayer {
  /** The shader's EXTINCTION, LENS_DENSITY and CLOUD_ASYMMETRY. */
  static readonly EXTINCTION = EXTINCTION_PER_M
  static readonly LENS_DENSITY = 0.2
  static readonly DETAIL_MEAN = 0.485
  /** Between which angles of the gap from one cloud to the next, in radians, a deck's field becomes its mean cover (the shader's). */
  /** The shader's VEIL_REACH and VEIL_DENSITY. */
  /** Where the low clouds end and those of the middle levels begin, which are thin (see the shader's thinness), fully so at twice that. */
  static readonly LOW_LEVEL_TOP_M = 2000
  /** The shader's GATHERING. */
  static readonly GATHERING = 1.6
  static readonly VEIL_REACH = 0.25
  static readonly VEIL_DENSITY = 0.05
  static readonly FAR_GAP_MEAN = 0.0004
  static readonly FAR_GAP_SEEN = 0.0016
  static readonly CLOUD_ASYMMETRY = 0.85
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>
  readonly uniforms

  constructor(texture: Data3DTexture, radius: number, detail: Data3DTexture = createCloudDetail()) {
    this.uniforms = {
      noiseMap: { value: texture },
      detailMap: { value: detail },
      sunDir: { value: new Vector3(0, 1, 0) }, sunColor: { value: new Color(1, 1, 1) },
      ambientColor: { value: new Color(0.4, 0.45, 0.5) }, skyRadiance: { value: new Color(0.5, 0.6, 0.7) },
      offsetM: { value: new Vector3() }, seedOffset: { value: new Vector3() }, evolution: { value: 0 }, thinness: { value: 0 },
      localCenter: { value: new Vector3() }, localSize: { value: new Vector3() }, localRotation: { value: 0 },
      lens: { value: 0 }, lensPlates: { value: 1 },
      holeCount: { value: 0 },
      holeCenter: { value: Array.from({ length: MAX_HOLES }, () => new Vector3()) },
      holeSize: { value: Array.from({ length: MAX_HOLES }, () => new Vector3()) },
      holeRotation: { value: new Array<number>(MAX_HOLES).fill(0) },
      baseM: { value: 1000 }, thicknessM: { value: 650 }, eyeM: { value: 1.6 }, seaM: { value: 0 },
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
      blending: NoBlending, depthWrite: true, depthTest: true, depthFunc: AlwaysDepth, side: BackSide })
    const material = new ShaderMaterial({
      uniforms: { cloudPicture: { value: null }, cloudDepth: { value: null }, pictureView: { value: new Vector4(0, 0, 1, 1) } },
      vertexShader: VERTEX, fragmentShader: cloudPictureFragment(), transparent: true, depthWrite: false, depthTest: true, side: BackSide })
    this.mesh = new Mesh(new SphereGeometry(radius, 32, 16), material)
    this.mesh.frustumCulled = false
    this.picture = new CloudPicture(this.mesh, march)
  }

  private readonly picture: CloudPicture

  /** `instance` makes this deck one individual cloud of `layer`'s field; `holes` are the individual
   * clouds a LAYER's deck leaves room for, each drawn by a deck of its own. */
  /** Cloud heights are local. Put the clipping sphere at the tangent seen from the actual eye. */
  setHorizonSlope(slope: number): void {
    this.uniforms.seaM.value = (CLOUD_EARTH_RADIUS_M + this.uniforms.eyeM.value) / Math.sqrt(1 + slope * slope) - CLOUD_EARTH_RADIUS_M
  }

  update(layer: CloudLayer, eyeM: number, instance?: CloudInstance, holes: readonly CloudInstance[] = []): void {
    const u = this.uniforms
    const march = this.picture.march
    // Let the GPU remove per-sample ellipsoid, hole and lens calculations
    // when the whole layer uses the same procedural density field.
    const plain = !instance && holes.length === 0
    if (plain !== (march.defines.PROCEDURAL_DECK !== undefined)) {
      if (plain) march.defines.PROCEDURAL_DECK = 1
      else delete march.defines.PROCEDURAL_DECK
      march.needsUpdate = true
    }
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
    // The middle levels start at two kilometres (WMO): from there up a cloud holds less water, whatever the record calls it.
    const base = Math.max(0, layer.baseM)
    u.thinness.value = Math.min(1, Math.max(0, (base - VolumetricCloudLayer.LOW_LEVEL_TOP_M) / VolumetricCloudLayer.LOW_LEVEL_TOP_M))
    const seed = cloudSeed(layer)
    u.seedOffset.value.set((seed % 97) / 97, (seed % 61) / 61, (seed % 37) / 37)
    // An individual cloud stands whatever its layer's cover, nought included.
    this.mesh.visible = u.density.value > 0 && (instance !== undefined || u.coverage.value > 0)
  }

  /**
   * Moves the deck's field with its layer's wind: `x`, `z`, how far the wind has carried it since time zero, in metres. A cloud that stands
   * (a lenticular, see CloudForm) is not carried: it is placed in the field as far back as the field went forward, and stays where it is.
   */
  /**
   * How fast the air of a heaped cloud turns over, in metres a second: what its clouds' lifetime is their size over. The updraught of
   * a fair-weather cumulus is measured between one and five: at three, a cloud of 1400 m is another within eight minutes, and one
   * watched for two has visibly changed, as a real one has.
   */
  static readonly CONVECTION_MPS = 3
  /** A sheet's share of it: no convection turns it over, and it lasts hours. */
  static readonly SHEET_CONVECTION = 0.2

  /**
   * How long the field has been left to itself, in seconds: its clouds have changed by as much (see the shader's evolution).
   * Counted from the recording's start, so that the sky of its first instant is the one it always had.
   */
  setAge(seconds: number): void {
    const u = this.uniforms
    const speed = VolumetricCloudLayer.CONVECTION_MPS * (1 + (VolumetricCloudLayer.SHEET_CONVECTION - 1) * u.flatness.value)
    u.evolution.value = Math.max(0, seconds) * speed / (u.sizeM.value * 4)
  }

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
    const reduced = VolumetricCloudLayer.EXTINCTION * u.density.value * (1 - VolumetricCloudLayer.CLOUD_ASYMMETRY)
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
    const odds = Math.log(c / (1 - c))
    return odds < -4 ? 1.301 - 0.089 * (odds + 4) : 0.693 - 0.152 * odds
  }

  /** CPU twin of densityAt, for celestial light transmission (not colour/shadow shading): `fine`, with its edges carved (see the shader). */
  densityAt(point: { x: number; y: number; z: number }, fine = true): number {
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
    const read = (data: Uint8Array, size: number, x: number, y: number, z: number) => {
      const xyz = [x, y, z].map(v => ((v % 1 + 1) % 1) * size - 0.5)
      const ints = xyz.map(Math.floor), f = xyz.map((v, i) => v - ints[i])
      let result = 0
      for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const ix = (ints[0] + dx + size) % size
        const iy = (ints[1] + dy + size) % size
        const iz = (ints[2] + dz + size) % size
        result += data[ix + size * (iy + size * iz)] / 255 *
          (dx ? f[0] : 1 - f[0]) * (dy ? f[1] : 1 - f[1]) * (dz ? f[2] : 1 - f[2])
      }
      return result
    }
    const noise = u.noiseMap.value.image.data as Uint8Array
    const sample = (x: number, y: number, z: number) => read(noise, NOISE_SIZE, x, y, z)
    const bumpsAt = (x: number, y: number, z: number) => read(u.detailMap.value.image.data as Uint8Array, DETAIL_SIZE, x, y, z)
    const warpUV = [uv[0] * 0.173, WEATHER_SLICE, uv[2] * 0.173]
    const patchy = sample(warpUV[0] + 0.13, warpUV[1] + 0.27, warpUV[2] + 0.41)
    uv[0] += (patchy - 0.5) * 1.3
    const gathered = sample(warpUV[0] + 0.67, warpUV[1] + 0.53, warpUV[2] + 0.19)
    uv[2] += (gathered - 0.5) * 1.3
    const slide = [u.evolution.value * 0.6, u.evolution.value * 0.8]
    const lagging = [uv[0] - 0.65 * slide[0], uv[2] - 0.65 * slide[1]]
    uv[0] += 0.35 * slide[0]
    uv[2] += 0.35 * slide[1]
    const ox = (lagging[0] * 0.731 + lagging[1] * 0.682) * 1.371
    const oz = (-lagging[0] * 0.682 + lagging[1] * 0.731) * 1.371
    let weather = 0.5 + 2.5 * (sample(uv[0], WEATHER_SLICE, uv[2]) * 0.65 + sample(ox, WEATHER_SLICE + 0.37, oz) * 0.35 - 0.5)
      + VolumetricCloudLayer.GATHERING * (gathered - 0.5)
    const span = Math.max(Math.abs(u.baseM.value + 0.5 * u.thicknessM.value - u.eyeM.value), 0.5 * u.thicknessM.value)
    const distant = 1 - smooth(VolumetricCloudLayer.FAR_GAP_MEAN, VolumetricCloudLayer.FAR_GAP_SEEN,
      u.sizeM.value * span / Math.max(point.x ** 2 + point.y ** 2 + point.z ** 2, 1))
    const billow = mix(sample(uv[0] * 2, uv[1] * 3 + 1.5 * u.evolution.value, uv[2] * 2), 0.5, distant)
    const detail = 0.5
    let carved = 0, crest = 0
    if (fine && distant < 1 && u.lens.value < 0.5) {
      const amount = mix(1, 0.35, u.flatness.value) * (1 - distant)
      const scale = u.sizeM.value * 1.2
      const seed = u.seedOffset.value
      const q = [(point.x + u.offsetM.value.x) / scale + seed.z, (point.y + u.offsetM.value.y) / scale + seed.x - 3.3 * u.evolution.value, (point.z + u.offsetM.value.z) / scale + seed.y]
      const turrets = smooth(0.04, 0.3, h) * 2 - 1
      const bumps = (bumpsAt(q[0], q[1], q[2]) - VolumetricCloudLayer.DETAIL_MEAN) * turrets
      const near = 1 - smooth(3000, 12000, Math.hypot(point.x, point.y, point.z))
      const fineBumps = near > 0 ? (bumpsAt(q[0] * 4.7 + 0.31, q[1] * 4.7 + 0.57, q[2] * 4.7 + 0.13) - VolumetricCloudLayer.DETAIL_MEAN) * turrets * near : 0
      carved = (bumps * 0.30 + fineBumps * 0.16) * amount
      crest = (bumps * 0.5 + fineBumps * 0.2) * amount
    }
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
      return shape * (0.55 + 0.9 * lamina) * u.density.value * VolumetricCloudLayer.LENS_DENSITY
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
    const over = weather + (billow - 0.5) * 0.12 * h + carved - threshold - dome
    const thinness = u.thinness.value
    const edge = 0.1 + 0.15 * thinness
    let mask = smooth(-edge, edge, over)
    mask = mix(mask, 1, smooth(0.92, 1, u.coverage.value))
    mask = mix(mask, Math.max(u.coverage.value, core), distant)
    const top = mix(0.45 + 0.55 * billow + crest, 0.96 + crest * 0.2, u.flatness.value)
    const profile = smooth(0, 0.09, h) * (1 - smooth(top - 0.22, top, h))
    // The veil round a frayed cloud, as the shader's.
    const frayed = mix(mix(0.35, 1, smooth(0.25, 0.55, patchy)), 1, thinness) * (1 - distant)
    const reach = VolumetricCloudLayer.VEIL_REACH * frayed
    const veiled = reach > 0 ? smooth(-edge - reach, 0, over) : 0
    const veil = VolumetricCloudLayer.VEIL_DENSITY * veiled * veiled * frayed * (1 - 0.6 * h) * profile * carve * mix(0.4, 1, h) * u.density.value
    if (mask < 0.001) return veil
    const erosion = mix(Math.max(0, mask - (1 - billow) * 0.38), mask * 0.8, u.flatness.value)
    const thin = mix(2 / (VolumetricCloudLayer.EXTINCTION * u.sizeM.value), 1, smooth(0.5, 0.92, u.coverage.value))
    const shape = profile * mix(erosion, mask * thin, distant) * carve
    if (shape < 0.001) return veil
    const full = smooth(0, mix(0.5, 0.9, thinness), shape)
    return Math.max(veil, mix(full * mix(full, 1, thinness), shape, distant) * mix(0.4, 1, h) * u.density.value * mix(1, 0.35, thinness))
  }

  transmissionAt(direction: { x: number; y: number; z: number }, distanceM = Infinity): number {
    const u = this.uniforms
    if (!u.density.value || (!u.coverage.value && !u.localSize.value.x)) return 1
    const interval = cloudRayInterval(direction.y, u.eyeM.value, u.baseM.value, u.thicknessM.value, u.seaM.value)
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
    const end = Math.min(far, distanceM)
    if (end <= start) return 1
    const ds = (end - start) / DIRECT_SAMPLES
    let tau = 0
    for (let i = 0; i < DIRECT_SAMPLES; i++) {
      const d = start + (i + 0.5) * ds
      tau += this.densityAt({ x: direction.x * d, y: direction.y * d, z: direction.z * d }) * ds * EXTINCTION_PER_M
      if (tau >= DIRECT_DEPTH_LIMIT) return 0
    }
    return Math.exp(-tau)
  }

  /** A restored context has neither the previous depth nor the cached march. */
  releasePicture(): void {
    this.picture.release()
  }

  dispose(): void {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.picture.dispose()
  }
}
