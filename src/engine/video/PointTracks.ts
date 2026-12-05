import type { FoundPoint } from "./MovingPoints.js"

/** The moving points of one frame (see MovingPoints), where tracks are made from. */
export interface PointsFrame {
  index: number
  /** Seconds from the video's start. */
  t: number
  points: readonly FoundPoint[]
}

/** Where a track's object is in one frame: seen there, or, while it is hidden in another or lost a few frames, where it was expected. */
export interface TrackSample {
  index: number
  t: number
  x: number
  y: number
  /** The point seen, absent when the object was only expected there. */
  point?: FoundPoint
}

/** One object followed from frame to frame: its letter (A, B…, longest first) and where it was in each frame it lasted. */
export interface PointTrack {
  label: string
  samples: TrackSample[]
  /** How many of its frames saw it (the others only expected it). */
  seen: number
}

export interface PointTracksOptions {
  /** How many objects are looked for: the tracks kept are that many, the longest. Every track that lasts when absent. */
  objects?: number
  /** How far from where it was expected a point may be and still be the object's, pixels (12 when absent). */
  gatePx?: number
  /** How many frames in a row an object may go unseen (hidden in another, merged with it, lost in the noise) before its track ends (8). */
  maxMissed?: number
  /** The fewest frames a track must have seen its object in to be kept (10 when absent): a glyph caught once or twice is not an object. */
  minSeen?: number
}

interface OpenTrack {
  samples: TrackSample[]
  seen: number
  missed: number
  vx: number
  vy: number
}

/**
 * Follows the moving points of a video from frame to frame into tracks, one per object, as the mcDonald UAP Toolkit's "Follow" does.
 *
 * Each object is expected where its last two sightings say it is going (a constant velocity, which a camera turning to follow a group
 * keeps them near), and the points of each frame are given to the objects by the assignment that puts them, in all, the least far from
 * where each was expected (Kuhn's Hungarian method), within a gate. A point no object takes starts a track of its own; an object no point
 * comes to is carried on where it was expected, for a few frames at most: two birds that cross merge into one spot for a frame or two, and
 * part again. Tracks too short to be an object are dropped, and of the rest, when the number of objects looked for is known, that many are
 * kept, the longest.
 */
export class PointTracks {
  /** The fewest frames a track must have seen its object in to be kept, when nothing else is said (see PointTracksOptions.minSeen). */
  static readonly DEFAULT_MIN_SEEN = 10

  static follow(frames: readonly PointsFrame[], options: PointTracksOptions = {}): PointTrack[] {
    const gate = options.gatePx ?? 12
    const maxMissed = options.maxMissed ?? 8
    const minSeen = options.minSeen ?? PointTracks.DEFAULT_MIN_SEEN
    const open: OpenTrack[] = []
    const closed: OpenTrack[] = []
    for (const frame of frames) {
      const expected = open.map(track => {
        const last = track.samples[track.samples.length - 1]
        return { x: last.x + track.vx, y: last.y + track.vy }
      })
      const cost = expected.map(e => frame.points.map(p => {
        const d = Math.hypot(p.x - e.x, p.y - e.y)
        return d <= gate ? d : Infinity
      }))
      const assigned = PointTracks.assign(cost, frame.points.length)
      const taken = new Set<number>()
      for (let i = open.length - 1; i >= 0; i--) {
        const track = open[i]
        const j = assigned[i]
        if (j >= 0) {
          const point = frame.points[j]
          taken.add(j)
          // The velocity from this sighting and the last one seen, smoothed a little against the noise of a few pixels' position.
          const seenBefore = [...track.samples].reverse().find(sample => sample.point)
          if (seenBefore) {
            const span = Math.max(1, frame.index - seenBefore.index)
            track.vx = 0.5 * track.vx + 0.5 * (point.x - seenBefore.x) / span
            track.vy = 0.5 * track.vy + 0.5 * (point.y - seenBefore.y) / span
          }
          track.samples.push({ index: frame.index, t: frame.t, x: point.x, y: point.y, point })
          track.seen++
          track.missed = 0
        } else if (++track.missed > maxMissed) {
          // Its last expected positions are not kept: it was not seen there.
          track.samples.splice(track.samples.length - (track.missed - 1))
          closed.push(track)
          open.splice(i, 1)
        } else {
          track.samples.push({ index: frame.index, t: frame.t, x: expected[i].x, y: expected[i].y })
        }
      }
      frame.points.forEach((point, j) => {
        if (!taken.has(j)) open.push({ samples: [{ index: frame.index, t: frame.t, x: point.x, y: point.y, point }], seen: 1, missed: 0, vx: 0, vy: 0 })
      })
    }
    for (const track of open) {
      if (track.missed > 0) track.samples.splice(track.samples.length - track.missed)
      closed.push(track)
    }
    let kept = closed.filter(track => track.seen >= minSeen).sort((a, b) => b.seen - a.seen)
    if (options.objects !== undefined) kept = kept.slice(0, options.objects)
    // Lettered in the order they are first seen, then left to right: the way an account names them.
    kept.sort((a, b) => a.samples[0].index - b.samples[0].index || a.samples[0].x - b.samples[0].x)
    return kept.map((track, k) => ({ label: PointTracks.letter(k), samples: track.samples, seen: track.seen }))
  }

  /** A, B… Z, AA, AB…: the letters objects are named by. */
  static letter(k: number): string {
    let label = ""
    let n = k
    do {
      label = String.fromCharCode(65 + (n % 26)) + label
      n = Math.floor(n / 26) - 1
    } while (n >= 0)
    return label
  }

  /**
   * The assignment of rows (objects) to columns (points) of least total cost, each row to one column at most, by Kuhn's Hungarian method on
   * the square matrix padded with a cost no real pair reaches; a row whose cost to its column is not finite is left without one (-1).
   */
  static assign(cost: number[][], columns: number): number[] {
    const rows = cost.length
    if (rows === 0 || columns === 0) return new Array(rows).fill(-1)
    const n = Math.max(rows, columns)
    const big = 1e6
    const a = (i: number, j: number) => i < rows && j < columns && Number.isFinite(cost[i][j]) ? cost[i][j] : big
    const u = new Array(n + 1).fill(0)
    const v = new Array(n + 1).fill(0)
    const p = new Array(n + 1).fill(0)
    const way = new Array(n + 1).fill(0)
    for (let i = 1; i <= n; i++) {
      p[0] = i
      let j0 = 0
      const minv = new Array(n + 1).fill(Infinity)
      const used = new Array(n + 1).fill(false)
      do {
        used[j0] = true
        const i0 = p[j0]
        let delta = Infinity
        let j1 = 0
        for (let j = 1; j <= n; j++) {
          if (used[j]) continue
          const cur = a(i0 - 1, j - 1) - u[i0] - v[j]
          if (cur < minv[j]) {
            minv[j] = cur
            way[j] = j0
          }
          if (minv[j] < delta) {
            delta = minv[j]
            j1 = j
          }
        }
        for (let j = 0; j <= n; j++) {
          if (used[j]) {
            u[p[j]] += delta
            v[j] -= delta
          } else minv[j] -= delta
        }
        j0 = j1
      } while (p[j0] !== 0)
      do {
        const j1 = way[j0]
        p[j0] = p[j1]
        j0 = j1
      } while (j0)
    }
    const result = new Array(rows).fill(-1)
    for (let j = 1; j <= n; j++) {
      const i = p[j] - 1
      if (i >= 0 && i < rows && j - 1 < columns && Number.isFinite(cost[i][j - 1])) result[i] = j - 1
    }
    return result
  }
}
