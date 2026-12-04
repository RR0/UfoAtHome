import { Material, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three"
import type { Object3D } from "three"
import type { RoomBox } from "./DecorSystem.js"

/**
 * The sky's light inside the model the witness sits in (see ModelCabin): what comes in by its windows, not the whole sky; and the light its walls
 * give back to one another of its lamps, which a room built round the witness has (see DecorSystem.setRoomLightFromLamps) and a model's own materials,
 * lit by the scene's few lights alone, had not: an airliner's cabin with its lights dimmed was black but where the nearest lamp fell.
 *
 * The light of the sky is the scene's, everywhere: a hemisphere and a photograph of the surroundings that every material takes whole (see
 * Reflections), with nothing in front of it. A model's inside was lit as if it had no roof and no walls: at night, the eye adapted to the stars, an
 * airliner's cabin was as bright as the wing outside. Only the surfaces in its box (see describeRoom) are dimmed, to the share of the eye's
 * surroundings its windows are (see DecorSystem.modelRoom's outsideShare): the wing, the bonnet, the roof outside keep the whole sky, and so does
 * the same model flying past elsewhere in the scene.
 */
export class CabinSky {
  private static readonly KEY = "cabinSky"

  /** Readies every standard material of `model` to be dimmed inside a cabin; idempotent. */
  static apply(model: Object3D): void {
    model.traverse(child => {
      if (!(child instanceof Mesh)) return
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) CabinSky.patch(material)
    })
  }

  /**
   * Puts the cabin of every material of `model` readied by `apply` where `room` is now (see describeRoom), its windows `share` of the sky, its walls
   * lit by one another with `between` (illuminance over π, per channel, in the scene's light).
   */
  static place(model: Object3D, room: Object3D, share: number, between: Vector3): void {
    room.updateWorldMatrix(true, false)
    const fromWorld = CabinSky.scratch.copy(room.matrixWorld).invert()
    const box = room.userData.box as RoomBox
    model.traverse(child => {
      if (!(child instanceof Mesh)) return
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        const uniforms = (material as Material).userData[CabinSky.KEY] as CabinUniforms | undefined
        if (!uniforms) continue
        uniforms.cabinFromWorld.value.copy(fromWorld)
        uniforms.cabinMin.value.set(...box.min)
        uniforms.cabinMax.value.set(...box.max)
        uniforms.cabinSkyShare.value = share
        uniforms.cabinLight.value.copy(between)
      }
    })
  }

  private static readonly scratch = new Matrix4()

  private static patch(material: Material): void {
    if (!(material instanceof MeshStandardMaterial) || material.userData[CabinSky.KEY]) return
    // Until placed, no cabin: an empty box, and the whole sky.
    const uniforms: CabinUniforms = {
      cabinFromWorld: { value: new Matrix4() },
      cabinMin: { value: new Vector3(1, 1, 1) },
      cabinMax: { value: new Vector3(-1, -1, -1) },
      cabinSkyShare: { value: 1 },
      cabinLight: { value: new Vector3() }
    }
    material.userData[CabinSky.KEY] = uniforms
    const previous = material.onBeforeCompile
    const previousKey = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCabinWorld;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvCabinWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;")
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCabinWorld;\nuniform mat4 cabinFromWorld;\nuniform vec3 cabinMin;\nuniform vec3 cabinMax;\nuniform float cabinSkyShare;\nuniform vec3 cabinLight;")
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
{
  vec3 inCabin = (cabinFromWorld * vec4(vCabinWorld, 1.0)).xyz;
  if (all(greaterThanEqual(inCabin, cabinMin)) && all(lessThanEqual(inCabin, cabinMax))) {
    reflectedLight.indirectDiffuse *= cabinSkyShare;
    reflectedLight.indirectSpecular *= cabinSkyShare;
    reflectedLight.indirectDiffuse += material.diffuseColor * cabinLight;
  }
}`)
    }
    material.customProgramCacheKey = () => `${previousKey}|cabin-sky`
    material.needsUpdate = true
  }
}

interface CabinUniforms {
  cabinFromWorld: { value: Matrix4 }
  cabinMin: { value: Vector3 }
  cabinMax: { value: Vector3 }
  cabinSkyShare: { value: number }
  cabinLight: { value: Vector3 }
}
