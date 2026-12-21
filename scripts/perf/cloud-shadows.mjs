// With Vite running, compare linear irradiance on Lambert receivers to a
// CPU integral independent of the shadow map. See cloud-transmission.mjs.
import { createRequire } from "node:module"
import assert from "node:assert/strict"
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const origin = process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173"
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", e => errors.push(e.message))
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("404")) errors.push(m.text()) })
  await page.route("**/shadow-harness", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto(origin + "/shadow-harness")
  const rows = await page.evaluate(async () => {
    await import("/@vite/env")
    const T = await import("/node_modules/three/build/three.module.js")
    const { SceneRenderer } = await import("/src/render3d/SceneRenderer.ts")
    const { LayeredCloudSystem } = await import("/src/render3d/LayeredCloudSystem.ts")
    const { DEFAULT_WEATHER } = await import("/src/engine/model/Weather.ts")
    const { cloudRayInterval, VolumetricCloudLayer } = await import("/src/render3d/VolumetricClouds.ts")
    const r = new SceneRenderer(document.createElement("canvas"))
    const { renderer } = r
    const scene = new T.Scene()
    const { CLOUD_EARTH_RADIUS_M: R } = await import("/src/render3d/VolumetricClouds.ts")
    const { CloudField } = await import("/src/render3d/CloudSystem.ts")
    const { DiscTransmission } = await import("/src/render3d/DiscTransmission.ts")
    scene.fog = r.aerialFog()
    scene.fog.near = scene.fog.far = 0
    const light = r.celestialLight
    const floor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial())
    floor.rotation.x = -Math.PI / 2
    const sky = new T.AmbientLight(0xffffff, Math.PI / 8)
    const flash = new T.DirectionalLight(0xffffff, Math.PI / 4)
    scene.add(floor, light, light.target, sky, flash)
    const camera = new T.OrthographicCamera(-0.2, 0.2, 0.2, -0.2, 0.1, 10)
    camera.rotation.x = -Math.PI / 2
    const target = new T.WebGLRenderTarget(1, 1, { type: T.FloatType })
    renderer.setRenderTarget(target)
    const pixel = new Float32Array(4)
    const read = (x, y, z) => {
      floor.position.copy(r.camera.position).add(new T.Vector3(x, y, z))
      camera.position.copy(floor.position)
      camera.position.y += 1
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel)
      return pixel[0] - 0.375 // leave sky and the other directional light alone
    }
    const rows = []
    const water = { id: "low", type: "cumulus", baseM: 1000, thicknessM: 650, coverage: 0.5, sizeM: 1400, density: 1 }
    const ice = { ...water, id: "ice", type: "cirrus", baseM: 8000, density: 0.35 }
    const isolated = { ...water, coverage: 0, instances: [
      { id: "mass", eastM: 0, northM: 0, widthM: 520, depthM: 520, baseM: 1000, thicknessM: 650, rotationDeg: 0, density: 2 }
    ] }
    const coordinate = i => 450 * (i / 48) * (1 + 3 * Math.abs(i / 48))
    const reference = new DiscTransmission()
    for (const [mode, decks, altitude, wind] of [
      ["volume", [water], 90, 0], ["volume", [water], 90, 300],
      ["volume", [water, ice], 35, 75], ["surface", [water, ice], 45, 50],
      ["volume", [{ ...water, coverage: 1 }], 60, 0], ["volume", [], 90, 0],
      ["volume", [isolated], 90, 0], ["volume", [isolated], 90, 300],
      ["volume", [ice], 40, 0], ["volume", [ice], 40, 1]
    ]) {
      const clouds = r.layeredClouds = new LayeredCloudSystem(new T.Group(), 700, mode)
      clouds.update({ ...DEFAULT_WEATHER, cloudLayers: decks }, 1.6)
      clouds.setOffsets({ x: wind, z: 0 }, {})
      const a = altitude * Math.PI / 180
      const sun = new T.Vector3(Math.cos(a), Math.sin(a), 0)
      const disc = r.shadowSource = decks[0] === isolated ? r.lunarTransmission : r.solarTransmission
      const eye = disc.update(sun, 0.00465, ray => clouds.transmissionAt(ray))
      light.position.copy(sun)
      light.target.position.setScalar(0)
      light.color.setScalar(1)
      light.intensity = eye * Math.PI / sun.y
      // Exercise Three's stable ordering with another shadow caster.
      flash.castShadow = decks[0] === ice
      flash.shadow.mapSize.set(16, 16)
      light.castShadow = decks[0] === water
      light.shadow.mapSize.set(16, 16)
      r.clearBeam.setScalar(Math.PI / sun.y)
      r.shadowsDirty = true
      const frame = renderer.info.render.frame
      r.prepareCloudShadows()
      const prepared = renderer.info.render.frame
      if (decks[0] === ice && wind === 1 && prepared !== frame) throw Error("Translated sheet was recomputed")
      r.prepareCloudShadows()
      if (renderer.info.render.frame !== prepared) throw Error("Map was recomputed for the second viewpoint")
      if (renderer.getRenderTarget() !== target) throw Error("Render target changed")
      const layers = clouds.shadowLayers
      function expected(x, z) {
        return reference.update(sun, 0.00465, ray => {
          let through = 1
          for (const layer of layers) {
            if (layer instanceof VolumetricCloudLayer) {
              const u = layer.uniforms
              const d = Math.hypot(R + u.eyeM.value, x, z)
              const dy = ((R + u.eyeM.value) * ray.y + x * ray.x + z * ray.z) / d
              const [start, end] = cloudRayInterval(dy, d - R, u.baseM.value, u.thicknessM.value, u.seaM.value)
              const ds = (end - start) / 512
              let tau = 0
              const p = new T.Vector3()
              for (let i = 0; i < 512; i++) {
                p.copy(ray).multiplyScalar(start + (i + 0.5) * ds)
                p.x += x
                p.z += z
                tau += layer.densityAt(p) * ds * VolumetricCloudLayer.EXTINCTION
              }
              through *= Math.exp(-tau)
            } else {
              const offset = layer.fieldOffset.value.clone()
              offset.x += x * layer.fieldScale.value
              offset.z += z * layer.fieldScale.value
              through *= CloudField.transmissionAt(ray, { ...layer, fieldOffset: { value: offset } }, 700)
            }
          }
          return through
        })
      }
      const samples = []
      let err = 0, parallax = 0, between = 0
      for (let i = -36; i <= 36; i += 2) {
        const x = coordinate(i), z = coordinate(i / 2)
        const actual = read(x, 0, z)
        samples.push(actual)
        err = Math.max(err, Math.abs(actual - expected(x, z)))
        parallax = Math.max(parallax, Math.abs(actual - read(x + 25 * sun.x / sun.y, 25, z)))
        const mid = (x + coordinate(i + 1)) / 2
        between += Math.abs(read(mid, 0, z) - expected(mid, z))
      }
      if (Math.abs(read(2000, 0, 0) - eye) > 0.001) throw Error("Unexpected light outside the map")
      if (decks[0] === isolated && !wind) {
        if (Math.abs(read(600, 1200, 0) - eye) > 0.001) throw Error("Projected into a cloud")
        r.shadowSource = undefined
        r.shadowsDirty = true
        r.prepareCloudShadows()
        if (Math.abs(read(600, 0, 0) - eye) > 0.001) throw Error("Stale map after removing the source")
      }
      rows.push({ mode, decks: decks.length, altitude, wind, eye, origin: samples[18],
        min: Math.min(...samples), max: Math.max(...samples), err, parallax, between: between / samples.length })
      clouds.dispose()
    }
    return rows
  })
  console.table(rows)
  assert.deepEqual(errors, [])
  for (const row of rows) {
    assert.ok(Math.abs(row.origin - row.eye) < 0.01)
    assert.ok(row.err < 0.015 && row.parallax < 0.001 && row.between < 0.03)
  }
  assert.ok(rows[6].max > 0.999 && rows[6].origin < 0.01)
  assert.ok(rows[7].origin > 0.999 && rows[7].min < 0.01)
  assert.ok(rows[4].max < 0.01 && rows[5].min > 0.999)
} finally {
  await browser.close()
}
