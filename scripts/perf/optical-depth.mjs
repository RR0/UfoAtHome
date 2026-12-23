// GPU accuracy of the optical-depth recurrence against independent double-precision expm1.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const cases=[]
for(const steps of [8,32,128,1024])for(const length of [.1,1,100,1600,20000,100000,1000000])for(const eye of [0,1000,10000,100000,1000000])for(const rise of [-1000000,-100000,-9999,-999,-.009,0,.009,1,100,10000,50000,100000,1000000]){
 if(Math.abs(rise)<=length&&eye+rise>=0)cases.push({steps,length,eye,rise})
}
const air=[8e-6,12e-6,25e-6].map(Math.fround),haze=[3e-5,4e-5,6e-5].map(Math.fround)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('GL_INVALID')||m.type()==='error')errors.push(m.text())})
 await page.route('**/optical-depth-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/optical-depth-harness')
 const {values,maxEyeHeight}=await page.evaluate(async({cases,air,haze,analytic})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {COHERENT_OPTICAL_DEPTH,MAX_RECURRENCE_EYE_HEIGHT_M}=await import('/src/render3d/AerialIntegration.ts')
  const r=new T.WebGLRenderer(),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const data=new T.DataTexture(new Float32Array(cases.flatMap(c=>[c.length,c.rise,c.eye,c.steps])),cases.length,1,T.RGBAFormat,T.FloatType);data.needsUpdate=true
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{parameters:{value:data},air:{value:new T.Vector3(...air)},haze:{value:new T.Vector3(...haze)},analytic:{value:analytic},recurrenceLimit:{value:MAX_RECURRENCE_EYE_HEIGHT_M}},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
   uniform sampler2D parameters;uniform vec3 air,haze;uniform bool analytic;uniform float recurrenceLimit;
   vec3 uEye,uAir,uHaze;
   ${COHERENT_OPTICAL_DEPTH}
   void main(){
    vec4 p=texelFetch(parameters,ivec2(int(gl_FragCoord.x),0),0);
    uEye=vec3(0.,p.z,0.);uAir=air;uHaze=haze;
    int steps=int(p.w);
    vec3 ray=vec3(sqrt(max(0.,p.x*p.x-p.y*p.y)),p.y,0.);
    bool recur=!analytic&&abs(p.z)<=recurrenceLimit;
    if(recur){prepareOpticalDepth(ray,steps);for(int i=0;i<steps;i++)advanceOpticalDepth();}
    gl_FragColor=vec4(recur?opticalLoss():directOpticalLoss(ray),recur?1.:0.);
   }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad)
  const target=new T.WebGLRenderTarget(cases.length,1,{type:T.FloatType,depthBuffer:false})
  r.setRenderTarget(target);r.render(scene,camera)
  const out=new Float32Array(cases.length*4);r.readRenderTargetPixels(target,0,0,cases.length,1,out)
  const gl=r.getContext();if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
  quad.geometry.dispose();material.dispose();data.dispose();target.dispose();r.dispose()
  return {values:Array.from(out),maxEyeHeight:MAX_RECURRENCE_EYE_HEIGHT_M}
 },{cases,air,haze,analytic:process.env.OPTICAL_MODE==="analytic"})
 assert.deepEqual(errors,[])
 const stats={}
 for(let i=0;i<cases.length;i++){
  const p=cases[i]
  const mean=H=>Math.exp(-Math.min(p.eye,p.eye+p.rise)/H)*(p.rise===0?1:-Math.expm1(-Math.abs(p.rise/H))/Math.abs(p.rise/H))
  const reference=air.map((a,c)=>-Math.expm1(-p.length*(a*mean(8000)+haze[c]*mean(1200))))
  const actual=values.slice(i*4,i*4+3)
  assert.equal(values[i*4+3]>.5,process.env.OPTICAL_MODE!=="analytic"&&Math.abs(p.eye)<=maxEyeHeight,JSON.stringify(p))
  const abs=Math.max(...actual.map((x,c)=>Math.abs(x-reference[c])))
  const relative=Math.max(...actual.map((x,c)=>Math.abs(x-reference[c])/Math.max(1e-12,reference[c])))
  const s=stats[p.steps]??={cases:0,maxAbsolute:0,maxRelative:0}
  s.cases++;s.recurrenceCases=(s.recurrenceCases||0)+(values[i*4+3]>.5?1:0);s.maxAbsolute=Math.max(s.maxAbsolute,abs);s.maxRelative=Math.max(s.maxRelative,relative)
  if(abs>1e-6&&relative>(p.steps<=128?1e-5:5e-5))throw Error(JSON.stringify({p,actual,reference,abs,relative}))
 }
 console.log(JSON.stringify({mode:process.env.OPTICAL_MODE||"recurrence",cases:cases.length,stats,errors}))
}finally{await browser.close()}
