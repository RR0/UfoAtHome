import { describe, expect, it } from "vitest"
import { Group, Vector3 } from "three"
import type { DecorObject } from "../../src/engine/model/Decor.js"
import { FigureWalk } from "../../src/render3d/FigureWalk.js"

const JOINTS: [string, string | undefined, [number, number, number]][] = [
  ["pelvis", undefined, [0, 0.87, -0.06]], ["thigh_L", "pelvis", [0.1, -0.01, 0.08]], ["shin_L", "thigh_L", [0.03, -0.38, 0.03]], ["foot_L", "shin_L", [0.05, -0.39, -0.02]],
  ["thigh_R", "pelvis", [-0.1, -0.01, 0.08]], ["shin_R", "thigh_R", [-0.03, -0.38, 0.03]], ["foot_R", "shin_R", [-0.05, -0.39, -0.02]],
  ["spine05", "pelvis", [0, 0, 0.09]], ["head", "spine05", [0, 0.65, 0]], ["arm_L", "spine05", [0.16, 0.45, 0]], ["arm_R", "spine05", [-0.16, 0.45, 0]]
]

/** A figure whose joints are named and placed as build_walkers.py leaves them. */
function standing(): Group {
  const figure = new Group()
  for (const [name, above, at] of JOINTS) {
    const joint = new Group()
    joint.name = name
    joint.position.set(...at);
    (above ? figure.getObjectByName(above)! : figure).add(joint)
  }
  return figure
}

const at = (figure: Group, name: string) => {
  figure.updateMatrixWorld(true)
  return figure.getObjectByName(name)!.getWorldPosition(new Vector3())
}

/** Ten seconds south at an ordinary pace, then five standing. The models face +Z, which is south. */
const walker = (over: Partial<DecorObject> = {}): DecorObject => ({
  id: "her", kind: "observer", eastM: 0, northM: 0,
  track: [{ t: 0, eastM: 0, northM: 0, headingDeg: 180 }, { t: 10000, eastM: 0, northM: -13, headingDeg: 180 }, { t: 15000, eastM: 0, northM: -13, headingDeg: 180 }], ...over
})

describe("FigureWalk", () => {
  it("keeps a foot that is on the ground where it is while the body moves on", () => {
    const figure = standing()
    let kept = 0
    for (let t = 3000; t < 6000; t += 20) {
      const stride = FigureWalk.stateAt(walker(), t).strides % 1
      if (stride > 0.35) continue
      const feet = [t, t + 20].map(when => {
        FigureWalk.apply(figure, walker(), when)
        return at(figure, "foot_L").z + 1.3 * when / 1000
      })
      expect(Math.abs(feet[1] - feet[0])).toBeLessThan(0.001)
      kept++
    }
    expect(kept).toBeGreaterThan(20)
  })

  it("swings one leg after the other, neither foot ever in the ground", () => {
    const figure = standing()
    const ahead: number[] = []
    for (let t = 3000; t < 6000; t += 20) {
      FigureWalk.apply(figure, walker(), t)
      const [left, right] = [at(figure, "foot_L"), at(figure, "foot_R")]
      expect(Math.min(left.y, right.y)).toBeGreaterThan(0.08)
      ahead.push(left.z - right.z)
    }
    expect(Math.max(...ahead)).toBeGreaterThan(0.4)
    expect(Math.min(...ahead)).toBeLessThan(-0.4)
  })

  it("stands as it was modelled when it goes nowhere, at whatever instant it is asked for", () => {
    const figure = standing()
    const rest = at(figure, "foot_L")
    FigureWalk.apply(figure, walker(), 5000)
    FigureWalk.apply(figure, walker(), 12000)
    expect(at(figure, "foot_L").distanceTo(rest)).toBeLessThan(1e-6)
  })

  it("walks the way it goes and keeps its face where it looks, and goes backwards rather than turn its back", () => {
    const track = (headingDeg: number) => walker().track!.map(key => ({ ...key, headingDeg }))
    const aside = FigureWalk.stateAt(walker({ track: track(120) }), 5000)
    expect(aside.turnDeg).toBeCloseTo(60, 0)
    expect(aside.strides).toBeGreaterThan(0)
    const figure = standing()
    FigureWalk.apply(figure, walker({ track: track(120) }), 5000)
    expect(figure.getObjectByName("pelvis")!.rotation.y + figure.getObjectByName("head")!.rotation.y).toBeCloseTo(0, 6)
    const back = FigureWalk.stateAt(walker({ track: track(0) }), 5000)
    expect(Math.abs(back.turnDeg)).toBeLessThan(1)
    expect(back.strides).toBeLessThan(0)
  })

  it("goes down to the seat its seated self is drawn on, and up from it", () => {
    const insideKeyframes = [{ t: 0, inside: true }, { t: 5000, inside: false }, { t: 20000, inside: true }]
    const her = walker({ insideKeyframes })
    const seated = { ...her, id: "her-seated", aboard: { id: "car" } } as DecorObject
    expect(FigureWalk.seatedOf(her, [her, { ...seated, id: "another", insideKeyframes: [{ t: 0, inside: true }] }, seated])).toBe(seated)
    expect(FigureWalk.seatedShareAt(her, 5000)).toBe(1)
    expect(FigureWalk.seatedShareAt(her, 5000 + FigureWalk.SITTING_MS)).toBe(0)
    expect(FigureWalk.seatedShareAt(her, 20000 - FigureWalk.SITTING_MS / 2)).toBeCloseTo(0.5, 6)
    const [figure, seat, hips] = [standing(), new Group(), new Group()]
    hips.name = "hips"
    hips.position.set(0.8, 0.5, 0.1)
    seat.add(hips)
    FigureWalk.apply(figure, her, 14900)
    FigureWalk.sit(figure, seat, 1)
    expect(at(figure, "pelvis").distanceTo(hips.position)).toBeLessThan(1e-6)
    expect(at(figure, "shin_L").z).toBeGreaterThan(at(figure, "pelvis").z + 0.3)
  })

  it("leaves alone a model without the joints", () => {
    const figure = new Group()
    expect(() => FigureWalk.apply(figure, walker(), 5000)).not.toThrow()
  })
})
