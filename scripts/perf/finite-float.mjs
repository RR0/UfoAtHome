// GPU semantic controls for Float32 finiteness; no scene or thumbnail is used.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874',directory=mkdtempSync('scripts/perf/.finite-float-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><p>Vérification numérique GPU des valeurs Float32.</p>')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs'),{FINITE_FLOAT_GLSL}=await import('/src/render3d/FiniteFloat.ts')
  const patterns=[];for(let exponent=0;exponent<256;exponent++)for(const sign of [0,0x80000000])for(const mantissa of [0,1,0x3fffff,0x400000,0x7ffffe,0x7fffff])patterns.push((sign|(exponent<<23)|mantissa)>>>0)
  const n=patterns.length,bits=new Uint32Array(n*4)
  for(let i=0;i<n;i++)for(let c=0;c<4;c++)bits[4*i+c]=patterns[(i+c*151)%n]
  const floats=new Float32Array(bits.buffer),integer=new T.DataTexture(bits,n,1,T.RGBAIntegerFormat,T.UnsignedIntType),floating=new T.DataTexture(floats,n,1,T.RGBAFormat,T.FloatType)
  integer.needsUpdate=floating.needsUpdate=true
  const renderer=new T.WebGLRenderer(),target=new T.WebGLRenderTarget(n,1,{type:T.FloatType,depthBuffer:false}),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2)
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{uInteger:{value:integer},uFloating:{value:floating},uFloat:{value:false}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;
  uniform highp usampler2D uInteger;uniform sampler2D uFloating;uniform bool uFloat;out vec4 value;
  ${FINITE_FLOAT_GLSL}
  void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 x=uFloat?texelFetch(uFloating,p,0):uintBitsToFloat(texelFetch(uInteger,p,0));value=vec4(float(aerialFiniteFloat(x.x)),float(aerialFiniteFloat(x.xy)),float(aerialFiniteFloat(x.xyz)),float(aerialFiniteFloat(x)));}`})
  scene.add(new T.Mesh(geometry,material));const rows=[]
  try{
   for(const floatingSource of [false,true]){
    material.uniforms.uFloat.value=floatingSource;renderer.setRenderTarget(target);renderer.render(scene,camera)
    const values=new Float32Array(n*4);renderer.readRenderTargetPixels(target,0,0,n,1,values)
    let checked=0;for(let i=0;i<n;i++){let valid=true;for(let c=0;c<4;c++){valid&&=Number.isFinite(floats[4*i+c]);if(values[4*i+c]!==Number(valid))throw Error(JSON.stringify({floatingSource,i,c,bits:[...bits.slice(i*4,i*4+4)],actual:values[4*i+c],expected:Number(valid)}));checked++}}
    rows.push({floatingSource,checked})
   }
   const glError=renderer.getContext().getError();if(glError)throw Error('WebGL error '+glError)
   return {patterns:n,exponents:256,mantissas:6,signs:2,rows,glError}
  }finally{integer.dispose();floating.dispose();target.dispose();material.dispose();geometry.dispose();renderer.dispose()}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors},null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
