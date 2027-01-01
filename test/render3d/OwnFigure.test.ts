import { describe, expect, it } from "vitest"
import { Group, Vector3 } from "three"
import { OwnFigure } from "../../src/render3d/OwnFigure.js"

/** Somebody seated at `x`, whose head turns on a joint a metre over the floor. */
function seated(x: number): { figure: Group, neck: Group } {
  const figure = new Group()
  figure.position.x = x
  const neck = new Group()
  neck.name = "neck02"
  neck.position.y = 0.95
  const head = new Group()
  head.name = "head"
  head.position.set(0, 0.05, 0)
  figure.add(neck.add(head))
  return { figure, neck }
}

describe("OwnFigure", () => {
  const eye = new Vector3(0, 1.12, 0.08)

  it("takes its head off the figure the eye is in, and puts it back once the eye is out", () => {
    const { figure, neck } = seated(0)
    expect(OwnFigure.behead(figure, eye)).toBe(true)
    expect(neck.scale.x).toBeLessThan(0.001)
    // Told apart still, its neck being shrunk.
    expect(OwnFigure.behead(figure, eye)).toBe(true)
    expect(OwnFigure.behead(figure, undefined)).toBe(false)
    expect(neck.scale.x).toBe(1)
  })

  it("leaves the head of whoever sits beside", () => {
    const { figure, neck } = seated(0.26)
    expect(OwnFigure.behead(figure, eye)).toBe(false)
    expect(neck.scale.x).toBe(1)
  })
})
