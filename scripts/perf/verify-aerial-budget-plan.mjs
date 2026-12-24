// GPU-only error allocation between fresh integration, path reuse and material
// composition. Readbacks and source snapshots are diagnostic verification only.
export async function verifyAerialBudgetPlan(T,renderer,reference,input,hierarchy,map,volume,accuracy,initial,data,view,timing=false,seedFree=false){
 const {GpuAerialPathCertificate}=await import('/scripts/perf/gpu-aerial-path-certificate.ts')
 const {GpuBoundedAtmosphereReference}=await import('/scripts/perf/gpu-bounded-atmosphere-reference.ts')
 const {GpuAerialPlannedCertificate}=await import('/scripts/perf/gpu-aerial-planned-certificate.ts')
 const {cumulativeScattering}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
 const {verifyAerialBatchCertificate}=await import('/scripts/perf/verify-aerial-batch-certificate.mjs')
 const check=(v,m)=>{if(!v)throw Error(m)}
 const old=view.historicalBaseline
 const OldCertificate=old?(await import(old.certificate)).GpuAerialPathCertificate:GpuAerialPathCertificate
 const OldReference=old?(await import(old.reference)).GpuBoundedAtmosphereReference:undefined
 const baselineFresh=OldReference?new OldReference(8192,false,1,true,true,false,0,false,false,true):undefined
 const baselineCertificate=seedFree?new OldCertificate(true):undefined
 const finalizer=seedFree?new GpuAerialPlannedCertificate():undefined
 const planner=new GpuAerialPathCertificate(true),refiner=new GpuBoundedAtmosphereReference(8192,false,1,true,true,false,256,false,false,true,true)
 const args={ray:new T.Vector3(),radius:new T.Vector3(.01,.01,.01),originRadius:new T.Vector3(),eye:input.eye,mapEye:input.mapEye,projection:input.projection,
  through:input.through,weight:input.sourceWeight,air:input.air,haze:input.haze,altitude:volume.altitudeM,scale:volume.scale,source:volume.texture,layer:input.atlas.sourceLayer-1,error:[0,0,0],bins:32}
 const attachments={ray:initial.textures[3],value:initial.textures[0],error:initial.textures[1],width:input.width,height:input.height,origin:input.origin,viewport:input.viewport,rayFromClip:input.rayFromClip}
 const plan=budget=>seedFree?planner.planDepth(renderer,args,hierarchy,map,input,budget):planner.planBatch(renderer,args,hierarchy,map,attachments,budget)
 const magnitude={absolute:accuracy.absolute,relative:accuracy.relative,surface:new T.Vector3(.05,.08,.12),airlight:new T.Vector3(.2,.25,.3)}
 try{
  plan(magnitude);planner.render(renderer)
  refiner.prepareBatch(input,hierarchy,map,accuracy,planner.output.texture,seedFree?planner.output.textures[2]:undefined);refiner.render(renderer)
  if(finalizer){finalizer.prepare(input,planner.output,refiner.target);finalizer.render(renderer)}
  // There is no CPU value upload or oracle-driven budget between these passes.
  const planned=Array.from({length:4},()=>new Float32Array(input.width*input.height*4)),refined=planned.map(a=>new Float32Array(a.length))
  for(let i=0;i<4;i++){
   renderer.readRenderTargetPixels(planner.output,0,0,input.width,input.height,planned[i],0,i)
   renderer.readRenderTargetPixels(refiner.target,0,0,input.width,input.height,refined[i],0,i)
  }
  const pixels=[]
  for(let i=0;i<input.width*input.height;i++){
   const start=4*i,budget=Array.from(planned[0].slice(start,start+3)),valid=planned[0][start+3]===1,converged=refined[0][start+3]===1
   const error=Array.from(refined[1].slice(start,start+3)),drift=Array.from(planned[1].slice(start,start+3)),composition=Array.from(planned[3].slice(start,start+3)),query=seedFree?budget.map((v,c)=>1.000016*v+drift[c]+composition[c]):Array.from(planned[2].slice(start,start+3))
   if(!valid)check(!converged&&error.every(v=>v>=1.e29)&&[0,1,2].every(c=>refined[0][start+c]===0),'Unplanned pixel published a refined value')
   if(converged){
    check(valid&&error.every((v,c)=>v<=budget[c]),'Refiner exceeded planned absolute budget')
    check(error.every((v,c)=>drift[c]+1.000016*v+composition[c]<=query[c]),'Joint error allocation exhausted current-query budget')
   }
   pixels.push({pixel:[input.origin.x+i%input.width,input.origin.y+Math.floor(i/input.width)],valid,budget,converged,error,drift,query,composition,intervals:refined[2][start+1],rejection:refined[2][start+2]})
  }
  const family=await verifyAerialBatchCertificate(T,renderer,reference,input,hierarchy,map,volume,accuracy,refiner.target,refined,timing,view)
  let independentQueries=0
  for(let i=0;i<family.pixels.length;i++){
   if(!pixels[i].valid)continue
   const sample=family.pixels[i]
   for(const point of sample.points){
    const ray=new T.Vector3().fromArray(sample.ray).add(new T.Vector3().fromArray(point.offset))
    const snapshot=reference.snapshot(ray,input.eye,input.mapEye,input.projection,volume,input.atlas.sourceLayer,input.through,input.air,input.haze,input.sourceWeight)
    const query=cumulativeScattering(snapshot.path,1).map((v,c)=>accuracy.absolute[c]+accuracy.relative*Math.abs(v))
    check(query.every((v,c)=>pixels[i].query[c]<=v),'Planned query lower bound exceeded independent current query')
    independentQueries++
   }
   if(pixels[i].converged)check([0,1,2].every(c=>pixels[i].composition[c]>=.000003814697265625*(magnitude.surface.getComponent(c)+magnitude.airlight.getComponent(c)+Math.abs(refined[0][4*i+c]))),'Planned composition failed to cover refined magnitude')
  }
  let inputRejects=0
  for(const bad of [{...magnitude,relative:NaN},{...magnitude,absolute:[0,0]},{...magnitude,absolute:[0,-1,0]},{...magnitude,surface:new T.Vector3(-1,0,0)},{...magnitude,airlight:new T.Vector3(0,Infinity,0)}]){
   try{plan(bad)}catch{inputRejects++}
  }
  const wrong=new T.DataTexture(new Float32Array(4),1,1,T.RGBAFormat,T.FloatType)
  try{try{refiner.prepareBatch(input,hierarchy,map,accuracy,wrong)}catch{inputRejects++}}finally{wrong.dispose()}
  check(inputRejects===6,'Invalid CPU plan inputs were accepted')
  // Reestablish the immutable valid plan after negative host controls.
  plan(magnitude)
  let finalized
  const {verifyAerialBatchMaterial}=await import('/scripts/perf/verify-aerial-batch-material.mjs')
  // The envelope used for planning is not an authorization to accept a brighter
  // receiver. The unchanged current-material gate must reject that case.
  if(finalizer){
   const output=planned.map(a=>new Float32Array(a.length))
   for(let i=0;i<4;i++)renderer.readRenderTargetPixels(finalizer.output,0,0,input.width,input.height,output[i],0,i)
   for(let i=0;i<pixels.length;i++){
    const sample=family.pixels[i],valid=output[0][4*i+3]===1
    check(valid===sample.valid,'Finalized certificate validity disagrees with independently recomputed family')
    if(valid){
     check([0,1,2].every(c=>output[0][4*i+c]>=sample.bound[c]),'Finalized family error is smaller than independently recomputed bound')
     check([0,1,2].every(c=>output[c+1][4*i+3]===sample.familyRadius[c]),'Finalized family changed its planned radius')
    }
   }
   const nativeMaterial=await verifyAerialBatchMaterial(T,renderer,view.camera,view.target,finalizer.output,refiner.target,input,volume,accuracy,family.pixels,view.distance)
   check(nativeMaterial.hits===family.nativeMaterial.hits,'Finalization lost native material hits')
   const badPlan=planned.map(a=>a.slice()),badAnchor=refined.map(a=>a.slice())
   badPlan[0][3]=0;badPlan[1][4]=NaN;badPlan[2][11]=-1;badPlan[3][15]=NaN
   badAnchor[0][19]=0;badAnchor[1][20]=-1;badAnchor[3][24]+=1;badAnchor[3][31]=0
   const textures=[...badPlan,...badAnchor].map(a=>{const t=new T.DataTexture(a,input.width,input.height,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t})
   try{
    finalizer.prepare(input,{width:input.width,height:input.height,textures:textures.slice(0,4)},{width:input.width,height:input.height,textures:textures.slice(4)})
    finalizer.render(renderer)
    const flags=new Float32Array(output[0].length);renderer.readRenderTargetPixels(finalizer.output,0,0,input.width,input.height,flags)
    for(let i=0;i<8;i++)check(flags[4*i+3]===0,'Invalid planned finalization accepted: '+i)
    for(let i=8;i<pixels.length;i++)check(flags[4*i+3]===output[0][4*i+3],'Invalid finalization contaminated neighbour')
   }finally{textures.forEach(t=>t.dispose())}
   finalizer.prepare(input,planner.output,refiner.target)
   finalized={nativeMaterial,invalidInputsRejected:8,fullFamilyRecomputationEnclosed:true}
  }
  const finalCertificate=new GpuAerialPathCertificate(true)
  let hdr
  try{
   finalCertificate.prepareBatch(renderer,args,hierarchy,map,{...attachments,ray:refiner.target.textures[3],value:refiner.target.textures[0],error:refiner.target.textures[1]});finalCertificate.render(renderer)
   hdr=await verifyAerialBatchMaterial(T,renderer,view.camera,view.target,finalCertificate.output,refiner.target,input,volume,accuracy,family.pixels,view.distance,{mean:[100,100,100],colour:[100,100,100],rejectAll:true})
  }finally{finalCertificate.dispose()}
  const corrupt=planned[0].slice()
  corrupt[3]=0;corrupt[4]=NaN;corrupt[8]=Infinity;corrupt[12]=-1
  const faulty=new T.DataTexture(corrupt,input.width,input.height,T.RGBAFormat,T.FloatType);faulty.needsUpdate=true
  try{
   refiner.prepareBatch(input,hierarchy,map,accuracy,faulty);refiner.render(renderer)
   const value=new Float32Array(input.width*input.height*4),error=new Float32Array(value.length)
   renderer.readRenderTargetPixels(refiner.target,0,0,input.width,input.height,value,0,0);renderer.readRenderTargetPixels(refiner.target,0,0,input.width,input.height,error,0,1)
   for(let i=0;i<4;i++)check(value[4*i+3]===0&&[0,1,2].every(c=>value[4*i+c]===0&&error[4*i+c]>=1.e29),'Invalid planned budget published an integral')
   for(let i=4;i<pixels.length;i++)check(value[4*i+3]===(pixels[i].converged?1:0),'Invalid planned budget contaminated a neighbour')
  }finally{faulty.dispose()}
  refiner.prepareBatch(input,hierarchy,map,accuracy,planner.output.texture,seedFree?planner.output.textures[2]:undefined)
  const timings=[]
  if(baselineCertificate){
   baselineFresh?.prepareBatch(input,hierarchy,map,accuracy)
   const source=baselineFresh?{...attachments,ray:baselineFresh.target.textures[3],value:baselineFresh.target.textures[0],error:baselineFresh.target.textures[1]}:attachments
   baselineCertificate.prepareBatch(renderer,args,hierarchy,map,source)
  }
  if(timing){
   const gl=renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
   for(let i=0;i<36;i++){
    const pair={}
    const operations=i%2?[['refine',refiner],['plan',planner]]:[['plan',planner],['refine',refiner]]
    if(finalizer){
     operations.push(['finalize',finalizer])
     const pairs=[['pipeline',{render:r=>{planner.render(r);refiner.render(r);finalizer.render(r)}}],['baseline',{render:r=>{(baselineFresh??view.initialProducer).render(r);baselineCertificate.render(r)}}]]
     operations.push(...(i%2?pairs.reverse():pairs))
    }
    for(const [name,producer]of operations){
     const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);producer.render(renderer);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
     while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
     check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint plan/refine timer')
     pair[name]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
    }
    if(i>=6)timings.push(pair)
   }
  }
  let historicalVerification
  if(baselineFresh&&timing){
   const anchors=planned.map(a=>new Float32Array(a.length))
   for(let i=0;i<4;i++)renderer.readRenderTargetPixels(baselineFresh.target,0,0,input.width,input.height,anchors[i],0,i)
   historicalVerification=await verifyAerialBatchCertificate(T,renderer,reference,input,hierarchy,map,volume,accuracy,baselineFresh.target,anchors,false,view)
   check(historicalVerification.nativeMaterial.hits===finalized.nativeMaterial.hits,'Published baseline and candidate have different native acceptance')
  }
  return {baselineRevision:old?.revision??'current diagnostic',historicalVerification,finalized,seedFree,independentQueries,inputRejects,planned:pixels.filter(p=>p.valid).length,converged:pixels.filter(p=>p.converged).length,pixels,family,hdr,invalidBudgetsRejected:4,timings}
 }finally{planner.dispose();refiner.dispose();finalizer?.dispose();baselineCertificate?.dispose();baselineFresh?.dispose()}
}
