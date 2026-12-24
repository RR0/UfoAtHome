// Timing queries retain ordinary mirror scheduling; use aerial-camera-owner.mjs
// for controlled equal-mirror-load timings and GPU command counts.
// Full recorded 3D surfaces, before alpha blending and with ground adjacency.
// Native/disabled/8/32/128/256 interval comparisons use one frozen physical epoch.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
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
  const result=await page.evaluate(async({adapter,visibleOutput,depthInterpolation,fieldWidth,fieldHeight,fieldDepth,stepProfiles,lookup,referenceMainOnly,highpSamplers,sourceBasis,prefetchSource,normalization,cloudFilter,partition,searchProbes,actualCandidate})=>{
   const T=await import('/scripts/perf/render-test-three.mjs'),r=scene.sceneRenderer,check=(v,m)=>{if(!v)throw Error(m)}
   r.suspend();r.renderOnce()
   const native=r.renderer.render.bind(r.renderer);let target,sourceCamera
   r.renderer.render=(s,c)=>{if(s===r.scene&&c===r.camera&&c.layers.mask===1&&!s.overrideMaterial){target=r.renderer.getRenderTarget();sourceCamera=c.clone();}return native(s,c)}
   let lastDisplay
   const displayGl=r.renderer.getContext(),displayCanvas=r.renderer.domElement
   const image=()=>{r.mirrors.drawnAtMs=-Infinity;r.renderOnce();if(visibleOutput){check(r.renderer.getRenderTarget()===null,'Final canvas not selected');lastDisplay=new Uint8Array(displayCanvas.width*displayCanvas.height*4);displayGl.readPixels(0,0,displayCanvas.width,displayCanvas.height,displayGl.RGBA,displayGl.UNSIGNED_BYTE,lastDisplay)}check(target,'No native scene target');const p=new Uint16Array(target.width*target.height*4);r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p);return p}
   const compare=(x,y)=>{let changed=0,alphaChanged=0,max=0,squared=0,overBudget=0,maxBudgetRatio=0;for(let i=0;i<x.length;i++){if(i%4===3){if(x[i]!==y[i])alphaChanged++;continue}const a=T.DataUtils.fromHalfFloat(x[i]),b=T.DataUtils.fromHalfFloat(y[i]);check(Number.isFinite(a)&&Number.isFinite(b),'Nonfinite image');const d=Math.abs(a-b),tolerance=2**-10*Math.abs(b)+1e-8;maxBudgetRatio=Math.max(maxBudgetRatio,d/tolerance);if(d>tolerance)overBudget++;if(d)changed++;max=Math.max(max,d);squared+=d*d}return {changed,alphaChanged,max,overBudget,maxBudgetRatio,rmse:Math.sqrt(squared/(x.length*.75)),components:x.length}}
   image();const baseline=image(),baselineDisplay=lastDisplay;check(compare(baseline,image()).changed===0,'Unstable native scene');if(visibleOutput)check(lastDisplay.every((v,i)=>v===baselineDisplay[i]),'Unstable final display')
   const visibility={posterHidden:scene.shadowRoot.querySelector('#scene-poster').hidden,referencesShown:r.areReferencesShown,canvasDisplay:getComputedStyle(r.renderer.domElement).display}
   check(visibility.posterHidden&&!visibility.referencesShown&&visibility.canvasDisplay!=='none','3D scene is covered')
   const {nativePathCorrectionTrial,validateNativePathTrial}=await import('/scripts/perf/native-path-correction-trial.mjs')
   const {cameraFroxelTrial}=await import('/scripts/perf/camera-froxel-trial.mjs')
   const referenceTrial=await nativePathCorrectionTrial(r,adapter,{cloudFilter})
   let field,qualityTrial,fieldTrial,fieldReference=referenceTrial
   try{
    const sourceTarget=r.scatteredSky.tables.directPaths,sourceHeight=sourceTarget.height/2,otherPixels=new Float32Array(sourceTarget.width*sourceHeight*4)
    r.renderer.readRenderTargetPixels(sourceTarget,0,referenceTrial.selected===1?sourceHeight:0,sourceTarget.width,sourceHeight,otherPixels)
    let otherSourceMax=0;for(let i=0;i<otherPixels.length;i++)if(i%4!==3){check(Number.isFinite(otherPixels[i]),'Nonfinite other source');otherSourceMax=Math.max(otherSourceMax,Math.abs(otherPixels[i]))}
    check(r.scatteredSky.tables.isAerialDirectCurrent(referenceTrial.source),'Source epoch changed during independent checks')
    referenceTrial.dispose()
    if(sourceBasis){fieldReference=await nativePathCorrectionTrial(r,adapter,{sourceBasis:true,prefetchSource,cloudFilter,partition});fieldReference.detach()}
    field=await cameraFroxelTrial(r,fieldReference,{camera:sourceCamera,depthInterpolation,width:fieldWidth,height:fieldHeight,depth:fieldDepth,lookup,highpSamplers,normalization})
    field.generate();check(field.valid,'No current froxel field')
    const reference=await validateNativePathTrial(r,referenceTrial,target,sourceCamera,field,searchProbes)
    check(reference.length>0,'Missing independent transport checks')
    const qualityMode={value:0},qualityUniforms={...referenceTrial.uniforms,...field.uniforms,trialQualityMode:qualityMode}
    const qualityProvider=referenceTrial.provider.replace('bool aerialPathCorrection(', 'bool trialReferencePath(')+field.provider.replace('bool aerialPathCorrection(', 'bool trialFieldPath(')+`
    #if defined(USE_FOG) && !defined(FOG_EXP2)
    uniform int trialQualityMode;
    bool aerialPathCorrection(vec3 ray,out vec3 integral){integral=vec3(0.);if(trialQualityMode==0)return false;if(trialQualityMode==2)return trialFieldPath(ray,integral);${referenceMainOnly?'if(!fieldEnabled)return false;':''}return trialReferencePath(ray,integral);}
    #endif`
    qualityTrial=await nativePathCorrectionTrial(r,adapter,{provider:qualityProvider,uniforms:qualityUniforms,withCamera:field.withCamera,key:'froxel-quality-viewport-v1-'+field.key+'-'+cloudFilter})
    qualityTrial.attach(false);image();const currentNative=image();qualityTrial.attach(true)
    const pictures={},displayPictures={},canvasPng={}
    const take=name=>{pictures[name]=image();if(visibleOutput){displayPictures[name]=lastDisplay;if(['disabled','field','256','actualField'].includes(String(name)))canvasPng[name]=displayCanvas.toDataURL('image/png')}}
    qualityMode.value=0;image();take('disabled')
    qualityMode.value=1;qualityUniforms.trialEnabled.value=true
    for(const n of [8,32,128,256]){qualityUniforms.trialSteps.value=n;image();take(n)}
    qualityMode.value=2;image();take('field')
    const stepProfileNames=[]
    if(stepProfiles)for(const n of [64,128,256]){field.generate(n);image();take('field'+n);stepProfileNames.push('field'+n)}
    const comparisons={physical256SameProgram:compare(pictures.disabled,pictures[256]),startupDrift:compare(baseline,currentNative),disabled:compare(currentNative,pictures.disabled),physical256:compare(currentNative,pictures[256]),convergence128:compare(pictures[128],pictures[256]),convergence32:compare(pictures[32],pictures[256]),convergence8:compare(pictures[8],pictures[256]),field:compare(pictures.field,pictures[256])}
    const improvement={improved:0,worsened:0,equal:0,maxWorsening:0}
    for(let i=0;i<baseline.length;i++)if(i%4!==3){const truth=T.DataUtils.fromHalfFloat(pictures[256][i]),old=Math.abs(T.DataUtils.fromHalfFloat(pictures.disabled[i])-truth),now=Math.abs(T.DataUtils.fromHalfFloat(pictures.field[i])-truth);if(now<old)improvement.improved++;else if(now>old){improvement.worsened++;improvement.maxWorsening=Math.max(improvement.maxWorsening,now-old)}else improvement.equal++}
    let displayComparisons
    if(visibleOutput){
     const cmp=(a,b)=>{let changed=0,max=0,squared=0,alphaChanged=0;const histogram={};for(let i=0;i<a.length;i++){if(i%4===3){if(a[i]!==b[i])alphaChanged++;continue}const d=Math.abs(a[i]-b[i]);if(d){changed++;histogram[d]=(histogram[d]??0)+1}max=Math.max(max,d);squared+=d*d}return{changed,max,rmse:Math.sqrt(squared/(a.length*.75)),alphaChanged,histogram}}
     const effect=cmp(displayPictures.disabled,displayPictures[256]),error=cmp(displayPictures.field,displayPictures[256]),rounding=cmp(baselineDisplay,displayPictures.disabled),improvement={improved:0,worsened:0,equal:0,maxWorsening:0}
     for(let i=0;i<baselineDisplay.length;i++)if(i%4!==3){const old=Math.abs(displayPictures.disabled[i]-displayPictures[256][i]),now=Math.abs(displayPictures.field[i]-displayPictures[256][i]);if(now<old)improvement.improved++;else if(now>old){improvement.worsened++;improvement.maxWorsening=Math.max(improvement.maxWorsening,now-old)}else improvement.equal++}
     displayComparisons={convergence128:cmp(displayPictures[128],displayPictures[256]),effect,error,rounding,improvement,width:displayCanvas.width,height:displayCanvas.height}
    }
    const fieldStepProfiles={}
    for(const name of stepProfileNames){
     const improvement={improved:0,worsened:0,equal:0,maxWorsening:0},visible={improved:0,worsened:0,equal:0,maxWorsening:0}
     for(let i=0;i<baseline.length;i++)if(i%4!==3){const truth=T.DataUtils.fromHalfFloat(pictures[256][i]),old=Math.abs(T.DataUtils.fromHalfFloat(pictures.disabled[i])-truth),now=Math.abs(T.DataUtils.fromHalfFloat(pictures[name][i])-truth);if(now<old)improvement.improved++;else if(now>old){improvement.worsened++;improvement.maxWorsening=Math.max(improvement.maxWorsening,now-old)}else improvement.equal++}
     if(visibleOutput)for(let i=0;i<baselineDisplay.length;i++)if(i%4!==3){const old=Math.abs(displayPictures.disabled[i]-displayPictures[256][i]),now=Math.abs(displayPictures[name][i]-displayPictures[256][i]);if(now<old)visible.improved++;else if(now>old){visible.worsened++;visible.maxWorsening=Math.max(visible.maxWorsening,now-old)}else visible.equal++}
     fieldStepProfiles[name]={error:compare(pictures[name],pictures[256]),improvement,visible}
    }
    qualityTrial.dispose();qualityTrial=undefined
    let candidateFrame
    if(actualCandidate){
     check(referenceMainOnly,'Minimal candidate requires a matching main-view reference')
     const {AerialUniformTransmission}=await import('/src/render3d/AerialUniformTransmission.ts')
     const {nativeViewProgramTrial}=await import('/scripts/perf/native-view-program-trial.mjs')
     const {aerialCorrectionShader}=await import('/src/render3d/AerialComposition.ts')
     const proof=new AerialUniformTransmission(r.renderer),c=r.scene.fog.color,fade=referenceTrial.selected===1?r.sunThrough:r.moonThrough
     let owner
     try{
      let state=proof.poll(c.cloudMap,r.cloudShadows.revision,c.through,fade);r.renderer.getContext().flush()
      const deadline=performance.now()+5000
      while(state==='pending'){check(performance.now()<deadline,'Actual-candidate uniform proof timeout');await new Promise(resolve=>setTimeout(resolve,2));state=proof.poll(c.cloudMap,r.cloudShadows.revision,c.through,fade)}
      image();const nativeImage=image(),nativeDisplay=lastDisplay
      check(compare(currentNative,nativeImage).changed===0,'Native image drift before minimal candidate')
      owner=nativeViewProgramTrial(r,{...field,withCamera:field.withCamera,isCurrent:()=>state==='varying'&&otherSourceMax===0&&referenceTrial.isCurrent()&&field.valid&&field.uniforms.fieldEnabled.value,shader:shader=>aerialCorrectionShader(shader).replace('void main() {',field.provider+'\nvoid main() {')})
      image();take('actualField')
      const nativeDifference=compare(nativeImage,pictures.actualField)
      if(state==='uniform'||otherSourceMax!==0)check(nativeDifference.changed===0,'Ineligible candidate changed native image')
      const display=(a,b)=>{let changed=0,alphaChanged=0,max=0,squared=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(i%4===3){if(d)alphaChanged++;continue}if(d)changed++;max=Math.max(max,d);squared+=d*d}return{changed,alphaChanged,max,rmse:Math.sqrt(squared/(a.length*.75))}}
      const improvement={improved:0,worsened:0,equal:0,maxWorsening:0}
      if(visibleOutput)for(let i=0;i<nativeDisplay.length;i++)if(i%4!==3){const old=Math.abs(nativeDisplay[i]-displayPictures[256][i]),now=Math.abs(displayPictures.actualField[i]-displayPictures[256][i]);if(now<old)improvement.improved++;else if(now>old){improvement.worsened++;improvement.maxWorsening=Math.max(improvement.maxWorsening,now-old)}else improvement.equal++}
      candidateFrame={state,copies:owner.copies,programs:owner.programs().size,nativeDifference,referenceDifference:compare(pictures.actualField,pictures[256]),display:visibleOutput?{nativeDifference:display(nativeDisplay,displayPictures.actualField),referenceDifference:display(displayPictures.actualField,displayPictures[256]),improvement}:undefined}
      owner.dispose();image();const restored=image()
      candidateFrame.nativeRestored=compare(nativeImage,restored)
      check(candidateFrame.nativeRestored.changed===0,'Disposing minimal candidate changed native image')
      if(visibleOutput){candidateFrame.display.nativeRestored=display(nativeDisplay,lastDisplay);check(candidateFrame.display.nativeRestored.changed===0,'Disposing minimal candidate changed final display')}
     }finally{owner?.dispose();proof.dispose()}
    }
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
    return {candidateFrame,searchProbes,partition,cloudFilter,normalization,sourceBasis,prefetchSource,highpSamplers,referenceMainOnly,lookup,fieldStepProfiles,depthInterpolation,displayComparisons,canvasPng,adapter,visibility,reference,otherSourceMax,sourceFov:sourceCamera.fov,selected:referenceTrial.selected,unsupported:referenceTrial.unsupported,comparisons,improvement,timings,field:{grid:field.grid,width:field.output.width,height:field.output.height,bytes:field.bytes},source:{width:target.width,height:target.height,samples:target.samples,glError:gl.getError()},fogThrough:r.scene.fog.color.through,terrain:!!r.terrainMesh}
   }finally{qualityTrial?.dispose();fieldTrial?.dispose();referenceTrial.dispose();field?.dispose();if(fieldReference!==referenceTrial)fieldReference.dispose();r.renderer.render=native}
  },{adapter:process.env.COMPOSITION||'native',visibleOutput:process.env.VISIBLE_OUTPUT==='1',depthInterpolation:process.env.CUBIC_DEPTH==='1'?'monotone':'linear',fieldWidth:Number(process.env.FIELD_WIDTH||32),fieldHeight:Number(process.env.FIELD_HEIGHT||18),fieldDepth:Number(process.env.FIELD_DEPTH||16),stepProfiles:process.env.STEP_PROFILES==='1',lookup:process.env.RAY_LOOKUP==='1'?'ray':'screen',referenceMainOnly:process.env.REFERENCE_MAIN_ONLY==='1',highpSamplers:process.env.HIGHP_SAMPLERS!=='0',sourceBasis:process.env.SOURCE_BASIS==='1',prefetchSource:process.env.SOURCE_PREFETCH==='1',normalization:process.env.FIELD_NORMALIZATION||'distance',cloudFilter:process.env.CLOUD_FILTER||'native',partition:process.env.FIELD_PARTITION||'uniform',searchProbes:process.env.FARTHEST_PROBES==='1',actualCandidate:process.env.ACTUAL_CANDIDATE==='1'})
  if(result.canvasPng){const dir=process.env.OUT_DIR||'/private/tmp/rr0-atm-visible-quality';mkdirSync(dir,{recursive:true});result.canvasImages={};for(const [mode,data] of Object.entries(result.canvasPng)){const path=dir+'/'+demo+'-'+mode+'.png';writeFileSync(path,Buffer.from(data.split(',')[1],'base64'));result.canvasImages[mode]=path}delete result.canvasPng}
  result.transportValidation={samples:result.reference.length,referenceConverged:result.reference.every(r=>r.cpu.converged),direct32Failures:result.reference.filter(r=>!r.samples[32].withinBudget).length,fieldFailures:result.reference.filter(r=>!r.fieldSample.withinBudget).length}
  assert.deepEqual(errors,[]);assert.equal(result.source.glError,0,'WebGL error');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
