import type { MetadataSignalKind } from "../../engine/media/MediaMetadata.js"

/** The texts of what a picture's or a video's file says of itself (see MediaMetadataElement). */
export interface MediaMetadataMessages {
  heading: string
  /** What the panel is for, and what it cannot say. */
  hint: string
  loading: string
  /** "{error}": why the file could not be read. */
  unreadable: string
  /** The file holds no metadata at all. */
  nothing: string
  /** How many fields the file holds, "{count}", said after the heading that unfolds them all. */
  all: string
  /** What each signal says, "{detail}" being what the file says that gives it. */
  signals: Record<MetadataSignalKind, string>
  /**
   * What each kind of metadata is called, by the reader's name of it; one not here is shown by that name. A video's tracks, "video-track-2",
   * are called by "video-track" with their number for "{n}".
   */
  groups: Record<string, string>
}
