import { describe, expect, it } from "vitest"
import { VideoAnalysisReport, type VideoAnalysisSettings } from "../../../src/engine/video/VideoAnalysisReport.js"

const settings: VideoAnalysisSettings = {
  video: { name: "DOW-UAP-PR135.mp4", width: 1280, height: 720, frameRate: 30000 / 1001, durationS: 60 },
  fromS: 6.2, toS: 9.3, options: { polarity: "light" }, analysedAt: "2026-11-29T00:00:00Z", software: "test"
}
const point = { x: 640, y: 360, peak: 255, area: 12, background: 140, flux: 500 }

describe("VideoAnalysisReport", () => {
  it("names its format and version, keeps each object's measures and its track, seen or only expected", () => {
    const tracks = [{ label: "A", seen: 1, samples: [{ index: 0, t: 6.2, x: 640, y: 360, point }, { index: 1, t: 6.2334, x: 641.237, y: 366 }] }]
    const measures = [{ label: "A", frames: 2, cleanShare: 0.5, rate: { xPxS: 30, yPxS: 180, speedPxS: 182.5 }, sizePx: 3.9 }]
    const report = VideoAnalysisReport.of(settings, 94, tracks, measures)
    expect(report.format).toBe("ufoathome-video-analysis")
    expect(report.version).toBe(1)
    expect(report.objects[0].sizePx).toBe(3.9)
    expect(report.objects[0].track).toEqual([{ t: 6.2, x: 640, y: 360, seen: true }, { t: 6.2334, x: 641.24, y: 366, seen: false }])
    expect(report.world).toBeUndefined()
    const known = VideoAnalysisReport.of(settings, 94, tracks, measures, { fieldDeg: 0.85 })
    expect(known.world!.result.radPerPx).toBeGreaterThan(0)
  })
})
