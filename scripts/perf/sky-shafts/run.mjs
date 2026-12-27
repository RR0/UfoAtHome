import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
const out=process.env.OUT_DIR||'/private/tmp/sky-shafts'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:false})
try{
for(const name of process.argv.slice(2)){
  const page=await browser.newPage({viewport:{width:1000,height:800},deviceScaleFactor:2}), errors=[]
  page.on('pageerror',e=>{errors.push(e.stack);console.error(String(e))})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,800))}})
  if(name.startsWith('lab')) await page.route('**/demo-data/sky-test-halos.json',async route=>{
    const response=await route.fetch(), scene=await response.json()
    delete scene.instrument
    const seed=Number(name.slice(3))||143
    const w=scene.weatherTrack.keyframes[0].weather
    Object.assign(w,{cloudLayers:[{id:'bench',type:'stratocumulus',coverage:.8,baseM:3500,thicknessM:150,
      sizeM:4000,density:2,seed,darkness:.85}],lowerCloudCover:.8,highCloudCover:0,cloudCover:.8,cloudBaseM:3500,cloudDarkness:.85,visibilityKm:16})
    for(const {pose} of scene.observerTrack.keyframes)pose.pitchDeg=17
    await route.fulfill({response,json:scene})
  })
  const start=Date.now()
  await page.goto('http://127.0.0.1:51889/scripts/perf/sky-shafts/harness.html')
  await page.evaluate(async name=>{
    const {registerScene}=await import('/src/component/SceneElement.ts')
    registerScene()
    window.host=document.querySelector('rr0-scene')
    window.r=host.sceneRenderer
    host.setAttribute('max-pixel-ratio','1.5')
    r.holdPixelRatio(1.5)
    r.setReferencesShown(false)
    const synthetic=name.startsWith('lab')
    if(synthetic)r.setCloudRendering("surface")
    await host.loadFromSrc('/demo-data/'+(synthetic?'sky-test-halos':name)+'.json')
    host.showPoster(undefined)
    host.ufoElement.currentTime=({'observer-maffliers':8000,'observer-silly-le-long':79000,'sky-test-laser-meudon':45000})[name]??1000
  },name)
  await page.waitForFunction(()=>host.sceneRenderer.framesDrawn>0&&r.sceneSettled()&&!r.railwayPreparing,undefined,{timeout:120000})
  const readyMs=Date.now()-start
  await page.waitForTimeout(800)
  const info=await page.evaluate(async name=>{
    r.suspend()
    const render=r.renderer.render.bind(r.renderer)
    r.renderer.render=(s,c)=>{
      if(s===r.scene&&c===r.camera&&c.layers.mask===1&&!s.overrideMaterial) window.target=r.renderer.getRenderTarget()
      return render(s,c)
    }
    if(name.startsWith('lab')&&r.cloudRendering!=='surface'){r.setCloudRendering('surface');r.setAstronomy(r.lastAstronomy)}
    window.g=r.renderer.getContext()
    window.e=g.getExtension('EXT_disjoint_timer_query_webgl2')
    window.measure=async draw=>{
      const q=g.createQuery()
      g.beginQuery(e.TIME_ELAPSED_EXT,q)
      const a=performance.now()
      draw()
      const cpu=performance.now()-a
      g.endQuery(e.TIME_ELAPSED_EXT)
      g.flush()
      while(!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)){
        if(performance.now()-a>30000||g.isContextLost())throw Error('GPU timeout')
        await new Promise(r=>setTimeout(r,5))
      }
      const gpu=g.getQueryParameter(q,g.QUERY_RESULT)/1e6
      g.deleteQuery(q)
      if(g.getParameter(e.GPU_DISJOINT_EXT))throw Error('GPU disjoint')
      return {gpu,cpu,wall:performance.now()-a}
    }
    window.capture=()=>{
      r.renderOnce()
      g.bindBuffer(g.PIXEL_PACK_BUFFER,null)
      const p=new Uint16Array(target.width*target.height*4)
      r.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,p)
      return p
    }
    window.state=()=>({posterHidden:host.shadowRoot.querySelector('#scene-poster').hidden,
      references:r.areReferencesShown,display:getComputedStyle(r.renderer.domElement).display,
      buffer:[r.renderer.domElement.width,r.renderer.domElement.height],ratio:r.renderer.getPixelRatio(),
      terrain:!!r.terrainMesh,decor:r.decorObjects.length,samples:target.samples,type:target.texture.type,
      eye:r.camera.position.toArray(),quaternion:r.camera.quaternion.toArray(),projection:r.camera.projectionMatrix.elements.slice()})
    window.prepare=(await import('./shafts.js')).prepare
    r.renderOnce()
    window.base=capture()
    window.initial=state()
    if(!initial.posterHidden||initial.references||initial.display==='none'||!initial.terrain)throw Error('Invalid scene')
    const debug=g.getExtension('WEBGL_debug_renderer_info')
    return {initial,renderer:debug&&g.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      layers:r.layeredClouds?.shadowLayers.map(u=>u.fieldOffset?'surface':'volume'),
      cloudMode:r.cloudRendering,sunThrough:r.sunThrough,sky:r.scatteredSky.state,rod:r.scatteredSky.rodShare,gl:g.getError()}
  },name)
  const shot=async label=>page.screenshot({path:out+'/'+name+'-'+label+'.png',clip:{x:0,y:0,width:1000,height:563}})
  await shot('off')
  const activation=await page.evaluate(async()=>{
    const first=await measure(()=>{window.api=prepare(r);api?.set('on');api?.update();r.renderOnce()})
    return {first,active:!!api,moon:api?.moon,gl:g.getError()}
  })
  console.log(name,readyMs,info.initial.buffer,info.layers,activation)
  if(errors.some(s=>s.includes('Shader Error')))throw Error('Shader error')
  await shot('on')
  const compare=await page.evaluate(()=>{
    window.on=capture()
    window.changed=(a,b)=>{
      let changed=0,nonfinite=0
      for(let i=0;i<a.length;i++){
        changed+=a[i]!==b[i]
        nonfinite+=((a[i]>>10)&31)===31||((b[i]>>10)&31)===31
      }
      return {changed,nonfinite}
    }
    api?.set('clear')
    const clear=capture()
    if(JSON.stringify(state())!==JSON.stringify(initial)) throw Error('state mismatch')
    return {native:changed(base,on),shadow:changed(clear,on)}
  })
  await shot('clear')
  const rows=await page.evaluate(async ([n,frames])=>{
    const rows=[]
    for(let i=-2;i<n;i++){
      const row={}
      for(const mode of (i%2===0?['off','on']:['on','off'])){
        api?.set(mode)
        r.renderOnce()
        row[mode]=await measure(()=>{api?.update();r.renderOnce()})
      }
      if(api) {
        api.set('on')
        row.refresh=await measure(()=>api.update(true))
      }
      if(i>=0)rows.push(row)
    }
    let quality,movement
    if(api) {
      api.set('on')
      quality=(await import('./quality.js')).check(r,prepare,api)
    }
    const restored=changed(base,capture())
    if(api&&frames){const dynamic=prepare(r);movement=await (await import("./motion.js")).motion(r,dynamic,measure,capture,frames);dynamic.dispose()}
    return {rows,quality,movement,restored,gl:g.getError(),lost:g.isContextLost(),final:state()}
  },[Number(process.env.N??12),Number(process.env.FRAMES??0)])
  console.log(compare,rows.restored,rows.rows[0],rows.quality)
  if(process.env.PLAY && activation.active){
    rows.playback=await page.evaluate(async count=>{
      const batches=await (await import('./playback.js')).playback(host,r,prepare,count)
      return {batches,gl:g.getError(),end:state()}
    },Number(process.env.PAIRS??4))
  }
  writeFileSync(out+'/'+name+'.json',JSON.stringify({name,readyMs,info,activation,compare,...rows,errors},null,2))
  await page.close()
}
}finally{await browser.close()}
