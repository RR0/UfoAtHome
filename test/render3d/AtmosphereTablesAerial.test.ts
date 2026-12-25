import {Vector2,Vector4,WebGLRenderTarget} from 'three'
import {expect,test,vi} from 'vitest'
import {AtmosphereTables} from '../../src/render3d/AtmosphereTables.js'

function fixture(){
 const table=Object.create(AtmosphereTables.prototype) as any
 const aerial=new WebGLRenderTarget(75,294),paths=new WebGLRenderTarget(965,725),parent=new WebGLRenderTarget(1,1)
 aerial.texture.userData.epoch=1
 const sourceMu={value:new Vector2(.1,.2)},draws:any[]=[]
 let active=parent
 const renderer={getRenderTarget:()=>active,getActiveCubeFace:()=>2,getActiveMipmapLevel:()=>1,setRenderTarget:vi.fn((target:any)=>{active=target}),autoClear:true,
  copyFramebufferToTexture:vi.fn((destination:any)=>{destination.userData.epoch=active.texture.userData.epoch})}
 Object.defineProperty(table,'ready',{value:true})
 Object.assign(table,{componentSources:new Set(),componentRevisions:new Map(),componentRevision:0,renderer,aerial,paths,aerialRevision:1,pathsReady:false,pathsDrawn:false,
  aerialMaterial:{uniforms:{uSourceMu:sourceMu}},skyViewMaterial:{uniforms:{uObserverRadius:{value:0},uSourceMu:{value:0}}},sunView:{},moonView:{},
  pathsMaterial:{uniforms:{uTerms:{value:aerial.texture},uSourceMu:sourceMu,uSunMoon:{value:new Vector4()}}},
  draw:(material:any)=>{
   if(material===table.pathsMaterial)draws.push({epoch:material.uniforms.uTerms.value.userData.epoch,mu:material.uniforms.uSourceMu.value.toArray(),light:material.uniforms.uSunMoon.value.toArray()})
   if(material===table.aerialMaterial)aerial.texture.userData.epoch++
  }})
 return {table,renderer,draws}
}

test('first use stays eager; blocked requests coalesce and restore the latest lighting before use',()=>{
 const {table,draws,renderer}=fixture()
 table.aerialTexture(10,20,1,.1,true)
 expect(draws).toHaveLength(1)
 table.aerialTexture(11,21,2,.2,true)
 table.aerialTexture(12,22,3,.3,true)
 expect(draws).toHaveLength(1)
 expect(table.pathsReady).toBe(false)
 table.prepareAerial()
 expect(draws).toHaveLength(2)
 expect(draws[1].light).toEqual([12*Math.PI/180,22*Math.PI/180,3,.3])
 expect(draws[1].mu).toEqual([.1,.2])
 expect(table.pathsReady).toBe(true)
 expect(renderer.copyFramebufferToTexture).not.toHaveBeenCalled()
 expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(expect.anything(),2,1)
})

test('coefficient replacement retains the exact pending ambient epoch across multiple newer views',()=>{
 const {table,draws,renderer}=fixture()
 table.aerialTexture(10,20,1,.1)
 table.aerialTexture(12,22,3,.3,true)
 table.renderSkyViews(130,15,-20)
 table.renderSkyViews(140,25,-30)
 expect(renderer.copyFramebufferToTexture).toHaveBeenCalledTimes(1)
 expect(draws).toHaveLength(1)
 table.prepareAerial()
 expect(draws[1]).toEqual({epoch:1,mu:[.1,.2],light:[12*Math.PI/180,22*Math.PI/180,3,.3]})
 expect(table.pathsReady).toBe(false)
 table.aerialTexture(15,30,4,.4)
 expect(draws[2].epoch).toBe(3)
 expect(draws[2].mu).toEqual([Math.sin(25*Math.PI/180),Math.sin(-30*Math.PI/180)])
 expect(table.pathsReady).toBe(true)
})

test('a newer request supersedes the saved epoch without reusing its coefficients',()=>{
 const {table,draws,renderer}=fixture()
 table.aerialTexture(10,20,1,.1)
 table.aerialTexture(12,22,3,.3,true)
 table.renderSkyViews(130,15,-20)
 table.aerialTexture(13,23,4,.4,true)
 table.renderSkyViews(140,25,-30)
 expect(renderer.copyFramebufferToTexture).toHaveBeenCalledTimes(2)
 table.prepareAerial()
 expect(draws[1].epoch).toBe(2)
 expect(draws[1].mu).toEqual([Math.sin(15*Math.PI/180),Math.sin(-20*Math.PI/180)])
})

test('context loss discards pending GPU data and requires a fresh first use',()=>{
 const {table,draws}=fixture()
 table.aerialTexture(10,20,1,.1)
 table.aerialTexture(12,22,3,.3,true)
 table.invalidate()
 table.prepareAerial()
 expect(draws).toHaveLength(1)
 table.aerialTexture(12,22,3,.3,true)
 expect(draws).toHaveLength(2)
})
