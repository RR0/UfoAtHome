// Native material fog composition, signed integrals, adjacency and alpha order.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
let directory
try{
 if(process.env.LIVE_HARNESS==='1'){directory=mkdtempSync('scripts/perf/.native-composition-');writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body></body>')}
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/native-composition-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:51873')+(directory?'/scripts/perf/'+basename(directory)+'/harness.html':'/native-composition-harness'))
 const result=await page.evaluate(async({strictFallback,collectFailures})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {AerialFog}=await import('/src/render3d/AerialFog.ts')
  const {aerialCorrectionShader}=await import('/src/render3d/AerialComposition.ts')
  const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const r=new T.WebGLRenderer({reversedDepthBuffer:true});DepthBuffer.configure(r);r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping
  const gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  check(r.capabilities.reversedDepthBuffer,'Reversed depth unavailable')
  const width=32,height=32,camera=new T.PerspectiveCamera(20,1,.1,10000);DepthBuffer.camera(camera,true);camera.updateMatrixWorld(true)
  const fog=new AerialFog(),air=new AerialPerspective(.14)
  const sourceData=new Float32Array(16),source=new T.DataTexture(sourceData,2,2,T.RGBAFormat,T.FloatType);source.needsUpdate=true
  const nativeChunks=[T.ShaderChunk.fog_pars_fragment,T.ShaderChunk.fog_fragment]
  const legacyLight=`          vec3 aerialLight(vec3 ray) {
            // North is -Z and east +X. Interpolate around the closed ring.
            // Extend it over the unit disc by linear interpolation towards
            // the azimuthal mean on the vertical axis (no pole or seam).
            float horizontal = length(ray.xz);
            vec3 mean = vec3(fogColor.r, fogColor.g, fogColor.b);
            if (fogColor.through == 0.0) return mean;
            float azimuth = horizontal > 0.0 ? fract(atan(ray.x, -ray.z) * 0.15915494309189535) : 0.0;
            if (fogColor.scale > 0.0) {
              mean += fogColor.through * (aerialPath(ray, azimuth) - fogColor.replaced.xyz);
            }
            if (!fogColor.pattern || horizontal == 0.0) return max(mean, vec3(0.0));
            float bin = azimuth * 360.0;
            int i = min(int(bin), 359);
            vec3 a = texelFetch(fogColor.ring, ivec2(i, 0), 0).rgb;
            vec3 b = texelFetch(fogColor.ring, ivec2((i + 1) % 360, 0), 0).rgb;
            return max(vec3(0.0), mean + mix(a, b, bin - float(i)) * (fogColor.through * horizontal / length(ray)));
          }`
  const legacyFragment=`
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          float fogFactor = 1.0 - exp(-fogDensity * fogDensity * dot(vAerialWorld - cameraPosition, vAerialWorld - cameraPosition));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
        #else
          vec3 airlight = aerialLight(vAerialWorld - cameraPosition);
          #ifdef AERIAL_ADJACENCY
            // The ground's own share was laid in already, from the ground round it (see AerialFog.ground): only the sky's is laid here.
            vec3 aerialTransmittance;
            vec3 aerialGround;
            float aerialElevation;
            aerialAdjacency(aerialTransmittance, aerialGround, aerialElevation);
            vec3 aerialKept = aerialTransmittance + aerialGround * (1.0 - aerialTransmittance);
            gl_FragColor.rgb = gl_FragColor.rgb * aerialKept + airlight * (1.0 - aerialKept);
          #else
            vec3 aerialAir;
            vec3 aerialHaze;
            aerialExtinctions(aerialAir, aerialHaze);
            vec3 aerialTransmittance = exp(-(aerialAir + aerialHaze) * length(vAerialWorld - cameraPosition));
            gl_FragColor.rgb = gl_FragColor.rgb * aerialTransmittance + airlight * (1.0 - aerialTransmittance);
          #endif
        #endif
      #endif`
  const referenceFragment=`
   #ifdef USE_FOG
    vec3 air,haze;aerialExtinctions(air,haze);
    vec3 T=exp(-(air+haze)*length(vAerialWorld-cameraPosition)),sky=vec3(1.),kept=T;
    #ifdef AERIAL_ADJACENCY
     vec3 ground;float elevation;aerialAdjacency(T,ground,elevation);kept=T+ground*(1.-T);sky=1.-ground;
    #endif
    // Independent closed-form constant-source integral I=k*(1-T).
    // Native total gamut residual is retained, no componentwise direct clamp.
    vec3 raw=referenceMean;
    if(referenceThrough!=0.)raw+=referenceThrough*(max(referenceTotal,vec3(0.))*referenceScale-referenceReplaced);
    if(referenceRing){
     vec3 ray=vAerialWorld-cameraPosition;float horizontal=length(ray.xz);
     float azimuth=horizontal>0.?fract(atan(ray.x,-ray.z)*.15915494309189535):0.;
     float bin=azimuth*360.,a=floor(bin)<180.?1.:-1.,b=mod(floor(bin)+1.,360.)<180.?1.:-1.;
     raw+=referenceThrough*referenceRingAmplitude*mix(a,b,fract(bin))*(horizontal/length(ray));
    }
    vec3 coefficient=referenceValid?referenceCoefficient:vec3(0.);
    vec3 corrected=max(raw+coefficient,vec3(0.));
    gl_FragColor.rgb=gl_FragColor.rgb*kept+corrected*(1.-kept);
   #endif`
  const uniforms={referenceMean:{value:new T.Vector3()},referenceTotal:{value:new T.Vector3()},referenceScale:{value:.8},referenceReplaced:{value:new T.Vector3()},referenceThrough:{value:.4},referenceCoefficient:{value:new T.Vector3()},referenceValid:{value:true},providerInvalid:{value:0},referenceRing:{value:false},referenceRingAmplitude:{value:new T.Vector3(-.06,.08,-.05)}}
  const provider=`
   #if defined(USE_FOG) && !defined(FOG_EXP2)
   bool aerialPathCorrection(vec3 ray,out vec3 integral){
    vec3 air,haze;aerialExtinctions(air,haze);
    integral=referenceCoefficient*(1.-exp(-(air+haze)*length(ray)));
    if(providerInvalid==1)integral=vec3(uintBitsToFloat(0x7fc00000u));
    if(providerInvalid==2)integral=vec3(uintBitsToFloat(0x7f800000u));
    if(providerInvalid==3)integral=vec3(uintBitsToFloat(0xffc00001u));
    if(providerInvalid==4)integral=vec3(uintBitsToFloat(0xff800000u));
    return referenceValid;
   }
   #endif`
  const declarations='uniform vec3 referenceMean,referenceTotal,referenceReplaced,referenceCoefficient;uniform float referenceScale,referenceThrough;uniform bool referenceValid,referenceRing;uniform vec3 referenceRingAmplitude;uniform int providerInvalid;'
  const groundData=Float32Array.from({length:4*4*4},(_,i)=>i%4===3?1:((Math.floor(i/4)%2)*.3+.3));
  const groundMap=new T.DataTexture(groundData,4,4,T.RGBAFormat,T.FloatType);groundMap.generateMipmaps=true;groundMap.minFilter=T.LinearMipmapLinearFilter;groundMap.needsUpdate=true
  const materials=[]
  const material=(kind,ground=false,alpha=1,colour=[.05,.08,.12],hasFog=true)=>{
   const options={color:new T.Color(...colour),fog:hasFog,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1};const m=ground?new T.MeshLambertMaterial({...options,map:groundMap}):new T.MeshBasicMaterial(options);materials.push(m)
   if(ground)AerialFog.ground(m,1)
   const previous=m.onBeforeCompile
   m.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer);Object.assign(shader.uniforms,uniforms)
    if(kind==='corrected')shader.fragmentShader=aerialCorrectionShader(shader.fragmentShader)
    if(kind==='corrected')shader.fragmentShader=declarations+'\n'+shader.fragmentShader
    let pars='#include <fog_pars_fragment>'
    if(kind==='legacy')pars=T.ShaderChunk.fog_pars_fragment.replace('vec3 aerialLight(', 'vec3 unusedCurrentLight(')+'\n#if defined(USE_FOG) && !defined(FOG_EXP2)\n'+legacyLight+'\n#endif\n'
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>',declarations+'\n'+pars)
    if(kind==='corrected')shader.fragmentShader=shader.fragmentShader.replace('void main() {',provider+'\nvoid main() {')
    if(kind==='legacy')shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',legacyFragment)
    if(kind==='reference')shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',referenceFragment)
   }
   m.customProgramCacheKey=()=>`native-composition-${kind}-${ground}-${hasFog}`
   return m
  }
  const geometry=new T.PlaneGeometry(2000,2000),scenes={}
  for(const kind of ['legacy','native','corrected','reference']){
   scenes[kind]=new T.Scene();scenes[kind].fog=fog
   for(const [z,alpha,colour,hasFog] of [[-1600,1,[.05,.08,.12],true],[-1200,.35,[.4,.05,.08],true],[-800,.4,[.05,.2,.1],true],[-400,.2,[.01,.03,.2],false]]){
    const mesh=new T.Mesh(geometry,material(kind,false,alpha,colour,hasFog));mesh.position.z=z;mesh.visible=alpha===1;scenes[kind].add(mesh)
   }
   const ground=new T.Mesh(geometry,material(kind,true));ground.position.z=-1600;ground.visible=false;scenes[kind].add(ground);scenes[kind].add(new T.AmbientLight(0xffffff,1))
  }
  const targets=[new T.WebGLRenderTarget(width,height,{type:T.FloatType,depthBuffer:true}),new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:4,depthBuffer:true})]
  DepthBuffer.target(targets[0],true,true);DepthBuffer.target(targets[1],true,true)
  check(targets.every(t=>t.depthTexture.type===T.FloatType),'Depth precision changed')
  const draw=(kind,target)=>{
   r.setRenderTarget(target);r.setClearColor(0,0);r.clear();r.render(scenes[kind],camera)
   const raw=target.texture.type===T.FloatType?new Float32Array(width*height*4):new Uint16Array(width*height*4)
   r.readRenderTargetPixels(target,0,0,width,height,raw)
   return Array.from(raw,v=>target.texture.type===T.FloatType?v:T.DataUtils.fromHalfFloat(v))
  }
  const cases=[
   {name:'unchanged',coefficient:[0,0,0]},
   {name:'source-shadow',coefficient:[-.05,-.08,-.12]},
   {name:'source-brighter',coefficient:[.1,.2,.3]},
   {name:'negative-preclamp',mean:[.01,.01,.01],replaced:[.8,.9,1.1],coefficient:[.1,.2,.3]},
   {name:'preclamp-crossing',mean:[.01,.01,.01],replaced:[.8,.9,1.1],coefficient:[1,.2,.3]},
   {name:'total-gamut',total:[-.1,.4,.5],coefficient:[-.1,.2,-.4]},
   {name:'zero-at-eye',through:0,coefficient:[.02,.04,.06]},
   {name:'rejected-history',coefficient:[1,2,3],valid:false},
   {name:'HDR-rejected-history',mean:[100,100,100],through:0,surface:[100,100,100],coefficient:[1,2,3],valid:false},
   {name:'nonfinite-history',coefficient:[1,2,3],invalid:1,valid:true},
   {name:'infinite-history',coefficient:[1,2,3],invalid:2,valid:true},
   {name:'negative-nonfinite-history',coefficient:[1,2,3],invalid:3,valid:true},
   {name:'negative-infinite-history',coefficient:[1,2,3],invalid:4,valid:true},
   {name:'HDR-signed-source',mean:[300,200,100],coefficient:[-500,200,-50]},
   {name:'directional-residual',coefficient:[.05,-.1,.03],ring:true}
  ]
  const rows=[]
  for(const target of targets)for(const mode of ['opaque','ground','alpha','edge'])for(const c of cases){
   const mean=c.mean??[.07,.1,.2],total=c.total??[.3,.4,.5],replaced=c.replaced??[.5,.4,.6],through=c.through??.4
   for(let i=0;i<4;i++)sourceData.set([...total,1],i*4);source.needsUpdate=true
   const residual=c.ring?Float32Array.from({length:360*3},(_,i)=>[-.06,.08,-.05][i%3]*(Math.floor(i/3)<180?1:-1)):undefined
   fog.setAir(air,0,mean);fog.setDirections(undefined,through,{texture:source,scale:.8,altitudeM:120,replaced,residual})
   uniforms.referenceRing.value=!!c.ring
   uniforms.referenceMean.value.fromArray(mean);uniforms.referenceTotal.value.fromArray(total);uniforms.referenceReplaced.value.fromArray(replaced);uniforms.referenceThrough.value=through;uniforms.referenceCoefficient.value.fromArray(c.coefficient);uniforms.referenceValid.value=c.valid!==false;uniforms.providerInvalid.value=c.invalid??0
   for(const scene of Object.values(scenes))scene.children.forEach((m,i)=>{if(m.isLight){m.visible=true;return}m.visible=mode==='ground'?i===4:mode==='alpha'?i<4:i===0;m.scale.x=(mode==='edge'&&i===0) ? .12 : 1;m.position.x=(mode==='edge'&&i===0) ? .37 : 0})
   for(const scene of Object.values(scenes))scene.traverse(o=>{if(o.material?.color){o.userData.originalColor??=o.material.color.clone();o.material.color.copy(o.userData.originalColor);if(c.surface)o.material.color.fromArray(c.surface)}})
   const native=draw('native',target),legacy=draw('legacy',target),corrected=draw('corrected',target)
   check(native.every((v,i)=>Number.isFinite(v)&&v===legacy[i]),'Default fog differs from frozen legacy '+c.name+' '+mode)
   const fallback=c.invalid||c.valid===false||c.coefficient.every(v=>v===0)
   const expected=fallback?native:draw('reference',target),error=corrected.reduce((m,v,i)=>Math.max(m,Math.abs(v-expected[i])),0)
   check(corrected.every((v,i)=>i%4!==3||v===expected[i]),'Correction changed alpha '+c.name+' '+mode)
   const magnitude=expected.reduce((m,v,i)=>i%4===3?m:Math.max(m,Math.abs(v)),0)
   const tolerance=target.texture.type===T.FloatType?16*2**-23*magnitude+1e-12:2**-10*magnitude+1e-8
   if(!collectFailures&&strictFallback&&fallback&&target.texture.type===T.HalfFloatType)check(error===0,JSON.stringify({name:c.name,mode,type:target.texture.type,error,message:'Rejected correction differs from independent native program'}))
   if(!collectFailures)check(corrected.every(Number.isFinite)&&error<=tolerance,JSON.stringify({name:c.name,mode,type:target.texture.type,error,tolerance}))
   const resolvedEdgePixels=native.filter((v,i)=>i%4===3&&v>0&&v<1).length
   if(mode==='edge'&&target.samples===4)check(resolvedEdgePixels>0,'Missing resolved MSAA edge coverage')
   rows.push({passed:corrected.every(Number.isFinite)&&error<=tolerance&&(!(strictFallback&&fallback&&target.texture.type===T.HalfFloatType)||error===0),name:c.name,mode,fallback,resolvedEdgePixels,magnitude,type:target.texture.type,samples:target.samples,error,tolerance,components:corrected.length})
  }
  // Measure default native versus frozen legacy at the same alpha workload.
  for(const scene of Object.values(scenes))scene.children.forEach((m,i)=>{if(m.isLight){m.visible=true;return}m.visible=i<4;m.scale.x=1;m.position.x=0})
  const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
  const timerTarget=new T.WebGLRenderTarget(128,128,{type:T.HalfFloatType,samples:4,depthBuffer:true});DepthBuffer.target(timerTarget,true,true)
  const timings=[]
  for(let round=0;round<36;round++){
   const pair={}
   for(const kind of round%2?['legacy','native']:['native','legacy']){
    r.setRenderTarget(timerTarget);r.render(scenes[kind],camera)
    const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);r.render(scenes[kind],camera);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
    while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5))
    check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint composition timer');pair[kind]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
   }
   if(round>=6)timings.push(pair)
  }
  timerTarget.dispose()
  check(T.ShaderChunk.fog_pars_fragment===nativeChunks[0]&&T.ShaderChunk.fog_fragment===nativeChunks[1],'Material adapter mutated native shader chunks')
  const glError=gl.getError()
  if(!collectFailures)check(glError===gl.NO_ERROR,'WebGL error '+glError)
  const result={glError,strictFallback,collectFailures,rows,timings,checks:rows.reduce((s,r)=>s+r.components,0),errors:[]}
  materials.forEach(m=>m.dispose());geometry.dispose();source.dispose();groundMap.dispose();targets.forEach(t=>t.dispose());fog.dispose();r.dispose();return result
 },{strictFallback:process.env.STRICT_FALLBACK==='1',collectFailures:process.env.COLLECT_FAILURES==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify(result));if(result.glError||result.rows.some(r=>!r.passed))process.exitCode=1
}finally{try{await browser.close()}finally{if(directory)rmSync(directory,{recursive:true})}}
