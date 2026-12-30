import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

/** A door named by the catalogue that is not in the file would silently never open. */
describe("the doors of the catalogue's vehicles", () => {
  const catalogue = JSON.parse(readFileSync("public/models/index.json", "utf8")) as {
    models: { id: string, file: string, cabin?: { doors?: Record<string, { node: string, openDeg: number }> } }[]
  }
  const withDoors = catalogue.models.filter(({ cabin }) => cabin?.doors)

  it("has the cars whose witness gets out", () => {
    expect(withDoors.map(({ id }) => id)).toEqual(expect.arrayContaining(["ddiaz-pontiac-gto-1965", "hasslehaas-buick-regal-1981"]))
  })

  it.each(withDoors.map(model => [model.id, model] as const))("%s: each is a node of its file", (_, { file, cabin }) => {
    const glb = readFileSync(`public/models/${file}`)
    const { nodes } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")) as { nodes: { name?: string }[] }
    for (const { node, openDeg } of Object.values(cabin!.doors!)) {
      expect(nodes.filter(({ name }) => name === node)).toHaveLength(1)
      expect(openDeg).toBeGreaterThan(30)
      expect(openDeg).toBeLessThan(90)
    }
  })
})
