import { ALL_FORMATS, BlobSource, Input, VideoSampleSink, type VideoSample } from "mediabunny"
import { HeldBackground } from "../../engine/video/HeldBackground.js"
import { MovingPoints, type FoundPoint, type LumaFrame, type MovingPointsOptions } from "../../engine/video/MovingPoints.js"

/** What the page asks of the worker: the moving points of every frame of a stretch of a video. */
export interface VideoAnalysisRequest {
  kind: "analyse"
  file: Blob
  /** The stretch, seconds from the video's start; its end when `toS` is absent. */
  fromS: number
  toS?: number
  options?: MovingPointsOptions
  /** Whether the camera holds a scene, which is then taken away from each frame before the points are looked for (see HeldBackground). */
  heldBackground?: boolean
}

/** What the worker answers, as it goes. */
export type VideoAnalysisMessage =
  | { kind: "meta", width: number, height: number, frameRate: number, durationS: number }
  | { kind: "frame", index: number, t: number, points: FoundPoint[] }
  | { kind: "done", frames: number }
  | { kind: "error", message: string }

/** How many frames before a frame its points are tested against for having moved (see MovingPoints.find): a tenth of a second at 30/s. */
const EARLIER = 3
/** How long before the stretch the held background is built from, seconds: a second, about what it averages (see HeldBackground.RATE). */
const WARM_UP_S = 1
/** How far a point stands over what is left once the held scene is taken away: less than over a scene, which a point's own ring reads. */
const HELD_CONTRAST = 20

/**
 * The luma of a decoded frame, a byte per pixel at full range: the first plane of a YUV frame as the decoder gives it (brought from the
 * 16–235 of a "limited range" video to 0–255, as a display shows it), or a grey from the colours of an RGB one (Rec. 709 weights).
 */
async function lumaOf(sample: VideoSample): Promise<LumaFrame> {
  const width = sample.codedWidth
  const height = sample.codedHeight
  const buffer = new Uint8Array(sample.allocationSize())
  const layout = await sample.copyTo(buffer)
  const data = new Uint8Array(width * height)
  const format = sample.format ?? "I420"
  if (format.startsWith("RGB") || format.startsWith("BGR")) {
    const { offset, stride } = layout[0]
    const red = format.startsWith("RGB") ? 0 : 2
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = offset + y * stride + x * 4
      data[y * width + x] = Math.round(0.2126 * buffer[i + red] + 0.7152 * buffer[i + 1] + 0.0722 * buffer[i + 2 - red])
    }
  } else {
    const { offset, stride } = layout[0]
    const limited = sample.colorSpace.fullRange !== true
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const v = buffer[offset + y * stride + x]
      data[y * width + x] = limited ? Math.max(0, Math.min(255, Math.round((v - 16) * 255 / 219))) : v
    }
  }
  return { width, height, data }
}

/**
 * Reads a video frame by frame off the page's thread, exactly as it was encoded (WebCodecs, through mediabunny), and finds the points that
 * move in each frame of a stretch of it (see MovingPoints). Loaded only when a video is analysed (see VideoAnalysis), mediabunny with it.
 */
async function analyse(request: VideoAnalysisRequest, post: (message: VideoAnalysisMessage) => void): Promise<void> {
  const input = new Input({ source: new BlobSource(request.file), formats: ALL_FORMATS })
  const track = await input.getPrimaryVideoTrack()
  if (!track) throw new Error("no video track")
  const durationS = await input.computeDuration()
  const stats = await track.computePacketStats(100)
  post({ kind: "meta", width: track.displayWidth, height: track.displayHeight, frameRate: stats.averagePacketRate, durationS })
  const earlier: LumaFrame[] = []
  let index = 0
  const background = request.heldBackground ? new HeldBackground() : undefined
  const startS = background ? Math.max(0, request.fromS - WARM_UP_S) : request.fromS
  for await (const sample of new VideoSampleSink(track).samples(startS, request.toS ?? durationS)) {
    try {
      const luma = await lumaOf(sample)
      if (background) {
        const residual = background.update(luma)
        // What the background leaves of the scene (its sharpest edges, lined up to the whole pixel only) stays where the scene is, frame after
        // frame: tested against the residual of a few frames before, as a raw frame is, it is left out, and what crosses is not.
        const before = earlier.length >= EARLIER ? earlier[earlier.length - EARLIER] : undefined
        earlier.push(residual)
        if (earlier.length > EARLIER) earlier.shift()
        // Before the stretch, only built from.
        if (sample.timestamp < request.fromS - 1e-6) continue
        const points = MovingPoints.find(residual, before, { contrast: HELD_CONTRAST, moved: HELD_CONTRAST * 0.75, ...request.options })
        post({ kind: "frame", index, t: sample.timestamp, points })
        index++
        continue
      }
      const points = MovingPoints.find(luma, earlier.length >= EARLIER ? earlier[earlier.length - EARLIER] : undefined, request.options)
      post({ kind: "frame", index, t: sample.timestamp, points })
      earlier.push(luma)
      if (earlier.length > EARLIER) earlier.shift()
      index++
    } finally {
      sample.close()
    }
  }
  post({ kind: "done", frames: index })
}

const scope = globalThis as unknown as { onmessage: ((event: MessageEvent<VideoAnalysisRequest>) => void) | null, postMessage(message: VideoAnalysisMessage): void }
scope.onmessage = event => {
  analyse(event.data, message => scope.postMessage(message)).catch((error: unknown) => scope.postMessage({ kind: "error", message: String(error) }))
}
