/**
 * The farmhouse of Capel Green, at the edge of Rendlesham Forest. Run with node --import tsx scripts/build-capel-green-farm.ts
 *
 * - Its plan is OpenStreetMap's (© OpenStreetMap contributors, ODbL), read on 2026-12-31.
 * - Its heights, its roofs, its chimneys, the openings of its western side and its colours are measured on Ian Ridpath's photograph of it from the
 *   edge of the wood (http://www.ianridpath.com/ufo/rendlesham1a.html), years after 1980; 56.6 pixels to the metre, from the length of its main block.
 *   No part of the photograph is embedded.
 * - What that photograph does not show (the southern, northern and eastern sides) has openings that are ASSUMED.
 *
 * +X is the east of its walls and -Z their north, from the point OpenStreetMap's plan was read from. One draw for the masonry, one for each window.
 */
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three"
import { mkdirSync, writeFileSync } from "node:fs"
import type { FacadeWindowPlace } from "../src/engine/model/Decor.js"
import { GltfBounds, GltfWriter } from "./GltfWriter.js"
import { SurfacePng } from "./SurfacePng.js"

/** A place of the farm: metres east, up, and north. */
type Place = [e: number, up: number, n: number]
/** What a face is laid with: courses of brick, courses of tiles, or nothing. */
type Laid = "brick" | "tile" | "plain"

/** Triangles of one material. */
class Faces {
  private readonly positions: number[] = []
  private readonly normals: number[] = []
  private readonly uvs: number[] = []
  private readonly colors: number[] = []
  /** The renderer's brick tile is three metres of courses: tiles are twice as large as bricks. */
  private static readonly TILE_M: Record<Laid, number> = { brick: 3, tile: 6, plain: 0 }

  /** A flat convex face, its corners counter-clockwise from outside, the first two along its courses. */
  add(corners: Place[], tint: string, laid: Laid = "plain"): void {
    const at = corners.map(([e, up, n]) => new Vector3(e, up, -n))
    const along = at[1]!.clone().sub(at[0]!).normalize()
    const normal = along.clone().cross(at[at.length - 1]!.clone().sub(at[0]!)).normalize()
    const across = normal.clone().cross(along)
    const color = new Color(tint).toArray()
    const tile = Faces.TILE_M[laid]
    for (let i = 2; i < at.length; i++) {
      for (const point of [at[0]!, at[i - 1]!, at[i]!]) {
        this.positions.push(...point.toArray())
        this.normals.push(...normal.toArray())
        this.colors.push(...color)
        // A plain face reads the middle of one brick, clear of the joints.
        this.uvs.push(tile ? point.dot(along) / tile : .125, tile ? point.dot(across) / tile : 1.5 / 32)
      }
    }
  }

  box([e0, up0, n0]: Place, [e1, up1, n1]: Place, tint: string, laid: Laid = "plain"): void {
    this.add([[e0, up0, n0], [e1, up0, n0], [e1, up1, n0], [e0, up1, n0]], tint, laid)
    this.add([[e1, up0, n1], [e0, up0, n1], [e0, up1, n1], [e1, up1, n1]], tint, laid)
    this.add([[e0, up0, n1], [e0, up0, n0], [e0, up1, n0], [e0, up1, n1]], tint, laid)
    this.add([[e1, up0, n0], [e1, up0, n1], [e1, up1, n1], [e1, up1, n0]], tint, laid)
    this.add([[e0, up1, n0], [e1, up1, n0], [e1, up1, n1], [e0, up1, n1]], tint)
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute("normal", new Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2))
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(Array.from({ length: this.positions.length / 3 }, (_, i) => i))
    return geometry
  }
}

class CapelGreenFarm {
  private static readonly RED_BRICK = "#a9583c"
  private static readonly BROWN_BRICK = "#8d6f61"
  private static readonly RED_TILES = "#a35c49"
  private static readonly PANTILES = "#b45f3c"
  private static readonly WHITE = "#e4e2dc"
  private static readonly OVERHANG_M = .15

  readonly masonry = new Faces()
  /** The panes of each window, by the name the format gives its place (see FacadeWindowPlace): the house faces north. */
  readonly windows: { place: FacadeWindowPlace, panes: Faces }[] = []

  constructor() {
    this.main()
    this.wing()
    this.lowRooms()
    this.shed()
  }

  /** The main block: its ridge from north to south, a chimney at each end, white boards along its gables. */
  private main(): void {
    const [w, e, s, n, eaves, ridge] = [6.2, 11.3, -2.5, 9.9, 3.3, 6.1], middle = (w + e) / 2
    const { RED_BRICK, RED_TILES, WHITE } = CapelGreenFarm
    this.masonry.add([[w, 0, n], [w, 0, s], [w, eaves, s], [w, eaves, n]], RED_BRICK, "brick")
    this.masonry.add([[e, 0, s], [e, 0, n], [e, eaves, n], [e, eaves, s]], RED_BRICK, "brick")
    this.masonry.add([[w, 0, s], [e, 0, s], [e, eaves, s], [middle, ridge, s], [w, eaves, s]], RED_BRICK, "brick")
    this.masonry.add([[e, 0, n], [w, 0, n], [w, eaves, n], [middle, ridge, n], [e, eaves, n]], RED_BRICK, "brick")
    this.roofNorthSouth(w, e, s, n, eaves, ridge, RED_TILES)
    for (const at of [s - .16, n + .1]) {
      for (const [from, to] of [[w - .15, middle], [e + .15, middle]] as const) this.board([from, eaves - .2, at], [to, ridge + .03, at], WHITE)
    }
    for (const at of [s + .12, n - .82]) this.chimney(middle - .35, middle + .35, at, at + .7, ridge - .6, 7.5, 1)
    this.opening({ face: "behind", floor: 0, bay: 2 }, [middle - 1.2, 1.5, s], 1.1, 1.1)
    this.opening({ face: "behind", floor: 0, bay: 3 }, [middle + 1.2, 1.5, s], 1.1, 1.1)
    this.opening({ face: "behind", floor: 1, bay: 1 }, [middle, 4.1, s], 1, .9)
    this.opening({ face: "front", floor: 1, bay: 1 }, [middle, 4.1, n], 1, .9)
    for (const [i, at] of [-.6, 3.2, 7.4].entries()) this.opening({ face: "right", floor: 0, bay: i + 1 }, [e, 1.5, at], 1.1, 1.1)
  }

  /** The gabled wing towards the wood: a stack up the middle of its gable, a small window on each side of it. */
  private wing(): void {
    const [w, e, s, n, eaves, ridge] = [2.4, 8.7, -1.2, 7.2, 3.2, 6], middle = (s + n) / 2, over = CapelGreenFarm.OVERHANG_M
    const { BROWN_BRICK, RED_BRICK, RED_TILES } = CapelGreenFarm
    this.masonry.add([[w, 0, n], [w, 0, s], [w, eaves, s], [w, ridge, middle], [w, eaves, n]], BROWN_BRICK, "brick")
    this.masonry.add([[w, 0, s], [e, 0, s], [e, eaves, s], [w, eaves, s]], RED_BRICK, "brick")
    this.masonry.add([[e, 0, n], [w, 0, n], [w, eaves, n], [e, eaves, n]], RED_BRICK, "brick")
    const drop = over * (ridge - eaves) / (n - middle)
    this.masonry.add([[w - over, eaves - drop, s - over], [e, eaves - drop, s - over], [e, ridge, middle], [w - over, ridge, middle]], RED_TILES, "tile")
    this.masonry.add([[e, eaves - drop, n + over], [w - over, eaves - drop, n + over], [w - over, ridge, middle], [e, ridge, middle]], RED_TILES, "tile")
    // The dark verges of its gable.
    for (const side of [s - over, n + over]) this.verge(w - over, [side, eaves - drop], [middle, ridge], "#5e5a55")
    this.chimney(w - .35, w + .35, middle - .55, middle + .55, 0, 6.8, 2)
    this.opening({ face: "left", floor: 1, bay: 1 }, [w, 3.8, 4.6], 1.2, .8)
    this.opening({ face: "left", floor: 1, bay: 2 }, [w, 3.8, 1.4], 1.2, .8)
    this.opening({ face: "behind", floor: 0, bay: 1 }, [4.3, 1.5, s], 1.1, 1.1)
  }

  /** What is built against them: a low room under the gable, and the lean-to of the glazed door in the northern corner. */
  private lowRooms(): void {
    const { BROWN_BRICK, RED_BRICK, RED_TILES, WHITE } = CapelGreenFarm
    this.masonry.add([[-.8, 0, 6.1], [-.8, 0, .4], [-.8, 2.4, .4], [-.8, 2.4, 6.1]], BROWN_BRICK, "brick")
    this.masonry.add([[-.8, 0, .4], [2.4, 0, .4], [2.4, 3.2, .4], [-.8, 2.4, .4]], BROWN_BRICK, "brick")
    this.masonry.add([[2.4, 0, 6.1], [-.8, 0, 6.1], [-.8, 2.4, 6.1], [2.4, 3.2, 6.1]], BROWN_BRICK, "brick")
    this.masonry.add([[-.95, 2.4, 6.2], [-.95, 2.4, .3], [2.4, 3.24, .3], [2.4, 3.24, 6.2]], RED_TILES, "tile")
    this.opening({ face: "left", floor: 0, bay: 2 }, [-.8, 1.4, 4.6], 1, .9)
    this.masonry.add([[2.4, 0, 9.6], [2.4, 0, 7.2], [2.4, 3.05, 7.2], [2.4, 1.95, 9.6]], RED_BRICK, "brick")
    this.masonry.add([[6.2, 0, 9.6], [2.4, 0, 9.6], [2.4, 1.95, 9.6], [6.2, 1.95, 9.6]], RED_BRICK, "brick")
    this.masonry.add([[6.2, 1.93, 9.75], [2.25, 1.93, 9.75], [2.25, 3.1, 7.2], [6.2, 3.1, 7.2]], "#6b655f", "tile")
    this.verge(2.25, [9.75, 1.93], [7.2, 3.1], WHITE)
    this.opening({ face: "left", floor: 0, bay: 1 }, [2.4, 1.02, 8.35], .85, 1.9)
  }

  /** The long low shed between the house and the field. The photograph shows it longer than the map draws it: its length is the photograph's. */
  private shed(): void {
    const [w, e, s, n, eaves, ridge] = [-7.3, -3.9, -3.3, 6.7, 1.8, 3], middle = (w + e) / 2
    const boards = "#9d9282"
    this.masonry.add([[w, 0, n], [w, 0, s], [w, eaves, s], [w, eaves, n]], boards, "brick")
    this.masonry.add([[e, 0, s], [e, 0, n], [e, eaves, n], [e, eaves, s]], boards, "brick")
    this.masonry.add([[w, 0, s], [e, 0, s], [e, eaves, s], [middle, ridge, s], [w, eaves, s]], boards, "brick")
    this.masonry.add([[e, 0, n], [w, 0, n], [w, eaves, n], [middle, ridge, n], [e, eaves, n]], "#4c4640", "brick")
    this.roofNorthSouth(w, e, s, n, eaves, ridge, CapelGreenFarm.PANTILES)
  }

  private roofNorthSouth(w: number, e: number, s: number, n: number, eaves: number, ridge: number, tint: string): void {
    const over = CapelGreenFarm.OVERHANG_M, middle = (w + e) / 2, drop = over * (ridge - eaves) / (e - middle)
    this.masonry.add([[w - over, eaves - drop, n + over], [w - over, eaves - drop, s - over], [middle, ridge, s - over], [middle, ridge, n + over]], tint, "tile")
    this.masonry.add([[e + over, eaves - drop, s - over], [e + over, eaves - drop, n + over], [middle, ridge, n + over], [middle, ridge, s - over]], tint, "tile")
    this.masonry.box([middle - .1, ridge - .06, s - over], [middle + .1, ridge + .07, n + over], tint)
  }

  /** A board along the slope of a gable that faces north or south. */
  private board([e0, up0, n]: Place, [e1, up1]: Place, tint: string): void {
    const [a, b] = e0 < e1 ? [[e0, up0], [e1, up1]] as const : [[e1, up1], [e0, up0]] as const
    this.masonry.add([[a[0], a[1], n], [b[0], b[1], n], [b[0], b[1] + .2, n], [a[0], a[1] + .2, n]], tint)
    this.masonry.add([[b[0], b[1], n + .06], [a[0], a[1], n + .06], [a[0], a[1] + .2, n + .06], [b[0], b[1] + .2, n + .06]], tint)
  }

  /** The edge of a roof along a gable that faces west. */
  private verge(e: number, [n0, up0]: [number, number], [n1, up1]: [number, number], tint: string): void {
    const [a, b] = n0 > n1 ? [[n0, up0], [n1, up1]] as const : [[n1, up1], [n0, up0]] as const
    this.masonry.add([[e - .01, a[1] - .2, a[0]], [e - .01, b[1] - .2, b[0]], [e - .01, b[1] + .03, b[0]], [e - .01, a[1] + .03, a[0]]], tint)
  }

  private chimney(w: number, e: number, s: number, n: number, from: number, to: number, pots: number): void {
    this.masonry.box([w, from, s], [e, to, n], CapelGreenFarm.BROWN_BRICK, "brick")
    this.masonry.box([w - .06, to - .22, s - .06], [e + .06, to - .08, n + .06], CapelGreenFarm.BROWN_BRICK, "brick")
    for (let i = 0; i < pots; i++) {
      const n0 = s + (n - s) * (i + .5) / pots, e0 = (w + e) / 2
      this.masonry.box([e0 - .12, to, n0 - .12], [e0 + .12, to + .42, n0 + .12], "#bf5b36")
    }
  }

  /** A window or a glazed door in a white frame, its middle at a place of the wall it is in. */
  private opening(place: FacadeWindowPlace, [e, up, n]: Place, widthM: number, heightM: number): void {
    // Along the wall from left to right for whoever faces it, and out of it.
    const [[re, rn], [oe, on]] = ({
      left: [[0, -1], [-1, 0]], behind: [[1, 0], [0, -1]], right: [[0, 1], [1, 0]], front: [[-1, 0], [0, 1]]
    } as const)[place.face]
    const panes = new Faces()
    this.windows.push({ place, panes })
    const face = (faces: Faces, x0: number, x1: number, y0: number, y1: number, out: number, tint: string) =>
      faces.add(([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const).map(([x, y]): Place => [e + re * x + oe * out, up + y, n + rn * x + on * out]), tint)
    const [x, y] = [widthM / 2, heightM / 2]
    face(this.masonry, -x - .08, x + .08, -y - .08, y + .08, .06, CapelGreenFarm.WHITE)
    face(panes, -x, -.035, -y, y, .12, "#20262a")
    face(panes, .035, x, -y, y, .12, "#20262a")
  }
}

const directory = "public/models/ufoathome-capel-green-farm"
mkdirSync(directory, { recursive: true })
const farm = new CapelGreenFarm()
const masonry = GltfWriter.material("masonry", "#ffffff", 0, .95)
masonry.pbrMetallicRoughness.baseColorTexture = { index: 0 }
// Each window has a material of its own, which is lit as the recording says (see ModelWindows).
const panes = farm.windows.map(({ place }) => GltfWriter.material(`window ${place.face} ${place.floor} ${place.bay}`, "#ffffff", 0, .3, { extras: { window: place } }))
const writer = new GltfWriter([masonry, ...panes])
writer.addMesh({ name: "masonry", geometry: farm.masonry.geometry(), material: 0 })
farm.windows.forEach(({ panes }, i) => writer.addMesh({ name: `window ${i + 1}`, geometry: panes.geometry(), material: i + 1 }))
const file = { ...writer.toJSON("UFO@home / build-capel-green-farm.ts"), textures: [{ source: 0 }], images: [{ uri: SurfacePng.dataUrl("brick", 1.3) }] }
writeFileSync(`${directory}/farm.gltf`, JSON.stringify(file) + "\n")
const geometry = farm.masonry.geometry()
geometry.computeBoundingBox()
const centre = geometry.boundingBox!.getCenter(new Vector3())
console.log("size", GltfBounds.sizeOf(file), "centre: east", centre.x.toFixed(2), "north", (-centre.z).toFixed(2), "triangles", geometry.index!.count / 3)
