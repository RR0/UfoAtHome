import { meanDensity, type ScatteringPath } from "./BoundedScattering.js"
import type { Rgb } from "./AerialPerspective.js"

type Range=readonly[number,number]
export type ScatteringKernel=Pick<ScatteringPath,"lengthM"|"riseM"|"eyeHeightM"|"atlasAltitudeM"|"airPerM"|"hazePerM"|"sourceNodes"|"sourceMode">
const product=(a:Range,b:Range):Range=>{const p=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return [Math.min(...p),Math.max(...p)]}
export const kernelExtent=(p:ScatteringKernel)=>Math.max(p.lengthM/65536,-p.riseM/p.atlasAltitudeM)
const parameter=(extent:number,t:number)=>{const f=Math.min(1,extent*t),q=Math.sqrt(f);return q/(q+Math.sqrt(1-f))}
const rawAt=(nodes:readonly Rgb[],u:number,c:number)=>{const x=u*(nodes.length-1),k=Math.min(nodes.length-2,Math.floor(x)),f=x-k;return nodes[k][c]*(1-f)+nodes[k+1][c]*f}
const tau=(p:ScatteringKernel,t:number,c:number,H?:number)=>p.lengthM*t*(H===8000?p.airPerM[c]*meanDensity(p.eyeHeightM,p.riseM*t,8000):H===1200?p.hazePerM[c]*meanDensity(p.eyeHeightM,p.riseM*t,1200):p.airPerM[c]*meanDensity(p.eyeHeightM,p.riseM*t,8000)+p.hazePerM[c]*meanDensity(p.eyeHeightM,p.riseM*t,1200))
export function cumulativeScattering(p:ScatteringKernel,t:number):Rgb{
  const u=parameter(kernelExtent(p),t)
  return [0,1,2].map(c=>(p.sourceMode==="signed"?rawAt(p.sourceNodes,u,c):Math.max(0,rawAt(p.sourceNodes,u,c)))*-Math.expm1(-tau(p,t,c))) as Rgb
}
export function sameScatteringKernel(a:ScatteringKernel,b:ScatteringKernel):boolean{
  return (a.sourceMode??"clamped")===(b.sourceMode??"clamped")&&a.lengthM===b.lengthM&&a.riseM===b.riseM&&a.eyeHeightM===b.eyeHeightM&&a.atlasAltitudeM===b.atlasAltitudeM
    &&a.airPerM.every((v,c)=>v===b.airPerM[c])&&a.hazePerM.every((v,c)=>v===b.hazePerM[c])
    &&a.sourceNodes.length===b.sourceNodes.length&&a.sourceNodes.every((n,i)=>n.every((v,c)=>v===b.sourceNodes[i][c]))
}
const rawBounds=(nodes:readonly Rgb[],a:number,b:number,c:number):Range=>{
  const values=[rawAt(nodes,a,c),rawAt(nodes,b,c)]
  for(let k=Math.ceil(a*(nodes.length-1));k<=Math.floor(b*(nodes.length-1));k++)values.push(nodes[k][c])
  return [Math.min(...values),Math.max(...values)]
}
const rawSlopes=(nodes:readonly Rgb[],a:number,b:number,c:number):Range=>{
  let lo=Infinity,hi=-Infinity
  for(let k=Math.max(0,Math.ceil(a*(nodes.length-1))-1);k<=Math.min(nodes.length-2,Math.floor(b*(nodes.length-1)));k++){
    const s=(nodes.length-1)*(nodes[k+1][c]-nodes[k][c]);lo=Math.min(lo,s);hi=Math.max(hi,s)
  }
  return [lo,hi]
}
const nodeDifference=(old:readonly Rgb[],next:readonly Rgb[],a:number,b:number,c:number):Range=>{
  const at=(u:number)=>rawAt(next,u,c)-rawAt(old,u,c),values=[at(a),at(b)]
  for(const nodes of [old,next])for(let k=Math.ceil(a*(nodes.length-1));k<=Math.floor(b*(nodes.length-1));k++)values.push(at(k/(nodes.length-1)))
  return [Math.min(...values),Math.max(...values)]
}
/** Coupled bounds: cancellation is retained when kernels differ only slightly.
 * Species optical-depth differences have at most one stationary point, from
 * Anew exp(-bnew t) = Aold exp(-bold t). Source differences use the mean-value
 * derivative in atlas extent and the existing piecewise-linear source nodes.
 * This bounds the supplied RGB kernel in real arithmetic, not physical LUT error. */
export class ScatteringKernelDifference {
  readonly identical:boolean
  constructor(private readonly old:ScatteringKernel,private readonly next:ScatteringKernel){
    if((old.sourceMode??"clamped")!==(next.sourceMode??"clamped"))throw Error("Scattering source modes must match")
    for(const p of [old,next])if(p.sourceMode!==undefined&&p.sourceMode!=="clamped"&&p.sourceMode!=="signed"||!(p.lengthM>0&&p.atlasAltitudeM>0)||p.airPerM.length!==3||p.hazePerM.length!==3||![p.lengthM,p.riseM,p.eyeHeightM,p.atlasAltitudeM,...p.airPerM,...p.hazePerM].every(Number.isFinite)
      ||![...p.airPerM,...p.hazePerM].every(v=>v>=0)||p.sourceNodes.length<2||!p.sourceNodes.every(n=>n.length===3&&n.every(Number.isFinite)))throw Error("Invalid scattering kernel")
    this.old={...old,airPerM:[...old.airPerM],hazePerM:[...old.hazePerM],sourceNodes:old.sourceNodes.map(n=>[...n] as Rgb)}
    this.next={...next,airPerM:[...next.airPerM],hazePerM:[...next.hazePerM],sourceNodes:next.sourceNodes.map(n=>[...n] as Rgb)}
    this.identical=sameScatteringKernel(old,next)
  }
  private opticalDifference(a:number,b:number,c:number,H:number):Range{
    const p=this.old,q=this.next,op=H===8000?p.airPerM[c]:p.hazePerM[c],np=H===8000?q.airPerM[c]:q.hazePerM[c]
    if(p.lengthM===q.lengthM&&p.riseM===q.riseM&&p.eyeHeightM===q.eyeHeightM&&op===np)return [0,0]
    const points=[a,b],dr=(q.riseM-p.riseM)/H
    if(op>0&&np>0&&dr!==0){
      const logRatio=Math.log(q.lengthM)-Math.log(p.lengthM)+Math.log(np)-Math.log(op)-(q.eyeHeightM-p.eyeHeightM)/H
      const root=logRatio/dr
      if(root>=a&&root<=b)points.push(root)
    }
    let lo=Infinity,hi=-Infinity,magnitude=0
    for(const t of points){const x=tau(p,t,c,H),y=tau(q,t,c,H),d=y-x;lo=Math.min(lo,d);hi=Math.max(hi,d);magnitude=Math.max(magnitude,Math.abs(x),Math.abs(y))}
    const pad=128*Number.EPSILON*(1+magnitude)
    return [lo-pad,hi+pad]
  }
  bounds(a:number,b:number):readonly[Range,Range,Range]{
    if(!(a>=0&&a<=b&&b<=1))throw Error("Invalid kernel interval")
    if(this.identical)return [[0,0],[0,0],[0,0]]
    const p=this.old,q=this.next,ep=kernelExtent(p),eq=kernelExtent(q),emin=Math.min(ep,eq),emax=Math.max(ep,eq)
    const up:Range=[parameter(ep,a),parameter(ep,b)],uq:Range=[parameter(eq,a),parameter(eq,b)]
    let du:Range=[0,0]
    if(ep!==eq&&emin*a<1){
      const fmin=emin*a,fmax=emax*b
      if(fmax<1&&emin>0){
        const v=(f:number)=>1+2*Math.sqrt(f*(1-f)),vmin=Math.min(v(fmin),v(fmax)),vmax=fmin<=.5&&fmax>=.5?2:Math.max(v(fmin),v(fmax))
        du=product([eq-ep,eq-ep],[Math.sqrt(a)/(2*Math.sqrt(emax)*Math.sqrt(1-fmin)*vmax),Math.sqrt(b)/(2*Math.sqrt(emin)*Math.sqrt(1-fmax)*vmin)])
      }else{const cap=Math.min(1,Math.sqrt(Math.abs(eq-ep)*b));du=eq>ep?[0,cap]:[-cap,0]}
    }
    const result=[0,1,2].map(c=>{
      const nr=rawBounds(q.sourceNodes,uq[0],uq[1],c),or=rawBounds(p.sourceNodes,up[0],up[1],c)
      const nd=nodeDifference(p.sourceNodes,q.sourceNodes,uq[0],uq[1],c)
      const drift=product(du,rawSlopes(p.sourceNodes,Math.min(up[0],uq[0]),Math.max(up[1],uq[1]),c))
      let ds:Range=[nd[0]+drift[0],nd[1]+drift[1]]
      if(p.sourceMode!=="signed"&&nr[1]<=0&&or[1]<=0)ds=[0,0]
      else if(p.sourceMode!=="signed"&&(nr[0]<0||or[0]<0))ds=[Math.min(0,ds[0]),Math.max(0,ds[1])]
      const r=this.opticalDifference(a,b,c,8000),h=this.opticalDifference(a,b,c,1200),dt:Range=[r[0]+h[0],r[1]+h[1]]
      const oldTau:Range=[tau(p,a,c),tau(p,b,c)],newTau:Range=[tau(q,a,c),tau(q,b,c)]
      let dl:Range
      if(dt[0]>-50)dl=product([Math.exp(-oldTau[1]),Math.exp(-oldTau[0])],[-Math.expm1(-dt[0]),-Math.expm1(-dt[1])])
      else dl=[-Math.exp(-newTau[0]),Math.exp(-oldTau[0])]
      const first=product(ds,[-Math.expm1(-newTau[0]),-Math.expm1(-newTau[1])]),second=product(p.sourceMode==="signed"?or:[Math.max(0,or[0]),Math.max(0,or[1])],dl)
      const lo=first[0]+second[0],hi=first[1]+second[1],pad=512*Number.EPSILON*(1+Math.abs(lo)+Math.abs(hi)+Math.max(...nr.map(Math.abs),...or.map(Math.abs)))
      if(!Number.isFinite(lo)||!Number.isFinite(hi))throw Error("Kernel difference exceeds numerical domain")
      return [lo-pad,hi+pad] as Range
    })
    return result as [Range,Range,Range]
  }
}
