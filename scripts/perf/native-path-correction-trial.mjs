// Diagnostic whole-surface reference. No engine import; no temporal reuse.
// Integrates the currently selected source against its actual cloud field.
export async function nativePathCorrectionTrial(host,adapter="native",override) {
 const T=await import('/scripts/perf/render-test-three.mjs')
 if(adapter!=='native')throw Error('Unknown material adapter')
 const {aerialCorrectionShader}=await import('/src/render3d/AerialComposition.ts')
 const partition=override?.partition??'uniform'
 if(!['uniform','source-knots'].includes(partition))throw Error('Invalid integration partition')
 const cloudFilter=override?.cloudFilter??'native'
 if(!['native','manual'].includes(cloudFilter))throw Error('Invalid cloud filter')
 const basisMode=override?.sourceBasis===true,tables=host.scatteredSky.tables
 const cachedSourceNodes=basisMode&&override?.prefetchSource===true
 const fog=host.scene.fog.color;let direct=basisMode?tables.aerialSourceBasis(fog.volume?.texture):tables.aerialDirectSources()
 if(!direct||!fog.cloudMap||!fog.volume||!(fog.projection.z>0))throw Error('Missing native physical inputs')
 let selected=host.shadowSource===host.solarTransmission?1:2
 const uniforms={trialSource:{value:direct.texture},trialScale:{value:fog.volume.scale},trialLayer:{value:selected},trialFade:{value:selected===1?host.sunThrough??1:host.moonThrough??1},trialSteps:{value:32},trialEnabled:{value:true}}
 let provider=`
 #if defined(USE_FOG) && !defined(FOG_EXP2)
 uniform sampler2D trialSource;uniform float trialScale,trialLayer,trialFade;uniform int trialSteps;uniform bool trialEnabled;
 vec3 trialSlice(float tile,vec2 uv){vec2 start=vec2(mod(tile,5.),floor(tile/5.));return texture2D(trialSource,vec2((uv.x+start.x)/5.,((uv.y+start.y)/5.+trialLayer-1.)/2.)).rgb;}
 vec3 trialLoss(vec3 tau){if(max(max(tau.x,tau.y),tau.z)<.1)return tau*(1.-tau*(.5-tau*(1./6.-tau*(1./24.-tau*(1./120.-tau/720.)))));return 1.-exp(-tau);}
 vec3 trialC(vec3 ray,float t,vec2 uv,vec3 air,vec3 haze){
  float fraction=min(1.,max(length(ray)/65536.,-ray.y/fogColor.replaced.w)*t),q=sqrt(fraction);
  float col=24.*q/(q+sqrt(1.-fraction)),cell=min(floor(col),23.);
  vec3 source=mix(trialSlice(cell,uv),trialSlice(cell+1.,uv),col-cell)*trialScale;
  vec3 end=cameraPosition+ray*t;
  vec3 tau=length(ray)*t*(air*aerialMeanDensity(cameraPosition.y,end.y,8000.)+haze*aerialMeanDensity(cameraPosition.y,end.y,1200.));
  return source*trialLoss(tau);
 }
 ${cloudFilter==='manual'?`
 float trialCloud(vec2 uv){
  ivec2 size=textureSize(fogColor.cloudMap,0),last=size-1;
  vec2 p=uv*vec2(size)-.5,f=fract(p);ivec2 at=ivec2(floor(p));
  float a=texelFetch(fogColor.cloudMap,clamp(at,ivec2(0),last),0).r;
  float b=texelFetch(fogColor.cloudMap,clamp(at+ivec2(1,0),ivec2(0),last),0).r;
  float c=texelFetch(fogColor.cloudMap,clamp(at+ivec2(0,1),ivec2(0),last),0).r;
  float d=texelFetch(fogColor.cloudMap,clamp(at+ivec2(1),ivec2(0),last),0).r;
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
 }`:''}
 float trialTransmission(vec3 world){
  vec3 p=world-fogColor.eye;vec2 ground=p.xz-p.y*fogColor.projection.xy;
  vec2 q=sign(ground)*((12./450.)*abs(ground))/(6.*(sqrt(1.+(12./450.)*abs(ground))+1.));
  float fade=smoothstep(.85,1.,max(max(abs(q.x),abs(q.y)),p.y/fogColor.projection.z));
  return mix(${cloudFilter==='manual'?'trialCloud(.5+q*(48./97.))':'texture2D(fogColor.cloudMap,.5+q*(48./97.)).r'},trialFade,fade);
 }
 bool aerialPathCorrection(vec3 ray,out vec3 integral){
  integral=vec3(0.);if(!trialEnabled)return false;
  float distance=length(ray);if(!(distance>0.)||!(fogColor.scale>0.))return false;
  float az=fract(atan(ray.x,-ray.z)*.15915494309189535),elevation=asin(clamp(ray.y/distance,-1.,1.));
  float row=(1.+sign(elevation)*sqrt(abs(elevation)*.63661977236758))*72.;vec2 uv=(vec2(az*192.,row)+.5)/vec2(193.,145.);
  vec3 air,haze;aerialExtinctions(air,haze);
  // aerialExtinctions includes full-path mean density. Undo that average here;
  // each integration endpoint needs its own cumulative height integral.
  air/=aerialMeanDensity(cameraPosition.y,vAerialWorld.y,8000.);
  haze/=aerialMeanDensity(cameraPosition.y,vAerialWorld.y,1200.);
  vec3 previous=vec3(0.);
  for(int i=0;i<256;i++){
   if(i>=trialSteps)break;
   float a=float(i)/float(trialSteps),b=float(i+1)/float(trialSteps);
   vec3 current=trialC(ray,b,uv,air,haze);
   float transmission=trialTransmission(cameraPosition+ray*((a+b)*.5));
   integral+=(transmission-fogColor.through)*(current-previous);previous=current;
  }
  return true;
 }
 #endif
 `
 if(partition==='source-knots'){
  provider=provider.replace('  vec3 previous=vec3(0.);',`  vec3 previous=vec3(0.);
  float extent=max(length(ray)/65536.,-ray.y/fogColor.replaced.w),f=min(1.,extent),q=sqrt(f);
  float lastColumn=24.*q/(q+sqrt(1.-f));
  int knots=min(int(floor(lastColumn)),max(0,trialSteps-1)),uniformSteps=max(1,trialSteps-knots),uniformIndex=1,knotIndex=1;
  float intervalStart=0.;`)
  provider=provider.replace('   float a=float(i)/float(trialSteps),b=float(i+1)/float(trialSteps);',`   if(intervalStart>=1.)break;
   float uniformEnd=float(uniformIndex)/float(uniformSteps),k=float(knotIndex);
   float knotEnd=knotIndex<=knots?(k*k/(k*k+(24.-k)*(24.-k)))/extent:1.;
   float a=intervalStart,b=min(1.,min(uniformEnd,knotEnd));
   if(uniformEnd<=b)uniformIndex++;
   if(knotEnd<=b)knotIndex++;`)
  provider=provider.replace('previous=current;','previous=current;intervalStart=b;')
 }
 let basisFilter
 if(basisMode){
  const {AERIAL_BASIS_SAMPLING_GLSL,AerialBasisFilter}=await import('/src/render3d/AerialBasisSampling.ts')
  const sourceFunction=provider.slice(provider.indexOf(' vec3 trialSlice('),provider.indexOf(' vec3 trialLoss('))
  if(!sourceFunction.startsWith(' vec3 trialSlice('))throw Error('Missing source sampler')
  const slice='\n vec3 trialSlice(float tile,vec2 uv){vec2 start=vec2(mod(tile,5.),floor(tile/5.));return aerialBasisFiltered(vec2((uv.x+start.x)/5.,((uv.y+start.y)/5.+trialLayer-1.)/2.));}\n'
  const cache=`
 vec3 trialSourceNodes[25];
 void trialPrepareSource(vec3 ray,vec2 uv){
  float fraction=min(1.,max(length(ray)/65536.,-ray.y/fogColor.replaced.w)),q=sqrt(fraction);
  float column=24.*q/(q+sqrt(1.-fraction));
  // One extra knot covers a Float32 endpoint lying just across a cell edge.
  int last=min(24,int(floor(column))+2);
  for(int i=0;i<25;i++){if(i>last)break;trialSourceNodes[i]=trialSliceUncached(float(i),uv);}
 }
 vec3 trialSlice(float tile,vec2 uv){return trialSourceNodes[int(tile)];}
 `
  provider=provider.replace(sourceFunction,AERIAL_BASIS_SAMPLING_GLSL+(cachedSourceNodes?slice.replace('trialSlice(','trialSliceUncached(')+cache:slice))
  if(cachedSourceNodes)provider=provider.replace('  vec3 air,haze;aerialExtinctions(air,haze);','  trialPrepareSource(ray,uv);\n  vec3 air,haze;aerialExtinctions(air,haze);')
  basisFilter=new AerialBasisFilter()
  Object.assign(uniforms,basisFilter.uniforms,{aerialBasisTerms:{value:direct.texture},aerialBasisMu:{value:new T.Vector2(direct.sunMu,direct.moonMu)},aerialBasisLights:{value:new T.Vector4(direct.sunAzimuthRad,direct.moonAzimuthRad,direct.sunScale,direct.moonScale)}})
 }
 const activeProvider=override?.provider??provider
 if(override)Object.assign(uniforms,override.uniforms)
 const seen=new Set(),patched=[],unsupported=[]
 host.scene.traverse(object=>{
  const values=Array.isArray(object.material)?object.material:[object.material]
  for(const material of values){
   if(!material||!material.fog||seen.has(material))continue;seen.add(material)
   if(material.isShaderMaterial&&(!material.fragmentShader.includes('#include <fog_pars_fragment>')||!material.fragmentShader.includes('#include <fog_fragment>'))){unsupported.push({type:material.type,name:material.name});continue}
   const before=material.onBeforeCompile,key=material.customProgramCacheKey,keyValue=key.call(material)
   const after=(shader,renderer)=>{before.call(material,shader,renderer);if(!override?.nativeIdentity){Object.assign(shader.uniforms,uniforms);shader.fragmentShader=aerialCorrectionShader(shader.fragmentShader).replace('void main() {',activeProvider+'\nvoid main() {')}}
   const afterKey=()=>keyValue+'-'+(override?.key??('native-path-reference-v1-'+Number(basisMode)+'-'+Number(cachedSourceNodes)+'-'+cloudFilter+'-'+partition));material.onBeforeCompile=after;material.customProgramCacheKey=afterKey;material.needsUpdate=true
   patched.push({material,before,key,after,afterKey})
  }
 })
 let renderBefore,renderOwned,detached=false,disposed=false,requested=true,active=true
 const setActive=enabled=>{if(active===enabled)return;active=enabled;for(const {material,before,key,after,afterKey} of patched){material.onBeforeCompile=enabled?after:before;material.customProgramCacheKey=enabled?afterKey:key;material.needsUpdate=true}}
 const attach=enabled=>{requested=enabled;setActive(override?.nativeProgramFallback?false:enabled)}
 if(override?.withCamera){
  renderBefore=host.renderer.render
  renderOwned=(s,c)=>{
   const target=host.renderer.getRenderTarget(),main=s===host.scene&&c===host.camera&&c.layers.mask===1&&!s.overrideMaterial
   if(main&&requested)override.beforeView?.(c,target)
   return override.withCamera(c,target,()=>{
    const previous=active
    try{
     if(override.nativeProgramFallback)setActive(requested&&main&&override.uniforms.fieldEnabled.value&&override.isCurrent())
     return renderBefore.call(host.renderer,s,c)
    }finally{if(override.nativeProgramFallback)setActive(previous)}
   })
  }
  host.renderer.render=renderOwned
  if(override.nativeProgramFallback)setActive(false)
 }
 const refresh=()=>{
  if(basisMode&&disposed)return false
  const c=host.scene.fog.color,t=host.scatteredSky.tables
  if(!c.cloudMap||!c.volume||!(c.projection.z>0)||![host.solarTransmission,host.lunarTransmission].includes(host.shadowSource))return false
  const next=basisMode?t.aerialSourceBasis(c.volume.texture):t.aerialDirectSources();if(!next||(basisMode?!t.isAerialBasisCurrent(next,c.volume.texture):!t.isAerialDirectCurrent(next)))return false
  direct=next;selected=host.shadowSource===host.solarTransmission?1:2
  uniforms.trialSource.value=direct.texture;uniforms.trialScale.value=c.volume.scale;uniforms.trialLayer.value=selected
  uniforms.trialFade.value=selected===1?host.sunThrough??1:host.moonThrough??1
  if(basisMode){uniforms.aerialBasisTerms.value=direct.texture;uniforms.aerialBasisMu.value.set(direct.sunMu,direct.moonMu);uniforms.aerialBasisLights.value.set(direct.sunAzimuthRad,direct.moonAzimuthRad,direct.sunScale,direct.moonScale)}
  return true
 }
 const detach=()=>{if(detached)return;detached=true;if(renderOwned&&host.renderer.render===renderOwned)host.renderer.render=renderBefore;for(const {material,before,key} of patched){material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true}}
 const isCurrent=()=>basisMode?!disposed&&tables.isAerialBasisCurrent(direct,host.scene.fog.color.volume?.texture):tables.isAerialDirectCurrent(direct)
 return {partition,cloudFilter,uniforms,get selected(){return selected},provider,patched:patched.length,unsupported,get source(){return direct},sourceBasis:basisMode,cachedSourceNodes,get samplerDisposed(){return basisMode&&disposed},isCurrent,refresh,attach,detach,dispose(){if(disposed)return;disposed=true;detach();basisFilter?.dispose()}}
}

// Independent CPU transport on actual resolved opaque-depth sample rays.
// This readback is a diagnostic only, never a playback producer.
export async function validateNativePathTrial(host,trial,target,viewCamera=host.camera,field,searchProbes=false){
 if(trial.sourceBasis)throw Error('Independent transport checks require the native companion reference')
 const T=await import('/scripts/perf/render-test-three.mjs')
 const {BoundedAtmosphereReference}=await import('/scripts/perf/bounded-atmosphere-reference.ts')
 const {EXPONENTIAL_MEAN_DENSITY_GLSL}=await import('/src/render3d/AerialIntegration.ts')
 const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
 const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
 const eye=new T.Vector3().setFromMatrixPosition(viewCamera.matrixWorld)
 const renderer=host.renderer,c=host.scene.fog.color,reference=new BoundedAtmosphereReference(renderer,c.cloudMap,'signed'),ratios=new AerialPerspective(1)
 const air=new T.Vector3().fromArray(ratios.rayleighRatios.map(x=>Math.fround(host.scene.fog.near*Number(x.toFixed(4)))))
 const haze=new T.Vector3().fromArray(ratios.aerosol.map(x=>Math.fround(host.scene.fog.far*Number((x/ratios.aerosol[1]).toFixed(4)))))
 const output=new T.WebGLRenderTarget(1,1,{type:T.FloatType,depthBuffer:false}),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2)
 const quad=new T.Mesh(geometry);scene.add(quad)
 const world=viewCamera.matrixWorld.clone();world.setPosition(0,0,0);const inverse=world.multiply(viewCamera.projectionMatrixInverse)
 const vertex='in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}'
 const depth=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:vertex,uniforms:{uDepth:{value:target.depthTexture},uUv:{value:new T.Vector2()},uBounds:{value:new T.Vector4()},uInverse:{value:inverse}},fragmentShader:`precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D uDepth;uniform vec2 uUv;uniform vec4 uBounds;uniform mat4 uInverse;out vec4 value;
 vec4 probe(vec2 uv){float d=texture(uDepth,uv).r;vec4 p=uInverse*vec4(uv*2.-1.,d,1.);return d>0.?vec4(p.xyz/p.w,d):vec4(0.);}
 void main(){${searchProbes?`
  value=vec4(0.);float farthest=0.;vec2 size=vec2(textureSize(uDepth,0));
  for(int y=0;y<16;y++)for(int x=0;x<16;x++){
   vec2 uv=(floor(mix(uBounds.xy,uBounds.zw,(vec2(x,y)+.5)/16.)*size)+.5)/size;
   vec4 p=probe(uv);float distance=dot(p.xyz,p.xyz);
   if(p.a>0.&&distance>farthest){farthest=distance;value=p;}
  }`:'value=probe(uUv);'}}`})
 const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:vertex,uniforms:{...trial.uniforms,testRay:{value:new T.Vector3()},testEye:{value:eye.clone()},testAir:{value:air},testHaze:{value:haze},fogColor:{value:{volume:c.volume.texture,scale:c.volume.scale,replaced:c.replaced,cloudMap:c.cloudMap,eye:c.eye,projection:c.projection,through:c.through}}},fragmentShader:`precision highp float;precision highp int;precision highp sampler2D;
 #define USE_FOG
 uniform vec3 testRay,testEye,testAir,testHaze;vec3 vAerialWorld;
 struct Airlight{sampler2D volume;sampler2D cloudMap;float scale;vec4 replaced;vec3 eye;vec3 projection;float through;};uniform Airlight fogColor;
 ${EXPONENTIAL_MEAN_DENSITY_GLSL}
 void aerialExtinctions(out vec3 air,out vec3 haze){air=testAir*aerialMeanDensity(testEye.y,vAerialWorld.y,8000.);haze=testHaze*aerialMeanDensity(testEye.y,vAerialWorld.y,1200.);}
 ${trial.provider.replaceAll('cameraPosition','testEye').replaceAll('texture2D(','texture(')}
 out vec4 value;void main(){vAerialWorld=testEye+testRay;vec3 integral;aerialPathCorrection(testRay,integral);value=vec4(integral,1.);}`})
 const fieldMaterial=field?new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:vertex,uniforms:{...material.uniforms,...field.uniforms,testUv:{value:new T.Vector2()}},fragmentShader:material.fragmentShader.replace(trial.provider.replaceAll('cameraPosition','testEye').replaceAll('texture2D(','texture('),field.provider.replaceAll('cameraPosition','testEye').replaceAll('texture2D(','texture(').replace('(gl_FragCoord.xy-fieldViewport.xy)/fieldViewport.zw','testUv')).replace('uniform vec3 testRay,testEye,testAir,testHaze;','uniform vec2 testUv;uniform vec3 testRay,testEye,testAir,testHaze;').replace('vec3 integral;aerialPathCorrection(testRay,integral);value=vec4(integral,1.);','vec3 integral;bool accepted=aerialPathCorrection(testRay,integral);value=vec4(integral,accepted?1.:0.);')}):undefined
 const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),result=[]
 const depthTarget=target.clone();DepthBuffer.target(depthTarget,true,true);depthTarget.resolveDepthBuffer=true
 // Preserve the actual scene and its render callbacks. Use a snapshot camera
 // so this diagnostic depth prepass cannot impersonate the main camera pass.
 const depthCamera=viewCamera.clone();depthCamera.matrixWorldAutoUpdate=false;depthCamera.matrixAutoUpdate=false
 renderer.setRenderTarget(depthTarget);renderer.clear();renderer.render(host.scene,depthCamera);depth.uniforms.uDepth.value=depthTarget.depthTexture
 const read=m=>{quad.material=m;renderer.setRenderTarget(output);renderer.render(scene,camera);const p=new Float32Array(4);renderer.readRenderTargetPixels(output,0,0,1,1,p);return [...p]}
 try{
  trial.uniforms.trialEnabled.value=true
  for(let y=0;y<3;y++)for(let x=0;x<4;x++){
   depth.uniforms.uUv.value.set((x+.5)/4,(y+.5)/3);depth.uniforms.uBounds.value.set(x/4,y/3,(x+1)/4,(y+1)/3);const p=read(depth);if(!(p[3]>0))continue
   const ray=new T.Vector3(...p.slice(0,3));if(searchProbes){const rotation=viewCamera.matrixWorldInverse.clone();rotation.setPosition(0,0,0);const projected=ray.clone().applyMatrix4(rotation).applyMatrix4(viewCamera.projectionMatrix);depth.uniforms.uUv.value.set(projected.x*.5+.5,projected.y*.5+.5)}material.uniforms.testRay.value.copy(ray)
   const cpu=reference.integrate(ray,eye,c.eye,c.projection,{...c.volume,texture:trial.source.texture},trial.selected,trial.uniforms.trialFade.value,air,haze,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384},undefined,c.through)
   const other=reference.snapshot(ray,eye,c.eye,c.projection,{...c.volume,texture:trial.source.texture},3-trial.selected,trial.uniforms.trialFade.value,air,haze,c.through)
   const samples={}
   for(const n of [8,32,128,256]){trial.uniforms.trialSteps.value=n;const gpu=read(material).slice(0,3),error=gpu.map((v,i)=>Math.abs(v-cpu.denseReference.value[i]));samples[n]={gpu,error,withinBudget:error.every((v,i)=>v<=cpu.tolerance[i])}}
   let fieldSample
   if(fieldMaterial){
    if(!field.valid)throw Error('Stale field in independent transport check')
    fieldMaterial.uniforms.testUv.value.copy(depth.uniforms.uUv.value)
    const enabled=field.uniforms.fieldEnabled.value
    try{field.uniforms.fieldEnabled.value=true;const sample=read(fieldMaterial);if(sample[3]!==1||!sample.slice(0,3).every(Number.isFinite))throw Error('Uncovered or nonfinite independent field sample');const gpu=sample.slice(0,3),error=gpu.map((v,i)=>Math.abs(v-cpu.denseReference.value[i]));fieldSample={gpu,error,withinBudget:error.every((v,i)=>v<=cpu.tolerance[i])}}finally{field.uniforms.fieldEnabled.value=enabled}
   }
   let interpolationAxes
   if(field&&field.normalization==='distance'&&field.depthInterpolation==='linear'){
    const dimensions=field.grid,forward=ray.dot(field.uniforms.fieldForward.value),far=field.uniforms.fieldFar.value
    const lo=Math.min(Math.floor(Math.cbrt(forward/far)*(dimensions.depth-1)),dimensions.depth-2)
    const a=far*(lo/(dimensions.depth-1))**3,b=far*((lo+1)/(dimensions.depth-1))**3
    const error=value=>value.map((v,i)=>Math.abs(v-cpu.denseReference.value[i]))
    trial.uniforms.trialSteps.value=256
    let depthOnly
    if(a>0){
     material.uniforms.testRay.value.copy(ray).multiplyScalar(a/forward);const va=read(material).slice(0,3)
     material.uniforms.testRay.value.copy(ray).multiplyScalar(b/forward);const vb=read(material).slice(0,3)
     const t=(forward-a)/(b-a),value=va.map((v,c)=>(v/a*(1-t)+vb[c]/b*t)*forward)
     depthOnly={value,error:error(value)}
    }
    const uv=depth.uniforms.uUv.value,px=uv.x*(dimensions.width-1),py=uv.y*(dimensions.height-1),ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,corners=[]
    const rotation=viewCamera.matrixWorld.clone();rotation.setPosition(0,0,0)
    for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]){
     const local=new T.Vector3((ix+dx)/(dimensions.width-1)*2-1,(iy+dy)/(dimensions.height-1)*2-1,1).applyMatrix4(viewCamera.projectionMatrixInverse)
     local.multiplyScalar(-forward/local.z).applyMatrix4(rotation);material.uniforms.testRay.value.copy(local)
     corners.push(read(material).slice(0,3))
    }
    const value=corners[0].map((v,c)=>(v*(1-fx)+corners[1][c]*fx)*(1-fy)+(corners[2][c]*(1-fx)+corners[3][c]*fx)*fy)
    interpolationAxes={forward,depthBracket:[a,b],depthOnly,angularOnly:{value,error:error(value)}}
    material.uniforms.testRay.value.copy(ray)
   }
   result.push({selection:searchProbes?'farthest-of-16x16-tile':'tile-centre',interpolationAxes,fieldSample,grid:[x,y],ray:ray.toArray(),distance:ray.length(),cpu:{value:cpu.value,errorBound:cpu.errorBound,tolerance:cpu.tolerance,converged:cpu.converged,dense:cpu.denseReference},otherSourceMax:Math.max(...other.path.sourceNodes.flat().map(Math.abs)),samples})
  }
  if(!result.length)throw Error('Independent transport reference sampled no opaque depths')
  return result
 }finally{depthTarget.dispose();renderer.setRenderTarget(previous,face,mip);reference.dispose();output.dispose();geometry.dispose();depth.dispose();material.dispose();fieldMaterial?.dispose()}
}
