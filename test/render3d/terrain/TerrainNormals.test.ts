import { BufferAttribute, BufferGeometry } from "three"
import { describe, expect, it } from "vitest"
import { computeTerrainNormals } from "../../../src/render3d/terrain/TerrainNormals.js"

describe("terrain and road normals", () => {
  for (const Index of [Uint16Array, Uint32Array]) {
    it(`matches Three bit for bit with ${Index.name} before and after a join`, () => {
      const geometry = new BufferGeometry()
      const vertices = new Float32Array(3 * (Index === Uint32Array ? 66049 : 257))
      for (let i = 0; i < vertices.length; i++) vertices[i] = Math.sin(i * 1.37) * (1 + i % 137)
      const last = vertices.length / 3 - 1
      // Shared vertices, unused vertices and a collapsed triangle.
      const indices = new Index([0, 1, last, last, 1, 2, 1, 3, 2, 3, 4, 2, 4, 4, 5])
      geometry.setAttribute("position", new BufferAttribute(vertices, 3))
      geometry.setIndex(new BufferAttribute(indices, 1))
      const check = () => {
        const reference = geometry.clone()
        reference.computeVertexNormals()
        computeTerrainNormals(geometry)
        const bits = (g: BufferGeometry) => new Uint32Array(g.getAttribute("normal").array.buffer)
        const expected = bits(reference)
        expect(bits(geometry).every((v, i) => v === expected[i])).toBe(true)
      }
      check()
      const normal = geometry.getAttribute("normal") as BufferAttribute
      const version = normal.version
      vertices[4] += 17.37
      check()
      expect(geometry.getAttribute("normal")).toBe(normal)
      expect(normal.version).toBe(version + 1)
    })
  }

  it("uses Three for unindexed triangles", () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 0, 0, 1, 1, 0, 0]), 3))
    computeTerrainNormals(geometry)
    expect(Array.from(geometry.getAttribute("normal").array)).toEqual([0, 1, 0, 0, 1, 0, 0, 1, 0])
  })
})
