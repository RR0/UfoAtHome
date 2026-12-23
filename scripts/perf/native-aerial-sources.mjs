// Native lazy direct-source atlas versus independent diagnostic shader; readbacks only for validation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
if(process.env.SOURCE_BUNDLE_TIMING==='1'&&process.env.SOURCE_BUNDLE!=='1')throw Error('SOURCE_BUNDLE_TIMING requires SOURCE_BUNDLE=1')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/native-source-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/native-source-harness')
 const result=await page.evaluate(async({sourceBundle,sourceBundleTiming,kernelBundle,kernelPrepared,kernelCoupledGeometry})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {AtmosphereTables}=await import('/src/render3d/AtmosphereTables.ts')
  const {AtmosphereProfile}=await import('/src/engine/atmosphere/AtmosphereProfile.ts')
  const reference=await import('/scripts/perf/atmosphere-history-volume.ts')
  const native=await import('/src/render3d/AerialVolume.ts')
  const r=new T.WebGLRenderer(),gl=r.getContext(),tables=new AtmosphereTables(r),check=(v,m)=>{if(!v)throw Error(m)}
  // Same isolation as PixelRead.now, including MRT attachments in this fixture:
  // the tables' asynchronous sharing can leave a pack buffer bound until its fence.
  const read=(...args)=>{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);r.readRenderTargetPixels(...args)}
  tables.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.14}));tables.advance(1000)
  tables.renderSkyViews(120,90,-60);await tables.readSkyView('sun')
  check(gl.getError()===gl.NO_ERROR,'WebGL initialization error')
  const target=new T.WebGLRenderTarget(reference.pathWidth,reference.pathHeight,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:AtmosphereTables.COMMON+reference.pathFragment,uniforms:tables.pathsMaterial.uniforms})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
  const multipleFunction=`vec3 radiance(vec2 uv, float c) {
    return textureLod(uTerms, uv + vec2(2.0/3.0, 0.0), 0.0).rgb;
  }`;
  const multipleFragment=native.pathFragment.replace(/vec3 radiance\(vec2 uv, float c\) \{[\s\S]*?\n  \}/,multipleFunction);
  check(multipleFragment!==native.pathFragment,'Native multiple function extraction failed');
  const multipleTarget=new T.WebGLRenderTarget(native.pathWidth,native.pathHeight,{type:T.FloatType,depthBuffer:false});
  const multipleMaterial=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:material.vertexShader,fragmentShader:AtmosphereTables.COMMON+multipleFragment,uniforms:tables.pathsMaterial.uniforms});
  // Frozen baseline shader dimensions: deliberately independent of the helper.
  const tiles=5,directions=193,angles=145,distances=25;
  check(native.pathWidth===tiles*directions&&native.pathHeight===tiles*angles,'Legacy sampling fixture dimensions changed');
  const sampleTarget=new T.WebGLRenderTarget(513,1,{count:3,type:T.FloatType,depthBuffer:false});
  const sampleMaterial=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:material.vertexShader,
   uniforms:{fogColor:{value:{volume:null,scale:.00017,replaced:new T.Vector4(0,0,0,120)}}},
   fragmentShader:`precision highp float;precision highp int;
   struct Airlight{sampler2D volume;float scale;vec4 replaced;};uniform Airlight fogColor;
   ${native.aerialSampling}

  vec3 legacyAerialSlice(float tile, vec2 uv) {
    vec2 start = vec2(mod(tile, ${tiles}.0), floor(tile / ${tiles}.0));
    return textureLod(fogColor.volume, (uv + start) / ${tiles}.0, 0.0).rgb;
  }
  vec3 legacyAerialPath(vec3 ray, float azimuth) {
    float d = length(ray);
    float fraction = min(1.0, max(d / 65536.0, -ray.y / fogColor.replaced.w));
    float q = sqrt(fraction);
    float col = ${distances-1}.0 * q / (q + sqrt(1.0 - fraction));
    float elevation = asin(clamp(ray.y / max(d, 1e-8), -1.0, 1.0));
    float row = (1.0 + sign(elevation)*sqrt(abs(elevation)*0.63661977236758)) * ${(angles-1)/2}.0;
    vec2 uv = (vec2(azimuth * ${directions-1}.0, row) + 0.5) / vec2(${directions}.0, ${angles}.0);
    float tile = min(floor(col), ${distances-2}.0);
    return max(vec3(0.0), mix(legacyAerialSlice(tile, uv), legacyAerialSlice(tile + 1.0, uv), col - tile)) * fogColor.scale;
  }

   layout(location=0)out vec4 current;layout(location=1)out vec4 legacy;layout(location=2)out vec4 raw;
   void main(){
    float i=floor(gl_FragCoord.x),azimuth=fract(i*.6180339887498949),elevation=(fract(i*.4142135623730951)*2.-1.)*1.5707963267948966;
    float distance=exp2(mod(i,40.)*.6-8.);
    vec3 ray=distance*vec3(sin(azimuth*6.283185307179586)*cos(elevation),sin(elevation),-cos(azimuth*6.283185307179586)*cos(elevation));
    current=vec4(aerialPath(ray,azimuth),1.);legacy=vec4(legacyAerialPath(ray,azimuth),1.);raw=vec4(aerialPathSource(ray,azimuth),1.);
   }`});
  const bundleRows=[],bundleVerify=sourceBundle?(await import('/scripts/perf/verify-aerial-source-bundles.mjs')).verifyAerialSourceBundles:undefined
  const kernelVerifier=kernelBundle?(await import('/scripts/perf/verify-aerial-kernel-bundles.mjs')).verifyAerialKernelBundles:undefined
  const kernelVerify=kernelVerifier?(t,r,s,v,f=0)=>kernelVerifier(t,r,s,v,f,kernelPrepared,kernelCoupledGeometry):undefined
  const kernelRows=[]
  const rows=[];let previous,checks=0,negative=0
  for(const [altitude,sun,moon,sunScale=1,moonScale=.000002] of [[120,90,-60],[120,.2,20],[1500,-6,35],[120,-18,35,0,.000002],[120,-18,-25],[120,-6,-25],[120,90,35],[10000,-6,35],[120,-18,-25,0,0]]){
   tables.renderSkyViews(altitude,sun,moon);const total=tables.aerialTexture(20,33,sunScale,moonScale),rt=total.renderTarget
   check(gl.getError()===gl.NO_ERROR,'WebGL total error')
   if(previous)check(!tables.isAerialDirectCurrent(previous),'Old direct epoch remained current')
   const before=new Float32Array(rt.width*rt.height*4);read(rt,0,0,rt.width,rt.height,before)
   let negativeTotalComponents=0,totalMinimum=Infinity;
   for(let i=0;i<before.length;i++){
    check(Number.isFinite(before[i])&&(i%4!==3||before[i]===1),JSON.stringify({message:'Invalid total atlas',i,altitude,sun,moon,rgba:Array.from(before.slice(0,4)),contextLost:gl.isContextLost()}));
    if(i%4!==3){if(before[i]<0)negativeTotalComponents++;totalMinimum=Math.min(totalMinimum,before[i])}
   }
   const wall=performance.now(),source=tables.aerialDirectSources(),firstCallMs=performance.now()-wall
   check(gl.getError()===gl.NO_ERROR,'WebGL direct build error')
   check(source&&tables.isAerialDirectCurrent(source),'Native direct source missing')
   check(source.altitudeM===altitude&&source.sunScale===sunScale&&source.moonScale===moonScale,'Wrong native source units/parameters')
   check(tables.aerialDirectSources()===source,'Unchanged source rebuilt')
   const actual=new Float32Array(target.width*target.height*4);read(source.texture.renderTarget,0,0,target.width,target.height,actual)
   r.setRenderTarget(target);r.render(scene,camera)
   const expected=new Float32Array(actual.length);read(target,0,0,target.width,target.height,expected)
   for(let i=0;i<actual.length;i++){check(Number.isFinite(actual[i])&&actual[i]===expected[i]&&(i%4!==3||actual[i]===1),'Native source differs from independent shader at '+i);if(actual[i]<0)negative++;checks++}
   if(kernelVerify)kernelRows.push({altitude,sun,moon,...await kernelVerify(T,r,source,actual)})
   if(bundleVerify)bundleRows.push({altitude,sun,moon,sunScale,moonScale,...await bundleVerify(T,r,source,actual,sourceBundleTiming)})
   scene.children[0].material=multipleMaterial;r.setRenderTarget(multipleTarget);r.render(scene,camera);scene.children[0].material=material;
   const multiple=new Float32Array(before.length);read(multipleTarget,0,0,multipleTarget.width,multipleTarget.height,multiple);
   let decompositionChecks=0,maximumDecompositionBudgetRatio=0;
   for(let i=0;i<before.length;i++){
    check(Number.isFinite(multiple[i])&&(i%4!==3||multiple[i]===1),'Invalid multiple atlas at '+i);
    if(i%4===3)continue;
    const sunDirect=actual[i],moonDirect=actual[i+before.length],diffuse=multiple[i];
    const error=Math.abs(before[i]-(sunDirect+moonDirect+diffuse));
    // Independent shader grouping changes Float32 rounding. This engineering
    // allowance is not a proof of spectral/LUT accuracy or a visual tolerance.
    const budget=16*2**-23*(Math.abs(before[i])+Math.abs(sunDirect)+Math.abs(moonDirect)+Math.abs(diffuse))+1e-30;
    check(error<=budget,'Signed native decomposition exceeds Float32 allowance at '+i);
    maximumDecompositionBudgetRatio=Math.max(maximumDecompositionBudgetRatio,error/budget);decompositionChecks++;
   }
   sampleMaterial.uniforms.fogColor.value.volume=total;sampleMaterial.uniforms.fogColor.value.replaced.w=altitude;
   scene.children[0].material=sampleMaterial;r.setRenderTarget(sampleTarget);r.render(scene,camera);scene.children[0].material=material;
   const sampled=Array.from({length:3},()=>new Float32Array(513*4));for(let i=0;i<3;i++)read(sampleTarget,0,0,513,1,sampled[i],0,i);
   check(sampled[0].every((v,i)=>Number.isFinite(v)&&v===sampled[1][i]&&(i%4!==3||v===1)),'Raw helper changed native path result');
   check(sampled[2].every(Number.isFinite),'Nonfinite raw native path');
   const after=new Float32Array(before.length);read(rt,0,0,rt.width,rt.height,after)
   check(after.every((v,i)=>v===before[i]),'Direct request modified total atlas')
   const u=material.uniforms.uSunMoon.value;check(u.x===source.sunAzimuthRad&&u.y===source.moonAzimuthRad&&u.z===source.sunScale&&u.w===source.moonScale,'Direct request modified native illumination')
   let negativeRawPathSamples=0;
   for(let i=0;i<sampled[2].length;i++)if(i%4!==3&&sampled[2][i]<0)negativeRawPathSamples++;
   rows.push({altitude,sun,moon,negativeRawPathSamples,revision:source.revision,firstCallMs,sunScale,moonScale,negativeTotalComponents,totalMinimum,decompositionChecks,maximumDecompositionBudgetRatio,nativePathChecks:513*4});previous=source
  }
  let kernelStress;const kernelFaults=[]
  if(kernelVerify){
   // Signed source with distance oscillation and a discontinuous meridian;
   // this stresses interpolation, not a physical sky claim.
   const values=new Float32Array(native.pathWidth*native.directPathHeight*4)
   for(let y=0;y<native.directPathHeight;y++)for(let x=0;x<native.pathWidth;x++){
    const node=Math.floor(y%725/145)*5+Math.floor(x/193),v=Math.sin(node*2.7)*3+(x%193<96?-.7:.7)+(y%145-72)*.001
    values.set([v,-v,v*.2,1],(y*native.pathWidth+x)*4)
   }
   const texture=new T.DataTexture(values,native.pathWidth,native.directPathHeight,T.RGBAFormat,T.FloatType);texture.needsUpdate=true
   const stress={texture,altitudeM:120}
   kernelStress=await kernelVerify(T,r,stress,values)
   for(const fault of [1,2,3])kernelFaults.push({fault,...await kernelVerify(T,r,stress,values,fault)})
   texture.dispose();check(gl.getError()===gl.NO_ERROR,'Kernel bundle stress WebGL error')
  }
  const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
  const timings=[]
  tables.renderSkyViews(120,35,20)
  let bundleSeamStress;const bundleFaults=[]
  if(bundleVerify){
   // Deliberately discontinuous meridian, signed RGB and NearestFilter: this
   // checks explicit interpolation/seam handling, not a physical sky claim.
   const values=new Float32Array(native.pathWidth*native.directPathHeight*4)
   for(let y=0;y<native.directPathHeight;y++)for(let x=0;x<native.pathWidth;x++){
    const index=(y*native.pathWidth+x)*4,v=((x%193)-10.6666666666667)*.02+((y%145)-72)*.001
    values.set([v,-v,v*.5,1],index)
   }
   const texture=new T.DataTexture(values,native.pathWidth,native.directPathHeight,T.RGBAFormat,T.FloatType)
   texture.minFilter=texture.magFilter=T.NearestFilter;texture.needsUpdate=true
   try{
    bundleSeamStress=await bundleVerify(T,r,{texture},values)
    for(const mode of ['invalid-alpha','nan-source','infinite-source']){
     for(let i=0;i<values.length;i+=4){values[i]=mode==='nan-source'?NaN:mode==='infinite-source'?Infinity:1;values[i+3]=mode==='invalid-alpha'?0:1}
     texture.needsUpdate=true
     bundleFaults.push({mode,...await bundleVerify(T,r,{texture},values,false,false)})
    }
   }finally{texture.dispose()}
   const wrong=new T.DataTexture(new Float32Array([1,-1,.5,1]),1,1,T.RGBAFormat,T.FloatType);wrong.needsUpdate=true
   try{bundleFaults.push({mode:'wrong-atlas-size',...await bundleVerify(T,r,{texture:wrong},new Float32Array(4),false,false)})}finally{wrong.dispose()}
  }
  for(let round=0;round<36;round++){
   tables.aerialTexture(20,33,1+round*.000001,.000002)
   const pair={},variants=[['native',()=>tables.aerialDirectSources()],['reference',()=>{r.setRenderTarget(target);r.render(scene,camera)}]]
   if(round%2)variants.reverse()
   for(const [name,draw] of variants){
    const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);draw();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
    while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5))
    check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint source timer');pair[name]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
   }
   if(round>=6)timings.push(pair)
  }
  const samplingTarget=new T.WebGLRenderTarget(128,128,{type:T.FloatType,depthBuffer:false});
  const samplingPrefix=sampleMaterial.fragmentShader.slice(0,sampleMaterial.fragmentShader.indexOf('layout(location=0)out vec4 current'));
  const samplingMaterials=['aerialPath','legacyAerialPath'].map(fn=>new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,vertexShader:material.vertexShader,uniforms:sampleMaterial.uniforms,fragmentShader:samplingPrefix+`
   out vec4 result;
   void main(){
    float i=floor(gl_FragCoord.x)+128.*floor(gl_FragCoord.y),azimuth=fract(i*.6180339887498949),elevation=(fract(i*.4142135623730951)*2.-1.)*1.5707963267948966;
    float distance=exp2(mod(i,40.)*.6-8.);
    vec3 ray=distance*vec3(sin(azimuth*6.283185307179586)*cos(elevation),sin(elevation),-cos(azimuth*6.283185307179586)*cos(elevation));
    result=vec4(${fn}(ray,azimuth),1.);
   }`}));
  const samplingTimings=[];
  for(let round=0;round<36;round++){
   const pair={};
   for(const i of round%2?[1,0]:[0,1]){
    scene.children[0].material=samplingMaterials[i];r.setRenderTarget(samplingTarget);
    // Bind/upload/compile before the timer, then time only the warmed draw.
    r.render(scene,camera);
    const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);r.render(scene,camera);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush();
    while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5));
    check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint sampling timer');pair[i===0?'current':'legacy']=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);
   }
   if(round>=6)samplingTimings.push(pair);
  }
  scene.children[0].material=material;samplingTarget.dispose();samplingMaterials.forEach(m=>m.dispose());
  tables.invalidate();check(!tables.isAerialDirectCurrent(previous)&&!tables.aerialDirectSources(),'Invalidated source still advertised')
  check(gl.getError()===gl.NO_ERROR,'WebGL error '+gl.getError())
  const bytes=target.width*target.height*16
  tables.dispose();material.dispose();sampleMaterial.dispose();sampleTarget.dispose();multipleMaterial.dispose();multipleTarget.dispose();geometry.dispose();target.dispose();r.dispose()
  return {kernelRows:kernelBundle?kernelRows:undefined,kernelStress,kernelFaults:kernelBundle?kernelFaults:undefined,bundleRows:sourceBundle?bundleRows:undefined,bundleSeamStress,bundleFaults:sourceBundle?bundleFaults:undefined,checks,negativeRawComponents:negative,bytes,rows,timings,samplingTimings}
 },{sourceBundle:process.env.SOURCE_BUNDLE==='1',sourceBundleTiming:process.env.SOURCE_BUNDLE_TIMING==='1',kernelBundle:process.env.KERNEL_BUNDLE==='1',kernelPrepared:process.env.KERNEL_PREPARED==='1',kernelCoupledGeometry:process.env.KERNEL_COUPLED_GEOMETRY==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
