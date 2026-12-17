import { Mesh, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, ShaderLib, Raycaster, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { TerrainReach } from "../../../src/render3d/terrain/TerrainReach.js"
import { TerrainCoverage } from "../../../src/render3d/terrain/TerrainCoverage.js"

function ground() { return new Mesh(new PlaneGeometry(4400, 4400, 256, 256).rotateX(-Math.PI / 2)) }
function compiled(material: MeshLambertMaterial | MeshStandardMaterial) {
  const shader = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader }
  material.onBeforeCompile(shader as never, {} as never)
  return shader as typeof shader & { uniforms: Record<string, { value: number | boolean }> }
}

describe("scenery at the terrain's rim", () => {
  it("retains the complete geometry and opaque depth behavior while sharing the supporting terrain's fade", () => {
    const patch = ground(), material = new MeshStandardMaterial(), geometry = new PlaneGeometry(6000, 2)
    const rail = new Mesh(geometry, material), coordinates = Array.from(geometry.getAttribute("position").array)
    TerrainCoverage.register(patch, 2200)
    TerrainCoverage.fit(rail, patch)
    const shader = compiled(material)
    expect(shader.uniforms.uRailGroundEnd.value).toBe(2200)
    expect(shader.uniforms.uRailGroundStart.value).toBeCloseTo(2200 * 700 / 900)
    expect(shader.uniforms.uRailGroundMoving.value).toBe(false)
    expect(material.transparent).toBe(false)
    expect(material.depthWrite).toBe(true)
    expect(Array.from(geometry.getAttribute("position").array)).toEqual(coordinates)
    expect(shader.fragmentShader).toContain("if (railGroundDistance >= uRailGroundEnd) discard")
    geometry.dispose(); patch.geometry.dispose(); material.dispose()
  })

  it("updates existing uniforms for a moving patch without wrapping the shader again", () => {
    const patch = ground(), material = new MeshLambertMaterial(), rail = new Mesh(new PlaneGeometry(), material)
    TerrainCoverage.register(patch, 2200)
    TerrainCoverage.fit(rail, patch)
    const compile = material.onBeforeCompile, shader = compiled(material)
    TerrainCoverage.register(patch, 2200, true)
    TerrainCoverage.fit(rail, patch)
    expect(material.onBeforeCompile).toBe(compile)
    expect(shader.uniforms.uRailGroundMoving.value).toBe(true)
    expect(shader.uniforms.uRailGroundEnd.value).toBeCloseTo(2200 - TerrainReach.rebuildDistanceFor(2200) - 2200 / 256)
    expect(shader.uniforms.uRailGroundStart.value).toBeCloseTo(Number(shader.uniforms.uRailGroundEnd.value) * .78)
    rail.geometry.dispose(); patch.geometry.dispose(); material.dispose()
  })

  it("bounds both directional and point-light shadows to the same ground", () => {
    const patch = ground(), material = new MeshLambertMaterial(), mast = new Mesh(new PlaneGeometry(), material)
    mast.castShadow = true
    TerrainCoverage.register(patch, 2200)
    TerrainCoverage.fit(mast, patch)
    expect(mast.customDepthMaterial).toBeDefined()
    expect(mast.customDistanceMaterial).toBeDefined()
    for (const shadow of [mast.customDepthMaterial!, mast.customDistanceMaterial!]) {
      const shader = { uniforms: {}, vertexShader: ShaderLib.depth.vertexShader, fragmentShader: ShaderLib.depth.fragmentShader }
      shadow.onBeforeCompile(shader as never, {} as never)
      expect(shader.fragmentShader).toContain("if (railGroundDistance >= uRailGroundEnd) discard")
      shadow.dispose()
    }
    mast.geometry.dispose(); patch.geometry.dispose(); material.dispose()
  })
  it("does not offer an invisible railway beyond the terrain as a pointer target", () => {
    const patch = ground(), material = new MeshLambertMaterial()
    const rail = new Mesh(new PlaneGeometry(6000, 10).rotateX(-Math.PI / 2), material)
    rail.position.set(100, 0, 20)
    rail.updateMatrixWorld()
    TerrainCoverage.register(patch, 2200)
    TerrainCoverage.fit(rail, patch)
    const ray = new Raycaster(new Vector3(2600, 10, 20), new Vector3(0, -1, 0))
    expect(ray.intersectObject(rail)).toHaveLength(0)
    ray.set(new Vector3(1100, 10, 20), new Vector3(0, -1, 0))
    expect(ray.intersectObject(rail).length).toBeGreaterThan(0)
    // A rolling patch fades around the moving eye, in world coordinates.
    rail.position.x = 1000
    rail.updateMatrixWorld()
    ray.set(new Vector3(2600, 10, 20), new Vector3(0, -1, 0))
    expect(ray.intersectObject(rail).length).toBeGreaterThan(0)
    TerrainCoverage.register(patch, 2200, true)
    TerrainCoverage.fit(rail, patch)
    expect(ray.intersectObject(rail)).toHaveLength(0)
    rail.geometry.dispose(); patch.geometry.dispose(); material.dispose()
  })

  it("does not alter a grassy rim's shared terrain material", () => {
    const patch = ground(), material = new MeshLambertMaterial({ transparent: true, vertexColors: true })
    const rim = new Mesh(new PlaneGeometry(), material), compile = material.onBeforeCompile
    TerrainCoverage.register(patch, 2200)
    TerrainCoverage.fit(rim, patch, false)
    expect(material.onBeforeCompile).toBe(compile)
    expect(material.alphaHash).toBe(false)
    rim.geometry.dispose(); patch.geometry.dispose(); material.dispose()
  })

})
