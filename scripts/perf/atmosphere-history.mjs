// Diagnostic only. With Vite running, use the browser environment of reversed-depth.mjs.
// This does not install temporal atmosphere correction in the application.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('GL_INVALID')||m.type()==='error')errors.push(m.text())})
 await page.route('**/atmosphere-history-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/atmosphere-history-harness')
 const {rows:results,device,viewIsolation}=await page.evaluate(async({fastKernel,fastOptics,boundedReference})=>{
  await import('/@vite/env')
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {AtmosphereHistoryTrial}=await import('/scripts/perf/atmosphere-history-trial.ts')
  const trialVolume=await import('/scripts/perf/atmosphere-history-volume.ts')
  const originalVolume=await import('/src/render3d/AerialVolume.ts')
  const {SceneRenderer}=await import('/src/render3d/SceneRenderer.ts')
  const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const {LayeredCloudSystem}=await import('/src/render3d/LayeredCloudSystem.ts')
  const {DEFAULT_WEATHER}=await import('/src/engine/model/Weather.ts')
  const host=new SceneRenderer(document.createElement('canvas'))
  const renderer=host.renderer
  const context=renderer.getContext(), debug=context.getExtension('WEBGL_debug_renderer_info')
  const device={browser:navigator.userAgent,gpu:debug&&context.getParameter(debug.UNMASKED_RENDERER_WEBGL),floatDepthSamples:Array.from(context.getInternalformatParameter(context.RENDERBUFFER,context.DEPTH_COMPONENT32F,context.SAMPLES))}
  if(!renderer.capabilities.reversedDepthBuffer)throw Error('Requires reversed Float32 depth')
  const sky=host.scatteredSky,tables=sky.tables
  // A diagnostic direct-light atlas, leaving runtime tables and sampling unchanged.
  tables.paths.dispose()
  tables.paths=new T.WebGLRenderTarget(trialVolume.pathWidth,trialVolume.pathHeight,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
  tables.pathsMaterial.fragmentShader=tables.pathsMaterial.fragmentShader.replace(originalVolume.pathFragment,trialVolume.pathFragment)
  tables.pathsMaterial.needsUpdate=true
  const clouds=new LayeredCloudSystem(new T.Group(),700,'volume')
  clouds.update({...DEFAULT_WEATHER,cloudLayers:[{id:'test',type:'cumulus',baseM:1000,thicknessM:650,coverage:0,sizeM:1400,density:1,instances:[{id:'mass',eastM:0,northM:0,widthM:520,depthM:520,baseM:1000,thicknessM:650,rotationDeg:0,density:2}]}]},120)
  host.layeredClouds=clouds
  const disc=host.shadowSource=host.solarTransmission
  const through=disc.update(new T.Vector3(0,1,0),.00465,dir=>clouds.transmissionAt(dir))
  host.camera.position.set(0,0,0);host.shadowsDirty=true;host.aerialFog();host.prepareCloudShadows()
  const cf=host.scene.fog.color
  const air=new AerialPerspective(.14)
  tables.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.14}));tables.advance(1000)
  const sun={altitudeDeg:90,azimuthDeg:0,magnitude:-26.74},moon={altitudeDeg:-60,azimuthDeg:0,magnitude:100}
  tables.renderSkyViews(120,90,-60)
  sky.adaptFromViews(await tables.readSkyView('sun'),await tables.readSkyView('moon'),{altitudeM:120,sun,moon})
  const volume=sky.ambientColours.volume
  if(!volume)throw Error('Missing volume')
  const ext=air.extinctionAt(120)
  const rAir=new T.Vector3().fromArray(air.rayleigh.map(v=>v/air.rayleigh[1]*ext.rayleigh))
  const rHaze=new T.Vector3().fromArray(air.aerosol.map(v=>v/air.aerosol[1]*ext.aerosol))
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,.1,100000)
  const card=new T.Mesh(new T.PlaneGeometry(20000,20000),new T.MeshBasicMaterial({color:0,fog:false}))
  scene.add(card)
  const mapEyeAtStart=cf.eye.clone()
  const {BoundedAtmosphereReference}=await import('/scripts/perf/bounded-atmosphere-reference.ts')
  const bounded=boundedReference?new BoundedAtmosphereReference(renderer,cf.cloudMap):undefined
  const rows=[]
  const front=new T.Mesh(new T.PlaneGeometry(20000,20000),new T.MeshBasicMaterial({color:0,fog:false,transparent:true,opacity:.5,depthWrite:false}))
  front.position.z=-800;front.visible=false;scene.add(front)
  for(const geometryMode of [0,1]) for(const size of (geometryMode===0?[1,33]:[33])) {
   const target=new T.WebGLRenderTarget(size,size,{type:T.FloatType,samples:4})
   DepthBuffer.target(target,true,true)
   const origin=new T.Vector3(),pixels=new Float32Array(size*size*4)
   const centre=((size>>1)*size+(size>>1))*4
   let activeThrough=through,key='stable'
   const sample=(pass,debug=false)=>{
    renderer.setRenderTarget(target);renderer.render(scene,camera)
    pass.material.uniforms.uDebug.value=debug
    pass.render(renderer,target,camera,volume,cf.cloudMap,cf.eye,cf.projection,1,activeThrough,rAir,rHaze,key,origin)
    const h=pass.historyFor(camera,target),current=h.targets[h.step%2]
    renderer.readRenderTargetPixels(current,0,0,size,size,pixels)
    return Array.from(pixels.subarray(centre,centre+4))
   }
   for(const mode of ['still','camera-translation','camera-turn','origin-shift','one-cm-depth-change','ten-cm-depth-change','disocclusion','lighting-change','lighting-epoch','tilted-plane','transparent-layer']) {
    const pass=new AtmosphereHistoryTrial(),debugPass=new AtmosphereHistoryTrial(),reference=new AtmosphereHistoryTrial()
    for(const trial of [pass,debugPass,reference]){trial.material.uniforms.uGeometryMode.value=geometryMode;trial.material.uniforms.uFastKernel.value=fastKernel;trial.fastOptics=fastOptics}
    reference.fastOptics=false
    reference.material.uniforms.uForceFresh.value=true
    reference.material.uniforms.uFreshSteps.value=1024
    camera.position.set(0,0,0);camera.lookAt(0,0,-1600);card.position.set(0,0,-1600);card.quaternion.identity();origin.set(0,0,0)
    activeThrough=through;key='stable';front.visible=false;cf.eye.copy(mapEyeAtStart)
    if(mode==='tilted-plane')card.rotation.y=.35
    for(let i=0;i<16;i++){sample(pass);sample(debugPass)}
    if(mode==='camera-translation')camera.position.x=.01
    if(mode==='camera-turn')camera.lookAt(.01,0,-1600)
    if(mode==='origin-shift'){card.position.z+=.01;camera.position.z+=.01;cf.eye.z+=.01;origin.z+=.01}
    if(mode==='one-cm-depth-change')card.position.z=-1599.99
    if(mode==='ten-cm-depth-change')card.position.z=-1599.9
    if(mode==='disocclusion')card.position.z=-1200
    if(mode==='lighting-change'||mode==='lighting-epoch')activeThrough=1
    if(mode==='lighting-epoch')key='changed-illumination'
    if(mode==='transparent-layer')front.visible=true
    const value=sample(pass)
    let ref=sample(reference)
    if(mode==='transparent-layer'){
      card.visible=false;front.material.depthWrite=true
      const frontRef=sample(reference)
      ref=ref.map((v,i)=>i<3?.5*(v+frontRef[i]):v)
      card.visible=true;front.material.depthWrite=false
    }
    let referenceConvergence
    if(geometryMode===0&&size===1&&['still','lighting-change','lighting-epoch'].includes(mode)){
      const estimates=[ref]
      for(const steps of [2048,4096]){
        reference.material.uniforms.uFreshSteps.value=steps
        reference.historyFor(camera,target).step=0
        estimates.push(sample(reference))
      }
      const finest=estimates[2]
      referenceConvergence={steps:[1024,2048,4096],relativeDifferences:estimates.slice(0,2).map(p=>Math.hypot(...p.slice(0,3).map((v,c)=>v-finest[c]))/Math.max(1e-10,Math.hypot(...finest.slice(0,3))))}
    }
    let boundedResult
    if(bounded&&geometryMode===1&&mode!=='transparent-layer'){
      const direction=new T.Vector3(0,0,-1).transformDirection(camera.matrixWorld)
      const normal=new T.Vector3(0,0,1).applyQuaternion(card.quaternion)
      const distance=new T.Vector3().subVectors(card.position,camera.position).dot(normal)/direction.dot(normal)
      boundedResult=bounded.integrate(direction.multiplyScalar(distance),camera.position,cf.eye,cf.projection,volume,1,activeThrough,rAir,rHaze)
      boundedResult.referenceError=boundedResult.value.map((x,c)=>Math.abs(x-ref[c]))
    }
    const diagnostic=sample(debugPass,true)
    let accepted=0
    for(let i=0;i<pixels.length;i+=4)accepted+=pixels[i]>.5?1:0
    const error=Math.hypot(...value.slice(0,3).map((v,c)=>v-ref[c]))/Math.max(1e-10,Math.hypot(...ref.slice(0,3)))
    rows.push({geometryMode,size,mode,accepted:diagnostic[0],acceptedFraction:accepted/(size*size),cloudIntervalsEvaluated:diagnostic[2],distance:diagnostic[3],relativeCorrectionError:error,boundedResult,referenceConvergence,value:value.slice(0,3),reference:ref.slice(0,3)})
    pass.dispose();debugPass.dispose();reference.dispose()
   }
   target.depthTexture.dispose();target.dispose()
  }
  const isolated=new AtmosphereHistoryTrial(),one=new T.WebGLRenderTarget(4,4,{type:T.FloatType,samples:4}),two=new T.WebGLRenderTarget(2,2,{type:T.FloatType,samples:4})
  for(const t of [one,two])DepthBuffer.target(t,true,true)
  camera.position.set(0,0,0);camera.lookAt(0,0,-1600);card.position.set(0,0,-1600);card.quaternion.identity();front.visible=false;cf.eye.copy(mapEyeAtStart)
  const drawView=t=>{
    renderer.setRenderTarget(t);renderer.render(scene,camera)
    isolated.render(renderer,t,camera,volume,cf.cloudMap,cf.eye,cf.projection,1,through,rAir,rHaze,'same-inputs')
    return isolated.historyFor(camera,t)
  }
  const first=drawView(one),second=drawView(two),again=drawView(one)
  if(first!==again||first===second||again.step!==2||isolated.stats.allocations!==2||isolated.stats.sizeResets!==0)throw Error('History mixed distinct render targets')
  one.setSize(8,8)
  const resized=drawView(one)
  if(resized===first||isolated.historyFor(camera,two)!==second||isolated.stats.sizeResets!==1)throw Error('Resize invalidated another view')
  const retained=drawView(two),retainedPixel=new Float32Array(4)
  renderer.readRenderTargetPixels(retained.targets[retained.step%2],0,0,1,1,retainedPixel)
  if(retained!==second||retained.step!==2||!Array.from(retainedPixel).every(Number.isFinite)||retainedPixel[3]<=0)throw Error('Retained view lost its GPU data')
  one.dispose()
  if(isolated.historyFor(camera,one)!==undefined||isolated.historyFor(camera,two)!==second)throw Error('Disposed view kept its history')
  const viewIsolation={allocations:isolated.stats.allocations,sizeResets:isolated.stats.sizeResets,retainedOtherView:true}
  isolated.dispose();two.dispose()
  bounded?.dispose();front.geometry.dispose();front.material.dispose();card.geometry.dispose();card.material.dispose();host.dispose()
  const gl=renderer.getContext()
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
  return {rows,device,viewIsolation}
 },{fastKernel:process.env.HISTORY_FAST_KERNEL!=="0",fastOptics:process.env.HISTORY_FAST_OPTICS!=="0",boundedReference:process.env.BOUND_REFERENCE==="1"})
 assert.deepEqual(errors,[])
 for(const row of results) {
  if(row.geometryMode===1&&['camera-translation','camera-turn'].includes(row.mode))assert.equal(row.accepted,1,JSON.stringify(row))
  if(row.geometryMode===1&&row.mode==='tilted-plane')assert.equal(row.accepted,0,JSON.stringify(row))
  if(row.mode==='transparent-layer'){assert.equal(row.accepted,1,JSON.stringify(row));assert.ok(row.relativeCorrectionError>.1,JSON.stringify(row))}
  if(row.boundedResult){
    const b=row.boundedResult
    assert.ok(b.converged,JSON.stringify(row))
    assert.ok(b.quadratureError.every((e,c)=>e<=b.errorBound[c]+4*b.denseReference.difference[c]+1e-10),JSON.stringify(row))
  }
  if(row.referenceConvergence)assert.ok(row.referenceConvergence.relativeDifferences.every(e=>e<.01),JSON.stringify(row))
  assert.ok(Number.isFinite(row.relativeCorrectionError),JSON.stringify(row))
  if(['still','origin-shift'].includes(row.mode))assert.equal(row.accepted,1,JSON.stringify(row))
  if(['one-cm-depth-change','ten-cm-depth-change','disocclusion','lighting-change','lighting-epoch'].includes(row.mode))assert.equal(row.accepted,0,JSON.stringify(row))
 }
 console.log(JSON.stringify({device,viewIsolation,results,errors}))
} finally {await browser.close()}
