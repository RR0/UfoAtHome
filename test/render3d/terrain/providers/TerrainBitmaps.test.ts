import { afterEach, describe, expect, it, vi } from "vitest"
import { AwsTerrariumElevationProvider } from "../../../../src/modules/providers/terrain/AwsTerrariumElevationProvider.js"
import { fetchImageryRaster } from "../../../../src/modules/providers/terrain/xyzImageryRaster.js"

const bounds = { south: 36.999, north: 37.001, west: -115.401, east: -115.399 }
const fetchImpl = async () => ({ ok: true, blob: async () => new Blob(), arrayBuffer: async () => new ArrayBuffer(0) } as Response)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe.each(["imagery", "elevation"])("temporary %s bitmaps", kind => {
  it.each([false, true])("closes every decoded tile after drawing (draw failure = %s)", async fail => {
    const bitmaps: { close: ReturnType<typeof vi.fn> }[] = []
    vi.stubGlobal("createImageBitmap", async () => {
      const bitmap = { close: vi.fn() }
      bitmaps.push(bitmap)
      return bitmap
    })
    const context = {
      drawImage: vi.fn((bitmap: typeof bitmaps[number]) => {
        expect(bitmap.close).not.toHaveBeenCalled()
        if (fail) throw new Error("draw failed")
      }),
      getImageData: () => ({ data: new Uint8ClampedArray(256 * 256 * 4) })
    }
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D)
    const result = kind === "imagery"
      ? fetchImageryRaster(bounds, { width: 2048, height: 2048 }, () => "tile", fetchImpl)
      : new AwsTerrariumElevationProvider({ fetchImpl }).getElevationGrid(bounds, { width: 33, height: 33 })
    if (fail) await expect(result).rejects.toThrow("draw failed")
    else await result
    expect(bitmaps.length).toBeGreaterThan(0)
    expect(context.drawImage).toHaveBeenCalledTimes(bitmaps.length)
    for (const bitmap of bitmaps) expect(bitmap.close).toHaveBeenCalledTimes(1)
  })
})
