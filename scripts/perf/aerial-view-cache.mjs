// Actual surface rays + reversed D32F; an analytic transport field isolates cache correctness.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
let directory
try{
 if(process.env.LIVE_HARNESS==='1'){directory=mkdtempSync('scripts/perf/.aerial-view-cache-');writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><p>Contrôles numériques du cache atmosphérique GPU.</p>')}
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/view-cache-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:51873')+(directory?'/scripts/perf/'+basename(directory)+'/harness.html':'/view-cache-harness'))
 const result=await page.evaluate(async({bench})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {AerialFog}=await import('/src/render3d/AerialFog.ts')
  const {aerialCorrectionShader}=await import('/src/render3d/AerialComposition.ts')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {AerialViewCache,AERIAL_CACHE_GLSL,AERIAL_CACHE_ENCODING_GLSL}=await import('/src/render3d/AerialViewCache.ts')
  const r=new T.WebGLRenderer({reversedDepthBuffer:true});DepthBuffer.configure(r);r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping
  const gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  check(r.capabilities.reversedDepthBuffer,'Reversed depth unavailable')
  const width=32,height=32,camera=new T.PerspectiveCamera(20,1,.1,10000);DepthBuffer.camera(camera,true);camera.updateMatrixWorld(true)
  const parent=new T.WebGLRenderTarget(width,height,{count:3,type:T.FloatType,depthBuffer:true});DepthBuffer.target(parent,true,true)
  const coarse=new T.WebGLRenderTarget(width,height,{type:T.FloatType,depthBuffer:true});DepthBuffer.target(coarse,true,true);coarse.depthTexture.type=T.UnsignedIntType
  const cache=new AerialViewCache(r,width*height*24),tol=[1e-6,1e-6,1e-6],coefficient=new T.Vector3(.02,-.01,.025),sigma=new T.Vector3(1e-5,2e-5,3e-5)
  const uniforms={...cache.uniforms,uCoefficient:{value:coefficient},uSigma:{value:sigma},uForceFresh:{value:false}}
  const provider=AERIAL_CACHE_GLSL+`
   uniform vec3 uCoefficient,uSigma;uniform bool uForceFresh;bool cacheWasUsed=false;
   bool aerialPathCorrection(vec3 ray,out vec3 integral){
    cacheWasUsed=!uForceFresh&&aerialCachedPathCorrection(ray,integral);
    if(!cacheWasUsed)integral=uCoefficient*(1.-exp(-uSigma*length(ray)));
    return true;
   }
  `
  const material=new T.MeshBasicMaterial({color:0xffffff,fog:true})
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>',`#include <fog_pars_fragment>\n${provider}\nlayout(location=1)out vec4 testRay;layout(location=2)out vec4 testProof;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
    vec3 ray=vAerialWorld-cameraPosition,integral;aerialPathCorrection(ray,integral);
    gl_FragColor=vec4(integral,cacheWasUsed?1.:0.);testRay=vec4(ray,gl_FragCoord.z);testProof=vec4(0.);
    if(cacheWasUsed){vec4 p=aerialCacheClipFromRay*vec4(ray,1.);ivec2 size=textureSize(aerialCacheValue,0);ivec2 at=ivec2(floor((p.xy/p.w*.5+.5)*vec2(size)));testProof=texelFetch(aerialCacheCertificate,at,0);}
   `)
  }
  material.customProgramCacheKey=()=> 'view-cache-functional-v1'
  const scene=new T.Scene(),fog=new AerialFog();scene.fog=fog
  const geometry=new T.PlaneGeometry(2000,2000),surface=new T.Mesh(geometry,material);surface.position.z=-1600;scene.add(surface)
  const occluder=new T.Mesh(new T.PlaneGeometry(50,1000),material);occluder.position.z=-400;occluder.visible=false;scene.add(occluder)
  const production=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
   uniforms:{uDepth:{value:null},uRayFromClip:{value:new T.Matrix4()},uViewport:{value:new T.Vector4()},uCoefficient:{value:coefficient},uSigma:{value:sigma},uTolerance:{value:new T.Vector3()},uRadius:{value:.1},uQuantize24:{value:false},uFault:{value:0}},
   vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;
    uniform sampler2D uDepth;uniform mat4 uRayFromClip;uniform vec4 uViewport;uniform vec3 uCoefficient,uSigma,uTolerance;uniform float uRadius;uniform bool uQuantize24;uniform int uFault;
    layout(location=0)out vec4 value;layout(location=1)out vec4 proof;
    ${AERIAL_CACHE_GLSL}
    ${AERIAL_CACHE_ENCODING_GLSL}
    void main(){
     value=vec4(0.);proof=vec4(-1.,-1.,-1.,2.);
     ivec2 at=ivec2(gl_FragCoord.xy)+ivec2(uViewport.xy);float depth=texelFetch(uDepth,at,0).r;
     if(uQuantize24)depth=floor(depth*16777215.+.5)/16777215.;
     uint bits=floatBitsToUint(depth);if(bits<0x00800000u||bits>0x3f800000u)return;
     vec3 ray,rounding;if(!aerialCacheRay(uRayFromClip,gl_FragCoord.xy/uViewport.zw,depth,ray,rounding))return;
     float d=length(ray),shift=1.7320508075688772*(uRadius+max(rounding.x,max(rounding.y,rounding.z)));
     vec3 integral=uCoefficient*(1.-exp(-uSigma*d));
     // Exact-real mean value bound for homogeneous constant-source transport.
     // Include centre reconstruction and an explicit Float32 engineering pad.
     vec3 error=abs(uCoefficient)*uSigma*exp(-uSigma*max(0.,d-shift))*shift+.000004*abs(uCoefficient)+vec3(1.e-30);
     float radius=uRadius;
     if(uFault==1)error=vec3(uintBitsToFloat(0x7fc00000u));
     if(uFault==2)error=vec3(uintBitsToFloat(0x7f800000u));
     if(uFault==3)error=vec3(-1.);
     if(uFault==4)error=2.*uTolerance;
     if(uFault==5)radius=-1.;
     value=vec4(integral,depth);proof=aerialCacheEncodeCertificate(error,uTolerance,radius,rounding);
     if(uFault==6)value.a=0.;
     if(uFault==7)value.r=uintBitsToFloat(0x7fc00000u);
     if(uFault==8)value.a=uintBitsToFloat(0x7f800000u);
    }`})
  const quadScene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),quadGeometry=new T.PlaneGeometry(2,2);quadScene.add(new T.Mesh(quadGeometry,production))
  let epoch=0,productions=0
  const draw=(view=camera,target=parent,budget=tol)=>{r.setRenderTarget(target);return cache.withView(view,target,budget,()=>r.render(scene,view))}
  const build=(depth=parent.depthTexture,radius=.1,quantize24=false,fault=0,observerRadius=[0,0,0])=>{
   draw();const frame=cache.prepare(camera,parent,tol,observerRadius);check(frame,'Missing cache allocation')
   const u=production.uniforms;u.uDepth.value=depth;u.uRayFromClip.value.fromArray(frame.rayFromClip);u.uViewport.value.fromArray(frame.viewport);u.uTolerance.value.fromArray(frame.tolerance);u.uRadius.value=radius;u.uQuantize24.value=quantize24;u.uFault.value=fault
   r.setRenderTarget(frame.output);r.render(quadScene,quadCamera);r.setRenderTarget(parent)
   const captured=epoch;cache.commit(frame,()=>epoch===captured);productions++;return frame
  }
  const rows=[]
  const shot=(name,view=camera,target=parent,budget=tol)=>{
   draw(view,target,budget)
   const data=Array.from({length:3},()=>new Float32Array(target.width*target.height*4))
   for(let i=0;i<3;i++)r.readRenderTargetPixels(target,0,0,target.width,target.height,data[i],0,i)
   let hits=0,maxError=0,maxBudgetRatio=0
   for(let i=0;i<data[0].length;i+=4){
    const hit=data[0][i+3]===1;check(hit||data[0][i+3]===0,'Invalid cache-use flag');hits+=Number(hit)
    const d=Math.hypot(data[1][i],data[1][i+1],data[1][i+2]);check(d>0&&Number.isFinite(d),'Missing surface ray')
    for(let c=0;c<3;c++){
     const k=Math.fround(coefficient.getComponent(c)),s=Math.fround(sigma.getComponent(c)),expected=k*-Math.expm1(-s*d),error=Math.abs(expected-data[0][i+c]);
     const bound=hit?data[2][i+3]*Math.fround(tol[c])+1e-9:4e-6*Math.abs(k)+1e-9
     check(Number.isFinite(error)&&error<=bound,JSON.stringify({name,i,c,error,bound,hit,ray:Array.from(data[1].slice(i,i+4))}));maxError=Math.max(maxError,error);maxBudgetRatio=Math.max(maxBudgetRatio,error/bound)
    }
   }
   const row={name,hits,fresh:target.width*target.height-hits,pixels:target.width*target.height,maxError,maxBudgetRatio,productions,bytes:cache.bytes};rows.push(row);return row
  }
  build();check(shot('float32-still').hits===width*height,'Unchanged D32F rays rejected')
  check(shot('float32-repeat').hits===width*height&&productions===1,'Stable view recomputed')
  r.setRenderTarget(coarse);r.render(scene,camera);build(coarse.depthTexture)
  shot('requested-depth24');build(coarse.depthTexture,.1,true)
  const quantized=shot('fixed-depth24');check(quantized.hits<width*height*.1,JSON.stringify({message:'Depth24 precision control did not distinguish ray rejection',quantized}))
  build(parent.depthTexture,.6);camera.rotation.y=Math.atan(2*Math.tan(camera.fov*Math.PI/360)/width);camera.updateMatrixWorld(true)
  const rotated=shot('rotated');check(rotated.hits>width*height*.8,'Rotation did not reproject retained paths')
  camera.rotation.y=0;camera.updateMatrixWorld(true);occluder.visible=true
  const changed=shot('occluder');check(changed.hits>0&&changed.fresh>0,'Geometry change was not selectively rejected');occluder.visible=false
  camera.position.x=.01;camera.updateMatrixWorld(true);check(shot('translated-eye').hits===0,'Moved origin accepted without a transport certificate');camera.position.x=0;camera.updateMatrixWorld(true)
  // This fixture's homogeneous field is exactly independent of origin. The
  // observer-domain permission is certified here, not a generic motion threshold.
  build(parent.depthTexture,.1,false,0,[.1,.1,.1]);camera.position.set(.01,.02,.01);camera.updateMatrixWorld(true)
  check(shot('certified-observer-motion').hits===width*height,'Certified observer domain was not reused')
  camera.position.x=.2;camera.updateMatrixWorld(true);check(shot('outside-observer-domain').hits===0,'Observer outside certified domain accepted');camera.position.set(0,0,0);camera.updateMatrixWorld(true)
  epoch++;coefficient.multiplyScalar(1.01);check(shot('source-epoch').hits===0,'Stale source accepted')
  build(parent.depthTexture,.1);check(shot('smaller-budget',camera,parent,[1e-8,1e-8,1e-8]).hits===0,'Smaller current error budget ignored')
  for(const [code,label]of [[1,'nan-error'],[2,'infinite-error'],[3,'negative-error'],[4,'exhausted-error'],[5,'invalid-radius'],[6,'zero-depth'],[7,'nan-value'],[8,'infinite-depth']]){
   build(parent.depthTexture,.1,false,code);check(shot(label).hits===0,'Malformed cache record accepted '+label)
  }
  r.state.buffers.color.setMask(false);const untouched=cache.prepare(camera,parent,tol);cache.commit(untouched,()=>true);check(shot('unwritten-cells').hits===0,'Unwritten cache cells retained stale confidence')
  build()
  const other=camera.clone();check(shot('other-camera',other).hits===0,'Another camera reused the wrong view')
  check(cache.prepare(other,parent,tol)===undefined&&cache.views===1,'Memory budget exceeded')
  let benchmark
  if(bench){
   const big=new T.WebGLRenderTarget(1500,844,{type:T.HalfFloatType,samples:4,depthBuffer:true});DepthBuffer.target(big,true,true)
   const view=new T.PerspectiveCamera(20,1500/844,.1,10000);DepthBuffer.camera(view,true);view.updateMatrixWorld(true)
   const owner=new AerialViewCache(r),settings={uCoefficient:{value:coefficient},uSigma:{value:sigma},uForceFresh:{value:false}}
   const shaded=new T.MeshBasicMaterial({color:new T.Color(.1,.1,.1),fog:true})
   shaded.onBeforeCompile=shader=>{Object.assign(shader.uniforms,owner.uniforms,settings);shader.fragmentShader=aerialCorrectionShader(shader.fragmentShader).replace('void main() {',provider+'\nvoid main() {')}
   shaded.customProgramCacheKey=()=> 'view-cache-benchmark-v2'
   const rechecked=shaded.clone();rechecked.onBeforeCompile=shader=>{shaded.onBeforeCompile(shader);shader.fragmentShader='#define AERIAL_CACHE_RECHECK_PROJECTION\n'+shader.fragmentShader};rechecked.customProgramCacheKey=()=> 'view-cache-benchmark-rechecked-v2'
   const world=new T.Scene();world.fog=fog;const card=new T.Mesh(geometry,shaded);card.position.z=-1600;world.add(card)
   r.setRenderTarget(big);owner.withView(view,big,tol,()=>r.render(world,view))
   const wall=performance.now(),frame=owner.prepare(view,big,tol);check(frame,'Full-size cache budget failed');const firstPrepareMs=performance.now()-wall
   const u=production.uniforms;u.uDepth.value=big.depthTexture;u.uRayFromClip.value.fromArray(frame.rayFromClip);u.uViewport.value.fromArray(frame.viewport);u.uTolerance.value.fromArray(frame.tolerance);u.uRadius.value=.1;u.uQuantize24.value=false;u.uFault.value=0
   const produce=()=>{r.setRenderTarget(frame.output);r.render(quadScene,quadCamera)}
   const cold=performance.now();produce();const firstProduceSubmitMs=performance.now()-cold
   const captured=epoch;owner.commit(frame,()=>epoch===captured)
   const modes=['fresh','cached','rechecked','producer'],extension=gl.getExtension('EXT_disjoint_timer_query_webgl2'),timings=[];check(extension,'GPU timer unavailable')
   const drawMode=mode=>{
    if(mode==='producer'){produce();return}
    card.material=mode==='rechecked'?rechecked:shaded;settings.uForceFresh.value=mode==='fresh';r.setRenderTarget(big);owner.withView(view,big,tol,()=>r.render(world,view))
   }
   for(let round=0;round<36;round++){
    const pair={}
    for(let j=0;j<4;j++){
     const mode=modes[(round+j)%4];drawMode(mode)
     const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);drawMode(mode);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
     while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5))
     check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint cache timer');pair[mode]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
    }
    if(round>=6)timings.push(pair)
   }
   const images=[]
   for(const mode of ['fresh','cached','rechecked']){drawMode(mode);const data=new Uint16Array(1500*844*4);r.readRenderTargetPixels(big,0,0,1500,844,data);images.push(data)}
   let maxDifference=0
   for(let i=0;i<images[0].length;i++){const a=T.DataUtils.fromHalfFloat(images[0][i]),b=T.DataUtils.fromHalfFloat(images[1][i]);check(Number.isFinite(a)&&Number.isFinite(b),'Nonfinite benchmark image');maxDifference=Math.max(maxDifference,Math.abs(a-b));if(i%4===3)check(a===b,'Benchmark alpha changed')}
   check(maxDifference<=.001,'Cache changed benchmark image beyond format rounding')
   check(images[1].every((v,i)=>v===images[2][i]),'Projection-check variants changed the cached image')
   benchmark={width:1500,height:844,samples:4,bytes:owner.bytes,firstPrepareMs,firstProduceSubmitMs,maxDifference,timings,field:'Constant homogeneous analytic source; cache overhead control, not a native-atlas integration performance claim'}
   owner.dispose();shaded.dispose();rechecked.dispose();big.dispose()
  }
  parent.setSize(33,32);check(cache.bytes===0&&cache.views===0,'Resized target retained cache storage');check(shot('resized').hits===0,'Resized target accepted history')
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  const result={rows,benchmark,productions,storageBytesPerPixel:24,depthPrecision:'reversed Float32; requested unsigned-depth24 and explicit fixed-24 quantization controls',field:'Analytic homogeneous transport fixture, not a production native-atlas producer'}
  cache.dispose();parent.dispose();coarse.dispose();material.dispose();production.dispose();geometry.dispose();occluder.geometry.dispose();quadGeometry.dispose();fog.dispose();r.dispose();return result
 },{bench:process.env.CACHE_BENCH==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{try{await browser.close()}finally{if(directory)rmSync(directory,{recursive:true})}}
