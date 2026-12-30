import { describe, expect, it, vi } from "vitest"

describe("The bodies of an interpretation, when the eye adapts anew", () => {
  /** What applySkyColours reads before it has stood everything again, and nothing after: the sky is what stops it. */
  const scene = async (bodiesScale: number) => {
    const { SceneRenderer } = await import("../../src/render3d/SceneRenderer.js")
    const lastBodies = [[], 58, ["craft"], [], undefined]
    const self = {
      bodiesScale, relativeScale: 2, lastBodies, setBodies: vi.fn(),
      magnitudeLimitOf: () => 6, placeBodies: vi.fn(), applyDazzleStrength: vi.fn(),
      buildIceHalos: vi.fn(), buildRainbow: vi.fn(), updateSkyEvents: vi.fn(),
      get scatteredSky(): never { throw new Error("far enough") }
    }
    const apply = (SceneRenderer.prototype as unknown as { applySkyColours(astronomy: object): void }).applySkyColours
    expect(() => apply.call(self, { sun: {}, moon: {} })).toThrow("far enough")
    return { self, lastBodies }
  }

  it("stands them again, so that a paused jump into a scene they light is not drawn with the glare of an eye still in the dark", async () => {
    const { self, lastBodies } = await scene(1)
    expect(self.setBodies).toHaveBeenCalledExactlyOnceWith(...lastBodies)
  })

  it("leaves them alone while the eye has not moved", async () => {
    const { self } = await scene(2)
    expect(self.setBodies).not.toHaveBeenCalled()
  })
})
