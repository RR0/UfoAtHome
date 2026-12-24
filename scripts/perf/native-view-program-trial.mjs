// Diagnostic only. Split native fog programs without changing native GLSL,
// object.material, object callbacks, sorting, or the original material program.
export function nativeViewProgramTrial(host,options={}){
 const renderer=host.renderer,before=renderer.renderBufferDirect,renderBefore=renderer.render,entries=new Map(),skip=new Set(['uuid','version','_listeners','onBeforeCompile','customProgramCacheKey'])
 let enabled=true,disposed=false,syncs=0,selected=false
 const copy=source=>{
  let e=entries.get(source)
  if(!e){
   const material=source.clone()
   e={source,material,version:-1,keys:[],key:'',hook:undefined,keyHook:undefined}
   material.onBeforeCompile=(shader,r)=>{source.onBeforeCompile.call(source,shader,r);if(options.shader){shader.uniforms={...shader.uniforms,...options.uniforms};shader.fragmentShader=options.shader(shader.fragmentShader)}}
   material.customProgramCacheKey=()=>e.key+'-'+(options.key??'main-native-program-v1')
   e.release=()=>{source.removeEventListener('dispose',e.release);material.dispose();entries.delete(source)}
   source.addEventListener('dispose',e.release);entries.set(source,e)
  }
  if(e.version!==source.version||e.hook!==source.onBeforeCompile||e.keyHook!==source.customProgramCacheKey){
   e.keys=Object.keys(source).filter(k=>!skip.has(k));e.key=source.customProgramCacheKey()
   e.version=source.version;e.hook=source.onBeforeCompile;e.keyHook=source.customProgramCacheKey;e.material.needsUpdate=true
  }
  // Share current data, not a stale clone of colours, uniforms or textures.
  // The original callbacks have already run with their original material.
  for(const key of e.keys)e.material[key]=source[key]
  syncs++
  return e.material
 }
 const renderOwned=function(scene,camera){
  const target=renderer.getRenderTarget(),main=scene===host.scene&&camera===host.camera&&camera.layers.mask===1&&!scene.overrideMaterial&&target?.samples>0
  if(enabled&&main)options.beforeView?.(camera,target)
  const draw=()=>{
   const previous=selected,direct=renderer.renderBufferDirect
   selected=enabled&&main&&(!options.isCurrent||options.isCurrent())
   renderer.renderBufferDirect=selected?owned:before
   try{return renderBefore.call(renderer,scene,camera)}finally{selected=previous;renderer.renderBufferDirect=disposed?before:direct}
  }
  return options.withCamera?options.withCamera(camera,target,draw):draw()
 }
 const owned=function(camera,scene,geometry,material,object,group){
  const main=selected&&scene===host.scene&&camera===host.camera&&camera.layers.mask===1&&!scene.overrideMaterial&&renderer.getRenderTarget()?.samples>0
  const variant=main&&material.fog?copy(material):material
  const result=before.call(renderer,camera,scene,geometry,variant,object,group)
  if(variant!==material&&material.isShaderMaterial&&variant.uniformsNeedUpdate===false)material.uniformsNeedUpdate=false
  return result
 }
 renderer.render=renderOwned
 return {
  attach(value){enabled=value},
  get copies(){return entries.size},get syncs(){return syncs},
  programs(){const result=new Set();for(const e of entries.values())for(const p of renderer.properties.get(e.material).programs?.values()??[])result.add(p);return result},
  dispose(){if(disposed)return;disposed=true;if(renderer.renderBufferDirect===owned)renderer.renderBufferDirect=before;if(renderer.render===renderOwned)renderer.render=renderBefore;for(const e of [...entries.values()])e.release()}
 }
}
