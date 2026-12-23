import {CLOUD_FIELD_SCALE_M} from "../../src/engine/atmosphere/CloudField.js"
import {DataTexture,FloatType,GLSL3,Mesh,NearestFilter,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,RGBAFormat,Scene,Vector3,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import type {CloudFieldBounds} from '../../src/render3d/CloudFieldBounds.js'
import type {AtmospherePathSnapshot} from '../../src/engine/atmosphere/TemporalScattering.js'
import {GPU_SCATTERING_KERNEL_DIFFERENCE} from './gpu-scattering-kernel-difference.js'

/** Diagnostic only. Transport across changing kernels at the same cloud path.
 * An unchanged physical field must be proved by the signed delta hierarchy,
 * rather than inferred from the scalar transmission or texture identity.
 * General mapping changes still require the separate spatial-drift term.
 */
export class GpuKernelHistoryReference {
  private readonly data=[new Float32Array(100),new Float32Array(100)]
  private readonly nodes=this.data.map(a=>new DataTexture(a,25,1,RGBAFormat,FloatType))
  private readonly target=new WebGLRenderTarget(1,1,{count:3,type:FloatType,depthBuffer:false})
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly geometry=new PlaneGeometry(2,2)
  private readonly material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
    uniforms:{gkOld:{value:{}},gkNew:{value:{}},gkOldNodes:{value:this.nodes[0]},gkNewNodes:{value:this.nodes[1]},uDeltaOdd:{value:null},uRay:{value:new Vector3()},uOldThrough:{value:1},uOldWeight:{value:1},uNewWeight:{value:1},uHistory:{value:new Vector3()},uHistoryError:{value:new Vector3()},uTolerance:{value:new Vector3()},cloudBoundsEven:{value:null},cloudBoundsOdd:{value:null},cloudBoundsMap:{value:null},cloudBoundsEye:{value:new Vector3()},cloudBoundsMapEye:{value:new Vector3()},cloudBoundsProjection:{value:new Vector3()},cloudBoundsThrough:{value:1}},
    vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;precision highp int;
    uniform highp usampler2D uDeltaOdd;uniform vec3 uRay,uHistory,uHistoryError,uTolerance;uniform float uOldThrough,uOldWeight,uNewWeight;
    layout(location=0)out vec4 outValue;layout(location=1)out vec4 outError;layout(location=2)out vec4 outStats;
    ${CLOUD_TRANSMISSION_BOUNDS}
    ${GPU_SCATTERING_KERNEL_DIFFERENCE}
    void main(){
      outValue=vec4(0.);outError=vec4(1.e30);outStats=vec4(0.,0.,1.,0.);
      uvec4 root=texelFetch(uDeltaOdd,ivec2(254,0),0);vec2 delta=boundsUnpack(root.x);
      if(!boundsMetadataValid(root.w)||delta.x!=0.||delta.y!=0.||uOldThrough!=cloudBoundsThrough||uOldWeight!=uNewWeight)return;
      if(!gkValidKernel(gkOld)||!gkValidKernel(gkNew))return;
      vec3 oldEnd=gkCumulative(gkOld,false,1.),newEnd=gkCumulative(gkNew,true,1.);
      for(int c=0;c<3;c++){float s=oldEnd[c]!=0.?newEnd[c]/oldEnd[c]:1.;gkOldSourceScale[c]=!isnan(s)&&!isinf(s)&&s>=0.?s:1.;}
      vec3 value=gkOldSourceScale*uHistory;
      vec3 previousError=gkOldSourceScale*uHistoryError*1.000002+vec3(1.e-36)+.000002*(abs(value)+abs(gkOldSourceScale*uHistory));
      if(!gkFinite(value)||!gkFinite(previousError)||any(greaterThan(previousError,uTolerance))){outStats=vec4(0.,0.,3.,0.);return;}
      GkRange change=gkDifferenceBounds(0.,1.);if(!change.valid)return;
      CloudTransmissionRange end=cloudTransmissionBounds(uRay,1.,1.);if(!end.valid)return;
      vec3 magnitude=max(abs(change.lo),abs(change.hi));
      float endpointWeight=max(abs(end.value.x-uNewWeight),abs(end.value.y-uNewWeight));
      int queries=1;
      for(int n=1;n<=32;n*=2){
        float variation=0.;bool valid=true;
        for(int i=0;i<32;i++){
          if(i>=n)break;CloudTransmissionRange r=cloudTransmissionBounds(uRay,float(i)/float(n),float(i+1)/float(n));
          valid=valid&&r.valid;variation+=max(abs(r.derivative.x),abs(r.derivative.y))/float(n);queries++;
        }
        if(!valid)return;
        // Inew-sIold=(T(1)-w)*DeltaC(1)-integral DeltaC dT.
        // No absolute current integral or unbounded pure-scale assumption.
        vec3 error=(previousError+magnitude*(endpointWeight+variation*1.000004))*1.000002+vec3(1.e-36);
        if(gkFinite(value)&&gkFinite(error)&&all(lessThanEqual(error,uTolerance))){outValue=vec4(value,1.);outError=vec4(error,0.);outStats=vec4(float(queries),float(n),0.,0.);return;}
      }
      outStats=vec4(float(queries),32.,3.,0.);
    }`})
  constructor(readonly signedSource=false){if(signedSource)this.material.defines={GK_SIGNED_SOURCE:1};this.nodes.forEach(t=>{t.minFilter=t.magFilter=NearestFilter});this.scene.add(new Mesh(this.geometry,this.material))}
  reuse(renderer:WebGLRenderer,old:AtmospherePathSnapshot,next:AtmospherePathSnapshot,bounds:CloudFieldBounds,map:Texture,delta:CloudFieldBounds,deltaMap:Texture,history:{value:readonly number[],errorBound:readonly number[]},tolerance:readonly number[]){
    for(const s of [old,next])if((s.grid.scaleM??CLOUD_FIELD_SCALE_M)!==CLOUD_FIELD_SCALE_M||s.path.riseM!==s.ray.y||s.path.eyeHeightM!==s.grid.eye.y||s.path.throughAtEye!==s.grid.throughAtEye||Math.abs(s.path.lengthM-Math.hypot(s.ray.x,s.ray.y,s.ray.z))>64*Number.EPSILON*(1+s.path.lengthM))throw Error('Inconsistent kernel history snapshot')
    const reject=()=>({converged:false,value:[0,0,0],errorBound:[1e30,1e30,1e30],queries:0,bins:0,rejection:4})
    const same=(a:{x:number,y:number,z:number},b:{x:number,y:number,z:number})=>a.x===b.x&&a.y===b.y&&a.z===b.z
    if(!same(old.ray,next.ray)||!same(old.grid.eye,next.grid.eye)||!same(old.grid.mapEye,next.grid.mapEye)||!same(old.grid.projection,next.grid.projection))return reject()
    if([old,next].some(s=>(s.path.sourceMode!==undefined&&s.path.sourceMode!=="clamped"&&s.path.sourceMode!=="signed")||(s.path.sourceMode==="signed")!==this.signedSource))throw Error("Mismatched GPU source mode")
    if(bounds.signed||!delta.signed||!bounds.matches(map)||!delta.matches(deltaMap)||old.path.sourceNodes.length!==25||next.path.sourceNodes.length!==25)throw Error('Mismatched kernel history fields')
    if(![history.value,history.errorBound,tolerance].every(v=>v.length===3&&v.every(Number.isFinite))||!history.value.every(v=>Math.fround(v)===v)||!history.errorBound.every(v=>v>=0)||!tolerance.every(v=>v>0))throw Error('Invalid kernel history')
    const u=this.material.uniforms
    for(const [index,snapshot] of [old,next].entries()){
      const p=snapshot.path
      for(let i=0;i<25;i++)this.data[index].set([...p.sourceNodes[i],1],4*i)
      this.nodes[index].needsUpdate=true
      u[index===0?'gkOld':'gkNew'].value={lengthM:p.lengthM,riseM:p.riseM,eyeHeightM:p.eyeHeightM,atlasAltitudeM:p.atlasAltitudeM,air:new Vector3(...p.airPerM),haze:new Vector3(...p.hazePerM)}
    }
    u.uDeltaOdd.value=delta.odd;u.uRay.value.set(next.ray.x,next.ray.y,next.ray.z)
    u.uOldThrough.value=old.grid.throughAtEye;u.uOldWeight.value=old.path.sourceWeight??old.path.throughAtEye;u.uNewWeight.value=next.path.sourceWeight??next.path.throughAtEye
    u.uHistory.value.fromArray(history.value);u.uHistoryError.value.fromArray(history.errorBound);u.uTolerance.value.fromArray(tolerance)
    u.cloudBoundsEven.value=bounds.even;u.cloudBoundsOdd.value=bounds.odd;u.cloudBoundsMap.value=map;u.cloudBoundsThrough.value=next.grid.throughAtEye
    for(const [name,v] of [['cloudBoundsEye',next.grid.eye],['cloudBoundsMapEye',next.grid.mapEye],['cloudBoundsProjection',next.grid.projection]] as const)u[name].value.set(v.x,v.y,v.z)
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,data=Array.from({length:3},()=>new Float32Array(4))
    try{renderer.autoClear=false;renderer.setRenderTarget(this.target);renderer.render(this.scene,this.camera);for(let i=0;i<3;i++)renderer.readRenderTargetPixels(this.target,0,0,1,1,data[i],0,i)}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
    return {converged:data[0][3]===1,value:Array.from(data[0]).slice(0,3),errorBound:Array.from(data[1]).slice(0,3),queries:data[2][0],bins:data[2][1],rejection:data[2][2]}
  }
  dispose(){this.nodes.forEach(t=>t.dispose());this.target.dispose();this.geometry.dispose();this.material.dispose()}
}
