import { FloatType, GLSL3, Matrix4, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, Vector2, WebGLRenderTarget, type Camera, type Texture, type Vector3, type WebGLRenderer } from "three"
import { CLOUD_TRANSMISSION_BOUNDS } from "../../src/render3d/CloudTransmissionBounds.js"
import type { CloudFieldBounds } from "../../src/render3d/CloudFieldBounds.js"

const vertex="in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}"
const fragment=`precision highp float;precision highp int;
uniform highp sampler2D depthMap;
uniform ivec2 sourceSize;
uniform mat4 rayFromClip;
layout(location=0)out vec4 outLo;
layout(location=1)out vec4 outHi;
void main(){
  ivec2 tile=ivec2(gl_FragCoord.xy),first=tile*8,last=min(first+7,sourceSize-1);
  float lo=1.,hi=0.;bool valid=true;
  for(int y=0;y<8;y++)for(int x=0;x<8;x++){
    ivec2 at=first+ivec2(x,y);if(any(greaterThan(at,last)))continue;
    float d=texelFetch(depthMap,at,0).r;
    if(isnan(d)||isinf(d)||d<0.||d>1.)valid=false;
    if(d>0.){lo=min(lo,d);hi=max(hi,d);}
  }
  vec3 lower=vec3(1.e30),upper=vec3(-1.e30);
  float firstW=0.;valid=valid&&hi>0.;
  for(int i=0;i<8;i++){
    vec2 uv=(vec2((i&1)==0?first.x:last.x,(i&2)==0?first.y:last.y)+.5)/vec2(sourceSize);
    vec4 clip=vec4(uv*2.-1.,(i&4)==0?lo:hi,1.),h=rayFromClip*clip;
    vec4 magnitude=abs(rayFromClip[0])*abs(clip.x)+abs(rayFromClip[1])*abs(clip.y)+abs(rayFromClip[2])*abs(clip.z)+abs(rayFromClip[3]);
    vec4 error=.000002*(magnitude+abs(rayFromClip[0])+abs(rayFromClip[1]))+vec4(1.e-30);
    if(i==0)firstW=h.w;
    valid=valid&&(h.w-error.w)*sign(firstW)>0.&&(h.w+error.w)*sign(firstW)>0.&&!any(isnan(h))&&!any(isinf(h));
    vec3 a=(h.xyz-error.xyz)/(h.w-error.w),b=(h.xyz+error.xyz)/(h.w-error.w);
    vec3 c=(h.xyz-error.xyz)/(h.w+error.w),d=(h.xyz+error.xyz)/(h.w+error.w);
    valid=valid&&!any(isnan(a))&&!any(isinf(a))&&!any(isnan(b))&&!any(isinf(b))&&!any(isnan(c))&&!any(isinf(c))&&!any(isnan(d))&&!any(isinf(d));
    lower=min(lower,min(min(a,b),min(c,d)));upper=max(upper,max(max(a,b),max(c,d)));
  }
  // Engineering ALU allowance. The projective-convex-hull bound is exact only in real arithmetic.
  vec3 error=.000004*(vec3(1.)+max(abs(lower),abs(upper)));
  outLo=vec4(lower-error,valid?1.:0.);outHi=vec4(upper+error,valid?1.:0.);
}`

/** Diagnostic only. An 8×8 tile's positive reversed depths form a clip-space box.
 * A projective map with homogeneous denominator of constant sign maps that box
 * inside the convex hull of its eight transformed corners. No plane/coherence
 * assumption and no averaging of silhouette depths are required. Invalid tile/field
 * metadata produces inverted intervals, which consumers must reject before any certificate. */
export class AtmosphereTileBounds {
  readonly rays:WebGLRenderTarget
  readonly transmission:WebGLRenderTarget
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly geometry=new PlaneGeometry(2,2)
  private readonly depthMaterial=new RawShaderMaterial({glslVersion:GLSL3,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,blending:NoBlending,
    uniforms:{depthMap:{value:null},sourceSize:{value:new Vector2()},rayFromClip:{value:new Matrix4()}}})
  private readonly material:RawShaderMaterial
  private readonly quad=new Mesh(this.geometry,this.depthMaterial)
  constructor(readonly width:number,readonly height:number,readonly intervals=32){
    if(![width,height,intervals].every(v=>Number.isSafeInteger(v)&&v>0))throw Error("Invalid atmosphere tile dimensions")
    const w=Math.ceil(width/8),h=Math.ceil(height/8)
    this.rays=new WebGLRenderTarget(w,h,{count:2,type:FloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false})
    this.transmission=new WebGLRenderTarget(w,h*intervals,{type:FloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false})
    this.material=new RawShaderMaterial({glslVersion:GLSL3,vertexShader:vertex,depthTest:false,depthWrite:false,blending:NoBlending,
      uniforms:{raysLo:{value:this.rays.textures[0]},raysHi:{value:this.rays.textures[1]},cloudBoundsEven:{value:null},cloudBoundsOdd:{value:null},cloudBoundsMap:{value:null},cloudBoundsEye:{value:null},cloudBoundsMapEye:{value:null},cloudBoundsProjection:{value:null},cloudBoundsThrough:{value:1}},
      fragmentShader:`precision highp float;precision highp int;uniform sampler2D raysLo,raysHi;out vec4 result;
      ${CLOUD_TRANSMISSION_BOUNDS}
      void main(){
        ivec2 pixel=ivec2(gl_FragCoord.xy);int step=pixel.y/${h};pixel.y=pixel.y%${h};
        vec4 lo=texelFetch(raysLo,pixel,0),hi=texelFetch(raysHi,pixel,0);
        if(lo.w<.5||hi.w<.5){result=vec4(1.,0.,1.,0.);return;}
        CloudTransmissionRange r=cloudTransmissionBundleBounds(lo.xyz,hi.xyz,float(step)/${intervals}.,float(step+1)/${intervals}.);
        result=vec4(r.value,r.derivative);if(!r.valid)result=vec4(1.,0.,1.,0.);
      }`})
    this.quad.frustumCulled=false;this.scene.add(this.quad)
  }
  depth(renderer:WebGLRenderer,depth:Texture,camera:Camera):void{
    if(!camera.reversedDepth)throw Error("Atmosphere tile bounds require reversed depth")
    const image=depth.image as {width?:number,height?:number}|undefined
    if(image?.width!==this.width||image?.height!==this.height)throw Error("Atmosphere tile source dimensions changed")
    if(this.rays.width>renderer.capabilities.maxTextureSize||this.rays.height>renderer.capabilities.maxTextureSize)throw Error("Atmosphere tile dimensions exceed GPU limit")
    const u=this.depthMaterial.uniforms
    u.depthMap.value=depth;u.sourceSize.value.set(this.width,this.height)
    // Remove world translation before casting to shader Float32, avoiding loss during a large origin rebase.
    const world=camera.matrixWorld.clone();world.elements[12]=world.elements[13]=world.elements[14]=0
    u.rayFromClip.value.multiplyMatrices(world,camera.projectionMatrixInverse)
    this.draw(renderer,this.rays,this.depthMaterial)
  }
  field(renderer:WebGLRenderer,bounds:CloudFieldBounds,map:Texture,eye:Vector3,mapEye:Vector3,projection:Vector3,through:number):void{
    if(!bounds.matches(map))throw Error("Atmosphere tile hierarchy does not match the current map")
    if(this.transmission.height>renderer.capabilities.maxTextureSize)throw Error("Atmosphere tile interval atlas exceeds GPU limit")
    const u=this.material.uniforms
    u.cloudBoundsEven.value=bounds.even;u.cloudBoundsOdd.value=bounds.odd;u.cloudBoundsMap.value=map
    u.cloudBoundsEye.value=eye;u.cloudBoundsMapEye.value=mapEye;u.cloudBoundsProjection.value=projection;u.cloudBoundsThrough.value=through
    this.draw(renderer,this.transmission,this.material)
  }
  private draw(renderer:WebGLRenderer,target:WebGLRenderTarget,material:RawShaderMaterial):void{
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
    try{renderer.autoClear=false;renderer.setRenderTarget(target);this.quad.material=material;renderer.render(this.scene,this.camera)}
    finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
  }
  dispose(){this.rays.dispose();this.transmission.dispose();this.depthMaterial.dispose();this.material.dispose();this.geometry.dispose()}
}
