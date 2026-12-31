import { describe, expect, it } from "vitest"
import { readFileSync } from "fs"
import { Object3D } from "three"
import { FigureSkeleton } from "../../src/render3d/FigureSkeleton.js"

interface Entry { id: string, file: string, kind: string | string[] }
interface Gltf { nodes: { name?: string, children?: number[], translation?: number[], rotation?: number[], scale?: number[] }[], scenes: { nodes: number[] }[], scene?: number }

const models = (JSON.parse(readFileSync("public/models/index.json", "utf8")) as { models: Entry[] }).models
const people = models.filter(({ file }) => file.startsWith("makehuman-people/"))

/** The nodes of a binary glTF, as a loader would hang them. */
function nodesOf(file: string): Object3D {
  const data = readFileSync(`public/models/${file}`)
  const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) as Gltf
  const hang = (index: number): Object3D => {
    const { name, children, translation, rotation, scale } = gltf.nodes[index]
    const node = new Object3D()
    node.name = name ?? ""
    if (translation) node.position.fromArray(translation)
    if (rotation) node.quaternion.fromArray(rotation as [number, number, number, number])
    if (scale) node.scale.fromArray(scale)
    for (const child of children ?? []) node.add(hang(child))
    return node
  }
  const top = new Object3D()
  for (const index of gltf.scenes[gltf.scene ?? 0].nodes) top.add(hang(index))
  return top
}

describe("the people of the catalogue", () => {
  const standing = people.filter(({ file }) => !/\/(seated|duboc-slumped)-/.test(file))

  it("are more than a few", () => expect(standing.length).toBeGreaterThan(10))

  it.each(standing.map(({ id, file }) => [id, file]))("%s has the joints of somebody who walks, or it would slide", (_id, file) => {
    const model = nodesOf(file)
    const skeleton = FigureSkeleton.read(model, model)
    expect(skeleton).toBeDefined()
    for (const side of ["L", "R"] as const) {
      expect(skeleton!.at(`foot_${side}`).y).toBeLessThan(skeleton!.at(`shin_${side}`).y)
      expect(skeleton!.at(`shin_${side}`).y).toBeLessThan(skeleton!.at(`thigh_${side}`).y)
      expect(skeleton!.node(`forearm_${side}`)).toBeDefined()
    }
    expect(Math.sign(skeleton!.at("foot_L").x)).toBe(1)
  })
})
