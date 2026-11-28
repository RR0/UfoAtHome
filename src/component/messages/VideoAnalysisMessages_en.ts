import type { VideoAnalysisMessages } from "./VideoAnalysisMessages.js"

export const videoAnalysisMessages_en = {
  heading: "Video analysis",
  file: "Video",
  from: "From",
  to: "to",
  toHint: "The end of the stretch read: the video's end when blank.",
  polarity: "Points",
  polarityLight: "lighter than what is round them",
  polarityDark: "darker than what is round them",
  polarityHint: "What is looked for: a point lighter than its background (a light at night, a hot point on a white-hot thermal display, a cold one on a black-hot one) or darker (a bird against a bright sky).",
  objects: "How many objects?",
  objectsHint: "How many objects are looked for: that many tracks are kept, the longest. Blank: every track that lasts.",
  tracked: "{count} objects followed",
  trackSeen: "{label}: seen in {seen} frames of {frames}",
  analyse: "Analyse",
  stop: "Stop",
  progress: "{done} frames read of {total}",
  summary: "{frames} frames read: {points} moving points per frame on average, {most} at most",
  framePoints: "{count} moving points in this frame",
  failed: "The video could not be read: ",
  hint: "Every frame of the stretch is read as it was encoded, in this page and nowhere else: nothing is sent. In each, the small spots that stand out from what is round them and were not there a tenth of a second before are found: what the display draws over the picture and never moves is left out. Play the video or move along it to see them circled."
} satisfies VideoAnalysisMessages
