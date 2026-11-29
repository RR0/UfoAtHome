import { describe, expect, it } from "vitest"
import { MediaMetadata, type MetadataGroup } from "../../../src/engine/media/MediaMetadata.js"

const bytes = (text: string) => new TextEncoder().encode(text)

describe("MediaMetadata", () => {
  it("finds Content Credentials, the digital source types and the agents in a file's bytes", () => {
    const file = bytes("\u0000\u0000jumb\u0000\u0000\u0000\u0019jumdc2pa\u0000...c2pa.claim\u0000claim_generatorx\u001fOpenAI-API c2pa-rs/0.31\u0000"
      + "<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType>")
    const marks = MediaMetadata.marks(file)
    expect(marks.contentCredentials).toBe(true)
    expect(marks.digitalSourceTypes).toEqual(["trainedAlgorithmicMedia"])
    expect(marks.agents.some(agent => agent.startsWith("OpenAI-API"))).toBe(true)
  })

  it("finds nothing in a camera's plain file", () => {
    expect(MediaMetadata.marks(bytes("Exif\u0000\u0000MM\u0000*Canon EOS 5D"))).toEqual({ contentCredentials: false, digitalSourceTypes: [], agents: [] })
  })

  it("warns of a generated picture, from a source type or a generator named in a field, and says what said so", () => {
    const groups: MetadataGroup[] = [
      { name: "xmp", entries: [{ key: "DigitalSourceType", value: "http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia" }] },
      { name: "exif", entries: [{ key: "Software", value: "Midjourney v6" }] }
    ]
    const signals = MediaMetadata.signals(groups)
    expect(signals.filter(signal => signal.level === "warning").map(signal => signal.kind).sort()).toEqual(["composite", "generatorNamed"])
    expect(signals.find(signal => signal.kind === "generatorNamed")!.detail).toBe("Software: Midjourney v6")
    // Warnings first, then what is only said.
    expect(signals[0].level).toBe("warning")
    expect(signals.at(-1)).toEqual({ kind: "noCamera", level: "info", detail: "" })
  })

  it("warns of a PNG an image generator wrote its settings in", () => {
    const signals = MediaMetadata.signals([{ name: "png", entries: [{ key: "parameters", value: "a saucer over a field, Steps: 30, Sampler: Euler a" }] }])
    expect(signals[0]).toMatchObject({ kind: "generatorNamed", level: "warning" })
  })

  it("only says, without warning, that a picture was edited or re-encoded, and by which device it was taken", () => {
    const signals = MediaMetadata.signals([
      { name: "exif", entries: [{ key: "Make", value: "Apple" }, { key: "Model", value: "iPhone 15 Pro" }, { key: "Software", value: "Adobe Photoshop 25.0" }] },
      { name: "video", entries: [{ key: "encoder", value: "Lavf60.16.100" }] }
    ])
    expect(signals.every(signal => signal.level === "info")).toBe(true)
    expect(signals.map(signal => signal.kind)).toEqual(["editedWith", "reencoded", "camera"])
    expect(signals.find(signal => signal.kind === "camera")!.detail).toBe("Apple iPhone 15 Pro")
  })

  it("does not take a word inside another for a generator's name (LumaFusion is not Luma)", () => {
    const signals = MediaMetadata.signals([{ name: "video", entries: [{ key: "software", value: "LumaFusion 4.1" }, { key: "com.apple.quicktime.make", value: "Apple" }] }])
    expect(signals.map(signal => signal.kind)).toEqual(["camera"])
  })
})
