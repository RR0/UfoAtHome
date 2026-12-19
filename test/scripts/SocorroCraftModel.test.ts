import { describe, expect, test } from "vitest"
import { readFileSync } from "node:fs"
import { Vector3 } from "three"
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

/** A leg as the model has it: `top` is where it meets the hull. */
interface Leg {
  name: string
  top: Vector3
  points: Vector3[]
  from: Vector3
  to: Vector3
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

  /** Each leg's node, the points it holds and where it slides: from where it stands to where it is drawn in, in the model's frame. */
  legs(): Leg[] {
    const retract = this.file.animations?.find(animation => animation.name === "legs-retract")
    if (!retract) return []
    return retract.channels.map(channel => {
      const node = this.file.nodes[channel.target.node]
      expect(channel.target.path).toBe("translation")
      const [from, to] = this.floats(retract.samplers[channel.sampler].output).map(([x, y, z]) => new Vector3(x, y, z))
      return { name: node.name, top: new Vector3(...node.translation!), points: this.pointsUnder(channel.target.node), from, to }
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

/** A leg drawn some share of its way in, its points in the model's frame. */
class Slide {
  static at(leg: Leg, share: number): Vector3[] {
    const place = leg.from.clone().lerp(leg.to, share)
    return leg.points.map(point => point.clone().add(place))
  }
}

describe("Socorro craft model", () => {
  const files = ["craft.gltf", "craft-stanford.gltf"].map(name => Model.read(`public/models/ufoathome-socorro-craft/${name}`))
  const index = JSON.parse(readFileSync("public/models/index.json", "utf8")) as {
    models: { id: string, file: string, sizeM: { widthM: number, lengthM: number, heightM: number }, parameters: { bindings: Record<string, { nodes?: string[] }> } }[]
  }

  test("standing, it is the size the catalogue states, its legs where their nodes put them", () => {
    for (const id of ["ufoathome-socorro-craft", "ufoathome-socorro-craft-stanford"]) {
      const entry = index.models.find(model => model.id === id)!
      const [x, y, z] = GltfBounds.restSizeOf(Model.read(`public/models/${entry.file}`).file)
      expect(x, id).toBeCloseTo(entry.sizeM.widthM, 2)
      expect(y, id).toBeCloseTo(entry.sizeM.heightM, 2)
      expect(z, id).toBeCloseTo(entry.sizeM.lengthM, 2)
    }
  })

  const insideOf = ({ centre, half }: { centre: Vector3, half: Vector3 }) => (point: Vector3) =>
    ((point.x - centre.x) / half.x) ** 2 + ((point.y - centre.y) / half.y) ** 2 + ((point.z - centre.z) / half.z) ** 2 < 1

  test("its four legs draw in like telescopes, each from where it stands to inside the hull", () => {
    for (const model of files) {
      const legs = model.legs()
      expect(legs.map(leg => leg.name)).toEqual(["leg-1", "leg-2", "leg-3", "leg-4"])
      const inside = insideOf(model.hull())
      for (const leg of legs) {
        expect(leg.from.distanceTo(leg.top), leg.name).toBeCloseTo(0, 6)
        // Standing, its pad is on the ground; drawn in, nothing of it is outside the hull.
        expect(Math.min(...Slide.at(leg, 0).map(point => point.y)), leg.name).toBeCloseTo(0, 6)
        expect(Slide.at(leg, 1).filter(point => !inside(point)), leg.name).toEqual([])
        // Along its own slant: the way it goes is the way from its foot to its top, to the thickness of the pad.
        const foot = Slide.at(leg, 0).reduce((lowest, point) => point.y < lowest.y ? point : lowest)
        const slant = leg.top.clone().sub(foot)
        expect(leg.to.clone().sub(leg.from).angleTo(slant) * 180 / Math.PI, leg.name).toBeLessThan(10)
      }
    }
  })

  test("a leg drawing in shows less and less, and never goes into the flame nor below its own foot", () => {
    const track = (JSON.parse(readFileSync("public/demo-data/observer-socorro.json", "utf8")) as { witnessReading: { bodies: BodyJson[] } })
      .witnessReading.bodies.find(body => body.id === "craft")!.track
    const flameRadiusM = Math.max(...track.map(key => key.flame?.widthM ?? 0)) / 2
    expect(flameRadiusM).toBeGreaterThan(0)
    for (const model of files) {
      const inside = insideOf(model.hull())
      for (const leg of model.legs()) {
        let shown = Infinity
        for (let step = 0; step <= 50; step++) {
          const outside = Slide.at(leg, step / 50).filter(point => !inside(point))
          for (const point of outside) {
            expect(Math.hypot(point.x, point.z), `${leg.name} at ${step / 50}`).toBeGreaterThan(flameRadiusM)
            expect(point.y).toBeGreaterThan(-1e-6)
          }
          const lowest = Math.max(0, ...outside.map(point => leg.top.y - point.y))
          expect(lowest, leg.name).toBeLessThanOrEqual(shown + 1e-6)
          shown = lowest
        }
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
    "%s draws the legs in while the craft rises, once it is off the ground", file => {
      const recording = JSON.parse(readFileSync(`public/demo-data/${file}`, "utf8")) as { interpretation?: { bodies: BodyJson[] }, witnessReading?: { bodies: BodyJson[] } }
      const craft = (recording.witnessReading ?? recording.interpretation)!.bodies.find(body => body.id === "craft")!
      const stated = craft.track.filter(key => key.motions?.["legs-retract"] !== undefined)
      expect(stated.map(key => key.motions!["legs-retract"])).toEqual([0, 1])
      const [from, to] = [stated[0].t, stated[1].t]
      // On the ground before; every keyframe of the movement is aloft, and higher each time.
      const lastOnGround = craft.track.filter(key => key.onGround).map(key => key.t)
      expect(Math.max(...lastOnGround)).toBeLessThan(from)
      const aloft = craft.track.filter(key => key.t >= from && key.t <= to).map(key => key.altitudeAboveGroundM!)
      expect(aloft.length).toBeGreaterThanOrEqual(2)
      for (const [i, altitude] of aloft.entries()) {
        expect(altitude, `${file} at ${from}`).toBeGreaterThan(0)
        if (i > 0) expect(altitude).toBeGreaterThan(aloft[i - 1])
      }
    })
})

describe("GltfWriter.slide", () => {
  test("goes from the node's own place to that place moved by the metres given", () => {
    expect(GltfWriter.slide(3, [1, 2, 3], [0.5, 0, -1])).toEqual({ node: 3, path: "translation", times: [0, 1], values: [1, 2, 3, 1.5, 2, 2] })
  })
})
