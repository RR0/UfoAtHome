// @vitest-environment node
import { zlibSync } from "fflate"
import { describe, expect, it } from "vitest"
import { MediaMetadataReader } from "../../../src/component/media/MediaMetadataReader.js"

/** A PNG of 8×8 grey pixels with the text chunks given. */
function png(texts: [string, string][], xmp?: string): Blob {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (bytes: Uint8Array) => {
    let c = 0xffffffff
    for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Uint8Array) => {
    const body = new Uint8Array([...new TextEncoder().encode(type), ...data])
    const out = new Uint8Array(12 + data.length)
    const view = new DataView(out.buffer)
    view.setUint32(0, data.length)
    out.set(body, 4)
    view.setUint32(8 + data.length, crc(body))
    return out
  }
  const header = new Uint8Array(13)
  new DataView(header.buffer).setUint32(0, 8)
  new DataView(header.buffer).setUint32(4, 8)
  header.set([8, 2, 0, 0, 0], 8)
  const rows = new Uint8Array(8 * (1 + 24)).map((_, i) => i % 25 === 0 ? 0 : 128)
  const text = (key: string, value: string) => new TextEncoder().encode(`${key}\u0000${value}`)
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    ...texts.map(([key, value]) => chunk("tEXt", text(key, value))),
    ...(xmp ? [chunk("iTXt", new TextEncoder().encode(`XML:com.adobe.xmp\u0000\u0000\u0000\u0000\u0000${xmp}`))] : []),
    chunk("IDAT", zlibSync(rows)),
    chunk("IEND", new Uint8Array())
  ]
  return new Blob(parts, { type: "image/png" })
}

describe("MediaMetadataReader", () => {
  it("reads a picture's fields and warns of what a generator left in it", async () => {
    const xmp = "<x:xmpmeta xmlns:x=\"adobe:ns:meta/\"><rdf:RDF xmlns:rdf=\"http://www.w3.org/1999/02/22-rdf-syntax-ns#\"><rdf:Description "
      + "xmlns:Iptc4xmpExt=\"http://iptc.org/std/Iptc4xmpExt/2008-02-29/\" "
      + "Iptc4xmpExt:DigitalSourceType=\"http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia\"/></rdf:RDF></x:xmpmeta>"
    const result = await MediaMetadataReader.read(png([["parameters", "a saucer, Steps: 30"]], xmp), "made.png")
    expect(result.signals.filter(signal => signal.level === "warning").map(signal => signal.kind).sort()).toEqual(["generated", "generatorNamed"])
    expect(result.groups.map(group => group.name)).toContain("provenance")
    expect(result.groups.flatMap(group => group.entries).some(entry => entry.key === "parameters")).toBe(true)
  })

  it("says only, of a plain picture, that no field names a device", async () => {
    const result = await MediaMetadataReader.read(png([["Comment", "scanned from the Condon report"]]), "scan.png")
    expect(result.signals).toEqual([{ kind: "noCamera", level: "info", detail: "" }])
    expect(result.groups.some(group => group.name === "provenance")).toBe(false)
  })
})
