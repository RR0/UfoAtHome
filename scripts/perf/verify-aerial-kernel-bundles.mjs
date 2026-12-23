// Independent Float64 evaluations of the signed native kernel over continuous
// GPU domains. Samples validate engineering margins, not prove their universality.
export async function verifyAerialKernelBundles(T,renderer,source,texels,fault=0,prepared=false,coupledGeometry=false){
 const {AERIAL_SOURCE_BOUNDS_GLSL}=await import('/src/render3d/AerialSourceBounds.ts')
 const {AERIAL_KERNEL_BOUNDS_GLSL}=await import('/src/render3d/AerialKernelBounds.ts')
 const check=(v,m)=>{if(!v)throw Error(m)},cases=[],intervals=[[0,0],[0,1],[0,.001],[0,.1],[.1,.2],[.4,.6],[.9,1],[1,1]],air=[5.8e-6,13.5e-6,33.1e-6].map(Math.fround),haze=[15e-6,12e-6,9e-6].map(Math.fround)
 for(const distance of [20,1600,20000])for(const elevation of [-75,-5,0,.0001,35,75]){
  const a=(elevation===0?0:20)*Math.PI/180,e=elevation*Math.PI/180,ray=[Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)].map(v=>Math.fround(v*distance))
  const radius=distance===20?.001:.1
  cases.push({name:`${distance}m/${elevation}deg`,ray,lower:ray.map(v=>Math.fround(v-radius)),upper:ray.map(v=>Math.fround(v+radius)),height:source.altitudeM,lowerHeight:Math.fround(source.altitudeM-.05),upperHeight:Math.fround(source.altitudeM+.05),valid:true})
 }
 // One-ULP and anisotropic families expose independent-domain error floors.
 // These are actual adjacent Float32 endpoints, not requested radii that vanish
 // when uploaded at a much larger canonical distance.
 const adjacent=(value,direction)=>{
  const f=new Float32Array([value]),u=new Uint32Array(f.buffer)
  if(f[0]===0){u[0]=direction>0?1:0x80000001;return f[0]}
  u[0]+=(f[0]>0)===(direction>0)?1:-1;return f[0]
 }
 for(const distance of [20,1600,20000]){
  const base=cases.find(c=>c.name===`${distance}m/0.0001deg`)
  for(const axes of [[0,1,2],[2],[1]])cases.push({...base,name:`${distance}m/ULP-${axes.join('')}`,lower:base.ray.map((v,c)=>axes.includes(c)?adjacent(v,-1):v),upper:base.ray.map((v,c)=>axes.includes(c)?adjacent(v,1):v),lowerHeight:base.height,upperHeight:base.height})
 }
 // Dedicated family crossing the source-parameter saturation at t=1.
 cases.push({name:'saturation',ray:[65536,0,-.1],lower:[65535.4,-.01,-.11],upper:[65536.6,.01,-.09],height:120,lowerHeight:119.99,upperHeight:120.01,valid:true})
 const saturation=cases.at(-1)
 cases.push({...saturation,name:'saturation-ULP',lower:saturation.ray.map(v=>adjacent(v,-1)),upper:saturation.ray.map(v=>adjacent(v,1)),lowerHeight:120,upperHeight:120})
 for(const [name,patch] of [['zero-ray',{ray:[0,0,0],lower:[0,0,0],upper:[0,0,0]}],['invalid-height',{lowerHeight:source.altitudeM+1}],['invalid-order',{lower:[1000,1000,1000]}],['negative-air',{air:[-1,0,0]}],['subnormal-air',{air:[2**-140,0,0]}],['nonfinite-ray',{ray:[NaN,0,-1600]}],['nonfinite-height',{upperHeight:Infinity}],['density-overflow',{height:-1e30,lowerHeight:-1e30,upperHeight:-1e30}],['density-underflow',{height:1e30,lowerHeight:1e30,upperHeight:1e30}],['rate-overflow',{air:[3e38,3e38,3e38]}]])cases.push({...cases[7],name,...patch,valid:false})
 const data=new Float32Array(cases.length*24)
 cases.forEach((c,j)=>{
  for(const [i,p] of [c.ray,c.lower,c.upper,[c.height,c.lowerHeight,c.upperHeight],c.air||air,haze].entries())data.set([...p,1],j*24+i*4)
  // Use uploaded Float32 values in the independent verifier, too.
  for(const [i,key] of ['ray','lower','upper'].entries())c[key]=Array.from(data.slice(j*24+i*4,j*24+i*4+3))
  ;[c.height,c.lowerHeight,c.upperHeight]=data.slice(j*24+12,j*24+15)
 })
 const input=new T.DataTexture(data,6,cases.length,T.RGBAFormat,T.FloatType);input.needsUpdate=true
 const times=new Float32Array(intervals.flatMap(([a,b])=>[a,b,0,1])),timeTexture=new T.DataTexture(times,intervals.length,1,T.RGBAFormat,T.FloatType);timeTexture.needsUpdate=true
 const target=new T.WebGLRenderTarget(intervals.length,cases.length*2,{count:3,type:T.FloatType,depthBuffer:false})
 const material=new T.RawShaderMaterial({defines:{...(prepared?{AKB_PREPARED_API:1,AKB_SKIP_EMPTY_CELLS:1}:{}),...(coupledGeometry?{AKB_COUPLED_GEOMETRY:1}:{})},glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{asbAtlas:{value:source.texture},uCases:{value:input},uTimes:{value:timeTexture},uAltitude:{value:source.altitudeM},uCaseCount:{value:cases.length},uFault:{value:fault}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;precision highp int;uniform sampler2D uCases,uTimes;uniform float uAltitude;uniform int uCaseCount,uFault;
   ${AERIAL_SOURCE_BOUNDS_GLSL}
   vec3 nodes[25],radii[25];vec3 akbNode(int i){return nodes[i];}vec3 akbRadius(int i){return radii[i];}
   ${AERIAL_KERNEL_BOUNDS_GLSL}
   layout(location=0)out vec4 outBound;layout(location=1)out vec4 outCanonical;layout(location=2)out vec4 outVariation;
   void main(){
    int x=int(gl_FragCoord.x),y=int(gl_FragCoord.y),c=y%uCaseCount,layer=y/uCaseCount;
    AkbKernel k;k.ray=texelFetch(uCases,ivec2(0,c),0).xyz;k.lower=texelFetch(uCases,ivec2(1,c),0).xyz;k.upper=texelFetch(uCases,ivec2(2,c),0).xyz;
    vec3 height=texelFetch(uCases,ivec2(3,c),0).xyz;k.height=height.x;k.lowerHeight=height.y;k.upperHeight=height.z;k.altitude=uAltitude;
    k.air=texelFetch(uCases,ivec2(4,c),0).xyz;k.haze=texelFetch(uCases,ivec2(5,c),0).xyz;
    AsbDomain domain=asbRayBox(k.ray,k.lower,k.upper);bool sourceValid=true;
    for(int i=0;i<25;i++){AsbSource s=asbNodeBox(i,layer,domain);sourceValid=sourceValid&&s.valid;nodes[i]=s.value;radii[i]=s.radius;}
    if(uFault==1)radii[12].x=-1.;if(uFault==2)nodes[12].x=uintBitsToFloat(0x7fc00000u);if(uFault==3)radii[12].y=uintBitsToFloat(0x7f800000u);
    AkbDomain d=akbPrepare(k);vec2 time=texelFetch(uTimes,ivec2(x,0),0).xy;
    #ifdef AKB_PREPARED_API
    AkbOpticalBox optical=akbPrepareOptical(k,d,time.x,time.y);AkbBound r=akbDifferencePrepared(k,d,time.x,time.y,optical),tv=akbVariationPrepared(k,d,time.x,time.y,optical);
    #else
    AkbBound r=akbDifferenceBounds(k,d,time.x,time.y),tv=akbVariationBounds(k,d,time.x,time.y);
    #endif
    bool valid=sourceValid&&r.valid&&tv.valid;outVariation=vec4(valid?tv.radius:vec3(1.e30),valid?1.:0.);outBound=vec4(valid?r.radius:vec3(1.e30),valid?1.:0.);outCanonical=vec4(0.);
    if(!valid)return;
    float t=(time.x+time.y)*.5,u=akbParameter(d.extent,t),column=u*24.;int i=min(23,int(floor(column)));
    outCanonical=vec4(mix(nodes[i],nodes[i+1],column-float(i))*akbLoss(akbTau(d.distance,k.height,k.ray.y,k.air,k.haze,t)),1.);
   }`})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
 const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,output=Array.from({length:3},()=>new Float32Array(target.width*target.height*4))
 try{
  renderer.autoClear=false;renderer.setRenderTarget(target);renderer.render(scene,camera)
  for(let i=0;i<3;i++){renderer.getContext().bindBuffer(renderer.getContext().PIXEL_PACK_BUFFER,null);renderer.readRenderTargetPixels(target,0,0,target.width,target.height,output[i],0,i)}
 }finally{renderer.autoClear=auto;renderer.setRenderTarget(old,face,mip);input.dispose();timeTexture.dispose();target.dispose();material.dispose();geometry.dispose()}
 const raw=(node,layer,ray)=>{
  const length=Math.hypot(...ray),angle=Math.asin(Math.max(-1,Math.min(1,ray[1]/length))),gx=((Math.atan2(ray[0],-ray[2])/(2*Math.PI))%1+1)%1*192,gy=(1+Math.sign(angle)*Math.sqrt(Math.abs(angle)*2/Math.PI))*72
  const x=Math.min(191,Math.floor(gx)),y=Math.min(143,Math.floor(gy)),fx=gx-x,fy=gy-y
  const at=(u,v,c)=>texels[((layer*725+Math.floor(node/5)*145+v)*965+(node%5)*193+u)*4+c]
  return [0,1,2].map(c=>(at(x,y,c)*(1-fx)+at(x+1,y,c)*fx)*(1-fy)+(at(x,y+1,c)*(1-fx)+at(x+1,y+1,c)*fx)*fy)
 }
 const cumulative=(nodes,ray,height,t)=>{
  const distance=Math.hypot(...ray),extent=Math.max(distance/65536,-ray[1]/source.altitudeM),f=Math.max(0,Math.min(1,extent*t)),u=Math.sqrt(f)/(Math.sqrt(f)+Math.sqrt(1-f)),cell=Math.min(23,Math.floor(24*u)),fraction=24*u-cell
  const mean=scale=>{const x=Math.abs(ray[1]*t/scale);return Math.exp(-Math.min(height,height+ray[1]*t)/scale)*(x===0?1:-Math.expm1(-x)/x)}
  return nodes[cell].map((v,c)=>(v*(1-fraction)+nodes[cell+1][c]*fraction)*-Math.expm1(-distance*t*(air[c]*mean(8000)+haze[c]*mean(1200))))
 }
 let state=711,checks=0,rejected=0,maximumRatio=0,canonicalChecks=0,negative=0,variationChecks=0,maximumVariationRatio=0
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296},rows=[]
 for(let layer=0;layer<2;layer++)for(let c=0;c<cases.length;c++){
  const item=cases[c],expected=item.valid&&fault===0,centreNodes=expected?Array.from({length:25},(_,i)=>raw(i,layer,item.ray)):[];let maxRatio=0
  const points=[]
  if(expected)for(let s=0;s<33;s++){
   const ray=s===0?item.ray:s<=8?item.lower.map((v,k)=>(s-1)&(1<<k)?item.upper[k]:v):item.lower.map((v,k)=>v+(item.upper[k]-v)*random())
   const height=s===0?item.height:s<=8?(s%2?item.lowerHeight:item.upperHeight):item.lowerHeight+(item.upperHeight-item.lowerHeight)*random()
   points.push({ray,height,nodes:Array.from({length:25},(_,i)=>raw(i,layer,ray))})
  }
  for(let x=0;x<intervals.length;x++){
   const offset=((layer*cases.length+c)*intervals.length+x)*4,bound=Array.from(output[0].slice(offset,offset+3)),valid=output[0][offset+3]===1
   check(valid===expected,JSON.stringify({message:'Unexpected kernel validity',case:item.name,layer,interval:intervals[x],valid,bound}))
   if(!valid){check(bound.every(v=>Number.isFinite(v)&&v>=1.e29),'Invalid kernel leaked usable bounds');rejected++;continue}
   const variation=Array.from(output[2].slice(offset,offset+3));
   for(const p of points){p.previous=undefined;p.variation=[0,0,0]}
   const [a,b]=intervals[x],mid=(a+b)*.5,canonical=cumulative(centreNodes,item.ray,item.height,mid)
   for(let k=0;k<3;k++){
    const value=output[1][offset+k];check(Number.isFinite(value)&&Math.abs(value-canonical[k])<=bound[k]+1.e-30,'GPU canonical kernel escaped enclosure '+item.name);canonicalChecks++
   }
   for(let j=0;j<=32;j++){
    const t=a+(b-a)*j/32,centre=cumulative(centreNodes,item.ray,item.height,t)
    for(const p of points){
     const value=cumulative(p.nodes,p.ray,p.height,t)
     for(let k=0;k<3;k++){
      if(p.previous)p.variation[k]+=Math.abs(value[k]-p.previous[k])
      if(j===32){check(p.variation[k]<=variation[k]+1.e-30,JSON.stringify({message:'Kernel total variation escaped bound',case:item.name,layer,a,b,k,observed:p.variation[k],bound:variation[k]}));variationChecks++;maximumVariationRatio=Math.max(maximumVariationRatio,p.variation[k]/(variation[k]+1.e-30))}
     }
     p.previous=value
     for(let k=0;k<3;k++){
      const error=Math.abs(value[k]-centre[k]),ratio=error/(bound[k]+1.e-30)
      check(Number.isFinite(value[k])&&error<=bound[k]+1.e-30,JSON.stringify({message:'Kernel family escaped bound',case:item.name,layer,a,b,t,k,error,bound:bound[k],ratio}))
      maxRatio=Math.max(maxRatio,ratio);checks++;if(value[k]<0)negative++
     }
    }
   }
  }
  maximumRatio=Math.max(maximumRatio,maxRatio);rows.push({name:item.name,layer,valid:expected,maximumRatio:maxRatio})
 }
 return {prepared,coupledGeometry,cases:cases.length,intervals:intervals.length,checks,canonicalChecks,rejected,negative,maximumRatio,variationChecks,maximumVariationRatio,rows,model:'Signed native C=S(u)*(1-exp(-tau)), continuous ray/height family; no cloud-weighted integral reuse authorized'}
}
