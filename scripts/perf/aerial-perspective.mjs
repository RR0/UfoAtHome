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
    let air = new AerialPerspective(0.14)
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
    let activeDepth = .14
    let profile = new P({ aerosolOpticalDepth: activeDepth })
    let cpu = new SkyScattering(profile)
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

    // Independent midpoint quadrature in double precision. Only optical
    // properties and CPU sky boundary tables are shared with the model.
    // No terminal surface contribution, even when looking down.
    const finite = (eye, dir, light, distance, steps = 512) => {
      const dt = distance / steps, r = P.GROUND_RADIUS_M + eye
      const trans = spectrum.slice().fill(1), beam = spectrum.slice(), multi = spectrum.slice()
      spectrum.fill(0)
      const c = dir.x * light.x + dir.y * light.y + dir.z * light.z
      for (let i = 0; i < steps; i++) {
        const d = (i + .5) * dt
        const radius = Math.hypot(d * dir.x, r + d * dir.y, d * dir.z)
        const h = radius - P.GROUND_RADIUS_M, mu = (light.y * r + d * c) / radius
        if (Number.isFinite(SkyScattering.distanceToGround(radius, mu))) beam.fill(0)
        else cpu.transmittanceToTop(radius, mu, beam)
        cpu.multipleAt(radius, mu, multi)
        for (let w = 0; w < spectrum.length; w++) {
          const rs = profile.rayleighScattering[w] * P.rayleighDensity(h)
          const as = profile.aerosolScattering[w] * P.aerosolDensity(h)
          const k = rs + profile.aerosolExtinction[w] * P.aerosolDensity(h) + profile.ozoneAbsorption[w] * P.ozoneDensity(h)
          const source = beam[w] * (rs * P.rayleighPhase(c) + as * P.aerosolPhase(c)) + multi[w] * (rs + as)
          spectrum[w] += trans[w] * source * (-Math.expm1(-k * dt)) / k
          trans[w] *= Math.exp(-k * dt)
        }
      }
      return VisibleSpectrum.tristimulus(P.WAVELENGTHS_NM,
        Array.from(spectrum, (s, k) => s * P.SOLAR_IRRADIANCE[k]), P.WAVELENGTH_STEP_NM)
    }
    const paths = []
    camera.far = 100000
    camera.updateProjectionMatrix()
    card.material.color.setRGB(0, 0, 0)
    for (const [eye, elevation, lunar, depth = .14] of [[120,-6], [120,-1], [120,2], [120,10], [120,35], [120,75], [1500,10], [10000,35], [120,25,true],
      [2,0], [3000, 37.6], [120, 10, false, .03], [120, 10, false, .5]]) {
      if (depth !== activeDepth) {
        activeDepth = depth
        profile = new P({ aerosolOpticalDepth: depth })
        air = new AerialPerspective(depth)
        cpu = new SkyScattering(profile)
        tables.setMedium(profile)
        if (!tables.advance(1000)) throw new Error("Missing atmosphere")
      }
      const source = { altitudeDeg: elevation, azimuthDeg: 252.5, magnitude: lunar ? -12.7 : -26.74 }
      const dark = { altitudeDeg: -60, azimuthDeg: 0, magnitude: 100 }
      const sun = lunar ? dark : source
      const moon = lunar ? source : dark
      tables.renderSkyViews(eye, sun.altitudeDeg, moon.altitudeDeg)
      sky.adaptFromViews(await tables.readSkyView("sun"), await tables.readSkyView("moon"),
        { altitudeM: eye, sun, moon, sunLight: lunar ? 0 : 1 })
      const { airlight, airlightOffsets, volume } = sky.ambientColours
      if (!volume) throw Error("No finite-path table")
      renderer.setRenderTarget(target)
      let total = 0, old = 0, error = 0, worst = 0, worstRay
      for (const [el, az, d] of [
        [0,0,1], [0,359.75,100], [0,.25,4000], [0,252.5,8000], [0,110,20000], [0,296,38000], [-.02,120,Math.min(eye * 2500, 8000)], [.2,252.5,14500],
        [2,252.5,3000], [10,70,1000], [23,207,9500], [60,185,17000], [90,0,6000],
        [Math.max(0, elevation),252.5,3200], [Math.max(0, elevation),263,7600],
        [-1,24,Math.min(5000,eye*50)], [-20,140,eye*2.8], [-60,252,eye], [-90,0,eye]
      ]) {
        const dir = ray(el,az)
        card.position.set(dir.x, dir.y, dir.z).multiplyScalar(d)
        camera.up.set(0, Math.abs(el) === 90 ? 0 : 1, Math.abs(el) === 90 ? 1 : 0)
        camera.lookAt(card.position)
        card.quaternion.copy(camera.quaternion)
        const draw = (field, through = 1) => {
          fog.setAir(air, eye, airlight.map(v => v * through + .2 * (1-through)))
          fog.setDirections(airlightOffsets, through, field)
          renderer.render(scene, camera)
          renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel)
          return Array.from(pixel.subarray(0,3))
        }
        const baseline = draw(undefined), value = draw(volume)
        const xyz = finite(eye, dir, ray(elevation,source.azimuthDeg),d)
        const strength = lunar ? 10 ** (-.4 * (moon.magnitude - sky.constructor.SUN_MAGNITUDE)) : 1
        const ref = EyeAdaptation.relativeOf(xyz.map(x => x * strength), 0, sky.sceneAdaptation, 0)
        const norm = a => a.reduce((s,v,i) => s + (v - ref[i])**2, 0)
        const power = ref.reduce((s,v) => s + v*v, 0)
        total += power
        old += norm(baseline)
        error += norm(value)
        const relative = Math.sqrt(norm(value)/power)
        if (relative > worst) { worst = relative; worstRay = [el,az,d].join("/") }
        if (d === 8000 && el === 0) {
          const t = air.transmittance(eye,eye,d)
          for (const f of [0,.35]) {
            const mixed = draw(volume,f)
            if (mixed.some((v,i) => Math.abs(v - (f*value[i] + (1-f)*.2*(1-t[i]))) > 2e-4))
              throw Error("Incorrect transmission " + mixed)
          }
        }
      }
      renderer.setRenderTarget(null)
      paths.push({eye, elevation, depth, lunar: !!lunar, rms: Math.sqrt(error/total), old: Math.sqrt(old/total), worst, worstRay})
    }
    target.dispose()
    card.geometry.dispose()
    card.material.dispose()
    fog.dispose()
    host.dispose()
    return { output, checks, paths }
  })
  console.table(rows.paths)
  console.table(rows.output)
  console.table(rows.checks)
  assert.deepEqual(errors, [])
  // Relative L2 error in linear RGB over the whole circle. Also require an
  // improvement over a uniform sky of the same mean for every solar height.
  for (const row of rows.checks) assert.ok(row.error < 0.01 && row.error < row.uniformError, JSON.stringify(row))
  for (const row of rows.paths) {
    assert.ok(row.rms < .02 && row.rms < row.old && row.worst < .03, JSON.stringify(row))
  }
  for (const row of rows.output) assert.ok(row.error < 0.00015, JSON.stringify(row))
} finally {
  await browser.close()
}
