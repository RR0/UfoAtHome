import { Matrix4, Vector4, type Object3D } from "three"

/**
 * The sky's light the ground loses under and beside the bodies that stand on it. A shadow map only takes away the light of a lamp or of
 * the Sun: the sky's own came whole to the ground under a car, which then seemed to float, all the more in a scene the sky alone lights.
 *
 * Each body is a box held off the ground (a car's floor on its wheels). The share of the sky it hides from a point of the ground is known
 * exactly: the form factor of a rectangle seen from a surface, parallel to it for the floor, square to it for the sides.
 */
export class GroundOcclusion {
  /** How many bodies the ground's shader reads: the nearest to the eye. */
  static readonly MAX_BODIES = 8

  readonly count = { value: 0 }
  /** From the scene to each body's own axes, its middle on the ground at the origin. */
  readonly toBody = { value: Array.from({ length: GroundOcclusion.MAX_BODIES }, () => new Matrix4()) }
  /** Each body's half width, half length, and the heights of its floor and of its top, metres. */
  readonly box = { value: Array.from({ length: GroundOcclusion.MAX_BODIES }, () => new Vector4()) }

  /** States the bodies that stand on the ground now, the nearest first. */
  set(bodies: { group: Object3D, widthM: number, lengthM: number, floorM: number, topM: number }[]): void {
    this.count.value = Math.min(bodies.length, GroundOcclusion.MAX_BODIES)
    for (let i = 0; i < this.count.value; i++) {
      const { group, widthM, lengthM, floorM, topM } = bodies[i]
      group.updateWorldMatrix(true, false)
      this.toBody.value[i].copy(group.matrixWorld).invert()
      this.box.value[i].set(widthM / 2, lengthM / 2, floorM, topM)
    }
  }

  /** The share of the sky's light a box hides from a point of the ground, in the box's own axes: what the shader below computes. */
  static hidden(x: number, y: number, z: number, box: Vector4): number {
    const floor = Math.max(box.z - y, 0.01), top = Math.max(box.w - y, floor)
    const corner = (a: number, b: number) => {
      const p = Math.hypot(floor, a), q = Math.hypot(floor, b)
      return a / p * Math.atan(b / p) + b / q * Math.atan(a / q)
    }
    const side = (away: number, from: number, to: number) => {
      if (away <= 0) return 0
      const low = Math.hypot(away, floor), high = Math.hypot(away, top)
      return away / low * (Math.atan(to / low) - Math.atan(from / low)) - away / high * (Math.atan(to / high) - Math.atan(from / high))
    }
    const x0 = -box.x - x, x1 = box.x - x, z0 = -box.y - z, z1 = box.y - z
    return (corner(x1, z1) - corner(x0, z1) - corner(x1, z0) + corner(x0, z0)
      + side(Math.abs(x) - box.x, z0, z1) + side(Math.abs(z) - box.y, x0, x1)) / (2 * Math.PI)
  }

  /** The same in GLSL: `skySeenBeside(world)` is what is left of the sky's light at a point of the ground. */
  static readonly GLSL = `
uniform int uBodies;
uniform mat4 uToBody[${GroundOcclusion.MAX_BODIES}];
uniform vec4 uBodyBox[${GroundOcclusion.MAX_BODIES}];
float bodyCorner(float a, float b, float floorM) {
  float p = length(vec2(floorM, a)), q = length(vec2(floorM, b));
  return a / p * atan(b / p) + b / q * atan(a / q);
}
float bodySide(float away, float from, float to, float floorM, float topM) {
  if (away <= 0.) return 0.;
  float low = length(vec2(away, floorM)), high = length(vec2(away, topM));
  return away / low * (atan(to / low) - atan(from / low)) - away / high * (atan(to / high) - atan(from / high));
}
float skySeenBeside(vec3 world) {
  float seen = 1.;
  for (int i = 0; i < ${GroundOcclusion.MAX_BODIES}; i++) {
    if (i >= uBodies) break;
    vec3 p = (uToBody[i] * vec4(world, 1.)).xyz;
    vec4 box = uBodyBox[i];
    // Past six times its height, a body hides less than a hundredth of the sky's light.
    vec2 off = abs(p.xz) - box.xy;
    if (max(off.x, off.y) > 6. * box.w || p.y > box.w) continue;
    float floorM = max(box.z - p.y, .01), topM = max(box.w - p.y, floorM);
    vec2 a = -box.xy - p.xz, b = box.xy - p.xz;
    seen *= 1. - clamp((bodyCorner(b.x, b.y, floorM) - bodyCorner(a.x, b.y, floorM) - bodyCorner(b.x, a.y, floorM) + bodyCorner(a.x, a.y, floorM)
      + bodySide(off.x, a.y, b.y, floorM, topM) + bodySide(off.y, a.x, b.x, floorM, topM)) / 6.2831853, 0., 1.);
  }
  return seen;
}
`
}
