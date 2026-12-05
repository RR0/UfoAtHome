import { Vector2 } from "three"
import type { MeshLambertMaterial } from "three"

/**
 * The grain of grass on the ground the aerial photograph shows as green.
 *
 * The patch's photograph is a metre or two a pixel at best, so a lawn stood on is a smooth green smear a
 * few metres from the eye. What the eye expects of grass at that range is not a picture but a texture: tufts,
 * bare and thick patches, from a hand's width to a few metres. This adds it in the material, to the ground's
 * own colour, where that colour says grass — and nowhere else, so a road, a roof or bare earth keeps what the
 * photograph shows.
 *
 * Drawn from nothing: a sum of value-noise octaves in the patch's own metres, so it stays on the ground as
 * the observer walks (the patch moves with the world, not with the camera) and needs no picture, no
 * download and no credit. Each octave is let go of with distance before its pattern is finer than a pixel,
 * which is what keeps the far field from shimmering and costs the far field nothing.
 *
 * Which ground is grass is read off the photograph's own pixels: green outweighing red and blue together
 * (the "excess green" of remote sensing, 2G − R − B, over the brightness). That is a reading of a photograph taken some other
 * day, so a field mown, burnt or dry since reads as what it was then; a dark roof or a shadow can pass for
 * leaves. It is a detail on the picture, never a claim about the ground.
 *
 * Bare earth has the same trouble: a desert flat or a ploughed field seen from the road is a beige smear a few metres off, where the
 * eye expects crust and sand, clods and gravel. The ground that is not grass and whose light is warm (more red than blue, as soil,
 * sand and dry stubble are, and asphalt, concrete and grey roofs are not) is given a grain of its own, without the colour of grass.
 */
export class GrassDetail {
  /**
   * Excess green over the whole brightness, in linear light, from which the ground starts to count as grass,
   * and where it counts fully. A share of the light rather than an amount of it, so a lit field and one in
   * shadow read alike, and a tan stubble (a little more green than red and blue, at 0.1 or so) does not.
   */
  static readonly GREEN_FROM = 0.22
  static readonly GREEN_FULL = 0.5

  /**
   * How far the grain swings the ground's brightness at most, either way, with every octave in play. Grass
   * seen from a metre or two is that contrasty and no more.
   */
  static readonly CONTRAST = 0.5

  /**
   * Red over blue, over the whole brightness in linear light, from which ground that is not grass starts to count as bare earth, and
   * where it counts fully; and from where it stops counting, so a tiled roof (0.6 and up) keeps what the photograph shows. Asphalt,
   * concrete and grey roofs stay under the first. Measured on the photograph of Socorro's flat: 0.07 to 0.21 for nine pixels in ten.
   */
  static readonly WARM_FROM = 0.05
  static readonly WARM_FULL = 0.1
  static readonly WARM_UNTIL = 0.45

  /** How far the grain of bare earth swings its brightness at most, either way: a dry crust is flatter than grass. */
  static readonly SOIL_CONTRAST = 0.4

  /**
   * Puts the grain into the material's own shader. Safe to call once per material.
   *
   * By default it is laid where the material's own colour is green (the aerial photograph), and that of bare earth where it is warm
   * and not green. With
   * `everywhere`, on a surface that is grass by construction (the top of a terrace of cultivated land), it
   * is laid wherever the surface is, whatever its flat colour.
   *
   * The pattern is read in the surface's OWN metres, never in the world's: the world is the camera's frame
   * (it slides under a walking observer, see SceneRenderer.updateDecorAnchoring), so a pattern read from it
   * would stay where it is on the screen while the ground went by under it. The surface's own metres move
   * with the surface. For a patch of terrain, which is rebuilt as the observer drives on, `material.userData
   * .grassOrigin` says where the patch's own origin stands from one fixed point of the recording, so that
   * the grain is the same grain from one patch to the next.
   */
  static install(material: MeshLambertMaterial, everywhere = false): void {
    const origin = new Vector2()
    material.userData.grassOrigin = origin
    material.onBeforeCompile = shader => {
      shader.uniforms.uGrassContrast = { value: GrassDetail.CONTRAST }
      shader.uniforms.uSoilContrast = { value: GrassDetail.SOIL_CONTRAST }
      shader.uniforms.uGrassOrigin = { value: origin }
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vGrassPatchXZ;\nuniform vec2 uGrassOrigin;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrassPatchXZ = position.xz + uGrassOrigin;")
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec2 vGrassPatchXZ;
uniform float uGrassContrast;
uniform float uSoilContrast;
float grassHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float grassNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grassHash(i), grassHash(i + vec2(1.0, 0.0)), f.x), mix(grassHash(i + vec2(0.0, 1.0)), grassHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
        .replace("#include <map_fragment>", `#include <map_fragment>
{
  float lightness = diffuseColor.r + diffuseColor.g + diffuseColor.b;
  float green = (2.0 * diffuseColor.g - diffuseColor.r - diffuseColor.b) / max(lightness, 0.001);
  float lit = smoothstep(0.02, 0.06, lightness);
  float grass = ${everywhere ? "1.0" : `smoothstep(${GrassDetail.GREEN_FROM.toFixed(4)}, ${GrassDetail.GREEN_FULL.toFixed(4)}, green) * lit`};
  float eye = length(vViewPosition);
  // Patches of thick and thin grass, then tufts, then blades: each let go of before it is finer than a pixel.
  // The patches are kept faint: a band of shadow a hand's breadth wide (a trunk's) is lost in a coarse grain.
  float grain = (grassNoise(vGrassPatchXZ * 0.35) - 0.5) * 0.5 * (1.0 - smoothstep(60.0, 220.0, eye))
    + (grassNoise(vGrassPatchXZ * 1.7) - 0.5) * 0.55 * (1.0 - smoothstep(25.0, 90.0, eye))
    + (grassNoise(vGrassPatchXZ * 6.3) - 0.5) * 0.7 * (1.0 - smoothstep(8.0, 35.0, eye))
    + (grassNoise(vGrassPatchXZ * 21.0) - 0.5) * 0.6 * (1.0 - smoothstep(2.5, 12.0, eye));
  float d = grain * uGrassContrast * grass;
  diffuseColor.rgb *= vec3(1.0 + d * 1.1, 1.0 + d, 1.0 + d * 1.25);${everywhere ? "" : `
  // Bare earth: crust and drifted sand by the metre, clods and hummocks, gravel, grit, and the odd pebble lighter than the ground round
  // it; darker where it is denser or damper, and a little warmer there, as soil is.
  float warm = (diffuseColor.r - diffuseColor.b) / max(lightness, 0.001);
  float soil = (1.0 - grass) * (1.0 - smoothstep(${GrassDetail.GREEN_FROM.toFixed(4)}, ${GrassDetail.GREEN_FULL.toFixed(4)}, green)) * lit
    * smoothstep(${GrassDetail.WARM_FROM.toFixed(4)}, ${GrassDetail.WARM_FULL.toFixed(4)}, warm) * (1.0 - smoothstep(${GrassDetail.WARM_UNTIL.toFixed(4)}, ${(GrassDetail.WARM_UNTIL + 0.15).toFixed(4)}, warm));
  // Nature is not laid on a grid: each octave is turned its own way, and all of them pushed about by a slow swirl of the ground's own,
  // so that no row of clods or band of gravel lines up with another, or with the patch's axes.
  vec2 soilXZ = vGrassPatchXZ + (vec2(grassNoise(vGrassPatchXZ * 0.25 + 3.0), grassNoise(vGrassPatchXZ * 0.25 + 11.0)) - 0.5) * 0.8;
  // Each octave let go of as the ground a pixel covers goes from a quarter of its pattern to half of it, along either axis: at a
  // grazing glance a pixel covers far more ground down the view than across it, and an octave let go of by the distance alone came
  // out in streaks.
  vec2 footprint = fwidth(soilXZ);
  float across = max(footprint.x, footprint.y);
  float earth = (grassNoise(mat2(0.80, -0.60, 0.60, 0.80) * soilXZ * 0.22 + 17.0) - 0.5) * 0.6 * (1.0 - smoothstep(0.25, 0.5, across * 0.22))
    + (grassNoise(mat2(0.28, 0.96, -0.96, 0.28) * soilXZ * 1.3 + 31.0) - 0.5) * 0.7 * (1.0 - smoothstep(0.25, 0.5, across * 1.3))
    + (grassNoise(mat2(-0.50, 0.87, -0.87, -0.50) * soilXZ * 7.0 + 53.0) - 0.5) * 0.7 * (1.0 - smoothstep(0.25, 0.5, across * 7.0))
    + (grassNoise(mat2(0.96, 0.28, -0.28, 0.96) * soilXZ * 26.0 + 71.0) - 0.5) * 0.45 * (1.0 - smoothstep(0.25, 0.5, across * 26.0))
    + smoothstep(0.82, 0.92, grassNoise(mat2(0.60, 0.80, -0.80, 0.60) * soilXZ * 11.0 + 97.0)) * 0.5 * (1.0 - smoothstep(0.2, 0.4, across * 11.0));
  float e = earth * uSoilContrast * soil;
  diffuseColor.rgb *= vec3(1.0 + e * 0.9, 1.0 + e, 1.0 + e * 1.15);`}
}`)
    }
    // A different program from every other Lambert material, which three tells apart by this key.
    material.customProgramCacheKey = () => everywhere ? "rr0-grass-detail-everywhere" : "rr0-grass-detail"
  }
}
