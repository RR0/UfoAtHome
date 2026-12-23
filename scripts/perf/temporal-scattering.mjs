// CPU delta-certificate reference over actual Float32 depth, physical atlas and cloud maps.
// Readbacks, dense references and absolute verification solves are diagnostic only.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/temporal-scattering-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/temporal-scattering-harness')
 const result=await page.evaluate(async()=>{
  await import('/@vite/env')
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {SceneRenderer}=await import('/src/render3d/SceneRenderer.ts')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const {LayeredCloudSystem}=await import('/src/render3d/LayeredCloudSystem.ts')
  const {DEFAULT_WEATHER}=await import('/src/engine/model/Weather.ts')
  const {BoundedAtmosphereReference}=await import('/scripts/perf/bounded-atmosphere-reference.ts')
  const {cumulativeScattering}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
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
   {name:'source-step',north:.2,x:.23,z:.23,scale:1.001},{name:'large-cloud-change',north:400,x:.23,z:.23,scale:1.001}]
  const rows=[];let previous,history
  for(const frame of frames){
   const through=prepare(frame.north),cf=host.scene.fog.color,v={...volume,scale:volume.scale*frame.scale}
   camera.position.set(frame.x,0,frame.z);camera.updateMatrixWorld(true)
   renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(copyTarget);renderer.render(copyScene,copyCamera)
   const raw=new Float32Array(4);renderer.readRenderTargetPixels(copyTarget,0,0,1,1,raw)
   const end=new T.Vector3().fromArray(raw),reference=new BoundedAtmosphereReference(renderer,cf.cloudMap)
   const current=reference.snapshot(end,camera.position,cf.eye,cf.projection,v,1,through,rAir,rHaze)
   const tolerance=cumulativeScattering(current.path,1).map(c=>1e-8+1e-4*c)
   // The certificate is evaluated BEFORE the absolute solve used only for verification.
   const result=previous?updateScatteringHistory(previous,current,history,tolerance,32):undefined
   const fresh=reference.integrate(end,camera.position,cf.eye,cf.projection,v,1,through,rAir,rHaze,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384})
   if(result?.reused)history={value:result.value,errorBound:result.errorBound};else history=scatteringHistory(fresh)
   const error=history.value.map((x,c)=>Math.abs(x-fresh.denseReference.value[c]))
   check(error.every((e,c)=>e<=history.errorBound[c]+fresh.denseReference.difference[c]*2),JSON.stringify({frame,result,history,error,fresh}))
   check(history.errorBound.every((v,c)=>v<=tolerance[c]),'Accepted confidence exceeds current tolerance')
   rows.push({name:frame.name,depth:raw[3],reused:result?.reused??false,reason:result?.reason??'anchor',deltaIntervals:result?.intervals??0,kernelIntervals:result?.kernelIntervals??0,freshIntervals:fresh.intervals,error,errorBound:history.errorBound,tolerance})
   previous=current;reference.dispose()
  }
  check(rows.find(r=>r.name==='still').reused,'Unchanged path not reused')
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  const depthType=target.depthTexture.type,samples=target.samples
  target.dispose();copyTarget.dispose();copy.dispose();quad.geometry.dispose();card.material.dispose();card.geometry.dispose();host.dispose()
  return {depthType,samples,rows}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
