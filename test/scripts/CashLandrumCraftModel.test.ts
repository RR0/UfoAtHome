import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const gltf = JSON.parse(readFileSync("public/models/ufoathome-cash-landrum-craft/craft.gltf", "utf8"))
const entry = JSON.parse(readFileSync("public/models/index.json", "utf8")).models
  .find((model: { id: string }) => model.id === "ufoathome-cash-landrum-craft")

describe("Cash-Landrum craft model", () => {
  it("is as big as the catalogue says", () => {
    const hull = gltf.nodes.find((node: { name: string }) => node.name === "hull")
    const { min, max } = gltf.accessors[gltf.meshes[hull.mesh].primitives[0].attributes.POSITION]
    const size = (axis: number) => max[axis] - min[axis]
    expect(size(0)).toBeCloseTo(entry.sizeM.widthM, 1)
    expect(size(1)).toBeCloseTo(entry.sizeM.heightM, 1)
    expect(size(2)).toBeCloseTo(entry.sizeM.lengthM, 1)
  })

  it("throws its flame from its underside, and glows all over so that it lights the road", () => {
    expect(gltf.nodes.some((node: { name: string }) => node.name === "exhaust")).toBe(true)
    expect(gltf.scenes[0].extras).toEqual({ glowsWhole: true })
  })
})
