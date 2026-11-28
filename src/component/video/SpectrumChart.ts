import type { TrackMeasure } from "../../engine/video/TrackMeasures.js"

/** The series colours of the analysis, in their fixed order (the dataviz reference's categorical slots 1 to 8, light and dark steps). */
export const SERIES_LIGHT = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"] as const
export const SERIES_DARK = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#0ca30c", "#9085e9", "#e66767"] as const
/** What a ninth object and beyond are drawn in: folded into "others", never a generated hue. */
export const OTHERS = "#8c8b86"

/** The colour of the k-th object, for a light or a dark surface. */
export function seriesColour(k: number, dark: boolean): string {
  return k < SERIES_LIGHT.length ? (dark ? SERIES_DARK : SERIES_LIGHT)[k] : OTHERS
}

export interface SpectrumChartTexts {
  frequency: string
  title: string
  others: string
}

/**
 * The spectra of the objects' light on one chart, amplitude (± %) against frequency (Hz), one line per object in its colour, a legend above,
 * and on hover a crosshair at a frequency with each object's amplitude there. One axis; thin lines; a recessive grid.
 */
export class SpectrumChart {
  readonly element = document.createElement("figure")
  private readonly canvas = document.createElement("canvas")
  private readonly tooltip = document.createElement("div")
  private readonly legend = document.createElement("div")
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
figure.spectrum .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 0 0 4px; color: var(--ink-dim, inherit); }
figure.spectrum .legend span::before { content: ""; display: inline-block; width: 12px; height: 2px; margin: 0 4px 3px 0; background: var(--colour); vertical-align: middle; }
figure.spectrum canvas { display: block; width: 100%; height: 220px; }
figure.spectrum .tip { position: absolute; pointer-events: none; padding: 4px 6px; border-radius: 4px; font-size: 12px;
  background: var(--panel, #fff); color: var(--ink, #222); box-shadow: 0 1px 4px rgba(0,0,0,.25); white-space: nowrap; }
figure.spectrum .tip i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; background: var(--colour); }
`

  constructor() {
    this.element.className = "spectrum"
    this.legend.className = "legend"
    this.tooltip.className = "tip"
    this.tooltip.hidden = true
    this.canvas.addEventListener("pointermove", event => this.hover(event))
    this.canvas.addEventListener("pointerleave", () => {
      this.hoverHz = undefined
      this.tooltip.hidden = true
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
    this.legend.replaceChildren(...this.measures.map(measure => {
      const item = document.createElement("span")
      item.style.setProperty("--colour", this.colourOf(measure))
      item.textContent = measure.label
      return item
    }))
    if (measures.length > SERIES_LIGHT.length) {
      const others = document.createElement("span")
      others.style.setProperty("--colour", OTHERS)
      others.textContent = texts.others
      this.legend.append(others)
    }
    this.element.replaceChildren(caption, this.legend, this.canvas, this.tooltip)
    this.element.hidden = this.measures.length === 0
    this.draw()
  }

  private colourOf(measure: TrackMeasure): string {
    return seriesColour(this.slots.get(measure) ?? 0, this.dark)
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
      this.tooltip.hidden = true
      return
    }
    const hz = this.hoverHz
    const rows = this.measures.map(measure => {
      const spectrum = measure.brightnessSpectrum!
      const value = spectrum.amplitudes[Math.round(hz / spectrum.hzPerBin)] ?? 0
      return `<div><i style="--colour:${this.colourOf(measure)}"></i>${measure.label} ${(value * 100).toFixed(1)} %</div>`
    })
    this.tooltip.innerHTML = `<div>${hz.toFixed(2)} Hz</div>${rows.join("")}`
    this.tooltip.hidden = false
    const left = Math.min(x + 12, rect.width - this.tooltip.offsetWidth - 4)
    this.tooltip.style.left = `${left}px`
    this.tooltip.style.top = `${this.canvas.offsetTop + 8}px`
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
    // One line per object, 2 px, in its colour.
    context.lineWidth = 2
    context.lineJoin = "round"
    this.measures.forEach(measure => {
      const spectrum = measure.brightnessSpectrum!
      context.strokeStyle = this.colourOf(measure)
      context.beginPath()
      spectrum.amplitudes.forEach((a, i) => {
        const hz = i * spectrum.hzPerBin
        if (hz > SpectrumChart.MAX_HZ) return
        if (i === 0) context.moveTo(xOf(hz), yOf(a))
        else context.lineTo(xOf(hz), yOf(a))
      })
      context.stroke()
    })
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
