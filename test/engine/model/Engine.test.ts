import { describe, expect, it } from "vitest"
import { Engine } from "../../../src/engine/model/Engine.js"

describe("Engine", () => {
  it("runs throughout when nothing says it is started or stopped", () => {
    expect(Engine.runningAt(undefined, 5000)).toBe(true)
    expect(Engine.rpmAt(undefined, 5000, 900, 800)).toBe(900)
  })

  it("takes a start as a change: stopped until then, running from then on", () => {
    const started = [{ t: 5000, running: true }]
    expect(Engine.runningAt(started, 0)).toBe(false)
    expect(Engine.runningAt(started, 5000)).toBe(true)
    const cut = [{ t: 5000, running: false }]
    expect(Engine.runningAt(cut, 0)).toBe(true)
    expect(Engine.runningAt(cut, 6000)).toBe(false)
  })

  it("cranks at the starter's revolutions, flares over its idle once it fires, then settles", () => {
    const started = [{ t: 1000, running: true }]
    expect(Engine.rpmAt(started, 500, 800, 800)).toBe(0)
    expect(Engine.rpmAt(started, 1400, 800, 800)).toBe(Engine.CRANK_RPM)
    const fired = Engine.rpmAt(started, 1000 + Engine.CRANK_MS + 10, 800, 800)
    expect(fired).toBeGreaterThan(800 * 1.5)
    expect(Engine.rpmAt(started, 6000, 800, 800)).toBeCloseTo(800, 0)
  })

  it("runs down in half a second when it is cut, then turns no more", () => {
    const cut = [{ t: 1000, running: false }]
    const running = Engine.rpmAt(cut, 1100, 2000, 800)
    expect(running).toBeGreaterThan(0)
    expect(running).toBeLessThan(800)
    expect(Engine.rpmAt(cut, 1000 + Engine.RUN_DOWN_MS + 1, 2000, 800)).toBe(0)
  })
})
