// Same-world HDR equality before/after road preparation. ROOTS, DEMOS, AT_MS,
// PROFILE_ORIGIN, PLAYWRIGHT_MODULE, CHROME_PATH, OUT_FILE are optional.
// This tests state isolation, not startup speed. Cached probe inputs stay identical;
// mirrors render the current frozen pose in both pictures, without their screen timer.
import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const results = []
try {
  for (const root of (process.env.ROOTS || "/src").split(",")) {
    for (const demo of (process.env.DEMOS || "observer-maffliers,observer-silly-le-long").split(",")) {
      for (const time of (process.env.AT_MS || "0,8000,16000").split(",").map(Number)) {
        const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 })
        const errors = []
        page.on("pageerror", error => errors.push(error.message))
        page.on("console", message => {
          if (message.type() === "error" && /Shader Error|GL_INVALID/.test(message.text())) errors.push(message.text())
        })
        await page.route("**/road-image-check", route => route.fulfill({ contentType: "text/html",
          body: '<rr0-scene style="display:block;width:1000px;height:600px"></rr0-scene>' }))
        await page.goto((process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173") + "/road-image-check")
        await page.evaluate(async ({ root, demo, time }) => {
          await import("/@vite/env")
          const { registerScene } = await import(root + "/component/SceneElement.ts")
          registerScene()
          const scene = window.scene = document.querySelector("rr0-scene"), r = scene.sceneRenderer
          scene.setAttribute("max-pixel-ratio", "1.5")
          r.holdPixelRatio(1.5)
          await scene.loadFromSrc("/demo-data/" + demo + ".json")
          r.setReferencesShown(false)
          scene.ufoElement.currentTime = time
        }, { root, demo, time })
        await page.waitForFunction(() => {
          const r = window.scene.sceneRenderer
          return r.framesDrawn > 0 && r.sceneSettled() && !r.railwayPreparing
        }, undefined, { timeout: 90000 })
        const result = await page.evaluate(async () => {
          const r = window.scene.sceneRenderer
          r.suspend()
          const T = await import("/scripts/perf/render-test-three.mjs")
          const { RoadPreparation } = await import("/src/render3d/RoadPreparation.ts")
          const mirror = r.mirrors.render
          r.mirrors.render = function(renderer, scene, camera, layers, _onScreen, batch) {
            return mirror.call(this, renderer, scene, camera, layers, false, batch)
          }
          const snapshot = async () => {
            for (let i = 0; i < 4; i++) r.renderOnce()
            const target = r.equidistantPass?.target
            if (!target) throw Error("Missing actual 3D source target")
            const pixels = new Uint16Array(target.width * target.height * 4)
            r.renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels)
            const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", pixels.buffer))
            return { width: target.width, height: target.height, samples: target.samples, type: target.texture.type,
              digest: Array.from(digest, x => x.toString(16).padStart(2, "0")).join(""),
              nonzero: pixels.some((x, i) => i % 4 !== 3 && x !== 0), glError: r.renderer.getContext().getError() }
          }
          const before = await snapshot()
          // Recreate initial shadow readiness using childless light copies. The real
          // world's lights and shadow maps are never edited or disposed by this fixture.
          const subject = new T.Scene()
          subject.fog = r.scene.fog; subject.environment = r.scene.environment
          subject.matrixWorldAutoUpdate = false
          r.scene.traverseVisible(object => {
            if (!object.isLight) return
            const source = Object.create(object); source.children = []
            if (object.target) { source.target = Object.create(object.target); source.target.children = [] }
            const light = source.clone(false)
            light.matrixWorld.copy(object.matrixWorld)
            if (light.target) light.target.matrixWorld.copy(object.target.matrixWorld)
            if (light.shadow) light.shadow.map = null
            subject.children.push(light)
          })
          let preparationDraws = 0
          const render = r.renderer.render
          r.renderer.render = function(scene, camera) {
            if (scene.name === "road program preparation") preparationDraws++
            return render.call(this, scene, camera)
          }
          const owner = new RoadPreparation(r.renderer, subject, r.camera, r.roadSystem.group, new WeakMap(), [4, 0])
          const materials = new Set()
          r.roadSystem.group.traverseVisible(object => {
            if (object.isMesh && !Array.isArray(object.material)) materials.add(object.material)
          })
          for (const material of materials) {
            for (const program of r.renderer.properties.get(material).programs?.values() ?? []) owner.prepare(material, program)
          }
          const after = await snapshot()
          return { before, after, preparationDraws, unchanged: before.digest === after.digest }
        })
        results.push({ root, demo, time, ...result, errors })
        await page.close()
      }
    }
  }
  if (process.env.OUT_FILE) await writeFile(process.env.OUT_FILE, JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results))
  if (results.some(row => !row.unchanged || !row.preparationDraws || row.errors.length
    || !row.before.nonzero || !row.after.nonzero || row.before.glError || row.after.glError)) process.exitCode = 1
} finally { await browser.close() }
