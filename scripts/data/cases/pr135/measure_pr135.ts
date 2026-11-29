/**
 * Measures, on the DOW-UAP-PR135 video, what build_pr135.ts needs of its tracking phase (after the island has left the frame, 0:11 to
 * 0:48), and writes it to pr135-tracking-analysis.json beside this script:
 *
 * - the angle of the display's north pointer about the boresight, every tenth of a second from 9 s: the turret's azimuth turns as it does
 *   (Haqq-Misra et al. 2026 read it the same way). The pointer is a white "N" with a black outline that the display draws at a fixed radius
 *   from the reticle; it is found once by its contrast on that circle, then followed by matching its own picture;
 * - the six objects, found and followed exactly as the browser's video analysis does (MovingPoints on the frame less the held scene,
 *   PointTracks, TrackMeasures), from 12 s, when the turret has found the group again, to 48 s, when the display changes mode.
 *
 *     npx tsx scripts/data/cases/pr135/measure_pr135.ts path/to/DOW-UAP-PR135.mp4
 *
 * The video is DVIDS 1023397 (public domain); it is not kept in the repository, only what is measured on it.
 */
import { spawn } from "node:child_process"
import { writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { HeldBackground } from "../../../../src/engine/video/HeldBackground.js"
import { MovingPoints, type LumaFrame } from "../../../../src/engine/video/MovingPoints.js"
import { PointTracks, type PointsFrame } from "../../../../src/engine/video/PointTracks.js"
import { TrackMeasures } from "../../../../src/engine/video/TrackMeasures.js"

const here = path.dirname(fileURLToPath(import.meta.url))
const video = process.argv[2]
if (!video) throw new Error("usage: measure_pr135.ts <video.mp4>")

const WIDTH = 1280
const HEIGHT = 720
const FRAME_RATE = 30000 / 1001
const FROM_S = 9
const TO_S = 48
/** When the objects are looked for: the turret has found the group again (0:12.6), and the held scene has had a second to build. */
const OBJECTS_FROM_S = 12
const WARM_UP_S = 1
/** The reticle's centre, where the boresight is: the middle of the frame. */
const RETICLE = { x: WIDTH / 2, y: HEIGHT / 2 }
/** How far from where it was seen the pointer is looked for at first, pixels. */
const POINTER_BAND = 8
/** The pointer's picture, pixels each way from its centre, and how far it is looked for from where it was in the frame before. */
const HALF = { x: 7, y: 8 }
const SEARCH_PX = 4
/**
 * The slew from the island to the group (0:10.4 to 0:11.5): the base of the tower, at its pixel of the island phase (see build_pr135's
 * TOWER_PX), followed by matching its picture from frame to frame while it is in the frame, so that what the turret turned by while the
 * island could still be seen is measured.
 */
const SLEW = { fromS: 10, toS: 12, base: { x: 505, y: 345 }, half: { x: 24, y: 24 }, searchPx: 16 }
/** As the browser's analysis (see VideoAnalysisWorker): how far back a point is tested for having moved, and the contrast over the held scene. */
const EARLIER = 3
const HELD_CONTRAST = 20

/**
 * Where the pointer is on the first frame, read off it by eye (up and right of the reticle, north being some 41° clockwise of the frame's
 * up): the redaction boxes' edges on the same circle stand out as much as the letter does, and are not looked at.
 */
const POINTER_SEEN = { x: 768, y: 210 }

/** The pointer's centre, found once near where it was seen: the brightest glyph-sized spot with a dark rim (white letter, black outline). */
function findPointer(frame: LumaFrame): { x: number, y: number } {
  const { data } = frame
  let best = { x: 0, y: 0, score: -Infinity }
  for (let y = POINTER_SEEN.y - POINTER_BAND; y <= POINTER_SEEN.y + POINTER_BAND; y++) {
    for (let x = POINTER_SEEN.x - POINTER_BAND; x <= POINTER_SEEN.x + POINTER_BAND; x++) {
      let inner = 0, rim = 0, n = 0, m = 0
      for (let dy = -HALF.y; dy <= HALF.y; dy++) for (let dx = -HALF.x; dx <= HALF.x; dx++) {
        const v = data[(y + dy) * WIDTH + x + dx]
        if (Math.abs(dx) < HALF.x - 1 && Math.abs(dy) < HALF.y - 1) { inner = Math.max(inner, v); n++ } else { rim += v; m++ }
      }
      const score = inner - rim / m
      if (score > best.score) best = { x, y, score }
    }
  }
  return best
}

/** The picture of the pointer about (x, y), as numbers. */
function patch(frame: LumaFrame, x: number, y: number, half = HALF): Float32Array {
  const out = new Float32Array((2 * half.x + 1) * (2 * half.y + 1))
  let i = 0
  for (let dy = -half.y; dy <= half.y; dy++) for (let dx = -half.x; dx <= half.x; dx++) {
    const yy = Math.max(0, Math.min(HEIGHT - 1, y + dy)), xx = Math.max(0, Math.min(WIDTH - 1, x + dx))
    out[i++] = frame.data[yy * WIDTH + xx]
  }
  return out
}

/** The normalised correlation of two pictures of the same size. */
function correlation(a: Float32Array, b: Float32Array): number {
  let ma = 0, mb = 0
  for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i] }
  ma /= a.length
  mb /= b.length
  let s = 0, sa = 0, sb = 0
  for (let i = 0; i < a.length; i++) {
    const u = a[i] - ma, v = b[i] - mb
    s += u * v
    sa += u * u
    sb += v * v
  }
  return s / Math.sqrt(sa * sb + 1e-9)
}

/** Where the pointer's picture best matches near (x, y), to a tenth of a pixel (a parabola through the best whole pixel and its neighbours). */
function follow(frame: LumaFrame, template: Float32Array, x0: number, y0: number, half = HALF, search = SEARCH_PX): { x: number, y: number, match: number } {
  const scores = new Map<string, number>()
  let best = { x: x0, y: y0, c: -Infinity }
  for (let y = y0 - search; y <= y0 + search; y++) for (let x = x0 - search; x <= x0 + search; x++) {
    const c = correlation(template, patch(frame, x, y, half))
    scores.set(`${x},${y}`, c)
    if (c > best.c) best = { x, y, c }
  }
  const at = (x: number, y: number) => scores.get(`${x},${y}`) ?? correlation(template, patch(frame, x, y, half))
  const vertex = (l: number, c: number, r: number) => { const d = l - 2 * c + r; return d < 0 ? Math.max(-0.5, Math.min(0.5, (l - r) / (2 * d))) : 0 }
  return {
    x: best.x + vertex(at(best.x - 1, best.y), best.c, at(best.x + 1, best.y)),
    y: best.y + vertex(at(best.x, best.y - 1), best.c, at(best.x, best.y + 1)),
    match: best.c
  }
}

async function main() {
  const ffmpeg = spawn("ffmpeg", ["-loglevel", "error", "-ss", String(FROM_S), "-to", String(TO_S), "-i", video, "-vf", `scale=${WIDTH}:${HEIGHT}`, "-pix_fmt", "gray", "-f", "rawvideo", "-"])
  const size = WIDTH * HEIGHT
  let pending = Buffer.alloc(0)
  let index = 0
  let template: Float32Array | undefined
  let at = { x: 0, y: 0 }
  const pointer: [number, number, number][] = []
  const background = new HeldBackground()
  const earlier: LumaFrame[] = []
  const frames: PointsFrame[] = []
  const slew: [number, number, number, number][] = []
  let tower: { template: Float32Array, x: number, y: number, vx: number, vy: number, x0: number, y0: number, lost: boolean } | undefined
  const handle = (frame: LumaFrame) => {
    const t = FROM_S + index / FRAME_RATE
    index++
    if (!template) {
      at = findPointer(frame)
      template = patch(frame, at.x, at.y)
    }
    const found = follow(frame, template, Math.round(at.x), Math.round(at.y))
    if (found.match > 0.6) at = found
    if (pointer.length === 0 || t - pointer[pointer.length - 1][0] >= 0.1 - 1e-6) {
      // Clockwise from the frame's up, about the boresight: where north is on the picture, so that the line of sight's azimuth is 360° less it.
      const angle = (Math.atan2(at.x - RETICLE.x, RETICLE.y - at.y) * 180 / Math.PI + 360) % 360
      pointer.push([Math.round(t * 1000) / 1000, Math.round(angle * 1000) / 1000, Math.round(found.match * 100) / 100])
    }
    if (t >= SLEW.fromS && t <= SLEW.toS) {
      if (!tower) {
        tower = { template: patch(frame, SLEW.base.x, SLEW.base.y, SLEW.half), x: SLEW.base.x, y: SLEW.base.y, vx: 0, vy: 0, x0: SLEW.base.x, y0: SLEW.base.y, lost: false }
      } else if (!tower.lost) {
        // Looked for where its last two frames say it is going, with its picture of 10 s: a picture taken again at each frame drifts onto
        // what is fixed in the camera (its pattern of columns) once the island moves fast, and stops there.
        const predicted = { x: tower.x + tower.vx, y: tower.y + tower.vy }
        const seen = follow(frame, tower.template, Math.round(predicted.x), Math.round(predicted.y), SLEW.half, SLEW.searchPx)
        // Lost once its picture no longer matches, or once it is half out of the frame's top.
        if (seen.match < 0.5 || seen.y < SLEW.half.y) tower.lost = true
        else {
          tower.vx = seen.x - tower.x
          tower.vy = seen.y - tower.y
          tower.x = seen.x
          tower.y = seen.y
          slew.push([Math.round(t * 1e4) / 1e4, Math.round((seen.x - tower.x0) * 10) / 10, Math.round((seen.y - tower.y0) * 10) / 10, Math.round(seen.match * 100) / 100])
        }
      }
    }
    if (t < OBJECTS_FROM_S - WARM_UP_S) return
    const residual = background.update(frame)
    const before = earlier.length >= EARLIER ? earlier[earlier.length - EARLIER] : undefined
    earlier.push(residual)
    if (earlier.length > EARLIER) earlier.shift()
    if (t < OBJECTS_FROM_S) return
    const points = MovingPoints.find(residual, before, { contrast: HELD_CONTRAST, moved: HELD_CONTRAST * 0.75, polarity: "light" })
    frames.push({ index: frames.length, t, points })
  }
  for await (const chunk of ffmpeg.stdout) {
    pending = Buffer.concat([pending, chunk as Buffer])
    while (pending.length >= size) {
      handle({ width: WIDTH, height: HEIGHT, data: new Uint8Array(pending.subarray(0, size)) })
      pending = pending.subarray(size)
    }
  }
  const tracks = PointTracks.follow(frames, { objects: 6 })
  const measures = TrackMeasures.of(tracks, FRAME_RATE)
  const objects = measures.map(measure => {
    const track = tracks.find(candidate => candidate.label === measure.label)!
    return {
      label: measure.label, frames: measure.frames, cleanShare: measure.cleanShare, rate: measure.rate,
      ...(measure.sizePx !== undefined ? { sizePx: measure.sizePx } : {}),
      ...(measure.brightness ? { beatHz: measure.brightness.hz } : {}),
      track: track.samples.filter(sample => sample.point).map(sample => [Math.round(sample.t * 1e4) / 1e4, Math.round(sample.x * 10) / 10, Math.round(sample.y * 10) / 10])
    }
  })
  writeFileSync(path.join(here, "pr135-tracking-analysis.json"), JSON.stringify({
    format: "ufoathome-video-analysis",
    version: 1,
    note: "Measured by measure_pr135.ts on DOW-UAP-PR135 (DVIDS 1023397): the tower's base followed through the slew from the island ([t, dx, dy, match], pixels from where it was at 10 s), the north pointer's angle about the boresight (clockwise from the frame's up, degrees, with how well its picture matched) every tenth of a second from 9 s, and the six objects of the tracking phase from 12 to 48 s, found and followed as the browser's video analysis does (the held scene taken away), each with the frames it was seen in as [t, x, y].",
    settings: { video: { name: "DOW-UAP-PR135.mp4", width: WIDTH, height: HEIGHT, frameRate: FRAME_RATE }, fromS: OBJECTS_FROM_S, toS: TO_S, options: { polarity: "light" }, heldBackground: true, objects: 6 },
    pointer,
    slew,
    frames: frames.length,
    objects
  }) + "\n")
  console.log(`slew: the tower's base followed ${slew.length} frames, to ${JSON.stringify(slew[slew.length - 1])}`)
  console.log(`pointer: ${pointer.length} samples, ${pointer[0][1]}° at ${pointer[0][0]} s to ${pointer[pointer.length - 1][1]}° at ${pointer[pointer.length - 1][0]} s`)
  for (const o of objects) console.log(`${o.label}: ${o.frames} frames, clean ${o.cleanShare}, size ${o.sizePx ?? "-"} px, beat ${"beatHz" in o ? (o.beatHz as number).toFixed(2) : "-"} Hz, seen ${o.track[0]?.[0]}–${o.track[o.track.length - 1]?.[0]} s`)
}

main()
