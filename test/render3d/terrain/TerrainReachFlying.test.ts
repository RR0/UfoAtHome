import { describe, expect, it } from "vitest"
import { TerrainReach } from "../../../src/render3d/terrain/TerrainReach.js"

describe("what is laid round an observer by their height over the ground", () => {
  it("lays roads, water and railways round anyone not flying, at a window as on a bank, whatever the patch reaches", () => {
    expect(TerrainReach.flying(2)).toBe(false)
    expect(TerrainReach.flying(120)).toBe(false)
    // Two metres up the horizon is past 5 km, which used to take every road away.
    expect(TerrainReach.groundRadiusFor(2)).toBeGreaterThan(TerrainReach.ROADS_MAX_RADIUS_M)
  })

  it("lays none for someone flying, whose ground the photograph shows", () => {
    expect(TerrainReach.flying(TerrainReach.AIRBORNE_FROM_M)).toBe(true)
    expect(TerrainReach.flying(1500)).toBe(true)
  })

  it("asks roads only as far as they are seen, water and railways no further than a patch on the ground ever reached", () => {
    expect(TerrainReach.roadsRadiusFor(30_000)).toBe(TerrainReach.ROADS_SEEN_M)
    expect(TerrainReach.roadsRadiusFor(900)).toBe(900)
    expect(TerrainReach.networkRadiusFor(30_000)).toBe(TerrainReach.ROADS_MAX_RADIUS_M)
    expect(TerrainReach.networkRadiusFor(4500)).toBe(4500)
  })
})
