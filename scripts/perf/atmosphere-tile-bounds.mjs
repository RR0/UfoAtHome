// Diagnostic only. Shared ray/transmission enclosures from reversed Float32 depth.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/atmosphere-tile-bounds-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/atmosphere-tile-bounds-harness')
 const result=await page.evaluate(async({benchmark})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {CloudFieldBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const {CloudTransmissionBounds}=await import('/src/engine/atmosphere/CloudTransmissionBounds.ts')
  const {AtmosphereTileBounds}=await import('/scripts/perf/atmosphere-tile-bounds.ts')
  const renderer=new T.WebGLRenderer({reversedDepthBuffer:true});DepthBuffer.configure(renderer)
  if(!renderer.capabilities.reversedDepthBuffer)throw Error('Requires reversed depth')
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
  const check=(v,m)=>{if(!v)throw Error(m)}
  const values=Float32Array.from({length:97*97},(_,i)=>.45+.4*Math.sin((i%97)*.17)*Math.cos(Math.floor(i/97)*.13))
  const map=new T.DataTexture(values,97,97,T.RedFormat,T.FloatType);map.needsUpdate=true
  const hierarchy=new CloudFieldBounds();hierarchy.update(renderer,map)
  const eye=new T.Vector3(0,120,0),mapEye=new T.Vector3(),projection=new T.Vector3(.2,-.4,1000),through=Math.fround(.3)
  const point=v=>({x:v.x,y:v.y,z:v.z})
  const width=33,height=19,tiles=new AtmosphereTileBounds(width,height)
  let rejected=false;const uninitialized=new CloudFieldBounds()
  try{tiles.field(renderer,uninitialized,map,eye,mapEye,projection,through)}catch{rejected=true}
  check(rejected,'uninitialized hierarchy accepted');uninitialized.dispose()
  const data=new Float32Array(width*height),source=new T.DataTexture(data,width,height,T.RedFormat,T.FloatType)
  const read=(target,index=0)=>{const a=new Float32Array(target.width*target.height*4);renderer.readRenderTargetPixels(target,0,0,target.width,target.height,a,0,index);return a}
  const uvRay=(camera,x,y,d)=>{
   const p=new T.Vector4((x+.5)/width*2-1,(y+.5)/height*2-1,d,1).applyMatrix4(camera.projectionMatrixInverse)
   const w=p.w;p.multiplyScalar(1/w);p.applyMatrix4(camera.matrixWorld)
   const origin=new T.Vector3().setFromMatrixPosition(camera.matrixWorld)
   return new T.Vector3(p.x-origin.x,p.y-origin.y,p.z-origin.z)
  }
  let rayCases=0,transmissionSamples=0,derivativeSamples=0,invalidPixels=0,maxFlatBoxWidth=0
  const widths=[]
  for(const kind of ['flat','silhouette','large-origin','off-axis','oblique','orthographic','invalid-depth']){
   const camera=kind==='orthographic'?new T.OrthographicCamera(-800,800,450,-450,.1,100000):new T.PerspectiveCamera(45,width/height,.1,100000)
   DepthBuffer.camera(camera,true)
   if(kind==='large-origin'){camera.position.set(1e6,120,-1e6);camera.rotation.y=.3}
   if(kind==='off-axis'){camera.projectionMatrix.elements[8]=.3;camera.projectionMatrix.elements[9]=-.2;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()}
   if(kind==='oblique')DepthBuffer.clip(camera,new T.Plane(new T.Vector3(.2,.1,-1).normalize(),-10),new T.Vector4(),new T.Vector4())
   camera.updateMatrixWorld(true)
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const distance=kind==='silhouette'&&x<13?800:1600
    const clip=new T.Vector4(0,0,-distance,1).applyMatrix4(camera.projectionMatrix)
    data[y*width+x]=clip.z/clip.w
    if(kind==='silhouette'&&x>=24)data[y*width+x]=0
   }
   if(kind==='invalid-depth'){data[0]=NaN;data[9]=Infinity;data[18]=-.1;data[27]=1.01}
   source.needsUpdate=true;tiles.depth(renderer,source,camera);tiles.field(renderer,hierarchy,map,eye,mapEye,projection,through)
   const lo=read(tiles.rays,0),hi=read(tiles.rays,1),field=read(tiles.transmission)
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const tx=Math.floor(x/8),ty=Math.floor(y/8),tile=ty*tiles.rays.width+tx,k=tile*4
    if(lo[k+3]<.5){invalidPixels++;continue}
    check(hi[k+3]===1,'inconsistent validity')
    const d=data[y*width+x];if(!(d>0&&d<=1&&Number.isFinite(d)))continue
    const ray=uvRay(camera,x,y,d)
    check([ray.x,ray.y,ray.z].every((v,c)=>v>=lo[k+c]&&v<=hi[k+c]),JSON.stringify({kind,x,y,ray,lo:Array.from(lo.slice(k,k+4)),hi:Array.from(hi.slice(k,k+4))}))
    if(kind==='flat')maxFlatBoxWidth=Math.max(maxFlatBoxWidth,hi[k+2]-lo[k+2])
    const reference=new CloudTransmissionBounds({values,size:97,eye:point(eye),mapEye:point(mapEye),projection:point(projection),throughAtEye:through},point(ray))
    for(let j=0;j<tiles.intervals;j++){
     const at=((j*tiles.rays.height+ty)*tiles.rays.width+tx)*4,lower=field[at],upper=field[at+1]
     check(lower>=0&&upper<=1&&lower<=upper,'invalid interval')
     for(let q=0;q<=4;q++){
      const t=(j+q/4)/tiles.intervals,value=reference.at(t)
      check(value>=lower&&value<=upper,JSON.stringify({kind,x,y,j,t,value,lower,upper}))
      transmissionSamples++
      if(q>0&&q<4){const dt=1e-6,derivative=(reference.at(t+dt)-reference.at(t-dt))/(2*dt);check(derivative>=field[at+2]-1e-4&&derivative<=field[at+3]+1e-4,JSON.stringify({kind,x,y,j,t,derivative,lower:field[at+2],upper:field[at+3]}));derivativeSamples++}
     }
     if(kind==='flat')widths.push(upper-lower)
    }
    rayCases++
   }
   if(kind==='invalid-depth')check(lo[3]===0&&lo[7]===0&&lo[11]===0&&lo[15]===0,'bad depth accepted')
  }
  // Homogeneous-denominator sign changes make the projective box unusable.
  const badCamera=new T.PerspectiveCamera(45,width/height,.1,100000);DepthBuffer.camera(badCamera,true)
  badCamera.projectionMatrixInverse.identity();badCamera.projectionMatrixInverse.elements[3]=2;badCamera.projectionMatrixInverse.elements[15]=0
  data.fill(.5);source.needsUpdate=true;tiles.depth(renderer,source,badCamera)
  const bad=read(tiles.rays)
  check(bad[(0*tiles.rays.width+2)*4+3]===0,'denominator crossing accepted')
  tiles.field(renderer,hierarchy,map,eye,mapEye,projection,through)
  const invalid=read(tiles.transmission)
  check(invalid[2*4]>invalid[2*4+1],'invalid tile lacks rejection sentinel')
  tiles.dispose();source.dispose()
  const timings={}
  if(benchmark){
   const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
   const large=new AtmosphereTileBounds(1500,844),depths=new Float32Array(1500*844)
   const camera=new T.PerspectiveCamera(45,1500/844,.1,100000);DepthBuffer.camera(camera,true);camera.updateMatrixWorld(true)
   const p=new T.Vector4(0,0,-1600,1).applyMatrix4(camera.projectionMatrix);depths.fill(p.z/p.w)
   const depth=new T.DataTexture(depths,1500,844,T.RedFormat,T.FloatType);depth.needsUpdate=true
   const depthPass=()=>large.depth(renderer,depth,camera),fieldPass=()=>large.field(renderer,hierarchy,map,eye,mapEye,projection,through)
   const measure=async(fn)=>{
    for(let i=0;i<8;i++)fn()
    const samples=[]
    for(let i=0;i<24;i++){
     const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);fn();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
     while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
     check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'disjoint timer')
     samples.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
    }
    samples.sort((a,b)=>a-b);return {medianMs:samples[12],p95Ms:samples[22],maxMs:samples[23]}
   }
   timings.depth=await measure(depthPass);timings.field=await measure(fieldPass)
   timings.rebuildAll=await measure(()=>{hierarchy.update(renderer,map);depthPass();fieldPass()})
   // Numerical use of shared GPU enclosures in the bounded integral reference.
   // This is a supplied-node model, not a validation of the physical radiance LUT.
   const {boundedScattering,meanDensity}=await import('/src/engine/atmosphere/BoundedScattering.ts')
   const shared=read(large.transmission),nodes=Array.from({length:25},(_,k)=>[.4+.04*k,2-.1*k,.6+.1*Math.sin(k*.4)])
   timings.integralCases=[]
   for(const x of [375,750,1125]){
    const y=422,p=new T.Vector4((x+.5)/1500*2-1,(y+.5)/844*2-1,depths[y*1500+x],1).applyMatrix4(camera.projectionMatrixInverse)
    const ray=new T.Vector3(p.x/p.w,p.y/p.w,p.z/p.w)
    const field=new CloudTransmissionBounds({values,size:97,eye:point(eye),mapEye:point(mapEye),projection:point(projection),throughAtEye:through},point(ray))
    const tx=Math.floor(x/8),ty=Math.floor(y/8)
    const enclose=(a,b,c)=>{
     let lo=Infinity,hi=-Infinity
     for(let j=Math.max(0,Math.ceil(a*32)-1);j<=Math.min(31,Math.floor(b*32));j++){
      const k=((j*large.rays.height+ty)*large.rays.width+tx)*4+c
      lo=Math.min(lo,shared[k]);hi=Math.max(hi,shared[k+1])
     }
     return [lo,hi]
    }
    const accuracy={absolute:[1e-8,1e-8,1e-8],relative:1e-4,maxIntervals:16384}
    const base={lengthM:ray.length(),riseM:ray.y,eyeHeightM:eye.y,atlasAltitudeM:120,airPerM:[8e-6,12e-6,25e-6],hazePerM:[3e-5,4e-5,6e-5],sourceNodes:nodes,throughAtEye:through,transmissionAt:t=>field.at(t)}
    const result=boundedScattering({...base,transmissionBounds:(a,b)=>enclose(a,b,0),transmissionDerivativeBounds:(a,b)=>enclose(a,b,2)},accuracy)
    const fine=[0,0,0],coarse=[0,0,0];let previous=[0,0,0],coarsePrevious=[0,0,0]
    const extent=Math.max(ray.length()/65536,-ray.y/120),steps=131072
    for(let i=1;i<=steps;i++){
     const t=i/steps,f=Math.min(1,extent*t),q=Math.sqrt(f),column=24*q/(q+Math.sqrt(1-f)),cell=Math.min(23,Math.floor(column)),s=column-cell
     const a=meanDensity(eye.y,ray.y*t,8000),b=meanDensity(eye.y,ray.y*t,1200)
     const next=[0,1,2].map(c=>Math.max(0,nodes[cell][c]*(1-s)+nodes[cell+1][c]*s)*-Math.expm1(-ray.length()*t*(base.airPerM[c]*a+base.hazePerM[c]*b)))
     const transmission=field.at((i-.5)/steps)-through
     for(let c=0;c<3;c++)fine[c]+=transmission*(next[c]-previous[c])
     if(i%2===0){const transmission=field.at((i-1)/steps)-through;for(let c=0;c<3;c++)coarse[c]+=transmission*(next[c]-coarsePrevious[c]);coarsePrevious=next}
     previous=next
    }
    const referenceDelta=fine.map((v,c)=>Math.abs(v-coarse[c])),error=result.value.map((v,c)=>Math.abs(v-fine[c]))
    check(error.every((e,c)=>e<=result.errorBound[c]+referenceDelta[c]*2),JSON.stringify({x,result,fine,error,referenceDelta}))
    const certified=literal=>literal.every((v,c)=>Math.abs(v-result.value[c])+result.errorBound[c]<=result.tolerance[c])
    const good=certified(fine),bad=certified(fine.map(v=>v+.01))
    check(!bad,'incorrect history certified')
    timings.integralCases.push({x,converged:result.converged,intervals:result.intervals,evaluations:result.evaluations,errorBound:result.errorBound,error,referenceDelta,correctHistoryCertified:good,incorrectHistoryCertified:bad})
   }
   timings.bytes=large.rays.width*large.rays.height*16*(2+large.intervals)+256*128*16*2
   large.dispose();depth.dispose()
  }
  widths.sort((a,b)=>a-b)
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  hierarchy.dispose();map.dispose();renderer.dispose()
  return {gpu,rayCases,transmissionSamples,derivativeSamples,invalidPixels,maxFlatBoxWidth,smallFixtureTransmissionWidth:{median:widths[Math.floor(widths.length*.5)],p95:widths[Math.floor(widths.length*.95)]},timings}
 },{benchmark:process.env.BOUNDS_BENCH==='1'})
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
