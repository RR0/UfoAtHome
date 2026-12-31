import { describe, expect, it } from "vitest"
import { Group, Mesh, MeshStandardMaterial } from "three"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import type { DecorObject, FacadeWindow } from "../../src/engine/model/Decor.js"

describe("The windows of a building's model", () => {
  const pane = (bay: number) => {
    const material = new MeshStandardMaterial()
    material.userData.window = { face: "left", floor: 0, bay }
    return material
  }
  const first = pane(1), second = pane(2), masonry = new MeshStandardMaterial()
  const house = new Group()
  house.add(...[first, second, masonry].map(material => new Mesh(undefined, material)))
  const light = (windows?: FacadeWindow[]) =>
    DecorSystem.setModelWindows(house, { id: "house", kind: "building", eastM: 0, northM: 0, facade: { windows } } as DecorObject, 1)
  const given = (material: MeshStandardMaterial) => Math.max(...material.emissive.toArray())

  it("are lit one by one, as the recording states each", () => {
    light([{ face: "left", floor: 0, bay: 2, lit: true, light: { level: "normal", tint: "warm" } }])
    expect(given(first)).toBe(0)
    expect(given(second)).toBeGreaterThan(DecorSystem.WINDOW_LUMINANCE_CD_M2)
    expect(second.emissive.r).toBeGreaterThan(second.emissive.b)
    expect(given(masonry)).toBe(0)
  })

  it("are lit by the hour where nothing is stated of them", () => {
    DecorSystem.setLitWindowShare(1)
    light()
    expect(given(first)).toBeGreaterThan(0)
    DecorSystem.setLitWindowShare(0)
    light()
    expect(given(first)).toBe(0)
  })

  it("keep their light behind closed shutters", () => {
    light([{ face: "left", floor: 0, bay: 1, lit: true, shutters: "closed" }])
    expect(given(first)).toBe(0)
  })
})
