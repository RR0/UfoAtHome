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
   const T=await import('/scripts/perf/render-test-three.mjs'),r=scene.sceneRenderer;r.suspend();r.renderOnce()
   const c=r.scene.fog.color,w=c.cloudMap.image.width,h=c.cloudMap.image.height,out=new T.WebGLRenderTarget(w,h,{type:T.FloatType,depthBuffer:false}),s=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2),material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{map:{value:c.cloudMap}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;precision highp int;uniform highp sampler2D map;out vec4 value;void main(){float t=texelFetch(map,ivec2(gl_FragCoord.xy),0).r;value=vec4(t);}'});s.add(new T.Mesh(geometry,material))
   const previous=r.renderer.getRenderTarget();r.renderer.setRenderTarget(out);r.renderer.render(s,camera);const values=new Float32Array(w*h*4);r.renderer.readRenderTargetPixels(out,0,0,w,h,values);r.renderer.setRenderTarget(previous)
   const data=Array.from(values).filter((v,i)=>i%4===0),unique=[...new Set(data)].sort((a,b)=>a-b),glError=r.renderer.getContext().getError()
   const result={through:c.through,sunThrough:r.sunThrough,moonThrough:r.moonThrough,selected:r.shadowSource===r.solarTransmission?'sun':'moon',min:unique[0],max:unique.at(-1),unique:unique.length,examples:unique.slice(0,12),nonfinite:data.filter(v=>!Number.isFinite(v)).length,eye:c.eye.toArray(),projection:c.projection.toArray(),far:r.camera.far,glError}
   out.dispose();geometry.dispose();material.dispose();return result
  })
  assert.deepEqual(errors,[]);assert.equal(result.glError,0,'WebGL error');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
