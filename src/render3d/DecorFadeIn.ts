import { Material, Mesh, Object3D } from "three"

/** What a mesh was before its fade, put back at its end. */
interface FadedMesh {
  mesh: Mesh
  /** The materials it had: its own, changed in place for the fade, or a model's, shared with its other copies and swapped for a copy. */
  materials: Material | Material[]
  castShadow: boolean
  /** Of each material faded: the opacity it had, and whether it is dithered (opaque) or made more transparent (already transparent). */
  faded: { material: Material, opacity: number, dithered: boolean }[]
  /** The copies made of shared materials for the fade, freed at its end. */
  copies: Material[]
}

/**
 * Brings an object of the decor into the scene over some time, instead of in one frame: what a walk through a town plants ahead as the survey
 * answers (see SceneRenderer.addDecor) was popping up a building at a time a hundred metres off.
 *
 * Dithered, not transparent: an opaque surface is drawn with a share of its pixels left out, a different share at each pixel by a hash of where it
 * is (three's `alphaHash`), the share growing to all of them. It stays in the opaque pass, writes its depth and is not sorted, so a half-faded house
 * hides what is behind it where it is drawn, as a house does. What is already transparent (glass) is only made more so. Its shadow is cast once it
 * stands whole: three's shadow maps do not dither, and a shadow on the street before its house would be the very pop this takes away.
 *
 * A material shared with other copies of a loaded model (see DecorSystem.dispose) is swapped for a copy for the time of the fade, since fading it in
 * place would fade every copy of that model in the scene; the object's own materials are changed in place and put back.
 */
export class DecorFadeIn {
  /** How long an object takes to come in, ms. */
  static readonly DURATION_MS = 600

  private readonly meshes: FadedMesh[] = []
  private ended = false

  /** Starts the fade of `object`, drawn not at all until `set` says otherwise. */
  constructor(readonly object: Object3D) {
    object.traverse(child => {
      if (!(child instanceof Mesh)) return
      const shared = child.userData.sharedModel === true
      const own = new Set((child.userData.tintedMaterials as Material[] | undefined) ?? [])
      const materials = child.material as Material | Material[]
      const copies: Material[] = []
      const faded: FadedMesh["faded"] = []
      const fade = (material: Material): Material => {
        const used = shared && !own.has(material) ? material.clone() : material
        if (used !== material) copies.push(used)
        const dithered = !used.transparent
        faded.push({ material: used, opacity: used.opacity, dithered })
        if (dithered) {
          used.alphaHash = true
          used.needsUpdate = true
        }
        return used
      }
      child.material = Array.isArray(materials) ? materials.map(fade) : fade(materials)
      this.meshes.push({ mesh: child, materials, castShadow: child.castShadow, faded, copies })
      child.castShadow = false
    })
    this.set(0)
  }

  /** How far in it is, 0 to 1: eased, so that it neither starts nor ends at a jump. */
  set(share: number): void {
    if (this.ended) return
    const f = Math.min(Math.max(share, 0), 1)
    const eased = f * f * (3 - 2 * f)
    for (const { faded } of this.meshes) for (const { material, opacity } of faded) material.opacity = opacity * eased
  }

  /** Puts the object back as it was built: its materials, their opacity, its shadow. The copies made for the fade are freed. */
  end(): void {
    if (this.ended) return
    this.ended = true
    for (const { mesh, materials, castShadow, faded, copies } of this.meshes) {
      for (const { material, opacity, dithered } of faded) {
        material.opacity = opacity
        if (dithered && !copies.includes(material)) {
          material.alphaHash = false
          material.needsUpdate = true
        }
      }
      mesh.material = materials
      mesh.castShadow = castShadow
      for (const copy of copies) copy.dispose()
    }
  }
}
