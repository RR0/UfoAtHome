import {CLOUD_FIELD_SCALE_M} from "../../src/engine/atmosphere/CloudField.js"
import {DataTexture,FloatType,GLSL3,Mesh,NearestFilter,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,RGBAFormat,Scene,Vector2,Vector3,Vector4,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import type {CloudFieldBounds} from '../../src/render3d/CloudFieldBounds.js'
import type {AtmospherePathSnapshot} from '../../src/engine/atmosphere/TemporalScattering.js'
import type {ScatteringAccuracy} from '../../src/engine/atmosphere/BoundedScattering.js'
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
  constructor(maxSteps=8192,readonly signed=false,size=1,readonly signedSource=false){
    if(!Number.isSafeInteger(size)||size<1||size>128)throw Error('Invalid diagnostic target size')
    this.output.setSize(size,size)
    if(!Number.isSafeInteger(maxSteps)||maxSteps<1||maxSteps>16384)throw Error('Invalid GPU diagnostic work budget')
    this.nodes.minFilter=this.nodes.magFilter=NearestFilter
    this.material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
      defines:{...(signed?{CLOUD_FIELD_SIGNED:1}:{}),...(signedSource?{BS_SIGNED_SOURCE:1}:{})},
      vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
      uniforms:{uUseAtlas:{value:false},uSourceLayer:{value:1},fogColor:{value:{volume:this.nodes,scale:1,replaced:new Vector4(0,0,0,120)}},uNodes:{value:this.nodes},uRay:{value:new Vector3()},cloudBoundsEven:{value:null},cloudBoundsOdd:{value:null},cloudBoundsMap:{value:null},cloudBoundsEye:{value:new Vector3()},cloudBoundsMapEye:{value:new Vector3()},cloudBoundsProjection:{value:new Vector3()},cloudBoundsThrough:{value:1},bsIntervalLimit:{value:16384},bsDomain:{value:new Vector2(signed?-1:0,1)},bsEyeHeight:{value:0},bsAtlasAltitude:{value:120},bsWeight:{value:1},bsAir:{value:new Vector3()},bsHaze:{value:new Vector3()},bsAbsolute:{value:new Vector3()},bsRelative:{value:0},uUseHistory:{value:false},uHistory:{value:new Vector3()},uHistoryError:{value:new Vector3()},uCurrentTolerance:{value:new Vector3()}},
      fragmentShader:`precision highp float;precision highp int;
      uniform sampler2D uNodes;uniform vec3 uRay;
      uniform bool uUseAtlas;uniform float uSourceLayer;
      struct Airlight{sampler2D volume;float scale;vec4 replaced;};uniform Airlight fogColor;
      ${aerialSampling}
      ${coherentAerialSampling}
      vec3 sourceNodes[25];uniform bool uUseHistory;uniform vec3 uHistory,uHistoryError,uCurrentTolerance;
      layout(location=0)out vec4 outValue;layout(location=1)out vec4 outError;layout(location=2)out vec4 outStats;
      ${CLOUD_TRANSMISSION_BOUNDS}
      vec3 bsSourceNode(int i){return sourceNodes[i];}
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
      #define BS_MAX_STEPS ${maxSteps}
      ${GPU_BOUNDED_SCATTERING}
      void main(){
      if(uUseAtlas)prepareAerialPath(uRay,fract(atan(uRay.x,-uRay.z)*.15915494309189535));
      for(int i=0;i<25;i++)sourceNodes[i]=uUseAtlas?aerialSlice(float(i),pathUv,uSourceLayer)*fogColor.scale:texelFetch(uNodes,ivec2(i,0),0).rgb;
      bsLength=length(uRay);bsRise=uRay.y;BsResult r=bsIntegrate();
      if(uUseHistory&&r.converged){
        bool unchanged=all(equal(r.value,vec3(0.)))&&all(equal(r.error,vec3(0.)));
        vec3 next=uHistory+r.value;
        r.error+=uHistoryError+(unchanged?vec3(0.):.000001*(abs(uHistory)+abs(r.value)+abs(next)));
        if(!unchanged)r.error=r.error*1.000002+vec3(1.e-36);
        r.value=next;r.converged=bsFinite(next)&&bsFinite(r.error)&&all(lessThanEqual(r.error,uCurrentTolerance));
        if(!r.converged){r.rejection=3;r=bsReject(r);}
      }
      outValue=vec4(r.value,r.converged?1.:0.);outError=vec4(r.error,0.);outStats=vec4(float(r.steps),float(r.intervals),float(r.rejection),0.);}`})
    this.scene.add(new Mesh(this.geometry,this.material))
  }
  integrate(renderer:WebGLRenderer,snapshot:AtmospherePathSnapshot,hierarchy:CloudFieldBounds,map:Texture,accuracy:ScatteringAccuracy,history?:{value:readonly number[],errorBound:readonly number[],tolerance:readonly number[]},atlas?:{texture:Texture,scale:number,altitudeM:number,sourceLayer:1|2}){
    if((snapshot.grid.scaleM??CLOUD_FIELD_SCALE_M)!==CLOUD_FIELD_SCALE_M||hierarchy.signed!==this.signed||!hierarchy.matches(map)||snapshot.path.sourceNodes.length!==25||snapshot.grid.size!==97)throw Error('Mismatched GPU physical snapshot')
    if((snapshot.path.sourceMode!==undefined&&snapshot.path.sourceMode!=="clamped"&&snapshot.path.sourceMode!=="signed")||(snapshot.path.sourceMode==="signed")!==this.signedSource)throw Error('Mismatched GPU source mode')
    if(!Number.isSafeInteger(accuracy.maxIntervals)||accuracy.maxIntervals<1)throw Error('Invalid GPU interval limit')
    const u=this.material.uniforms,p=snapshot.path,g=snapshot.grid
    u.bsIntervalLimit.value=accuracy.maxIntervals
    if(history&&(![history.value,history.errorBound,history.tolerance].every(v=>v.length===3&&v.every(Number.isFinite))||!history.errorBound.every(v=>v>=0)||!history.tolerance.every(v=>v>0)))throw Error('Invalid GPU history')
    u.uUseHistory.value=!!history
    if(history){u.uHistory.value.fromArray(history.value);u.uHistoryError.value.fromArray(history.errorBound);u.uCurrentTolerance.value.fromArray(history.tolerance)}
    u.uUseAtlas.value=!!atlas
    if(atlas){
      if(!Number.isFinite(atlas.scale)||atlas.scale<0||atlas.altitudeM!==p.atlasAltitudeM||(atlas.sourceLayer!==1&&atlas.sourceLayer!==2))throw Error('Invalid direct-source atlas')
      u.uSourceLayer.value=atlas.sourceLayer
      u.fogColor.value={volume:atlas.texture,scale:atlas.scale,replaced:new Vector4(0,0,0,atlas.altitudeM)}
    }else{
      for(let i=0;i<25;i++)this.nodeData.set([...p.sourceNodes[i],1],i*4)
      this.nodes.needsUpdate=true
    }
    u.uRay.value.set(snapshot.ray.x,snapshot.ray.y,snapshot.ray.z)
    u.cloudBoundsEven.value=hierarchy.even;u.cloudBoundsOdd.value=hierarchy.odd;u.cloudBoundsMap.value=map
    for(const [name,v] of [['cloudBoundsEye',g.eye],['cloudBoundsMapEye',g.mapEye],['cloudBoundsProjection',g.projection]] as const)u[name].value.set(v.x,v.y,v.z)
    u.cloudBoundsThrough.value=g.throughAtEye;u.bsEyeHeight.value=p.eyeHeightM;u.bsAtlasAltitude.value=p.atlasAltitudeM;u.bsWeight.value=p.sourceWeight??p.throughAtEye
    u.bsAir.value.fromArray(p.airPerM);u.bsHaze.value.fromArray(p.hazePerM);u.bsAbsolute.value.fromArray(accuracy.absolute);u.bsRelative.value=accuracy.relative
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,data=Array.from({length:3},()=>new Float32Array(4))
    try{renderer.autoClear=false;renderer.setRenderTarget(this.output);this.draw(renderer);for(let i=0;i<3;i++)renderer.readRenderTargetPixels(this.output,0,0,1,1,data[i],0,i)}
    finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
    return {converged:data[0][3]===1,value:Array.from(data[0]).slice(0,3),errorBound:Array.from(data[1]).slice(0,3),steps:data[2][0],intervals:data[2][1],rejection:data[2][2]}
  }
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
