import type { InputFileMessages } from "../InputFileElement.js"

/** The texts of the analysis of a video (see VideoAnalysisElement), its file field's among them. */
export interface VideoAnalysisMessages extends InputFileMessages {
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
  minSeen: string
  minSeenHint: string
  /** "{count}" objects followed. */
  tracked: string
  /** The column of how many frames an object was seen in. */
  seenFrames: string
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
  /** The measures table's caption: of the "{count}" objects followed. */
  measuresOf: string
  object: string
  rate: string
  /** How long an object is seen: its column, then the value ({s} seconds). */
  seenFor: string
  seconds: string
  /** The title of a column's header, which sorts the table by it ({column}). */
  sortBy: string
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
  world: string
  worldHint: string
  field: string
  fieldHint: string
  perPixel: string
  reference: string
  referenceLength: string
  referenceOnScreen: string
  referenceHint: string
  referenceDistance: string
  distances: string
  distancesHint: string
  camera: string
  cameraSpeed: string
  cameraIndicated: string
  cameraHeight: string
  cameraDepression: string
  cameraHint: string
  sizeOnScreen: string
  /** Under the size\'s heading in the measures: its size in the picture, in pixels. */
  onScreen: string
  atReference: string
  atDistance: string
  groundSpeed: string
  stillHeight: string
  sizeThere: string
  noHeight: string
  addToAccount: string
  addToAccountHint: string
  /** "{label}": the object's letter. */
  shapeTitle: string
  /** "{count}" shapes added. */
  added: string
  reportHtml: string
  reportJson: string
  reportPrint: string
  /** "{name}": the video's. */
  reportTitle: string
  /** "{frames}", "{from}", "{to}", "{date}", "{software}". */
  reportMeta: string
  reportTracks: string
  reportKnown: string
  reportPrintButton: string
  reportMethod: string
  heldBackground: string
  heldBackgroundHint: string
}
