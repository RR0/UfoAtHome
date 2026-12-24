// Timing queries retain ordinary mirror scheduling; use aerial-camera-owner.mjs
// for controlled equal-mirror-load timings and GPU command counts.
// Frozen visible 3D geometry: paired full-frame native/shared-field GPU timings.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874',directory=mkdtempSync('scripts/perf/.deferred-scene-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body style="margin:0"><rr0-scene style="display:block;width:1000px;height:563px"></rr0-scene></body>')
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
  const result=await page.evaluate(async({adapter})=>{
   const r=scene.sceneRenderer,c=r.scene.fog.color,t=r.scatteredSky.tables,check=(v,m)=>{if(!v)throw Error(m)}
   const visibility={posterHidden:scene.shadowRoot.querySelector('#scene-poster').hidden,referencesShown:r.areReferencesShown,canvasDisplay:getComputedStyle(r.renderer.domElement).display}
   check(visibility.posterHidden&&!visibility.referencesShown&&visibility.canvasDisplay!=='none','3D scene is covered')
   r.suspend();r.renderOnce()
   const native=r.renderer.render.bind(r.renderer);let target,sourceCamera
   r.renderer.render=(s,camera)=>{if(s===r.scene&&camera===r.camera&&camera.layers.mask===1&&!s.overrideMaterial){target=r.renderer.getRenderTarget();sourceCamera=camera.clone();}return native(s,camera)}
   const image=()=>{r.renderOnce();const p=new Uint16Array(target.width*target.height*4);r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p);return p}
   const diff=(a,b)=>{let changed=0,alpha=0,max=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i]){changed++;if(i%4===3)alpha++}max=Math.max(max,Math.abs(a[i]-b[i]))}return{changed,alpha,max}}
   image();const baseline=image()
   const {nativePathCorrectionTrial}=await import('/scripts/perf/native-path-correction-trial.mjs')
   const {cameraFroxelTrial}=await import('/scripts/perf/camera-froxel-trial.mjs')
   const ref=await nativePathCorrectionTrial(r);ref.dispose()
   const field=await cameraFroxelTrial(r,ref,{camera:sourceCamera});field.generate()
   const candidate=await nativePathCorrectionTrial(r,adapter,field)
   try{
    candidate.attach(false);image();const currentNative=image()
    candidate.attach(true);image();const active=image()
    candidate.attach(false);image();const nativeAfter=image()
    const nativeStability=diff(currentNative,nativeAfter);check(nativeStability.changed===0,'Native scene changed during comparison')
    const gl=r.renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2'),timings=[]
    check(extension,'No GPU timer')
    for(let round=0;round<36;round++){
     const pair={}
     for(const mode of round%2?['fieldFresh','fieldReuse','native']:['native','fieldReuse','fieldFresh']){
      candidate.attach(mode!=='native');r.renderOnce()
      const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query)
      const start=performance.now();if(mode==='fieldFresh')field.generate();r.renderOnce();pair[mode+'Cpu']=performance.now()-start
      gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush();const deadline=performance.now()+15000
      while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){check(performance.now()<deadline&&!gl.isContextLost(),'GPU timer did not finish');await new Promise(resolve=>setTimeout(resolve,5))}
      check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint timer');pair[mode]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query)
     }
     if(round>=6)timings.push(pair)
    }
    return {adapter,visibility,startupDrift:diff(baseline,currentNative),nativeStability,active:diff(currentNative,active),timings,source:{width:target.width,height:target.height,samples:target.samples,fov:sourceCamera.fov},fieldBytes:field.bytes,glError:gl.getError()}
   }finally{candidate.dispose();field.dispose();r.renderer.render=native}

  },{adapter:process.env.COMPOSITION||'native'})
  assert.deepEqual(errors,[]);assert.equal(result.glError,0,'WebGL error');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
