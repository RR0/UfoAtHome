import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"

// Uses an existing Playwright installation; it is not a runtime dependency of the package.
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const recording = process.argv[2] || "observer-valensole"
if (!/^[a-z0-9-]+$/.test(recording)) throw new Error("Expected a demo file name without extension")
const root = process.env.PROFILE_ROOT || "/src"
if (!/^\/[a-zA-Z0-9_/-]+$/.test(root)) throw Error("Invalid profile source root")
const output = process.argv[3] || `/tmp/ufo-${recording}`
// Opt-in controls match playback.mjs without changing existing defaults.
const ratio = process.env.RATIO === undefined ? undefined : Number(process.env.RATIO)
const simulationOnly = process.env.SIMULATION_ONLY === "1"
const waitReady = process.env.WAIT_READY === "1"
const gpuTiming = process.env.PROFILE_GPU === "1"
const warmupMs = Number(process.env.PROFILE_WARMUP_MS || 6000)
const durationMs = Number(process.env.PROFILE_DURATION_MS || 8000)
if ((ratio !== undefined && (!Number.isFinite(ratio) || ratio <= 0))
  || !Number.isFinite(warmupMs) || warmupMs < 0 || !Number.isFinite(durationMs) || durationMs <= 0) throw Error("Invalid profile settings")
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  headless: true
})
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: Number(process.env.DPR || 1) })
  const errors = []
  page.on("pageerror", error => { errors.push(error.message); console.error(error.message) })
  page.on("console", message => {
    if (message.type() === "error" && (message.text().includes("Shader Error") || message.text().includes("GL_INVALID"))) errors.push(message.text())
  })
  await page.route("**/perf-harness", route => route.fulfill({ contentType: "text/html", body:
    '<body style="margin:0"><rr0-scene style="display:block;width:1000px;height:600px"></rr0-scene>' }))
  await page.goto(`${origin}/perf-harness`)
  // Await module imports directly: a missing dependency must fail immediately,
  // rather than leave an inline module silent until the readiness timeout.
  await page.evaluate(async ({ root, recording, ratio, simulationOnly }) => {
    await import("/@vite/env")
    const { registerScene } = await import(root + "/component/SceneElement.ts")
    registerScene(); window.scene = document.querySelector("rr0-scene")
    if (ratio !== undefined) {
      scene.setAttribute("max-pixel-ratio", String(ratio))
      scene.sceneRenderer.holdPixelRatio(ratio)
    }
    if (simulationOnly) scene.sceneRenderer.setReferencesShown(false)
    await scene.loadFromSrc("/demo-data/" + recording + ".json")
  }, { root, recording, ratio, simulationOnly })
  if (simulationOnly) await page.evaluate(() => scene.sceneRenderer.setReferencesShown(false))
  if (waitReady) await page.waitForFunction(() => {
    const r = scene.sceneRenderer
    if (r.renderer.getContext().isContextLost()) throw Error("Context lost during profile preparation")
    return r.framesDrawn > 0 && r.sceneSettled() && !r.railwayPreparing
  }, undefined, { timeout: 90000 })
  await page.waitForTimeout(5000)
  await page.evaluate(() => scene.ufoElement.play())
  await page.waitForFunction(() => scene.ufoElement.currentTime > 0, undefined, { timeout: 90000 })
  await page.waitForTimeout(warmupMs)
  await page.evaluate(({ gpuTiming, simulationOnly }) => {
    window.started = performance.now()
    window.drawTimes = []
    window.states = {}
    window.ratios = {}
    window.startTime = scene.ufoElement.currentTime
    window.measure = { frames: 0, renders: 0, anchors: 0, anchorMs: 0 }
    window.renderSpans = []
    window.gpuQueries = []
    window.profileRecording = false
    const renderer = scene.sceneRenderer
    const gl = renderer.renderer.getContext()
    const timer = gpuTiming && gl.getExtension("EXT_disjoint_timer_query_webgl2")
    if (gpuTiming && !timer) throw Error("GPU timer unavailable")
    for (const [name, key] of [["renderOnce", "renders"], ["updateDecorAnchoring", "anchors"]]) {
      const original = renderer[name]
      renderer[name] = function (...args) {
        if (!window.profileRecording) return original.apply(this, args)
        const start = performance.now(), t = scene.ufoElement.currentTime
        if (simulationOnly && renderer.areReferencesShown) throw Error("Reference overlay enabled during profile")
        if (key === "renders") {
          drawTimes.push(start)
          const ratio = renderer.renderer.getPixelRatio()
          ratios[ratio] = (ratios[ratio] || 0) + 1
        }
        const query = timer && key === "renders" ? gl.createQuery() : undefined
        if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
        let result
        try { result = original.apply(this, args) }
        finally {
          if (query) { gl.endQuery(timer.TIME_ELAPSED_EXT); window.gpuQueries.push({ query, t }) }
          if (key === "renders") window.renderSpans.push({ t, start, cpuMs: performance.now() - start })
        }
        measure[key]++
        if (key === "anchors") measure.anchorMs += performance.now() - start
        return result
      }
    }
    const tick = () => {
      if (!window.profileRecording) return
      const state = scene.ufoElement.playbackState
      states[state] = (states[state] || 0) + 1
      measure.frames++
      requestAnimationFrame(tick)
    }
    window.profileTick = tick
  }, { gpuTiming, simulationOnly })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("Profiler.enable")
  await cdp.send("Profiler.start")
  // Starting the sampling profiler can itself pause the renderer. Keep that
  // instrument-startup cost outside the frame-interval measurement.
  await page.evaluate(() => {
    window.started = performance.now()
    window.startTime = scene.ufoElement.currentTime
    window.profileRecording = true
    requestAnimationFrame(window.profileTick)
  })
  await page.waitForTimeout(durationMs)
  const counters = await page.evaluate(() => {
    window.profileRecording = false
    const elapsedMs = performance.now() - started
    const gaps = drawTimes.slice(1).map((t, i) => t - drawTimes[i]).sort((a, b) => a - b)
    const percentile = p => gaps[Math.ceil(p * gaps.length) - 1] ?? null
    const renderer = scene.sceneRenderer
    const gl = renderer.renderer.getContext()
    if (gl.isContextLost()) throw Error("Context lost during profile")
    const debug = gl.getExtension("WEBGL_debug_renderer_info")
    return {
      ...measure, elapsedMs, rendersPerSecond: measure.renders * 1000 / elapsedMs,
      renderGapMs: { p50: percentile(.5), p95: percentile(.95), max: percentile(1) },
      gapsOver50Ms: gaps.filter(ms => ms > 50).length, states, ratios,
      startTime, endTime: scene.ufoElement.currentTime, dpr: devicePixelRatio,
      gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
      terrainLoaded: !!renderer.terrainMesh, programs: renderer.renderer.info.programs.length,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], referencesShown: renderer.areReferencesShown,
      decor: renderer.decorObjects.length, ways: renderer.roadWays?.ways.length, lines: renderer.railwaySystem?.count,
      renderSpans: window.renderSpans
    }
  })
  const { profile } = await cdp.send("Profiler.stop")
  const gpu = gpuTiming ? await page.evaluate(async () => {
    const gl = scene.sceneRenderer.renderer.getContext(), timer = gl.getExtension("EXT_disjoint_timer_query_webgl2"), rows = []
    const deadline = performance.now() + 15000
    try {
      for (const { query, t } of window.gpuQueries) {
        while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
          if (gl.isContextLost() || performance.now() > deadline) throw Error("GPU profile queries did not complete")
          await new Promise(resolve => setTimeout(resolve, 5))
        }
        rows.push({ t, gpuMs: gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6 })
      }
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) throw Error("Disjoint GPU profile")
      return { scope: "Elapsed GPU timer around renderOnce submissions, not exclusive busy time; other GPU work can affect scheduling", rows }
    } finally { for (const { query } of window.gpuQueries) gl.deleteQuery(query) }
  }) : undefined
  const nodes = new Map(profile.nodes.map(node => [node.id, node]))
  const selfMs = new Map()
  profile.samples.forEach((id, index) => {
    const { callFrame } = nodes.get(id)
    const key = `${callFrame.functionName} ${callFrame.url}:${callFrame.lineNumber + 1}`
    selfMs.set(key, (selfMs.get(key) || 0) + profile.timeDeltas[index] / 1000)
  })
  const report = { recording, root, settings: { ratio, simulationOnly, waitReady, gpuTiming, warmupMs, durationMs }, counters, gpu, errors, topSelfMs: [...selfMs].sort((a, b) => b[1] - a[1]).slice(0, 30) }
  await writeFile(`${output}.cpuprofile`, JSON.stringify(profile))
  await writeFile(`${output}.json`, JSON.stringify(report, null, 2))
  await page.screenshot({ path: `${output}.png` })
  console.log(JSON.stringify(report, null, 2))
  if (errors.length || !counters.renders || !Number.isFinite(counters.rendersPerSecond)
    || (gpu && gpu.rows.length !== counters.renders) || (ratio !== undefined && Object.keys(counters.ratios).some(value => Number(value) !== ratio))
    || (simulationOnly && counters.referencesShown)) process.exitCode = 1
} finally {
  await browser.close()
}
