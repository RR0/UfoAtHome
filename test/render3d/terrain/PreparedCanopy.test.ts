import { afterEach, describe, expect, it, vi } from "vitest"
import { type BufferGeometry, type Mesh, type MeshLambertMaterial, PerspectiveCamera } from "three"
import { RailwayCuttings } from "../../../src/render3d/RailwayCuttings.js"
import { updateCanopy } from "../../../src/render3d/terrain/AutomaticCanopy.js"
import { localMetersToGeo } from "../../../src/render3d/terrain/GeoProjection.js"
import { buildTerrainMesh } from "../../../src/render3d/terrain/TerrainMeshBuilder.js"

type Patch = Mesh<BufferGeometry, MeshLambertMaterial>

// A slope rising one metre in four, with woodland ahead of the eye on either patch.
async function ground(distant = false, cover = "64") {
  const radius = distant ? 3200 : 400
  const heights = Float32Array.from({ length: 17 * 17 }, (_, i) => 1000 + (i % 17 - 8) * radius / 32)
  const { mesh } = await buildTerrainMesh(0, 0, {
    elevation: { getElevationGrid: async bounds => ({ bounds, heights, width: 17, height: 17 }) },
    imagery: {
      attribution: "test",
      getImageryTexture: async bounds => ({ bounds, source: document.createElement("canvas"), width: 1, height: 1 })
    },
    woodland: { ...localMetersToGeo(0, distant ? -1000 : 0, 0, 0), cellM: 100, year: 2025, source: "survey",
      rows: Array(8).fill(cover.repeat(8)) }
  }, radius, undefined, distant ? { innerM: 500 } : undefined)
  return mesh as Patch
}

function mockAtlas() {
  const noop = () => {}
  const context = { fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, fill: noop }
  return vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D)
}

function lookAtForest(patch: Patch) {
  const camera = new PerspectiveCamera(60, 1, .1, 5000)
  for (let frame = 0; frame < 200; frame++) {
    if (!updateCanopy(patch, camera, 800)) break
  }
  const trees = patch.children[0] as Patch
  expect(trees.visible).toBe(true)
  return trees
}

afterEach(() => { vi.restoreAllMocks() })

describe("Canopy preparation during terrain loading", () => {
  it.each([false, true])("keeps the prepared shader inputs when the forest comes into view (distant %s)", async distant => {
    const canvas = mockAtlas()
    const patch = await ground(distant)
    expect(patch.children).toHaveLength(1)
    const trees = patch.children[0] as Patch
    const { material, geometry } = trees
    const key = material.customProgramCacheKey()
    const version = material.version
    expect(trees.visible).toBe(false)
    // Missing positions or normals would select different Three shader variants.
    for (const attribute of ["position", "normal"]) {
      expect(geometry.getAttribute(attribute)).toMatchObject({ count: 0, itemSize: 3 })
    }
    const slot = distant ? "alphaMap" : "map"
    expect(material[slot]!.image).toBeNull()
    expect(material[slot]!.channel).toBe(distant ? 1 : 0)
    if (distant) expect(material.map).toBe(patch.material.map)
    expect(canvas).not.toHaveBeenCalled()

    expect(lookAtForest(patch)).toBe(trees)
    expect(trees.material).toBe(material)
    expect(material.customProgramCacheKey()).toBe(key)
    expect(material.version).toBe(version)
    expect(material[slot]!.image).toBeInstanceOf(HTMLCanvasElement)
    expect(material[slot]!.channel).toBe(distant ? 1 : 0)
    expect(canvas).toHaveBeenCalledOnce()
    const count = trees.geometry.attributes.position.count
    expect(count).toBeGreaterThan(0)
    expect(trees.geometry.attributes.normal.count).toBe(count)
    expect(trees.geometry.attributes[distant ? "uv1" : "uv"].count).toBe(count)

    const release = vi.spyOn(material[slot]!, "dispose")
    const imagery = vi.spyOn(patch.material.map!, "dispose")
    patch.material.dispose()
    expect(release).toHaveBeenCalledOnce()
    expect(imagery).not.toHaveBeenCalled()
    expect(patch.children).toHaveLength(0)
  })

  it("releases an unused canopy without drawing its atlas and skips bare ground", async () => {
    const canvas = mockAtlas()
    expect((await ground(false, "00")).children).toHaveLength(0)
    const patch = await ground()
    const trees = patch.children[0] as Patch
    const geometry = vi.spyOn(trees.geometry, "dispose")
    const material = vi.spyOn(trees.material, "dispose")
    patch.material.dispose()
    expect(geometry).toHaveBeenCalledOnce()
    expect(material).toHaveBeenCalledOnce()
    expect(patch.children).toHaveLength(0)
    expect(canvas).not.toHaveBeenCalled()
  })

  it("still samples the original hillside when a railway cuts the grid before the first pan", async () => {
    mockAtlas()
    const patch = await ground()
    const initial = patch.geometry.attributes.position.count
    RailwayCuttings.apply(patch, [{ halfWidthM: 4, centre: [
      { x: 0, y: -3, z: -70, covered: false }, { x: 0, y: -3, z: 70, covered: false }
    ] }])
    expect(patch.geometry.attributes.position.count).toBeGreaterThan(initial)
    const hillside = lookAtForest(await ground()).geometry
    const cut = lookAtForest(patch).geometry
    for (const name of ["position", "normal"]) {
      const values = cut.attributes[name].array
      expect(values.every(Number.isFinite)).toBe(true)
      expect(values).toEqual(hillside.attributes[name].array)
    }
  })
})
