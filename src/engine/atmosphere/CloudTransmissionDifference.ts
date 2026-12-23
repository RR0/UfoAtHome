import {CloudTransmissionBounds,type CloudTransmissionGrid} from "./CloudTransmissionBounds.js"
import {CLOUD_FIELD_SCALE_M} from "./CloudField.js"
type Range=readonly[number,number]
interface Ray{x:number;y:number;z:number}
export interface CloudPath{grid:CloudTransmissionGrid;ray:Ray}
const product=(a:Range,b:Range):Range=>{const p=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return [Math.min(...p),Math.max(...p)]}
const add=(a:Range,b:Range):Range=>[a[0]+b[0],a[1]+b[1]]
const warp=(v:number,s:number)=>{const a=12/s*Math.abs(v);return Math.sign(v)*a/(6*(Math.sqrt(1+a)+1))}
const minAbs=(r:Range)=>r[0]<=0&&r[1]>=0?0:Math.min(Math.abs(r[0]),Math.abs(r[1]))
const absRange=(r:Range):Range=>[minAbs(r),Math.max(Math.abs(r[0]),Math.abs(r[1]))]
const fade=(v:number)=>{const t=Math.max(0,Math.min(1,(v-.85)/.15));return t*t*(3-2*t)}
const slope=(v:number)=>{const t=Math.max(0,Math.min(1,(v-.85)/.15));return 6*t*(1-t)/.15}
const snapshot=(p:CloudPath):CloudPath=>({grid:{...p.grid,values:Float64Array.from(p.grid.values),eye:{...p.grid.eye},mapEye:{...p.grid.mapEye},projection:{...p.grid.projection}},ray:{...p.ray}})
const mapping=(p:CloudPath)=>{
 const {eye,mapEye,projection}=p.grid,y=eye.y-mapEye.y
 return {base:[eye.x-mapEye.x-y*projection.x,eye.z-mapEye.z-y*projection.y,y/projection.z],speed:[p.ray.x-p.ray.y*projection.x,p.ray.z-p.ray.y*projection.y,p.ray.y/projection.z]}
}
/** Coupled difference of two resolved fields. Grid differences retain cancellation;
 * changes of the eye, ray and projection are bounded through the old field's
 * signed spatial gradients and the Lipschitz smoothstep/max fade. */
export class CloudTransmissionDifference{
 readonly old:CloudTransmissionBounds
 readonly next:CloudTransmissionBounds
 readonly throughDifference:number
 private readonly delta:CloudTransmissionBounds
 private readonly scale:number
 private readonly oldMapping:ReturnType<typeof mapping>
 private readonly newMapping:ReturnType<typeof mapping>
 readonly sameMapping:boolean
 constructor(private readonly previous:CloudPath,private readonly current:CloudPath){
  this.previous=snapshot(previous);this.current=snapshot(current)
  this.old=new CloudTransmissionBounds(this.previous.grid,this.previous.ray);this.next=new CloudTransmissionBounds(this.current.grid,this.current.ray)
  this.scale=current.grid.scaleM??CLOUD_FIELD_SCALE_M
  if(previous.grid.size!==current.grid.size||(previous.grid.scaleM??CLOUD_FIELD_SCALE_M)!==this.scale
    ||[previous,current].some(p=>p.grid.domain&&(p.grid.domain[0]!==0||p.grid.domain[1]!==1)))throw Error("Incompatible cloud grids")
  this.throughDifference=current.grid.throughAtEye-previous.grid.throughAtEye
  const values=Float64Array.from(this.current.grid.values,(v,i)=>v-this.previous.grid.values[i])
  this.delta=new CloudTransmissionBounds({...this.current.grid,values,throughAtEye:this.throughDifference,domain:[-1,1]},this.current.ray)
  this.oldMapping=mapping(this.previous);this.newMapping=mapping(this.current)
  this.sameMapping=this.oldMapping.base.every((v,i)=>v===this.newMapping.base[i])&&this.oldMapping.speed.every((v,i)=>v===this.newMapping.speed[i])
 }
 at(t:number):number{return this.sameMapping?this.delta.at(t):this.next.at(t)-this.old.at(t)}
 derivativeBounds(a:number,b:number):Range{
  if(this.sameMapping)return this.delta.derivativeBounds(a,b)
  const p=this.old.derivativeBounds(a,b),q=this.next.derivativeBounds(a,b);return [q[0]-p[1],q[1]-p[0]]
 }
 derivativeVariationBound(a:number,b:number):number{return this.sameMapping?this.delta.derivativeVariationBound(a,b):this.old.derivativeVariationBound(a,b)+this.next.derivativeVariationBound(a,b)}
 bounds(a:number,b:number):Range{
  if(!(a>=0&&a<=b&&b<=1))throw Error("Invalid cloud difference interval")
  if(this.sameMapping)return this.delta.bounds(a,b)
  const p=this.oldMapping,q=this.newMapping
  const interval=(base:number,speed:number):Range=>[Math.min(base+speed*a,base+speed*b),Math.max(base+speed*a,base+speed*b)]
  const old=[0,1].map(i=>{const r=interval(p.base[i],p.speed[i]);return [warp(r[0],this.scale),warp(r[1],this.scale)] as Range})
  const next=[0,1].map(i=>{const r=interval(q.base[i],q.speed[i]);return [warp(r[0],this.scale),warp(r[1],this.scale)] as Range})
  const tube=old.map((r,i)=>[Math.min(r[0],next[i][0]),Math.max(r[1],next[i][1])] as Range)
  const difference=[0,1].map(i=>{
   if(p.base[i]===q.base[i]&&p.speed[i]===q.speed[i])return [0,0] as Range
   const d=interval(q.base[i]-p.base[i],q.speed[i]-p.speed[i]),r=absRange(tube[i]),pad=128*Number.EPSILON*(1+Math.abs(p.base[i])+Math.abs(q.base[i])+Math.abs(p.speed[i])+Math.abs(q.speed[i]))
   return product([d[0]-pad,d[1]+pad],[1/(this.scale*(1+6*r[1])),1/(this.scale*(1+6*r[0]))])
  })
  const n=this.previous.grid.size,half=(n-1)/2,value=(x:number,z:number)=>this.previous.grid.values[z*n+x]
  const cells=(r:Range)=>{const lo=Math.max(0,Math.min(n-1,half*(1+r[0]))),hi=Math.max(0,Math.min(n-1,half*(1+r[1]))),pad=64*Number.EPSILON*n;return [Math.min(n-2,Math.max(0,Math.ceil(lo-pad)-1)),Math.min(n-2,Math.floor(hi+pad))]}
  const x=cells(tube[0]),z=cells(tube[1]);let lo=1,hi=0,dxLo=Infinity,dxHi=-Infinity,dzLo=Infinity,dzHi=-Infinity
  for(let j=z[0];j<=z[1];j++)for(let i=x[0];i<=x[1];i++){
   const a=value(i,j),b=value(i+1,j),c=value(i,j+1),d=value(i+1,j+1)
   const u0=Math.max(0,Math.min(1,half*(1+tube[0][0])-i)),u1=Math.max(0,Math.min(1,half*(1+tube[0][1])-i))
   const v0=Math.max(0,Math.min(1,half*(1+tube[1][0])-j)),v1=Math.max(0,Math.min(1,half*(1+tube[1][1])-j))
   for(const u of [u0,u1])for(const v of [v0,v1]){
    const r=(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v,gx=(b-a)*(1-v)+(d-c)*v,gz=(c-a)*(1-u)+(d-b)*u
    lo=Math.min(lo,r);hi=Math.max(hi,r);dxLo=Math.min(dxLo,gx);dxHi=Math.max(dxHi,gx);dzLo=Math.min(dzLo,gz);dzHi=Math.max(dzHi,gz)
   }
  }
  if(tube[0][0]<=-1||tube[0][1]>=1){dxLo=Math.min(dxLo,0);dxHi=Math.max(dxHi,0)}
  if(tube[1][0]<=-1||tube[1][1]>=1){dzLo=Math.min(dzLo,0);dzHi=Math.max(dzHi,0)}
  const rawDrift=add(product([half*dxLo,half*dxHi],difference[0]),product([half*dzLo,half*dzHi],difference[1]))
  const oh=interval(p.base[2],p.speed[2]),nh=interval(q.base[2],q.speed[2]),dh=interval(q.base[2]-p.base[2],q.speed[2]-p.speed[2])
  const oa=old.map(absRange),na=next.map(absRange)
  const om:Range=[Math.max(oa[0][0],oa[1][0],oh[0]),Math.max(oa[0][1],oa[1][1],oh[1])]
  const nm:Range=[Math.max(na[0][0],na[1][0],nh[0]),Math.max(na[0][1],na[1][1],nh[1])]
  const absDiff=difference.map((r,i):Range=>{
   if(old[i][0]>=0&&next[i][0]>=0)return r
   if(old[i][1]<=0&&next[i][1]<=0)return [-r[1],-r[0]]
   const cap=Math.max(Math.abs(r[0]),Math.abs(r[1]));return [Math.max(-cap,na[i][0]-oa[i][1]),Math.min(cap,na[i][1]-oa[i][0])]
  })
  // For the upper difference only a NEW active maximum can matter; for the
  // lower difference only an OLD active maximum can matter. Including inactive
  // axes invents fade changes under a purely sideways camera displacement.
  const oldComponents=[oa[0],oa[1],oh],newComponents=[na[0],na[1],nh],differences=[absDiff[0],absDiff[1],dh]
  const activePad=64*Number.EPSILON*(1+Math.abs(om[0])+Math.abs(nm[0]))
  const md:Range=[Math.min(...differences.filter((_,i)=>oldComponents[i][1]+activePad>=om[0]).map(r=>r[0])),Math.max(...differences.filter((_,i)=>newComponents[i][1]+activePad>=nm[0]).map(r=>r[1]))]
  const ml=Math.min(om[0],nm[0]),mh=Math.max(om[1],nm[1]),fa=slope(ml),fb=slope(mh)
  const fd=product(md,[Math.min(fa,fb),ml<=.925&&mh>=.925?10:Math.max(fa,fb)])
  const df:Range=[Math.max(fd[0],fade(nm[0])-fade(om[1])),Math.min(fd[1],fade(nm[1])-fade(om[0]))]
  const drift=add(product(rawDrift,[1-fade(nm[1]),1-fade(nm[0])]),product([this.previous.grid.throughAtEye-hi,this.previous.grid.throughAtEye-lo],df))
  const d=this.delta.bounds(a,b)
  if(drift[0]===0&&drift[1]===0)return d
  const op=this.old.bounds(a,b),np=this.next.bounds(a,b),pad=512*Number.EPSILON*(1+Math.abs(d[0])+Math.abs(d[1])+Math.abs(drift[0])+Math.abs(drift[1]))
  const result:Range=[Math.max(-1,np[0]-op[1],d[0]+drift[0]-pad),Math.min(1,np[1]-op[0],d[1]+drift[1]+pad)]
  if(!result.every(Number.isFinite)||result[0]>result[1])throw Error("Inconsistent cloud difference enclosure")
  return result
 }
}
