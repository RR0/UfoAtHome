import { describe, expect, it } from "vitest"
import { Group, Mesh, MeshStandardMaterial, ShaderChunk, ShaderLib, SphereGeometry, Vector3 } from "three"
import { EyeAdaptation } from "../../src/engine/atmosphere/EyeAdaptation.js"
import { LightFromAloft } from "../../src/render3d/LightFromAloft.js"

const balloon = () => {
  const holder = new Group()
  const envelope = new MeshStandardMaterial()
  const lamp = new MeshStandardMaterial()
  holder.add(new Mesh(new SphereGeometry(), envelope), new Mesh(new SphereGeometry(), lamp))
  return { holder, envelope, lamp }
}

describe("LightFromAloft", () => {
  it("lights a surface by how it faces the Sun, not alike all over", () => {
    const { holder, envelope } = balloon()
    LightFromAloft.set(holder, new Vector3(1, 0, 0), [3, 2, 1])
    const shader = { uniforms: {} as Record<string, { value: unknown }>, vertexShader: "", fragmentShader: ShaderLib.standard.fragmentShader }
    envelope.onBeforeCompile(shader as never, undefined as never)
    expect(shader.fragmentShader).toContain("aloftBeam * max(0.0, dot(normal, aloftView))")
    // The chunk it hooks onto comes once the normal is known.
    expect(ShaderChunk.normal_fragment_begin).toBeTruthy()
    expect(shader.fragmentShader.indexOf("#include <normal_fragment_begin>")).toBeLessThan(shader.fragmentShader.indexOf("aloftView = "))
    expect(shader.uniforms.aloftToward.value).toEqual(new Vector3(1, 0, 0))
    expect(envelope.emissive.getHex()).toBe(0)
  })

  it("has an eye adapt to a sunlit balloon only as it fills its gaze", () => {
    const dusk = 8, balloon = 4000
    // Four thousandths of a degree across: a point in the plain field, wider than the fovea through a telescope.
    expect(EyeAdaptation.gazeGain(dusk, balloon, 0.004, 60)).toBeGreaterThan(0.99)
    const close = EyeAdaptation.gazeGain(dusk, balloon, 0.004, 0.03)
    expect(close).toBeCloseTo(EyeAdaptation.semiSaturation(dusk) / EyeAdaptation.semiSaturation(balloon), 6)
    expect(EyeAdaptation.gazeGain(dusk, 2, 1, 1)).toBe(1)
  })

  it("leaves what glows of itself alone, and goes out with the Sun", () => {
    const { holder, envelope, lamp } = balloon()
    LightFromAloft.set(holder, new Vector3(0, 1, 0), [3, 2, 1], new Set([lamp]))
    expect(LightFromAloft.of(lamp)).toBeUndefined()
    expect(LightFromAloft.of(envelope)!.beam.value.toArray()).toEqual([3, 2, 1])
    LightFromAloft.set(holder, undefined, undefined)
    expect(LightFromAloft.of(envelope)!.beam.value.toArray()).toEqual([0, 0, 0])
  })
})
