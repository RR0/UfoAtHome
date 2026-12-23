// Independent Float64 midpoint Stieltjes sums for a signed native source.
export async function verifyAerialPathCertificate(T,renderer,certificate,fresh,snapshot,source,bounds,map,volume,accuracy,timing=false,proposalBins=32,duplicateControl=false,shaderSource=false,projection){
 const check=(v,m)=>{if(!v)throw Error(m)},p=snapshot.path,grid=snapshot.grid,point=v=>new T.Vector3(v.x,v.y,v.z)
 const gl=renderer.getContext(),target=source.texture.renderTarget,texels=new Float32Array(target.width*target.height*4);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);renderer.readRenderTargetPixels(target,0,0,target.width,target.height,texels)
 const anchor=fresh.integrate(renderer,snapshot,bounds,map,accuracy,undefined,{...volume,sourceLayer:1});check(anchor.converged,'Explicit source anchor rejected '+JSON.stringify(anchor))
 const {CloudTransmissionBounds}=await import('/src/engine/atmosphere/CloudTransmissionBounds.ts')
 const nodes=ray=>{
  const d=ray.length(),angle=Math.asin(Math.max(-1,Math.min(1,ray.y/d))),x=((Math.atan2(ray.x,-ray.z)/(2*Math.PI))%1+1)%1*192,y=(1+Math.sign(angle)*Math.sqrt(Math.abs(angle)*2/Math.PI))*72,a=Math.min(191,Math.floor(x)),b=Math.min(143,Math.floor(y)),fx=x-a,fy=y-b
  return Array.from({length:25},(_,node)=>[0,1,2].map(c=>{
   const at=(u,v)=>texels[((Math.floor(node/5)*145+v)*965+(node%5)*193+u)*4+c]
   return ((at(a,b)*(1-fx)+at(a+1,b)*fx)*(1-fy)+(at(a,b+1)*(1-fx)+at(a+1,b+1)*fx)*fy)*volume.scale
  }))
 }
 const dense=(ray,eye,n)=>{
  const s=nodes(ray),field=new CloudTransmissionBounds({...grid,eye:{x:eye.x,y:eye.y,z:eye.z}},ray),extent=Math.max(ray.length()/65536,-ray.y/p.atlasAltitudeM),result=[0,0,0];let previous=[0,0,0]
  const cumulative=t=>{
   const f=Math.min(1,Math.max(0,extent*t)),u=Math.sqrt(f)/(Math.sqrt(f)+Math.sqrt(1-f)),cell=Math.min(23,Math.floor(u*24)),frac=u*24-cell
   const mean=h=>{const x=Math.abs(ray.y*t/h);return Math.exp(-Math.min(eye.y,eye.y+ray.y*t)/h)*(x===0?1:-Math.expm1(-x)/x)}
   return [0,1,2].map(c=>(s[cell][c]*(1-frac)+s[cell+1][c]*frac)*-Math.expm1(-ray.length()*t*(p.airPerM[c]*mean(8000)+p.hazePerM[c]*mean(1200))))
  }
  for(let i=1;i<=n;i++){const value=cumulative(i/n),weight=field.at((i-.5)/n)-(p.sourceWeight??p.throughAtEye);for(let c=0;c<3;c++)result[c]+=weight*(value[c]-previous[c]);previous=value}
  return {value:result,endpoint:previous}
 }
 const ray=point(snapshot.ray),eye=point(grid.eye),rows=[],probes=[]
 for(const [deltaRay,deltaEye] of [[[0,0,0],[0,0,0]],[[.01,0,0],[0,0,0]],[[0,-.01,0],[0,0,0]],[[0,0,.01],[0,0,0]],[[.01,-.01,.01],[.01,-.01,.01]],[[-.01,.01,-.01],[-.01,.01,-.01]]]){
  const r=ray.clone().add(new T.Vector3(...deltaRay)),e=eye.clone().add(new T.Vector3(...deltaEye)),fine=dense(r,e,65536),coarse=dense(r,e,32768),difference=fine.value.map((v,c)=>Math.abs(v-coarse.value[c]))
  probes.push({deltaRay,deltaEye,value:fine.value,referenceDifference:difference,tolerance:fine.endpoint.map((v,c)=>accuracy.absolute[c]+accuracy.relative*Math.abs(v))})
 }
 const baseInput={ray,eye,mapEye:point(grid.mapEye),projection:point(grid.projection),through:p.throughAtEye,weight:p.sourceWeight??p.throughAtEye,air:new T.Vector3(...p.airPerM),haze:new T.Vector3(...p.hazePerM),altitude:p.atlasAltitudeM,scale:volume.scale,source:source.texture,layer:0,error:anchor.errorBound,bins:32,radius:new T.Vector3(.01,.01,.01),originRadius:new T.Vector3()}
 let partitionOwner
 if(certificate.partitionMode==='consume'){
  const {GpuAerialPathCertificate}=await import('/scripts/perf/gpu-aerial-path-certificate.ts');partitionOwner=new GpuAerialPathCertificate(true,1,'produce')
  partitionOwner.updatePartition(renderer,{...baseInput,bins:proposalBins},bounds,map);certificate.usePartition(partitionOwner.partitionTexture)
 }
 for(const radius of [0,.001,.01,.1])for(const origin of [0,.01])for(const bins of certificate.partitionMode==='consume'?[32]:[8,32]){
  const result=certificate.certify(renderer,{ray,radius:new T.Vector3(radius,radius,radius),originRadius:new T.Vector3(origin,origin,origin),eye,mapEye:point(grid.mapEye),projection:point(grid.projection),through:p.throughAtEye,weight:p.sourceWeight??p.throughAtEye,air:new T.Vector3(...p.airPerM),haze:new T.Vector3(...p.hazePerM),altitude:p.atlasAltitudeM,scale:volume.scale,source:source.texture,layer:0,error:anchor.errorBound,bins},bounds,map)
  check(result.valid,'Valid native path family rejected structurally')
  if(radius===0&&origin===0)check(result.errorBound.every((v,c)=>v===anchor.errorBound[c]),'Identical path invented transport error')
  let comparisons=0,maximumRatio=0,acceptedProbes=0
  for(const probe of probes){
   if(probe.deltaRay.some(v=>Math.abs(v)>radius)||probe.deltaEye.some(v=>Math.abs(v)>origin))continue
   if(result.errorBound.every((v,c)=>v<=probe.tolerance[c]))acceptedProbes++
   for(let c=0;c<3;c++){const error=Math.abs(probe.value[c]-anchor.value[c]),allowance=result.errorBound[c]+2*probe.referenceDifference[c];check(error<=allowance,JSON.stringify({message:'Native path certificate escaped',radius,origin,bins,c,error,allowance,probe}));maximumRatio=Math.max(maximumRatio,error/(allowance+1.e-30));comparisons++}
  }
  rows.push({radius,originRadius:origin,bins,...result,comparisons,acceptedProbes,maximumRatio})
 }
 const projectionRows=[]
 let projectionProbe
 if(projection){
  projectionProbe=await (await import('/scripts/perf/verify-aerial-projection.mjs')).verifyAerialProjection(T,renderer,projection,ray)
  const radii=projectionProbe.radius,maximum=Math.max(...radii),projectedProbes=[]
  // All eight corners and the centre; unlike the old millimetre rows, these
  // actually exercise nonzero points in the complete anisotropic family.
  for(const signs of [[0,0,0],...Array.from({length:8},(_,i)=>[0,1,2].map(c=>(i>>c&1)?1:-1))]){
   const delta=signs.map((v,c)=>v*radii[c]),r=ray.clone().add(new T.Vector3(...delta)),fine=dense(r,eye,65536),coarse=dense(r,eye,32768)
   projectedProbes.push({deltaRay:delta,value:fine.value,referenceDifference:fine.value.map((v,c)=>Math.abs(v-coarse.value[c])),tolerance:fine.endpoint.map((v,c)=>accuracy.absolute[c]+accuracy.relative*Math.abs(v))})
  }
  for(const mode of ['anisotropic','isotropic'])for(const bins of certificate.partitionMode==='consume'?[32]:[8,32]){
   const radius=mode==='anisotropic'?radii:[maximum,maximum,maximum]
   const result=certificate.certify(renderer,{...baseInput,radius:new T.Vector3(...radius),bins},bounds,map)
   check(result.valid,'Original depth uncertainty rejected structurally')
   let acceptedProbes=0,maximumRatio=0
   for(const probe of projectedProbes){
    if(result.errorBound.every((v,c)=>v<=probe.tolerance[c]))acceptedProbes++
    for(let c=0;c<3;c++){
     const error=Math.abs(probe.value[c]-anchor.value[c]),allowance=result.errorBound[c]+2*probe.referenceDifference[c]
     check(error<=allowance,JSON.stringify({message:'Projection family escaped',mode,bins,c,error,allowance,probe}))
     maximumRatio=Math.max(maximumRatio,error/(allowance+1e-30))
    }
   }
   projectionRows.push({mode,radius,bins,...result,acceptedProbes,maximumRatio})
  }
  projectionProbe.probes=projectedProbes
 }
 const faults=[]
 const common={ray,radius:new T.Vector3(),originRadius:new T.Vector3(),eye,mapEye:point(grid.mapEye),projection:point(grid.projection),through:p.throughAtEye,weight:p.sourceWeight??p.throughAtEye,air:new T.Vector3(...p.airPerM),haze:new T.Vector3(...p.hazePerM),altitude:p.atlasAltitudeM,scale:volume.scale,source:source.texture,layer:0,error:anchor.errorBound,bins:32}
 for(const [name,patch] of [['negative-error',{error:[-1,0,0]}],['NaN-error',{error:[NaN,0,0]}],['zero-bins',{bins:0}],['wrong-source-layer',{layer:2}],['infinite-scale',{scale:Infinity}],['invalid-weight',{weight:2}],['negative-origin',{originRadius:new T.Vector3(0,-1,0)}],['zero-ray',{ray:new T.Vector3()}]]){
  const result=certificate.certify(renderer,{...common,...patch},bounds,map);check(!result.valid&&result.errorBound.every(v=>Number.isFinite(v)&&v>=1.e29),'Invalid combined certificate accepted '+name);faults.push({name,...result})
 }
 const partitionFaults=[]
 if(partitionOwner){
  for(const name of ['valid-uniform','gap','overlap','NaN','bad-tag','wrong-end','wrong-size']){
   const values=new Float32Array(32*4)
   for(let i=0;i<32;i++)values.set([i/32,(i+1)/32,1,1],i*4)
   if(name==='gap')values[16*4]+=.001
   if(name==='overlap')values[16*4]-=.001
   if(name==='NaN')values[16*4]=NaN
   if(name==='bad-tag')values[16*4+2]=0
   if(name==='wrong-end')values[31*4+1]=.99
   const width=name==='wrong-size'?16:32,texture=new T.DataTexture(values.slice(0,width*4),width,1,T.RGBAFormat,T.FloatType);texture.needsUpdate=true
   certificate.usePartition(texture)
   const result=certificate.certify(renderer,baseInput,bounds,map)
   check(result.valid===(name==='valid-uniform'),'Invalid partition coverage accepted '+name)
   if(!result.valid)check(result.errorBound.every(v=>Number.isFinite(v)&&v>=1.e29),'Invalid partition leaked usable error')
   partitionFaults.push({name,...result});texture.dispose()
  }
  certificate.usePartition(partitionOwner.partitionTexture)
 }
 let gpuProbe
 if(timing){
  const {GpuAerialPathCertificate}=await import('/scripts/perf/gpu-aerial-path-certificate.ts')
  const control=duplicateControl?new GpuAerialPathCertificate(certificate.adaptive,32,certificate.partitionMode,true):new GpuAerialPathCertificate(certificate.partitionMode==='consume'?false:!certificate.adaptive,32),input={...common,radius:new T.Vector3(.01,.01,.01)},timings=[]
  if(duplicateControl&&partitionOwner)control.usePartition(partitionOwner.partitionTexture)
  const optimized=certificate.certify(renderer,input,bounds,map),original=control.certify(renderer,input,bounds,map)
  let comparison
  if(duplicateControl){
   check(original.valid===optimized.valid,'Deduplicated validity changed')
   let referenceChecks=0
   for(const probe of probes){
    if(probe.deltaEye.some(v=>v!==0))continue
    const accepted=r=>r.valid&&r.errorBound.every((v,c)=>v<=probe.tolerance[c])
    check((certificate.geometricVariation||certificate.coupledGeometry)?(!accepted(original)||accepted(optimized)):accepted(original)===accepted(optimized),'Candidate lost a certified query')
    for(let c=0;c<3;c++){
     const error=Math.abs(probe.value[c]-anchor.value[c]),referenceError=2*probe.referenceDifference[c]
     check(error<=Math.min(original.errorBound[c],optimized.errorBound[c])+referenceError,'Deduplicated bound escaped independent reference');referenceChecks++
    }
   }
   comparison={original,optimized,referenceChecks,bitwiseEqual:original.errorBound.every((v,c)=>v===optimized.errorBound[c]),absoluteDifference:original.errorBound.map((v,c)=>Math.abs(v-optimized.errorBound[c]))}
  }
  const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'Certificate timer unavailable')
  try{
   for(let round=0;round<36;round++){
    const pair={}
    for(const owner of round%2?[control,certificate,...(partitionOwner?[partitionOwner]:[])]:[...(partitionOwner?[partitionOwner]:[]),certificate,control]){
     const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);owner.render(renderer);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
     while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(resolve=>setTimeout(resolve,5))
     check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint certificate timer')
     pair[owner.partitionMode==='produce'?'proposal':duplicateControl?(owner===control?'original':'candidate'):owner.partitionMode==='consume'?'shared':owner.adaptive?'adaptive':'uniform']=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
    }
    if(round>=6)timings.push(pair)
   }
  }finally{control.dispose()}
  gpuProbe={translated:shaderSource?{original:control.translatedSource(renderer),candidate:certificate.translatedSource(renderer)}:undefined,comparison,width:32,height:32,repeatedRay:true,bins:32,duplicateControl,proposal:partitionOwner?{width:32,height:1,bins:proposalBins}:undefined,radius:.01,originRadius:0,timings}
 }
 partitionOwner?.dispose()
 return {anchor,probes,rows,projectionProbe,projectionRows,faults,partitionFaults,gpuProbe}
}
