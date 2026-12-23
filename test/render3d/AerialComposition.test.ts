import {expect,it} from "vitest"
import {ShaderChunk,ShaderLib} from "three"
import {AerialFog} from "../../src/render3d/AerialFog.js"
import {aerialCorrectionShader} from "../../src/render3d/AerialComposition.js"

it("adapts stock surface shaders without changing ordinary materials' global fog or reapplying a correction",()=>{
 const fog=new AerialFog(),pars=ShaderChunk.fog_pars_fragment,fragment=ShaderChunk.fog_fragment
 for(const name of ["basic","lambert","phong","standard","physical","sprite","points"] as const){
  const source=ShaderLib[name].fragmentShader,adapted=aerialCorrectionShader(source)
  expect(adapted).not.toBe(source)
  expect(()=>aerialCorrectionShader(adapted)).toThrow("Unsupported aerial correction shader")
  expect(ShaderLib[name].fragmentShader).toBe(source)
  expect(ShaderChunk.fog_pars_fragment).toBe(pars)
  expect(ShaderChunk.fog_fragment).toBe(fragment)
 }
 fog.dispose()
})
it("refuses custom shaders and an incompatible native fog before returning a partial adapter",()=>{
 const fog=new AerialFog(),pars=ShaderChunk.fog_pars_fragment
 expect(()=>aerialCorrectionShader("void main(){}" )).toThrow("Unsupported")
 try{
  ShaderChunk.fog_pars_fragment=pars.replace("return max(mean, vec3(0.0));","return mean;")
  expect(()=>aerialCorrectionShader(ShaderLib.basic.fragmentShader)).toThrow("Native aerial fog correction contract changed")
 }finally{ShaderChunk.fog_pars_fragment=pars;fog.dispose()}
})
