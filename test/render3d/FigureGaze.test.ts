import { describe, expect, it } from "vitest"
import { Group, Vector3 } from "three"
import { FigureGaze } from "../../src/render3d/FigureGaze.js"

const JOINTS = ["hips", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"]

/** A figure on a chair, its joints one under the other as build_seated.py makes them. */
function seated(): Group {
  const figure = new Group()
  const chair = new Group()
  chair.name = "chair"
  figure.add(chair)
  let below = figure
  for (const name of JOINTS) {
    const joint = new Group()
    joint.name = name
    below.add(joint)
    below = joint
  }
  return figure
}

describe("FigureGaze", () => {
  it("turns only the head of a standing figure, as far as a neck does", () => {
    const figure = new Group()
    const head = new Group()
    head.name = "head"
    figure.add(head)
    FigureGaze.apply(figure, 90, { azimuthDeg: 130, upDeg: 30 })
    expect(head.rotation.y).toBeCloseTo(-40 * Math.PI / 180, 6)
    FigureGaze.apply(figure, 0, { azimuthDeg: 190, upDeg: 0 })
    expect(head.rotation.y).toBeCloseTo(85 * Math.PI / 180, 6)
  })

  it("raises the head of a standing figure, and its neck when it has one", () => {
    for (const neck of [false, true]) {
      const figure = new Group()
      let below = figure
      for (const name of [...(neck ? ["neck01", "neck02"] : []), "head"]) {
        const joint = new Group()
        joint.name = name
        below.add(joint)
        below = joint
      }
      FigureGaze.apply(figure, 180, { azimuthDeg: 180, upDeg: 35 })
      expect(Math.asin(faceOf(figure).y) * 180 / Math.PI).toBeCloseTo(35, 3)
    }
  })

  it("keeps the face on what it looks at and the hands where they are while the back leans forward", () => {
    const figure = seated()
    const top = figure.getObjectByName("spine01")!
    const places: Record<string, [number, number, number]> = { spine05: [0, 0.05, 0], spine01: [0, 0.35, 0], arm_L: [0.16, 0.06, 0.03], forearm_L: [0.1, -0.1, 0.19], hand_L: [-0.04, 0.03, 0.22] }
    let held = top
    for (const name of ["arm_L", "forearm_L", "hand_L"]) {
      const joint = new Group()
      joint.name = name
      held.add(joint)
      held = joint
    }
    for (const [name, at] of Object.entries(places)) figure.getObjectByName(name)!.position.set(...at)
    figure.updateMatrixWorld(true)
    const wrist = held.getWorldPosition(new Vector3())
    const headAt = figure.getObjectByName("head")!.getWorldPosition(new Vector3())
    FigureGaze.apply(figure, 0, { azimuthDeg: 0, upDeg: 40, leanDeg: 15 })
    expect(faceOf(figure).angleTo(wayOf(0, 0, 40)) * 180 / Math.PI).toBeLessThan(1)
    expect(held.getWorldPosition(new Vector3()).distanceTo(wrist)).toBeLessThan(0.002)
    expect(figure.getObjectByName("head")!.getWorldPosition(new Vector3()).z).toBeGreaterThan(headAt.z + 0.03)
  })

  /** Where the face points, in the figure's own axes. */
  function faceOf(figure: Group): Vector3 {
    figure.updateMatrixWorld(true)
    return new Vector3(0, 0, 1).transformDirection(figure.getObjectByName("head")!.matrixWorld)
  }

  /** The way `azimuthDeg`, `upDeg` is, in the axes of a figure that points at `headingDeg`. */
  function wayOf(headingDeg: number, azimuthDeg: number, upDeg: number): Vector3 {
    const [side, up] = [(azimuthDeg - headingDeg) * Math.PI / 180, upDeg * Math.PI / 180]
    return new Vector3(-Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up))
  }

  it("has people seated round a table look at the one thing they follow, from wherever each sits", () => {
    for (const [azimuthDeg, upDeg] of [[180, 48], [180, 63], [180, 78], [90, 87], [150, 2]])
      for (const [headingDeg, bodyAzimuthDeg] of [[90, 110], [180, 180], [270, 250], [0, 100]]) {
        const figure = seated()
        FigureGaze.apply(figure, headingDeg, { azimuthDeg, upDeg, bodyAzimuthDeg })
        const asideDeg = Math.abs(((azimuthDeg - bodyAzimuthDeg) % 360 + 540) % 360 - 180)
        const missDeg = faceOf(figure).angleTo(wayOf(headingDeg, azimuthDeg, upDeg)) * 180 / Math.PI
        // One who would have to turn too far does it with his eyes for the rest.
        if (asideDeg <= 80) expect(missDeg).toBeLessThan(5)
        else expect(missDeg).toBeLessThan(35)
        expect(figure.getObjectByName("chair")!.rotation.y).toBe(0)
      }
  })

  it("leans back as something passes overhead, without the head spinning round", () => {
    let before = FigureGaze.turnTo(0, 45)
    for (let deg = 45; deg <= 135; deg++) {
      const turn = FigureGaze.turnTo(deg > 90 ? 180 : 0, deg > 90 ? 180 - deg : deg)
      if (deg <= 100) expect(turn.angleTo(before) * 180 / Math.PI).toBeLessThan(6)
      before = turn
    }
  })

  it("has the head do most of it, and the hips point where they are said to", () => {
    const figure = seated()
    FigureGaze.apply(figure, 0, { azimuthDeg: 60, upDeg: 0 })
    const degrees = (name: string) => figure.getObjectByName(name)!.rotation.y * -180 / Math.PI
    expect(degrees("head")).toBeCloseTo(33, 4)
    expect(degrees("neck02")).toBeCloseTo(5, 4)
    expect(degrees("hips")).toBeCloseTo(0, 6)
    FigureGaze.apply(figure, 0, { azimuthDeg: 180, upDeg: 40, bodyAzimuthDeg: 110 })
    expect(degrees("hips")).toBeCloseTo(110, 4)
  })
})
