// With Vite running, verify foreground and background occlusion in both cloud renderers.
import { createRequire } from "node:module"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (message.type() === "error" && !message.text().includes("404")) errors.push(message.text())
  })
  await page.route("**/cloud-depth-harness", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto(`${origin}/cloud-depth-harness`)
  const results = await page.evaluate(async (reversed) => {
    const T = await import("/scripts/perf/render-test-three.mjs")
    const { DepthBuffer } = await import("/src/render3d/DepthBuffer.ts")
    const { EclipsedSun } = await import("/src/render3d/EclipsedSun.ts")
    const { LayeredCloudSystem } = await import("/src/render3d/LayeredCloudSystem.ts")
    const { DEFAULT_WEATHER } = await import("/src/engine/model/Weather.ts")
    const results = []
    for (const mode of ["surface", "volume"]) {
      const renderer = new T.WebGLRenderer({ reversedDepthBuffer: reversed })
      DepthBuffer.configure(renderer)
      renderer.setSize(128, 128)
      const scene = new T.Scene()
      scene.background = new T.Color(0.1, 0.1, 0.1)
      const group = new T.Group()
      scene.add(group)
      const clouds = new LayeredCloudSystem(group, 700, mode)
      clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ id: "low", type: "stratus", baseM: 241,
        thicknessM: 650, coverage: 1, sizeM: 1400, density: 1 }] }, 1.6)
      const camera = new T.PerspectiveCamera(12, 1, 0.1, 100000)
      DepthBuffer.camera(camera, renderer.capabilities.reversedDepthBuffer)
      camera.lookAt(0, 100, -1000)
      const material = new T.MeshBasicMaterial({ color: 0x00ff00 })
      const building = new T.Mesh(new T.PlaneGeometry(80, 80), material)
      // Beyond the display shell, but in front of the physical cloud base along this ray.
      building.position.set(0, 100, -1000)
      scene.add(building)
      const target = new T.WebGLRenderTarget(128, 128)
      renderer.setRenderTarget(target)
      const pixel = () => {
        renderer.render(scene, camera)
        const out = new Uint8Array(4)
        renderer.readRenderTargetPixels(target, 64, 64, 1, 1, out)
        return Array.from(out)
      }
      group.visible = false
      const clear = pixel()
      group.visible = true
      const cloudy = pixel()
      building.position.set(0, 500, -5000)
      const behind = pixel()
      building.visible = false
      const sky = pixel()
      const eclipse = new EclipsedSun()
      const sunMaterial = eclipse.material()
      sunMaterial.color.setRGB(0, 0, 0)
      const sun = new T.Mesh(new T.SphereGeometry(5, 16, 16), sunMaterial)
      sun.position.set(0, 85, -850)
      scene.add(sun)
      const coveredSun = pixel()
      results.push({ mode, clear, cloudy, behind, sky, coveredSun,
        noBlackSun: sky.every((value, i) => value === coveredSun[i]),
        foregroundPreserved: clear.every((value, i) => value === cloudy[i]),
        backgroundCovered: behind[1] < cloudy[1] })
      sun.geometry.dispose()
      sunMaterial.dispose()
      clouds.dispose()
      target.dispose()
      building.geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
    return results
  }, process.env.REVERSED_DEPTH === "1")
  console.log(JSON.stringify({ results, errors }, null, 2))
  if (errors.length || results.some(result => !result.foregroundPreserved || !result.backgroundCovered || !result.noBlackSun)) process.exitCode = 1
} finally {
  await browser.close()
}
