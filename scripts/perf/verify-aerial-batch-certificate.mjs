// Actual distinct depth rays -> fresh GPU anchors -> family certificates.
// CPU readbacks and independent references belong only to this diagnostic.
export async function verifyAerialBatchCertificate(T,renderer,reference,input,hierarchy,map,volume,accuracy,anchors,data,timing=false,view){
 const {GpuAerialPathCertificate}=await import('/scripts/perf/gpu-aerial-path-certificate.ts')
 const {cumulativeScattering}=await import('/src/engine/atmosphere/ScatteringKernelDifference.ts')
 const check=(v,m)=>{if(!v)throw Error(m)}
 const certificate=new GpuAerialPathCertificate(true),sourceLayer=input.atlas.sourceLayer
 const args={ray:new T.Vector3(),radius:new T.Vector3(.01,.01,.01),originRadius:new T.Vector3(),eye:input.eye,mapEye:input.mapEye,projection:input.projection,
  through:input.through,weight:input.sourceWeight,air:input.air,haze:input.haze,altitude:volume.altitudeM,scale:volume.scale,source:volume.texture,layer:sourceLayer-1,error:[0,0,0],bins:32}
 const attachments={ray:anchors.textures[3],value:anchors.textures[0],error:anchors.textures[1],width:input.width,height:input.height,origin:input.origin,viewport:input.viewport,rayFromClip:input.rayFromClip}
 try{
  certificate.prepareBatch(renderer,args,hierarchy,map,attachments);certificate.render(renderer)
  const values=Array.from({length:4},()=>new Float32Array(input.width*input.height*4))
  for(let i=0;i<4;i++)renderer.readRenderTargetPixels(certificate.output,0,0,input.width,input.height,values[i],0,i)
  const pixels=[]
  for(let i=0;i<input.width*input.height;i++){
   const ray=new T.Vector3().fromArray(data[3],4*i),value=Array.from(data[0].slice(4*i,4*i+3)),valid=values[0][4*i+3]===1
   const bound=Array.from(values[0].slice(4*i,4*i+3)),familyRadius=[values[1][4*i+3],values[2][4*i+3],values[3][4*i+3]]
   const snapshot=reference.snapshot(ray,input.eye,input.mapEye,input.projection,volume,sourceLayer,input.through,input.air,input.haze,input.sourceWeight)
   const tolerance=cumulativeScattering(snapshot.path,1).map((v,c)=>accuracy.absolute[c]+accuracy.relative*Math.abs(v))
   const accepted=valid&&bound.every((v,c)=>v<=tolerance[c])
   const points=[]
   // Every canonical ray gets an independent dense reference. Selected rays
   // additionally check all eight nonzero outward-box corners.
   const probes=[new T.Vector3()]
   if([0,10,20,31].includes(i))for(let mask=0;mask<8;mask++)probes.push(new T.Vector3(...familyRadius.map((r,c)=>r*(mask&(1<<c)?1:-1))))
   for(const offset of probes){
    const query=ray.clone().add(offset)
    const independent=reference.integrate(query,input.eye,input.mapEye,input.projection,volume,sourceLayer,input.through,input.air,input.haze,accuracy,undefined,input.sourceWeight)
    const error=value.map((v,c)=>Math.abs(v-independent.denseReference.value[c])),delta=independent.denseReference.difference
    if(valid)check(error.every((v,c)=>v<=bound[c]+2*delta[c]),JSON.stringify({message:'Distinct-ray family certificate missed independent integral',i,offset:offset.toArray(),error,bound,delta}))
    points.push({offset:offset.toArray(),error,referenceDelta:delta,referenceValue:independent.denseReference.value})
   }
   pixels.push({pixel:[input.origin.x+i%input.width,input.origin.y+Math.floor(i/input.width)],ray:ray.toArray(),valid,accepted,value,bound,tolerance,familyRadius,points})
  }
  // Corrupt distinct anchor fields in a GPU copy, never the originals.
  // Rejection is local; valid neighbours must keep their validity.
  const corruptValue=data[0].slice(),corruptError=data[1].slice(),corruptRay=data[3].slice()
  corruptValue[3]=0;corruptValue[4]=NaN;corruptError[8]=-1;corruptError[12]=NaN
  corruptRay[4*4+3]=0;corruptRay[5*4+3]=2**-140;corruptRay[6*4+3]=1.01
  corruptRay[7*4]=NaN;corruptRay[8*4]=Infinity
  const faults=[corruptValue,corruptError,corruptRay].map(array=>{
   const t=new T.DataTexture(array,input.width,input.height,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t
  })
  try{
   certificate.prepareBatch(renderer,args,hierarchy,map,{...attachments,value:faults[0],error:faults[1],ray:faults[2]});certificate.render(renderer)
   const rejected=new Float32Array(input.width*input.height*4)
   renderer.readRenderTargetPixels(certificate.output,0,0,input.width,input.height,rejected)
   for(let i=0;i<9;i++)check(rejected[4*i+3]===0,'Invalid fresh anchor received a certificate: '+i)
   for(let i=9;i<pixels.length;i++)check(rejected[4*i+3]===(pixels[i].valid?1:0),'Failed anchor contaminated a neighbour')
  }finally{faults.forEach(t=>t.dispose())}
  let inputRejects=0
  const small=new T.DataTexture(new Float32Array(4),1,1,T.RGBAFormat,T.FloatType)
  try{
   for(const bad of [{...attachments,width:129},{...attachments,origin:new T.Vector2(input.origin.x+.5,input.origin.y)},
    {...attachments,viewport:new T.Vector4(0,0,0,1)},{...attachments,rayFromClip:new T.Matrix4().makeScale(0,0,0)},
    {...attachments,value:small}]){
    try{certificate.prepareBatch(renderer,args,hierarchy,map,bad)}catch{inputRejects++}
   }
   check(inputRejects===5,'Invalid batch projection or attachments accepted')
  }finally{small.dispose()}
  certificate.prepareBatch(renderer,args,hierarchy,map,attachments);certificate.render(renderer)
  const nativeMaterial=view?await (await import('/scripts/perf/verify-aerial-batch-material.mjs')).verifyAerialBatchMaterial(T,renderer,view.camera,view.target,certificate.output,anchors,input,volume,accuracy,pixels,view.distance):undefined
  const timings=[]
  if(timing){
   const gl=renderer.getContext(),extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');check(extension,'GPU timer unavailable')
   for(let i=0;i<36;i++){
    const q=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,q);certificate.render(renderer);gl.endQuery(extension.TIME_ELAPSED_EXT);gl.flush()
    while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))await new Promise(r=>setTimeout(r,5))
    check(!gl.getParameter(extension.GPU_DISJOINT_EXT),'Disjoint distinct-ray certificate timer')
    const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);if(i>=6)timings.push(ms)
   }
  }
  return {width:input.width,height:input.height,distinctRays:true,requestedUsableRadius:args.radius.toArray(),valid:pixels.filter(p=>p.valid).length,accepted:pixels.filter(p=>p.accepted).length,invalidAnchorsRejected:9,inputRejects,pixels,timings,nativeMaterial}
 }finally{certificate.dispose()}
}
