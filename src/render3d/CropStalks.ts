import {
  DataTexture, DoubleSide, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, PlaneGeometry,
  RGBAFormat, UnsignedByteType
} from "three"
import type { CropLook } from "../engine/place/CropCalendar.js"
import type { GroundYAt } from "./RoadSystem.js"
import type { Flat } from "./terrain/Outlines.js"

/** A stand of one crop: where it stands, and what it looks like. */
export interface CropStand {
  look: CropLook
  /** Whether a point of the patch is in it. */
  holds: (x: number, z: number) => boolean
  /** Its outline, then its holes, in the patch's frame. */
  rings: readonly Flat[][]
}

/**
 * The stalks and the heads of a straw cereal close to the witness, over the surface the rest of the field is (see CropSystem).
 *
 * From a path along a field the eye is a hand or two over the heads, and what it sees of the first metres is them, one by one, against the next: a
 * surface seen that flat has no grain left to show. So the near stalks are there: small upright pictures of a score of stalks each, turned every way,
 * standing in the canopy and a little over it. Past REACH_M a head is less than a pixel of the picture, and the surface is enough.
 *
 * The edge of a field is where they are seen from head to foot: rows of them close together along it, none quite on the line, farther than the others.
 *
 * Where each stands is drawn from its own square of the ground, so that the same field is the same stalks from one patch to the next.
 */
export class CropStalks {
  static readonly REACH_M = 28
  /** A cereal shorter than this has no head yet, or has lost it to the harvest. */
  static readonly LEAST_HEIGHT_M = 0.5
  /** The side of the square of ground each picture stands in near the witness, fewer and fewer of them taken past DENSE_M. */
  private static readonly STEP_M = 0.33
  private static readonly DENSE_M = 9
  private static readonly WIDTH_M = 0.55
  /** How far the rows along an edge go on, and how many of them there are, so far inside it each. */
  static readonly EDGE_REACH_M = 60
  private static readonly EDGE_ROWS_M = [0.05, 0.22, 0.42, 0.68]
  private static readonly EDGE_STEP_M = 0.2
  /** The surface right at an edge, as a share of its height farther in, and over how far in it climbs to it. */
  private static readonly EDGE_SHARE = 0.15
  private static readonly EDGE_SLOPE_M = 1.6
  /** How far the heads rise over the canopy's mean height, as a share of it: no two stalks are quite as tall. */
  static readonly ABOVE = 1.1

  /** How much lighter a head is than the canopy: what is measured of a canopy is its heads and the dark between them (see CropCalendar). */
  private static readonly HEAD_LIGHT = 1.7

  private readonly geometry = new PlaneGeometry(CropStalks.WIDTH_M, 1).translate(0, 0.5, 0)
  private readonly texture = CropStalks.picture()
  private readonly material = new MeshLambertMaterial({ map: this.texture, alphaTest: 0.45, side: DoubleSide })

  sample(): InstancedMesh {
    const mesh = new InstancedMesh(this.geometry, this.material, 1)
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    return mesh
  }

  constructor() {
    this.material.name = "crop stalks"
    // Lit as the canopy they are part of, not as the pictures they are.
    const normal = this.geometry.getAttribute("normal")
    for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0)
    // Seen from behind too: a material of two sides turns the normal over there, and half of them, lit from under the ground, stood black in the field.
    this.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal *= faceDirection;\nnonPerturbedNormal = normal;")
    }
    this.material.customProgramCacheKey = () => "rr0-crop-stalks"
  }

  /**
   * How high the field's surface stands at a distance from the eye, as a share of its crop's height: all of it where the stalks stop, less among them,
   * which would otherwise only show the tips of their heads through it.
   */
  static surfaceShare(awayM: number, fromEdgeM = Infinity): number {
    const far = CropStalks.smooth((awayM - CropStalks.DENSE_M) / (CropStalks.REACH_M - CropStalks.DENSE_M))
    return (0.65 + 0.35 * far) * CropStalks.slopeShare(awayM, fromEdgeM)
  }

  /** The same of the edge alone: there the surface slopes down to the foot of the stalks, or it would stand behind them as a wall. */
  static slopeShare(awayM: number, fromEdgeM: number): number {
    const edge = CropStalks.smooth((awayM - CropStalks.REACH_M) / (CropStalks.EDGE_REACH_M - CropStalks.REACH_M))
    const sloped = CropStalks.EDGE_SHARE + (1 - CropStalks.EDGE_SHARE) * CropStalks.smooth(fromEdgeM / CropStalks.EDGE_SLOPE_M)
    return sloped + (1 - sloped) * edge
  }

  private static smooth(share: number): number {
    const kept = Math.min(1, Math.max(0, share))
    return kept * kept * (3 - 2 * kept)
  }

  /** The stalks of `stands` within reach of `eye`, as one draw, or undefined where none is. */
  build(stands: readonly CropStand[], eye: Flat, grain: Flat, groundYAt: GroundYAt): InstancedMesh | undefined {
    const matrices: number[] = []
    const colours: number[] = []
    const stand = (place: Flat, { look }: CropStand, draw: (n: number) => number) => {
      const heightM = look.heightM * (CropStalks.ABOVE - 0.14 * draw(3))
      // Turned about its own height, one in two the other way round, and standing on the ground: the matrix by columns, written out for thousands of them.
      const [cos, sin] = [Math.cos(draw(4) * Math.PI), Math.sin(draw(4) * Math.PI)]
      const side = draw(5) > 0.5 ? 1 : -1
      matrices.push(cos * side, 0, -sin * side, 0, 0, heightM, 0, 0, sin, 0, cos, 0, place.x, groundYAt(place.x, place.z), place.z, 1)
      const light = CropStalks.HEAD_LIGHT * (0.8 + 0.4 * draw(6))
      colours.push(look.albedo[0] * light, look.albedo[1] * light, look.albedo[2] * light)
    }
    for (const field of stands) CropStalks.alongEdges(field, eye, grain, stand)
    const step = CropStalks.STEP_M
    const reach = Math.ceil(CropStalks.REACH_M / step)
    const [column0, row0] = [Math.round((eye.x + grain.x) / step), Math.round((eye.z + grain.z) / step)]
    for (let column = column0 - reach; column <= column0 + reach; column++) {
      for (let row = row0 - reach; row <= row0 + reach; row++) {
        const draw = (n: number) => CropStalks.draw(column, row, n)
        const x = (column + draw(0)) * step - grain.x
        const z = (row + draw(1)) * step - grain.z
        const away = Math.hypot(x - eye.x, z - eye.z)
        if (away > CropStalks.REACH_M || (away > CropStalks.DENSE_M && draw(2) > CropStalks.DENSE_M / away)) continue
        const field = stands.find(candidate => candidate.holds(x, z))
        if (field) stand({ x, z }, field, draw)
      }
    }
    if (matrices.length === 0) return undefined
    const mesh = new InstancedMesh(this.geometry, this.material, matrices.length / 16)
    mesh.instanceMatrix.array.set(matrices)
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(colours), 3)
    mesh.name = "crop stalks"
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    return mesh
  }

  /** The rows along the sides of a field within reach: close together and several deep near, a single row farther, where one hides the next. */
  private static alongEdges(field: CropStand, eye: Flat, grain: Flat, stand: (place: Flat, field: CropStand, draw: (n: number) => number) => void): void {
    const reach = CropStalks.EDGE_REACH_M
    for (const ring of field.rings) {
      let area = 0
      for (let i = 0; i < ring.length; i++) area += ring[i].x * ring[(i + 1) % ring.length].z - ring[(i + 1) % ring.length].x * ring[i].z
      // Which side of the line the field is on: the inside of its outline, the outside of a hole.
      const inward = (area > 0 ? 1 : -1) * (ring === field.rings[0] ? 1 : -1)
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]
        const b = ring[(i + 1) % ring.length]
        const length = Math.hypot(b.x - a.x, b.z - a.z)
        if (length === 0) continue
        const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length]
        // Only the stretch of the side that passes within reach is walked.
        const nearest = (eye.x - a.x) * ux + (eye.z - a.z) * uz
        const aside = (eye.x - a.x) * uz - (eye.z - a.z) * ux
        if (Math.abs(aside) >= reach) continue
        const half = Math.sqrt(reach * reach - aside * aside)
        const last = Math.floor(Math.min(length, nearest + half) / CropStalks.EDGE_STEP_M)
        for (let n = Math.ceil(Math.max(0, nearest - half) / CropStalks.EDGE_STEP_M); n <= last; n++) {
          const along = n * CropStalks.EDGE_STEP_M
          const at = { x: a.x + ux * along, z: a.z + uz * along }
          const [column, row] = [Math.round((at.x + grain.x) * 8), Math.round((at.z + grain.z) * 8)]
          const away = Math.hypot(at.x - eye.x, at.z - eye.z)
          const rows = away < CropStalks.DENSE_M ? CropStalks.EDGE_ROWS_M.length : away < CropStalks.REACH_M ? 2 : 1
          for (let r = 0; r < rows; r++) {
            const draw = (k: number) => CropStalks.draw(column, row, k + 10 * (r + 1))
            const inside = (CropStalks.EDGE_ROWS_M[r] + (draw(0) - 0.5) * 0.4) * inward
            const shifted = (draw(1) - 0.5) * CropStalks.EDGE_STEP_M * 2
            stand({ x: at.x + ux * shifted - uz * inside, z: at.z + uz * shifted + ux * inside }, field, draw)
          }
        }
      }
    }
  }

  dispose(): void {
    this.geometry.dispose()
    this.material.dispose()
    this.texture.dispose()
  }

  /** A number from 0 to 1 that is always the same for the same square of ground and the same question. */
  private static draw(column: number, row: number, n: number): number {
    let h = Math.imul(column, 374761393) ^ Math.imul(row, 668265263) ^ Math.imul(n + 1, 1274126177)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }

  /**
   * A score of stalks side by side, each a thin stem, a leaf or two low down and an ear at its top: white, for the crop's own colour to be laid on, and
   * darker towards the ground.
   */
  private static picture(): DataTexture {
    const width = 256
    const height = 256
    const data = new Uint8Array(width * height * 4)
    for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 150
    const put = (x: number, y: number, light: number) => {
      const [column, row] = [Math.round(x), Math.round(y)]
      if (column < 0 || column >= width || row < 0 || row >= height) return
      const at = (row * width + column) * 4
      const shade = light * (0.4 + 0.6 * Math.min(1, row / height / 0.85))
      data[at] = data[at + 1] = data[at + 2] = Math.round(255 * Math.min(1, shade))
      data[at + 3] = 255
    }
    const stalks = 22
    for (let stalk = 0; stalk < stalks; stalk++) {
      const draw = (n: number) => CropStalks.draw(stalk, 97, n)
      const foot = (stalk + 0.2 + 0.6 * draw(0)) / stalks * width
      const lean = (draw(1) - 0.5) * 26
      const top = height * (0.86 + 0.13 * draw(2))
      const ear = height * 0.1
      const light = 0.75 + 0.25 * draw(3)
      for (let y = 0; y < top; y += 0.5) {
        const up = y / height
        const x = foot + lean * up * up
        const inEar = y > top - ear ? (y - (top - ear)) / ear : -1
        // The ear swells, then comes to a point; its spikelets stand out of it on one side and the other.
        const half = inEar >= 0 ? 4.2 * Math.sin(Math.PI * Math.min(1, 0.12 + inEar * 0.88)) * (0.8 + 0.35 * Math.sin(y * 0.9)) : 1.1
        for (let dx = -half; dx <= half; dx += 0.5) put(x + dx, y, light * (inEar >= 0 ? 1 - 0.25 * Math.abs(dx) / 4.2 : 0.55))
      }
      for (let leaf = 0; leaf < 2; leaf++) {
        const from = height * (0.3 + 0.35 * draw(4 + leaf))
        const side = draw(6 + leaf) > 0.5 ? 1 : -1
        for (let s = 0; s < 1; s += 0.01) {
          const thick = 2.4 * (1 - s)
          for (let d = -thick; d <= thick; d += 0.5) put(foot + side * s * 30, from + 34 * s - 44 * s * s + d, light * 0.6)
        }
      }
    }
    const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType)
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  }
}
