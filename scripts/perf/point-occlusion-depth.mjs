// GPU integration check against Vite: PLAYWRIGHT_MODULE, CHROME_PATH, PROFILE_ORIGIN, OUT_FILE.
import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (message.type() === "error" && /Shader Error|GL_INVALID/.test(message.text())) errors.push(message.text())
  })
  await page.route("**/occlusion-check", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto((process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173") + "/occlusion-check")
  const results = await page.evaluate(async () => {
    await import("/@vite/env")
    const T = await import("/scripts/perf/render-test-three.mjs")
    const { DepthBuffer } = await import("/src/render3d/DepthBuffer.ts")
    const { PointLayerPass } = await import("/src/render3d/PointLayerPass.ts")
    const rows = []
    for (const test of [
      { width: 32, reversed: true, hdr: true, transparent: true, capture: true },
      { width: 32, reversed: true, hdr: false, transparent: true, capture: true },
      { width: 33, reversed: true, hdr: true, transparent: true, capture: true },
      { width: 32, reversed: false, hdr: true, transparent: true, capture: false },
      { width: 32, reversed: true, hdr: true, transparent: false, capture: false }
    ]) {
      const renderer = new T.WebGLRenderer({ reversedDepthBuffer: test.reversed })
      renderer.setSize(test.width, 32)
      renderer.autoClear = false
      DepthBuffer.configure(renderer)
      const gl = renderer.getContext()
      const source = new T.WebGLRenderTarget(test.width, 32, {
        samples: 4, type: test.hdr ? T.HalfFloatType : T.UnsignedByteType
      })
      DepthBuffer.target(source, true, true)
      const scene = new T.Scene(), sky = new T.Group()
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
      camera.position.z = 1
      const map = new T.DataTexture(new Uint8Array([255, 0, 0, 0, 255, 0, 0, 255]), 2, 1)
      map.minFilter = map.magFilter = T.NearestFilter
      map.needsUpdate = true
      // A cutout in a double-sided leaf. The old fallback fills its geometry; captured depth keeps its hole.
      const leaf = new T.Mesh(new T.PlaneGeometry(1, 2).translate(-0.5, 0, 0),
        new T.MeshBasicMaterial({ map, alphaTest: 0.5, side: T.DoubleSide }))
      const uncertain = new T.Mesh(new T.PlaneGeometry(1, 2).translate(0.5, 0, 0),
        new T.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.45, depthWrite: true }))
      uncertain.position.z = 0.1
      uncertain.visible = test.transparent
      // A cabin's back face must still hide a star even though the main one-sided colour draw misses it.
      const cabin = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), new T.MeshBasicMaterial())
      cabin.position.set(0.5, 0.5, -0.1)
      cabin.rotation.y = Math.PI
      const cloud = new T.Mesh(new T.PlaneGeometry(2, 2),
        new T.MeshBasicMaterial({ transparent: true, opacity: 0.25, depthWrite: false }))
      cloud.position.z = -0.5
      cloud.visible = test.transparent
      cloud.layers.enable(7)
      scene.add(leaf, uncertain, cabin, cloud, sky)
      let callbacks = 0
      const original = () => { callbacks++ }
      uncertain.onBeforeRender = original
      const render = () => {
        renderer.setRenderTarget(source)
        renderer.setClearColor(0, 0)
        renderer.clear()
        renderer.render(scene, camera)
        const data = test.hdr ? new Uint16Array(test.width * 32 * 4) : new Uint8Array(test.width * 32 * 4)
        renderer.readRenderTargetPixels(source, 0, 0, test.width, 32, data)
        return data
      }
      const before = render()
      const pass = new PointLayerPass(test.width, 32), host = { sky, clouds: () => test.transparent ? [cloud] : [] }
      const finish = pass.captureOpaqueBeforeTransparency(renderer, scene, camera, source, host)
      let after
      try { after = render() } finally { finish() }
      const captured = pass.capturedOpaque
      const hooksRestored = uncertain.onBeforeRender === original
      pass.drawOcclusion(renderer, scene, camera, host)
      const w = test.width, h = 32
      const probe = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
      const probeScene = new T.Scene()
      const probeQuad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        uniforms: { cloud: { value: captured ? pass.cloudOcclusion.texture : pass.occlusion.texture },
          solid: { value: pass.solidOcclusion?.texture ?? null }, separate: { value: captured ? 1 : 0 } },
        depthTest: false, depthWrite: false,
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `uniform sampler2D cloud;uniform sampler2D solid;uniform float separate;varying vec2 v;
          void main(){float c=texture2D(cloud,v).a;if(separate>.5){float s=texture2D(solid,v).r;c=s+(1.-s)*c;}
          gl_FragColor=vec4(0.,0.,0.,c);}`
      }))
      probeScene.add(probeQuad)
      renderer.setRenderTarget(probe)
      renderer.render(probeScene, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1))
      const mask = new Uint8Array(w * h * 4)
      renderer.readRenderTargetPixels(probe, 0, 0, w, h, mask)
      const alpha = (x, y) => mask[(Math.floor(y * h) * w + Math.floor(x * w)) * 4 + 3]
      let changed = 0
      for (let i = 0; i < before.length; i++) changed += before[i] !== after[i]
      const row = { ...test, captured, hooksRestored, callbacks, changed,
        hole: alpha(0.125, 0.25), solid: alpha(0.375, 0.25), uncertain: alpha(0.75, 0.25),
        cabin: alpha(0.75, 0.75), error: gl.getError() }
      rows.push(row)
      const cover = test.transparent ? 64 : 0
      if (captured !== test.capture || !hooksRestored || changed || row.error ||
        row.hole !== (captured ? cover : 255) || row.solid !== 255 || row.uncertain !== cover || row.cabin !== 255) {
        throw Error("Occlusion integration regression: " + JSON.stringify(row))
      }
      probe.dispose()
      probeQuad.geometry.dispose()
      probeQuad.material.dispose()
      pass.dispose()
      source.depthTexture?.dispose()
      source.dispose()
      for (const mesh of [leaf, uncertain, cabin, cloud]) { mesh.geometry.dispose(); mesh.material.dispose() }
      map.dispose()
      renderer.dispose()
    }
    return rows
  })
  if (errors.length) throw Error(JSON.stringify(errors))
  if (process.env.OUT_FILE) await writeFile(process.env.OUT_FILE, JSON.stringify(results, null, 2) + "\n")
  console.log(JSON.stringify(results))
} finally {
  await browser.close()
}
