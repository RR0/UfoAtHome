// Full recorded geometry: invisible requests and first visible use preserve RGB.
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
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
  await page.evaluate(async demo=>{
   await import('/@vite/env');const {registerScene}=await import('/src/component/SceneElement.ts');registerScene()
   const s=window.scene=document.querySelector('rr0-scene');s.setAttribute('max-pixel-ratio','1.5');s.sceneRenderer.holdPixelRatio(1.5);s.sceneRenderer.setReferencesShown(false)
   await s.loadFromSrc('/demo-data/'+demo+'.json');s.showPoster(undefined);s.ufoElement.currentTime=8000
  },demo)
  await page.waitForFunction(()=>scene.sceneRenderer.framesDrawn>0&&scene.sceneRenderer.sceneSettled()&&!scene.sceneRenderer.railwayPreparing,undefined,{timeout:120000})
  await page.waitForTimeout(2000)
  const result=await page.evaluate(async({bench,burst})=>{
   const r=scene.sceneRenderer,c=r.scene.fog.color,t=r.scatteredSky.tables,check=(v,m)=>{if(!v)throw Error(m)}
   const visibility={posterHidden:scene.shadowRoot.querySelector('#scene-poster').hidden,referencesShown:r.areReferencesShown,canvasDisplay:getComputedStyle(r.renderer.domElement).display}
   check(visibility.posterHidden&&!visibility.referencesShown&&visibility.canvasDisplay!=='none','3D scene is covered')
   r.suspend();r.renderOnce()
   const actualThrough=c.through,light=t.pathsMaterial.uniforms.uSunMoon.value.clone(),a=[light.x*180/Math.PI,light.y*180/Math.PI,light.z,light.w],b=[a[0]+37,a[1]+61,a[2],a[3]]
   const native=r.renderer.render.bind(r.renderer);let target
   r.renderer.render=(s,camera)=>{if(s===r.scene&&camera===r.camera&&camera.layers.mask===1&&!s.overrideMaterial)target=r.renderer.getRenderTarget();return native(s,camera)}
   const image=()=>{r.renderOnce();check(target,'No main linear target');const p=new Uint16Array(target.width*target.height*4);r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p);return p}
   const compare=(name,x,y)=>{let components=0,maxHalfBits=0;for(let i=0;i<x.length;i++){if(x[i]!==y[i])components++;maxHalfBits=Math.max(maxHalfBits,Math.abs(x[i]-y[i]))}check(components===0,JSON.stringify({name,components,maxHalfBits}));return {name,componentsChecked:x.length,changed:components}}
   const rows=[]
   try{
    r.scatteredSky.setAerialNeeded(true);t.aerialTexture(...a)
    image();const repeat=image();rows.push(compare('unchanged-repeat',repeat,image()))
    const testThrough=actualThrough===0?.5:actualThrough
    c.through=testThrough;t.aerialTexture(...b);image();const expected=image()
    t.aerialTexture(...a);image();const old=image()
    let changed=0;for(let i=0;i<old.length;i++)if(i%4!==3&&old[i]!==expected[i])changed++
    check(changed>0,'Vacuous first-visible-use test')
    c.through=0;const masked=image()
    t.aerialTexture(...b,true);check(t.pendingAerial,'No deferred request');r.scatteredSky.setAerialNeeded(true)
    rows.push(compare('zero-weight-volume-invisible',masked,image()))
    c.through=testThrough;rows.push(compare('first-visible-use',expected,image()))
    c.through=actualThrough;t.aerialTexture(...a)
    const timings=[]
    if(bench){
     const gl=r.renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'No GPU timer')
     const measure=async draw=>{const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query);draw();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush();while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5));check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint scene timer');const ms=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query);return ms}
     let step=0
     const request=defer=>{t.aerialTexture(a[0]+(++step)*1e-5,a[1],a[2],a[3],defer);if(defer)t.preservePendingAerial()}
     if(burst){
      const queries=[]
      const submit=(pair,name,draw)=>{const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query);draw();gl.endQuery(extension.TIME_ELAPSED_EXT);queries.push({pair,name,query})}
      for(let round=0;round<36;round++){
       const pair={}
       for(const mode of round%2?['candidate','eager']:['eager','candidate']){
        const defer=mode==='candidate'&&actualThrough===0
        submit(pair,mode+'Request',()=>request(defer))
        submit(pair,mode+'Frame',()=>{request(defer);r.renderOnce()})
       }
       if(round>=6)timings.push(pair)
      }
      gl.flush()
      for(const {pair,name,query}of queries){while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5));pair[name]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query)}
      check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint scene burst timer')
     }else for(let round=0;round<36;round++){
      const pair={}
      for(const mode of round%2?['candidate','eager']:['eager','candidate']){
       const defer=mode==='candidate'&&actualThrough===0
       pair[mode+'Request']=await measure(()=>request(defer))
       pair[mode+'Frame']=await measure(()=>{request(defer);r.renderOnce()})
      }
      if(round>=6)timings.push(pair)
     }
    }
    return {visibility,timings,width:target.width,height:target.height,samples:target.samples,actualThrough,testThrough,visibleSourceChanges:changed,rows,terrain:!!r.terrainMesh}
   }finally{c.through=actualThrough;t.aerialTexture(...a);r.renderer.render=native}
  },{bench:process.env.BENCH==='1',burst:process.env.BURST==='1'})
  assert.deepEqual(errors,[]);rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
