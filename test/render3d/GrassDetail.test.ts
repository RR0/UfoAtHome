import { describe, expect, it } from "vitest"
import { MeshLambertMaterial } from "three"
import { GrassDetail } from "../../src/render3d/terrain/GrassDetail.js"

/** What three hands onBeforeCompile: the material's own shader, with the chunks it is built from. */
function compile(material: MeshLambertMaterial): { vertexShader: string, fragmentShader: string, uniforms: Record<string, { value: unknown }> } {
  const shader = {
    vertexShader: "#include <common>\n#include <begin_vertex>\nvoid main() {}",
    fragmentShader: "#include <common>\n#include <map_fragment>\nvoid main() {}",
    uniforms: {} as Record<string, { value: unknown }>
  }
  material.onBeforeCompile(shader as never, undefined as never)
  return shader
}

describe("GrassDetail", () => {
  it("lays the grain where the photograph is green, read in the patch's own metres", () => {
    const material = new MeshLambertMaterial()
    GrassDetail.install(material)
    const shader = compile(material)

    expect(shader.vertexShader).toContain("vGrassPatchXZ = position.xz + uGrassOrigin")
    expect(shader.fragmentShader).toContain("smoothstep(0.2200, 0.5000, green)")
    expect(shader.uniforms.uGrassContrast.value).toBe(GrassDetail.CONTRAST)
  })

  it("reads the surface's own metres and never the world's, which slides under a walking observer", () => {
    const material = new MeshLambertMaterial()
    GrassDetail.install(material, true)

    expect(compile(material).vertexShader).not.toContain("modelMatrix")
  })

  it("lays a grain of bare earth where the photograph is warm and not green, whatever the case", () => {
    const material = new MeshLambertMaterial()
    GrassDetail.install(material)
    const shader = compile(material)

    expect(shader.fragmentShader).toContain("smoothstep(0.0500, 0.1000, warm)")
    expect(shader.fragmentShader).toContain("1.0 - smoothstep(0.4500, 0.6000, warm)")
    expect(shader.uniforms.uSoilContrast.value).toBe(GrassDetail.SOIL_CONTRAST)
  })

  it("lets each octave of earth go by the ground a pixel covers, so a grazing glance shows no streaks", () => {
    const material = new MeshLambertMaterial()
    GrassDetail.install(material)

    expect(compile(material).fragmentShader).toContain("fwidth(soilXZ)")
  })

  it("lays no earth on a surface that is grass by construction", () => {
    const material = new MeshLambertMaterial()
    GrassDetail.install(material, true)

    expect(compile(material).fragmentShader).not.toContain("float soil")
  })

  it("lays it everywhere on a surface that is grass by construction, as a program of its own", () => {
    const detected = new MeshLambertMaterial()
    const everywhere = new MeshLambertMaterial()
    GrassDetail.install(detected)
    GrassDetail.install(everywhere, true)
    const shader = compile(everywhere)

    expect(shader.fragmentShader).toContain("float grass = 1.0;")
    expect(everywhere.customProgramCacheKey()).not.toBe(detected.customProgramCacheKey())
  })
})
