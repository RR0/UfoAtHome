import { describe, expect, it } from "vitest"
import { MeshBasicMaterial, MeshLambertMaterial } from "three"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"

describe("SceneRenderer.reflectGlow", () => {
  it("puts out the image of a glass bulb switched off, as the bulb is", () => {
    const bulb = new MeshLambertMaterial({ color: 0x9e9e99 })
    bulb.emissive.setRGB(7000, 3000, 900)
    const image = bulb.clone()
    SceneRenderer.reflectGlow(bulb, image)
    expect(image.emissive.r).toBeCloseTo(7000 * DecorSystem.GLASS_REFLECTANCE, 6)
    bulb.emissive.setRGB(0, 0, 0)
    SceneRenderer.reflectGlow(bulb, image)
    expect(image.emissive.toArray()).toEqual([0, 0, 0])
    // The glass itself is still given back, as a thing the room lights.
    expect(image.color.r).toBeCloseTo(bulb.color.r * DecorSystem.GLASS_REFLECTANCE, 6)
  })

  it("follows a lamp that is only its light by its colour", () => {
    const glow = new MeshBasicMaterial({ color: 0xffffff })
    const image = glow.clone()
    glow.color.setRGB(0, 0, 0)
    SceneRenderer.reflectGlow(glow, image)
    expect(image.color.toArray()).toEqual([0, 0, 0])
  })
})
