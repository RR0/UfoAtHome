import { Group, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import type { CloudLayer } from "../../src/engine/model/CloudLayer.js"
import { DiscTransmission } from "../../src/render3d/DiscTransmission.js"
import { LayeredCloudSystem } from "../../src/render3d/LayeredCloudSystem.js"

const up = new Vector3(0, 1, 0)
const cirrus: CloudLayer = { id: "ice", type: "cirrus", baseM: 8000, thicknessM: 400, sizeM: 1400, density: 0.35, coverage: 1 }

describe("direct light through clouds", () => {
  it("uses density and the same ice law in both modes and multiplies successive decks", () => {
    for (const mode of ["surface", "volume"] as const) {
      const clouds = new LayeredCloudSystem(new Group(), 700, mode)
      const through = (...cloudLayers: CloudLayer[]) => {
        clouds.update({ ...DEFAULT_WEATHER, cloudLayers }, 1.6)
        return clouds.transmissionAt(up)
      }
      expect(through({ ...cirrus, density: 0 })).toBe(1)
      const single = through(cirrus)
      // The local veil ranges from half to full thickness.
      expect(single).toBeGreaterThanOrEqual(1 - 0.38)
      expect(single).toBeLessThanOrEqual(1 - 0.38 * 0.5)
      expect(through({ ...cirrus, density: 0.7 })).toBeCloseTo(single ** 2, 6)
      const higher = { ...cirrus, id: "higher", baseM: 9000 }
      const second = through(higher)
      expect(through(cirrus, higher)).toBeCloseTo(single * second, 6)
      expect(clouds.transmissionAt(up, true)).toBe(1)
      expect(clouds.transmissionAt(new Vector3(0, -1, 0))).toBe(1)
      clouds.dispose()
    }
  })

  it("leaves a transparent surface out, and looks through the right side from above", () => {
    const clouds = new LayeredCloudSystem(new Group(), 700, "surface")
    const layer: CloudLayer = { ...cirrus, type: "stratus", baseM: 800, density: 0 }
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [layer] }, 1.6)
    expect(clouds.transmissionAt(up)).toBe(1)
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, density: 1 }] }, 2000)
    expect(clouds.transmissionAt(up)).toBe(1)
    expect(clouds.transmissionAt(new Vector3(0, -1, 0))).toBe(0)
    clouds.dispose()
  })

  it("integrates uniform and partially covered discs, including at the zenith", () => {
    const disc = new DiscTransmission()
    for (const dir of [up, new Vector3(0, 0, -1)]) {
      expect(disc.update(dir, 0.00465, () => 0.014)).toBeCloseTo(0.014, 10)
      expect(disc.update(dir, 0.00465, ray => ray.x < 0 ? 1 : ray.x > 0 ? 0 : 0.5)).toBeCloseTo(0.5, 10)
      expect(disc.update(dir, 0.00465, ray => ray.x === 0 ? 0 : 1)).toBeCloseTo(4 / (3 * Math.PI), 10)
    }
  })
})
