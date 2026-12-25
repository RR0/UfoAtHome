import { Group, Vector3, Vector4 } from "three"
import { describe, expect, it } from "vitest"
import { GroundOcclusion } from "../../src/render3d/terrain/GroundOcclusion.js"

/** Half width, half length, floor and top of a car's body. */
const car = new Vector4(0.8, 2.1, 0.2, 0.9)

/** The same share counted ray by ray over a cosine-weighted sky. */
function counted(x: number, z: number, box: Vector4): number {
  const steps = 500
  let hits = 0
  for (let i = 0; i < steps; i++) for (let j = 0; j < steps; j++) {
    const r = Math.sqrt((i + 0.5) / steps), a = 2 * Math.PI * (j + 0.5) / steps
    const d = [r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)]
    const spans = [[-box.x - x, box.x - x, d[0]], [box.z, box.w, d[1]], [-box.y - z, box.y - z, d[2]]]
      .map(([from, to, along]) => [Math.min(from / along, to / along), Math.max(from / along, to / along)])
    if (Math.max(0, ...spans.map(span => span[0])) < Math.min(...spans.map(span => span[1]))) hits++
  }
  return hits / steps ** 2
}

describe("GroundOcclusion", () => {
  it("hides from the ground the share of the sky that rays find hidden, under a car and beside it", () => {
    for (const [x, z] of [[0, 0], [0.7, 1.9], [0.9, 0], [1.5, 0.4], [0.3, 2.6], [1.4, 2.8], [4, 0]]) {
      expect(GroundOcclusion.hidden(x, 0, z, car)).toBeCloseTo(counted(x, z, car), 2)
    }
  })

  it("darkens the ground under a car almost whole, and leaves it alone six times its height away", () => {
    expect(GroundOcclusion.hidden(0, 0, 0, car)).toBeGreaterThan(0.9)
    expect(GroundOcclusion.hidden(0.8 + 6 * 0.9, 0, 0, car)).toBeLessThan(0.01)
  })

  it("reads a point of the scene in the axes of the body, and keeps no more bodies than the shader holds", () => {
    const occlusion = new GroundOcclusion()
    const group = new Group()
    group.position.set(10, 2, -5)
    group.rotation.y = Math.PI / 2
    occlusion.set(Array.from({ length: 12 }, () => ({ group, widthM: 1.6, lengthM: 4.2, floorM: 0.2, topM: 0.9 })))
    expect(occlusion.count.value).toBe(GroundOcclusion.MAX_BODIES)
    const nose = new Vector3(8, 2, -5).applyMatrix4(occlusion.toBody.value[0])
    expect([nose.x, nose.y, nose.z]).toEqual([0, 0, -2].map(value => expect.closeTo(value, 9)))
    occlusion.set([])
    expect(occlusion.count.value).toBe(0)
  })
})
