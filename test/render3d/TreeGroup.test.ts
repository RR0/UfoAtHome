import { Box3, BoxGeometry, Group, Mesh, Raycaster, Vector3 } from "three"
import { describe, expect, it, vi } from "vitest"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import { TreeGroup } from "../../src/render3d/TreeGroup.js"

function model() {
  const branch = new Mesh(new BoxGeometry(1, 2, 3))
  branch.rotation.set(.2, .4, .1)
  branch.position.set(1, 3, 0)
  return new Group().add(branch, new Mesh(new BoxGeometry(2, 1, 1)))
}

describe("TreeGroup", () => {
  it("translates fitted parts and bounds together, including after a turn, a resize and a seek", () => {
    const tree = { id: "tree", kind: "tree", eastM: 0, northM: 5, sizeM: { heightM: 15 } } as const
    const group = DecorSystem.build(tree, false)
    const loaded = model()
    DecorSystem.applyModel(group, tree, loaded)
    const reference = new Group().add(group.children[0].clone())
    const update = vi.spyOn(loaded, "updateMatrixWorld")
    const parent = new Group().add(group, reference)
    const ray = new Raycaster()
    for (const [x, yaw, scale] of [[4, 0, 1], [1, 0, 1], [2, .6, 1], [1, .6, 2], [-123.1, .6, 2], [4, 0, 1]]) {
      parent.position.set(x, .2, -15)
      parent.rotation.y = yaw
      group.scale.x = reference.scale.x = scale
      parent.updateMatrixWorld()
      if (yaw === 0 && x === 1) expect(update).not.toHaveBeenCalled()
      const box = TreeGroup.occluder(group).box
      const expected = new Box3().setFromObject(reference)
      expect(box.min.distanceTo(expected.min)).toBeLessThan(1e-10)
      expect(box.max.distanceTo(expected.max)).toBeLessThan(1e-10)
      for (let dx = -8; dx <= 8; dx++) {
        const origin = expected.getCenter(new Vector3()).add(new Vector3(dx, 0, 20))
        ray.set(origin, new Vector3(0, 0, -1))
        const hits = (root: Group) => ray.intersectObject(root).map(hit => hit.distance.toFixed(7))
        expect(hits(group)).toEqual(hits(reference))
      }
    }
  })

  it("replaces a cached tree and falls back for parts with custom raycasts", () => {
    const tree = { id: "tree", kind: "tree", eastM: 0, northM: 0 } as const
    const group = DecorSystem.build(tree, false)
    DecorSystem.applyModel(group, tree, model())
    const other = new Mesh(new BoxGeometry(3, 4, 5))
    const raycast = other.raycast = vi.fn()
    DecorSystem.applyModel(group, tree, new Group().add(other))
    other.position.x = 100
    group.updateMatrixWorld()
    expect(TreeGroup.occluder(group).box.max.x).toBeGreaterThan(99)
    new Raycaster(new Vector3(-50, 0, 0)).intersectObject(group)
    expect(raycast).toHaveBeenCalledOnce()
  })
})
