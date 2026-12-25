import {expect, test, vi} from 'vitest'
import {AtmosphereTables} from '../../src/render3d/AtmosphereTables.js'

function fixture(buffers=8,attachments=8){
 const renderer={capabilities:{isWebGL2:true},extensions:{has:(name:string)=>name==='EXT_color_buffer_float'},
  getContext:()=>({MAX_DRAW_BUFFERS:1,MAX_COLOR_ATTACHMENTS:2,getParameter:(key:number)=>key===1?buffers:attachments}),
  getRenderTarget:()=>null,setRenderTarget:vi.fn(),render:vi.fn()}
 const tables=new AtmosphereTables(renderer as any)
 Object.defineProperty(tables,'ready',{value:true})
 return{tables,renderer}
}

test('five-output capability is explicit, never a zero-valued replacement on minimum WebGL2 hardware',()=>{
 for(const [buffers,attachments]of[[4,8],[8,4]]){
  const {tables}=fixture(buffers,attachments)
  const total=tables.sunViewTexture
  expect(tables.skyViewComponentsSupported).toBe(false)
  expect(tables.enableSkyViewComponents('sun')).toBe(false)
  expect(tables.skyViewComponents('sun')).toBeUndefined()
  expect((tables as any).sunView.textures).toEqual([total])
  tables.dispose()
 }
})

test('components are unavailable before their actual draw, cached without readback and coherent with legacy texture',()=>{
 const {tables,renderer}=fixture(),total=tables.sunViewTexture
 expect((tables as any).sunView.textures).toHaveLength(1)
 expect(tables.skyViewComponents('sun')).toBeUndefined()
 expect(tables.enableSkyViewComponents('sun')).toBe(true)
 expect((tables as any).sunView.textures).toHaveLength(5)
 expect(tables.skyViewComponents('sun')).toBeUndefined()
 tables.renderSkyViews(120,15,-10)
 const view=tables.skyViewComponents('sun')!
 expect(view.total).toBe(total)
 expect(new Set([view.total,view.rayleigh,view.aerosol,view.multiple,view.ground]).size).toBe(5)
 expect(view.revision).toBeGreaterThan(0)
 expect(tables.skyViewComponents('moon')).toBeUndefined()
 const draws=renderer.render.mock.calls.length
 expect(tables.skyViewComponents('sun')!.revision).toBe(view.revision)
 expect(renderer.render).toHaveBeenCalledTimes(draws)
 expect(tables.enableSkyViewComponents('sun')).toBe(true)
 expect((tables as any).sunView.textures).toHaveLength(5)
 tables.renderSkyViews(130,20,-5)
 expect(tables.skyViewComponents('sun')!.revision).toBeGreaterThan(view.revision)
 tables.invalidate()
 expect(tables.skyViewComponents('sun')).toBeUndefined()
 tables.renderSkyViews(130,20,-5)
 expect(tables.skyViewComponents('sun')!.revision).toBeGreaterThan(view.revision)
 tables.disableSkyViewComponents('sun')
 expect(tables.skyViewComponents('sun')).toBeUndefined()
 expect((tables as any).sunView.textures).toEqual([total])
 tables.dispose()
})

test('first flare components have their own real draw and retain distinct ground boundary',()=>{
 const {tables}=fixture()
 tables.enableSkyViewComponents('flare')
 expect(tables.skyViewComponents('flare')).toBeUndefined()
 tables.renderFlareView(200,40)
 const flare=tables.skyViewComponents('flare')!
 expect(flare.ground.name).toContain('Lambert ground boundary')
 expect(flare.multiple.name).toContain('multiple atmosphere')
 expect(flare.total).toBe(tables.flareViewTexture)
 tables.dispose()
})
