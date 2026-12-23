// Browser-only diagnostic hook. Production modules never import this file.
import {FloatType,LinearFilter,Vector3,WebGLRenderTarget} from 'three'
import {DepthBuffer} from '../../src/render3d/DepthBuffer.js'
import {pathFragment as normalPathFragment} from '../../src/render3d/AerialVolume.js'
import {AtmosphereHistoryTrial} from './atmosphere-history-trial.ts'
import {pathWidth,pathHeight,pathFragment} from './atmosphere-history-volume.ts'

export function installAtmosphereHistoryTrial(host, mode) {
  if(!['depth','temporal'].includes(mode))throw Error('Unknown atmosphere history trial')
  if(!host.renderer.capabilities.reversedDepthBuffer)throw Error('Requires reversed Float32 depth')
  const renderer=host.renderer, tables=host.scatteredSky?.tables
  const stats=host.atmosphereHistoryStats={mode,calls:0,keyResets:0,inputKeyResets:0,allocations:0,sizeResets:0,auxiliarySkipped:0,depthTargets:0}
  let atlasRevision=0, cloudRevision=0, directTarget, directMaterial
  if(mode==='temporal') {
    if(!tables?.paths)throw Error('No aerial atlas')
    if(!tables.pathsMaterial.fragmentShader.includes(normalPathFragment))throw Error('Unexpected aerial shader')
    directTarget=new WebGLRenderTarget(pathWidth,pathHeight,{type:FloatType,minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:false})
    directMaterial=tables.pathsMaterial.clone()
    directMaterial.uniforms=tables.pathsMaterial.uniforms
    directMaterial.fragmentShader=directMaterial.fragmentShader.replace(normalPathFragment,pathFragment)
    const draw=tables.draw
    tables.draw=function(material,target){
      const result=draw.call(this,material,target)
      if(target===this.paths){draw.call(this,directMaterial,directTarget);atlasRevision++}
      return result
    }
    tables.pathsReady=false
    let wrapped
    const prepare=host.prepareCloudShadows
    host.prepareCloudShadows=function(...args){
      const result=prepare.apply(this,args)
      if(this.cloudShadows&&wrapped!==this.cloudShadows){
        wrapped=this.cloudShadows
        cloudRevision++
        const draw=wrapped.draw
        wrapped.draw=function(...args){
          const before=this.surfaceKey,result=draw.apply(this,args)
          // Undefined keys denote evolving volumetric fields; matching surface keys reuse the map.
          if(!this.surfaceKey||before!==this.surfaceKey)cloudRevision++
          return result
        }
      }
      return result
    }
  }
  const pass=mode==='temporal'?new AtmosphereHistoryTrial():undefined
  const render=renderer.render.bind(renderer)
  let busy=false
  renderer.render=(scene,camera)=>{
    const target=renderer.getRenderTarget(),light=host.aerialFog().color
    if(busy||camera!==host.camera||scene.fog!==host.scene.fog||!target||!light.volume||!light.cloudMap||light.projection.z<=0)return render(scene,camera)
    // Layer proxies and override draws produce masks, not physical scene radiance.
    if(scene!==host.scene||scene.overrideMaterial||camera.layers.mask!==1){stats.auxiliarySkipped++;return render(scene,camera)}
    busy=true
    try {
      if(target.depthTexture?.type!==FloatType){
        renderer.setRenderTarget(null)
        DepthBuffer.target(target,true,true)
        renderer.setRenderTarget(target)
        stats.depthTargets++
      }
      render(scene,camera)
      if(pass){
        const a=host.air.extinctionAt(host.siteElevationM)
        const key=[cloudRevision,atlasRevision,...light.eye.toArray(),...light.projection.toArray(),...light.clearBeam.toArray(),
          ...host.air.rayleigh,...host.air.aerosol,host.terrainMesh?.geometry.uuid,
          host.shadowSource===host.solarTransmission,host.sunThrough,host.moonThrough].join(',')
        pass.render(renderer,target,camera,{...light.volume,texture:directTarget.texture},light.cloudMap,light.eye,light.projection,
          host.shadowSource===host.solarTransmission?1:2,
          host.shadowSource===host.solarTransmission?host.sunThrough??1:host.moonThrough??1,
          new Vector3().fromArray(host.air.rayleigh.map(v=>v/host.air.rayleigh[1]*a.rayleigh)),
          new Vector3().fromArray(host.air.aerosol.map(v=>v/host.air.aerosol[1]*a.aerosol)),key,host.terrainMesh?.position)
        Object.assign(stats,pass.stats)
      }else stats.calls++
    }finally{busy=false}
  }
  const dispose=renderer.dispose.bind(renderer)
  renderer.dispose=()=>{pass?.dispose();directTarget?.dispose();directMaterial?.dispose();dispose()}
}
