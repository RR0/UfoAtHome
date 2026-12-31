/** The shared mineral and brick grain of the renderer (see SurfaceTile), baked as a small greyscale PNG for the models the scripts build: no external image, no browser. */
import { deflateSync } from "node:zlib"
import { SurfaceTile, type WallFinish } from "../src/render3d/SurfaceTile.js"

export class SurfacePng {
  private static readonly SIZE = 128

  /** A three-metre tile of the finish as a data address, `contrast` times as marked as the renderer's. */
  static dataUrl(finish: WallFinish, contrast = 2): string {
    const size = SurfacePng.SIZE
    const pixels = SurfaceTile.facade(finish, size)
    const rows = Buffer.alloc((size + 1) * size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) rows[y * (size + 1) + 1 + x] = Math.max(0, 255 - contrast * (255 - pixels[y * size + x]))
    }
    const header = Buffer.concat([SurfacePng.word(size), SurfacePng.word(size), Buffer.from([8, 0, 0, 0, 0])])
    const png = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), SurfacePng.chunk("IHDR", header),
      SurfacePng.chunk("IDAT", deflateSync(rows)), SurfacePng.chunk("IEND", Buffer.alloc(0))])
    return "data:image/png;base64," + png.toString("base64")
  }

  private static word(value: number): Buffer {
    const bytes = Buffer.alloc(4)
    bytes.writeUInt32BE(value)
    return bytes
  }

  private static chunk(name: string, data: Buffer): Buffer {
    const body = Buffer.concat([Buffer.from(name), data])
    // Node 20 has deflateSync but lacks zlib.crc32.
    let crc = -1
    for (const byte of body) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
    return Buffer.concat([SurfacePng.word(data.length), body, SurfacePng.word(~crc >>> 0)])
  }
}
