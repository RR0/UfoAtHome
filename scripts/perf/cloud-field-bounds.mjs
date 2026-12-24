// Diagnostic only. GPU hierarchy and query verification; not installed in the renderer.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/cloud-field-bounds-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/cloud-field-bounds-harness')
 const result=await page.evaluate(async({benchmark,signed,clipped})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {CloudFieldBounds,CLOUD_BOUNDS_QUERY,CLOUD_BOUNDS_TIGHTEN,decodeCloudBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const renderer=new T.WebGLRenderer(),gl=renderer.getContext(),bounds=new CloudFieldBounds(signed)
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
  const grid=new Float32Array(97*97)
  let seed=937;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}
  for(let y=0;y<97;y++)for(let x=0;x<97;x++)grid[y*97+x]=random()<.2?Math.pow(2,-24)*Math.floor(random()*1024):random()
  grid[0]=0;grid[1]=1;grid[2]=Math.pow(2,-24);grid[3]=Math.fround(1-Math.pow(2,-24))
  if(signed){for(let i=0;i<grid.length;i++)grid[i]=grid[i]*2-1;grid[0]=-1;grid[1]=1;grid[2]=-(2**-24);grid[3]=2**-24}
  const cloud=new T.DataTexture(grid,97,97,T.RedFormat,T.FloatType);cloud.needsUpdate=true
  const caller=new T.WebGLRenderTarget(17,11,{depthBuffer:false});caller.viewport.set(2,3,7,5)
  renderer.setRenderTarget(caller);renderer.autoClear=true
  const check=(v,m)=>{if(!v)throw Error(m)}
  const wrongSize=new T.DataTexture(new Float32Array(4),2,2,T.RedFormat,T.FloatType)
  let rejected=false;try{bounds.update(renderer,wrongSize)}catch{rejected=true}wrongSize.dispose()
  check(rejected,'wrong-sized source accepted')
  bounds.update(renderer,cloud)
  check(renderer.getRenderTarget()===caller&&renderer.autoClear,'caller target/clear state')
  check(Array.from(gl.getParameter(gl.VIEWPORT)).join(',')==='2,3,7,5','caller GL viewport not restored')
  check(caller.viewport.equals(new T.Vector4(2,3,7,5)),'caller viewport mutated')
  const arrays=bounds.targets.map(target=>{const out=new Uint32Array(256*128*4);renderer.readRenderTargetPixels(target,0,0,256,128,out);return out})
  const half=h=>{const s=h&32768?-1:1,e=h>>10&31,m=h&1023;return s*(e===0?m*2**-24:(1+m/1024)*2**(e-15))}
  const unpack=v=>[half(v&65535),half(v>>>16)]
  const cell=(x,y)=>{
   const a=grid[Math.min(y,96)*97+Math.min(x,96)],b=grid[Math.min(y,96)*97+Math.min(x+1,96)]
   const c=grid[Math.min(y+1,96)*97+Math.min(x,96)],d=grid[Math.min(y+1,96)*97+Math.min(x+1,96)]
   return [[Math.min(a,b,c,d),Math.max(a,b,c,d)],[Math.min(b-a,d-c),Math.max(b-a,d-c)],[Math.min(c-a,d-b),Math.max(c-a,d-b)]]
  }
  let nodes=0,maxSlack=0
  for(let level=0;level<8;level++){
   const size=128>>level,offset=256-(256>>level),array=arrays[level&1]
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const expected=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]];const regularity=[0,0,0]
    for(let cy=y*(1<<level);cy<(y+1)*(1<<level);cy++)for(let cx=x*(1<<level);cx<(x+1)*(1<<level);cx++){
     const value=(x,y)=>grid[Math.max(0,Math.min(96,y))*97+Math.max(0,Math.min(96,x))]
     const ix=Math.min(96,cx),iy=Math.min(96,cy),jx=Math.min(96,cx+1),jy=Math.min(96,cy+1)
     regularity[0]=Math.max(regularity[0],Math.abs(value(jx,jy)-value(jx,iy)-value(ix,jy)+value(ix,iy)))
     for(const x of [ix,jx])for(const y of [iy,jy]){
      regularity[1]=Math.max(regularity[1],Math.abs(value(x+1,y)-2*value(x,y)+value(x-1,y)))
      regularity[2]=Math.max(regularity[2],Math.abs(value(x,y+1)-2*value(x,y)+value(x,y-1)))
     }
     const c=cell(cx,cy);for(let k=0;k<3;k++){expected[k][0]=Math.min(expected[k][0],c[k][0]);expected[k][1]=Math.max(expected[k][1],c[k][1])}
    }
    const index=((y*256)+offset+x)*4
    check(decodeCloudBounds(array.subarray(index,index+4)).valid,'finite grid marked invalid')
    for(let k=0;k<3;k++){
     const actual=unpack(array[index+k]),want=expected[k]
     check(actual[0]<=want[0]&&actual[1]>=want[1],JSON.stringify({level,x,y,k,actual,want}))
     maxSlack=Math.max(maxSlack,want[0]-actual[0],actual[1]-want[1])
    }
    const decoded=decodeCloudBounds(array.subarray(index,index+4))
    check(decoded.mixed>=regularity[0]&&decoded.jump[0]>=regularity[1]&&decoded.jump[1]>=regularity[2],JSON.stringify({level,x,y,decoded,regularity}))
    nodes++
   }
  }
  // Includes exact grid boundaries, zero-width queries, clamping, broad rectangles and invalid input.
  const queries=[[0,0,0,0],[96,96,96,96],[12,17,12,17],[.1,.2,.11,.21],[-10,-10,110,110],[48,48,49,49],[0,0,96,96]]
  for(let i=0;i<2000;i++){
   const x=random()*96,y=random()*96,w=random()<.5?random():random()*96,h=random()<.5?random():random()*96
   queries.push([x,y,Math.min(96,x+w),Math.min(96,y+h)])
  }
  const data=new T.DataTexture(new Float32Array(queries.flat()),queries.length,1,T.RGBAFormat,T.FloatType);data.needsUpdate=true
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const material=new T.RawShaderMaterial({defines:signed?{CLOUD_FIELD_SIGNED:1}:{},glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
   uniforms:{cloudBoundsEven:{value:bounds.even},cloudBoundsOdd:{value:bounds.odd},parameters:{value:data},cloudMap:{value:cloud},gradientY:{value:false},tight:{value:false},clipped:{value:false}},
   vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`precision highp float;precision highp int;uniform sampler2D parameters;uniform sampler2D cloudMap;uniform bool gradientY,tight,clipped;out vec4 result;
   ${CLOUD_BOUNDS_QUERY}
   ${CLOUD_BOUNDS_TIGHTEN}
   void main(){vec4 p=texelFetch(parameters,ivec2(int(gl_FragCoord.x),0),0);CloudRawBounds b=cloudRawBounds(p.xy,p.zw);if(tight)b=cloudRawBoundsTight(cloudMap,p.xy,p.zw);if(clipped)b=cloudRawBoundsClipped(cloudMap,p.xy,p.zw,cloudBoundsEven,cloudBoundsOdd);result=gradientY?vec4(b.dy,b.valid?1.:0.,0.):vec4(b.value,b.dx);}`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad)
  const target=new T.WebGLRenderTarget(queries.length,1,{type:T.FloatType,depthBuffer:false})
  const draw=()=>{renderer.setRenderTarget(target);renderer.render(scene,camera);const out=new Float32Array(queries.length*4);renderer.readRenderTargetPixels(target,0,0,queries.length,1,out);return out}
  const tx=draw();material.uniforms.gradientY.value=true;const dy=draw()
  for(let i=0;i<queries.length;i++){
   const q=queries[i].map(Math.fround),lo=q.slice(0,2).map(v=>Math.max(0,Math.ceil(v)-1)),hi=q.slice(2).map(v=>Math.min(96,Math.floor(v)))
   const intervals=[[tx[i*4],tx[i*4+1]],[tx[i*4+2],tx[i*4+3]],[dy[i*4],dy[i*4+1]]]
   check(dy[i*4+2]===1,'query invalid')
   for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
    const c=cell(x,y);for(let k=0;k<3;k++)check(intervals[k][0]<=c[k][0]&&intervals[k][1]>=c[k][1],JSON.stringify({i,q,k,actual:intervals[k],expected:c[k]}))
   }
  }
  material.uniforms.gradientY.value=false;material.uniforms.tight.value=true
  const tight=draw();let maxPointWidth=0
  const sample=(x,y)=>{
   x=Math.max(0,Math.min(96,x));y=Math.max(0,Math.min(96,y));const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
   return (grid[b*97+a]*(1-u)+grid[b*97+Math.min(96,a+1)]*u)*(1-v)+(grid[Math.min(96,b+1)*97+a]*(1-u)+grid[Math.min(96,b+1)*97+Math.min(96,a+1)]*u)*v
  }
  for(let i=0;i<queries.length;i++){
   const q=queries[i].map(Math.fround)
   // Extrema of a bilinear field over a rectangle lie on its grid intersections and boundary.
   const partition=(a,b)=>{a=Math.max(0,Math.min(96,a));b=Math.max(0,Math.min(96,b));const p=[a,b];for(let j=Math.floor(a)+1;j<b;j++)p.push(j);return p}
   for(const x of partition(q[0],q[2]))for(const y of partition(q[1],q[3])){
    const value=sample(x,y);check(tight[i*4]<=value&&tight[i*4+1]>=value,JSON.stringify({i,q,value,actual:[tight[i*4],tight[i*4+1]]}))
   }
   if(q[0]===q[2]&&q[1]===q[3])maxPointWidth=Math.max(maxPointWidth,tight[i*4+1]-tight[i*4])
  }
  check(maxPointWidth<=4.1e-6,'tightening fails to converge')
  let clippedCellChecks=0
  if(clipped){
   material.uniforms.clipped.value=true;material.uniforms.gradientY.value=false;const cx=draw()
   material.uniforms.gradientY.value=true;const cy=draw()
   for(let i=0;i<queries.length;i++){
    const q=queries[i].map(Math.fround),lower=q.slice(0,2).map(v=>Math.max(0,Math.min(96,v))),upper=q.slice(2).map(v=>Math.max(0,Math.min(96,v)))
    const lo=lower.map(v=>Math.max(0,Math.ceil(v)-1)),hi=upper.map(v=>Math.min(96,Math.floor(v)))
    check(cy[4*i+2]===1,'clipped query invalid')
    for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
     const value=(dx,dy)=>grid[Math.min(96,y+dy)*97+Math.min(96,x+dx)]
     const a=value(0,0),b=value(1,0),c=value(0,1),d=value(1,1)
     const fx=[lower[0],upper[0]].map(v=>Math.max(0,Math.min(1,v-x))),fy=[lower[1],upper[1]].map(v=>Math.max(0,Math.min(1,v-y)))
     const gx=fy.map(t=>(b-a)*(1-t)+(d-c)*t),gy=fx.map(t=>(c-a)*(1-t)+(d-b)*t)
     check(cx[4*i+2]<=Math.min(...gx)&&cx[4*i+3]>=Math.max(...gx),JSON.stringify({message:'clipped x gradient excludes exact cell',i,q,x,y,gx,actual:Array.from(cx.slice(4*i+2,4*i+4))}))
     check(cy[4*i]<=Math.min(...gy)&&cy[4*i+1]>=Math.max(...gy),JSON.stringify({message:'clipped y gradient excludes exact cell',i,q,x,y,gy,actual:Array.from(cy.slice(4*i,4*i+2))}))
     clippedCellChecks++
    }
   }
  }

  const {CLOUD_TRANSMISSION_BOUNDS}=await import('/src/render3d/CloudTransmissionBounds.ts')
  const {CloudTransmissionBounds}=await import('/src/engine/atmosphere/CloudTransmissionBounds.ts')
  const paths=[[0,0,-1600,0,1],[0,0,-1600,.49999,.50001],[1800,0,0,0,1],[0,1000,0,0,1],[0,1000,0,.849,.851],[0,0,0,0,1],[-3000,-300,1500,.2,.3]]
  for(let i=0;i<400;i++){const a=random(),b=random()<.5?Math.min(1,a+random()*.0001):a+(1-a)*random();paths.push([(random()-.5)*10000,(random()-.5)*4000,(random()-.5)*10000,a,b])}
  const pathData=new T.DataTexture(new Float32Array(paths.flatMap(p=>p.slice(0,4))),paths.length,1,T.RGBAFormat,T.FloatType);pathData.needsUpdate=true
  const endData=new T.DataTexture(new Float32Array(paths.map(p=>p[4])),paths.length,1,T.RedFormat,T.FloatType);endData.needsUpdate=true
  const pathTarget=new T.WebGLRenderTarget(paths.length,1,{type:T.FloatType,depthBuffer:false})
  const rayMaterial=new T.RawShaderMaterial({defines:{...(signed?{CLOUD_FIELD_SIGNED:1}:{}),...(clipped?{CB_CLIPPED_GRADIENT:1}:{})},glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
   uniforms:{cloudBoundsEven:{value:bounds.even},cloudBoundsOdd:{value:bounds.odd},cloudBoundsMap:{value:cloud},cloudBoundsEye:{value:new T.Vector3()},cloudBoundsMapEye:{value:new T.Vector3()},cloudBoundsProjection:{value:new T.Vector3()},cloudBoundsThrough:{value:.3},paths:{value:pathData},ends:{value:endData}},
   vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform sampler2D paths,ends;out vec4 result;
   ${CLOUD_TRANSMISSION_BOUNDS}
   void main(){ivec2 pixel=ivec2(int(gl_FragCoord.x),0);vec4 p=texelFetch(paths,pixel,0);float b=texelFetch(ends,pixel,0).r;CloudTransmissionRange r=cloudTransmissionBounds(p.xyz,p.w,b);result=vec4(r.value,r.derivative);if(!r.valid)result=vec4(uintBitsToFloat(2143289344u));}`})
  quad.material=rayMaterial
  let rayCases=0,raySamples=0
  for(const config of [
   {eye:[0,0,0],mapEye:[0,0,0],projection:[0,0,1000]},
   {eye:[-120,40,70],mapEye:[-100,0,100],projection:[1.2,-.7,1000]},
   {eye:[1000000,120,1000000],mapEye:[1000000,0,1000000],projection:[-.3,.4,1000]},
   {eye:[0,0,0],mapEye:[0,0,0],projection:[10,-5,300],through:-.3},
  ]){
   const u=rayMaterial.uniforms;u.cloudBoundsThrough.value=signed?(config.through??.3):.3;u.cloudBoundsEye.value.fromArray(config.eye);u.cloudBoundsMapEye.value.fromArray(config.mapEye);u.cloudBoundsProjection.value.fromArray(config.projection)
   renderer.setRenderTarget(pathTarget);renderer.render(scene,camera)
   const out=new Float32Array(paths.length*4);renderer.readRenderTargetPixels(pathTarget,0,0,paths.length,1,out)
   const point=v=>({x:Math.fround(v[0]),y:Math.fround(v[1]),z:Math.fround(v[2])})
   for(let i=0;i<paths.length;i++){
    const p=paths[i].map(Math.fround),actual=Array.from(out.slice(i*4,i*4+4))
    check(actual.every(Number.isFinite),'invalid ray enclosure '+JSON.stringify({config,p,actual}))
    const field=new CloudTransmissionBounds({values:grid,size:97,domain:signed?[-1,1]:[0,1],eye:point(config.eye),mapEye:point(config.mapEye),projection:point(config.projection),throughAtEye:Math.fround(u.cloudBoundsThrough.value)},point(p))
    for(let j=0;j<=32;j++){
     const t=p[3]+(p[4]-p[3])*j/32,value=field.at(t)
     check(actual[0]<=value&&actual[1]>=value,JSON.stringify({config,p,t,value,actual}))
     if(j>0&&j<32){
      const dt=Math.min(1e-6,(p[4]-p[3])/1000)
      if(dt>0){const derivative=(field.at(t+dt)-field.at(t-dt))/(2*dt);check(derivative>=actual[2]-1e-4&&derivative<=actual[3]+1e-4,JSON.stringify({config,p,t,derivative,actual}))}
     }
     raySamples++
    }
    rayCases++
   }
  }
  const saved=grid.slice()
  for(const value of [NaN,Infinity,signed?-1.001:-.001,1.001]){
   grid[0]=value;cloud.needsUpdate=true;bounds.update(renderer,cloud)
   renderer.setRenderTarget(pathTarget);renderer.render(scene,camera)
   const out=new Float32Array(paths.length*4);renderer.readRenderTargetPixels(pathTarget,0,0,paths.length,1,out)
   check(Array.from(out).every(Number.isNaN),'invalid source certified, including outside fade')
  }
  grid.set(saved)
  for(const value of (signed?[-1,-.5,0,.5,1]:[0,.5,1])){
   grid.fill(value);cloud.needsUpdate=true;bounds.update(renderer,cloud)
   rayMaterial.uniforms.cloudBoundsThrough.value=value
   renderer.setRenderTarget(pathTarget);renderer.render(scene,camera)
   const out=new Float32Array(paths.length*4);renderer.readRenderTargetPixels(pathTarget,0,0,paths.length,1,out)
   for(let i=0;i<paths.length;i++)check(out[i*4]===value&&out[i*4+1]===value&&out[i*4+2]===0&&out[i*4+3]===0,'uniform field widened')
  }
  rayMaterial.uniforms.cloudBoundsProjection.value.set(Infinity,0,1000)
  renderer.setRenderTarget(pathTarget);renderer.render(scene,camera)
  const invalid=new Float32Array(paths.length*4);renderer.readRenderTargetPixels(pathTarget,0,0,paths.length,1,invalid)
  check(Array.from(invalid).every(Number.isNaN),'invalid projection accepted')
  rayMaterial.uniforms.cloudBoundsProjection.value.set(0,0,1000);rayMaterial.uniforms.cloudBoundsThrough.value=.3
  grid.set(saved);cloud.needsUpdate=true;bounds.update(renderer,cloud)
  const timings={}
  if(benchmark){
   const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2')
   check(extension,'GPU timer extension unavailable')
   const measure=async(fn)=>{
    const samples=[]
    for(let i=0;i<24;i++){
     const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query);fn();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
     while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
     check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'disjoint GPU timer')
     samples.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);gl.deleteQuery(query)
    }
    samples.sort((a,b)=>a-b);return {medianMs:samples[12],p95Ms:samples[22],minMs:samples[0],maxMs:samples[23]}
   }
   for(let i=0;i<8;i++)bounds.update(renderer,cloud)
   timings.hierarchy=await measure(()=>bounds.update(renderer,cloud))
   const full=new T.WebGLRenderTarget(1500,844,{type:T.FloatType,depthBuffer:false})
   const benchmarkMaterial=new T.RawShaderMaterial({defines:{...(signed?{CLOUD_FIELD_SIGNED:1}:{}),...(clipped?{CB_CLIPPED_GRADIENT:1}:{})},glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
    uniforms:{...rayMaterial.uniforms,intervals:{value:1}},vertexShader:rayMaterial.vertexShader,
    fragmentShader:`precision highp float;precision highp int;uniform int intervals;out vec4 result;
    ${CLOUD_TRANSMISSION_BOUNDS}
    void main(){vec3 ray=vec3((gl_FragCoord.x/1500.-.5)*1200.,(gl_FragCoord.y/844.-.5)*500.,-1600.);vec4 sum=vec4(0.);
    for(int i=0;i<intervals;i++){CloudTransmissionRange r=cloudTransmissionBounds(ray,float(i)/float(intervals),float(i+1)/float(intervals));sum+=vec4(r.value,r.derivative);}
    result=sum/float(intervals);}`})
   benchmarkMaterial.uniforms.cloudBoundsEye.value.set(0,0,0);benchmarkMaterial.uniforms.cloudBoundsMapEye.value.set(0,0,0);benchmarkMaterial.uniforms.cloudBoundsProjection.value.set(0,0,1000)
   quad.material=benchmarkMaterial
   for(const count of [1,8,32]){
    benchmarkMaterial.uniforms.intervals.value=count;renderer.setRenderTarget(full)
    for(let i=0;i<8;i++)renderer.render(scene,camera)
    timings['ray'+count]=await measure(()=>renderer.render(scene,camera))
   }
   benchmarkMaterial.dispose();full.dispose()
  }
  rayMaterial.dispose();pathData.dispose();endData.dispose();pathTarget.dispose();quad.material=material
  // NaN/out-of-domain field values must prevent certification throughout ancestor nodes.
  for(const bad of [NaN,Infinity,signed?-1.001:-.001,1.001]){
   grid[0]=bad;cloud.needsUpdate=true;bounds.update(renderer,cloud)
   for(let level=0;level<8;level++){
    const out=new Uint32Array(4);renderer.readRenderTargetPixels(bounds.targets[level&1],256-(256>>level),0,1,1,out)
    check(!decodeCloudBounds(out).valid,'invalid source lost at level '+level)
   }
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  bounds.dispose();cloud.dispose();caller.dispose();data.dispose();target.dispose();material.dispose();quad.geometry.dispose();renderer.dispose()
  return {signed,clipped,clippedCellChecks,gpu,nodes,queries:queries.length,maxSlack,maxPointWidth,rayCases,raySamples,timings}
 },{benchmark:process.env.BOUNDS_BENCH==='1',signed:process.env.SIGNED_BOUNDS==='1',clipped:process.env.CLIPPED_GRADIENT==='1'})
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
