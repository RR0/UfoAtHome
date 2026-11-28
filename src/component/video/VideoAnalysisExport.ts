import { VideoAnalysisReport, type VideoAnalysisReportData, type VideoAnalysisSettings } from "../../engine/video/VideoAnalysisReport.js"
import type { WorldInputs } from "../../engine/video/Kinematics.js"
import type { PointTrack } from "../../engine/video/PointTracks.js"
import type { TrackMeasure } from "../../engine/video/TrackMeasures.js"
import type { VideoAnalysisMessages } from "../messages/VideoAnalysisMessages.js"
import { VideoAnalysisReportHtml } from "./VideoAnalysisReportHtml.js"

/** How an analysis is handed out: a page, its data, or the page printed (to a PDF, by the browser). */
export type VideoAnalysisExportFormat = "html" | "json" | "print"

/**
 * Hands out an analysis (see VideoAnalysisReport, VideoAnalysisReportHtml): loaded only when one is asked for, from the analysis's own
 * buttons (see VideoAnalysisElement). Printed through a hidden frame of the page, as a case's report is (see CaseReportExport): a window
 * opened once the report is made is no longer the answer to a press, and a blocker of pop-ups stops it.
 */
export class VideoAnalysisExport {
  static export(format: VideoAnalysisExportFormat, settings: VideoAnalysisSettings, frames: number, tracks: readonly PointTrack[],
                measures: readonly TrackMeasure[], world: WorldInputs, messages: VideoAnalysisMessages, language: string): void {
    const data: VideoAnalysisReportData = VideoAnalysisReport.of(settings, frames, tracks, measures, world)
    const stem = `${settings.video.name.replace(/\.[^.]+$/, "")}-analysis`
    if (format === "json") {
      VideoAnalysisExport.download(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }), `${stem}.json`)
      return
    }
    const html = VideoAnalysisReportHtml.of(data, messages, language)
    if (format === "html") VideoAnalysisExport.download(new Blob([html], { type: "text/html" }), `${stem}.html`)
    else VideoAnalysisExport.print(html)
  }

  private static print(html: string): void {
    const frame = document.createElement("iframe")
    frame.setAttribute("aria-hidden", "true")
    frame.style.cssText = "position: fixed; right: 0; bottom: 0; width: 0; height: 0; border: 0"
    frame.addEventListener("load", () => {
      const view = frame.contentWindow
      if (!view) return
      view.addEventListener("afterprint", () => frame.remove())
      view.focus()
      view.print()
      window.setTimeout(() => frame.remove(), 60_000)
    }, { once: true })
    frame.srcdoc = html
    document.body.append(frame)
  }

  private static download(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
