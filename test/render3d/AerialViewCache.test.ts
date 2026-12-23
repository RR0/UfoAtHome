import {expect,it,vi} from "vitest"
import {FloatType,HalfFloatType,PerspectiveCamera,Vector4,WebGLRenderTarget,type WebGLRenderer} from "three"
import {DepthBuffer} from "../../src/render3d/DepthBuffer.js"
import {AerialViewCache} from "../../src/render3d/AerialViewCache.js"
const setup=()=>{
 let target:WebGLRenderTarget|null=null
 const renderer={domElement:new EventTarget(),capabilities:{reversedDepthBuffer:true},extensions:{has:()=>true},state:{buffers:{color:{setMask:vi.fn()}}},getRenderTarget:()=>target,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget:(t:WebGLRenderTarget|null)=>{target=t},getCurrentViewport:(v:Vector4)=>v.copy(target?.viewport??new Vector4()),getContext:()=>({COLOR:6144,clearBufferfv:vi.fn()})} as unknown as WebGLRenderer
 const camera=new PerspectiveCamera(20,1,.1,10000);DepthBuffer.camera(camera,true);camera.updateMatrixWorld(true)
 const parent=new WebGLRenderTarget(32,32);DepthBuffer.target(parent,true,true);renderer.setRenderTarget(parent)
 return {renderer,camera,parent}
}
const tol:[number,number,number]=[1e-5,1e-5,1e-5]
it("lazily budgets storage, invalidates unfinished output and releases resized targets",()=>{
 const {renderer,camera,parent}=setup(),cache=new AerialViewCache(renderer,32*32*24)
 expect(cache.bytes).toBe(0)
 const frame=cache.prepare(camera,parent,tol)!
 expect(cache.bytes).toBe(32*32*24);expect(frame.output.textures.map(t=>t.type)).toEqual([FloatType,HalfFloatType])
 cache.withView(camera,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
 cache.commit(frame,()=>true)
 cache.withView(camera,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(true))
 const another=new PerspectiveCamera();DepthBuffer.camera(another,true)
 expect(cache.prepare(another,parent,tol)).toBeUndefined()
 parent.setSize(64,64);expect(cache.bytes).toBe(0);expect(()=>cache.commit(frame,()=>true)).toThrow('Expired')
 expect(cache.prepare(camera,parent,tol)).toBeUndefined();cache.dispose();parent.dispose()
})
it("reprojects rotations but rejects changed eye, source, confidence budget and nested view mismatch",()=>{
 const {renderer,camera,parent}=setup(),cache=new AerialViewCache(renderer);let current=true
 const frame=cache.prepare(camera,parent,tol)!;cache.commit(frame,()=>current)
 camera.rotation.y=.1;camera.updateMatrixWorld(true)
 cache.withView(camera,parent,tol,()=>{
  expect(cache.uniforms.aerialCacheEnabled.value).toBe(true)
  const other=new PerspectiveCamera();DepthBuffer.camera(other,true)
  cache.withView(other,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
  expect(cache.uniforms.aerialCacheEnabled.value).toBe(true)
  expect(()=>cache.prepare(camera,parent,tol)).toThrow('active')
 })
 camera.position.x=.001;camera.updateMatrixWorld(true)
 cache.withView(camera,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
 camera.position.x=0;camera.updateMatrixWorld(true);current=false
 cache.withView(camera,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
 current=true;cache.withView(camera,parent,[1e-6,1e-6,1e-6],()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
 cache.dispose();parent.dispose()
})
it("cannot resurrect lost-context or disposed output records",()=>{
 const {renderer,camera,parent}=setup(),cache=new AerialViewCache(renderer),frame=cache.prepare(camera,parent,tol)!
 cache.commit(frame,()=>true)
 renderer.domElement.dispatchEvent(new Event('webglcontextlost'));renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))
 expect(()=>cache.commit(frame,()=>true)).toThrow('Expired')
 cache.withView(camera,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
 const next=cache.prepare(camera,parent,tol)!;next.output.dispose()
 expect(()=>cache.commit(next,()=>true)).toThrow('Expired')
 cache.dispose();expect(cache.bytes).toBe(0);parent.dispose()
})

it("permits only producer-certified observer domains and restores bindings on exceptions",()=>{
 const {renderer,camera,parent}=setup(),cache=new AerialViewCache(renderer)
 const frame=cache.prepare(camera,parent,tol,[.1,.1,.1])!;cache.commit(frame,()=>true)
 camera.position.x=.01;camera.updateMatrixWorld(true)
 expect(()=>cache.withView(camera,parent,tol,()=>{expect(cache.uniforms.aerialCacheEnabled.value).toBe(true);throw Error('draw failed')})).toThrow('draw failed')
 expect(cache.uniforms.aerialCacheEnabled.value).toBe(false)
 camera.position.x=.2;camera.updateMatrixWorld(true)
 cache.withView(camera,parent,tol,()=>expect(cache.uniforms.aerialCacheEnabled.value).toBe(false))
 cache.dispose();parent.dispose()
})
