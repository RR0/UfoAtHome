import {pathWidth,directPathHeight} from '../../src/render3d/AerialVolume.js'
import {CLOUD_FIELD_SCALE_M} from "../../src/engine/atmosphere/CloudField.js"
import {DataTexture,FloatType,GLSL3,Matrix4,Mesh,NearestFilter,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,RGBAFormat,Scene,Vector2,Vector3,Vector4,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {CLOUD_FIELD_SUPPORT_GLSL} from '../../src/render3d/CloudFieldSupport.js'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import type {CloudFieldBounds} from '../../src/render3d/CloudFieldBounds.js'
import type {AtmospherePathSnapshot} from '../../src/engine/atmosphere/TemporalScattering.js'
import type {ScatteringAccuracy} from '../../src/engine/atmosphere/BoundedScattering.js'
import {AERIAL_SOURCE_BOUNDS_GLSL} from '../../src/render3d/AerialSourceBounds.js'
import {GPU_BOUNDED_SCATTERING} from './gpu-bounded-scattering.js'
import {aerialSampling,coherentAerialSampling} from './atmosphere-history-volume.js'

/** Diagnostic only. Raw physical LUT nodes are uploaded from the independent
 * readback fixture; this is not a proposed per-pixel source-node allocation.
 * All integration and cloud hierarchy queries run on GPU. An optional direct
 * atlas provider fetches the same raw knots without a node upload. The caller
 * owns a stable, two-layer direct-light atlas for the duration of the draw;
 * neither a mutable atlas nor texture identity constitutes a history snapshot. */
export class GpuBoundedAtmosphereReference {
  /** Diagnostic synchronous draw tap; callbacks must execute the supplied draw. */
  drawProbe?: (draw:()=>void)=>void
  private readonly nodeData=new Float32Array(25*4)
  private readonly nodes=new DataTexture(this.nodeData,25,1,RGBAFormat,FloatType)
  private readonly output=new WebGLRenderTarget(1,1,{count:3,type:FloatType,depthBuffer:false})
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly geometry=new PlaneGeometry(2,2)
  private readonly material:RawShaderMaterial
  constructor(maxSteps=8192,readonly signed=false,size=1,readonly signedSource=false,readonly depthBatch=false,readonly lazyAtlas=false,readonly globalCapacity=0,readonly manualNative=false,readonly compactPath=false,readonly clippedCloud=false,readonly plannedBudget=false){
    if(plannedBudget&&!depthBatch)throw Error('Planned accuracy requires depth batch')
    if(manualNative&&lazyAtlas)throw Error('Manual native interpolation excludes the on-demand source control')
    if(![0,32,64,128,256].includes(globalCapacity))throw Error('Invalid diagnostic global capacity')
    if(!Number.isSafeInteger(size)||size<1||size>128)throw Error('Invalid diagnostic target size')
    if(depthBatch)this.output.textures.push(this.output.texture.clone())
    this.output.setSize(size,size)
    if(!Number.isSafeInteger(maxSteps)||maxSteps<1||maxSteps>16384)throw Error('Invalid GPU diagnostic work budget')
    this.nodes.minFilter=this.nodes.magFilter=NearestFilter
    this.material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
      defines:{...(plannedBudget?{BS_DYNAMIC_ACCURACY:1}:{}),...(clippedCloud?{CB_CLIPPED_GRADIENT:1}:{}),...(compactPath?{BS_CUSTOM_DOMAIN:1,BS_RESERVED_ERROR:1}:{}),...(globalCapacity?{BS_GLOBAL_BUDGET:1,BS_GLOBAL_CAPACITY:globalCapacity}:{}),...(lazyAtlas?{BS_LAZY_ATLAS:1}:{}),...(depthBatch?{BS_DEPTH_BATCH:1}:{}),...(signed?{CLOUD_FIELD_SIGNED:1}:{}),...(signedSource?{BS_SIGNED_SOURCE:1}:{})},
      vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
      uniforms:{uPlannedBudget:{value:null},uPlannedRay:{value:null},uUsePlannedRay:{value:false},asbAtlas:{value:this.nodes},uDepthMode:{value:false},uDepth:{value:null},uRayFromClip:{value:new Matrix4()},uDepthViewport:{value:new Vector4()},uPixelOrigin:{value:new Vector2()},uUseAtlas:{value:false},uSourceLayer:{value:1},fogColor:{value:{volume:this.nodes,scale:1,replaced:new Vector4(0,0,0,120)}},uNodes:{value:this.nodes},uInputRay:{value:new Vector3()},cloudBoundsEven:{value:null},cloudBoundsOdd:{value:null},cloudBoundsMap:{value:null},cloudBoundsEye:{value:new Vector3()},cloudBoundsMapEye:{value:new Vector3()},cloudBoundsProjection:{value:new Vector3()},cloudBoundsThrough:{value:1},bsIntervalLimit:{value:16384},bsDomain:{value:new Vector2(signed?-1:0,1)},bsEyeHeight:{value:0},bsAtlasAltitude:{value:120},bsWeight:{value:1},bsAir:{value:new Vector3()},bsHaze:{value:new Vector3()},bsAbsolute:{value:new Vector3()},bsRelative:{value:0},uUseHistory:{value:false},uHistory:{value:new Vector3()},uHistoryError:{value:new Vector3()},uCurrentTolerance:{value:new Vector3()}},
      fragmentShader:`precision highp float;precision highp int;
      uniform sampler2D uNodes,uDepth;
      #ifdef BS_DYNAMIC_ACCURACY
      uniform sampler2D uPlannedBudget,uPlannedRay;uniform bool uUsePlannedRay;
      #endif
      uniform vec3 uInputRay;vec3 uRay;
      uniform bool uDepthMode;uniform mat4 uRayFromClip;uniform vec4 uDepthViewport;uniform vec2 uPixelOrigin;
      uniform bool uUseAtlas;uniform float uSourceLayer;
      struct Airlight{sampler2D volume;float scale;vec4 replaced;};uniform Airlight fogColor;
      ${aerialSampling}
      ${coherentAerialSampling}
      ${manualNative?AERIAL_SOURCE_BOUNDS_GLSL:""}
      vec3 sourceNodes[25];uniform bool uUseHistory;uniform vec3 uHistory,uHistoryError,uCurrentTolerance;
      layout(location=0)out vec4 outValue;layout(location=1)out vec4 outError;layout(location=2)out vec4 outStats;
      #ifdef BS_DEPTH_BATCH
      layout(location=3)out vec4 outRay;
      #endif
      ${CLOUD_TRANSMISSION_BOUNDS}
      vec3 bsSourceNode(int i){
      #ifdef BS_LAZY_ATLAS
      return aerialSlice(float(i),pathUv,uSourceLayer)*fogColor.scale;
      #else
      return sourceNodes[i];
      #endif
      }
      vec2 bsCloudRange(float a,float b){CloudTransmissionRange r=cloudTransmissionBounds(uRay,a,b);return r.valid?r.value:vec2(1.,0.);}
      vec2 bsCloudDerivative(float a,float b){CloudTransmissionRange r=cloudTransmissionBounds(uRay,a,b);return r.valid?r.derivative:vec2(1.,0.);}
      float bsCloudAt(float t){
        vec3 p=cloudBoundsEye-cloudBoundsMapEye+uRay*t;vec2 ground=p.xz-p.y*cloudBoundsProjection.xy;
        vec2 q=vec2(cbWarp(ground.x),cbWarp(ground.y)),grid=clamp(q*.5+.5,0.,1.)*96.;
        ivec2 a=ivec2(floor(grid)),b=min(a+1,ivec2(96));vec2 f=grid-vec2(a);
        float value=mix(mix(texelFetch(cloudBoundsMap,a,0).r,texelFetch(cloudBoundsMap,ivec2(b.x,a.y),0).r,f.x),
          mix(texelFetch(cloudBoundsMap,ivec2(a.x,b.y),0).r,texelFetch(cloudBoundsMap,b,0).r,f.x),f.y);
        float fade=smoothstep(.85,1.,max(max(abs(q.x),abs(q.y)),p.y/cloudBoundsProjection.z));return mix(value,cloudBoundsThrough,fade);
      }
      ${compactPath?`${CLOUD_FIELD_SUPPORT_GLSL}
      float compactBegin=0.,compactEnd=1.,compactWeight=1.;vec3 compactReserve=vec3(0.);
      vec3 bsReservedError(){return compactReserve;}
      float bsIntegrationBegin(){return compactBegin;}
      float bsIntegrationEnd(){return compactEnd;}
      float bsIntegrationWeight(){return compactWeight;}`:""}
      #define BS_MAX_STEPS ${maxSteps}
      ${GPU_BOUNDED_SCATTERING}
      void main(){
      uRay=uInputRay;
      #ifdef BS_DEPTH_BATCH
      outRay=vec4(uRay,0.);
      #endif
      if(uDepthMode){
        ivec2 pixel=ivec2(uPixelOrigin)+ivec2(gl_FragCoord.xy);
        float depth=texelFetch(uDepth,pixel,0).r;
        vec2 uv=(vec2(pixel)+.5-uDepthViewport.xy)/uDepthViewport.zw;
        vec4 h=uRayFromClip*vec4(uv*2.-1.,depth,1.);
        if(!(depth>0.)||depth>1.||any(isnan(h))||any(isinf(h))||h.w==0.){
          outValue=vec4(0.);outError=vec4(1.e30);outStats=vec4(0.,0.,1.,0.);return;
        }
        uRay=h.xyz/h.w;
        #ifdef BS_DEPTH_BATCH
        outRay=vec4(uRay,depth);
        #endif
      }
      #ifdef BS_DYNAMIC_ACCURACY
      vec4 planned=texelFetch(uPlannedBudget,ivec2(gl_FragCoord.xy),0);
      if(planned.a!=1.||any(isnan(planned.rgb))||any(isinf(planned.rgb))||any(lessThanEqual(planned.rgb,vec3(0.)))){
        outValue=vec4(0.);outError=vec4(1.e30);outStats=vec4(0.,0.,1.,0.);return;
      }
      bsAbsolute=planned.rgb;bsRelative=0.;
      if(uUsePlannedRay){
        uRay=texelFetch(uPlannedRay,ivec2(gl_FragCoord.xy),0).rgb;
        if(any(isnan(uRay))||any(isinf(uRay))){outValue=vec4(0.);outError=vec4(1.e30);outStats=vec4(0.,0.,1.,0.);return;}
        outRay.xyz=uRay;
      }
      #endif
      if(uUseAtlas)prepareAerialPath(uRay,fract(atan(uRay.x,-uRay.z)*.15915494309189535));
      #ifndef BS_LAZY_ATLAS
      ${manualNative?`vec2 sourceGrid=clamp(asbGrid(uRay),vec2(0.),vec2(asbDx-1,asbDy-1));
      ivec2 sourceCell=min(ivec2(floor(sourceGrid)),ivec2(asbDx-2,asbDy-2));vec2 sourceFraction=sourceGrid-vec2(sourceCell);
      for(int i=0;i<25;i++)sourceNodes[i]=asbSampleCell(i,int(uSourceLayer)-1,sourceCell,sourceFraction)*fogColor.scale;`:
      "for(int i=0;i<25;i++)sourceNodes[i]=uUseAtlas?aerialSlice(float(i),pathUv,uSourceLayer)*fogColor.scale:texelFetch(uNodes,ivec2(i,0),0).rgb;"}
      #endif
      ${compactPath?`CloudFieldSupport support=cloudFieldSupport(uRay,cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection);
      compactBegin=0.;compactEnd=1.;compactWeight=bsWeight;
      if(support.valid){compactWeight=cloudBoundsThrough;compactBegin=support.entry>support.exit?0.:support.entry;compactEnd=support.entry>support.exit?0.:support.exit;}`:""}
      bsLength=length(uRay);bsRise=uRay.y;
      ${compactPath?`BsPoint full=bsPoint(1.);vec3 fullTolerance=bsAbsolute+bsRelative*abs(full.cumulative),tail=vec3(0.),tailError=vec3(0.);
      compactReserve=vec3(0.);
      if(support.valid&&cloudBoundsThrough!=bsWeight){
        vec3 magnitude=vec3(0.),variation=vec3(0.);
        for(int i=0;i<25;i++){magnitude=max(magnitude,abs(bsSourceNode(i)));if(i<24)variation+=abs(bsSourceNode(i+1)-bsSourceNode(i));}
        tail=(cloudBoundsThrough-bsWeight)*full.cumulative;
        tailError=bsNumericalError(tail,vec3(0.),full.cumulative,magnitude,full.loss,1,abs(cloudBoundsThrough-bsWeight));
        vec3 tv=(magnitude+variation)*full.loss*1.00002+vec3(1.e-36);
        float amplitude=max(abs(bsDomain.x-cloudBoundsThrough),abs(bsDomain.y-cloudBoundsThrough));
        compactReserve=tailError+.000002*(amplitude*tv+abs(tail))+vec3(1.e-36);
      }`:""}
      BsResult r=bsIntegrate();
      ${compactPath?`r.tolerance=fullTolerance;
      if(support.valid&&r.converged&&cloudBoundsThrough!=bsWeight){
        vec3 next=r.value+tail;
        r.error+=tailError+.000001*(abs(r.value)+abs(tail)+abs(next))+vec3(1.e-36);
        r.value=next;r.converged=bsFinite(next)&&bsFinite(r.error)&&all(lessThanEqual(r.error,r.tolerance));
        if(!r.converged){r.rejection=3;r=bsReject(r);}
      }`:""}
      if(uUseHistory&&r.converged){
        bool unchanged=all(equal(r.value,vec3(0.)))&&all(equal(r.error,vec3(0.)));
        vec3 next=uHistory+r.value;
        r.error+=uHistoryError+(unchanged?vec3(0.):.000001*(abs(uHistory)+abs(r.value)+abs(next)));
        if(!unchanged)r.error=r.error*1.000002+vec3(1.e-36);
        r.value=next;r.converged=bsFinite(next)&&bsFinite(r.error)&&all(lessThanEqual(r.error,uCurrentTolerance));
        if(!r.converged){r.rejection=3;r=bsReject(r);}
      }
      outValue=vec4(r.value,r.converged?1.:0.);outError=vec4(r.error,0.);outStats=vec4(float(r.steps),float(r.intervals),float(r.rejection),${compactPath?"compactEnd-compactBegin":"0."});}`})
    this.scene.add(new Mesh(this.geometry,this.material))
  }
  private nativeAtlas(texture:Texture):boolean{
    const image=texture.image
    return texture.type===FloatType&&typeof image==='object'&&image!==null&&'width' in image&&'height' in image
      &&image.width===pathWidth&&image.height===directPathHeight
  }
  integrate(renderer:WebGLRenderer,snapshot:AtmospherePathSnapshot,hierarchy:CloudFieldBounds,map:Texture,accuracy:ScatteringAccuracy,history?:{value:readonly number[],errorBound:readonly number[],tolerance:readonly number[]},atlas?:{texture:Texture,scale:number,altitudeM:number,sourceLayer:1|2}){
    if(this.plannedBudget)throw Error('Planned accuracy requires prepareBatch')
    if((snapshot.grid.scaleM??CLOUD_FIELD_SCALE_M)!==CLOUD_FIELD_SCALE_M||hierarchy.signed!==this.signed||!hierarchy.matches(map)||snapshot.path.sourceNodes.length!==25||snapshot.grid.size!==97)throw Error('Mismatched GPU physical snapshot')
    if((snapshot.path.sourceMode!==undefined&&snapshot.path.sourceMode!=="clamped"&&snapshot.path.sourceMode!=="signed")||(snapshot.path.sourceMode==="signed")!==this.signedSource)throw Error('Mismatched GPU source mode')
    if(!Number.isSafeInteger(accuracy.maxIntervals)||accuracy.maxIntervals<1)throw Error('Invalid GPU interval limit')
    if(this.manualNative&&!atlas)throw Error('Manual source mode requires a native atlas')
    if(this.lazyAtlas&&!atlas)throw Error('Lazy source mode requires a native atlas')
    if(this.manualNative&&atlas&&!this.nativeAtlas(atlas.texture))throw Error('Manual source mode requires native Float32 atlas dimensions')
    const u=this.material.uniforms,p=snapshot.path,g=snapshot.grid
    u.bsIntervalLimit.value=this.globalCapacity?Math.min(accuracy.maxIntervals,this.globalCapacity):accuracy.maxIntervals
    if(history&&(![history.value,history.errorBound,history.tolerance].every(v=>v.length===3&&v.every(Number.isFinite))||!history.errorBound.every(v=>v>=0)||!history.tolerance.every(v=>v>0)))throw Error('Invalid GPU history')
    u.uUseHistory.value=!!history
    if(history){u.uHistory.value.fromArray(history.value);u.uHistoryError.value.fromArray(history.errorBound);u.uCurrentTolerance.value.fromArray(history.tolerance)}
    u.uUseAtlas.value=!!atlas
    if(atlas){
      if(!Number.isFinite(atlas.scale)||atlas.scale<0||atlas.altitudeM!==p.atlasAltitudeM||(atlas.sourceLayer!==1&&atlas.sourceLayer!==2))throw Error('Invalid direct-source atlas')
      u.uSourceLayer.value=atlas.sourceLayer
      u.asbAtlas.value=atlas.texture;u.fogColor.value={volume:atlas.texture,scale:atlas.scale,replaced:new Vector4(0,0,0,atlas.altitudeM)}
    }else{
      for(let i=0;i<25;i++)this.nodeData.set([...p.sourceNodes[i],1],i*4)
      this.nodes.needsUpdate=true
    }
    u.uDepthMode.value=false;u.uInputRay.value.set(snapshot.ray.x,snapshot.ray.y,snapshot.ray.z)
    u.cloudBoundsEven.value=hierarchy.even;u.cloudBoundsOdd.value=hierarchy.odd;u.cloudBoundsMap.value=map
    for(const [name,v] of [['cloudBoundsEye',g.eye],['cloudBoundsMapEye',g.mapEye],['cloudBoundsProjection',g.projection]] as const)u[name].value.set(v.x,v.y,v.z)
    u.cloudBoundsThrough.value=g.throughAtEye;u.bsEyeHeight.value=p.eyeHeightM;u.bsAtlasAltitude.value=p.atlasAltitudeM;u.bsWeight.value=p.sourceWeight??p.throughAtEye
    u.bsAir.value.fromArray(p.airPerM);u.bsHaze.value.fromArray(p.hazePerM);u.bsAbsolute.value.fromArray(accuracy.absolute);u.bsRelative.value=accuracy.relative
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,data=Array.from({length:3},()=>new Float32Array(4))
    try{renderer.autoClear=false;renderer.setRenderTarget(this.output);this.draw(renderer);for(let i=0;i<3;i++)renderer.readRenderTargetPixels(this.output,0,0,1,1,data[i],0,i)}
    finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
    return {converged:data[0][3]===1,value:Array.from(data[0]).slice(0,3),errorBound:Array.from(data[1]).slice(0,3),steps:data[2][0],intervals:data[2][1],rejection:data[2][2]}
  }
  /** Configure distinct canonical rays straight from a reversed Float32 depth
   * window and the live native atlas. No source knots, rays or results cross
   * the GPU/CPU boundary. This only bounds quadrature on each canonical ray;
   * it does NOT certify a ray/observer box for AerialViewCache reuse. */
  prepareBatch(input:{depth:Texture,rayFromClip:Matrix4,viewport:Vector4,origin:Vector2,width:number,height:number,
    eye:Vector3,mapEye:Vector3,projection:Vector3,through:number,sourceWeight:number,air:Vector3,haze:Vector3,
    atlas:{texture:Texture,scale:number,altitudeM:number,sourceLayer:1|2}},
    hierarchy:CloudFieldBounds,map:Texture,accuracy:ScatteringAccuracy,planned?:Texture,plannedRay?:Texture):void{
    if(!this.depthBatch)throw Error('Depth batch requires a diagnostic ray attachment')
    const {width,height,viewport,origin,atlas}=input
    if(this.manualNative&&!this.nativeAtlas(atlas.texture))throw Error('Manual source mode requires native Float32 atlas dimensions')
    if(![width,height,...viewport.toArray(),...origin.toArray()].every(Number.isSafeInteger)||width<1||height<1||width>128||height>128
      ||viewport.x<0||viewport.y<0||viewport.z<1||viewport.w<1||origin.x<viewport.x||origin.y<viewport.y
      ||origin.x+width>viewport.x+viewport.z||origin.y+height>viewport.y+viewport.w)throw Error('Invalid diagnostic depth window')
    if(input.depth.type!==FloatType||hierarchy.signed!==this.signed||!hierarchy.matches(map))throw Error('Mismatched batch depth/field')
    if(![...input.rayFromClip.elements,...input.eye.toArray(),...input.mapEye.toArray(),...input.projection.toArray(),input.through,input.sourceWeight,atlas.scale,atlas.altitudeM,accuracy.relative,...accuracy.absolute,...input.air.toArray(),...input.haze.toArray()].every(Number.isFinite)
      ||input.rayFromClip.determinant()===0||!(input.projection.z>0)||!(atlas.altitudeM>0)||atlas.scale<0||accuracy.relative<0
      ||accuracy.absolute.some(v=>v<0)||input.air.toArray().some(v=>v<0)||input.haze.toArray().some(v=>v<0)
      ||!Number.isSafeInteger(accuracy.maxIntervals)||accuracy.maxIntervals<1||(atlas.sourceLayer!==1&&atlas.sourceLayer!==2)
      ||input.through<(this.signed?-1:0)||input.through>1||input.sourceWeight<(this.signed?-1:0)||input.sourceWeight>1)throw Error('Invalid batch physical inputs')
    if(this.plannedBudget){
      const image=planned?.image as {width?:number,height?:number}|undefined
      if(!planned||planned.type!==FloatType||image?.width!==width||image?.height!==height)throw Error('Invalid planned accuracy texture')
      if(plannedRay){
        const rayImage=plannedRay.image as {width?:number,height?:number}|undefined
        if(plannedRay.type!==FloatType||rayImage?.width!==width||rayImage?.height!==height)throw Error('Invalid planned ray texture')
      }
      this.material.uniforms.uPlannedRay.value=plannedRay??null;this.material.uniforms.uUsePlannedRay.value=!!plannedRay
      this.material.uniforms.uPlannedBudget.value=planned
    }else if(planned||plannedRay)throw Error('Unplanned solver cannot consume a planned budget')
    this.output.setSize(width,height)
    const u=this.material.uniforms
    u.uDepthMode.value=true;u.uUseAtlas.value=true;u.uUseHistory.value=false
    u.uDepth.value=input.depth;u.uRayFromClip.value=input.rayFromClip.clone();u.uDepthViewport.value.copy(viewport);u.uPixelOrigin.value.copy(origin)
    u.uSourceLayer.value=atlas.sourceLayer;u.asbAtlas.value=atlas.texture;u.fogColor.value={volume:atlas.texture,scale:atlas.scale,replaced:new Vector4(0,0,0,atlas.altitudeM)}
    u.cloudBoundsEven.value=hierarchy.even;u.cloudBoundsOdd.value=hierarchy.odd;u.cloudBoundsMap.value=map
    u.cloudBoundsEye.value.copy(input.eye);u.cloudBoundsMapEye.value.copy(input.mapEye);u.cloudBoundsProjection.value.copy(input.projection);u.cloudBoundsThrough.value=input.through
    u.bsEyeHeight.value=input.eye.y;u.bsAtlasAltitude.value=atlas.altitudeM;u.bsWeight.value=input.sourceWeight
    u.bsAir.value.copy(input.air);u.bsHaze.value.copy(input.haze);u.bsAbsolute.value.fromArray(accuracy.absolute);u.bsRelative.value=accuracy.relative;u.bsIntervalLimit.value=this.globalCapacity?Math.min(accuracy.maxIntervals,this.globalCapacity):accuracy.maxIntervals
  }
  /** Diagnostic readback ownership stays with the fixture, never render(). */
  get target(){return this.output}
  /** Draw the already configured diagnostic. No readback or uniform upload
   * from a CPU snapshot here; useful for isolated GPU timer queries. Larger
   * targets repeat one ray and are an optimistic throughput probe only. */
  render(renderer:WebGLRenderer):void{
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
    try{renderer.autoClear=false;renderer.setRenderTarget(this.output);this.draw(renderer)}
    finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
  }
  protected draw(renderer:WebGLRenderer):void{const run=()=>renderer.render(this.scene,this.camera);if(this.drawProbe)this.drawProbe(run);else run()}
  dispose(){this.nodes.dispose();this.output.dispose();this.geometry.dispose();this.material.dispose()}
}
