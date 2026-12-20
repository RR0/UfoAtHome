import { describe, expect, it } from "vitest"
import { Instruments, INSTRUMENTS } from "../../src/engine/instrument/Instrument.js"
import { LensSharpness } from "../../src/render3d/LensSharpness.js"

describe("optical sharpness across a recorded frame", () => {
  const spread = new LensSharpness()
  function sigma(id: string, x: number, y: number, height = 1080, focal?: number) {
    const instrument = Instruments.byId(id)
    spread.set(instrument, { focalLengthMm: focal ?? instrument.frame!.focalLengthMm, fNumber: instrument.fNumber! }, height)
    const edge = spread.uniforms.uEdgeSigma.value
    return x * x * edge.x + y * y * edge.y
  }

  it("uses physical distance from the optical axis and scales with output resolution", () => {
    expect(sigma("dashcam", 0, 0)).toBe(0)
    expect(sigma("dashcam", 1, 1)).toBeCloseTo(1.1)
    expect(sigma("dashcam", 9 / 16, 0)).toBeCloseTo(sigma("dashcam", 0, 1))
    expect(sigma("dashcam", 1, 1, 2160)).toBeCloseTo(2.2)
    expect(sigma("phone-landscape", 1, 0, 1080)).toBeCloseTo(sigma("phone-portrait", 0, 1, 1440))
  })

  it("distinguishes optics and does not widen a spot when digitally cropping", () => {
    expect(sigma("instamatic-126", 1, 1)).toBeGreaterThan(sigma("slr-35mm-50", 1, 1))
    expect(sigma("phone-landscape", 1, 1, 1080, 11.4)).toBeCloseTo(sigma("phone-landscape", 1, 1) / 2)
  })

  it("interpolates the zoom profile and reduces the extra spread when stopped down", () => {
    const zoom = Instruments.byId("slr-35mm-zoom")
    const corner = (mm: number, fNumber = 4) => LensSharpness.cornerUm(zoom, mm, fNumber)
    expect(corner(105)).toBeCloseTo((corner(70) + corner(140)) / 2)
    expect(corner(175)).toBeCloseTo((corner(140) + corner(210)) / 2)
    expect(corner(210, 8)).toBeLessThan(corner(210))
    expect(corner(210)).toBeGreaterThan(corner(140))
  })

  it("clears the previous lens for a visual observation, unknown optics or thermal sensor", () => {
    for (const instrument of INSTRUMENTS) {
      if (!Instruments.isVisual(instrument) && instrument.frame && instrument.category !== "dslr" && !instrument.medium?.thermal) {
        expect(instrument.cornerSigmaUm, instrument.id).toBeDefined()
        continue
      }
      expect(sigma("dashcam", 1, 1)).toBeGreaterThan(0)
      spread.set(instrument, { focalLengthMm: 50, fNumber: 2 }, 1080)
      expect(spread.uniforms.uEdgeSigma.value.length(), instrument.id).toBe(0)
    }
    spread.set(Instruments.byId("dashcam"), undefined, 1080)
    expect(spread.uniforms.uEdgeSigma.value.length()).toBe(0)
  })
})
