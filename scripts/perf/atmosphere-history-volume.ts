// Diagnostic atlas layout only. The physical integration terms come from the engine.
// Derive knot counts from its dimensions, retaining all original knots and interpolation.
import {aerialWidth,aerialHeight,pathWidth as baseWidth,pathHeight as baseHeight} from "../../src/render3d/AerialVolume.js"

// Keep Sun-direct and Moon-direct separate; the ordinary total-radiance atlas is untouched.
// One tile per distance, with a duplicated meridian for seamless interpolation.
const distances = aerialWidth / 3, elevations = aerialHeight / 6
const tiles = Math.sqrt(distances), directions = baseWidth / tiles, angles = baseHeight / tiles
export const pathWidth = directions * tiles
export const pathHeight = angles * tiles * 2
export const pathFragment = `
  uniform sampler2D uTerms;
  uniform vec2 uSourceMu;
  uniform vec4 uSunMoon; // azimuths (rad), then irradiance multipliers
  out vec4 outColor;

  vec3 radiance(vec2 uv, float c, int layer) {
    vec3 direct = textureLod(uTerms, uv, 0.0).rgb * rayleighPhase(c)
      + textureLod(uTerms, uv + vec2(1.0/3.0, 0.0), 0.0).rgb * aerosolPhase(c)
      ;
    if (layer > 0) return direct;
    return direct + textureLod(uTerms, uv + vec2(2.0/3.0, 0.0), 0.0).rgb;
  }

  vec3 source(vec2 uv, float mu, float sun, float x, int layer) {
    float c = clamp(mu * sun + x * sqrt(max(0.0, (1.0 - mu*mu) * (1.0 - sun*sun))), -1.0, 1.0);
    return mix(radiance(uv, c, layer), radiance(uv + vec2(0.0, sign(x)/6.0), c, layer), abs(x));
  }

  void main() {
    int col = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
    int layer = 1 + row / ${angles * tiles};
    row = row % ${angles * tiles};
    int tile = (col / ${directions}) + (row / ${angles}) * ${tiles};
    float azimuth = 2.0 * PI * float(col % ${directions}) / ${directions-1}.0;
    float h = float(row % ${angles}) / ${(angles-1)/2}.0 - 1.0;
    float mu = sin(0.5 * PI * h * abs(h));
    float y = (1.0 + sign(mu)*sqrt(abs(mu))) * ${(elevations-1)/2}.0;
    vec2 uv = (vec2(float(tile), y + ${elevations}.0) + 0.5) / vec2(${aerialWidth}.0, ${aerialHeight}.0);
    vec3 sun = source(uv, mu, uSourceMu.x, cos(azimuth - uSunMoon.x), layer);
    vec3 moon = source(uv + vec2(0.0, 0.5), mu, uSourceMu.y, cos(azimuth - uSunMoon.y), layer);
    outColor = vec4(layer == 1 ? uSunMoon.z * sun : (layer == 2 ? uSunMoon.w * moon : uSunMoon.z * sun + uSunMoon.w * moon), 1.0);
  }
`

export const aerialSampling = `
  vec3 aerialSlice(float tile, vec2 uv, float layer) {
    vec2 start = vec2(mod(tile, ${tiles}.0), floor(tile / ${tiles}.0));
    return textureLod(fogColor.volume, vec2((uv.x + start.x) / ${tiles}.0, ((uv.y + start.y) / ${tiles}.0 + layer - 1.0) / 2.0), 0.0).rgb;
  }
  vec3 aerialPathLayer(vec3 ray, float azimuth, float layer) {
    float d = length(ray);
    float fraction = min(1.0, max(d / 65536.0, -ray.y / fogColor.replaced.w));
    float q = sqrt(fraction);
    float col = ${distances-1}.0 * q / (q + sqrt(1.0 - fraction));
    float elevation = asin(clamp(ray.y / max(d, 1e-8), -1.0, 1.0));
    float row = (1.0 + sign(elevation)*sqrt(abs(elevation)*0.63661977236758)) * ${(angles-1)/2}.0;
    vec2 uv = (vec2(azimuth * ${directions-1}.0, row) + 0.5) / vec2(${directions}.0, ${angles}.0);
    float tile = min(floor(col), ${distances-2}.0);
    return max(vec3(0.0), mix(aerialSlice(tile, uv, layer), aerialSlice(tile + 1.0, uv, layer), col - tile)) * fogColor.scale;
  }

`

/** Same piecewise-linear atlas, with invariant angular coordinates prepared once per ray.
 * Raw node values stay unclamped until interpolation, matching aerialPathLayer. */
export const coherentAerialSampling = `
  vec2 pathUv;
  float pathExtent, pathCell;
  vec3 pathLo,pathHi;
  void prepareAerialPath(vec3 ray,float azimuth){
    float d=length(ray);
    pathExtent=max(d/65536.0,-ray.y/fogColor.replaced.w);
    float elevation=asin(clamp(ray.y/max(d,1e-8),-1.0,1.0));
    float row=(1.0+sign(elevation)*sqrt(abs(elevation)*0.63661977236758))*${(angles-1)/2}.0;
    pathUv=(vec2(azimuth*${directions-1}.0,row)+0.5)/vec2(${directions}.0,${angles}.0);
    pathCell=-1.0;
  }
  vec3 coherentAerialPath(float fraction,float layer){
    float f=min(1.0,pathExtent*fraction),q=sqrt(f);
    float col=${distances-1}.0*q/(q+sqrt(1.0-f));
    float cell=min(floor(col),${distances-2}.0);
    if(cell!=pathCell){
      pathLo=pathCell>=0.0&&cell==pathCell+1.0?pathHi:aerialSlice(cell,pathUv,layer);
      pathHi=aerialSlice(cell+1.0,pathUv,layer);
      pathCell=cell;
    }
    return max(vec3(0.0),mix(pathLo,pathHi,col-cell))*fogColor.scale;
  }
`
