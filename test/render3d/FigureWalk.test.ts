import { describe, expect, it } from "vitest"
import { Group, Vector3 } from "three"
import type { DecorObject } from "../../src/engine/model/Decor.js"
import { FigureSitting } from "../../src/render3d/FigureSitting.js"
import { FigureSkeleton } from "../../src/render3d/FigureSkeleton.js"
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
  FigureSkeleton.read(figure, figure)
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

const stateAt = (object: DecorObject, t: number) => FigureWalk.pathOf(object)!.at(t)

describe("FigureWalk", () => {
  it("keeps a foot that is on the ground where it is while the body moves on", () => {
    const figure = standing()
    let kept = 0
    for (let t = 3000; t < 6000; t += 20) {
      const stride = stateAt(walker(), t).strides % 1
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
    const aside = stateAt(walker({ track: track(120) }), 5000)
    expect(aside.turnDeg).toBeCloseTo(60, 0)
    expect(aside.strides).toBeGreaterThan(0)
    const figure = standing()
    FigureWalk.apply(figure, walker({ track: track(120) }), 5000)
    expect(figure.getObjectByName("pelvis")!.rotation.y + figure.getObjectByName("head")!.rotation.y).toBeCloseTo(0, 6)
    const back = stateAt(walker({ track: track(0) }), 5000)
    expect(Math.abs(back.turnDeg)).toBeLessThan(1)
    expect(back.strides).toBeLessThan(0)
  })

  it("goes down to the seat its seated self is drawn on, and up from it", () => {
    const insideKeyframes = [{ t: 0, inside: true }, { t: 5000, inside: false }, { t: 20000, inside: true }]
    const her = walker({ insideKeyframes })
    const seated = { ...her, id: "her-seated", aboard: { id: "car" } } as DecorObject
    expect(FigureSitting.seatedOf(her, [her, { ...seated, id: "another", insideKeyframes: [{ t: 0, inside: true }] }, seated])).toBe(seated)
    expect(FigureSitting.shareAt(her, 5000)).toBe(1)
    expect(FigureSitting.shareAt(her, 5000 + FigureSitting.LASTS_MS)).toBe(0)
    expect(FigureSitting.shareAt(her, 20000 - FigureSitting.LASTS_MS / 2)).toBeCloseTo(0.5, 6)
    const [figure, seat, hips] = [standing(), new Group(), new Group()]
    hips.name = "hips"
    hips.position.set(0.8, 0.5, 0.1)
    seat.add(hips)
    FigureWalk.apply(figure, her, 14900)
    FigureSitting.sit(figure, seat, 1)
    expect(at(figure, "pelvis").distanceTo(hips.position)).toBeLessThan(1e-6)
    expect(at(figure, "shin_L").z).toBeGreaterThan(at(figure, "pelvis").z + 0.3)
  })

  it("runs when it goes fast, both feet off the ground between two steps, and never slides on the one that is down", () => {
    const runner = walker({ track: walker().track!.map(key => ({ ...key, northM: key.northM * 3 })) })
    const state = stateAt(runner, 5000)
    expect(state.ways.map(({ way }) => way.name)).toEqual(["run"])
    const figure = standing()
    let [aloft, down] = [0, 0]
    for (let t = 3000; t < 6000; t += 10) {
      FigureWalk.apply(figure, runner, t)
      const [left, right] = [at(figure, "foot_L"), at(figure, "foot_R")]
      expect(Math.min(left.y, right.y)).toBeGreaterThan(0.08)
      const stride = stateAt(runner, t).strides % 1
      if (stride > state.ways[0].onGround && stride < 0.5) aloft++
      if (stride > state.ways[0].onGround * 0.5) continue
      FigureWalk.apply(figure, runner, t + 5)
      expect(Math.abs(at(figure, "foot_L").z + 3.9 * 0.005 - left.z)).toBeLessThan(0.002)
      down++
    }
    expect(aloft).toBeGreaterThan(20)
    expect(down).toBeGreaterThan(10)
  })

  it("stays still when carried faster than legs go", () => {
    const carried = walker({ track: walker().track!.map(key => ({ ...key, northM: key.northM * 140 })) })
    expect(FigureWalk.pathOf(carried)!.moves).toBe(false)
  })

  it("poses a skeleton of other names and other bones as it does its own", () => {
    const other = new Group()
    const names: Record<string, string> = {
      pelvis: "root", spine05: "spine05", head: "head", thigh_L: "upperleg01L", shin_L: "lowerleg01L", foot_L: "footL", thigh_R: "upperleg01R",
      shin_R: "lowerleg01R", foot_R: "footR", arm_L: "upperarm01L", arm_R: "upperarm01R"
    }
    const turned = new Map<string, Group>()
    JOINTS.forEach(([name, above, place], i) => {
      const joint = new Group()
      joint.name = names[name]
      const holder = above ? turned.get(above)! : other
      other.updateMatrixWorld(true)
      joint.position.copy(holder.worldToLocal((above ? holder.getWorldPosition(new Vector3()) : new Vector3()).add(new Vector3(...place))))
      joint.rotation.set(i, 2 * i, 3 * i)
      holder.add(joint)
      turned.set(name, joint)
    })
    FigureSkeleton.read(other, other)
    const figure = standing()
    for (const t of [3000, 3210, 5000, 9900]) {
      FigureWalk.apply(figure, walker(), t)
      FigureWalk.apply(other, walker(), t)
      for (const name of ["pelvis", "head", "shin_L", "foot_L", "foot_R"]) expect(at(other, names[name]).distanceTo(at(figure, name))).toBeLessThan(1e-6)
    }
  })

  it("has a smaller body make the same movement with shorter and quicker steps", () => {
    const child = stateAt(walker({ sizeM: { heightM: 1 } }), 5000)
    const adult = stateAt(walker(), 5000)
    expect(child.ways[0].way.name).toBe("walk")
    expect(child.strides).toBeGreaterThan(adult.strides)
  })

  it("leaves alone a model without the joints", () => {
    const figure = new Group()
    expect(() => FigureWalk.apply(figure, walker(), 5000)).not.toThrow()
  })
})
