import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

describe("The ships of the catalogue", () => {
  it("lists the ships' models at the size they are built", () => {
    const models = (JSON.parse(readFileSync("public/models/index.json", "utf8")).models as { id: string, kind: string, file: string, sizeM: Record<string, number> }[])
      .filter(model => model.kind === "ship")
    expect(models.length).toBeGreaterThan(1)
    for (const model of models) {
      const gltf = JSON.parse(readFileSync(`public/models/${model.file}`, "utf8"))
      const bounds = gltf.meshes.flatMap((mesh: { primitives: { attributes: { POSITION: number } }[] }) => mesh.primitives.map(p => gltf.accessors[p.attributes.POSITION]))
      const span = (axis: number) => Math.max(...bounds.map((b: { max: number[] }) => b.max[axis])) - Math.min(...bounds.map((b: { min: number[] }) => b.min[axis]))
      expect(span(0), model.id).toBeCloseTo(model.sizeM.widthM, 1)
      expect(span(1), model.id).toBeCloseTo(model.sizeM.heightM, 1)
      expect(span(2), model.id).toBeCloseTo(model.sizeM.lengthM, 1)
    }
  })
})
