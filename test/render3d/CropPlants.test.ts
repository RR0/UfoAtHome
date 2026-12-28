import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, Texture, type Material } from "three"
import { describe, expect, it, vi } from "vitest"
import { CropPlants } from "../../src/render3d/CropPlants.js"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import { disposeGltfScene } from "../../src/render3d/decor/loadGltfScene.js"
import type { DecorObject } from "../../src/engine/model/Decor.js"

/** One card one unit wide and high, from the middle of its bottom. */
function plant(map: Texture | null = new Texture()): Group {
  const card = new BufferGeometry()
  card.setAttribute("position", new Float32BufferAttribute([0, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3))
  card.setAttribute("normal", new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  card.setAttribute("uv", new Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2))
  card.setIndex([0, 1, 2])
  return new Group().add(new Mesh(card, new MeshStandardMaterial({ map })))
}

const field = (more: Partial<DecorObject> = {}): DecorObject => ({ id: "vine-1", kind: "crop", eastM: 0, northM: 0, ...more }) as DecorObject
const meshOf = (group: Group): Mesh<BufferGeometry, MeshLambertMaterial> => {
  const found: Mesh[] = []
  group.traverse(part => { if (part instanceof Mesh) found.push(part) })
  expect(found).toHaveLength(1)
  return found[0] as Mesh<BufferGeometry, MeshLambertMaterial>
}

describe("CropPlants", () => {
  const planted = (object: DecorObject): Group => {
    const group = DecorSystem.build(object, false) as Group
    DecorSystem.applyModel(group, object, plant())
    group.updateMatrixWorld(true)
    return group
  }

  it("stands one plant where each dome stood", () => {
    const object = field({ sizeM: { widthM: 15.5, heightM: 1.1 } })
    const domes = meshOf(DecorSystem.build(object, false) as Group)
    const plants = meshOf(planted(object))
    const feet = (mesh: Mesh) => {
      const [base, count] = [mesh.userData.cropBasePositions as Float32Array, mesh.userData.cropVerticesPerClump as number]
      return Array.from({ length: base.length / 3 / count }, (_, i) => [base[i * count * 3].toFixed(3), base[i * count * 3 + 2].toFixed(3)])
    }
    expect(feet(plants)).toEqual(feet(domes))
  })

  it("keeps a plant's own proportions whatever the size of the piece, none taller than stated", () => {
    const mesh = meshOf(planted(field({ sizeM: { widthM: 15.5, heightM: 1.1 } })))
    const position = mesh.geometry.getAttribute("position").clone().applyMatrix4(mesh.matrixWorld)
    let tallest = 0
    for (let i = 0; i < position.count; i += 3) {
      const height = position.getY(i + 1)
      const width = Math.hypot(position.getX(i + 1) - position.getX(i + 2), position.getZ(i + 1) - position.getZ(i + 2))
      expect(width).toBeCloseTo(height, 4)
      tallest = Math.max(tallest, height)
    }
    expect(tallest).toBeLessThanOrEqual(1.1001)
    expect(tallest).toBeGreaterThan(1.05)
  })

  it("leaves out the share of the plants that do not stand, and is the same field every time", () => {
    const [whole, sparse, again] = [field(), field({ standing: 0.35 }), field({ standing: 0.35 })].map(object => meshOf(planted(object)).geometry)
    const share = sparse.getIndex()!.count / whole.getIndex()!.count
    expect(share).toBeGreaterThan(0.25)
    expect(share).toBeLessThan(0.45)
    expect(again.getIndex()!.array).toEqual(sparse.getIndex()!.array)
    expect(again.getAttribute("position").array).toEqual(sparse.getAttribute("position").array)
  })

  it("stands each plant on its own ground", () => {
    const group = planted(field())
    DecorSystem.fitCropToGround(group, x => x * 0.1)
    const mesh = meshOf(group)
    const position = mesh.geometry.getAttribute("position").clone().applyMatrix4(mesh.matrixWorld)
    for (let i = 0; i < position.count; i += 3) expect(position.getY(i)).toBeCloseTo(position.getX(i) * 0.1, 4)
  })

  it("frees a piece's plants without the picture and material the others are drawn with", () => {
    const model = plant()
    const [one, other] = ["vine-1", "vine-2"].map(id => {
      const group = DecorSystem.build(field({ id }), false) as Group
      DecorSystem.applyModel(group, field({ id }), model)
      return group
    })
    expect(meshOf(one).material).toBe(meshOf(other).material)
    const [geometry, material] = [vi.spyOn(meshOf(one).geometry, "dispose"), vi.spyOn(meshOf(one).material as Material, "dispose")]
    DecorSystem.dispose(one)
    expect(geometry).toHaveBeenCalled()
    expect(material).not.toHaveBeenCalled()
    DecorSystem.dispose(other)
    disposeGltfScene(model)
    expect(material).toHaveBeenCalledOnce()
  })

  it("keeps the domes for a model without a picture", () => {
    const group = DecorSystem.build(field(), false) as Group
    const domes = meshOf(group)
    DecorSystem.applyModel(group, field(), plant(null))
    expect(meshOf(group)).toBe(domes)
    expect(CropPlants.build(plant(null), { alongZ: 1, spacingZM: 1, alongX: 1, spacingXM: 1, heightM: 1 }, group.scale, "a")).toBeUndefined()
  })
})
