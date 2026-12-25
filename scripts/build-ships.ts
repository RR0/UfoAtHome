/**
 * Builds the ships a witness can stand on or see, and writes them to public/models/ufoathome-ship-*\/ship.gltf:
 *
 * - "container": a container ship of the first large generation (the five Liverpool Bay ships of Overseas Containers Ltd, 1972-1973: 289.5 m by
 *   32.3 m), her accommodation and bridge aft, her bridge's wings as wide as she is, her deck cargo three high.
 * - "corvette": a small escort of the 1950s (the Spanish Atrevida class: 75.5 m by 10.2 m), a gun forward and one aft, an open bridge.
 *
 * Shapes of this project's own, at those dimensions, not surveyed plans. In metres, bow towards -Z, up +Y, starboard towards +X, a tenth of the
 * height under the sea's level (see ShipGeometry.SUBMERGED_SHARE).
 *
 * Run with: node --import tsx scripts/build-ships.ts
 */
import { BufferGeometry, CylinderGeometry } from "three"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { GltfBounds, GltfWriter } from "./GltfWriter.js"
import type { GltfMaterial } from "./GltfWriter.js"
import { ShipGeometry } from "../src/render3d/ShipGeometry.js"

class ShipModel {
  private readonly parts = new Map<string, BufferGeometry[]>()

  constructor(readonly materials: GltfMaterial[]) {
  }

  add(material: string, geometry: BufferGeometry): void {
    if (geometry.getAttribute("uv")) geometry.deleteAttribute("uv")
    if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.getAttribute("position").count }, (_, i) => i))
    this.parts.set(material, [...this.parts.get(material) ?? [], geometry])
  }

  box(material: string, west: number, east: number, bottom: number, top: number, fore: number, aft: number): void {
    this.add(material, ShipGeometry.box(west, east, bottom, top, fore, aft))
  }

  pole(material: string, x: number, z: number, bottom: number, top: number, radius: number): void {
    this.add(material, new CylinderGeometry(radius * 0.7, radius, top - bottom, 8).translate(x, (bottom + top) / 2, z))
  }

  /** A guard rail at `height` over a deck along one side, two bars and a stanchion every 2 m. */
  rail(material: string, x: number, deck: number, fore: number, aft: number): void {
    for (const height of [0.55, 1.05]) this.box(material, x - 0.02, x + 0.02, deck + height - 0.02, deck + height + 0.02, fore, aft)
    for (let z = fore; z <= aft; z += 2) this.box(material, x - 0.02, x + 0.02, deck, deck + 1.05, z - 0.02, z + 0.02)
  }

  json(): object {
    const writer = new GltfWriter(this.materials)
    for (const [material, geometries] of this.parts) {
      writer.addMesh({ name: material, geometry: mergeGeometries(geometries, false)!, material: this.materials.findIndex(m => m.name === material) })
    }
    return writer.toJSON("UFO@home scripts/build-ships.ts")
  }
}

class Ships {
  /** 50 m from the bottom of the model to her masthead, 5 of them under water: her bridge deck is 28.35 m over the sea, her watch's eyes 30. */
  static container(ship: ShipModel): void {
    const WATER = 5
    const deck = WATER + 11.5
    ship.add("hull", ShipGeometry.hull({ lengthM: 289.5, beamM: 32.3, deckM: deck, sheerM: 3, bowShare: 0.24, sternShare: 0.12, transom: 0.8, rakeM: 9 }, 60))
    // Three high, ten abreast amidships, in bays of forty feet; one stack after another in another owner's colour.
    const colours = ["cargo-green", "cargo-red", "cargo-grey"]
    const bays = [...Array.from({ length: 13 }, (_, i) => -108 + i * 13.6), 112]
    bays.forEach((fore, bay) => {
      const across = bay < 2 ? 6 + 2 * bay : 10
      for (let row = 0; row < across; row++) {
        const west = (row - across / 2) * 2.95
        ship.box(colours[(bay * 7 + row * 5 + (row >> 1)) % 3], west + 0.05, west + 2.9, deck + 1.2, deck + 1.2 + 3 * 2.59, fore, fore + 12.2)
      }
    })
    const bridge = WATER + 28.35
    ship.box("white", -14, 14, deck, bridge, 76, 92)
    ship.box("deck", -16.15, 16.15, bridge - 0.25, bridge, 76, 82)
    // The wheelhouse, its windows a dark band, and the wings either side behind their bulwark.
    ship.box("white", -10, 10, bridge, bridge + 1, 76.4, 84)
    ship.box("glass", -9.9, 9.9, bridge + 1, bridge + 2.1, 76.5, 83.9)
    ship.box("white", -10, 10, bridge + 2.1, bridge + 3, 76.2, 84)
    for (const side of [-1, 1]) {
      const [inner, outer] = [side * 10, side * 16.15]
      ship.box("white", Math.min(inner, outer), Math.max(inner, outer), bridge, bridge + 1.15, 76, 76.08)
      ship.box("white", Math.min(outer, outer - side * 0.08), Math.max(outer, outer - side * 0.08), bridge, bridge + 1.15, 76, 82)
      ship.box("wood", Math.min(outer + side * 0.03, outer - side * 0.12), Math.max(outer + side * 0.03, outer - side * 0.12), bridge + 1.15, bridge + 1.2, 75.95, 82)
      ship.rail("white", side * 16, deck, -100, 74)
    }
    for (let floor = 1; floor < 6; floor++) ship.box("glass", -12.5, 12.5, deck + floor * 2.7 + 1.1, deck + floor * 2.7 + 1.7, 75.95, 76)
    ship.box("funnel", -4, 4, bridge - 6, bridge + 7, 94, 104)
    ship.pole("white", 0, 80, bridge + 3, 50, 0.35)
    ship.box("white", -3, 3, bridge + 9, bridge + 9.3, 79.8, 80.2)
    ship.pole("white", 0, -128, deck + 1, deck + 16, 0.3)
  }

  /** 22 m from the bottom of the model to her masthead, 2.2 of them under water: her bridge deck is 7.35 m over the sea, her watch's eyes 9. */
  static corvette(ship: ShipModel): void {
    const WATER = 2.2
    const deck = WATER + 2.6
    ship.add("hull", ShipGeometry.hull({ lengthM: 75.5, beamM: 10.2, deckM: deck, sheerM: 2.2, bowShare: 0.36, sternShare: 0.2, transom: 0.6, rakeM: 3.5 }, 50))
    const bridge = WATER + 7.35
    ship.box("grey", -3.6, 3.6, deck, deck + 2.5, -14, 14)
    ship.box("grey", -3.1, 3.1, deck + 2.5, bridge - 0.1, -12, -4)
    ship.box("deck", -4.9, 4.9, bridge - 0.1, bridge, -12.5, -4.5)
    // The open bridge: a bulwark all round it, a chart house at its back.
    ship.box("grey", -4.9, 4.9, bridge, bridge + 1.1, -12.5, -12.44)
    for (const side of [-1, 1]) {
      ship.box("grey", Math.min(side * 4.9, side * 4.84), Math.max(side * 4.9, side * 4.84), bridge, bridge + 1.1, -12.5, -6.5)
      ship.rail("grey", side * 3.9, deck, 14, 32)
    }
    ship.box("grey", -2, 2, bridge, bridge + 2.2, -6.5, -4)
    ship.pole("grey", 0, -3, deck + 2.5, 22, 0.28)
    ship.box("grey", -2.4, 2.4, 17, 17.15, -3.1, -2.9)
    ship.add("grey", new CylinderGeometry(1.3, 1.5, 5, 20).translate(0, deck + 5, 4))
    // Her guns, each a shield and a barrel, one on the forecastle, the other aft.
    for (const [z, fore, height] of [[-22, -1, deck + 0.9], [24, 1, deck]] as const) {
      ship.box("grey", -1.2, 1.2, height, height + 1.9, z - 1.3, z + 1.3)
      ship.add("grey", new CylinderGeometry(0.08, 0.13, 4.6, 10).rotateX(Math.PI / 2).translate(0, height + 1.2, z + fore * 3.3))
    }
  }
}

const M = GltfWriter.material
const MODELS = [
  { id: "container", build: Ships.container, materials: [
    M("hull", "#1f3b2c", 0, 0.7), M("white", "#d9d9d2", 0, 0.6), M("deck", "#5a2f28", 0, 0.9), M("glass", "#10161a", 0, 0.12), M("wood", "#6b4a2d", 0, 0.6),
    M("funnel", "#2c5a3e", 0, 0.7), M("cargo-green", "#2e5e45", 0, 0.75), M("cargo-red", "#7c352b", 0, 0.75), M("cargo-grey", "#8b8d8a", 0, 0.75)
  ] },
  { id: "corvette", build: Ships.corvette, materials: [M("hull", "#7c858b", 0, 0.7), M("grey", "#868f94", 0, 0.7), M("deck", "#565d61", 0, 0.9)] }
]

const here = path.dirname(fileURLToPath(import.meta.url))
for (const { id, build, materials } of MODELS) {
  const ship = new ShipModel(materials)
  build(ship)
  const gltf = ship.json()
  const directory = path.join(here, "..", "public", "models", `ufoathome-ship-${id}`)
  mkdirSync(directory, { recursive: true })
  writeFileSync(path.join(directory, "ship.gltf"), JSON.stringify(gltf) + "\n")
  const [x, y, z] = GltfBounds.sizeOf(gltf)
  console.log(`${id}: ${x.toFixed(2)} × ${y.toFixed(2)} × ${z.toFixed(2)} m (x, y, z)`)
}
