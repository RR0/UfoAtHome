// Browser-side validation. Readbacks belong to this independent fixture only.
export async function verifyAerialSourceBundles(T,renderer,source,texels,timing=false,expectAtlas=true){
 const {AERIAL_SOURCE_BOUNDS_GLSL}=await import('/src/render3d/AerialSourceBounds.ts')
 const check=(v,m)=>{if(!v)throw Error(m)},cases=[],samples=33
 const add=(name,azimuth,elevation,distance,radius,expect=true)=>{
  const a=azimuth*Math.PI/180,e=elevation*Math.PI/180
  const centre=[Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)].map(v=>Math.fround(v*distance))
  cases.push({name,centre,lower:centre.map(v=>Math.fround(v-radius)),upper:centre.map(v=>Math.fround(v+radius)),expect})
 }
 for(const a of [0,.0001,359.9999,20,180,270])for(const e of [0,-5,35])add('direction-'+a+'-'+e,a,e,1600,.1)
 for(const e of [-75,-35,60,75,89])add('steep-'+e,120,e,1600,.1)
 add('narrow-near-pole',45,89.9,1600,.001);add('wide-near-pole',45,89.9,1600,.1,false)
 add('tiny-elevation',20,.00000001,1600,.1)
 add('sun-forward-near-horizon',20,.2,1600,.1);add('moon-forward',33,35,1600,.1)
 add('zero-ray',20,35,0,0,false);add('underflow-ray',20,35,1.e-25,0,false);add('overflow-ray',20,35,1.e25,0,false)
 cases.push({name:'centre-outside-box',centre:[0,0,-1600],lower:[-1,-1,-1500],upper:[1,1,-1400],expect:false})
 add('larger-box',20,35,1600,.6);add('nearby',20,-5,20,.001);add('singleton',20,35,1600,0)
 add('too-wide',20,35,1,1,false);add('vertical-axis',0,90,1600,.1,false)
 add('near-pole',45,89.999,1600,.1,false)
 cases.push({name:'invalid-order',centre:[0,0,-1600],lower:[1,1,-1599],upper:[-1,-1,-1601],expect:false})
 cases.push({name:'nonfinite',centre:[NaN,0,-1600],lower:[0,0,-1600],upper:[0,0,-1600],expect:false})
 const data=new Float32Array(cases.length*12),points=new Float32Array(cases.length*samples*4)
 let state=421
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 cases.forEach((c,j)=>{
  for(let i=0;i<3;i++)data.set([...[c.centre,c.lower,c.upper][i],1],j*12+i*4)
  for(let s=0;s<samples;s++){
   const p=s===0?c.centre:s<=8?c.lower.map((v,k)=>(s-1)&(1<<k)?c.upper[k]:v):c.lower.map((v,k)=>Math.fround(v+(c.upper[k]-v)*random()))
   points.set([...p,1],(j*samples+s)*4)
  }
 })
 const input=new T.DataTexture(data,3,cases.length,T.RGBAFormat,T.FloatType),pointTexture=new T.DataTexture(points,samples,cases.length,T.RGBAFormat,T.FloatType)
 for(const t of [input,pointTexture]){t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true}
 const target=new T.WebGLRenderTarget(50,cases.length*samples,{count:4,type:T.FloatType,depthBuffer:false})
 const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{asbAtlas:{value:source.texture},uCases:{value:input},uPoints:{value:pointTexture},uSamples:{value:samples}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;precision highp int;uniform sampler2D uCases,uPoints;uniform int uSamples;
   ${AERIAL_SOURCE_BOUNDS_GLSL}
   layout(location=0)out vec4 sampleValue;layout(location=1)out vec4 centreValue;
   layout(location=2)out vec4 radius;layout(location=3)out vec4 rectangle;
   void main(){
    int x=int(gl_FragCoord.x),y=int(gl_FragCoord.y),c=y/uSamples,s=y%uSamples;
    vec3 centre=texelFetch(uCases,ivec2(0,c),0).xyz,lo=texelFetch(uCases,ivec2(1,c),0).xyz,hi=texelFetch(uCases,ivec2(2,c),0).xyz;
    AsbDomain domain=asbRayBox(centre,lo,hi);AsbSource node=asbNodeBox(x%25,x/25,domain);
    sampleValue=vec4(0.);centreValue=vec4(node.value,domain.centre.x);radius=vec4(node.radius,domain.centre.y);rectangle=vec4(domain.lower,domain.upper);
    if(!node.valid)return;
    vec3 point=texelFetch(uPoints,ivec2(s,c),0).xyz;
    sampleValue=vec4(asbSample(x%25,x/25,asbGrid(point)),1.);
   }`})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
 const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
 const gpuTimes=[]
 const output=Array.from({length:4},()=>new Float32Array(target.width*target.height*4))
 try{
  renderer.autoClear=false;renderer.setRenderTarget(target);renderer.render(scene,camera)
  for(let i=0;i<4;i++){
   const gl=renderer.getContext();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
   renderer.readRenderTargetPixels(target,0,0,target.width,target.height,output[i],0,i)
  }
  if(timing){
   const gl=renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'Source-bundle GPU timer unavailable')
   target.setSize(50,cases.length);material.uniforms.uSamples.value=1;renderer.setRenderTarget(target)
   for(let round=0;round<36;round++){
    const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);renderer.render(scene,camera);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
    while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5))
    check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint source-bundle timer')
    if(round>=6)gpuTimes.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
    gl.deleteQuery(q)
   }
  }
 }finally{renderer.autoClear=auto;renderer.setRenderTarget(old,face,mip);input.dispose();pointTexture.dispose();target.dispose();material.dispose();geometry.dispose()}
 const sample=(node,layer,x,y)=>{
  const i=Math.min(191,Math.floor(x)),j=Math.min(143,Math.floor(y)),fx=x-i,fy=y-j
  const at=(u,v,c)=>texels[((layer*725+Math.floor(node/5)*145+v)*965+(node%5)*193+u)*4+c]
  return [0,1,2].map(c=>(at(i,j,c)*(1-fx)+at(i+1,j,c)*fx)*(1-fy)+(at(i,j+1,c)*(1-fx)+at(i+1,j+1,c)*fx)*fy)
 }
 const vertices=(a,b)=>{const v=[a,b];for(let i=Math.ceil(a);i<=Math.floor(b);i++)v.push(i);return v}
 let checkedSamples=0,continuousChecks=0,geometryChecks=0,maximumRatio=0,negativeSamples=0,rejected=0
 const rows=[]
 for(let c=0;c<cases.length;c++){
  let accepted=0
  for(let x=0;x<50;x++){
   const offset=(c*samples*50+x)*4,valid=output[0][offset+3]===1,expected=cases[c].expect&&expectAtlas
   if(!valid){check(!expected,'Unexpected source bundle rejection '+cases[c].name);check([0,1,2].every(k=>Number.isFinite(output[1][offset+k])&&Number.isFinite(output[2][offset+k])&&output[2][offset+k]>=1.e29),'Invalid source bundle leaked a usable bound');rejected++;continue}
   check(expected,'Invalid/wide bundle accepted '+cases[c].name);accepted++
   const centre=Array.from(output[1].slice(offset,offset+3)),bound=Array.from(output[2].slice(offset,offset+3)),box=Array.from(output[3].slice(offset,offset+4))
   const grid=[output[1][offset+3],output[2][offset+3]],node=x%25,layer=Math.floor(x/25)
   const wrapped=box[0]<0||box[2]>=192
   for(const u of vertices(box[0],box[2]))for(const v of vertices(box[1],box[3])){
    const a=((u%192)+192)%192,us=wrapped&&a===0?[0,192]:[a]
    for(const t of us){const expected=sample(node,layer,t,v)
     for(let k=0;k<3;k++){const error=Math.abs(expected[k]-centre[k]);check(error<=bound[k]+1.e-30,JSON.stringify({name:cases[c].name,node,layer,error,bound:bound[k],box,grid}));maximumRatio=Math.max(maximumRatio,error/(bound[k]+1.e-30));continuousChecks++}
    }
   }
   for(let s=0;s<samples;s++){
    const i=((c*samples+s)*50+x)*4
    check(output[0][i+3]===1,'Source domain validity changed within identical batch')
    for(let k=0;k<3;k++){
     const value=output[0][i+k],error=Math.abs(value-centre[k]);check(Number.isFinite(value)&&error<=bound[k]+1.e-30,'GPU ray escaped source enclosure '+cases[c].name)
     maximumRatio=Math.max(maximumRatio,error/(bound[k]+1.e-30));checkedSamples++;if(value<0)negativeSamples++
    }
    if(x===0&&s>0&&cases[c].lower.some((v,k)=>v!==cases[c].upper[k])){
     const p=Array.from(points.slice((c*samples+s)*4,(c*samples+s)*4+3)),d=Math.hypot(...p)
     let u=((Math.atan2(p[0],-p[2])/(2*Math.PI))%1+1)%1*192
     while(u-grid[0]>96)u-=192;while(u-grid[0]<-96)u+=192
     const a=Math.asin(Math.max(-1,Math.min(1,p[1]/d))),v=(1+Math.sign(a)*Math.sqrt(Math.abs(a)*2/Math.PI))*72
     check(u>=box[0]&&u<=box[2]&&v>=box[1]&&v<=box[3],JSON.stringify({message:'Ray left projected source rectangle',name:cases[c].name,u,v,box}));geometryChecks++
    }
   }
  }
  rows.push({name:cases[c].name,acceptedNodes:accepted})
 }
 return {gpuProbe:timing?{width:50,height:cases.length,repeatSamples:1,timingsMs:gpuTimes}:undefined,rows,checkedSamples,continuousChecks,geometryChecks,maximumRatio,negativeSamples,rejected,model:'Explicit bilinear interpolation of signed native Float32 texels, not hardware-filter precision'}
}
