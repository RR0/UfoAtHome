import type { MediaMetadataResult, MetadataSignal } from "../../engine/media/MediaMetadata.js"
import { HostLocale, selectLocale } from "../../i18n/locale.js"
import { HintElement } from "../HintElement.js"
import { MessageStyle } from "../MessageStyle.js"
import type { MediaMetadataMessages } from "../messages/MediaMetadataMessages.js"
import { MEDIA_METADATA_MESSAGES, UFO_SUPPORTED_LANGUAGES, type UfoLanguage } from "../messages/index.js"

/**
 * What a picture's or a video's file says of itself (see MediaMetadata), folded under its heading: a warning first when it says it was
 * generated or made up of generated parts, then what else it says of how it was made, then every field it holds, by kind. It unfolds by
 * itself when there is a warning to read or the file could not be read. Its source is a file, or an
 * address (a reference's data: address keeps the file picked from the disk). What reads it is loaded once a source is given.
 *
 *     <rr0-media-metadata></rr0-media-metadata>   element.source = file | "data:…" | "https://…"
 */
export class MediaMetadataElement extends HTMLElement {
  static readonly TAG = "rr0-media-metadata"

  private static readonly CSS = `
/* In a form laid out as a grid, a row of its own: its table needs the width. */
:host { display: block; grid-column: 1 / -1; font-size: 13px; line-height: 1.4; }
:host([hidden]) { display: none; }
.heading { font-weight: 600; }
.count { opacity: .75; margin-left: .3em; }
ul { margin: 4px 0 0; padding: 0 0 0 1.1em; display: grid; gap: 2px; }
li.${MessageStyle.WARNING} { font-weight: 600; }
summary { cursor: pointer; }
h4 { margin: 8px 0 2px; font-size: 12px; font-weight: 600; opacity: .8; }
table { border-collapse: collapse; width: 100%; font-size: 12px; }
td { padding: 1px 6px 1px 0; vertical-align: top; overflow-wrap: anywhere; }
td:first-child { white-space: nowrap; opacity: .75; width: 1%; }
${HintElement.CSS}
${MessageStyle.CSS}
`

  static register(): void {
    if (!customElements.get(MediaMetadataElement.TAG)) customElements.define(MediaMetadataElement.TAG, MediaMetadataElement)
  }

  private messages?: MediaMetadataMessages
  private sourceGiven?: Blob | string
  private result?: MediaMetadataResult
  private error?: string
  private reading = 0

  constructor() {
    super()
    this.attachShadow({ mode: "open" })
  }

  connectedCallback(): void {
    if (!this.messages) void this.loadLocale()
  }

  /** The file, or its address, to say the metadata of; undefined for none, which hides the element. */
  set source(source: Blob | string | undefined) {
    if (source === this.sourceGiven) return
    this.sourceGiven = source
    this.result = undefined
    this.error = undefined
    this.draw()
    if (source === undefined || source === "") return
    const reading = ++this.reading
    void import("./MediaMetadataReader.js")
      .then(({ MediaMetadataReader }) => typeof source === "string" ? MediaMetadataReader.readSource(source) : MediaMetadataReader.read(source))
      .then(result => {
        if (reading !== this.reading) return
        this.result = result
        this.draw()
      }, (error: unknown) => {
        if (reading !== this.reading) return
        this.error = error instanceof Error ? error.message : String(error)
        this.draw()
      })
  }

  get source(): Blob | string | undefined {
    return this.sourceGiven
  }

  /** What was read of the source, once it has been. */
  get metadata(): MediaMetadataResult | undefined {
    return this.result
  }

  private async loadLocale(): Promise<void> {
    const language = selectLocale(HostLocale.preferencesFor(this), UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    this.messages = await MEDIA_METADATA_MESSAGES.load(language)
    this.draw()
  }

  private draw(): void {
    const m = this.messages
    const root = this.shadowRoot!
    this.hidden = this.sourceGiven === undefined || this.sourceGiven === ""
    if (!m || this.hidden) {
      root.replaceChildren()
      return
    }
    const style = document.createElement("style")
    style.textContent = MediaMetadataElement.CSS
    const details = document.createElement("details")
    const summary = document.createElement("summary")
    summary.append(Object.assign(document.createElement("span"), { className: "heading", textContent: m.heading }), HintElement.of(m.hint))
    details.append(summary)
    if (this.error !== undefined) {
      details.open = true
      details.append(Object.assign(document.createElement("p"), { className: MessageStyle.ERROR, textContent: m.unreadable.replace("{error}", this.error) }))
    } else if (!this.result) {
      details.append(Object.assign(document.createElement("p"), { className: MessageStyle.INFO, textContent: m.loading }))
    } else {
      const fields = this.result.groups.reduce((sum, group) => sum + group.entries.length, 0)
      if (fields > 0) summary.append(Object.assign(document.createElement("span"), { className: "count", textContent: m.all.replace("{count}", String(fields)) }))
      const list = document.createElement("ul")
      for (const signal of this.result.signals) list.append(this.signalItem(signal, m))
      if (list.childElementCount > 0) details.append(list)
      details.open = this.result.signals.some(signal => signal.level === "warning")
      if (fields === 0) {
        details.append(Object.assign(document.createElement("p"), { className: MessageStyle.INFO, textContent: m.nothing }))
      } else {
        for (const group of this.result.groups) {
          details.append(Object.assign(document.createElement("h4"), { textContent: MediaMetadataElement.groupName(group.name, m) }))
          const table = document.createElement("table")
          for (const entry of group.entries) {
            const row = table.insertRow()
            row.insertCell().textContent = entry.key
            row.insertCell().textContent = entry.value
          }
          details.append(table)
        }
      }
    }
    const nodes: Node[] = [style, details]
    root.replaceChildren(...nodes)
  }

  /** What a kind of metadata is called: by its name, or, a track, by its kind and its number. */
  private static groupName(name: string, m: MediaMetadataMessages): string {
    const track = name.match(/^(video-track|audio-track)-(\d+)$/)
    if (track && m.groups[track[1]]) return m.groups[track[1]].replace("{n}", track[2])
    return m.groups[name] ?? name
  }

  private signalItem(signal: MetadataSignal, m: MediaMetadataMessages): HTMLLIElement {
    // Content Credentials name what made the file, when they do: said after them, in parentheses.
    const detail = signal.kind === "contentCredentials" ? (signal.detail ? ` (${signal.detail})` : "") : signal.detail
    return Object.assign(document.createElement("li"), {
      className: signal.level === "warning" ? MessageStyle.WARNING : MessageStyle.INFO,
      textContent: m.signals[signal.kind].replace("{detail}", detail)
    })
  }
}
