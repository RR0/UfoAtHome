/**
 * Builds the stand-in models of the Socorro craft, as Lonnie Zamora's own account and the documents
 * of the Project Blue Book file describe it, and writes them to public/models/ufoathome-socorro-craft/.
 *
 * UFO@home does not design models (see public/models/README.md): it references and places them. This
 * is not an exception but the lack of anything to reference — nobody has published a model of this
 * craft that follows the account rather than a later illustration of it — and so it is built the way
 * the star catalogue is: by a script, from sources that can be checked, into files that any better
 * model can replace by taking their ids. Page numbers are those of the Blue Book file's scan
 * (documents.theblackvault.com/bluebookdesk/pbb-socorro.pdf).
 *
 * - The hull is an ellipsoid 3.36 m across and 1.73 m high: the "oval" Zamora drew, at the size its
 *   6.41° × 3.31° make at the hundred feet he gave (see observer-socorro.json). Round in plan is
 *   ASSUMED: he saw it from one side.
 * - It stands "about three and a half feet from the ground" (his statement, p. 88): 1.07 m.
 * - On legs "slanted outwards to the ground" (p. 88). He saw two; four are built, because four
 *   imprints were measured, and each ends where Holder measured one (p. 84: sides 13′2½″, 9′7½″,
 *   14′7½″, 11′10½″, diagonals 14′5½″ and 14′6½″, meeting at 89°). Those six lengths do not quite
 *   close into one quadrilateral: the four feet are the best fit, 0.34 m out on average. Each rests
 *   on a pad the size of an imprint, 16 by 6 inches (FBI, Byrnes), its long side outwards, as an
 *   imprint "made by an object going into the earth at an angle" would be. Where the quadrilateral
 *   points is not recorded: turning the model turns it.
 * - The insignia is drawn in strokes on the hull, centred on the side he saw (the model's front,
 *   -Z), red, 2 feet wide (Holder, p. 77; FBI): "craft.gltf" carries the figure he signed (p. 85),
 *   a horseshoe arc, an inverted V inside it, a stroke under the V's apex and a bar beneath, its
 *   strokes measured on the scan; "craft-stanford.gltf" the inverted V with three bars beneath that
 *   the dispatcher and the press reported and Ray Stanford holds was the real one, the signed figure
 *   being a decoy Holder asked for. The drawing is wider than tall (0.72), which the stated 2 × 2½
 *   feet contradict: its proportions are kept, at its stated width.
 * - The legs DRAW UP ("legs-retract", see BodyKeyframe.motions): each leg is a node hung from where it
 *   meets the hull, and turns about that hinge, its foot swinging in under the hull, until the whole
 *   leg and its pad are inside it. Zamora's account does NOT say how the legs went: he saw the craft
 *   standing on them, turned and ran at the roar, and when he looked back it was above the shack and
 *   he described only an oval. Folding about the top of each leg, and inwards, is ASSUMED, as the
 *   simplest way four slanted struts leave no trace; inwards and not outwards so that no leg ever
 *   stands out beyond the hull. A leg so folded passes below its own foot on the way, by up to a
 *   metre: the recording says when, and is to have the craft high enough by then (see
 *   test/scripts/SocorroCraftModel.test.ts).
 * - A node named "exhaust" marks the middle of the underside, where the flame came out (see
 *   BodyFlame), and the hull is a node named "hull", which is what is measured against the object
 *   he drew (see BodyJson.outlineNode) — not the legs, which are not in his drawing of it.
 *
 * Run with: node --import tsx scripts/build-socorro-craft.ts
 */
import { BufferGeometry, CylinderGeometry, BoxGeometry, Float32BufferAttribute, Quaternion, SphereGeometry, Vector3 } from "three"
import type { BufferAttribute } from "three"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { GltfBounds, GltfWriter } from "./GltfWriter.js"
import type { GltfMaterial } from "./GltfWriter.js"

/** A figure in strokes, in units of its own width, y downwards from its top — as measured on a scan. */
type Strokes = [number, number][][]

/** Which insignia a model carries — see the file comment. */
type Insignia = "signed" | "stanford"

/** One leg, in the frame of its hinge: what is drawn of it, and how it folds. */
interface Leg {
  /** Where it meets the hull, in the model's frame: the node's origin. */
  hinge: [number, number, number]
  strut: BufferGeometry
  pad: BufferGeometry
  /** The horizontal axis it folds about, at right angles to its own slant, which way round swinging its foot inwards. */
  axis: [number, number, number]
  /** How far it turns to be inside the hull, degrees. */
  foldDeg: number
}

/** The craft itself: its parts in metres, standing on the ground at y = 0, its front towards -Z. */
class SocorroCraft {
  static readonly HULL_RADIUS_M = 1.68
  static readonly HULL_HALF_HEIGHT_M = 0.865
  static readonly HULL_ABOVE_GROUND_M = 1.07
  /** Where the four feet stand, x and z around the hull's axis — the fit to Holder's six lengths. */
  static readonly FEET: [number, number][] = [[-1.59, 1.258], [-1.834, -1.305], [1.838, -2.094], [1.586, 2.142]]
  static readonly PAD_M = { length: 0.41, width: 0.15, thickness: 0.05 }
  /** Where a leg meets the underside, from the axis. */
  static readonly LEG_TOP_RADIUS_M = 1.0
  static readonly LEG_RADIUS_M = 0.05
  static readonly INSIGNIA_WIDTH_M = 0.61
  /** How wide the painted strokes are: no source says. 6 cm is chosen so that each stroke still
   * covers two pixels at the hundred feet he saw it from; at 3.5 cm a horizontal stroke could fall
   * between two rows of pixels and vanish, as the bars under the V did. */
  static readonly STROKE_WIDTH_M = 0.06
  /** How far the insignia stands proud of the hull, so the two never fight for the same pixels. */
  static readonly INSIGNIA_LIFT_M = 0.008

  /** The signed figure (p. 85), its strokes measured on the scan. The small break a pen left in the
   * arc's right side is not reproduced. */
  static readonly SIGNED: Strokes = [
    [[0, 0.45], [0.01, 0.3], [0.06, 0.14], [0.18, 0.04], [0.33, 0.005], [0.49, 0], [0.65, 0.01], [0.8, 0.05], [0.92, 0.15], [0.98, 0.3], [1.0, 0.45]],
    [[0.22, 0.42], [0.48, 0.12], [0.69, 0.44]],
    [[0.46, 0.22], [0.44, 0.47]],
    [[0.14, 0.72], [0.93, 0.67]]
  ]
  /** The inverted V with three lines beneath it ("un 'V' invertido, con tres líneas debajo"): its
   * proportions are nobody's measurement, only the description's. */
  static readonly STANFORD: Strokes = [
    [[0.1, 0.45], [0.5, 0], [0.9, 0.45]],
    [[0.1, 0.6], [0.9, 0.6]],
    [[0.1, 0.78], [0.9, 0.78]],
    [[0.1, 0.96], [0.9, 0.96]]
  ]

  private readonly hullCentreY = SocorroCraft.HULL_ABOVE_GROUND_M + SocorroCraft.HULL_HALF_HEIGHT_M

  readonly materials: GltfMaterial[] = [
    // "White, like aluminium": a light, barely metallic surface. A strongly metallic one reflects its
    // surroundings and little else, and with no environment map to reflect it rendered near black.
    GltfWriter.material("hull", "#e8e6df", 0.15, 0.4),
    GltfWriter.material("insignia", "#b4231f", 0, 0.6),
    GltfWriter.material("legs", "#8a8a86", 0.2, 0.5)
  ]

  constructor(private readonly insignia: Insignia) {
  }

  /**
   * Writes the craft: the hull and its insignia, then each leg as a node at its hinge ("leg-1" to "leg-4") holding its strut and its
   * pad ("strut-n", "pad-n"), and the movement that folds the four together, "legs-retract".
   */
  write(writer: GltfWriter): void {
    writer.addMesh({ name: "hull", geometry: this.hull(), material: 0 })
    writer.addMesh({ name: "insignia", geometry: this.figure(this.insignia === "signed" ? SocorroCraft.SIGNED : SocorroCraft.STANFORD), material: 1 })
    const folds = this.legs().map((leg, index) => {
      const node = writer.addGroup(`leg-${index + 1}`, leg.hinge)
      writer.addMesh({ name: `strut-${index + 1}`, geometry: leg.strut, material: 2 }, node)
      writer.addMesh({ name: `pad-${index + 1}`, geometry: leg.pad, material: 2 }, node)
      return GltfWriter.hinge(node, leg.axis, leg.foldDeg)
    })
    writer.addAnimation("legs-retract", folds)
  }

  /** Where the flame comes out: the middle of the underside. */
  get exhaust(): [number, number, number] {
    return [0, SocorroCraft.HULL_ABOVE_GROUND_M, 0]
  }

  private hull(): BufferGeometry {
    const geometry = new SphereGeometry(1, 64, 32)
    geometry.scale(SocorroCraft.HULL_RADIUS_M, SocorroCraft.HULL_HALF_HEIGHT_M, SocorroCraft.HULL_RADIUS_M)
    geometry.translate(0, this.hullCentreY, 0)
    geometry.computeVertexNormals()
    return geometry
  }

  /** The hull's front surface at (x, y), for laying the insignia on it rather than across it. */
  private frontZ(x: number, y: number): number {
    const a = SocorroCraft.HULL_RADIUS_M
    const b = SocorroCraft.HULL_HALF_HEIGHT_M
    const inside = 1 - (x * x) / (a * a) - ((y - this.hullCentreY) ** 2) / (b * b)
    return -a * Math.sqrt(Math.max(inside, 0))
  }

  /**
   * A figure's strokes as ribbons laid on the hull's front: each segment a strip STROKE_WIDTH_M
   * wide, finely divided so that every one of its points sits on the curved surface, the figure
   * centred on the middle of the side.
   */
  private figure(strokes: Strokes): BufferGeometry {
    const scale = SocorroCraft.INSIGNIA_WIDTH_M
    const height = Math.max(...strokes.flat().map(([, y]) => y))
    const half = SocorroCraft.STROKE_WIDTH_M / 2
    const positions: number[] = []
    const indices: number[] = []
    const onHull = (x: number, y: number) => positions.push(x, y, this.frontZ(x, y) - SocorroCraft.INSIGNIA_LIFT_M)
    for (const stroke of strokes) {
      const points = stroke.map(([u, v]) => [(u - 0.5) * scale, this.hullCentreY + (height / 2 - v) * scale])
      for (let i = 0; i + 1 < points.length; i++) {
        const [x0, y0] = points[i]
        const [x1, y1] = points[i + 1]
        const length = Math.hypot(x1 - x0, y1 - y0)
        const nx = -(y1 - y0) / length * half
        const ny = (x1 - x0) / length * half
        const steps = Math.max(1, Math.ceil(length / 0.02))
        const first = positions.length / 3
        for (let step = 0; step <= steps; step++) {
          const f = step / steps
          const x = x0 + (x1 - x0) * f
          const y = y0 + (y1 - y0) * f
          // Past the ends by half a width, so that two segments of one stroke join without a notch.
          const ex = step === 0 ? -(x1 - x0) / length * half : step === steps ? (x1 - x0) / length * half : 0
          const ey = step === 0 ? -(y1 - y0) / length * half : step === steps ? (y1 - y0) / length * half : 0
          onHull(x + ex + nx, y + ey + ny)
          onHull(x + ex - nx, y + ey - ny)
        }
        for (let step = 0; step < steps; step++) {
          const a = first + step * 2
          // Counter-clockwise from the front (-Z) it faces: a glTF material is single-sided.
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
        }
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    // Every face of a ribbon should face -Z; one that came out the other way round is flipped.
    const normal = geometry.getAttribute("normal")
    if (normal.getZ(0) > 0) {
      const index = geometry.getIndex()!
      for (let i = 0; i < index.count; i += 3) {
        const b = index.getX(i + 1)
        index.setX(i + 1, index.getX(i + 2))
        index.setX(i + 2, b)
      }
      geometry.computeVertexNormals()
    }
    return geometry
  }

  /**
   * Four legs from the underside out to the measured feet, each on a pad the size of an imprint, drawn in the frame of the hinge
   * where it meets the hull, with how it folds: inwards, about the horizontal axis across its slant, by the least whole degree that
   * has every point of it inside the hull (its strut by its own radius).
   */
  legs(): Leg[] {
    const a = SocorroCraft.HULL_RADIUS_M
    const topRadius = SocorroCraft.LEG_TOP_RADIUS_M
    const topY = this.hullCentreY - SocorroCraft.HULL_HALF_HEIGHT_M * Math.sqrt(1 - (topRadius / a) ** 2)
    const pad = SocorroCraft.PAD_M
    return SocorroCraft.FEET.map(([fx, fz]) => {
      const outward = Math.atan2(fz, fx)
      const top = new Vector3(Math.cos(outward) * topRadius, topY, Math.sin(outward) * topRadius)
      const foot = new Vector3(fx, pad.thickness, fz)
      const strut = new CylinderGeometry(SocorroCraft.LEG_RADIUS_M, SocorroCraft.LEG_RADIUS_M, top.distanceTo(foot), 12)
      // A cylinder stands along +Y: turned onto the line from foot to top, then set between them.
      strut.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3().subVectors(top, foot).normalize()))
      strut.translate((top.x + foot.x) / 2 - top.x, (top.y + foot.y) / 2 - top.y, (top.z + foot.z) / 2 - top.z)
      const footPad = new BoxGeometry(pad.length, pad.thickness, pad.width)
      footPad.rotateY(-outward)
      footPad.translate(fx - top.x, pad.thickness / 2 - top.y, fz - top.z)
      // Up × outward: a right-handed turn about it swings what is below the hinge inwards.
      const axis = new Vector3(0, 1, 0).cross(new Vector3(Math.cos(outward), 0, Math.sin(outward))).normalize()
      const leg: Omit<Leg, "foldDeg"> = { hinge: [top.x, top.y, top.z], strut, pad: footPad, axis: [axis.x, axis.y, axis.z] }
      return { ...leg, foldDeg: this.foldOf(leg) }
    })
  }

  /** The least whole degree that has a leg inside the hull: its strut's axis by the strut's radius, its pad's corners. */
  private foldOf(leg: Omit<Leg, "foldDeg">): number {
    const hinge = new Vector3(...leg.hinge)
    const axis = new Vector3(...leg.axis)
    const strut = leg.strut.getAttribute("position") as BufferAttribute
    const pad = leg.pad.getAttribute("position") as BufferAttribute
    const points = (attribute: BufferAttribute) => Array.from({ length: attribute.count }, (_, i) => new Vector3().fromBufferAttribute(attribute, i))
    // The strut's own axis, from the hinge to its far end, rather than its surface: kept the strut's radius inside.
    const far = points(strut).reduce((farthest, point) => point.length() > farthest.length() ? point : farthest)
    const along = [0.25, 0.5, 0.75, 1].map(share => far.clone().multiplyScalar(share))
    const corners = points(pad)
    for (let deg = 1; deg < 360; deg++) {
      const turn = new Quaternion().setFromAxisAngle(axis, deg * Math.PI / 180)
      const placed = (point: Vector3) => point.clone().applyQuaternion(turn).add(hinge)
      if (along.every(point => this.insideHull(placed(point), SocorroCraft.LEG_RADIUS_M)) && corners.every(point => this.insideHull(placed(point), 0))) return deg
    }
    throw new Error("A leg that no fold puts inside the hull")
  }

  /** Whether a point is inside the hull, `marginM` or more from its surface (measured on the hull shrunk by it). */
  insideHull(point: Vector3, marginM: number): boolean {
    const a = SocorroCraft.HULL_RADIUS_M - marginM
    const b = SocorroCraft.HULL_HALF_HEIGHT_M - marginM
    return (point.x ** 2 + point.z ** 2) / a ** 2 + ((point.y - this.hullCentreY) / b) ** 2 < 1
  }
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const directory = path.join(root, "public", "models", "ufoathome-socorro-craft")
mkdirSync(directory, { recursive: true })
for (const [insignia, name] of [["signed", "craft.gltf"], ["stanford", "craft-stanford.gltf"]] as [Insignia, string][]) {
  const craft = new SocorroCraft(insignia)
  const writer = new GltfWriter(craft.materials)
  craft.write(writer)
  writer.addNode("exhaust", craft.exhaust)
  const file = path.join(directory, name)
  const gltf = writer.toJSON("UFO@home scripts/build-socorro-craft.ts")
  writeFileSync(file, JSON.stringify(gltf) + "\n")
  console.log(`Wrote ${path.relative(root, file)}: ${GltfBounds.restSizeOf(gltf).map(m => m.toFixed(2)).join(" × ")} m (x, y, z)`)
}
