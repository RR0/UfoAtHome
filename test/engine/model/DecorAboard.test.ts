import { describe, expect, test } from "vitest"
import { type DecorObject, isDecorAwayAt } from "../../../src/engine/model/Decor.js"

describe("who gets out of a vehicle and back in", () => {
  const insideKeyframes = [{ t: 0, inside: true }, { t: 1000, inside: false }, { t: 2000, inside: true }]
  const standing = { id: "her", kind: "observer", eastM: 0, northM: 0, insideKeyframes } as DecorObject
  const seated = { ...standing, id: "her-seated", aboard: { id: "car" } } as DecorObject

  test("is drawn either on her seat or on the ground, never both nor neither", () => {
    for (const [t, inside] of [[0, true], [999, true], [1000, false], [1999, false], [2000, true], [9000, true]] as const) {
      expect(isDecorAwayAt(seated, t)).toBe(!inside)
      expect(isDecorAwayAt(standing, t)).toBe(inside)
    }
  })

  test("is there all along when nothing says otherwise", () => {
    expect(isDecorAwayAt({ ...standing, insideKeyframes: undefined }, 0)).toBe(false)
    expect(isDecorAwayAt({ ...seated, insideKeyframes: undefined }, 0)).toBe(false)
  })
})
