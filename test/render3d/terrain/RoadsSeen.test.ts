import { describe, expect, it } from "vitest"
import { RoadsSeen } from "../../../src/render3d/terrain/RoadsSeen.js"
import type { SeenWall } from "../../../src/render3d/terrain/RoadsSeen.js"

/** A house of 10 × 10 m, `topY` high, centred at (x, z): x east, z south of the eye. */
const house = (x: number, z: number, topY = 6): SeenWall => ({ x, z, alongX: 1, alongZ: 0, halfAlongM: 5, halfAcrossM: 5, topY })
const ray = (seen: RoadsSeen, degrees: number) => seen.reachM[Math.round(degrees) % RoadsSeen.RAYS]

describe("RoadsSeen", () => {
  it("closes the directions a house taller than the eye stands across, and leaves the others open", () => {
    const seen = RoadsSeen.around([house(0, -30)], 1.6, 1500)
    expect(ray(seen, 0)).toBeCloseTo(25)
    expect(ray(seen, 90)).toBe(1500)
    expect(seen.whole).toBe(false)
    expect(seen.sees(0, -20)).toBe(true)
    expect(seen.sees(0, -29)).toBe(true)
    expect(seen.sees(0, -200)).toBe(false)
    expect(seen.sees(200, 0)).toBe(true)
  })

  it("sees over a house lower than the eye, and out of the one the eye stands in", () => {
    expect(RoadsSeen.around([house(0, -30, 1)], 1.6, 1500).whole).toBe(true)
    expect(RoadsSeen.around([house(0, 0)], 4, 1500).whole).toBe(true)
  })

  it("sees a hill behind the houses rise over their roofs, and keeps that direction open", () => {
    const flat = RoadsSeen.around([house(0, -30)], 1.6, 1500, () => 0)
    expect(ray(flat, 0)).toBeCloseTo(25)
    // Ground rising northwards past 100 m, 90 m up at 400 m: over the line from the eye over the roof (6 m at 25 m, 72 m at 400 m).
    const hill = RoadsSeen.around([house(0, -30)], 1.6, 1500, (_x, z) => Math.max(0, -z - 100) * 0.3)
    expect(ray(hill, 0)).toBe(1500)
  })

  it("keeps a way crossing the ground seen between two far points of it, and a minor way only near the eye", () => {
    const seen = RoadsSeen.around([house(0, -30)], 1.6, 1500)
    // Behind the house only.
    expect(seen.keeps([{ x: -3, z: -100 }, { x: 3, z: -100 }], false)).toBe(false)
    // From far west to far east, 20 m north: no point of it near the eye, but its segment crosses what is seen.
    expect(seen.keeps([{ x: -500, z: -20 }, { x: 500, z: -20 }], false)).toBe(true)
    expect(seen.keeps([{ x: 150, z: 0 }, { x: 160, z: 0 }], true)).toBe(true)
    expect(seen.keeps([{ x: 600, z: 0 }, { x: 610, z: 0 }], true)).toBe(false)
    expect(seen.keeps([{ x: 600, z: 0 }, { x: 610, z: 0 }], false)).toBe(true)
  })

  it("asks no further than the ground seen: a garden closed by houses all round is a square of some forty metres", () => {
    // Four rows of houses wall to wall round the garden.
    const row = (x: number, z: number, alongX: number, alongZ: number): SeenWall => ({ x, z, alongX, alongZ, halfAlongM: 35, halfAcrossM: 5, topY: 6 })
    const block = [row(0, -30, 1, 0), row(0, 30, 1, 0), row(30, 0, 0, 1), row(-30, 0, 0, 1)]
    const seen = RoadsSeen.around(block, 1.6, 1500)
    const extent = seen.extent()
    for (const side of [extent.north, extent.south, extent.east, extent.west]) expect(side).toBeLessThan(40)
    expect(seen.ring()).toHaveLength(RoadsSeen.RAYS)
    expect(RoadsSeen.open(1500).extent()).toEqual({ west: 1500, east: 1500, north: 1500, south: 1500 })
  })
})
