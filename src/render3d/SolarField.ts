import { CustomBlending, DstColorFactor, GLSL3, HalfFloatType, RawShaderMaterial, RedFormat,
  WebGLRenderTarget, ZeroFactor, type ShaderMaterial } from "three"
import { SURFACE_TRANSMISSION_GLSL, type CloudUniforms } from "./CloudSystem.js"
import { cloudTransmissionShader, VolumetricCloudLayer } from "./VolumetricClouds.js"
import { extinctionState, withinDrift } from "./CloudExtinction.js"
import type { AtmosphereTables } from "./AtmosphereTables.js"
import { DiscTransmission } from "./DiscTransmission.js"

export type SolarLayer = { layer: VolumetricCloudLayer | CloudUniforms; material: ShaderMaterial }
export const layerHeight = ({ layer }: SolarLayer) => layer instanceof VolumetricCloudLayer
  ? layer.uniforms.baseM.value - layer.uniforms.eyeM.value : -layer.uBelowM.value

// A plane perpendicular to each ray, through the eye. Rotate the horizontal
// axes onto it without dividing by the elevation or choosing a pole at noon.
// The sign of the rotation reverses for the inverse (dot products below).
const projection = `
  uniform vec3 rays[9];
  uniform float span;
  const float SCALE = 300.;
  vec3 fromPlane(vec2 q, vec3 l) {
    float a = dot(q,l.xz);
    vec2 h = q - l.xz*(a/(1.+l.y));
    return vec3(h.x,-a,h.y);
  }
  vec2 toPlane(vec3 p, vec3 l) {
    return p.xz - l.xz*(p.y + dot(p.xz,l.xz)/(1.+l.y));
  }`

const weights = DiscTransmission.WEIGHTS
const n = 161
const half = (n-1)/2
export const fieldVisibility = `
  ${projection}
  uniform sampler2D field;
  float visibility(vec3 p, float c) {
    float mean = 0.;
    for (int j=0; j<9; ++j) {
      vec2 q = asinh(toPlane(p, rays[j])/SCALE)/span;
      vec2 tile = vec2(j%3, j/3);
      vec2 uv = (tile + .5 + clamp(q,-1.,1.)*(${half}.0/${n}.0))/3.;
      int rank = abs(j%3-1) + abs(j/3-1);
      mean += textureLod(field,uv,0.).r * (rank==0 ? ${weights[0]} : (rank==1 ? ${weights[1]} : ${weights[2]}));
    }
    return clamp(mean,0.,1.);
  }`

// From any point below all the bases the part of a parallel ray in each
// layer is the same. Take the outward roots, even if the plane itself is
// beyond the shell. The local cloud clip and extinction are the same as
// for the solar disc and the shadows received on the ground.
const volumePath = `
  float beam(vec3 o, vec3 l) {
    float c = dot(o,o) + 2.*(R+eyeM)*o.y;
    vec2 inner = rootsFrom(l.y,baseM,0.,c);
    if (inner.x > inner.y) return 1.;
    vec2 outer = rootsFrom(l.y,baseM+thicknessM,0.,c);
    return integrateCloud(o,l,inner.y,outer.y);
  }`
const surfacePath = `
  uniform float heightM, observerRadius;
  float beam(vec3 o, vec3 l) {
    float b = observerRadius*l.y;
    float c = heightM*(2.*observerRadius+heightM) - dot(o,o) - 2.*observerRadius*o.y;
    if (b*b+c < 0.) return 1.;
    float t = c/(b+sqrt(b*b+c));
    return surfaceBeam(vec2(0.), normalize(o+t*l));
  }`

const fragment = (volume: boolean) => `
  precision highp float;
  precision highp int;
  ${volume ? cloudTransmissionShader("") + volumePath : SURFACE_TRANSMISSION_GLSL + surfacePath}
  ${projection}
  out vec4 result;
  void main() {
    ivec2 tile = ivec2(gl_FragCoord.xy)/${n};
    vec2 q = (gl_FragCoord.xy - (vec2(tile)+.5)*${n}.0)/${half}.0;
    vec3 l = rays[3*tile.y+tile.x];
    result = vec4(beam(fromPlane(sinh(q*span)*SCALE,l),l));
  }`

/** Keep the nine transmissions separate until AFTER all the decks have
 * contributed. Averages multiplied together admit spurious light paths. */
export class SolarField {
  readonly target = new WebGLRenderTarget(3*n,3*n,{ type: HalfFloatType, format: RedFormat, depthBuffer: false })
  readonly span = { value: 0 }
  private readonly passes: RawShaderMaterial[]
  private previous: number[] = []

  constructor(private readonly layers: SolarLayer[], source: DiscTransmission, private readonly tables: AtmosphereTables) {
    this.passes = layers.map(({layer}, i) => {
      const volume = layer instanceof VolumetricCloudLayer
      return new RawShaderMaterial({
        uniforms: { ...(volume ? layer.uniforms : layer), rays: { value: source.directions }, span: this.span,
          heightM: { value: 0 }, observerRadius: tables.pathInputs.uniforms.uObserverRadius },
        glslVersion: GLSL3, depthTest: false, depthWrite: false,
        ...(i ? { transparent: true, blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor } : {}),
        vertexShader: "in vec3 position; void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: fragment(volume)
      })
    })
  }

  update(playing: boolean, height: number, reach: number, sunChanged: boolean): boolean {
    const state = this.layers.flatMap(({layer},i) => {
      if (!(layer instanceof VolumetricCloudLayer)) this.passes[i].uniforms.heightM.value = -layer.uBelowM.value
      return extinctionState(layer)
    })
    // The full path to the depressed horizon fits on every plane.
    const span = Math.asinh(reach/300)
    const tolerance = playing ? Math.min(2, height/256, 300*span/(12*half)) : 0
    if (!sunChanged && span === this.span.value && withinDrift(state, this.previous, tolerance)) return false
    this.previous = state
    this.span.value = span
    this.passes.forEach((pass,i) => {
      this.tables.drawPath(pass,this.target,i>0)
    })
    return true
  }

  dispose(): void {
    this.passes.forEach(pass => pass.dispose())
    this.target.dispose()
  }
}
