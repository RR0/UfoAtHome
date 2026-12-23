/** Multisample cache metadata, not a colour or a depth attachment.
 * Four 9-bit digits fit exactly in RGBA16F. Their squared norm fits in
 * Float32, including every quarter arising from a 1/2/4-sample resolve.
 * Equality of the resolved second moment and squared resolved mean proves
 * that every sample contains the same depth AND confidence code.
 * Subnormal depths are rejected because GPU comparisons can flush them to zero.
 * This certifies metadata coherence only: cached radiance must be a function
 * of that canonical pixel-centre path and the same immutable field snapshot.
 */
export interface HistoryDepthRecord {digits:readonly number[];square:number}
export interface DecodedHistoryDepth {depth:number;level:number;relativeErrorCap:number}
const bits=new DataView(new ArrayBuffer(4))
export function encodeHistoryDepth(depth:number,level:number):HistoryDepthRecord {
  if(!Number.isFinite(depth)||depth<0||depth>1||Math.fround(depth)!==depth||!Number.isInteger(level)||level<0||level>63)throw Error("Invalid history depth record")
  bits.setFloat32(0,depth,true)
  const word=(bits.getUint32(0,true)|((level>>>4)<<30))>>>0
  const digits=Array.from({length:4},(_,i)=>((word>>>(8*i))&255)+(((level>>>i)&1)*256))
  return {digits,square:digits.reduce((v,d)=>v+d*d,0)}
}
export function decodeHistoryDepth(record:HistoryDepthRecord):DecodedHistoryDepth|undefined {
  const d=record.digits
  if(d.length!==4||!d.every(v=>Number.isInteger(v)&&v>=0&&v<=511)||!Number.isFinite(record.square)||record.square!==d.reduce((v,x)=>v+x*x,0))return
  let word=0,level=0
  for(let i=0;i<4;i++){word|=(d[i]&255)<<(8*i);level|=(d[i]>>>8)<<i}
  level|=(word>>>30)<<4
  if(level===63||(word&0x3fffffff)<0x00800000||(word&0x3fffffff)>0x3f800000)return
  bits.setUint32(0,word&0x3fffffff,true)
  const depth=bits.getFloat32(0,true)
  if(!(depth>0&&depth<=1))return
  return {depth,level,relativeErrorCap:(level+1)/64}
}
/** Smallest representable confidence cap; 63 is the invalid/refresh sentinel. */
export function historyConfidenceLevel(errorBound:readonly number[],tolerance:readonly number[]):number {
  if(errorBound.length!==3||tolerance.length!==3||!errorBound.every(v=>Number.isFinite(v)&&v>=0)||!tolerance.every(v=>Number.isFinite(v)&&v>0))throw Error("Invalid history confidence")
  for(let level=0;level<63;level++)if(errorBound.every((v,c)=>v<=tolerance[c]*((level+1)/64)))return level
  return 63
}
export const HISTORY_DEPTH_RECORD_GLSL=`
// Metadata targets: RGBA16F digits + one RGBA32F component for squared norm.
// Only 1, 2 or 4 samples; nearest fetches, no blending, no tone mapping.
vec4 historyDepthDigits(float depth, uint level) {
  if(isnan(depth)||isinf(depth)||depth<=0.||depth>1.||level>63u){depth=0.;level=63u;}
  uint word=floatBitsToUint(depth)|((level>>4u)<<30u);
  return vec4(float((word&255u)+((level&1u)<<8u)),
    float(((word>>8u)&255u)+(((level>>1u)&1u)<<8u)),
    float(((word>>16u)&255u)+(((level>>2u)&1u)<<8u)),
    float(((word>>24u)&255u)+(((level>>3u)&1u)<<8u)));
}
bool decodeHistoryDepth(vec4 digits,float square,out float depth,out float errorCap) {
  depth=0.;errorCap=1.;
  if(any(isnan(digits))||any(isinf(digits))||isnan(square)||isinf(square)
    ||any(lessThan(digits,vec4(0.)))||any(greaterThan(digits,vec4(511.)))
    ||any(notEqual(digits,floor(digits)))||dot(digits,digits)!=square)return false;
  uvec4 d=uvec4(digits);
  uint word=(d.x&255u)|((d.y&255u)<<8u)|((d.z&255u)<<16u)|((d.w&255u)<<24u);
  uint level=(d.x>>8u)|((d.y>>8u)<<1u)|((d.z>>8u)<<2u)|((d.w>>8u)<<3u)|((word>>30u)<<4u);
  depth=uintBitsToFloat(word&0x3fffffffu);errorCap=float(level+1u)/64.;
  return level<63u&&(word&0x3fffffffu)>=0x00800000u&&(word&0x3fffffffu)<=0x3f800000u;
}
`
