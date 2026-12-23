import {expect,it} from "vitest"
import {boundedScattering,type ScatteringPath} from "../../src/engine/atmosphere/BoundedScattering.js"
import {CloudTransmissionBounds} from "../../src/engine/atmosphere/CloudTransmissionBounds.js"
import {scatteringHistory,updateScatteringHistory,type AtmospherePathSnapshot} from "../../src/engine/atmosphere/TemporalScattering.js"
import {cumulativeScattering} from "../../src/engine/atmosphere/ScatteringKernelDifference.js"
import type {Rgb} from "../../src/engine/atmosphere/AerialPerspective.js"
const snapshot=(scale=1):AtmospherePathSnapshot=>{
 const ray={x:100,y:0,z:0},grid={values:Array(9).fill(.2),size:3,eye:{x:0,y:0,z:0},mapEye:{x:0,y:0,z:0},projection:{x:0,y:0,z:1000},throughAtEye:.4}
 const field=new CloudTransmissionBounds(grid,ray),path:ScatteringPath={lengthM:100,riseM:0,eyeHeightM:0,atlasAltitudeM:120,airPerM:[1e-4,1e-4,1e-4],hazePerM:[0,0,0],sourceNodes:[[scale,scale,scale],[scale,scale,scale]],throughAtEye:.4,
 transmissionBounds:(a,b)=>field.bounds(a,b),transmissionAt:t=>field.at(t),transmissionDerivativeBounds:(a,b)=>field.derivativeBounds(a,b),transmissionDerivativeVariationBound:(a,b)=>field.derivativeVariationBound(a,b)}
 return {path,grid,ray}
}
const anchor=(p:AtmospherePathSnapshot)=>scatteringHistory(boundedScattering(p.path,{absolute:[1e-10,1e-10,1e-10],relative:0,maxIntervals:1024}))
it("updates source changes from an anchor without integrating the current absolute correction",()=>{
 const p=snapshot(),q=snapshot(1.001),h=anchor(p),result=updateScatteringHistory(p,q,h,[1e-6,1e-6,1e-6])
 expect(result.reused).toBe(true);if(!result.reused)throw Error(result.reason)
 const expected=cumulativeScattering(q.path,1).map(v=>-.2*v)
 for(let c=0;c<3;c++)expect(Math.abs(result.value[c]-expected[c])).toBeLessThanOrEqual(result.errorBound[c])
})
it("refuses an expired confidence budget and does not silently reset history error",()=>{
 const p=snapshot(),h=anchor(p)
 expect(updateScatteringHistory(p,p,{...h,errorBound:[1e-4,1e-4,1e-4]},[1e-6,1e-6,1e-6]).reused).toBe(false)
 let current=p
 for(let i=1;i<=128;i++){
  const q=snapshot(1+i*.0001),result=updateScatteringHistory(current,q,h,[1e-6,1e-6,1e-6])
  if(!result.reused)break
  expect(result.errorBound.every((v,c)=>v>=h.errorBound[c])).toBe(true)
  for(let c=0;c<3;c++)expect(Math.abs(result.value[c]+.2*cumulativeScattering(q.path,1)[c])).toBeLessThanOrEqual(result.errorBound[c])
  h.value=result.value;h.errorBound=result.errorBound;current=q
 }
})
it("rejects snapshots whose kernel does not describe the supplied ray",()=>{
 const p=snapshot(),q=snapshot();q.ray.x=101
 expect(()=>updateScatteringHistory(p,q,anchor(p),[1e-6,1e-6,1e-6])).toThrow("snapshot")
})
it("accounts for both changing receiver geometry and a nonuniform field",()=>{
 const p=snapshot(),q=snapshot()
 p.grid.values=q.grid.values=Array.from({length:9},(_,i)=>.1+.05*(i%3)+.2*Math.floor(i/3))
 q.grid.eye={x:.23,y:0,z:0};q.ray.x=99.77;q.path.lengthM=99.77
 const rebuild=(p:AtmospherePathSnapshot)=>{const f=new CloudTransmissionBounds(p.grid,p.ray);p.path={...p.path,transmissionBounds:(a,b)=>f.bounds(a,b),transmissionAt:t=>f.at(t),transmissionDerivativeBounds:(a,b)=>f.derivativeBounds(a,b),transmissionDerivativeVariationBound:(a,b)=>f.derivativeVariationBound(a,b)};return f}
 rebuild(p);const field=rebuild(q),result=updateScatteringHistory(p,q,anchor(p),[1e-6,1e-6,1e-6])
 expect(result.reused).toBe(true);if(!result.reused)throw Error(result.reason)
 const n=131072,sum:Rgb=[0,0,0];let old:Rgb=[0,0,0]
 for(let i=1;i<=n;i++){const next=cumulativeScattering(q.path,i/n),t=field.at((i-.5)/n)-.4;for(let c=0;c<3;c++)sum[c]+=t*(next[c]-old[c]);old=next}
 for(let c=0;c<3;c++)expect(Math.abs(result.value[c]-sum[c])).toBeLessThanOrEqual(result.errorBound[c]+1e-12)
})

it("rejects before accumulated storage uncertainty can be used as current confidence",()=>{
 let previous=snapshot(),history=anchor(previous),rejected=false
 const tolerance:Rgb=[1e-8,1e-8,1e-8]
 for(let i=1;i<=1024;i++){
  const current=snapshot(),value=.2+.001*Math.sin(i*.7)
  current.grid.values=Array(9).fill(value)
  const field=new CloudTransmissionBounds(current.grid,current.ray)
  current.path={...current.path,transmissionBounds:(a,b)=>field.bounds(a,b),transmissionAt:t=>field.at(t),transmissionDerivativeBounds:(a,b)=>field.derivativeBounds(a,b)}
  const result=updateScatteringHistory(previous,current,history,tolerance)
  if(!result.reused){expect("value" in result).toBe(false);rejected=true;break}
  for(let c=0;c<3;c++)expect(Math.abs(result.value[c]-(value-.4)*cumulativeScattering(current.path,1)[c])).toBeLessThanOrEqual(result.errorBound[c])
  history={value:result.value,errorBound:result.errorBound};previous=current
 }
 expect(rejected).toBe(true)
})
it("reuses a negative signed source with a positive change of basis",()=>{
 const p=snapshot(-1),q=snapshot(-1.001)
 p.path.sourceMode=q.path.sourceMode="signed"
 const h=anchor(p),result=updateScatteringHistory(p,q,h,[1e-6,1e-6,1e-6])
 expect(result.reused).toBe(true);if(!result.reused)throw Error(result.reason)
 const expected=cumulativeScattering(q.path,1).map(v=>-.2*v)
 for(let c=0;c<3;c++)expect(Math.abs(result.value[c]-expected[c])).toBeLessThanOrEqual(result.errorBound[c])
})
