import { describe, expect, it } from "vitest"
import { MapTurn } from "../../src/render/MapTurn.js"

describe("MapTurn", () => {
  it("puts the azimuth it is given up, about the middle", () => {
    const eastUp = new MapTurn(90)
    // East, on the right when north is up.
    const east = eastUp.shown(1, 0.5)
    expect(east.x).toBeCloseTo(0.5, 9)
    expect(east.y).toBeCloseTo(0, 9)
    const north = eastUp.shown(0.5, 0)
    expect(north.x).toBeCloseTo(0, 9)
    expect(north.y).toBeCloseTo(0.5, 9)
  })

  it("is undone for a pointer, places and moves alike", () => {
    const turn = new MapTurn(37)
    const shown = turn.shown(0.8, 0.3)
    const back = turn.stated(shown.x, shown.y)
    expect(back.x).toBeCloseTo(0.8, 9)
    expect(back.y).toBeCloseTo(0.3, 9)
    const moved = turn.shownBy(0.1, -0.2)
    const undone = turn.statedBy(moved.x, moved.y)
    expect(undone.x).toBeCloseTo(0.1, 9)
    expect(undone.y).toBeCloseTo(-0.2, 9)
  })

  it("turns the ground and not its fractions on a map wider than it is high", () => {
    const eastUp = new MapTurn(90, 2)
    // A quarter of the height to the north, an eighth of the width: to the left once east is up, at the same distance.
    const north = eastUp.shown(0.5, 0.25)
    expect(north.x).toBeCloseTo(0.375, 9)
    expect(north.y).toBeCloseTo(0.5, 9)
    const back = new MapTurn(37, 2).stated(...Object.values(new MapTurn(37, 2).shown(0.1, 0.8)) as [number, number])
    expect(back.x).toBeCloseTo(0.1, 9)
    expect(back.y).toBeCloseTo(0.8, 9)
  })
})
