import { FloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three"
import { boundedScattering, meanDensity, type ScatteringAccuracy, type ScatteringPath } from "../../src/engine/atmosphere/BoundedScattering.js"
import type { AtmospherePathSnapshot } from "../../src/engine/atmosphere/TemporalScattering.js"
import { CloudTransmissionBounds } from "../../src/engine/atmosphere/CloudTransmissionBounds.js"
import { CLOUD_FIELD_SIZE } from "../../src/engine/atmosphere/CloudField.js"
import type { Rgb } from "../../src/engine/atmosphere/AerialPerspective.js"
import { aerialWidth } from "../../src/render3d/AerialVolume.js"
import { aerialSampling, coherentAerialSampling } from "./atmosphere-history-volume.js"

type SharedBounds=Pick<ScatteringPath,"transmissionBounds"|"transmissionDerivativeBounds"|"transmissionDerivativeVariationBound">

/** Diagnostic readbacks only. The caller must not install this CPU reference in playback. */
export class BoundedAtmosphereReference {
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly geometry = new PlaneGeometry(2, 2)
  private readonly copy = new ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uMap:{value:null}},
    vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:"uniform sampler2D uMap;void main(){gl_FragColor=vec4(texelFetch(uMap,ivec2(gl_FragCoord.xy),0).r,0.,0.,1.);}"})
  private readonly nodes = new ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{uEnd:{value:new Vector3()},uSource:{value:1},fogColor:{value:{volume:null,scale:0,replaced:new Vector4()}}},
    vertexShader:"void main(){gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`
      uniform vec3 uEnd;uniform float uSource;
      struct Airlight{sampler2D volume;float scale;vec4 replaced;};uniform Airlight fogColor;
      ${aerialSampling}
      ${coherentAerialSampling}
      void main(){
        prepareAerialPath(uEnd,fract(atan(uEnd.x,-uEnd.z)*.15915494309189535));
        gl_FragColor=vec4(aerialSlice(floor(gl_FragCoord.x),pathUv,uSource)*fogColor.scale,1.);
      }`})
  private readonly quad = new Mesh(this.geometry, this.copy)
  private readonly gridTarget = new WebGLRenderTarget(CLOUD_FIELD_SIZE,CLOUD_FIELD_SIZE,{type:FloatType,depthBuffer:false})
  private readonly nodeTarget = new WebGLRenderTarget(aerialWidth/3,1,{type:FloatType,depthBuffer:false})
  private readonly values: Float32Array
  constructor(private readonly renderer: WebGLRenderer, map: Texture,readonly sourceMode:"clamped"|"signed"="clamped") {
    this.scene.add(this.quad)
    this.copy.uniforms.uMap.value=map
    const data=new Float32Array(CLOUD_FIELD_SIZE*CLOUD_FIELD_SIZE*4)
    this.read(this.gridTarget,data)
    this.values=new Float32Array(CLOUD_FIELD_SIZE*CLOUD_FIELD_SIZE)
    for(let i=0;i<this.values.length;i++)this.values[i]=data[i*4]
  }
  private read(target:WebGLRenderTarget,data:Float32Array):void {
    const previous=this.renderer.getRenderTarget(),auto=this.renderer.autoClear
    try{
      this.renderer.autoClear=true;this.renderer.setRenderTarget(target);this.renderer.render(this.scene,this.camera)
      this.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,data)
    }finally{this.renderer.autoClear=auto;this.renderer.setRenderTarget(previous)}
  }
  snapshot(end:Vector3,eye:Vector3,mapEye:Vector3,projection:Vector3,volume:{texture:Texture,scale:number,altitudeM:number},source:number,through:number,air:Vector3,haze:Vector3,sourceWeight=through):AtmospherePathSnapshot&{field:CloudTransmissionBounds}{
    const u=this.nodes.uniforms
    u.uEnd.value.copy(end);u.uSource.value=source
    u.fogColor.value={volume:volume.texture,scale:volume.scale,replaced:new Vector4(0,0,0,volume.altitudeM)}
    this.quad.material=this.nodes
    const data=new Float32Array(this.nodeTarget.width*4)
    this.read(this.nodeTarget,data)
    const sourceNodes:Rgb[]=Array.from({length:this.nodeTarget.width},(_,i)=>[data[i*4],data[i*4+1],data[i*4+2]])
    const grid={values:Float32Array.from(this.values),size:CLOUD_FIELD_SIZE,eye:{x:eye.x,y:eye.y,z:eye.z},mapEye:{x:mapEye.x,y:mapEye.y,z:mapEye.z},projection:{x:projection.x,y:projection.y,z:projection.z},throughAtEye:through}
    const ray={x:end.x,y:end.y,z:end.z},field=new CloudTransmissionBounds(grid,ray)
    return {grid,ray,field,path:{lengthM:end.length(),riseM:end.y,eyeHeightM:eye.y,atlasAltitudeM:volume.altitudeM,airPerM:air.toArray().map(Math.fround) as Rgb,hazePerM:haze.toArray().map(Math.fround) as Rgb,sourceNodes,sourceMode:this.sourceMode,throughAtEye:through,...(sourceWeight===through?{}:{sourceWeight}),
      transmissionBounds:(a,b)=>field.bounds(a,b),transmissionAt:t=>field.at(t),transmissionDerivativeBounds:(a,b)=>field.derivativeBounds(a,b)}}
  }
  integrate(end:Vector3,eye:Vector3,mapEye:Vector3,projection:Vector3,volume:{texture:Texture,scale:number,altitudeM:number},source:number,through:number,air:Vector3,haze:Vector3,
    accuracy:ScatteringAccuracy={absolute:[1e-8,1e-8,1e-8],relative:1e-4,maxIntervals:16384},
    // Shared callbacks must enclose the same immutable field and shader-uniform snapshot.
    shared?:SharedBounds|((field:CloudTransmissionBounds)=>SharedBounds),sourceWeight=through){
    const snapshot=this.snapshot(end,eye,mapEye,projection,volume,source,through,air,haze,sourceWeight),field=snapshot.field,sourceNodes=snapshot.path.sourceNodes
    const metadataStarted=performance.now(),sharedBounds=typeof shared==="function"?shared(field):shared
    const metadataMs=performance.now()-metadataStarted
    const started=performance.now()
    const result=boundedScattering({lengthM:end.length(),riseM:end.y,eyeHeightM:eye.y,atlasAltitudeM:volume.altitudeM,
      airPerM:air.toArray().map(Math.fround) as Rgb,hazePerM:haze.toArray().map(Math.fround) as Rgb,
      sourceNodes,sourceMode:this.sourceMode,throughAtEye:through,sourceWeight,transmissionBounds:sharedBounds?.transmissionBounds??((a,b)=>field.bounds(a,b)),transmissionAt:t=>field.at(t),transmissionDerivativeBounds:sharedBounds?.transmissionDerivativeBounds??((a,b)=>field.derivativeBounds(a,b)),transmissionDerivativeVariationBound:sharedBounds?.transmissionDerivativeVariationBound},accuracy)
    const boundsStats={metadataMs,fieldQueries:field.stats.queries,fieldInterpolations:field.stats.interpolations,cpuMs:performance.now()-started}
    // Independent midpoint Stieltjes sums. They share the specified interpolation model,
    // not the adaptive subdivision, interval extrema or variation-bound calculation.
    const n=131072,length=end.length(),extent=Math.max(length/65536,-end.y/volume.altitudeM)
    const r=air.toArray().map(Math.fround),h=haze.toArray().map(Math.fround)
    const cumulative=(t:number):Rgb=>{
      const f=Math.min(1,extent*t),q=Math.sqrt(f),col=(sourceNodes.length-1)*q/(q+Math.sqrt(1-f))
      const k=Math.min(sourceNodes.length-2,Math.floor(col)),s=col-k
      const a=meanDensity(eye.y,end.y*t,8000),b=meanDensity(eye.y,end.y*t,1200)
      return [0,1,2].map(c=>(this.sourceMode==="signed"?sourceNodes[k][c]*(1-s)+sourceNodes[k+1][c]*s:Math.max(0,sourceNodes[k][c]*(1-s)+sourceNodes[k+1][c]*s))*-Math.expm1(-length*t*(r[c]*a+h[c]*b))) as Rgb
    }
    let previous:Rgb=[0,0,0],coarsePrevious:Rgb=[0,0,0]
    const fine:Rgb=[0,0,0],coarse:Rgb=[0,0,0]
    for(let i=1;i<=n;i++){
      const next=cumulative(i/n),transmission=field.at((i-.5)/n)-sourceWeight
      for(let c=0;c<3;c++)fine[c]+=transmission*(next[c]-previous[c])
      if(i%2===0){
        const transmission=field.at((i-1)/n)-sourceWeight
        for(let c=0;c<3;c++)coarse[c]+=transmission*(next[c]-coarsePrevious[c])
        coarsePrevious=next
      }
      previous=next
    }
    return {...result,...boundsStats,denseReference:{steps:[n/2,n],value:fine,difference:fine.map((x,c)=>Math.abs(x-coarse[c]))},
      quadratureError:result.value.map((x,c)=>Math.abs(x-fine[c]))}
  }
  dispose(){this.copy.dispose();this.nodes.dispose();this.geometry.dispose();this.gridTarget.dispose();this.nodeTarget.dispose()}
}
