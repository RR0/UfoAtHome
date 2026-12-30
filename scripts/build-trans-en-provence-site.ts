/**
 * Standing structures at Trans-en-Provence. Run with node --import tsx scripts/build-trans-en-provence-site.ts
 * FR3 Nice, Côte d'Azur Actualités, 3 January 1984, 00:48–01:30
 * https://www.ina.fr/ina-eclaire-actu/video/rac03019325/phenomene-d-ovni-a-trans-en-provence
 * The camera pans from the gable and lean-to across the steps to the cabin. The extent of the render,
 * the unfilmed sides, colours and measurements are estimates. No part of the footage is embedded.
 * Local +Z looks downhill, +X along the contour towards the trace. One vertex-coloured draw per model.
 */
import { BoxGeometry, Color, Float32BufferAttribute, MathUtils, BufferGeometry } from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { deflateSync } from "node:zlib"
import { SurfaceTile } from "../src/render3d/SurfaceTile.js"
import { mkdirSync, writeFileSync } from "node:fs"
import { GltfBounds, GltfWriter } from "./GltfWriter.js"

const directory = "public/models/ufoathome-trans-en-provence-site"
mkdirSync(directory, { recursive: true })
const parts: BufferGeometry[] = []
MathUtils.seededRandom(1981)
const random = MathUtils.seededRandom

function add(geometry: BufferGeometry, tint: string, light = 1) {
  SurfaceTile.layOn(geometry, "concrete")
  const color = new Color(tint).multiplyScalar(light)
  const colors = new Float32Array(geometry.getAttribute("position").count * 3)
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3))
  parts.push(geometry)
}

function box(x: number, y: number, z: number, w: number, h: number, d: number, tint: string, pitch = 0, light = 1) {
  add(new BoxGeometry(w, h, d).rotateX(pitch).translate(x, y, z), tint, light)
}

// Bake a small greyscale PNG of the shared mineral grain, with no external image or browser dependency.
function grain(): string {
  const size = 128
  const pixels = SurfaceTile.facade("concrete", size)
  const rows = Buffer.alloc((size + 1) * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) rows[y * (size + 1) + 1 + x] = Math.max(0, 255 - 2 * (255 - pixels[y * size + x]))
  }
  function word(value: number) {
    const bytes = Buffer.alloc(4)
    bytes.writeUInt32BE(value)
    return bytes
  }
  function chunk(name: string, data: Buffer) {
    const body = Buffer.concat([Buffer.from(name), data])
    // Node 20 has deflateSync but lacks zlib.crc32.
    let crc = -1
    for (const byte of body) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
    return Buffer.concat([word(data.length), body, word(~crc >>> 0)])
  }
  const header = Buffer.concat([word(size), word(size), Buffer.from([8, 0, 0, 0, 0])])
  const png = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))])
  return "data:image/png;base64," + png.toString("base64")
}

function save(name: string) {
  const material = GltfWriter.material("masonry", "#ffffff", 0, .95, { doubleSided: true })
  material.pbrMetallicRoughness.baseColorTexture = { index: 0 }
  const writer = new GltfWriter([material])
  writer.addMesh({ name, geometry: mergeGeometries(parts), material: 0 })
  const file = { ...writer.toJSON("UFO@home / build-trans-en-provence-site.ts"),
    textures: [{ source: 0 }], images: [{ uri: grain() }] }
  writeFileSync(directory + "/" + name + ".gltf", JSON.stringify(file) + "\n")
  console.log(name, GltfBounds.sizeOf(file))
  parts.length = 0
}

type Point = [number, number, number]
function panel(corners: Point[], tint: string, light = 1) {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(corners.flat(), 3))
  const indices = []
  for (let i = 2; i < corners.length; i++) indices.push(0, i - 1, i)
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  add(geometry, tint, light)
}

// Slightly proud, uneven limestone faces against a recessed mortar bed.
function stonework(left: number, right: number, height: number, z: number) {
  const rows = Math.round(height / .21)
  const rise = height / rows
  for (let row = 0; row < rows; row++) {
    for (let a = left; a < right; ) {
      const b = Math.min(right, a + .2 + random() * .37)
      const w = b - a, y = row * rise
      const front = z + .009 + .025 * random()
      panel([[a, y + .045, z], [a + w * .17, y + .008, front], [b - w * .09, y + random() * .04, front],
        [b, y + rise * .57, z], [b - w * .15, y + rise - .01, front], [a + w * .07, y + rise - random() * .04, front]],
      random() < .4 ? "#b5a689" : "#bcb39e", .58 + random() * .57)
      a = b
    }
  }
}

function windowBars(x: number, y: number, z: number, w: number, h: number, bars: number) {
  box(x, y, z + .046, w + .13, h + .14, .06, "#897763")
  box(x, y, z + .082, w, h, .028, "#312520")
  box(x, y - h / 2 - .04, z + .10, w + .22, .09, .2, "#c8baa1")
  for (let i = 1; i <= bars; i++) box(x - w / 2 + w * i / (bars + 1), y, z + .116, .035, h, .035, "#e0d6bb")
  box(x, y + h * .31, z + .12, w, .032, .03, "#d4c8ad")
}

function gable(width: number, depth: number, eave: number, rise: number, plaster: string) {
  const d = depth / 2, slope = Math.atan2(rise, d)
  for (const sign of [-1, 1]) {
    const x = sign * width / 2
    panel([[x, eave, -d], [x, eave, d], [x, eave + rise, 0]], plaster)
    box(0, eave + rise / 2, sign * d / 2, width + .32, .105, Math.hypot(d, rise) + .36, "#9d5034", sign * slope)
    box(0, eave - .09, sign * d, width + .24, .12, .23, "#64412e")
    // The projecting lip of each canal tile catches the light above the dark eave.
    for (let a = -width / 2; a < width / 2; a += .19) {
      const z = sign * (d + .19)
      panel([[a, eave - .113, z], [a + .04, eave + .031, z], [a + .14, eave + .031, z],
        [a + .19, eave - .113, z]], "#c37851", .65 + random() * .5)
    }
  }
  box(0, eave + rise + .04, 0, width + .36, .12, .17, "#b16141")
}

// The whitewashed section continues to the left of the door. The witness ends his walk by the stone section.
box(-1.72, 1.17, 0, 3.2, 2.34, 3.2, "#cbbfa4")
box(1.6, 1.17, 0, 3.44, 2.34, 3.2, "#817461")
stonework(-.12, 3.32, 2.34, 1.6)
gable(6.64, 3.2, 2.34, .41, "#afa088")
for (const x of [-1.57, 1.86]) windowBars(x, 1.39, 1.6, .75, .99, 3)
box(.29, 1.03, 1.68, 1.06, 2.06, .105, "#39261f")
for (let i = 0; i < 7; i++) box(-.09 + i * .128, .98, 1.744, .12, 1.94, .04, "#69402b", 0, .7 + random() * .4)
box(.60, .98, 1.795, .12, .045, .07, "#a18a62")
box(.29, .065, 1.79, 1.12, .13, .39, "#a39782")
save("cabin")

// The gable faces the camera down the length of the platform. Open lean-to with stone piers below it.
box(0, 2.32, 0, 8, 4.64, 8.6, "#bca689")
gable(8, 8.6, 4.64, 1.26, "#bca689")
for (const x of [-2.4, .3, 2.6]) windowBars(x, 3.24, 4.3, .97, 1.22, 4)
for (const part of parts) part.translate(-1.32, 0, 0)
const side = parts.length
windowBars(1.76, 3.16, 2.68, 1.25, 1.34, 6)
windowBars(.45, 4.84, 2.68, .47, .75, 1)
box(-.6, 1.08, 2.72, 3.7, 2.16, .08, "#473932")
for (let i = 0; i < 10; i++) box(-2.2 + i * .35, 1.04, 2.78, .33, 2.08, .045, "#574539", 0, .65 + random() * .35)
for (const y of [.26, 1.82]) box(-.6, y, 2.84, 3.65, .12, .09, "#44352b")
box(-.6, 2.34, 3.96, 4.6, .12, 2.84, "#90877a", .15)
for (const x of [-2.68, 1.48]) box(x, 1.06, 5, .37, 2.12, .41, "#837867")
for (const part of parts.slice(side)) part.rotateY(Math.PI / 2)
save("house")

// A straight flight on the lower bank and a shorter one below the door.
for (const [name, count, rise] of [["steps", 13, 2.88], ["doorstep", 8, 1.71]] as const) {
  for (let i = 0; i < count; i++) {
    const h = rise * (i + 1) / count
    const z = (.5 * (count - 1) - i) * .28
    box(0, (h - .06) / 2, z, 1.12, h - .06, .28, "#897961", 0, .76 + random() * .23)
    box(0, h - .03, z, 1.18, .06, .30, "#bfaf94", 0, .84 + random() * .16)
  }
  save(name)
}
