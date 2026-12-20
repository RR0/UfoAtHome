// Run with node --import tsx scripts/perf/peripheral-quality.mjs and the Playwright setup of playback.mjs.
// Measure the actual shader on sinusoidal stripes at fixation and 48° off axis, before tone mapping.
// The bounds catch a fixed, subpixel blur or lost central detail. They are not clinical thresholds.
import { createRequire } from "node:module"
import assert from "node:assert/strict"
import { PeripheralVisionPass } from "../../src/render3d/PeripheralVisionPass.ts"
import { PictureMapping } from "../../src/render3d/PictureMapping.ts"

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright")
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
try {
  const page = await browser.newPage()
  const result = await page.evaluate(({ shader, tanHalf }) => {
    const canvas = document.createElement("canvas")
    const width = canvas.width = 1920
    const height = canvas.height = 1080
    const pixelsPerDegree = height / 60
    const gl = canvas.getContext("webgl2", { antialias: false })
    const program = gl.createProgram()
    function compile(type, source) {
      const stage = gl.createShader(type)
      gl.shaderSource(stage, "#version 300 es\n" + source)
      gl.compileShader(stage)
      if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage))
      gl.attachShader(program, stage)
    }
    compile(gl.VERTEX_SHADER, `
      void main() {
        gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
      }
    `)
    compile(gl.FRAGMENT_SHADER, `
      precision highp float;
      #define texture2D texture
      uniform sampler2D stripes;
      uniform float uRodShare, uHasOverlay, tanHalf;
      out vec4 colour;
      ${shader}
      void main() {
        vec2 ndc = gl_FragCoord.xy / vec2(960., 540.) - 1.;
        vec3 ray = pictureDirection(ndc, radians(30.), 16./9., 0.);
        vec2 uv = 0.5 + 0.5 * ray.xy / (-ray.z * vec2(16./9., 1.) * tanHalf);
        vec3 scene = texture(stripes, uv).rgb;
        vec4 overlay = vec4(0.);
        if (uVisualPower > 0.) peripheralVision(ray, uv, stripes, stripes, scene, overlay);
        colour = vec4(scene, 1.);
      }
    `)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.uniform1f(gl.getUniformLocation(program, "tanHalf"), tanHalf)
    gl.uniform3f(gl.getUniformLocation(program, "uGaze"), 0, 0, -1)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    // Four degrees contain a whole number of periods at both frequencies. Measure the fundamental
    // instead of peak to trough, which also counts aliases and depends on the phase of the stripes.
    function contrast(freq, angle) {
      const n = 4 * pixelsPerDegree
      const samples = new Uint8Array(n * 4)
      gl.readPixels(width / 2 + angle * pixelsPerDegree - n / 2, height / 2, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, samples)
      let real = 0, imaginary = 0, total = 0
      for (let i = 0; i < n; i++) {
        const phase = 2 * Math.PI * i * freq / pixelsPerDegree
        const value = samples[i * 4]
        real += value * Math.cos(phase)
        imaginary += value * Math.sin(phase)
        total += value
      }
      return 2 * Math.hypot(real, imaginary) / total
    }

    return [1.5, 4.5].map(freq => {
      // The source is rectilinear, before the eye resamples it into an equidistant picture.
      const bytes = new Uint8Array(width * 4)
      for (let x = 0; x < width; x++) {
        const angle = Math.atan((x + 0.5 - width / 2) * 2 * tanHalf / height) * 180 / Math.PI
        const v = Math.round(127.5 * (1 + 0.4 * Math.cos(angle * freq * 2 * Math.PI)))
        bytes.set([v, v, v, 255], 4 * x)
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
      const [objective, eye] = [0, 1].map(power => {
        gl.uniform1f(gl.getUniformLocation(program, "uVisualPower"), power)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        return { centre: contrast(freq, 0), edge: contrast(freq, 48) }
      })
      return { freq, centre: eye.centre / objective.centre, edge: eye.edge / objective.edge }
    })
  }, {
    shader: PictureMapping.GLSL + PeripheralVisionPass.GLSL,
    tanHalf: PictureMapping.sourceTanHalfY("equidistant", 60, 16 / 9)
  })
  console.table(result)
  for (const row of result) assert.ok(Math.abs(row.centre - 1) < 0.02, "Lost detail at fixation")
  assert.ok(result[0].edge > 0.2, "Lost coarse structure at 48 degrees")
  assert.ok(result[1].edge < 0.15, "Resolved four-pixel stripes at 48 degrees")
} finally {
  await browser.close()
}
