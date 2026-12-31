import { describe, expect, it } from "vitest"
import { PhenomenonBearings } from "../../../src/engine/place/PhenomenonBearings.js"
import type { SeenInSky } from "../../../src/engine/place/PhenomenonBearings.js"

const seen = (azimuthDeg: number, widthDeg = 0.1, extra: Partial<SeenInSky> = {}): SeenInSky =>
  ({ aim: { azimuthDeg, altitudeDeg: 10 }, angular: { widthDeg, heightDeg: widthDeg }, transparency: 0, ...extra })
const of = (...shapes: SeenInSky[]) => PhenomenonBearings.of(new Map(shapes.map((shape, i) => [`ufo-${i + 1}`, shape])))

describe("PhenomenonBearings", () => {
  it("gives each thing its own direction", () => {
    expect(of(seen(90), seen(200)).map(bearing => bearing.azimuthDeg).sort()).toEqual([200, 90])
  })

  it("takes the parts of a thing as the thing, looked at where it is and not where they are", () => {
    const [only, ...others] = of(seen(92, 1), seen(90, 10))
    expect(others).toEqual([])
    expect(only.azimuthDeg).toBeCloseTo(90, 6)
    expect(only.sourceIds).toEqual(["ufo-2", "ufo-1"])
  })

  it("takes a formation as one, through its middle, even across the north and joined last by its middle", () => {
    const bearings = of(seen(356), seen(4), seen(358), seen(2), seen(0))
    expect(bearings).toHaveLength(1)
    // From one end to the other, half of its lights' own width beyond each.
    expect(bearings[0].halfWidthDeg).toBeCloseTo(4.05, 1)
    expect((bearings[0].azimuthDeg + 180) % 360).toBeCloseTo(180, 6)
  })

  it("says nothing of what nobody saw, of what states no direction, nor of what is overhead", () => {
    expect(of(seen(90, 1, { transparency: 1 }), seen(90, 1, { aim: undefined }), seen(90, 1, { aim: { azimuthDeg: 90, altitudeDeg: 88 } }))).toEqual([])
  })

  it("gives no line to what has a known place, nor to what is seen with it", () => {
    const place = { eastM: 50, northM: 0 }
    expect(of(seen(90, 2, { place }), seen(91, 1))).toEqual([])
    expect(of(seen(90, 2, { place }), seen(200, 1)).map(bearing => bearing.azimuthDeg)).toEqual([200])
  })
})
