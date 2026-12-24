import type { Texture } from "three"
import { AerialPerspective, type Rgb } from "../engine/atmosphere/AerialPerspective.js"

/** Physical radiance per unit RGB loss. Cloud weighting and exposure
 * are applied to the interpolated result, in the scene's linear space. */
export interface AerialVolume {
  texture: Texture
  altitudeM: number
  scale: number
  /** Contribution to remove from the old horizon mean before adding the finite path. */
  replaced: Rgb
  /** Non-celestial light, e.g. towns, still uses its own horizon model. */
  residual?: Float32Array
}

/** Live GPU source data, before exposure/cloud weighting or RGB clamping.
 * The two vertical layers hold Sun-direct and Moon-direct radiance per RGB loss.
 * A revision identifies current contents; retaining this handle does NOT retain
 * old pixels when the owning tables redraw. Copy before keeping temporal data. */
export interface AerialDirectSources {
  readonly texture: Texture
  readonly revision: number
  readonly altitudeM: number
  readonly sunAzimuthRad: number
  readonly moonAzimuthRad: number
  readonly sunScale: number
  readonly moonScale: number
}

/** Current native coefficients and illumination, without a companion atlas.
 * Texture contents are live: this descriptor is not a retained history image.
 * Revision identifies coefficients; the illumination tuple must match too.
 */
export interface AerialSourceBasis {
  readonly texture: Texture
  readonly totalTexture: Texture
  readonly revision: number
  readonly altitudeM: number
  readonly sunMu: number
  readonly moonMu: number
  readonly sunAzimuthRad: number
  readonly moonAzimuthRad: number
  readonly sunScale: number
  readonly moonScale: number
}

// Distance × sin(elevation) × cos(relative azimuth). Separate the phase
// functions, constant along a ray to a distant source. Only the slow change
// of the local solar zenith with Earth curvature then needs azimuth samples.
const distances = 25, elevations = 49, bearings = 3
const terms = 3 // direct Rayleigh, direct aerosol, multiple
export const aerialWidth = distances * terms
export const aerialHeight = elevations * bearings * 2

const air = new AerialPerspective(1)
const rgb = (v: Rgb) => `vec3(${v.map(x => x.toExponential(9)).join(", ")})`

/** Integrate the same spectral source as the sky, stopping at the object.
 * Never add a terminal ground reflection. The material already supplies it. */
export const aerialFragment = `
  uniform float uObserverRadius;
  uniform vec2 uSourceMu;
  uniform vec4 uCieX[4];
  uniform vec4 uCieY[4];
  uniform vec4 uCieZ[4];
  out vec4 outColor;

  void main() {
    int col = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
    int term = col / ${distances};
    float s = float(col % ${distances}) / ${distances-1}.0;
    float h = float(row % ${elevations}) / ${(elevations-1)/2}.0 - 1.0;
    float mu = h * abs(h);
    float bearing = float((row / ${elevations}) % ${bearings}) - 1.0;
    float sun = row < ${elevations * bearings} ? uSourceMu.x : uSourceMu.y;
    float angle = mu * sun + bearing * sqrt(max(0.0, (1.0 - mu*mu) * (1.0 - sun*sun)));
    float r = uObserverRadius;
    // Concentrate knots at both ends, especially the last kilometre of
    // a downward view from altitude. The renderer uses local tangent heights.
    float extent = (r - GROUND) / max(-mu, (r - GROUND) / 65536.0);
    float len = max(1.0, extent * s*s / (s*s + (1.0-s)*(1.0-s)));
    vec4 sum[4], throughput[4], beam[4], multiple[4];
    for (int k = 0; k < 4; k++) { sum[k] = vec4(0.0); throughput[k] = vec4(1.0); }
    vec2 column = vec2(0.0);
    const int N = 16;
    for (int i = 0; i < N; i++) {
      float a = float(i) / float(N), b = float(i+1) / float(N);
      // Resolve the densest end of the segment first in sampling density,
      // but always accumulate throughput in eye-to-object order.
      float lo = mu < 0.0 ? a * (2.0-a) : a*a;
      float hi = mu < 0.0 ? b * (2.0-b) : b*b;
      float t = len * 0.5 * (lo + hi);
      float dt = len * (hi - lo);
      float radius = max(GROUND, sqrt(r*r + t * (2.0*r*mu + t)));
      float solarMu = (r*sun + t*angle) / radius;
      float altitude = radius - GROUND;
      float dr = rayleighDensity(altitude), da = aerosolDensity(altitude);
      column += vec2(dr, da) * dt;
      float ozone = ozoneDensity(altitude);
      float lit = distanceToGround(radius, solarMu) >= 0.0 ? 0.0 : 1.0;
      if (term == 2) multipleAt(radius, solarMu, multiple);
      else transmittanceToTop(radius, solarMu, beam);
      for (int k = 0; k < 4; k++) {
        vec4 rs = uRayleigh[k] * dr, aerosols = uAerosolScattering[k] * da;
        vec4 tau = (rs + uAerosolExtinction[k] * da + uOzone[k] * ozone) * dt;
        vec4 source = term == 2 ? multiple[k] * (rs + aerosols)
          : lit * beam[k] * (term == 0 ? rs : aerosols);
        vec4 kept = exp(-tau);
        // (1-exp(-tau))/tau loses precision on metre-long segments.
        vec4 weight = mix((1.0 - kept) / max(tau, vec4(1e-30)), 1.0 - 0.5*tau + tau*tau/6.0, lessThan(tau, vec4(0.01)));
        sum[k] += throughput[k] * source * dt * weight;
        throughput[k] *= kept;
      }
    }
    vec3 xyz = vec3(0.0);
    for (int k = 0; k < 4; k++)
      xyz += vec3(dot(sum[k], uCieX[k]), dot(sum[k], uCieY[k]), dot(sum[k], uCieZ[k]));
    // Store radiance per unit loss. The actual path's RGB extinction is
    // evaluated at the fragment, including below the first metre.
    vec3 tau = ${rgb(air.rayleigh)} * column.x + ${rgb(air.aerosol)} * (AEROSOL_HEIGHT * uAerosolExtinction[1].w * column.y);
    vec3 loss = mix(1.0 - exp(-tau), tau * (1.0 - tau*0.5 + tau*tau/6.0), lessThan(tau, vec3(0.01)));
    vec3 rgb = mat3(3.2406,-0.9689,0.0557, -1.5372,1.8758,-0.204, -0.4986,0.0415,1.057) * xyz;
    outColor = vec4(rgb / max(loss, vec3(1e-20)), 1.0);
  }
`

// Combine both lights and their phase functions once per illumination change.
// One tile per distance, with a duplicated meridian for seamless interpolation.
const directions = 193, angles = 145, tiles = 5
export const pathWidth = directions * tiles
export const pathHeight = angles * tiles
export const pathFragment = `
  uniform sampler2D uTerms;
  uniform vec2 uSourceMu;
  uniform vec4 uSunMoon; // azimuths (rad), then irradiance multipliers
  out vec4 outColor;

  vec3 radiance(vec2 uv, float c) {
    return textureLod(uTerms, uv, 0.0).rgb * rayleighPhase(c)
      + textureLod(uTerms, uv + vec2(1.0/3.0, 0.0), 0.0).rgb * aerosolPhase(c)
      + textureLod(uTerms, uv + vec2(2.0/3.0, 0.0), 0.0).rgb;
  }

  vec3 source(vec2 uv, float mu, float sun, float x) {
    float c = clamp(mu * sun + x * sqrt(max(0.0, (1.0 - mu*mu) * (1.0 - sun*sun))), -1.0, 1.0);
    return mix(radiance(uv, c), radiance(uv + vec2(0.0, sign(x)/6.0), c), abs(x));
  }

  void main() {
    int col = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
    int tile = (col / ${directions}) + (row / ${angles}) * ${tiles};
    float azimuth = 2.0 * PI * float(col % ${directions}) / ${directions-1}.0;
    float h = float(row % ${angles}) / ${(angles-1)/2}.0 - 1.0;
    float mu = sin(0.5 * PI * h * abs(h));
    float y = (1.0 + sign(mu)*sqrt(abs(mu))) * ${(elevations-1)/2}.0;
    vec2 uv = (vec2(float(tile), y + ${elevations}.0) + 0.5) / vec2(${aerialWidth}.0, ${aerialHeight}.0);
    vec3 sun = source(uv, mu, uSourceMu.x, cos(azimuth - uSunMoon.x));
    vec3 moon = source(uv + vec2(0.0, 0.5), mu, uSourceMu.y, cos(azimuth - uSunMoon.y));
    outColor = vec4(uSunMoon.z * sun + uSunMoon.w * moon, 1.0);
  }
`

/** Optional source-only companion to the ordinary total-radiance atlas.
 * It uses the same spectral terms/phase/angular/distance interpolation. Signed
 * RGB remains raw: clamping individual components is not a linear decomposition
 * of the total after its clamp. No multiple-scattering term enters these layers. */
export const directPathHeight = pathHeight * 2
export const directPathFragment = `
  uniform sampler2D uTerms;
  uniform vec2 uSourceMu;
  uniform vec4 uSunMoon;
  out vec4 outColor;
  vec3 radiance(vec2 uv, float c) {
    return textureLod(uTerms, uv, 0.0).rgb * rayleighPhase(c)
      + textureLod(uTerms, uv + vec2(1.0/3.0, 0.0), 0.0).rgb * aerosolPhase(c);
  }
  vec3 source(vec2 uv, float mu, float sun, float x) {
    float c = clamp(mu * sun + x * sqrt(max(0.0, (1.0 - mu*mu) * (1.0 - sun*sun))), -1.0, 1.0);
    return mix(radiance(uv, c), radiance(uv + vec2(0.0, sign(x)/6.0), c), abs(x));
  }
  void main() {
    int col = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
    int layer = row / ${pathHeight};
    row = row % ${pathHeight};
    int tile = (col / ${directions}) + (row / ${angles}) * ${tiles};
    float azimuth = 2.0 * PI * float(col % ${directions}) / ${directions-1}.0;
    float h = float(row % ${angles}) / ${(angles-1)/2}.0 - 1.0;
    float mu = sin(0.5 * PI * h * abs(h));
    float y = (1.0 + sign(mu)*sqrt(abs(mu))) * ${(elevations-1)/2}.0;
    vec2 uv = (vec2(float(tile), y + ${elevations}.0) + 0.5) / vec2(${aerialWidth}.0, ${aerialHeight}.0);
    if (layer == 0) outColor = vec4(uSunMoon.z * source(uv, mu, uSourceMu.x, cos(azimuth - uSunMoon.x)), 1.0);
    else outColor = vec4(uSunMoon.w * source(uv + vec2(0.0, 0.5), mu, uSourceMu.y, cos(azimuth - uSunMoon.y)), 1.0);
  }
`

export const aerialSampling = `
  vec3 aerialSlice(float tile, vec2 uv) {
    vec2 start = vec2(mod(tile, ${tiles}.0), floor(tile / ${tiles}.0));
    return textureLod(fogColor.volume, (uv + start) / ${tiles}.0, 0.0).rgb;
  }
  // Raw, unexposed source for linear direct/diffuse composition. The caller
  // must preserve the native total clamp when reproducing existing fog.
  vec3 aerialPathSource(vec3 ray, float azimuth) {
    float d = length(ray);
    float fraction = min(1.0, max(d / 65536.0, -ray.y / fogColor.replaced.w));
    float q = sqrt(fraction);
    float col = ${distances-1}.0 * q / (q + sqrt(1.0 - fraction));
    float elevation = asin(clamp(ray.y / max(d, 1e-8), -1.0, 1.0));
    float row = (1.0 + sign(elevation)*sqrt(abs(elevation)*0.63661977236758)) * ${(angles-1)/2}.0;
    vec2 uv = (vec2(azimuth * ${directions-1}.0, row) + 0.5) / vec2(${directions}.0, ${angles}.0);
    float tile = min(floor(col), ${distances-2}.0);
    return mix(aerialSlice(tile, uv), aerialSlice(tile + 1.0, uv), col - tile);
  }
  vec3 aerialPath(vec3 ray, float azimuth) {
    return max(vec3(0.0), aerialPathSource(ray, azimuth)) * fogColor.scale;
  }
`
