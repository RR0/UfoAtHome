import type { FoundPoint, MovingPointsOptions } from "../../engine/video/MovingPoints.js"
import type { VideoAnalysisMessage, VideoAnalysisRequest } from "./VideoAnalysisWorker.js"
import AnalysisWorker from "./VideoAnalysisWorker.ts?worker"

/** What is known of a video once its analysis has started. */
export interface VideoMeta {
  width: number
  height: number
  frameRate: number
  durationS: number
}

/** The moving points of one frame (see MovingPoints). */
export interface AnalysedFrame {
  index: number
  /** Seconds from the video's start. */
  t: number
  points: FoundPoint[]
}

/**
 * The analysis of a video, run in a worker of its own (see VideoAnalysisWorker), fetched the first time one is asked for: the frames come
 * back as they are read, so that a page shows them as they arrive. One at a time per instance; a new one stops the one under way.
 */
export class VideoAnalysis {
  private worker?: Worker

  /**
   * Reads the stretch `fromS` to `toS` of `file` and calls `onFrame` for each frame, `onMeta` first, and resolves with every frame once the
   * stretch is read.
   */
  run(file: Blob, fromS: number, toS: number | undefined, options: MovingPointsOptions, heldBackground: boolean,
      onMeta: (meta: VideoMeta) => void, onFrame: (frame: AnalysedFrame) => void): Promise<AnalysedFrame[]> {
    this.stop()
    const worker = this.worker = new AnalysisWorker()
    const frames: AnalysedFrame[] = []
    return new Promise((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<VideoAnalysisMessage>) => {
        const message = event.data
        if (message.kind === "meta") onMeta(message)
        else if (message.kind === "frame") {
          frames.push(message)
          onFrame(message)
        } else if (message.kind === "done") {
          this.stop()
          resolve(frames)
        } else {
          this.stop()
          reject(new Error(message.message))
        }
      }
      worker.onerror = event => {
        this.stop()
        reject(new Error(event.message))
      }
      const request: VideoAnalysisRequest = { kind: "analyse", file, fromS, toS, options, heldBackground }
      worker.postMessage(request)
    })
  }

  /** Stops the analysis under way, if any. */
  stop(): void {
    this.worker?.terminate()
    this.worker = undefined
  }
}
