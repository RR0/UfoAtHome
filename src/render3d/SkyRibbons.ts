import { DoubleSide, MeshBasicMaterial, type Mesh } from "three"
import { FiniteLight } from "./FiniteLight.js"
import { PointSources } from "./PointSources.js"

/**
 * The ribbons the sky's moving lights leave — a meteor's streak, a comet's tail, a re-entering piece's
 * train — as one kind of thing, so that they can be drawn into the eye's picture at its own pixels
 * with the points (see PointLayerPass).
 *
 * They were drawn into the render the picture is resampled from, which carries about two fifths of
 * the picture's pixels per radian at the centre of a 70 degree field: a streak a fraction of a degree
 * wide came out a staircase of blocks two and a half pixels across. Drawn at the picture's pixels,
 * with four samples to an edge, it is as fine as the picture.
 */
export class SkyRibbons {

  /**
   * The material every one of them is drawn with: additive and unlit, like every emitting thing in
   * this sky; fog off, since they are at the distance of the stars and not inside the weather; both
   * sides, since a band built from a cross product faces whichever way the geometry took it.
   */
  static material(): MeshBasicMaterial {
    const material = new MeshBasicMaterial({ vertexColors: true, depthWrite: false, fog: false, side: DoubleSide })
    FiniteLight.adds(material)
    return material
  }

  /** Marks a ribbon so that a renderer can find it without being told of each (as PointSources.track). */
  static track(ribbon: Mesh): void {
    ribbon.userData.skyRibbon = true
  }

  private static readonly twins = new WeakMap<MeshBasicMaterial, MeshBasicMaterial>()

  /** The same ribbon material, to be drawn into the picture itself: see PointSources.outputMaterial. */
  static outputMaterial(material: MeshBasicMaterial): MeshBasicMaterial {
    let twin = SkyRibbons.twins.get(material)
    if (twin) {
      if (twin.map !== material.map) {
        twin.map = material.map
        twin.needsUpdate = true
      }
      return twin
    }
    twin = SkyRibbons.material()
    twin.map = material.map
    twin.depthTest = false
    twin.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, PointSources.output)
      shader.vertexShader = SkyRibbons.patchOutput(shader.vertexShader)
      shader.fragmentShader = SkyRibbons.patchOutputFragment(shader.fragmentShader)
    }
    twin.customProgramCacheKey = () => "sky-ribbon-output-cut"
    SkyRibbons.twins.set(material, twin)
    material.addEventListener("dispose", SkyRibbons.disposeTwin)
    return twin
  }

  private static disposeTwin({ target }: { target: MeshBasicMaterial }): void {
    target.removeEventListener("dispose", SkyRibbons.disposeTwin)
    SkyRibbons.twins.get(target)?.dispose()
    SkyRibbons.twins.delete(target)
  }

  /** Each vertex where the picture has it, and the way it is seen, for the fragments between them to be hidden one by one (see patchOutputFragment). */
  static patchOutput(vertexShader: string): string {
    return vertexShader
      .replace("void main() {", `${PointSources.OUTPUT_UNIFORMS_GLSL}\nvarying vec3 vSkyDirection;\nvoid main() {`)
      .replace(PointSources.PROJECT_ANCHOR, `${PointSources.PROJECT_ANCHOR}
        vSkyDirection = normalize(mvPosition.xyz);
        ${PointSources.OUTPUT_PROJECTION_GLSL.replace("vColor.rgb *= 1.0 - covered;", "")}`)
  }

  /**
   * What stands in front of the sky taken off at each pixel, not at each vertex as a point's is: a streak is narrower than the horizon is sharp, but
   * a rocket's cloud twenty degrees across has a vertex every few degrees, and shone over the sea under the horizon and round the clouds in
   * triangles.
   */
  static patchOutputFragment(fragmentShader: string): string {
    return fragmentShader
      .replace("void main() {", `${PointSources.COVER_UNIFORMS_GLSL}\nvoid main() {`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${PointSources.COVER_FRAGMENT_GLSL}`)
  }
}
