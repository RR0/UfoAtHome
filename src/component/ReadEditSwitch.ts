import { CaseFile } from "../engine/persistence/caseJson.js"
import { OpenFiles } from "../engine/net/OpenFiles.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"

import type { CaseStart } from "../engine/questionnaire/CaseTemplate.js"
import { EDIT_EVENT, IN_PLACE_ATTRIBUTE, READ_EVENT, type ReadEditDetail, type ReadEditMode } from "./ReadEditEvents.js"

/** What the switch needs of a player (`<rr0-sighting>`) to show it again where it stood. */
interface ReplayPlayer {
  readonly playedSeconds: number
  readonly loaded: Promise<void>
  seekTo(seconds: number): void
}

/** The editor's side of it: what the switch needs of `<rr0-case-editor>`. */
export interface SwitchedEditor extends HTMLElement {
  /** Opens the recording of the open case at `url`, the editor being shown again on it. */
  openTrack(url: string): Promise<void>
  /** The switch the editor is in, set before IN_PLACE_ATTRIBUTE so that it does not make one of its own. */
  switcher?: ReadEditSwitch
  /** Does `action`, which replaces what the editor holds, once the author agreed to lose what was not saved: at once when nothing was. */
  askBeforeReplacing(action: () => void): void
  /** How the case it starts blank is to start (see CaseTemplate), set before it is placed: none for a blank observation. */
  caseStart?: CaseStart
}

/**
 * Switches, in place on a page, between an editor and a reader of the same file, each loaded the first time it is asked for.
 *
 * Two ways in, one switch. A page that opens on the editor (`<rr0-case-editor in-place>`) gives it: the reader comes the first time
 * something is read. A page that may open on the reader (`<rr0-ufoathome>`) gives none: the editor comes the first time something is
 * edited, and a page that is only read never fetches it. Each is fetched by `import()`, so that a bundle holds the other as a chunk of
 * its own (see UfoAtHomeElement).
 *
 * The editor, once there, stays, hidden while the reader is on show, so that coming back to it finds it as it was left: its history, its
 * open panel, the event on show. The reader is made anew at each reading, on the files the editor holds (see OpenFiles), and goes when the
 * editor comes back. Which reader is the file's own: `<rr0-case>` for a case, `<rr0-sighting>` for a recording alone.
 */
export class ReadEditSwitch {

  private reader?: HTMLElement
  private editor?: SwitchedEditor
  /** What the editor last handed to the reader: a pencil on it comes back to the editor as it was; on anything else, loads it there. */
  private handed?: string

  /**
   * @param place Puts a reader or an editor made here where the page wants it.
   * @param editor The editor the page opened on, if it opened on one.
   * @param changed What the page does when it switches: its address, its title.
   */
  constructor(private readonly place: (element: HTMLElement) => void, editor?: SwitchedEditor,
              private readonly changed: (mode: ReadEditMode) => void = () => {}) {
    if (editor) this.adopt(editor)
  }

  /** Whether the reader is the one on show. */
  get reading(): boolean {
    return this.reader !== undefined
  }

  /** Whether the editor was ever asked for: until then, it is not even loaded. */
  get editorLoaded(): boolean {
    return this.editor !== undefined
  }

  /** Makes `editor` the one this switches with, and it the switch of the editor. */
  private adopt(editor: SwitchedEditor): void {
    this.editor = editor
    editor.switcher = this
    // Set only when missing, and after the switcher: the editor makes a switch of its own when the attribute comes without one.
    if (!editor.hasAttribute(IN_PLACE_ATTRIBUTE)) editor.setAttribute(IN_PLACE_ATTRIBUTE, "")
    editor.addEventListener(READ_EVENT, event => {
      event.preventDefault()
      const detail = (event as CustomEvent<ReadEditDetail>).detail
      this.handed = detail.src
      void this.read(detail)
    })
  }

  /**
   * Shows the reader of the file at `src`, opening a case on `track`: the case's reader for a case, the observation's for a recording, told
   * apart by what the file holds.
   */
  async read({ src, track }: ReadEditDetail, opened?: string): Promise<void> {
    const [{ register: registerCase, CASE_ELEMENT_NAME, OPEN_EVENTS_ATTRIBUTE }, { registerSighting, SIGHTING_ELEMENT_NAME }] = await Promise.all([
      import("./CaseElement.js"), import("./SightingElement.js")
    ])
    registerSighting()
    registerCase()
    const isCase = CaseFile.isCase(OpenFiles.read(src) ?? await SightingFetch.json(src))
    const reader = document.createElement(isCase ? CASE_ELEMENT_NAME : SIGHTING_ELEMENT_NAME)
    reader.setAttribute(IN_PLACE_ATTRIBUTE, "")
    // The strip of chips stating the recording under its render, as the player's own page shows it (dicté 2026-11-21 : « par défaut en
    // lecture affiche les chips »); a reader still closes it from the "i" panel. A case passes it on to its players.
    reader.setAttribute("show-labels", "")
    // The case opens on the event being edited, named by its file (see OPEN_EVENTS_ATTRIBUTE).
    if (isCase && track) reader.setAttribute(OPEN_EVENTS_ATTRIBUTE, ReadEditSwitch.fileKey(track))
    // Or on what was open, read again (see reread).
    else if (isCase && opened) reader.setAttribute(OPEN_EVENTS_ATTRIBUTE, opened)
    reader.setAttribute("src", src)
    reader.addEventListener(EDIT_EVENT, event => {
      event.preventDefault()
      void this.edit((event as CustomEvent<ReadEditDetail>).detail)
    })
    this.reader?.remove()
    this.place(reader)
    if (this.editor) this.editor.hidden = true
    this.reader = reader
    this.changed({ mode: "read", src, ...(track ? { track } : {}) })
  }

  /**
   * Shows the reader again on what it reads, made anew on the files as they are held now (see OpenFiles), as it was looked at: a case on the
   * events it had open, the replay at the moment it stood at. Nothing when the reader is not on show.
   */
  async reread(): Promise<void> {
    const before = this.reader
    const src = before?.getAttribute("src")
    if (!before || !src) return
    const opened = (before as { openedKeys?: string }).openedKeys
    const seconds = ReadEditSwitch.playerOf(before)?.playedSeconds
    await this.read({ src }, opened || undefined)
    const reader = this.reader
    if (seconds === undefined || !reader) return
    // A case opens its players once it is read: looked for until one is there, for a while.
    for (let waited = 0; waited < ReadEditSwitch.PLAYER_WAIT_MS && this.reader === reader; waited += 50) {
      const player = ReadEditSwitch.playerOf(reader)
      if (player) {
        await player.loaded
        if (this.reader === reader) player.seekTo(seconds)
        return
      }
      await new Promise(resolve => setTimeout(resolve, 50))
    }
  }

  private static readonly PLAYER_WAIT_MS = 10_000

  /** The player of a reader: the reader itself for a recording alone, the first open for a case. */
  private static playerOf(reader: HTMLElement): ReplayPlayer | undefined {
    const player = (reader as { player?: ReplayPlayer }).player ?? reader as Partial<ReplayPlayer>
    return typeof player.seekTo === "function" && player.loaded !== undefined ? player as ReplayPlayer : undefined
  }

  /**
   * Shows the editor: the one there was, as it was left, on the recording asked for; else one made now on `src` (none for a blank one),
   * loaded the first time it is asked for.
   */
  async edit(detail?: Partial<ReadEditDetail> & { start?: CaseStart }): Promise<void> {
    const editor = this.editor
    if (editor) {
      this.dropReader()
      // What the editor holds is what was read: the copies handed over are not needed any more.
      OpenFiles.releaseCopies()
      editor.hidden = false
      this.changed({ mode: "edit" })
      if (detail?.src !== undefined && detail.src !== this.handed) {
        // Another file than the one it handed over was read since: it is that one that is edited, asked first if what it held was not saved.
        this.load(editor, detail.src, detail.track)
        return
      }
      if (detail?.track) await editor.openTrack(detail.track)
      return
    }
    const { register, CASE_EDITOR_ELEMENT_NAME } = await import("./CaseEditorElement.js")
    register()
    const made = document.createElement(CASE_EDITOR_ELEMENT_NAME) as SwitchedEditor
    this.adopt(made)
    // Read by the same paths as the reader read it: what was handed over stays held until the next reading replaces it (see OpenFiles).
    if (detail?.track) made.setAttribute("track", detail.track)
    if (detail?.src) made.setAttribute("src", detail.src)
    else if (detail?.start) made.caseStart = detail.start
    this.dropReader()
    this.place(made)
    this.changed({ mode: "edit" })
  }

  /**
   * Opens the file at `src` where the author is: in the reader when reading (or when nothing was edited yet), in the editor when editing,
   * which asks before replacing what was not saved.
   */
  async open(src: string): Promise<void> {
    const editor = this.editor
    if (this.reading || !editor) return this.read({ src })
    this.load(editor, src)
  }

  /** Loads `src` in the editor, on `track` if named, else on the case's list: asked first by the editor if what it held was not saved. */
  private load(editor: SwitchedEditor, src: string, track?: string): void {
    this.handed = undefined
    if (track) editor.setAttribute("track", track)
    else editor.removeAttribute("track")
    editor.setAttribute("src", src)
  }

  /**
   * A new observation, in place of what the editor held once its author agreed to lose what was not saved; the reader put away. Blank, unless
   * `start` says how its case starts (see CaseTemplate): a case around it, its witness's questionnaires, the first open to fill in.
   */
  async startNew(start?: CaseStart): Promise<void> {
    const editor = this.editor
    if (!editor) return this.edit(start ? { start } : undefined)
    if (this.reading) await this.edit()
    editor.askBeforeReplacing(() => {
      editor.remove()
      this.editor = undefined
      void this.edit(start ? { start } : undefined)
    })
  }

  private dropReader(): void {
    this.reader?.remove()
    this.reader = undefined
  }

  /** How a case names one of its events by its file: its name without `.json` (see OPEN_EVENTS_ATTRIBUTE). */
  private static fileKey(url: string): string {
    return new URL(url, location.href).pathname.split("/").pop()!.replace(/\.json$/i, "")
  }
}
