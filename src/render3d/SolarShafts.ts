import { FloatType, RedFormat, HalfFloatType, LinearFilter, RepeatWrapping, WebGLRenderTarget,
  GLSL3, RawShaderMaterial, Vector3, type IUniform } from "three"
import { AtmosphereTables } from "./AtmosphereTables.js"
import { openingKey, SURFACE_TRANSMISSION_GLSL, DECK_SHELL_RATIO, cloudFragment, type CloudUniforms } from "./CloudSystem.js"
import { AerialPerspective } from "../engine/atmosphere/AerialPerspective.js"
import { DiscTransmission } from "./DiscTransmission.js"
import { ScatteredSky } from "./ScatteredSky.js"
import { CLOUD_AIR_LENGTH_M, cloudPictureFragment, VolumetricCloudLayer } from "./VolumetricClouds.js"
import { fieldVisibility, layerHeight, SolarField, type SolarLayer } from "./SolarField.js"
import { AtmosphereProfile } from "../engine/atmosphere/AtmosphereProfile.js"

const air = new AerialPerspective(1)
const vertexShader = "in vec3 position; void main(){gl_Position=vec4(position.xy,0.,1.);}"
const shader = (uniforms: Record<string, IUniform>, fragmentShader: string) => new RawShaderMaterial({
  uniforms, vertexShader, fragmentShader, glslVersion: GLSL3, depthTest: false, depthWrite: false
})
const weights = DiscTransmission.WEIGHTS
const ratio = DECK_SHELL_RATIO
const extent = Math.asinh(Math.sqrt(2 * ratio + 1)+1)
const fieldShader = (size: number) => `
  precision highp float;
  precision highp int;
  ${SURFACE_TRANSMISSION_GLSL}
  out vec4 result;
  void main() {
    vec2 grid = (gl_FragCoord.xy / ${size}.0 - .5) * ${2 * extent};
    // Vertical surfaceBeam has zero horizontal reach. Coordinates are
    // displacements in the very same noise plane as the native shell.
    result = vec4(surfaceBeam(sinh(grid) * layerHeight / fieldScale, vec3(0.,1.,0.)));
  }`

const prefixShader = (width: number, height: number, steps: number, sheet: boolean) => AtmosphereTables.COMMON + `
  uniform vec4 uCieX[4], uCieY[4], uCieZ[4], uScotopic[4];
  uniform float uObserverRadius, deckHeight;
  layout(location=0) out vec4 lost;
  layout(location=1) out vec4 prefix;
  layout(location=2) out vec4 through;

  ${sheet ? `
  uniform vec3 rays[9];
  uniform sampler2D field;
  uniform vec2 shift;
  // p relative to observer, c = squared cloud radius minus squared radial
  // distance at p (expanded to avoid cancellation). Each ray has its own hit.
  float visibility(vec3 p, float c) {
    float mean = 0.;
    for (int j=0; j<9; ++j) {
      vec3 l = rays[j];
      float b = dot(p,l) + uObserverRadius*l.y;
      float root = sqrt(max(0.,b*b+c));
      float t = b >= 0. ? c/(b+root) : root-b;
      vec3 d = normalize(p+t*l);

      // Map the physical intersection through the shell's native texture
      // parameterisation, including its fixed curvature in noise coordinates.
      float s = max(d.y,0.)*${ratio}.0;
      vec2 q = d.xz * (${2 * ratio + 1}.0/(s+sqrt(s*s+${2 * ratio + 1}.0))) + shift;
      vec2 uv = .5 + asinh(q) / ${2 * extent};
      float v = textureLod(field, uv, 0.).r;
      int rank = abs(j%3-1) + abs(j/3-1);
      mean += v * (rank==0 ? ${weights[0]} : (rank==1 ? ${weights[1]} : ${weights[2]}));
    }
    return clamp(mean,0.,1.);
  }

  ` : fieldVisibility}
  vec4 convert(vec4 a, int k) {
    return vec4(dot(a,uCieX[k]),dot(a,uCieY[k]),dot(a,uCieZ[k]),dot(a,uScotopic[k]));
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / vec2(${width}.0,${height}.0);
    float az = (uv.x-.5)*2.*PI;
    float dip = acos(GROUND/uObserverRadius);
    float el = uv.y*(PI*.5+dip)-dip;
    vec3 dir = vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
    float r = uObserverRadius;
    float c = deckHeight*(2.*r+deckHeight);
    float b = r*dir.y;
    float len = c/(b+sqrt(b*b+c));
    float angle = dot(dir,rays[4]);
    float pr = rayleighPhase(angle), pa = aerosolPhase(angle);
    vec4 sum[4], loss[4], T[4], beam[4], multi[4];
    for(int k=0;k<4;k++){sum[k]=vec4(0.);loss[k]=vec4(0.);T[k]=vec4(1.);}
    vec2 column=vec2(0.);
    const int N=${steps};
    for(int i=0;i<N;i++){
      float a=float(i)/float(N), z=float(i+1)/float(N);
      float t=len*.5*(a*a+z*z), dt=len*(z*z-a*a);
      float increase=t*(2.*b+t);
      float radius=sqrt(r*r+increase);
      float mu=(r*rays[4].y+t*angle)/radius;
      float h=radius-GROUND, dr=rayleighDensity(h), da=aerosolDensity(h);
      column+=vec2(dr,da)*dt;
      float blocked=1.-visibility(dir*t,max(0.,c-increase));
      transmittanceToTop(radius,mu,beam);
      multipleAt(radius,mu,multi);
      float lit=distanceToGround(radius,mu)>=0.?0.:1.;
      for(int k=0;k<4;k++){
        vec4 rs=uRayleigh[k]*dr, aerosols=uAerosolScattering[k]*da;
        vec4 tau=(rs+uAerosolExtinction[k]*da+uOzone[k]*ozoneDensity(h))*dt;
        vec4 kept=exp(-tau);
        vec4 path=T[k]*dt*mix((1.-kept)/max(tau,vec4(1e-30)),1.-tau*.5+tau*tau/6.,lessThan(tau,vec4(.01)));
        vec4 direct=lit*beam[k]*(rs*pr+aerosols*pa);
        sum[k]+=path*(direct+multi[k]*(rs+aerosols));
        loss[k]+=path*direct*blocked;
        T[k]*=kept;
      }
    }
    lost=vec4(0.); prefix=vec4(0.);
    for(int k=0;k<4;k++){
      lost+=convert(loss[k],k);
      prefix+=convert(sum[k],k);
    }
    // Same RGB approximation for materials as AerialVolume.
    vec3 tau=vec3(${air.rayleigh.join(",")})*column.x
      +vec3(${air.aerosol.join(",")})*(AEROSOL_HEIGHT*uAerosolExtinction[1].w*column.y);
    through=vec4(exp(-tau),exp(min(len/${CLOUD_AIR_LENGTH_M}.,10.)));
  }`

const lookup = `
  uniform sampler2D uLost;
  vec2 shaftUv(vec3 d) {
    float a = length(d.xz) > 1e-6 ? atan(d.x,-d.z) : 0.;
    return vec2(.5+a/(2.*PI),(asin(clamp(d.y,-1.,1.))+uHorizonDip)/(.5*PI+uHorizonDip));
  }
  vec4 lossAt(vec2 uv) { return uSunScale * textureLod(uLost,uv,0.); }
`

const foreground = `
  uniform sampler2D uPrefix, uThrough;
  vec3 eyeOf(vec4 a) { return relativeOf(a.xyz*uExposureScale,a.w*uExposureScale); }
  vec3 withForeground(vec3 dir, vec3 color, float alpha) {
    vec2 uv = shaftUv(dir);
    vec4 clear = nativeLight(dir);
    vec4 corrected = clear - lossAt(uv);
    vec4 behind = clear - uSunScale * textureLod(uPrefix,uv,0.);
    // The blend already retains (1-alpha) times the corrected dome.
    // Complete the response of the whole XYZ + scotopic sum at the eye.
    vec3 base = eyeOf(corrected);
    return color * textureLod(uThrough,uv,0.).rgb + base + (eyeOf(corrected-alpha*behind)-base)/alpha;
  }
`

const size = 1024, width = 512, height = 128

/** Single solar scattering along the common clear path before the nearest
 * cloud base. The angular integral is shared by the sky and all receivers. */
export class SolarShafts {
  private readonly field?: WebGLRenderTarget
  private readonly volume?: SolarField
  private readonly result = new WebGLRenderTarget(width, height, { count: 3, type: FloatType, minFilter: LinearFilter,
    magFilter: LinearFilter, wrapS: RepeatWrapping, depthBuffer: false })
  private readonly anchor = new Vector3()
  private readonly map?: RawShaderMaterial
  private readonly pass: RawShaderMaterial
  private readonly sheet?: CloudUniforms
  private readonly previous = new Vector3()
  private readonly rays = Array.from({ length: 9 }, () => new Vector3())
  private shape?: string
  private key?: string

  constructor(private readonly sky: ScatteredSky, private readonly layers: SolarLayer[], private readonly source: DiscTransmission) {
    // The thin sheet has a cheaper exact translation cache, independent of the Sun.
    const first = layers[0].layer
    if (layers.length === 1 && !(first instanceof VolumetricCloudLayer)) {
      this.sheet = first
      this.field = new WebGLRenderTarget(size, size, { format: RedFormat, type: HalfFloatType, depthBuffer: false })
      this.map = shader({ ...first, fieldOffset: { value: this.anchor } }, fieldShader(size))
    } else {
      this.volume = new SolarField(layers, source, sky.tables)
    }
    this.pass = shader({ ...sky.tables.pathInputs.uniforms, rays: { value: source.directions },
      deckHeight: { value: 0 }, field: { value: (this.field ?? this.volume!.target).texture },
      span: this.volume?.span ?? { value: 0 }, shift: { value: [0, 0] } }, prefixShader(width, height, 48, !!this.sheet))
    sky.material.uniforms.uLost = { value: this.result.textures[0] }
    sky.material.fragmentShader = ScatteredSky.fragment(lookup)
    sky.material.needsUpdate = true
    for (const { layer, material } of layers) {
      Object.assign(material.uniforms, sky.material.uniforms, {
        uPrefix: { value: this.result.textures[1] }, uThrough: { value: this.result.textures[2] }
      })
      const code = ScatteredSky.radianceShader() + lookup + foreground
      material.fragmentShader = layer instanceof VolumetricCloudLayer ? cloudPictureFragment(code) : cloudFragment(code)
      material.needsUpdate = true
    }
  }

  matches(layers: SolarLayer[]): boolean {
    return layers.length === this.layers.length && layers.every(({material},i) => material === this.layers[i].material)
  }

  private updateSheet(u: CloudUniforms, playing: boolean): boolean {
    const offset = u.fieldOffset.value, h = u.layerHeight.value
    const shape = [h, u.fieldScale.value, u.fibrous.value, openingKey(u), u.coverage.value, u.opticalDensity.value].join(",")
    if (shape === this.shape && offset.distanceTo(this.previous) <= (playing ? h * 2 * extent / (32 * size) : 0)) return false
    if (shape !== this.shape || Math.max(Math.abs(this.anchor.x-offset.x), Math.abs(this.anchor.z-offset.z)) > h * 0.9) {
      this.anchor.copy(offset)
      this.sky.tables.drawPath(this.map!, this.field!)
      this.shape = shape
    }
    this.pass.uniforms.shift.value = [(offset.x - this.anchor.x) / h, (offset.z - this.anchor.z) / h]
    this.previous.copy(offset)
    return true
  }

  update(playing: boolean): void {
    const tables = this.sky.tables
    const height = Math.min(...this.layers.map(layerHeight))
    const r = this.pass.uniforms.uObserverRadius.value, ground = AtmosphereProfile.GROUND_RADIUS_M
    const key = [height, tables.pathInputs.key, r].join(",")
    const sunChanged = this.rays.some((ray,i) => ray.distanceTo(this.source.directions[i]) > (playing ? .00005 : 0))
    const reach = Math.sqrt((r-ground)*(r+ground)) + Math.sqrt((r+height-ground)*(r+height+ground))
    const changed = this.sheet ? this.updateSheet(this.sheet, playing) : this.volume!.update(playing, height, reach, sunChanged)
    if (!changed && !sunChanged && key === this.key) return
    this.pass.uniforms.deckHeight.value = height
    tables.drawPath(this.pass, this.result)
    this.rays.forEach((ray, i) => ray.copy(this.source.directions[i]))
    this.key = key
  }

  dispose(): void {
    const sky = this.sky.material
    for (const {layer, material} of this.layers) {
      for (const name of [...Object.keys(sky.uniforms), "uPrefix", "uThrough"]) delete material.uniforms[name]
      material.fragmentShader = layer instanceof VolumetricCloudLayer ? cloudPictureFragment() : cloudFragment()
      material.needsUpdate = true
    }
    delete sky.uniforms.uLost
    sky.fragmentShader = ScatteredSky.fragment()
    sky.needsUpdate = true
    this.map?.dispose()
    this.pass.dispose()
    this.field?.dispose()
    this.volume?.dispose()
    this.result.dispose()
  }
}
