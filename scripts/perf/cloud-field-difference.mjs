// Verify exact HalfFloat -> signed Float32 differences and invalid-data propagation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/cloud-difference-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/cloud-difference-harness')
 const result=await page.evaluate(async({benchmark})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {CloudFieldDifference}=await import('/scripts/perf/cloud-field-difference.ts')
  const {CloudFieldBounds,decodeCloudBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),difference=new CloudFieldDifference(),signed=new CloudFieldBounds(true),physical=new CloudFieldBounds()
  const check=(v,m)=>{if(!v)throw Error(m)}
  let seed=217;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
  const arrays=[0,1].map(()=>Uint16Array.from({length:97*97},()=>T.DataUtils.toHalfFloat(random())))
  arrays[0].set([0,0x3c00,1,0x3bff,0,1]);arrays[1].set([0x3c00,0,0x3c00,0x3c00,1,0])
  const textures=arrays.map(a=>{const t=new T.DataTexture(a,97,97,T.RedFormat,T.HalfFloatType);t.needsUpdate=true;return t})
  const caller=new T.WebGLRenderTarget(17,11,{depthBuffer:false});caller.viewport.set(2,3,7,5);r.setRenderTarget(caller);r.autoClear=true
  difference.update(r,textures[0],textures[1])
  check(r.getRenderTarget()===caller&&r.autoClear,'Caller state changed')
  check(Array.from(gl.getParameter(gl.VIEWPORT)).join(',')==='2,3,7,5','Caller viewport changed')
  const output=new T.WebGLRenderTarget(97,97,{type:T.FloatType,depthBuffer:false}),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uMap:{value:difference.target.texture}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D uMap;void main(){gl_FragColor=vec4(texelFetch(uMap,ivec2(gl_FragCoord.xy),0).r,0.,0.,1.);}'})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad);r.setRenderTarget(output);r.render(scene,camera)
  const data=new Float32Array(97*97*4);r.readRenderTargetPixels(output,0,0,97,97,data)
  let lo=1,hi=-1
  for(let i=0;i<97*97;i++){const expected=T.DataUtils.fromHalfFloat(arrays[1][i])-T.DataUtils.fromHalfFloat(arrays[0][i]);check(data[i*4]===expected,'Inexact vertex difference '+i);lo=Math.min(lo,expected);hi=Math.max(hi,expected)}
  const root=bounds=>{const words=new Uint32Array(4);r.readRenderTargetPixels(bounds.targets[1],254,0,1,1,words);return decodeCloudBounds(words)}
  signed.update(r,difference.target.texture);const valid=root(signed);check(valid.valid&&valid.raw[0]<=lo&&valid.raw[1]>=hi,'Signed hierarchy lost extrema')
  physical.update(r,difference.target.texture);check(!root(physical).valid,'Physical hierarchy accepted negative field')
  let rejected=false;const wrong=new T.DataTexture(new Float32Array(97*97),97,97,T.RedFormat,T.FloatType)
  try{difference.update(r,wrong,textures[1])}catch{rejected=true}wrong.dispose();check(rejected,'Non-HalfFloat source accepted by exact producer')
  const timings=[]
  if(benchmark){
   const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
   const variants=[{name:'physical-hierarchy',run:()=>physical.update(r,textures[1])},{name:'difference+signed-hierarchy',run:()=>{difference.update(r,textures[0],textures[1]);signed.update(r,difference.target.texture)}}]
   for(let j=0;j<8;j++)for(const v of variants)v.run()
   for(let phase=0;phase<2;phase++){
    const times=[[],[]],extra=[]
    for(let j=0;j<32;j++){
     const pair=[]
     for(const i of ((j+phase)%2?[1,0]:[0,1])){
      const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query);variants[i].run();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
      while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
      check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint timer');pair[i]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query)
     }
     for(let i=0;i<2;i++)times[i].push(pair[i]);extra.push(pair[1]-pair[0])
    }
    times.forEach(t=>t.sort((a,b)=>a-b));extra.sort((a,b)=>a-b)
    timings.push({phase,physicalMedianMs:times[0][16],physicalP95Ms:times[0][30],deltaMedianMs:times[1][16],deltaP95Ms:times[1][30],pairedExtraMedianMs:extra[16],pairedExtraP95Ms:extra[30]})
   }
  }
  let invalidCases=0
  for(const bad of [0x7e00,0x7c00,0xbc00,0x4000]){
   arrays[0][0]=bad;textures[0].needsUpdate=true;difference.update(r,textures[0],textures[1]);signed.update(r,difference.target.texture);check(!root(signed).valid,'Invalid physical source became a valid delta');invalidCases++
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  difference.dispose();signed.dispose();physical.dispose();textures.forEach(t=>t.dispose());caller.dispose();output.dispose();quad.geometry.dispose();material.dispose();r.dispose()
  return {timings,vertices:97*97,invalidCases,min:lo,max:hi,bytes:97*97*4}
 },{benchmark:process.env.BENCH_DIFF==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
