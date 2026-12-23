// Coupled GPU enclosures checked against independent real-arithmetic model values.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/gpu-kernel-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/gpu-kernel-harness')
 const result=await page.evaluate(async({fastRanges,signedSource})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {GPU_SCATTERING_KERNEL_DIFFERENCE}=await import('/scripts/perf/gpu-scattering-kernel-difference.ts')
  const {cumulativeScattering}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  const nodeData=[new Float32Array(100),new Float32Array(100)],nodes=nodeData.map(data=>{const t=new T.DataTexture(data,25,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t})
  let seed=217;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
  const u=2.5/24,t=u*u/(u*u+(1-u)*(1-u))/(1600/65536)
  const intervals=[[0,1],[0,0],[1,1],[.2,.3],[.99,1],[.65536,.65536],[.65536-2**-24,.65536+2**-24],[t,t]]
  for(let i=0;i<95;i++){const a=random(),b=a+(1-a)*random();intervals.push([Math.fround(a),Math.fround(b)])}
  const query=new T.DataTexture(new Float32Array(intervals.flatMap(p=>[...p,0,0])),intervals.length,1,T.RGBAFormat,T.FloatType);query.needsUpdate=true
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,defines:{...(fastRanges?{GK_CACHE_VALIDATION:1,GK_VECTOR_RANGES:1}:{}),...(signedSource?{GK_SIGNED_SOURCE:1}:{})},depthTest:false,depthWrite:false,blending:T.NoBlending,
   uniforms:{gkOld:{value:{}},gkNew:{value:{}},gkOldNodes:{value:nodes[0]},gkNewNodes:{value:nodes[1]},uQuery:{value:query},uScale:{value:new T.Vector3(1,1,1)}},
   vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform sampler2D uQuery;uniform vec3 uScale;layout(location=0)out vec4 outLo;layout(location=1)out vec4 outHi;
   ${GPU_SCATTERING_KERNEL_DIFFERENCE}
   void main(){gkOldSourceScale=vec3(1.);GkRange primed=gkDifferenceBounds(0.,1.);gkOldSourceScale=uScale;vec2 q=texelFetch(uQuery,ivec2(gl_FragCoord.xy),0).xy;GkRange bounds=gkDifferenceBounds(q.x,q.y);outLo=vec4(bounds.lo,bounds.valid?1.:0.);outHi=vec4(bounds.hi,bounds.valid?1.:0.);}`})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad)
  const target=new T.WebGLRenderTarget(intervals.length,1,{count:2,type:T.FloatType,depthBuffer:false})
  const base={sourceMode:signedSource?"signed":"clamped",lengthM:1600,riseM:0,eyeHeightM:120,atlasAltitudeM:120,airPerM:[.00004,.00007,.00012],hazePerM:[.00003,.00003,.00003],sourceNodes:Array.from({length:25},(_,i)=>[.7+i*.03,.9+i*.03,1.1+i*.03])}
  const snap=p=>({...p,lengthM:Math.fround(p.lengthM),riseM:Math.fround(p.riseM),eyeHeightM:Math.fround(p.eyeHeightM),atlasAltitudeM:Math.fround(p.atlasAltitudeM),airPerM:p.airPerM.map(Math.fround),hazePerM:p.hazePerM.map(Math.fround),sourceNodes:p.sourceNodes.map(n=>n.map(Math.fround))})
  const clone=p=>({...p,airPerM:[...p.airPerM],hazePerM:[...p.hazePerM],sourceNodes:p.sourceNodes.map(n=>[...n])})
  const cases=[{name:'identical',a:base,b:base},{name:'renormalized-identical-nodes',a:base,b:base,scale:[2,.5,1.125]},
   {name:'length',a:base,b:{...base,lengthM:1600.23}},
   {name:'eye-height',a:base,b:{...base,eyeHeightM:120.23}},
   {name:'rise-stationary',a:{...base,riseM:400},b:{...base,lengthM:1600.23,riseM:400.23}},
   {name:'coefficients',a:base,b:{...base,airPerM:base.airPerM.map(v=>v*1.001)}},
   {name:'source',a:base,b:{...base,sourceNodes:base.sourceNodes.map(n=>n.map(v=>v*1.001))}},
   {name:'atlas-clamp',a:{...base,lengthM:100000,riseM:-300},b:{...base,lengthM:100000.23,riseM:-300.1}},
   {name:'source-clamp',a:{...base,sourceNodes:base.sourceNodes.map((n,i)=>n.map(v=>v*Math.sin(i)))},b:{...base,sourceNodes:base.sourceNodes.map((n,i)=>n.map(v=>v*Math.sin(i+.01)))}},
   {name:'normalized-source',a:base,b:{...base,sourceNodes:base.sourceNodes.map(n=>n.map((v,c)=>v*[1.001,1.002,.999][c]))},scale:[1.001,1.002,.999]},
   {name:'clamp-cancellation',a:{...base,sourceNodes:base.sourceNodes.map((_,i)=>[i%2?1:-1,i%2?1:-1,i%2?1:-1])},b:{...base,lengthM:1600.0001,sourceNodes:base.sourceNodes.map((_,i)=>[i%2?1:-1,i%2?1:-1,i%2?1:-1])}},
   {name:'coefficient-ratio-small',a:{...base,lengthM:20000,eyeHeightM:18000,airPerM:[0,0,0]},b:{...base,lengthM:20000,riseM:3000,airPerM:[0,0,0],hazePerM:base.hazePerM.map(v=>v*1e-6)}},
   {name:'coefficient-ratio-large',a:{...base,lengthM:20000,airPerM:[0,0,0],hazePerM:base.hazePerM.map(v=>v*1e-6)},b:{...base,lengthM:20000,riseM:3000,eyeHeightM:18000,airPerM:[0,0,0]}},
   {name:'length-ratio-small',a:{...base,lengthM:1000000},b:{...base,lengthM:100}},
   {name:'underflow-descent',a:{...base,lengthM:1000000,riseM:-10000},b:{...base,lengthM:1000001,riseM:-9999.9}}]
  for(let i=0;i<12;i++){const a=clone(base),b=clone(base);a.riseM=(random()-.5)*1000;b.riseM=a.riseM+(random()-.5)*10;b.lengthM+=random()*10;b.eyeHeightM+=random();b.hazePerM=b.hazePerM.map(v=>v*(.95+.1*random()));cases.push({name:'random-'+i,a,b})}
  const uniform=p=>({lengthM:p.lengthM,riseM:p.riseM,eyeHeightM:p.eyeHeightM,atlasAltitudeM:p.atlasAltitudeM,air:new T.Vector3(...p.airPerM),haze:new T.Vector3(...p.hazePerM)})
  const rows=[];let samples=0
  for(const entry of cases){
   const a=snap(entry.a),b=snap(entry.b),scale=(entry.scale??[1,1,1]).map(Math.fround)
   material.uniforms.uScale.value.fromArray(scale)
   material.uniforms.gkOld.value=uniform(a);material.uniforms.gkNew.value=uniform(b)
   for(let i=0;i<25;i++){nodeData[0].set([...a.sourceNodes[i],1],i*4);nodeData[1].set([...b.sourceNodes[i],1],i*4)}nodes.forEach(n=>n.needsUpdate=true)
   r.setRenderTarget(target);r.render(scene,camera)
   const lo=new Float32Array(intervals.length*4),hi=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,lo,0,0);r.readRenderTargetPixels(target,0,0,intervals.length,1,hi,0,1)
   let width=0
   for(let i=0;i<intervals.length;i++){
    check(lo[i*4+3]===1&&hi[i*4+3]===1,'Invalid supported kernel '+entry.name)
    const [from,to]=intervals[i].map(Math.fround)
    for(let j=0;j<=32;j++){
     const t=from+(to-from)*j/32,x=cumulativeScattering(a,t),y=cumulativeScattering(b,t)
     for(let c=0;c<3;c++){const d=y[c]-scale[c]*x[c];check(lo[i*4+c]<=d&&hi[i*4+c]>=d,JSON.stringify({name:entry.name,from,to,t,c,d,lo:lo[i*4+c],hi:hi[i*4+c]}));width=Math.max(width,hi[i*4+c]-lo[i*4+c]);samples++}
    }
    if(entry.name==='identical')check(lo.slice(i*4,i*4+3).every(v=>v===0)&&hi.slice(i*4,i*4+3).every(v=>v===0),'Identical kernel gained uncertainty')
   }
   rows.push({name:entry.name,maxWidth:width,wholeLo:Array.from(lo.slice(0,3)),wholeHi:Array.from(hi.slice(0,3))})
  }
  let invalidCases=0
  for(const kernel of [{...uniform(snap(base)),lengthM:-1},{...uniform(snap(base)),atlasAltitudeM:0},{...uniform(snap(base)),air:new T.Vector3(-1,0,0)},{...uniform(snap(base)),air:new T.Vector3(2**-149,0,0)}]){
   material.uniforms.gkNew.value=kernel;r.setRenderTarget(target);r.render(scene,camera)
   const invalid=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid);check(invalid.filter((_,i)=>i%4===3).every(v=>v===0),'Invalid kernel accepted');invalidCases++
  }
  material.uniforms.gkNew.value=uniform(snap(base));nodeData[0][0]=NaN;nodes[0].needsUpdate=true;r.setRenderTarget(target);r.render(scene,camera)
  const invalid=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid);check(invalid.filter((_,i)=>i%4===3).every(v=>v===0),'Nonfinite source accepted');invalidCases++
  nodeData[0][0]=.7;nodes[0].needsUpdate=true;material.uniforms.uScale.value.set(-1,1,1);r.setRenderTarget(target);r.render(scene,camera)
  r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid);check(invalid.filter((_,i)=>i%4===3).every(v=>v===0),'Negative normalization accepted');invalidCases++
  for(const scale of [[Infinity,1,1],[NaN,1,1]]){
   material.uniforms.uScale.value.fromArray(scale);r.setRenderTarget(target);r.render(scene,camera);r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid)
   check(invalid.filter((_,i)=>i%4===3).every(v=>v===0),'Nonfinite normalization survived cache invalidation');invalidCases++
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  nodes.forEach(n=>n.dispose());query.dispose();target.dispose();quad.geometry.dispose();material.dispose();r.dispose();return {samples,invalidCases,rows}
 },{fastRanges:process.env.KERNEL_FAST_RANGES==='1',signedSource:process.env.SIGNED_SOURCE==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
