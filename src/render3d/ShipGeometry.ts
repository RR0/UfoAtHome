import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from "three"

/** The lines of a hull, metres: from its bow (towards -Z) to its stern, from the lowest of it that is modelled (y = 0) to its deck. */
export interface HullLines {
  lengthM: number
  beamM: number
  /** The deck's height over the bottom of the model, amidships. */
  deckM: number
  /** How much higher the deck is at the bow than amidships (its sheer). */
  sheerM: number
  /** The share of the length over which the bow narrows to its stem, and the stern to its transom. */
  bowShare: number
  sternShare: number
  /** How wide the transom is, as a share of the beam. */
  transom: number
  /** How far the stem leans forward from the water to the deck, metres. */
  rakeM: number
}

/**
 * Ships: the shape of a hull, for the models of them this project builds (see scripts/build-ships.ts), and the plain ship a decor of that kind
 * is while it names no model.
 *
 * A ship floats: the sea hides the bottom of it, whose shape nobody sees. Every model of one is built SUBMERGED_SHARE of its height too deep,
 * and is set that much under the sea's level (see DecorSystem.groundUnderFootprint), so that no trough of a wave shows light under it.
 */
export class ShipGeometry {
  /** How much of a ship's height, as modelled and as its `sizeM.heightM` states it, is under the sea's level. */
  static readonly SUBMERGED_SHARE = 0.1

  /** A closed hull: its sides, its flat bottom and its deck, each face turned outwards. */
  static hull(lines: HullLines, sections = 40): BufferGeometry {
    const { lengthM, beamM, deckM, sheerM, bowShare, sternShare, transom, rakeM } = lines
    const LEVELS = 6
    const rows: [number, number, number][][] = []
    for (let i = 0; i <= sections; i++) {
      // From the stem aft, closer together where the bow curves.
      const along = (i / sections) ** 1.5
      const fromStern = 1 - along
      const bow = along < bowShare ? Math.sin(along / bowShare * Math.PI / 2) : 1
      const stern = fromStern < sternShare ? transom + (1 - transom) * Math.sin(fromStern / sternShare * Math.PI / 2) : 1
      const top = deckM + sheerM * Math.max(0, 1 - along / Math.max(bowShare * 1.5, 1e-6)) ** 2
      const row: [number, number, number][] = []
      for (let level = 0; level <= LEVELS; level++) {
        const up = level / LEVELS
        // Finer at the water than at the deck, towards the ends: the flare of the bow.
        const fullness = along < bowShare ? (0.55 + 0.45 * up) : 1
        const half = beamM / 2 * bow * stern * fullness
        row.push([half, up * top, -lengthM / 2 + along * lengthM + rakeM * (1 - up) * Math.max(0, 1 - along / bowShare)])
      }
      rows.push(row)
    }
    const positions: number[] = []
    const quad = (a: number[], b: number[], c: number[], d: number[]) => positions.push(...a, ...b, ...c, ...a, ...c, ...d)
    const port = (p: readonly number[]) => [-p[0], p[1], p[2]]
    for (let i = 0; i < sections; i++) {
      for (let level = 0; level < LEVELS; level++) {
        const [a, b, c, d] = [rows[i][level], rows[i][level + 1], rows[i + 1][level + 1], rows[i + 1][level]]
        quad(a, b, c, d)
        quad(port(d), port(c), port(b), port(a))
      }
      quad(port(rows[i][LEVELS]), port(rows[i + 1][LEVELS]), rows[i + 1][LEVELS], rows[i][LEVELS])
      quad(rows[i][0], rows[i + 1][0], port(rows[i + 1][0]), port(rows[i][0]))
    }
    for (let level = 0; level < LEVELS; level++) {
      const [a, b] = [rows[sections][level], rows[sections][level + 1]]
      quad(a, b, port(b), port(a))
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
    geometry.computeVertexNormals()
    return geometry
  }

  /** A box from corner to corner, metres. */
  static box(west: number, east: number, bottom: number, top: number, fore: number, aft: number): BufferGeometry {
    return new BoxGeometry(east - west, top - bottom, aft - fore).translate((west + east) / 2, (bottom + top) / 2, (fore + aft) / 2)
  }

  /** The ship of a decor that names no model: a small cargo ship 90 m long, its wheelhouse aft. */
  static build(): Group {
    const group = new Group()
    const hullPaint = new MeshStandardMaterial({ color: 0x27364a, roughness: 0.7 })
    const white = new MeshStandardMaterial({ color: 0xd8d8d2, roughness: 0.6 })
    const add = (geometry: BufferGeometry, material: MeshStandardMaterial) => {
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    add(ShipGeometry.hull({ lengthM: 90, beamM: 14, deckM: 7, sheerM: 2.5, bowShare: 0.2, sternShare: 0.12, transom: 0.75, rakeM: 4 }), hullPaint)
    add(ShipGeometry.box(-5.5, 5.5, 7, 9, -26, 20), hullPaint)
    add(ShipGeometry.box(-6, 6, 7, 15, 24, 38), white)
    add(ShipGeometry.box(-7, 7, 15, 17.6, 24, 30), white)
    add(new CylinderGeometry(1.1, 1.3, 5, 16).translate(0, 17.5, 35), hullPaint)
    add(new CylinderGeometry(0.15, 0.25, 7.4, 8).translate(0, 21.3, 27), white)
    return group
  }
}
