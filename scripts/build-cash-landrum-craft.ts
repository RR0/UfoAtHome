/**
 * Builds the stand-in model of the Cash-Landrum phenomenon (Huffman, Texas, 29 December 1980), as Betty Cash and Vickie Landrum described it,
 * and writes it to public/models/ufoathome-cash-landrum-craft/. Like the Socorro craft, it exists because nobody has published a model that
 * follows the accounts rather than a later illustration of them, and any better model can replace it by taking its id.
 *
 * - An upright "oblong" with a pointed bottom (Vickie Landrum), a diamond (Colby Landrum): a rhombus, widest half-way up, its bottom cut
 *   where the flame comes out, as on the two sketches nearest to the witnesses: the one Betty Cash and Vickie Landrum signed on 18 August 1981
 *   (0.85 as wide as it is high, widest 0.53 of the way down), and one dated March 1981 (0.6, and 0.51). It is 0.72 as wide as it is high,
 *   between the two. The investigators' own illustrations, which have it widest higher up, are not followed.
 * - Its size, 11.1 by 15.5 m, is DERIVED: on the drawing published with the investigators' photographs of the site it is 0.74 as high as the gap under it, which the witnesses put at about 70 feet
 *   (the middle of 60 to 80). Seen from 130 feet it is some 18 degrees high, more than the "hand at arm's length" they called too small.
 * - Its depth, two fifths of its width, is ASSUMED: nobody saw it from another side. Round in plan, it would show from below, 36 degrees up, the
 *   dome of a light bulb: its far edge would hide the slopes of its top, and nobody could have drawn a diamond.
 * - Dull aluminium, and giving out light all over (the scene's "glowsWhole", see BodySystem.GLOWS_WHOLE), so that it lights the road and
 *   trees. The row of blue lights round its middle is left out: it is first spoken of under hypnosis, months later, and is on neither sketch.
 * - A node named "exhaust" marks where the flame comes out (see BodyFlame); the whole of it is the node "hull" (see BodyJson.outlineNode).
 *
 * Run with: node --import tsx scripts/build-cash-landrum-craft.ts
 */
import { LatheGeometry, Vector2 } from "three"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { GltfBounds, GltfWriter } from "./GltfWriter.js"

class CashLandrumCraft {
  static readonly HEIGHT_M = 15.5
  static readonly WIDTH_M = 11.1
  /** Where it is widest, from its bottom, and how wide its cut bottom is, as shares of its height and of its width. */
  static readonly WIDEST_AT = 0.48
  static readonly BOTTOM_SHARE = 0.22
  static readonly DEPTH_M = 4.44
  /** How round its edges are: the share of each straight side a corner takes. ASSUMED. */
  static readonly ROUNDING = 0.12

  /** Its outline from the middle of its underside to its top, metres from its axis and up, its corners rounded. */
  static profile(): Vector2[] {
    const radius = CashLandrumCraft.WIDTH_M / 2
    const corners = [
      new Vector2(radius * CashLandrumCraft.BOTTOM_SHARE, 0),
      new Vector2(radius, CashLandrumCraft.HEIGHT_M * CashLandrumCraft.WIDEST_AT),
      new Vector2(0, CashLandrumCraft.HEIGHT_M)
    ]
    const [bottom, middle, top] = corners
    const below = middle.clone().lerp(bottom, CashLandrumCraft.ROUNDING)
    const above = middle.clone().lerp(top, CashLandrumCraft.ROUNDING)
    const bend = Array.from({ length: 9 }, (_, i) => {
      const f = i / 8
      return below.clone().multiplyScalar((1 - f) ** 2).addScaledVector(middle, 2 * f * (1 - f)).addScaledVector(above, f * f)
    })
    // A bend passes inside its corner: widened back to the stated width.
    const widest = Math.max(...bend.map(point => point.x))
    for (const point of bend) point.x *= radius / widest
    return [new Vector2(0, 0), bottom, ...bend, top]
  }

  static write(writer: GltfWriter): void {
    const hull = new LatheGeometry(CashLandrumCraft.profile(), 48)
    hull.deleteAttribute("uv")
    hull.scale(1, 1, CashLandrumCraft.DEPTH_M / CashLandrumCraft.WIDTH_M)
    writer.addMesh({ name: "hull", geometry: hull, material: 0 })
    writer.addNode("exhaust", [0, 0, 0])
  }
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const directory = path.join(root, "public", "models", "ufoathome-cash-landrum-craft")
mkdirSync(directory, { recursive: true })
const writer = new GltfWriter([GltfWriter.material("hull", "#c3c6c9", 0.15, 0.6, { emissiveFactor: [1, 0.97, 0.9] })])
CashLandrumCraft.write(writer)
const gltf = writer.toJSON("UFO@home scripts/build-cash-landrum-craft.ts") as { scenes: { extras?: object }[] }
gltf.scenes[0].extras = { glowsWhole: true }
writeFileSync(path.join(directory, "craft.gltf"), JSON.stringify(gltf) + "\n")
console.log(GltfBounds.sizeOf(gltf).map(m => m.toFixed(2)).join(" × "), "m (x, y, z)")
