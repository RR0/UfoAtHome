import { FloatType, RGBAFormat, type WebGLRenderer, type WebGLRenderTarget } from "three"

/**
 * Read one measurement, possibly made up of several views. Every primary attachment is RGBA32F.
 * WebGL2 can read it as RGBA/FLOAT without asking the driver for its preferred format
 * (a possible synchronisation point in three). All views go into one pack buffer before yielding,
 * so later draws may immediately reuse their targets.
 */
export async function readPhotometry(renderer: WebGLRenderer, targets: readonly WebGLRenderTarget[]): Promise<Float32Array[]> {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const pack = gl.PIXEL_PACK_BUFFER
  const first = targets[0]
  if (!first || targets.some(t => t.width !== first.width || t.height !== first.height || t.samples ||
    t.texture.type !== FloatType || t.texture.format !== RGBAFormat)) {
    throw Error("Expected matching, single-sample primary RGBA32F photometry targets")
  }
  const length = first.width * first.height * 4
  const data = new Float32Array(length * targets.length)
  const previous = renderer.getRenderTarget()
  const face = renderer.getActiveCubeFace()
  const level = renderer.getActiveMipmapLevel()
  const buffer = gl.createBuffer()
  if (!buffer) throw Error("No photometry buffer")
  let fence: WebGLSync | null = null
  try {
    gl.bindBuffer(pack, buffer)
    try {
      gl.bufferData(pack, data.byteLength, gl.STREAM_READ)
      for (let i = 0; i < targets.length; i++) {
        renderer.setRenderTarget(targets[i])
        // Optional source-component MRTs retain native total radiance in attachment zero.
        if (targets[i].textures.length > 1) gl.readBuffer(gl.COLOR_ATTACHMENT0)
        gl.readPixels(0, 0, first.width, first.height, gl.RGBA, gl.FLOAT, i * length * data.BYTES_PER_ELEMENT)
      }
    } finally {
      gl.bindBuffer(pack, null)
      renderer.setRenderTarget(previous, face, level)
    }
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!fence) throw Error("No photometry fence")
    gl.flush()
    // Give the browser a turn to signal the fence. Check as soon as the current
    // draw yields, then at the same interval as three if the GPU is still busy.
    let delay = 0
    for (;;) {
      await new Promise(resolve => setTimeout(resolve, delay))
      const status = gl.clientWaitSync(fence, 0, 0)
      if (status === gl.WAIT_FAILED || gl.isContextLost()) throw Error("Photometry read failed")
      if (status !== gl.TIMEOUT_EXPIRED) break
      delay = 4
    }
    gl.bindBuffer(pack, buffer)
    try {
      gl.getBufferSubData(pack, 0, data)
    } finally {
      gl.bindBuffer(pack, null)
    }
    return targets.map((_, i) => data.subarray(i * length, (i + 1) * length))
  } finally {
    if (fence) gl.deleteSync(fence)
    gl.deleteBuffer(buffer)
  }
}
