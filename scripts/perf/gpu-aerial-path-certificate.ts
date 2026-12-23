import {FloatType,GLSL3,Mesh,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,Scene,Vector3,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'
import {AERIAL_SOURCE_BOUNDS_GLSL} from '../../src/render3d/AerialSourceBounds.js'
import {AERIAL_KERNEL_BOUNDS_GLSL} from '../../src/render3d/AerialKernelBounds.js'
import {AERIAL_PATH_BOUNDS_GLSL} from '../../src/render3d/AerialPathBounds.js'
import {CLOUD_TRANSMISSION_BOUNDS} from '../../src/render3d/CloudTransmissionBounds.js'
import {CLOUD_TRANSMISSION_DRIFT_GLSL} from '../../src/render3d/CloudTransmissionDrift.js'
import type {CloudFieldBounds} from '../../src/render3d/CloudFieldBounds.js'

/** Diagnostic full-family certificate. GPU readback is for verification only;
 * not a live cache producer, source-epoch owner or material fallback. */
export class GpuAerialPathCertificate {
 private readonly target=new WebGLRenderTarget(1,1,{count:4,type:FloatType,depthBuffer:false})
 private readonly scene=new Scene()
 private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
 private readonly geometry=new PlaneGeometry(2,2)
 private readonly material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
  uniforms:{asbAtlas:{value:null},apbPartition:{value:null},cloudBoundsEven:{value:null},cloudBoundsOdd:{value:null},cloudBoundsMap:{value:null},cloudBoundsEye:{value:new Vector3()},cloudBoundsMapEye:{value:new Vector3()},cloudBoundsProjection:{value:new Vector3()},cloudBoundsThrough:{value:1},uRay:{value:new Vector3()},uRadius:{value:new Vector3()},uOriginRadius:{value:new Vector3()},uAir:{value:new Vector3()},uHaze:{value:new Vector3()},uAltitude:{value:120},uScale:{value:1},uWeight:{value:1},uError:{value:new Vector3()},uBins:{value:32},uLayer:{value:0}},
  vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;
   uniform vec3 uRay,uRadius,uOriginRadius,uAir,uHaze,uError;uniform float uAltitude,uScale,uWeight;uniform int uBins,uLayer;layout(location=0)out vec4 result;layout(location=1)out vec4 spatialTerm;layout(location=2)out vec4 kernelTerm;layout(location=3)out vec4 endpointTerm;
   ${AERIAL_SOURCE_BOUNDS_GLSL}
   vec3 nodes[25],radii[25];vec3 akbNode(int i){return nodes[i];}vec3 akbRadius(int i){return radii[i];}
   ${AERIAL_KERNEL_BOUNDS_GLSL}
   ${CLOUD_TRANSMISSION_BOUNDS}
   ${CLOUD_TRANSMISSION_DRIFT_GLSL}
   ${AERIAL_PATH_BOUNDS_GLSL}
   void main(){
    result=vec4(1.e30,1.e30,1.e30,0.);spatialTerm=kernelTerm=endpointTerm=vec4(0.);
    if(!akbFinite(uRadius)||any(lessThan(uRadius,vec3(0.)))||isnan(uScale)||isinf(uScale))return;
    AkbKernel k;k.ray=uRay;vec3 radius=uRadius;for(int c=0;c<3;c++)if(radius[c]>0.)radius[c]=radius[c]*1.000002+.0000002384185791*abs(uRay[c]);k.lower=uRay-radius;k.upper=uRay+radius;k.height=cloudBoundsEye.y;
    float pad=uOriginRadius.y==0.?0.:.000004*(1.+abs(k.height)+uOriginRadius.y);
    k.lowerHeight=k.height-uOriginRadius.y-pad;k.upperHeight=k.height+uOriginRadius.y+pad;k.altitude=uAltitude;k.air=uAir;k.haze=uHaze;
    AsbDomain domain=asbRayBox(k.ray,k.lower,k.upper);bool valid=true;
    for(int i=0;i<25;i++){AsbSource s=asbNodeBox(i,uLayer,domain);valid=valid&&s.valid;nodes[i]=s.value*uScale;radii[i]=s.radius*abs(uScale)+.000002*abs(nodes[i]);}
    if(!valid)return;
    AkbDomain kernel=akbPrepare(k);AkbBound bound=aerialPathReuseBound(k,kernel,uOriginRadius,uWeight,uError,uBins);
    #ifdef APB_EXPORT_PARTITION
    if(bound.valid&&apbExportCount>0){int i=int(gl_FragCoord.x);result=vec4(apbExportRanges[i],1.,1.);}return;
    #endif
    if(bound.valid){result=vec4(bound.radius,1.);spatialTerm=vec4(apbSpatial,0.);kernelTerm=vec4(apbKernel,0.);endpointTerm=vec4(apbEndpoint,apbCloudVariation);}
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
  for(const [name,value] of [['uRay',input.ray],['uRadius',input.radius],['uOriginRadius',input.originRadius],['cloudBoundsEye',input.eye],['cloudBoundsMapEye',input.mapEye],['cloudBoundsProjection',input.projection],['uAir',input.air],['uHaze',input.haze]] as const)u[name].value.copy(value)
  for(const [name,value] of [['cloudBoundsThrough',input.through],['uWeight',input.weight],['uAltitude',input.altitude],['uScale',input.scale],['uLayer',input.layer],['uBins',input.bins]] as const)u[name].value=value
  u.uError.value.fromArray(input.error);u.asbAtlas.value=input.source;u.cloudBoundsMap.value=map;u.cloudBoundsEven.value=bounds.even;u.cloudBoundsOdd.value=bounds.odd
 }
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
