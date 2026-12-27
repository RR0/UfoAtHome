import type { Snapshots, SnapshotGroupName, SnapshotTerrainGroupName, HeldGroup } from "../engine/model/Snapshots.js"
import { SnapshotGroups } from "../engine/model/Snapshots.js"
import type { Sighting } from "../engine/model/Sighting.js"
import type { UpperAirAnnexData, UpperAirHeard } from "../engine/traffic/SnapshotUpperAirProvider.js"
import { SnapshotAnnexes } from "../render3d/terrain/snapshot/SnapshotAnnexes.js"
import { SnapshotPatches, type SnapshotPatch } from "../render3d/terrain/snapshot/SnapshotPatches.js"
import { TerrainSnapshotTaker, type SnapshotSources } from "../render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import type { SightingEditorMessages } from "./messages/SightingEditorMessages.js"
import { NetworkSurvey } from "./NetworkSurvey.js"
import { MessageStyle } from "./MessageStyle.js"
import type { MapBackdrop } from "../render/MapBackdrop.js"
import type { GeoBounds } from "../render3d/terrain/GeoBounds.js"
import type { InputFileElement, InputFilePick } from "./InputFileElement.js"
import type { SightingFileEditor } from "./SightingFileEditor.js"

export class SnapshotRefreshError extends Error {}

/** What the panel needs of the editor holding it. */
export interface SnapshotsHost {
  /** The recording on show, whose `snapshots` this panel states and changes. */
  sighting(): Sighting
  /** Where the recording was read from, which its annexes are relative to. */
  documentUrl(): string | undefined
  /** The sources each group is taken from: those the editor has chosen. */
  sources(): SnapshotSources
  /** The last answer the scene had live of the air aloft (see SceneElement.upperAirHeard). */
  upperAirHeard(): UpperAirHeard | undefined
  /** Told when `snapshots` was changed: an edit of the recording, which the scene is to show. */
  changed(): void
  /** The recording's own file name without `.json`, which its annexes are named after (`x` of `x.relief.zip`). */
  base(): string
  /** The recording's own file, absolute: what an annex kept inside it is said to be in. */
  masterUrl(): string
  /** Hands a file to the reader to save. */
  download(blob: Blob, fileName: string): void
}

/**
 * The Files group's account of one annex of the data the recording carries frozen (see Snapshots): where it is (a file beside the
 * recording, at an address, or inside the recording itself as a data: URL), when and from whom it was taken, with a button to take it
 * again, a way to give it another file, a button to save it, and its text to edit when it is JSON. And what makes the annexes at export:
 * nothing the author did not keep (a recording is light by default, see keepNow); a kept group taken for other patches of ground than the
 * recording now plays through is taken again then, and every annex kept beside the recording goes into the archive with it.
 */
export class SnapshotsPanel {
  private messages!: SightingEditorMessages
  private busy = false
  /** The annex shown. */
  private shown: SnapshotGroupName = "relief"
  /** The text editor of a JSON annex, made the first time one is shown. */
  private editor?: SightingFileEditor
  /** What the editor shows: the annex it was filled from, so that one filled again from the same bytes is not reset under the caret. */
  private editorFor?: string
  private editTimer?: ReturnType<typeof setTimeout>

  constructor(private readonly root: HTMLElement, private readonly host: SnapshotsHost) {
    this.sourceInput.addEventListener("filepick", event => void this.replace(this.shown, (event as CustomEvent<InputFilePick>).detail))
    this.root.querySelector("#snapshot-refresh")!.addEventListener("click", () => void this.refresh(this.shown))
    this.root.querySelector("#annex-export")!.addEventListener("click", () => void this.exportAnnex(this.shown))
  }

  private get sourceInput(): InputFileElement {
    return this.root.querySelector<InputFileElement>("#annex-source")!
  }

  private get editorHost(): HTMLElement {
    return this.root.querySelector<HTMLElement>("#annex-editor")!
  }

  private get note(): HTMLElement {
    return this.root.querySelector<HTMLElement>("#snapshot-note")!
  }

  localize(messages: SightingEditorMessages): void {
    this.messages = messages
    this.root.title = messages.snapshotHint
    const text = (id: string, value: string): void => { this.root.querySelector(`#${id}`)!.textContent = value }
    text("label-annex-source", messages.annexSource)
    text("snapshot-refresh", messages.snapshotRefresh)
    text("annex-export", messages.export)
    this.sourceInput.messages = messages
    this.render()
  }

  /** What the Files group's picker says of an annex: the kind of data it holds. Where it is is its source's to say. */
  itemLabel(name: SnapshotGroupName): string {
    return this.groupName(name)
  }

  /** Where an annex is, in words: what a source picker's link to it says in its tooltip. */
  where(name: SnapshotGroupName): string {
    const group = this.annex(name)
    return this.isLive(name) || !group ? this.messages.snapshotLiveState
      : SnapshotsPanel.isInline(group.src) ? this.messages.annexStorageInline
      : group.src
  }

  /** Whether the annex of `name` is kept inside the recording, as the section `frozen.<name>.src` of its text. */
  isInlineGroup(name: SnapshotGroupName): boolean {
    const group = this.annex(name)
    return group !== undefined && !this.isLive(name) && SnapshotsPanel.isInline(group.src)
  }

  /** The annex the recording names for `name`, whether or not it is read now (asked live, or to be taken again). */
  private annex(name: SnapshotGroupName): HeldGroup | undefined {
    const group = this.host.sighting().snapshots?.[name]
    return group?.src !== undefined ? group as HeldGroup : undefined
  }

  /**
   * The groups asked live now that could be kept: those of the ground once there is ground to take, the map once there is one to fit, the
   * air aloft once the scene was answered it.
   */
  keepable(): SnapshotGroupName[] {
    const sighting = this.host.sighting()
    const ground = TerrainSnapshotTaker.plan(sighting).length > 0
    return SnapshotGroups.NAMES.filter(name => this.isLive(name) && (name === "upperAir" ? this.host.upperAirHeard() !== undefined
      : name === "map" ? TerrainSnapshotTaker.mapGround(sighting) !== undefined : ground))
  }

  /** Whether `name` is asked of its source at every play. */
  isLive(name: SnapshotGroupName): boolean {
    return SnapshotGroups.isLive(this.host.sighting().snapshots, name)
  }

  /**
   * Has `name` asked of its source at every play (`live`), or read from its file: the annex it names, or one taken now when it names none.
   * An annex named stays named while the group is asked live, for the file to be chosen again, and is dropped only once the recording is
   * saved so.
   */
  async setLive(name: SnapshotGroupName, live: boolean): Promise<void> {
    await this.setLiveAll([name], live)
  }

  /** The same for several groups at once (a source picker that gives several): those to take are taken together. */
  async setLiveAll(names: readonly SnapshotGroupName[], live: boolean): Promise<void> {
    // The map of another time its author laid it over is kept whatever is done with today's photograph of the ground.
    const chosen = this.host.sighting().snapshots?.map?.backdrop !== undefined && names.length > 1
    const changing = names.filter(name => this.isLive(name) !== live && !(chosen && name === "map"))
    if (changing.length === 0) return
    const snapshots = SnapshotsPanel.eachOwn({ ...(this.host.sighting().snapshots ?? {}) })
    const toTake: SnapshotGroupName[] = []
    for (const name of changing) {
      if (!live && snapshots[name]?.src === undefined) {
        toTake.push(name)
        continue
      }
      const group = { ...(snapshots[name] ?? {}) }
      if (live) group.live = true
      else delete group.live
      snapshots[name] = Object.keys(group).length > 0 ? group : undefined
    }
    this.setSnapshots(snapshots)
    if (toTake.length > 0) await this.keepNow(toTake)
  }

  /** Snapshots that asked every group live (`live`, of older recordings) as each group saying so of itself, for one to be kept on its own. */
  private static eachOwn(snapshots: Snapshots): Snapshots {
    if (!snapshots.live) return snapshots
    delete snapshots.live
    for (const name of SnapshotGroups.NAMES) if (snapshots[name]?.src !== undefined) snapshots[name] = { ...snapshots[name], live: true }
    return snapshots
  }

  /**
   * Keeps `names` from now on: each is taken from its source at once, as the scene asks it now, and goes beside the recording when it is
   * saved; the others stay asked live. What the author answers once the scenery of a place has come (see SightingEditorElement.offerToKeep),
   * or picks the file for a group. Says the groups whose source did not answer, which stay live.
   */
  async keepNow(names: readonly SnapshotGroupName[]): Promise<SnapshotGroupName[]> {
    const failed: SnapshotGroupName[] = []
    if (this.busy) return [...names]
    this.busy = true
    this.render()
    const snapshots = SnapshotsPanel.eachOwn({ ...(this.host.sighting().snapshots ?? {}) })
    try {
      const sighting = this.host.sighting()
      const plan = TerrainSnapshotTaker.plan(sighting)
      let sources: SnapshotSources | undefined
      for (const name of names) {
        const previous = snapshots[name]
        if (previous?.live) snapshots[name] = { ...previous, live: undefined }
        const src = previous?.src
        const base = (src && !SnapshotsPanel.isInline(src) ? SnapshotsPanel.baseOf(src) : undefined) ?? this.host.base()
        const taken = name === "upperAir" ? this.takeUpperAir(snapshots, base)
          : name === "map" ? await this.takeMap(snapshots, sources ??= this.host.sources(), base)
          : await this.take(name, snapshots, plan, sources ??= this.host.sources(), base)
        if (!taken) {
          failed.push(name)
          if (previous === undefined || previous.src === undefined) delete snapshots[name]
          else snapshots[name] = previous
        }
      }
    } finally {
      this.busy = false
    }
    this.setSnapshots(snapshots)
    if (failed.length > 0) {
      MessageStyle.show(this.note, failed.map(name => this.messages.snapshotFailed.replaceAll("{group}", this.groupName(name))).join(" "), "warning")
    }
    return failed
  }

  /** Takes the air aloft the scene was last answered into `snapshots`, as `take` does a group of the ground. False when it was answered none. */
  private takeUpperAir(snapshots: Snapshots, base: string): boolean {
    const heard = this.host.upperAirHeard()
    if (!heard) return false
    const takenOn = new Date().toISOString().slice(0, 10)
    const annex: UpperAirAnnexData = { version: 1, takenOn, attribution: heard.answer.source.name, answers: [heard] }
    const bytes = new TextEncoder().encode(JSON.stringify(annex))
    snapshots.upperAir = { src: this.place("upperAir", snapshots.upperAir?.src, base, bytes), takenOn, attribution: heard.answer.source.name }
    return true
  }

  /** Shows the annex of `name`. */
  show(name: SnapshotGroupName): void {
    this.shown = name
    this.render()
  }

  /** States the annex shown as it now is. */
  render(): void {
    if (!this.messages) return
    const name = this.shown
    const live = this.isLive(name)
    const group = this.annex(name)
    const state = this.root.querySelector<HTMLElement>("#snapshot-state")!
    state.textContent = live || !group ? this.messages.snapshotLiveState
      : [this.messages.snapshotTakenOn.replaceAll("{date}", group.takenOn ?? "?"), group.attribution].filter(Boolean).join(" · ")
    const refresh = this.root.querySelector<HTMLButtonElement>("#snapshot-refresh")!
    refresh.disabled = this.busy || live
    const held = group !== undefined && !live
    const inline = held && SnapshotsPanel.isInline(group.src)
    // Kept inside the recording, it is in the recording's own file.
    this.sourceInput.url = !held ? "" : inline ? this.host.masterUrl() : this.address(group.src)
    if (!held) this.sourceInput.mode = "file"
    this.sourceInput.disabled = this.busy || live
    this.root.querySelector<HTMLButtonElement>("#annex-export")!.disabled = group === undefined || this.busy
    // A text of its own; one kept inside the recording is shown in the recording's (see SightingEditorElement.showFileItem).
    void this.renderEditor(held && !inline ? group : undefined)
  }

  /** The text of a JSON annex, to edit: a zip is not text, and an annex not taken yet has none. */
  private async renderEditor(group: HeldGroup | undefined): Promise<void> {
    const name = this.shown
    const text = group && !SnapshotsPanel.isZip(name) ? await this.textOf(group).catch(() => undefined) : undefined
    if (name !== this.shown) return
    this.editorHost.hidden = text === undefined
    if (text === undefined) return
    const key = `${name}|${group!.src}`
    if (this.editor && this.editorFor === key) return
    this.editorFor = key
    if (this.editor) {
      this.editor.replaceText(text, false)
      return
    }
    const { SightingFileEditor } = await import("./SightingFileEditor.js")
    // Fetched at its own pace: the panel may have gone by then, or moved to another annex, and an editor needs a document to stand in.
    if (name !== this.shown || !this.editorHost.isConnected) {
      this.editorFor = undefined
      return
    }
    this.editor ??= new SightingFileEditor(this.editorHost, text, edited => this.edited(edited), this.messages.annexEditorLabel,
      { schema: {}, phrases: this.messages.fileSearchPhrases })
  }

  private async textOf(group: HeldGroup): Promise<string> {
    return JSON.stringify(JSON.parse(new TextDecoder().decode(await this.bytesOf(group))), null, 1)
  }

  /** An edit of an annex's text: once it reads as JSON, and the author has stopped typing, it is the annex. */
  private edited(text: string): void {
    const name = this.shown
    clearTimeout(this.editTimer)
    this.editTimer = setTimeout(() => {
      let json: unknown
      try {
        json = JSON.parse(text)
      } catch {
        return
      }
      void this.write(name, new TextEncoder().encode(JSON.stringify(json)), { keepEditor: true })
    }, 600)
  }

  /**
   * Gives the annex of `name` the file picked. A file of the author's is held as the annex, where it is kept now. An address is where it
   * is: the recording's own file keeps it inside the recording; another file is read as the annex when there is one there, and otherwise
   * becomes where the annex is to be written, with what it holds now (Save writes it there, beside the recording).
   */
  async replace(name: SnapshotGroupName, pick: InputFilePick): Promise<void> {
    if (pick.url) {
      if (this.address(pick.url) === new URL(this.host.masterUrl(), location.href).href) {
        await this.setStorage(name, true)
        return
      }
      const snapshots: Snapshots = { ...(this.host.sighting().snapshots ?? {}) }
      let bytes: Uint8Array | undefined
      try {
        bytes = await this.bytesAt(pick.url)
      } catch {
        bytes = undefined
      }
      if (bytes !== undefined) {
        try {
          snapshots[name] = { src: pick.url, ...(await SnapshotsPanel.describe(name, bytes)) }
        } catch {
          MessageStyle.show(this.note, this.messages.annexUnreadable, "warning")
          return
        }
      } else {
        const group = this.annex(name)
        if (!group) {
          MessageStyle.show(this.note, this.messages.snapshotMissing.replaceAll("{file}", pick.url), "warning")
          return
        }
        SnapshotAnnexes.hold(this.address(pick.url), await this.bytesOf(group))
        snapshots[name] = { ...group, src: pick.url }
      }
      MessageStyle.show(this.note, undefined)
      this.setSnapshots(snapshots)
      return
    }
    const { InputFileElement } = await import("./InputFileElement.js")
    await this.write(name, await InputFileElement.bytesOf(pick))
  }

  /** Writes `bytes` as the annex of `name`, kept where it is kept now (inside the recording, or beside it). */
  private async write(name: SnapshotGroupName, bytes: Uint8Array, options: { keepEditor?: boolean } = {}): Promise<void> {
    const snapshots: Snapshots = { ...(this.host.sighting().snapshots ?? {}) }
    const group = this.annex(name)
    let described: { takenOn?: string; attribution?: string }
    try {
      described = await SnapshotsPanel.describe(name, bytes)
    } catch {
      MessageStyle.show(this.note, this.messages.annexUnreadable, "warning")
      return
    }
    const inline = group !== undefined && SnapshotsPanel.isInline(group.src)
    const src = inline ? SnapshotsPanel.dataUrl(name, bytes) : group?.src ?? SnapshotGroups.annexName(this.host.base(), name)
    if (!inline) SnapshotAnnexes.hold(this.address(src), bytes)
    snapshots[name] = { ...(snapshots[name]?.live ? { live: true } : {}), src, ...described }
    MessageStyle.show(this.note, undefined)
    if (options.keepEditor) this.editorFor = `${name}|${src}`
    this.setSnapshots(snapshots)
  }

  /** Keeps the annex of `name` inside the recording (a data: URL) or in a file beside it. */
  async setStorage(name: SnapshotGroupName, inline: boolean): Promise<void> {
    const snapshots: Snapshots = { ...(this.host.sighting().snapshots ?? {}) }
    const group = this.annex(name)
    if (!group || SnapshotsPanel.isInline(group.src) === inline) return
    const bytes = await this.bytesOf(group)
    let src: string
    if (inline) {
      src = SnapshotsPanel.dataUrl(name, bytes)
    } else {
      src = SnapshotGroups.annexName(this.host.base(), name)
      SnapshotAnnexes.hold(this.address(src), bytes)
    }
    snapshots[name] = { ...group, src }
    this.editorFor = `${name}|${src}`
    this.setSnapshots(snapshots)
  }

  /** Hands the annex of `name` to the reader to save, named as it is beside the recording. */
  async exportAnnex(name: SnapshotGroupName): Promise<void> {
    const group = this.annex(name)
    if (!group) return
    const bytes = await this.bytesOf(group)
    const fileName = SnapshotsPanel.isInline(group.src) ? SnapshotGroups.annexName(this.host.base(), name) : decodeURIComponent(group.src.split("/").pop() ?? group.src)
    this.host.download(new Blob([bytes as BlobPart], { type: SnapshotsPanel.isZip(name) ? "application/zip" : "application/json" }), fileName)
  }

  /** When and from whom an annex was taken, as it says itself: a zip in its index, a JSON at its top. Throws when it is not one. */
  static async describe(name: SnapshotGroupName, bytes: Uint8Array): Promise<{ takenOn?: string; attribution?: string }> {
    let said: { takenOn?: unknown; attribution?: unknown }
    if (SnapshotsPanel.isZip(name)) {
      const { unzipSync } = await import("fflate")
      said = JSON.parse(new TextDecoder().decode(unzipSync(bytes)["index.json"]))
    } else {
      said = JSON.parse(new TextDecoder().decode(bytes))
    }
    if (typeof said !== "object" || said === null) throw new Error("Not an annex")
    return {
      takenOn: typeof said.takenOn === "string" ? said.takenOn : undefined,
      attribution: typeof said.attribution === "string" ? said.attribution : undefined
    }
  }

  private async bytesAt(url: string): Promise<Uint8Array> {
    return SnapshotAnnexes.bytes(this.address(url))
  }

  /** Whether an annex is kept inside the recording. */
  static isInline(src: string): boolean {
    return src.startsWith("data:")
  }

  private static isZip(name: SnapshotGroupName): boolean {
    return name === "relief" || name === "imagery" || name === "map"
  }

  /** The annex as a data: URL, to be kept inside the recording. */
  static dataUrl(name: SnapshotGroupName, bytes: Uint8Array): string {
    let binary = ""
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return `data:${SnapshotsPanel.isZip(name) ? "application/zip" : "application/json"};base64,${btoa(binary)}`
  }

  /** Takes `group` again from its source now, in place of what the recording holds. */
  async refresh(name: SnapshotGroupName): Promise<void> {
    if (this.busy) return
    const failed = await this.keepNow([name])
    if (failed.length === 0) MessageStyle.show(this.note, undefined)
  }

  private lastView?: string
  private loading?: { sighting: Sighting, view: string, complete: boolean, result: Promise<boolean> }

  /** Opening a lightweight recording is local. Its first change of view may need a new survey. */
  opened(): void {
    this.loading = undefined
    const sighting = this.host.sighting()
    this.lastView = this.view()
    for (const kind of NetworkSurvey.kinds) {
      const group = SnapshotGroups.held(sighting.snapshots, kind)
      if (group && NetworkSurvey.legacy(group)) {
        sighting.snapshots = { ...sighting.snapshots, [kind]: { ...group, partialView: this.lastView } }
      }
    }
  }

  private view(): string | undefined {
    const sighting = this.host.sighting()
    if (NetworkSurvey.kinds.some(kind => SnapshotGroups.held(sighting.snapshots, kind))) return NetworkSurvey.view(sighting)
  }

  /** Share an in-flight lookup with Save. Only apply a complete answer to the view that requested it. */
  async ensureNetworks(complete = false): Promise<boolean> {
    const sighting = this.host.sighting()
    const view = this.view()
    if (!view) return true
    const restore = NetworkSurvey.kinds.some(kind => {
      const group = SnapshotGroups.held(sighting.snapshots, kind)
      return group && NetworkSurvey.needsFull(group, view, complete)
    })
    if (!restore && view === this.lastView) return true
    const loading = this.loading
    if (loading?.sighting === sighting && loading.view === view) {
      if (!await loading.result) return false
      return complete && !loading.complete ? this.ensureNetworks(true) : true
    }
    const result = this.updateNetworks(sighting, view, complete)
    this.loading = { sighting, view, complete, result }
    try {
      return await result
    } finally {
      if (this.loading?.result === result) this.loading = undefined
    }
  }

  private async updateNetworks(sighting: Sighting, view: string, complete: boolean): Promise<boolean> {
    const snapshots = sighting.snapshots!
    const plan = TerrainSnapshotTaker.plan(sighting)
    if (!plan.some(patch => SnapshotPatches.networked(patch))) {
      this.lastView = view
      return true
    }
    const current = () => this.root.isConnected && this.host.sighting() === sighting && sighting.snapshots === snapshots && this.view() === view
    let sources: SnapshotSources | undefined
    const results = await Promise.all(NetworkSurvey.kinds.map(async kind => {
      const group = SnapshotGroups.held(snapshots, kind)
      if (!group || (!NetworkSurvey.needsFull(group, view, complete) && await this.fits(kind, group, plan))) return
      if (!current()) return
      const taken = await NetworkSurvey.take(kind, sighting, plan, sources ??= this.host.sources())
      return { kind, group, taken }
    }))
    if (!current()) return false
    for (const result of results) {
      if (result && !result.taken) throw new SnapshotRefreshError(this.messages.snapshotFailed.replaceAll("{group}", this.groupName(result.kind)))
    }
    this.lastView = view
    if (!results.some(Boolean)) return true
    const next = { ...snapshots }
    for (const result of results) {
      if (!result?.taken) continue
      const { group, kind, taken } = result
      // Give a clone its own file. Its original may still be playing from the shared, sealed survey.
      const src = SnapshotsPanel.isInline(group.src) ? SnapshotsPanel.dataUrl(kind, taken.bytes)
        : this.place(kind, undefined, this.host.base() + ".survey", taken.bytes)
      next[kind] = { src, takenOn: taken.takenOn, attribution: taken.attribution }
    }
    this.setSnapshots(next)
    return true
  }

  /** Whether an export has anything to carry: the annexes the recording names. A recording that keeps nothing is its file alone. */
  hasWork(): boolean {
    return !SnapshotGroups.isEmpty(this.host.sighting().snapshots)
  }

  /**
   * Gives the annexes to write beside the recording at an export, by the path the recording names them by: those of the groups it keeps.
   * Nothing is taken of a group asked live. A kept group taken for other patches of ground than the recording now plays through (the
   * witness moved), or asked to be taken again by hand (`refresh`), is taken again first: what the author keeps is the ground the recording
   * plays on. `base` is the recording's own file name without `.json`.
   */
  async prepare(base: string, complete = true): Promise<Map<string, Uint8Array>> {
    const sighting = this.host.sighting()
    const view = this.view()
    if (!await this.ensureNetworks(complete)) throw new SnapshotRefreshError(this.messages.snapshotChanged)
    const snapshots: Snapshots = { ...(sighting.snapshots ?? {}) }
    const files = new Map<string, Uint8Array>()
    this.busy = true
    this.render()
    try {
      const live = (name: SnapshotGroupName) => SnapshotGroups.isLive(snapshots, name)
      const named = (name: SnapshotGroupName) => snapshots[name]?.src !== undefined ? snapshots[name] as HeldGroup : undefined
      // A group asked live keeps no annex once saved so: it would name a file the archive does not hold. Absent, it says just that.
      for (const name of SnapshotGroups.NAMES) if (!snapshots.live && snapshots[name]?.live) delete snapshots[name]
      const plan = TerrainSnapshotTaker.plan(sighting)
      let sources: SnapshotSources | undefined
      for (const name of SnapshotGroups.TERRAIN) {
        const group = named(name)
        if (live(name) || !group) continue
        const stale = plan.length > 0 && (group.refresh || !(await this.fits(name, group, plan)))
        if (stale && !(await this.take(name, snapshots, plan, sources ??= this.host.sources(), base))) {
          if ((name === "roads" || name === "railways") && plan.some(patch => SnapshotPatches.networked(patch))) {
            throw new SnapshotRefreshError(this.messages.snapshotFailed.replaceAll("{group}", this.groupName(name)))
          }
          if (group.refresh) snapshots[name] = { ...group, refresh: undefined }
        }
        await this.keep(named(name)!, files)
      }
      const map = named("map")
      if (!live("map") && map) {
        const mapStale = TerrainSnapshotTaker.mapGround(sighting) !== undefined && (map.refresh || !(await this.fitsMap(map)))
        if (mapStale && !(await this.takeMap(snapshots, sources ??= this.host.sources(), base)) && map.refresh) snapshots.map = { ...map, refresh: undefined }
        await this.keep(named("map")!, files)
      }
      const air = named("upperAir")
      if (!live("upperAir") && air) {
        if (air.refresh && !this.takeUpperAir(snapshots, base)) snapshots.upperAir = { ...air, refresh: undefined }
        await this.keep(named("upperAir")!, files)
      }
    } finally {
      this.busy = false
      this.render()
    }
    if (sighting !== this.host.sighting() || view !== this.view()) throw new SnapshotRefreshError(this.messages.snapshotChanged)
    this.setSnapshots(snapshots)
    return files
  }

  /** Takes one group into `snapshots`, its annex held for the scene and the export. Says whether its source answered. */
  private async take(name: SnapshotTerrainGroupName, snapshots: Snapshots, plan: readonly SnapshotPatch[], sources: SnapshotSources, base: string): Promise<boolean> {
    const groupName = this.groupName(name)
    const annex = await TerrainSnapshotTaker.freeze(name, this.host.sighting(), plan, sources, (done, of) =>
      MessageStyle.show(this.note, this.messages.snapshotTaking.replaceAll("{group}", groupName).replaceAll("{done}", String(done)).replaceAll("{of}", String(of))))
    MessageStyle.show(this.note, undefined)
    if (!annex) return false
    if ((name === "roads" || name === "railways") && annex.answered < plan.filter(patch => SnapshotPatches.networked(patch)).length) return false
    const observationYear = this.host.sighting().event.time?.year ?? null
    const old = snapshots.imagery
    const woodland = name === "imagery" && old?.woodland && old.src &&
      await this.fits("imagery", { ...old, src: old.src }, plan) ? old.woodland : undefined
    const previous = snapshots[name]
    const separate = previous?.src && !SnapshotsPanel.isInline(previous.src) && (previous.partialView || NetworkSurvey.legacy(previous))
    const src = separate ? this.place(name, undefined, base + ".survey", annex.bytes) : this.place(name, previous?.src, base, annex.bytes)
    snapshots[name] = { ...(name === "imagery" && { woodland, observationYear }), src, takenOn: annex.takenOn, attribution: annex.attribution }
    return true
  }

  /** Takes the observer map's photograph into `snapshots`, as `take` does a group of the ground. */
  private async takeMap(snapshots: Snapshots, sources: SnapshotSources, base: string, src = snapshots.map?.src): Promise<boolean> {
    const backdrop = snapshots.map?.backdrop
    MessageStyle.show(this.note, this.messages.snapshotTaking.replaceAll("{group}", this.groupName("map")).replaceAll("{done}", "0").replaceAll("{of}", "1"))
    const annex = await TerrainSnapshotTaker.freezeMap(this.host.sighting(), sources.imagery, backdrop)
    MessageStyle.show(this.note, undefined)
    if (!annex) return false
    snapshots.map = { src: this.place("map", src, base, annex.bytes), takenOn: annex.takenOn, attribution: annex.attribution, ...(backdrop && { backdrop }) }
    return true
  }

  /** Which choice of the map's backdrop is the last: the answer to an earlier one is dropped. */
  private mapChoice = 0

  /**
   * Keeps the photograph or map of another time the author laid the observer map over: a reader is shown that one, asked of nobody. Each has
   * its own annex, so that undoing the choice finds the previous one again. Back to today's photograph (undefined), it is kept if the rest
   * of the ground is, and asked live otherwise, as a recording is by default.
   * False when its source did not answer, and nothing was kept.
   */
  async chooseMapBackdrop(backdrop: MapBackdrop | undefined): Promise<boolean> {
    const choice = ++this.mapChoice
    const sighting = this.host.sighting()
    const map = sighting.snapshots?.map
    const snapshots: Snapshots = { map: backdrop && { backdrop: { source: backdrop.id, period: backdrop.period, ...(backdrop.stated ? { stated: backdrop.stated } : {}) } } }
    if (backdrop || SnapshotGroups.TERRAIN.some(name => SnapshotGroups.held(sighting.snapshots, name))) {
      const base = backdrop ? `${this.host.base()}.${backdrop.id.replaceAll(":", "-")}` : this.host.base()
      const inline = map?.src !== undefined && SnapshotsPanel.isInline(map.src) ? map.src : undefined
      const taken = await this.takeMap(snapshots, this.host.sources(), base, inline)
      if (choice !== this.mapChoice || sighting !== this.host.sighting()) return true
      if (!taken) {
        MessageStyle.show(this.note, this.messages.snapshotFailed.replaceAll("{group}", this.groupName("map")), "warning")
        return false
      }
    }
    this.setSnapshots({ ...SnapshotsPanel.eachOwn({ ...(sighting.snapshots ?? {}) }), map: snapshots.map })
    return true
  }

  /** Whether the map's annex was taken of the ground the map is fitted to now: a moved observer or trace is another box. */
  private async fitsMap(group: HeldGroup): Promise<boolean> {
    const ground = TerrainSnapshotTaker.mapGround(this.host.sighting())
    try {
      const index = JSON.parse(new TextDecoder().decode((await SnapshotAnnexes.zip(this.address(group.src)))["index.json"])) as { map?: { bounds: GeoBounds } }
      return ground !== undefined && index.map !== undefined && SnapshotPatches.sameBounds(index.map.bounds, ground)
    } catch {
      return false
    }
  }

  /** A shared survey may cover other routes too, or reach farther than the current view needs. */
  static coversNetwork(patches: readonly SnapshotPatch[], wanted: readonly SnapshotPatch[]): boolean {
    return wanted.every(view => patches.some(patch => patch.lat === view.lat && patch.lng === view.lng && patch.radiusM >= view.radiusM))
  }

  /** Whether the annex of a group was taken for the patches the recording plays through now: a moved place or track is another ground. */
  private async fits(name: SnapshotGroupName, group: HeldGroup, plan: readonly SnapshotPatch[]): Promise<boolean> {
    try {
      const year = this.host.sighting().snapshots?.imagery?.observationYear
      if (name === "imagery" && year !== undefined && year !== (this.host.sighting().event.time?.year ?? null)) return false
      const address = this.address(group.src)
      const patches = group.src.endsWith(".zip")
        ? (JSON.parse(new TextDecoder().decode((await SnapshotAnnexes.zip(address))["index.json"])) as { patches: SnapshotPatch[] }).patches
        : (await SnapshotAnnexes.json<{ patches: SnapshotPatch[] }>(address)).patches
      // The vector groups hold no patch too wide to draw them on (see TerrainSnapshotTaker.vector).
      const wanted = name === "relief" || name === "imagery" ? plan : plan.filter(patch => SnapshotPatches.networked(patch))
      if (name === "roads" || name === "railways") return SnapshotsPanel.coversNetwork(patches, wanted)
      return SnapshotPatches.samePatches(patches.map(({ lat, lng, radiusM }) => ({ lat, lng, radiusM })), wanted)
    } catch {
      return false
    }
  }

  /**
   * Where an annex just taken is kept: where the last one was (inside the recording, or in the file it was in), or else beside the recording
   * under `base`. One kept beside it is held for the scene until it is saved.
   */
  private place(name: SnapshotGroupName, previous: string | undefined, base: string, bytes: Uint8Array): string {
    if (previous !== undefined && SnapshotsPanel.isInline(previous)) return SnapshotsPanel.dataUrl(name, bytes)
    const src = previous ?? SnapshotGroups.annexName(base, name)
    SnapshotAnnexes.hold(this.address(src), bytes)
    return src
  }

  /**
   * An annex the recording keeps beside it, into the export. One kept inside the recording goes with it, and one that cannot be read any
   * more is left out, and said.
   */
  private async keep(group: HeldGroup, files: Map<string, Uint8Array>): Promise<void> {
    if (SnapshotsPanel.isInline(group.src)) return
    try {
      files.set(group.src, await this.bytesOf(group))
    } catch {
      MessageStyle.show(this.note, this.messages.snapshotMissing.replaceAll("{file}", group.src), "warning")
    }
  }

  private bytesOf(group: HeldGroup): Promise<Uint8Array> {
    return SnapshotAnnexes.bytes(this.address(group.src))
  }

  private address(src: string): string {
    return SnapshotAnnexes.address(src, this.host.documentUrl())
  }

  private setSnapshots(snapshots: Snapshots): void {
    for (const name of SnapshotGroups.NAMES) if (snapshots[name] === undefined) delete snapshots[name]
    this.host.sighting().snapshots = SnapshotGroups.isEmpty(snapshots) ? undefined : snapshots
    this.render()
    this.host.changed()
  }

  /** Lets go of the text editor: the editor holding it is torn down. */
  destroy(): void {
    clearTimeout(this.editTimer)
    this.editor?.destroy()
    this.editor = undefined
    this.editorFor = undefined
  }

  /** The base name an annex was given (`x` of `x.relief.zip`), for the next annexes to be named alike. */
  private static baseOf(src: string | undefined): string | undefined {
    const match = src?.match(/^(.*)\.[a-z-]+\.(zip|json)$/)
    return match?.[1]
  }

  /** A size as a reader says it: "840 kB", "3.2 MB". */
  static size(bytes: number): string {
    return bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} kB` : `${(bytes / 1e6).toFixed(1)} MB`
  }

  groupName(name: SnapshotGroupName): string {
    const names: Record<SnapshotGroupName, string> = {
      relief: this.messages.snapshotRelief, imagery: this.messages.snapshotImagery, roads: this.messages.snapshotRoads,
      water: this.messages.snapshotWater, railways: this.messages.snapshotRailways, crops: this.messages.snapshotCrops, upperAir: this.messages.snapshotUpperAir, map: this.messages.snapshotMap
    }
    return names[name]
  }
}
