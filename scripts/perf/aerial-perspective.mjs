// With Vite running, compare a linear target through real fog to analytic
// colours and CPU transmission. Same environment as cloud-transmission.mjs.
import { createRequire } from "node:module"
import assert from "node:assert/strict"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.text().includes("GL_INVALID") || m.type() === "error" && !m.text().includes("404")) errors.push(m.text()) })
  await page.route("**/aerial-harness", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto(origin + "/aerial-harness")
  const rows = await page.evaluate(async () => {
    await import("/@vite/env")
    const T = await import("/node_modules/three/build/three.module.js")
    const { AerialFog } = await import("/src/render3d/AerialFog.ts")
    const { AerialPerspective } = await import("/src/engine/atmosphere/AerialPerspective.ts")
    const { SceneRenderer } = await import("/src/render3d/SceneRenderer.ts")
    const host = new SceneRenderer(document.createElement("canvas"))
    const renderer = host.renderer
    const target = new T.WebGLRenderTarget(1, 1, { type: T.FloatType })
    renderer.setRenderTarget(target)
    const scene = new T.Scene()
    const fog = scene.fog = new AerialFog()
    const air = new AerialPerspective(0.14)
    const camera = new T.PerspectiveCamera(20, 1, 0.1, 30000)
    const card = new T.Mesh(new T.PlaneGeometry(20000, 20000), new T.MeshBasicMaterial({ color: new T.Color(.125, .25, .5) }))
    scene.add(card)
    const rad = Math.PI / 180
    const source = a => [1 + .6 * Math.cos(a * rad), .5 + .4 * Math.sin(a * rad), .35 - .25 * Math.cos(2 * a * rad)]
    const { mean, offsets } = AerialPerspective.horizon(source)
    const pixel = new Float32Array(4)
    const output = []
    for (const [az, el, d, through] of [
      [0, 0, 5000, 1], [90, 0, 5000, 1], [180, 0, 5000, 1], [270, 0, 5000, 1],
      [359.75, 0, 7000, 1], [.25, 0, 7000, 1], [50, 30, 3000, 1], [20, 90, 3000, 1],
      [0, 0, 1, 1], [90, 0, 8000, 0], [90, 0, 8000, .35], [270, 0, 8000, .35]
    ]) {
      const field = mean.map((x, c) => x * through + .2 * (1 - through))
      fog.setAir(air, 120, field)
      fog.setDirections(offsets, through)
      card.position.set(Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)).multiplyScalar(d)
      camera.up.set(0, el === 90 ? 0 : 1, el === 90 ? 1 : 0)
      camera.lookAt(card.position)
      card.quaternion.copy(camera.quaternion)
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel)
      const t = air.transmittance(120, 120 + card.position.y, d)
      const expected = field.map((v, c) => card.material.color.toArray()[c] * t[c] +
        (v + through * Math.cos(el * rad) * (source(az)[c] - mean[c])) * (1 - t[c]))
      output.push({ az, el, d, through, error: Math.max(...expected.map((v, c) => Math.abs(v - pixel[c]))), red: pixel[0] })
    }
    renderer.setRenderTarget(null)
    // End-to-end angular radiance, including the sky LUT and its interpolation.
    // The Moon is negligible here and there is no artificial sky brightness.
    const { AtmosphereProfile: P } = await import("/src/engine/atmosphere/AtmosphereProfile.ts")
    const { SkyScattering } = await import("/src/engine/atmosphere/SkyScattering.ts")
    const { VisibleSpectrum } = await import("/src/engine/atmosphere/Spectrum.ts")
    const { EyeAdaptation } = await import("/src/engine/atmosphere/EyeAdaptation.ts")
    const profile = new P({ aerosolOpticalDepth: .14 })
    const cpu = new SkyScattering(profile)
    const sky = host.scatteredSky
    const tables = sky.tables
    tables.setMedium(profile)
    if (!tables.advance(1000)) throw new Error("Atmosphere tables unavailable")
    const spectrum = new Float64Array(P.WAVELENGTHS_NM.length)
    const ray = (e, a) => ({ x: Math.cos(e * rad) * Math.sin(a * rad), y: Math.sin(e * rad), z: -Math.cos(e * rad) * Math.cos(a * rad) })
    const checks = []
    for (const elevation of [-6, -1, 2, 10, 35, 75]) {
      const sun = { altitudeDeg: elevation, azimuthDeg: 252.5, magnitude: -26.74 }
      const moon = { altitudeDeg: -60, azimuthDeg: 0, magnitude: 100, phaseAngleDeg: 0 }
      tables.renderSkyViews(120, elevation, -60)
      sky.adaptFromViews(await tables.readSkyView("sun"), await tables.readSkyView("moon"), { altitudeM: 120, sun, moon })
      const { airlight, airlightOffsets } = sky.ambientColours
      let squared = 0, previous = 0, total = 0
      const n = airlightOffsets.length / 3
      for (let j = 0; j < 720; j++) {
        const a = j / 2
        cpu.radiance(120, ray(2, a), ray(elevation, sun.azimuthDeg), spectrum)
        const xyz = VisibleSpectrum.tristimulus(P.WAVELENGTHS_NM,
          Array.from(spectrum, (s, k) => s * P.SOLAR_IRRADIANCE[k]), P.WAVELENGTH_STEP_NM)
        const rgb = EyeAdaptation.relativeOf(xyz, 0, sky.sceneAdaptation, 0)
        const x = n * a / 360, i = Math.floor(x), t = x - i
        for (let c = 0; c < 3; c++) {
          const value = airlight[c] + (1 - t) * airlightOffsets[i * 3 + c] + t * airlightOffsets[((i + 1) % n) * 3 + c]
          squared += (value - rgb[c]) ** 2
          previous += (airlight[c] - rgb[c]) ** 2
          total += rgb[c] ** 2
        }
      }
      checks.push({ elevation, error: Math.sqrt(squared / total), uniformError: Math.sqrt(previous / total) })
    }

    target.dispose()
    card.geometry.dispose()
    card.material.dispose()
    fog.dispose()
    host.dispose()
    return { output, checks }
  })
  console.table(rows.output)
  console.table(rows.checks)
  assert.deepEqual(errors, [])
  // Relative L2 error in linear RGB over the whole circle. Also require an
  // improvement over a uniform sky of the same mean for every solar height.
  for (const row of rows.checks) assert.ok(row.error < 0.01 && row.error < row.uniformError, JSON.stringify(row))
  for (const row of rows.output) assert.ok(row.error < 0.00015, JSON.stringify(row))
} finally {
  await browser.close()
}
