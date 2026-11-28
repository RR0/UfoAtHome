import { describe, expect, it } from "vitest"
import { MovingPoints, type LumaFrame } from "../../../src/engine/video/MovingPoints.js"

function frame(background = 140): LumaFrame {
  return { width: 120, height: 80, data: new Uint8Array(120 * 80).fill(background) }
}

/** A Gaussian spot of `peak` over the frame, clipped at 255 as a recording clips it. */
function spot(f: LumaFrame, cx: number, cy: number, peak: number, sigma = 1.3): void {
  for (let y = cy - 6; y <= cy + 6; y++) for (let x = cx - 6; x <= cx + 6; x++) {
    const i = y * f.width + x
    f.data[i] = Math.min(255, Math.round(f.data[i] + peak * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sigma * sigma))))
  }
}

describe("MovingPoints", () => {
  it("finds a light spot where it was not a few frames before, and leaves what stood still", () => {
    const earlier = frame()
    spot(earlier, 90, 20, 150)
    const now = frame()
    spot(now, 30, 40, 150)
    spot(now, 90, 20, 150)
    const found = MovingPoints.find(now, earlier)
    expect(found.map(p => [p.x, p.y])).toEqual([[30, 40]])
    expect(found[0].peak).toBe(255)
    expect(found[0].background).toBe(140)
  })

  it("finds one point for a clipped core, not one per saturated pixel", () => {
    const now = frame()
    spot(now, 50, 40, 400, 2)
    expect(MovingPoints.find(now)).toHaveLength(1)
  })

  it("leaves out a point beside a redaction box, and a surface too large to be a point", () => {
    const now = frame()
    for (let y = 0; y < 80; y++) for (let x = 0; x < 20; x++) now.data[y * 120 + x] = 0
    spot(now, 24, 40, 150)
    for (let y = 30; y < 50; y++) for (let x = 70; x < 100; x++) now.data[y * 120 + x] = 250
    expect(MovingPoints.find(now)).toEqual([])
  })

  it("finds a dark spot when told to", () => {
    const now = frame(200)
    spot(now, 60, 40, -150)
    expect(MovingPoints.find(now, undefined, { polarity: "light" })).toEqual([])
    expect(MovingPoints.find(now, undefined, { polarity: "dark" }).map(p => [p.x, p.y])).toEqual([[60, 40]])
  })
})
