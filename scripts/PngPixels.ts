import { inflateSync } from "node:zlib"

/**
 * The pixels of a PNG, decoded without a canvas: what a script needs of an elevation tile (see AwsTerrariumElevationProvider.decodeTile).
 * Eight bits a sample, not interlaced; grey, grey and alpha, RGB or RGBA. The result is RGBA, row after row.
 */
export class PngPixels {

  private static readonly SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]
  /** Samples a pixel, by colour type. */
  private static readonly CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 }

  static decode(png: ArrayBuffer): { width: number, height: number, rgba: Uint8Array } {
    const bytes = new Uint8Array(png)
    if (!PngPixels.SIGNATURE.every((b, i) => bytes[i] === b)) throw new Error("Not a PNG")
    const view = new DataView(png)
    let width = 0, height = 0, colorType = -1
    const data: Uint8Array[] = []
    for (let at = 8; at < bytes.length;) {
      const length = view.getUint32(at)
      const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
      const body = bytes.subarray(at + 8, at + 8 + length)
      if (type === "IHDR") {
        width = view.getUint32(at + 8)
        height = view.getUint32(at + 12)
        const depth = body[8]
        colorType = body[9]
        if (depth !== 8 || body[12] !== 0 || PngPixels.CHANNELS[colorType] === undefined) {
          throw new Error(`PNG not read: depth ${depth}, colour type ${colorType}, interlace ${body[12]}`)
        }
      }
      else if (type === "IDAT") data.push(body)
      else if (type === "IEND") break
      at += 12 + length
    }
    const channels = PngPixels.CHANNELS[colorType]
    const raw = inflateSync(Buffer.concat(data))
    const stride = width * channels
    const pixels = new Uint8Array(height * stride)
    for (let row = 0; row < height; row++) {
      const filter = raw[row * (stride + 1)]
      const line = raw.subarray(row * (stride + 1) + 1, (row + 1) * (stride + 1))
      const out = row * stride
      for (let i = 0; i < stride; i++) {
        const left = i >= channels ? pixels[out + i - channels] : 0
        const up = row > 0 ? pixels[out - stride + i] : 0
        const upLeft = row > 0 && i >= channels ? pixels[out - stride + i - channels] : 0
        pixels[out + i] = (line[i] + PngPixels.predictor(filter, left, up, upLeft)) & 0xff
      }
    }
    const rgba = new Uint8Array(width * height * 4)
    for (let p = 0; p < width * height; p++) {
      const s = p * channels
      const grey = channels <= 2
      rgba[p * 4] = pixels[s]
      rgba[p * 4 + 1] = grey ? pixels[s] : pixels[s + 1]
      rgba[p * 4 + 2] = grey ? pixels[s] : pixels[s + 2]
      rgba[p * 4 + 3] = channels === 4 ? pixels[s + 3] : channels === 2 ? pixels[s + 1] : 255
    }
    return { width, height, rgba }
  }

  private static predictor(filter: number, left: number, up: number, upLeft: number): number {
    switch (filter) {
      case 0: return 0
      case 1: return left
      case 2: return up
      case 3: return (left + up) >> 1
      case 4: {
        const p = left + up - upLeft
        const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft)
        return pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft
      }
      default: throw new Error(`PNG filter ${filter} unknown`)
    }
  }
}
