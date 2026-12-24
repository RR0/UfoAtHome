// Native GLSL with separately owned main-view materials/programs; exact images and equal commands.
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
  const result=await page.evaluate(async()=>{
   const T=await import('/scripts/perf/render-test-three.mjs'),{nativeViewProgramTrial}=await import('/scripts/perf/native-view-program-trial.mjs'),r=scene.sceneRenderer,check=(v,m)=>{if(!v)throw Error(m)}
   const visibility={posterHidden:scene.shadowRoot.querySelector('#scene-poster').hidden,referencesShown:r.areReferencesShown,canvasDisplay:getComputedStyle(r.renderer.domElement).display}
   check(visibility.posterHidden&&!visibility.referencesShown&&visibility.canvasDisplay!=='none','3D scene covered')
   r.suspend();r.renderOnce()
   const originalRender=r.renderer.render,draw=originalRender.bind(r.renderer);let target,sourceCamera,nestedDraw
   r.renderer.render=(s,c)=>{if(s===r.scene&&c===r.camera&&c.layers.mask===1&&!s.overrideMaterial){target=r.renderer.getRenderTarget();sourceCamera=c.clone();nestedDraw?.()}return draw(s,c)}
   const image=()=>{r.mirrors.drawnAtMs=-Infinity;r.renderOnce();const p=new Uint16Array(target.width*target.height*4);r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p);return p}
   const compare=(a,b)=>{let changed=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])changed++;check(changed===0,'Native image changed '+changed);return{changed,components:a.length}}
   image();const owner=nativeViewProgramTrial(r),poses=[],position=r.camera.position.clone(),quaternion=r.camera.quaternion.clone()
   try{
    for(const [x,z,yaw] of [[0,0,0],[0,0,.2],[0,0,-.2],[4,0,0],[-4,3,.1],[0,0,0]]){
     r.camera.position.copy(position).add(new T.Vector3(x,0,z));r.camera.quaternion.copy(quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw));r.camera.updateMatrixWorld(true)
     owner.attach(false);image();const native=image();owner.attach(true);image();poses.push({translation:[x,0,z],yaw,comparison:compare(native,image())})
    }
    check(owner.copies>0&&owner.programs().size>0,'Copy-program trial never activated')
    image();const beforeNested=image(),nestedTarget=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType}),nestedCamera=sourceCamera.clone();nestedCamera.rotateY(.1);nestedCamera.updateMatrixWorld(true)
    let nestedCalls=0
    nestedDraw=()=>{const previous=r.renderer.getRenderTarget();try{r.renderer.setRenderTarget(nestedTarget);r.renderer.clear();r.renderer.render(r.scene,nestedCamera)}finally{r.renderer.setRenderTarget(previous)}nestedCalls++}
    image();const nestedComparison=compare(beforeNested,image());nestedDraw=undefined;nestedTarget.dispose()
    const otherTarget=target.clone();otherTarget.samples=0
    const other=()=>{const previous=r.renderer.getRenderTarget();try{r.renderer.setRenderTarget(otherTarget);r.renderer.clear();r.renderer.render(r.scene,nestedCamera);const p=new Uint16Array(otherTarget.width*otherTarget.height*4);r.renderer.readRenderTargetPixels(otherTarget,0,0,otherTarget.width,otherTarget.height,p);return p}finally{r.renderer.setRenderTarget(previous)}}
    owner.attach(false);other();const nativeOther=other();owner.attach(true);other();const otherComparison=compare(nativeOther,other());otherTarget.dispose()
    const gl=r.renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2'),timings=[],calls=['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced','bindFramebuffer','readPixels','getBufferSubData','compileShader','linkProgram'],originals={}
    let counted
    for(const name of calls){originals[name]=gl[name];gl[name]=function(...args){if(counted){counted[name]=(counted[name]??0)+1;let vertices;if(name==='drawElements')vertices=args[1];if(name==='drawArrays')vertices=args[2];if(name==='drawArraysInstanced')vertices=args[2]*args[3];if(name==='drawElementsInstanced')vertices=args[1]*args[4];if(vertices!==undefined)counted.vertices=(counted.vertices??0)+vertices}return originals[name].apply(this,args)}}
    const frame=()=>{r.mirrors.drawnAtMs=-Infinity;r.renderOnce()}
    try{
     for(let round=0;round<24;round++){
      const pair={}
      for(const mode of round%2?['owned','native']:['native','owned']){
       owner.attach(mode==='owned');frame();const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query)
       counted={};const started=performance.now();frame();pair[mode+'Cpu']=performance.now()-started;pair[mode+'Calls']=counted;counted=undefined;gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush();const until=performance.now()+15000
       while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){check(performance.now()<until&&!gl.isContextLost(),'GPU timer timeout');await new Promise(resolve=>setTimeout(resolve,5))}
       check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint timer');pair[mode]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query)
      }
      if(round>=4){check(JSON.stringify(pair.nativeCalls)===JSON.stringify(pair.ownedCalls),'Draw workloads differ');check(!pair.ownedCalls.compileShader&&!pair.nativeCalls.compileShader,'Late shader compile');timings.push(pair)}
     }
    }finally{for(const name of calls)gl[name]=originals[name]}
    const copies=owner.copies,ownedPrograms=owner.programs(),allPrograms=r.renderer.info.programs.length;owner.dispose();const afterDispose=r.renderer.info.programs.length
    check(afterDispose===allPrograms-ownedPrograms.size,'Owned programs leaked or native programs released')
    const glError=gl.getError();check(glError===0,'WebGL error '+glError)
    return{visibility,poses,nestedComparison,nestedCalls,otherComparison,timings,copies,programs:{all:allPrograms,owned:ownedPrograms.size,afterDispose},source:{width:target.width,height:target.height,samples:target.samples},glError}
   }finally{owner.dispose();r.camera.position.copy(position);r.camera.quaternion.copy(quaternion);r.camera.updateMatrixWorld(true);r.renderer.render=originalRender}
  })
  assert.deepEqual(errors,[]);assert.equal(result.glError,0,'WebGL error');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
