import { describe, expect, it } from "vitest"
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from "three"
import { DecorFadeIn } from "../../src/render3d/DecorFadeIn.js"

describe("DecorFadeIn", () => {
  it("dithers an opaque object in, without its shadow until it stands whole, and puts it back as it was built", () => {
    const wall = new Mesh(new BoxGeometry(), new MeshLambertMaterial())
    wall.castShadow = true
    const group = new Group().add(wall)
    const fade = new DecorFadeIn(group)
    const material = wall.material
    expect(material.alphaHash).toBe(true)
    expect(material.transparent).toBe(false)
    expect(material.opacity).toBe(0)
    expect(wall.castShadow).toBe(false)
    fade.set(0.5)
    expect(material.opacity).toBeCloseTo(0.5)
    fade.end()
    expect(material.alphaHash).toBe(false)
    expect(material.opacity).toBe(1)
    expect(wall.castShadow).toBe(true)
    // Ended, it is not faded again by a late step.
    fade.set(0.2)
    expect(material.opacity).toBe(1)
  })

  it("makes glass only more transparent, to the opacity it had", () => {
    const glass = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ transparent: true, opacity: 0.4 }))
    const fade = new DecorFadeIn(new Group().add(glass))
    expect(glass.material.alphaHash).toBe(false)
    fade.set(1)
    expect(glass.material.opacity).toBeCloseTo(0.4)
    fade.set(0.5)
    expect(glass.material.opacity).toBeCloseTo(0.2)
    fade.end()
    expect(glass.material.opacity).toBeCloseTo(0.4)
  })

  it("fades a copy of a loaded model's material, never the one its other copies in the scene share", () => {
    const shared = new MeshLambertMaterial()
    const other = new Mesh(new BoxGeometry(), shared)
    const copy = new Mesh(new BoxGeometry(), shared)
    copy.userData.sharedModel = true
    const fade = new DecorFadeIn(new Group().add(copy))
    expect(copy.material).not.toBe(shared)
    expect(shared.alphaHash).toBe(false)
    expect(other.material.opacity).toBe(1)
    fade.end()
    expect(copy.material).toBe(shared)
  })
})
