// Actual native GPU coefficients: masked recombination, replacement and wake-up.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874',directory=mkdtempSync('scripts/perf/.deferred-aerial-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body></body>')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {SceneRenderer}=await import('/src/render3d/SceneRenderer.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const host=new SceneRenderer(document.createElement('canvas'));host.suspend()
  const r=host.renderer,t=host.scatteredSky.tables,check=(v,m)=>{if(!v)throw Error(m)}
  t.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.14}));check(t.advance(1000),'Tables not ready')
  const target=t.paths.clone(),material=t.pathsMaterial.clone(),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2)
  material.uniforms={...t.pathsMaterial.uniforms,uSunMoon:{value:new T.Vector4()},uSourceMu:{value:new T.Vector2()},uTerms:{value:t.aerial.texture}}
  scene.add(new T.Mesh(geometry,material))
  const read=target=>{const a=new Float32Array(target.width*target.height*4);r.readRenderTargetPixels(target,0,0,target.width,target.height,a);return a}
  const expected=(sun,moon,s=1,m=1e-6)=>{
   material.uniforms.uSunMoon.value.set(sun*Math.PI/180,moon*Math.PI/180,s,m)
   material.uniforms.uSourceMu.value.copy(t.aerialMaterial.uniforms.uSourceMu.value)
   material.uniforms.uTerms.value=t.aerial.texture;material.uniformsNeedUpdate=true
   const old=r.getRenderTarget();r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(old);return read(target)
  }
  const rows=[];let draws=0,copies=0
  const draw=t.draw.bind(t),copy=r.copyFramebufferToTexture.bind(r)
  t.draw=(material,target)=>{if(target===t.paths)draws++;return draw(material,target)}
  r.copyFramebufferToTexture=(...args)=>{copies++;return copy(...args)}
  const compare=(name,reference)=>{
   const actual=read(t.paths);let different=0,maxError=0
   for(let i=0;i<actual.length;i++){check(Number.isFinite(actual[i])&&Number.isFinite(reference[i]),'Nonfinite native atlas');if(actual[i]!==reference[i])different++;maxError=Math.max(maxError,Math.abs(actual[i]-reference[i]))}
   check(different===0,JSON.stringify({name,different,maxError}))
   rows.push({name,components:actual.length,different,maxError,draws,copies,pathsCurrent:t.pathsReady})
  }
  try{
   t.renderSkyViews(125,4.5,-2)
   const first=expected(140,90);t.aerialTexture(140,90,1,1e-6,true);compare('first-use-eager',first)
   const second=expected(143,94)
   const n=draws
   for(let i=1;i<=3;i++)t.aerialTexture(140+i,90+i*4/3,1,1e-6,true)
   check(draws===n,'Masked requests drew the large atlas')
   t.prepareAerial();compare('coalesced-latest',second)
   const oldEpoch=expected(146,98);t.aerialTexture(146,98,1,1e-6,true)
   t.renderSkyViews(250,-5.5,25);t.renderSkyViews(500,-7.5,30)
   check(copies===1,'Pending coefficients were recopied after replacement')
   t.prepareAerial();compare('old-epoch-after-two-replacements',oldEpoch)
   check(!t.pathsReady,'Old ambient epoch incorrectly advertised as current')
   const current=expected(150,100);t.aerialTexture(150,100,1,1e-6,true)
   const sources=t.aerialDirectSources();check(sources&&t.isAerialDirectCurrent(sources),'Explicit source access did not prepare current data')
   compare('explicit-current-source-consumer',current)
   const mediumEpoch=expected(155,105);t.aerialTexture(155,105,1,1e-6,true)
   t.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.24}));check(t.advance(1000),'Changed medium not ready');t.renderSkyViews(500,-8,32)
   t.prepareAerial();compare('old-epoch-after-medium-change',mediumEpoch)
   const replacement=expected(160,110);t.aerialTexture(160,110,1,1e-6,true);t.prepareAerial();compare('new-medium-current',replacement)
   return {rows,draws,copies,sourceSize:[t.aerial.width,t.aerial.height],largeSize:[t.paths.width,t.paths.height],snapshotBytes:t.aerial.width*t.aerial.height*16}
  }finally{r.copyFramebufferToTexture=copy;target.dispose();material.dispose();geometry.dispose();host.dispose()}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors},null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
