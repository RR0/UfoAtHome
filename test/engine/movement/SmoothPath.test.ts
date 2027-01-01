import { describe, expect, it } from "vitest"
import { SmoothPath, type PathWindow } from "../../../src/engine/movement/SmoothPath.js"

/** Where it is at `t`, all told. */
const at = (path: PathWindow, index: number, t: number): number[] => {
  const share = (t - path.times[index]) / (path.times[index + 1] - path.times[index])
  const offset = SmoothPath.offsetAt(path, index, t)
  return path.values[index].map((from, channel) => from + (path.values[index + 1][channel] - from) * share + (offset?.[channel] ?? 0))
}
/** Its speed just before and after `t`, per second. */
const speeds = (path: PathWindow, k: number): [number, number] => {
  const t = path.times[k]
  return [(path.values[k][0] - at(path, k - 1, t - 1)[0]) * 1000, (at(path, k, t + 1)[0] - path.values[k][0]) * 1000]
}

describe("SmoothPath", () => {
  it("leaves a steady movement as it is", () => {
    expect(SmoothPath.offsetAt({ times: [0, 1000, 3000, 4000], values: [[0], [1], [3], [4]] }, 1, 1700)).toBeUndefined()
  })

  it("comes to a halt and sets off again without a jump of speed", () => {
    const path = { times: [0, 10_000, 20_000, 30_000], values: [[0], [100], [100], [200]] }
    for (const k of [1, 2]) for (const speed of speeds(path, k)) expect(Math.abs(speed)).toBeLessThan(0.02)
    expect(at(path, 1, 15_000)).toEqual([100])
    // Half way, it has kept its pace: the halt is not spread over the whole stretch.
    expect(at(path, 0, 5000)[0]).toBeCloseTo(53.75, 2)
  })

  it("is never further than the keyframes round it", () => {
    const path = { times: [0, 2000, 3000, 9000], values: [[0], [10], [11], [60]] }
    for (const index of [0, 1, 2]) {
      let before = path.values[index][0]
      for (let t = path.times[index]; t <= path.times[index + 1]; t += 50) {
        const now = at(path, index, t)[0]
        expect(now).toBeGreaterThanOrEqual(before - 1e-9)
        expect(now).toBeLessThanOrEqual(path.values[index + 1][0] + 1e-9)
        before = now
      }
    }
  })

  it("carries its speed from one stretch to the next, and loses it to turn back", () => {
    const [before, after] = speeds({ times: [0, 4000, 8000], values: [[0], [4], [12]] }, 1)
    expect(before).toBeCloseTo(after, 2)
    expect(before).toBeGreaterThan(1)
    for (const speed of speeds({ times: [0, 4000, 8000], values: [[0], [4], [0]] }, 1)) expect(Math.abs(speed)).toBeLessThan(0.01)
  })

  it("keeps a jump a jump, and what comes before it under way", () => {
    const path = { times: [0, 5000, 5010, 9000], values: [[0], [5], [80], [84]] }
    expect(SmoothPath.offsetAt(path, 1, 5005)).toBeUndefined()
    expect(SmoothPath.offsetAt(path, 0, 4000)).toBeUndefined()
  })

  it("halts before standing at the end of its path", () => {
    const path = { times: [0, 4000], values: [[0], [4]], stillAfter: true }
    expect(4 - at(path, 0, 3999)[0]).toBeLessThan(1e-4)
    expect(SmoothPath.offsetAt({ ...path, stillAfter: false }, 0, 3000)).toBeUndefined()
  })
})
