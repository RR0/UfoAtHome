// GPU accuracy and isolated timing of the production mean-density expression and its stable trial.
// Env: PROFILE_ORIGIN, PLAYWRIGHT_MODULE, CHROME_PATH, OUT_FILE; SOURCE_ROOT optionally selects a baseline.
import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage(), errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()) })
  await page.route("**/density-check", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto((process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173") + "/density-check")
  const sourceRoot = process.env.SOURCE_ROOT || "/src"
  const result = await page.evaluate(async sourceRoot => {
    await import("/@vite/env")
    const T = await import("/scripts/perf/render-test-three.mjs")
    const { AerialFog } = await import(sourceRoot + "/render3d/AerialFog.ts")
    const { EXPONENTIAL_MEAN_DENSITY_GLSL } = await import("/src/render3d/AerialIntegration.ts")
    const fog = new AerialFog()
    const production = T.ShaderChunk.fog_pars_fragment.match(/float aerialMeanDensity\(float from, float to, float scaleHeight\) \{[\s\S]*?\n\s*\}/)?.[0]
    if (!production) throw Error("Missing actual production density function")
    const rows = []
    for (const height of [-50, 0, 1.5, 120, 1500, 10000, 30000, 60000]) {
      for (const scale of [1200, 8000]) {
        const rises = [0, 1e-4, .005, .0099, .01, .0101, .02, .1, 1, 10, 59.9, 60, 60.1, 399.9, 400, 400.1, 1000, 10000]
        for (const rise of rises) for (const sign of [-1, 1]) {
          const from = Math.fround(height), to = Math.fround(height + sign * rise)
          // Length is independent of the vertical span, allowing a nearly level distant object.
          const length = Math.fround(Math.max(10000, Math.abs(to - from)))
          const x = Math.abs(to - from) / scale
          const expected = Math.exp(-Math.min(from, to) / scale) * (x ? -Math.expm1(-x) / x : 1)
          rows.push({ from, to, scale, length, expected })
        }
      }
    }
    const data = new Float32Array(rows.flatMap(row => [row.from, row.to, row.scale, row.length]))
    const input = new T.DataTexture(data, rows.length, 1, T.RGBAFormat, T.FloatType)
    input.minFilter = input.magFilter = T.NearestFilter
    input.needsUpdate = true
    const renderer = new T.WebGLRenderer()
    renderer.setSize(32, 32)
    const gl = renderer.getContext(), extension = gl.getExtension("EXT_disjoint_timer_query_webgl2")
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const make = code => new T.ShaderMaterial({
      uniforms: { uInput: { value: input }, uCount: { value: rows.length } },
      depthTest: false, depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `precision highp float;uniform sampler2D uInput;uniform int uCount;
        ${code}
        void main(){int i=(int(gl_FragCoord.x)+1024*int(gl_FragCoord.y))%uCount;
          vec4 p=texelFetch(uInput,ivec2(i,0),0);float density=aerialMeanDensity(p.x,p.y,p.z);
          gl_FragColor=vec4(density,exp(-density*p.w*vec3(.00001,.00002,.00004)));}`
    })
    const materials = { production: make(production), stable: make(EXPONENTIAL_MEAN_DENSITY_GLSL) }
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), materials.production)
    scene.add(quad)
    const target = new T.WebGLRenderTarget(rows.length, 1, { type: T.FloatType, depthBuffer: false })
    const accuracy = {}
    for (const [name, material] of Object.entries(materials)) {
      quad.material = material
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      const output = new Float32Array(rows.length * 4)
      renderer.readRenderTargetPixels(target, 0, 0, rows.length, 1, output)
      let maxRelativeDensityError = 0, maxTransmissionError = 0, invalid = 0, worst, worstTransmission
      const byHeight = {}
      for (const [i, row] of rows.entries()) {
        const value = output[i * 4], relative = Math.abs(value - row.expected) / row.expected
        byHeight[row.from] = Math.max(byHeight[row.from] || 0, relative)
        if (!Number.isFinite(value)) invalid++
        if (relative > maxRelativeDensityError) { maxRelativeDensityError = relative; worst = { ...row, value } }
        for (let c = 1; c < 4; c++) {
          const reference = Math.exp(-row.expected * row.length * [.00001, .00002, .00004][c - 1])
          const error = Math.abs(output[i * 4 + c] - reference)
          if (error > maxTransmissionError) {
            maxTransmissionError = error
            worstTransmission = { ...row, channel: c, value: output[i * 4 + c], reference }
          }
        }
      }
      accuracy[name] = { maxRelativeDensityError, maxTransmissionError, invalid, worst, worstTransmission, byHeight }
    }
    // Also exercise Three's real material/fog chunks, not only an extracted scalar helper.
    const { AerialPerspective } = await import("/src/engine/atmosphere/AerialPerspective.ts")
    const air = new AerialPerspective(), ratios = new AerialPerspective(1)
    const rayleigh = ratios.rayleighRatios.map(value => Math.fround(Number(value.toFixed(4))))
    const aerosol = [ratios.aerosol[0] / ratios.aerosol[1], 1, ratios.aerosol[2] / ratios.aerosol[1]]
      .map(value => Math.fround(Number(value.toFixed(4))))
    const colour = [.7, .3, .1].map(Math.fround), airlight = [.02, .04, .06].map(Math.fround)
    fog.setAir(air, 0, airlight)
    const physicalScene = new T.Scene()
    physicalScene.fog = fog
    const physicalCamera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200000)
    const physicalMaterial = new T.MeshBasicMaterial({ fog: true, toneMapped: false })
    physicalMaterial.color.setRGB(...colour)
    const surface = new T.Mesh(new T.PlaneGeometry(2, 2), physicalMaterial)
    physicalScene.add(surface)
    const physicalTarget = new T.WebGLRenderTarget(1, 1, { type: T.FloatType, depthBuffer: false })
    physicalTarget.texture.colorSpace = T.LinearSRGBColorSpace
    const mean = (from, to, scale) => {
      const x = Math.abs(to - from) / scale
      return Math.exp(-Math.min(from, to) / scale) * (x ? -Math.expm1(-x) / x : 1)
    }
    let maxColourError = 0, worstColour, colourCases = 0
    for (const height of [0, 1.5, 120, 1500, 10000]) {
      for (const rise of [-100, -1, -.02, -.0101, -.01, -.0099, 0, .0099, .01, .0101, .02, 1, 100]) {
        const from = Math.fround(height), to = Math.fround(height + rise)
        physicalCamera.position.set(0, from, 0)
        physicalCamera.lookAt(0, to, -10000)
        surface.position.set(0, to, -10000)
        renderer.setRenderTarget(physicalTarget)
        renderer.render(physicalScene, physicalCamera)
        const pixel = new Float32Array(4)
        renderer.readRenderTargetPixels(physicalTarget, 0, 0, 1, 1, pixel)
        const distance = Math.hypot(10000, to - from)
        for (let c = 0; c < 3; c++) {
          const extinction = Math.fround(fog.near) * rayleigh[c] * mean(from, to, 8000)
            + Math.fround(fog.far) * aerosol[c] * mean(from, to, 1200)
          const transmission = Math.exp(-extinction * distance)
          const reference = colour[c] * transmission + airlight[c] * (1 - transmission)
          const error = Math.abs(pixel[c] - reference)
          if (error > maxColourError) { maxColourError = error; worstColour = { from, to, channel: c, value: pixel[c], reference } }
        }
        colourCases++
      }
    }
    const physicalFog = { cases: colourCases, maxColourError, worstColour }
    physicalTarget.dispose()
    physicalMaterial.dispose()
    surface.geometry.dispose()
    const timed = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, depthBuffer: false })
    renderer.setRenderTarget(timed)
    const draw = async material => {
      quad.material = material
      if (!extension) { renderer.render(scene, camera); return null }
      const query = gl.createQuery()
      gl.beginQuery(extension.TIME_ELAPSED_EXT, query)
      renderer.render(scene, camera)
      gl.endQuery(extension.TIME_ELAPSED_EXT)
      gl.flush()
      const deadline = performance.now() + 10000
      while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        if (performance.now() > deadline) throw Error("GPU timer timeout")
        await new Promise(resolve => setTimeout(resolve, 1))
      }
      const ns = gl.getQueryParameter(query, gl.QUERY_RESULT)
      const disjoint = gl.getParameter(extension.GPU_DISJOINT_EXT)
      gl.deleteQuery(query)
      if (disjoint) throw Error("Disjoint GPU timer")
      return ns / 1e6
    }
    for (let i = 0; i < 4; i++) for (const material of Object.values(materials)) await draw(material)
    const timings = { production: [], stable: [] }
    for (let i = 0; i < 16; i++) {
      const names = i % 2 ? ["stable", "production"] : ["production", "stable"]
      for (const name of names) timings[name].push(await draw(materials[name]))
    }
    const error = gl.getError()
    for (const material of Object.values(materials)) material.dispose()
    quad.geometry.dispose()
    target.dispose()
    timed.dispose()
    input.dispose()
    fog.dispose()
    renderer.dispose()
    return { cases: rows.length, accuracy, physicalFog, timings, error }
  }, sourceRoot)
  const report = { sourceRoot, ...result, errors }
  if (process.env.OUT_FILE) await writeFile(process.env.OUT_FILE, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report))
  if (errors.length || result.error || result.accuracy.stable.invalid ||
    result.accuracy.stable.maxRelativeDensityError > 4e-6 || result.accuracy.stable.maxTransmissionError > 2e-6 ||
    (sourceRoot === "/src" && (result.accuracy.production.invalid ||
      result.accuracy.production.maxRelativeDensityError > 4e-6 || result.accuracy.production.maxTransmissionError > 2e-6 ||
      result.physicalFog.maxColourError > 2e-6))) process.exitCode = 1
} finally {
  await browser.close()
}
