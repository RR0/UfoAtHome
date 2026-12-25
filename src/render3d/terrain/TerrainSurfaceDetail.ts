import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RepeatWrapping, Vector2, Vector3, type Texture, Color, ShaderChunk } from "three"
import { GroundOcclusion } from "./GroundOcclusion.js"

// Two periodic slope fields in one mipmapped lookup. Rounded crowns use distance
// to the nearest seed, fractured stone uses the gap to the second nearest.
function surfaceAtlas(): DataTexture {
  const size = 256, cells = 32
  let seed = 719
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const offsets = Float32Array.from({ length: cells * cells * 2 }, random)
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x * cells / size, v = y * cells / size
    let a = Infinity, b = Infinity, ax = 0, ay = 0, bx = 0, by = 0
    for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
      for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
        const k = 2 * ((j & 31) * cells + (i & 31))
        const dx = u - i - offsets[k], dy = v - j - offsets[k + 1]
        const d = dx * dx + dy * dy
        if (d < a) {
          b = a; bx = ax; by = ay
          a = d; ax = dx; ay = dy
        } else if (d < b) {
          b = d; bx = dx; by = dy
        }
      }
    }
    const p = 4 * (y * size + x)
    data[p] = 127.5 + 180 * ax
    data[p + 1] = 127.5 + 180 * ay
    data[p + 2] = 127.5 + 96 * (ax - bx)
    data[p + 3] = 127.5 + 96 * (ay - by)
  }
  return filteredAtlas(data, size)
}

// Continuous noise for broad variations of cover and exposure. Magnifying
// individual Voronoi cells to this scale would reveal straight polygon edges.
function landscapeAtlas(): DataTexture {
  const size = 256
  const data = new Uint8ClampedArray(size * size * 4)
  let seed = 193
  const noise = Float32Array.from({ length: size * size }, () =>
    (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296 - .5)
  function sample(x: number, y: number, step: number) {
    const ix = Math.floor(x / step), iy = Math.floor(y / step)
    const mask = size / step - 1
    const u = x / step - ix, v = y / step - iy
    const sx = u*u*(3-2*u), sy = v*v*(3-2*v)
    const i = ix & mask, j = (ix + 1) & mask
    const a = (iy & mask)*size, b = ((iy + 1) & mask)*size
    return (noise[a+i]*(1-sx) + noise[a+j]*sx)*(1-sy)
      + (noise[b+i]*(1-sx) + noise[b+j]*sx)*sy
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = 4 * (y * size + x)
    const h = sample(x,y,8) + .77*sample(x,y,4) + .58*sample(x,y,2) + .45*sample(x,y,1)
    data[p] = 127.5 + 151*h
    data[p+1] = 127.5 + 205*sample(x+47,y+91,4)
    data[p+2] = 127.5 + 205*sample(x+19,y+75,2)
    data[p+3] = 255
  }
  return filteredAtlas(data, size)
}

function filteredAtlas(data: Uint8ClampedArray, size: number): DataTexture {
  const texture = new DataTexture(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

let landscape: DataTexture | undefined
let atlas: DataTexture | undefined

export function groundNoise(): DataTexture {
  return landscape ??= landscapeAtlas()
}

export function installTerrainSurfaceDetail(material: MeshLambertMaterial): void {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey()
  // SceneRenderer updates this offset when the terrain patch is recentered.
  const origin = material.userData.grassOrigin ??= new Vector2()
  material.customProgramCacheKey = () => key + "-terrain-surface"
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.uniforms.surfaceAtlas = { value: atlas ??= surfaceAtlas() }
    shader.uniforms.landscapeAtlas = { value: groundNoise() }
    shader.uniforms.surfaceOrigin = { value: origin }
    // At the horizon a triangle can cover an MSAA sample without covering the pixel centre.
    // Extrapolating the terrain fade there can give wildly out-of-range alpha and bright streaks.
    // Interpolate at a covered location, keeping texture derivatives at the pixel centre.
    const coverage = (chunk: string) => chunk.replace("varying vec4 vColor;", "centroid varying vec4 vColor;")
    shader.vertexShader = shader.vertexShader
      .replace("#include <color_pars_vertex>", coverage(ShaderChunk.color_pars_vertex))
      .replace("#include <common>", `#include <common>
uniform vec2 surfaceOrigin;
varying vec3 vSurfaceM;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
vSurfaceM = position + vec3(surfaceOrigin.x, 0., surfaceOrigin.y);`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <color_pars_fragment>", coverage(ShaderChunk.color_pars_fragment))
      .replace("#include <common>", `#include <common>
// Optional material defines for inspecting coverage and world-space normals.
#if defined(TERRAIN_SHOW_MASKS) || defined(TERRAIN_SHOW_NORMALS)
  vec3 terrainDiagnostic;
#endif
uniform sampler2D surfaceAtlas;
uniform sampler2D landscapeAtlas;
varying vec3 vSurfaceM;`)
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
#if defined(TERRAIN_SHOW_MASKS) || defined(TERRAIN_SHOW_NORMALS)
  gl_FragColor.rgb = terrainDiagnostic;
#endif`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{
  vec3 n = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  vec3 c = diffuseColor.rgb;
  float slope = 1. - n.y;
  float green = (2.*c.g-c.r-c.b) / max(.035, c.r+c.g+c.b);
  float canopy = smoothstep(.025,.20,green) * (1.-smoothstep(.14,.46,c.g))
               * (1.-smoothstep(.25,.55,slope));
  float stone = smoothstep(.002,.055,slope) * (1.-canopy);
  float fade = smoothstep(8.,65.,length(vViewPosition));
  vec2 p = vSurfaceM.xz;
  vec2 crowns = texture2D(surfaceAtlas,p/224.).rg - .5;
  vec2 stands = texture2D(surfaceAtlas,p/1030.).rg - .5;
  // Project vertically as well as horizontally so steep walls retain grain.
  vec2 q = vec2(dot(p,vec2(.8,.6)),vSurfaceM.y*.82+dot(p,vec2(-.3,.4)));
  vec2 r = vec2(dot(p,vec2(-.6,.8)),vSurfaceM.y*1.3+dot(p,vec2(.4,.3)));
  vec2 chips = texture2D(surfaceAtlas,q/357.).ba - .5;
  vec2 beds = texture2D(surfaceAtlas,r/1810.).ba - .5;
  vec2 faults = texture2D(surfaceAtlas,q/4920.).ba - .5;
  // Attenuate grazing projections by their projected surface area.
  float qArea = abs(dot(n,vec3(-.492,-.5,.656)));
  float rArea = abs(dot(n,vec3(-1.04,.5,-.78))) / 1.393;
  chips *= smoothstep(.08,.52,qArea);
  faults *= smoothstep(.08,.52,qArea);
  beds *= smoothstep(.08,.52,rArea);
  vec2 a = chips*.52 + faults*.24;
  vec2 b = beds*.38;
  vec3 rock = vec3(.8,.0,.6)*a.x + vec3(-.3,.82,.4)*a.y
            + vec3(-.6,.0,.8)*b.x + vec3(.4,1.3,.3)*b.y;
  // The oblique rock projections collapse into long bands on slopes
  // parallel to their projection axis. For broad detail, project onto
  // three perpendicular planes, weighted by the unperturbed normal.
  float distant = smoothstep(350.,2200.,length(vViewPosition));
  vec3 weights = n*n;
  vec3 coords = vSurfaceM / 10100.;
  vec3 top = texture2D(landscapeAtlas,coords.xz).rgb - .5;
  vec3 east = texture2D(landscapeAtlas,coords.zy + vec2(.37,.13)).rgb - .5;
  vec3 north = texture2D(landscapeAtlas,coords.xy + vec2(.69,.49)).rgb - .5;
  vec3 terrainNoise = weights.y*top + weights.x*east + weights.z*north;
  // A second, rotated plan view breaks up the grid of the coarse octave.
  vec2 rotated = mat2(.8,.6,-.6,.8)*coords.xz;
  vec3 groups = texture2D(landscapeAtlas,rotated*2.35).rgb - .5;
  groups = mix(terrainNoise.gbr,groups,weights.y);
  vec3 strata = terrainNoise;
  // Even a gently inclined snowfield can show broad relief.
  float cover = max(smoothstep(.0001,.004,slope),canopy);
  float relief = mix(.86*strata.r + .64*groups.r,
                     .52*strata.r + 1.04*groups.r, canopy);
  diffuseColor.rgb *= 1. + distant*cover*clamp(relief,-.56,.46);
  rock += distant*(vec3(.8,0.,.6)*strata.g + vec3(-.6,0.,.8)*groups.b)*.30;
  vec2 leaves = crowns*1.3 + stands*.82 + distant*groups.gb*.56;
  vec3 bump = fade*(stone*1.35*rock + canopy*vec3(leaves.x,0.,leaves.y));
  normal = normalize(normal + mat3(viewMatrix)*(bump-n*dot(n,bump)));
  #ifdef TERRAIN_SHOW_MASKS
    terrainDiagnostic = vec3(stone,canopy,distant*cover);
  #elif defined(TERRAIN_SHOW_NORMALS)
    terrainDiagnostic = .5 + .5*transformDirectionByInverseViewMatrix(normal,viewMatrix);
  #endif
  // Crevices remain legible under diffuse sky light.
  diffuseColor.rgb *= 1. + fade*stone*clamp(.24*chips.x + .21*beds.y + .16*faults.x,-.24,.24);
  diffuseColor.rgb *= 1. - fade*canopy*min(.32,.65*dot(crowns,crowns)+.5*dot(stands,stands));
}`)
  }
}

// A tile of random impacts, in landing order. Several can land side by side or overlap.
// A pixel remembers the first pellet to cover it. Ranking by the area already covered lets
// the shader reveal a fraction of the surface with a single lookup, even after a long seek.
function iceAtlas(): DataTexture {
  const size = 512, mask = size - 1
  const pixels = new Uint8ClampedArray(size * size * 4)
  let state = 51719, covered = 0
  const random = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 255
    pixels[i + 1] = 158
    pixels[i + 2] = random() * 255
  }
  for (let n = 0; n < 30000; n++) {
    const x = random() * size, y = random() * size
    const radius = 2.2 + 4.2 * random() ** 2
    const rank = Math.min(254, Math.round(255 * Math.sqrt(covered / (size * size))))
    const endX = x + radius, endY = y + radius
    for (let j = Math.ceil(y - radius); j <= endY; j++) for (let i = Math.ceil(x - radius); i <= endX; i++) {
      const k = 4 * ((j & mask) * size + (i & mask))
      if (pixels[k] !== 255) continue
      const u = (i - x) / radius, v = (j - y) / radius
      const r2 = u * u + v * v
      if (r2 > 1) continue
      covered++
      pixels[k] = rank
      pixels[k + 1] = 100 + 103 * (1 - r2) - 48 * (u + v)
      pixels[k + 3] = 255 * r2
    }
  }
  return filteredAtlas(pixels, size)
}

let ice: DataTexture | undefined

/** Shared by the relief, fallback ground and roads. Probe sampling is disabled while
 * the probe itself is being photographed, to avoid reading the active render target. */
export class GroundCover {
  readonly value = new Vector3()
  readonly melt = { value: new Vector2() }
  readonly probe = { value: null as Texture | null }
  readonly scale = { value: 0 }
  readonly sky = { value: new Color() }
  /** What stands on the ground and hides the sky from it. */
  readonly occlusion = new GroundOcclusion()

  reflect(photo?: { texture: Texture, scale: number }, scale = 0): void {
    this.probe.value = this.value.z > 0 && photo ? photo.texture : null
    this.scale.value = this.probe.value && photo && photo.scale > 0 ? scale / photo.scale : 0
  }
}

/** Terrain-space hollows shared with rain impacts. Warp the intermediate scale so
 * nearby hollows taper and join without tracing a cell edge or a large contour. */
export const POOL_LEVEL = `
float poolLevel(sampler2D atlas, vec2 m, vec3 fine, vec3 drift, float water) {
  vec2 bed = mat2(.6,.8,-.8,.6) * m + .28*drift.gb + .035*fine.gb;
  vec3 hollow = texture2D(atlas, bed / 18.7 + vec2(.37,.81)).rgb;
  float floorM = .49*hollow.g + .21*drift.b + .19*fine.r + .11*hollow.r;
  return .24 + .37*sqrt(water) - floorM;
}
`

export function installGroundCover(material: MeshLambertMaterial, cover: GroundCover,
  surface: "terrain" | "road" | "disc", origin?: Vector2, liftM = 0): void {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey()
  // A translucent road is lifted to clear the terrain. Trace the view ray back to the
  // underlying tangent plane so both layers sample one deposit. Bound the offset at
  // grazing angles and leave opaque surfaces at their own physical height.
  const draped = surface === "road" && liftM > 0
  material.customProgramCacheKey = () => key + "-ground-cover-" + surface + (draped ? "-draped" : "")
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    if (draped) shader.uniforms.uCoverLiftM = { value: liftM }
    shader.uniforms.uGroundCover = cover
    shader.uniforms.uMeltWater = cover.melt
    shader.uniforms.uPoolSky = cover.sky
    shader.uniforms.uPoolProbe = cover.probe
    shader.uniforms.uPoolScale = cover.scale
    shader.uniforms.uBodies = cover.occlusion.count
    shader.uniforms.uToBody = cover.occlusion.toBody
    shader.uniforms.uBodyBox = cover.occlusion.box
    shader.uniforms.uIceAtlas = { value: ice ??= iceAtlas() }
    // The local axes of the horizontal fallback disc are X and -Y. Roads share the grain origin
    // of their asphalt, including untextured pavement and markings.
    if (surface !== "terrain") {
      shader.uniforms.landscapeAtlas = { value: groundNoise() }
      if (origin) shader.uniforms.uCoverOrigin = { value: origin }
      shader.vertexShader = "varying vec2 vCoverM;\nuniform vec2 uCoverOrigin;\n" + shader.vertexShader
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vCoverM = ${surface === "road" ? "position.xz + uCoverOrigin" : "vec2(position.x,-position.y)"};`)
      shader.fragmentShader = "varying vec2 vCoverM;\nuniform sampler2D landscapeAtlas;\n" + shader.fragmentShader
    }
    shader.fragmentShader = `
${draped ? "uniform float uCoverLiftM;" : ""}
uniform vec3 uGroundCover;
uniform vec2 uMeltWater;
uniform sampler2D uIceAtlas;
uniform samplerCube uPoolProbe;
uniform vec3 uPoolSky;
uniform float uPoolScale;
${POOL_LEVEL}
${GroundOcclusion.GLSL}
` + shader.fragmentShader
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
float surfaceUp = abs(transformDirectionByInverseViewMatrix(normal, viewMatrix).y);`)
      .replace("#include <emissivemap_fragment>", `
float pool = 0.;
vec2 ripple = vec2(0.);
if (uGroundCover.x + uGroundCover.y + uGroundCover.z > 0.) {
  vec2 groundM = ${surface === "terrain" ? "vSurfaceM.xz" : "vCoverM"};
  ${draped ? `vec3 toEye = normalize(vViewPosition);
  float inset = uCoverLiftM * surfaceUp / max(dot(normal, toEye), .05);
  groundM -= (toEye * mat3(viewMatrix)).xz * inset;` : ""}
  float retention = smoothstep(.47, .92, surfaceUp);
  vec3 fine = texture2D(landscapeAtlas, groundM / 7.3).rgb;
  vec3 drift = texture2D(landscapeAtlas, groundM / 49.).rgb;
  float distanceM = length(vViewPosition);
  float water = uGroundCover.z;
  float solid = 0.;
  float melted = 0.;
  if (uGroundCover.x + uGroundCover.y + uMeltWater.x + uMeltWater.y > 0.) {
    vec2 p = mat2(.8,.6,-.6,.8) * groundM + .17 * drift.gb;
    vec4 grain = texture2D(uIceAtlas, p / 2.76);
    float rank = grain.r * grain.r;
    // Evaluate the same deposit twice at the same point. Only the part that has
    // actually thawed leaves a wet imprint. Rewinding needs no history texture.
    if (uGroundCover.x + uMeltWater.x > 0.) {
      float cover = uGroundCover.x;
      float exposure = .49*fine.r + .33*drift.r + .18*fine.b + .10*(grain.b-.5);
      float threshold = min(3.9 * rank, .91*smoothstep(.23, .77, exposure) + .09*rank);
      float edge = min(.027, .33 * min(cover, 1.-cover)) + .0002;
      float snow = cover > 0. ? 1. - smoothstep(cover-edge, cover+edge, threshold) : 0.;
      float prior = min(1., cover + uMeltWater.x);
      float footprint = 1. - smoothstep(prior-.024, prior+.024, threshold);
      melted = max(0., footprint - snow) * smoothstep(0., .02, uMeltWater.x);
      float slush = water * smoothstep(cover-.19, cover, threshold);
      vec3 albedo = vec3(.79, .84, .89) * (.83 + .18*fine.g + .09*grain.b + .07*drift.r - .36*slush);
      solid = mix(snow, cover, smoothstep(23., 110., distanceM));
      diffuseColor.rgb = mix(diffuseColor.rgb, albedo, retention * solid);
    }
    if (uGroundCover.y + uMeltWater.y > 0.) {
      vec2 amount = min(vec2(1.), vec2(uGroundCover.y, uGroundCover.y + uMeltWater.y));
      vec2 local = clamp(amount + min(amount, 1.-amount) * (.95 - drift.r - fine.g), 0., 1.);
      vec2 edge = min(vec2(.012), local * .35) + .0001;
      vec2 pellets = 1. - smoothstep(local-edge, local+edge, vec2(rank));
      if (uGroundCover.y <= 0.) pellets.x = 0.;
      float farField = smoothstep(5., 19., distanceM);
      float light = mix(.23 + .95*grain.g - .11*grain.a, .75, farField);
      float hail = mix(pellets.x, local.x, farField);
      solid = max(solid, hail);
      melted = max(melted, mix(pellets.y - pellets.x, local.y - local.x, farField));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.77,.85,.92) * light, retention * hail);
    }
  }
  if (water > 0.) {
    float thaw = min(1., (uMeltWater.x + uMeltWater.y) / water);
    // Meltwater wets the former deposit, spreading to nearby low spots. An incline
    // can remain damp even where too little water collects for a mirror reflection.
    float level = poolLevel(landscapeAtlas, groundM, fine, drift, water) + .085*melted - .036*thaw;
    float film = smoothstep(0., .025, water) * (1.-solid) * retention;
    float damp = max(.82*melted, smoothstep(-.12, .014, level)) * film;
    diffuseColor.rgb *= 1. - .43*damp;
    float bank = .014 + min(.03, .4*fwidth(level));
    pool = smoothstep(-bank, bank, level) * film * smoothstep(.86, .997, surfaceUp);
    ripple = .018*(fine.gb - .5) + .006*(drift.gb - .5);
  }
}
#include <emissivemap_fragment>`)
      // The sky's light alone: what a lamp or the Sun loses there is the shadow map's to say.
      .replace("#include <lights_fragment_end>", `if (uBodies > 0) irradiance *= skySeenBeside(cameraPosition - vViewPosition * mat3(viewMatrix));
#include <lights_fragment_end>`)
      .replace("#include <envmap_fragment>", `#include <envmap_fragment>
if (pool > .001) {
  vec3 view = transformDirectionByInverseViewMatrix(normalize(vViewPosition), viewMatrix);
  vec3 ray = reflect(-view, normalize(vec3(ripple.x, 1., ripple.y)));
  vec3 reflected = uPoolSky;
  if (uPoolScale > 0.) reflected = mix(reflected, textureLod(uPoolProbe, ray, 1.).rgb * uPoolScale, .88);
  float fresnel = .066 + .84 * pow(1. - clamp(view.y, 0., 1.), 5.);
  outgoingLight = mix(outgoingLight, reflected * fresnel, .78 * pool);
}`)
  }
}
