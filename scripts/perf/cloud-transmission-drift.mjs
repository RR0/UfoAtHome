// Independent continuous-model spot checks; all readbacks/textures are diagnostic.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/cloud-drift-harness',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto((process.env.PROFILE_ORIGIN||'http://127.0.0.1:5173')+'/cloud-drift-harness')
 const result=await page.evaluate(async()=>{
  const T=await import('/scripts/perf/render-test-three.mjs')
  const {CloudFieldBounds}=await import('/src/render3d/CloudFieldBounds.ts')
  const {CLOUD_TRANSMISSION_BOUNDS}=await import('/src/render3d/CloudTransmissionBounds.ts')
  const {CLOUD_TRANSMISSION_DRIFT_GLSL}=await import('/src/render3d/CloudTransmissionDrift.ts')
  const {CloudTransmissionBounds}=await import('/src/engine/atmosphere/CloudTransmissionBounds.ts')
  const check=(v,m)=>{if(!v)throw Error(m)},renderer=new T.WebGLRenderer(),gl=renderer.getContext(),bounds=new CloudFieldBounds(),point=p=>({x:p[0],y:p[1],z:p[2]}),cases=[]
  const add=(name,eye,ray,projection,radius,originRadius,through=.7,a=0,b=1,valid=true)=>cases.push({name,eye,ray,projection,lower:ray.map(v=>v-radius),upper:ray.map(v=>v+radius),originRadius,mapEye:[0,0,0],through,a,b,valid})
  for(const ray of [[0,0,-1600],[0,-500,-20000],[300,1200,-1600],[-4000,-2000,300]])for(const eye of [[0,120,0],[1700,900,0],[-1800,0,0]])for(const projection of [[0,0,1000],[20,-10,1000]]){
   add('ray/origin-family',eye,ray,projection,.1,[.1,.05,.1]);add('singleton',eye,ray,projection,0,[0,0,0]);add('origin-only',eye,ray,projection,0,[.1,.05,.1])
  }
  for(const q of [.85,.925,1,1.0001]){
   const x=450*(q+3*q*q)
   add('warp/fade-boundary',[x,0,0],[0,0,-.01],[0,0,1000],.001,[.05,0,.05],.3,0,1)
   add('height-fade-boundary',[0,q*1000,0],[.01,0,0],[0,0,1000],.001,[0,.05,0],.3,.4,.6)
  }
  add('far-faded',[10000,5000,10000],[0,0,-100],[0,0,1000],.1,[.1,.1,.1])
  add('negative-radius',[0,0,0],[0,0,-100],[0,0,1000],.1,[-1,0,0],.7,0,1,false)
  add('zero-height',[0,0,0],[0,0,-100],[0,0,0],.1,[0,0,0],.7,0,1,false)
  add('NaN-eye',[NaN,0,0],[0,0,-100],[0,0,1000],.1,[0,0,0],.7,0,1,false)
  add('NaN-through',[0,0,0],[0,0,-100],[0,0,1000],.1,[0,0,0],NaN,0,1,false)
  add('inverted-time',[0,0,0],[0,0,-100],[0,0,1000],.1,[0,0,0],.7,.8,.2,false)
  add('negative-time',[0,0,0],[0,0,-100],[0,0,1000],.1,[0,0,0],.7,-.1,.2,false)
  add('overflow-projection',[0,0,0],[1e20,1e20,-1e20],[1e20,-1e20,1000],.1,[0,0,0],.7,0,1,false)
  add('overflow-origin',[3e38,0,0],[0,0,-100],[0,0,1000],.1,[0,0,0],.7,0,1,false);cases.at(-1).mapEye=[-3e38,0,0]
  const data=new Float32Array(cases.length*32)
  cases.forEach((c,j)=>{
   for(const [i,key] of ['ray','lower','upper','originRadius','eye','mapEye','projection'].entries()){data.set([...c[key],1],j*32+i*4);c[key]=Array.from(data.slice(j*32+i*4,j*32+i*4+3))}
   data.set([c.through,c.a,c.b,1],j*32+28);[c.through,c.a,c.b]=data.slice(j*32+28,j*32+31)
  })
  const input=new T.DataTexture(data,8,cases.length,T.RGBAFormat,T.FloatType);input.needsUpdate=true
  const target=new T.WebGLRenderTarget(cases.length,1,{count:2,type:T.FloatType,depthBuffer:false})
  const pars=CLOUD_TRANSMISSION_BOUNDS.replace('uniform vec3 cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection;','vec3 cloudBoundsEye,cloudBoundsMapEye,cloudBoundsProjection;').replace('uniform float cloudBoundsThrough;','float cloudBoundsThrough;')
  const control=CLOUD_TRANSMISSION_DRIFT_GLSL.replaceAll('CloudTransmissionDrift','CloudTransmissionDriftControl').replaceAll('cloudTransmissionDrift','cloudTransmissionDriftControl').replaceAll('cdFinite','cdControlFinite')
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,defines:{CB_GEOMETRIC_VARIATION:1},
   uniforms:{uInput:{value:input},cloudBoundsEven:{value:bounds.even},cloudBoundsOdd:{value:bounds.odd},cloudBoundsMap:{value:null}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform sampler2D uInput;layout(location=0)out vec4 result;layout(location=1)out vec4 variation;
    ${pars}
     #undef CD_INPUTS_ONLY
    ${control}
    #define CD_INPUTS_ONLY
    ${CLOUD_TRANSMISSION_DRIFT_GLSL}
    void main(){int i=int(gl_FragCoord.x);cloudBoundsEye=texelFetch(uInput,ivec2(4,i),0).xyz;cloudBoundsMapEye=texelFetch(uInput,ivec2(5,i),0).xyz;cloudBoundsProjection=texelFetch(uInput,ivec2(6,i),0).xyz;vec3 p=texelFetch(uInput,ivec2(7,i),0).xyz;cloudBoundsThrough=p.x;
     CloudTransmissionDrift r=cloudTransmissionDrift(texelFetch(uInput,ivec2(0,i),0).xyz,texelFetch(uInput,ivec2(1,i),0).xyz,texelFetch(uInput,ivec2(2,i),0).xyz,texelFetch(uInput,ivec2(3,i),0).xyz,p.y,p.z);CloudTransmissionDriftControl c=cloudTransmissionDriftControl(texelFetch(uInput,ivec2(0,i),0).xyz,texelFetch(uInput,ivec2(1,i),0).xyz,texelFetch(uInput,ivec2(2,i),0).xyz,texelFetch(uInput,ivec2(3,i),0).xyz,p.y,p.z);result=vec4(r.bound,r.valid?1.:0.,c.bound,c.valid?1.:0.);CloudTransmissionRange v=cloudTransmissionBundleBounds(texelFetch(uInput,ivec2(1,i),0).xyz,texelFetch(uInput,ivec2(2,i),0).xyz,p.y,p.z);variation=vec4(v.variation,max(abs(v.derivative.x),abs(v.derivative.y))*(p.z-p.y),v.valid?1.:0.,1.);}`})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
  let seed=341,checks=0,maximumRatio=0,totalRejected=0,maximumBoundDifference=0,maximumRelativeBoundDifference=0,variationChecks=0,maximumVariationRatio=0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},rows=[]
  for(const mode of ['smooth','checker','spike','constant','through','invalid-negative','invalid-NaN','invalid-Inf']){
   const values=new Float32Array(97*97)
   for(let y=0;y<97;y++)for(let x=0;x<97;x++)values[y*97+x]=mode==='smooth'?.5+.4*Math.sin(x*.17)*Math.cos(y*.11):mode==='checker'?(x+y)%2:mode==='spike'?(x===48&&y===48?1:0):mode==='through'?.7:.5
   if(mode.startsWith('invalid-'))values[0]=mode==='invalid-negative'?-.1:mode==='invalid-NaN'?NaN:Infinity
   const cloud=new T.DataTexture(values,97,97,T.RedFormat,T.FloatType);cloud.needsUpdate=true;bounds.update(renderer,cloud);material.uniforms.cloudBoundsMap.value=cloud
   renderer.setRenderTarget(target);renderer.render(scene,camera);const out=new Float32Array(cases.length*4);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);renderer.readRenderTargetPixels(target,0,0,cases.length,1,out)
   const variations=new Float32Array(cases.length*4);renderer.readRenderTargetPixels(target,0,0,cases.length,1,variations,0,1)
   let zero=0,rejected=0,ratio=0,modeChecks=0
   for(let j=0;j<cases.length;j++){
    const c=cases[j],bound=out[j*4],valid=out[j*4+1]===1,expected=c.valid&&!mode.startsWith('invalid-'),controlBound=out[j*4+2],controlValid=out[j*4+3]===1
    check(valid===controlValid,'Deduplicated drift validity changed')
    if(valid){maximumBoundDifference=Math.max(maximumBoundDifference,Math.abs(bound-controlBound));maximumRelativeBoundDifference=Math.max(maximumRelativeBoundDifference,Math.abs(bound-controlBound)/(Math.max(bound,controlBound)+1.e-30))}
    check(valid===expected,JSON.stringify({message:'Unexpected drift validity',mode,name:c.name,bound,valid,expected}))
    if(!valid){check(Number.isFinite(bound)&&bound>=1.e29,'Invalid drift became usable');rejected++;continue}
    if(bound===0)zero++
    if(c.name==='singleton'||c.name==='far-faded')check(bound===0,'Exact no-drift control was not preserved')
    const base={values,size:97,eye:point(c.eye),mapEye:point(c.mapEye),projection:point(c.projection),throughAtEye:c.through},reference=new CloudTransmissionBounds(base,point(c.ray))
    for(let s=0;s<97;s++){
     const ray=s===0?c.ray:s<=64?c.lower.map((v,k)=>(s-1)&(1<<k)?c.upper[k]:v):c.lower.map((v,k)=>v+(c.upper[k]-v)*random())
     const eye=c.eye.map((v,k)=>v+c.originRadius[k]*(s===0?0:s<=64?((s-1)&(1<<(k+3))?1:-1):2*random()-1)),sample=new CloudTransmissionBounds({...base,eye:point(eye)},point(ray)),variationField=new CloudTransmissionBounds(base,point(ray))
     let previous,observedVariation=0
     for(let n=0;n<=64;n++){
      const t=c.a+(c.b-c.a)*n/64,error=Math.abs(sample.at(t)-reference.at(t));check(error<=Math.min(bound,controlBound)+1.e-14,JSON.stringify({message:'Drift escaped bound',mode,name:c.name,j,s,t,error,bound,ray,eye}))
      const next=variationField.at(t);if(previous!==undefined)observedVariation+=Math.abs(next-previous);previous=next
      ratio=Math.max(ratio,error/(Math.min(bound,controlBound)+1.e-30));checks++;modeChecks++
     }
     const variationBound=Math.min(variations[j*4],variations[j*4+1]);check(variations[j*4+2]===1&&observedVariation<=variationBound+1.e-14,'Cloud variation escaped bound '+JSON.stringify({mode,j,observedVariation,variationBound}));variationChecks++;maximumVariationRatio=Math.max(maximumVariationRatio,observedVariation/(variationBound+1.e-30))
    }
   }
   maximumRatio=Math.max(maximumRatio,ratio);totalRejected+=rejected;rows.push({mode,queries:cases.length,checks:modeChecks,zero,rejected,maximumRatio:ratio});cloud.dispose()
  }
  check(gl.getError()===gl.NO_ERROR,'WebGL error');input.dispose();target.dispose();material.dispose();geometry.dispose();bounds.dispose();renderer.dispose()
  return {checks,maximumRatio,totalRejected,maximumBoundDifference,maximumRelativeBoundDifference,variationChecks,maximumVariationRatio,rows}
 })
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,errors}))
}finally{await browser.close()}
