// GPU quadrature against independent dense CPU sums, over actual reversed Float32 depth.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
assert.ok([0,32,64,128,256].includes(Number(process.env.GLOBAL_CAPACITY||0)),'Invalid GLOBAL_CAPACITY')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text());console.error(m.text())}})
 await page.route('**/gpu-bounded-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/gpu-bounded-harness')
 const result=await page.evaluate(async({signedSource,globalCapacity})=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
  const {GPU_BOUNDED_SCATTERING}=await import('/scripts/perf/gpu-bounded-scattering.ts')
  const {cumulativeScattering}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
  const r=new T.WebGLRenderer({reversedDepthBuffer:true});DepthBuffer.configure(r)
  const gl=r.getContext(),check=(v,m)=>{if(!v)throw Error(m)};check(r.capabilities.reversedDepthBuffer,'Reversed depth unavailable')
  const depth=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4});DepthBuffer.target(depth,true,true)
  const scene=new T.Scene(),card=new T.Mesh(new T.PlaneGeometry(2000000,2000000),new T.MeshBasicMaterial({fog:false}));scene.add(card)
  const camera=new T.PerspectiveCamera(20,1,.001,2000000);DepthBuffer.camera(camera,true)
  const nodes=new T.DataTexture(new Float32Array(25*4),25,1,T.RGBAFormat,T.FloatType);nodes.needsUpdate=true
  const coefficients=new T.Vector3(),range=(a,b)=>{const f=t=>coefficients.x+coefficients.y*t+coefficients.z*t*t,v=[f(a),f(b)],s=-coefficients.y/(2*coefficients.z);if(s>a&&s<b)v.push(f(s));return [Math.min(...v),Math.max(...v)]}
  const vertex='in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}'
  const fragment=`precision highp float;precision highp int;
    uniform sampler2D uNodes,uDepth;uniform mat4 uRayFromClip;uniform vec3 uPolynomial;uniform bool uInvalid;
    layout(location=0)out vec4 outValue;layout(location=1)out vec4 outError;layout(location=2)out vec4 outRay;layout(location=3)out vec4 outStats;
    vec3 bsSourceNode(int i){return texelFetch(uNodes,ivec2(i,0),0).rgb;}
    float bsCloudAt(float t){return dot(uPolynomial,vec3(1.,t,t*t));}
    vec2 bsCloudRange(float a,float b){if(uInvalid)return vec2(1.,0.);float lo=min(bsCloudAt(a),bsCloudAt(b)),hi=max(bsCloudAt(a),bsCloudAt(b));float t=-uPolynomial.y/(2.*uPolynomial.z);if(t>a&&t<b){lo=min(lo,bsCloudAt(t));hi=max(hi,bsCloudAt(t));}return vec2(lo,hi);}
    vec2 bsCloudDerivative(float a,float b){vec2 d=uPolynomial.y+2.*uPolynomial.z*vec2(a,b);return vec2(min(d.x,d.y),max(d.x,d.y));}
    ${GPU_BOUNDED_SCATTERING}
    void main(){float d=texelFetch(uDepth,ivec2(0),0).r;if(!(d>0.)||isnan(d)||isinf(d)){outValue=vec4(0.);outError=vec4(0.);outRay=vec4(0.);outStats=vec4(0.);return;}vec4 h=uRayFromClip*vec4(0.,0.,d,1.);vec3 ray=h.xyz/h.w;
     bsLength=length(ray);bsRise=ray.y;BsResult result=bsIntegrate();
     outValue=vec4(result.value,result.converged?1.:0.);outError=vec4(result.error,0.);outRay=vec4(ray,d);outStats=vec4(float(result.steps),float(result.intervals),result.tolerance.x,float(result.rejection));}`
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,defines:{...(signedSource?{BS_SIGNED_SOURCE:1}:{}),...(globalCapacity?{BS_GLOBAL_BUDGET:1,BS_GLOBAL_CAPACITY:globalCapacity}:{})},depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:vertex,fragmentShader:fragment,
   uniforms:{uNodes:{value:nodes},uDepth:{value:depth.depthTexture},uRayFromClip:{value:new T.Matrix4()},uPolynomial:{value:coefficients},uInvalid:{value:false},
    bsIntervalLimit:{value:globalCapacity||1024},bsDomain:{value:new T.Vector2(0,1)},bsEyeHeight:{value:0},bsAtlasAltitude:{value:120},bsWeight:{value:.4},bsAir:{value:new T.Vector3(.00004,.00007,.00012)},bsHaze:{value:new T.Vector3(.00003,.00003,.00003)},bsAbsolute:{value:new T.Vector3(1e-8,1e-8,1e-8)},bsRelative:{value:1e-4}}})
  const output=new T.WebGLRenderTarget(1,1,{count:4,type:T.FloatType,depthBuffer:false}),quadScene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quadScene.add(quad)
  const cases=[{name:'constant',ray:[0,0,-1600],poly:[.2,0,0]},
   {name:'affine',ray:[0,0,-1600],poly:[.2,.6,0]},
   {name:'quadratic',ray:[0,0,-1600],poly:[.1,0,.8]},
   {name:'turning-cloud',ray:[200,150,-1500],poly:[.9,-2.8,2.8]},
   {name:'decreasing-RGB-source',ray:[200,-80,-1500],poly:[.1,0,.8],nonmonotone:true,allowReject:true},
   {name:'negative-source-clamp',ray:[0,0,-10000],poly:[.1,.7,0],clamp:true,allowReject:true},
   {name:'tiny-optical-depth',ray:[0,0,-.01],poly:[.1,0,.8]},
   {name:'long-descent-atlas-clamp',ray:[100000,-5000,-1000000],poly:[.1,.7,0],allowReject:true},
   {name:'signed-difference',ray:[0,0,-1600],poly:[-.2,.3,0],signed:true},
   {name:'negative-difference',ray:[0,0,-1600],poly:[-.1,0,0],signed:true},
   {name:'negative-difference-weight',ray:[0,0,-1600],poly:[-.2,.3,0],signed:true,weight:-.05},
   {name:'exact-zero-difference',ray:[0,0,-1600],poly:[-.1,0,0],signed:true,weight:-.1},
   {name:'signed-as-physical',ray:[0,0,-1600],poly:[-.1,0,0],physicalNegative:true},
   {name:'budget-exhaustion',ray:[0,0,-1600],poly:[.1,0,.8],strict:true},
   {name:'invalid-enclosure',ray:[0,0,-1600],poly:[.1,0,.8],invalid:true}]
  if(signedSource)cases.push({name:"negative-signed-source",ray:[0,0,-1600],poly:[.2,0,0],negative:true},{name:"signed-source-zero-crossing",ray:[200,150,-1500],poly:[.2,.01,0],crossing:true},{name:"hard-signed-source-zero-crossing",ray:[200,150,-1500],poly:[.1,.7,0],crossing:true,allowReject:true})
  const rows=[]
  for(const c of cases){
   const ray=new T.Vector3(...c.ray);camera.lookAt(ray);camera.updateMatrixWorld(true);card.position.copy(ray);card.quaternion.copy(camera.quaternion);card.scale.setScalar(ray.length()/100000)
   r.setRenderTarget(depth);r.render(scene,camera)
   material.uniforms.uRayFromClip.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
   const source=Array.from({length:25},(_,i)=>[0,1,2].map(ch=>Math.fround(c.crossing?-.06+ch*.015+i*.03:c.negative?-(.7+ch*.2+i*.03):c.clamp?Math.sin(i*.65+ch):c.nonmonotone?1+Math.sin(i*.8+ch)*.9:.7+ch*.2+i*.03)))
   for(let i=0;i<25;i++)nodes.image.data.set([...source[i],1],i*4);nodes.needsUpdate=true
   coefficients.fromArray(c.poly.map(Math.fround));material.uniforms.bsDomain.value.set(c.signed?-1:0,1);material.uniforms.bsWeight.value=c.signed?(c.weight??.05):.4;material.uniforms.uInvalid.value=!!c.invalid;material.uniforms.bsRelative.value=c.strict?1e-10:1e-4;material.uniforms.bsAbsolute.value.setScalar(c.strict?1e-14:1e-8)
   r.setRenderTarget(output);r.render(quadScene,quadCamera)
   const data=Array.from({length:4},()=>new Float32Array(4));for(let i=0;i<4;i++)r.readRenderTargetPixels(output,0,0,1,1,data[i],0,i)
   const end=new T.Vector3().fromArray(data[2]),path={lengthM:end.length(),riseM:end.y,eyeHeightM:0,atlasAltitudeM:120,airPerM:material.uniforms.bsAir.value.toArray().map(Math.fround),hazePerM:material.uniforms.bsHaze.value.toArray().map(Math.fround),sourceNodes:source,sourceMode:signedSource?"signed":"clamped",throughAtEye:Math.fround(material.uniforms.bsWeight.value),transmissionBounds:range,transmissionAt:t=>coefficients.x+coefficients.y*t+coefficients.z*t*t,transmissionDerivativeBounds:(a,b)=>{const d=[coefficients.y+2*coefficients.z*a,coefficients.y+2*coefficients.z*b];return [Math.min(...d),Math.max(...d)]}}
   const converged=data[0][3]===1
   if(!converged){check(data[0].slice(0,3).every(v=>v===0)&&data[1].slice(0,3).every(v=>v>=1e29),'Rejected partial integral leaked');check(data[3][3]>=1,'Missing rejection reason')}
   let error=[],reference
   if(!c.invalid&&!c.strict&&!c.physicalNegative){
    const n=131072;reference=[0,0,0];let previous=[0,0,0]
    for(let i=1;i<=n;i++){const next=cumulativeScattering(path,i/n),t=path.transmissionAt((i-.5)/n)-path.throughAtEye;for(let ch=0;ch<3;ch++)reference[ch]+=t*(next[ch]-previous[ch]);previous=next}
    if(converged)error=reference.map((v,ch)=>Math.abs(v-data[0][ch]))
    check(converged||c.allowReject,`Unexpected exhausted GPU budget ${JSON.stringify({c,data:data.map(a=>Array.from(a))})}`)
    check(!converged||error.every((e,ch)=>e<=data[1][ch]+1e-10),`Uncovered GPU error ${JSON.stringify({c,error,bound:Array.from(data[1]),reference})}`)
   }else check(!converged,'Invalid/expired certificate accepted')
   rows.push({name:c.name,depth:data[2][3],converged,steps:data[3][0],intervals:data[3][1],rejection:data[3][3],value:Array.from(data[0]).slice(0,3),error,errorBound:Array.from(data[1]).slice(0,3)})
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error')
  nodes.dispose();depth.dispose();output.dispose();quad.geometry.dispose();material.dispose();card.geometry.dispose();card.material.dispose();r.dispose();return {rows}
 },{signedSource:process.env.SIGNED_SOURCE==='1',globalCapacity:Number(process.env.GLOBAL_CAPACITY||0)})
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
