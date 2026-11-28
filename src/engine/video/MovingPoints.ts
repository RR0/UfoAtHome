/**
 * One frame of a video as its brightness alone, a byte per pixel (the luma a decoder gives first, or a grey computed from colour): what
 * every measure of a video is taken on.
 */
export interface LumaFrame {
  width: number
  height: number
  data: Uint8Array
}

/** A point found in a frame: where its brightest pixel is, how bright, how many pixels stand out round it, and against what. */
export interface FoundPoint {
  x: number
  y: number
  /** Its brightest pixel, 0 to 255: 255 is a core the recording clipped. */
  peak: number
  /** The pixels within 7 of it that stand more than `standOut` over its background (see MovingPointsOptions). */
  area: number
  /** The median of a ring 10 pixels round it: what it stands out from. */
  background: number
  /**
   * Its light: the sum, over a disc of `APERTURE_RADIUS` round it, of what each pixel stands over the background (aperture photometry).
   * What a clipped core still measures, since the pixels round it are not clipped: the brightness whose beat a flapping wing makes.
   */
  flux: number
}

export interface MovingPointsOptions {
  /** By how much a point's peak stands over its background, 0 to 255 (45 when absent). */
  contrast?: number
  /** Whether what is looked for is lighter than its background ("light", a hot point on white-hot, a cold one on black-hot) or darker. */
  polarity?: "light" | "dark"
  /** The most pixels a point may cover, above which it is a surface rather than a point (80 when absent). */
  maxArea?: number
  /** By how much the same place must have changed since the earlier frame for the point to count as moving (25 when absent). */
  moved?: number
}

/**
 * Finds the points that move in a frame: small spots that stand out from what is round them, at a place that was not as bright a few frames
 * before. What a video of an unidentified thing shows of it, most of the time: a spot a few pixels across, crossing a sky, a sea, a scene the
 * camera holds or follows. The test against the earlier frame is what leaves out what the display draws over the picture and never moves
 * (a reticle, the letters of a compass, a date), and what is fixed in the scene while the camera holds it.
 *
 * Pure and synchronous, on brightness alone: run off the page's thread (see VideoAnalysisWorker).
 */
export class MovingPoints {
  /** How far round a candidate the local maximum is checked, pixels. */
  static readonly PEAK_RADIUS = 3
  /** The radius of the ring the background is read on, pixels. */
  static readonly RING_RADIUS = 10
  /** The radius at which a point has fallen off, pixels: a spot of a few pixels has; a surface's corner has not. */
  static readonly FALL_OFF_RADIUS = 5
  /** The radius of the disc a point's light is summed over, pixels (see FoundPoint.flux). */
  static readonly APERTURE_RADIUS = 4
  /** How far round a point its area is counted, pixels. */
  static readonly AREA_RADIUS = 7
  /** How much over the background a pixel must be to count in a point's area. */
  static readonly STAND_OUT = 60

  /**
   * The moving points of `frame`, against `earlier` (a frame a few before it: three, at thirty frames a second) when there is one; every
   * point that stands out otherwise. Ring pixels at exactly zero are taken as a redaction box (a released video's black rectangles), and a
   * point beside one is left out: its ring would read the box as its background.
   */
  static find(frame: LumaFrame, earlier?: LumaFrame, options: MovingPointsOptions = {}): FoundPoint[] {
    const { width: w, height: h } = frame
    const contrast = options.contrast ?? 45
    const maxArea = options.maxArea ?? 80
    const moved = options.moved ?? 25
    const sign = options.polarity === "dark" ? -1 : 1
    const at = (x: number, y: number) => sign > 0 ? frame.data[y * w + x] : 255 - frame.data[y * w + x]
    const margin = MovingPoints.RING_RADIUS + MovingPoints.PEAK_RADIUS + 2
    const ringX: number[] = []
    const ringY: number[] = []
    for (let a = 0; a < 24; a++) {
      const t = a / 24 * 2 * Math.PI
      ringX.push(Math.round(MovingPoints.RING_RADIUS * Math.cos(t)))
      ringY.push(Math.round(MovingPoints.RING_RADIUS * Math.sin(t)))
    }
    const fallX = ringX.map(x => Math.round(x * MovingPoints.FALL_OFF_RADIUS / MovingPoints.RING_RADIUS))
    const fallY = ringY.map(y => Math.round(y * MovingPoints.FALL_OFF_RADIUS / MovingPoints.RING_RADIUS))
    const ring = new Array<number>(24)
    const found: FoundPoint[] = []
    for (let y = margin; y < h - margin; y++) {
      for (let x = margin; x < w - margin; x++) {
        const v = at(x, y)
        if (v < contrast) continue
        let isMax = true
        for (let dy = -MovingPoints.PEAK_RADIUS; dy <= MovingPoints.PEAK_RADIUS && isMax; dy++) {
          for (let dx = -MovingPoints.PEAK_RADIUS; dx <= MovingPoints.PEAK_RADIUS; dx++) {
            const o = at(x + dx, y + dy)
            // One maximum per plateau (a clipped core is several pixels at 255): its first pixel in reading order.
            if (o > v || (o === v && (dy < 0 || (dy === 0 && dx < 0)))) {
              isMax = false
              break
            }
          }
        }
        if (!isMax) continue
        // A clipped core is a plateau: the point is its middle, which the tests below are made round.
        let sx = 0, sy = 0, n = 0
        for (let dy = 0; dy <= MovingPoints.PEAK_RADIUS; dy++) {
          for (let dx = -MovingPoints.PEAK_RADIUS; dx <= MovingPoints.PEAK_RADIUS; dx++) {
            if (at(x + dx, y + dy) === v) {
              sx += dx
              sy += dy
              n++
            }
          }
        }
        const px = x + Math.round(sx / n)
        const py = y + Math.round(sy / n)
        let zero = 0
        for (let a = 0; a < 24; a++) {
          const raw = frame.data[(py + ringY[a]) * w + px + ringX[a]]
          if (raw === 0) zero++
          ring[a] = sign > 0 ? raw : 255 - raw
        }
        if (zero > 2) continue
        ring.sort((a, b) => a - b)
        const background = ring[12]
        if (v - background < contrast) continue
        // Fallen off within a few pixels everywhere round it: a point, not the corner of something larger.
        let fallen = true
        for (let a = 0; a < 24 && fallen; a++) if (at(px + fallX[a], py + fallY[a]) > v - contrast / 2) fallen = false
        if (!fallen) continue
        let area = 0
        for (let dy = -MovingPoints.AREA_RADIUS; dy <= MovingPoints.AREA_RADIUS; dy++) {
          for (let dx = -MovingPoints.AREA_RADIUS; dx <= MovingPoints.AREA_RADIUS; dx++) {
            if (at(px + dx, py + dy) - background > MovingPoints.STAND_OUT) area++
          }
        }
        if (area > maxArea) continue
        let flux = 0
        const aperture = MovingPoints.APERTURE_RADIUS
        for (let dy = -aperture; dy <= aperture; dy++) {
          for (let dx = -aperture; dx <= aperture; dx++) if (dx * dx + dy * dy <= aperture * aperture) flux += at(px + dx, py + dy) - background
        }
        if (earlier) {
          const before = sign > 0 ? earlier.data[py * w + px] : 255 - earlier.data[py * w + px]
          if (v - before <= moved) continue
        }
        found.push({ x: px, y: py, peak: frame.data[py * w + px], area, background: sign > 0 ? background : 255 - background, flux })
      }
    }
    return found
  }
}
