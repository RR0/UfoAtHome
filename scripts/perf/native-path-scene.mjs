// Timing queries retain ordinary mirror scheduling; use aerial-camera-owner.mjs
// for controlled equal-mirror-load timings and GPU command counts.
// Full recorded 3D surfaces, before alpha blending and with ground adjacency.
// Native/disabled/8/32/128/256 interval comparisons use one frozen physical epoch.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874',directory=mkdtempSync('scripts/perf/.native-path-scene-')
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
  const result=await page.evaluate(async({adapter})=>{
   const T=await import('/scripts/perf/render-test-three.mjs'),r=scene.sceneRenderer,check=(v,m)=>{if(!v)throw Error(m)}
   r.suspend();r.renderOnce()
   const native=r.renderer.render.bind(r.renderer);let target,sourceCamera
   r.renderer.render=(s,c)=>{if(s===r.scene&&c===r.camera&&c.layers.mask===1&&!s.overrideMaterial){target=r.renderer.getRenderTarget();sourceCamera=c.clone();}return native(s,c)}
   const image=()=>{r.renderOnce();check(target,'No native scene target');const p=new Uint16Array(target.width*target.height*4);r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p);return p}
   const compare=(x,y)=>{let changed=0,alphaChanged=0,max=0,squared=0;for(let i=0;i<x.length;i++){if(i%4===3){if(x[i]!==y[i])alphaChanged++;continue}const a=T.DataUtils.fromHalfFloat(x[i]),b=T.DataUtils.fromHalfFloat(y[i]);check(Number.isFinite(a)&&Number.isFinite(b),'Nonfinite image');const d=Math.abs(a-b);if(d)changed++;max=Math.max(max,d);squared+=d*d}return {changed,alphaChanged,max,rmse:Math.sqrt(squared/(x.length*.75)),components:x.length}}
   image();const baseline=image();check(compare(baseline,image()).changed===0,'Unstable native scene')
   const visibility={posterHidden:scene.shadowRoot.querySelector('#scene-poster').hidden,referencesShown:r.areReferencesShown,canvasDisplay:getComputedStyle(r.renderer.domElement).display}
   check(visibility.posterHidden&&!visibility.referencesShown&&visibility.canvasDisplay!=='none','3D scene is covered')
   const {nativePathCorrectionTrial,validateNativePathTrial}=await import('/scripts/perf/native-path-correction-trial.mjs')
   const {cameraFroxelTrial}=await import('/scripts/perf/camera-froxel-trial.mjs')
   const referenceTrial=await nativePathCorrectionTrial(r,adapter)
   let field,qualityTrial,fieldTrial
   try{
    const reference=await validateNativePathTrial(r,referenceTrial,target,sourceCamera)
    const sourceTarget=r.scatteredSky.tables.directPaths,sourceHeight=sourceTarget.height/2,otherPixels=new Float32Array(sourceTarget.width*sourceHeight*4)
    r.renderer.readRenderTargetPixels(sourceTarget,0,referenceTrial.selected===1?sourceHeight:0,sourceTarget.width,sourceHeight,otherPixels)
    let otherSourceMax=0;for(let i=0;i<otherPixels.length;i++)if(i%4!==3){check(Number.isFinite(otherPixels[i]),'Nonfinite other source');otherSourceMax=Math.max(otherSourceMax,Math.abs(otherPixels[i]))}
    check(r.scatteredSky.tables.isAerialDirectCurrent(referenceTrial.source),'Source epoch changed during independent checks')
    check(reference.length>0,'Missing independent transport checks')
    referenceTrial.dispose()
    field=await cameraFroxelTrial(r,referenceTrial,{camera:sourceCamera})
    field.generate();check(field.valid,'No current froxel field')
    const qualityMode={value:0},qualityUniforms={...referenceTrial.uniforms,...field.uniforms,trialQualityMode:qualityMode}
    const qualityProvider=referenceTrial.provider.replace('bool aerialPathCorrection(', 'bool trialReferencePath(')+field.provider.replace('bool aerialPathCorrection(', 'bool trialFieldPath(')+`
    #if defined(USE_FOG) && !defined(FOG_EXP2)
    uniform int trialQualityMode;
    bool aerialPathCorrection(vec3 ray,out vec3 integral){integral=vec3(0.);if(trialQualityMode==0)return false;if(trialQualityMode==2)return trialFieldPath(ray,integral);return trialReferencePath(ray,integral);}
    #endif`
    qualityTrial=await nativePathCorrectionTrial(r,adapter,{provider:qualityProvider,uniforms:qualityUniforms,withCamera:field.withCamera,key:'froxel-quality-viewport-v1'})
    qualityTrial.attach(false);image();const currentNative=image();qualityTrial.attach(true)
    const pictures={}
    qualityMode.value=0;image();pictures.disabled=image()
    qualityMode.value=1;qualityUniforms.trialEnabled.value=true
    for(const n of [8,32,128,256]){qualityUniforms.trialSteps.value=n;image();pictures[n]=image()}
    qualityMode.value=2;image();pictures.field=image()
    const comparisons={physical256SameProgram:compare(pictures.disabled,pictures[256]),startupDrift:compare(baseline,currentNative),disabled:compare(currentNative,pictures.disabled),physical256:compare(currentNative,pictures[256]),convergence128:compare(pictures[128],pictures[256]),convergence32:compare(pictures[32],pictures[256]),convergence8:compare(pictures[8],pictures[256]),field:compare(pictures.field,pictures[256])}
    const improvement={improved:0,worsened:0,equal:0,maxWorsening:0}
    for(let i=0;i<baseline.length;i++)if(i%4!==3){const truth=T.DataUtils.fromHalfFloat(pictures[256][i]),old=Math.abs(T.DataUtils.fromHalfFloat(pictures.disabled[i])-truth),now=Math.abs(T.DataUtils.fromHalfFloat(pictures.field[i])-truth);if(now<old)improvement.improved++;else if(now>old){improvement.worsened++;improvement.maxWorsening=Math.max(improvement.maxWorsening,now-old)}else improvement.equal++}
    qualityTrial.dispose();qualityTrial=undefined
    fieldTrial=await nativePathCorrectionTrial(r,adapter,field)
    const gl=r.renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'No GPU timer')
    const timings=[]
    for(let round=0;round<18;round++){
     const pair={}
     for(const mode of round%2?['fieldFresh','fieldReuse','native']:['native','fieldReuse','fieldFresh']){
      fieldTrial.attach(mode!=='native');r.renderOnce()
      const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query)
      if(mode==='fieldFresh')field.generate()
      r.renderOnce();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
      const deadline=performance.now()+15000
      while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){check(performance.now()<deadline&&!gl.isContextLost(),'GPU timer did not finish');await new Promise(resolve=>setTimeout(resolve,5))}
      check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint timer');pair[mode]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query)
     }
     if(round>=4)timings.push(pair)
    }
    return {adapter,visibility,reference,otherSourceMax,sourceFov:sourceCamera.fov,selected:referenceTrial.selected,unsupported:referenceTrial.unsupported,comparisons,improvement,timings,field:{width:field.output.width,height:field.output.height,bytes:field.bytes},source:{width:target.width,height:target.height,samples:target.samples,glError:gl.getError()},fogThrough:r.scene.fog.color.through,terrain:!!r.terrainMesh}
   }finally{qualityTrial?.dispose();fieldTrial?.dispose();referenceTrial.dispose();field?.dispose();r.renderer.render=native}
  },{adapter:process.env.COMPOSITION||'native'})
  assert.deepEqual(errors,[]);assert.equal(result.source.glError,0,'WebGL error');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
