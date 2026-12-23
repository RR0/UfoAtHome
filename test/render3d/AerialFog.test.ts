import { Color, SRGBColorSpace, Texture, Vector4, type WebGLRenderer } from "three"
import { describe, expect, it, vi } from "vitest"
import { AtmosphereTables } from "../../src/render3d/AtmosphereTables.js"
import { AerialFog } from "../../src/render3d/AerialFog.js"
import { AtmosphereProfile } from "../../src/engine/atmosphere/AtmosphereProfile.js"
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

  it("applies the finite path only in linear light and restores the horizon fallback", () => {
    const fog = new AerialFog()
    const { offsets } = AerialPerspective.horizon(az => [1 + Math.cos(az * Math.PI / 180), 2, 3])
    const volume = {
      texture: new Texture(), scale: .5,
      altitudeM: 120, replaced: [1, 2, 3] as [number, number, number]
    }
    const target = Object.assign(new Color(), {
      volume: new Texture(), scale: 0, replaced: new Vector4(), pattern: true, through: -1
    })
    fog.setDirections(offsets, .4, volume)
    fog.color.getRGB(target)
    expect(target.volume).toBe(volume.texture)
    expect(target.scale).toBe(.5)
    expect(target.replaced.toArray()).toEqual([1, 2, 3, 120])
    expect(target.through).toBe(.4)
    expect(target.pattern).toBe(false)
    fog.color.getRGB(target, SRGBColorSpace)
    expect(target.through).toBe(0)
    const residual = offsets.map(x => x / 2)
    fog.setDirections(offsets, 1, { ...volume, residual })
    fog.color.getRGB(target)
    expect(target.pattern).toBe(true)
    expect(fog.color.ring.image.data![0]).toBeCloseTo(.5)
    fog.setDirections(offsets, 1)
    fog.color.getRGB(target)
    expect(target.volume).toBe(fog.color.ring)
    expect(target.scale).toBe(0)
    expect(fog.color.ring.image.data![0]).toBeCloseTo(1)
    const disposed = vi.fn()
    volume.texture.addEventListener("dispose", disposed)
    fog.dispose()
    expect(disposed).not.toHaveBeenCalled()
  })
})

it("reuses the path texture until a view, source bearing or brightness changes", () => {
  const renderer = {
    capabilities: { isWebGL2: true }, extensions: { has: () => true },
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    setRenderTarget: vi.fn(), render: vi.fn()
  }
  const tables = new AtmosphereTables(renderer as unknown as WebGLRenderer)
  vi.spyOn(tables, "ready", "get").mockReturnValue(true)
  tables.renderSkyViews(120, 35, -8)
  const texture = tables.aerialTexture(20, 33, 1, .001)!
  expect(texture).toBeDefined()
  renderer.render.mockClear()
  expect(tables.aerialTexture(20, 33, 1, .001)).toBe(texture)
  expect(renderer.render).not.toHaveBeenCalled()
  tables.aerialTexture(25, 33, 1, .001)
  tables.aerialTexture(25, 33, .9, .001)
  tables.aerialTexture(25, 30, .9, .001)
  tables.aerialTexture(25, 30, .9, .002)
  expect(renderer.render).toHaveBeenCalledTimes(4)
  tables.renderSkyViews(150, 35, -8)
  renderer.render.mockClear()
  tables.aerialTexture(25, 30, .9, .002)
  expect(renderer.render).toHaveBeenCalledOnce()
  expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(null, 0, 0)
  const disposed = vi.fn()
  // The framebuffer owns the texture and dispatches the disposal event.
  texture.renderTarget!.addEventListener("dispose", disposed)
  tables.dispose()
  expect(disposed).toHaveBeenCalledOnce()
})

it("lazily exposes direct source epochs without changing the total volume or its uniforms", () => {
  const renderer = {
    capabilities: { isWebGL2: true }, extensions: { has: () => true }, autoClear: true,
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    setRenderTarget: vi.fn(), render: vi.fn()
  }
  const tables = new AtmosphereTables(renderer as unknown as WebGLRenderer)
  vi.spyOn(tables, "ready", "get").mockReturnValue(true)
  expect(tables.aerialDirectSources()).toBeUndefined()
  tables.renderSkyViews(120, 35, -8)
  const total = tables.aerialTexture(20, 33, 1, .001)!
  renderer.render.mockClear()
  const source = tables.aerialDirectSources()!
  expect(source.texture).not.toBe(total)
  expect(source.altitudeM).toBe(120)
  expect((source.texture.image as {height:number}).height).toBe((total.image as {height:number}).height * 2)
  expect(renderer.render).toHaveBeenCalledOnce()
  expect(renderer.autoClear).toBe(true)
  expect(tables.isAerialDirectCurrent(source)).toBe(true)
  renderer.render.mockClear()
  expect(tables.aerialDirectSources()).toBe(source)
  expect(tables.aerialTexture(20, 33, 1, .001)).toBe(total)
  expect(renderer.render).not.toHaveBeenCalled()
  tables.aerialTexture(20, 33, .9, .001)
  expect(tables.isAerialDirectCurrent(source)).toBe(false)
  const changed = tables.aerialDirectSources()!
  expect(changed.revision).toBeGreaterThan(source.revision)
  expect(changed.texture).toBe(source.texture) // Live storage, not immutable history.
  tables.renderSkyViews(130, 35, -8)
  expect(tables.isAerialDirectCurrent(changed)).toBe(false)
  expect(tables.aerialDirectSources()).toBeUndefined()
  tables.aerialTexture(20, 33, .9, .001)
  const moved = tables.aerialDirectSources()!
  expect(moved.altitudeM).toBe(130)
  expect(moved.revision).toBeGreaterThan(changed.revision)
  tables.setMedium(new AtmosphereProfile({aerosolOpticalDepth:.2}))
  expect(tables.isAerialDirectCurrent(moved)).toBe(false)
  expect(tables.aerialDirectSources()).toBeUndefined()
  tables.invalidate()
  expect(tables.isAerialDirectCurrent(moved)).toBe(false)
  expect(tables.aerialDirectSources()).toBeUndefined()
  const released = vi.fn()
  source.texture.renderTarget!.addEventListener("dispose", released)
  tables.dispose()
  expect(released).toHaveBeenCalledOnce()
  expect(tables.aerialDirectSources()).toBeUndefined()
})
