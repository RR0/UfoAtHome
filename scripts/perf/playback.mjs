// Run sequentially against Vite. ROOTS can name several source trees served by the same server.
// Set SIMULATION_ONLY=1 to hide registered photo and video overlays for the whole measurement.
// Example: ROOTS=/perf-out/before/src,/src DPR=2 RATIO=1.5 RUNS=3 node scripts/perf/playback.mjs observer-socorro
import { createRequire } from "node:module"
import {mkdtempSync,writeFileSync,rmSync} from "node:fs"
import {basename} from "node:path"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const historyTrial = process.env.ATMOSPHERE_HISTORY_TRIAL || ""
const historyRoot = process.env.ATMOSPHERE_HISTORY_ROOT || "/src"
if (!["", "depth", "temporal"].includes(historyTrial)) throw Error("Invalid ATMOSPHERE_HISTORY_TRIAL")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const roots = (process.env.ROOTS || "/src").split(",")
if (historyTrial && !roots.includes(historyRoot)) throw Error("ATMOSPHERE_HISTORY_ROOT must be one of ROOTS")
const demos = process.argv.slice(2)
const width = Number(process.env.SCENE_WIDTH || 1000)
const height = Number(process.env.SCENE_HEIGHT || 600)
if (![width, height].every(n => Number.isSafeInteger(n) && n > 0)) throw Error("Invalid scene dimensions")
const dpr = Number(process.env.DPR || 2)
const ratio = Number(process.env.RATIO || 1.5)
const seconds = Number(process.env.SECONDS_PLAYED || 15)
const startMs = Number(process.env.START_MS || 0)
const simulationOnly = process.env.SIMULATION_ONLY === "1"
const runs = Number(process.env.RUNS || 1)
// Diagnostic equal workload: keep the point-source mask active even if all points leave the view.
const forcePointMask = process.env.FORCE_POINT_MASK === "1"
// A unique identifier tests new fog shader sources without changing their calculations.
const fogShaderNonce = process.env.FOG_SHADER_NONCE || ""
if (fogShaderNonce && !/^[a-zA-Z0-9_]+$/.test(fogShaderNonce)) throw Error("Invalid fog shader nonce")
const playButton = process.env.PLAY_BUTTON === "1"
const waitReady = playButton || process.env.WAIT_READY === "1"
const gpuReadyFence = process.env.GPU_READY_FENCE === "1"
if (gpuReadyFence && !waitReady) throw Error("GPU_READY_FENCE requires WAIT_READY=1 or PLAY_BUTTON=1")
if (!Number.isFinite(startMs) || startMs < 0) throw Error("Invalid START_MS")
if (startMs && !waitReady) throw Error("A positive START_MS requires WAIT_READY=1")
if (!demos.length || demos.some(name => !/^[a-z0-9-]+$/.test(name))) throw Error("Supply demo names without extensions")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
let harnessDirectory
try {
  if(process.env.LIVE_HARNESS==='1'){
    harnessDirectory=mkdtempSync('scripts/perf/.playback-harness-')
    writeFileSync(harnessDirectory+'/harness.html',`<!doctype html><link rel="icon" href="data:,"><body style="margin:0"><rr0-scene style="display:block;width:${width}px;height:${height}px"></rr0-scene></body>`)
  }
  for (let run = 1; run <= runs; run++) {
    for (const demo of demos) for (const root of run % 2 ? roots : [...roots].reverse()) {
      const page = await browser.newPage({ viewport: { width, height: Math.max(800, height) }, deviceScaleFactor: dpr })
      const errors = []
      const surveys = []
      page.on("response", response => {
        const name = new URL(response.url()).pathname.split("/").pop()
        if (/(^playback\.[a-f0-9]+|\.(roads|railways|decor))\.json$/.test(name)) surveys.push([name, response.status()])
      })
      page.on("pageerror", e => errors.push(e.message))
      let invalidOperations = 0
      page.on("console", m => {
        if (m.type() === "error" && m.text().includes("Shader Error")) errors.push(m.text())
        if (m.text().includes("GL_INVALID_OPERATION") && ++invalidOperations === 1) errors.push(m.text())
      })
      await page.route("**/perf-harness", route => route.fulfill({ contentType: "text/html", body:
        `<body style="margin:0"><rr0-scene style="display:block;width:${width}px;height:${height}px"></rr0-scene>` }))
      await page.goto(origin + (harnessDirectory?"/scripts/perf/"+basename(harnessDirectory)+"/harness.html":"/perf-harness"))
      await page.evaluate(async ({ root, demo, ratio, simulationOnly, waitReady, playButton, historyTrial, historyRoot, forcePointMask, fogShaderNonce }) => {
        await import("/@vite/env")
        if (fogShaderNonce) {
          const T = await import("/scripts/perf/render-test-three.mjs")
          const name = "aerialMeanDensity_cold_" + fogShaderNonce
          let pars = T.ShaderChunk.fog_pars_fragment
          Object.defineProperty(T.ShaderChunk, "fog_pars_fragment", {
            configurable: true, get: () => pars,
            set: value => { pars = value.replace(/\baerialMeanDensity\b/g, name) }
          })
          const audit = window.fogShaderAudit = { nonce: fogShaderNonce, renamed: 0, unrenamed: 0 }
          const shaderSource = WebGL2RenderingContext.prototype.shaderSource
          WebGL2RenderingContext.prototype.shaderSource = function(shader, source) {
            if (source.includes("float " + name + "(")) audit.renamed++
            if (/float aerialMeanDensity\(/.test(source)) audit.unrenamed++
            return shaderSource.call(this, shader, source)
          }
        }
        const { registerScene } = await import(root + "/component/SceneElement.ts")
        registerScene()
        const scene = window.scene = document.querySelector("rr0-scene")
        const r = scene.sceneRenderer
        if (historyTrial && root === historyRoot) {
          const { installAtmosphereHistoryTrial } = await import("/scripts/perf/install-atmosphere-history-trial.mjs")
          installAtmosphereHistoryTrial(r, historyTrial)
        }
        // Returning to a still uses the configured maximum; keep that at the measured ratio too.
        scene.setAttribute("max-pixel-ratio", String(ratio))
        r.holdPixelRatio(ratio)
        const gl = r.renderer.getContext()
        const extension = gl.getExtension("WEBGL_debug_renderer_info")
        const stats = window.stats = { gpu: extension && gl.getParameter(extension.UNMASKED_RENDERER_WEBGL),
          aerialVolumes:{draws:0,copies:0},roadPreparationDraws: 0, draws: [], stalls: [], compiles: [], fogShaderAudit: window.fogShaderAudit, start: performance.now() }
        const tables=r.scatteredSky?.tables
        if(tables){
          const draw=tables.draw,copy=r.renderer.copyFramebufferToTexture
          tables.draw=function(material,target){if(target===this.paths)stats.aerialVolumes.draws++;return draw.call(this,material,target)}
          r.renderer.copyFramebufferToTexture=function(destination,...args){if(destination===tables.savedAerial)stats.aerialVolumes.copies++;return copy.call(this,destination,...args)}
        }
        const renderScene = r.renderer.render
        r.renderer.render = function(subject, camera) {
          if (subject.name === "road program preparation") stats.roadPreparationDraws++
          return renderScene.call(this, subject, camera)
        }
        // The currentTime setter and play() can both do substantial work
        // before there are even two submissions to measure a gap between.
        gl.canvas.addEventListener("webglcontextlost", () => { stats.lost = true })
        const action = playButton ? "togglePlayPause" : "play"
        const play = scene.ufoElement[action]
        scene.ufoElement[action] = function(...args) {
          stats.aerialStart={...stats.aerialVolumes}
          stats.historyStart = r.atmosphereHistoryStats && { ...r.atmosphereHistoryStats }
          stats.playheadMs = this.currentTime
          stats.playMs = performance.now() - stats.start
          const result = play.apply(this, args)
          stats.visualStart = { posterHidden: scene.shadowRoot.querySelector("#scene-poster").hidden,
            referencesShown: r.areReferencesShown, canvasDisplay: getComputedStyle(r.renderer.domElement).display }
          if (!stats.visualStart.posterHidden || stats.visualStart.canvasDisplay === "none"
            || (simulationOnly && stats.visualStart.referencesShown)) throw Error("Playback 3D scene is covered")
          stats.playCallMs = performance.now() - stats.start - stats.playMs
          return result
        }
        let tick, previousEnd
        scene.ufoElement.addEventListener("timeupdate", () => { tick = performance.now() }, true)
        const map = scene.ufoElement.observerMapRenderer
        const markers = map.paintMarkers
        stats.markerMs = 0
        stats.markerFrames = 0
        map.paintMarkers = function(frame) {
          const start = performance.now()
          markers.call(this, frame)
          if (frame.markers.length && scene.ufoElement.currentTime > 0) {
            stats.markerMs += performance.now() - start
            stats.markerFrames++
          }
        }
        // An asynchronous pixel read can still block when the browser copies the result.
        // Index by wall-clock render interval. The playhead can already have
        // advanced when an earlier read completes or a new program is linked.
        const work = stats.work = {}
        const record = (kind, ms, bytes) => {
          if (stats.draws.length && scene.ufoElement.playbackState === "playing") {
            const events = work[stats.draws.length] ??= []
            events.push({ kind, ms, bytes })
          }
        }
        const mirrors = r.mirrors
        const reflect = mirrors.render
        mirrors.render = function(...args) {
          const previous = this.drawnAtMs
          const start = performance.now()
          const value = reflect.apply(this, args)
          if (this.drawnAtMs !== previous) record("mirror", performance.now() - start)
          return value
        }
        // The driver can block before the pixel transfer itself, even on an async read.
        const parameter = gl.getParameter
        gl.getParameter = function(name) {
          if (name !== gl.IMPLEMENTATION_COLOR_READ_TYPE) return parameter.call(this, name)
          const start = performance.now()
          const value = parameter.call(this, name)
          record("readType", performance.now() - start)
          return value
        }
        const read = gl.getBufferSubData
        stats.readbacks = []
        // Include fast copies as well. A slow transfer and time spent
        // waiting asynchronously for the fence are different quantities.
        stats.probeCopies = []
        const pixels = gl.readPixels
        // The format query used to precede readPixels. Include that time when comparing
        // delivery latency. A busy meter can ignore another request while the copy is pending.
        const measure = r.measureSurroundings
        let measuring, sent, requested, sentAtDraw
        // Observe the existing zero-timeout polls. An extra poll here would
        // change the very synchronisation we're timing. The queue retains
        // submitted fences until the next playback tick checks them.
        const retained = () => r.playbackQueue?.pending.length ?? 0
        let atRead, probeFence, polls, signaled
        const fence = gl.fenceSync
        gl.fenceSync = function(...args) {
          const value = fence.apply(this, args)
          if (sent !== undefined && !probeFence) probeFence = value
          return value
        }
        const wait = gl.clientWaitSync
        gl.clientWaitSync = function(sync, ...args) {
          const status = wait.call(this, sync, ...args)
          if (sync === probeFence) {
            polls++
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) signaled = performance.now()
          }
          return status
        }
        r.measureSurroundings = function(...args) {
          measuring = performance.now()
          try {
            return measure.apply(this, args)
          } finally {
            measuring = undefined
          }
        }
        gl.readPixels = function(...args) {
          if (args[2] === 3 && args[3] === 1 && args[5] === gl.FLOAT && typeof args[6] === "number") {
            sent = performance.now()
            sentAtDraw = stats.draws.length
            requested = measuring
            atRead = retained()
            polls = 0
            probeFence = signaled = undefined
          }
          return pixels.apply(this, args)
        }
        gl.getBufferSubData = function(...args) {
          const start = performance.now()
          const value = read.apply(this, args)
          const ms = performance.now() - start
          if (args[0] === gl.PIXEL_PACK_BUFFER) record("copy", ms, args[2].byteLength)
          if (sent !== undefined && args[0] === gl.PIXEL_PACK_BUFFER && args[2].byteLength === 48) {
            stats.probeCopies.push({ t: Math.round(scene.ufoElement.currentTime), waitMs: start - sent, ms,
              // The probe runs before renderOnce. One includes its own picture.
              drawsSinceRead: stats.draws.length - sentAtDraw,
              retainedAtRead: atRead, retainedAtCopy: retained(), polls,
              afterSignalMs: signaled === undefined ? undefined : start - signaled,
              measurementMs: requested === undefined ? undefined : start + ms - requested,
              playing: scene.ufoElement.playbackState === "playing" })
            sent = undefined
            probeFence = undefined
          }
          if (ms > 5) stats.readbacks.push({ t: Math.round(scene.ufoElement.currentTime), ms: Math.round(ms) })
          return value
        }
        const original = gl.getProgramInfoLog
        gl.getProgramInfoLog = function(program) {
          const start = performance.now()
          const value = original.call(this, program)
          const ms = performance.now() - start
          if (ms > 5) stats.stalls.push({ t: Math.round(scene.ufoElement.currentTime), ms: Math.round(ms),
            stack: new Error().stack.split("\n").slice(1, 16).map(s => s.trim().split(" (")[0]) })
          return value
        }
        const compile = r.compileOffThread
        r.compileOffThread = function(...args) {
          const start = performance.now()
          const pending = compile.apply(this, args)
          const finish = () => stats.compiles.push([Math.round(scene.ufoElement.currentTime), Math.round(performance.now() - start)])
          // An async wrapper would itself force an already-ready frame to wait.
          if (pending) pending.then(finish)
          else finish()
          return pending
        }
        let ground
        const seen = new WeakSet()
        stats.changes = []
        stats.preparations = []
        const render = r.renderOnce
        r.renderOnce = function(...args) {
          const now = performance.now()
          const t = scene.ufoElement.currentTime
          if (r.terrainMesh && ground !== r.terrainMesh) {
            if (ground) stats.changes.push(Math.round(t))
            ground = r.terrainMesh
          }
          if (r.ahead && !seen.has(r.ahead)) {
            seen.add(r.ahead)
            stats.preparations.push(Math.round(t))
          }
          if (simulationOnly && t > 0 && r.areReferencesShown) throw Error("Reference overlay enabled during playback")
          if (t <= 0 || scene.ufoElement.playbackState !== "playing") return render.apply(this, args)
          // A seek can submit its paused image just after play(). Time the first moving frame separately.
          if (t > stats.playheadMs) stats.playToAdvanceMs ??= now - stats.start - stats.playMs
          const draw = [t, now, tick, previousEnd]
          stats.draws.push(draw)
          const value = render.apply(this, args)
          previousEnd = performance.now()
          return value
        }
        await scene.loadFromSrc("/demo-data/" + demo + ".json")
        if (forcePointMask) {
          const untilMask = performance.now() + 90000
          while (!r.equidistantPass?.pointLayer) {
            if (performance.now() > untilMask) throw Error("Missing live point layer")
            await new Promise(resolve => setTimeout(resolve, 10))
          }
          const liveMask = r.equidistantPass.pointLayer
          const takePoints = liveMask.take
          liveMask.take = function(host) { takePoints.call(this, host); return true }
          liveMask.inView = () => true
          const drawMask = liveMask.drawOcclusion
          stats.maskCalls = 0
          stats.nativeMaskCalls = 0
          liveMask.drawOcclusion = function(...args) {
            stats.maskCalls++
            if (this.capturedOpaque) stats.nativeMaskCalls++
            return drawMask.apply(this, args)
          }
        }
        if (simulationOnly) r.setReferencesShown(false)
        if (!waitReady) scene.ufoElement.play()
      }, { root, demo, ratio, simulationOnly, waitReady, playButton, historyTrial, historyRoot, forcePointMask, fogShaderNonce })
      if (waitReady) {
        await page.waitForFunction(gpuReadyFence => {
          if (window.stats.lost) throw Error("WebGL context lost during preparation")
          const r = window.scene.sceneRenderer
          // A replacement railway can still be fitting the terrain long after
          // the first frame. Keep that wait in readyMs and time the frame too.
          if (r.framesDrawn > 0) window.stats.drawnMs ??= Math.round(performance.now() - window.stats.start)
          const ready = r.framesDrawn > 0 && r.sceneSettled() && !r.railwayPreparing
          if (ready && gpuReadyFence && !window.stats.gpuReadyMs) {
            // Include preparation already submitted to the GPU, without a blocking finish().
            const gl = r.renderer.getContext(), stats = window.stats
            if (!stats.readyFence) { stats.readyFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush() }
            const status = gl.clientWaitSync(stats.readyFence, 0, 0)
            if (status === gl.WAIT_FAILED) throw Error("GPU startup fence failed")
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(stats.readyFence); delete stats.readyFence
              stats.gpuReadyMs = Math.round(performance.now() - stats.start)
            }
          }
          return ready && (!gpuReadyFence || !!window.stats.gpuReadyMs)
        }, gpuReadyFence, { timeout: 90000 })
        await page.evaluate(({ start, playButton }) => {
          window.stats.readyMs = Math.round(performance.now() - window.stats.start)
          window.scene.ufoElement.currentTime = start
          if (!start && !playButton) window.scene.ufoElement.play()
        }, { start: startMs, playButton })
        if (startMs) {
          await page.waitForFunction(() => {
            if (window.stats.lost) throw Error("WebGL context lost during preparation")
            const r = window.scene.sceneRenderer
            return r.sceneSettled() && !r.railwayPreparing
          }, undefined, { timeout: 90000 })
          if (!playButton) await page.evaluate(() => window.scene.ufoElement.play())
        }
        if (playButton) {
          // Keep the controls visible throughout playback, including their backdrop blur.
          await page.evaluate(() => window.scene.showPoster(undefined))
          await page.mouse.move(width / 2, height / 2)
          await page.waitForTimeout(450)
          await page.locator("#play-pause").click({ delay: 90 })
        }
      }
      // The final tick is already stopped. A recording stretched to its
      // reported duration can end earlier on the keyframe clock.
      await page.waitForFunction(end => {
        if (window.stats.lost) throw Error("WebGL context lost during playback")
        const ufo = window.scene.ufoElement
        return window.stats.draws.at(-1)?.[0] >= end ||
          (window.stats.draws.length > 1 && ufo.playbackState === "stopped" && ufo.currentTime >= ufo.player.seekableDuration)
      }, startMs + seconds * 1000, { timeout: Math.max(150000, seconds * 1000 + 90000) })
      const result = await page.evaluate(() => {
        const { draws, start, work, ...data } = window.stats
        const r = window.scene.sceneRenderer
        const gaps = draws.slice(1).map(([, now], i) => now - draws[i][1]).sort((a,b) => a-b)
        const intervals = []
        const slowFrames = []
        const totals = {}
        for (let i = 1; i < draws.length; i++) {
          const t = draws[i][0]
          const startMs = Math.floor(t / 5000) * 5000
          if (intervals.at(-1)?.startMs !== startMs) intervals.push({ startMs, frames: 0, maxMs: 0, over50: 0 })
          const interval = intervals.at(-1)
          const gap = draws[i][1] - draws[i - 1][1]
          const events = work[i] ?? []
          for (const { kind, ms } of events) {
            const entry = totals[kind] ??= { count: 0, totalMs: 0, maxMs: 0 }
            entry.count++
            entry.totalMs += ms
            entry.maxMs = Math.max(entry.maxMs, ms)
          }
          if (gap > 1000 / 30) {
            // These wall-clock segments partition the gap. A tick can be
            // skipped, or several submissions can share the same tick.
            const [, , tick, end] = draws[i]
            const previousRenderMs = end - draws[i - 1][1]
            const beforeTickMs = tick >= end ? tick - end : undefined
            const tickToDrawMs = tick >= end ? draws[i][1] - tick : undefined
            slowFrames.push({ t: Math.round(t), gap, previousRenderMs, beforeTickMs, tickToDrawMs, events })
          }
          interval.frames++
          interval.maxMs = Math.max(interval.maxMs, Math.round(gap))
          if (gap > 50) interval.over50++
        }
        const gl = r.renderer.getContext()
        if (gl.isContextLost() || data.lost) throw Error("WebGL context lost during measurement")
        return { ...data, atmosphereHistory: r.atmosphereHistoryStats, referencesShown: r.areReferencesShown, playToDrawMs: draws[0][1] - start - data.playMs, intervals, totals, slowFrames, lastTimeMs: Math.round(draws.at(-1)[0]), decor: r.decorObjects.length, ways: r.roadWays?.ways.length, lines: r.railwaySystem?.count,
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          firstTimeMs: Math.round(draws[0][0]), terrain: !!r.terrainMesh, ratio: r.renderer.getPixelRatio(), firstMs: Math.round(draws[0][1] - start),
          gapCount: gaps.length, over25: gaps.filter(ms => ms > 25).length,
          fps: 1000 * gaps.length / (draws.at(-1)[1] - draws[0][1]), p95: gaps[Math.ceil(.95 * gaps.length)-1],
          p99: gaps[Math.ceil(.99 * gaps.length)-1], max: gaps.at(-1), over50: gaps.filter(x => x > 50).length, programs: r.renderer.info.programs.length }
      })
      if (forcePointMask && !result.maskCalls) throw Error("Vacuous forced-mask playback")
      if (fogShaderNonce && (!result.fogShaderAudit?.renamed || result.fogShaderAudit.unrenamed)) {
        throw Error("Fog shader control not applied: " + JSON.stringify(result.fogShaderAudit))
      }
      console.log(JSON.stringify({ run, demo, root, dpr, width, height, seconds, startMs, playButton, surveys, ...result, invalidOperations, errors }))
      if (errors.length || result.ratio !== ratio || !Number.isFinite(result.fps)) process.exitCode = 1
      await page.close()
    }
  }
} finally {
  try{await browser.close()}finally{if(harnessDirectory)rmSync(harnessDirectory,{recursive:true})}
}
