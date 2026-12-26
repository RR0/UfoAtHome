import { Group, ShaderMaterial, Vector3 } from "three"
import { describe, expect, it, vi } from "vitest"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import type { CloudLayer } from "../../src/engine/model/CloudLayer.js"
import { DiscTransmission } from "../../src/render3d/DiscTransmission.js"
import { LayeredCloudSystem } from "../../src/render3d/LayeredCloudSystem.js"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"
import { extinctionState, withinDrift } from "../../src/render3d/CloudExtinction.js"

const low: CloudLayer = {
  id: "low", type: "cumulus", seed: 2, baseM: 1200, thicknessM: 650, coverage: .6, sizeM: 1400, density: 1
}
const ice: CloudLayer = { ...low, id: "high", type: "cirrus", baseM: 8000, density: .35 }
const local = { id: "local", baseM: 1000, thicknessM: 450, eastM: 10, northM: 2000, widthM: 900,
  depthM: 750, rotationDeg: 20, density: 1 }

function fixture(mode: "surface" | "volume" = "volume") {
  const clouds = new LayeredCloudSystem(new Group(), 700, mode)
  const source = new DiscTransmission()
  source.update(new Vector3(0, .2, -1).normalize(), .00465, () => 0)
  const drawPath = vi.fn()
  const sky = { ready: true, material: new ShaderMaterial(), tables: { ready: true, drawPath,
    pathInputs: { key: "air", uniforms: { uObserverRadius: { value: 6360002 } } } } }
  const renderer = Object.assign(Object.create(SceneRenderer.prototype), {
    layeredClouds: clouds, scatteredSky: sky, solarTransmission: source, shadowSource: source,
    renderer: { extensions: { has: () => true } }, framesDriven: true
  })
  const show = (layers: CloudLayer[], height = 2) => {
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: layers }, height)
    renderer.prepareSolarShafts()
  }
  return { clouds, source, drawPath, renderer, sky, show }
}

describe("automatic solar scattering", () => {
  it("uses the original volumes, local masses and ice in one field, then restores every material", () => {
    const { clouds, renderer, sky, drawPath, show } = fixture()
    const stack = [{ ...low, instances: [local] }, ice]
    show(stack)
    expect(clouds.volumes).toHaveLength(2)
    expect(renderer.shafts.layers.map((d: { layer: unknown }) => d.layer)).toEqual(clouds.shadowLayers)
    expect(drawPath.mock.calls.map(call => call[2])).toEqual([false, true, true, undefined])
    expect(drawPath.mock.calls[3][0].uniforms.deckHeight.value).toBe(998)
    const original = clouds.solarLayers
    for (const { material } of original) expect(material.uniforms.uLost).toBe(sky.material.uniforms.uLost)
    show(stack)
    expect(drawPath).toHaveBeenCalledTimes(4)
    show([])
    expect(renderer.shafts).toBeUndefined()
    expect(sky.material.uniforms.uLost).toBeUndefined()
    for (const { material } of original) expect(material.uniforms.uLost).toBeUndefined()
    clouds.dispose()
  })

  it("also covers legacy records and ordinary surfaces without a flag or openings", () => {
    for (const mode of ["surface", "volume"] as const) {
      const { clouds, renderer, show } = fixture(mode)
      clouds.update({ ...DEFAULT_WEATHER, cloudCover: .4, cloudLayers: undefined }, 2)
      renderer.prepareSolarShafts()
      expect(renderer.shafts).toBeDefined()
      expect(clouds.volumes.length).toBe(mode === "volume" ? 1 : 0)
      show([ice])
      expect(renderer.shafts.sheet.fibrous.value).toBe(1)
      show([])
      clouds.dispose()
    }
  })

  it("does not simulate a clear foreground inside a volume, at night, during eclipses or with a clipped disc", () => {
    const { clouds, renderer, source, show } = fixture()
    show([low, ice], 1320)
    expect(renderer.shafts).toBeUndefined()
    renderer.shadowSource = new DiscTransmission()
    show([low])
    expect(renderer.shafts).toBeUndefined()
    renderer.shadowSource = source
    renderer.lastAstronomy = { eclipse: {} }
    show([low])
    expect(renderer.shafts).toBeUndefined()
    renderer.lastAstronomy = {}
    source.directions[1].y = -.001
    show([low])
    expect(renderer.shafts).toBeUndefined()
    clouds.dispose()
  })

  it("allows subcell drift during playback, updates on pause, geometry change or sun movement", () => {
    const { clouds, renderer, source, drawPath, show } = fixture()
    show([low])
    const volume = clouds.volumes[0]
    const before = extinctionState(volume)
    volume.setOffset(.2, 0)
    renderer.prepareSolarShafts()
    expect(drawPath).toHaveBeenCalledTimes(2)
    renderer.framesDriven = false
    renderer.prepareSolarShafts()
    expect(drawPath).toHaveBeenCalledTimes(4)
    renderer.framesDriven = true
    volume.setOffset(3, 0)
    expect(withinDrift(extinctionState(volume), before, 2)).toBe(false)
    renderer.prepareSolarShafts()
    expect(drawPath).toHaveBeenCalledTimes(6)
    source.update(new Vector3(0, 1, 0), .00465, () => 1)
    renderer.prepareSolarShafts()
    expect(drawPath).toHaveBeenCalledTimes(8)
    show([{ ...low, coverage: .9 }])
    expect(drawPath).toHaveBeenCalledTimes(10)
    show([])
    clouds.dispose()
  })
})
