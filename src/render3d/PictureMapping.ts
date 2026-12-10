/** A picture resampled from a pinhole render rather than drawn through one (see EquidistantProjectionPass). */
export type ResampledKind = "equidistant" | "cylindrical"

/**
 * Which direction a point of a resampled picture stands for, and back: the one mapping the pass's shaders, its cube, the point sources
 * drawn at the picture's own pixels and every aim at the scene (hover, occlusion) have to agree on.
 *
 * Both pin the picture's half-height to half its vertical field. The EQUIDISTANT one, an eye's, puts every direction as far from the
 * centre as its angle off the axis (`r = f·θ`). The CYLINDRICAL one, a curved screen's seen from its centre of curvature, puts it across by
 * the angle it is turned about the vertical (`x = f·λ`) and up by the tangent of its height (`y = f·tan φ`): the vertical is a pinhole's,
 * the horizontal goes evenly round the eye.
 *
 * Points of the picture are in its normalised coordinates (-1 to 1 each way); directions in the camera's (x right, y up, -z ahead).
 */
export class PictureMapping {
  /** The direction a point of the picture stands for, of unit length, or undefined where it stands for none (past straight behind). */
  static direction(kind: ResampledKind, ndcX: number, ndcY: number, halfFovRad: number, aspect: number): { x: number; y: number; z: number } | undefined {
    if (kind === "cylindrical") {
      const tanHalf = Math.tan(halfFovRad)
      const turn = ndcX * aspect * tanHalf
      if (Math.abs(turn) > Math.PI) return undefined
      const up = ndcY * tanHalf
      const length = Math.hypot(1, up)
      return { x: Math.sin(turn) / length, y: up / length, z: -Math.cos(turn) / length }
    }
    const ax = ndcX * aspect * halfFovRad
    const ay = ndcY * halfFovRad
    const theta = Math.hypot(ax, ay)
    if (theta < 1e-6) return { x: 0, y: 0, z: -1 }
    const sin = Math.sin(theta)
    return { x: (ax / theta) * sin, y: (ay / theta) * sin, z: -Math.cos(theta) }
  }

  /** The point of the picture a direction lands on: direction read backwards. Undefined for one the picture has no point for. */
  static ndc(kind: ResampledKind, direction: { x: number; y: number; z: number }, halfFovRad: number, aspect: number): { ndcX: number; ndcY: number } | undefined {
    const length = Math.hypot(direction.x, direction.y, direction.z)
    if (kind === "cylindrical") {
      const level = Math.hypot(direction.x, direction.z)
      if (level === 0) return undefined
      const tanHalf = Math.tan(halfFovRad)
      return { ndcX: Math.atan2(direction.x, -direction.z) / (aspect * tanHalf), ndcY: direction.y / level / tanHalf }
    }
    if (length === 0 || direction.z >= length) return undefined
    const theta = Math.acos(Math.min(1, -direction.z / length))
    const sin = Math.sin(theta)
    const stretch = sin < 1e-9 ? 1 : theta / sin
    return { ndcX: ((direction.x / length) * stretch) / (aspect * halfFovRad), ndcY: ((direction.y / length) * stretch) / halfFovRad }
  }

  /**
   * The widest angle from the axis the picture reaches: its corner. Under `r = f·θ` it is simply the half-field scaled by the frame's own
   * diagonal, 61 degrees for a 60 degree vertical field on 16:9; on a cylinder, the corner turned the most and raised the most.
   */
  static cornerHalfAngleDeg(kind: ResampledKind, fovDeg: number, aspect: number): number {
    if (kind === "equidistant") return (fovDeg / 2) * Math.hypot(aspect, 1)
    const tanHalf = Math.tan((fovDeg / 2) * Math.PI / 180)
    const turn = Math.min(aspect * tanHalf, Math.PI)
    return (Math.acos(Math.cos(turn) / Math.hypot(1, tanHalf)) * 180) / Math.PI
  }

  /**
   * `tan` of half the vertical field a pinhole render as wide (per its height) as the picture needs to hold every direction the picture
   * shows, or Infinity when no pinhole can (a picture reaching a quarter turn from its axis).
   */
  static sourceTanHalfY(kind: ResampledKind, fovDeg: number, aspect: number): number {
    if (kind === "equidistant") {
      const cornerRad = (PictureMapping.cornerHalfAngleDeg(kind, fovDeg, aspect) * Math.PI) / 180
      return cornerRad >= Math.PI / 2 ? Infinity : Math.tan(cornerRad) / Math.hypot(aspect, 1)
    }
    const tanHalf = Math.tan((fovDeg / 2) * Math.PI / 180)
    const turn = aspect * tanHalf
    if (turn >= Math.PI / 2) return Infinity
    // The side's top corner, turned the most and raised by the tangent over the level distance, which is shorter there.
    return Math.max(tanHalf / Math.cos(turn), Math.tan(turn) / aspect)
  }

  /** Half the picture's height, in the tangent a pinhole measures at the centre: the radians it holds there, `tan` of them on a cylinder,
   * whose vertical is a pinhole's. Over a source's own half-height in the same units, the source's pixels per picture pixel there. */
  static centreHalfHeight(kind: ResampledKind, halfFovRad: number): number {
    return kind === "cylindrical" ? Math.tan(halfFovRad) : halfFovRad
  }

  /**
   * The same mapping in GLSL: `pictureDirection(ndc, halfFovRad, aspect, cylindrical)`, `cylindrical` 1 for the cylinder and 0 for the eye.
   * A zero vector where the picture stands for no direction.
   */
  static readonly GLSL = `
vec3 pictureDirection(vec2 ndc, float halfFovRad, float aspect, float cylindrical) {
  if (cylindrical > 0.5) {
    float tanHalf = tan(halfFovRad);
    float turn = ndc.x * aspect * tanHalf;
    if (abs(turn) > 3.14159265) return vec3(0.0);
    return normalize(vec3(sin(turn), ndc.y * tanHalf, -cos(turn)));
  }
  vec2 angle = vec2(ndc.x * aspect, ndc.y) * halfFovRad;
  float theta = length(angle);
  if (theta > 3.14159265) return vec3(0.0);
  if (theta < 1e-6) return vec3(0.0, 0.0, -1.0);
  return vec3(angle / theta * sin(theta), -cos(theta));
}
`
}
