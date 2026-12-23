import {meanDensity,type ScatteringPath} from '../../src/engine/atmosphere/BoundedScattering.js'
import {CloudTransmissionDifference} from '../../src/engine/atmosphere/CloudTransmissionDifference.js'
import {ScatteringKernelDifference,cumulativeScattering,kernelExtent} from '../../src/engine/atmosphere/ScatteringKernelDifference.js'
import type {AtmospherePathSnapshot,ScatteringHistory} from '../../src/engine/atmosphere/TemporalScattering.js'
import type {Rgb} from '../../src/engine/atmosphere/AerialPerspective.js'

/** Diagnostic model-level sharing of a single integral. There is NO current
 * absolute solve or delta quadrature here: all omitted changes count as error.
 * This certifies a supplied canonical ray, not the footprint between rays or
 * resolved MSAA coverage. Floating allowances are engineering CPU margins. */
export function reuseSharedScattering(anchor:AtmospherePathSnapshot,current:AtmospherePathSnapshot,history:ScatteringHistory,tolerance:Rgb,maxBins=32):
 {reused:true,value:Rgb,errorBound:Rgb,bins:number,queries:number}|{reused:false,reason:string,bins:number,queries:number}{
 if(!Number.isSafeInteger(maxBins)||maxBins<1||maxBins>32||tolerance.length!==3||!tolerance.every(v=>Number.isFinite(v)&&v>0)
   ||history.value.length!==3||!history.value.every(v=>Number.isFinite(v)&&Math.fround(v)===v)||history.errorBound.length!==3||!history.errorBound.every(v=>Number.isFinite(v)&&v>=0))throw Error('Invalid shared scattering confidence')
 for(const s of [anchor,current])if(s.path.riseM!==s.ray.y||s.path.eyeHeightM!==s.grid.eye.y||s.path.throughAtEye!==s.grid.throughAtEye||Math.abs(s.path.lengthM-Math.hypot(s.ray.x,s.ray.y,s.ray.z))>64*Number.EPSILON*(1+s.path.lengthM))throw Error('Inconsistent shared scattering snapshot')
 const pair=new CloudTransmissionDifference(anchor,current)
 // Validate both kernels before any early return; do not infer equality from a texture ID.
 const original=new ScatteringKernelDifference(anchor.path,current.path)
 const oldEnd=cumulativeScattering(anchor.path,1),newEnd=cumulativeScattering(current.path,1)
 const scale=oldEnd.map((v,c)=>{
  const s=v!==0?newEnd[c]/v:1
  return Number.isFinite(s)&&s>=0&&anchor.path.sourceNodes.every(n=>Number.isFinite(n[c]*s))&&Number.isFinite(s*history.value[c])?s:1
 }) as Rgb
 const scaled={...anchor.path,sourceNodes:anchor.path.sourceNodes.map(n=>n.map((v,c)=>v*scale[c]) as Rgb)}
 const kernel=scale.every(v=>v===1)?original:new ScatteringKernelDifference(scaled,current.path)
 const value=history.value.map((v,c)=>Math.fround(v*scale[c])) as Rgb
 const baseError=value.map((v,c)=>history.errorBound[c]*scale[c]+Math.abs(v-history.value[c]*scale[c])+(scale[c]===1?0:512*Number.EPSILON*(Math.abs(v)+Math.abs(newEnd[c])))) as Rgb
 const fail=(reason:string,bins=0,queries=0)=>({reused:false as const,reason,bins,queries})
 if(baseError.some((v,c)=>!Number.isFinite(v)||v>tolerance[c]))return fail('anchor-error-budget')
 const oldWeight=anchor.path.sourceWeight??anchor.path.throughAtEye,newWeight=current.path.sourceWeight??current.path.throughAtEye
 if(![oldWeight,newWeight].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error('Invalid shared source weight')
 const dw=newWeight-oldWeight
 let queries=1
 const field=pair.bounds(0,1)
 if(kernel.identical&&field[0]===dw&&field[1]===dw)return {reused:true,value,errorBound:baseError,bins:0,queries}
 const endpoint=pair.next.bounds(1,1),endKernel=kernel.bounds(1,1)
 queries++
 const endpointWeight=Math.max(Math.abs(endpoint[0]-newWeight),Math.abs(endpoint[1]-newWeight))
 const endpointError=endKernel.map(r=>Math.max(Math.abs(r[0]),Math.abs(r[1]))*endpointWeight)
 for(let bins=1;bins<=maxBins;bins*=2){
  const error=[...endpointError] as Rgb
  for(let j=0;j<bins;j++){
   const a=j/bins,b=(j+1)/bins,d=pair.bounds(a,b),variation=sharedSourceVariation(scaled,a,b),k=kernel.bounds(a,b),derivative=pair.next.derivativeBounds(a,b)
   queries+=2
   const weight=Math.max(Math.abs(d[0]-dw),Math.abs(d[1]-dw)),tv=(b-a)*Math.max(Math.abs(derivative[0]),Math.abs(derivative[1]))
   for(let c=0;c<3;c++)error[c]+=weight*variation[c]+Math.max(Math.abs(k[c][0]),Math.abs(k[c][1]))*tv
  }
  const errorBound=error.map((v,c)=>baseError[c]+v+512*Number.EPSILON*(Math.abs(value[c])+Math.abs(newEnd[c])+v)) as Rgb
  if(errorBound.every((v,c)=>Number.isFinite(v)&&v<=tolerance[c]))return {reused:true,value,errorBound,bins,queries}
  if(bins*2>maxBins)return fail('spatial-error-budget',bins,queries)
 }
 return fail('spatial-error-budget',0,queries)
}

// C need not be monotone: split all source knots and bound variation(S*loss).
export function sharedSourceVariation(p:ScatteringPath,a:number,b:number):Rgb{
 const extent=kernelExtent(p),points=[a,b],n=p.sourceNodes.length
 for(let k=1;k<n;k++){const u=k/(n-1),t=u*u/(u*u+(1-u)*(1-u))/extent;if(t>a&&t<b)points.push(t)}
 points.sort((a,b)=>a-b)
 const at=(t:number)=>{
  const f=Math.min(1,extent*t),q=Math.sqrt(f),u=q/(q+Math.sqrt(1-f)),x=(n-1)*u,k=Math.min(n-2,Math.floor(x)),w=x-k
  const source=p.sourceNodes[k].map((v,c)=>p.sourceMode==="signed"?v*(1-w)+p.sourceNodes[k+1][c]*w:Math.max(0,v*(1-w)+p.sourceNodes[k+1][c]*w)) as Rgb
  const loss=source.map((_,c)=>-Math.expm1(-p.lengthM*t*(p.airPerM[c]*meanDensity(p.eyeHeightM,p.riseM*t,8000)+p.hazePerM[c]*meanDensity(p.eyeHeightM,p.riseM*t,1200)))) as Rgb
  return {source,loss}
 }
 const sum:Rgb=[0,0,0];let left=at(points[0])
 for(const t of points.slice(1)){
  const right=at(t)
  for(let c=0;c<3;c++)sum[c]+=Math.max(Math.abs(left.source[c]),Math.abs(right.source[c]))*Math.max(0,right.loss[c]-left.loss[c])+Math.max(left.loss[c],right.loss[c])*Math.abs(right.source[c]-left.source[c])
  left=right
 }
 return sum
}
