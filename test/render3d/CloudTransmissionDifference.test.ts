import {expect,it} from "vitest"
import {CloudTransmissionDifference,type CloudPath} from "../../src/engine/atmosphere/CloudTransmissionDifference.js"
const path=():CloudPath=>({grid:{values:Array.from({length:49},(_,i)=>((i*13+7)%29)/28),size:7,eye:{x:-400,y:20,z:30},mapEye:{x:0,y:0,z:0},projection:{x:.4,y:-.2,z:700},throughAtEye:.4},ray:{x:4000,y:1200,z:-1600}})
it("cancels identical fields, including gradient and fade discontinuities",()=>{
 const p=path(),d=new CloudTransmissionDifference(p,p)
 expect(d.bounds(0,1)).toEqual([0,0]);expect(d.derivativeBounds(0,1)).toEqual([0,0]);expect(d.derivativeVariationBound(0,1)).toBe(0)
})
it("encloses paired values through changing rays, eyes, maps and projections",()=>{
 const p=path()
 for(const q of [{...p,ray:{x:4000.23,y:1200.01,z:-1600.1}},
  {...p,grid:{...p.grid,eye:{x:-399.77,y:20.01,z:30.02},throughAtEye:.40001}},
  {...p,grid:{...p.grid,projection:{x:.40001,y:-.20001,z:700.1},values:Array.from(p.grid.values,v=>v*.99)}},
  {...p,ray:{x:-3000,y:0,z:1000}}]){
  const d=new CloudTransmissionDifference(p,q)
  for(const [a,b] of [[0,1],[.02,.12],[.3,.7],[.8,.95]]){
   const bounds=d.bounds(a,b)
   for(let i=0;i<=512;i++){const t=a+(b-a)*i/512,v=d.next.at(t)-d.old.at(t);expect(v).toBeGreaterThanOrEqual(bounds[0]-1e-13);expect(v).toBeLessThanOrEqual(bounds[1]+1e-13)}
  }
 }
})
it("keeps signed map differences instead of clipping attenuation decreases to zero",()=>{
 const p=path(),q={...p,grid:{...p.grid,values:Array.from(p.grid.values,v=>v*.9),throughAtEye:.36}},d=new CloudTransmissionDifference(p,q)
 expect(d.bounds(0,1)[0]).toBeLessThan(0)
 for(let i=0;i<=256;i++)expect(d.at(i/256)).toBeCloseTo(d.next.at(i/256)-d.old.at(i/256),14)
})
it("does not invent a fade change on an axis that cannot be the active maximum",()=>{
 const p:CloudPath={grid:{values:Array(49).fill(.25),size:7,eye:{x:0,y:0,z:0},mapEye:{x:0,y:0,z:0},projection:{x:0,y:0,z:1000},throughAtEye:.4},ray:{x:0,y:0,z:-1600}}
 const q={...p,grid:{...p.grid,eye:{x:.23,y:0,z:0}}},d=new CloudTransmissionDifference(p,q)
 expect(d.bounds(.9,1)).toEqual([0,0])
})
