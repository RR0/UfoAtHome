import { Kinematics } from "../../engine/video/Kinematics.js"
import type { Beat } from "../../engine/video/TrackMeasures.js"
import type { VideoAnalysisReportData } from "../../engine/video/VideoAnalysisReport.js"
import type { VideoAnalysisMessages } from "../messages/VideoAnalysisMessages.js"
import { SeriesStyle } from "./SpectrumChart.js"

/**
 * The analysis of a video as one HTML page standing on its own: its styles and its figures inside it, nothing fetched, so that it can be
 * saved, sent, opened years later, or printed to a PDF by the browser, whose print layout it has (as a case's report, see CaseReportHtml).
 * Drawn from the report's data (see VideoAnalysisReport), in the language of the analysis's own words.
 */
export class VideoAnalysisReportHtml {
  private static readonly CSS = `
:root { color-scheme: light; --ink: #1b1d22; --dim: #5b6070; --line: #d6d9e0; }
* { box-sizing: border-box; }
body { margin: 0 auto; max-width: 60rem; padding: 2rem 1rem 4rem; font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink); background: #fff; }
h1 { font-size: 1.5rem; margin: 0 0 .3rem; }
h2 { font-size: 1.2rem; margin: 2rem 0 .6rem; border-bottom: 1px solid var(--line); padding-bottom: .2rem; }
p.meta { color: var(--dim); margin: 0 0 1rem; }
p.method { font-size: .92rem; background: #f5f6f8; padding: .7rem .9rem; border-radius: 6px; }
table { border-collapse: collapse; width: 100%; margin: .4rem 0 1rem; font-size: .88rem; }
th, td { border-bottom: 1px solid var(--line); padding: .3rem .5rem; text-align: left; vertical-align: top; }
th { font-weight: 600; color: var(--dim); white-space: nowrap; }
table.grouped thead tr:first-child th { text-align: center; }
th.n { text-align: right; }
td.n { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
${SeriesStyle.CSS}
figure { margin: .6rem 0 1.2rem; } figcaption { font-size: .85rem; color: var(--dim); }
.legend { list-style: none; padding: 0; margin: .3rem 0 0; display: flex; flex-wrap: wrap; gap: .4rem 1.2rem; font-size: .85rem; }
.legend li { display: flex; align-items: center; gap: .35rem; } .legend li span { display: inline-block; width: 14px; height: 2px; }
svg { width: 100%; height: auto; display: block; }
svg .grid { stroke: #e5e7eb; stroke-width: 1; } svg .tick { font-size: 10px; fill: #6b7280; } svg .axis { font-size: 11px; fill: #374151; }
svg .frame { fill: #f5f6f8; stroke: #9ca3af; }
dl.facts { display: grid; grid-template-columns: max-content 1fr; gap: .1rem .8rem; margin: .3rem 0 .8rem; font-size: .92rem; } dl.facts dt { color: var(--dim); }
.print { float: right; margin: 0 0 .6rem 1rem; padding: .45rem .9rem; border: 1px solid var(--line); border-radius: 999px; background: #fff; font: inherit; cursor: pointer; }
.scroll { overflow-x: auto; }
@media print {
  body { max-width: none; padding: 0; font-size: 10.5pt; } .print { display: none; } h2 { break-after: avoid; }
  table, figure { break-inside: avoid; }
}
`

  static of(report: VideoAnalysisReportData, m: VideoAnalysisMessages, language: string): string {
    const n = (digits: number) => new Intl.NumberFormat(language, { minimumFractionDigits: digits, maximumFractionDigits: digits })
    const e = VideoAnalysisReportHtml.escape
    const { settings } = report
    const date = new Intl.DateTimeFormat(language, { dateStyle: "long", timeStyle: "short" }).format(new Date(settings.analysedAt))
    const meta = m.reportMeta.replace("{frames}", String(report.frames)).replace("{from}", n(2).format(settings.fromS))
      .replace("{to}", n(2).format(settings.toS)).replace("{date}", date).replace("{software}", settings.software)
    const swatch = (k: number) => SeriesStyle.swatch(k)
    const hz = (beat?: Beat) => beat ? `${n(2).format(beat.hz)} Hz` : "–"
    const percent = (share?: number) => share === undefined ? "–" : `${n(0).format(share * 100)} %`
    const px = (value?: number) => value === undefined ? "–" : `${n(2).format(value)} px`
    // The same table as the analysis shows: how long each object was seen, what the picture shows of it, and, for what is known of the
    // camera and the scene, the object in the world.
    const world = VideoAnalysisReportHtml.worldColumns(report, m, language)
    const frameRate = settings.video.frameRate || 30
    const rows = report.objects.map((o, k) => {
      const seen = o.track.filter(sample => sample.seen).length
      return `<tr><td>${swatch(k)}${e(o.label)}</td><td class="n">${e(m.seconds.replace("{s}", n(1).format(seen / frameRate)))}</td><td class="n">${n(0).format(seen)}</td>
<td class="n">${n(0).format(o.rate.speedPxS)} px/s</td>
<td class="n">${hz(o.brightness)}</td><td class="n">${percent(o.brightness?.amplitude)}</td><td class="n">${o.brightness ? `×${n(0).format(o.brightness.prominence)}` : "–"}</td>
<td class="n">${percent(o.brightness?.halfShare)}</td><td class="n">${o.sizePx === undefined ? "–" : `${n(1).format(o.sizePx)} px`}</td><td class="n">${hz(o.size)}</td>
<td class="n">${px(o.position?.atBeatPx)}</td><td class="n">${px(o.position?.atHalfPx)}</td>${world.cells(k).map(text => `<td class="n">${e(text)}</td>`).join("")}</tr>`
    }).join("")
    const worldGroup = world.labels.length ? `<th colspan="${world.labels.length}">${e(m.world)}</th>` : ""
    const measures = `<div class="scroll"><table class="grouped"><thead><tr><th></th><th></th><th></th><th></th><th colspan="4">${e(m.light)}</th><th colspan="2">${e(m.size)}</th><th colspan="2">${e(m.position)}</th>${worldGroup}</tr>
<tr>${[m.object, m.seenFor, m.seenFrames, m.rate, m.lightBeat, m.amplitude, m.standsOut, m.half, m.onScreen, m.sizeBeat, m.atBeat, m.atHalf, ...world.labels].map((text, i) => `<th${i ? ' class="n"' : ""}>${e(text)}</th>`).join("")}</tr></thead>
<tbody>${rows}</tbody></table></div>`
    return `<!doctype html>
<html lang="${e(language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(m.reportTitle.replace("{name}", settings.video.name))}</title><style>${VideoAnalysisReportHtml.CSS}</style></head><body>
<button class="print" type="button" onclick="print()">${e(m.reportPrintButton)}</button>
<h1>${e(m.reportTitle.replace("{name}", settings.video.name))}</h1>
<p class="meta">${e(meta)}</p>
<p class="method">${e(m.reportMethod)}</p>
<h2>${e(m.measuresOf.replace("{count}", String(report.objects.length)))}</h2>
<p class="method">${e(m.measuresHint)}</p>
${measures}
${VideoAnalysisReportHtml.spectrum(report, m)}
${VideoAnalysisReportHtml.tracks(report, m)}
${VideoAnalysisReportHtml.world(report, m, language)}
</body></html>
`
  }

  /** The spectra of the objects' light, one line each in its colour, amplitude against frequency up to 15 Hz. */
  private static spectrum(report: VideoAnalysisReportData, m: VideoAnalysisMessages): string {
    const objects = report.objects.filter(o => o.brightnessSpectrum)
    if (!objects.length) return ""
    const W = 720, H = 260, left = 48, right = 12, top = 10, bottom = 36
    const w = W - left - right, h = H - top - bottom, maxHz = 15
    const max = Math.max(0.01, ...objects.flatMap(o => o.brightnessSpectrum!.amplitudes.filter((_, i) => i * o.brightnessSpectrum!.hzPerBin >= 1)))
    const step = [0.01, 0.02, 0.05, 0.1, 0.2].find(candidate => max / candidate <= 5) ?? 0.5
    const topValue = Math.ceil(max / step) * step
    const x = (hz: number) => left + hz / maxHz * w
    const y = (a: number) => top + h - Math.min(a, topValue) / topValue * h
    const grid: string[] = []
    for (let a = 0; a <= topValue + 1e-9; a += step) {
      grid.push(`<line class="grid" x1="${left}" x2="${left + w}" y1="${y(a).toFixed(1)}" y2="${y(a).toFixed(1)}"/>`,
        `<text class="tick" x="${left - 6}" y="${(y(a) + 3).toFixed(1)}" text-anchor="end">${Math.round(a * 100)} %</text>`)
    }
    for (let hz = 0; hz <= maxHz; hz += 3) grid.push(`<text class="tick" x="${x(hz).toFixed(1)}" y="${top + h + 14}" text-anchor="middle">${hz}</text>`)
    const lines = objects.map(o => {
      const s = o.brightnessSpectrum!
      const points = s.amplitudes.map((a, i) => [i * s.hzPerBin, a]).filter(([f]) => f <= maxHz).map(([f, a]) => `${x(f).toFixed(1)},${y(a).toFixed(1)}`).join(" ")
      return `<polyline fill="none" ${SeriesStyle.stroke(report.objects.indexOf(o))} stroke-width="2" stroke-linejoin="round" points="${points}"/>`
    }).join("")
    const legend = objects.map(o => `<li>${SeriesStyle.swatch(report.objects.indexOf(o))}${VideoAnalysisReportHtml.escape(o.label)}</li>`).join("")
    return `<figure><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${VideoAnalysisReportHtml.escape(m.spectrum)}">${grid.join("")}${lines}
<text class="axis" x="${left + w / 2}" y="${H - 4}" text-anchor="middle">${VideoAnalysisReportHtml.escape(m.frequency)} (Hz)</text></svg>
<figcaption>${VideoAnalysisReportHtml.escape(m.spectrum)} — ${VideoAnalysisReportHtml.escape(m.spectrumHint)}</figcaption><ul class="legend">${legend}</ul></figure>`
  }

  /** Each object's track in the picture, in its colour, the frame drawn at the video's own proportions, seen positions joined. */
  private static tracks(report: VideoAnalysisReportData, m: VideoAnalysisMessages): string {
    const { width, height } = report.settings.video
    const W = 720
    const H = Math.round(W * height / width)
    const scale = W / width
    const paths = report.objects.map((o, k) => {
      const seen = o.track.filter(sample => sample.seen)
      if (!seen.length) return ""
      const d = seen.map((sample, i) => `${i ? "L" : "M"}${(sample.x * scale).toFixed(1)},${(sample.y * scale).toFixed(1)}`).join("")
      const end = seen[seen.length - 1]
      const colour = SeriesStyle.colour(k)
      return `<path d="${d}" fill="none" ${SeriesStyle.stroke(k)} stroke-width="1.6"/><circle cx="${(end.x * scale).toFixed(1)}" cy="${(end.y * scale).toFixed(1)}" r="4" fill="${colour}"/>`
    }).join("")
    // Named by a legend rather than beside their ends, which a group's objects share.
    const legend = report.objects.map((o, k) => `<li>${SeriesStyle.swatch(k)}${VideoAnalysisReportHtml.escape(o.label)}</li>`).join("")
    return `<h2>${VideoAnalysisReportHtml.escape(m.reportTracks)}</h2><figure><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${VideoAnalysisReportHtml.escape(m.reportTracks)}">
<rect class="frame" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>${paths}</svg><figcaption>${width} × ${height} px</figcaption><ul class="legend">${legend}</ul></figure>`
  }

  /**
   * The measures' columns of the objects in the world, for what was known of the camera and the scene (see Kinematics.world): at the distance
   * of the known length, at each distance supposed, and over the ground for a camera on an aircraft. None when nothing was known.
   */
  private static worldColumns(report: VideoAnalysisReportData, m: VideoAnalysisMessages, language: string): { labels: string[], cells: (k: number) => string[] } {
    const result = report.world?.result
    if (!result) return { labels: [], cells: () => [] }
    const d = (digits: number) => new Intl.NumberFormat(language, { maximumFractionDigits: digits })
    const distance = (metres: number) => metres >= 1000 ? `${d(1).format(metres / 1000)} km` : `${d(0).format(metres)} m`
    const speed = (ms: number) => `${d(0).format(ms * 3.6)} km/h`
    const size = (metres?: number) => metres === undefined ? "–" : metres >= 1 ? `${d(1).format(metres)} m` : `${d(0).format(metres * 100)} cm`
    const first = result.objects[0]
    const airborne = result.trueAirspeedMs !== undefined
    const labels = [...(first?.atReference ? [m.atReference] : []), ...(first?.atDistances ?? []).map(a => m.atDistance.replace("{distance}", distance(a.distanceM))),
      ...(airborne ? [m.groundSpeed, m.stillHeight, m.sizeThere] : [])]
    const cells = (k: number): string[] => {
      const o = result.objects[k]
      if (!o) return labels.map(() => "–")
      const texts: string[] = []
      if (first?.atReference) texts.push(o.atReference ? `${speed(o.atReference.speedMs)} · ${size(o.atReference.sizeM)}` : "–")
      for (const at of o.atDistances) texts.push(`${speed(at.speedMs)} · ${size(at.sizeM)}`)
      if (airborne) {
        texts.push(o.airborne ? `${speed(o.airborne.groundSpeedMs)} (${d(0).format(o.airborne.groundSpeedMs / Kinematics.MPH_MS)} mph)` : "–",
          o.airborne?.stillHeightM === undefined ? m.noHeight : distance(o.airborne.stillHeightM), size(o.airborne?.metresPerPixelThere))
      }
      return texts
    }
    return { labels, cells }
  }

  /** What was known of the camera and the scene: the objects in the world for it are columns of the measures (see worldColumns). */
  private static world(report: VideoAnalysisReportData, m: VideoAnalysisMessages, language: string): string {
    const world = report.world
    if (!world) return ""
    const e = VideoAnalysisReportHtml.escape
    const d = (digits: number) => new Intl.NumberFormat(language, { maximumFractionDigits: digits })
    const distance = (metres: number) => metres >= 1000 ? `${d(1).format(metres / 1000)} km` : `${d(0).format(metres)} m`
    const { inputs, result } = world
    const facts: string[] = []
    if (inputs.fieldDeg) facts.push(`<dt>${e(m.field)}</dt><dd>${d(3).format(inputs.fieldDeg)}° (${e(m.perPixel.replace("{value}", d(1).format((result.radPerPx ?? 0) * 1e6)))})</dd>`)
    if (inputs.reference) facts.push(`<dt>${e(m.reference)}</dt><dd>${d(2).format(inputs.reference.lengthM)} m, ${d(1).format(inputs.reference.lengthPx)} px${result.referenceDistanceM !== undefined ? ` (${e(m.referenceDistance.replace("{distance}", distance(result.referenceDistanceM)))})` : ""}</dd>`)
    if (inputs.camera) facts.push(`<dt>${e(m.camera)}</dt><dd>${d(0).format(inputs.camera.knots)} kt${inputs.camera.indicated ? ` ${e(m.cameraIndicated)}` : ""}${result.trueAirspeedMs !== undefined ? ` (${d(1).format(result.trueAirspeedMs)} m/s)` : ""}, ${e(m.cameraHeight)} ${d(0).format(inputs.camera.heightM)} m, ${e(m.cameraDepression)} ${d(2).format(inputs.camera.depressionDeg)}°</dd>`)
    return `<h2>${e(m.world)}</h2><p class="method">${e(m.worldHint)}</p><h3>${e(m.reportKnown)}</h3><dl class="facts">${facts.join("")}</dl>
${inputs.camera ? `<p class="method">${e(m.cameraHint)}</p>` : ""}`
  }

  private static escape(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  }
}
