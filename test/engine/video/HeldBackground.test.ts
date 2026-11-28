import { describe, expect, it } from "vitest"
import { HeldBackground } from "../../../src/engine/video/HeldBackground.js"
import { MovingPoints, type LumaFrame } from "../../../src/engine/video/MovingPoints.js"

const W = 160
const H = 100

/** A textured scene (an island's sand and buildings: a pattern of 40 grey levels), slid by `shiftX` pixels, a faint dot at (px, py). */
function frame(shiftX: number, dot?: [number, number]): LumaFrame {
  const data = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x - shiftX
    data[y * W + x] = 120 + Math.round(20 * Math.sin(sx * 0.7) * Math.cos(y * 0.9) + 20 * Math.sin(sx * 0.23 + y * 0.31))
  }
  if (dot) {
    const [px, py] = dot
    for (let y = py - 4; y <= py + 4; y++) for (let x = px - 4; x <= px + 4; x++) {
      data[y * W + x] = Math.min(255, data[y * W + x] + Math.round(60 * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / 3)))
    }
  }
  return { width: W, height: H, data }
}

describe("HeldBackground", () => {
  it("takes away a textured scene the camera holds, while it slides, and leaves a faint point that crosses it", () => {
    const background = new HeldBackground(1 / 10)
    let residual: LumaFrame | undefined
    // The scene slides a pixel every five frames; the dot crosses it at 3 pixels a frame from the 40th.
    for (let i = 0; i < 60; i++) {
      residual = background.update(frame(Math.floor(i / 5), i >= 40 ? [20 + 3 * (i - 40), 50] : undefined))
    }
    // On what is left once the scene is taken away, the dot alone.
    const found = MovingPoints.find(residual!, undefined, { contrast: 30 })
    expect(found.map(p => [p.x, p.y])).toEqual([[77, 50]])
  })

  it("keeps a redaction box at nought, so that nothing is found beside it", () => {
    const background = new HeldBackground()
    const boxed = frame(0)
    for (let y = 0; y < H; y++) for (let x = 0; x < 30; x++) boxed.data[y * W + x] = 0
    background.update(boxed)
    const residual = background.update(boxed)
    expect(residual.data[50 * W + 10]).toBe(0)
    expect(residual.data[50 * W + 80]).toBe(HeldBackground.ZERO)
  })
})
