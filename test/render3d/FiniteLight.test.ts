import { PointsMaterial, ShaderChunk } from "three"
import { describe, expect, it } from "vitest"
import { FiniteLight } from "../../src/render3d/FiniteLight.js"

describe("FiniteLight", () => {
  it("clamps what every lit material writes, once, before it is written", () => {
    FiniteLight.install()
    FiniteLight.install()
    const chunk = ShaderChunk.opaque_fragment
    expect(chunk.match(/clamp\( outgoingLight/g)).toHaveLength(1)
    expect(chunk.indexOf("clamp( outgoingLight")).toBeLessThan(chunk.indexOf("gl_FragColor"))
    expect(chunk).toContain("60000.0")
  })

  it("adds lights up without ever passing what a half float holds, and plainly when they are faint", () => {
    const material = new PointsMaterial()
    FiniteLight.adds(material)
    expect(material.defines).toHaveProperty("ADDED_LIGHT")
    expect(ShaderChunk.opaque_fragment).toContain(FiniteLight.ADDED_GLSL)
    // The blending as the material states it: the light, plus what is behind it times the alpha the shader ends with.
    const added = (light: number, behind: number) => light + behind * (1 - light / FiniteLight.BRIGHTEST)
    let sum = 5
    for (let i = 0; i < 20; i++) sum = added(FiniteLight.BRIGHTEST * 0.9, sum)
    expect(sum).toBeLessThanOrEqual(FiniteLight.BRIGHTEST)
    expect(added(3, 5)).toBeCloseTo(8, 2)
  })
})
