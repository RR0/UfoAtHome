import { Matrix3, Vector3 } from "three"
import type { Material } from "three"

/**
 * A resolved source is much brighter than the sky. The cloud picture's alpha
 * includes the air in front of the deck and is unsuitable for the direct beam.
 * Add the transmitted disc after the decks (last order < 5.9), before rain (6).
 * Opaque foreground depth and the eclipse cut still apply.
 */
export class DiscTransmission {
  static readonly ORDER = 5.9
  private readonly samples = new Matrix3()
  private readonly right = new Vector3()
  private readonly up = new Vector3()
  /** Same quadrature for the resolved source and for rays cast from the ground. */
  readonly directions = Array.from({ length: 9 }, () => new Vector3())

  /**
   * Sample the centre and a ring of neighbours in the tangent plane. This keeps
   * an edge crossing the disc from switching the whole source on or off. Return
   * the mean of the same bilinear field for unresolved glare and reflections.
   */
  update(direction: Vector3, radius: number, transmission: (ray: Vector3) => number): number {
    const right = this.right.set(-direction.z, 0, direction.x)
    if (right.lengthSq() < 1e-12) right.set(1, 0, 0)
    right.normalize()
    this.up.crossVectors(right, direction)
    const values = this.samples.elements
    let mean = 0
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      // Extend the rim value into each corner. Rays outside the disc could
      // otherwise light its edge through an opening beyond the Sun.
      const offset = x && y ? radius * Math.SQRT1_2 : radius
      const ray = this.directions[3 * (y + 1) + x + 1].copy(direction).addScaledVector(right, offset * x).addScaledVector(this.up, offset * y).normalize()
      const t = transmission(ray)
      values[3 * (y + 1) + x + 1] = t
      mean += t * DiscTransmission.WEIGHTS[Math.abs(x) + Math.abs(y)]
    }
    right.multiplyScalar(1 / radius)
    this.up.multiplyScalar(1 / radius)
    return mean
  }

  // Over the unit disc E[|x|] = 4/(3π) and E[|xy|] = 1/(2π).
  static readonly WEIGHTS = [1 - 13 / (6 * Math.PI), 5 / (12 * Math.PI), 1 / (8 * Math.PI)] as const

  /** Apply before the half-float clamp, so a filter can reveal a faint disc. */
  apply(material: Material): void {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      shader.uniforms.discRays = { value: this.samples }
      shader.uniforms.discRight = { value: this.right }
      shader.uniforms.discUp = { value: this.up }
      shader.vertexShader = `
        uniform vec3 discRight, discUp;
        varying vec2 discOffset;
      ` + shader.vertexShader.replace("#include <logdepthbuf_vertex>", `
        #include <logdepthbuf_vertex>
        // The shell locates the disc in angle only. Even terrain beyond the
        // shell has to pass in front of it.
        #ifdef USE_REVERSED_DEPTH_BUFFER
          gl_Position.z = 0.0;
        #else
          gl_Position.z = gl_Position.w;
        #endif
        vec3 discRay = normalize(mvPosition.xyz) * mat3(viewMatrix);
        discOffset = vec2(dot(discRight, discRay), dot(discUp, discRay));`)
      shader.fragmentShader = `
        uniform mat3 discRays;
        varying vec2 discOffset;
        vec3 discWeights(float x) {
          x = clamp(x, -1.0, 1.0);
          return vec3(max(-x, 0.0), 1.0 - abs(x), max(x, 0.0));
        }
      ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
        outgoingLight *= dot(discWeights(discOffset.x), discRays * discWeights(discOffset.y));
        #include <opaque_fragment>`)
    }
  }
}
