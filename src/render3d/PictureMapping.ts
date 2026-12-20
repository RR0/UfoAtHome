/** A picture resampled from a pinhole render rather than drawn through one (see EquidistantProjectionPass). */
export type ResampledKind = "equidistant" | "cylindrical" | { pitchRad: number }

/**
 * Which direction a point of a resampled picture stands for, and back: the one mapping the pass's shaders, its cube, the point sources
 * drawn at the picture's own pixels and every aim at the scene (hover, occlusion) have to agree on.
 *
 * All pin the picture's half-height to half its vertical field. The EQUIDISTANT one, a fisheye lens, puts every direction as far from the
 * centre as its angle off the axis (`r = f·θ`). The CYLINDRICAL one, a curved screen's seen from its centre of curvature, puts it across by
 * the angle it is turned about the vertical (`x = f·λ`) and up by the tangent of its height (`y = f·tan φ`): the vertical is a pinhole's,
 * the horizontal goes evenly round the eye.
 *
 * Points of the picture are in its normalised coordinates (-1 to 1 each way); directions in the camera's (x right, y up, -z ahead).
 */
export class PictureMapping {
  /** At the usual field, put the horizon on a row of the picture. The eye's pitch is
   * relative to the local horizontal. Ease the tilt back to zero for a view of the
   * poles, where longitude ceases to be defined and the horizon is out of frame. */
  static eye(q: {x: number, y: number, z: number, w: number}): { pitchRad: number } {
    const pitch = Math.asin(Math.max(-1, Math.min(1, 2 * (q.w * q.x - q.y * q.z))))
    const t = Math.max(0, Math.min(1, (Math.abs(pitch) * 180 / Math.PI - 50) / 25))
    return { pitchRad: pitch * (1 - t * t * (3 - 2 * t)) }
  }

  /** Compress angular distances about the horizon BEFORE tilting back to
   * camera space. This keeps latitude zero on one row even when the field
   * contains the zenith. Limit the scaled latitude in tall frames too.
   * Beyond a hemisphere the correction fades to the original radial map. */
  static eyeWeight(half: number, aspect: number): number {
    const t = Math.max(0, Math.min(1, (136 - half * Math.max(Math.hypot(aspect, 1), 2.0) * 180 / Math.PI) / 66))
    return t * t * (3 - 2 * t)
  }

  /** 0 radial, 1 cylindrical, 3 plus the signed tilt (under one radian) for an eye. */
  static shaderCode(kind: ResampledKind): number {
    return kind === "cylindrical" ? 1 : kind === "equidistant" ? 0 : 3 + kind.pitchRad
  }

  // Horizontal scale between uniform longitude and true parallel length. A small
  // vertical correction at the outer edges limits shear and keeps a 60° 16:9 view
  // on a single source. The fourth power leaves the central field nearly unchanged.
  private static readonly PARALLEL = 0.6
  private static readonly EDGE = 0.19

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
    if (typeof kind === "object") {
      const k = this.eyeWeight(halfFovRad, aspect)
      if (k > 0.0001) {
        const pitch = Math.min(1, 2 * k) * kind.pitchRad
        const u = ax * k
        const lat = (ay + pitch) * k / (1 + this.EDGE * u ** 4)
        const parallel = Math.cos(lat)
        const lon = u / (1 - this.PARALLEL * (1 - parallel))
        const x = parallel * Math.sin(lon), f = parallel * Math.cos(lon), up = Math.sin(lat)
        const radius = Math.hypot(x, up)
        const theta = k === 1 ? 0 : Math.atan2(radius, f) / k
        const scale = k === 1 ? 1 : radius > 1e-9 ? Math.sin(theta) / radius : 1 / k
        const front = k === 1 ? f : Math.cos(theta)
        return { x: x * scale, y: up * scale * Math.cos(pitch) - front * Math.sin(pitch),
          z: -front * Math.cos(pitch) - up * scale * Math.sin(pitch) }
      }
    }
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
    if (typeof kind === "object") {
      const k = this.eyeWeight(halfFovRad, aspect)
      if (k > 0.0001) {
        const pitch = Math.min(1, 2 * k) * kind.pitchRad
        const straight = (-direction.z * Math.cos(pitch) - direction.y * Math.sin(pitch)) / length
        const height = (direction.y * Math.cos(pitch) - direction.z * Math.sin(pitch)) / length
        const side = direction.x / length
        const radius = Math.hypot(side, height)
        const arc = k === 1 ? 0 : k * Math.atan2(radius, straight)
        const scale = k === 1 ? 1 : radius > 1e-9 ? Math.sin(arc) / radius : k
        const x = side * scale, up = height * scale, level = k === 1 ? straight : Math.cos(arc)
        const parallel = Math.hypot(x, level)
        const u = Math.atan2(x, level) * (1 - this.PARALLEL * (1 - parallel))
        const v = Math.atan2(up, parallel) * (1 + this.EDGE * u ** 4) - k * pitch
        return { ndcX: u / (k * aspect * halfFovRad), ndcY: v / (k * halfFovRad) }
      }
    }
    const stretch = sin < 1e-9 ? 1 : theta / sin
    return { ndcX: ((direction.x / length) * stretch) / (aspect * halfFovRad), ndcY: ((direction.y / length) * stretch) / halfFovRad }
  }

  /**
   * The widest angle from the axis the picture reaches: its corner. Under `r = f·θ` it is simply the half-field scaled by the frame's own
   * diagonal, 61 degrees for a 60 degree vertical field on 16:9; on a cylinder, the corner turned the most and raised the most.
   */
  static cornerHalfAngleDeg(kind: ResampledKind, fovDeg: number, aspect: number): number {
    if (typeof kind === "object" && this.eyeWeight(fovDeg * Math.PI / 360, aspect) > 0.0001) {
      const half = fovDeg * Math.PI / 360
      const top = this.direction(kind, 1, 1, half, aspect)!
      const bottom = this.direction(kind, 1, -1, half, aspect)!
      return Math.acos(-Math.max(top.z, bottom.z)) * 180 / Math.PI
    }
    if (kind !== "cylindrical") return (fovDeg / 2) * Math.hypot(aspect, 1)
    const tanHalf = Math.tan((fovDeg / 2) * Math.PI / 180)
    const turn = Math.min(aspect * tanHalf, Math.PI)
    return (Math.acos(Math.cos(turn) / Math.hypot(1, tanHalf)) * 180) / Math.PI
  }

  /**
   * `tan` of half the vertical field a pinhole render as wide (per its height) as the picture needs to hold every direction the picture
   * shows, or Infinity when no pinhole can (a picture reaching a quarter turn from its axis).
   */
  static sourceTanHalfY(kind: ResampledKind, fovDeg: number, aspect: number): number {
    if (typeof kind === "object" && this.eyeWeight(fovDeg * Math.PI / 360, aspect) > 0.0001) {
      const half = fovDeg * Math.PI / 360
      let extent = Math.tan(half)
      for (const y of [-1, 1]) {
        const d = this.direction(kind, 1, y, half, aspect)!
        if (d.z >= 0) return Infinity
        extent = Math.max(extent, d.x / (-d.z * aspect), Math.abs(d.y / d.z))
      }
      return extent
    }
    if (kind !== "cylindrical") {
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

  static readonly EYE_GLSL = `
float eyeWeight(float halfField, float aspect) {
  return smoothstep(0.0, 66.0, 136.0 - degrees(halfField * max(length(vec2(aspect, 1.0)), 2.0)));
}
float parallelScale(float radius) { return 1.0 - ${this.PARALLEL} * (1.0 - radius); }
float edgeScale(float u) { return 1.0 + ${this.EDGE} * u * u * u * u; }
`

  static readonly GLSL = `
${this.EYE_GLSL}
vec3 pictureDirection(vec2 ndc, float halfFovRad, float aspect, float projection) {
  vec2 angle = vec2(ndc.x * aspect, ndc.y) * halfFovRad;
  if (projection > 1.5) {
    float k = eyeWeight(halfFovRad, aspect);
    if (k > 0.0001) {
      float pitch = min(1.0, 2.0 * k) * (projection - 3.0);
      float u = k * angle.x;
      float lat = k * (angle.y + pitch) / edgeScale(u);
      float lon = u / parallelScale(cos(lat));
      vec3 d = vec3(cos(lat) * sin(lon), sin(lat), -cos(lat) * cos(lon));
      if (k < 1.0) {
        float r = length(d.xy);
        float theta = atan(r, -d.z) / k;
        d = vec3(d.xy * (r > 1e-7 ? sin(theta) / r : 1.0 / k), -cos(theta));
      }
      return vec3(d.x, d.y * cos(pitch) + d.z * sin(pitch), d.z * cos(pitch) - d.y * sin(pitch));
    }
  } else if (projection > 0.5) {
    float tanHalf = tan(halfFovRad);
    float turn = ndc.x * aspect * tanHalf;
    if (abs(turn) > 3.14159265) return vec3(0.0);
    return normalize(vec3(sin(turn), ndc.y * tanHalf, -cos(turn)));
  }
  float theta = length(angle);
  if (theta > 3.14159265) return vec3(0.0);
  if (theta < 1e-6) return vec3(0.0, 0.0, -1.0);
  return vec3(angle / theta * sin(theta), -cos(theta));
}
`
}
