import { Kinematics, type WorldInputs, type WorldResult } from "./Kinematics.js"
import type { MovingPointsOptions } from "./MovingPoints.js"
import type { PointTrack } from "./PointTracks.js"
import type { TrackMeasure } from "./TrackMeasures.js"

/** What was analysed: the video, the stretch read, and how. */
export interface VideoAnalysisSettings {
  video: { name: string, width: number, height: number, frameRate: number, durationS: number }
  fromS: number
  toS: number
  options: MovingPointsOptions
  /** Whether the scene the camera held was taken away before the points were looked for (see HeldBackground). */
  heldBackground?: boolean
  /** How many objects were looked for, when said. */
  objects?: number
  /** The shortest an object was seen, in seconds, for its track to be kept, when said (see PointTracksOptions.minSeen). */
  minSeenS?: number
  /** When it was analysed, an ISO date-time. */
  analysedAt: string
  /** The version of UfoAtHome that analysed it. */
  software: string
}

/** One object of the report: what was measured of it, and its track frame by frame. */
export interface ReportObject extends TrackMeasure {
  /** The frames it lasted in: the second of the file, where it was (pixels, from the top-left), and whether it was seen or only expected. */
  track: { t: number, x: number, y: number, seen: boolean }[]
}

/**
 * The analysis of a video as data: what was read and how, each object followed with what was measured of it and its track, and, for what is
 * known of the camera and the scene, the objects in the world. What anyone can read back and check without UfoAtHome, and what the HTML
 * report is drawn from (see VideoAnalysisReportHtml): `format` names it, `version` its shape.
 */
export interface VideoAnalysisReportData {
  format: "ufoathome-video-analysis"
  version: 1
  settings: VideoAnalysisSettings
  frames: number
  objects: ReportObject[]
  world?: { inputs: WorldInputs, result: WorldResult }
}

export class VideoAnalysisReport {
  static of(settings: VideoAnalysisSettings, frames: number, tracks: readonly PointTrack[], measures: readonly TrackMeasure[],
            inputs?: WorldInputs): VideoAnalysisReportData {
    const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits
    const objects = measures.map(measure => {
      const track = tracks.find(candidate => candidate.label === measure.label)
      return {
        ...measure,
        track: (track?.samples ?? []).map(sample => ({ t: round(sample.t, 4), x: round(sample.x, 2), y: round(sample.y, 2), seen: sample.point !== undefined }))
      }
    })
    const known = inputs && (inputs.fieldDeg || inputs.reference || inputs.camera)
    return {
      format: "ufoathome-video-analysis",
      version: 1,
      settings,
      frames,
      objects,
      ...(known ? { world: { inputs, result: Kinematics.world(measures, inputs, settings.video.width) } } : {})
    }
  }
}
