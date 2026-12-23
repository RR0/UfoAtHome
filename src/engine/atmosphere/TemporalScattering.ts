import {boundedScattering,type ScatteringPath,type BoundedScatteringResult} from "./BoundedScattering.js"
import {CloudTransmissionDifference,type CloudPath} from "./CloudTransmissionDifference.js"
import {ScatteringKernelDifference,cumulativeScattering,kernelExtent} from "./ScatteringKernelDifference.js"
import type {Rgb} from "./AerialPerspective.js"
export interface AtmospherePathSnapshot extends CloudPath{path:ScatteringPath}
export interface ScatteringHistory{value:Rgb;errorBound:Rgb}
export type TemporalScatteringResult={reused:true;reason:string;value:Rgb;errorBound:Rgb;intervals:number;kernelIntervals:number}
 |{reused:false;reason:string;intervals:number;kernelIntervals:number}
/** Model-level temporal update. Historical error, delta quadrature error and
 * Float32 storage rounding all count against the CURRENT tolerance. This helper
 * performs no current absolute integration and is not installed in playback. */
export function updateScatteringHistory(previous:AtmospherePathSnapshot,current:AtmospherePathSnapshot,history:ScatteringHistory,tolerance:Rgb,maxIntervals=256):TemporalScatteringResult{
 if(!Number.isSafeInteger(maxIntervals)||maxIntervals<1||![...history.value,...history.errorBound,...tolerance].every(Number.isFinite)||!history.value.every(v=>Math.fround(v)===v)||!history.errorBound.every(v=>v>=0)||!tolerance.every(v=>v>0))throw Error("Invalid scattering history")
 const fail=(reason:string):Extract<TemporalScatteringResult,{reused:false}>=>({reused:false,reason,intervals:0,kernelIntervals:0})
 for(const p of [previous,current])if(p.path.throughAtEye!==p.grid.throughAtEye||p.path.riseM!==p.ray.y||p.path.eyeHeightM!==p.grid.eye.y
   ||Math.abs(p.path.lengthM-Math.hypot(p.ray.x,p.ray.y,p.ray.z))>64*Number.EPSILON*(1+p.path.lengthM))throw Error("Inconsistent atmosphere snapshot")
 const pair=new CloudTransmissionDifference(previous,current),baseKernel=new ScatteringKernelDifference(previous.path,current.path)
 const oldEnd=cumulativeScattering(previous.path,1),newEnd=baseKernel.identical?oldEnd:cumulativeScattering(current.path,1)
 // Any nonnegative channelwise scaling is an exact change of basis, not an
 // assumed illumination model: the residual kernel is still bounded explicitly.
 const scale=oldEnd.map((v,c)=>{
  const s=v!==0?newEnd[c]/v:1
  return Number.isFinite(s)&&s>=0&&Number.isFinite(s*history.value[c])&&previous.path.sourceNodes.every(n=>Number.isFinite(n[c]*s))?s:1
 }) as Rgb
 const scaled:ScatteringPath={...previous.path,sourceNodes:previous.path.sourceNodes.map(n=>n.map((v,c)=>v*scale[c]) as Rgb)}
 const kernel=scale.every(v=>v===1)?baseKernel:new ScatteringKernelDifference(scaled,current.path)
 const oldValue=history.value.map((v,c)=>v*scale[c]) as Rgb
 const oldError=history.errorBound.map((v,c)=>v*scale[c]+(scale[c]===1?0:128*Number.EPSILON*Math.abs(oldValue[c]))) as Rgb
 const available=tolerance.map((v,c)=>v-oldError[c]) as Rgb
 if(available.some(v=>v<=0))return fail("history-error-budget")
 // Keep confidence for subsequent frames instead of spending almost all of it
 // on the first successful delta. The full current tolerance remains the gate.
 const remaining=available.map((v,c)=>Math.min(v,tolerance[c]*.25)) as Rgb
 const oldWeight=previous.path.sourceWeight??previous.path.throughAtEye,newWeight=current.path.sourceWeight??current.path.throughAtEye,weightDifference=newWeight-oldWeight
 const points=new Map<number,number>();const at=(t:number)=>{let v=points.get(t);if(v===undefined){v=pair.next.at(t);points.set(t,v)}return v}
 const scaledEnd=scale.every(v=>v===1)?oldEnd:cumulativeScattering(scaled,1)
 const finish=(firstValue:Rgb,firstError:Rgb,secondValue:Rgb,secondError:Rgb,intervals:number,kernelIntervals:number,reason="delta-certificate"):TemporalScatteringResult=>{
  const value=oldValue.map((v,c)=>Math.fround(v+firstValue[c]+secondValue[c])) as Rgb
  const errorBound=value.map((v,c)=>oldError[c]+firstError[c]+Math.max(0,secondError[c])+Math.abs(v-(oldValue[c]+firstValue[c]+secondValue[c]))
    +512*Number.EPSILON*(Math.abs(v)+Math.abs(oldValue[c])+Math.abs(firstValue[c])+Math.abs(secondValue[c])+Math.abs(newEnd[c])+Math.abs(scaledEnd[c]))) as Rgb
  if(!errorBound.every((v,c)=>Number.isFinite(v)&&v<=tolerance[c]))return {...fail("delta-rounding-budget"),intervals,kernelIntervals}
  return {reused:true,reason,value,errorBound,intervals,kernelIntervals}
 }
 const zero:Rgb=[0,0,0],fieldRange=pair.bounds(0,1)
 if(kernel.identical&&fieldRange[0]===0&&fieldRange[1]===0&&weightDifference===0){
  if(scale.every(v=>v===1))return {reused:true,reason:"unchanged-path",value:history.value,errorBound:history.errorBound,intervals:0,kernelIntervals:0}
  return finish(zero,zero,zero,zero,0,0,"scaled-kernel")
 }
 let kernelIntervals=0,residualFast=kernel.identical
 const second={value:[0,0,0] as Rgb,error:[0,0,0] as Rgb}
 if(!kernel.identical){
  const weight=at(1)-newWeight
  for(let c=0;c<3;c++)second.value[c]=weight*(newEnd[c]-scaledEnd[c])
  const ranges=kernel.bounds(0,1),magnitude=ranges.map(r=>Math.max(Math.abs(r[0]),Math.abs(r[1]))) as Rgb
  const minimumVariation=Math.abs(at(1)-at(0))
  if(magnitude.every((v,c)=>v*minimumVariation<=remaining[c]*.1))for(let n=1;n<=32;n*=2){
   let variation=0
   for(let j=0;j<n;j++){const d=pair.next.derivativeBounds(j/n,(j+1)/n);variation+=Math.max(Math.abs(d[0]),Math.abs(d[1]))/n}
   const error=magnitude.map(v=>v*variation) as Rgb
   if(error.every((v,c)=>v<=remaining[c]*.1)){second.error=error;residualFast=true;kernelIntervals=n;break}
  }
 }
 const accuracy={absolute:remaining.map((v,c)=>(v-(residualFast?second.error[c]:v*.5))*.9) as Rgb,relative:0,maxIntervals}
 let first:Pick<BoundedScatteringResult,"value"|"errorBound"|"converged"|"intervals">
 if(fieldRange[0]===fieldRange[1])first={value:scaledEnd.map(v=>(fieldRange[0]-weightDifference)*v) as Rgb,errorBound:zero,converged:true,intervals:0}
 else{
  let initial=1
  for(let k=1;k<scaled.sourceNodes.length;k++){const u=k/(scaled.sourceNodes.length-1);if(u*u/(u*u+(1-u)*(1-u))/kernelExtent(scaled)<1)initial++}
  if(initial>maxIntervals)return fail("source-knot-budget")
  const deltaPath:ScatteringPath={...scaled,transmissionDomain:[-1,1],throughAtEye:pair.throughDifference,sourceWeight:weightDifference,
   transmissionBounds:(a,b)=>pair.bounds(a,b),transmissionAt:t=>pair.at(t),transmissionDerivativeBounds:(a,b)=>pair.derivativeBounds(a,b),transmissionDerivativeVariationBound:(a,b)=>pair.derivativeVariationBound(a,b)}
  first=boundedScattering(deltaPath,accuracy)
 }
 if(!first.converged)return {...fail("field-difference-budget"),intervals:first.intervals,kernelIntervals}
 if(!residualFast){
  const knots=[0,1]
  for(const p of [scaled,current.path])for(let i=1;i<p.sourceNodes.length;i++){
   const u=i/(p.sourceNodes.length-1),t=u*u/(u*u+(1-u)*(1-u))/kernelExtent(p);if(t>0&&t<1)knots.push(t)
  }
  knots.sort((a,b)=>a-b)
  type Part={a:number;b:number;value:Rgb;error:Rgb}
  const intervals:Part[]=[]
  const part=(a:number,b:number):Part=>{
   const ranges=kernel.bounds(a,b),d=pair.next.derivativeBounds(a,b),variation=(b-a)*Math.max(Math.abs(d[0]),Math.abs(d[1])),change=at(b)-at(a)
   return {a,b,value:ranges.map(r=>-(r[0]+r[1])*.5*change) as Rgb,error:ranges.map(r=>(r[1]-r[0])*.5*variation) as Rgb}
  }
  const accumulate=(p:Part,sign:number)=>{for(let c=0;c<3;c++){second.value[c]+=sign*p.value[c];second.error[c]+=sign*p.error[c]}}
  for(let i=1;i<knots.length;i++)if(knots[i]>knots[i-1]){const p=part(knots[i-1],knots[i]);intervals.push(p);accumulate(p,1)}
  if(intervals.length>maxIntervals)return {...fail("source-knot-budget"),intervals:first.intervals,kernelIntervals:intervals.length}
  const accepted=()=>second.error.every((v,c)=>v<=remaining[c]*.45)
  while(!accepted()&&intervals.length<maxIntervals){
   let k=0,priority=-1
   for(let i=0;i<intervals.length;i++){const p=Math.max(...intervals[i].error.map((v,c)=>v/remaining[c]));if(p>priority){priority=p;k=i}}
   const p=intervals[k],mid=(p.a+p.b)*.5
   if(mid===p.a||mid===p.b)break
   const left=part(p.a,mid),right=part(mid,p.b);accumulate(p,-1);accumulate(left,1);accumulate(right,1);intervals[k]=left;intervals.push(right)
  }
  kernelIntervals=intervals.length
  if(!accepted())return {...fail("radiance-difference-budget"),intervals:first.intervals,kernelIntervals}
 }
 return finish(first.value,first.errorBound,second.value,second.error,first.intervals,kernelIntervals)
}
/** Anchor a computed result in the representation actually stored by the GPU. */
export function scatteringHistory(result:Pick<BoundedScatteringResult,"value"|"errorBound"|"converged">):ScatteringHistory{
 if(!result.converged||![...result.value,...result.errorBound].every(Number.isFinite)||!result.errorBound.every(v=>v>=0)||!result.value.every(v=>Number.isFinite(Math.fround(v))))throw Error("Invalid or unconverged scattering anchor")
 const value=result.value.map(Math.fround) as Rgb
 return {value,errorBound:result.errorBound.map((v,c)=>v+Math.abs(value[c]-result.value[c])) as Rgb}
}
