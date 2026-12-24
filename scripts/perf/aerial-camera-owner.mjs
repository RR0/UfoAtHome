// Native program ownership and refreshed fields on controlled moving 3D views.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874',directory=mkdtempSync('scripts/perf/.deferred-scene-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body style="margin:0"><rr0-scene style="display:block;width:1000px;height:563px"></rr0-scene></body>')
const timingBatch=Number(process.env.TIMING_BATCH||1)
if(!Number.isSafeInteger(timingBatch)||timingBatch<1||timingBatch>64)throw Error('Invalid timer batch')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:false})
 const rows=[]
 for(const demo of process.argv.slice(2)){
  const page=await browser.newPage({viewport:{width:1000,height:800},deviceScaleFactor:2}),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
  await page.evaluate(async demo=>{
   await import('/@vite/env');const {registerScene}=await import('/src/component/SceneElement.ts');registerScene()
   const s=window.scene=document.querySelector('rr0-scene');s.setAttribute('max-pixel-ratio','1.5');s.sceneRenderer.holdPixelRatio(1.5);s.sceneRenderer.setReferencesShown(false)
   await s.loadFromSrc('/demo-data/'+demo+'.json');s.showPoster(undefined);s.ufoElement.currentTime=8000
  },demo)
  console.error('Loading',demo)
  await page.waitForFunction(()=>scene.sceneRenderer.framesDrawn>0&&scene.sceneRenderer.sceneSettled()&&!scene.sceneRenderer.railwayPreparing,undefined,{timeout:120000}).catch(async e=>{console.error(await page.evaluate(()=>{const r=scene.sceneRenderer;return{frames:r.framesDrawn,settled:r.sceneSettled(),railway:r.railwayPreparing,terrain:!!r.terrainMesh,lost:r.renderer.getContext().isContextLost()}}));throw e})
  console.error('Loaded',demo)
  await page.waitForTimeout(2000)
  const result=await page.evaluate(async({identity,copied,sourceBasis,prefetchSource,normalization,timingBatch,fieldWidth,fieldHeight,fieldDepth,depthInterpolation,cloudFilter,partition})=>{
   const T=await import('/scripts/perf/render-test-three.mjs'),r=scene.sceneRenderer,check=(v,m)=>{if(!v)throw Error(m)}
   const {AerialUniformTransmission}=await import('/src/render3d/AerialUniformTransmission.ts')
   const {AerialDirectDarkness}=await import('/src/render3d/AerialDirectDarkness.ts')
   const {nativePathCorrectionTrial}=await import('/scripts/perf/native-path-correction-trial.mjs')
   const {cameraFroxelTrial}=await import('/scripts/perf/camera-froxel-trial.mjs')
   const visibility={posterHidden:scene.shadowRoot.querySelector('#scene-poster').hidden,referencesShown:r.areReferencesShown,canvasDisplay:getComputedStyle(r.renderer.domElement).display}
   check(visibility.posterHidden&&!visibility.referencesShown&&visibility.canvasDisplay!=='none','3D scene is covered')
   r.suspend();r.renderOnce()
   const render=r.renderer.render,draw=render.bind(r.renderer);let target,sourceCamera,nestedDraw
   r.renderer.render=(s,c)=>{if(s===r.scene&&c===r.camera&&c.layers.mask===1&&!s.overrideMaterial){target=r.renderer.getRenderTarget();sourceCamera=c.clone();nestedDraw?.()}return draw(s,c)}
   const image=()=>{r.renderOnce();const p=new Uint16Array(target.width*target.height*4);r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p);return p}
   const diff=(a,b)=>{let changed=0,alpha=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i]){changed++;if(i%4===3)alpha++}return{changed,alpha,components:a.length}}
   image()
   if(sourceBasis&&!copied)throw Error('Basis source diagnostic requires owned material copies')
   const reference=await nativePathCorrectionTrial(r,'native',{sourceBasis,prefetchSource,cloudFilter,partition});reference.detach()
   const companionAllocatedByCandidate=!!r.scatteredSky.tables.directPaths
   if(sourceBasis)check(!companionAllocatedByCandidate,'Basis field allocated a companion')
   const proof=new AerialUniformTransmission(r.renderer),darkProof=new AerialDirectDarkness(r.renderer)
   const field=await cameraFroxelTrial(r,reference,{camera:sourceCamera,normalization,width:fieldWidth,height:fieldHeight,depth:fieldDepth,depthInterpolation})
   let state='pending',darkState='pending',ready=false,enabled=true,forceInvalid=false,generations=0,owner
   const beforeView=view=>{
    ready=false
    if(forceInvalid)return
    if(identity){state='identity';ready=true;return}
    const c=r.scene.fog.color,fade=r.shadowSource===r.solarTransmission?r.sunThrough:r.shadowSource===r.lunarTransmission?r.moonThrough:undefined
    if(fade===undefined)return
    state=proof.poll(c.cloudMap,r.cloudShadows.revision,c.through,fade)
    if(state!=='varying'||!reference.refresh())return
    const basis=r.scatteredSky.tables.aerialSourceBasis(c.volume.texture)
    if(!basis){darkState='pending';return}
    darkState=darkProof.poll(basis,reference.selected===1?2:1)
    if(darkState==='dark'&&field.updateCamera(view)){field.generate();generations++;ready=true}
   }
   const withCamera=identity?((view,target,draw)=>{const previous=field.uniforms.fieldEnabled.value;field.uniforms.fieldEnabled.value=!!target;try{return draw()}finally{field.uniforms.fieldEnabled.value=previous}}):field.withCamera
   const current=()=>enabled&&ready&&(identity||field.valid&&reference.isCurrent())
   if(copied){
    const {nativeViewProgramTrial}=await import('/scripts/perf/native-view-program-trial.mjs'),{aerialCorrectionShader}=await import('/src/render3d/AerialComposition.ts')
    owner=nativeViewProgramTrial(r,{...field,withCamera,beforeView,isCurrent:()=>current()&&field.uniforms.fieldEnabled.value,shader:identity?undefined:(shader=>aerialCorrectionShader(shader).replace('void main() {',field.provider+'\nvoid main() {'))})
   }else owner=await nativePathCorrectionTrial(r,'native',{...field,withCamera,nativeIdentity:identity,key:identity?'native-identity-view-v1':field.key,nativeProgramFallback:true,beforeView,isCurrent:current})
   const originalPosition=r.camera.position.clone(),originalQuaternion=r.camera.quaternion.clone(),poses=[],epochChecks=[]
   try{
    const gl=r.renderer.getContext(),deadline=performance.now()+5000
    // Let an initial uniform proof complete without blocking on GPU work.
    image();gl.flush()
    while(state==='pending'||state==='varying'&&darkState==='pending'){check(performance.now()<deadline,'Uniform proof timeout');await new Promise(resolve=>setTimeout(resolve,2));image()}
    if(sourceBasis&&state==='varying'){
     check(field.valid,'Initial field unavailable for epoch checks')
     const c=r.scene.fog.color
     const changed=(name,object,key,value)=>{
      const old=object[key];object[key]=value
      try{check(!field.valid,'Stale '+name+' accepted');epochChecks.push(name)}finally{object[key]=old}
      check(field.valid,'Restored '+name+' rejected')
     }
     changed('exposure',c.volume,'scale',c.volume.scale*1.1)
     changed('extinction',r.scene.fog,'near',r.scene.fog.near*1.1)
     changed('haze',r.scene.fog,'far',r.scene.fog.far*1.1)
     changed('cloud revision',r.cloudShadows,'mapRevision',r.cloudShadows.revision+1)
     const changedMap=new T.Texture();try{changed('cloud map',c,'cloudMap',changedMap)}finally{changedMap.dispose()}
     changed('cloud origin',c.eye,'x',c.eye.x+1)
     changed('cloud projection',c.projection,'z',c.projection.z+1)
     changed('source weight',c,'through',c.through+.01)
     changed('volume height',c.replaced,'w',c.replaced.w+1)
     changed('source fade',r,reference.selected===1?'sunThrough':'moonThrough',reference.uniforms.trialFade.value+.01)
     const table=r.scatteredSky.tables,original=reference.source
     const setPhase=delta=>table.aerialTexture((original.sunAzimuthRad+delta)*180/Math.PI,original.moonAzimuthRad*180/Math.PI,original.sunScale,original.moonScale)
     setPhase(.01)
     check(!field.valid,'Changed phase accepted')
     check(reference.refresh()&&!field.valid,'Refreshing descriptor revived old integration')
     check(field.updateCamera(sourceCamera),'Changed phase update failed');field.generate();check(field.valid,'Changed phase regeneration rejected')
     setPhase(0)
     check(!field.valid&&reference.refresh()&&!field.valid,'Restoring phase revived wrong integration')
     check(field.updateCamera(sourceCamera),'Restored phase update failed');field.generate();check(field.valid,'Restored phase regeneration rejected')
     epochChecks.push('phase invalidation, descriptor refresh and regeneration')
     // Conservatively advance the raw epoch with identical texels: the first
     // draw must reject the old proof, even when the physical image is unchanged.
     owner.attach(false);image();const beforeEpoch=image()
     table.aerialRevision++
     owner.attach(true);const pendingEpoch=image()
     check(darkState==='pending'&&!ready,'Old darkness proof accepted for new raw epoch')
     check(diff(beforeEpoch,pendingEpoch).changed===0,'Pending darkness epoch changed native image')
     gl.flush();const epochDeadline=performance.now()+5000
     while(darkState==='pending'){check(performance.now()<epochDeadline,'Raw darkness epoch timeout');await new Promise(resolve=>setTimeout(resolve,2));image()}
     check(darkState==='dark'&&ready,'New raw epoch did not recover')
     epochChecks.push('raw epoch invalidates darkness proof, exact native pending draw, async recovery')
    }
    for(const [x,z,yaw] of [[0,0,0],[0,0,.2],[0,0,-.2],[4,0,0],[-4,3,.1],[0,0,0]]){
     r.camera.position.copy(originalPosition).add(new T.Vector3(x,0,z));r.camera.quaternion.copy(originalQuaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw));r.camera.updateMatrixWorld(true)
     owner.attach(false);image();const native=image()
     enabled=true;owner.attach(true);image();const candidate=image(),active=diff(native,candidate)
     check(active.alpha===0,'Alpha changed')
     if(!ready||state==='uniform'||identity)check(active.changed===0,JSON.stringify({message:'Inactive correction changed native scene',active,x,z,yaw}))
     const eye=field.uniforms.fieldEye.value.toArray();if(ready&&!identity)check(eye.every((v,i)=>v===r.camera.position.toArray()[i]),'Stale field eye')
     forceInvalid=true;image();const invalid=image();forceInvalid=false
     const rejected=diff(native,invalid);check(rejected.changed===0,JSON.stringify({message:'Invalid owner changed native scene',rejected}))
     poses.push({translation:[x,0,z],yaw,state,active,rejected,eye,generations,cloudRevision:r.cloudShadows.revision})
    }
    enabled=true;owner.attach(true);image();const beforeNested=image()
    const nestedTarget=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType}),nestedCamera=sourceCamera.clone();nestedCamera.rotateY(.1);nestedCamera.updateMatrixWorld(true)
    let nestedCalls=0,nestedActive=false
    nestedDraw=()=>{
     const before=[];r.scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.fog)before.push([m,m.onBeforeCompile,m.customProgramCacheKey])})
     nestedActive ||= field.uniforms.fieldEnabled.value&&ready
     const previous=r.renderer.getRenderTarget()
     try{r.renderer.setRenderTarget(nestedTarget);r.renderer.clear();r.renderer.render(r.scene,nestedCamera)}finally{r.renderer.setRenderTarget(previous)}
     check(before.every(([m,hook,key])=>m.onBeforeCompile===hook&&m.customProgramCacheKey===key),'Nested camera did not restore outer material program')
     nestedCalls++
    }
    image();const afterNested=image();nestedDraw=undefined;nestedTarget.dispose()
    const nestedComparison=diff(beforeNested,afterNested);check(nestedComparison.changed===0,'Nested camera changed main image')
    // A different camera must use exactly the native program, irrespective of
    // the main field's readiness. Read its own actual RGBA16F render target.
    const offscreen=target.clone();offscreen.samples=0;const camera=sourceCamera.clone();camera.rotateY(.1);camera.updateMatrixWorld(true)
    const other=()=>{const previous=r.renderer.getRenderTarget();try{r.renderer.setRenderTarget(offscreen);r.renderer.clear();r.renderer.render(r.scene,camera);const p=new Uint16Array(offscreen.width*offscreen.height*4);r.renderer.readRenderTargetPixels(offscreen,0,0,offscreen.width,offscreen.height,p);return p}finally{r.renderer.setRenderTarget(previous)}}
    owner.attach(false);other();const nativeOther=other();owner.attach(true);other();const activeOther=other(),otherComparison=diff(nativeOther,activeOther);offscreen.dispose();check(otherComparison.changed===0,'Other-camera program changed')
    const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2'),timings=[];check(extension,'GPU timer unavailable')
    const calls=['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced','bindFramebuffer','readPixels','getBufferSubData','compileShader','linkProgram'],originals={},mirrorAt=r.mirrors.drawnAtMs
    let counted
    for(const name of calls){originals[name]=gl[name];gl[name]=function(...args){if(counted)counted[name]=(counted[name]??0)+1;return originals[name].apply(this,args)}}
    const sameMirrorFrame=()=>{r.mirrors.drawnAtMs=-Infinity;r.renderOnce()}
    try{
    for(let round=0;round<18;round++){
     const pair={}
     for(const mode of round%2?['owned','native']:['native','owned']){
      owner.attach(mode==='owned');sameMirrorFrame()
      const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query)
      counted={};const started=performance.now();for(let i=0;i<timingBatch;i++)sameMirrorFrame();pair[mode+'Cpu']=(performance.now()-started)/timingBatch;pair[mode+'Calls']=counted;counted=undefined
      gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush();const until=performance.now()+15000
      while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){check(performance.now()<until&&!gl.isContextLost(),'GPU timer timeout');await new Promise(resolve=>setTimeout(resolve,5))}
      check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint timer');pair[mode]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6/timingBatch;gl.deleteQuery(query)
     }
     if(round>=4)timings.push(pair)
    }
    }finally{for(const name of calls)gl[name]=originals[name];r.mirrors.drawnAtMs=mirrorAt}
    const glError=gl.getError();check(glError===0,'WebGL error '+glError)
    const copies=copied?owner.copies:undefined,ownedPrograms=copied?owner.programs().size:undefined;owner.dispose()
    return {fieldGrid:field.grid,depthInterpolation,cloudFilter,partition,normalization,timingBatch,otherSourceProof:darkState,epochChecks,prefetchSource,sourceBasis,companionAllocatedByCandidate,copied,copies,ownedPrograms,identity,visibility,poses,otherComparison,nestedComparison,nestedCalls,nestedActive,timings,mirrorProtocol:'Refresh on every timed and warm-up frame in both modes',generations,source:{width:target.width,height:target.height,samples:target.samples},fieldBytes:field.bytes,glError,readbacks:'Diagnostic image/reference checks only; both uniformity and other-source classification use asynchronous occlusion queries'}
   }finally{owner.dispose();field.dispose();reference.dispose();proof.dispose();darkProof.dispose();r.camera.position.copy(originalPosition);r.camera.quaternion.copy(originalQuaternion);r.camera.updateMatrixWorld(true);r.renderer.render=render}
  },{identity:process.env.NATIVE_IDENTITY==='1',copied:process.env.OWNER_COPIES==='1',sourceBasis:process.env.SOURCE_BASIS==='1',prefetchSource:process.env.SOURCE_PREFETCH==='1',normalization:process.env.FIELD_NORMALIZATION||'distance',timingBatch,fieldWidth:Number(process.env.FIELD_WIDTH||32),fieldHeight:Number(process.env.FIELD_HEIGHT||18),fieldDepth:Number(process.env.FIELD_DEPTH||16),depthInterpolation:process.env.CUBIC_DEPTH==='1'?'monotone':'linear',cloudFilter:process.env.CLOUD_FILTER||'native',partition:process.env.FIELD_PARTITION||'uniform'})
  assert.deepEqual(errors,[]);assert.equal(result.glError,0,'WebGL error');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
