/** A wall the eye may not see past: a building's footprint on the ground plane and the height of its top (see Footprint, StreetFacades). */
export interface SeenWall {
  /** Its centre, metres east (x) and south (z) of the eye's foot, in the frame roads are laid in. */
  x: number
  z: number
  /** Unit direction of one pair of its sides, on the ground plane. */
  alongX: number
  alongZ: number
  /** Half its extent along that direction, and across it. */
  halfAlongM: number
  halfAcrossM: number
  /** The height of its top, in the frame `eyeY` is given in. */
  topY: number
}

/**
 * The ground an eye can see round it, among the walls of the scene: how far, in each direction, before a building stands in the way. What is behind
 * a house is not seen, and a road there is not worth asking anybody for.
 *
 * Roads were asked as far round as a flat road can be seen over open ground (see TerrainReach.ROADS_SEEN_M), 1.5 km, three kilometres square: in a
 * town, a thousand ways (Lubbock round Hart's house: 1 047), of which the professors in their garden could see the few of the next block. Their
 * own decor said so: the houses round them close every direction but five in seven hundred and twenty within some forty metres.
 *
 * A direction is open when no wall taller than the eye stands across it, or when the ground behind the first one rises over the line from the eye
 * to its top (a hill behind the houses, which shows its roads above the roofs): open is as far as roads are asked at all. A wall the eye stands in
 * (its own house, a window) is no wall. What is past the scenery somebody placed or surveyed is not known, and is open: only the walls of the decor
 * close anything.
 */
export class RoadsSeen {
  /** How many directions are looked along: a degree apart, under two metres between two of them at a hundred. */
  static readonly RAYS = 360
  /** How far past where a direction is closed a road is still kept: the pavement and the kerb of the street along the façade. */
  static readonly MARGIN_M = 5
  /** How far apart the ground behind a wall is read, and a way's long segments are read: a road crossing the ground seen between two of its points. */
  static readonly STEP_M = 10
  /** How far round the eye minor ways are wanted (see RoadWay.minor): the drives and the alleys of the block, not those of the whole town. */
  static readonly MINOR_NEAR_M = 200

  private constructor(
    /** How far the ground is seen along each direction, the first due north and the next ones clockwise (east of it), metres. */
    readonly reachM: Float32Array,
    /** As far as roads are asked at all: what an open direction reaches. */
    readonly maxM: number
  ) {}

  /** Nothing in the way: every direction open. */
  static open(maxM: number): RoadsSeen {
    return new RoadsSeen(new Float32Array(RoadsSeen.RAYS).fill(maxM), maxM)
  }

  /**
   * What an eye at `eyeY` over the eye's foot, in the frame of `walls` and `groundY`, sees round it, out to `maxM`. `groundY` is the height of the
   * ground at a point of that frame; without it, the ground is taken as flat, and no hill behind a house is seen.
   */
  static around(walls: readonly SeenWall[], eyeY: number, maxM: number, groundY?: (x: number, z: number) => number): RoadsSeen {
    const reach = new Float32Array(RoadsSeen.RAYS).fill(maxM)
    const blocking = walls.filter(wall => wall.topY > eyeY && Math.hypot(wall.x, wall.z) - wall.halfAlongM - wall.halfAcrossM < maxM
      && !RoadsSeen.inside(wall, 0, 0))
    if (blocking.length === 0) return new RoadsSeen(reach, maxM)
    for (let ray = 0; ray < RoadsSeen.RAYS; ray++) {
      const angle = ray * 2 * Math.PI / RoadsSeen.RAYS
      const dx = Math.sin(angle)
      const dz = -Math.cos(angle)
      let hit = maxM
      let top = 0
      for (const wall of blocking) {
        const at = RoadsSeen.entry(wall, dx, dz)
        if (at !== undefined && at < hit) {
          hit = at
          top = wall.topY
        }
      }
      if (hit < maxM && !(groundY && RoadsSeen.risesOver(groundY, dx, dz, eyeY, hit, top, maxM))) reach[ray] = hit
    }
    return new RoadsSeen(reach, maxM)
  }

  /** Whether every direction is open: nothing to ask less of. */
  get whole(): boolean {
    return this.reachM.every(reach => reach >= this.maxM)
  }

  /**
   * Whether the ground at (x, z) is seen: within its direction's reach, or its neighbours' (a road a little to the side of a gap between two houses is
   * seen through it), by MARGIN_M.
   */
  sees(x: number, z: number): boolean {
    const distance = Math.hypot(x, z)
    if (distance <= RoadsSeen.MARGIN_M) return true
    const rays = RoadsSeen.RAYS
    const ray = Math.round(((Math.atan2(x, -z) + 2 * Math.PI) % (2 * Math.PI)) * rays / (2 * Math.PI)) % rays
    const reach = Math.max(this.reachM[ray], this.reachM[(ray + 1) % rays], this.reachM[(ray + rays - 1) % rays])
    return distance <= reach + RoadsSeen.MARGIN_M
  }

  /** Whether any of a way is seen: one of its points, or a point of a segment between two of them, STEP_M apart. */
  seesWay(points: readonly { x: number, z: number }[]): boolean {
    for (let i = 0; i < points.length; i++) {
      const point = points[i]
      if (this.sees(point.x, point.z)) return true
      const next = points[i + 1]
      if (!next) break
      const length = Math.hypot(next.x - point.x, next.z - point.z)
      const steps = Math.floor(length / RoadsSeen.STEP_M)
      for (let step = 1; step <= steps; step++) {
        const f = step * RoadsSeen.STEP_M / length
        if (this.sees(point.x + (next.x - point.x) * f, point.z + (next.z - point.z) * f)) return true
      }
    }
    return false
  }

  /**
   * Whether a way is kept: seen (see seesWay), and for a minor one (see RoadWay.minor) within MINOR_NEAR_M of the eye, in a square as it is asked
   * (see minorM).
   */
  keeps(points: readonly { x: number, z: number }[], minor: boolean | undefined): boolean {
    if (minor) {
      const near = this.minorM
      if (!points.some(point => Math.abs(point.x) <= near && Math.abs(point.z) <= near)) return false
    }
    return this.seesWay(points)
  }

  /** How far round the eye minor ways are asked: MINOR_NEAR_M, or less where roads are asked less far. */
  get minorM(): number {
    return Math.min(RoadsSeen.MINOR_NEAR_M, this.maxM)
  }

  /** The ground seen, as a ring of points round the eye, MARGIN_M past each reach and on each side of each direction: what a survey is asked for. */
  ring(): { x: number, z: number }[] {
    const rays = RoadsSeen.RAYS
    const ring: { x: number, z: number }[] = []
    for (let ray = 0; ray < rays; ray++) {
      const reach = Math.max(this.reachM[ray], this.reachM[(ray + 1) % rays], this.reachM[(ray + rays - 1) % rays])
      const distance = Math.min(reach + RoadsSeen.MARGIN_M, this.maxM * Math.SQRT2)
      const angle = ray * 2 * Math.PI / rays
      ring.push({ x: Math.sin(angle) * distance, z: -Math.cos(angle) * distance })
    }
    return ring
  }

  /** The square round the eye the ground seen fits in, metres each way, no wider than the one asked when nothing is in the way. */
  extent(): { west: number, east: number, north: number, south: number } {
    const limit = this.maxM
    const extent = { west: 0, east: 0, north: 0, south: 0 }
    for (const { x, z } of this.ring()) {
      extent.east = Math.max(extent.east, Math.min(x, limit))
      extent.west = Math.max(extent.west, Math.min(-x, limit))
      extent.south = Math.max(extent.south, Math.min(z, limit))
      extent.north = Math.max(extent.north, Math.min(-z, limit))
    }
    return extent
  }

  /** Whether (x, z) is inside `wall`, a metre short of its sides: an eye at a window stands in the wall it looks out of. */
  private static inside(wall: SeenWall, x: number, z: number): boolean {
    const px = x - wall.x
    const pz = z - wall.z
    const along = px * wall.alongX + pz * wall.alongZ
    const across = -px * wall.alongZ + pz * wall.alongX
    return Math.abs(along) <= wall.halfAlongM + 1 && Math.abs(across) <= wall.halfAcrossM + 1
  }

  /** How far from the eye's foot the direction (dx, dz) enters `wall`, if it does (the slab test, in the wall's own axes). */
  private static entry(wall: SeenWall, dx: number, dz: number): number | undefined {
    const px = -wall.x
    const pz = -wall.z
    const origin = [px * wall.alongX + pz * wall.alongZ, -px * wall.alongZ + pz * wall.alongX]
    const direction = [dx * wall.alongX + dz * wall.alongZ, -dx * wall.alongZ + dz * wall.alongX]
    const half = [wall.halfAlongM, wall.halfAcrossM]
    let near = 0
    let far = Infinity
    for (let axis = 0; axis < 2; axis++) {
      if (Math.abs(direction[axis]) < 1e-12) {
        if (Math.abs(origin[axis]) > half[axis]) return undefined
        continue
      }
      const t1 = (-half[axis] - origin[axis]) / direction[axis]
      const t2 = (half[axis] - origin[axis]) / direction[axis]
      near = Math.max(near, Math.min(t1, t2))
      far = Math.min(far, Math.max(t1, t2))
      if (far < near) return undefined
    }
    return near
  }

  /** Whether, past a wall `hit` metres off along (dx, dz) whose top is at `top`, the ground rises over the line from the eye to that top. */
  private static risesOver(groundY: (x: number, z: number) => number, dx: number, dz: number, eyeY: number, hit: number, top: number, maxM: number): boolean {
    const slope = (top - eyeY) / hit
    for (let distance = hit + RoadsSeen.STEP_M; distance <= maxM; distance += RoadsSeen.STEP_M) {
      if (groundY(dx * distance, dz * distance) > eyeY + slope * distance) return true
    }
    return false
  }
}
