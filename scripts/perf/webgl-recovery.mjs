// Serve dist-site and set PLAYWRIGHT_MODULE as in page-load.mjs. Use an isolated browser.
//   node scripts/perf/webgl-recovery.mjs http://127.0.0.1:5181
import { createRequire } from "node:module"
import assert from "node:assert/strict"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.argv[2] || "http://127.0.0.1:5181"
// Do not opt in to software WebGL. CHROME_CHANNEL=chrome tests the installed stable build.
const browser = await chromium.launch({ headless: false, channel: process.env.CHROME_CHANNEL,
  chromiumSandbox: true, ignoreDefaultArgs: ["--enable-unsafe-swiftshader"] })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 840 }, deviceScaleFactor: 1.5 })
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (/INVALID_|Shader Error|Error creating WebGL|context could not be created/i.test(message.text())) errors.push(message.text())
  })
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith(".mp4")) errors.push(request.url())
  })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    window.refuse = true
    HTMLCanvasElement.prototype.getContext = function(name, ...args) {
      return window.refuse && name === "webgl2" ? null : original.call(this, name, ...args)
    }
  })
  const stage = page.locator("#player-stage")
  for (const recording of ["sky-test-clouds", "sky-test-crepuscular-rays"]) {
    const file = new URL("/demo-data/" + recording + ".json", origin)
    await page.goto(origin + "/play/index_fr.html?file=" + encodeURIComponent(file.href))
    await page.locator("#player-status").filter({ hasText: "WebGL 2" }).waitFor()
    await page.evaluate(() => { window.refuse = false })
    await page.locator("#player-url-form button").click()
    await page.waitForFunction(() => document.getElementById("player-stage")?.scene?.ufoElement.currentTime > 1500)
    for (const paused of [false, true]) {
      await stage.evaluate(({ scene }, pause) => {
        if (pause) scene.ufoElement.pause()
        const gl = scene.sceneRenderer.renderer.getContext()
        if (gl.getError()) throw Error("WebGL error before loss")
        window.loss = gl.getExtension("WEBGL_lose_context")
        window.loss.loseContext()
      }, paused)
      await page.locator("#player-status").filter({ hasText: "interrompu" }).waitFor()
      const time = await stage.evaluate(({ scene }) => scene.ufoElement.currentTime)
      // Keep the context unavailable across several playback ticks.
      await page.waitForTimeout(350)
      assert.equal(await stage.evaluate(({ scene }) => scene.ufoElement.currentTime), time)
      await page.evaluate(() => window.loss.restoreContext())
      await page.waitForFunction(([paused, time]) => {
        const { scene } = document.getElementById("player-stage")
        return !scene.holding && !scene.sceneRenderer.contextReleased && (paused || scene.ufoElement.currentTime > time + 600)
      }, [paused, time])
      const state = await stage.evaluate(({ scene }) => {
        const r = scene.sceneRenderer
        return { time: scene.ufoElement.currentTime, gl: r.renderer.getContext().getError(),
          shafts: !!r.shafts, volumes: r.layeredClouds?.volumes.length, terrain: !!r.terrainMesh }
      })
      console.log(recording, { paused, ...state })
      if (paused) assert.equal(state.time, time)
      assert.equal(state.gl, 0)
      assert(state.shafts && state.terrain)
      if (recording === "sky-test-clouds") assert.equal(state.volumes, 2)
      assert.deepEqual(errors.slice(0, 5), [])
    }
  }
} finally {
  await browser.close()
}
