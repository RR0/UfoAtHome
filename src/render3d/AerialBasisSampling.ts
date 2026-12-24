import {AtmosphereTables} from "./AtmosphereTables.js"
import {directPathFragment, directPathHeight, pathWidth} from "./AerialVolume.js"
import {DataTexture, HalfFloatType, RedFormat, LinearFilter} from "three"

/** Separable 0/1 ramps recover hardware interpolation weights at the native
 * atlas dimensions, without assuming a device's fractional filter precision.
 * Only 2 * (965 + 1450) bytes; the physical atlas is never allocated here. */
export class AerialBasisFilter {
  private readonly x: DataTexture
  private readonly y: DataTexture
  readonly uniforms: {aerialBasisWeightX: {value: DataTexture}, aerialBasisWeightY: {value: DataTexture}}
  readonly bytes = 2 * (pathWidth + directPathHeight)
  constructor() {
    const make = (width: number, height: number) => {
      const data = new Uint16Array(width * height)
      for (let i=0;i<data.length;i++) data[i] = i % 2 ? 0x3c00 : 0
      const texture = new DataTexture(data,width,height,RedFormat,HalfFloatType)
      texture.minFilter = texture.magFilter = LinearFilter
      texture.needsUpdate = true
      return texture
    }
    this.x = make(pathWidth,1); this.y = make(1,directPathHeight)
    this.uniforms = {aerialBasisWeightX: {value:this.x}, aerialBasisWeightY: {value:this.y}}
  }
  dispose(): void { this.x.dispose(); this.y.dispose() }
}

// Reuse the native expressions verbatim; do not substitute a continuous phase
// model for the four neighbours of the native 193 x 145 angular grid.
const common = AtmosphereTables.COMMON
const phaseStart = common.indexOf("    float rayleighPhase(")
const phaseEnd = common.indexOf("    vec2 transmittanceUv(", phaseStart)
const sourceStart = directPathFragment.indexOf("  vec3 radiance(")
const mainStart = directPathFragment.indexOf("  void main() {")
const bodyStart = directPathFragment.indexOf("{", mainStart) + 1
if (phaseStart < 0 || phaseEnd < 0 || sourceStart < 0 || mainStart < 0
  || !directPathFragment.includes("int col = int(gl_FragCoord.x), row = int(gl_FragCoord.y);")) {
  throw Error("Native aerial source sampling contract changed")
}
const constant = (name: string) => {
  const found = common.match(new RegExp(`const float ${name} = [^;]+;`))
  if (!found) throw Error("Missing native aerial phase constant")
  return found[0]
}
const namespace = (text: string) => {
  for (const [from,to] of Object.entries({PI:"abPi",AEROSOL_G:"abG",rayleighPhase:"abRayleighPhase",
    aerosolPhase:"abAerosolPhase",radiance:"abRadiance",source:"abSource",uTerms:"aerialBasisTerms",
    uSourceMu:"aerialBasisMu",uSunMoon:"aerialBasisLights"})) {
    text = text.replace(new RegExp(`\\b${from}\\b`,"g"),to)
  }
  return text
}
const pixelBody = directPathFragment.slice(bodyStart,directPathFragment.lastIndexOf("}"))
  .replace("int col = int(gl_FragCoord.x), row = int(gl_FragCoord.y);","int col = pixel.x, row = pixel.y;")

/** Optional on-demand evaluation of the existing direct-source companion.
 * No multiple-scattering term or independent gamut clamp enters this sampler.
 * Metadata/texture epochs and scene exposure remain the consumer's duty.
 * Pixel-centre evaluation reuses native expressions. Between centres, explicit
 * Float32 bilinear arithmetic can differ from hardware filtering; validate its
 * rounding allowance rather than claiming bit identity with every backend.
 */
export const AERIAL_BASIS_SAMPLING_GLSL = `
uniform highp sampler2D aerialBasisTerms;
uniform vec2 aerialBasisMu;
uniform vec4 aerialBasisLights;
uniform highp sampler2D aerialBasisWeightX,aerialBasisWeightY;
${namespace(constant("PI")+"\n"+constant("AEROSOL_G")+"\n"+common.slice(phaseStart,phaseEnd)+directPathFragment.slice(sourceStart,mainStart))}
vec3 aerialBasisPixel(ivec2 pixel){
 vec4 outColor;
 ${namespace(pixelBody)}
 return outColor.rgb;
}
vec3 aerialBasisFiltered(vec2 uv){
 vec2 p=uv*vec2(${pathWidth}.,${directPathHeight}.)-.5;
 ivec2 at=ivec2(floor(p)),last=ivec2(${pathWidth-1},${directPathHeight-1});
 vec2 f=vec2(textureLod(aerialBasisWeightX,vec2(uv.x,.5),0.).r,
   textureLod(aerialBasisWeightY,vec2(.5,uv.y),0.).r);
 if((at.x&1)!=0)f.x=1.-f.x;
 if((at.y&1)!=0)f.y=1.-f.y;
 vec3 a=aerialBasisPixel(clamp(at,ivec2(0),last));
 vec3 b=aerialBasisPixel(clamp(at+ivec2(1,0),ivec2(0),last));
 vec3 c=aerialBasisPixel(clamp(at+ivec2(0,1),ivec2(0),last));
 vec3 d=aerialBasisPixel(clamp(at+ivec2(1),ivec2(0),last));
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
}
`
