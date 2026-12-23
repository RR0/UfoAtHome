// CPU delta-certificate reference over actual Float32 depth, physical atlas and cloud maps.
// Readbacks, dense references and absolute verification solves are diagnostic only.
import assert from 'node:assert/strict'
if(process.env.GPU_TIMING==='1'&&process.env.GPU_CHECK!=='1')throw Error('GPU_TIMING requires GPU_CHECK=1')
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/temporal-scattering-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/temporal-scattering-harness')
 const result=await page.evaluate(async({gpuCheck,gpuTiming,signedSource})=>{
  await import('/@vite/env')
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {SceneRenderer}=await import('/src/render3d/SceneRenderer.ts')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const {LayeredCloudSystem}=await import('/src/render3d/LayeredCloudSystem.ts')
  const {DEFAULT_WEATHER}=await import('/src/engine/model/Weather.ts')
  const {BoundedAtmosphereReference}=await import('/scripts/perf/bounded-atmosphere-reference.ts')
  const {CloudFieldDifference}=await import('/scripts/perf/cloud-field-difference.ts')
  const {CloudFieldBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const {GpuTemporalHistoryReference}=await import('/scripts/perf/gpu-temporal-history-reference.ts')
  const {GpuKernelHistoryReference}=await import('/scripts/perf/gpu-kernel-history-reference.ts')
  const {GpuBoundedAtmosphereReference}=await import('/scripts/perf/gpu-bounded-atmosphere-reference.ts')
  const {cumulativeScattering,sameScatteringKernel}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
  const {scatteringHistory,updateScatteringHistory}=await import('/src/engine/atmosphere/TemporalScattering.ts')
  const trial=await import('/scripts/perf/atmosphere-history-volume.ts'),original=await import('/src/render3d/AerialVolume.ts')
  const host=new SceneRenderer(document.createElement('canvas')),renderer=host.renderer,gl=renderer.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  check(renderer.capabilities.reversedDepthBuffer,'Requires reversed depth')
  const tables=host.scatteredSky.tables
  tables.paths.dispose();tables.paths=new T.WebGLRenderTarget(trial.pathWidth,trial.pathHeight,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
  tables.pathsMaterial.fragmentShader=tables.pathsMaterial.fragmentShader.replace(original.pathFragment,trial.pathFragment);tables.pathsMaterial.needsUpdate=true
  const clouds=new LayeredCloudSystem(new T.Group(),700,'volume');host.layeredClouds=clouds
  const disc=host.shadowSource=host.solarTransmission
  const prepare=north=>{
   clouds.update({...DEFAULT_WEATHER,cloudLayers:[{id:'test',type:'cumulus',baseM:1000,thicknessM:650,coverage:0,sizeM:1400,density:1,instances:[{id:'mass',eastM:0,northM:north,widthM:520,depthM:520,baseM:1000,thicknessM:650,rotationDeg:0,density:2}]}]},120)
   const through=disc.update(new T.Vector3(0,1,0),.00465,dir=>clouds.transmissionAt(dir))
   host.camera.position.set(0,0,0);host.shadowsDirty=true;host.aerialFog();host.prepareCloudShadows();return Math.fround(through)
  }
  prepare(0)
  const sky=host.scatteredSky,air=new AerialPerspective(.14)
  tables.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.14}));tables.advance(1000);tables.renderSkyViews(120,90,-60)
  sky.adaptFromViews(await tables.readSkyView('sun'),await tables.readSkyView('moon'),{altitudeM:120,sun:{altitudeDeg:90,azimuthDeg:0,magnitude:-26.74},moon:{altitudeDeg:-60,azimuthDeg:0,magnitude:100}})
  const volume=sky.ambientColours.volume,ext=air.extinctionAt(120)
  const rAir=new T.Vector3().fromArray(air.rayleigh.map(v=>v/air.rayleigh[1]*ext.rayleigh)),rHaze=new T.Vector3().fromArray(air.aerosol.map(v=>v/air.aerosol[1]*ext.aerosol))
  const width=1500,height=844,camera=new T.PerspectiveCamera(20,width/height,.1,100000);DepthBuffer.camera(camera,true)
  const scene=new T.Scene(),card=new T.Mesh(new T.PlaneGeometry(20000,20000),new T.MeshBasicMaterial({color:0,fog:false}));card.position.z=-1600;scene.add(card)
  const target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:4});DepthBuffer.target(target,true,true)
  const copyTarget=new T.WebGLRenderTarget(1,1,{type:T.FloatType,depthBuffer:false}),copyScene=new T.Scene(),copyCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const copy=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{depthMap:{value:target.depthTexture},inverse:{value:camera.projectionMatrixInverse},world:{value:camera.matrixWorld},eye:{value:camera.position}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D depthMap;uniform mat4 inverse,world;uniform vec3 eye;void main(){float d=texelFetch(depthMap,ivec2(750,422),0).r;vec4 p=inverse*vec4((vec2(750,422)+.5)/vec2(1500.,844.)*2.-1.,d,1.);gl_FragColor=vec4((world*vec4(p.xyz/p.w,1.)).xyz-eye,d);}`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),copy);copyScene.add(quad)
  const frames=[{name:'anchor',north:0,x:0,z:0,scale:1},{name:'still',north:0,x:0,z:0,scale:1},
   {name:'cloud-step',north:.1,x:0,z:0,scale:1},{name:'cloud-step',north:.2,x:0,z:0,scale:1},
   {name:'view-camera-x',north:.2,x:.23,z:0,scale:1},{name:'view-camera-z',north:.2,x:.23,z:.23,scale:1},
   {name:'source-step',north:.2,x:.23,z:.23,scale:1.001},{name:'source-step-again',north:.2,x:.23,z:.23,scale:1.002},{name:'large-cloud-change',north:400,x:.23,z:.23,scale:1.002}]
  const gpuGeneral=gpuCheck?new GpuTemporalHistoryReference(gpuTiming?32:1,signedSource):undefined,oldHierarchy=gpuCheck?new CloudFieldBounds():undefined
  const gpuKernel=gpuCheck?new GpuKernelHistoryReference(signedSource):undefined
  const gpuFresh=gpuCheck?new GpuBoundedAtmosphereReference(8192,false,1,signedSource):undefined,gpuDelta=gpuCheck?new GpuBoundedAtmosphereReference(64,true,1,signedSource):undefined
  const hierarchy=gpuCheck?new CloudFieldBounds():undefined,deltaHierarchy=gpuCheck?new CloudFieldBounds(true):undefined,difference=gpuCheck?new CloudFieldDifference():undefined
  const previousMap=gpuCheck?new T.WebGLRenderTarget(97,97,{format:T.RedFormat,type:T.HalfFloatType,depthBuffer:false}):undefined
  const mapCopy=gpuCheck?new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uMap:{value:null}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D uMap;void main(){gl_FragColor=vec4(texelFetch(uMap,ivec2(gl_FragCoord.xy),0).r);}'}):undefined
  const mapScene=new T.Scene();if(mapCopy)mapScene.add(new T.Mesh(new T.PlaneGeometry(2,2),mapCopy))
  const rows=[],gpuTimes=[];let previous,history,gpuHistory
  for(const frame of frames){
   const through=prepare(frame.north),cf=host.scene.fog.color,v={...volume,scale:volume.scale*frame.scale}
   camera.position.set(frame.x,0,frame.z);camera.updateMatrixWorld(true)
   renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(copyTarget);renderer.render(copyScene,copyCamera)
   const raw=new Float32Array(4);renderer.readRenderTargetPixels(copyTarget,0,0,1,1,raw)
   const end=new T.Vector3().fromArray(raw),reference=new BoundedAtmosphereReference(renderer,cf.cloudMap,signedSource?"signed":"clamped")
   const current=reference.snapshot(end,camera.position,cf.eye,cf.projection,v,1,through,rAir,rHaze)
   const tolerance=cumulativeScattering(current.path,1).map(c=>1e-8+1e-4*Math.abs(c))
   // The certificate is evaluated BEFORE the absolute solve used only for verification.
   const result=previous?updateScatteringHistory(previous,current,history,tolerance,32):undefined
   let gpuResult,gpuReused=false,gpuAttempt,gpuKernelAttempt,gpuExpiredAttempt,gpuShapeSmall,gpuShapeLarge,gpuGeneralAttempt,gpuMotionProbes
   if(gpuCheck){
    const samePoint=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z
    const sameMapping=previous&&samePoint(previous.ray,current.ray)&&['eye','mapEye','projection'].every(k=>samePoint(previous.grid[k],current.grid[k]))
    if(previous&&gpuHistory&&sameMapping){
     difference.update(renderer,previousMap.texture,cf.cloudMap);deltaHierarchy.update(renderer,difference.target.texture)
     const weight=(current.path.sourceWeight??current.path.throughAtEye)-(previous.path.sourceWeight??previous.path.throughAtEye)
     const signed={...current,grid:{...current.grid,domain:[-1,1],throughAtEye:current.grid.throughAtEye-previous.grid.throughAtEye},path:{...current.path,transmissionDomain:[-1,1],throughAtEye:current.grid.throughAtEye-previous.grid.throughAtEye,sourceWeight:weight}}
     const available=tolerance.map((v,c)=>Math.min(v-gpuHistory.errorBound[c],v*.25))
     if(sameScatteringKernel(previous.path,current.path)&&available.every(v=>v>0))gpuAttempt=gpuDelta.integrate(renderer,signed,deltaHierarchy,difference.target.texture,{absolute:available,relative:0,maxIntervals:32},{...gpuHistory,tolerance})
     if(gpuAttempt?.converged){gpuResult=gpuAttempt;gpuReused=true}
     if(!gpuResult){
      hierarchy.update(renderer,cf.cloudMap);gpuKernelAttempt=gpuKernel.reuse(renderer,previous,current,hierarchy,cf.cloudMap,deltaHierarchy,difference.target.texture,gpuHistory,tolerance)
      if(gpuKernelAttempt.converged){
       gpuExpiredAttempt=gpuKernel.reuse(renderer,previous,current,hierarchy,cf.cloudMap,deltaHierarchy,difference.target.texture,{value:gpuHistory.value,errorBound:[1,1,1]},tolerance)
       check(!gpuExpiredAttempt.converged&&gpuExpiredAttempt.rejection===3&&gpuExpiredAttempt.value.every(v=>v===0),'Expired kernel confidence was reset')
       if(frame.name==='source-step'){
        const shaped=factor=>({...current,path:{...current.path,sourceNodes:current.path.sourceNodes.map((node,i)=>node.map(v=>Math.fround(v*(i===2?factor:1))))}})
        const small=shaped(1.000001),large=shaped(1.1)
        gpuShapeSmall=gpuKernel.reuse(renderer,previous,small,hierarchy,cf.cloudMap,deltaHierarchy,difference.target.texture,gpuHistory,tolerance)
        gpuShapeLarge=gpuKernel.reuse(renderer,previous,large,hierarchy,cf.cloudMap,deltaHierarchy,difference.target.texture,gpuHistory,tolerance)
        check(gpuShapeSmall.converged&&!gpuShapeLarge.converged,'Nonuniform kernel transport gate failed')
        const count=131072,dense=[0,0,0];let last=[0,0,0]
        for(let i=1;i<=count;i++){const c=cumulativeScattering(small.path,i/count),t=current.field.at((i-.5)/count)-current.path.throughAtEye;for(let ch=0;ch<3;ch++)dense[ch]+=t*(c[ch]-last[ch]);last=c}
        check(gpuShapeSmall.value.every((v,c)=>Math.abs(v-dense[c])<=gpuShapeSmall.errorBound[c]),'Nonuniform kernel error outside bound')
       }
       gpuResult=gpuKernelAttempt;gpuReused=true
      }
     }
    }
    if(previous&&gpuHistory&&!gpuResult&&(!sameMapping||gpuKernelAttempt?.rejection===1)){
     difference.update(renderer,previousMap.texture,cf.cloudMap);deltaHierarchy.update(renderer,difference.target.texture);oldHierarchy.update(renderer,previousMap.texture);hierarchy.update(renderer,cf.cloudMap)
     gpuGeneralAttempt=gpuGeneral.reuse(renderer,previous,current,oldHierarchy,previousMap.texture,hierarchy,cf.cloudMap,deltaHierarchy,difference.target.texture,gpuHistory,tolerance)
     if(gpuGeneralAttempt.converged){gpuResult=gpuGeneralAttempt;gpuReused=true}
     if(gpuTiming&&frame.name==='view-camera-x'){
      const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
      for(let round=0;round<36;round++){
       const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);gpuGeneral.render(renderer);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
       while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
       check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint GPU timer')
       if(round>=6)gpuTimes.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
      }
     }
     if(frame.name==='view-camera-z'){
      // Independent trajectory probes: do not replace the live chain's history
      // or use their fresh anchor to authorize that chain's reuse decision.
      const anchor=gpuFresh.integrate(renderer,previous,oldHierarchy,previousMap.texture,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384});check(anchor.converged,'Independent motion anchor failed')
      const saved=camera.position.clone();gpuMotionProbes=[]
      for(const factor of [1,.1,.01]){
       camera.position.set(previous.grid.eye.x+(current.grid.eye.x-previous.grid.eye.x)*factor,previous.grid.eye.y+(current.grid.eye.y-previous.grid.eye.y)*factor,previous.grid.eye.z+(current.grid.eye.z-previous.grid.eye.z)*factor);camera.updateMatrixWorld(true)
       renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(copyTarget);renderer.render(copyScene,copyCamera)
       const sample=new Float32Array(4);renderer.readRenderTargetPixels(copyTarget,0,0,1,1,sample)
       const ray=new T.Vector3().fromArray(sample),snapshot=reference.snapshot(ray,camera.position,cf.eye,cf.projection,v,1,through,rAir,rHaze),tol=cumulativeScattering(snapshot.path,1).map(c=>1e-8+1e-4*Math.abs(c))
       const update=gpuGeneral.reuse(renderer,previous,snapshot,oldHierarchy,previousMap.texture,hierarchy,cf.cloudMap,deltaHierarchy,difference.target.texture,anchor,tol)
       if(update.converged){const dense=reference.integrate(ray,camera.position,cf.eye,cf.projection,v,1,through,rAir,rHaze,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384});check(update.errorBound.every((e,c)=>e<=tol[c])&&update.value.every((x,c)=>Math.abs(x-dense.denseReference.value[c])<=update.errorBound[c]+dense.denseReference.difference[c]*2),'Independent motion confidence failed')}
       gpuMotionProbes.push({factor,...update})
      }
      camera.position.copy(saved);camera.updateMatrixWorld(true)
      check(gpuMotionProbes.some(p=>p.converged),JSON.stringify({message:'No independent depth-motion probe reused history',anchor,probes:gpuMotionProbes}))
     }

    }
    if(!gpuResult){hierarchy.update(renderer,cf.cloudMap);gpuResult=gpuFresh.integrate(renderer,current,hierarchy,cf.cloudMap,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384});check(gpuResult.converged,JSON.stringify({frame,gpuResult}))}
    gpuHistory={value:gpuResult.value,errorBound:gpuResult.errorBound}
    mapCopy.uniforms.uMap.value=cf.cloudMap;renderer.setRenderTarget(previousMap);renderer.render(mapScene,copyCamera)
   }
   const fresh=reference.integrate(end,camera.position,cf.eye,cf.projection,v,1,through,rAir,rHaze,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384})
   if(result?.reused)history={value:result.value,errorBound:result.errorBound};else history=scatteringHistory(fresh)
   const error=history.value.map((x,c)=>Math.abs(x-fresh.denseReference.value[c]))
   check(error.every((e,c)=>e<=history.errorBound[c]+fresh.denseReference.difference[c]*2),JSON.stringify({frame,result,history,error,fresh}))
   check(history.errorBound.every((v,c)=>v<=tolerance[c]),'Accepted confidence exceeds current tolerance')
   if(gpuResult)check(gpuResult.errorBound.every((v,c)=>v<=tolerance[c]),'GPU history exceeded current error budget')
   if(gpuResult)check(gpuResult.value.every((v,c)=>Math.abs(v-fresh.denseReference.value[c])<=gpuResult.errorBound[c]+fresh.denseReference.difference[c]*2),JSON.stringify({frame,gpuResult,reference:fresh.denseReference}))
   rows.push({gpuReused,gpuResult,gpuAttempt,gpuKernelAttempt,gpuExpiredAttempt,gpuShapeSmall,gpuShapeLarge,gpuGeneralAttempt,gpuMotionProbes,name:frame.name,depth:raw[3],reused:result?.reused??false,reason:result?.reason??'anchor',deltaIntervals:result?.intervals??0,kernelIntervals:result?.kernelIntervals??0,freshIntervals:fresh.intervals,error,errorBound:history.errorBound,tolerance})
   previous=current;reference.dispose()
  }
  check(rows.find(r=>r.name==='still').reused,'Unchanged path not reused')
  if(gpuCheck)check(!rows.find(r=>r.name==='large-cloud-change').gpuKernelAttempt.converged,'Kernel history ignored changed cloud map')
  if(gpuCheck)check(rows.find(r=>r.name==='view-camera-x').gpuReused&&rows.find(r=>r.name==='view-camera-x').gpuGeneralAttempt.intervals<=32,'GPU moving-camera history not reused within budget')
  if(gpuCheck)check(rows.find(r=>r.name==='source-step').gpuReused,'GPU source history not reused')
  if(gpuCheck)check(rows.filter(r=>r.name==='still'||r.name==='cloud-step').every(r=>r.gpuReused),'GPU small-step history not reused')
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  const depthType=target.depthTexture.type,samples=target.samples
  gpuGeneral?.dispose();oldHierarchy?.dispose();gpuKernel?.dispose();gpuFresh?.dispose();gpuDelta?.dispose();hierarchy?.dispose();deltaHierarchy?.dispose();difference?.dispose();previousMap?.dispose();mapCopy?.dispose();mapScene.children.forEach(o=>o.geometry?.dispose());
  target.dispose();copyTarget.dispose();copy.dispose();quad.geometry.dispose();card.material.dispose();card.geometry.dispose();host.dispose()
  return {depthType,samples,rows,gpuTiming:gpuTiming?{width:32,height:32,repeatedRay:true,samples:gpuTimes}:undefined}
 },{gpuCheck:process.env.GPU_CHECK==='1',gpuTiming:process.env.GPU_TIMING==='1',signedSource:process.env.SIGNED_SOURCE==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
