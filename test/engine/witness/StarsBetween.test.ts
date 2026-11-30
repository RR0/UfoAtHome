import { describe, expect, it } from "vitest"
import { HorizontalFrame } from "../../../src/engine/astronomy/CelestialPositions.js"
import { StarsBetween, type StarList } from "../../../src/engine/witness/StarsBetween.js"
import type { ShapeAim } from "../../../src/engine/shape/Shape.js"

const observer = { lat: 45, lng: 5, elevationM: 0 }
const date = new Date("2026-01-15T22:00:00Z")
/** Stars at known spots of the sky, brightest first: Vega's coordinates, then fainter ones. */
const stars: StarList = { count: 4, ra: [18.6156, 2.0, 18.70, 18.50], dec: [38.7837, 10.0, 37.0, 40.0], mag: [0.03, 2.0, 3.5, 5.5] }
const vega = new HorizontalFrame(date, observer).position(18.6156, 38.7837)
/** Three lights `side` degrees round `center`, standing still for `seconds`. */
const triangle = (center: ShapeAim, side: number): ShapeAim[] => [0, 120, 240].map(angle => ({
  azimuthDeg: center.azimuthDeg + side * Math.sin(angle * Math.PI / 180) / Math.cos(center.altitudeDeg * Math.PI / 180),
  altitudeDeg: center.altitudeDeg + side * Math.cos(angle * Math.PI / 180)
}))
const of = (said: "none" | "seen", aims: ShapeAim[], limit: number, seconds = 10) => StarsBetween.of({
  said, aimsAt: () => aims, durationMs: seconds * 1000, dateAt: () => date, observer, limitAt: () => limit, stars
})

describe("Whether stars were there to see between lights seen together", () => {
  it("finds the stars that passed between the lights, named when they have a name, and how long", () => {
    const result = of("none", triangle(vega, 5), 6)!
    expect(result.stars.map(star => star.name ?? star.mag)).toEqual(["Vega", 3.5, 5.5])
    expect(result.stars[0].seconds).toBeGreaterThanOrEqual(10)
    expect(result.areaDeg2).toBeGreaterThan(10)
    // Three stars, the faintest of them not noticed by a witness looking at the lights (one magnitude short of the sky's limit).
    expect(result.noticeable).toBe(2)
    expect(result.verdict).toBe("weak")
  })

  it("says that seeing no star means nothing where no star bright enough to notice was there", () => {
    const empty = { azimuthDeg: (vega.azimuthDeg + 90) % 360, altitudeDeg: 20 }
    expect(of("none", triangle(empty, 3), 6)?.verdict).toBe("uninformative")
    // Under a twilit sky, Vega alone is seen, and not by a witness whose eyes are on the lights.
    expect(of("none", triangle(vega, 5), 0.5)).toMatchObject({ verdict: "uninformative", noticeable: 0 })
  })

  it("takes three noticeable stars watched for five seconds as telling, never fewer or shorter", () => {
    expect(of("none", triangle(vega, 5), 7)?.verdict).toBe("telling")
    expect(of("none", triangle(vega, 5), 7, 3)?.verdict).toBe("weak")
  })

  it("finds stars seen between the lights consistent where there were some, and inconsistent where there were none", () => {
    expect(of("seen", triangle(vega, 5), 6)?.verdict).toBe("consistent")
    expect(of("seen", triangle({ azimuthDeg: (vega.azimuthDeg + 90) % 360, altitudeDeg: 20 }, 3), 6)?.verdict).toBe("inconsistent")
  })

  it("says nothing of fewer than three lights, which enclose nothing", () => {
    expect(StarsBetween.of({ said: "none", aimsAt: () => triangle(vega, 5).slice(0, 2), durationMs: 5000, dateAt: () => date, observer, limitAt: () => 6, stars })).toBeUndefined()
  })
})
