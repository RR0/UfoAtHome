import { Vector2, type MeshLambertMaterial } from "three"
import type { RoadSurface } from "./terrain/RoadProvider.js"

/** Shared by the road network and bridge decks. Only draped tracks have worn edges. */
export class RoadGrain {
  /** Linear-light albedos, from what these surfaces actually are: fresh asphalt is very dark and
   * weathers pale, desert gravel is the ground it was cut from, a dirt track is that ground wet or
   * compacted. Lit by the scene's own lights like everything else — nothing is tinted here. */
  static readonly ALBEDO: Record<RoadSurface, [number, number, number]> = {
    paved: [0.16, 0.16, 0.17],
    gravel: [0.42, 0.38, 0.31],
    dirt: [0.34, 0.28, 0.21]
  }

  /**
   * How much the grain of the surface varies its colour, by surface. Asphalt is mottled but even: its aggregate is a few millimetres, finer than any pixel past
   * a metre, and its repairs a shade apart. At 0.8 the octaves summed to nearly twice and nearly nothing of the albedo at the observer's feet, which is a
   * cobbled or stony track, not a street (Rue Maurice Thorez in Nanterre read as one). Gravel and dirt are as uneven as that.
   */
  private static readonly GRAIN_CONTRAST: Record<RoadSurface, number> = { paved: 0.25, gravel: 1.1, dirt: 1.1 }

  /**
   * The grain of a surface: asphalt is mottled, patched and gritty, and a lit road that is one flat colour reads as a picture lying on the ground. Read in the
   * surface's own metres (see GrassDetail on why not the world's), so that it goes by under a moving observer as a road does, and fading with the distance, as
   * each scale of it is let go of before it is finer than a pixel.
   */
  static install(material: MeshLambertMaterial, surface: RoadSurface, origin = new Vector2(), track = false): void {
    const contrast = RoadGrain.GRAIN_CONTRAST[surface]
    material.onBeforeCompile = shader => {
      if (track) shader.defines = { ...shader.defines, TRACK_WEAR: "" }
      shader.uniforms.uRoadOrigin = { value: origin }
      shader.uniforms.uRoadContrast = { value: contrast }
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vRoadXZ;\nuniform vec2 uRoadOrigin;\n#ifdef TRACK_WEAR\nattribute float trackWear;\nvarying float vWear;\n#endif")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoadXZ = position.xz + uRoadOrigin;\n#ifdef TRACK_WEAR\nvWear = trackWear;\n#endif")
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec2 vRoadXZ;
uniform float uRoadContrast;
#ifdef TRACK_WEAR
varying float vWear;
#endif
float roadHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float roadNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), f.x), mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
        .replace("#include <map_fragment>", `#include <map_fragment>
{
  float eye = length(vViewPosition);
  // Repairs and wear in patches a few metres across, then the aggregate, then the grit under the wheels.
  float grain = (roadNoise(vRoadXZ * 0.45) - 0.5) * 0.55 * (1.0 - smoothstep(80.0, 260.0, eye))
    + (roadNoise(vRoadXZ * 3.1) - 0.5) * 0.5 * (1.0 - smoothstep(30.0, 110.0, eye))
    + (roadNoise(vRoadXZ * 13.0) - 0.5) * 0.7 * (1.0 - smoothstep(9.0, 40.0, eye))
    + (roadNoise(vRoadXZ * 47.0) - 0.5) * 0.7 * (1.0 - smoothstep(2.5, 12.0, eye));
  diffuseColor.rgb *= 1.0 + grain * uRoadContrast;
#ifdef TRACK_WEAR
  // Small patches of earth showing among the blades, then a continuous bed.
  // Keep the full mapped width at distances where the verge is lost.
  float wear = clamp(vWear, 0., 1.);
  float broken = wear + wear * (1. - wear) * (1.9 * grain + 1.7 * (roadNoise(vRoadXZ * 1.7) - 0.5));
  diffuseColor.a *= mix(smoothstep(0.02, 0.93, broken), 1., smoothstep(12., 35., eye));
#endif
}`)
    }
    // A different program from every other Lambert material, which three tells apart by this key.
    material.customProgramCacheKey = () => track ? "rr0-track-grain" : "rr0-road-grain"
  }
}
