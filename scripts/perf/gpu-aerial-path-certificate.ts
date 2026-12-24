import {FloatType,GLSL3,Mesh,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,Scene,Vector2,Vector3,Vector4,Matrix4,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {AERIAL_CACHE_GLSL} from '../../src/render3d/AerialViewCache.js'
import {AERIAL_SOURCE_BOUNDS_GLSL} from '../../src/render3d/AerialSourceBounds.js'
import {AERIAL_KERNEL_BOUNDS_GLSL} from '../../src/render3d/AerialKernelBounds.js'
import {AERIAL_PATH_BOUNDS_GLSL} from '../../src/render3d/AerialPathBounds.js'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import {CLOUD_TRANSMISSION_DRIFT_GLSL} from '../../src/render3d/CloudTransmissionDrift.js'
import type {CloudFieldBounds} from '../../src/render3d/CloudFieldBounds.js'

/** Diagnostic full-family certificates, including distinct GPU depth anchors.
 * Batch output alpha channels carry outward family radii; standalone output
 * retains its diagnostic variation term. GPU readback is verification only.
 * This stage does not own epochs or enable a live material/cache producer. */
export class GpuAerialPathCertificate {
 private readonly target=new WebGLRenderTarget(1,1,{count:4,type:FloatType,depthBuffer:false})
 private readonly scene=new Scene()
 private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
 private readonly geometry=new PlaneGeometry(2,2)
 private readonly material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
  uniforms:{uBatch:{value:false},uPlan:{value:false},uSeedFree:{value:false},uDepth:{value:null},uPlanAbsolute:{value:new Vector3()},uPlanRelative:{value:0},uSurfaceBound:{value:new Vector3()},uAirlightBound:{value:new Vector3()},uAnchorRay:{value:null},uAnchorValue:{value:null},uAnchorError:{value:null},uBatchOrigin:{value:new Vector2()},uBatchViewport:{value:new Vector4()},uRayFromClip:{value:new Matrix4()},asbAtlas:{value:null},apbPartition:{value:null},cloudBoundsEven:{value:null},cloudBoundsOdd:{value:null},cloudBoundsMap:{value:null},cloudBoundsEye:{value:new Vector3()},cloudBoundsMapEye:{value:new Vector3()},cloudBoundsProjection:{value:new Vector3()},cloudBoundsThrough:{value:1},uRay:{value:new Vector3()},uRadius:{value:new Vector3()},uOriginRadius:{value:new Vector3()},uAir:{value:new Vector3()},uHaze:{value:new Vector3()},uAltitude:{value:120},uScale:{value:1},uWeight:{value:1},uError:{value:new Vector3()},uBins:{value:32},uLayer:{value:0}},
  vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;
   uniform vec3 uRay,uRadius,uOriginRadius,uAir,uHaze,uError;uniform float uAltitude,uScale,uWeight;uniform int uBins,uLayer;layout(location=0)out vec4 result;layout(location=1)out vec4 spatialTerm;layout(location=2)out vec4 kernelTerm;layout(location=3)out vec4 endpointTerm;
   uniform bool uBatch,uPlan,uSeedFree;uniform sampler2D uDepth;uniform vec3 uPlanAbsolute,uSurfaceBound,uAirlightBound;uniform float uPlanRelative;uniform sampler2D uAnchorRay,uAnchorValue,uAnchorError;
   uniform vec2 uBatchOrigin;uniform vec4 uBatchViewport;uniform mat4 uRayFromClip;
   ${AERIAL_CACHE_GLSL}
   ${AERIAL_SOURCE_BOUNDS_GLSL}
   vec3 nodes[25],radii[25];vec3 akbNode(int i){return nodes[i];}vec3 akbRadius(int i){return radii[i];}
   ${AERIAL_KERNEL_BOUNDS_GLSL}
   ${CLOUD_TRANSMISSION_BOUNDS}
   ${CLOUD_TRANSMISSION_DRIFT_GLSL}
   ${AERIAL_PATH_BOUNDS_GLSL}
   vec3 planAnchorValue,planAnchorError;
   void main(){
    result=vec4(1.e30,1.e30,1.e30,0.);spatialTerm=kernelTerm=endpointTerm=vec4(0.);
    if(!akbFinite(uRadius)||any(lessThan(uRadius,vec3(0.)))||isnan(uScale)||isinf(uScale))return;
    vec3 ray=uRay,error=uError,radius=uRadius;
    if(uBatch&&uSeedFree){
      ivec2 pixel=ivec2(gl_FragCoord.xy);
      float depth=texelFetch(uDepth,ivec2(uBatchOrigin)+pixel,0).r;
      if(!(depth>=uintBitsToFloat(0x00800000u))||depth>1.)return;
      vec2 uv=(uBatchOrigin+vec2(pixel)+.5-uBatchViewport.xy)/uBatchViewport.zw;
      vec3 rounding;
      if(!aerialCacheRay(uRayFromClip,uv,depth,ray,rounding))return;
      error=vec3(0.);radius+=rounding;
    }else if(uBatch){
      ivec2 pixel=ivec2(gl_FragCoord.xy);
      if(any(notEqual(textureSize(uAnchorRay,0),textureSize(uAnchorValue,0)))
        ||any(notEqual(textureSize(uAnchorRay,0),textureSize(uAnchorError,0))))return;
      vec4 anchor=texelFetch(uAnchorRay,pixel,0),value=texelFetch(uAnchorValue,pixel,0),e=texelFetch(uAnchorError,pixel,0);
      if(value.a!=1.||!akbFinite(anchor.xyz)||!(anchor.a>=uintBitsToFloat(0x00800000u))||anchor.a>1.
        ||!akbFinite(value.rgb)||!akbFinite(e.rgb)||any(lessThan(e.rgb,vec3(0.))))return;
      vec2 uv=(uBatchOrigin+vec2(pixel)+.5-uBatchViewport.xy)/uBatchViewport.zw;
      vec3 canonical,rounding;
      if(!aerialCacheRay(uRayFromClip,uv,anchor.a,canonical,rounding))return;
      ray=anchor.xyz;error=uPlan?vec3(0.):e.rgb;planAnchorValue=value.rgb;planAnchorError=e.rgb;
      // Certify the requested family about the exact projected centre, not
      // only the independently rounded Float32 fresh-integrator ray.
      radius+=abs(ray-canonical)+rounding;
    }
    AkbKernel k;k.ray=ray;for(int c=0;c<3;c++)if(radius[c]>0.)radius[c]=radius[c]*1.000002+.0000002384185791*abs(ray[c]);k.lower=ray-radius;k.upper=ray+radius;k.height=cloudBoundsEye.y;
    float pad=uOriginRadius.y==0.?0.:.000004*(1.+abs(k.height)+uOriginRadius.y);
    k.lowerHeight=k.height-uOriginRadius.y-pad;k.upperHeight=k.height+uOriginRadius.y+pad;k.altitude=uAltitude;k.air=uAir;k.haze=uHaze;
    AsbDomain domain=asbRayBox(k.ray,k.lower,k.upper);bool valid=true;
    for(int i=0;i<25;i++){AsbSource s=asbNodeBox(i,uLayer,domain);valid=valid&&s.valid;nodes[i]=s.value*uScale;radii[i]=s.radius*abs(uScale)+.000002*abs(nodes[i]);}
    if(!valid)return;
    AkbDomain kernel=akbPrepare(k);AkbBound bound=aerialPathReuseBound(k,kernel,uOriginRadius,uWeight,error,uBins);
    if(uPlan){
      // All terms concern this same immutable field/source/medium tuple.
      // The final consumer still rechecks its actual ray and composition.
      AkbBound endpoint=akbDifferenceBounds(k,kernel,1.,1.);
      if(!uBatch||!bound.valid||!endpoint.valid||!akbFinite(uPlanAbsolute)||any(lessThan(uPlanAbsolute,vec3(0.)))
        ||isnan(uPlanRelative)||isinf(uPlanRelative)||uPlanRelative<0.
        ||!akbFinite(uSurfaceBound)||!akbFinite(uAirlightBound)||any(lessThan(uSurfaceBound,vec3(0.)))||any(lessThan(uAirlightBound,vec3(0.))))return;
      float column=24.*akbParameter(kernel.extent,1.);int cell=min(23,int(floor(column)));
      vec3 cumulative=mix(nodes[cell],nodes[cell+1],column-float(cell))*akbLoss(akbTau(kernel.distance,k.height,k.ray.y,k.air,k.haze,1.));
      vec3 lower=max(vec3(0.),abs(cumulative)-endpoint.radius),upper=abs(cumulative)+endpoint.radius;
      vec3 queryLower=(uPlanAbsolute+uPlanRelative*lower)*.999992;
      vec3 queryUpper=(uPlanAbsolute+uPlanRelative*upper)*1.000008+vec3(1.e-36);
      // A refined value differs from the exact integral by at most its own
      // budget, itself no larger than queryUpper. The initial certified value
      // therefore bounds its magnitude without assuming both values equal.
      vec3 valueMagnitude;
      if(uSeedFree){
        // |integral (T-w)dC| <= max(|w|,|1-w|) TV(C), T in [0,1].
        // Existing TV enclosure includes signed source cells and monotone loss.
        AkbBound variation=akbVariationBounds(k,kernel,0.,1.);
        if(!variation.valid)return;
        vec3 magnitude=max(abs(uWeight),abs(1.-uWeight))*variation.radius*1.000008;
        vec3 weighted=vec3(0.);
        for(int j=0;j<4;j++){
          float a=float(j)/4.,b=float(j+1)/4.;
          AkbBound part=akbVariationBounds(k,kernel,a,b);
          CloudTransmissionRange cloud=cloudTransmissionBounds(k.ray,a,b);
          CloudTransmissionDrift drift=cloudTransmissionDrift(k.ray,k.lower,k.upper,uOriginRadius,a,b);
          if(!part.valid||!cloud.valid||!drift.valid)return;
          float weight=min(max(abs(uWeight),abs(1.-uWeight)),max(abs(cloud.value.x-uWeight),abs(cloud.value.y-uWeight))+drift.bound);
          weighted+=weight*part.radius;
        }
        magnitude=min(magnitude,weighted*1.000016+vec3(1.e-36));
        valueMagnitude=magnitude+queryUpper;
      }else valueMagnitude=abs(planAnchorValue)+planAnchorError+bound.radius+queryUpper;
      vec3 composition=.000003814697265625*(uSurfaceBound+uAirlightBound+valueMagnitude)*1.000016+vec3(1.e-36);
      // aerialPathReuseBound multiplies inherited error by1.000016.
      // Downward padding leaves room for arithmetic in this subtraction.
      vec3 remaining=(queryLower-composition-bound.radius)/1.000016;
      remaining=remaining*.999984-.000002*(queryLower+composition+bound.radius)-vec3(1.e-36);
      if(!akbFinite(remaining)||any(lessThanEqual(remaining,vec3(0.))))return;
      result=vec4(remaining,1.);spatialTerm=vec4(bound.radius,radius.x);kernelTerm=vec4(uSeedFree?k.ray:queryLower,radius.y);endpointTerm=vec4(composition,radius.z);return;
    }
    #ifdef APB_EXPORT_PARTITION
    if(bound.valid&&apbExportCount>0){int i=int(gl_FragCoord.x);result=vec4(apbExportRanges[i],1.,1.);}return;
    #endif
    if(bound.valid){result=vec4(bound.radius,1.);spatialTerm=vec4(apbSpatial,uBatch?radius.x:0.);kernelTerm=vec4(apbKernel,uBatch?radius.y:0.);endpointTerm=vec4(apbEndpoint,uBatch?radius.z:apbCloudVariation);}
   }`})
 constructor(readonly adaptive=false,size=1,readonly partitionMode:'none'|'produce'|'consume'='none',readonly fullValidation=true,readonly sharedOptics=false,readonly skipZero=false,readonly geometricVariation=false,readonly skipEmptySource=false,readonly coupledGeometry=false){
  if(!Number.isSafeInteger(size)||size<1||size>128)throw Error("Invalid certificate probe size")
  if((partitionMode==='produce'&&!adaptive)||(partitionMode==='consume'&&adaptive))throw Error('Invalid shared partition mode')
  this.target.setSize(partitionMode==='produce'?32:size,partitionMode==='produce'?1:size)
  this.material.defines={APB_DIAGNOSTICS:1,...(coupledGeometry?{AKB_COUPLED_GEOMETRY:1}:{}),...(skipEmptySource?{AKB_SKIP_EMPTY_CELLS:1}:{}),...(geometricVariation?{CB_GEOMETRIC_VARIATION:1,APB_GEOMETRIC_VARIATION:1}:{}),...(skipZero?{APB_SKIP_ZERO:1}:{}),...(sharedOptics?{APB_SHARED_OPTICS:1,AKB_PREPARED_API:1}:{}),...(!fullValidation?{CD_INPUTS_ONLY:1}:{}),...(adaptive?{APB_ADAPTIVE:1}:{}),...(partitionMode==='produce'?{APB_EXPORT_PARTITION:1}:{}),...(partitionMode==='consume'?{APB_SHARED_PARTITION:1}:{})};this.scene.add(new Mesh(this.geometry,this.material))
 }
 get partitionTexture(){if(this.partitionMode!=='produce')throw Error('Not a partition producer');return this.target.texture}
 usePartition(texture:Texture){if(this.partitionMode!=='consume')throw Error('Not a partition consumer');this.material.uniforms.apbPartition.value=texture}
 updatePartition(...args:Parameters<GpuAerialPathCertificate['prepare']>){if(this.partitionMode!=='produce')throw Error('Not a partition producer');this.prepare(...args);this.render(args[0])}

 private prepare(_renderer:WebGLRenderer,input:{ray:Vector3;radius:Vector3;originRadius:Vector3;eye:Vector3;mapEye:Vector3;projection:Vector3;through:number;weight:number;air:Vector3;haze:Vector3;altitude:number;scale:number;source:Texture;layer:number;error:readonly number[];bins:number},bounds:CloudFieldBounds,map:Texture){
  if(bounds.signed||!bounds.matches(map))throw Error('Mismatched physical cloud field')
  const u=this.material.uniforms
  u.uBatch.value=false;u.uPlan.value=false;u.uSeedFree.value=false
  for(const [name,value] of [['uRay',input.ray],['uRadius',input.radius],['uOriginRadius',input.originRadius],['cloudBoundsEye',input.eye],['cloudBoundsMapEye',input.mapEye],['cloudBoundsProjection',input.projection],['uAir',input.air],['uHaze',input.haze]] as const)u[name].value.copy(value)
  for(const [name,value] of [['cloudBoundsThrough',input.through],['uWeight',input.weight],['uAltitude',input.altitude],['uScale',input.scale],['uLayer',input.layer],['uBins',input.bins]] as const)u[name].value=value
  u.uError.value.fromArray(input.error);u.asbAtlas.value=input.source;u.cloudBoundsMap.value=map;u.cloudBoundsEven.value=bounds.even;u.cloudBoundsOdd.value=bounds.odd
 }
 /** GPU-only family certificates for distinct canonical depth rays. Anchor
  * attachments must come from the same immutable field/source/medium epoch.
  * This does not own those epochs or activate a material. Rejected fresh
  * anchors remain invalid, never silently replaced with a zero correction. */
 prepareBatch(renderer:WebGLRenderer,input:Parameters<GpuAerialPathCertificate['prepare']>[1],bounds:CloudFieldBounds,map:Texture,
  anchors:{ray:Texture,value:Texture,error:Texture,width:number,height:number,origin:Vector2,viewport:Vector4,rayFromClip:Matrix4}):void{
  if(this.partitionMode!=='none')throw Error('Batch certificates do not share a single-ray partition')
  const {width,height,origin,viewport,rayFromClip}=anchors
  if(![width,height,...origin.toArray(),...viewport.toArray()].every(Number.isSafeInteger)||width<1||height<1||width>128||height>128
    ||viewport.x<0||viewport.y<0||viewport.z<1||viewport.w<1||origin.x<viewport.x||origin.y<viewport.y
    ||origin.x+width>viewport.x+viewport.z||origin.y+height>viewport.y+viewport.w
    ||!rayFromClip.elements.every(Number.isFinite)||rayFromClip.determinant()===0)throw Error('Invalid batch certificate projection')
  for(const texture of [anchors.ray,anchors.value,anchors.error]){
   const image=texture.image as {width?:number,height?:number}|null
   if(texture.type!==FloatType||image?.width!==width||image?.height!==height)throw Error('Invalid batch certificate attachments')
  }
  this.prepare(renderer,input,bounds,map);this.target.setSize(width,height)
  const u=this.material.uniforms
  u.uBatch.value=true;u.uAnchorRay.value=anchors.ray;u.uAnchorValue.value=anchors.value;u.uAnchorError.value=anchors.error
  u.uBatchOrigin.value.copy(origin);u.uBatchViewport.value.copy(viewport);u.uRayFromClip.value.copy(rayFromClip)
 }
 /** Allocate an absolute per-ray fresh-error budget after certified spatial
  * drift and a caller-supplied surface/raw-airlight magnitude envelope. The
  * initial anchors must be converged/current; planning does not certify reuse.
  * Output0 RGB is the remaining anchor budget, alpha1 only when positive. */
 planBatch(renderer:WebGLRenderer,input:Parameters<GpuAerialPathCertificate['prepare']>[1],bounds:CloudFieldBounds,map:Texture,
  anchors:Parameters<GpuAerialPathCertificate['prepareBatch']>[4],budget:{absolute:readonly number[],relative:number,surface:Vector3,airlight:Vector3}):void{
  if(budget.absolute.length!==3||!budget.absolute.every(v=>Number.isFinite(v)&&v>=0)||!Number.isFinite(budget.relative)||budget.relative<0
    ||![...budget.surface.toArray(),...budget.airlight.toArray()].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid aerial planning budget')
  this.prepareBatch(renderer,input,bounds,map,anchors)
  const u=this.material.uniforms;u.uPlan.value=true;u.uPlanAbsolute.value.fromArray(budget.absolute);u.uPlanRelative.value=budget.relative
  u.uSurfaceBound.value.copy(budget.surface);u.uAirlightBound.value.copy(budget.airlight)
 }
 /** Seed-free plan: depth + source enclosures suffice. No anchor textures read.
  * Output0 budget/valid, output1 drift/radiusX, output2 canonical ray/radiusY,
  * output3 composition reserve/radiusZ. The refiner must use this stored ray;
  * independent Float32 matrix reconstruction need not produce identical bits. */
 planDepth(renderer:WebGLRenderer,input:Parameters<GpuAerialPathCertificate['prepare']>[1],bounds:CloudFieldBounds,map:Texture,
  frame:{depth:Texture,width:number,height:number,origin:Vector2,viewport:Vector4,rayFromClip:Matrix4},budget:Parameters<GpuAerialPathCertificate['planBatch']>[5]):void{
  const {width,height,origin,viewport,rayFromClip,depth}=frame,image=depth.image as {width?:number,height?:number}|null
  if(this.partitionMode!=='none'||![width,height,...origin.toArray(),...viewport.toArray()].every(Number.isSafeInteger)||width<1||height<1||width>128||height>128
    ||viewport.x<0||viewport.y<0||viewport.z<1||viewport.w<1||origin.x<viewport.x||origin.y<viewport.y
    ||origin.x+width>viewport.x+viewport.z||origin.y+height>viewport.y+viewport.w||depth.type!==FloatType
    ||!image||!Number.isSafeInteger(image.width)||!Number.isSafeInteger(image.height)||viewport.x+viewport.z>image.width!||viewport.y+viewport.w>image.height!
    ||!rayFromClip.elements.every(Number.isFinite)||rayFromClip.determinant()===0)throw Error('Invalid depth planning projection')
  if(budget.absolute.length!==3||!budget.absolute.every(v=>Number.isFinite(v)&&v>=0)||!Number.isFinite(budget.relative)||budget.relative<0
    ||![...budget.surface.toArray(),...budget.airlight.toArray()].every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid aerial planning budget')
  this.prepare(renderer,input,bounds,map);this.target.setSize(width,height)
  const u=this.material.uniforms;u.uBatch.value=true;u.uPlan.value=true;u.uSeedFree.value=true;u.uDepth.value=depth
  u.uBatchOrigin.value.copy(origin);u.uBatchViewport.value.copy(viewport);u.uRayFromClip.value.copy(rayFromClip)
  u.uPlanAbsolute.value.fromArray(budget.absolute);u.uPlanRelative.value=budget.relative;u.uSurfaceBound.value.copy(budget.surface);u.uAirlightBound.value.copy(budget.airlight)
 }
 /** Output ownership stays here; readback belongs only to diagnostics. */
 get output(){return this.target}
 certify(...args:Parameters<GpuAerialPathCertificate['prepare']>){
  if(this.partitionMode==='produce')throw Error('Partition proposal is not an error certificate')
  this.prepare(...args);const renderer=args[0];this.render(renderer)
  const data=Array.from({length:4},()=>new Float32Array(4)),gl=renderer.getContext() as WebGL2RenderingContext
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);for(let i=0;i<4;i++)renderer.readRenderTargetPixels(this.target,0,0,1,1,data[i],0,i)
  return {valid:data[0][3]===1,errorBound:Array.from(data[0].slice(0,3)),terms:{spatial:Array.from(data[1].slice(0,3)),kernel:Array.from(data[2].slice(0,3)),endpoint:Array.from(data[3].slice(0,3)),lastPartitionCloudVariation:data[3][3]},adaptive:this.adaptive,partitionMode:this.partitionMode,fullValidation:this.fullValidation,sharedOptics:this.sharedOptics,skipZero:this.skipZero,geometricVariation:this.geometricVariation,skipEmptySource:this.skipEmptySource,coupledGeometry:this.coupledGeometry}
 }
 translatedSource(renderer:WebGLRenderer){
  const gl=renderer.getContext() as WebGL2RenderingContext,extension=gl.getExtension('WEBGL_debug_shaders')
  if(!extension)return
  // Three deletes linked shader handles; inspect a separate live compile, never
  // query its deleted handles or interfere with the measured linked program.
  const shader=gl.createShader(gl.FRAGMENT_SHADER);if(!shader)return
  try{
   const defines=Object.entries(this.material.defines??{}).map(([name,value])=>`#define ${name} ${value}`).join('\n')
   gl.shaderSource(shader,'#version 300 es\n'+defines+'\n'+this.material.fragmentShader);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Diagnostic shader translation failed')
   return extension.getTranslatedShaderSource(shader)
  }finally{gl.deleteShader(shader)}
 }
 /** Draw prepared uniforms without diagnostic readback; use for GPU timing. */
 render(renderer:WebGLRenderer){
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
  try{renderer.autoClear=false;renderer.setRenderTarget(this.target);renderer.render(this.scene,this.camera)}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
 }

 dispose(){this.target.dispose();this.geometry.dispose();this.material.dispose()}
}
