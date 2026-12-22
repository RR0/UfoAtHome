// With Vite running, compare metric Float32 distance with projected-depth reconstruction.
// An isolated four-sample opaque receiver avoids changes to engine shaders.
// REVERSED_DEPTH=1 requires EXT_clip_control and Float32 depth.
// METRIC_OUTPUT=0 omits the second colour attachment and its distance calculation.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try {
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('GL_INVALID')||m.type()==='error')errors.push(m.text())})
 await page.route('**/metric-isolated',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN || 'http://127.0.0.1:5173')+'/metric-isolated')
 const results=await page.evaluate(async({reversed,metricOutput})=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const renderer=new T.WebGLRenderer({reversedDepthBuffer:reversed})
  if(reversed&&!renderer.capabilities.reversedDepthBuffer)throw Error("Reversed depth unavailable on this GPU")
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,.1,100000)
  const material=new T.ShaderMaterial({glslVersion:T.GLSL3,
   vertexShader:'out vec3 vMetric;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vMetric=p.xyz;gl_Position=projectionMatrix*p;}',
   fragmentShader:'precision highp float;in vec3 vMetric;layout(location=0)out vec4 colour;' + (metricOutput ? 'layout(location=1)out vec4 metric;' : '') + 'void main(){colour=vec4(gl_FragCoord.z,0.,0.,1.);' + (metricOutput ? 'float d=length(vMetric);metric=vec4(d,d*d,1.,1.);' : '') + '}'})
  const plane=new T.Mesh(new T.PlaneGeometry(100000,100000),material);scene.add(plane)
  const target=new T.WebGLRenderTarget(1,1,{count:metricOutput?2:1,type:T.FloatType,samples:4,depthTexture:new T.DepthTexture(1,1,reversed?T.FloatType:T.UnsignedIntType)})
  const depthResult=new T.WebGLRenderTarget(1,1,{type:T.FloatType,depthBuffer:false})
  const depthMaterial=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uDepth:{value:target.depthTexture}},
   vertexShader:'varying vec2 uvDepth;void main(){uvDepth=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 uvDepth;uniform sampler2D uDepth;void main(){gl_FragColor=vec4(texture2D(uDepth,uvDepth).r,0.,0.,1.);}'})
  const depthScene=new T.Scene(),depthCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const depthQuad=new T.Mesh(new T.PlaneGeometry(2,2),depthMaterial);depthScene.add(depthQuad)
  const rows=[]
  for(const distance of [1,100,1599.9,1600,1600.01,10000]){
   plane.position.z=-distance
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   const depth=new Float32Array(4),metric=new Float32Array(4)
   renderer.setRenderTarget(depthResult);renderer.render(depthScene,depthCamera)
   renderer.readRenderTargetPixels(depthResult,0,0,1,1,depth)
   if(metricOutput)renderer.readRenderTargetPixels(target,0,0,1,1,metric,undefined,1)
   const gl=renderer.getContext();if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL error after depth readback")
   const inverse=new T.Vector3(0,0,camera.reversedDepth?depth[0]:depth[0]*2-1).applyMatrix4(camera.projectionMatrixInverse)
   rows.push({distance,...(metricOutput ? {metric:metric[0],metricError:metric[0]-distance} : {}),projectedError:-inverse.z-distance})
  }
  depthResult.dispose();depthMaterial.dispose();depthQuad.geometry.dispose();target.depthTexture.dispose();renderer.dispose();target.dispose();material.dispose();plane.geometry.dispose()
  return rows
 },{reversed:process.env.REVERSED_DEPTH === "1",metricOutput:process.env.METRIC_OUTPUT !== "0"})
 assert.deepEqual(errors,[])
 for(const row of results){
  assert.ok(Number.isFinite(row.projectedError),JSON.stringify(row))
  if(process.env.METRIC_OUTPUT !== "0"){
   assert.ok(Number.isFinite(row.metric) && row.metric > 0,JSON.stringify(row))
   assert.ok(Math.abs(row.metricError)<Math.max(1e-6,row.distance*1e-6),JSON.stringify(row))
  }
  if(process.env.REVERSED_DEPTH === "1")assert.ok(Math.abs(row.projectedError)<Math.max(1e-6,row.distance*1e-6),JSON.stringify(row))
 }
 console.log(JSON.stringify(results))
}finally{await browser.close()}
