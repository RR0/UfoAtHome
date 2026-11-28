/** The texts of the analysis of a video (see VideoAnalysisElement). */
export interface VideoAnalysisMessages {
  heading: string
  file: string
  from: string
  to: string
  toHint: string
  polarity: string
  polarityLight: string
  polarityDark: string
  polarityHint: string
  objects: string
  objectsHint: string
  /** "{count}" objects followed. */
  tracked: string
  /** "{label}" seen in "{seen}" frames of "{frames}". */
  trackSeen: string
  analyse: string
  stop: string
  /** "{done}" frames read of "{total}". */
  progress: string
  /** "{frames}" frames read, "{points}" points per frame on average, "{most}" at most. */
  summary: string
  /** "{count}" moving points in this frame. */
  framePoints: string
  failed: string
  hint: string
}
