import { expect, it } from "vitest"
import { Bone, BoxGeometry, Float32BufferAttribute, Group, MeshStandardMaterial, Skeleton, SkinnedMesh, Uint16BufferAttribute } from "three"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"

it("never culls a figure that bends by bounds measured in another place: the people of a car vanished as it was played", () => {
  const geometry = new BoxGeometry(0.5, 1, 0.5)
  const count = geometry.getAttribute("position").count
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(new Uint16Array(count * 4), 4))
  geometry.setAttribute("skinWeight", new Float32BufferAttribute(Array.from({ length: count }, () => [1, 0, 0, 0]).flat(), 4))
  const skin = new SkinnedMesh(geometry, new MeshStandardMaterial())
  const bone = new Bone()
  skin.add(bone)
  skin.bind(new Skeleton([bone]))
  const object = { id: "vickie-seated", kind: "observer", eastM: 0, northM: 0, aboard: { id: "car" } } as const
  const group = DecorSystem.build(object, false) as Group
  const model = new Group()
  model.add(skin)
  DecorSystem.applyModel(group, object, model)
  expect(skin.frustumCulled).toBe(false)
})
