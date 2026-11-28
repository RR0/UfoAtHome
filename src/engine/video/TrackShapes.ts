import type { SceneReference } from "../model/Reference.js"
import { PictureRegistration } from "../reference/PictureRegistration.js"
import { ReferenceTimeline } from "../reference/ReferenceTimeline.js"
import type { ShapeAim } from "../shape/Shape.js"
import type { PointTrack } from "./PointTracks.js"
import type { TrackMeasure } from "./TrackMeasures.js"

/** One instant of an object followed in a video, as the account states a shape: where it was in the sky, and how wide. */
export interface TrackShapeKey {
  /** The instant of the recording, ms. */
  t: number
  aim: ShapeAim
  angular: { widthDeg: number, heightDeg: number }
}

/** An object followed in a video, as a shape of the account: its letter, and where it was at each instant sampled. */
export interface TrackShape {
  label: string
  keys: TrackShapeKey[]
}

/**
 * The objects followed in a video (see PointTracks), as the shapes of the account it records: each pixel turned into the direction it names
 * from where the camera was pointed at that instant (the video's registration, see ReferenceTimeline.registrationAt), each frame of the file
 * into the instant of the recording it shows (the inverse of ReferenceTimeline.mediaSecondsAt), each size into an angle.
 *
 * What makes the video a measurement of the account rather than a picture beside it: the directions are what the camera saw, as far as its
 * registration is right, and a reading is then confronted with them as with any other shape.
 */
export class TrackShapes {
  /** How often an object's direction is sampled into a keyframe, ms of the recording (a tenth of a second when not said). */
  static readonly EVERY_MS = 100

  /** The instant of the recording that the second `seconds` of the reference's file shows (playback at its own speed). */
  static instantOf(reference: SceneReference, seconds: number): number {
    const fromS = reference.video?.fromS ?? 0
    return (reference.t ?? 0) + (seconds - fromS) / ReferenceTimeline.rateOf(reference) * 1000
  }

  static of(tracks: readonly PointTrack[], measures: readonly TrackMeasure[], reference: SceneReference, width: number, height: number,
            everyMs = TrackShapes.EVERY_MS): TrackShape[] {
    const aspect = width / height
    return tracks.map(track => {
      const measure = measures.find(m => m.label === track.label)
      const keys: TrackShapeKey[] = []
      let next = -Infinity
      for (const sample of track.samples) {
        if (!sample.point) continue
        const t = TrackShapes.instantOf(reference, sample.t)
        // A millisecond of slack: thirty frames a second fall a third of a millisecond off a tenth of a second.
        if (t < next - 1) continue
        next = t + everyMs
        const registration = ReferenceTimeline.registrationAt(reference, t)
        const direction = PictureRegistration.worldDirectionOf({ u: sample.x / width, v: sample.y / height }, registration, aspect)
        const aim = PictureRegistration.aimOf(direction)
        // A pixel spans the vertical field over the picture's height; a point is at least one pixel wide.
        const degreesPerPixel = registration.fovDeg / height
        const sizeDeg = Math.max(1, measure?.sizePx ?? 1) * degreesPerPixel
        keys.push({ t: Math.round(t), aim: { azimuthDeg: TrackShapes.round(aim.azimuthDeg), altitudeDeg: TrackShapes.round(aim.altitudeDeg) },
          angular: { widthDeg: TrackShapes.round(sizeDeg), heightDeg: TrackShapes.round(sizeDeg) } })
      }
      return { label: track.label, keys }
    })
  }

  private static round(value: number): number {
    return Math.round(value * 1e5) / 1e5
  }
}
