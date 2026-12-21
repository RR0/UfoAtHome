import { Color } from "three"
import { describe, expect, it, vi } from "vitest"
import { AerialFog } from "../../src/render3d/AerialFog.js"
import { AerialPerspective } from "../../src/engine/atmosphere/AerialPerspective.js"

describe("AerialFog", () => {
  it("keeps the direction texture local to the scene and reuses it through a flash or a cloud change", () => {
    const a = new AerialFog(), b = new AerialFog()
    const { mean, offsets } = AerialPerspective.horizon(az => [1 + Math.cos(az * Math.PI / 180), 2, 3])
    const air = new AerialPerspective()
    a.setAir(air, 0, mean)
    a.setDirections(offsets, 1)
    const uniforms = Object.assign(new Color(), { ring: a.color.ring, through: -1 })
    a.color.getRGB(uniforms)
    const ring = uniforms.ring
    const version = ring.version
    expect(uniforms.through).toBe(1)
    expect(ring.image.data![0]).toBeCloseTo(1)
    expect(ring.image.data![AerialPerspective.AZIMUTHS * 2]).toBeCloseTo(-1)
    a.color.setRGB(3, 4, 5)
    a.setDirections(offsets, .25)
    a.color.getRGB(uniforms)
    expect(uniforms.toArray()).toEqual([3, 4, 5])
    expect(uniforms.through).toBe(.25)
    expect(ring.version).toBe(version)
    b.color.getRGB(uniforms)
    expect(uniforms.ring).not.toBe(ring)
    expect(uniforms.through).toBe(0)
    a.setDirections(undefined, 1)
    a.color.getRGB(uniforms)
    expect(uniforms.through).toBe(0)
    const disposed = vi.fn()
    ring.addEventListener("dispose", disposed)
    a.dispose()
    expect(disposed).toHaveBeenCalledOnce()
    b.dispose()
  })
})
