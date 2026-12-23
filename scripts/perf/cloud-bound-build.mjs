// Sequential paired GPU timings of hierarchy construction, at identical source content.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text())})
 await page.route('**/cloud-bound-build-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/cloud-bound-build-harness')
 const rows=await page.evaluate(async({baseline})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const old=await import(baseline+'/render3d/CloudFieldBounds.ts'),current=await import('/src/render3d/CloudFieldBounds.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if(!extension)throw Error('GPU timer unavailable')
  const map=new T.DataTexture(Float32Array.from({length:97*97},(_,i)=>.45+.4*Math.sin((i%97)*.17)*Math.cos(Math.floor(i/97)*.13)),97,97,T.RedFormat,T.FloatType);map.needsUpdate=true
  const objects=[new old.CloudFieldBounds(),new current.CloudFieldBounds()]
  for(let i=0;i<8;i++)for(const object of objects)object.update(r,map)
  const rows=[]
  for(const order of [[0,1],[1,0]])for(const index of order){
   const gpu=[],cpu=[]
   for(let i=0;i<32;i++){
    const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query)
    const start=performance.now();objects[index].update(r,map);cpu.push(performance.now()-start)
    gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
    while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
    if(gl.getParameter(extension.GPU_DISJOINT_EXT))throw Error('disjoint GPU timer')
    gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);gl.deleteQuery(query)
   }
   gpu.sort((a,b)=>a-b);cpu.sort((a,b)=>a-b)
   rows.push({variant:index?'regularity':'baseline',medianMs:gpu[16],p95Ms:gpu[30],maxMs:gpu[31],cpuMedianMs:cpu[16]})
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
  objects.forEach(o=>o.dispose());map.dispose();r.dispose();return rows
 },{baseline:process.env.BOUNDS_BASE_ROOT||'/perf-out/regularity-base/src'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({rows,errors}))
}finally{await browser.close()}
