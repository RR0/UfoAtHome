import {Color,FloatType,GLSL3,Mesh,NearestFilter,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,Scene,WebGLRenderTarget,type WebGLRenderer} from 'three'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import {GPU_SCATTERING_KERNEL_DIFFERENCE} from './gpu-scattering-kernel-difference.js'
import {GPU_CLOUD_TRANSMISSION_DIFFERENCE} from './gpu-cloud-transmission-difference.js'
import {GpuTemporalHistoryReference} from './gpu-temporal-history-reference.js'

/** Diagnostic only. One 32-bin variation texture per currently prepared anchor.
 * Raw node uploads/readbacks are validation instrumentation, not playback APIs.
 * Values/decisions are GPU computed. The specified pixel ray is certified;
 * neither a continuous tile footprint nor MSAA edge coverage is inferred. */
export class GpuSharedScatteringReference extends GpuTemporalHistoryReference {
  anchorProbe?: (draw:()=>void)=>void
  readonly stats={anchorBuilds:0,invalidations:0}
  private key=''
  private owner?:WebGLRenderer
  private disposed=false
  private contextInvalid=false
  private readonly invalidate=()=>{this.key='';this.contextInvalid=true;this.stats.invalidations++}
  private readonly variation=new WebGLRenderTarget(32,1,{type:FloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false})
  private readonly sourceScene=new Scene()
  private readonly sourceCamera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly sourceGeometry=new PlaneGeometry(2,2)
  private readonly sourceMaterial:RawShaderMaterial
  constructor(size=1,progressive=false,valueOnly=true,cacheValidation=true,vectorRanges=true,signedSource=false){
    super(size,signedSource)
    this.material.defines={...this.material.defines,CLOUD_CLIPPED_LONG_CELLS:8}
    if(!valueOnly)this.material.defines.GS_FULL_TRANSMISSION=1
    if(cacheValidation)this.material.defines.GK_CACHE_VALIDATION=1
    if(vectorRanges)this.material.defines.GK_VECTOR_RANGES=1
    this.material.uniforms.uVariation={value:this.variation.texture}
    this.material.fragmentShader=`precision highp float;precision highp int;
    uniform vec3 uHistory,uHistoryError,uTolerance;uniform float uOldWeight,uNewWeight;
    uniform sampler2D uVariation;
    layout(location=0)out vec4 outValue;layout(location=1)out vec4 outError;layout(location=2)out vec4 outStats;
    ${CLOUD_TRANSMISSION_BOUNDS}
    ${GPU_SCATTERING_KERNEL_DIFFERENCE}
    ${GPU_CLOUD_TRANSMISSION_DIFFERENCE}
    GcdValueRange gsDifferenceBounds(float a,float b){
      #ifdef GS_FULL_TRANSMISSION
      CloudTransmissionRange r=gcdDifferenceBounds(a,b);return GcdValueRange(r.value,r.valid);
      #else
      return gcdDifferenceValueBounds(a,b);
      #endif
    }
    void main(){
      outValue=vec4(0.);outError=vec4(1.e30);outStats=vec4(0.,0.,1.,0.);
      if(!gkValidKernel(gkOld)||!gkValidKernel(gkNew)||!gkFinite(uHistory)||!gkFinite(uHistoryError)||!gkFinite(uTolerance)||any(lessThan(uHistoryError,vec3(0.)))||any(lessThanEqual(uTolerance,vec3(0.))))return;
      if(!(uOldWeight>=0.&&uOldWeight<=1.&&uNewWeight>=0.&&uNewWeight<=1.))return;
      for(int i=0;i<25;i++)if(!gkFinite(gkNode(false,i))||!gkFinite(gkNode(true,i)))return;
      vec3 oldEnd=gkCumulative(gkOld,false,1.),newEnd=gkCumulative(gkNew,true,1.);
      for(int c=0;c<3;c++){float s=oldEnd[c]!=0.?newEnd[c]/oldEnd[c]:1.;gkOldSourceScale[c]=!isnan(s)&&!isinf(s)&&s>=0.?s:1.;}
      vec3 value=uHistory*gkOldSourceScale,base=uHistoryError*gkOldSourceScale*1.000002+.000004*abs(value)+vec3(1.e-36);
      if(!gkFinite(value)||!gkFinite(base)||any(greaterThan(base,uTolerance))){outStats.z=3.;return;}
      GcdValueRange whole=gsDifferenceBounds(0.,1.);if(!whole.valid)return;
      float dw=uNewWeight-uOldWeight;int queries=1;
      if(gkIdentical()&&whole.value.x==dw&&whole.value.y==dw){outValue=vec4(value,1.);outError=vec4(base,0.);outStats=vec4(0.,1.,0.,0.);return;}
      CloudTransmissionRange end=gcdFieldBounds(true,1.,1.);GkRange endKernel=gkDifferenceBounds(1.,1.);if(!end.valid||!endKernel.valid)return;queries++;
      vec3 endpoint=max(abs(endKernel.lo),abs(endKernel.hi))*max(abs(end.value.x-uNewWeight),abs(end.value.y-uNewWeight));
      for(int n=${progressive?1:32};n<=32;n*=2){
        vec3 error=endpoint;
        for(int i=0;i<32;i++){
          if(i>=n)break;float a=float(i)/float(n),b=float(i+1)/float(n);
          GcdValueRange delta=gsDifferenceBounds(a,b);CloudTransmissionRange field=gcdFieldBounds(true,a,b);GkRange kernel=gkDifferenceBounds(a,b);queries+=2;
          if(!delta.valid||!field.valid||!kernel.valid)return;
          vec3 variation=vec3(0.);
          for(int j=0;j<32;j++){
            if(j<i*(32/n)||j>=(i+1)*(32/n))continue;
            vec4 v=texelFetch(uVariation,ivec2(j,0),0);if(v.w<.5||!gkFinite(v.xyz)||any(lessThan(v.xyz,vec3(0.))))return;variation+=v.xyz;
          }
          variation=variation*gkOldSourceScale*1.000004+vec3(1.e-36);
          float weight=max(abs(delta.value.x-dw),abs(delta.value.y-dw)),tv=max(abs(field.derivative.x),abs(field.derivative.y))/float(n);
          error+=weight*variation+max(abs(kernel.lo),abs(kernel.hi))*tv;
        }
        error=(base+error)*1.000004+vec3(1.e-36);outStats=vec4(float(n),float(queries),3.,0.);
        if(gkFinite(error)&&all(lessThanEqual(error,uTolerance))){outValue=vec4(value,1.);outError=vec4(error,0.);outStats.z=0.;return;}
      }
    }`
    this.sourceMaterial=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,uniforms:this.material.uniforms,
      vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;
      out vec4 result;
      ${GPU_SCATTERING_KERNEL_DIFFERENCE}
      void main(){
        result=vec4(0.);if(!gkValidKernel(gkOld))return;
        for(int i=0;i<25;i++)if(!gkFinite(gkNode(false,i)))return;
        float a=floor(gl_FragCoord.x)/32.,b=a+1./32.,extent=gkExtent(gkOld),pad=gkParameterError(extent,a,b);
        float lo=max(0.,gkParameter(extent,a)-pad),hi=min(1.,gkParameter(extent,b)+pad);
        vec3 sourceMax=vec3(0.),variation=vec3(0.);
        for(int i=0;i<24;i++){
          float x=max(lo,float(i)/24.),y=min(hi,float(i+1)/24.);if(x>y)continue;
          vec3 left=mix(gkNode(false,i),gkNode(false,i+1),clamp(x*24.-float(i),0.,1.));
          vec3 right=mix(gkNode(false,i),gkNode(false,i+1),clamp(y*24.-float(i),0.,1.));
          #ifndef GK_SIGNED_SOURCE
          left=max(vec3(0.),left);right=max(vec3(0.),right);
          sourceMax=max(sourceMax,max(left,right));
          #else
          sourceMax=max(sourceMax,max(abs(left),abs(right)));
          #endif
          variation+=abs(right-left);
        }
        vec3 lossA=vec3(gkLoss(gkTau(gkOld,a,0)),gkLoss(gkTau(gkOld,a,1)),gkLoss(gkTau(gkOld,a,2))),lossB=vec3(gkLoss(gkTau(gkOld,b,0)),gkLoss(gkTau(gkOld,b,1)),gkLoss(gkTau(gkOld,b,2)));
        vec3 bound=sourceMax*max(vec3(0.),lossB-lossA)+lossB*variation;
        bound=bound*1.000008+.000008*(sourceMax*lossB+vec3(1.));
        if(gkFinite(bound)&&all(greaterThanEqual(bound,vec3(0.))))result=vec4(bound,1.);
      }`})
    if(signedSource)this.sourceMaterial.defines={...this.sourceMaterial.defines,GK_SIGNED_SOURCE:1}
    this.sourceScene.add(new Mesh(this.sourceGeometry,this.sourceMaterial))
  }
  protected override configure(...args:Parameters<GpuTemporalHistoryReference['reuse']>){
    if(this.disposed||this.contextInvalid)throw Error('Shared GPU reference requires recreation after disposal or context loss')
    if(this.owner&&this.owner!==args[0])throw Error('Shared GPU reference belongs to another renderer')
    for(const s of [args[1],args[2]]){
      if(!s.path.sourceNodes.every(n=>n.length===3&&n.every(v=>Number.isFinite(v)&&Math.fround(v)===v)))throw Error('Shared GPU source knots must be Float32')
      const p=s.path,g=s.grid
      if(p.airPerM.length!==3||p.hazePerM.length!==3||![...p.airPerM,...p.hazePerM].every(v=>Number.isFinite(v)&&v>=0&&Math.fround(v)===v&&(v===0||v>=2**-126)))throw Error('Shared GPU coefficients require normal Float32 values')
      if(![p.lengthM,p.riseM,p.eyeHeightM,p.atlasAltitudeM,s.ray.x,s.ray.y,s.ray.z,g.eye.x,g.eye.y,g.eye.z,g.mapEye.x,g.mapEye.y,g.mapEye.z,g.projection.x,g.projection.y,g.projection.z,g.throughAtEye].every(Number.isFinite))throw Error('Invalid shared GPU geometry')
    }
    super.configure(...args)
    const [renderer,old]=args,p=old.path
    if(!this.owner){this.owner=renderer;renderer.domElement.addEventListener('webglcontextlost',this.invalidate);renderer.domElement.addEventListener('webglcontextrestored',this.invalidate)}
    const values=[p.sourceMode==="signed"?1:0,p.lengthM,p.riseM,p.eyeHeightM,p.atlasAltitudeM,...p.airPerM,...p.hazePerM,...p.sourceNodes.flat()]
    if(!values.every(Number.isFinite))throw Error('Invalid shared GPU anchor')
    const key=JSON.stringify(values);if(key===this.key)return
    this.renderAnchorVariation(renderer);this.key=key;this.stats.anchorBuilds++
  }
  override render(renderer:WebGLRenderer):void{if(this.owner!==renderer||this.disposed||this.contextInvalid)throw Error('Invalid shared GPU context');super.render(renderer)}
  /** Includes clearing the valid flag. No diagnostic readback. */
  renderAnchorVariation(renderer:WebGLRenderer):void{const run=()=>this.drawAnchorVariation(renderer);if(this.anchorProbe)this.anchorProbe(run);else run()}
  private drawAnchorVariation(renderer:WebGLRenderer):void{
    if(this.owner!==renderer||this.disposed||this.contextInvalid)throw Error('Invalid shared GPU context')
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,colour=renderer.getClearColor(new Color()),alpha=renderer.getClearAlpha()
    try{renderer.autoClear=false;renderer.setRenderTarget(this.variation);renderer.setClearColor(0,0);renderer.clear(true,false,false);renderer.render(this.sourceScene,this.sourceCamera)}finally{renderer.setClearColor(colour,alpha);renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
  }
  /** Diagnostic readback only, for independent variation-bound validation. */
  readAnchorVariation(renderer:WebGLRenderer):Float32Array{if(this.owner!==renderer||!this.key||this.disposed)throw Error('Unprepared shared GPU anchor');const data=new Float32Array(128);renderer.readRenderTargetPixels(this.variation,0,0,32,1,data);return data}
  setProbeSize(size:number):void{if(!Number.isSafeInteger(size)||size<1||size>128)throw Error('Invalid shared GPU probe size');this.target.setSize(size,size)}
  override dispose(){if(this.disposed)return;this.disposed=true;if(this.owner){this.owner.domElement.removeEventListener('webglcontextlost',this.invalidate);this.owner.domElement.removeEventListener('webglcontextrestored',this.invalidate)}this.variation.dispose();this.sourceMaterial.dispose();this.sourceGeometry.dispose();super.dispose()}
}
