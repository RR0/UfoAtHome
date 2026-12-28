import { createRequire } from "node:module"
import { setTimeout as wait } from "node:timers/promises"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5181"
const loops = Number(process.env.LOOPS || 2)
const dwell = Number(process.env.DWELL || 450)
if (!Number.isInteger(loops) || loops < 1 || !(dwell > 0)) throw new Error("Invalid LOOPS or DWELL")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: false })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 910 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block"
  })
  const cdp = await page.context().newCDPSession(page)
  page.on("pageerror", error => { console.error(error.message); process.exitCode = 1 })
  await page.addInitScript(() => {
    // Count handles still live after explicit disposal AND collection, without keeping any alive.
    const gl = WebGL2RenderingContext.prototype
    const resources = {}
    for (const kind of ["Texture", "Buffer", "Program", "Framebuffer", "Renderbuffer", "VertexArray"]) {
      const make = "create" + kind, drop = "delete" + kind
      const create = gl[make], dispose = gl[drop]
      const refs = new WeakMap(), live = new Set()
      gl[make] = function (...args) {
        const handle = create.apply(this, args)
        if (handle) {
          const ref = new WeakRef(handle)
          refs.set(handle, ref)
          live.add(ref)
        }
        return handle
      }
      gl[drop] = function (handle) {
        live.delete(refs.get(handle))
        return dispose.call(this, handle)
      }
      resources[kind] = () => {
        for (const ref of live) if (!ref.deref()) live.delete(ref)
        return live.size
      }
    }
    const players = [], sightings = []
    window.readScene = () => {
      const stage = document.getElementById("hero-stage")
      const ufo = stage.scene.ufoElement, renderer = stage.scene.sceneRenderer
      players.push(new WeakRef(ufo.player))
      sightings.push(new WeakRef(ufo.sighting))
      return {
        title: document.getElementById("hero-title").textContent, time: Math.round(ufo.currentTime),
        terrain: !!renderer.terrainMesh, ratio: renderer.renderer.getPixelRatio(),
        players: players.filter(ref => ref.deref()).length, sightings: sightings.filter(ref => ref.deref()).length,
        decor: renderer.loadedDecorModels.size, models: renderer.bodySystem.models.size,
        gl: Object.fromEntries(Object.entries(resources).map(([name, count]) => [name, count()]))
      }
    }
  })
  await page.goto(origin + "/index_fr.html", { waitUntil: "domcontentloaded" })
  await page.mouse.move(1, 1)
  await page.waitForFunction(() => document.getElementById("hero-stage")?.scene?.ufoElement)
  const count = await page.evaluate(() => {
    const stage = document.getElementById("hero-stage")
    stage.scene.setAttribute("max-pixel-ratio", "1.5")
    stage.scene.sceneRenderer.holdPixelRatio(1.5)
    const preload = stage.preloadFromSrc.bind(stage)
    window.requests = 0
    stage.preloadFromSrc = (...args) => { window.requests++; return preload(...args) }
    return document.getElementById("hero-picker").options.length
  })
  if (!count) throw new Error("Empty carousel")
  const mib = bytes => Math.round(bytes / 1048576 * 10) / 10
  // Include the return to the first slide after the last lap, with the same preload.
  for (let i = 0; i <= count * loops; i++) {
    const index = i % count
    if (i) await page.evaluate(index => {
      const picker = document.getElementById("hero-picker")
      picker.selectedIndex = index
      picker.dispatchEvent(new Event("change"))
    }, index)
    await page.waitForFunction(index => {
      const stage = document.getElementById("hero-stage")
      return document.getElementById("hero-picker").selectedIndex === index
        && stage.scene.ufoElement.playbackState === "playing" && stage.scene.shadowRoot.getElementById("scene-loader").hidden
    }, index, { timeout: 60000 })
    await wait(dwell)
    const preloads = await page.evaluate(index => {
      if (document.getElementById("hero-picker").selectedIndex !== index) throw new Error("Preview advanced before measurement")
      document.getElementById("hero-stage").scene.ufoElement.pause()
      const requests = window.requests
      window.requests = 0
      return requests
    }, index)
    await cdp.send("HeapProfiler.collectGarbage")
    await wait(50)
    await cdp.send("HeapProfiler.collectGarbage")
    const mem = await cdp.send("Runtime.getHeapUsage")
    const scene = await page.evaluate(() => window.readScene())
    console.log(JSON.stringify({ lap: Math.floor(i / count), index, preloads, heapMiB: mib(mem.usedSize),
      backingMiB: mib(mem.backingStorageSize), ...scene }))
    if (preloads !== 1 || scene.players > 1 || scene.sightings > 1) process.exitCode = 1
  }
} finally {
  await browser.close()
}
