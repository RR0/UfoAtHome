// Inspect the actual recorded camera before selecting a camera-wide producer.
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874'
const directory=mkdtempSync('scripts/perf/.camera-audit-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body style="margin:0"><rr0-scene style="display:block;width:1500px;height:844px"></rr0-scene></body>')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:false})
 const rows=[]
 for(const demo of process.argv.slice(2)){
  const page=await browser.newPage({viewport:{width:1500,height:844},deviceScaleFactor:1}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
  await page.evaluate(async demo=>{
   await import('/@vite/env')
   const {registerScene}=await import('/src/component/SceneElement.ts');registerScene()
   const s=document.querySelector('rr0-scene');window.auditScene=s
   s.setAttribute('max-pixel-ratio','1');s.sceneRenderer.holdPixelRatio(1)
   await s.loadFromSrc('/demo-data/'+demo+'.json');s.showPoster(undefined);s.sceneRenderer.setReferencesShown(false)
  },demo)
  await page.waitForFunction(()=>window.auditScene?.sceneRenderer?.sceneSettled()&&!window.auditScene.sceneRenderer.railwayPreparing,undefined,{timeout:120000})
  const data=await page.evaluate(async()=>{
   const s=window.auditScene,r=s.sceneRenderer,T=await import('/scripts/perf/render-test-three.mjs')
   s.ufoElement.currentTime=3000
   await new Promise(resolve=>setTimeout(resolve,2000))
   r.suspend();r.renderOnce()
   const fog=r.scene.fog,c=fog?.color,gl=r.renderer.getContext()
   const {BoundedAtmosphereReference}=await import('/scripts/perf/bounded-atmosphere-reference.ts')
   const {DepthBuffer}=await import('/src/render3d/DepthBuffer.ts')
   if(!r.renderer.capabilities.reversedDepthBuffer)throw Error('This depth diagnostic requires reversed depth support')
   const cloud=r.cloudShadows,tables=r.scatteredSky?.tables
   const direct=tables?.aerialDirectSources(),mapReference=c?.cloudMap?new BoundedAtmosphereReference(r.renderer,c.cloudMap,'signed'):undefined
   const mapValues=mapReference?Array.from(mapReference.values):[]
   const mapStats=mapValues.length?{min:Math.min(...mapValues),max:Math.max(...mapValues),zeros:mapValues.filter(v=>v===0).length,ones:mapValues.filter(v=>v===1).length,count:mapValues.length}:null
   let captured,rayFromClip,sourceEye
   const nativeRender=r.renderer.render.bind(r.renderer)
   r.renderer.render=(scene,camera)=>{
    const target=r.renderer.getRenderTarget()
    if(scene===r.scene&&camera===r.camera&&camera.layers.mask===1&&target&&!scene.overrideMaterial){
     if(target.depthTexture?.type!==T.FloatType){r.renderer.setRenderTarget(null);DepthBuffer.target(target,true,true);r.renderer.setRenderTarget(target)}
     captured=target;sourceEye=camera.position.clone()
     const rotation=camera.matrixWorld.clone();rotation.setPosition(0,0,0)
     rayFromClip=rotation.multiply(camera.projectionMatrixInverse)
    }
    return nativeRender(scene,camera)
   }
   try{r.renderOnce()}finally{r.renderer.render=nativeRender}
   const rays=[]
   if(captured&&direct&&mapReference){
    const countX=4,countY=3,out=new T.WebGLRenderTarget(countX,countY,{type:T.FloatType,depthBuffer:false})
    const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{uDepth:{value:captured.depthTexture},uMatrix:{value:rayFromClip},uSize:{value:new T.Vector2(captured.width,captured.height)}},
     vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;uniform sampler2D uDepth;uniform mat4 uMatrix;uniform vec2 uSize;out vec4 value;void main(){vec2 grid=vec2(4.,3.);ivec2 pixel=ivec2(floor(gl_FragCoord.xy/grid*uSize));float depth=texelFetch(uDepth,pixel,0).r;vec2 uv=(vec2(pixel)+.5)/uSize;vec4 p=uMatrix*vec4(uv*2.-1.,depth,1.);value=depth>0.?vec4(p.xyz/p.w,depth):vec4(0.);}`})
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),material),scene=new T.Scene();scene.add(quad)
    const oldTarget=r.renderer.getRenderTarget();r.renderer.setRenderTarget(out);r.renderer.render(scene,new T.OrthographicCamera(-1,1,1,-1,0,1))
    const values=new Float32Array(countX*countY*4);r.renderer.readRenderTargetPixels(out,0,0,countX,countY,values);r.renderer.setRenderTarget(oldTarget)
    const ext=r.air.extinctionAt(r.siteElevationM),air=new T.Vector3().fromArray(r.air.rayleigh.map(v=>v/r.air.rayleigh[1]*ext.rayleigh)),haze=new T.Vector3().fromArray(r.air.aerosol.map(v=>v/r.air.aerosol[1]*ext.aerosol))
    const layer=r.shadowSource===r.solarTransmission?1:2,through=layer===1?r.sunThrough??1:r.moonThrough??1,volume={...c.volume,texture:direct.texture}
    for(let i=0;i<countX*countY;i++){
     if(values[4*i+3]<=0)continue
     const ray=new T.Vector3().fromArray(values,4*i)
     const result=mapReference.integrate(ray,sourceEye,c.eye,c.projection,volume,layer,through,air,haze,{absolute:[5e-9,5e-9,5e-9],relative:5e-5,maxIntervals:16384},undefined,c.through)
     rays.push({grid:[i%countX,Math.floor(i/countX)],ray:ray.toArray(),depth:values[4*i+3],value:result.value,error:result.errorBound,converged:result.converged,reference:result.denseReference,intervals:result.intervals})
    }
    material.dispose();quad.geometry.dispose();out.dispose()
   }
   mapReference?.dispose()
   return {sample:r.playbackSample,camera:{position:r.camera.position.toArray(),quaternion:r.camera.quaternion.toArray(),fov:r.camera.fov,near:r.camera.near,far:r.camera.far},
    mapStats,rays,sourceTarget:captured?{width:captured.width,height:captured.height,samples:captured.samples,floatDepth:captured.depthTexture?.type===T.FloatType}:null,
    fog:c?{mean:[c.r,c.g,c.b],through:c.through,pattern:c.pattern,scale:c.volume?.scale,near:fog.near,far:fog.far,projection:c.projection.toArray(),eye:c.eye.toArray(),clearBeam:c.clearBeam.toArray(),map:!!c.cloudMap,volume:!!c.volume,replaced:c.replaced.toArray()}:null,
    source:{sunThrough:r.sunThrough,moonThrough:r.moonThrough,shadowSource:r.shadowSource===r.solarTransmission?'sun':'moon',sunAltitude:r.lastAstronomy?.sun?.altitudeDeg,moonAltitude:r.lastAstronomy?.moon?.altitudeDeg,tableFields:Object.keys(r.scatteredSky?.tables??{}).filter(k=>/direct|path|rev/i.test(k)),direct:direct?{revision:direct.revision,scale:direct.sunScale,moonScale:direct.moonScale,altitudeM:direct.altitudeM}:undefined},
    clouds:cloud?{surfaceKey:cloud.surfaceKey,fields:Object.keys(cloud)}:null,
    depth:gl.getParameter(gl.DEPTH_BITS),renderer:r.renderer.info.render}
  })
  rows.push({demo,data,errors});console.error('Audited',demo)
  await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
