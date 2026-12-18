import type { DecorObject } from "../engine/model/Decor.js"
import type { SightingEditorMessages } from "./messages/SightingEditorMessages.js"

type Correction = DecorObject["historicalCorrection"]

/** Dates describe evidence for the selected recording. They are not playback times. */
export function historicalDate(text: string): boolean {
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(text)) return false
  const day = text + "0000-01-01".slice(text.length)
  const value = new Date(day + "T00:00:00Z")
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0, 10) === day
}

export class DecorHistory {
  private readonly date: HTMLInputElement
  private readonly source: HTMLInputElement
  private readonly sourceDate: HTMLInputElement
  private readonly remove: HTMLButtonElement
  private object?: DecorObject
  private labels: SightingEditorMessages["decorHistory"]

  constructor(private readonly panel: HTMLDetailsElement, labels: SightingEditorMessages["decorHistory"],
              private readonly commit: (id: string, value: Correction) => void) {
    this.labels = labels
    this.date = panel.querySelector<HTMLInputElement>("#decor-history-date")!
    this.source = panel.querySelector<HTMLInputElement>("#decor-history-source")!
    this.sourceDate = panel.querySelector<HTMLInputElement>("#decor-history-source-date")!
    this.remove = panel.querySelector<HTMLButtonElement>("#decor-history-remove")!
    this.remove.onclick = () => {
      if (this.object) this.commit(this.object.id, undefined)
    }
    panel.querySelector<HTMLButtonElement>("#decor-history-save")!.onclick = () => this.save()
    for (const input of [this.date, this.source, this.sourceDate]) {
      input.oninput = () => input.setCustomValidity("")
    }
    this.translate(labels)
  }

  translate(labels: SightingEditorMessages["decorHistory"]): void {
    this.labels = labels
    this.panel.querySelector("p")!.textContent = labels.help
    this.panel.querySelectorAll("label span").forEach((span, i) => {
      span.textContent = [labels.date, labels.source, labels.sourceDate][i]
    })
    this.panel.querySelector("#decor-history-save")!.textContent = labels.save
    this.remove.textContent = labels.remove
    this.caption()
  }

  private caption(): void {
    const saved = this.object?.historicalCorrection
    this.panel.querySelector("summary")!.textContent = saved
      ? this.labels.title + " · " + saved.date + " · " + saved.source : this.labels.title
  }

  show(object?: DecorObject): void {
    this.panel.hidden = !object || object.kind === "observer"
    const saved = object?.historicalCorrection
    const changed = this.object?.id !== object?.id || this.object?.historicalCorrection !== saved
    this.object = object
    if (!changed) return
    this.date.value = saved?.date ?? ""
    this.source.value = saved?.source ?? ""
    this.sourceDate.value = saved?.sourceDate ?? ""
    this.remove.hidden = !saved
    for (const input of [this.date, this.source, this.sourceDate]) input.setCustomValidity("")
    this.caption()
  }

  private save(): void {
    const object = this.object
    if (!object) return
    const date = this.date.value.trim(), source = this.source.value.trim(), sourceDate = this.sourceDate.value.trim()
    this.date.setCustomValidity(historicalDate(date) ? "" : this.labels.invalid)
    this.source.setCustomValidity(source ? "" : this.labels.missing)
    this.sourceDate.setCustomValidity(!sourceDate || historicalDate(sourceDate) ? "" : this.labels.invalid)
    if (![this.date, this.source, this.sourceDate].every(input => input.reportValidity())) return
    const surveyPosition = object.historicalCorrection?.surveyPosition ??
      (object.origin ? { eastM: object.eastM, northM: object.northM } : undefined)
    this.commit(object.id, { date, source, ...(sourceDate && { sourceDate }), ...(surveyPosition && { surveyPosition }) })
  }
}
