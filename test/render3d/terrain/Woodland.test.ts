import { expect, it } from "vitest"
import { woodlandAt } from "../../../src/render3d/terrain/Woodland.js"

const grid = { lat: 42, lng: -76, cellM: 10, year: 1968, source: "survey", rows: ["64640000","64640000","00000000","00000000"] }

it("requires the whole bouquet inside surveyed woods and north at negative Z", () => {
  const valid = woodlandAt(grid, 42, -76)!
  expect(valid(-5, -5, 4)).toBe(true)
  expect(valid(-5, -5, 6)).toBe(false)
  expect(valid(-5, 5, 1)).toBe(false)
  expect(valid(-19, -10, 2)).toBe(false)
  expect(woodlandAt(grid, 42 + 10 / 111320, -76)!(-5, 5, 1)).toBe(true)
})

it("ignores malformed data, no-data codes and low coverage", () => {
  for (const row of ["ffff","1313","abcd","xx00","64"]) {
    expect(woodlandAt({ ...grid, rows: [row, row] }, 42, -76)).toBeUndefined()
  }
})
