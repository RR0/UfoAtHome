import { Box3, type BufferAttribute, type BufferGeometry, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import { ShipGeometry } from "../../src/render3d/ShipGeometry.js"
import type { DecorObject } from "../../src/engine/model/Decor.js"

/** The volume a closed surface holds, positive when its faces look outwards. */
const volumeOf = (geometry: BufferGeometry) => {
  const p = geometry.getAttribute("position") as BufferAttribute
  const at = (i: number) => new Vector3().fromBufferAttribute(p, i)
  let volume = 0
  for (let i = 0; i < p.count; i += 3) volume += at(i).dot(at(i + 1).cross(at(i + 2))) / 6
  return volume
}

describe("ShipGeometry", () => {
  const lines = { lengthM: 100, beamM: 14, deckM: 9, sheerM: 2, bowShare: 0.25, sternShare: 0.15, transom: 0.7, rakeM: 4 }

  it("closes a hull of the size stated, its faces turned outwards", () => {
    const hull = ShipGeometry.hull(lines)
    hull.computeBoundingBox()
    const size = hull.boundingBox!.getSize(new Vector3())
    expect(size.z).toBeCloseTo(100, 1)
    expect(size.x).toBeCloseTo(14, 1)
    expect(size.y).toBeCloseTo(11, 1)
    // Less than its box, more than half of it: a hull.
    expect(volumeOf(hull)).toBeGreaterThan(0.6 * 100 * 14 * 9)
    expect(volumeOf(hull)).toBeLessThan(100 * 14 * 11)
  })

  it("floats: the bottom of a ship is under the sea's level, wherever she is", () => {
    const ship = { id: "s", kind: "ship", eastM: 0, northM: 0, headingDeg: 40, sizeM: { widthM: 14, lengthM: 100, heightM: 30 } } as DecorObject
    expect(DecorSystem.groundUnderFootprint(ship, 0, 0, 40, () => 2)).toBeCloseTo(2 - 3)
    const plain = new Box3().setFromObject(ShipGeometry.build())
    expect(plain.min.y).toBeCloseTo(0)
    expect(plain.max.z - plain.min.z).toBeCloseTo(90, 0)
  })
})
