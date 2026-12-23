import {expect,it} from 'vitest'
import {reuseSharedScattering} from '../../scripts/perf/shared-scattering-reference.js'
import {boundedScattering} from '../../src/engine/atmosphere/BoundedScattering.js'
import {CloudTransmissionBounds} from '../../src/engine/atmosphere/CloudTransmissionBounds.js'
import {scatteringHistory,type AtmospherePathSnapshot} from '../../src/engine/atmosphere/TemporalScattering.js'
const snapshot=(x=100,scale=1):AtmospherePathSnapshot=>{
 const grid={values:[.1,.3,.5,.15,.4,.6,.2,.5,.7],size:3,eye:{x:0,y:0,z:0},mapEye:{x:0,y:0,z:0},projection:{x:0,y:0,z:1000},throughAtEye:.4}
 const ray={x,y:0,z:0},field=new CloudTransmissionBounds(grid,ray)
 return {grid,ray,path:{lengthM:x,riseM:0,eyeHeightM:0,atlasAltitudeM:120,airPerM:[1e-4,2e-4,3e-4],hazePerM:[0,0,0],sourceNodes:[[scale,scale,scale],[scale*.8,scale*1.1,scale*.9]],throughAtEye:.4,transmissionBounds:(a,b)=>field.bounds(a,b),transmissionAt:t=>field.at(t),transmissionDerivativeBounds:(a,b)=>field.derivativeBounds(a,b),transmissionDerivativeVariationBound:(a,b)=>field.derivativeVariationBound(a,b)}}
}
const solve=(p:AtmospherePathSnapshot)=>boundedScattering(p.path,{absolute:[1e-11,1e-11,1e-11],relative:0,maxIntervals:16384})
it('shares an identical integral without a current solve or delta quadrature',()=>{
 const p=snapshot(),h=scatteringHistory(solve(p)),r=reuseSharedScattering(p,p,h,[1e-6,1e-6,1e-6])
 expect(r.reused).toBe(true);if(!r.reused)throw Error(r.reason)
 expect(r.bins).toBe(0);expect(r.value).toEqual(h.value);expect(r.errorBound).toEqual(h.errorBound)
})
it('covers a neighbouring ray and nonuniform RGB source change with inherited uncertainty',()=>{
 const p=snapshot(),q=snapshot(100.001,1.0001);q.path.sourceNodes[1][1]*=1.000001
 const h=scatteringHistory(solve(p)),r=reuseSharedScattering(p,q,h,[1e-6,1e-6,1e-6])
 expect(r.reused).toBe(true);if(!r.reused)throw Error(r.reason)
 const fresh=solve(q);expect(fresh.converged).toBe(true)
 for(let c=0;c<3;c++)expect(Math.abs(r.value[c]-fresh.value[c])).toBeLessThanOrEqual(r.errorBound[c]+fresh.errorBound[c])
})
it('refuses large spatial differences without returning a usable integral',()=>{
 const p=snapshot(),q=snapshot(10000),r=reuseSharedScattering(p,q,scatteringHistory(solve(p)),[1e-8,1e-8,1e-8])
 expect(r.reused).toBe(false);expect('value' in r).toBe(false)
})
it('refuses expired confidence before examining a new sharing budget',()=>{
 const p=snapshot(),h=scatteringHistory(solve(p)),r=reuseSharedScattering(p,p,{...h,errorBound:[1,1,1]},[1e-6,1e-6,1e-6])
 expect(r).toMatchObject({reused:false,reason:'anchor-error-budget',queries:0})
})
it('validates canonical ray geometry and Float32 storage',()=>{
 const p=snapshot(),q=snapshot(),h=scatteringHistory(solve(p));q.ray.x++
 expect(()=>reuseSharedScattering(p,q,h,[1e-6,1e-6,1e-6])).toThrow('snapshot')
 expect(()=>reuseSharedScattering(p,p,{...h,value:[.1,.2,.3]},[1e-6,1e-6,1e-6])).toThrow('confidence')
})

it('covers a decreasing and clamped cumulative RGB source whose endpoint can vanish',()=>{
 const p=snapshot(),q=snapshot(100.0000001)
 for(const s of [p,q]){
  s.grid.eye.y=120;s.ray.y=-120;s.path.riseM=-120;s.path.eyeHeightM=120;s.path.lengthM=Math.hypot(s.ray.x,s.ray.y)
  s.path.sourceNodes=[[2,1,-1],[.1,10,10],[3,.1,-1]].map(n=>n.map(v=>v*(s===q?1.00000001:1))) as [number,number,number][]
  const field=new CloudTransmissionBounds(s.grid,s.ray)
  s.path={...s.path,transmissionBounds:(a,b)=>field.bounds(a,b),transmissionAt:t=>field.at(t),transmissionDerivativeBounds:(a,b)=>field.derivativeBounds(a,b),transmissionDerivativeVariationBound:(a,b)=>field.derivativeVariationBound(a,b)}
 }
 const solveClamped=(s:AtmospherePathSnapshot)=>boundedScattering(s.path,{absolute:[1e-8,1e-8,1e-8],relative:0,maxIntervals:16384})
 const anchor=solveClamped(p);expect(anchor.converged).toBe(true)
 const r=reuseSharedScattering(p,q,scatteringHistory(anchor),[1e-6,1e-6,1e-6])
 expect(r.reused).toBe(true);if(!r.reused)throw Error(r.reason)
 const current=solveClamped(q);expect(current.converged).toBe(true)
 for(let c=0;c<3;c++)expect(Math.abs(r.value[c]-current.value[c])).toBeLessThanOrEqual(r.errorBound[c]+current.errorBound[c])
})
it('counts a change of the replaced direct-source weight even when the map is identical',()=>{
 const p=snapshot(),q=snapshot();q.path.sourceWeight=.41
 const r=reuseSharedScattering(p,q,scatteringHistory(solve(p)),[1e-6,1e-6,1e-6])
 expect(r.reused).toBe(false);expect('value' in r).toBe(false)
})
it('reuses signed neighbouring sources without clamping their negative channels',()=>{
 const p=snapshot(),q=snapshot(100.001,1.0001)
 for(const s of [p,q]){s.path.sourceMode='signed';s.path.sourceNodes=s.path.sourceNodes.map(n=>n.map((v,c)=>c===1?-v:v) as [number,number,number])}
 const r=reuseSharedScattering(p,q,scatteringHistory(solve(p)),[1e-6,1e-6,1e-6])
 expect(r.reused).toBe(true);if(!r.reused)throw Error(r.reason)
 const fresh=solve(q);expect(fresh.converged).toBe(true)
 for(let c=0;c<3;c++)expect(Math.abs(r.value[c]-fresh.value[c])).toBeLessThanOrEqual(r.errorBound[c]+fresh.errorBound[c])
})
