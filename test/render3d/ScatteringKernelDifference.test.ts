import {expect,it} from "vitest"
import {ScatteringKernelDifference,cumulativeScattering,type ScatteringKernel} from "../../src/engine/atmosphere/ScatteringKernelDifference.js"
const base=():ScatteringKernel=>({lengthM:1600,riseM:0,eyeHeightM:120,atlasAltitudeM:120,airPerM:[8e-6,12e-6,25e-6],hazePerM:[3e-5,4e-5,6e-5],sourceNodes:[[.7,1.3,2],[.8,1.2,2],[.9,1.1,1.9],[1,1,1.8]]})
it("preserves exact cancellation for an unchanged radiance kernel",()=>{
 const p=base(),d=new ScatteringKernelDifference(p,p)
 expect(d.identical).toBe(true);expect(d.bounds(0,1)).toEqual([[0,0],[0,0],[0,0]])
})
it("encloses differences through camera, medium, source and atlas-clamp changes",()=>{
 const p=base()
 const cases:ScatteringKernel[]=[{...p,lengthM:1600.23,riseM:.1,eyeHeightM:120.01},
  {...p,airPerM:[8.001e-6,12.001e-6,25.001e-6],sourceNodes:p.sourceNodes.map(n=>n.map(v=>v*1.001) as [number,number,number])},
  {...p,lengthM:65536,riseM:-120,sourceNodes:[[4,-1,.2],[-.5,2,.8],[5,.4,-.2],[1,1,1]]},
  {...p,lengthM:1e6,riseM:-1e6,eyeHeightM:1e6,atlasAltitudeM:1e6}]
 for(const q of cases)for(const [a,b] of [[0,1],[.01,.1],[.3,.7],[.99,1]]){
  const d=new ScatteringKernelDifference(p,q),bounds=d.bounds(a,b)
  for(let i=0;i<=512;i++){
   const t=a+(b-a)*i/512,x=cumulativeScattering(p,t),y=cumulativeScattering(q,t)
   for(let c=0;c<3;c++){expect(y[c]-x[c]).toBeGreaterThanOrEqual(bounds[c][0]);expect(y[c]-x[c]).toBeLessThanOrEqual(bounds[c][1])}
  }
 }
})
it("retains close-kernel cancellation instead of subtracting independent broad ranges",()=>{
 const p=base(),q={...p,lengthM:p.lengthM+.23},bound=new ScatteringKernelDifference(p,q).bounds(.2,.8)
 expect(Math.max(...bound.map(b=>b[1]-b[0]))).toBeLessThan(1e-4)
 const independent=cumulativeScattering(q,.8)[2]-cumulativeScattering(p,.2)[2]
 expect(independent).toBeGreaterThan(.1)
})
it("bounds a long descent even when the initial density underflows",()=>{
 const p={...base(),lengthM:1e6,riseM:-1e6,eyeHeightM:1e6,atlasAltitudeM:1e6},q={...p,lengthM:1e6+.23,riseM:-1e6+.1,eyeHeightM:1e6+.1}
 const difference=new ScatteringKernelDifference(p,q)
 for(const [a,b] of [[0,1],[.9,1],[.999,1]]){
  const bounds=difference.bounds(a,b)
  for(let i=0;i<=256;i++){
   const t=a+(b-a)*i/256,x=cumulativeScattering(p,t),y=cumulativeScattering(q,t)
   for(let c=0;c<3;c++){expect(y[c]-x[c]).toBeGreaterThanOrEqual(bounds[c][0]);expect(y[c]-x[c]).toBeLessThanOrEqual(bounds[c][1])}
  }
 }
})
it("bounds signed source changes across zero crossings, extinction and camera changes",()=>{
 const p:ScatteringKernel={...base(),sourceMode:"signed",lengthM:65536,sourceNodes:[[-2,1,-3],[1,-2,.1],[-1,.3,2],[.4,-1,-.8]]}
 const q:ScatteringKernel={...p,lengthM:65530,riseM:-30,airPerM:[9e-6,13e-6,24e-6],sourceNodes:p.sourceNodes.map(n=>n.map(v=>v*1.001-.02) as [number,number,number])}
 const d=new ScatteringKernelDifference(p,q)
 for(const [a,b] of [[0,1],[.01,.1],[.3,.7],[.99,1]]){
  const bounds=d.bounds(a,b)
  for(let i=0;i<=512;i++){
   const t=a+(b-a)*i/512,x=cumulativeScattering(p,t),y=cumulativeScattering(q,t)
   for(let c=0;c<3;c++){expect(y[c]-x[c]).toBeGreaterThanOrEqual(bounds[c][0]);expect(y[c]-x[c]).toBeLessThanOrEqual(bounds[c][1])}
  }
 }
 expect(cumulativeScattering(p,1)[1]).toBeLessThan(0)
 expect(()=>new ScatteringKernelDifference(p,{...q,sourceMode:"clamped"})).toThrow('modes must match')
})
