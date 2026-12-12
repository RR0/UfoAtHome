/**
 * Builds the kites an interpretation can claim an account saw (see src/modules/interpretations/kites), and the paper lanterns hung on their
 * lines, and writes them to public/models/ufoathome-kite-*\/kite.gltf:
 *
 * - "diamond": a diamond ("Eddy") kite, its sail bowed over two crossed spars, the cross spar a third of the way down, and its tail of
 *   ribbon trailing behind it.
 * - "delta": a delta, a triangle of sail on its spine and two leading edges, billowing a little each side, its keel hanging under it.
 * - "box": a box kite (Hargrave's cellular kite): two square cells of sail, front and back, on four longerons.
 * - "lantern": a paper lantern, a candle inside, glowing all over through its paper ("light-paper"), its rims top and bottom.
 *
 * Each kite lies flat as it would on the ground, its nose towards -Z, up +Y, its right towards +X (the axes of BodySystem), in metres. Its
 * spars and edges carry a strip of LEDs a centimetre and a half wide ("light-led"), dark unless the recording lights it. The shapes are this
 * project's, after makers' drawings and photographs.
 *
 * Run with: node --import tsx scripts/build-kites.ts
 */
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from "three"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { GltfBounds, GltfWriter } from "./GltfWriter.js"
import type { GltfMaterial } from "./GltfWriter.js"

type Point = [number, number, number]

/** One model being built: its parts by material, and the length of LED strip laid on it. */
class KiteModel {
  private readonly parts = new Map<string, BufferGeometry[]>()
  /** The length of LED strip laid on it, m: what its LEDs' light is spread over (see KiteFlight.LED_LENGTH_M). */
  ledLengthM = 0

  constructor(readonly materials: GltfMaterial[]) {
  }

  add(material: string, geometry: BufferGeometry): void {
    const list = this.parts.get(material) ?? []
    const indexed = geometry.index ? geometry : KiteModel.indexed(geometry)
    if (indexed.getAttribute("uv")) indexed.deleteAttribute("uv")
    indexed.computeVertexNormals()
    list.push(indexed)
    this.parts.set(material, list)
  }

  /** A flat surface through these points, in order (a fan from the first): a panel of sail. */
  panel(material: string, points: Point[]): void {
    const positions: number[] = []
    for (let i = 1; i < points.length - 1; i++) positions.push(...points[0], ...points[i], ...points[i + 1])
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
    this.add(material, geometry)
  }

  /** A spar from `a` to `b`, a rod `radius` thick: a cylinder, which stands along Y, turned to point from one to the other and put halfway. */
  rod(material: string, a: Point, b: Point, radius: number): void {
    const from = new Vector3(...a), to = new Vector3(...b)
    const direction = to.clone().sub(from)
    const middle = from.clone().add(to).multiplyScalar(0.5)
    const geometry = new CylinderGeometry(radius, radius, direction.length(), 8)
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize())).translate(middle.x, middle.y, middle.z)
    this.add(material, geometry)
  }

  /** A strip of LEDs from `a` to `b`, laid flat a few millimetres over the sail, 1.5 cm wide; its length counted. */
  led(a: Point, b: Point, up: Point = [0, 1, 0]): void {
    const from = new Vector3(...a), to = new Vector3(...b)
    const direction = to.clone().sub(from)
    this.ledLengthM += direction.length()
    const side = direction.clone().cross(new Vector3(...up)).normalize().multiplyScalar(0.0075)
    const lift = new Vector3(...up).normalize().multiplyScalar(0.004)
    const corners = [from.clone().sub(side).add(lift), from.clone().add(side).add(lift), to.clone().add(side).add(lift), to.clone().sub(side).add(lift)]
    this.panel("light-led", corners.map(v => [v.x, v.y, v.z] as Point))
  }

  write(writer: GltfWriter): void {
    for (const [material, geometries] of this.parts) {
      writer.addMesh({ name: material, geometry: mergeGeometries(geometries, false)!, material: this.materials.findIndex(m => m.name === material) })
    }
  }

  private static indexed(geometry: BufferGeometry): BufferGeometry {
    const count = geometry.getAttribute("position").count
    geometry.setIndex(Array.from({ length: count }, (_, i) => i))
    return geometry
  }
}

/** The kites and the lantern, each built in metres. */
class Kites {
  static readonly SPAR_RADIUS = 0.004

  /** A diamond kite: 0.9 m across, 1.1 m from nose to tail, the cross spar 0.37 m from the nose, its sail bowed 6 cm at its tips; a 2.5 m tail. */
  static diamond(model: KiteModel): void {
    const nose: Point = [0, 0, -0.55], tail: Point = [0, 0, 0.55], left: Point = [-0.45, 0.06, -0.18], right: Point = [0.45, 0.06, -0.18]
    model.panel("sail", [nose, left, tail])
    model.panel("sail", [nose, tail, right])
    model.rod("spar", nose, tail, Kites.SPAR_RADIUS)
    model.rod("spar", left, right, Kites.SPAR_RADIUS)
    for (const [a, b] of [[nose, left], [left, tail], [tail, right], [right, nose]] as [Point, Point][]) model.led(a, b)
    model.led(nose, tail)
    // Its tail: a ribbon 5 cm wide, waving a little from side to side as it trails.
    const steps = 40, length = 2.5, width = 0.05
    const positions: number[] = []
    for (let i = 0; i < steps; i++) {
      const at = (k: number) => {
        const s = k / steps
        return { x: 0.12 * s * Math.sin(s * 3 * Math.PI), z: 0.55 + s * length }
      }
      const a = at(i), b = at(i + 1)
      positions.push(a.x - width / 2, 0, a.z, a.x + width / 2, 0, a.z, b.x + width / 2, 0, b.z)
      positions.push(a.x - width / 2, 0, a.z, b.x + width / 2, 0, b.z, b.x - width / 2, 0, b.z)
    }
    const ribbon = new BufferGeometry()
    ribbon.setAttribute("position", new Float32BufferAttribute(positions, 3))
    model.add("tail", ribbon)
  }

  /** A delta: 1.8 m across, 0.9 m from nose to its trailing edge's tips, its spine 0.8 m, its sail billowing 5 cm, its keel 20 cm deep. */
  static delta(model: KiteModel): void {
    const nose: Point = [0, 0, -0.45], end: Point = [0, 0, 0.35], left: Point = [-0.9, 0.05, 0.45], right: Point = [0.9, 0.05, 0.45]
    const leftMiddle: Point = [-0.45, 0.05, 0.05], rightMiddle: Point = [0.45, 0.05, 0.05]
    model.panel("sail", [nose, leftMiddle, left, end])
    model.panel("sail", [nose, end, right, rightMiddle])
    model.rod("spar", nose, end, Kites.SPAR_RADIUS)
    model.rod("spar", nose, left, Kites.SPAR_RADIUS)
    model.rod("spar", nose, right, Kites.SPAR_RADIUS)
    model.rod("spar", leftMiddle, rightMiddle, Kites.SPAR_RADIUS)
    // Its keel, a triangle of sail hanging under the spine, where the line is tied.
    model.panel("sail", [[0, 0, -0.1], [0, -0.2, 0.1], [0, 0, 0.25]])
    for (const [a, b] of [[nose, left], [left, end], [end, right], [right, nose]] as [Point, Point][]) model.led(a, b)
    model.led(nose, end)
  }

  /** A box kite: two cells 0.75 m square and 0.3 m long, front and back, on four longerons 1 m long. */
  static box(model: KiteModel): void {
    const h = 0.375
    const corners: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]]
    for (const [z0, z1] of [[-0.5, -0.2], [0.2, 0.5]]) {
      for (let i = 0; i < 4; i++) {
        const [x0, y0] = corners[i], [x1, y1] = corners[(i + 1) % 4]
        model.panel("sail", [[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]])
      }
    }
    for (const [x, y] of corners) {
      model.rod("spar", [x, y, -0.5], [x, y, 0.5], Kites.SPAR_RADIUS * 1.5)
      model.led([x, y, -0.5], [x, y, 0.5], [x, y, 0])
    }
    // Its cross spars, which hold its cells square, from corner to corner in each cell.
    model.rod("spar", [-h, -h, -0.35], [h, h, -0.35], Kites.SPAR_RADIUS)
    model.rod("spar", [-h, h, 0.35], [h, -h, 0.35], Kites.SPAR_RADIUS)
    for (const z of [-0.5, 0.5]) for (let i = 0; i < 4; i++) {
      const [x0, y0] = corners[i], [x1, y1] = corners[(i + 1) % 4]
      model.led([x0, y0, z], [x1, y1, z], [x0 + x1, y0 + y1, 0])
    }
  }

  /**
   * A Circoflex (Schieffer and Oostveen, 1996): a ring of Mylar 2.5 m across and 0.6 m deep along the wind, a short open cylinder held round by
   * a flexible batten in its leading edge, its axis along the wind. Its film is crumpled, which scatters what it mirrors into glints.
   */
  static circoflex(model: KiteModel): void {
    const radius = 1.25, depth = 0.6, segments = 64
    const ring = new CylinderGeometry(radius, radius, depth, segments, 1, true).rotateX(Math.PI / 2)
    model.add("sail", ring)
    model.add("spar", new TorusGeometry(radius, Kites.SPAR_RADIUS * 2, 6, segments).translate(0, 0, -depth / 2))
    for (const z of [-depth / 2, depth / 2]) for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments, b = 2 * Math.PI * (i + 1) / segments
      const p = (angle: number): Point => [radius * 1.002 * Math.cos(angle), radius * 1.002 * Math.sin(angle), z]
      model.led(p(a), p(b), [Math.cos(a), Math.sin(a), 0])
    }
  }

  /** A paper lantern 0.3 m wide and 0.36 m tall, glowing through its paper, its rims of bamboo top and bottom. */
  static lantern(model: KiteModel): void {
    model.add("light-paper", new SphereGeometry(0.15, 24, 16).scale(1, 1.2, 1))
    for (const y of [-0.16, 0.16]) model.add("rim", new TorusGeometry(0.075, 0.006, 6, 24).rotateX(Math.PI / 2).translate(0, y, 0))
  }
}

const here = path.dirname(fileURLToPath(import.meta.url))
const sail = (css: string) => GltfWriter.material("sail", css, 0, 0.6, { doubleSided: true })
const spar = GltfWriter.material("spar", "#2b2b2b", 0.2, 0.5)
const led = GltfWriter.material("light-led", "#ffffff", 0, 0.4, { emissiveFactor: [1, 1, 1], doubleSided: true })
const MODELS: { id: string, build: (model: KiteModel) => void, materials: GltfMaterial[], whole?: boolean }[] = [
  { id: "diamond", build: Kites.diamond, materials: [sail("#d8263a"), spar, GltfWriter.material("tail", "#f2c12e", 0, 0.6, { doubleSided: true }), led] },
  { id: "delta", build: Kites.delta, materials: [sail("#2a6fd6"), spar, led] },
  { id: "box", build: Kites.box, materials: [sail("#f2ece0"), spar, led] },
  { id: "circoflex", build: Kites.circoflex, materials: [GltfWriter.material("sail", "#e8e8ec", 1, 0.18, { doubleSided: true }), spar, led] },
  {
    id: "lantern", build: Kites.lantern, whole: true,
    materials: [GltfWriter.material("light-paper", "#ffffff", 0, 0.5, { emissiveFactor: GltfWriter.linear("#fff4e0"), doubleSided: true }), GltfWriter.material("rim", "#6b5233", 0, 0.7)]
  }
]

for (const { id, build, materials, whole } of MODELS) {
  const model = new KiteModel(materials)
  build(model)
  const writer = new GltfWriter(model.materials)
  model.write(writer)
  const gltf = writer.toJSON("UFO@home scripts/build-kites.ts") as { scenes: { extras?: object }[] }
  // A lantern glows all over: its glare is the whole lantern's (see BodySystem.GLOWS_WHOLE).
  if (whole) gltf.scenes[0].extras = { glowsWhole: true }
  const directory = path.join(here, "..", "public", "models", `ufoathome-kite-${id}`)
  mkdirSync(directory, { recursive: true })
  writeFileSync(path.join(directory, "kite.gltf"), JSON.stringify(gltf) + "\n")
  const [x, y, z] = GltfBounds.sizeOf(gltf)
  console.log(`${id}: ${x.toFixed(3)} × ${y.toFixed(3)} × ${z.toFixed(3)} m (x, y, z); LED strip ${model.ledLengthM.toFixed(2)} m`)
}
