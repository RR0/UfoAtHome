import { describe, expect, it } from "vitest"
import { ElevationGaps } from "../../../src/render3d/terrain/TerrainMeshBuilder.js"
import { boundsAroundObserver } from "../../../src/render3d/terrain/GeoBounds.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"
import { localMetersToGeo } from "../../../src/render3d/terrain/GeoProjection.js"
import { TerrainReach } from "../../../src/render3d/terrain/TerrainReach.js"

describe("The far ring of ground", () => {
  it("is built where the eye overlooks lower ground, or a beam goes past the patch, and not on a plain", () => {
    expect(TerrainReach.needsFarRing(900, 2, 0)).toBe(false)
    // The terrace of Meudon, a hundred metres over the Seine.
    expect(TerrainReach.needsFarRing(900, 40, 0)).toBe(true)
    // A beam shot 8.5 km across.
    expect(TerrainReach.needsFarRing(900, 0, 8500)).toBe(true)
    // A patch already as wide as anyone sees needs none.
    expect(TerrainReach.needsFarRing(30000, 200, 8500)).toBe(false)
  })
})

describe("the far ring under far scenery", () => {
  const here = { lat: 52.0885, lng: 1.4488 }
  const at = (kind: string, eastM: number, northM = 0) => ({ id: `${kind}${eastM}`, kind, eastM, northM }) as unknown as DecorObject

  it("is asked for by a lighthouse well past the patch, and not by a wood that goes on a little past it nor by what flies", () => {
    const reach = TerrainReach.farDecorReachFor([at("building", 8500, -600)], here, undefined, 900)
    expect(reach).toBeCloseTo(Math.hypot(8500, 600), 3)
    expect(TerrainReach.needsFarRing(900, 2, reach)).toBe(true)
    expect(TerrainReach.farDecorReachFor([at("tree", 1200), at("aircraft", 8500)], here, undefined, 900)).toBe(0)
  })

  it("is not asked for by what the witness goes by, however far from where they set off", () => {
    const route = [here, localMetersToGeo(4000, -3000, here.lat, here.lng)]
    expect(TerrainReach.farDecorReachFor([at("tree", 4100, 3000)], here, route, 900)).toBe(0)
    expect(TerrainReach.farDecorReachFor([at("tree", 4100, -3000)], here, route, 900)).toBeGreaterThan(5000)
  })
})

describe("the far ring on a clear day", () => {
  it("reaches as far as the recording says the air lets anyone see, past the usual 30 km and up to 150 km", () => {
    expect(TerrainReach.farRingRadiusFor(undefined)).toBe(30_000)
    expect(TerrainReach.farRingRadiusFor(20)).toBe(30_000)
    // Arnold's day, "clear as crystal": objects made out at fifty miles.
    expect(TerrainReach.farRingRadiusFor(120)).toBe(120_000)
    expect(TerrainReach.farRingRadiusFor(400)).toBe(150_000)
  })

  it("is built on such a day from a valley as from the air, and not otherwise on a plain", () => {
    expect(TerrainReach.needsFarRing(900, 2, 0, 120_000)).toBe(true)
    expect(TerrainReach.needsFarRing(900, 2, 0, 30_000)).toBe(false)
  })

  it("asks for a grid fine enough to keep the shape of a crest, every half kilometre or so when it reaches farther than the usual 30 km", () => {
    expect(TerrainReach.farRingGridFor(30_000)).toBe(257)
    expect(TerrainReach.farRingGridFor(120_000)).toBe(481)
    expect(TerrainReach.farRingGridFor(150_000)! % 2).toBe(1)
    expect(TerrainReach.farRingGridFor(150_000)).toBeLessThanOrEqual(513)
  })

  it("curves away under the line of sight, refraction included: half a kilometre at Mount Adams' 90 km", () => {
    expect(TerrainReach.curvatureDropM(0)).toBe(0)
    expect(TerrainReach.curvatureDropM(900)).toBeLessThan(0.1)
    expect(TerrainReach.curvatureDropM(90_000)).toBeCloseTo(545, 0)
  })
})

describe("the land that rises round a plain", () => {
  const place = { lat: 43.84, lng: 5.97 }
  /** A plain at 580 m, and on it a mountain `heightM` high `eastM` metres east. */
  const plain = (heightM: number, eastM: number) => {
    const bounds = boundsAroundObserver(place.lat, place.lng, 30_000)
    const heights = new Float32Array(65 * 65).fill(580)
    heights[32 * 65 + 32 + Math.round(eastM / (60_000 / 64))] = heightM
    return { heights, width: 65, height: 65, bounds }
  }

  it("is as high in the sky as its height over the witness and the Earth's curve make it", () => {
    const deg = TerrainReach.skylineDeg(plain(1700, 24_375), place.lat, place.lng, 582, 900)
    expect(deg).toBeCloseTo(Math.atan2(1700 - 582 - TerrainReach.curvatureDropM(24_375), 24_375) * 180 / Math.PI, 1)
    expect(deg).toBeGreaterThan(TerrainReach.SKYLINE_MIN_DEG)
  })

  it("is drawn whole as far as the air lets anyone see it, the ring fading past that only", () => {
    expect(TerrainReach.risingRingRadiusFor(undefined) * 7 / 9).toBeCloseTo(30_000, -1)
    expect(TerrainReach.risingRingRadiusFor(120)).toBe(120_000)
    expect(TerrainReach.farRingGridFor(TerrainReach.risingRingRadiusFor(undefined)) % 2).toBe(1)
  })

  it("is nothing on a plain that goes on, nor for a hill inside the patch, which draws it already", () => {
    expect(TerrainReach.skylineDeg(plain(580, 24_375), place.lat, place.lng, 582, 900)).toBeLessThan(0)
    expect(TerrainReach.skylineDeg(plain(680, 940), place.lat, place.lng, 582, 1200)).toBeLessThan(0)
  })
})

describe("ElevationGaps", () => {
  it("fills the postings a source had no ground for from those round them, from the edge of the gap in", () => {
    const heights = new Float32Array([
      10, 10, 10,
      10, -9999, 10,
      10, 10, Number.NaN
    ])
    ElevationGaps.fill(heights, 3)
    expect([...heights]).toEqual([10, 10, 10, 10, 10, 10, 10, 10, 10])
  })

  it("takes as no ground what is lower than any dry ground, which is what a service makes of its no-data when it shrinks a picture", () => {
    const heights = new Float32Array([50, 50, -620, 50])
    ElevationGaps.fill(heights, 2)
    expect(heights[2]).toBe(50)
  })

  it("leaves the sea's level where there is no ground at all", () => {
    const heights = new Float32Array([-9999, -9999, -9999, -9999])
    ElevationGaps.fill(heights, 2)
    expect([...heights]).toEqual([0, 0, 0, 0])
  })
})

describe("the patch round someone flying", () => {
  it("is the whole reach of someone on the ground", () => {
    expect(TerrainReach.patchRadiusFor(4500, 1.6)).toBe(4500)
    expect(TerrainReach.patchRadiusFor(30000, 100)).toBe(30000)
  })

  it("is what they can read from up there, the far ring carrying the rest", () => {
    const radius = TerrainReach.patchRadiusFor(30000, 3000)
    expect(radius).toBe(12000)
    expect(TerrainReach.needsFarRing(radius, 3000, 0)).toBe(true)
  })

  it("never asks for a network from an aircraft, and never goes past the reach", () => {
    expect(TerrainReach.patchRadiusFor(30000, 500)).toBeGreaterThan(TerrainReach.ROADS_MAX_RADIUS_M)
    expect(TerrainReach.patchRadiusFor(30000, 11700)).toBe(12000)
    expect(TerrainReach.patchRadiusFor(4000, 11700)).toBe(4000)
  })
})

describe("the sharp ground under what someone flying looks at", () => {
  it("is built when it lies past what the patch round them shows sharply", () => {
    expect(TerrainReach.lookPatchFor(3000, -28, 12000)).toBeUndefined()
    const near = TerrainReach.lookPatchFor(8000, -28, 12000)
    expect(near?.distanceM).toBeCloseTo(15046, -1)
    expect(near?.radiusM).toBeCloseTo(6018, -1)
  })

  it("is not asked for on the ground, looking level, or past what the air lets through", () => {
    expect(TerrainReach.lookPatchFor(100, -28, 3000)).toBeUndefined()
    expect(TerrainReach.lookPatchFor(8000, -1, 12000)).toBeUndefined()
    expect(TerrainReach.lookPatchFor(11700, -10, 12000)).toBeUndefined()
  })
})
