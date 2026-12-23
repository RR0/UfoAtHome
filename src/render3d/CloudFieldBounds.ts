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
`

const side = 128, width = 256
const vertex = "in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}"
const fragment = `precision highp float;precision highp int;
uniform highp sampler2D uCloud;
uniform highp usampler2D uPrevious;
uniform int uLevel,uDestination,uSource;
layout(location=0)out highp uvec4 result;
${CLOUD_BOUNDS_PACKING}
uvec4 packed(vec2 t,vec2 x,vec2 y,uint invalid){return uvec4(boundsPack(t),boundsPack(x),boundsPack(y),invalid);}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)-ivec2(uDestination,0);
  if(uLevel==0){
    ivec2 a=min(p,ivec2(${CLOUD_FIELD_SIZE-1})),b=min(p+1,ivec2(${CLOUD_FIELD_SIZE-1}));
    vec4 v=vec4(texelFetch(uCloud,a,0).r,texelFetch(uCloud,ivec2(b.x,a.y),0).r,texelFetch(uCloud,ivec2(a.x,b.y),0).r,texelFetch(uCloud,b,0).r);
    bool invalid=any(isnan(v))||any(isinf(v))||any(lessThan(v,vec4(0.)))||any(greaterThan(v,vec4(1.)));
    vec2 t=vec2(min(min(v.x,v.y),min(v.z,v.w)),max(max(v.x,v.y),max(v.z,v.w)));
    vec2 dx=vec2(min(v.y-v.x,v.w-v.z),max(v.y-v.x,v.w-v.z));
    vec2 dy=vec2(min(v.z-v.x,v.w-v.y),max(v.z-v.x,v.w-v.y));
    // Covers subtraction rounding even for Float32 input fields, not just native HalfFloat maps.
    result=packed(t,dx+vec2(-1.,1.)*1.1920928955078125e-7,dy+vec2(-1.,1.)*1.1920928955078125e-7,invalid?1u:0u);
  }else{
    ivec2 q=p*2+ivec2(uSource,0);
    uvec4 a=texelFetch(uPrevious,q,0),b=texelFetch(uPrevious,q+ivec2(1,0),0),c=texelFetch(uPrevious,q+ivec2(0,1),0),d=texelFetch(uPrevious,q+1,0);
    vec2 t0=boundsUnpack(a.x),t1=boundsUnpack(b.x),t2=boundsUnpack(c.x),t3=boundsUnpack(d.x);
    vec2 x0=boundsUnpack(a.y),x1=boundsUnpack(b.y),x2=boundsUnpack(c.y),x3=boundsUnpack(d.y);
    vec2 y0=boundsUnpack(a.z),y1=boundsUnpack(b.z),y2=boundsUnpack(c.z),y3=boundsUnpack(d.z);
    result=packed(vec2(min(min(t0.x,t1.x),min(t2.x,t3.x)),max(max(t0.y,t1.y),max(t2.y,t3.y))),
      vec2(min(min(x0.x,x1.x),min(x2.x,x3.x)),max(max(x0.y,x1.y),max(x2.y,x3.y))),
      vec2(min(min(y0.x,y1.x),min(y2.x,y3.x)),max(max(y0.y,y1.y),max(y2.y,y3.y))),a.w|b.w|c.w|d.w);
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
  constructor(){const quad=new Mesh(this.geometry,this.material);quad.frustumCulled=false;this.scene.add(quad)}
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
uvec4 cloudBoundsNode(ivec2 p,int level){
  p.x+=256-(256>>level);
  return (level&1)==0?texelFetch(cloudBoundsEven,p,0):texelFetch(cloudBoundsOdd,p,0);
}
struct CloudRawBounds{vec2 value;vec2 dx;vec2 dy;bool valid;};
CloudRawBounds cloudRawBounds(vec2 lower,vec2 upper){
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
  uvec4 n[4];n[0]=cloudBoundsNode(a,level);n[1]=cloudBoundsNode(ivec2(b.x,a.y),level);
  n[2]=cloudBoundsNode(ivec2(a.x,b.y),level);n[3]=cloudBoundsNode(b,level);
  r.value=vec2(1.,0.);r.dx=r.dy=vec2(1.,-1.);
  for(int i=0;i<4;i++){
    vec2 t=boundsUnpack(n[i].x),x=boundsUnpack(n[i].y),y=boundsUnpack(n[i].z);
    r.value=vec2(min(r.value.x,t.x),max(r.value.y,t.y));
    r.dx=vec2(min(r.dx.x,x.x),max(r.dx.y,x.y));
    r.dy=vec2(min(r.dy.x,y.x),max(r.dy.y,y.y));
    r.valid=r.valid&&n[i].w==0u;
  }
  return r;
}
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
CloudRawBounds cloudRawBoundsTight(highp sampler2D map,vec2 lower,vec2 upper){
  CloudRawBounds r=cloudRawBounds(lower,upper);
  if(!r.valid)return r;
  lower=clamp(lower,vec2(0.),vec2(96.));upper=clamp(upper,vec2(0.),vec2(96.));
  vec2 halfWidth=(upper-lower)*.5;
  float middle=cloudBilinear(map,lower+halfWidth);
  float radius=dot(halfWidth,vec2(max(abs(r.dx.x),abs(r.dx.y)),max(abs(r.dy.x),abs(r.dy.y))))+0.000002;
  r.value=vec2(max(r.value.x,middle-radius),min(r.value.y,middle+radius));
  r.valid=r.valid&&r.value.x<=r.value.y&&!isnan(middle)&&!isinf(middle);
  return r;
}
`
