import { EditorTheme } from "../EditorTheme.js"
import { HostLocale, selectLocale } from "../../i18n/locale.js"
import { HintElement } from "../HintElement.js"
import { MediaMetadataElement } from "../media/MediaMetadataElement.js"
import { InputFileElement, INPUT_FILE_ELEMENT_NAME, register as registerInputFile, type InputFilePick } from "../InputFileElement.js"
import type { VideoAnalysisMessages } from "../messages/VideoAnalysisMessages.js"
import { UFO_SUPPORTED_LANGUAGES, VIDEO_ANALYSIS_MESSAGES, type UfoLanguage } from "../messages/index.js"
import { PointTracks, type PointTrack } from "../../engine/video/PointTracks.js"
import { TrackMeasures, type Beat, type TrackMeasure } from "../../engine/video/TrackMeasures.js"
import { SeriesStyle, SpectrumChart } from "./SpectrumChart.js"
import { Kinematics, type WorldInputs } from "../../engine/video/Kinematics.js"
import type { AnalysedFrame, VideoAnalysis, VideoMeta } from "./VideoAnalysis.js"

/** What an analysis hands on: the objects followed, what was measured of them, and the size of the video's frames. */
export interface VideoAnalysisResult {
  tracks: readonly PointTrack[]
  measures: readonly TrackMeasure[]
  width: number
  height: number
}

/**
 * The analysis of a video someone gives: the stretch to read, what to look for, and the video itself with the moving points of the frame
 * shown circled over it (see MovingPoints), read in a worker as the video was encoded (see VideoAnalysis). Nothing leaves the page.
 *
 * The first step of what the mcDonald UAP Toolkit does on the desktop (Haqq-Misra 2026), here in the browser, meant to end in the account a
 * recording holds: the points, then their tracks, their measures and the shapes they become.
 *
 * Loaded by `import()` where a video is to be analysed; its worker and the decoder with it only when an analysis starts.
 */
export class VideoAnalysisElement extends HTMLElement {
  static readonly TAG = "rr0-video-analysis"
  /** The shortest an object is seen, in seconds, for its track to be kept unless the reader says otherwise: a glint caught a few frames is not an object. */
  static readonly DEFAULT_MIN_SEEN_S = 5

  private static readonly CSS = `${EditorTheme.CHOICE_LABELS}
:host { display: block; font-size: 13px; line-height: 1.4; color: var(--ink, inherit); }
.form { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; margin: 0 0 8px; }
.form label { display: inline-flex; gap: 6px; align-items: center; }
input[type=number] { width: 6em; }
.stage { position: relative; display: inline-block; max-width: 100%; background: #000; }
video { display: block; max-width: 100%; }
.stage .progress { position: absolute; top: 8px; left: 8px; padding: 3px 8px; border-radius: 4px; background: rgba(0, 0, 0, .7); color: #fff;
  font: 600 12px/1.3 var(--sans, sans-serif); font-variant-numeric: tabular-nums; pointer-events: none; }
.stage .progress[hidden] { display: none; }
.stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.status { margin: 6px 0 0; color: var(--ink-dim, inherit); min-height: 1.4em; }
.error { color: var(--error, #d64545); }
/* The table scrolls in a box of its own, its headings and its objects' names held in place; at its top or its bottom, the scroll goes on to the tab. */
.measures-caption { margin: 10px 0 4px; font-weight: 600; }
.measures-caption[hidden], .measures-scroll[hidden] { display: none; }
.measures-scroll { max-height: 22em; max-width: 100%; overflow: auto; }
table.measures { border-collapse: separate; border-spacing: 0; font-variant-numeric: tabular-nums; }
table.measures thead { position: sticky; top: 0; z-index: 2; }
table.measures thead th, table.measures th:first-child, table.measures td:first-child { background: var(--ground-raised, Canvas); }
table.measures th:first-child, table.measures td:first-child { position: sticky; left: 0; z-index: 1; }
table.measures td { white-space: nowrap; }
table.measures th, table.measures td { padding: 2px 8px; text-align: right; border-bottom: 1px solid color-mix(in srgb, currentColor 15%, transparent); }
table.measures th:first-child, table.measures td:first-child { text-align: left; }
table.measures thead th { font-weight: 600; color: var(--ink-dim, inherit); }
table.measures thead tr:first-child th { text-align: center; }
section.world { margin: 14px 0 0; overflow-x: auto; }
section.world h4 { margin: 0 0 6px; font-size: 13px; }
section.world .form output { color: var(--ink-dim, inherit); }
/* Its buttons look as the editor's do (see EditorTheme.fields), from the tokens it inherits, and as plainly without them. */
:where(button) { min-height: 36px; padding: 0 14px; border: 1px solid var(--line-strong, currentColor); border-radius: 999px;
  background: var(--ground-raised, transparent); color: var(--ink, inherit); font: 600 14px/1 var(--sans, inherit); cursor: pointer; }
:where(button:hover:not(:disabled)) { border-color: var(--glow-dim, currentColor); background: var(--ground-sunken, transparent); }
:where(button:disabled) { opacity: .5; cursor: default; }
table.measures th button.sort { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; white-space: nowrap; }
table.measures th button.sort:hover, table.measures th[aria-sort] button.sort { text-decoration: underline; text-underline-offset: 2px; }
h3 { margin: 0 0 8px; font-size: 14px; }
`

  private messages?: VideoAnalysisMessages
  private language?: UfoLanguage
  private readonly fileInput: InputFileElement
  private readonly fromInput = document.createElement("input")
  private readonly toInput = document.createElement("input")
  private readonly polaritySelect = document.createElement("select")
  private readonly objectsInput = document.createElement("input")
  private readonly minSeenInput = document.createElement("input")
  private readonly heldInput = document.createElement("input")
  private tracks: PointTrack[] = []
  private measures: TrackMeasure[] = []
  /** The column the table of measures is sorted by (its index among the named columns), and which way; the objects' own order by default. */
  private sort = { column: 0, descending: false }
  private readonly table = document.createElement("table")
  /** Said over the table, out of its scrolling box: how many objects it measures. */
  private readonly measuresCaption = document.createElement("div")
  private readonly measuresScroll = document.createElement("div")
  private readonly chart = new SpectrumChart()
  private readonly world = document.createElement("section")
  private readonly fieldInput = VideoAnalysisElement.numberInput("0.01")
  private readonly fieldOutput = document.createElement("output")
  private readonly referenceMInput = VideoAnalysisElement.numberInput("0.1")
  private readonly referencePxInput = VideoAnalysisElement.numberInput("1")
  private readonly referenceOutput = document.createElement("output")
  private readonly distancesInput = document.createElement("input")
  private readonly cameraSpeedInput = VideoAnalysisElement.numberInput("1")
  private readonly cameraIndicatedInput = document.createElement("input")
  private readonly cameraHeightInput = VideoAnalysisElement.numberInput("10")
  private readonly cameraDepressionInput = VideoAnalysisElement.numberInput("0.1")

  private static numberInput(step: string): HTMLInputElement {
    const input = document.createElement("input")
    input.type = "number"
    input.min = "0"
    input.step = step
    return input
  }
  private readonly runButton = document.createElement("button")
  private readonly addButton = document.createElement("button")
  private readonly exportBar = document.createElement("div")
  /** The stretch the frames analysed were read from, and how many objects were looked for. */
  private analysedStretch?: { fromS: number, toS: number, objects?: number }

  /**
   * Who takes the objects followed into an account (an editor, see SightingEditorElement): given, the element offers to add them, and says
   * how many shapes it made of them. Absent, it only analyses.
   */
  onAdd?: (result: VideoAnalysisResult) => number
  private readonly video = document.createElement("video")
  /** What the video's file says of itself (see MediaMetadataElement), under the form: its device, its software, a warning when generated. */
  private readonly metadata = document.createElement(MediaMetadataElement.TAG) as MediaMetadataElement
  private readonly overlay = document.createElement("canvas")
  private readonly status = document.createElement("p")
  /** How far the analysis is, over the video while it runs. */
  private readonly progress = document.createElement("div")
  private file?: File
  private videoUrl?: string
  private meta?: VideoMeta
  private frames: AnalysedFrame[] = []
  private analysis?: VideoAnalysis
  private running = false
  private frameCallback?: number

  /** Resolves once the element's words are in. */
  readonly ready: Promise<void>

  constructor() {
    super()
    this.attachShadow({ mode: "open" })
    // A video of the reader's own, or one at an address (whose server has to let this page read it), as every file of the project is given.
    registerInputFile()
    MediaMetadataElement.register()
    this.fileInput = document.createElement(INPUT_FILE_ELEMENT_NAME) as InputFileElement
    this.fileInput.setAttribute("name", "video")
    this.fileInput.setAttribute("accept", "video/*,.mp4,.mov,.webm,.mkv")
    for (const input of [this.fromInput, this.toInput]) {
      input.type = "number"
      input.min = "0"
      input.step = "0.01"
      input.addEventListener("input", () => {
        this.boundStretch()
        if (this.boundMinSeen()) this.follow()
      })
    }
    this.fromInput.value = "0"
    this.heldInput.type = "checkbox"
    this.objectsInput.type = "number"
    this.objectsInput.min = "1"
    this.objectsInput.step = "1"
    this.objectsInput.addEventListener("input", () => this.follow())
    this.minSeenInput.type = "number"
    this.minSeenInput.min = "0"
    this.minSeenInput.step = "0.1"
    // Always said: what is kept when nothing else is asked for is shown, not implied by a blank.
    this.minSeenInput.required = true
    this.minSeenInput.value = String(VideoAnalysisElement.DEFAULT_MIN_SEEN_S)
    this.minSeenInput.addEventListener("input", () => {
      this.boundMinSeen()
      this.follow()
    })
    this.distancesInput.value = "1 5 20"
    this.distancesInput.size = 14
    this.cameraIndicatedInput.type = "checkbox"
    this.cameraIndicatedInput.checked = true
    for (const input of [this.fieldInput, this.referenceMInput, this.referencePxInput, this.distancesInput, this.cameraSpeedInput, this.cameraIndicatedInput,
      this.cameraHeightInput, this.cameraDepressionInput]) input.addEventListener("input", () => this.showMeasures())
    this.video.controls = true
    this.video.muted = true
    this.video.playsInline = true
    this.fileInput.addEventListener("filepick", event => void this.picked((event as CustomEvent<InputFilePick>).detail))
    this.runButton.addEventListener("click", () => this.running ? this.stop() : this.analyse())
    this.video.addEventListener("loadedmetadata", () => {
      this.sizeOverlay()
      this.boundStretch()
      this.boundMinSeen()
    })
    this.video.addEventListener("seeked", () => this.drawPoints())
    this.video.addEventListener("timeupdate", () => this.drawPoints())
    this.ready = this.loadLocale()
  }

  connectedCallback(): void {
    if (!this.shadowRoot!.childElementCount && this.messages) this.build()
  }

  disconnectedCallback(): void {
    this.stop()
    if (this.videoUrl) URL.revokeObjectURL(this.videoUrl)
    this.videoUrl = undefined
  }

  /** A video picked from the disk, or read from an address it was given. */
  private async picked(pick: InputFilePick): Promise<void> {
    if (pick.file) {
      this.load(pick.file)
      return
    }
    try {
      const blob = await (await fetch(pick.url)).blob()
      this.load(new File([blob], decodeURIComponent(new URL(pick.url, location.href).pathname.split("/").pop() || "video"), { type: blob.type }))
    } catch (error) {
      this.status.classList.add("error")
      this.status.textContent = (this.messages?.failed ?? "") + (error instanceof Error ? error.message : String(error))
    }
  }

  /** Gives the element a video to analyse, as if it had been picked (a recording's reference, a test), and the stretch to read when known. */
  load(file: File | undefined, fromS?: number, toS?: number): void {
    if (fromS !== undefined) this.fromInput.value = String(fromS)
    if (toS !== undefined) this.toInput.value = String(toS)
    this.stop()
    this.file = file
    this.metadata.source = file
    this.frames = []
    this.meta = undefined
    this.minSeenInput.removeAttribute("max")
    for (const input of [this.fromInput, this.toInput]) input.removeAttribute("max")
    if (this.videoUrl) URL.revokeObjectURL(this.videoUrl)
    this.videoUrl = file ? URL.createObjectURL(file) : undefined
    if (this.videoUrl) this.video.src = this.videoUrl
    else this.video.removeAttribute("src")
    this.runButton.disabled = !file
    this.status.textContent = ""
    this.drawPoints()
  }

  /** What is measured of each object followed (see TrackMeasures). */
  get measured(): readonly TrackMeasure[] {
    return this.measures
  }

  /** The objects followed through the frames analysed (see PointTracks). */
  get followed(): readonly PointTrack[] {
    return this.tracks
  }

  /** The frames analysed so far. */
  get analysed(): readonly AnalysedFrame[] {
    return this.frames
  }

  private async loadLocale(): Promise<void> {
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    this.messages = await VIDEO_ANALYSIS_MESSAGES.load(language)
    this.language = language
    this.build()
  }

  private build(): void {
    const m = this.messages!
    HintElement.register()
    const style = document.createElement("style")
    style.textContent = VideoAnalysisElement.CSS + HintElement.CSS + SpectrumChart.CSS
    const heading = document.createElement("h3")
    heading.append(m.heading, " ", HintElement.of(m.hint))
    const label = (text: string, field: HTMLElement, unit?: string, hint?: string) => {
      const element = document.createElement("label")
      element.append(text, " ", field)
      if (unit) element.append(" ", unit)
      if (hint) element.append(HintElement.of(hint))
      return element
    }
    this.polaritySelect.replaceChildren(
      new Option(m.polarityLight, "light"),
      new Option(m.polarityDark, "dark")
    )
    this.runButton.type = "button"
    this.runButton.className = "run"
    this.runButton.textContent = this.running ? m.stop : m.analyse
    this.runButton.disabled = !this.file
    this.addButton.type = "button"
    this.addButton.className = "add"
    this.addButton.textContent = m.addToAccount
    this.addButton.title = m.addToAccountHint
    this.addButton.hidden = true
    this.addButton.addEventListener("click", () => this.addToAccount())
    this.fileInput.messages = m
    this.exportBar.className = "form exports"
    this.exportBar.hidden = true
    this.exportBar.replaceChildren(...([["html", m.reportHtml], ["json", m.reportJson], ["print", m.reportPrint]] as const).map(([format, text]) => {
      const button = document.createElement("button")
      button.type = "button"
      button.textContent = text
      button.addEventListener("click", () => void this.export(format))
      return button
    }))
    const form = document.createElement("div")
    form.className = "form"
    form.append(
      label(m.file, this.fileInput),
      label(m.from, this.fromInput, "s"),
      label(m.to, this.toInput, "s", m.toHint),
      label(m.polarity, this.polaritySelect, undefined, m.polarityHint),
      label(m.objects, this.objectsInput, undefined, m.objectsHint),
      label(m.minSeen, this.minSeenInput, "s", m.minSeenHint),
      VideoAnalysisElement.checkbox(this.heldInput, m.heldBackground, m.heldBackgroundHint),
      this.runButton
    )
    const stage = document.createElement("div")
    stage.className = "stage"
    this.progress.className = "progress"
    this.progress.hidden = true
    this.progress.setAttribute("role", "status")
    stage.append(this.video, this.overlay, this.progress)
    this.status.className = "status"
    this.table.className = "measures"
    this.measuresCaption.className = "measures-caption"
    this.measuresScroll.className = "measures-scroll"
    this.measuresScroll.append(this.table)
    const worldHeading = document.createElement("h4")
    worldHeading.append(m.world, HintElement.of(m.worldHint))
    const row = (...children: (Node | string)[]) => {
      const div = document.createElement("div")
      div.className = "form"
      div.append(...children)
      return div
    }
    const cameraIndicated = document.createElement("label")
    cameraIndicated.append(this.cameraIndicatedInput, " ", m.cameraIndicated)
    this.world.className = "world"
    this.world.replaceChildren(worldHeading,
      row(label(m.field, this.fieldInput, "°", m.fieldHint), this.fieldOutput),
      row(m.reference, HintElement.of(m.referenceHint), label(m.referenceLength, this.referenceMInput, "m"), label(m.referenceOnScreen, this.referencePxInput, "px"), this.referenceOutput),
      row(label(m.distances, this.distancesInput, "km", m.distancesHint)),
      row(m.camera, HintElement.of(m.cameraHint), label(m.cameraSpeed, this.cameraSpeedInput, "kt"), cameraIndicated,
        label(m.cameraHeight, this.cameraHeightInput, "m"), label(m.cameraDepression, this.cameraDepressionInput, "°")))
    this.world.hidden = true
    this.shadowRoot!.replaceChildren(style, heading, form, this.metadata, stage, this.status, this.addButton, this.measuresCaption, this.measuresScroll, this.chart.element, this.world, this.exportBar)
    this.chart.element.hidden = true
  }

  private async analyse(): Promise<void> {
    const m = this.messages
    if (!this.file || !m) return
    const { VideoAnalysis } = await import("./VideoAnalysis.js")
    this.analysis ??= new VideoAnalysis()
    this.frames = []
    this.running = true
    this.runButton.textContent = m.stop
    this.status.classList.remove("error")
    this.status.textContent = ""
    this.showRunning(true)
    const fromS = Number(this.fromInput.value) || 0
    const toS = this.toInput.value === "" ? undefined : Number(this.toInput.value)
    this.analysedStretch = { fromS, toS: toS ?? 0 }
    const polarity = this.polaritySelect.value === "dark" ? "dark" : "light"
    let total = 0
    try {
      await this.analysis.run(this.file, fromS, toS, { polarity }, this.heldInput.checked, meta => {
        this.meta = meta
        total = Math.round(((toS ?? meta.durationS) - fromS) * meta.frameRate)
        this.analysedStretch = { fromS, toS: toS ?? meta.durationS }
      }, frame => {
        this.frames.push(frame)
        this.progress.textContent = m.progress.replace("{done}", String(frame.index + 1)).replace("{total}", String(total))
        // The video follows the frames as they are read: it shows the one just analysed, and its points so far, once its last seek is done.
        if (!this.video.seeking) this.video.currentTime = frame.t
      })
      this.summarize()
      this.follow()
    } catch (error) {
      if (this.running) {
        this.status.classList.add("error")
        this.status.textContent = m.failed + (error instanceof Error ? error.message : String(error))
      }
    } finally {
      this.running = false
      this.showRunning(false)
      this.runButton.textContent = m.analyse
      this.drawPoints()
    }
  }

  private stop(): void {
    this.analysis?.stop()
    if (this.running && this.messages) {
      this.summarize()
      this.follow()
    }
    this.running = false
    this.showRunning(false)
    if (this.messages) this.runButton.textContent = this.messages.analyse
  }

  /** While the analysis runs, the video is its to move: its controls are taken away and how far it is is said over it. */
  private showRunning(running: boolean): void {
    if (running) {
      this.video.pause()
      this.progress.textContent = ""
    }
    this.video.controls = !running
    this.progress.hidden = !running
  }

  private summarize(): void {
    const m = this.messages!
    const counts = this.frames.map(frame => frame.points.length)
    const mean = counts.length ? counts.reduce((a, b) => a + b, 0) / counts.length : 0
    const format = new Intl.NumberFormat(this.language, { maximumFractionDigits: 1 })
    this.status.textContent = m.summary.replace("{frames}", String(counts.length)).replace("{points}", format.format(mean))
      .replace("{most}", String(counts.length ? Math.max(...counts) : 0))
  }

  /** Follows the points of the frames analysed into tracks (see PointTracks), as many as are looked for. */
  private follow(): void {
    const m = this.messages
    const objects = this.objectsInput.value === "" ? undefined : Math.max(1, Math.round(Number(this.objectsInput.value)))
    // Said in seconds, counted in frames: the same duration whatever the video's frame rate.
    const minSeen = Math.max(1, Math.round(this.minSeenS() * (this.meta?.frameRate || 30)))
    this.tracks = this.frames.length ? PointTracks.follow(this.frames, { objects, minSeen }) : []
    if (m && this.tracks.length) {
      this.status.textContent = m.tracked.replace("{count}", String(this.tracks.length))
    }
    this.measures = this.tracks.length ? TrackMeasures.of(this.tracks, this.meta?.frameRate || 30) : []
    this.addButton.hidden = !this.onAdd || this.tracks.length === 0
    this.exportBar.hidden = this.measures.length === 0
    this.showMeasures()
    this.drawPoints()
  }

  /** The stretch read is within the video: "from" and "to" stop at its duration, once known, and a later second is brought back to it. */
  private boundStretch(): void {
    const videoS = this.meta?.durationS ?? this.video.duration
    if (!Number.isFinite(videoS) || videoS <= 0) return
    const max = Math.floor(videoS * 100) / 100
    for (const input of [this.fromInput, this.toInput]) {
      input.max = String(max)
      if (input.value !== "" && Number(input.value) > max) input.value = String(max)
    }
  }

  /**
   * No object can be seen longer than the stretch read lasts (from "from" to "to", or to the end of the video): the field stops there, once
   * known, and a longer value is brought back to it.
   */
  private boundMinSeen(): boolean {
    const videoS = this.meta?.durationS ?? this.video.duration
    const fromS = Number(this.fromInput.value) || 0
    const toS = this.toInput.value === "" ? videoS : Math.min(Number(this.toInput.value), Number.isFinite(videoS) ? videoS : Infinity)
    const durationS = toS - fromS
    if (!Number.isFinite(durationS) || durationS <= 0) return false
    const max = Math.floor(durationS * 10) / 10
    this.minSeenInput.max = String(max)
    if (this.minSeenInput.value === "" || Number(this.minSeenInput.value) <= max) return false
    this.minSeenInput.value = String(max)
    return true
  }

  /** The shortest an object must be seen for its track to be kept, in seconds, when said. */
  private minSeenS(): number {
    const value = Number(this.minSeenInput.value)
    return this.minSeenInput.value === "" || !Number.isFinite(value) || value < 0 ? VideoAnalysisElement.DEFAULT_MIN_SEEN_S : value
  }

  /** The colour a track is drawn in over the video: its series colour (see SpectrumChart), the light steps, which a grey picture shows. */
  private static colourOf(k: number): string {
    return SeriesStyle.colour(k)
  }

  /** The table of what is measured of each object, and the chart of their light's spectra. */
  private showMeasures(): void {
    const m = this.messages
    this.table.replaceChildren()
    this.measuresCaption.replaceChildren()
    this.measuresCaption.hidden = this.measuresScroll.hidden = !m || !this.measures.length
    if (!m || !this.measures.length) {
      this.chart.element.hidden = true
      this.world.hidden = true
      return
    }
    const number = (digits: number) => new Intl.NumberFormat(this.language, { minimumFractionDigits: digits, maximumFractionDigits: digits })
    const hz = (beat?: Beat) => beat ? `${number(2).format(beat.hz)} Hz` : "–"
    const percent = (share?: number) => share === undefined ? "–" : `${number(0).format(share * 100)} %`
    const times = (beat?: Beat) => beat ? `×${number(0).format(beat.prominence)}` : "–"
    const px = (value?: number) => value === undefined ? "–" : `${number(2).format(value)} px`
    this.table.setAttribute("aria-label", m.measuresOf.replace("{count}", String(this.measures.length)))
    this.measuresCaption.append(m.measuresOf.replace("{count}", String(this.measures.length)), HintElement.of(m.measuresHint))
    const head = this.table.createTHead()
    const groups = head.insertRow()
    const cell = (row: HTMLTableRowElement, text: string, span = 1) => {
      const th = document.createElement("th")
      th.textContent = text
      th.colSpan = span
      row.append(th)
    }
    cell(groups, "")
    cell(groups, "")
    cell(groups, "")
    cell(groups, "")
    cell(groups, m.light, 4)
    cell(groups, m.size, 2)
    cell(groups, m.position, 2)
    // What is known of the camera and the scene puts each object in the world, in columns of their own after what the picture shows.
    const world = this.worldColumns(m)
    if (world.labels.length) cell(groups, m.world, world.labels.length)
    // Each row is its object's measures, with the key each column sorts on: undefined where nothing was measured, which sorts last.
    const frameRate = this.meta?.frameRate || 30
    const rows = this.measures.map((measure, k) => {
      const b = measure.brightness
      const seen = this.tracks.find(track => track.label === measure.label)?.seen ?? 0
      const seenS = seen / frameRate
      const cells: [string, number | undefined][] = [
        [measure.label, k],
        [m.seconds.replace("{s}", number(1).format(seenS)), seenS],
        [number(0).format(seen), seen],
        [`${number(0).format(measure.rate.speedPxS)} px/s`, measure.rate.speedPxS],
        [hz(b), b?.hz], [percent(b?.amplitude), b?.amplitude], [times(b), b?.prominence], [percent(b?.halfShare), b?.halfShare],
        [measure.sizePx === undefined ? "–" : `${number(1).format(measure.sizePx)} px`, measure.sizePx],
        [hz(measure.size), measure.size?.hz],
        [px(measure.position?.atBeatPx), measure.position?.atBeatPx], [px(measure.position?.atHalfPx), measure.position?.atHalfPx],
        ...world.cellsOf(k)
      ]
      return { k, cells }
    })
    const names = head.insertRow()
    const labels = [m.object, m.seenFor, m.seenFrames, m.rate, m.lightBeat, m.amplitude, m.standsOut, m.half, m.onScreen, m.sizeBeat, m.atBeat, m.atHalf, ...world.labels]
    // A column gone (the world's, its inputs emptied) sorts by the objects' own order again.
    if (this.sort.column >= labels.length) this.sort = { column: 0, descending: false }
    labels.forEach((label, column) => {
      const th = document.createElement("th")
      th.scope = "col"
      const sorted = this.sort.column === column
      if (sorted) th.setAttribute("aria-sort", this.sort.descending ? "descending" : "ascending")
      const button = document.createElement("button")
      button.type = "button"
      button.className = "sort"
      button.title = m.sortBy.replace("{column}", label)
      button.textContent = sorted && column > 0 ? `${label} ${this.sort.descending ? "▾" : "▴"}` : label
      button.addEventListener("click", () => {
        // The same column again turns it round; another starts from its largest, the objects' own order from A.
        this.sort = sorted ? { column, descending: !this.sort.descending } : { column, descending: column > 0 }
        this.showMeasures()
      })
      th.append(button)
      names.append(th)
    })
    const { column, descending } = this.sort
    rows.sort((a, z) => {
      const x = a.cells[column][1], y = z.cells[column][1]
      if (x === undefined || y === undefined) return x === y ? a.k - z.k : x === undefined ? 1 : -1
      return (descending ? y - x : x - y) || a.k - z.k
    })
    const body = this.table.createTBody()
    for (const { k, cells } of rows) {
      const row = body.insertRow()
      const name = row.insertCell()
      // Its line is the object's, wherever the sort puts its row.
      name.append(SeriesStyle.swatchElement(k), cells[0][0])
      for (const [text] of cells.slice(1)) row.insertCell().textContent = text
    }
    this.chart.show(this.measures, { frequency: m.frequency, title: m.spectrum, language: this.language })
  }

  /** Hands out the analysis as a page, its data, or the page printed (see VideoAnalysisExport, loaded only now). */
  private async export(format: "html" | "json" | "print"): Promise<void> {
    const m = this.messages
    if (!m || !this.file || !this.meta || !this.analysedStretch) return
    const { VideoAnalysisExport } = await import("./VideoAnalysisExport.js")
    const objects = this.objectsInput.value === "" ? undefined : Math.max(1, Math.round(Number(this.objectsInput.value)))
    const settings = {
      video: { name: this.file.name, width: this.meta.width, height: this.meta.height, frameRate: this.meta.frameRate, durationS: this.meta.durationS },
      fromS: this.analysedStretch.fromS, toS: this.analysedStretch.toS,
      options: { polarity: this.polaritySelect.value === "dark" ? "dark" as const : "light" as const },
      ...(this.heldInput.checked ? { heldBackground: true } : {}),
      ...(objects !== undefined ? { objects } : {}),
      minSeenS: this.minSeenS(),
      analysedAt: new Date().toISOString(),
      software: `UfoAtHome ${__APP_VERSION__}`
    }
    VideoAnalysisExport.export(format, settings, this.frames.length, this.tracks, this.measures, this.worldInputs, m, this.language ?? "en")
  }

  /** Hands the objects followed to whoever takes them into an account, and says how many shapes it made of them. */
  private addToAccount(): void {
    const m = this.messages
    if (!this.onAdd || !m || !this.tracks.length) return
    const count = this.onAdd({ tracks: this.tracks, measures: this.measures, width: this.meta?.width ?? this.video.videoWidth, height: this.meta?.height ?? this.video.videoHeight })
    this.status.textContent = m.added.replace("{count}", String(count))
  }

  /** The title of the shape an object becomes, in this element's language. */
  shapeTitle(label: string): string {
    return (this.messages?.shapeTitle ?? "{label}").replace("{label}", label)
  }

  /** A checkbox with its label after it and its hint. */
  private static checkbox(input: HTMLInputElement, text: string, hint: string): HTMLLabelElement {
    const element = document.createElement("label")
    element.append(input, " ", text, HintElement.of(hint))
    return element
  }

  /** A number the person entered, undefined when blank or not one. */
  private static valueOf(input: HTMLInputElement): number | undefined {
    const value = Number(input.value.replace(",", "."))
    return input.value.trim() === "" || !Number.isFinite(value) ? undefined : value
  }

  /**
   * What each object's size and rate on the screen are in the world (see Kinematics), from whatever is entered: at the distance of a known
   * length, at each distance supposed (given the field), and, for a camera on an aircraft holding the ground, the speed over the ground a
   * targeting system gives it and the height a still object showing it would be at: the measures' columns of it, and what the inputs
   * work out beside them (the angle of a pixel, the distance of the known length).
   */
  private worldColumns(m: VideoAnalysisMessages): { labels: string[], cellsOf: (k: number) => [string, number | undefined][] } {
    this.world.hidden = this.measures.length === 0
    const world = Kinematics.world(this.measures, this.worldInputs, this.meta?.width ?? this.video.videoWidth)
    const decimals = (digits: number) => new Intl.NumberFormat(this.language, { maximumFractionDigits: digits, minimumFractionDigits: 0 })
    this.fieldOutput.textContent = world.radPerPx ? "= " + m.perPixel.replace("{value}", decimals(1).format(world.radPerPx * 1e6)) : ""
    const distanceText = (metres: number) => metres >= 1000 ? `${decimals(1).format(metres / 1000)} km` : `${decimals(0).format(metres)} m`
    const speedText = (ms: number) => `${decimals(0).format(ms * 3.6)} km/h`
    // In miles an hour as well where it is what a military report states: the speed a targeting system gives over the ground.
    const reportedSpeedText = (ms: number) => `${speedText(ms)} (${decimals(0).format(ms / Kinematics.MPH_MS)} mph)`
    const sizeText = (metres?: number) => metres === undefined ? "–" : metres >= 1 ? `${decimals(1).format(metres)} m` : `${decimals(0).format(metres * 100)} cm`
    this.referenceOutput.textContent = world.referenceDistanceM !== undefined ? m.referenceDistance.replace("{distance}", distanceText(world.referenceDistanceM)) : ""
    const first = world.objects[0]
    const labels: string[] = []
    if (first?.atReference) labels.push(m.atReference)
    for (const at of first?.atDistances ?? []) labels.push(m.atDistance.replace("{distance}", distanceText(at.distanceM)))
    const airborne = world.trueAirspeedMs !== undefined
    if (airborne) labels.push(m.groundSpeed, m.stillHeight, m.sizeThere)
    // Each sorts on its speed, or on its height or its size where that is what it says.
    const cellsOf = (k: number): [string, number | undefined][] => {
      const object = world.objects[k]
      if (!object) return labels.map(() => ["–", undefined])
      const cells: [string, number | undefined][] = []
      if (first?.atReference) cells.push(object.atReference ? [`${speedText(object.atReference.speedMs)} · ${sizeText(object.atReference.sizeM)}`, object.atReference.speedMs] : ["–", undefined])
      for (const at of object.atDistances) cells.push([`${speedText(at.speedMs)} · ${sizeText(at.sizeM)}`, at.speedMs])
      if (airborne) {
        const there = object.airborne
        cells.push(there ? [reportedSpeedText(there.groundSpeedMs), there.groundSpeedMs] : ["–", undefined],
          there?.stillHeightM === undefined ? [m.noHeight, undefined] : [distanceText(there.stillHeightM), there.stillHeightM],
          [sizeText(there?.metresPerPixelThere), there?.metresPerPixelThere])
      }
      return cells
    }
    return { labels, cellsOf }
  }

  /** What is entered of the camera and the scene (see Kinematics.world). */
  get worldInputs(): WorldInputs {
    const valueOf = VideoAnalysisElement.valueOf
    const lengthM = valueOf(this.referenceMInput)
    const lengthPx = valueOf(this.referencePxInput)
    const knots = valueOf(this.cameraSpeedInput)
    const heightM = valueOf(this.cameraHeightInput)
    const depressionDeg = valueOf(this.cameraDepressionInput)
    return {
      fieldDeg: valueOf(this.fieldInput),
      reference: lengthM && lengthPx ? { lengthM, lengthPx } : undefined,
      distancesM: this.distancesInput.value.split(/[\s;]+/).map(v => Number(v.replace(",", "."))).filter(v => Number.isFinite(v) && v > 0).map(km => km * 1000),
      camera: knots && heightM && depressionDeg ? { knots, indicated: this.cameraIndicatedInput.checked, heightM, depressionDeg } : undefined
    }
  }

  private sizeOverlay(): void {
    this.overlay.width = this.video.videoWidth
    this.overlay.height = this.video.videoHeight
    this.drawPoints()
  }

  /** The frame analysed nearest the video's current time, if one is within half a frame of it. */
  private frameAt(t: number): AnalysedFrame | undefined {
    if (!this.frames.length) return undefined
    let best = this.frames[0]
    for (const frame of this.frames) if (Math.abs(frame.t - t) < Math.abs(best.t - t)) best = frame
    const half = 0.5 / (this.meta?.frameRate || 30)
    return Math.abs(best.t - t) <= half ? best : undefined
  }

  /**
   * Each object followed as it is in the frame shown: a circle in its colour where it was seen (dashed where it was only expected), its
   * letter beside, and its last half second behind it.
   */
  private drawTracks(context: CanvasRenderingContext2D, frame: AnalysedFrame): void {
    const scale = this.overlay.width / 640
    const r = Math.max(6, 4 * scale)
    context.lineWidth = Math.max(1.5, scale)
    context.font = `${Math.round(Math.max(11, 8 * scale))}px system-ui, sans-serif`
    const trail = Math.round((this.meta?.frameRate || 30) / 2)
    this.tracks.forEach((track, k) => {
      const at = track.samples.findIndex(sample => sample.index === frame.index)
      if (at < 0) return
      const colour = VideoAnalysisElement.colourOf(k)
      context.strokeStyle = colour
      context.fillStyle = colour
      context.setLineDash(SeriesStyle.dash(k).map(length => length * context.lineWidth / 2))
      context.beginPath()
      track.samples.slice(Math.max(0, at - trail), at + 1).forEach((sample, i) => i ? context.lineTo(sample.x, sample.y) : context.moveTo(sample.x, sample.y))
      context.globalAlpha = 0.6
      context.stroke()
      context.globalAlpha = 1
      const sample = track.samples[at]
      context.setLineDash(sample.point ? [] : [3, 3])
      context.beginPath()
      context.arc(sample.x, sample.y, r, 0, 2 * Math.PI)
      context.stroke()
      context.setLineDash([])
      context.fillText(track.label, sample.x + r + 2, sample.y - r)
    })
  }

  /** Circles the moving points of the frame shown, following the video frame by frame while it plays. */
  private drawPoints(): void {
    const context = this.overlay.getContext("2d")
    if (!context) return
    context.clearRect(0, 0, this.overlay.width, this.overlay.height)
    const frame = this.frameAt(this.video.currentTime)
    if (frame && this.tracks.length) {
      this.drawTracks(context, frame)
    } else if (frame) {
      context.strokeStyle = "#ff3b30"
      context.lineWidth = Math.max(1.5, this.overlay.width / 640)
      const r = Math.max(6, this.overlay.width / 160)
      for (const point of frame.points) {
        context.beginPath()
        context.arc(point.x, point.y, r, 0, 2 * Math.PI)
        context.stroke()
      }
      if (!this.running && this.messages) {
        this.status.textContent = this.messages.framePoints.replace("{count}", String(frame.points.length))
      }
    }
    if (!this.video.paused && this.frameCallback === undefined && "requestVideoFrameCallback" in this.video) {
      this.frameCallback = this.video.requestVideoFrameCallback(() => {
        this.frameCallback = undefined
        this.drawPoints()
      })
    }
  }
}

if (!customElements.get(VideoAnalysisElement.TAG)) customElements.define(VideoAnalysisElement.TAG, VideoAnalysisElement)
