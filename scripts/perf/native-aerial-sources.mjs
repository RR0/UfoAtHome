// Native lazy direct-source atlas versus independent diagnostic shader; readbacks only for validation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/native-source-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/native-source-harness')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {AtmosphereTables}=await import('/src/render3d/AtmosphereTables.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const reference=await import('/scripts/perf/atmosphere-history-volume.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),tables=new AtmosphereTables(r),check=(v,m)=>{if(!v)throw Error(m)}
  tables.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.14}));tables.advance(1000)
  tables.renderSkyViews(120,90,-60);await tables.readSkyView('sun')
  check(gl.getError()===gl.NO_ERROR,'WebGL initialization error')
  const target=new T.WebGLRenderTarget(reference.pathWidth,reference.pathHeight,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:AtmosphereTables.COMMON+reference.pathFragment,uniforms:tables.pathsMaterial.uniforms})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
  const rows=[];let previous,checks=0,negative=0
  for(const [altitude,sun,moon] of [[120,90,-60],[120,.2,20],[1500,-6,35]]){
   tables.renderSkyViews(altitude,sun,moon);const total=tables.aerialTexture(20,33,1,.000002),rt=total.renderTarget
   check(gl.getError()===gl.NO_ERROR,'WebGL total error')
   if(previous)check(!tables.isAerialDirectCurrent(previous),'Old direct epoch remained current')
   const before=new Float32Array(rt.width*rt.height*4);r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,before)
   const wall=performance.now(),source=tables.aerialDirectSources(),firstCallMs=performance.now()-wall
   check(gl.getError()===gl.NO_ERROR,'WebGL direct build error')
   check(source&&tables.isAerialDirectCurrent(source),'Native direct source missing')
   check(source.altitudeM===altitude&&source.sunScale===1&&source.moonScale===.000002,'Wrong native source units/parameters')
   check(tables.aerialDirectSources()===source,'Unchanged source rebuilt')
   const actual=new Float32Array(target.width*target.height*4);r.readRenderTargetPixels(source.texture.renderTarget,0,0,target.width,target.height,actual)
   r.setRenderTarget(target);r.render(scene,camera)
   const expected=new Float32Array(actual.length);r.readRenderTargetPixels(target,0,0,target.width,target.height,expected)
   for(let i=0;i<actual.length;i++){check(Number.isFinite(actual[i])&&actual[i]===expected[i]&&(i%4!==3||actual[i]===1),'Native source differs from independent shader at '+i);if(actual[i]<0)negative++;checks++}
   const after=new Float32Array(before.length);r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,after)
   check(after.every((v,i)=>v===before[i]),'Direct request modified total atlas')
   const u=material.uniforms.uSunMoon.value;check(u.x===source.sunAzimuthRad&&u.y===source.moonAzimuthRad&&u.z===source.sunScale&&u.w===source.moonScale,'Direct request modified native illumination')
   rows.push({altitude,sun,moon,revision:source.revision,firstCallMs});previous=source
  }
  const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
  const timings=[]
  tables.renderSkyViews(120,35,20)
  for(let round=0;round<36;round++){
   tables.aerialTexture(20,33,1+round*.000001,.000002)
   const pair={},variants=[['native',()=>tables.aerialDirectSources()],['reference',()=>{r.setRenderTarget(target);r.render(scene,camera)}]]
   if(round%2)variants.reverse()
   for(const [name,draw] of variants){
    const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);draw();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
    while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5))
    check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint source timer');pair[name]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
   }
   if(round>=6)timings.push(pair)
  }
  tables.invalidate();check(!tables.isAerialDirectCurrent(previous)&&!tables.aerialDirectSources(),'Invalidated source still advertised')
  check(gl.getError()===gl.NO_ERROR,'WebGL error '+gl.getError())
  const bytes=target.width*target.height*16
  tables.dispose();material.dispose();geometry.dispose();target.dispose();r.dispose()
  return {checks,negativeRawComponents:negative,bytes,rows,timings}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
