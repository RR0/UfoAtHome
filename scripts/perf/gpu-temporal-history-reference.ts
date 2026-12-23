import {CLOUD_FIELD_SCALE_M} from "../../src/engine/atmosphere/CloudField.js"
import {DataTexture,FloatType,GLSL3,Mesh,NearestFilter,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,RGBAFormat,Scene,Vector3,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import type {CloudFieldBounds} from '../../src/render3d/CloudFieldBounds.js'
import type {AtmospherePathSnapshot} from '../../src/engine/atmosphere/TemporalScattering.js'
import {GPU_SCATTERING_KERNEL_DIFFERENCE} from './gpu-scattering-kernel-difference.js'
import {GPU_CLOUD_TRANSMISSION_DIFFERENCE} from './gpu-cloud-transmission-difference.js'
import {GPU_BOUNDED_SCATTERING} from './gpu-bounded-scattering.js'

/** Combined diagnostic GPU temporal identity. Raw LUT-node uploads/readbacks are
 * test instrumentation, not production cache storage. All bounds, integration,
 * history addition and current confidence checks run on GPU. */
export class GpuTemporalHistoryReference {
  /** Diagnostic synchronous draw tap; callbacks must execute the supplied draw. */
  drawProbe?: (draw:()=>void)=>void
  private readonly data=[new Float32Array(100),new Float32Array(100)]
  private readonly nodes=this.data.map(a=>new DataTexture(a,25,1,RGBAFormat,FloatType))
  protected readonly target=new WebGLRenderTarget(1,1,{count:3,type:FloatType,depthBuffer:false})
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly geometry=new PlaneGeometry(2,2)
  protected readonly material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
    uniforms:{gkOld:{value:{}},gkNew:{value:{}},gkOldNodes:{value:this.nodes[0]},gkNewNodes:{value:this.nodes[1]},gcdOld:{value:{}},gcdNew:{value:{}},gcdOldMap:{value:null},gcdNewMap:{value:null},gcdDeltaMap:{value:null},gcdOldEven:{value:null},gcdOldOdd:{value:null},gcdNewEven:{value:null},gcdNewOdd:{value:null},gcdDeltaEven:{value:null},gcdDeltaOdd:{value:null},uOldWeight:{value:1},uNewWeight:{value:1},uHistory:{value:new Vector3()},uHistoryError:{value:new Vector3()},uTolerance:{value:new Vector3()}},
    vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;precision highp int;
    uniform vec3 uHistory,uHistoryError,uTolerance;uniform float uOldWeight,uNewWeight;
    layout(location=0)out vec4 outValue;layout(location=1)out vec4 outError;layout(location=2)out vec4 outStats;
    ${CLOUD_TRANSMISSION_BOUNDS}
    ${GPU_SCATTERING_KERNEL_DIFFERENCE}
    ${GPU_CLOUD_TRANSMISSION_DIFFERENCE}
    vec3 bsSourceNode(int i){return gkNode(false,i);}
    vec2 bsCloudRange(float a,float b){CloudTransmissionRange r=gcdDifferenceBounds(a,b);return r.valid?r.value:vec2(1.,0.);}
    vec2 bsCloudDerivative(float a,float b){CloudTransmissionRange r=gcdDifferenceBounds(a,b);return r.valid?r.derivative:vec2(1.,0.);}
    float bsCloudAt(float t){return gcdAt(true,t)-gcdAt(false,t);}
    vec3 temporalParameterScaleError=vec3(0.);
    // Interval-only quadrature: no approximate old/new point subtraction enters
    // a derivative-based intersection. Endpoint/source uncertainty is weighted
    // by the small signed integrand, rather than by a full absolute integral.
    vec3 bsNumericalError(vec3 value,vec3 variation,vec3 cumulative,vec3 sourceMagnitude,vec3 loss,int intervals,float maxWeight){
      vec3 sourceError=(.000004*sourceMagnitude+temporalParameterScaleError)*loss+1.e-36*max(sourceMagnitude,vec3(1.));
      return .000004*(abs(value)+variation)+20.*maxWeight*sourceError;
    }
    #define BS_EXTERNAL_NUMERICS
    #define BS_RANGE_ONLY
    #define BS_GLOBAL_BUDGET
    #define BS_DYNAMIC_INPUTS
    #define BS_MAX_STEPS 64
    ${GPU_BOUNDED_SCATTERING}
    void main(){
      outValue=vec4(0.);outError=vec4(1.e30);outStats=vec4(0.,0.,1.,0.);
      if(!gkValidKernel(gkOld)||!gkValidKernel(gkNew))return;
      CloudTransmissionRange whole=gcdDifferenceBounds(0.,1.);if(!whole.valid)return;
      vec3 oldEnd=gkCumulative(gkOld,false,1.),newEnd=gkCumulative(gkNew,true,1.);
      for(int c=0;c<3;c++){float s=oldEnd[c]!=0.?newEnd[c]/oldEnd[c]:1.;gkOldSourceScale[c]=!isnan(s)&&!isinf(s)&&s>=0.?s:1.;}
      vec3 history=gkOldSourceScale*uHistory,previousError=gkOldSourceScale*uHistoryError*1.000002+vec3(1.e-36)+.000002*(abs(history)+abs(gkOldSourceScale*uHistory));
      vec3 available=uTolerance-previousError;if(!gkFinite(history)||!gkFinite(available)||any(lessThanEqual(available,vec3(0.)))){outStats.z=3.;return;}
      GkRange kernel=gkDifferenceBounds(0.,1.);if(!kernel.valid)return;
      vec3 magnitude=max(abs(kernel.lo),abs(kernel.hi)),residualError=vec3(0.);int queries=0;
      bool firstZero=whole.value.x==whole.value.y&&whole.value.x==uNewWeight-uOldWeight;
      if(any(greaterThan(magnitude,vec3(0.)))){
        CloudTransmissionRange end=gcdFieldBounds(true,1.,1.);if(!end.valid)return;
        float endpointWeight=max(abs(end.value.x-uNewWeight),abs(end.value.y-uNewWeight));bool accepted=false;queries++;
        GkRange endKernel=gkDifferenceBounds(1.,1.);if(!endKernel.valid)return;
        vec3 endpointError=max(abs(endKernel.lo),abs(endKernel.hi))*endpointWeight;
        for(int n=1;n<=32;n*=2){
          vec3 integratedError=vec3(0.);bool valid=true;
          for(int i=0;i<32;i++){
            if(i>=n)break;float a=float(i)/float(n),b=float(i+1)/float(n);CloudTransmissionRange r=gcdFieldBounds(true,a,b);GkRange local=gkDifferenceBounds(a,b);
            valid=valid&&r.valid&&local.valid;integratedError+=max(abs(local.lo),abs(local.hi))*max(abs(r.derivative.x),abs(r.derivative.y))/float(n);queries++;
          }
          if(!valid)return;residualError=(endpointError+integratedError)*1.000004+vec3(1.e-36);
          if(all(lessThanEqual(residualError,available*(firstZero?1.:.5)))){accepted=true;break;}
        }
        if(!accepted){outStats=vec4(0.,float(queries),3.,0.);return;}
      }
      float uError=gkParameterError(gkExtent(gkOld),0.,1.),uEnd=gkParameter(gkExtent(gkOld),1.);
      for(int c=0;c<3;c++){vec2 slope=gkRawSlopes(false,0.,min(1.,uEnd+uError),c);temporalParameterScaleError[c]=uError*max(abs(slope.x),abs(slope.y));}
      bsLength=gkOld.lengthM;bsRise=gkOld.riseM;bsEyeHeight=gkOld.eyeHeightM;bsAtlasAltitude=gkOld.atlasAltitudeM;bsAir=gkOld.air;bsHaze=gkOld.haze;
      bsWeight=uNewWeight-uOldWeight;bsDomain=vec2(-1.,1.);bsIntervalLimit=32;bsRelative=0.;bsAbsolute=min(available-residualError,uTolerance*.25);
      if(any(lessThanEqual(bsAbsolute,vec3(0.)))){outStats.z=3.;return;}
      BsResult first=bsIntegrate();if(!first.converged){outStats=vec4(float(first.intervals),float(queries),float(first.rejection),float(first.steps));return;}
      vec3 value=history+first.value,error=(previousError+first.error+residualError+.000001*(abs(history)+abs(first.value)+abs(value)))*1.000002+vec3(1.e-36);
      if(!gkFinite(value)||!gkFinite(error)||any(greaterThan(error,uTolerance))){outStats=vec4(float(first.intervals),float(queries),3.,float(first.steps));return;}
      outValue=vec4(value,1.);outError=vec4(error,0.);outStats=vec4(float(first.intervals),float(queries),0.,float(first.steps));
    }`})
  constructor(size=1,readonly signedSource=false){if(signedSource)this.material.defines={BS_SIGNED_SOURCE:1,GK_SIGNED_SOURCE:1};if(!Number.isSafeInteger(size)||size<1||size>128)throw Error('Invalid diagnostic target size');this.target.setSize(size,size);this.nodes.forEach(t=>{t.minFilter=t.magFilter=NearestFilter});this.scene.add(new Mesh(this.geometry,this.material))}
  protected configure(_renderer:WebGLRenderer,old:AtmospherePathSnapshot,next:AtmospherePathSnapshot,oldBounds:CloudFieldBounds,oldMap:Texture,newBounds:CloudFieldBounds,newMap:Texture,delta:CloudFieldBounds,deltaMap:Texture,history:{value:readonly number[],errorBound:readonly number[]},tolerance:readonly number[]){
    for(const s of [old,next])if((s.grid.scaleM??CLOUD_FIELD_SCALE_M)!==CLOUD_FIELD_SCALE_M||s.path.sourceNodes.length!==25||s.grid.size!==97||s.path.riseM!==s.ray.y||s.path.eyeHeightM!==s.grid.eye.y||s.path.throughAtEye!==s.grid.throughAtEye||Math.abs(s.path.lengthM-Math.hypot(s.ray.x,s.ray.y,s.ray.z))>64*Number.EPSILON*(1+s.path.lengthM))throw Error('Inconsistent temporal GPU snapshot')
    if(oldBounds.signed||newBounds.signed||!delta.signed||!oldBounds.matches(oldMap)||!newBounds.matches(newMap)||!delta.matches(deltaMap))throw Error('Mismatched temporal GPU fields')
    if([old,next].some(s=>(s.path.sourceMode!==undefined&&s.path.sourceMode!=="clamped"&&s.path.sourceMode!=="signed")||(s.path.sourceMode==="signed")!==this.signedSource))throw Error("Mismatched GPU source mode")
    if(![history.value,history.errorBound,tolerance].every(v=>v.length===3&&v.every(Number.isFinite))||!history.value.every(v=>Math.fround(v)===v)||!history.errorBound.every(v=>v>=0)||!tolerance.every(v=>v>0))throw Error('Invalid temporal GPU confidence')
    const u=this.material.uniforms,vec=(p:{x:number,y:number,z:number})=>new Vector3(p.x,p.y,p.z)
    for(const [index,snapshot] of [old,next].entries()){
      const p=snapshot.path,g=snapshot.grid
      for(let i=0;i<25;i++)this.data[index].set([...p.sourceNodes[i],1],i*4)
      this.nodes[index].needsUpdate=true
      u[index===0?'gkOld':'gkNew'].value={lengthM:p.lengthM,riseM:p.riseM,eyeHeightM:p.eyeHeightM,atlasAltitudeM:p.atlasAltitudeM,air:new Vector3(...p.airPerM),haze:new Vector3(...p.hazePerM)}
      u[index===0?'gcdOld':'gcdNew'].value={eye:vec(g.eye),mapEye:vec(g.mapEye),projection:vec(g.projection),ray:vec(snapshot.ray),through:g.throughAtEye}
    }
    u.gcdOldMap.value=oldMap;u.gcdNewMap.value=newMap;u.gcdDeltaMap.value=deltaMap
    for(const [name,b] of [['gcdOld',oldBounds],['gcdNew',newBounds],['gcdDelta',delta]] as const){u[name+'Even'].value=b.even;u[name+'Odd'].value=b.odd}
    u.uOldWeight.value=old.path.sourceWeight??old.path.throughAtEye;u.uNewWeight.value=next.path.sourceWeight??next.path.throughAtEye
    u.uHistory.value.fromArray(history.value);u.uHistoryError.value.fromArray(history.errorBound);u.uTolerance.value.fromArray(tolerance)
  }
  reuse(renderer:WebGLRenderer,old:AtmospherePathSnapshot,next:AtmospherePathSnapshot,oldBounds:CloudFieldBounds,oldMap:Texture,newBounds:CloudFieldBounds,newMap:Texture,delta:CloudFieldBounds,deltaMap:Texture,history:{value:readonly number[],errorBound:readonly number[]},tolerance:readonly number[]){
    this.configure(renderer,old,next,oldBounds,oldMap,newBounds,newMap,delta,deltaMap,history,tolerance)
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,data=Array.from({length:3},()=>new Float32Array(4))
    try{renderer.autoClear=false;renderer.setRenderTarget(this.target);this.draw(renderer);for(let i=0;i<3;i++)renderer.readRenderTargetPixels(this.target,0,0,1,1,data[i],0,i)}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
    return {converged:data[0][3]===1,value:Array.from(data[0]).slice(0,3),errorBound:Array.from(data[1]).slice(0,3),intervals:data[2][0],queries:data[2][1],rejection:data[2][2],steps:data[2][3]}
  }
  /** Isolated draw of prepared uniforms, without diagnostic readback. A larger
   * target repeats one trajectory; it is not a full-scene timing. */
  render(renderer:WebGLRenderer):void{
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
    try{renderer.autoClear=false;renderer.setRenderTarget(this.target);this.draw(renderer)}
    finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
  }
  protected draw(renderer:WebGLRenderer):void{const run=()=>renderer.render(this.scene,this.camera);if(this.drawProbe)this.drawProbe(run);else run()}
  dispose(){this.nodes.forEach(t=>t.dispose());this.target.dispose();this.geometry.dispose();this.material.dispose()}
}
