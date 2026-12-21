// Controlled direct-light diagnostic. Multiple scattering is held identical.
// This is not a reference solution for cloud multiple scattering.
// With Vite running, integrate the spectral source along a cloud shadow.
// Same environment as cloud-transmission.mjs.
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
    const rad = Math.PI / 180
    const { AtmosphereProfile: P } = await import("/src/engine/atmosphere/AtmosphereProfile.ts")
    const { SkyScattering } = await import("/src/engine/atmosphere/SkyScattering.ts")
    const { VisibleSpectrum } = await import("/src/engine/atmosphere/Spectrum.ts")
    const { EyeAdaptation } = await import("/src/engine/atmosphere/EyeAdaptation.ts")
    let profile = new P({ aerosolOpticalDepth: .14 })
    let cpu = new SkyScattering(profile)
    const spectrum = new Float64Array(P.WAVELENGTHS_NM.length)
    const ray = (e, a) => ({ x: Math.cos(e * rad) * Math.sin(a * rad), y: Math.sin(e * rad), z: -Math.cos(e * rad) * Math.cos(a * rad) })
    const finite = (eye, dir, light, distance, steps = 512, transmission = () => 1) => {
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
          const source = transmission(d) * beam[w] * (rs * P.rayleighPhase(c) + as * P.aerosolPhase(c)) + multi[w] * (rs + as)
          spectrum[w] += trans[w] * source * (-Math.expm1(-k * dt)) / k
          trans[w] *= Math.exp(-k * dt)
        }
      }
      return VisibleSpectrum.tristimulus(P.WAVELENGTHS_NM,
        Array.from(spectrum, (s, k) => s * P.SOLAR_IRRADIANCE[k]), P.WAVELENGTH_STEP_NM)
    }

    const { LayeredCloudSystem } = await import("/src/render3d/LayeredCloudSystem.ts")
    const { DEFAULT_WEATHER } = await import("/src/engine/model/Weather.ts")
    const { VolumetricCloudLayer, cloudRayInterval, CLOUD_EARTH_RADIUS_M: R } = await import("/src/render3d/VolumetricClouds.ts")
    const { DiscTransmission } = await import("/src/render3d/DiscTransmission.ts")
    const clouds = new LayeredCloudSystem(new T.Group(), 700, "volume")
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{
      id: "controlled", type: "cumulus", baseM: 1000, thicknessM: 650, coverage: 0,
      sizeM: 1400, density: 1, instances: [{
        id: "cloud", eastM: 0, northM: 0, widthM: 520, depthM: 520,
        baseM: 1000, thicknessM: 650, rotationDeg: 0, density: 2
      }]
    }] }, 120)
    const disc = new DiscTransmission()
    const sun = new T.Vector3(0, 1, 0)
    const eye = 120, distance = 1600
    const light = ray(90, 0), direction = ray(0, 90)
    const output = []
    for (const shift of [0, -600]) {
      clouds.setOffsets({x: shift, z: 0}, {})
      const trace = (x, samples) => disc.update(sun, 0.00465, beam => {
        let through = 1
        for (const layer of clouds.shadowLayers) {
          if (!(layer instanceof VolumetricCloudLayer)) throw Error("Expected volume")
          const u = layer.uniforms
          const radius = Math.hypot(R + u.eyeM.value, x)
          const mu = ((R + u.eyeM.value) * beam.y + x * beam.x) / radius
          const [start, end] = cloudRayInterval(mu, radius - R, u.baseM.value, u.thicknessM.value, u.seaM.value)
          const step = (end - start) / samples
          let tau = 0
          const p = new T.Vector3()
          for (let i = 0; i < samples; i++) {
            p.copy(beam).multiplyScalar(start + (i + .5) * step)
            p.x += x
            tau += layer.densityAt(p) * step * VolumetricCloudLayer.EXTINCTION
          }
          through *= Math.exp(-tau)
        }
        return through
      })
      // Resolve the actual volume and the same nine source-disc directions.
      // Compare two resolutions rather than treating a chosen count as exact.
      const fields = [128, 256].map(n => Array.from({length: n + 1}, (_, i) => trace(i * distance / n, n * 2)))
      const sample = (field, d) => {
        const c = d / distance * (field.length - 1), i = Math.min(field.length - 2, Math.floor(c))
        return field[i] * (1 - (c-i)) + field[i+1] * (c-i)
      }
      for (const depth of [.03, .14, .5]) {
        profile = new P({ aerosolOpticalDepth: depth })
        cpu = new SkyScattering(profile)
        const clear = finite(eye, direction, light, distance, 1024)
        const diffuseOnly = finite(eye, direction, light, distance, 1024, () => 0)
        const uniform = finite(eye, direction, light, distance, 1024, () => .35)
        const uniformError = Math.max(...uniform.map((v,i) =>
          Math.abs(v - (.35 * clear[i] + .65 * diffuseOnly[i])) / Math.max(clear[i], 1e-20)))
        const eyeWeighted = finite(eye, direction, light, distance, 1024, () => fields[1][0])
        const reference = finite(eye, direction, light, distance, 2048, d => sample(fields[1],d))
        const coarse = finite(eye, direction, light, distance, 1024, d => sample(fields[0],d))
        const candidates = [2, 4, 8, 16].map(n => finite(eye, direction, light, distance, 1024, d => sample(fields[1], (Math.floor(d / distance * n) + .5) * distance / n)))
        const endpoint = finite(eye, direction, light, distance, 1024, d =>
          fields[1][0] * (1-d/distance) + fields[1].at(-1) * d/distance)
        const error = a => Math.hypot(...a.map((v,i)=>v-reference[i])) / Math.hypot(...reference)
        const display = xyz => EyeAdaptation.relativeOf(xyz, 0, reference[1], 0).map(v => {
          const y = EyeAdaptation.respond(v)
          return y <= .0031308 ? 12.92 * y : 1.055 * y ** (1/2.4) - .055
        })
        const displayed = [eyeWeighted, reference, candidates[2]].map(display)
        output.push({shift, depth, uniformError, displayed, displayDifference8bit: Math.max(...displayed[0].map((v,i)=>Math.abs(v-displayed[1][i]))) * 255, eyeTransmission:fields[1][0], endTransmission:fields[1].at(-1),
          eyeWeighted, reference, relativeError:error(eyeWeighted), convergence:error(coarse), endpointError:error(endpoint), sampledErrors:candidates.map(error)})
      }
    }
    clouds.dispose()

    return output
  })
  if (process.env.OUT) {
    await page.setViewportSize({width: 960, height: 720})
    await page.evaluate(rows => {
      document.body.style.cssText = "margin:0;background:#17191d;color:white"
      const canvas = document.createElement("canvas")
      canvas.width = 960; canvas.height = 720
      document.body.append(canvas)
      const c = canvas.getContext("2d")
      c.font = "16px sans-serif"
      c.fillStyle = "white"
      c.fillText("Controlled black receivers — identical diffuse light and exposure per row", 20, 28)
      for (const [i, label] of ["Eye-weighted direct light", "Spatial reference", "8 path samples"].entries()) c.fillText(label, 20 + i * 315, 58)
      for (const [r, row] of rows.entries()) {
        const y = 85 + r * 104
        c.fillStyle = "white"
        c.fillText("Offset " + row.shift + " m · aerosol optical depth " + row.depth, 20, y)
        row.displayed.forEach((v, col) => {
          c.fillStyle = "rgb(" + v.map(x=>Math.round(x*255)).join(",") + ")"
          c.fillRect(20 + col * 315, y + 10, 295, 64)
        })
      }
    }, rows)
    await page.screenshot({path: process.env.OUT})
  }
  console.log(JSON.stringify(rows, null, 2))
  assert.deepEqual(errors, [])
  for (const row of rows) {
    assert.ok(row.uniformError < 1e-10, JSON.stringify(row))
    assert.ok(row.convergence < .0001, JSON.stringify(row))
    assert.ok(row.relativeError > .01 && row.endpointError > .01, JSON.stringify(row))
    assert.ok(row.sampledErrors[2] < .012, JSON.stringify(row))
    assert.ok(row.eyeWeighted.every(Number.isFinite) && row.reference.every(Number.isFinite))
  }
} finally {
  await browser.close()
}
