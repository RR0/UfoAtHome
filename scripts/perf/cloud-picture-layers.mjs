// GPU regression check against Vite: PLAYWRIGHT_MODULE, CHROME_PATH, PROFILE_ORIGIN, OUT_FILE.
import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => {
    if (message.type() === "error" && /Shader Error|GL_INVALID/.test(message.text())) errors.push(message.text())
  })
  await page.route("**/layer-check", route => route.fulfill({ contentType: "text/html", body: "<body></body>" }))
  await page.goto((process.env.PROFILE_ORIGIN || "http://127.0.0.1:5173") + "/layer-check")
  const result = await page.evaluate(async root => {
    await import("/@vite/env")
    const T = await import("/scripts/perf/render-test-three.mjs")
    const { CloudPicture } = await import(root + "/render3d/VolumetricClouds.ts")
    const { DepthBuffer } = await import(root + "/render3d/DepthBuffer.ts")
    const renderer = new T.WebGLRenderer({ reversedDepthBuffer: true })
    renderer.setSize(32, 32)
    renderer.autoClear = false
    DepthBuffer.configure(renderer)
    const vertexShader = "void main(){gl_Position=vec4(position.xy,0.,1.);}"
    const shell = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: {
        pictureView: { value: new T.Vector4() }, cloudPicture: { value: null }, cloudDepth: { value: null }
      }, vertexShader, fragmentShader: "void main(){gl_FragColor=vec4(0.);}"
    }))
    shell.updateMatrixWorld()
    const picture = new CloudPicture(shell, new T.ShaderMaterial({
      uniforms: {}, vertexShader, fragmentShader: "void main(){gl_FragColor=vec4(.2,.3,.4,.75);}"
    }))
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    // The engine configures the camera before invoking a shell’s onBeforeRender hook.
    DepthBuffer.camera(camera, renderer.capabilities.reversedDepthBuffer)
    const rows = []
    for (const [layer, force] of [[0, true], [7, false], [7, true], [31, true], [0, true]]) {
      camera.layers.set(layer)
      if (force) picture.forget()
      renderer.info.reset()
      picture.draw(renderer, camera)
      const output = new Uint16Array(4)
      renderer.readRenderTargetPixels(picture.target, 0, 0, 1, 1, output)
      rows.push({ layer, force, calls: renderer.info.render.calls, alpha: T.DataUtils.fromHalfFloat(output[3]) })
    }
    const error = renderer.getContext().getError()
    picture.dispose()
    shell.material.dispose()
    shell.geometry.dispose()
    renderer.dispose()
    return { rows, error }
  }, process.env.SOURCE_ROOT || "/src")
  if (errors.length || result.error || result.rows.some(row => row.alpha !== 0.75 || row.calls !== (row.force ? 1 : 0))) {
    throw Error("Cloud picture layer regression: " + JSON.stringify({ ...result, errors }))
  }
  if (process.env.OUT_FILE) await writeFile(process.env.OUT_FILE, JSON.stringify(result, null, 2) + "\n")
  console.log(JSON.stringify(result))
} finally {
  await browser.close()
}
