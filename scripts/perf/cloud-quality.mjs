// With Vite running, check a real overcast in WebGL. See docs/performance.md.
// The poster, reference photo and other decks can all hide a broken cloud march.
// Read the low deck's own light and opacity before compositing any of them.
import { createRequire } from "node:module"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 675 } })
  for (const demo of ["observer-maffliers", "observer-wilcox"]) {
    await page.goto(origin + "/scripts/share-cards/capture.html?src=/demo-data/" + demo + ".json&t=8")
    await page.waitForFunction(() => {
      const scene = window.__stage?.scene
      return scene?.ufoElement.currentTime === 8000 && !scene.holding && scene.sceneRenderer.layeredClouds?.volumes.some(
        v => v.uniforms.coverage.value === 1 && v.picture.target)
    })

    const result = await page.evaluate(() => {
      const r = window.__stage.scene.sceneRenderer
      const deck = r.layeredClouds.volumes.find(v => v.uniforms.coverage.value === 1)
      // Fix camera and light. Vary wind and age independently, then rewind.
      const picture = (x, age) => {
        r.setCloudOffset({ x, z: 0 }, {}, age)
        deck.picture.draw(r.renderer, r.camera)
        const target = deck.picture.target
        const { width, height } = target
        const pixels = new Uint16Array(width * height * 4)
        r.renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels)
        const rgba = new Float16Array(pixels.buffer)
        const light = []
        let holes = 0, rows = 0, contrast = 0
        for (let y = 0; y < height; y++) {
          const elevation = Math.asin(r.directionAt(0, 2 * (y + 0.5) / height - 1).y) * 180 / Math.PI
          if (elevation < 2 || elevation > 10) continue
          rows++
          // Within each row, so a vertical gradient cannot pass for cloud relief.
          let sum = 0, squares = 0, count = 0
          for (let i = 0; i < width; i += 4) {
            const at = (y * width + i) * 4
            const alpha = rgba[at + 3]
            if (!alpha) holes++
            const value = (0.2126 * rgba[at] + 0.7152 * rgba[at + 1] + 0.0722 * rgba[at + 2]) / (alpha || 1)
            light.push(value)
            sum += value
            squares += value * value
            count++
          }
          contrast += Math.sqrt(Math.max(0, count * squares / (sum * sum) - 1))
        }
        return { light, rows, holes, contrast: contrast / rows }
      }
      const { light, ...stats } = picture(0, 0)
      const total = light.reduce((a, b) => a + b, 0)
      const change = other => light.reduce((sum, value, i) => sum + Math.abs(value - other.light[i]), 0) / total
      return { ...stats, step: change(picture(0.1, 1 / 60)), wind: change(picture(150, 0)),
        evolution: change(picture(0, 120)), rewind: change(picture(0, 0)) }
    })
    console.log(demo, result)
    if (result.rows < 10 || result.holes || !(result.contrast > 0.03 && result.step < 0.01
      && result.wind > 0.02 && result.evolution > 0.02 && result.rewind === 0)) {
      process.exitCode = 1
    }
  }
} finally {
  await browser.close()
}
