// Coupled field-drift bounds against independent CPU transmission values.
import assert from 'node:assert/strict'
const clippedCells=Number(process.env.CLIPPED_LONG_CELLS||2)
assert.ok([2,8].includes(clippedCells),'CLIPPED_LONG_CELLS must be 2 or 8')
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/gpu-cloud-drift-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/gpu-cloud-drift-harness')
 const result=await page.evaluate(async({clippedCells})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {CloudFieldBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const {CLOUD_TRANSMISSION_BOUNDS}=await import('/src/render3d/CloudTransmissionBounds.ts')
  const {GPU_CLOUD_TRANSMISSION_DIFFERENCE}=await import('/scripts/perf/gpu-cloud-transmission-difference.ts')
  const {CloudFieldDifference}=await import('/scripts/perf/cloud-field-difference.ts')
  const {CloudTransmissionBounds}=await import('/src/engine/atmosphere/CloudTransmissionBounds.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  const grids=[0,1].map((_,k)=>Uint16Array.from({length:97*97},(_,i)=>T.DataUtils.toHalfFloat(.45+.35*Math.sin((i%97)*.13)*Math.cos(Math.floor(i/97)*.17)+(k?.001*Math.sin(i*.07):0))))
  const maps=grids.map(g=>{const t=new T.DataTexture(g,97,97,T.RedFormat,T.HalfFloatType);t.needsUpdate=true;return t}),trees=[new CloudFieldBounds(),new CloudFieldBounds()],delta=new CloudFieldDifference(),deltaTree=new CloudFieldBounds(true)
  trees.forEach((b,i)=>b.update(r,maps[i]));delta.update(r,maps[0],maps[1]);deltaTree.update(r,delta.target.texture)
  let seed=217;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
  const intervals=[[0,1],[0,0],[1,1],[.849,.851],[.49999,.50001]]
  for(let i=0;i<95;i++){const a=random(),b=i%2?a+(1-a)*random():Math.min(1,a+random()*.0001);intervals.push([a,b])}
  const queries=new T.DataTexture(new Float32Array(intervals.flatMap(p=>[...p,0,0])),intervals.length,1,T.RGBAFormat,T.FloatType);queries.needsUpdate=true
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,defines:{CLOUD_CLIPPED_LONG_CELLS:clippedCells},depthTest:false,depthWrite:false,blending:T.NoBlending,
   uniforms:{gcdOld:{value:{}},gcdNew:{value:{}},gcdOldMap:{value:maps[0]},gcdNewMap:{value:maps[1]},gcdDeltaMap:{value:delta.target.texture},gcdOldEven:{value:trees[0].even},gcdOldOdd:{value:trees[0].odd},gcdNewEven:{value:trees[1].even},gcdNewOdd:{value:trees[1].odd},gcdDeltaEven:{value:deltaTree.even},gcdDeltaOdd:{value:deltaTree.odd},uQuery:{value:queries}},
   vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform sampler2D uQuery;layout(location=0)out vec4 outBounds;layout(location=1)out vec4 outValid;layout(location=2)out vec4 outScalar;
   ${CLOUD_TRANSMISSION_BOUNDS}${GPU_CLOUD_TRANSMISSION_DIFFERENCE}
   void main(){vec2 q=texelFetch(uQuery,ivec2(gl_FragCoord.xy),0).xy;CloudTransmissionRange d=gcdDifferenceBounds(q.x,q.y);outBounds=vec4(d.value,d.derivative);outValid=vec4(d.valid?1.:0.);GcdValueRange v=gcdDifferenceValueBounds(q.x,q.y);outScalar=vec4(v.value,v.valid?1.:0.,0.);}`})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad)
  const target=new T.WebGLRenderTarget(intervals.length,1,{count:3,type:T.FloatType,depthBuffer:false})
  const base={eye:[0,0,0],mapEye:[0,0,0],projection:[0,0,1000],ray:[.33,.33,-1600],through:.4}
  const cases=[{name:'map-only',a:base,b:base},
   {name:'camera-x',a:base,b:{...base,eye:[.23,0,0]}},
   {name:'camera-z',a:base,b:{...base,eye:[.23,0,.23],ray:[.33,.33,-1599.77]}},
   {name:'eye-height',a:base,b:{...base,eye:[0,.23,0]}},
   {name:'projection',a:{...base,projection:[.4,-.2,700]},b:{...base,projection:[.40001,-.20001,700.1]}},
   {name:'map-origin',a:base,b:{...base,mapEye:[.1,0,-.2]}},
   {name:'through',a:base,b:{...base,through:.40001}},
   {name:'through-rounding',a:{...base,through:2**-30},b:{...base,through:1}},
   {name:'fade-crossover',a:{...base,ray:[2000,1100,-2000]},b:{...base,eye:[.23,.1,-.2],ray:[2000.1,1100.1,-1999.9]}},
   {name:'large-origin',a:{...base,eye:[1000000,120,1000000],mapEye:[1000000,0,1000000],projection:[.4,-.2,700]},b:{...base,eye:[1000000.23,120,1000000],mapEye:[1000000,0,1000000],projection:[.4,-.2,700]}}]
  for(let i=0;i<20;i++){const a={...base,eye:[random()*100,random()*100,random()*100],projection:[random()-.5,random()-.5,500+random()*1000],ray:[(random()-.5)*6000,(random()-.5)*2400,(random()-.5)*6000]},b={...a,eye:a.eye.map(v=>v+(random()-.5)*.5),ray:a.ray.map(v=>v+(random()-.5)*.5)};cases.push({name:'random-'+i,a,b})}
  const snap=p=>({...p,eye:p.eye.map(Math.fround),mapEye:p.mapEye.map(Math.fround),projection:p.projection.map(Math.fround),ray:p.ray.map(Math.fround),through:Math.fround(p.through)})
  const uniform=p=>({...p,eye:new T.Vector3(...p.eye),mapEye:new T.Vector3(...p.mapEye),projection:new T.Vector3(...p.projection),ray:new T.Vector3(...p.ray)})
  const point=a=>({x:a[0],y:a[1],z:a[2]})
  const make=(p,k)=>new CloudTransmissionBounds({values:Float64Array.from(grids[k],T.DataUtils.fromHalfFloat),size:97,eye:point(p.eye),mapEye:point(p.mapEye),projection:point(p.projection),throughAtEye:p.through},point(p.ray))
  let samples=0;const rows=[]
  for(const phase of ['changed-vertices','identical-vertices']){
   if(phase==='identical-vertices'){
    grids[1].set(grids[0]);maps[1].needsUpdate=true;trees[1].update(r,maps[1]);delta.update(r,maps[0],maps[1]);deltaTree.update(r,delta.target.texture)
   }
  for(const entry of cases){
   const a=snap(entry.a),b=snap(entry.b),old=make(a,0),next=make(b,1)
   material.uniforms.gcdOld.value=uniform(a);material.uniforms.gcdNew.value=uniform(b)
   r.setRenderTarget(target);r.render(scene,camera)
   const data=new Float32Array(intervals.length*4),valid=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,data,0,0);r.readRenderTargetPixels(target,0,0,intervals.length,1,valid,0,1)
   const scalar=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,scalar,0,2)
   let width=0,scalarWidth=0
   for(let i=0;i<intervals.length;i++){
    const [from,to]=intervals[i].map(Math.fround),bounds=Array.from(data.slice(i*4,i*4+4));check(valid[i*4]===1&&scalar[i*4+2]===1,JSON.stringify({phase,name:entry.name,from,to,bounds,scalar:Array.from(scalar.slice(i*4,i*4+4))}))
    for(let j=0;j<=32;j++){
     const t=from+(to-from)*j/32,difference=next.at(t)-old.at(t);check(bounds[0]-1e-13<=difference&&bounds[1]+1e-13>=difference,JSON.stringify({name:entry.name,from,to,t,difference,bounds}));check(scalar[i*4]-1e-13<=difference&&scalar[i*4+1]+1e-13>=difference,JSON.stringify({phase,name:entry.name,from,to,t,difference,scalar:Array.from(scalar.slice(i*4,i*4+4))}));samples++
     if(j>0&&j<32){const dt=Math.min(1e-6,(to-from)/1000);if(dt>0){const d=(next.at(t+dt)-next.at(t-dt)-old.at(t+dt)+old.at(t-dt))/(2*dt);check(d>=bounds[2]-1e-4&&d<=bounds[3]+1e-4,'Delta derivative outside bounds')}}
    }
    width=Math.max(width,bounds[1]-bounds[0]);scalarWidth=Math.max(scalarWidth,scalar[i*4+1]-scalar[i*4])
   }
   rows.push({phase,name:entry.name,maxWidth:width,scalarMaxWidth:scalarWidth})
  }
  }
  let invalidCases=0
  for(const p of [{...base,through:-.1},{...base,through:1.1},{...base,projection:[0,0,0]},{...base,projection:[0,0,-1]},{...base,ray:[NaN,0,0]},{...base,eye:[0,Infinity,0]},{...base,eye:[3e38,2,0],projection:[3e38,0,1000],ray:[0,0,0]}]){
   material.uniforms.gcdOld.value=uniform(snap(p));material.uniforms.gcdNew.value=uniform(snap(p));r.setRenderTarget(target);r.render(scene,camera)
   const invalid=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid,0,2)
   check(Array.from({length:intervals.length},(_,i)=>invalid[i*4+2]).every(v=>v===0),'Invalid scalar geometry survived exact-zero shortcut');invalidCases++
  }
  grids[0][0]=0x7e00;maps[0].needsUpdate=true;trees[0].update(r,maps[0]);delta.update(r,maps[0],maps[1]);deltaTree.update(r,delta.target.texture)
  const far={...base,eye:[100000,100000,100000]};material.uniforms.gcdOld.value=uniform(snap(far));material.uniforms.gcdNew.value=uniform(snap(far));r.setRenderTarget(target);r.render(scene,camera)
  const invalid=new Float32Array(intervals.length*4);r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid,0,1);check(invalid.every(v=>v===0),'Invalid root certified through fade');r.readRenderTargetPixels(target,0,0,intervals.length,1,invalid,0,2);check(Array.from({length:intervals.length},(_,i)=>invalid[i*4+2]).every(v=>v===0),'Invalid scalar root certified through fade')
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  maps.forEach(t=>t.dispose());trees.forEach(t=>t.dispose());delta.dispose();deltaTree.dispose();queries.dispose();target.dispose();quad.geometry.dispose();material.dispose();r.dispose();return {samples,valueChecks:samples*2,invalidCases:invalidCases+1,rows}
 },{clippedCells})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
