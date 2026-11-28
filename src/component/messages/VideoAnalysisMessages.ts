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
  measures: string
  object: string
  rate: string
  light: string
  lightBeat: string
  amplitude: string
  standsOut: string
  half: string
  size: string
  sizeBeat: string
  position: string
  atBeat: string
  atHalf: string
  measuresHint: string
  spectrum: string
  spectrumHint: string
  frequency: string
  others: string
}
