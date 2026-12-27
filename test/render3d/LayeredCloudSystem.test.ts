import { Group, Vector3 } from "three"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import type { CloudLayer } from "../../src/engine/model/CloudLayer.js"
import { describe, expect, it } from "vitest"
import { LayeredCloudSystem } from "../../src/render3d/LayeredCloudSystem.js"
import { RainbowEffect } from "../../src/render3d/RainbowEffect.js"

const PRECIPITATION_RENDER_ORDER = 6

describe("LayeredCloudSystem.deckOrder", () => {
  it("draws a deck the observer stands under behind the rainbow, which is rain fallen from it", () => {
    for (let index = 0; index < 3; index++) {
      expect(LayeredCloudSystem.deckOrder(false, index, 3)).toBeLessThan(RainbowEffect.RENDER_ORDER)
    }
  })

  it("draws a deck under the eye over the rainbow, since it stands between the eye and the rain", () => {
    for (let index = 0; index < 3; index++) {
      const order = LayeredCloudSystem.deckOrder(true, index, 3)
      expect(order).toBeGreaterThan(RainbowEffect.RENDER_ORDER)
      expect(order).toBeLessThan(PRECIPITATION_RENDER_ORDER)
    }
  })

  it("keeps the layers' own order within each group", () => {
    expect(LayeredCloudSystem.deckOrder(false, 0, 3)).toBeLessThan(LayeredCloudSystem.deckOrder(false, 2, 3))
    expect(LayeredCloudSystem.deckOrder(true, 0, 3)).toBeLessThan(LayeredCloudSystem.deckOrder(true, 2, 3))
  })
})

describe("LayeredCloudSystem.sunVisibility", () => {
  it("gives a cloud the whole Sun however low it stands, not the sine of its altitude", () => {
    expect(LayeredCloudSystem.sunVisibility(2, 1500)).toBe(1)
    expect(LayeredCloudSystem.sunVisibility(0.5, 0)).toBe(1)
  })

  it("keeps a high cloud lit after the Sun has set for the ground, and none at night", () => {
    // From 1500 m the horizon dips 1.24°: a Sun a degree under still lights the cloud.
    expect(LayeredCloudSystem.sunVisibility(-1, 0)).toBe(0)
    expect(LayeredCloudSystem.sunVisibility(-1, 1500)).toBeGreaterThan(0.5)
    expect(LayeredCloudSystem.sunVisibility(-23, 3000)).toBe(0)
  })
})

describe("LayeredCloudSystem sunlit gaps", () => {
  const layer: CloudLayer = {
    id: "sheet", type: "stratus", seed: 12, sizeM: 1400, baseM: 1800, thicknessM: 70,
    density: 1, coverage: 1, lightShafts: true,
    openings: [{ eastM: 0, northM: 0, radiusM: 500, halfWidthM: 250, bearingDeg: 0 }]
  }

  it("carries a gap with the deck, including the direct beam used to light the ground", () => {
    const clouds = new LayeredCloudSystem(new Group(), 700, "volume")
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [layer] }, 0)
    expect(clouds.solarLayers[0].material.uniforms).toBe(clouds.shadowLayers[0])
    const up = new Vector3(0, 1, 0), west = new Vector3(-850, 1800, 0).normalize()
    clouds.setOffsets({ x: 0, z: 0 }, {})
    expect(clouds.transmissionAt(up)).toBe(1)
    expect(clouds.transmissionAt(west)).toBe(0)
    clouds.setOffsets({ x: 850, z: 0 }, {})
    expect(clouds.transmissionAt(up)).toBe(0)
    expect(clouds.transmissionAt(west)).toBe(1)
    clouds.dispose()
    expect(clouds.solarLayers).toHaveLength(0)
  })

  it("clears explicit gaps but keeps automatic sunlight on every visible surface", () => {
    const clouds = new LayeredCloudSystem(new Group(), 700, "surface")
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [layer] }, 0)
    const sheet = clouds.solarLayers[0]
    expect(sheet.material.uniforms.gapCount.value).toBe(1)
    for (const layers of [[layer, { ...layer, id: "other" }], [{ ...layer, lightShafts: false }], [{ ...layer, type: "cirrus" as const }]]) {
      clouds.update({ ...DEFAULT_WEATHER, cloudLayers: layers }, 0)
      expect(clouds.solarLayers).toHaveLength(layers.length)
      expect(sheet.material.uniforms.gapCount.value).toBe(0)
    }
    clouds.dispose()
  })
})
