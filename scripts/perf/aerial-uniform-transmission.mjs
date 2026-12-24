// Complete-texture GPU uniformity proof, including late texels and stale queries.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const directory=mkdtempSync('scripts/perf/.uniform-transmission-'),origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874'
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><p>Contrôles numériques de transmission uniforme.</p>')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs'),{AerialUniformTransmission}=await import('/src/render3d/AerialUniformTransmission.ts')
  const r=new T.WebGLRenderer(),sentinel=new T.WebGLRenderTarget(3,5),proof=new AerialUniformTransmission(r),rows=[],textures=[]
  r.setRenderTarget(sentinel)
  const gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  let revision=0
  const texture=(width,height,value,changed=-1,bad=value)=>{
   const data=new Float32Array(width*height*4);for(let i=0;i<width*height;i++)data[i*4]=i===changed?bad:value
   const t=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType);t.needsUpdate=true;textures.push(t);return t
  }
  const poll=async(name,t,value,fade,expected)=>{
   const epoch=++revision,deadline=performance.now()+5000
   let state=proof.poll(t,epoch,value,fade),pending=state==='pending';gl.flush()
   while(state==='pending'){check(performance.now()<deadline,'Query timeout '+name);await new Promise(resolve=>setTimeout(resolve,2));state=proof.poll(t,epoch,value,fade)}
   check(state===expected,JSON.stringify({name,state,expected}));check(r.getRenderTarget()===sentinel&&r.autoClear,'Renderer state leaked')
   rows.push({name,state,pending})
  }
  try{
   await poll('all-zero',texture(97,97,0),0,0,'uniform')
   await poll('all-one',texture(97,97,1),1,1,'uniform')
   await poll('fractional',texture(97,97,.25),.25,.25,'uniform')
   await poll('first-texel',texture(97,97,0,0,1),0,0,'varying')
   await poll('last-texel',texture(97,97,0,97*97-1,1),0,0,'varying')
   await poll('small-normal',texture(97,97,0,9408,1e-30),0,0,'varying')
   await poll('one-float32-ulp',texture(97,97,.25,9408,.25+2**-25),.25,.25,'varying')
   await poll('last-nonsquare',texture(13,7,0,90,1),0,0,'varying')
   await poll('resized-uniform',texture(13,7,.25),.25,.25,'uniform')
   await poll('nan',texture(97,97,0,9200,NaN),0,0,'varying')
   await poll('positive-infinity',texture(97,97,0,9200,Infinity),0,0,'varying')
   await poll('negative-infinity',texture(97,97,0,9200,-Infinity),0,0,'varying')
   await poll('outside-fade',texture(97,97,0),0,1,'varying')
   const t=texture(97,97,0);await poll('before-mutation',t,0,0,'uniform')
   const context=r.getContext
   r.getContext=()=>{throw Error('Settled uniform proof contacted WebGL')}
   try{check(proof.poll(t,revision,0,0)==='uniform','Lost settled proof');rows.push({name:'settled-pure-cpu',state:'uniform',pending:false})}finally{r.getContext=context}
   t.image.data[4*9408]=1;t.needsUpdate=true
   const state=proof.poll(t,++revision,0,0);check(state==='pending','Reused stale uniform proof');gl.flush()
   await poll('changed-content-revision',t,0,0,'varying')
   const glError=gl.getError();check(glError===0,'WebGL error '+glError)
   return {rows,glError,readbacks:0}
  }finally{proof.dispose();textures.forEach(t=>t.dispose());sentinel.dispose();r.dispose()}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors},null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
