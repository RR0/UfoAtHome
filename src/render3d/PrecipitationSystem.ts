import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DataUtils, DoubleSide, Group, HalfFloatType, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearFilter, Mesh, PlaneGeometry, Points, RedFormat,
  ShaderMaterial, Vector2, Vector3
} from "three"
import { DEFAULT_PRECIPITATION_BOUNCE, DEFAULT_PRECIPITATION_SIZE, puddleCoverage } from "../engine/model/Weather.js"
import type { Weather } from "../engine/model/Weather.js"
import { groundNoise, POOL_LEVEL } from "./terrain/TerrainSurfaceDetail.js"
import { FALL, FALL_HEIGHT, FIELD_WIDTH } from "../engine/weather/GroundPrecipitation.js"

const SIDE = 40
const CELLS = 48

const PARTICLE_VERTEX = `
#ifdef RAIN
uniform sampler2D uNoise;
uniform float uPuddles;
uniform vec2 uImpactOrigin;
${POOL_LEVEL}
#endif
#ifdef SNOW
  attribute float phaseOffset;
  varying vec2 vAxis;
  varying float vStretch;
#else
  attribute vec4 seed;
#endif
uniform sampler2D uGround;
uniform vec3 uCentre;
uniform float uTime, uSpeed, uRest, uSize, uBounce, uPixel, uFloor;
uniform vec2 uWind, uTravel;
varying vec2 vLocal;
varying float vOpacity, vImpact, vShade, vWet;

float ground(vec2 p) {
  vec2 st = (p - uCentre.xz) / ${SIDE}. + .5;
  return uCentre.y + texture2D(uGround, (st * ${CELLS}. + .5) / ${CELLS + 1}.).r;
}

void main() {
  #ifdef SNOW
    vec4 seed = vec4(position,phaseOffset);
  #endif
  float grain = seed.z * seed.z;
  float speed = uSpeed * (.68 + .60 * grain);
  float flight = ${FALL_HEIGHT}. / speed;
  float period = flight + uRest;
  float clock = uTime + seed.w * period;
  float lap = floor(clock / period);
  float age = clock - lap * period - flight;
  float contact = max(0.,age);
  // A new column on every lap. Subtract the last stretch of wind once a particle lands.
  vec2 start = fract(seed.xy + lap * (vec2(.618,.414) + seed.zw * .27));
  vec2 p = mod(start * ${FIELD_WIDTH}. + uTravel - uWind * contact,${FIELD_WIDTH}.) - ${FIELD_WIDTH / 2}.;
  float y = max(0.,-age * speed);
  vec3 velocity = vec3(uWind.x,-speed,uWind.y);
  float size = (.5 + uSize) * (.55 + 1.05 * grain);
  float diameter = ${FALL.rain.diameter} * size;
  float shutter = .019;
  float opacity = .46 + .32 * grain;
  #ifndef SNOW
    vLocal = position.xy * 2.;
  #endif
  vImpact = -1.;
  vWet = 0.;
  vShade = .84 + .54 * seed.x;
  #ifdef RAIN
    // A small backlit drop can be darker than the sky. A few show its bright specular reflection.
    vShade = .21 + 1.56 * seed.x * seed.x;
    if (age >= 0. && seed.y < .52 && uBounce > 0.) {
      float rise = uBounce * (.8 + .95 * seed.x);
      y = max(0.,age*(rise - 4.905*age));
      vec2 scatter = (seed.zw-.5) * 1.7 * uBounce;
      p += scatter * age;
      velocity = vec3(scatter.x,rise - 9.81*age,scatter.y);
      shutter = .01;
      opacity *= 1. - smoothstep(.0, min(uRest,rise/4.905), age);
      vShade = 1.4;
    }
  #endif

  #ifdef SNOW
    float phase = (uTime - contact) * (1.7 + seed.y*2.7) + seed.x * 31.;
    p += vec2(sin(phase), cos(phase*.73)) * (.05 + .12 * seed.x);
    float tilt = sin(phase * 1.3);
    diameter = ${FALL.snow.diameter} * size;
    shutter = .004;
    opacity = (.73 + .24 * tilt) * (1. - smoothstep(.04,uRest,contact));
    vShade = 1.12 + .38 * tilt;
    y += diameter * .12;
  #endif
  #ifdef HAIL
    diameter = ${FALL.hail.diameter} * size;
    shutter = .003;
    opacity = .87;
    y += diameter * .46;
    if (age >= 0.) {
      // Two free flights at g, losing vertical and tangential speed on the second strike.
      float hop = uBounce * (.29 + .29 * seed.x);
      float t = max(0.,age - hop);
      float duration = age < hop ? hop : hop * .44;
      float elapsed = age < hop ? age : t;
      y += 4.905 * elapsed * max(0.,duration - elapsed);
      vec2 skid = uWind * .28 + (seed.xy - .5) * 2.4;
      p += skid * (min(age,hop) + .42*min(t, .44*hop));
      // Stop after the last bounce. The fixed ground pattern carries the long-lived deposit
      // while these short-lived instances return to the falling field.
      velocity = age < hop*1.44 ? vec3(skid.x,4.905*(duration-2.*elapsed),skid.y) : vec3(0.);
      opacity *= 1. - smoothstep(uRest-.16,uRest,age);
    }
  #endif

  float base = ground(p);
  float fade = (1.-smoothstep(12.,16.,length(p))) * (1.-smoothstep(11.,14.,y));
  // An elevated observer still sees precipitation, but never a splash on an airborne plane.
  if (base < uFloor) fade *= age < 0. ? smoothstep(0.,1.,y) : 0.;
  vec3 centre = vec3(p.x,max(base,uFloor) + y,p.y);
  vec3 eye = (modelViewMatrix * vec4(centre,1.)).xyz;
  // Cull before extruding: a streak just behind the eye could otherwise span the whole frame.
  if (eye.z >= -.35 || fade <= 0. || opacity <= 0.) {
    gl_Position = vec4(2.,2.,2.,1.);
    return;
  }
  float depth = -eye.z;
  float blur = 1.-smoothstep(.45,3.8,depth);
  vOpacity = fade * smoothstep(.35,1.35,depth) * (1.-.55*blur) * (1.-.45*smoothstep(4.,16.,depth));
  #ifdef RAIN
    if (age >= 0. && (seed.y >= .52 || uBounce <= 0.)) {
      // The drop becomes a disturbance in the plane of the ground, at the same place and instant.
      vImpact = age/uRest;
      // Like the water itself, rings are restricted to nearly level ground.
      vec2 slope = vec2(ground(p+vec2(.5,0.)),ground(p+vec2(0.,.5))) - base;
      vec2 m = p + uImpactOrigin;
      float level = poolLevel(uNoise, m, texture2D(uNoise, m / 7.3).rgb, texture2D(uNoise, m / 49.).rgb, uPuddles);
      vWet = smoothstep(0.,.025,uPuddles) * smoothstep(-.018,.014,level) * (1.-smoothstep(.03,.24,length(slope)));
      float radius = (.022 + .118 * sqrt(vImpact)) * (.65 + .55 * seed.x);
      p += radius * vLocal;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x,ground(p)+.014,p.y,1.);
      vOpacity *= (.25 + .75*uBounce) * (1.-vImpact);
      return;
    }
  #endif
  // Project the velocity at the drop itself. Looking along its path foreshortens a streak to a dot.
  vec3 vel = mat3(modelViewMatrix) * velocity;
  vec2 travel = (vel.xy + eye.xy * vel.z / depth) * shutter;
  float trail = length(travel);
  vec2 axis = trail > .00001 ? travel/trail : vec2(0.,1.);
  float pixel = depth * uPixel / projectionMatrix[1][1];
  float width = max(diameter, pixel * 1.65) + pixel * 3. * blur;
  #ifdef RAIN
    opacity *= min(1.,1.35*diameter / max(.0001,pixel)) * .89;
    width *= 2.4;
  #endif
  #ifdef SNOW
    // A flake is almost round. Draw it as one vertex, keeping the projected blur inside the sprite.
    gl_PointSize = (trail + width) / pixel;
    vAxis = axis;
    vStretch = (trail + width) / width;
  #else
    eye.xy += vec2(axis.y,-axis.x) * position.x * width + axis * position.y * (trail + width);
  #endif
  vOpacity *= opacity;
  gl_Position = projectionMatrix * vec4(eye,1.);
}
`

const PARTICLE_FRAGMENT = `
uniform vec3 uSky;
uniform float uBounce;
uniform sampler2D uStreak;
#ifdef SNOW
  varying vec2 vAxis;
  varying float vStretch;
#endif
varying vec2 vLocal;
varying float vOpacity, vImpact, vShade, vWet;

void main() {
  #ifndef SNOW
    float r = length(vLocal);
  #endif
  float alpha = vOpacity;
  float light = vShade;
  #ifdef RAIN
    if (vImpact >= 0.) {
      float edge = max(.045, fwidth(r));
      float ring = 1.-smoothstep(.0,edge,abs(r-.78));
      float echo = 1.-smoothstep(.0,edge,abs(r-.44));
      float spray = (1.-smoothstep(.12,.75,r)) * (1.-smoothstep(.0,.35,vImpact));
      alpha *= vWet * (.57*ring+.22*echo) + uBounce * spray;
      light *= 1.35;
    } else {
      alpha *= texture2D(uStreak, vec2(.5 + .065*vLocal.x, .5 + .5*vLocal.y)).a;
    }
  #endif
  #ifdef SNOW
    vec2 uv = (gl_PointCoord - .5) * vec2(2.,-2.);
    vec2 q = vec2(dot(uv,vec2(vAxis.y,-vAxis.x))*vStretch, dot(uv,vAxis)*1.22);
    float rim = length(q) + .08 * sin(q.x*9.+vShade*16.) * sin(q.y*8.);
    alpha *= 1.-smoothstep(.12,1.,rim);
  #endif
  #ifdef HAIL
    alpha *= 1.-smoothstep(.62,1.,r);
    light *= .48 + .36 * (1.-r) + .7 * (1.-smoothstep(.0,.58,length(vLocal-vec2(-.21,.26))));
  #endif
  gl_FragColor = vec4(uSky * light, alpha);
}
`

/** One draw for the fall and impacts. Standing water belongs to the ground materials. */
export class PrecipitationSystem {
  readonly group = new Group()
  readonly particles?: Mesh<InstancedBufferGeometry, ShaderMaterial> | Points<BufferGeometry, ShaderMaterial>
  private readonly heights = new Uint16Array((CELLS + 1) ** 2)
  private readonly ground = new DataTexture(this.heights, CELLS + 1, CELLS + 1, RedFormat, HalfFloatType)
  private readonly origin = new Vector2()
  private patch?: Mesh
  private patchY = 0
  private patchVersion = -1
  private readonly uniforms = {
    uImpactOrigin: { value: new Vector2() },
    uSky: { value: new Color() }, uNoise: { value: groundNoise() }, uGround: { value: this.ground },
    uPuddles: { value: 0 }, uCentre: { value: new Vector3(Infinity, 0, 0) },
    uWind: { value: new Vector2() }, uTravel: { value: new Vector2() },
    uTime: { value: 0 }, uSpeed: { value: 0 }, uRest: { value: 0 }, uSize: { value: 0 },
    uBounce: { value: 0 }, uPixel: { value: 0 }, uFloor: { value: 0 }, uStreak: { value: null as CanvasTexture | null }
  }

  constructor(readonly kind: Weather["precipitationType"], order: number) {
    const random = mulberry32(9001)
    this.ground.magFilter = this.ground.minFilter = LinearFilter
    const common = { uniforms: this.uniforms, transparent: true, depthWrite: false }
    if (kind === "none") return
    const { count, speed, rest } = FALL[kind]
    this.uniforms.uSpeed.value = speed
    this.uniforms.uRest.value = rest
    if (kind === "rain") this.uniforms.uStreak.value = getRainStreakTexture()
    const material = new ShaderMaterial({
      ...common, vertexShader: PARTICLE_VERTEX, fragmentShader: PARTICLE_FRAGMENT,
      defines: { [kind.toUpperCase()]: 1 }, side: DoubleSide, forceSinglePass: true
    })
    if (kind === "snow") {
      const field = new BufferGeometry()
      const positions = new Float32Array(count * 3)
      const phases = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < 3; c++) positions[3 * i + c] = random()
        phases[i] = random()
      }
      field.setAttribute("position", new BufferAttribute(positions, 3))
      field.setAttribute("phaseOffset", new BufferAttribute(phases, 1))
      this.particles = new Points(field, material)
    } else {
      const quad = new PlaneGeometry()
      const field = new InstancedBufferGeometry()
      field.setAttribute("position", quad.attributes.position)
      field.setIndex(quad.index)
      const seeds = new Float32Array(count * 4)
      for (let i = 0; i < seeds.length; i++) seeds[i] = random()
      field.setAttribute("seed", new InstancedBufferAttribute(seeds, 4))
      this.particles = new Mesh(field, material)
    }
    this.particles.frustumCulled = false
    this.particles.renderOrder = order
    this.group.add(this.particles)
  }

  setWeather(weather: Weather): void {
    const u = this.uniforms
    u.uPuddles.value = puddleCoverage(weather)
    if (!this.particles || this.kind === "none") return
    const config = FALL[this.kind]
    const fraction = weather.precipitationIntensity * (weather.precipitationAmount ?? 1)
    const count = Math.round(config.count * Math.max(0, Math.min(1, fraction)))
    if (this.particles instanceof Points) this.particles.geometry.setDrawRange(0, count)
    else this.particles.geometry.instanceCount = count
    this.particles.visible = count > 0
    const bearing = weather.windDirectionDeg * Math.PI / 180
    u.uWind.value.set(Math.sin(bearing), -Math.cos(bearing)).multiplyScalar(config.drift * weather.windSpeed)
    u.uSize.value = weather.precipitationSize ?? DEFAULT_PRECIPITATION_SIZE
    u.uBounce.value = weather.precipitationBounce ?? DEFAULT_PRECIPITATION_BOUNCE
  }

  advance(seconds: number): void {
    const u = this.uniforms
    u.uTime.value += seconds
    const displacement = u.uTravel.value.addScaledVector(u.uWind.value, seconds)
    displacement.x %= FIELD_WIDTH
    displacement.y %= FIELD_WIDTH
  }

  /** Also called for a still editor frame, after lighting and the terrain placement have settled. */
  prepare(sky: Color, flash: number, eyeY: number, heightPx: number, patch: Mesh | undefined, heightAt: (x: number, z: number) => number): void {
    const u = this.uniforms
    u.uSky.value.copy(sky).multiplyScalar(1 / Math.PI).addScalar(flash)
    u.uPixel.value = 2 / Math.max(1, heightPx)
    u.uFloor.value = eyeY - 7
    const x = patch?.position.x ?? 0, z = patch?.position.z ?? 0
    const anchor = (patch?.material as { userData?: { grassOrigin?: Vector2 } })?.userData?.grassOrigin
    u.uImpactOrigin.value.set((anchor?.x ?? 0) - x, (anchor?.y ?? 0) - z)
    const origin = this.origin
    const shiftX = x - origin.x, shiftZ = z - origin.y
    origin.set(x, z)
    const centre = u.uCentre.value
    centre.y += (patch?.position.y ?? 0) - this.patchY
    this.patchY = patch?.position.y ?? 0
    centre.x += shiftX
    centre.z += shiftZ
    if (patch === this.patch) {
      u.uTravel.value.x += shiftX
      u.uTravel.value.y += shiftZ
    }
    // Keep a margin around the visible disc. A step translates the grid without sampling it again.
    const source = patch?.geometry.attributes.position
    const version = source ? ("version" in source ? source.version : source.data.version) : -1
    if (patch !== this.patch || version !== this.patchVersion || Math.abs(centre.x) > 3 || Math.abs(centre.z) > 3) {
      this.patch = patch
      this.patchVersion = version
      centre.set(0, heightAt(0, 0), 0)
      for (let row = 0; row <= CELLS; row++) {
        const z = SIDE * (row / CELLS - .5)
        for (let col = 0; col <= CELLS; col++) {
          const east = SIDE * (col / CELLS - .5)
          this.heights[row * (CELLS + 1) + col] = DataUtils.toHalfFloat(heightAt(east, z) - centre.y)
        }
      }
      this.ground.needsUpdate = true
    }
  }

  dispose(): void {
    this.group.removeFromParent()
    this.particles?.geometry.dispose()
    this.particles?.material.dispose()
    this.ground.dispose()
  }
}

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

/**
 * How much of the streak's length each rounded end takes — the drop's own radius against the
 * distance it fell while the shutter was open.
 */
const STREAK_CAP_FRACTION = 0.14
/**
 * The width of the blur every image of a point has, in texture pixels. Sets how wide the streak
 * reads: it is a hairline, and the reference project's own drop is a 2-3 px line on a 512 px
 * canvas — an early version of this texture ramped its opacity across nearly half the canvas and
 * rendered as a fat blurry column instead. At 4.5 the streak was still read as too thick: a drop two
 * metres away came out some ten pixels wide.
 */
const STREAK_SIGMA_PX = 2.25

let sharedRainStreakTexture: CanvasTexture | undefined

/**
 * A thin, blurred vertical hairline baked into a square canvas — proportioned after the reference
 * project's own `rainDrop.png` (a ~2-3px-wide soft line on a 512px-wide canvas, i.e. under 1% of the
 * width, tapered to transparent at both ends), not this project's earlier, much fatter streak
 * texture (which read as a short blob rather than a hairline once actually seen at typical viewing
 * distance). Procedurally drawn rather than downloaded, per this project's "no image assets, hand-
 * rolled canvas textures" convention (see SceneRenderer's own getCloudPuffTexture/
 * createCompassLabelTexture).
 */
export function getRainStreakTexture(): CanvasTexture {
  if (sharedRainStreakTexture) return sharedRainStreakTexture
  const size = 128
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")!
  const image = context.createImageData(size, size)
  const centerX = size / 2
  // The streak is a drop swept along a line, so its outline is a capsule: a segment with a
  // hemisphere at each end. Both ends are therefore round for free — the taper is not a fade
  // painted onto a bar, it is the drop's own shape at the two instants the exposure caught it
  // starting and finishing.
  const capTop = size * STREAK_CAP_FRACTION
  const capBottom = size - capTop
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Distance to the capsule's axis — the segment itself in the middle, its endpoints beyond.
      const dx = x + 0.5 - centerX
      const dy = y + 0.5 < capTop ? y + 0.5 - capTop : y + 0.5 > capBottom ? y + 0.5 - capBottom : 0
      const distance = Math.hypot(dx, dy)
      // And a Gaussian of that distance, which is what a point spread function IS: no real image
      // has a hard edge, because no lens and no eye focuses a point to a point. It is also why the
      // drop's own geometric profile is not used directly — the chord through a sphere,
      // sqrt(1 - u²), has an infinite slope at the rim and would draw the very hard edge this is
      // meant to be rid of.
      const alpha = Math.exp(-(distance * distance) / (2 * STREAK_SIGMA_PX * STREAK_SIGMA_PX))
      const offset = (y * size + x) * 4
      image.data[offset] = 255
      image.data[offset + 1] = 255
      image.data[offset + 2] = 255
      image.data[offset + 3] = Math.round(255 * Math.min(1, alpha))
    }
  }
  context.putImageData(image, 0, 0)
  sharedRainStreakTexture = new CanvasTexture(canvas)
  return sharedRainStreakTexture
}
