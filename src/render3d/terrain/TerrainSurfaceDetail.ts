import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RepeatWrapping, Vector2 } from "three"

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

export function installTerrainSurfaceDetail(material: MeshLambertMaterial): void {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey()
  // SceneRenderer updates this offset when the terrain patch is recentered.
  const origin = material.userData.grassOrigin ??= new Vector2()
  material.customProgramCacheKey = () => key + "-terrain-surface"
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.uniforms.surfaceAtlas = { value: atlas ??= surfaceAtlas() }
    shader.uniforms.landscapeAtlas = { value: landscape ??= landscapeAtlas() }
    shader.uniforms.surfaceOrigin = { value: origin }
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
uniform vec2 surfaceOrigin;
varying vec3 vSurfaceM;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
vSurfaceM = position + vec3(surfaceOrigin.x, 0., surfaceOrigin.y);`)
    shader.fragmentShader = shader.fragmentShader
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
