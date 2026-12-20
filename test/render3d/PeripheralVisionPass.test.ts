import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { Instruments, INSTRUMENTS } from "../../src/engine/instrument/Instrument.js"
import { PeripheralVisionPass } from "../../src/render3d/PeripheralVisionPass.js"

describe("the witness's visual field", () => {
  it("uses the instrument, independently of screen projection and whether a recording medium is specified", () => {
    for (const instrument of INSTRUMENTS) {
      const field = Instruments.fieldOfViewDeg(instrument)
      const visual = ["eye", "binoculars", "telescope"].includes(instrument.category)
      expect(Instruments.isVisual(instrument)).toBe(visual)
      const power = PeripheralVisionPass.power(instrument, field)
      if (instrument.category === "eye") expect(power).toBe(1)
      else if (visual) expect(power).toBeGreaterThan(1)
      else expect(power).toBe(0)
    }
    expect(PeripheralVisionPass.power({ ...Instruments.default, projection: "rectilinear" }, 45)).toBe(1)
    expect(PeripheralVisionPass.power(Instruments.byId("binoculars-zeiss-6x30"), 5)).toBe(6)
    const telescope = Instruments.byId("telescope-generic-60-700")
    expect(PeripheralVisionPass.power(telescope, Instruments.fieldOfViewDeg(telescope))).toBeCloseTo(700 / 26)
  })

  it("keeps fixation on the stated direction through a roll or a reader's turn", () => {
    const camera = new PerspectiveCamera()
    const gaze = new Vector3()
    const aim = { headingDeg: 90, pitchDeg: 30 }
    camera.rotation.set(Math.PI / 6, -Math.PI / 2, Math.PI / 4, "YXZ")
    PeripheralVisionPass.gaze(camera, aim, gaze)
    expect(gaze.distanceTo(camera.getWorldDirection(new Vector3()))).toBeLessThan(1e-8)
    camera.rotation.set(0, 0, 0, "YXZ")
    PeripheralVisionPass.gaze(camera, aim, gaze)
    expect(gaze.x).toBeCloseTo(Math.cos(Math.PI / 6))
    expect(gaze.y).toBeCloseTo(0.5)
    expect(gaze.z).toBeCloseTo(0)
  })

  it("restores normal sampling for the next draw, even when another view shares the shader", () => {
    const camera = new PerspectiveCamera(60, 16 / 9)
    camera.rotation.set(0, -Math.PI / 2, 0, "YXZ")
    const { uVisualPower, uGaze } = PeripheralVisionPass.uniforms
    expect(uVisualPower.value).toBe(0)
    try {
      PeripheralVisionPass.begin(camera, "equidistant", 1, { headingDeg: 90, pitchDeg: 0 }, 1)
      expect(uGaze.value.z).toBeCloseTo(-1)
      expect(uVisualPower.value).toBe(1)
      camera.rotation.y = 0
      PeripheralVisionPass.begin(camera, "rectilinear", 6, { headingDeg: 90, pitchDeg: 0 }, 0)
      expect(uGaze.value.x).toBeCloseTo(1)
      expect(uVisualPower.value).toBe(6)
    } finally {
      PeripheralVisionPass.end()
    }
    expect(uVisualPower.value).toBe(0)
  })

  it("keeps the existing yaw for an unknown heading", () => {
    const camera = new PerspectiveCamera()
    camera.rotation.set(0, Math.PI / 2, 0, "YXZ")
    const gaze = PeripheralVisionPass.gaze(camera, { pitchDeg: 0 }, new Vector3())
    expect(gaze.x).toBeCloseTo(-1)
  })
})
