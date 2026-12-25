import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from "three"
import { describe, expect, it } from "vitest"
import { GlassMaterial } from "../../src/render3d/GlassMaterial.js"
import { Reflections } from "../../src/render3d/Reflections.js"

describe("Reflections.withoutGlassOf", () => {
  const photograph = new Texture()

  function car(surroundings?: Texture) {
    const glass = new GlassMaterial()
    if (surroundings) glass.setSurroundings(surroundings)
    const paint = new MeshStandardMaterial()
    const group = new Group()
    group.add(new Mesh(new BoxGeometry(), [paint, glass]))
    return { group, glass, paint }
  }

  it("leaves out of a photograph the glass that mirrors that very photograph, and nothing else", () => {
    const own = car(photograph)
    const other = car(new Texture())
    const fresh = car()
    Reflections.withoutGlassOf([own.group, other.group, fresh.group], { sharp: photograph }, () => {
      expect(own.glass.visible).toBe(false)
      expect(own.paint.visible).toBe(true)
      expect(other.glass.visible).toBe(true)
      expect(fresh.glass.visible).toBe(true)
    })
    expect(own.glass.visible).toBe(true)
  })

  it("shows the glass again if the photograph fails, and leaves hidden the one that was", () => {
    const shown = car(photograph)
    const hidden = car(photograph)
    hidden.glass.visible = false
    expect(() => Reflections.withoutGlassOf([shown.group, hidden.group], { sharp: photograph }, () => {
      throw Error("lost context")
    })).toThrow("lost context")
    expect(shown.glass.visible).toBe(true)
    expect(hidden.glass.visible).toBe(false)
  })
})
