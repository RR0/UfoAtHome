import { ObserverMapsStated, type ObserverMapImage, type ObserverMaps, type ObserverMapSource } from "../engine/model/ObserverMaps.js"
import type { SaidText } from "../engine/model/SaidText.js"
import { XyzImageryProvider } from "../modules/providers/terrain/XyzImageryProvider.js"
import { ElementList } from "./ElementList.js"
import { HintElement } from "./HintElement.js"
import { INPUT_FILE_ELEMENT_NAME, register as registerInputFile, type InputFileElement, type InputFileMessages, type InputFilePick } from "./InputFileElement.js"
import { MessageStyle } from "./MessageStyle.js"
import { QuantityInputElement } from "./QuantityInputElement.js"
import type { ValuePanelHost } from "./ValueBasis.js"
import type { MapsMessages } from "./messages/MapsMessages.js"

/** What the panel needs of the editor holding it. */
export interface MapsHost extends ValuePanelHost {
  read(text: SaidText | undefined): string
  write(previous: SaidText | undefined, text: string): SaidText | undefined
  /** The middle of the ground the witness's map shows, and its width: undefined while the recording says of no place. */
  ground(): { lat: number, lng: number, widthM: number } | undefined
  /** The recording changed under a hand that has not let go: shown, but no step to undo of its own. */
  moving(): void
  /** Has the image of this id placed by hand on the map, or none. */
  place(id: string | undefined): void
  /** Has the map open on this source, or on today's photograph, and keeps it: false when its service did not answer. */
  choose(source: ObserverMapSource | undefined): Promise<boolean>
  /** Opens the section this is in, and shows it. */
  reveal(element: HTMLElement): void
  /** Why the file of an image could not be read. */
  problem(src: string): string | undefined
  /** What to say of an image that weighs on the recording holding it. */
  embedded(src: string): string | undefined
}

/**
 * The sections of the editor that say what the witness's map is drawn on beside the maps known here (see ObserverMaps): the maps of other
 * services, by the address of their tiles, and the images laid over whichever map is shown, each placed by its figures or by hand on the map.
 * An image given as a map covers no ground of its own accord: it becomes one of the images, to be placed.
 */
export class MapsPanel {
  private messages?: MapsMessages
  private fileMessages?: InputFileMessages
  private readonly sources: ElementList
  private readonly images: ElementList
  private readonly sourceBody = document.createElement("div")
  private readonly imageBody = document.createElement("div")
  private readonly sourceStatus = document.createElement("span")
  private readonly imageStatus = document.createElement("span")
  private sourceId?: string
  private imageId?: string
  private placing = false

  constructor(private readonly sourcesRoot: HTMLElement, private readonly imagesRoot: HTMLElement, private readonly host: MapsHost) {
    registerInputFile()
    const list = (root: HTMLElement, body: HTMLElement, status: HTMLElement, name: string, onSelect: (id: string) => void, onAdd: () => void, onRemove: () => void) => {
      const holder = root.querySelector<HTMLElement>(".maps-body")!
      const made = new ElementList({ header: holder, body, ids: { list: name, remove: `delete-${name}`, add: `add-${name}` }, onSelect, onAdd, onRemove })
      status.id = `${name}-status`
      status.setAttribute("role", "status")
      holder.append(body, status)
      return made
    }
    this.sources = list(sourcesRoot, this.sourceBody, this.sourceStatus, "map-source",
      id => { this.sourceId = id; this.renderSource() }, () => this.addSource(), () => this.removeSource())
    this.images = list(imagesRoot, this.imageBody, this.imageStatus, "map-image",
      id => { this.imageId = id; this.stopPlacing(); this.renderImage() }, () => this.addImage(), () => this.removeImage())
  }

  /** Its words, and those of the field a file is given by. */
  localize(messages: MapsMessages, file: InputFileMessages): void {
    this.messages = messages
    this.fileMessages = file
    this.sourcesRoot.querySelector(".section-title")!.replaceChildren(messages.sourcesTitle, " ", HintElement.of(messages.sourcesHint))
    this.imagesRoot.querySelector(".section-title")!.replaceChildren(messages.imagesTitle, " ", HintElement.of(messages.imagesHint))
    this.sources.setLabels({ list: messages.sources, add: messages.addSource, remove: messages.removeSource, empty: messages.noSource })
    this.images.setLabels({ list: messages.images, add: messages.addImage, remove: messages.removeImage, empty: messages.noImage })
    this.render()
  }

  /** Draws both again from the recording: a recording read, an undo. */
  render(): void {
    if (!this.messages) return
    if (this.placing && !this.image) this.stopPlacing()
    this.renderSource()
    this.renderImage()
  }

  private get maps(): ObserverMaps {
    return this.host.sighting().maps ?? {}
  }

  private get source(): ObserverMapSource | undefined {
    return this.maps.sources?.find(source => source.id === this.sourceId) ?? this.maps.sources?.[0]
  }

  private get image(): ObserverMapImage | undefined {
    return this.maps.images?.find(image => image.id === this.imageId) ?? this.maps.images?.[0]
  }

  private write(change: Partial<ObserverMaps>): void {
    this.host.editing()
    const sighting = this.host.sighting()
    sighting.maps = ObserverMapsStated.written({ ...sighting.maps, ...change })
    this.host.changed()
  }

  // ---- The maps of other services.

  /** The source picked, with what became of keeping its map (`kept`), when that was just tried. */
  renderSource(kept = true): void {
    const { messages, source } = this
    if (!messages) return
    this.sourceId = source?.id
    this.sources.setItems((this.maps.sources ?? []).map(each => ({ id: each.id, label: each.name || each.id })), source?.id)
    this.sourceBody.replaceChildren()
    MessageStyle.show(this.sourceStatus, undefined)
    if (!source) return
    const path = `maps.sources.${this.maps.sources!.indexOf(source)}`
    const text = (key: "name" | "period" | "credit" | "creditUrl", label: string, type = "text", hint?: string) =>
      this.field(label, `${path}.${key}`, type, source[key] ?? "", value => this.editSource({ [key]: value.trim() || (key === "name" || key === "credit" ? "" : undefined) }), hint)
    const zoom = this.field(messages.maxZoom, `${path}.maxZoom`, "number", source.maxZoom === undefined ? "" : String(source.maxZoom), value => {
      const typed = Math.round(Number(value))
      this.editSource({ maxZoom: value === "" || !Number.isFinite(typed) ? undefined : Math.min(ObserverMapsStated.MAX_ZOOM, Math.max(1, typed)) })
    })
    const zoomInput = zoom.querySelector("input")!
    Object.assign(zoomInput, { min: "1", max: String(ObserverMapsStated.MAX_ZOOM), step: "1", placeholder: String(ObserverMapsStated.MAX_ZOOM) })
    const usable = XyzImageryProvider.isTemplate(source.tiles)
    const shown = document.createElement("label")
    const box = document.createElement("input")
    box.type = "checkbox"
    box.dataset.path = "maps.shown"
    box.checked = this.maps.shown === source.id
    box.disabled = !usable || !source.name
    box.addEventListener("change", () => void this.host.choose(box.checked ? source : undefined))
    shown.append(box, ` ${messages.shown}`)
    const tiles = this.fileRow("map-source-file", messages.tiles, source.tiles, "https://…/{z}/{x}/{y}.png", "url", pick => void this.setTiles(source.id, pick), messages.tilesHint)
    tiles.querySelector<InputFileElement>(INPUT_FILE_ELEMENT_NAME)!.controls.url.dataset.path = `${path}.tiles`
    this.sourceBody.append(MapsPanel.group("form-section", text("name", messages.name), text("period", messages.period), tiles, zoom,
      text("credit", messages.credit), text("creditUrl", messages.creditUrl, "url"), shown))
    if (source.tiles && !usable) MessageStyle.show(this.sourceStatus, messages.badTiles, "warning")
    else if (!kept && box.checked) MessageStyle.show(this.sourceStatus, messages.unreachable, "warning")
  }

  private addSource(): void {
    const sources = this.maps.sources ?? []
    const id = ObserverMapsStated.freeId("map", sources)
    this.sourceId = id
    this.write({ sources: [...sources, { id, name: this.messages!.newSource.replace("{n}", String(sources.length + 1)), tiles: "", credit: "" }] })
    this.renderSource()
    this.sourceBody.querySelector("input")?.select()
  }

  /** The map as it was given: tiles, by their address, or an image, which is then one to place, its words kept. */
  private async setTiles(id: string, pick: InputFilePick): Promise<void> {
    if (!pick.file && !MapsPanel.IMAGE_ADDRESS.test(pick.url)) {
      this.editSource({ tiles: pick.url })
      return
    }
    const src = pick.file ? await MapsPanel.dataUrl(pick.file) : pick.url
    const { source, maps } = this
    if (source?.id !== id) return
    const ground = this.host.ground()
    if (!ground) {
      this.renderSource()
      MessageStyle.show(this.sourceStatus, this.messages!.noPlace, "warning")
      return
    }
    const position = String(maps.sources!.indexOf(source) + 1)
    const named = source.name && source.name !== this.messages!.newSource.replace("{n}", position) ? source.name : pick.file ? MapsPanel.nameOf(pick.file) : ""
    const image = this.newImage(ground, src)
    const title = this.host.write(undefined, [named, source.period].filter(Boolean).join(", "))
    if (title) image.title = title
    if (source.credit) image.credit = source.credit
    if (source.creditUrl) image.creditUrl = source.creditUrl
    const wasShown = maps.shown === id
    this.sourceId = undefined
    this.imageId = image.id
    this.write({ sources: maps.sources!.filter(each => each !== source), images: [...maps.images ?? [], image] })
    this.startPlacing(image.id)
    this.render()
    this.host.reveal(this.imageBody)
    if (wasShown) void this.host.choose(undefined)
  }

  private editSource(change: Partial<ObserverMapSource>): void {
    const before = this.source
    if (!before) return
    const after = { ...before, ...change }
    for (const key of Object.keys(change) as (keyof ObserverMapSource)[]) if (after[key] === undefined) delete after[key]
    this.write({ sources: this.maps.sources!.map(each => each === before ? after : each) })
    this.renderSource()
    // The one the map opens on was kept as it was said before.
    if (this.maps.shown === after.id && XyzImageryProvider.isTemplate(after.tiles)) void this.host.choose(after)
  }

  private removeSource(): void {
    const { source } = this
    if (!source) return
    const wasShown = this.maps.shown === source.id
    this.sourceId = undefined
    this.write({ sources: this.maps.sources!.filter(each => each !== source) })
    this.renderSource()
    if (wasShown) void this.host.choose(undefined)
  }

  // ---- The images laid over the map.

  private renderImage(): void {
    const { messages, image } = this
    if (!messages) return
    this.imageId = image?.id
    this.images.setItems((this.maps.images ?? []).map(each => ({ id: each.id, label: this.labelOf(each) })), image?.id)
    const placeable = this.host.ground() !== undefined
    this.images.setAddState(placeable, placeable ? undefined : messages.noPlace)
    this.imageBody.replaceChildren()
    MessageStyle.show(this.imageStatus, undefined)
    if (!image) return
    const path = `maps.images.${this.maps.images!.indexOf(image)}`
    const number = (key: "lat" | "lng" | "widthM" | "headingDeg", label: string, limits: { min: number, max: number }, unit?: string): HTMLElement => {
      const field = this.field(label, `${path}.${key}`, "number", image[key] === undefined ? "" : String(image[key]), value => {
        const typed = Number(value)
        const stated = value !== "" && Number.isFinite(typed) ? Math.min(limits.max, Math.max(limits.min, typed)) : undefined
        // Only the direction may be left unsaid: the rest is what places it.
        if (stated !== undefined || key === "headingDeg") this.editImage({ [key]: stated })
        else this.renderImage()
      })
      const input = field.querySelector("input")!
      Object.assign(input, { min: String(limits.min), max: String(limits.max), step: "any" })
      if (key === "headingDeg") input.placeholder = "0"
      input.remove()
      field.append(...QuantityInputElement.withUnit(input, unit, unit === "m" ? "m km ft mi" : undefined))
      return field
    }
    const title = this.field(messages.title, `${path}.title`, "text", this.host.read(image.title), value => this.editImage({ title: this.host.write(this.image?.title, value) }))
    const fileRow = this.fileRow("map-image-source", messages.file, image.src, "https://…/plan.jpg", "file", pick => void this.setSource(image.id, pick))
    const opacity = this.field(messages.opacity, `${path}.opacity`, "range", String(image.opacity ?? 1), value => this.editImage({ opacity: Number(value) }))
    const slider = opacity.querySelector("input")!
    Object.assign(slider, { min: "0", max: "1", step: "0.05" })
    slider.value = String(image.opacity ?? 1)
    const place = document.createElement("button")
    place.type = "button"
    place.id = "map-image-place"
    place.textContent = messages.place
    place.title = messages.placeHint
    place.disabled = !image.src
    place.setAttribute("aria-pressed", String(this.placing))
    place.addEventListener("click", () => {
      if (this.placing) this.stopPlacing()
      else this.startPlacing(image.id)
      this.renderImage()
    })
    this.imageBody.append(MapsPanel.group("form-section", title, fileRow, MapsPanel.group("toolbar", place),
      number("lat", messages.lat, { min: -85, max: 85 }, "°"), number("lng", messages.lng, { min: -180, max: 180 }, "°"),
      number("widthM", messages.width, { min: 1, max: 1_000_000 }, "m"), number("headingDeg", messages.heading, { min: 0, max: 360 }, "°"), opacity,
      this.field(messages.credit, `${path}.credit`, "text", image.credit ?? "", value => this.editImage({ credit: value.trim() || undefined })),
      this.field(messages.creditUrl, `${path}.creditUrl`, "url", image.creditUrl ?? "", value => this.editImage({ creditUrl: value.trim() || undefined }))))
    this.showImageStatus()
  }

  /** What there is to say of the file of the image picked: said again once it was read or refused. */
  showImageStatus(): void {
    const { image, messages } = this
    if (!image || !messages) return
    const problem = image.src ? this.host.problem(image.src) : undefined
    if (problem) MessageStyle.show(this.imageStatus, problem, "error")
    else if (this.placing) MessageStyle.show(this.imageStatus, messages.placeHint, "info")
    else MessageStyle.show(this.imageStatus, this.host.embedded(image.src), "warning")
  }

  private labelOf(image: ObserverMapImage): string {
    return this.host.read(image.title) || this.messages!.newImage.replace("{n}", String(this.maps.images!.indexOf(image) + 1))
  }

  /** A new image goes in the middle of the map, over half its width, for its author to place. */
  private newImage(ground: { lat: number, lng: number, widthM: number }, src: string): ObserverMapImage {
    return {
      id: ObserverMapsStated.freeId("image", this.maps.images ?? []), src,
      lat: Number(ground.lat.toFixed(7)), lng: Number(ground.lng.toFixed(7)), widthM: Math.max(1, Math.round(ground.widthM / 2)), opacity: 0.7
    }
  }

  private addImage(): void {
    const ground = this.host.ground()
    if (!ground) return
    const image = this.newImage(ground, "")
    this.stopPlacing()
    this.imageId = image.id
    this.write({ images: [...this.maps.images ?? [], image] })
    this.renderImage()
    this.imageBody.querySelector<InputFileElement>(INPUT_FILE_ELEMENT_NAME)?.openPicker()
  }

  private editImage(change: Partial<ObserverMapImage>): void {
    const before = this.image
    if (!before) return
    const after = { ...before, ...change }
    for (const key of Object.keys(change) as (keyof ObserverMapImage)[]) if (after[key] === undefined) delete after[key]
    this.write({ images: this.maps.images!.map(each => each === before ? after : each) })
    this.renderImage()
  }

  private removeImage(): void {
    const { image } = this
    if (!image) return
    this.stopPlacing()
    this.imageId = undefined
    this.write({ images: this.maps.images!.filter(each => each !== image) })
    this.renderImage()
  }

  /** The image `id` taken from what was picked: a file of the author's is kept inside the recording. Then it is placed. */
  private async setSource(id: string, pick: InputFilePick): Promise<void> {
    const src = pick.file ? await MapsPanel.dataUrl(pick.file) : pick.url
    if (this.image?.id !== id) return
    const title = this.image.title ?? (pick.file ? this.host.write(undefined, MapsPanel.nameOf(pick.file)) : undefined)
    this.startPlacing(id)
    this.editImage({ src, title })
  }

  private static readonly IMAGE_ADDRESS = /^[^{]+\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#][^{]*)?$/i

  private static nameOf(file: File): string {
    return file.name.replace(/\.[^.]+$/, "")
  }

  private static dataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }

  private startPlacing(id: string): void {
    this.placing = true
    this.host.place(id)
  }

  private stopPlacing(): void {
    if (!this.placing) return
    this.placing = false
    this.host.place(undefined)
  }

  /** The image as the hand has it on the map now. */
  placed(image: ObserverMapImage): void {
    const index = this.maps.images?.findIndex(each => each.id === image.id) ?? -1
    if (index < 0) return
    this.host.editing()
    this.host.sighting().maps = { ...this.maps, images: this.maps.images!.map(each => each.id === image.id ? image : each) }
    this.host.moving()
    // Only its figures: the panel drawn again at every step of the drag would be slow, for nothing else that changes.
    for (const key of ["lat", "lng", "widthM", "headingDeg"] as const) {
      const input = this.imageBody.querySelector<HTMLInputElement>(`[data-path="maps.images.${index}.${key}"]`)
      if (input) input.value = String(image[key] ?? "")
    }
  }

  /** Laid out as the editor's other forms are, which goes by these classes (see sightingEditorTemplate). */
  private static group(className: "form-section" | "toolbar", ...children: HTMLElement[]): HTMLElement {
    const group = document.createElement("div")
    group.className = className
    group.append(...children)
    return group
  }

  /** A file of the author's or an address, given as everywhere in the editor (see InputFileElement). */
  private fileRow(id: string, text: string, src: string, placeholder: string, empty: "file" | "url", pick: (pick: InputFilePick) => void, hint?: string): HTMLElement {
    const embedded = src.startsWith("data:")
    const file = document.createElement(INPUT_FILE_ELEMENT_NAME) as InputFileElement
    file.setAttribute("name", id)
    file.setAttribute("accept", "image/*")
    file.setAttribute("no-button", "")
    file.setAttribute("placeholder", placeholder)
    file.build()
    file.messages = this.fileMessages!
    file.url = embedded ? "" : src
    file.mode = embedded ? "file" : src ? "url" : empty
    file.addEventListener("filepick", event => pick((event as CustomEvent<InputFilePick>).detail))
    const label = document.createElement("span")
    label.textContent = text
    if (hint) label.append(" ", HintElement.of(hint))
    const row = document.createElement("span")
    row.className = "input-file-row"
    row.append(label, " ", file)
    return row
  }

  /** A field told once it is committed: a tile address half typed is not one to ask for. */
  private field(text: string, path: string, type: string, value: string, set: (value: string) => void, hint?: string): HTMLElement {
    const label = document.createElement("label")
    const name = document.createElement("span")
    name.textContent = text
    if (hint) name.append(" ", HintElement.of(hint))
    const input = document.createElement("input")
    input.type = type
    input.value = value
    input.dataset.path = path
    input.addEventListener("change", () => set(input.value))
    label.append(name, " ", input)
    return label
  }
}
