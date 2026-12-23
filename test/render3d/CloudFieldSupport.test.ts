import {describe,it,expect} from 'vitest'
import {cloudFieldSupport} from '../../src/render3d/CloudFieldSupport.js'
import {CloudTransmissionBounds} from '../../src/engine/atmosphere/CloudTransmissionBounds.js'

const grid={eye:{x:0,y:0,z:0},mapEye:{x:0,y:0,z:0},projection:{x:0,y:0,z:1000}}
describe('finite support of the declared cloud field',()=>{
 it('clips horizontal/ascending paths but retains an unbounded descending column',()=>{
  const horizontal=cloudFieldSupport(grid,{x:0,y:0,z:-10000})
  expect(horizontal.valid).toBe(true);expect(horizontal.entry).toBe(0);expect(horizontal.exit).toBeCloseTo(.18,10)
  const upward=cloudFieldSupport(grid,{x:0,y:10000,z:0})
  expect(upward.exit).toBeCloseTo(.1,10)
  expect(cloudFieldSupport(grid,{x:0,y:-10000,z:0})).toEqual({entry:0,exit:1,valid:true})
 })
 it('finds later entries from outside, including downward entry through the upper plane',()=>{
  const side={...grid,eye:{x:3000,y:0,z:0}},enter=cloudFieldSupport(side,{x:-5000,y:0,z:0})
  expect(enter.entry).toBeCloseTo(.24,10);expect(enter.exit).toBeCloseTo(.96,10)
  expect(cloudFieldSupport(side,{x:1000,y:0,z:0}).entry).toBeGreaterThan(cloudFieldSupport(side,{x:1000,y:0,z:0}).exit)
  const descending=cloudFieldSupport({...grid,eye:{x:0,y:2000,z:0}},{x:0,y:-4000,z:0})
  expect(descending.entry).toBeCloseTo(.25,10);expect(descending.exit).toBe(1)
 })
 it('bounds every nonconstant sample of an independently evaluated bilinear field',()=>{
  const values=Float32Array.from({length:97*97},(_,i)=>.3+.2*Math.sin(i*.41))
  for(const eye of [{x:0,y:0,z:0},{x:3000,y:2000,z:-3000}])for(const projection of [{x:0,y:0,z:1000},{x:.7,y:-1.9,z:8000}]){
   const g={...grid,eye,projection,values,size:97,throughAtEye:.73}
   for(const ray of [{x:0,y:0,z:-10000},{x:-6000,y:-5000,z:6000},{x:300,y:15000,z:-100},{x:0,y:-1000,z:0}]){
    const support=cloudFieldSupport(g,ray),field=new CloudTransmissionBounds(g,ray)
    expect(support.valid).toBe(true)
    for(let i=0;i<=2048;i++){
     const t=i/2048
     if(t<support.entry||t>support.exit)expect(field.at(t)).toBe(g.throughAtEye)
    }
   }
  }
 })
 it('distinguishes invalid geometry from empty support',()=>{
  for(const g of [{...grid,projection:{x:0,y:0,z:0}},{...grid,eye:{x:NaN,y:0,z:0}},{...grid,scaleM:-1}]){
   expect(cloudFieldSupport(g,{x:0,y:0,z:-10000})).toEqual({entry:0,exit:1,valid:false})
  }
 })
})
