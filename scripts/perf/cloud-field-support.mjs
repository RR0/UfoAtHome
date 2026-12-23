import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/cloud-support-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/cloud-support-harness')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {CLOUD_FIELD_SUPPORT_GLSL,cloudFieldSupport}=await import('/src/render3d/CloudFieldSupport.ts')
  const check=(v,m)=>{if(!v)throw Error(m)},cases=[],point=(x=0,y=0,z=0)=>({x,y,z})
  for(const eye of [point(),point(3000,2000,-3000),point(-500,120,-100)])for(const projection of [point(0,0,1000),point(.7,-1.9,8000),point(100,-40,241)]){
   for(const ray of [point(0,0,-20000),point(-6000,-5000,6000),point(300,15000,-100),point(0,-1000,0),point(0,0,0)])cases.push({eye,mapEye:point(),projection,ray})
  }
  let seed=8123;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<1024;i++)cases.push({eye:point((random()-.5)*10000,(random()-.5)*10000,(random()-.5)*10000),mapEye:point((random()-.5)*2000,0,(random()-.5)*2000),projection:point((random()-.5)*100,(random()-.5)*100,100+random()*10000),ray:point((random()-.5)*100000,(random()-.5)*100000,(random()-.5)*100000)})
  cases.push({eye:point(),mapEye:point(),projection:point(0,0,0),ray:point(0,0,-1000)},{eye:point(NaN),mapEye:point(),projection:point(0,0,1000),ray:point(0,0,-1000)})
  const data=new Float32Array(cases.length*16)
  cases.forEach((c,j)=>['ray','eye','mapEye','projection'].forEach((key,i)=>{const p=c[key];data.set([p.x,p.y,p.z,1],j*16+i*4);c[key]=point(...Array.from(data.slice(j*16+i*4,j*16+i*4+3)))}))
  const input=new T.DataTexture(data,4,cases.length,T.RGBAFormat,T.FloatType);input.needsUpdate=true
  const r=new T.WebGLRenderer(),gl=r.getContext(),target=new T.WebGLRenderTarget(cases.length,1,{type:T.FloatType,depthBuffer:false})
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{uInput:{value:input}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform sampler2D uInput;out vec4 result;
   ${CLOUD_FIELD_SUPPORT_GLSL}
   void main(){int i=int(gl_FragCoord.x);CloudFieldSupport s=cloudFieldSupport(texelFetch(uInput,ivec2(0,i),0).xyz,texelFetch(uInput,ivec2(1,i),0).xyz,texelFetch(uInput,ivec2(2,i),0).xyz,texelFetch(uInput,ivec2(3,i),0).xyz);result=vec4(s.entry,s.exit,s.valid?1.:0.,1.);}`})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material));r.setRenderTarget(target);r.render(scene,camera)
  const output=new Float32Array(cases.length*4);r.readRenderTargetPixels(target,0,0,cases.length,1,output)
  let contained=0,empty=0,fallback=0
  for(let i=0;i<cases.length;i++){
   const c=cases[i],reference=cloudFieldSupport(c,c.ray),entry=output[4*i],exit=output[4*i+1],valid=output[4*i+2]===1
   if(!valid){check(entry===0&&exit===1,'Invalid support was treated as empty');fallback++;continue}
   check(reference.valid,'GPU accepted invalid geometry')
   if(entry>exit){check(reference.entry>reference.exit,'GPU discarded part of the mathematical support');empty++}
   else if(reference.entry<=reference.exit){check(entry<=reference.entry+1.e-7&&exit>=reference.exit-1.e-7,JSON.stringify({c,entry,exit,reference}));contained++}
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error');input.dispose();target.dispose();material.dispose();geometry.dispose();r.dispose()
  return {cases:cases.length,contained,empty,fallback}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
