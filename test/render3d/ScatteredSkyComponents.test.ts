import {Vector2,Vector3,Vector4} from 'three'
import {expect,test,vi} from 'vitest'
import {ScatteredSky} from '../../src/render3d/ScatteredSky.js'

function fixture(){
 const view={total:{},rayleigh:{},aerosol:{},multiple:{},ground:{},revision:1},views:any={sun:view,moon:{...view,revision:2}}
 const values:any={uSunAzimuth:new Vector2(1,0),uMoonAzimuth:new Vector2(0,1),uFlareAzimuth:new Vector2(-1,0),uSunScale:1,uMoonScale:.001,uFlareScale:0,uAirglow:new Vector4(1,2,3,4),uArtificial:new Vector4(2,3,4,5),uTownsGlow:new Float32Array([1,2]),uUmbraGlow:0,uUmbraExcess:[3,4],uUmbraTint:new Vector3(1,2,3),uUmbraRefUv:new Vector2(.5,.2),uHorizonDip:.01,uRodShare:.3,uInverseSemiSaturation:4,uExposureScale:2}
 const sky:any=Object.create(ScatteredSky.prototype),enable=vi.fn(()=>true),draw=vi.fn()
 Object.assign(sky,{tables:{skyViewComponentsSupported:true,enableSkyViewComponents:enable,skyViewComponents:(s:string)=>views[s],ready:true},material:{uniforms:Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))},drawnKey:'old',draw,componentsRequested:false})
 return{sky:sky as ScatteredSky,views,values,enable,draw}
}

test('enabling component outputs is idempotent and does not repeatedly march the native sky',()=>{
 const {sky,enable,draw}=fixture()
 expect(sky.enableRadianceComponents()).toBe(true)
 expect(enable).toHaveBeenCalledTimes(2)
 ;(sky as any).drawnKey='drawn'
 expect(sky.enableRadianceComponents()).toBe(true)
 expect(enable).toHaveBeenCalledTimes(2)
 expect((sky as any).drawnKey).toBe('drawn')
 expect(draw).not.toHaveBeenCalled()
})

test('linear units/scales and independent guards are snapshots of rendered uniforms, not a pending state',()=>{
 const {sky,values}=fixture()
 ;(sky as any).state={flare:{magnitude:-10}}
 const c=sky.radianceComponents!
 expect(c.flare).toBeUndefined()
 expect(c.sun.scale).toBe(1)
 expect(c.moon.scale).toBe(.001)
 expect(c.other.airglow.toArray()).toEqual([1,2,3,4])
 expect(c.other.umbraGlow).toBe(0)
 expect(c.other.umbraExcess).toEqual([3,4])
 expect(c.horizonDip).toBe(.01)
 expect(c.adaptation).toEqual({rodShare:.3,inverseSemiSaturation:4,exposureScale:2})
 c.other.airglow.setScalar(0)
 expect(values.uAirglow.toArray()).toEqual([1,2,3,4])
})

test('a visibly active flare without its real components makes the whole descriptor unavailable',()=>{
 const {sky,views}=fixture()
 ;(sky as any).material.uniforms.uFlareScale.value=2
 expect(sky.radianceComponents).toBeUndefined()
 views.flare={...views.sun,revision:3}
 expect(sky.radianceComponents!.flare!.scale).toBe(2)
 expect(sky.radianceComponents!.flare!.view.revision).toBe(3)
})
