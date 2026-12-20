import { MeshLambertMaterial, ShaderLib } from "three"
import { describe, expect, it } from "vitest"
import { GrassDetail } from "../../../src/render3d/terrain/GrassDetail.js"
import { installTerrainSurfaceDetail } from "../../../src/render3d/terrain/TerrainSurfaceDetail.js"
import { AerialFog } from "../../../src/render3d/AerialFog.js"

function surface(near: boolean) {
  const material = new MeshLambertMaterial()
  if (near) GrassDetail.install(material)
  installTerrainSurfaceDetail(material)
  AerialFog.ground(material, 10)
  const uniforms: Record<string, { value: unknown }> = {}
  const shader = { ...ShaderLib.lambert, uniforms }
  material.onBeforeCompile(shader as never, {} as never)
  material.dispose()
  return shader
}

describe("Terrain surface detail", () => {
  it("interpolates the terrain fade inside covered horizon triangles on both patches", () => {
    for (const shader of [surface(true), surface(false)]) {
      expect(shader.vertexShader).toContain("centroid varying vec4 vColor;")
      expect(shader.fragmentShader).toContain("centroid varying vec4 vColor;")
    }
  })

  it("shares filtered detail textures across patches and preserves the moving grass origin", () => {
    const near = surface(true), far = surface(false)
    expect(near.uniforms.surfaceOrigin.value).toBe(near.uniforms.uGrassOrigin.value)
    expect(near.uniforms.surfaceAtlas.value).toMatchObject({ generateMipmaps: true })
    expect(far.uniforms.surfaceAtlas.value).toBe(near.uniforms.surfaceAtlas.value)
    expect(near.uniforms.landscapeAtlas.value).toMatchObject({ generateMipmaps: true })
    expect(far.uniforms.landscapeAtlas.value).toBe(near.uniforms.landscapeAtlas.value)
    for (const shader of [near, far]) {
      expect(shader.vertexShader).toContain("vSurfaceM = position")
      expect(shader.fragmentShader).toContain("texture2D(surfaceAtlas")
      expect(shader.fragmentShader).toContain("texture2D(landscapeAtlas")
      expect(shader.fragmentShader).toContain("TERRAIN_SHOW_NORMALS")
      expect(shader.fragmentShader).toContain("TERRAIN_SHOW_MASKS")
      expect(shader.fragmentShader).toContain("aerialTexelM")
    }
  })
})
