import { Color, type Material, Mesh, MeshStandardMaterial, Vector3 } from "three"
import type { Object3D } from "three"

/** What a readied material is given: where the Sun is from the body, in the scene, and its beam there. */
interface AloftUniforms {
  toward: { value: Vector3 }
  beam: { value: Color }
}

/**
 * The Sun a body still sees high in the air once the ground has lost it (see BodyFrame.sunAloft), on each point of the body by how it faces
 * the Sun: a matt surface sends back its albedo over π of the beam times the cosine between its normal and the Sun, none on the side turned
 * away, which keeps the sky's light alone.
 *
 * Not one of the scene's lights: those light everything, and the ground under the body is in the dark.
 */
export class LightFromAloft {
  private static readonly KEY = "lightFromAloft"

  /** Lights every standard material of `holder` but those of `except` with `beam`, in the scene's units, coming from `toward`; none puts it out. */
  static set(holder: Object3D, toward: Vector3 | undefined, beam: readonly [number, number, number] | undefined, except?: ReadonlySet<Material>): void {
    holder.traverse(child => {
      if (!(child instanceof Mesh)) return
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        if (!(material instanceof MeshStandardMaterial) || except?.has(material)) continue
        if (!beam || !toward) {
          LightFromAloft.of(material)?.beam.value.setRGB(0, 0, 0)
          continue
        }
        const uniforms = LightFromAloft.of(material) ?? LightFromAloft.patch(material)
        uniforms.toward.value.copy(toward)
        uniforms.beam.value.setRGB(beam[0], beam[1], beam[2])
      }
    })
  }

  /** What `material` is lit with, if it ever was. */
  static of(material: Material): AloftUniforms | undefined {
    return material.userData[LightFromAloft.KEY] as AloftUniforms | undefined
  }

  private static patch(material: MeshStandardMaterial): AloftUniforms {
    const uniforms: AloftUniforms = { toward: { value: new Vector3(0, 1, 0) }, beam: { value: new Color(0, 0, 0) } }
    material.userData[LightFromAloft.KEY] = uniforms
    const previous = material.onBeforeCompile
    const previousKey = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      shader.uniforms.aloftToward = uniforms.toward
      shader.uniforms.aloftBeam = uniforms.beam
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 aloftToward;\nuniform vec3 aloftBeam;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{
  vec3 aloftView = normalize((viewMatrix * vec4(aloftToward, 0.0)).xyz);
  totalEmissiveRadiance += diffuseColor.rgb * RECIPROCAL_PI * aloftBeam * max(0.0, dot(normal, aloftView));
}`)
    }
    material.customProgramCacheKey = () => `${previousKey}|light-from-aloft`
    material.needsUpdate = true
    return uniforms
  }
}
