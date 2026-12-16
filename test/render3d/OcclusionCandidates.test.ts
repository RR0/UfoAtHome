import { BoxGeometry, Group, Mesh, Raycaster, Vector3 } from "three"
import { expect, it } from "vitest"
import { OcclusionCandidates } from "../../src/render3d/OcclusionCandidates.js"

it("keeps exact hits through transformed groups and updates after movement", () => {
  const search = new OcclusionCandidates()
  const groups = [-10, 0, 10].map(x => {
    const mesh = new Mesh(new BoxGeometry())
    const root = new Group()
    root.position.set(x, 0, -5)
    root.add(new Group().add(mesh))
    root.scale.set(2, 3, 1)
    root.updateMatrixWorld()
    return root
  })
  const caster = new Raycaster(new Vector3(), new Vector3(0, 0, -1))
  expect(search.along(groups, caster.ray)).toEqual([groups[1]])
  for (let x = -12; x < 12; x += 0.1) {
    caster.ray.direction.set(x, 0, -5).normalize()
    const filtered = search.along(groups, caster.ray)
    expect(caster.intersectObjects(filtered).map(hit => hit.distance))
      .toEqual(caster.intersectObjects(groups).map(hit => hit.distance))
  }
  groups[1].position.x = 20
  groups[1].updateMatrixWorld()
  groups[0].raycast = () => {}
  search.reset()
  caster.ray.direction.set(0, 0, -1)
  expect(search.along(groups, caster.ray)).toEqual([groups[0]])
})
