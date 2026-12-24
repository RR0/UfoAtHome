// Actual engine cloud map, Float32 MSAA depth and direct-radiance LUT; diagnostic readbacks only.
import assert from 'node:assert/strict'
const proposalBins=Number(process.env.PATH_SHARED_BINS||32)
const anchorFraction=Number(process.env.BATCH_ANCHOR_FRACTION||1)
assert.ok(Number.isFinite(anchorFraction)&&anchorFraction>0&&anchorFraction<=1,'BATCH_ANCHOR_FRACTION must lie in (0,1]')
if(anchorFraction!==1&&process.env.BATCH_CHECK!=='1')throw Error('BATCH_ANCHOR_FRACTION requires BATCH_CHECK=1')
assert.ok([8,16,32].includes(proposalBins),'PATH_SHARED_BINS must be 8, 16 or 32')
const pathDistance=Number(process.env.PATH_DISTANCE_M||1600),weightShift=Number(process.env.WEIGHT_SHIFT||0)
assert.ok(Number.isFinite(pathDistance)&&pathDistance>0&&pathDistance<90000,'PATH_DISTANCE_M must lie in (0,90000)')
assert.ok(Number.isFinite(weightShift)&&Math.abs(weightShift)<=1,'WEIGHT_SHIFT must lie in [-1,1]')
if(['PATH_COUPLED_GEOMETRY','PATH_TIMING','PATH_ADAPTIVE','PATH_SHARED','PATH_SHARED_OPTICS','PATH_INPUTS_ONLY','PATH_SKIP_ZERO','PATH_GEOMETRIC_VARIATION','PATH_SKIP_EMPTY_SOURCE','PATH_SHADER_SOURCE','PATH_DUPLICATE_CONTROL'].some(k=>process.env[k]==='1')&&process.env.PATH_CERTIFICATE!=='1')throw Error('Path diagnostic flags require PATH_CERTIFICATE=1')
if(['PATH_SHADER_SOURCE','PATH_DUPLICATE_CONTROL'].some(k=>process.env[k]==='1')&&process.env.PATH_TIMING!=='1')throw Error('Shader/control capture requires PATH_TIMING=1')
if(process.env.PATH_CERTIFICATE==='1'&&(process.env.NATIVE_SOURCES!=='1'||process.env.SIGNED_SOURCE!=='1'||process.env.GPU_CHECK!=='1'))throw Error('PATH_CERTIFICATE requires native signed GPU sources')
if(process.env.BATCH_CERTIFICATE==='1'&&(process.env.BATCH_CHECK!=='1'||process.env.SIGNED_SOURCE!=='1'))throw Error('BATCH_CERTIFICATE requires native signed BATCH_CHECK')
if(process.env.BATCH_SEED_FREE==='1'&&process.env.BATCH_PLAN!=='1')throw Error('BATCH_SEED_FREE requires BATCH_PLAN')
if(process.env.BATCH_PLAN==='1'&&(process.env.BATCH_CERTIFICATE!=='1'||process.env.BATCH_CLIPPED_CLOUD!=='1'))throw Error('BATCH_PLAN requires clipped native certificate controls')
if(process.env.BATCH_CLIPPED_CLOUD==='1'&&(process.env.BATCH_CHECK!=='1'||process.env.BATCH_COMPACT==='1'||process.env.BATCH_MANUAL_SOURCE==='1'))throw Error('BATCH_CLIPPED_CLOUD requires an otherwise identical plain batch control')
if(process.env.BATCH_COMPACT==='1'&&!Number(process.env.BATCH_GLOBAL||0))throw Error('BATCH_COMPACT requires BATCH_GLOBAL')
if(process.env.BATCH_MANUAL_SOURCE==='1'&&!Number(process.env.BATCH_GLOBAL||0))throw Error('BATCH_MANUAL_SOURCE requires BATCH_GLOBAL')
if(process.env.BATCH_GLOBAL&&process.env.BATCH_CHECK!=='1')throw Error('BATCH_GLOBAL requires BATCH_CHECK=1')
if(process.env.BATCH_TIMING==='1'&&process.env.BATCH_CHECK!=='1')throw Error('BATCH_TIMING requires BATCH_CHECK=1')
if(process.env.BATCH_CHECK==='1'&&(process.env.NATIVE_SOURCES!=='1'||process.env.GPU_CHECK!=='1'))throw Error('BATCH_CHECK requires NATIVE_SOURCES=1 GPU_CHECK=1')
if(process.env.GPU_TIMING==='1'&&process.env.GPU_CHECK!=='1')throw Error('GPU_TIMING requires GPU_CHECK=1')
if(process.env.GPU_SHARED_CHECK==='1'&&process.env.SPATIAL_CHECK!=='1')throw Error('GPU_SHARED_CHECK requires SPATIAL_CHECK=1')
if(process.env.SHARED_TIMING==='1'&&process.env.GPU_SHARED_CHECK!=='1')throw Error('SHARED_TIMING requires GPU_SHARED_CHECK=1')
if(process.env.SHARED_BATCH_TIMING==='1'&&(process.env.GPU_SHARED_CHECK!=='1'||process.env.SHARED_TIMING==='1'))throw Error('SHARED_BATCH_TIMING requires GPU_SHARED_CHECK=1 and SHARED_TIMING disabled')
const stripWidth=Number(process.env.SHARED_STRIP_WIDTH||2)
assert.ok([2,4,8].includes(stripWidth),'SHARED_STRIP_WIDTH must be 2, 4 or 8')
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
if(process.env.BATCH_BASELINE_REV&&(process.env.BATCH_SEED_FREE!=='1'||process.env.BATCH_TIMING!=='1'||Number(process.env.BATCH_GLOBAL||0)!==0||anchorFraction!==1))throw Error('Historical baseline requires seed-free timing, default DFS anchors and full anchor budget')
let historicalBaseline
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 historicalBaseline=process.env.BATCH_BASELINE_REV?await (await import('./load-aerial-baseline.mjs')).loadAerialBaseline(process.env.BATCH_BASELINE_REV,process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173'):undefined
 const page=await browser.newPage(),errors=[]
 const historicalModules=historicalBaseline?{revision:historicalBaseline.revision,reference:historicalBaseline.reference,certificate:historicalBaseline.certificate}:undefined
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/atmosphere-tile-physical-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto(historicalBaseline?.harness??((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/atmosphere-tile-physical-harness'))
 const result=await page.evaluate(async({variation,globalRegularity,gpuCheck,gpuTiming,spatialCheck,gpuSharedCheck,sharedTiming,sharedProgressive,sharedFullTransmission,sharedRevalidate,sharedScalarRanges,sharedBatchTiming,stripWidth,nativeSources,signedSource,batchCheck,batchTiming,batchCertificate,clippedCloud,batchPlan,seedFree,historicalBaseline,anchorFraction,globalCapacity,manualSource,compactPath,pathDistance,weightShift,pathCertificate,adaptiveCertificate,pathTiming,sharedCertificate,proposalBins,duplicateControl,sharedOptics,inputsOnly,shaderSource,skipZero,geometricVariation,skipEmptySource,coupledGeometry})=>{
  await import('/@vite/env')
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {SceneRenderer}=await import('/src/render3d/SceneRenderer.ts')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const {LayeredCloudSystem}=await import('/src/render3d/LayeredCloudSystem.ts')
  const {DEFAULT_WEATHER}=await import('/src/engine/model/Weather.ts')
  const {CloudFieldBounds,decodeCloudBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const {AtmosphereTileBounds}=await import('/scripts/perf/atmosphere-tile-bounds.ts')
  const {GpuBoundedAtmosphereReference}=await import('/scripts/perf/gpu-bounded-atmosphere-reference.ts')
  const batch=batchCheck?new GpuBoundedAtmosphereReference(8192,false,1,signedSource,true,false,(clippedCloud||manualSource||compactPath)?globalCapacity:0):undefined,batchRows=[]
  const comparisonBatch=batchCheck?new GpuBoundedAtmosphereReference(8192,false,1,signedSource,true,clippedCloud?false:!globalCapacity,globalCapacity,manualSource,compactPath,clippedCloud):undefined
  const gpu=gpuCheck?new GpuBoundedAtmosphereReference(8192,false,gpuTiming?32:1,signedSource):undefined
  const {BoundedAtmosphereReference}=await import('/scripts/perf/bounded-atmosphere-reference.ts')
  const trial=await import('/scripts/perf/atmosphere-history-volume.ts'),original=await import('/src/render3d/AerialVolume.ts')
  const host=new SceneRenderer(document.createElement('canvas')),renderer=host.renderer,gl=renderer.getContext()
  const check=(v,m)=>{if(!v)throw Error(m)}
  check(renderer.capabilities.reversedDepthBuffer,'Requires reversed depth')
  const tables=host.scatteredSky.tables
  if(!nativeSources){tables.paths.dispose();tables.paths=new T.WebGLRenderTarget(trial.pathWidth,trial.pathHeight,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
  tables.pathsMaterial.fragmentShader=tables.pathsMaterial.fragmentShader.replace(original.pathFragment,trial.pathFragment);tables.pathsMaterial.needsUpdate=true}
  const clouds=new LayeredCloudSystem(new T.Group(),700,'volume');host.layeredClouds=clouds
  const disc=host.shadowSource=host.solarTransmission
  const weather=north=>({...DEFAULT_WEATHER,cloudLayers:[{id:'test',type:'cumulus',baseM:1000,thicknessM:650,coverage:0,sizeM:1400,density:1,instances:[{id:'mass',eastM:0,northM:north,widthM:520,depthM:520,baseM:1000,thicknessM:650,rotationDeg:0,density:2}]}]})
  const prepare=north=>{
   clouds.update(weather(north),120)
   const through=disc.update(new T.Vector3(0,1,0),.00465,dir=>clouds.transmissionAt(dir))
   host.camera.position.set(0,0,0);host.shadowsDirty=true;host.aerialFog();host.prepareCloudShadows()
   return through
  }
  prepare(0)
  const sky=host.scatteredSky,air=new AerialPerspective(.14)
  tables.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.14}));tables.advance(1000)
  tables.renderSkyViews(120,90,-60)
  sky.adaptFromViews(await tables.readSkyView('sun'),await tables.readSkyView('moon'),{altitudeM:120,sun:{altitudeDeg:90,azimuthDeg:0,magnitude:-26.74},moon:{altitudeDeg:-60,azimuthDeg:0,magnitude:100}})
  const nativeVolume=sky.ambientColours.volume;check(nativeVolume,'Missing direct volume')
  const direct=nativeSources?tables.aerialDirectSources():undefined
  if(nativeSources)check(direct&&tables.isAerialDirectCurrent(direct),'Native direct sources unavailable')
  const volume=direct?{...nativeVolume,texture:direct.texture}:nativeVolume
  const ext=air.extinctionAt(120),rAir=new T.Vector3().fromArray(air.rayleigh.map(v=>v/air.rayleigh[1]*ext.rayleigh)),rHaze=new T.Vector3().fromArray(air.aerosol.map(v=>v/air.aerosol[1]*ext.aerosol))
  const width=1500,height=844,camera=new T.PerspectiveCamera(20,width/height,.1,100000);DepthBuffer.camera(camera,true);camera.updateMatrixWorld(true)
  const scene=new T.Scene(),card=new T.Mesh(new T.PlaneGeometry(20000,20000),new T.MeshBasicMaterial({color:0,fog:false}));card.position.z=-pathDistance;scene.add(card)
  const target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:4});DepthBuffer.target(target,true,true)
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  check(target.depthTexture.type===T.FloatType&&target.samples===4,'depth precision or coverage changed')
  const hierarchy=new CloudFieldBounds(),tiles=new AtmosphereTileBounds(width,height)
  tiles.depth(renderer,target.depthTexture,camera)
  const copyTarget=new T.WebGLRenderTarget(3,1,{type:T.FloatType,depthBuffer:false}),copyScene=new T.Scene(),copyCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const copy=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{depthMap:{value:target.depthTexture},inverse:{value:camera.projectionMatrixInverse}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D depthMap;uniform mat4 inverse;void main(){int x=740+10*int(gl_FragCoord.x);float d=texelFetch(depthMap,ivec2(x,422),0).r;vec4 p=inverse*vec4((vec2(x,422)+.5)/vec2(1500.,844.)*2.-1.,d,1.);gl_FragColor=vec4(p.xyz/p.w,d);}`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),copy);copyScene.add(quad);renderer.setRenderTarget(copyTarget);renderer.render(copyScene,copyCamera)
  const rays=new Float32Array(12);renderer.readRenderTargetPixels(copyTarget,0,0,3,1,rays)
  const boxes=tiles.rays.textures.map((_,index)=>{const a=new Float32Array(tiles.rays.width*tiles.rays.height*4);renderer.readRenderTargetPixels(tiles.rays,0,0,tiles.rays.width,tiles.rays.height,a,0,index);return a})
  const sharedTimings=[],timingKinds=new Set();let sharedGuardChecks=0,lastShareArgs
  let sharedGpu,sharedFresh,sharedDifference,sharedDelta,sharedProbeFresh
  if(gpuSharedCheck){
   const {GpuSharedScatteringReference}=await import('/scripts/perf/gpu-shared-scattering-reference.ts')
   const {CloudFieldDifference}=await import('/scripts/perf/cloud-field-difference.ts')
   sharedGpu=new GpuSharedScatteringReference(sharedBatchTiming?32:1,sharedProgressive,!sharedFullTransmission,!sharedRevalidate,!sharedScalarRanges,signedSource);sharedFresh=new GpuBoundedAtmosphereReference(16384,false,sharedBatchTiming?32:1,signedSource)
   sharedDifference=new CloudFieldDifference();sharedDelta=new CloudFieldBounds(true)
   if(sharedTiming)sharedProbeFresh=new GpuBoundedAtmosphereReference(16384,false,32,signedSource)
  }
  const sourceWeight=through=>Math.fround(Math.max(0,Math.min(1,through+weightShift)))
  const accuracyForSpatial=()=>({absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384})
  const certificate=pathCertificate?new (await import('/scripts/perf/gpu-aerial-path-certificate.ts')).GpuAerialPathCertificate(adaptiveCertificate,pathTiming?32:1,sharedCertificate?'consume':'none',!inputsOnly,sharedOptics,skipZero,geometricVariation,skipEmptySource,coupledGeometry):undefined,certificateFresh=pathCertificate?new GpuBoundedAtmosphereReference(8192,false,1,true,false,false,0,true):undefined,certificateRows=[]
  const rows=[],history=[],gpuTimes=[],spatialRows=[];let previousThrough
  for(const north of [0,400,800]){
   const through=Math.fround(prepare(north)),cf=host.scene.fog.color
   if(north===800)check(through===previousThrough,'same-through fixture no longer isolates the cloud field')
   previousThrough=through
   hierarchy.update(renderer,cf.cloudMap);tiles.field(renderer,hierarchy,cf.cloudMap,camera.position,cf.eye,cf.projection,through)
   const shared=new Float32Array(tiles.transmission.width*tiles.transmission.height*4);renderer.readRenderTargetPixels(tiles.transmission,0,0,tiles.transmission.width,tiles.transmission.height,shared)
   const rootWords=new Uint32Array(4);renderer.readRenderTargetPixels(hierarchy.targets[1],254,0,1,1,rootWords)
   const root=decodeCloudBounds(rootWords);check(root.valid,'Invalid GPU regularity metadata')
   const reference=new BoundedAtmosphereReference(renderer,cf.cloudMap,signedSource?"signed":"clamped")
   for(let i=0;i<3;i++){
    const end=new T.Vector3().fromArray(rays,i*4),tx=Math.floor((740+10*i)/8),ty=Math.floor(422/8)
    const enclose=(a,b,c)=>{
     let lo=Infinity,hi=-Infinity
     for(let j=Math.max(0,Math.ceil(a*32)-1);j<=Math.min(31,Math.floor(b*32));j++){const k=((j*tiles.rays.height+ty)*tiles.rays.width+tx)*4+c;lo=Math.min(lo,shared[k]);hi=Math.max(hi,shared[k+1])}
     return [lo,hi]
    }
    const accuracy={absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384}
    const factory=field=>{
     const k=(ty*tiles.rays.width+tx)*4,lower={x:boxes[0][k],y:boxes[0][k+1],z:boxes[0][k+2]},upper={x:boxes[1][k],y:boxes[1][k+1],z:boxes[1][k+2]}
     const domain=Number.MAX_VALUE
     const global=globalRegularity==='gpu'?{...root,from:0,to:1,lower:{x:-domain,y:-domain,z:-domain},upper:{x:domain,y:domain,z:domain}}:globalRegularity?field.globalRegularityBounds():undefined
     if(globalRegularity==='gpu'&&i===1){const expected=field.globalRegularityBounds();check(root.gradient.every((v,c)=>v>=expected.gradient[c])&&root.mixed>=expected.mixed&&root.jump.every((v,c)=>v>=expected.jump[c]),'GPU regularity narrowed the source bounds')}
     const cache=global?[]:Array.from({length:32},(_,j)=>field.regularityBounds(j/32,(j+1)/32,lower,upper))
     const metadata=(a,b)=>{
      if(global)return global
      const entries=cache.slice(Math.max(0,Math.ceil(a*32)-1),Math.min(31,Math.floor(b*32))+1)
      return {from:entries[0].from,to:entries.at(-1).to,lower,upper,
       gradient:[Math.max(...entries.map(m=>m.gradient[0])),Math.max(...entries.map(m=>m.gradient[1]))],mixed:Math.max(...entries.map(m=>m.mixed)),
       jump:[Math.max(...entries.map(m=>m.jump[0])),Math.max(...entries.map(m=>m.jump[1]))],raw:[Math.min(...entries.map(m=>m.raw[0])),Math.max(...entries.map(m=>m.raw[1]))]}
     }
     return {transmissionBounds:(a,b)=>enclose(a,b,0),transmissionDerivativeBounds:(a,b)=>enclose(a,b,2),transmissionDerivativeVariationBound:(a,b)=>field.derivativeVariationBound(a,b,metadata(a,b))}
    }
    const result=reference.integrate(end,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,accuracy,variation?factory:{transmissionBounds:(a,b)=>enclose(a,b,0),transmissionDerivativeBounds:(a,b)=>enclose(a,b,2)},sourceWeight(through))
    check(result.quadratureError.every((v,c)=>v<=result.errorBound[c]+result.denseReference.difference[c]*2),JSON.stringify({north,i,result}))
    if(north===0)history[i]=result.denseReference.value.map(Math.fround)
    const literal=history[i],certified=literal.every((v,c)=>Math.abs(v-result.value[c])+result.errorBound[c]<=result.tolerance[c]*2)
    if(north!==0)check(!certified,'Moved cloud history accepted');else check(certified,'Correct Float32 history rejected')
    const direct=i===1?reference.integrate(end,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,accuracy,undefined,sourceWeight(through)):undefined
    if(direct)check(direct.converged,'Local reference exhausted its budget')
    const snapshot=gpu&&reference.snapshot(end,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,sourceWeight(through))
    const gpuResult=gpu?.integrate(renderer,snapshot,hierarchy,cf.cloudMap,accuracy)
    if(gpuTiming&&north===400&&i===1){
     const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
     for(let round=0;round<36;round++){
      const pair={}
      for(const atlas of round%2?[true,false]:[false,true]){
       gpu.integrate(renderer,snapshot,hierarchy,cf.cloudMap,accuracy,undefined,atlas?{...volume,sourceLayer:1}:undefined)
       const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);gpu.render(renderer);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
       while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
       check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint GPU timer')
       pair[atlas?'directAtlas':'copiedKnots']=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
      }
      if(round>=6)gpuTimes.push(pair)
     }
    }
    const gpuAtlasResult=gpu?.integrate(renderer,snapshot,hierarchy,cf.cloudMap,accuracy,undefined,{...volume,sourceLayer:1})
    if(gpuAtlasResult){
     check(gpuAtlasResult.converged,'Direct GPU atlas integration rejected')
     check(gpuAtlasResult.value.every((v,c)=>Math.abs(v-result.denseReference.value[c])<=gpuAtlasResult.errorBound[c]+result.denseReference.difference[c]*2),'GPU direct atlas error outside bound')
     check(gpuAtlasResult.value.every((v,c)=>v===gpuResult.value[c])&&gpuAtlasResult.errorBound.every((v,c)=>v===gpuResult.errorBound[c])&&gpuAtlasResult.intervals===gpuResult.intervals,'Direct GPU atlas differs from copied raw knots')
    }
    if(gpuResult)check(gpuResult.converged,JSON.stringify({north,i,gpuResult}));
    if(gpuResult?.converged)check(gpuResult.value.every((v,c)=>Math.abs(v-result.denseReference.value[c])<=gpuResult.errorBound[c]+result.denseReference.difference[c]*2),'GPU physical error outside bound')
    if(certificate&&i===1)certificateRows.push({north,...await (await import('/scripts/perf/verify-aerial-path-certificate.mjs')).verifyAerialPathCertificate(T,renderer,certificate,certificateFresh,snapshot,{texture:volume.texture},hierarchy,cf.cloudMap,volume,accuracy,pathTiming,proposalBins,duplicateControl,shaderSource,{matrix:camera.projectionMatrixInverse,uv:[(740+10*i+.5)/width,(422+.5)/height],depth:rays[i*4+3]})})
    const directIntervals=direct?.intervals
    rows.push({north,gpuResult,gpuAtlasResult,directIntervals,pixel:740+10*i,depth:rays[i*4+3],through,converged:result.converged,intervals:result.intervals,evaluations:result.evaluations,errorBound:result.errorBound,error:result.quadratureError,referenceDelta:result.denseReference.difference,correction:result.denseReference.value,historyCertified:certified});history[i]=result.denseReference.value.map(Math.fround)
   }
   if(batch){
    const accuracy={absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384}
    const batchInput={depth:target.depthTexture,rayFromClip:camera.projectionMatrixInverse,
      viewport:target.viewport,origin:new T.Vector2(740,422),width:32,height:1,
      eye:camera.position,mapEye:cf.eye,projection:cf.projection,through,sourceWeight:sourceWeight(through),
      air:rAir,haze:rHaze,atlas:{...volume,sourceLayer:1}}
    // Reserve part of the unchanged current-query budget for spatial reuse.
    // Both arms solve the same stricter anchor budget; consumers keep accuracy.
    const anchorAccuracy={...accuracy,absolute:accuracy.absolute.map(v=>v*anchorFraction),relative:accuracy.relative*anchorFraction}
    batch.prepareBatch(batchInput,hierarchy,cf.cloudMap,anchorAccuracy)
    comparisonBatch.prepareBatch(batchInput,hierarchy,cf.cloudMap,anchorAccuracy)
    batch.render(renderer)
    const data=Array.from({length:4},()=>new Float32Array(32*4))
    for(let i=0;i<4;i++)renderer.readRenderTargetPixels(batch.target,0,0,32,1,data[i],0,i)
    for(let x=0;x<32;x++)check(data[0][4*x+3]===1,JSON.stringify({north,x,stats:Array.from(data[2].slice(4*x,4*x+4))}))
    const probes=[]
    for(let i=0;i<3;i++){
      const x=10*i,scalar=rows.at(i-3).gpuAtlasResult
      const value=Array.from(data[0].slice(4*x,4*x+3)),errorBound=Array.from(data[1].slice(4*x,4*x+3))
      const actualRay=Array.from(data[3].slice(4*x,4*x+3))
      const rayExact=actualRay.every((v,c)=>v===rays[i*4+c])
      const independent=rayExact?rows.at(i-3):reference.integrate(new T.Vector3().fromArray(actualRay),camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,accuracy,undefined,sourceWeight(through))
      const dense=rayExact?independent.correction:independent.denseReference.value
      const delta=rayExact?independent.referenceDelta:independent.denseReference.difference
      check(value.every((v,c)=>Math.abs(v-dense[c])<=errorBound[c]+2*delta[c]),'Batched canonical correction outside independently checked error bound')
      probes.push({x,actualRay,rayExact,value,errorBound,dense,delta,scalarValue:scalar.value,intervals:data[2][4*x+1]})
    }
    comparisonBatch.render(renderer)
    const comparisonData=Array.from({length:4},()=>new Float32Array(32*4))
    for(let i=0;i<4;i++)renderer.readRenderTargetPixels(comparisonBatch.target,0,0,32,1,comparisonData[i],0,i)
    for(let x=0;x<32;x++)check(comparisonData[0][4*x+3]===1,JSON.stringify({message:'Alternative integration rejected',north,x,stats:Array.from(comparisonData[2].slice(4*x,4*x+4))}))
    for(const p of probes){
      p.compactFraction=comparisonData[2][4*p.x+3];p.alternativeIntervals=comparisonData[2][4*p.x+1];p.comparisonValue=Array.from(comparisonData[0].slice(4*p.x,4*p.x+3));p.comparisonErrorBound=Array.from(comparisonData[1].slice(4*p.x,4*p.x+3))
      const actualRay=Array.from(comparisonData[3].slice(4*p.x,4*p.x+3));p.comparisonRay=actualRay
      const sameRay=actualRay.every((v,c)=>v===p.actualRay[c])
      const independent=sameRay?undefined:reference.integrate(new T.Vector3().fromArray(actualRay),camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,accuracy,undefined,sourceWeight(through))
      p.comparisonDense=independent?.denseReference.value??p.dense;p.comparisonDelta=independent?.denseReference.difference??p.delta
      check(p.comparisonValue.every((v,c)=>Math.abs(v-p.comparisonDense[c])<=p.comparisonErrorBound[c]+2*p.comparisonDelta[c]),'Alternative source integration outside independent bound')
    }
    let rejectedAt32
    if(globalCapacity>32){
      const limited=new GpuBoundedAtmosphereReference(8192,false,1,signedSource,true,false,32)
      try{
        limited.prepareBatch(batchInput,hierarchy,cf.cloudMap,accuracy);limited.render(renderer)
        const value=new Float32Array(32*4),error=new Float32Array(32*4)
        renderer.readRenderTargetPixels(limited.target,0,0,32,1,value,0,0);renderer.readRenderTargetPixels(limited.target,0,0,32,1,error,0,1)
        rejectedAt32=0
        for(let x=0;x<32;x++)if(value[4*x+3]!==1){
          rejectedAt32++;check([0,1,2].every(c=>value[4*x+c]===0&&error[4*x+c]>=1.e29),'Exhausted global budget published a value')
        }
        check(rejectedAt32>0,'Limited-capacity rejection fixture became trivial')
      }finally{limited.dispose()}
    }
    const familyCertificate=batchCertificate?await (await import('/scripts/perf/verify-aerial-batch-certificate.mjs')).verifyAerialBatchCertificate(T,renderer,reference,batchInput,hierarchy,cf.cloudMap,volume,accuracy,clippedCloud?comparisonBatch.target:batch.target,clippedCloud?comparisonData:data,batchTiming,{camera,target,distance:pathDistance}):undefined
    const budgetPlan=batchPlan?await (await import('/scripts/perf/verify-aerial-budget-plan.mjs')).verifyAerialBudgetPlan(T,renderer,reference,batchInput,hierarchy,cf.cloudMap,volume,accuracy,comparisonBatch.target,comparisonData,{camera,target,distance:pathDistance,initialProducer:comparisonBatch,historicalBaseline},batchTiming,seedFree):undefined
    const timings=[]
    if(batchTiming){
      const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
      for(let round=0;round<36;round++){
        const pair={}
        for(const [name,producer]of round%2?[['comparison',comparisonBatch],['prepared',batch]]:[['prepared',batch],['comparison',comparisonBatch]]){
          const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);producer.render(renderer);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
          while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
          check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint batch timer')
          pair[name]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
        }
        if(round>=6)timings.push(pair)
      }
    }
    batchRows.push({north,width:32,height:1,distinctRays:true,preparedScheduler:(clippedCloud||manualSource||compactPath)&&globalCapacity?"global":"depth-first",comparisonScheduler:globalCapacity?"global":"depth-first",comparisonKind:clippedCloud?"clipped-cloud-gradients":compactPath?"compact-cloud-support":manualSource?"explicit-bilinear-native-source":globalCapacity?"global-error-budget":"on-demand-atlas",globalCapacity,anchorFraction,pathDistance,weightShift,rejectedAt32,converged:32,probes,timings,familyCertificate,budgetPlan})
   }
   if(spatialCheck){
    const {reuseSharedScattering,sharedSourceVariation}=await import('/scripts/perf/shared-scattering-reference.ts')
    const {scatteringHistory}=await import('/src/engine/atmosphere/TemporalScattering.ts')
    const {cumulativeScattering}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
    // Canonical pixel centres only. This experiment does not authorize a
    // continuous tile interpolation or resolved-MSAA history reuse.
    const rt=new T.WebGLRenderTarget(8,8,{type:T.FloatType,depthBuffer:false}),sc=new T.Scene()
    const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{depthMap:{value:target.depthTexture},inverse:{value:camera.projectionMatrixInverse}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D depthMap;uniform mat4 inverse;void main(){ivec2 pixel=ivec2(744,416)+ivec2(gl_FragCoord.xy);float d=texelFetch(depthMap,pixel,0).r;vec4 p=inverse*vec4((vec2(pixel)+.5)/vec2(1500.,844.)*2.-1.,d,1.);gl_FragColor=vec4(p.xyz/p.w,d);}`})
    const geometry=new T.PlaneGeometry(2,2);sc.add(new T.Mesh(geometry,material));renderer.setRenderTarget(rt);renderer.render(sc,copyCamera)
    const data=new Float32Array(8*8*4);renderer.readRenderTargetPixels(rt,0,0,8,8,data)
    const end=new T.Vector3().fromArray(data,(3*8+3)*4)
    const centre=reference.snapshot(end,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze)
    const anchor=reference.integrate(end,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,{absolute:[1e-10,1e-10,1e-10],relative:1e-5,maxIntervals:16384})
    check(anchor.converged,'Spatial anchor failed')
    const history=scatteringHistory(anchor),pixels=[]
    for(let i=0;i<64;i++){
     const ray=new T.Vector3().fromArray(data,i*4),snapshot=reference.snapshot(ray,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze)
     const tolerance=cumulativeScattering(snapshot.path,1).map(v=>1e-8+1e-4*Math.abs(v))
     const reused=reuseSharedScattering(centre,snapshot,history,tolerance,32)
     let denseError
     if(reused.reused){
      const independent=reference.integrate(ray,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,accuracyForSpatial())
      denseError=reused.value.map((v,c)=>Math.abs(v-independent.denseReference.value[c]))
      check(denseError.every((v,c)=>v<=reused.errorBound[c]+independent.denseReference.difference[c]*2),'Shared integral outside independent error bound')
     }
     pixels.push({pixel:[744+i%8,416+Math.floor(i/8)],depth:data[i*4+3],...reused,denseError})
    }
    // A conservative anisotropic scheduling probe: independent horizontal
    // strips, splitting rejected runs. Every member is tested, never inferred
    // from the two ends of a strip. No interpolated history is authorized.
    if(sharedGpu){sharedDifference.update(renderer,cf.cloudMap,cf.cloudMap);sharedDelta.update(renderer,sharedDifference.target.texture)}
    const strips=[],gpuRejections=[],operations=[],pixelSnapshots=[];let absoluteSolves=0,certificateQueries=0,anchorVariationChecks=0
    for(let y=0;y<8;y++){
     const assigned=new Set(),pending=Array.from({length:8/stripWidth},(_,segment)=>Array.from({length:stripWidth},(_,x)=>segment*stripWidth+x))
     while(pending.length){
      const run=pending.shift(),cx=run[Math.floor((run.length-1)/2)],index=y*8+cx,ray=new T.Vector3().fromArray(data,index*4)
      const anchorSnapshot=reference.snapshot(ray,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze)
      const solved=reference.integrate(ray,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,{absolute:[1e-10,1e-10,1e-10],relative:1e-5,maxIntervals:16384})
      check(solved.converged,'Strip anchor failed');absoluteSolves++
      const gpuAnchor=sharedGpu?sharedFresh.integrate(renderer,anchorSnapshot,hierarchy,cf.cloudMap,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384},undefined,{...volume,sourceLayer:1}):undefined
      if(gpuAnchor)check(gpuAnchor.converged,JSON.stringify({message:'GPU shared anchor exhausted',north,gpuAnchor}));if(sharedBatchTiming)operations.push({kind:'anchor',snapshot:anchorSnapshot,expected:gpuAnchor})
      const h=scatteringHistory(gpuAnchor??solved),members=[],rejected=[];let checkedVariation=false
      for(const x of run){
       const i=y*8+x,ray=new T.Vector3().fromArray(data,i*4),snapshot=reference.snapshot(ray,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze)
       const tolerance=cumulativeScattering(snapshot.path,1).map(v=>1e-8+1e-4*Math.abs(v))
       const own=x===cx
       if(own)check(h.errorBound.every((v,c)=>v<=tolerance[c]),'Direct anchor exceeds current tolerance')
       const cpu=own?{reused:true,value:h.value,errorBound:h.errorBound,bins:0,queries:0}:reuseSharedScattering(anchorSnapshot,snapshot,h,tolerance,32)
       const shareArgs=[renderer,anchorSnapshot,snapshot,hierarchy,cf.cloudMap,hierarchy,cf.cloudMap,sharedDelta,sharedDifference?.target.texture,h,tolerance]
       const attempt=sharedGpu&&!own?sharedGpu.reuse(...shareArgs):undefined;if(attempt)lastShareArgs=shareArgs
       if(sharedBatchTiming){if(attempt)operations.push({kind:'certificate',args:shareArgs,expected:attempt});pixelSnapshots[i]=snapshot}
       if(attempt&&north===0&&sharedGuardChecks===0&&x!==cx){
        const builds=sharedGpu.stats.anchorBuilds
        const expired=sharedGpu.reuse(...shareArgs.slice(0,9),{...h,errorBound:[1,1,1]},tolerance)
        check(!expired.converged&&expired.rejection===3&&expired.value.every(v=>v===0),'Expired shared confidence accepted');sharedGuardChecks++
        const w=snapshot.path.sourceWeight??snapshot.path.throughAtEye,changed={...snapshot,path:{...snapshot.path,sourceWeight:w>.5?w-.01:w+.01}}
        const weight=sharedGpu.reuse(renderer,anchorSnapshot,changed,hierarchy,cf.cloudMap,hierarchy,cf.cloudMap,sharedDelta,sharedDifference.target.texture,h,tolerance)
        check(!weight.converged&&weight.value.every(v=>v===0),'Changed shared source weight accepted');sharedGuardChecks++
        const nodes=snapshot.path.sourceNodes.map(n=>[...n]);nodes[0][0]=.1
        let refused=false;try{sharedGpu.reuse(renderer,anchorSnapshot,{...snapshot,path:{...snapshot.path,sourceNodes:nodes}},hierarchy,cf.cloudMap,hierarchy,cf.cloudMap,sharedDelta,sharedDifference.target.texture,h,tolerance)}catch(e){refused=String(e).includes('Float32')}
        check(refused,'Non-Float32 shared knots accepted');sharedGuardChecks++
        const coefficients=[...snapshot.path.airPerM];coefficients[0]=Math.fround(2**-130)
        refused=false;try{sharedGpu.reuse(renderer,anchorSnapshot,{...snapshot,path:{...snapshot.path,airPerM:coefficients}},hierarchy,cf.cloudMap,hierarchy,cf.cloudMap,sharedDelta,sharedDifference.target.texture,h,tolerance)}catch(e){refused=String(e).includes('normal Float32')}
        check(refused,'Subnormal shared coefficients accepted');sharedGuardChecks++
        nodes[0]=nodes[0].slice(0,2)
        refused=false;try{sharedGpu.reuse(renderer,anchorSnapshot,{...snapshot,path:{...snapshot.path,sourceNodes:nodes}},hierarchy,cf.cloudMap,hierarchy,cf.cloudMap,sharedDelta,sharedDifference.target.texture,h,tolerance)}catch(e){refused=String(e).includes('Float32')}
        check(refused,'Incomplete shared RGB source accepted');sharedGuardChecks++
        check(sharedGpu.stats.anchorBuilds===builds,'Unchanged anchor metadata rebuilt')
       }
       const r=attempt?{...attempt,reused:attempt.converged,bins:attempt.intervals}:cpu;certificateQueries+=r.queries
       if(attempt&&!checkedVariation){
        checkedVariation=true
        const metadata=sharedGpu.readAnchorVariation(renderer)
        for(let bin=0;bin<32;bin++){
         const expected=sharedSourceVariation(anchorSnapshot.path,bin/32,(bin+1)/32)
         check(metadata[bin*4+3]>.5&&expected.every((v,c)=>metadata[bin*4+c]>=v),'GPU anchor variation below independent CPU bound');anchorVariationChecks++
        }
       }
       const timingKind=attempt?.converged?'accepted':'rejected'
       if(sharedTiming&&north===400&&x!==cx&&!timingKinds.has(timingKind)){
        timingKinds.add(timingKind)
        const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'Shared GPU timer unavailable')
        sharedGpu.setProbeSize(32)
        const probe=sharedGpu.reuse(renderer,anchorSnapshot,snapshot,hierarchy,cf.cloudMap,hierarchy,cf.cloudMap,sharedDelta,sharedDifference.target.texture,h,tolerance)
        check(probe.converged===attempt.converged,'Probe target changed sharing decision')
        const fresh=sharedProbeFresh.integrate(renderer,snapshot,hierarchy,cf.cloudMap,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384},undefined,{...volume,sourceLayer:1})
        check(fresh.converged,'Absolute timing reference failed')
        const samples=[]
        for(let round=0;round<36;round++){
         const pair={},variants=[['certificate',()=>sharedGpu.render(renderer)],['anchorVariation',()=>sharedGpu.renderAnchorVariation(renderer)],['absolute',()=>sharedProbeFresh.render(renderer)]]
         if(round%2)variants.reverse()
         for(const [name,draw] of variants){
          const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);draw();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
          while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
          check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint shared GPU timer');pair[name]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
         }
         if(round>=6)samples.push(pair)
        }
        sharedTimings.push({kind:timingKind,pixel:[744+x,416+y],anchor:[744+cx,416+y],width:32,height:32,repeatedRay:true,certificateBins:attempt.intervals,certificateQueries:attempt.queries,absoluteIntervals:fresh.intervals,samples})
        sharedGpu.setProbeSize(1)
       }
       if(!r.reused){if(attempt&&gpuRejections.length<8)gpuRejections.push({pixel:[744+x,416+y],anchor:[744+cx,416+y],rejection:attempt.rejection,bins:attempt.intervals,queries:attempt.queries});check(x!==cx,'Strip rejected its own valid anchor');rejected.push(x);continue}
       check(!assigned.has(x),'Pixel assigned twice');assigned.add(x)
       const fresh=x===cx?solved:reference.integrate(ray,camera.position,cf.eye,cf.projection,volume,1,through,rAir,rHaze,accuracyForSpatial())
       const error=r.value.map((v,c)=>Math.abs(v-fresh.denseReference.value[c]))
       check(error.every((v,c)=>v<=r.errorBound[c]+fresh.denseReference.difference[c]*2),'Strip sharing outside dense reference bound')
       members.push({pixel:[744+x,416+y],bins:r.bins,queries:r.queries,error,errorBound:r.errorBound,tolerance})
      }
      strips.push({anchor:[744+cx,416+y],gpuAnchor,members})
      let group=[]
      for(const x of rejected){if(group.length&&x!==group[group.length-1]+1){pending.push(group);group=[]}group.push(x)}
      if(group.length)pending.push(group)
     }
     check(assigned.size===8,'Incomplete strip coverage')
    }
    const batch=[]
    if(sharedBatchTiming){
     const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'Batch GPU timer unavailable')
     for(const order of [['independent','shared'],['shared','independent']]){
      for(const mode of order){
       const queries=[];let kind='anchor'
       const tap=name=>draw=>{
        draw(); // Warm bindings/program and complete diagnostic texture uploads outside the query.
        const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);draw();gl.endQuery(extension.TIME_ELAPSED_EXT);queries.push({kind:typeof name==='function'?name():name,q})
       }
       sharedFresh.drawProbe=tap(()=>kind);sharedGpu.drawProbe=tap('certificate');sharedGpu.anchorProbe=tap('variation')
       try{
        if(mode==='independent'){
         kind='independent'
         for(const snapshot of pixelSnapshots){const r=sharedFresh.integrate(renderer,snapshot,hierarchy,cf.cloudMap,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384},undefined,{...volume,sourceLayer:1});check(r.converged,'Independent batch solve failed')}
        }else for(const op of operations){
         if(op.kind==='anchor'){
          kind='anchor';const r=sharedFresh.integrate(renderer,op.snapshot,hierarchy,cf.cloudMap,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384},undefined,{...volume,sourceLayer:1})
          check(r.converged&&r.value.every((v,c)=>v===op.expected.value[c])&&r.errorBound.every((v,c)=>v===op.expected.errorBound[c]),'Batch anchor changed')
         }else{
          const r=sharedGpu.reuse(...op.args);check(r.converged===op.expected.converged&&r.value.every((v,c)=>v===op.expected.value[c])&&r.errorBound.every((v,c)=>v===op.expected.errorBound[c]),'Batch certificate changed')
         }
        }
       }finally{sharedFresh.drawProbe=undefined;sharedGpu.drawProbe=undefined;sharedGpu.anchorProbe=undefined}
       gl.flush();const measured=[],totals={}
       for(const entry of queries){
        while(!gl.getQueryParameter(entry.q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
        check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint batch GPU timer')
        const ms=gl.getQueryParameter(entry.q,gl.QUERY_RESULT)/1e6;measured.push({kind:entry.kind,ms});totals[entry.kind]=(totals[entry.kind]??0)+ms;gl.deleteQuery(entry.q)
       }
       batch.push({order,mode,width:32,height:32,repeatedRayPerDraw:true,logicalPixels:64,totals,totalMs:measured.reduce((s,p)=>s+p.ms,0),draws:measured})
      }
     }
    }
    spatialRows.push({north,anchorPixel:[747,419],anchorIntervals:anchor.intervals,accepted:pixels.filter(p=>p.reused).length,total:64,pixels,batch:sharedBatchTiming?batch:undefined,stripScheduling:{stripWidth,absoluteSolves,reusedPixels:64-absoluteSolves,certificateQueries,anchorVariationChecks,gpuRejections,gpu:!!sharedGpu,producerStats:sharedGpu?{...sharedGpu.stats}:undefined,strips}})
    rt.dispose();material.dispose();geometry.dispose()
   }
   reference.dispose()
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  const depthType=target.depthTexture.type,samples=target.samples
  if(sharedGpu){
   const extension=gl.getExtension('WEBGL_lose_context');check(extension,'Context loss test unavailable')
   const waitFor=name=>Promise.race([new Promise(resolve=>renderer.domElement.addEventListener(name,resolve,{once:true})),new Promise((_,reject)=>setTimeout(()=>reject(Error('Context event timed out: '+name)),15000))])
   if(!renderer.domElement.isConnected)document.body.appendChild(renderer.domElement)
   const lost=waitFor('webglcontextlost');extension.loseContext();const lostEvent=await lost;check(lostEvent.defaultPrevented,'Context loss did not allow restoration')
   await new Promise(resolve=>setTimeout(resolve,100))
   let refused=false;try{sharedGpu.reuse(...lastShareArgs)}catch(e){refused=String(e).includes('recreation')};check(refused,'Shared cache survived context loss');sharedGuardChecks++
   const restored=waitFor('webglcontextrestored');extension.restoreContext();await restored
   refused=false;try{sharedGpu.render(renderer)}catch(e){refused=String(e).includes('context')};check(refused,'Shared cache survived context restoration');sharedGuardChecks++
   check(gl.getError()===gl.NO_ERROR,'Error after context restoration')
  }
  certificate?.dispose();certificateFresh?.dispose();
  sharedGpu?.dispose();sharedFresh?.dispose();sharedProbeFresh?.dispose();sharedDifference?.dispose();sharedDelta?.dispose();gpu?.dispose();hierarchy.dispose();tiles.dispose();target.dispose();copyTarget.dispose();copy.dispose();quad.geometry.dispose();card.material.dispose();card.geometry.dispose();host.dispose()
  batch?.dispose();comparisonBatch?.dispose()
  return {certificateRows:pathCertificate?certificateRows:undefined,batchRows:batchCheck?batchRows:undefined,variation,globalRegularity,signedSource,nativeSources,depthType,samples,rows,sharedGuardChecks:gpuSharedCheck?sharedGuardChecks:undefined,spatialRows:spatialCheck?spatialRows:undefined,sharedTimings:sharedTiming?sharedTimings:undefined,gpuTiming:gpuTiming?{width:32,height:32,repeatedRay:true,samples:gpuTimes}:undefined}
 },{variation:process.env.LOCAL_VARIATION!=='0',globalRegularity:process.env.GLOBAL_REGULARITY||'',gpuCheck:process.env.GPU_CHECK==='1',gpuTiming:process.env.GPU_TIMING==='1',spatialCheck:process.env.SPATIAL_CHECK==='1',gpuSharedCheck:process.env.GPU_SHARED_CHECK==='1',sharedTiming:process.env.SHARED_TIMING==='1',sharedProgressive:process.env.SHARED_PROGRESSIVE==='1',sharedFullTransmission:process.env.SHARED_FULL_TRANSMISSION==='1',sharedRevalidate:process.env.SHARED_REVALIDATE==='1',sharedScalarRanges:process.env.SHARED_SCALAR_RANGES==='1',sharedBatchTiming:process.env.SHARED_BATCH_TIMING==='1',stripWidth,nativeSources:process.env.NATIVE_SOURCES==='1',signedSource:process.env.SIGNED_SOURCE==='1',batchCheck:process.env.BATCH_CHECK==='1',batchTiming:process.env.BATCH_TIMING==='1',batchCertificate:process.env.BATCH_CERTIFICATE==='1',clippedCloud:process.env.BATCH_CLIPPED_CLOUD==='1',batchPlan:process.env.BATCH_PLAN==='1',seedFree:process.env.BATCH_SEED_FREE==='1',historicalBaseline:historicalModules,anchorFraction,globalCapacity:Number(process.env.BATCH_GLOBAL||0),manualSource:process.env.BATCH_MANUAL_SOURCE==='1',compactPath:process.env.BATCH_COMPACT==='1',pathDistance,weightShift,pathCertificate:process.env.PATH_CERTIFICATE==='1',adaptiveCertificate:process.env.PATH_ADAPTIVE==='1',pathTiming:process.env.PATH_TIMING==='1',sharedCertificate:process.env.PATH_SHARED==='1',proposalBins,duplicateControl:process.env.PATH_DUPLICATE_CONTROL==='1',sharedOptics:process.env.PATH_SHARED_OPTICS==='1',inputsOnly:process.env.PATH_INPUTS_ONLY==='1',shaderSource:process.env.PATH_SHADER_SOURCE==='1',skipZero:process.env.PATH_SKIP_ZERO==='1',geometricVariation:process.env.PATH_GEOMETRIC_VARIATION==='1',skipEmptySource:process.env.PATH_SKIP_EMPTY_SOURCE==='1',coupledGeometry:process.env.PATH_COUPLED_GEOMETRY==='1'})
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({...result,errors}))
}finally{try{await browser.close()}finally{historicalBaseline?.dispose()}}
