import { describe, expect, it } from "vitest"
import {
  resolveDecorLitAt,
  resolveDecorSeatAt,
  hasWindows,
  isWindowOpenable,
  canHoldObserver,
  defaultWindows,
  decorSidesFor,
  observerSidesFor,
  DECOR_SIDES,
  DEFAULT_WINDOW_OPACITY_PERCENT,
  FIXED_WINDOW_MIN_OPACITY_PERCENT
} from "../../src/engine/model/Decor.js"
import type { DecorObject, DecorKind } from "../../src/engine/model/Decor.js"

function streetlight(overrides: Partial<DecorObject> = {}): DecorObject {
  return { id: "decor-1", kind: "streetlight", eastM: 0, northM: 0, ...overrides }
}

describe("resolveDecorSeatAt", () => {
  const car = (overrides: Partial<DecorObject> = {}): DecorObject => ({ id: "car", kind: "vehicle", eastM: 0, northM: 0, ...overrides })

  it("falls back to the fixed seat when there are no keyframes", () => {
    expect(resolveDecorSeatAt(car({ observerSide: "front-left", observerFacing: "front" }), 5000)).toEqual({ side: "front-left", facing: "front" })
    expect(resolveDecorSeatAt(car(), 5000)).toEqual({ side: undefined, facing: undefined })
  })

  it("holds the seat of the last keyframe at or before t, and none once they have got out", () => {
    const driven = car({ observerKeyframes: [{ t: 0, side: "front-left", facing: "front" }, { t: 75000 }] })
    expect(resolveDecorSeatAt(driven, 0)).toEqual({ side: "front-left", facing: "front" })
    expect(resolveDecorSeatAt(driven, 74999)).toEqual({ side: "front-left", facing: "front" })
    expect(resolveDecorSeatAt(driven, 75000)).toEqual({ side: undefined, facing: undefined })
    expect(resolveDecorSeatAt(driven, 99999).side).toBeUndefined()
  })

  it("uses the first keyframe before any of them", () => {
    expect(resolveDecorSeatAt(car({ observerKeyframes: [{ t: 5000, side: "front-right" }] }), 0).side).toBe("front-right")
  })
})

describe("resolveDecorLitAt", () => {
  it("falls back to the static lit field when there are no keyframes", () => {
    expect(resolveDecorLitAt(streetlight({ lit: true }), 5000)).toBe(true)
    expect(resolveDecorLitAt(streetlight({ lit: false }), 5000)).toBe(false)
    expect(resolveDecorLitAt(streetlight(), 5000)).toBe(false)
  })

  it("falls back to the static lit field when litKeyframes is an empty array", () => {
    expect(resolveDecorLitAt(streetlight({ lit: true, litKeyframes: [] }), 5000)).toBe(true)
  })

  it("holds the last keyframe at-or-before t", () => {
    const decor = streetlight({
      litKeyframes: [
        { t: 0, lit: false },
        { t: 5000, lit: true },
        { t: 10000, lit: false }
      ]
    })
    expect(resolveDecorLitAt(decor, 0)).toBe(false)
    expect(resolveDecorLitAt(decor, 2500)).toBe(false)
    expect(resolveDecorLitAt(decor, 5000)).toBe(true)
    expect(resolveDecorLitAt(decor, 7500)).toBe(true)
    expect(resolveDecorLitAt(decor, 10000)).toBe(false)
    expect(resolveDecorLitAt(decor, 99999)).toBe(false)
  })

  it("holds the first keyframe's value before it, ignoring the static lit field once any keyframe exists", () => {
    const decor = streetlight({ lit: false, litKeyframes: [{ t: 5000, lit: true }] })
    expect(resolveDecorLitAt(decor, 0)).toBe(true)
  })

  it("works regardless of keyframe insertion order (reads assume sorted input, same contract as the writer)", () => {
    const decor = streetlight({
      litKeyframes: [
        { t: 10000, lit: false },
        { t: 0, lit: false },
        { t: 5000, lit: true }
      ].sort((a, b) => a.t - b.t)
    })
    expect(resolveDecorLitAt(decor, 6000)).toBe(true)
  })
})

const NON_WINDOWED_KINDS: DecorKind[] = ["tree", "streetlight", "observer"]

describe("hasWindows", () => {
  it("is true only for building and vehicle", () => {
    expect(hasWindows("building")).toBe(true)
    expect(hasWindows("vehicle")).toBe(true)
    for (const kind of NON_WINDOWED_KINDS) expect(hasWindows(kind)).toBe(false)
  })
})

describe("isWindowOpenable", () => {
  it("every side is openable for a building", () => {
    for (const side of DECOR_SIDES) expect(isWindowOpenable("building", side)).toBe(true)
  })

  it("only the 4 door corners are openable for a vehicle — front/behind (windshield/rear window) are fixed", () => {
    expect(isWindowOpenable("vehicle", "front")).toBe(false)
    expect(isWindowOpenable("vehicle", "behind")).toBe(false)
    expect(isWindowOpenable("vehicle", "front-left")).toBe(true)
    expect(isWindowOpenable("vehicle", "front-right")).toBe(true)
    expect(isWindowOpenable("vehicle", "behind-left")).toBe(true)
    expect(isWindowOpenable("vehicle", "behind-right")).toBe(true)
  })

  it("no side is openable for a kind with no windows at all", () => {
    for (const kind of NON_WINDOWED_KINDS) {
      for (const side of DECOR_SIDES) expect(isWindowOpenable(kind, side)).toBe(false)
    }
  })
})

describe("decorSidesFor", () => {
  it("a building uses the plain 4 sides", () => {
    expect(decorSidesFor("building")).toEqual(["front", "behind", "left", "right"])
  })

  it("a vehicle uses front/behind plus its own 4 door corners — not plain left/right, a real car's side has 2 windows each", () => {
    expect(decorSidesFor("vehicle")).toEqual(["front", "behind", "front-left", "front-right", "behind-left", "behind-right"])
  })
})

describe("observerSidesFor", () => {
  it("a building's observer can stand at any of its own decorSidesFor", () => {
    expect(observerSidesFor("building")).toEqual(decorSidesFor("building"))
  })

  it("a vehicle's observer can only sit at one of its 4 door/seat positions, never at the fixed windshield/rear window", () => {
    expect(observerSidesFor("vehicle")).toEqual(["front-left", "front-right", "behind-left", "behind-right"])
  })

  it("an aircraft's passenger sits at a window on its left or its right", () => {
    expect(observerSidesFor("aircraft")).toEqual(["left", "right"])
  })
})

describe("canHoldObserver", () => {
  it("is true only for building, vehicle and aircraft", () => {
    expect(canHoldObserver("building")).toBe(true)
    expect(canHoldObserver("vehicle")).toBe(true)
    expect(canHoldObserver("aircraft")).toBe(true)
    for (const kind of NON_WINDOWED_KINDS) expect(canHoldObserver(kind)).toBe(false)
  })
})

describe("defaultWindows", () => {
  it("gives a building none: its windows are its facade's, each stated where it is not as the renderer assumes it (see DecorFacade.windows)", () => {
    expect(defaultWindows("building")).toBeUndefined()
  })

  it("gives a vehicle's fixed front/behind FIXED_WINDOW_MIN_OPACITY_PERCENT instead, since they can never open — its 4 door corners get DEFAULT_WINDOW_OPACITY_PERCENT like a building's own sides", () => {
    expect(defaultWindows("vehicle")).toEqual({
      front: FIXED_WINDOW_MIN_OPACITY_PERCENT,
      behind: FIXED_WINDOW_MIN_OPACITY_PERCENT,
      "front-left": DEFAULT_WINDOW_OPACITY_PERCENT,
      "front-right": DEFAULT_WINDOW_OPACITY_PERCENT,
      "behind-left": DEFAULT_WINDOW_OPACITY_PERCENT,
      "behind-right": DEFAULT_WINDOW_OPACITY_PERCENT
    })
  })

  it("is undefined for a kind with no windows at all", () => {
    for (const kind of NON_WINDOWED_KINDS) expect(defaultWindows(kind)).toBeUndefined()
  })
})
