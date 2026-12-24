// Exhaustive direct-coefficient darkness proof; no source texel readback.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const directory=mkdtempSync('scripts/perf/.direct-darkness-'),origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874'
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><p>Contrôles des coefficients directs.</p>')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs'),{AerialDirectDarkness}=await import('/src/render3d/AerialDirectDarkness.ts')
  const r=new T.WebGLRenderer(),sentinel=new T.WebGLRenderTarget(3,5),proof=new AerialDirectDarkness(r),rows=[],textures=[]
  r.setRenderTarget(sentinel)
  const gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  let revision=0,readbacks=0
  const originalRead=gl.readPixels;gl.readPixels=function(...args){readbacks++;return originalRead.apply(this,args)}
  const make=(x=-1,y=0,c=0,value=1)=>{
   const data=new Float32Array(75*294*4)
   if(x>=0)data[(y*75+x)*4+c]=value
   const texture=new T.DataTexture(data,75,294,T.RGBAFormat,T.FloatType);texture.needsUpdate=true;textures.push(texture)
   return {texture,revision:++revision}
  }
  const settle=async(name,basis,source,expected)=>{
   const deadline=performance.now()+5000
   let state=proof.poll(basis,source),pending=state==='pending';gl.flush()
   while(state==='pending'){check(performance.now()<deadline,'Query timeout '+name);await new Promise(resolve=>setTimeout(resolve,2));state=proof.poll(basis,source)}
   check(state===expected,JSON.stringify({name,state,expected}));check(r.getRenderTarget()===sentinel&&r.autoClear,'Renderer state leaked')
   rows.push({name,source,state,pending})
  }
  try{
   await settle('zero-sun',make(),1,'dark')
   await settle('zero-moon',make(),2,'dark')
   for(const source of [1,2])for(const c of [0,1,2]){
    const offset=(source-1)*147
    await settle('first-direct-channel-'+c,make(0,offset,c,1),source,'lit')
    await settle('last-direct-channel-'+c,make(49,offset+146,c,-1),source,'lit')
    await settle('other-source-channel-'+c,make(49,(2-source)*147+146,c,1),source,'dark')
   }
   for(const source of [1,2]){
    const offset=(source-1)*147
    for(const [name,value] of [['small-normal',1e-30],['minimum-subnormal',2**-149],['negative-subnormal',-(2**-149)],['nan',NaN],['infinity',Infinity],['negative-infinity',-Infinity]])await settle(name,make(49,offset+146,2,value),source,'lit')
    await settle('multiple-only',make(74,offset+146,0,1),source,'dark')
    await settle('alpha-only',make(49,offset+146,3,NaN),source,'dark')
    await settle('negative-zero',make(49,offset+146,0,-0),source,'dark')
   }
   const basis=make();await settle('before-mutation',basis,1,'dark')
   const context=r.getContext;r.getContext=()=>{throw Error('Settled proof contacted WebGL')}
   try{check(proof.poll({...basis,sunAzimuthRad:1},1)==='dark','Azimuth invalidated raw proof');rows.push({name:'settled-raw-epoch-pure-cpu',state:'dark'})}finally{r.getContext=context}
   basis.texture.image.data[(146*75+49)*4+1]=1;basis.texture.needsUpdate=true;basis.revision++
   check(proof.poll(basis,1)==='pending','Stale raw revision accepted')
   await settle('changed-content-revision',basis,1,'lit')
   const obsolete=make();check(proof.poll(obsolete,1)==='pending','Expected pending epoch')
   await settle('pending-replaced-by-lit',make(49,146,1,1),1,'lit')
   const conflict=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,conflict)
   try{check(proof.poll(make(),1)==='pending','Nested query accepted');check(gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY)===conflict,'Nested query disturbed caller')}finally{gl.endQuery(gl.ANY_SAMPLES_PASSED);gl.deleteQuery(conflict)}
   const wrong=make();wrong.texture.image.width=74;check(proof.poll(wrong,1)==='pending','Wrong layout accepted')
   proof.dispose();check(proof.poll(make(),1)==='pending','Disposed proof accepted')
   const glError=gl.getError();check(glError===0,'WebGL error '+glError);check(readbacks===0,'Source readback used')
   return {rows,glError,readbacks}
  }finally{gl.readPixels=originalRead;proof.dispose();textures.forEach(t=>t.dispose());sentinel.dispose();r.dispose()}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors},null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
