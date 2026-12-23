// Independent explicit-field bindings and clipped-gradient validation; diagnostic only.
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
 await page.route('**/multi-cloud-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/multi-cloud-harness')
 const result=await page.evaluate(async({clippedCells})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {CloudFieldBounds,CLOUD_BOUNDS_QUERY,CLOUD_BOUNDS_TIGHTEN}=await import('/src/render3d/CloudFieldBounds.ts')
  const {CLOUD_TRANSMISSION_BOUNDS}=await import('/src/render3d/CloudTransmissionBounds.ts')
  const {CloudTransmissionBounds}=await import('/src/engine/atmosphere/CloudTransmissionBounds.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  const grids=[0,1].map((_,k)=>Float32Array.from({length:97*97},(_,i)=>k?Math.sin((i%97)*.17)*Math.cos(Math.floor(i/97)*.21):.5+.4*Math.sin((i%97)*.13)*Math.cos(Math.floor(i/97)*.19)))
  const maps=grids.map(g=>{const t=new T.DataTexture(g,97,97,T.RedFormat,T.FloatType);t.needsUpdate=true;return t}),trees=[new CloudFieldBounds(),new CloudFieldBounds(true)]
  trees.forEach((b,i)=>b.update(r,maps[i]))
  let seed=217;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
  const queries=[[48.123,52.345,48.123,52.345],[48,64,48,64],[0,0,0,0],[96,96,96,96],[47.75,63.9,48.25,64.1],[-5,-6,101,109],[-3,-3,-1,-1],[97,95,98,99],[48-2e-6,49-2e-6,48+2e-6,49+2e-6]]
  for(let i=0;i<200;i++){const x=random()*100-2,y=random()*100-2,width=i<180?random()*.2:random()*96,height=i<180?random()*.2:random()*96;queries.push([x,y,x+width,y+height])}
  for(const [x,y] of [[48,48],[0,0],[95.7,95.7],[-2,48],[48,-2]])for(const length of [2.2,5.7,6.99,8.1]){
   queries.push([x,y,x+.15,y+length],[x,y,x+length,y+.15])
  }
  const data=new T.DataTexture(new Float32Array(queries.flat()),queries.length,1,T.RGBAFormat,T.FloatType);data.needsUpdate=true
  const common={cloudBoundsEven:{value:trees[0].even},cloudBoundsOdd:{value:trees[0].odd},uOtherEven:{value:trees[1].even},uOtherOdd:{value:trees[1].odd},uOld:{value:maps[0]},uNew:{value:maps[1]},uQuery:{value:data}}
  const vertex='in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}'
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,defines:{CLOUD_CLIPPED_LONG_CELLS:clippedCells},depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:vertex,uniforms:common,
   fragmentShader:`precision highp float;precision highp int;uniform sampler2D uOld,uNew,uQuery;uniform highp usampler2D uOtherEven,uOtherOdd;
   layout(location=0)out vec4 outOld;layout(location=1)out vec4 outNew;layout(location=2)out vec4 outValue;layout(location=3)out vec4 outValid;
   ${CLOUD_BOUNDS_QUERY}${CLOUD_BOUNDS_TIGHTEN}
   void main(){vec4 q=texelFetch(uQuery,ivec2(gl_FragCoord.xy),0);CloudRawBounds a=cloudRawBoundsClipped(uOld,q.xy,q.zw,cloudBoundsEven,cloudBoundsOdd),b=cloudRawBoundsClipped(uNew,q.xy,q.zw,uOtherEven,uOtherOdd);
    outOld=vec4(a.dx,a.dy);outNew=vec4(b.dx,b.dy);outValue=vec4(a.value,b.value);outValid=vec4(a.valid?1.:0.,b.valid?1.:0.,0.,0.);}`})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad)
  const target=new T.WebGLRenderTarget(queries.length,1,{count:4,type:T.FloatType,depthBuffer:false})
  r.setRenderTarget(target);r.render(scene,camera)
  const output=Array.from({length:4},()=>new Float32Array(queries.length*4));output.forEach((a,i)=>r.readRenderTargetPixels(target,0,0,queries.length,1,a,0,i))
  let samples=0;const pointWidths=[]
  for(let k=0;k<2;k++)for(let index=0;index<queries.length;index++){
   const q=queries[index].map(Math.fround),lo=q.slice(0,2).map(v=>Math.max(0,Math.min(96,v))),hi=q.slice(2).map(v=>Math.max(0,Math.min(96,v))),gradient=Array.from(output[k].slice(index*4,index*4+4)),value=Array.from(output[2].slice(index*4+k*2,index*4+k*2+2))
   check(output[3][index*4+k]===1,'Invalid supported rectangle')
   const start=lo.map(v=>Math.max(0,Math.min(95,Math.ceil(v)-1))),end=hi.map(v=>Math.max(0,Math.min(95,Math.floor(v))))
   for(let j=start[1];j<=end[1];j++)for(let i=start[0];i<=end[0];i++){
    const a=grids[k][j*97+i],b=grids[k][j*97+i+1],c=grids[k][(j+1)*97+i],d=grids[k][(j+1)*97+i+1]
    for(const u of [Math.max(0,Math.min(1,lo[0]-i)),Math.max(0,Math.min(1,hi[0]-i))])for(const v of [Math.max(0,Math.min(1,lo[1]-j)),Math.max(0,Math.min(1,hi[1]-j))]){
     const x=q[2]<0||q[0]>96?0:(b-a)*(1-v)+(d-c)*v,y=q[3]<0||q[1]>96?0:(c-a)*(1-u)+(d-b)*u,t=(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v
     check(gradient[0]<=x&&gradient[1]>=x&&gradient[2]<=y&&gradient[3]>=y,JSON.stringify({k,index,q,x,y,gradient}))
     check(value[0]<=t&&value[1]>=t,'Lost bilinear value');samples++
    }
   }
   if(q[0]<=0||q[2]>=96)check(gradient[0]<=0&&gradient[1]>=0,'Missing clamped X derivative')
   if(q[1]<=0||q[3]>=96)check(gradient[2]<=0&&gradient[3]>=0,'Missing clamped Y derivative')
   if(index===0)pointWidths.push([gradient[1]-gradient[0],gradient[3]-gradient[2]])
  }
  check(pointWidths.every(w=>w.every(v=>v<.00002)),'Point gradient did not converge')
  // One shader, two actual fields and different geometry/domain parameters.
  const paths=Array.from({length:queries.length},(_,i)=>[(random()-.5)*6000,(random()-.5)*2400,(random()-.5)*6000,Math.fround(i%3===0?0:random()*.9)])
  const ends=Float32Array.from(paths,p=>Math.fround(p[3]+(1-p[3])*random()))
  data.image.data.set(paths.flat());data.needsUpdate=true
  const endMap=new T.DataTexture(ends,queries.length,1,T.RedFormat,T.FloatType);endMap.needsUpdate=true
  const config=[{eye:[0,20,0],mapEye:[0,0,0],projection:[.2,-.1,1000],through:.3},{eye:[-35,40,70],mapEye:[-5,0,10],projection:[-.5,.4,900],through:-.2}]
  const vectors=c=>Object.fromEntries(['eye','mapEye','projection'].map(key=>[key,new T.Vector3(...c[key])]))
  const v=config.map(vectors)
  const rayMaterial=new T.RawShaderMaterial({glslVersion:T.GLSL3,defines:{CLOUD_CLIPPED_LONG_CELLS:clippedCells},depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:vertex,
   uniforms:{...common,ends:{value:endMap},cloudBoundsMap:{value:maps[0]},cloudBoundsEye:{value:v[0].eye},cloudBoundsMapEye:{value:v[0].mapEye},cloudBoundsProjection:{value:v[0].projection},cloudBoundsThrough:{value:config[0].through},uEye:{value:v[1].eye},uMapEye:{value:v[1].mapEye},uProjection:{value:v[1].projection},uThrough:{value:config[1].through}},
   fragmentShader:`precision highp float;precision highp int;uniform sampler2D uNew,uQuery,ends;uniform highp usampler2D uOtherEven,uOtherOdd;uniform vec3 uEye,uMapEye,uProjection;uniform float uThrough;
   layout(location=0)out vec4 outOld;layout(location=1)out vec4 outNew;layout(location=2)out vec4 outValue;layout(location=3)out vec4 outValid;
   ${CLOUD_TRANSMISSION_BOUNDS}
   void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 q=texelFetch(uQuery,p,0);float b=texelFetch(ends,p,0).r;
    CloudTransmissionRange a=cloudTransmissionBounds(q.xyz,q.w,b),n=cloudTransmissionBundleBounds(q.xyz,q.xyz,q.w,b,uNew,uOtherEven,uOtherOdd,uEye,uMapEye,uProjection,uThrough,vec2(-1.,1.));
    outOld=vec4(a.value,a.derivative);outNew=vec4(n.value,n.derivative);outValue=vec4(0.);outValid=vec4(a.valid?1.:0.,n.valid?1.:0.,0.,0.);}`})
  quad.material=rayMaterial;r.setRenderTarget(target);r.render(scene,camera);output.forEach((a,i)=>r.readRenderTargetPixels(target,0,0,queries.length,1,a,0,i))
  let raySamples=0
  const point=a=>({x:Math.fround(a[0]),y:Math.fround(a[1]),z:Math.fround(a[2])})
  for(let k=0;k<2;k++)for(let i=0;i<paths.length;i++){
   const p=paths[i].map(Math.fround),c=config[k],field=new CloudTransmissionBounds({values:grids[k],size:97,domain:k?[-1,1]:[0,1],eye:point(c.eye),mapEye:point(c.mapEye),projection:point(c.projection),throughAtEye:Math.fround(c.through)},point(p)),bounds=Array.from(output[k].slice(i*4,i*4+4))
   check(output[3][i*4+k]===1,'Explicit field invalid')
   for(let j=0;j<=32;j++){
    const t=p[3]+(ends[i]-p[3])*j/32,value=field.at(t);check(bounds[0]<=value&&bounds[1]>=value,JSON.stringify({k,i,t,value,bounds}));raySamples++
    if(j>0&&j<32){const dt=Math.min(1e-6,(ends[i]-p[3])/1000);if(dt>0){const d=(field.at(t+dt)-field.at(t-dt))/(2*dt);check(d>=bounds[2]-1e-4&&d<=bounds[3]+1e-4,'Explicit derivative mismatch')}}
   }
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  maps.forEach(t=>t.dispose());trees.forEach(t=>t.dispose());data.dispose();endMap.dispose();target.dispose();quad.geometry.dispose();material.dispose();rayMaterial.dispose();r.dispose();return {rectangles:queries.length*2,samples,pointWidths,raySamples}
 },{clippedCells})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
