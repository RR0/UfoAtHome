import { HelpPopover } from "../HelpPopover.js"
import type { TrackMeasure } from "../../engine/video/TrackMeasures.js"

/** The series colours of the analysis, in their fixed order (the dataviz reference's categorical slots 1 to 8, light and dark steps). */
export const SERIES_LIGHT = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"] as const
export const SERIES_DARK = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#0ca30c", "#9085e9", "#e66767"] as const

/**
 * How the k-th object is drawn: the eight series colours in their order, then the same colours again, dashed, then dotted, then dash-dotted,
 * so that each of 32 objects has a line of its own; never a generated hue. Its swatch is a piece of that line.
 */
export class SeriesStyle {
  /** The dash patterns in turn, for a line 2 px wide: solid, dashed, dotted, dash-dotted. */
  private static readonly DASHES: readonly (readonly number[])[] = [[], [6, 4], [1.5, 3], [7, 3, 1.5, 3]]

  /** The colour of the k-th object, for a light or a dark surface. */
  static colour(k: number, dark = false): string {
    const palette = dark ? SERIES_DARK : SERIES_LIGHT
    return palette[k % palette.length]
  }

  /** The dash pattern of the k-th object's line (none: solid), for a canvas's setLineDash or an SVG stroke-dasharray. */
  static dash(k: number): number[] {
    return [...SeriesStyle.DASHES[Math.floor(k / SERIES_LIGHT.length) % SeriesStyle.DASHES.length]]
  }

  /** The SVG attributes of the k-th object's stroke: its colour and its dashes. */
  static stroke(k: number, dark = false): string {
    const dash = SeriesStyle.dash(k)
    return `stroke="${SeriesStyle.colour(k, dark)}"${dash.length ? ` stroke-dasharray="${dash.join(" ")}"` : ""}`
  }

  /** A piece of the k-th object's line, as an inline SVG, to name it beside its label. */
  static swatch(k: number, dark = false): string {
    return `<svg class="series-swatch" width="18" height="8" viewBox="0 0 18 8" aria-hidden="true"><line x1="0" y1="4" x2="18" y2="4" stroke-width="2.5" ${SeriesStyle.stroke(k, dark)}/></svg>`
  }

  /** The swatch as an element. */
  static swatchElement(k: number, dark = false): Element {
    const template = document.createElement("template")
    template.innerHTML = SeriesStyle.swatch(k, dark)
    return template.content.firstElementChild!
  }

  static readonly CSS = `svg.series-swatch { display: inline-block; width: 18px; height: 8px; flex: none; vertical-align: middle; margin-right: 6px; }`
}

export interface SpectrumChartTexts {
  frequency: string
  title: string
  /** The language numbers are written in. */
  language?: string
}

/**
 * The spectra of the objects' light on one chart, amplitude (± %) against frequency (Hz), one line per object in its style (that of its row in the
 * measures, which says which is which, see SeriesStyle), and on hover a crosshair at a frequency with each object's amplitude there. One axis; thin
 * lines; a recessive grid. The amplitudes are a popover beside the crosshair, never over it, on whichever side has room.
 */
export class SpectrumChart {
  readonly element = document.createElement("figure")
  private readonly canvas = document.createElement("canvas")
  private readonly tooltip = document.createElement("div")
  /** What the tooltip is anchored to: the crosshair, over the canvas. */
  private readonly cursor = document.createElement("div")
  private static count = 0
  private measures: readonly TrackMeasure[] = []
  /** Each object's place among all those measured: its colour, which follows it whether or not the others have a spectrum. */
  private slots = new Map<TrackMeasure, number>()
  private texts?: SpectrumChartTexts
  private hoverHz?: number
  private static readonly PAD = { left: 44, right: 12, top: 10, bottom: 34 }
  private static readonly MAX_HZ = 15

  static readonly CSS = `
figure.spectrum { margin: 10px 0 0; position: relative; max-width: 720px; }
figure.spectrum figcaption { font-weight: 600; margin: 0 0 4px; }
figure.spectrum canvas { display: block; width: 100%; height: 220px; }
figure.spectrum .cursor { position: absolute; width: 1px; pointer-events: none; }
figure.spectrum .tip { position: absolute; pointer-events: none; padding: 4px 6px; border-radius: 4px; font-size: 12px; line-height: 1.35;
  border: 1px solid var(--line-strong, rgba(128,128,128,.4)); background: var(--ground-raised, Canvas); color: var(--ink, CanvasText);
  box-shadow: 0 1px 4px rgba(0,0,0,.25); white-space: nowrap; font-variant-numeric: tabular-nums; }
/* Beside the crosshair, right of it or else left, never over it; within the window. */
figure.spectrum .tip:popover-open { position: fixed; inset: auto; margin: 0 10px; position-area: right; position-try-fallbacks: flip-inline;
  max-height: calc(100vh - 16px); overflow: hidden; }
figure.spectrum .tip .series-swatch { margin-right: 4px; }
${SeriesStyle.CSS}
`

  constructor() {
    this.element.className = "spectrum"
    this.tooltip.className = "tip"
    this.cursor.className = "cursor"
    const anchor = `--rr0-spectrum-${++SpectrumChart.count}`
    this.cursor.style.setProperty("anchor-name", anchor)
    this.tooltip.style.setProperty("position-anchor", anchor)
    this.tooltip.setAttribute("popover", "manual")
    this.tooltip.hidden = true
    this.canvas.addEventListener("pointermove", event => this.hover(event))
    this.canvas.addEventListener("pointerleave", () => {
      this.hoverHz = undefined
      HelpPopover.show(this.tooltip, false)
      this.draw()
    })
    new ResizeObserver(() => this.draw()).observe(this.canvas)
  }

  show(measures: readonly TrackMeasure[], texts: SpectrumChartTexts): void {
    this.slots = new Map(measures.map((measure, k) => [measure, k]))
    this.measures = measures.filter(measure => measure.brightnessSpectrum)
    this.texts = texts
    const caption = document.createElement("figcaption")
    caption.textContent = texts.title
    this.element.replaceChildren(caption, this.canvas, this.cursor, this.tooltip)
    this.element.hidden = this.measures.length === 0
    this.draw()
  }

  private slotOf(measure: TrackMeasure): number {
    return this.slots.get(measure) ?? 0
  }

  private get dark(): boolean {
    return matchMedia("(prefers-color-scheme: dark)").matches
  }

  private hover(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect()
    const pad = SpectrumChart.PAD
    const x = event.clientX - rect.left
    const share = (x - pad.left) / (rect.width - pad.left - pad.right)
    this.hoverHz = share >= 0 && share <= 1 ? share * SpectrumChart.MAX_HZ : undefined
    this.draw()
    if (this.hoverHz === undefined || !this.texts) {
      HelpPopover.show(this.tooltip, false)
      return
    }
    const hz = this.hoverHz
    const number = (digits: number) => new Intl.NumberFormat(this.texts?.language, { minimumFractionDigits: digits, maximumFractionDigits: digits })
    const rows = this.measures.map(measure => {
      const spectrum = measure.brightnessSpectrum!
      const value = spectrum.amplitudes[Math.round(hz / spectrum.hzPerBin)] ?? 0
      const label = measure.label.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
      return `<div>${SeriesStyle.swatch(this.slotOf(measure), this.dark)}${label} ${number(1).format(value * 100)} %</div>`
    })
    this.tooltip.innerHTML = `<div>${number(2).format(hz)} Hz</div>${rows.join("")}`
    // The crosshair's line, which the tooltip stands beside.
    this.cursor.style.left = `${x}px`
    this.cursor.style.top = `${this.canvas.offsetTop + pad.top}px`
    this.cursor.style.height = `${rect.height - pad.top - pad.bottom}px`
    HelpPopover.show(this.tooltip, true)
    if (!this.tooltip.matches(":popover-open")) {
      // Without popovers (a test's DOM): beside the line, in the figure.
      this.tooltip.style.left = `${Math.min(x + 12, rect.width - this.tooltip.offsetWidth - 4)}px`
      this.tooltip.style.top = `${this.canvas.offsetTop + 8}px`
    }
  }

  private draw(): void {
    const context = this.canvas.getContext("2d")
    const rect = this.canvas.getBoundingClientRect()
    if (!context || rect.width === 0 || !this.texts) return
    const ratio = devicePixelRatio || 1
    this.canvas.width = Math.round(rect.width * ratio)
    this.canvas.height = Math.round(rect.height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, rect.width, rect.height)
    const pad = SpectrumChart.PAD
    const w = rect.width - pad.left - pad.right
    const h = rect.height - pad.top - pad.bottom
    const max = Math.max(0.01, ...this.measures.flatMap(m => m.brightnessSpectrum!.amplitudes.filter((_, i) => i * m.brightnessSpectrum!.hzPerBin >= 1)))
    // Ticks at a round step (1, 2, 5, 10 or 20 %), four or so up to the top.
    const step = [0.01, 0.02, 0.05, 0.1, 0.2].find(candidate => max / candidate <= 5) ?? 0.5
    const top = Math.ceil(max / step) * step
    const ink = getComputedStyle(this.element).color
    const xOf = (hz: number) => pad.left + hz / SpectrumChart.MAX_HZ * w
    const yOf = (a: number) => pad.top + h - a / top * h
    // The grid and the axis, recessive.
    context.strokeStyle = ink
    context.fillStyle = ink
    context.globalAlpha = 0.15
    context.lineWidth = 1
    context.font = "11px system-ui, sans-serif"
    for (let a = 0; a <= top + 1e-9; a += step) {
      context.beginPath()
      context.moveTo(pad.left, yOf(a))
      context.lineTo(pad.left + w, yOf(a))
      context.stroke()
    }
    context.globalAlpha = 0.7
    context.textAlign = "right"
    context.textBaseline = "middle"
    for (let a = 0; a <= top + 1e-9; a += step) context.fillText(`${Math.round(a * 100)} %`, pad.left - 6, yOf(a))
    context.textAlign = "center"
    context.textBaseline = "top"
    for (let hz = 0; hz <= SpectrumChart.MAX_HZ; hz += 1) {
      if (hz % 3 === 0) context.fillText(String(hz), xOf(hz), pad.top + h + 4)
    }
    context.fillText(`${this.texts.frequency} (Hz)`, pad.left + w / 2, pad.top + h + 18)
    context.globalAlpha = 1
    // One line per object, 2 px, in its colour and its dashes.
    context.lineWidth = 2
    context.lineJoin = "round"
    this.measures.forEach(measure => {
      const spectrum = measure.brightnessSpectrum!
      context.strokeStyle = SeriesStyle.colour(this.slotOf(measure), this.dark)
      context.setLineDash(SeriesStyle.dash(this.slotOf(measure)))
      context.beginPath()
      spectrum.amplitudes.forEach((a, i) => {
        const hz = i * spectrum.hzPerBin
        if (hz > SpectrumChart.MAX_HZ) return
        if (i === 0) context.moveTo(xOf(hz), yOf(a))
        else context.lineTo(xOf(hz), yOf(a))
      })
      context.stroke()
    })
    context.setLineDash([])
    if (this.hoverHz !== undefined) {
      context.strokeStyle = ink
      context.globalAlpha = 0.5
      context.lineWidth = 1
      context.beginPath()
      context.moveTo(xOf(this.hoverHz), pad.top)
      context.lineTo(xOf(this.hoverHz), pad.top + h)
      context.stroke()
      context.globalAlpha = 1
    }
  }
}
