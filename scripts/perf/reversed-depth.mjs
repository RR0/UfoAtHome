// With Vite running, exercise the real reflection and lens passes in both depth conventions.
import assert from "node:assert/strict"
import { createRequire } from "node:module"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.text().includes("GL_INVALID") || m.type() === "error") errors.push(m.text()) })
  await page.route("**/reversed-depth-harness", r => r.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto((process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173") + "/reversed-depth-harness")
  const results = await page.evaluate(async () => {
    const T = await import("/scripts/perf/render-test-three.mjs")
    const { DepthBuffer } = await import("/src/render3d/DepthBuffer.ts")
    const { DiscTransmission } = await import("/src/render3d/DiscTransmission.ts")
    const { MirrorSystem } = await import("/src/render3d/MirrorSystem.ts")
    const { WaterSystem } = await import("/src/render3d/WaterSystem.ts")
    const { DepthOfFieldPass } = await import("/src/render3d/DepthOfFieldPass.ts")
    const { ThermalPass } = await import("/src/render3d/ThermalPass.ts")
    const { FinishPass } = await import("/src/render3d/FinishPass.ts")
    DepthBuffer.install()
    const results = []
    for (const mode of ["conventional", "reversed", "fallback", "coverage-fallback"]) {
      const canvas = document.createElement("canvas")
      const gl = canvas.getContext("webgl2", { antialias: false })
      if (mode === "fallback") {
        const getExtension = gl.getExtension.bind(gl)
        gl.getExtension = name => name === "EXT_clip_control" ? null : getExtension(name)
      }
      if (mode === "coverage-fallback") {
        const query = gl.getInternalformatParameter.bind(gl)
        gl.getInternalformatParameter = (target,format,name) => format === gl.DEPTH_COMPONENT32F && name === gl.SAMPLES ? new Int32Array([2]) : query(target,format,name)
      }
      const renderer = new T.WebGLRenderer({ canvas, context: gl, reversedDepthBuffer: mode !== "conventional" })
      DepthBuffer.configure(renderer)
      renderer.setSize(96, 64)
      const reversed = renderer.capabilities.reversedDepthBuffer
      if (reversed !== (mode === "reversed")) throw Error("Unexpected depth capability: " + mode)
      const camera = new T.PerspectiveCamera(40, 1.5, 0.1, 100000)
      DepthBuffer.camera(camera, reversed)
      const pixel = target => {
        const p = new Uint16Array(4)
        renderer.readRenderTargetPixels(target, target.width >> 1, target.height >> 1, 1, 1, p)
        return Array.from(p, T.DataUtils.fromHalfFloat)
      }
      const green = new T.MeshBasicMaterial({ color: 0x00ff00, side: T.DoubleSide })
      const red = new T.MeshBasicMaterial({ color: 0xff0000, side: T.DoubleSide })
      const quad = (material, z, size = 4) => {
        const mesh = new T.Mesh(new T.PlaneGeometry(size, size), material)
        mesh.position.z = z
        return mesh
      }
      const orderPixels=[]
      for(const phase of ['opaque-order','transparent-order','transparent-depth','group-order']){
        const transparent=phase.startsWith('transparent')
        const a=new T.MeshBasicMaterial({color:0xff0000,transparent,opacity:transparent?0.5:1,depthTest:false,depthWrite:false})
        const b=new T.MeshBasicMaterial({color:0x00ff00,transparent,opacity:transparent?0.5:1,depthTest:false,depthWrite:false})
        const redLayer=quad(a,phase==='transparent-depth'?-10:-5)
        const greenLayer=quad(b,phase==='transparent-depth'?-5:-10)
        const layerScene=new T.Scene()
        if(phase==='group-order'){
          const first=new T.Group(),second=new T.Group();first.add(redLayer);second.add(greenLayer);second.renderOrder=1;layerScene.add(first,second)
        }else{
          greenLayer.renderOrder=phase==='transparent-depth'?0:1;layerScene.add(redLayer,greenLayer)
        }
        const target=new T.WebGLRenderTarget(96,64,{type:T.HalfFloatType,depthBuffer:false})
        renderer.setRenderTarget(target);renderer.render(layerScene,camera);orderPixels.push({phase,pixel:pixel(target)})
        target.dispose();a.dispose();b.dispose();redLayer.geometry.dispose();greenLayer.geometry.dispose()
      }
      const retainedTarget=new T.WebGLRenderTarget(96,64,{type:T.HalfFloatType,samples:4})
      DepthBuffer.target(retainedTarget,reversed)
      const depthOnly=new T.MeshBasicMaterial({colorWrite:false})
      const occluder=quad(depthOnly,-5),occluderScene=new T.Scene();occluderScene.add(occluder)
      const behind=quad(red,-10),behindScene=new T.Scene();behindScene.add(behind)
      renderer.setRenderTarget(retainedTarget);renderer.render(occluderScene,camera)
      renderer.autoClear=false;renderer.render(behindScene,camera);renderer.autoClear=true
      const retainedDepth=pixel(retainedTarget)
      if(retainedDepth.some(v=>v!==0))throw Error("Unsampled overlay depth was lost between draws")
      retainedTarget.dispose();depthOnly.dispose();occluder.geometry.dispose();behind.geometry.dispose()
      const scene = new T.Scene()
      const glassMaterial = new T.MeshBasicMaterial({ name: MirrorSystem.MATERIAL_NAME })
      const glass = quad(glassMaterial, -5)
      const kept = quad(green, -2), clipped = quad(red, -7)
      scene.add(glass, kept, clipped)
      const mirrors = new MirrorSystem()
      mirrors.adopt(glass)
      mirrors.render(renderer, scene, camera)
      const mirror = pixel(mirrors.mirrors[0].target)
      const inverse = mirrors.camera.projectionMatrix.clone().multiply(mirrors.camera.projectionMatrixInverse)
      const inverseError = Math.max(...inverse.elements.map((n, i) => Math.abs(n - (i % 5 === 0 ? 1 : 0))))
      mirrors.clear()
      for (const mesh of [glass, kept, clipped]) mesh.geometry.dispose()
      glassMaterial.dispose()

      const discScene = new T.Scene(), transmission = new DiscTransmission()
      transmission.update(new T.Vector3(0,0,-1),0.1,()=>1)
      const discMaterial = new T.MeshBasicMaterial({color:0xff0000,depthWrite:false})
      transmission.apply(discMaterial)
      const disc = quad(discMaterial,-5), foreground=quad(green,-10)
      disc.renderOrder=DiscTransmission.ORDER;discScene.add(disc,foreground)
      const discTarget = new T.WebGLRenderTarget(96,64,{type:T.HalfFloatType})
      DepthBuffer.target(discTarget,reversed);renderer.setRenderTarget(discTarget)
      foreground.visible=false;renderer.render(discScene,camera);const uncoveredDisc=pixel(discTarget)
      foreground.visible=true;renderer.render(discScene,camera);const coveredDisc=pixel(discTarget)
      discTarget.dispose();discMaterial.dispose();disc.geometry.dispose();foreground.geometry.dispose()

      const waterScene = new T.Scene(), group = new T.Group()
      waterScene.add(group)
      const water = new WaterSystem(group)
      water.set([{ id: "plane", rings: [[{lat:-0.001,lng:-0.001},{lat:-0.001,lng:0.001},{lat:0.001,lng:0.001},{lat:0.001,lng:-0.001}]] }], 0, 0, () => 0, 100, 1)
      if (!water.count) throw Error("Water fixture has no surface")
      camera.position.set(0, 2, 5); camera.lookAt(0, 0, -4); camera.updateMatrixWorld()
      const level = [...water.levels.values()][0].y
      const eye = new T.Vector3(0, 2 * level - 2, 5), dir = new T.Vector3(0, 2, -9).normalize()
      const body = quad(green, 0), below = quad(red, 0)
      body.position.copy(eye).addScaledVector(dir, 20)
      below.position.copy(eye).addScaledVector(dir, 4)
      for (const mesh of [body, below]) { mesh.lookAt(eye); mesh.layers.set(1); waterScene.add(mesh) }
      water.reflectBodies(renderer, waterScene, camera, 1, true)
      const waterPixel = pixel(water.reflectionTarget)
      water.dispose()
      body.geometry.dispose(); below.geometry.dispose()

      const dofScene = new T.Scene(), lens = new DepthOfFieldPass(96, 64)
      camera.position.set(0, 0, 0); camera.lookAt(0, 0, -1); camera.updateMatrixWorld()
      const texels = new Uint8Array(8 * 8 * 4)
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const p = (y * 8 + x) * 4, c = (x + y) % 2 ? 255 : 0
        texels.set([c, c, c, 255], p)
      }
      const texture = new T.DataTexture(texels, 8, 8); texture.needsUpdate = true
      const material = new T.MeshBasicMaterial({ map: texture })
      const receivers = [0.8, 1.6, 3.2].map((d, i) => {
        const mesh = quad(material, -d, d * 0.35)
        mesh.position.x = (i - 1) * d * 0.35
        dofScene.add(mesh)
        return mesh
      })
      const into = { scene: new T.WebGLRenderTarget(96, 64, { type: T.FloatType, depthBuffer: false }),
        overlay: new T.WebGLRenderTarget(1, 1), single: true }
      const lensPixels = [], depthErrors = []
      const distanceFunction = lens.material.fragmentShader.slice(lens.material.fragmentShader.indexOf("float distanceAt"), lens.material.fragmentShader.indexOf("float blurRadius"))
      const distanceMaterial = new T.ShaderMaterial({ depthTest: false, depthWrite: false,
        uniforms: { uDepth: { value: null }, uNear: { value: camera.near }, uFar: { value: camera.far } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'varying vec2 vUv;uniform sampler2D uDepth;uniform float uNear,uFar;' + distanceFunction + 'void main(){gl_FragColor=vec4(distanceAt(uDepth,vUv),0.,0.,1.);}' })
      const distanceScene = new T.Scene(), distanceCamera = new T.OrthographicCamera(-1,1,1,-1,0,1)
      const distanceQuad = new T.Mesh(new T.PlaneGeometry(2,2), distanceMaterial); distanceScene.add(distanceQuad)
      const distanceTarget = new T.WebGLRenderTarget(96,64,{type:T.FloatType,depthBuffer:false})
      for (const scale of [1, 1000]) {
        for (let i = 0; i < receivers.length; i++) {
          receivers[i].scale.setScalar(scale)
          receivers[i].position.multiplyScalar(scale)
        }
        lens.setLens(scale === 1 ? 50 : 2000, 1.4, 1.6 * scale, 36)
        lens.render(renderer, dofScene, camera, undefined, into)
        const pixels = new Float32Array(96 * 64 * 4)
        renderer.readRenderTargetPixels(into.scene, 0, 0, 96, 64, pixels)
        if (!pixels.some((n,i) => i % 4 < 3 && n > 0.1)) throw Error("Empty lens test")
        lensPixels.push(Array.from(pixels))
        distanceMaterial.uniforms.uDepth.value = lens.target.depthTexture
        renderer.setRenderTarget(distanceTarget); renderer.render(distanceScene,distanceCamera)
        for (let i=0;i<3;i++) {
          const x=Math.floor(48*(1+(i-1)*0.35/(Math.tan(20*Math.PI/180)*1.5)))
          const value=new Float32Array(4);renderer.readRenderTargetPixels(distanceTarget,x,32,1,1,value)
          const expected=[0.8,1.6,3.2][i]*scale
          depthErrors.push({distance:expected,error:value[0]-expected})
        }
      }
      distanceMaterial.dispose();distanceQuad.geometry.dispose();distanceTarget.dispose()
      lens.resize(64,48);into.scene.setSize(64,48)
      lens.render(renderer,dofScene,camera,undefined,into)
      if(lens.target.depthTexture.image.width!==64||lens.target.depthTexture.image.height!==48)throw Error("Lens depth resize failed")
      lens.dispose(); into.scene.dispose(); into.overlay.dispose()
      receivers.forEach(mesh => mesh.geometry.dispose()); material.dispose(); texture.dispose()

      const thermal=new ThermalPass(96,64),thermalScene=new T.Scene()
      const hot=quad(green,-1000,100);thermalScene.add(hot)
      camera.position.set(0,20,0);camera.lookAt(0,0,-500);camera.updateMatrixWorld()
      const thermalTarget=new T.WebGLRenderTarget(96,64,{type:T.FloatType,depthBuffer:false})
      renderer.setRenderTarget(thermalTarget)
      thermal.render(renderer,thermalScene,camera,
        {band:'lwir',polarity:'white-hot',gain:'manual',blurFwhmPx:1,widthPx:96,netdK:0},
        {gain:'manual',levelC:15,spanK:40,polarity:'white-hot'},
        {surfaceAirK:288.15,seaK:289.15,vapourGm3:10,seaLevelY:0,curveCentre:{x:0,z:0},sunDirection:new T.Vector3(0,-1,0),sunAltitudeDeg:-10,cloudCover:0.4,windMs:2,dewPointC:8},
        object=>object.isMesh?{temperatureK:300,emissivity:0.95}:'inherit')
      const thermalRaw=new Float32Array(96*64*4);renderer.readRenderTargetPixels(thermalTarget,0,0,96,64,thermalRaw)
      const thermalPixels=Array.from(thermalRaw)
      if(!thermalPixels.some((v,i)=>i%4<3&&v>0.1))throw Error("Empty thermal fixture")
      thermal.dispose();thermalTarget.dispose();hot.geometry.dispose()

      const shadowPixels=[],shadowCentre=[]
      for(const kind of ['directional','spot']){
      const shadowScene = new T.Scene()
      const receiverMaterial = new T.MeshLambertMaterial({color:0xffffff})
      const receiver = quad(receiverMaterial,-10,12);receiver.receiveShadow=true
      const caster = quad(green,-5,2);caster.castShadow=true
      const sun = kind==='directional' ? new T.DirectionalLight(0xffffff,1) : new T.SpotLight(0xffffff,1,100,Math.PI/4,0.2,0);sun.castShadow=true
      sun.target.position.z=-10;sun.shadow.camera.near=0.1;sun.shadow.camera.far=100
      Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6});sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.bias=-0.01;sun.shadow.mapSize.set(128,128)
      shadowScene.add(receiver,caster,sun,sun.target,new T.AmbientLight(0xffffff,0.2))
      camera.position.set(5,0,0);camera.lookAt(0,0,-10);camera.updateMatrixWorld()
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
      const shadowTarget=new T.WebGLRenderTarget(96,64,{type:T.HalfFloatType})
      DepthBuffer.target(shadowTarget,reversed)
      renderer.setRenderTarget(shadowTarget);renderer.render(shadowScene,camera)
      const shadowRaw=new Uint16Array(96*64*4);renderer.readRenderTargetPixels(shadowTarget,0,0,96,64,shadowRaw)
      shadowPixels.push(...Array.from(shadowRaw,T.DataUtils.fromHalfFloat))
      shadowCentre.push(pixel(shadowTarget))
      shadowTarget.dispose();receiver.geometry.dispose();caster.geometry.dispose();receiverMaterial.dispose();sun.shadow.dispose()
      }
      renderer.shadowMap.enabled=false
      camera.position.set(0,0,0);camera.lookAt(0,0,-1);camera.updateMatrixWorld()

      const finish = new FinishPass(96, 64)
      const simple = new T.Scene(); simple.add(quad(green, -10))
      renderer.setRenderTarget(null); finish.render(renderer, simple, camera)
      const unreadProps=renderer.properties.get(finish.scene)
      gl.bindRenderbuffer(gl.RENDERBUFFER,unreadProps.__webglDepthRenderbuffer)
      const unreadDepthFormat=gl.getRenderbufferParameter(gl.RENDERBUFFER,gl.RENDERBUFFER_INTERNAL_FORMAT)
      gl.bindRenderbuffer(gl.RENDERBUFFER,null)
      if(unreadDepthFormat!==gl.DEPTH_COMPONENT24)throw Error("Unused depth storage changed")
      // A current-depth consumer explicitly requests precise, resolved storage before drawing.
      DepthBuffer.target(finish.scene,reversed,true)
      finish.render(renderer,simple,camera)
      const props = renderer.properties.get(finish.scene)
      gl.bindRenderbuffer(gl.RENDERBUFFER, props.__webglDepthRenderbuffer)
      const depthFormat = gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_INTERNAL_FORMAT)
      const samples = gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_SAMPLES)
      gl.bindRenderbuffer(gl.RENDERBUFFER, null)
      if (reversed && depthFormat !== gl.DEPTH_COMPONENT32F) throw Error("Main target is not Float32")
      if (samples !== 4) throw Error("MSAA coverage changed")
      finish.resize(64,48);finish.render(renderer,simple,camera)
      if(reversed&&(finish.scene.depthTexture.image.width!==64||finish.scene.depthTexture.image.height!==48))throw Error("Main depth resize failed")
      finish.dispose(); simple.children[0].geometry.dispose()
      if (gl.getError() !== gl.NO_ERROR) throw Error("WebGL error: " + mode)
      results.push({ mode, reversed, orderPixels, retainedDepth, mirror, inverseError, water: waterPixel, unreadDepthFormat, depthFormat, samples, depthErrors, uncoveredDisc, coveredDisc, shadowCentre, shadowPixels, thermalPixels, lensPixels })
      green.dispose(); red.dispose(); renderer.dispose(); renderer.forceContextLoss()
    }
    const baseline = results[0].lensPixels
    const shadowBaseline=results[0].shadowPixels
    const thermalBaseline=results[0].thermalPixels
    for (const row of results) {
      row.lensDifference = row.lensPixels.map((pixels, j) => {
        let squares = 0, max = 0
        for (let i = 0; i < pixels.length; i++) {
          const d = Math.abs(pixels[i] - baseline[j][i]); squares += d * d; max = Math.max(max, d)
        }
        return { rms: Math.sqrt(squares / pixels.length), max }
      })
      row.shadowDifference=Math.sqrt(row.shadowPixels.reduce((sum,n,i)=>sum+(n-shadowBaseline[i])**2,0)/shadowBaseline.length)
      row.shadowMaximum=Math.max(...row.shadowPixels.filter((_,i)=>i%4<3))
      row.thermalDifference=Math.sqrt(row.thermalPixels.reduce((sum,n,i)=>sum+(n-thermalBaseline[i])**2,0)/thermalBaseline.length)
      delete row.thermalPixels
      delete row.shadowPixels
      delete row.lensPixels
    }
    return results
  })
  console.log(JSON.stringify({ results, errors }, null, 2))
  assert.deepEqual(errors, [])
  for (const row of results) {
    for(const entry of row.orderPixels){
      const expected=entry.phase.startsWith('transparent')?[0.25,0.5,0]:[0,1,0]
      assert.ok(expected.every((n,i)=>Math.abs(n-entry.pixel[i])<1e-4),JSON.stringify(row))
    }
    assert.ok(row.uncoveredDisc[0]>0.9 && row.uncoveredDisc[1]<0.01,JSON.stringify(row))
    for (const p of [row.mirror, row.water, row.coveredDisc]) assert.ok(p[1] > 0.9 && p[0] < 0.01, JSON.stringify(row))
    assert.ok(Number.isFinite(row.thermalDifference)&&row.thermalDifference<0.002,JSON.stringify(row))
    assert.ok(row.shadowMaximum>0.4 && row.shadowDifference<0.005,JSON.stringify(row))
    assert.ok(row.inverseError < 1e-10)
    if(row.reversed)for(const d of row.depthErrors)assert.ok(Math.abs(d.error)<d.distance*2e-6,JSON.stringify(row))
    for (const d of row.lensDifference) assert.ok(Number.isFinite(d.rms) && d.rms < 0.002, JSON.stringify(row))
  }
} finally { await browser.close() }
