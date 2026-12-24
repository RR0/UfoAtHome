import {FloatType,GLSL3,Matrix4,Mesh,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,Scene,Vector2,Vector4,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {AERIAL_CACHE_GLSL} from '../../src/render3d/AerialViewCache.js'

/** Finalize only the same immutable depth/source/field/medium plan that produced
 * the fresh anchor. This is not a temporal owner or an authorization to reuse a
 * plan after mutation. No source/cloud queries are repeated in this pass. */
export class GpuAerialPlannedCertificate{
 readonly output=new WebGLRenderTarget(1,1,{count:4,type:FloatType,depthBuffer:false})
 private readonly scene=new Scene()
 private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
 private readonly geometry=new PlaneGeometry(2,2)
 private readonly material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
  uniforms:{uPlan:{value:null},uDrift:{value:null},uQuery:{value:null},uCompose:{value:null},uRay:{value:null},uValue:{value:null},uError:{value:null},uDepth:{value:null},uOrigin:{value:new Vector2()},uViewport:{value:new Vector4()},uMatrix:{value:new Matrix4()}},
  vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;precision highp int;
   uniform sampler2D uPlan,uDrift,uQuery,uCompose,uRay,uValue,uError,uDepth;
   uniform vec2 uOrigin;uniform vec4 uViewport;uniform mat4 uMatrix;
   layout(location=0)out vec4 result;layout(location=1)out vec4 xRadius;layout(location=2)out vec4 yRadius;layout(location=3)out vec4 zRadius;
   ${AERIAL_CACHE_GLSL}
   void main(){
    result=vec4(1.e30,1.e30,1.e30,0.);xRadius=yRadius=zRadius=vec4(0.);
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    vec4 plan=texelFetch(uPlan,pixel,0),drift=texelFetch(uDrift,pixel,0),query=texelFetch(uQuery,pixel,0),compose=texelFetch(uCompose,pixel,0);
    vec4 anchor=texelFetch(uRay,pixel,0),value=texelFetch(uValue,pixel,0),error=texelFetch(uError,pixel,0);
    vec3 radius=vec3(drift.a,query.a,compose.a);
    if(plan.a!=1.||value.a!=1.||!aerialCacheFinite(plan.rgb)||any(lessThanEqual(plan.rgb,vec3(0.)))
      ||!aerialCacheFinite(drift.rgb)||any(lessThan(drift.rgb,vec3(0.)))||!aerialCacheFinite(radius)||any(lessThan(radius,vec3(0.)))
      ||!aerialCacheFinite(value.rgb)||!aerialCacheFinite(error.rgb)||any(lessThan(error.rgb,vec3(0.)))||any(greaterThan(error.rgb,plan.rgb))
      ||!aerialCacheFinite(anchor.xyz)||!(anchor.a>=uintBitsToFloat(0x00800000u))||anchor.a>1.)return;
    float depth=texelFetch(uDepth,ivec2(uOrigin)+pixel,0).r;
    if(depth!=anchor.a||!aerialCacheFinite(query.rgb)||any(notEqual(query.rgb,anchor.xyz)))return;
    // D already includes the zero-inherited-error endpoint/path bound. Fresh
    // integration uses exactly this canonical ray. Nonnegative reassociation
    // gets an extra outward Float32 margin rather than another field traversal.
    vec3 bound=(drift.rgb+1.000016*error.rgb)*1.000002+vec3(1.e-36);
    if(!aerialCacheFinite(bound))return;
    result=vec4(bound,1.);xRadius=vec4(0.,0.,0.,radius.x);yRadius=vec4(0.,0.,0.,radius.y);zRadius=vec4(0.,0.,0.,radius.z);
   }`})
 constructor(){this.scene.add(new Mesh(this.geometry,this.material))}
 prepare(frame:{depth:Texture,width:number,height:number,origin:Vector2,viewport:Vector4,rayFromClip:Matrix4},plan:WebGLRenderTarget,anchor:WebGLRenderTarget){
  const {width,height,origin,viewport,rayFromClip,depth}=frame,image=depth.image as {width?:number,height?:number}|null
  if(![width,height,...origin.toArray(),...viewport.toArray()].every(Number.isSafeInteger)||width<1||height<1||width>128||height>128
    ||origin.x<viewport.x||origin.y<viewport.y||viewport.x<0||viewport.y<0||viewport.z<1||viewport.w<1||origin.x+width>viewport.x+viewport.z||origin.y+height>viewport.y+viewport.w
    ||!rayFromClip.elements.every(Number.isFinite)||rayFromClip.determinant()===0||depth.type!==FloatType||!image
    ||!Number.isSafeInteger(image.width)||!Number.isSafeInteger(image.height)||viewport.x+viewport.z>image.width!||viewport.y+viewport.w>image.height!)throw Error('Invalid planned certificate frame')
  for(const target of [plan,anchor])if(target.width!==width||target.height!==height||target.textures.length!==4||target.textures.some(t=>t.type!==FloatType))throw Error('Invalid planned certificate attachments')
  this.output.setSize(width,height)
  const u=this.material.uniforms
  for(const [name,value]of [['uPlan',plan.textures[0]],['uDrift',plan.textures[1]],['uQuery',plan.textures[2]],['uCompose',plan.textures[3]],['uValue',anchor.textures[0]],['uError',anchor.textures[1]],['uRay',anchor.textures[3]],['uDepth',depth]]as const)u[name].value=value
  u.uOrigin.value.copy(origin);u.uViewport.value.copy(viewport);u.uMatrix.value.copy(rayFromClip)
 }
 render(renderer:WebGLRenderer){
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
  try{renderer.autoClear=false;renderer.setRenderTarget(this.output);renderer.render(this.scene,this.camera)}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
 }
 dispose(){this.output.dispose();this.geometry.dispose();this.material.dispose()}
}
