import { describe, expect, it } from "vitest"
import { deflateSync } from "node:zlib"
import { PngPixels } from "../../scripts/PngPixels.js"

/** A PNG of RGB `rows`, each row filtered by the filter given (0 none, 1 sub, 2 up), its CRCs left at zero: the decoder does not read them. */
class TestPng {
  static of(width: number, rows: { filter: number, rgb: number[] }[]): ArrayBuffer {
    const chunk = (type: string, body: Uint8Array) => {
      const out = new Uint8Array(12 + body.length)
      new DataView(out.buffer).setUint32(0, body.length)
      out.set([...type].map(c => c.charCodeAt(0)), 4)
      out.set(body, 8)
      return out
    }
    const header = new Uint8Array(13)
    const view = new DataView(header.buffer)
    view.setUint32(0, width)
    view.setUint32(4, rows.length)
    header.set([8, 2, 0, 0, 0], 8)
    const raw: number[] = []
    rows.forEach(({ filter, rgb }, r) => {
      raw.push(filter)
      rgb.forEach((value, i) => {
        const left = i >= 3 ? rgb[i - 3] : 0, up = r > 0 ? rows[r - 1].rgb[i] : 0
        raw.push((value - (filter === 1 ? left : filter === 2 ? up : 0) + 256) & 0xff)
      })
    })
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(Uint8Array.from(raw))), chunk("IEND", new Uint8Array())]
    const png = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
    let at = 0
    for (const part of parts) { png.set(part, at); at += part.length }
    return png.buffer
  }
}

describe("A PNG's pixels, decoded without a canvas", () => {
  it("undoes each row's filter and gives RGBA", () => {
    const rows = [{ filter: 0, rgb: [128, 10, 200, 129, 12, 0] }, { filter: 1, rgb: [130, 0, 5, 140, 250, 255] }, { filter: 2, rgb: [1, 2, 3, 4, 5, 6] }]
    const { width, height, rgba } = PngPixels.decode(TestPng.of(2, rows))
    expect([width, height]).toEqual([2, 3])
    expect([...rgba]).toEqual([128, 10, 200, 255, 129, 12, 0, 255, 130, 0, 5, 255, 140, 250, 255, 255, 1, 2, 3, 255, 4, 5, 6, 255])
  })

  it("refuses what is not a PNG", () => {
    expect(() => PngPixels.decode(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer)).toThrow("Not a PNG")
  })
})
