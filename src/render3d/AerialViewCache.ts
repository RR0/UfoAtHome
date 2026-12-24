import {FloatType,HalfFloatType,Matrix4,NearestFilter,Vector3,Vector4,WebGLRenderTarget,type Camera,type IUniform,type Texture,type WebGLRenderer} from "three"
import {FINITE_FLOAT_GLSL} from "./FiniteFloat.js"
import type {Rgb} from "../engine/atmosphere/AerialPerspective.js"

/** A producer writes one canonical-path value, not an MSAA average of values.
 * RGBA32F: signed scene-linear integral + original reversed Float32 depth.
 * RGBA16F: downward usable ray-box radii + upward maximum error/tolerance ratio.
 * The producer error must enclose EVERY observer in frame.observerRadius and
 * EVERY ray in its L-infinity box about the exact
 * projection of the pixel centre, including source/field and numeric error.
 * Stored usable radii subtract projection-rounding allowances from that box.
 * Producer helpers below account for the difference between that exact centre
 * and its computed Float32 representation. Merely storing depth is not a proof.
 */
export const AERIAL_CACHE_GLSL = `
${FINITE_FLOAT_GLSL}
uniform bool aerialCacheEnabled;
uniform sampler2D aerialCacheValue, aerialCacheCertificate;
uniform mat4 aerialCacheRayFromClip, aerialCacheClipFromRay;
bool aerialCacheFinite(vec3 x){return aerialFiniteFloat(x);}
// Error allowance for a Float32 matrix-vector product and homogeneous divide.
// This engineering margin is not a universal proof of a GPU implementation.
bool aerialCacheRay(mat4 matrix,vec2 uv,float depth,out vec3 ray,out vec3 rounding){
 vec4 c=vec4(uv*2.-1.,depth,1.),h=matrix*c;
 vec4 magnitude=abs(matrix[0])*abs(c.x)+abs(matrix[1])*abs(c.y)+abs(matrix[2])*abs(c.z)+abs(matrix[3]);
 // Include pixel-centre division and conversion to clip coordinates as well.
 vec2 clipError=.000000476837158203125*(vec2(1.)+abs(uv));
 vec4 e=.000003814697265625*magnitude+abs(matrix[0])*clipError.x+abs(matrix[1])*clipError.y;
 float denominator=abs(h.w)-e.w;
 if(!(denominator>0.)||!aerialFiniteFloat(h))return false;
 ray=h.xyz/h.w;
 rounding=2.*((e.xyz+abs(ray)*e.w)/denominator+.00000095367431640625*abs(ray))+vec3(1.e-30);
 return aerialCacheFinite(ray)&&aerialCacheFinite(rounding);
}
bool aerialCachedPathCorrection(vec3 ray,out vec3 integral){
 integral=vec3(0.);
 if(!aerialCacheEnabled||!aerialCacheFinite(ray))return false;
 vec4 projected=aerialCacheClipFromRay*vec4(ray,1.);
 if(!(projected.w>0.)||!aerialFiniteFloat(projected))return false;
 vec3 ndc=projected.xyz/projected.w;
 if(any(lessThan(ndc,vec3(-1.,-1.,0.)))||any(greaterThanEqual(ndc.xy,vec2(1.)))||ndc.z>1.)return false;
 ivec2 size=textureSize(aerialCacheValue,0),pixel=ivec2(floor((ndc.xy*.5+.5)*vec2(size)));
 vec4 value=texelFetch(aerialCacheValue,pixel,0),certificate=texelFetch(aerialCacheCertificate,pixel,0);
 uint depthBits=floatBitsToUint(value.a);
 if(depthBits<0x00800000u||depthBits>0x3f800000u||!aerialCacheFinite(value.rgb)
  ||!aerialFiniteFloat(certificate)||any(lessThan(certificate,vec4(0.)))
  ||certificate.a>1.)return false;
 vec2 uv=(vec2(pixel)+.5)/vec2(size);vec3 canonical;
 #ifdef AERIAL_CACHE_RECHECK_PROJECTION
 vec3 rounding;
 if(!aerialCacheRay(aerialCacheRayFromClip,uv,value.a,canonical,rounding))return false;
 #else
 vec4 h=aerialCacheRayFromClip*vec4(uv*2.-1.,value.a,1.);
 if(h.w==0.||!aerialFiniteFloat(h))return false;
 canonical=h.xyz/h.w;if(!aerialCacheFinite(canonical))return false;
 #endif
 if(any(greaterThan(abs(ray-canonical),certificate.rgb)))return false;
 integral=value.rgb;return true;
}
`

/** Positive Float16 certificates avoid subnormal render-target flush-to-zero.
 * Positive error ratios round UP. Per-axis projection rounding is subtracted
 * once by the producer, rather than recalculated at each surface. A small radius shrinks
 * to zero, never expands. E/tolerance must already include Float32 allowances.
 * Invalid/exhausted ratios deliberately remain >1 and are rejected by readers.
 */
export const AERIAL_CACHE_ENCODING_GLSL = `
float aerialCacheHalfUp(float x){
 if(x==0.)return 0.;
 if(isnan(x)||isinf(x)||x<0.)return 2.;
 x=max(x,.00006103515625);
 uint bits=packHalf2x16(vec2(x,0.))&65535u;
 if(unpackHalf2x16(bits).x<x)bits++;
 return unpackHalf2x16(bits).x;
}
float aerialCacheHalfRadius(float x){
 if(isnan(x)||isinf(x)||x<0.)return -1.;
 if(x<.00006103515625)return 0.;
 uint bits=packHalf2x16(vec2(x,0.))&65535u;
 if(unpackHalf2x16(bits).x>x)bits--;
 return unpackHalf2x16(bits).x;
}
float aerialCacheErrorRatio(float error,float tolerance){
 if(isnan(error)||isinf(error)||error<0.||isnan(tolerance)||isinf(tolerance)||!(tolerance>0.))return 2.;
 if(error==0.)return 0.;
 return aerialCacheHalfUp(max((error/tolerance)*1.0000002384185791,.00006103515625));
}
vec4 aerialCacheEncodeCertificate(vec3 error,vec3 tolerance,float radius,vec3 canonicalRounding){
 if(!aerialCacheFinite(canonicalRounding)||any(lessThan(canonicalRounding,vec3(0.))))return vec4(-1.,-1.,-1.,2.);
 float margin=max(canonicalRounding.x,max(canonicalRounding.y,canonicalRounding.z));
 vec3 usable=vec3(radius)-canonicalRounding-.00000095367431640625*(abs(radius)+margin);
 float ratio=max(aerialCacheErrorRatio(error.x,tolerance.x),max(aerialCacheErrorRatio(error.y,tolerance.y),aerialCacheErrorRatio(error.z,tolerance.z)));
 return vec4(aerialCacheHalfRadius(usable.x),aerialCacheHalfRadius(usable.y),aerialCacheHalfRadius(usable.z),ratio);
}
`

export interface AerialCacheFrame {
 readonly output:WebGLRenderTarget
 readonly depth:Texture
 readonly rayFromClip:readonly number[]
 readonly viewport:readonly number[]
 readonly tolerance:Rgb
 readonly eye:Rgb
 readonly observerRadius:Rgb
}
interface Entry {
 camera:Camera;parent:WebGLRenderTarget;output:WebGLRenderTarget;depth:Texture
 rayFromClip:Matrix4;clipFromRay:Matrix4;eye:Vector3;observerRadius:Vector3;viewport:Vector4;tolerance:Vector3
 frame?:AerialCacheFrame;current?:()=>boolean;valid:boolean;released:boolean;users:number;bytes:number;release:()=>void;outputDisposed:()=>void
}

/** Lazy, bounded GPU storage and scoped material bindings. Rotation/FOV changes
 * can reproject into retained paths. Translation requires a producer-certified
 * observer box (zero by default). Source invalidity,
 * target/viewport changes and context loss reject it. A producer supplies real
 * path enclosures; this owner never infers confidence from a few samples.
 * The caller keeps producer inputs immutable during a render scope and routes
 * every nested camera/target render through withView. A lookup miss is NOT a
 * zero integral: the material provider must use its fresh integrator on a miss.
 * No GPU readback occurs.
 */
export class AerialViewCache {
 readonly uniforms:Record<string,IUniform>={
  aerialCacheEnabled:{value:false},aerialCacheValue:{value:null},aerialCacheCertificate:{value:null},
  aerialCacheRayFromClip:{value:new Matrix4()},aerialCacheClipFromRay:{value:new Matrix4()}
 }
 private readonly byCamera=new WeakMap<Camera,WeakMap<WebGLRenderTarget,Entry>>()
 private readonly entries=new Set<Entry>()
 private readonly frames=new WeakMap<AerialCacheFrame,Entry>()
 private active?:Entry
 private used=0
 private disposed=false
 private lost=false
 private generation=0
 private readonly contextChanged=(event:Event)=>{this.lost=event.type==="webglcontextlost";this.generation++;for(const e of this.entries){e.valid=false;e.frame=undefined;e.current=undefined;}this.disable()}
 constructor(private readonly renderer:WebGLRenderer,readonly maxBytes=64*1024*1024){
  if(!Number.isSafeInteger(maxBytes)||maxBytes<0)throw Error("Invalid aerial cache budget")
  renderer.domElement.addEventListener("webglcontextlost",this.contextChanged)
  renderer.domElement.addEventListener("webglcontextrestored",this.contextChanged)
 }
 get bytes(){return this.used}
 get views(){return this.entries.size}
 private disable(){this.active=undefined;this.uniforms.aerialCacheEnabled.value=false;this.uniforms.aerialCacheValue.value=null;this.uniforms.aerialCacheCertificate.value=null}
 private compatible(camera:Camera,target:WebGLRenderTarget){
  return !this.disposed&&!this.lost&&this.renderer.capabilities.reversedDepthBuffer&&camera.reversedDepth
   &&this.renderer.extensions.has("EXT_color_buffer_float")&&target.depthBuffer&&target.depthTexture?.type===FloatType&&!('isCubeTexture' in target.texture&&target.texture.isCubeTexture)&&!target.texture.isArrayTexture&&!target.depthTexture.isArrayTexture
   &&[target.viewport.x,target.viewport.y,target.viewport.z,target.viewport.w].every(Number.isSafeInteger)
   &&target.viewport.x>=0&&target.viewport.y>=0&&target.viewport.z>0&&target.viewport.w>0
   &&target.viewport.x+target.viewport.z<=target.width&&target.viewport.y+target.viewport.w<=target.height
 }
 /** Allocate/clear only on explicit production. The producer must write both
  * attachments and then commit. Clearing invalidates untouched or failed cells. */
 prepare(camera:Camera,parent:WebGLRenderTarget,tolerance:Rgb,observerRadius:Rgb=[0,0,0]):AerialCacheFrame|undefined{
  if(this.disposed)throw Error("Disposed aerial cache")
  const tol=tolerance.map(Math.fround),originRadius=observerRadius.map(Math.fround)
  if(tol.length!==3||!tol.every(v=>Number.isFinite(v)&&v>=2**-126))throw Error("Invalid aerial cache tolerance")
  if(originRadius.length!==3||!originRadius.every(v=>Number.isFinite(v)&&v>=0))throw Error("Invalid aerial observer domain")
  if(!this.compatible(camera,parent))return
  camera.updateWorldMatrix(true,false)
  let views=this.byCamera.get(camera);if(!views){views=new WeakMap();this.byCamera.set(camera,views)}
  let e=views.get(parent)
  if(e&&e.users>0)throw Error("Cannot overwrite an active aerial cache frame")
  if(e&&(e.output.width!==parent.viewport.z||e.output.height!==parent.viewport.w)){e.release();e=undefined}
  if(!e){
   const bytes=parent.viewport.z*parent.viewport.w*24
   if(!Number.isSafeInteger(bytes)||this.used+bytes>this.maxBytes)return
   const output=new WebGLRenderTarget(parent.viewport.z,parent.viewport.w,{count:2,type:FloatType,depthBuffer:false,minFilter:NearestFilter,magFilter:NearestFilter})
   output.textures[1].type=HalfFloatType
   const entry:Entry={camera,parent,output,depth:parent.depthTexture!,rayFromClip:new Matrix4(),clipFromRay:new Matrix4(),eye:new Vector3(),observerRadius:new Vector3(),viewport:new Vector4(),tolerance:new Vector3(),valid:false,released:false,users:0,bytes,outputDisposed:()=>{entry.valid=false;entry.frame=undefined;if(this.active===entry)this.disable()},release:()=>{
    if(entry.released)return;entry.released=true;entry.valid=false;entry.output.removeEventListener('dispose',entry.outputDisposed);entry.output.dispose();parent.removeEventListener('dispose',entry.release);views!.delete(parent);this.entries.delete(entry);this.used-=bytes;if(this.active===entry)this.disable()
   }}
   e=entry;views.set(parent,e);this.entries.add(e);this.used+=bytes;parent.addEventListener('dispose',e.release);output.addEventListener('dispose',e.outputDisposed)
  }
  if(e.users>0)throw Error("Cannot overwrite an active aerial cache frame")
  e.valid=false;e.frame=undefined;e.current=undefined;e.depth=parent.depthTexture!;e.viewport.copy(parent.viewport);e.tolerance.fromArray(tol);e.observerRadius.fromArray(originRadius);camera.getWorldPosition(e.eye);e.eye.fromArray(e.eye.toArray().map(Math.fround))
  if(!e.eye.toArray().every(Number.isFinite)){e.release();return}
  const v=camera.matrixWorldInverse.elements
  e.rayFromClip.set(v[0],v[1],v[2],0,v[4],v[5],v[6],0,v[8],v[9],v[10],0,0,0,0,1).multiply(camera.projectionMatrixInverse)
  e.rayFromClip.fromArray(e.rayFromClip.elements.map(Math.fround))
  if(!e.rayFromClip.elements.every(Number.isFinite)||e.rayFromClip.determinant()===0){e.release();return}
  e.clipFromRay.copy(e.rayFromClip).invert();e.clipFromRay.fromArray(e.clipFromRay.elements.map(Math.fround))
  if(!e.clipFromRay.elements.every(Number.isFinite)){e.release();return}
  const r=this.renderer,previous=r.getRenderTarget(),face=r.getActiveCubeFace(),mip=r.getActiveMipmapLevel()
  try{
   r.setRenderTarget(e.output);r.state.buffers.color.setMask(true)
   const gl=r.getContext() as WebGL2RenderingContext
   gl.clearBufferfv(gl.COLOR,0,new Float32Array([0,0,0,0]))
   gl.clearBufferfv(gl.COLOR,1,new Float32Array([-1,-1,-1,2]))
  }finally{r.setRenderTarget(previous,face,mip)}
  const frame=Object.freeze({output:e.output,depth:e.depth,rayFromClip:Object.freeze([...e.rayFromClip.elements]),viewport:Object.freeze(e.viewport.toArray()),tolerance:Object.freeze([...tol]) as Rgb,eye:Object.freeze(e.eye.toArray()) as Rgb,observerRadius:Object.freeze([...originRadius]) as Rgb})
  e.frame=frame;this.frames.set(frame,e);return frame
 }
 /** A current-state predicate must cover every source/field/exposure/weight
  * input represented by the certificate, not just texture identity. */
 commit(frame:AerialCacheFrame,isCurrent:()=>boolean):void{
  const e=this.frames.get(frame)
  if(!e||e.released||e.users>0||e.frame!==frame||this.disposed||this.lost||!this.compatible(e.camera,e.parent))throw Error("Expired aerial cache frame")
  if(e.depth!==e.parent.depthTexture||!e.viewport.equals(e.parent.viewport))throw Error("Changed aerial cache target")
  e.current=isCurrent;e.valid=this.current(e)
 }
 invalidate(camera:Camera,parent:WebGLRenderTarget){const e=this.byCamera.get(camera)?.get(parent);if(e)e.valid=false;if(this.active===e)this.disable()}
 private current(e:Entry){try{return e.current?.()===true}catch{return false}}
 private usable(e:Entry|undefined,camera:Camera,parent:WebGLRenderTarget,tolerance:Rgb):e is Entry{
  if(!e||!e.valid||e.released||!this.compatible(camera,parent)||e.depth!==parent.depthTexture||!e.viewport.equals(parent.viewport)||!this.current(e))return false
  const eye=camera.getWorldPosition(new Vector3())
  eye.fromArray(eye.toArray().map(Math.fround))
  return eye.toArray().every((v,c)=>Number.isFinite(v)&&Math.abs(v-e.eye.getComponent(c))<=e.observerRadius.getComponent(c))&&tolerance.length===3&&tolerance.every((v,c)=>Number.isFinite(v)&&Math.fround(v)>=e.tolerance.getComponent(c))
 }
 /** Bind just this view, restoring an enclosing view after a mirror/probe.
  * Render-target setup/restoration remains the caller's responsibility. */
 withView<T>(camera:Camera,parent:WebGLRenderTarget,tolerance:Rgb,draw:()=>T):T{
  const previous=this.active,saved=Object.fromEntries(Object.entries(this.uniforms).map(([k,u])=>[k,u.value])),generation=this.generation
  const e=this.byCamera.get(camera)?.get(parent),viewport=this.renderer.getCurrentViewport(new Vector4())
  this.disable()
  let using:Entry|undefined
  if(this.renderer.getRenderTarget()===parent&&this.renderer.getActiveMipmapLevel()===0&&viewport.equals(parent.viewport)&&this.usable(e,camera,parent,tolerance)){
   using=e;e.users++;this.active=e;this.uniforms.aerialCacheEnabled.value=true;this.uniforms.aerialCacheValue.value=e.output.textures[0];this.uniforms.aerialCacheCertificate.value=e.output.textures[1];this.uniforms.aerialCacheRayFromClip.value=e.rayFromClip;this.uniforms.aerialCacheClipFromRay.value=e.clipFromRay
  }
  try{return draw()}finally{
   if(using)using.users--;
   if(!this.disposed&&generation===this.generation&&(!previous||(!previous.released&&previous.valid&&this.current(previous)))){for(const [k,v]of Object.entries(saved))this.uniforms[k].value=v;this.active=previous}else this.disable()
  }
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.generation++;this.disable();for(const e of [...this.entries])e.release();this.renderer.domElement.removeEventListener('webglcontextlost',this.contextChanged);this.renderer.domElement.removeEventListener('webglcontextrestored',this.contextChanged)}
}
