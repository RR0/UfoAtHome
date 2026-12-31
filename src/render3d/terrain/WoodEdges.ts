import type { BufferAttribute, InterleavedBufferAttribute } from "three"
import { geoToLocalMeters, localMetersToGeo } from "./GeoProjection.js"

/** A ground's own lattice, before anything is cut in it. */
export interface GroundLattice {
  position: BufferAttribute | InterleavedBufferAttribute
  normal: BufferAttribute | InterleavedBufferAttribute
}

export interface WoodEdgesOptions {
  /** Where the patch's own origin is. */
  lat: number
  lng: number
  /** How far the patch reaches, and where it starts when it is a ring round another, metres (box distances). */
  radiusM: number
  innerM: number
  /** The spacing of the trees, metres. */
  cellM: number
  /** Where the witness goes: what is near it is the business of the decor. */
  route?: readonly { lat: number, lng: number }[]
  /** The lamps the recording states. */
  lamps?: readonly { lat: number, lng: number }[]
}

/** Clumps of trees standing on the ground, two crossed cards each: four corners a card, bottom before top on each side. */
export interface TreeCards {
  positions: number[]
  /** The variant of the atlas of each card. */
  tiles: number[]
}

/**
 * The woods of level ground. RidgeCanopy draws those that a slope or a ridge lifts into view; on a plain a wood is seen by its edge alone, as a dark
 * line of trees above the fields, and without it the country round a witness is bare to the horizon.
 *
 * A tree stands wherever the land cover has a wood that borders open ground, and, for a witness who is inside one, where the trees
 * near them end: past NEAR_M of their route. They stand on a lattice of the Earth's own, not of the patch, so that a patch that takes over
 * from another as the witness moves has the same trees at the same places. Their height is ASSUMED: the land cover does not tell it.
 *
 * Nor does it tell the wood of the day: it is of our century, and says nothing of a gap two trees wide. A lamp that the recording states is there to be seen, so
 * no tree stands between it and the witness's way: what is assumed gives way to what is stated.
 */
export class WoodEdges {
  /** Closer than this to the route no card is drawn, metres: it would be seen for what it is. */
  static readonly NEAR_M = 100
  /** Heights of a grown wood, metres. */
  static readonly HEIGHT_M = [12, 18] as const
  /** Steeper than this, the slope is RidgeCanopy's: the upward part of the normal. */
  static readonly LEVEL = .995
  private static readonly METRES_PER_DEGREE = 111320
  /** The share of a tile of the atlas its tallest trees reach. */
  private static readonly TALLEST = .8

  static* cards(ground: GroundLattice, wooded: (east: number, south: number, radius: number) => boolean, options: WoodEdgesOptions): Generator<void, TreeCards> {
    const { lat, lng, radiusM, innerM, cellM } = options
    const { position, normal } = ground
    const side = Math.sqrt(position.count), last = side - 1
    const x0 = position.getX(0), z0 = position.getZ(0)
    const sx = last / (position.getX(last) - x0), sz = last / (position.getZ(position.count - 1) - z0)
    const route = (options.route?.length ? options.route : [{ lat, lng }]).map(place => geoToLocalMeters(place.lat, place.lng, lat, lng))
    const lamps = (options.lamps ?? []).map(lamp => geoToLocalMeters(lamp.lat, lamp.lng, lat, lng))
    const views = lamps.flatMap(lamp => WoodEdges.along(route).map(from => [from, lamp]))
    const cards: TreeCards = { positions: [], tiles: [] }
    const reach = radiusM * .76
    // The rows of the Earth's lattice, and its columns, which are as wide at every latitude of the patch.
    const latStep = cellM / WoodEdges.METRES_PER_DEGREE
    const band = Math.round(lat)
    const lngStep = latStep / Math.cos(band * Math.PI / 180)
    const north = localMetersToGeo(-reach, -reach, lat, lng), south = localMetersToGeo(reach, reach, lat, lng)
    for (let row = Math.ceil(south.lat / latStep); row <= north.lat / latStep; row++) {
      yield
      for (let col = Math.ceil(north.lng / lngStep); col <= south.lng / lngStep; col++) {
        const at = geoToLocalMeters((row + WoodEdges.hash(row, col, 1) * .8) * latStep, (col + WoodEdges.hash(row, col, 2) * .8) * lngStep, lat, lng)
        const { x, z } = at
        const box = Math.max(Math.abs(x), Math.abs(z))
        if (box > reach || box < innerM || !wooded(x, z, 0)) continue
        const away = WoodEdges.away(route, x, z)
        if (away < WoodEdges.NEAR_M) continue
        const inside = away > WoodEdges.NEAR_M + 1.5 * cellM && wooded(x - cellM, z, 0) && wooded(x + cellM, z, 0) && wooded(x, z - cellM, 0) && wooded(x, z + cellM, 0)
        if (inside) continue
        const c = (x - x0) * sx, r = (z - z0) * sz
        if (c < 0 || r < 0 || c >= last || r >= last) continue
        const i = Math.floor(r) * side + Math.floor(c), a = c % 1, b = r % 1
        const blend = (value: (index: number) => number) => a + b <= 1
          ? (1 - a - b) * value(i) + a * value(i + 1) + b * value(i + side)
          : (a + b - 1) * value(i + side + 1) + (1 - a) * value(i + side) + (1 - b) * value(i + 1)
        if (blend(index => normal.getY(index)) <= WoodEdges.LEVEL) continue
        const [low, high] = WoodEdges.HEIGHT_M
        const height = (low + (high - low) * WoodEdges.hash(row, col, 3)) / WoodEdges.TALLEST
        // As wide as the spacing asks, for the line to be closed, and never narrower than the trees of the atlas are.
        const half = Math.max(height * .55, cellM * .65)
        if (views.some(view => WoodEdges.away(view, x, z) < half)) continue
        WoodEdges.stand(cards, x, blend(index => position.getY(index)), z, half, height, WoodEdges.hash(row, col, 4))
      }
    }
    return cards
  }

  /** Two cards that cross where the clump stands. */
  private static stand(cards: TreeCards, x: number, y: number, z: number, halfM: number, heightM: number, draw: number): void {
    const turn = draw * Math.PI
    for (const angle of [turn, turn + Math.PI / 2]) {
      const tx = Math.cos(angle) * halfM, tz = Math.sin(angle) * halfM
      for (const sign of [-1, 1]) {
        for (const up of [-1, heightM]) cards.positions.push(x + sign * tx, y + up, z + sign * tz)
      }
      cards.tiles.push(Math.floor((draw * 64 + (angle === turn ? 0 : 3)) % 8))
    }
  }

  /** Places along the route, close enough for the views from them to leave no tree between two. */
  private static along(route: readonly { x: number, z: number }[]): { x: number, z: number }[] {
    const lengths = route.map((to, i) => i === 0 ? 0 : Math.hypot(to.x - route[i - 1].x, to.z - route[i - 1].z))
    const step = Math.max(20, lengths.reduce((sum, length) => sum + length, 0) / 40)
    return route.flatMap((to, i) => {
      if (i === 0) return [to]
      const from = route[i - 1], count = Math.ceil(lengths[i] / step)
      return Array.from({ length: count }, (_, k) => ({ x: from.x + (to.x - from.x) * (k + 1) / count, z: from.z + (to.z - from.z) * (k + 1) / count }))
    })
  }

  /** How far a place is from the route, metres. */
  private static away(route: readonly { x: number, z: number }[], x: number, z: number): number {
    let nearest = Infinity
    route.forEach((to, i) => {
      const from = route[Math.max(0, i - 1)]
      const dx = to.x - from.x, dz = to.z - from.z
      const f = Math.max(0, Math.min(1, ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz || 1)))
      nearest = Math.min(nearest, Math.hypot(x - from.x - dx * f, z - from.z - dz * f))
    })
    return nearest
  }

  /** A draw of 0 to 1 that belongs to a place of the lattice. */
  private static hash(row: number, col: number, salt: number): number {
    const n = Math.sin((row % 4096) * 127.1 + (col % 4096) * 311.7 + salt * 74.7) * 43758.5453
    return n - Math.floor(n)
  }
}
