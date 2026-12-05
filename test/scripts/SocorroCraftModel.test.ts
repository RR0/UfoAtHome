import { describe, expect, test } from "vitest"
import { readFileSync } from "node:fs"
import { Quaternion, Vector3 } from "three"
import { GltfBounds, GltfWriter } from "../../scripts/GltfWriter.js"
import type { BodyJson } from "../../src/engine/interpretation/Interpretation.js"

interface GltfFile {
  nodes: { name: string, mesh?: number, children?: number[], translation?: number[] }[]
  meshes: { primitives: { attributes: { POSITION: number } }[] }[]
  accessors: { bufferView: number, count: number, type: string }[]
  bufferViews: { byteOffset: number }[]
  buffers: { uri: string }[]
  animations?: { name: string, channels: { sampler: number, target: { node: number, path: string } }[], samplers: { input: number, output: number }[] }[]
}

/** A model file as the tests read it: its numbers out of its embedded buffer. */
class Model {
  private readonly buffer: Buffer

  constructor(readonly file: GltfFile) {
    this.buffer = Buffer.from(file.buffers[0].uri.split(",")[1], "base64")
  }

  static read(path: string): Model {
    return new Model(JSON.parse(readFileSync(path, "utf8")) as GltfFile)
  }

  /** An accessor's floats, a tuple of them per element. */
  floats(index: number): number[][] {
    const accessor = this.file.accessors[index]
    const width = { SCALAR: 1, VEC3: 3, VEC4: 4 }[accessor.type]!
    const view = this.file.bufferViews[accessor.bufferView]
    const all = new Float32Array(this.buffer.buffer, this.buffer.byteOffset + view.byteOffset, accessor.count * width)
    return Array.from({ length: accessor.count }, (_, i) => Array.from(all.slice(i * width, (i + 1) * width)))
  }

  /** The points of the meshes a node holds, in its own frame. */
  pointsUnder(node: number): Vector3[] {
    return (this.file.nodes[node].children ?? []).flatMap(child => {
      const mesh = this.file.nodes[child].mesh
      return mesh === undefined ? [] : this.floats(this.file.meshes[mesh].primitives[0].attributes.POSITION).map(([x, y, z]) => new Vector3(x, y, z))
    })
  }

  /** Each leg's node, the points it holds and its fold: where it turns from (identity) to, as a movement's samples. */
  legs(): { name: string, hinge: Vector3, points: Vector3[], turns: Quaternion[] }[] {
    const retract = this.file.animations?.find(animation => animation.name === "legs-retract")
    if (!retract) return []
    return retract.channels.map(channel => {
      const node = this.file.nodes[channel.target.node]
      expect(channel.target.path).toBe("rotation")
      return {
        name: node.name,
        hinge: new Vector3(...node.translation!),
        points: this.pointsUnder(channel.target.node),
        turns: this.floats(retract.samplers[channel.sampler].output).map(([x, y, z, w]) => new Quaternion(x, y, z, w))
      }
    })
  }

  /** The hull as the ellipsoid it is: its centre and half-sizes, from its mesh's bounds. */
  hull(): { centre: Vector3, half: Vector3 } {
    const mesh = this.file.nodes.find(node => node.name === "hull")!.mesh!
    const points = this.floats(this.file.meshes[mesh].primitives[0].attributes.POSITION)
    const min = [0, 1, 2].map(axis => Math.min(...points.map(point => point[axis])))
    const max = [0, 1, 2].map(axis => Math.max(...points.map(point => point[axis])))
    return {
      centre: new Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2),
      half: new Vector3((max[0] - min[0]) / 2, (max[1] - min[1]) / 2, (max[2] - min[2]) / 2)
    }
  }
}

/** A leg turned some share of its fold, its points in the model's frame. */
class Fold {
  static at(leg: { hinge: Vector3, points: Vector3[], turns: Quaternion[] }, share: number): Vector3[] {
    const segments = leg.turns.length - 1
    const along = Math.min(segments - 1e-9, share * segments)
    const index = Math.floor(along)
    const turn = leg.turns[index].clone().slerp(leg.turns[index + 1], along - index)
    return leg.points.map(point => point.clone().applyQuaternion(turn).add(leg.hinge))
  }

  /** How far below the ground the craft stands on (y = 0) a leg goes at its lowest while folding, metres. */
  static drop(leg: { hinge: Vector3, points: Vector3[], turns: Quaternion[] }): number {
    let lowest = 0
    for (let step = 0; step <= 200; step++) lowest = Math.min(lowest, ...Fold.at(leg, step / 200).map(point => point.y))
    return -lowest
  }
}

describe("Socorro craft model", () => {
  const files = ["craft.gltf", "craft-stanford.gltf"].map(name => Model.read(`public/models/ufoathome-socorro-craft/${name}`))
  const index = JSON.parse(readFileSync("public/models/index.json", "utf8")) as {
    models: { id: string, file: string, sizeM: { widthM: number, lengthM: number, heightM: number }, parameters: { bindings: Record<string, { nodes?: string[] }> } }[]
  }

  test("standing, it is the size the catalogue states, its legs where their hinges put them", () => {
    for (const id of ["ufoathome-socorro-craft", "ufoathome-socorro-craft-stanford"]) {
      const entry = index.models.find(model => model.id === id)!
      const [x, y, z] = GltfBounds.restSizeOf(Model.read(`public/models/${entry.file}`).file)
      expect(x, id).toBeCloseTo(entry.sizeM.widthM, 2)
      expect(y, id).toBeCloseTo(entry.sizeM.heightM, 2)
      expect(z, id).toBeCloseTo(entry.sizeM.lengthM, 2)
    }
  })

  test("its four legs fold, each from where it stands to inside the hull", () => {
    for (const model of files) {
      const legs = model.legs()
      expect(legs.map(leg => leg.name)).toEqual(["leg-1", "leg-2", "leg-3", "leg-4"])
      const { centre, half } = model.hull()
      const inside = (point: Vector3) => ((point.x - centre.x) / half.x) ** 2 + ((point.y - centre.y) / half.y) ** 2 + ((point.z - centre.z) / half.z) ** 2 < 1
      for (const leg of legs) {
        expect(leg.turns[0].angleTo(new Quaternion()), leg.name).toBeCloseTo(0, 6)
        // Standing, its pad is on the ground; folded, nothing of it is outside the hull but its end at the hinge, which is on the hull.
        expect(Math.min(...Fold.at(leg, 0).map(point => point.y)), leg.name).toBeCloseTo(0, 6)
        const outside = Fold.at(leg, 1).filter(point => !inside(point) && point.distanceTo(leg.hinge) > 0.06)
        expect(outside, leg.name).toEqual([])
        // Inwards: a little way into the fold, its foot is nearer the craft's axis than it stood.
        const radius = (points: Vector3[]) => Math.max(...points.map(point => Math.hypot(point.x, point.z)))
        expect(radius(Fold.at(leg, 0.05)), leg.name).toBeLessThan(radius(Fold.at(leg, 0)))
      }
    }
  })

  test("the switch that hides the legs still finds them", () => {
    const entry = index.models.find(model => model.id === "ufoathome-socorro-craft")!
    const patterns = entry.parameters.bindings.legsUp.nodes!.map(source => new RegExp(source))
    const names = files[0].file.nodes.map(node => node.name).filter(name => patterns.some(pattern => pattern.test(name)))
    expect(names).toEqual(expect.arrayContaining(["leg-1", "leg-2", "leg-3", "leg-4"]))
  })

  test.each(["observer-socorro.json", "interpretation-socorro-1.json", "interpretation-socorro-2.json"])(
    "%s folds the legs while the craft rises, high enough that none touches the ground", file => {
      const recording = JSON.parse(readFileSync(`public/demo-data/${file}`, "utf8")) as { interpretation: { bodies: BodyJson[] } }
      const craft = recording.interpretation.bodies.find(body => body.id === "craft")!
      const model = files[craft.model.id === "ufoathome-socorro-craft-stanford" ? 1 : 0]
      const drop = Math.max(...model.legs().map(leg => Fold.drop(leg)))
      const stated = craft.track.filter(key => key.motions?.["legs-retract"] !== undefined)
      expect(stated.map(key => key.motions!["legs-retract"])).toEqual([0, 1])
      const [from, to] = [stated[0].t, stated[1].t]
      // On the ground before; every keyframe of the fold is aloft, higher than a leg reaches below its feet, and higher each time.
      const lastOnGround = craft.track.filter(key => key.onGround).map(key => key.t)
      expect(Math.max(...lastOnGround)).toBeLessThan(from)
      const aloft = craft.track.filter(key => key.t >= from && key.t <= to).map(key => key.altitudeAboveGroundM!)
      expect(aloft.length).toBeGreaterThanOrEqual(2)
      for (const [i, altitude] of aloft.entries()) {
        expect(altitude, `${file} at ${from}`).toBeGreaterThan(drop)
        if (i > 0) expect(altitude).toBeGreaterThan(aloft[i - 1])
      }
    })
})

describe("GltfWriter.hinge", () => {
  test("turns about its axis by the angle given, sampled no more than 45 degrees apart", () => {
    const channel = GltfWriter.hinge(3, [1, 0, 0], 160)
    expect(channel.node).toBe(3)
    expect(channel.path).toBe("rotation")
    expect(channel.times).toEqual([0, 0.25, 0.5, 0.75, 1])
    const samples = Array.from({ length: channel.times.length }, (_, i) => new Quaternion(...channel.values.slice(i * 4, i * 4 + 4)))
    expect(samples[0].angleTo(new Quaternion())).toBeCloseTo(0, 9)
    expect(samples[4].angleTo(new Quaternion()) * 180 / Math.PI).toBeCloseTo(160, 6)
    for (let i = 1; i < samples.length; i++) expect(samples[i].angleTo(samples[i - 1]) * 180 / Math.PI).toBeLessThanOrEqual(45)
    // Right-handed about +X: +Y goes to +Z.
    expect(new Vector3(0, 1, 0).applyQuaternion(samples[2]).z).toBeGreaterThan(0)
  })
})
