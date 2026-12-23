import { GLSL3, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, RawShaderMaterial, RGBAIntegerFormat, Scene, Mesh, UnsignedIntType, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three"
import { CLOUD_FIELD_SIZE } from "../engine/atmosphere/CloudField.js"

/** Integer storage avoids flushing packed half bits as floating-point subnormals.
 * Half endpoints are explicitly rounded outwards; parent nodes only select extrema. */
export const CLOUD_BOUNDS_PACKING = `
float boundsHalf(uint h){
  uint signbit=(h&32768u)<<16u,e=(h>>10u)&31u,m=h&1023u;
  if(e==0u)return ((signbit==0u)?1.:-1.)*float(m)*5.960464477539063e-8;
  return uintBitsToFloat(signbit|((e+112u)<<23u)|(m<<13u));
}
uint boundsHalfTruncate(float v){
  uint f=floatBitsToUint(v),s=(f>>16u)&32768u,m=f&8388607u;
  int e=int((f>>23u)&255u)-127;
  if(e < -24)return s;
  if(e < -14)return s|((m|8388608u)>>uint(-e-1));
  return s|(uint(e+15)<<10u)|(m>>13u);
}
uint boundsHalfDown(float v){
  uint h=boundsHalfTruncate(v);
  if(boundsHalf(h)>v)h=(h&32768u)==0u?h-1u:h+1u;
  return h;
}
uint boundsHalfUp(float v){
  uint h=boundsHalfTruncate(v);
  if(boundsHalf(h)<v)h=(h&32768u)==0u?h+1u:h-1u;
  return h;
}
uint boundsPack(vec2 v){return boundsHalfDown(v.x)|(boundsHalfUp(v.y)<<16u);}
vec2 boundsUnpack(uint v){return vec2(boundsHalf(v&65535u),boundsHalf(v>>16u));}
// Three positive e5m5 upper bounds and one invalid flag occupy the former flag word.
uint boundsCurveCode(float v){return min(1023u,(boundsHalfUp(v)+31u)>>5u);}
uint boundsMetadata(vec3 v,uint invalid){return boundsCurveCode(v.x)|(boundsCurveCode(v.y)<<10u)|(boundsCurveCode(v.z)<<20u)|(invalid<<30u);}
bool boundsMetadataValid(uint v){return (v&1073741824u)==0u;}
vec3 boundsMetadataUnpack(uint v){return vec3(boundsHalf((v&1023u)<<5u),boundsHalf(((v>>10u)&1023u)<<5u),boundsHalf(((v>>20u)&1023u)<<5u));}
uint boundsMetadataUnion(uvec4 v){
  uvec4 a=v&1023u,b=(v>>10u)&1023u,c=(v>>20u)&1023u;
  return max(max(a.x,a.y),max(a.z,a.w))|(max(max(b.x,b.y),max(b.z,b.w))<<10u)
    |(max(max(c.x,c.y),max(c.z,c.w))<<20u)|((v.x|v.y|v.z|v.w)&1073741824u);
}
`

const side = 128, width = 256
const vertex = "in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}"
const fragment = `precision highp float;precision highp int;
uniform highp sampler2D uCloud;
#ifdef CLOUD_FIELD_SIGNED
const vec2 fieldDomain=vec2(-1.,1.);
#else
const vec2 fieldDomain=vec2(0.,1.);
#endif
uniform highp usampler2D uPrevious;
uniform int uLevel,uDestination,uSource;
layout(location=0)out highp uvec4 result;
${CLOUD_BOUNDS_PACKING}
uvec4 packed(vec2 t,vec2 x,vec2 y,uint metadata){return uvec4(boundsPack(t),boundsPack(x),boundsPack(y),metadata);}
float field(ivec2 p){return texelFetch(uCloud,clamp(p,ivec2(0),ivec2(96)),0).r;}
float jumpBound(float a,float b,float c){return a==b&&b==c?0.:abs(c-2.*b+a)+.000001;}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)-ivec2(uDestination,0);
  if(uLevel==0){
    ivec2 a=min(p,ivec2(${CLOUD_FIELD_SIZE-1})),b=min(p+1,ivec2(${CLOUD_FIELD_SIZE-1}));
    vec4 v=vec4(texelFetch(uCloud,a,0).r,texelFetch(uCloud,ivec2(b.x,a.y),0).r,texelFetch(uCloud,ivec2(a.x,b.y),0).r,texelFetch(uCloud,b,0).r);
    bool invalid=any(isnan(v))||any(isinf(v))||any(lessThan(v,vec4(fieldDomain.x)))||any(greaterThan(v,vec4(fieldDomain.y)));
    vec2 t=vec2(min(min(v.x,v.y),min(v.z,v.w)),max(max(v.x,v.y),max(v.z,v.w)));
    vec2 dx=vec2(min(v.y-v.x,v.w-v.z),max(v.y-v.x,v.w-v.z));
    vec2 dy=vec2(min(v.z-v.x,v.w-v.y),max(v.z-v.x,v.w-v.y));
    // Covers subtraction rounding even for Float32 input fields, not just native HalfFloat maps.
    float mixed=v.x==v.y&&v.x==v.z&&v.x==v.w?0.:abs(v.w-v.y-v.z+v.x)+.000001;
    float jx=max(max(jumpBound(field(a-ivec2(1,0)),v.x,v.y),jumpBound(field(ivec2(a.x-1,b.y)),v.z,v.w)),
      max(jumpBound(v.x,v.y,field(ivec2(b.x+1,a.y))),jumpBound(v.z,v.w,field(b+ivec2(1,0)))));
    float jy=max(max(jumpBound(field(a-ivec2(0,1)),v.x,v.z),jumpBound(field(ivec2(b.x,a.y-1)),v.y,v.w)),
      max(jumpBound(v.x,v.z,field(ivec2(a.x,b.y+1))),jumpBound(v.y,v.w,field(b+ivec2(0,1)))));
    result=packed(t,dx+vec2(-1.,1.)*1.1920928955078125e-7,dy+vec2(-1.,1.)*1.1920928955078125e-7,boundsMetadata(vec3(mixed,jx,jy),invalid?1u:0u));
  }else{
    ivec2 q=p*2+ivec2(uSource,0);
    uvec4 a=texelFetch(uPrevious,q,0),b=texelFetch(uPrevious,q+ivec2(1,0),0),c=texelFetch(uPrevious,q+ivec2(0,1),0),d=texelFetch(uPrevious,q+1,0);
    vec2 t0=boundsUnpack(a.x),t1=boundsUnpack(b.x),t2=boundsUnpack(c.x),t3=boundsUnpack(d.x);
    vec2 x0=boundsUnpack(a.y),x1=boundsUnpack(b.y),x2=boundsUnpack(c.y),x3=boundsUnpack(d.y);
    vec2 y0=boundsUnpack(a.z),y1=boundsUnpack(b.z),y2=boundsUnpack(c.z),y3=boundsUnpack(d.z);
    result=packed(vec2(min(min(t0.x,t1.x),min(t2.x,t3.x)),max(max(t0.y,t1.y),max(t2.y,t3.y))),
      vec2(min(min(x0.x,x1.x),min(x2.x,x3.x)),max(max(x0.y,x1.y),max(x2.y,x3.y))),
      vec2(min(min(y0.x,y1.x),min(y2.x,y3.x)),max(max(y0.y,y1.y),max(y2.y,y3.y))),boundsMetadataUnion(uvec4(a.w,b.w,c.w,d.w)));
  }
}`

/** GPU-only min/max/gradient hierarchy of the resolved cloud map. No readback.
 * Owned viewports are changed, while the caller's framebuffer, cube face, mip and clear state return unchanged. */
export class CloudFieldBounds {
  private source?:Texture
  /** Identity/initialization only: GPU writes do not increment Texture.version. */
  matches(map:Texture):boolean{return this.source!==undefined&&this.source===map}
  readonly targets = [0,1].map(()=>new WebGLRenderTarget(width,side,{type:UnsignedIntType,format:RGBAIntegerFormat,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false}))
  readonly even = this.targets[0].texture
  readonly odd = this.targets[1].texture
  private readonly camera = new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly scene = new Scene()
  private readonly geometry = new PlaneGeometry(2,2)
  private readonly material = new RawShaderMaterial({glslVersion:GLSL3,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,blending:NoBlending,
    uniforms:{uCloud:{value:null},uPrevious:{value:this.odd},uLevel:{value:0},uDestination:{value:0},uSource:{value:0}}})
  constructor(readonly signed=false){
    if(typeof signed!=="boolean")throw Error("Invalid cloud bounds domain")
    if(signed)this.material.defines.CLOUD_FIELD_SIGNED=1
    const quad=new Mesh(this.geometry,this.material);quad.frustumCulled=false;this.scene.add(quad)}
  update(renderer:WebGLRenderer,cloud:Texture):void {
    const image=cloud.image as {width?:number,height?:number}|undefined
    if(image?.width!==CLOUD_FIELD_SIZE||image?.height!==CLOUD_FIELD_SIZE)throw Error("Cloud bounds require the resolved 97×97 map")
    this.source=undefined
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
    try{
      renderer.autoClear=false
      renderer.initRenderTarget(this.targets[0]);renderer.initRenderTarget(this.targets[1])
      this.material.uniforms.uCloud.value=cloud
      for(let level=0;level<8;level++){
        const size=side>>level,offset=width-(width>>level),target=this.targets[level&1]
        target.viewport.set(offset,0,size,size)
        target.scissorTest=false
        this.material.uniforms.uLevel.value=level
        this.material.uniforms.uDestination.value=offset
        this.material.uniforms.uSource.value=level===0?0:width-(width>>(level-1))
        this.material.uniforms.uPrevious.value=this.targets[1-(level&1)].texture
        this.material.uniformsNeedUpdate=true
        renderer.setRenderTarget(target);renderer.render(this.scene,this.camera)
      }
      this.source=cloud
    }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
  }
  dispose(){this.source=undefined;this.targets.forEach(t=>t.dispose());this.material.dispose();this.geometry.dispose()}
}

/** Conservative raw bilinear-field bounds in grid coordinates (0..96).
 * Query covers every intersected cell, including both sides of grid boundaries.
 * It returns (min T,max T,min dT/dx,max dT/dx) and a separate y interval.
 * These are bounds on the ideal bilinear field, not hardware-filter rounding. */
export const CLOUD_BOUNDS_QUERY = `
uniform highp usampler2D cloudBoundsEven,cloudBoundsOdd;
${CLOUD_BOUNDS_PACKING}
uvec4 cloudBoundsNode(ivec2 p,int level,highp usampler2D cloudBoundsEven,highp usampler2D cloudBoundsOdd){
  p.x+=256-(256>>level);
  return (level&1)==0?texelFetch(cloudBoundsEven,p,0):texelFetch(cloudBoundsOdd,p,0);
}
uvec4 cloudBoundsNode(ivec2 p,int level){return cloudBoundsNode(p,level,cloudBoundsEven,cloudBoundsOdd);}
struct CloudRawBounds{vec2 value;vec2 dx;vec2 dy;bool valid;};
CloudRawBounds cloudRawBounds(vec2 lower,vec2 upper,highp usampler2D cloudBoundsEven,highp usampler2D cloudBoundsOdd){
  CloudRawBounds r;
  r.valid=!any(isnan(lower))&&!any(isinf(lower))&&!any(isnan(upper))&&!any(isinf(upper))&&all(lessThanEqual(lower,upper));
  if(!r.valid){r.value=vec2(0.,1.);r.dx=r.dy=vec2(-1.,1.);return r;}
  lower=clamp(lower,vec2(0.),vec2(96.));upper=clamp(upper,vec2(0.),vec2(96.));
  ivec2 lo=max(ivec2(ceil(lower))-1,ivec2(0)),hi=min(ivec2(floor(upper)),ivec2(96));
  // Choose the finest level actually covered by at most 2×2 nodes, including alignment.
  // Sizing by rectangle width alone needlessly includes up to 4×4 leaf cells for a 2×2 query.
  int level=0;
  for(int i=0;i<7;i++){if(any(greaterThan((hi>>level)-(lo>>level),ivec2(1))))level++;}
  ivec2 a=lo>>level,b=hi>>level;
  uvec4 n[4];n[0]=cloudBoundsNode(a,level,cloudBoundsEven,cloudBoundsOdd);n[1]=cloudBoundsNode(ivec2(b.x,a.y),level,cloudBoundsEven,cloudBoundsOdd);
  n[2]=cloudBoundsNode(ivec2(a.x,b.y),level,cloudBoundsEven,cloudBoundsOdd);n[3]=cloudBoundsNode(b,level,cloudBoundsEven,cloudBoundsOdd);
  r.value=r.dx=r.dy=vec2(1.e30,-1.e30);
  for(int i=0;i<4;i++){
    vec2 t=boundsUnpack(n[i].x),x=boundsUnpack(n[i].y),y=boundsUnpack(n[i].z);
    r.value=vec2(min(r.value.x,t.x),max(r.value.y,t.y));
    r.dx=vec2(min(r.dx.x,x.x),max(r.dx.y,x.y));
    r.dy=vec2(min(r.dy.x,y.x),max(r.dy.y,y.y));
    r.valid=r.valid&&boundsMetadataValid(n[i].w);
  }
  return r;
}
CloudRawBounds cloudRawBounds(vec2 lower,vec2 upper){return cloudRawBounds(lower,upper,cloudBoundsEven,cloudBoundsOdd);}
`

/** Tightening by the bilinear field's Lipschitz constants. Full-cell extrema alone
 * do not converge as a ray interval shrinks inside one cell. Manual interpolation
 * avoids relying on the implementation-dependent precision of texture filtering.
 * The numerical padding is an engineering allowance, tested on the target GPU;
 * it is not a formal floating-point certificate for all WebGL implementations. */
export const CLOUD_BOUNDS_TIGHTEN = `
float cloudBilinear(highp sampler2D map,vec2 p){
  p=clamp(p,vec2(0.),vec2(96.));ivec2 a=ivec2(floor(p)),b=min(a+1,ivec2(96));vec2 f=p-vec2(a);
  return mix(mix(texelFetch(map,a,0).r,texelFetch(map,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(map,ivec2(a.x,b.y),0).r,texelFetch(map,b,0).r,f.x),f.y);
}
CloudRawBounds cloudRawBoundsTight(highp sampler2D map,vec2 lower,vec2 upper,highp usampler2D cloudBoundsEven,highp usampler2D cloudBoundsOdd){
  CloudRawBounds r=cloudRawBounds(lower,upper,cloudBoundsEven,cloudBoundsOdd);
  if(!r.valid)return r;
  lower=clamp(lower,vec2(0.),vec2(96.));upper=clamp(upper,vec2(0.),vec2(96.));
  vec2 halfWidth=(upper-lower)*.5;
  float middle=cloudBilinear(map,lower+halfWidth);
  float radius=dot(halfWidth,vec2(max(abs(r.dx.x),abs(r.dx.y)),max(abs(r.dy.x),abs(r.dy.y))))+0.000002;
  r.value=vec2(max(r.value.x,middle-radius),min(r.value.y,middle+radius));
  r.valid=r.valid&&r.value.x<=r.value.y&&!isnan(middle)&&!isinf(middle);
  return r;
}
CloudRawBounds cloudRawBoundsTight(highp sampler2D map,vec2 lower,vec2 upper){return cloudRawBoundsTight(map,lower,upper,cloudBoundsEven,cloudBoundsOdd);}
#ifndef CLOUD_CLIPPED_LONG_CELLS
#define CLOUD_CLIPPED_LONG_CELLS 2
#endif
// Temporal drift needs gradients over the CLIPPED rectangle, not entire cells.
// Default queries cover at most 2x2 cells; diagnostics can extend a narrow rectangle.
// Broader queries retain the hierarchy.
CloudRawBounds cloudRawBoundsClipped(highp sampler2D map,vec2 lower,vec2 upper,highp usampler2D even,highp usampler2D odd){
  CloudRawBounds r=cloudRawBoundsTight(map,lower,upper,even,odd);if(!r.valid)return r;
  bvec2 boundary=bvec2(lower.x<=0.||upper.x>=96.,lower.y<=0.||upper.y>=96.);
  bvec2 outside=bvec2(upper.x<0.||lower.x>96.,upper.y<0.||lower.y>96.);
  if(boundary.x)r.dx=vec2(min(0.,r.dx.x),max(0.,r.dx.y));
  if(boundary.y)r.dy=vec2(min(0.,r.dy.x),max(0.,r.dy.y));
  lower=clamp(lower,0.,96.);upper=clamp(upper,0.,96.);
  ivec2 lo=clamp(ivec2(ceil(lower))-1,ivec2(0),ivec2(95)),hi=clamp(ivec2(floor(upper)),ivec2(0),ivec2(95));
  #if CLOUD_CLIPPED_LONG_CELLS <= 2
  if(any(greaterThan(hi-lo,ivec2(1))))return r;
  #else
  ivec2 span=hi-lo;bool wideX=span.x>span.y;
  if(min(span.x,span.y)>1||max(span.x,span.y)>=CLOUD_CLIPPED_LONG_CELLS)return r;
  #endif
  vec2 dx=vec2(1.e30,-1.e30),dy=dx;float magnitude=0.;
  #if CLOUD_CLIPPED_LONG_CELLS <= 2
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){
    ivec2 p=lo+ivec2(i,j);if(any(greaterThan(p,hi)))continue;
  #else
  for(int j=0;j<CLOUD_CLIPPED_LONG_CELLS;j++){
    if(j>max(span.x,span.y))break;
    for(int i=0;i<2;i++){
      if(i>min(span.x,span.y))break;ivec2 p=lo+(wideX?ivec2(j,i):ivec2(i,j));
  #endif
    vec4 v=vec4(texelFetch(map,p,0).r,texelFetch(map,p+ivec2(1,0),0).r,texelFetch(map,p+ivec2(0,1),0).r,texelFetch(map,p+1,0).r);
    vec2 a=clamp(lower-vec2(p),0.,1.),b=clamp(upper-vec2(p),0.,1.);
    vec2 gx=mix(vec2(v.y-v.x),vec2(v.w-v.z),vec2(a.y,b.y));
    vec2 gy=mix(vec2(v.z-v.x),vec2(v.w-v.y),vec2(a.x,b.x));
    dx=vec2(min(dx.x,min(gx.x,gx.y)),max(dx.y,max(gx.x,gx.y)));
    dy=vec2(min(dy.x,min(gy.x,gy.y)),max(dy.y,max(gy.x,gy.y)));
    magnitude=max(magnitude,max(max(abs(v.x),abs(v.y)),max(abs(v.z),abs(v.w))));
  }
  #if CLOUD_CLIPPED_LONG_CELLS > 2
  }
  #endif
  float error=.000004*(1.+magnitude);dx+=vec2(-error,error);dy+=vec2(-error,error);
  if(boundary.x)dx=vec2(min(dx.x,0.),max(dx.y,0.));
  if(boundary.y)dy=vec2(min(dy.x,0.),max(dy.y,0.));
  r.dx=outside.x?vec2(0.):vec2(max(r.dx.x,dx.x),min(r.dx.y,dx.y));
  r.dy=outside.y?vec2(0.):vec2(max(r.dy.x,dy.x),min(r.dy.y,dy.y));
  if(r.value.x==r.value.y)r.dx=r.dy=vec2(0.);
  r.valid=r.valid&&r.dx.x<=r.dx.y&&r.dy.x<=r.dy.y;return r;
}

`

/** Diagnostic decoder of one integer hierarchy node. Curvature fields are upward
 * rounded bounds on the mixed grid coefficient and both normal-gradient jumps. */
export function decodeCloudBounds(words:ArrayLike<number>){
  const half=(h:number)=>{const e=h>>>10&31,m=h&1023;return (h&32768?-1:1)*(e===0?m*2**-24:(1+m/1024)*2**(e-15))}
  const pair=(v:number):[number,number]=>[half(v&65535),half(v>>>16)]
  const dx=pair(words[1]),dy=pair(words[2]),m=words[3]
  return {raw:pair(words[0]),gradient:[Math.max(Math.abs(dx[0]),Math.abs(dx[1])),Math.max(Math.abs(dy[0]),Math.abs(dy[1]))] as const,
    mixed:half((m&1023)<<5),jump:[half((m>>>10&1023)<<5),half((m>>>20&1023)<<5)] as const,valid:(m&1073741824)===0}
}
