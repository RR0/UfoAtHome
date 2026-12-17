import { MeshDepthMaterial, MeshDistanceMaterial, RGBADepthPacking } from "three"
import type { Material, Mesh } from "three"
import { TerrainReach } from "./TerrainReach.js"

type Coverage = { start: { value: number }, end: { value: number }, moving: { value: boolean } }

/** Scenery must end with the relief supporting it, including its faded rim. A survey
 * may return a whole railway whose endpoints stand well beyond that relief. */
export class TerrainCoverage {
  static readonly FULL_SHARE = 700 / 900
  private static readonly patches = new WeakMap<Mesh, Coverage>()
  private static readonly meshes = new WeakMap<Mesh, { coverage: Coverage }>()
  private static readonly materials = new WeakMap<Material, Coverage>()

  static register(patch: Mesh, radiusM: number, moving = false): void {
    const side = Math.sqrt(patch.geometry.getAttribute("position").count)
    const end = moving ? radiusM - TerrainReach.rebuildDistanceFor(radiusM) - radiusM / (side - 1) : radiusM
    this.patches.set(patch, { start: { value: end * (moving ? 0.78 : this.FULL_SHARE) },
      end: { value: end }, moving: { value: moving } })
  }

  static fit(mesh: Mesh, patch: Mesh, ownsMaterial = true): void {
    const coverage = this.patches.get(patch)
    if (!coverage) return
    let binding = this.meshes.get(mesh)
    if (binding) binding.coverage = coverage
    else {
      binding = { coverage }
      this.meshes.set(mesh, binding)
      const raycast = mesh.raycast, state = binding
      mesh.raycast = (ray, hits) => {
        const first = hits.length
        raycast.call(mesh, ray, hits)
        for (let i = hits.length - 1; i >= first; i--) {
          const point = state.coverage.moving.value ? hits[i].point : mesh.worldToLocal(hits[i].point.clone())
          if (Math.max(Math.abs(point.x), Math.abs(point.z)) >= state.coverage.end.value) hits.splice(i, 1)
        }
      }
    }
    // Grassy rims share the terrain's material, whose vertex alpha already supplies its fade.
    if (ownsMaterial) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) this.install(material, coverage)
    // Invisible rails must not continue casting shadows outside their ground either.
    if (mesh.castShadow) {
      mesh.customDepthMaterial ??= new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
      mesh.customDistanceMaterial ??= new MeshDistanceMaterial()
      this.install(mesh.customDepthMaterial, coverage)
      this.install(mesh.customDistanceMaterial, coverage)
    }
  }

  private static install(material: Material, coverage: Coverage): void {
    const existing = this.materials.get(material)
    if (existing) {
      existing.start.value = coverage.start.value
      existing.end.value = coverage.end.value
      existing.moving.value = coverage.moving.value
      return
    }
    const state = { start: { ...coverage.start }, end: { ...coverage.end }, moving: { ...coverage.moving } }
    this.materials.set(material, state)
    const compile = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer)
      shader.uniforms.uRailGroundStart = state.start
      shader.uniforms.uRailGroundEnd = state.end
      shader.uniforms.uRailGroundMoving = state.moving
      const declarations = "varying vec2 vRailGroundXZ;\nuniform bool uRailGroundMoving;\n"
      shader.vertexShader = declarations + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vRailGroundXZ = uRailGroundMoving ? (modelMatrix * vec4(transformed, 1.0)).xz : transformed.xz;`)
      shader.fragmentShader = declarations + "uniform float uRailGroundStart;\nuniform float uRailGroundEnd;\n" + shader.fragmentShader
        .replace("#include <alphatest_fragment>", `
          float railGroundDistance = max(abs(vRailGroundXZ.x), abs(vRailGroundXZ.y));
          if (railGroundDistance >= uRailGroundEnd) discard;
          float railGroundOpacity = uRailGroundMoving
            ? 1.0 - smoothstep(uRailGroundStart, uRailGroundEnd, railGroundDistance)
            : clamp((uRailGroundEnd - railGroundDistance) / (uRailGroundEnd - uRailGroundStart), 0.0, 1.0);
          // Screen-space coverage only in the faded rim; the opaque core does not
          // pay for a spatial hash or change its depth/transparency ordering.
          if (railGroundOpacity < 1.0) {
            float railGroundThreshold = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            if (railGroundOpacity <= railGroundThreshold) discard;
          }
          #include <alphatest_fragment>`)
    }
    material.customProgramCacheKey = () => key + "-rail-ground-coverage-dither"
    material.needsUpdate = true
  }
}
