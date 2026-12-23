// Capability/functional probe only: an integer cache must retain one coherent
// per-sample record while the ordinary colour attachment retains 4× MSAA coverage.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/integer-history-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/integer-history-harness')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs'),r=new T.WebGLRenderer(),gl=r.getContext()
  const samples=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA32UI,gl.SAMPLES))
  if(!samples.some(n=>n>=4)){r.dispose();return {samples,supported:false}}
  const target=new T.WebGLRenderTarget(17,17,{count:2,type:T.HalfFloatType,samples:4,depthBuffer:false})
  target.textures[1].format=T.RGBAIntegerFormat;target.textures[1].type=T.UnsignedIntType;target.textures[1].minFilter=target.textures[1].magFilter=T.NearestFilter
  r.autoClear=false;r.setRenderTarget(target)
  gl.clearBufferfv(gl.COLOR,0,new Float32Array([0,0,0,0]));gl.clearBufferuiv(gl.COLOR,1,new Uint32Array([99,98,97,96]))
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene()
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
   vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;precision highp int;layout(location=0)out vec4 colour;layout(location=1)out uvec4 record;void main(){colour=vec4(1.,0.,0.,1.);record=uvec4(1u,2u,3u,4u);}'})
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0],3))
  scene.add(new T.Mesh(geometry,material));r.render(scene,camera)
  const colour=new Uint16Array(17*17*4),records=new Uint32Array(17*17*4)
  r.readRenderTargetPixels(target,0,0,17,17,colour,0,0);r.readRenderTargetPixels(target,0,0,17,17,records,0,1)
  let partial=0,coherent=0
  for(let i=0;i<17*17;i++){
   const k=i*4,c=T.DataUtils.fromHalfFloat(colour[k]),a=records.slice(k,k+4)
   if(c>0&&c<1)partial++
   if(a.join(',')==='1,2,3,4'||a.join(',')==='99,98,97,96')coherent++
  }
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
  target.dispose();geometry.dispose();material.dispose();r.dispose()
  if(partial===0)throw Error('No antialiased edge observed')
  if(coherent!==17*17)throw Error('Integer records mixed across samples')
  return {samples,supported:true,partial,coherent,pixels:17*17}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
