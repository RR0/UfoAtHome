// With Vite running, measure the direct beam independently of the light scattered by
// the clouds. Use the same environment variables as scripts/perf/cloud-depth.mjs.
import { createRequire } from "node:module"
import assert from "node:assert/strict"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("404")) errors.push(m.text()) })
  await page.route("**/transmission-harness", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto(origin + "/transmission-harness")
  const rows = await page.evaluate(async () => {
    await import("/@vite/env")
    const T = await import("/node_modules/three/build/three.module.js")
    const { SceneRenderer } = await import("/src/render3d/SceneRenderer.ts")
    const { LayeredCloudSystem } = await import("/src/render3d/LayeredCloudSystem.ts")
    const { DEFAULT_WEATHER } = await import("/src/engine/model/Weather.ts")
    const { cloudRayInterval, VolumetricCloudLayer } = await import("/src/render3d/VolumetricClouds.ts")
    const r = new SceneRenderer(document.createElement("canvas"))
    const { renderer } = r
    const scene = new T.Scene()
    const group = r.celestialGroup = new T.Group()
    scene.add(group)
    const camera = new T.PerspectiveCamera(5, 1, 0.1, 100000)
    // An odd number of pixels puts the centre of one pixel on the source axis.
    const target = new T.WebGLRenderTarget(129, 129, { type: T.HalfFloatType })
    renderer.setRenderTarget(target)
    const pixel = (dx = 0) => {
      renderer.render(scene, camera)
      const out = new Uint16Array(4)
      renderer.readRenderTargetPixels(target, 64 + dx, 64, 1, 1, out)
      return T.DataUtils.fromHalfFloat(out[1])
    }
    const rows = []
    for (const [mode, type, altitude, cases] of [
      ["volume", "stratus", 15, [[0], [0.05], [0.1], [0.101], [0.102], [0.15], [1]]],
      ["volume", "cirrus", 60, [[0], [0.05], [0.35], [1], [0.35, 0.85], [0.35, 0.3]]],
      ["surface", "stratus", 60, [[0], [1], [1, 0.8], [0.5, 0.8]]]
    ]) {
      const clouds = r.layeredClouds = new LayeredCloudSystem(group, 700, mode)
      const pos = { altitudeDeg: altitude, azimuthDeg: 0 }
      const radians = altitude * Math.PI / 180
      const dir = new T.Vector3(0, Math.sin(radians), -Math.cos(radians))
      camera.lookAt(dir)
      let clear, fullVeil
      for (const [density, coverage = 1] of cases) {
        const baseM = type === "cirrus" ? 8000 : 1000
        const layer = { id: "low", type, baseM, thicknessM: 650, coverage, sizeM: 1400, density }
        clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [layer] }, 1.6)
        r.cloudTransmissionMemo.clear()
        const value = clouds.transmissionAt(dir)
        const deck = clouds.volumes[0]
        // A much finer integration of the same volume, without a transmission cutoff.
        let reference = 1
        if (deck) {
          const [start, end] = cloudRayInterval(dir.y, 1.6, baseM, 650, deck.uniforms.seaM.value)
          const ds = (end - start) / 2048
          let tau = 0
          for (let i = 0; i < 2048; i++) tau += deck.densityAt(dir.clone().multiplyScalar(start + (i + 0.5) * ds)) * ds * VolumetricCloudLayer.EXTINCTION
          reference = Math.exp(-tau)
        }
        // Keep both sources inside the half-float range. Leave the cloud lighting fixed.
        Object.defineProperty(r, "relativeScale", { value: 1e-5, configurable: true })
        r.setBodyMesh("sun", pos, 4, new T.Color(1, 0.96, 0.88), -26.74)
        const sun = r.bodyMeshes.get("sun")
        const veil = r.lensFlare.uniforms.uVeilStrength.value
        Object.defineProperty(r, "relativeScale", { value: 1, configurable: true })
        r.setMoonMesh({ ...pos, magnitude: -12.7, phase: { phaseFraction: 0.5, illuminatedFraction: 1 } }, 6)
        const moon = r.bodyMeshes.get("moon")
        r.disposeGlare("moon") // Only the two direct discs and the cloud in this measurement.
        moon.visible = false
        sun.visible = false
        scene.background = new T.Color(0, 0, 0)
        const scattered = pixel()
        if (!deck) {
          // A white background minus a black one measures the surface shader's
          // transmitted fraction, independently of the CPU and the disc.
          scene.background.setRGB(1, 1, 1)
          reference = pixel() - scattered
          scene.background.setRGB(0, 0, 0)
        }
        sun.visible = true
        const solar = pixel() - scattered
        if (density === 0) {
          r.eclipsedSun.setMoon(dir, 0.3)
          if (pixel() !== scattered) throw Error("Solar light survived the eclipse mask")
          r.eclipsedSun.setMoon(undefined)
          // Beyond the body's display shell but in front of the astronomical source.
          const wall = new T.Mesh(new T.BoxGeometry(40, 40, 40), new T.MeshBasicMaterial({ color: 0 }))
          wall.position.copy(dir).multiplyScalar(2000)
          scene.add(wall)
          if (pixel() !== 0) throw Error("Solar light survived foreground depth")
          scene.remove(wall)
          wall.geometry.dispose()
          wall.material.dispose()
          // A linear gradient across a clear disc tests both the orientation and
          // the interpolation of the shader, independent of the cloud noise.
          const radius = sun.scale.x / sun.position.length()
          r.solarTransmission.update(dir, radius, ray => 0.5 + 0.5 * ray.x / radius)
          for (const dx of [-4, 4]) {
            const expected = 0.5 + dx * Math.tan(camera.fov * Math.PI / 360) / (target.width * radius)
            const actual = (pixel(dx) - scattered) / solar
            if (Math.abs(actual - expected) > 0.01) throw Error(`Disc gradient at ${dx}: ${actual} vs ${expected}`)
          }
        }
        sun.visible = false
        moon.visible = true
        const lunar = pixel() - scattered
        if (density === 0) {
          clear = { solar, lunar }
          fullVeil = veil
        }
        rows.push({ mode, type, density, coverage, reference, value, sun: solar / clear.solar,
          moon: lunar / clear.lunar, glare: veil / fullVeil })
      }
      clouds.dispose()
    }
    return rows
  })
  console.table(rows)
  assert.deepEqual(errors, [])
  for (const row of rows) {
    const { reference, value, sun, moon, glare, coverage } = row
    const context = JSON.stringify(row)
    assert.ok(Math.abs(value - reference) < 0.003, context)
    for (const light of [sun, moon]) assert.ok(Math.abs(light - value) < 0.002, context)
    // Glare integrates the disc, so a partially covered source can differ from its centre.
    if (coverage === 1) assert.ok(Math.abs(glare - value) < 0.005, context)
    if (value === 0 && coverage === 1) assert.equal(sun, 0, context)
  }
} finally {
  await browser.close()
}
