/** Read a finished mask at native size. Re-rasterizing the paths in another
 * context can change the coverage of antialiased road and field edges. */
self.onmessage = ({ data: { id, bitmap } }: MessageEvent<{ id: number, bitmap: ImageBitmap }>) => {
  try {
    const { width, height } = bitmap
    const ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })
    if (!ctx) throw Error("No mask canvas")
    ctx.drawImage(bitmap, 0, 0)
    const pixels = ctx.getImageData(0, 0, width, height).data
    self.postMessage({ id, pixels }, { transfer: [pixels.buffer] })
  } finally {
    bitmap.close()
  }
}
