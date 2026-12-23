import {describe,it,expect} from 'vitest'
import {encodeHistoryDepth,decodeHistoryDepth,historyConfidenceLevel} from '../../src/engine/atmosphere/HistoryDepthRecord.js'
const resolve=(records:ReturnType<typeof encodeHistoryDepth>[])=>({digits:[0,1,2,3].map(i=>Math.fround(records.reduce((v,r)=>v+r.digits[i],0)/records.length)),square:Math.fround(records.reduce((v,r)=>v+r.square,0)/records.length)})
describe('MSAA history depth record',()=>{
 it('retains all Float32 depth bits and 63 usable confidence caps',()=>{
  const bits=new DataView(new ArrayBuffer(4))
  for(const word of [0x00800000,0x33012345,0x3880fa31,0x3f7fffff,0x3f800000]){
   bits.setUint32(0,word,true);const depth=bits.getFloat32(0,true)
   for(let level=0;level<63;level++)for(const samples of [1,2,4]){
    const record=encodeHistoryDepth(depth,level),result=decodeHistoryDepth(resolve(Array(samples).fill(record)))
    expect(result).toEqual({depth,level,relativeErrorCap:(level+1)/64})
   }
  }
 })
 it('rejects mixtures even when all resolved digits are integers',()=>{
  const bits=new DataView(new ArrayBuffer(4))
  bits.setUint32(0,0x38800000,true);const a=encodeHistoryDepth(bits.getFloat32(0,true),0)
  bits.setUint32(0,0x38800004,true);const b=encodeHistoryDepth(bits.getFloat32(0,true),0)
  for(const samples of [[a,b],[a,a,a,b],[a,a,b,b],[a,b,b,b]])expect(decodeHistoryDepth(resolve(samples))).toBeUndefined()
  const c=encodeHistoryDepth(Math.fround(.01),8),d=encodeHistoryDepth(Math.fround(.01),10)
  expect(decodeHistoryDepth(resolve([c,c,d,d]))).toBeUndefined()
 })
 it('rejects clear, invalid confidence, nonfinite and corrupted records',()=>{
  expect(decodeHistoryDepth(encodeHistoryDepth(0,0))).toBeUndefined()
  expect(decodeHistoryDepth(encodeHistoryDepth(2**-149,0))).toBeUndefined()
  expect(decodeHistoryDepth(encodeHistoryDepth(Math.fround(.01),63))).toBeUndefined()
  const a=encodeHistoryDepth(Math.fround(.01),0)
  for(const square of [NaN,Infinity,a.square+1])expect(decodeHistoryDepth({...a,square})).toBeUndefined()
  expect(()=>encodeHistoryDepth(.1,0)).toThrow()
  expect(()=>encodeHistoryDepth(1,64)).toThrow()
 })
 it('rounds confidence upward or requests a refresh',()=>{
  expect(historyConfidenceLevel([0,0,0],[1,1,1])).toBe(0)
  expect(historyConfidenceLevel([.25,.25,.25],[1,1,1])).toBe(15)
  expect(historyConfidenceLevel([.25+Number.EPSILON,.25,.25],[1,1,1])).toBe(16)
  expect(historyConfidenceLevel([1,.25,.25],[1,1,1])).toBe(63)
  expect(()=>historyConfidenceLevel([NaN,0,0],[1,1,1])).toThrow()
 })
 it('detects random mixed codewords with exact quarter arithmetic',()=>{
  let seed=127
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed}
  const bits=new DataView(new ArrayBuffer(4))
  for(let j=0;j<10000;j++){
   const records=Array.from({length:4},()=>{bits.setUint32(0,1+random()%0x3f800000,true);return encodeHistoryDepth(bits.getFloat32(0,true),random()%64)})
   expect(decodeHistoryDepth(resolve(records))).toBeUndefined()
  }
 })
})
