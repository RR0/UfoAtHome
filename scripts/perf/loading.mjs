// Sequential real-scene startup and next-recording prefetch comparisons.
// ROOTS=/perf-out/startup-before/src,/src RUNS=2 DELAY_MS=100 OUTPUT=/tmp/loading.json
// Baseline trees must contain the same recording assets. No effects are disabled.
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874'
const roots=(process.env.ROOTS||'/src').split(',')
const runs=Number(process.env.RUNS||2),delay=Number(process.env.DELAY_MS||0),seconds=Number(process.env.SECONDS_PLAYED||6)
const demos=process.argv.slice(2)
if(!demos.length||!Number.isFinite(delay)||delay<0||!Number.isInteger(runs)||runs<1||!Number.isFinite(seconds)||seconds<=0)throw Error('Supply recording names and valid measurement settings')
const output=process.env.OUTPUT||'/tmp/rr0-loading.json',directory=mkdtempSync('scripts/perf/.loading-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body style="margin:0"></body>')
mkdirSync(output+'.images',{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:false})
 const rows=[]
 for(let run=0;run<runs;run++)for(const root of run%2?[...roots].reverse():roots){
  const context=await browser.newContext({viewport:{width:1000,height:800},deviceScaleFactor:2}),page=await context.newPage(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('requestfailed',request=>console.error('Request failed:',request.url(),request.failure()?.errorText))
  page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('404')){errors.push(message.text());console.error(message.text())}})
  if(delay)await page.route('**/demo-data/*',async route=>{
   const response=await route.fetch()
   await new Promise(resolve=>setTimeout(resolve,delay))
   await route.fulfill({response})
  })
  await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
  const result=await page.evaluate(async({root,demos,seconds,captureFirst})=>{
   const importStart=performance.now()
   await import('/@vite/env')
   const {registerSighting}=await import(root+'/component/SightingElement.ts');registerSighting()
   const importMs=performance.now()-importStart
   const constructedAt=performance.now()
   const stage=document.createElement('rr0-sighting');stage.setAttribute('no-poster','');stage.style.cssText='display:block;width:1000px;height:563px'
   document.body.append(stage);window.stage=stage
   const scene=stage.scene,r=scene.sceneRenderer,player=scene.ufoElement
   scene.setAttribute('max-pixel-ratio','1.5');r.holdPixelRatio(1.5);r.setReferencesShown(false)
   let released,firstMs,loadAt,draws=[]
   const hold=r.onFirstFrameHold
   r.onFirstFrameHold=held=>{hold(held);if(!held&&released){firstMs=performance.now()-loadAt;released();released=undefined}}
   let mainTarget
   const nativeRender=r.renderer.render.bind(r.renderer)
   r.renderer.render=(subject,camera)=>{if(subject===r.scene&&camera===r.camera&&camera.layers.mask===1&&!subject.overrideMaterial)mainTarget=r.renderer.getRenderTarget();return nativeRender(subject,camera)}
   const render=r.renderOnce.bind(r)
   r.renderOnce=(...args)=>{if(player.playbackState==='playing')draws.push(performance.now());return render(...args)}
   const rows=[]
   for(let index=0;index<demos.length;index++){
    const demo=demos[index],ready=new Promise(resolve=>{released=resolve})
    let timer
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('First image timeout: '+demo)),60000)})
    loadAt=performance.now()
    await stage.loadFromSrc('/demo-data/'+demo+'.json')
    const recordingMs=performance.now()-loadAt
    player.play()
    await Promise.race([ready,timeout]);clearTimeout(timer)
    const atRelease=player.currentTime,posterHidden=scene.shadowRoot.getElementById('scene-poster').hidden
    const canvasShown=getComputedStyle(r.renderer.domElement).display!=='none'
    const state={demo,recordingMs,firstMs,...(index===0&&{firstFromConstructionMs:loadAt-constructedAt+firstMs}),atRelease,posterHidden,canvasShown,referencesShown:r.areReferencesShown,terrain:!!r.terrainMesh,decor:r.decorObjects.length,width:r.renderer.domElement.width,height:r.renderer.domElement.height,ratio:r.renderer.getPixelRatio()}
    if(!posterHidden||!canvasShown||r.areReferencesShown||!r.terrainMesh)throw Error('Invalid real-scene control '+JSON.stringify(state))
    const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('')
    if(captureFirst){
     player.pause()
     if(!mainTarget)throw Error('No actual main scene target')
     const pixels=new Uint16Array(mainTarget.width*mainTarget.height*4),gl=r.renderer.getContext()
     gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
     r.renderer.readRenderTargetPixels(mainTarget,0,0,mainTarget.width,mainTarget.height,pixels)
     if(!pixels.some(value=>value!==0))throw Error('Empty main scene readback')
     state.mainLinearSha256=await digest(pixels)
    }
    const positions=r.terrainMesh.geometry.getAttribute('position').array
    state.recordingSha256=await digest(new TextEncoder().encode(JSON.stringify(stage.sightingData)))
    state.terrainSha256=await digest(new Uint8Array(positions.buffer,positions.byteOffset,positions.byteLength))
    if(captureFirst)player.play()
    draws=[]
    if(index+1<demos.length)stage.preloadFromSrc('/demo-data/'+demos[index+1]+'.json')
    const playingAt=performance.now()
    await new Promise(resolve=>setTimeout(resolve,seconds*1000))
    const elapsed=performance.now()-playingAt
    player.pause()
    const gaps=draws.slice(1).map((t,i)=>t-draws[i]).sort((a,b)=>a-b)
    rows.push({...state,submissionsPerSecond:draws.length*1000/elapsed,p95: gaps[Math.floor(gaps.length*.95)],max: gaps.at(-1),over50:gaps.filter(x=>x>50).length})
   }
   return {importMs,rows}
  },{root,demos,seconds,captureFirst:process.env.CAPTURE_FIRST==='1'})
  await page.screenshot({path:output+'.images/'+run+'-'+root.replaceAll('/','_')+'.png'})
  rows.push({run,root,...result,errors})
  writeFileSync(output,JSON.stringify({delayMs:delay,seconds,runs,rows},null,2))
  if(errors.length)throw Error('Invalid measurement: '+JSON.stringify(errors))
  console.log(JSON.stringify({run,root,rows:result.rows,errors}))
  await context.close()
 }
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
