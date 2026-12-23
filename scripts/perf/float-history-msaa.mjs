// Metadata capability/functionality probe. No atmospheric reuse in playback.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/float-history-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/float-history-harness')
 const result=await page.evaluate(async({measure})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {HISTORY_DEPTH_RECORD_GLSL,encodeHistoryDepth,decodeHistoryDepth}=await import('/src/engine/atmosphere/HistoryDepthRecord.ts')
  const r=new T.WebGLRenderer({reversedDepthBuffer:true});DepthBuffer.configure(r)
  const gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)}
  check(r.capabilities.reversedDepthBuffer,'Reversed depth unavailable')
  gl.getExtension('EXT_color_buffer_float')
  const samples=Object.fromEntries(['RGBA32F','RGBA16F','DEPTH_COMPONENT32F'].map(k=>[k,Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl[k],gl.SAMPLES))]))
  if(!Object.values(samples).every(a=>a.includes(4))){r.dispose();return {samples,supported:false}}
  const size=17,target=new T.WebGLRenderTarget(size,size,{count:3,type:T.HalfFloatType,samples:4})
  target.textures[1].type=T.FloatType
  for(const t of target.textures)t.minFilter=t.magFilter=T.NearestFilter
  DepthBuffer.target(target,true,true)
  const output=new T.WebGLRenderTarget(size,size,{type:T.FloatType,depthBuffer:false})
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene()
  const vertex='in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}'
  const make=(colour)=>new T.RawShaderMaterial({glslVersion:T.GLSL3,depthFunc:T.AlwaysDepth,depthWrite:true,blending:T.NoBlending,
   uniforms:{uDepth:{value:Math.fround(.01)},uLevel:{value:7},uColour:{value:new T.Vector3(...colour)}},vertexShader:vertex,
   fragmentShader:`precision highp float;precision highp int;uniform float uDepth;uniform uint uLevel;uniform vec3 uColour;
    layout(location=0)out vec4 colour;layout(location=1)out vec4 record;layout(location=2)out vec4 digits;
    ${HISTORY_DEPTH_RECORD_GLSL}
    void main(){gl_FragDepth=uDepth;digits=historyDepthDigits(uDepth,uLevel);record=vec4(uDepth,uDepth*2.,uDepth*3.,dot(digits,digits));colour=vec4(uColour,1.);}`})
  const baseMaterial=make([0,0,1]),edgeMaterial=make([1,0,0]),base=new T.Mesh(new T.PlaneGeometry(2,2),baseMaterial)
  base.renderOrder=0;scene.add(base)
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,.83,0],3))
  const edge=new T.Mesh(geometry,edgeMaterial);edge.renderOrder=1;scene.add(edge)
  const verifyScene=new T.Scene(),verifyMaterial=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:vertex,
   uniforms:{uRecord:{value:target.textures[1]},uDigits:{value:target.textures[2]},uDepth:{value:target.depthTexture}},
   fragmentShader:`precision highp float;precision highp int;uniform sampler2D uRecord,uDigits,uDepth;layout(location=0)out vec4 result;
    ${HISTORY_DEPTH_RECORD_GLSL}
    void main(){ivec2 p=ivec2(gl_FragCoord.xy);float d,e;bool valid=decodeHistoryDepth(texelFetch(uDigits,p,0),texelFetch(uRecord,p,0).a,d,e);
     result=vec4(d,e,valid?1.:0.,texelFetch(uDepth,p,0).r);}`})
  const verifyQuad=new T.Mesh(new T.PlaneGeometry(2,2),verifyMaterial);verifyScene.add(verifyQuad)
  const nativeBits=new DataView(new ArrayBuffer(4)),fromBits=word=>{nativeBits.setUint32(0,word,true);return nativeBits.getFloat32(0,true)}
  const rows=[];r.autoClear=false
  const cases=[]
  for(const word of [1,0x00800000,0x33012345,0x3880fa31,0x3f7fffff,0x3f800000])for(const level of [0,31,62])cases.push({name:'uniform',base:fromBits(word),edge:fromBits(word),level,edgeLevel:level,background:true})
  for(let level=0;level<63;level++)cases.push({name:'uniform',base:Math.fround(.01),edge:Math.fround(.01),level,edgeLevel:level,background:true})
  cases.push({name:'one-depth-ulp',base:fromBits(0x3880fa30),edge:fromBits(0x3880fa31),level:17,edgeLevel:17,background:true},
   {name:'confidence-edge',base:Math.fround(.01),edge:Math.fround(.01),level:7,edgeLevel:8,background:true},
   {name:'clear-edge',base:Math.fround(.01),edge:Math.fround(.01),level:7,edgeLevel:7,background:false})
  for(const c of cases){
   base.visible=c.background;baseMaterial.uniforms.uDepth.value=c.base;baseMaterial.uniforms.uLevel.value=c.level
   edgeMaterial.uniforms.uDepth.value=c.edge;edgeMaterial.uniforms.uLevel.value=c.edgeLevel
   r.setRenderTarget(target)
   gl.clearBufferfv(gl.COLOR,0,new Float32Array([0,0,0,0]))
   const clear=encodeHistoryDepth(0,63)
   gl.clearBufferfv(gl.COLOR,1,new Float32Array([0,0,0,clear.square]));gl.clearBufferfv(gl.COLOR,2,new Float32Array(clear.digits));gl.clearBufferfv(gl.DEPTH,0,new Float32Array([0]))
   r.render(scene,camera)
   const colour=new Uint16Array(size*size*4),records=new Float32Array(size*size*4),digits=new Uint16Array(size*size*4),decoded=new Float32Array(size*size*4)
   r.readRenderTargetPixels(target,0,0,size,size,colour,0,0);r.readRenderTargetPixels(target,0,0,size,size,records,0,1);r.readRenderTargetPixels(target,0,0,size,size,digits,0,2)
   r.setRenderTarget(output);r.render(verifyScene,camera);r.readRenderTargetPixels(output,0,0,size,size,decoded)
   let partial=0,accepted=0,rejectedEdges=0;const coverages=new Set()
   for(let i=0;i<size*size;i++){
    const k=4*i,red=T.DataUtils.fromHalfFloat(colour[k]),resolvedDigits=Array.from(digits.slice(k,k+4),T.DataUtils.fromHalfFloat)
    const cpu=decodeHistoryDepth({digits:resolvedDigits,square:records[k+3]}),gpu=decoded[k+2]===1
    check(Boolean(cpu)===gpu,`CPU/GPU mismatch ${JSON.stringify({c,i,resolvedDigits,record:Array.from(records.slice(k,k+4)),decoded:Array.from(decoded.slice(k,k+4)),cpu})}`)
    if(gpu){accepted++;check(cpu.depth===decoded[k]&&cpu.relativeErrorCap===decoded[k+1],'Decoded bits changed');check(decoded[k]===decoded[k+3],'Cached/native Float32 depth mismatch')}
    if(red>0&&red<1){coverages.add(red);partial++;if(!gpu)rejectedEdges++}
   }
   check(partial>0,'Missing MSAA antialiasing')
   if(c.name==='uniform')check(accepted===(c.base>=2**-126?size*size:0),'Uniform records lost')
   else check(rejectedEdges===partial,'Mixed metadata accepted at antialiased edge')
   rows.push({...c,partial,accepted,rejectedEdges,coverages:Array.from(coverages).sort()})
  }
  const timings=[]
  if(measure){
   const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
   const baseline=new T.WebGLRenderTarget(1500,844,{type:T.HalfFloatType,samples:4});DepthBuffer.target(baseline,true,true)
   target.setSize(1500,844);base.visible=true;baseMaterial.uniforms.uDepth.value=Math.fround(.01);edgeMaterial.uniforms.uDepth.value=Math.fround(.02)
   const single=new T.WebGLRenderTarget(1500,844,{count:2,type:T.FloatType,depthBuffer:false})
   single.textures[1].type=T.HalfFloatType;single.textures.forEach(t=>{t.minFilter=t.magFilter=T.NearestFilter})
   const singleMaterial=make([0,0,0]);singleMaterial.depthTest=false;singleMaterial.depthWrite=false
   singleMaterial.uniforms.uSourceDepth={value:baseline.depthTexture}
   singleMaterial.fragmentShader=singleMaterial.fragmentShader.replace('uniform float uDepth;', 'uniform sampler2D uSourceDepth;')
    .replace('layout(location=0)out vec4 colour;layout(location=1)out vec4 record;layout(location=2)out vec4 digits;', 'layout(location=0)out vec4 record;layout(location=1)out vec4 digits;')
    .replace('void main(){gl_FragDepth=uDepth;', 'void main(){float uDepth=texelFetch(uSourceDepth,ivec2(gl_FragCoord.xy),0).r;')
    .replace('colour=vec4(uColour,1.);','')
   const singleScene=new T.Scene(),singleQuad=new T.Mesh(new T.PlaneGeometry(2,2),singleMaterial);singleScene.add(singleQuad)
   const draw=t=>{
    r.setRenderTarget(t);gl.clearBufferfv(gl.COLOR,0,new Float32Array([0,0,0,0]));gl.clearBufferfv(gl.DEPTH,0,new Float32Array([0]))
    if(t===target){const clear=encodeHistoryDepth(0,63);gl.clearBufferfv(gl.COLOR,1,new Float32Array([0,0,0,clear.square]));gl.clearBufferfv(gl.COLOR,2,new Float32Array(clear.digits))}
    r.render(scene,camera);r.setRenderTarget(null)
   }
   const variants=[{name:'baseline',draw:()=>draw(baseline)},
    {name:'cache',draw:()=>draw(target)},
    {name:'baseline+single-cache',draw:()=>{draw(baseline);r.setRenderTarget(single);r.render(singleScene,camera);r.setRenderTarget(null)}}]
   for(let j=0;j<8;j++)for(const v of variants)v.draw()
   for(let phase=0;phase<2;phase++){
    const times=variants.map(()=>[]),differences=variants.map(()=>[])
    for(let j=0;j<32;j++){
     const measured=[];const order=(j+phase)%2?[2,1,0]:[0,1,2]
     for(const index of order){
      const query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query);variants[index].draw();gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
      while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
      check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint timer');measured[index]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(query)
     }
     for(let i=0;i<variants.length;i++){times[i].push(measured[i]);differences[i].push(measured[i]-measured[0])}
    }
    for(let i=0;i<variants.length;i++){
     times[i].sort((a,b)=>a-b);differences[i].sort((a,b)=>a-b)
     timings.push({phase,variant:variants[i].name,medianMs:times[i][16],p95Ms:times[i][30],pairedExtraMedianMs:differences[i][16],pairedExtraP95Ms:differences[i][30]})
    }
   }
   baseline.dispose();single.dispose();singleQuad.geometry.dispose();singleMaterial.dispose()
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  target.dispose();output.dispose();base.geometry.dispose();geometry.dispose();baseMaterial.dispose();edgeMaterial.dispose();verifyQuad.geometry.dispose();verifyMaterial.dispose();r.dispose()
  return {samples,supported:true,rows,timings,extraCacheBytes:measure?1500*844*24*5:0}
 },{measure:process.env.MEASURE_CACHE==='1'})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
