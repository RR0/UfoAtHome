// Real point-source flux at a geometric edge. Run against Vite, without another GPU workload.
// Env: PLAYWRIGHT_MODULE, CHROME_PATH, PROFILE_ORIGIN, OUT_FILE.
import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage(), errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text())
  })
  await page.route("**/flux-check", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto((process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173") + "/flux-check")
  const result = await page.evaluate(async () => {
    await import("/@vite/env")
    const T = await import("/scripts/perf/render-test-three.mjs")
    const { PointLayerPass } = await import("/src/render3d/PointLayerPass.ts")
    const { PointSources } = await import("/src/render3d/PointSources.ts")
    const { DepthBuffer } = await import("/src/render3d/DepthBuffer.ts")
    const renderer = new T.WebGLRenderer({ reversedDepthBuffer: true })
    renderer.setSize(64, 64)
    renderer.autoClear = false
    DepthBuffer.configure(renderer)
    const source = new T.WebGLRenderTarget(64, 64, { samples: 4, type: T.HalfFloatType })
    DepthBuffer.target(source, true, true)
    const scene = new T.Scene(), sky = new T.Group()
    const camera = new T.PerspectiveCamera(60, 1, 0.1, 1000), tan = Math.tan(Math.PI / 6)
    scene.add(sky)
    const wall = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({ side: T.DoubleSide }))
    wall.position.set(-10, 0, -5)
    scene.add(wall)
    // Triggers the same pre-transparency capture as a real cloud, without covering the test star.
    const transparent = new T.Mesh(new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
    transparent.position.set(1e5, 0, -1)
    transparent.frustumCulled = false
    scene.add(transparent)
    const cloud = new T.Mesh(new T.PlaneGeometry(200, 200),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.25, depthWrite: false }))
    cloud.position.z = -20
    cloud.layers.enable(7)
    scene.add(cloud)
    let cloudCover = 0
    const geometry = new T.BufferGeometry()
    geometry.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, -100]), 3))
    geometry.setAttribute("color", new T.BufferAttribute(new Float32Array([1e-8, 1e-8, 1e-8]), 3))
    const star = new T.Points(geometry, PointSources.material(2, false))
    PointSources.track(star)
    sky.add(star)
    const host = { sky, points: () => [star], clouds: () => cloud.visible ? [cloud] : [] }
    const legacy = new PointLayerPass(64, 64), native = new PointLayerPass(64, 64)
    let captures = 0
    const flux = mode => {
      wall.visible = mode !== "clear"
      cloud.visible = mode !== "clear" && cloudCover > 0
      cloud.material.opacity = cloudCover
      const pass = mode === "native" ? native : legacy
      pass.take(host)
      const finish = mode === "native"
        ? pass.captureOpaqueBeforeTransparency(renderer, scene, camera, source, host) : () => {}
      renderer.setRenderTarget(source)
      renderer.setClearColor(0, 0)
      renderer.clear()
      try { renderer.render(scene, camera) } finally { finish() }
      if (mode === "native") {
        if (!pass.capturedOpaque) throw Error("Missing native capture")
        captures++
      }
      pass.restore()
      pass.draw(renderer, scene, camera, host, Math.PI / 6, tan, "equidistant")
      const pixels = new Uint16Array(64 * 64 * 4)
      renderer.readRenderTargetPixels(pass.target, 0, 0, 64, 64, pixels)
      let total = 0
      for (let i = 0; i < pixels.length; i += 4) {
        for (let channel = 0; channel < 3; channel++) total += T.DataUtils.fromHalfFloat(pixels[i + channel])
      }
      return total
    }
    const phases = []
    // Change both the wall's pixel phase and the source's direction. The exact ray visibility is
    // a step at the edge; normalising at each direction removes the point-spread pixel phase.
    for (const cover of [0, 0.25, 0.75]) for (const phase of [0.125, 0.375, 0.625, 0.875, 1.125, 1.375, 1.625, 1.875]) {
      cloudCover = cover
      wall.position.x = phase / 32 * 5 * tan - 10
      const rows = []
      for (let i = 0; i < 64; i++) {
        const offset = -4 + (i + 0.5) / 8
        geometry.getAttribute("position").setXYZ(0, (phase + offset) / 32 * 100 * tan, 0, -100)
        geometry.getAttribute("position").needsUpdate = true
        const clear = flux("clear")
        if (!(clear > 0)) throw Error("Vacuous point flux")
        rows.push({ offset, reference: offset > 0 ? 1 - cloudCover : 0,
          legacy: flux("legacy") / clear, native: flux("native") / clear })
      }
      const mae = mode => rows.reduce((sum, row) => sum + Math.abs(row[mode] - row.reference), 0) / rows.length
      phases.push({ phase, cloudCover, rows, mae: { legacy: mae("legacy"), native: mae("native") } })
    }
    const error = renderer.getContext().getError()
    legacy.dispose()
    native.dispose()
    source.depthTexture?.dispose()
    source.dispose()
    scene.traverse(object => {
      object.geometry?.dispose()
      object.material?.dispose()
    })
    renderer.dispose()
    return { phases, captures, error }
  })
  const report = { ...result, errors }
  if (process.env.OUT_FILE) await writeFile(process.env.OUT_FILE, JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ phases: result.phases.map(({ phase, cloudCover, mae }) => ({ phase, cloudCover, mae })),
    captures: result.captures, error: result.error, errors }))
  if (errors.length || result.error || result.captures !== 1536 ||
    result.phases.some(row => row.mae.native >= row.mae.legacy)) process.exitCode = 1
} finally {
  await browser.close()
}
