import { SaidTexts } from "../engine/model/SaidText.js"
import type { SaidText } from "../engine/model/SaidText.js"
import { SightingFetch } from "../engine/net/SightingFetch.js"
import { HostLocale, selectLocale } from "../i18n/locale.js"
import { INTERVIEW_MESSAGES, UFO_SUPPORTED_LANGUAGES } from "./messages/index.js"
import type { UfoLanguage } from "./messages/index.js"
import type { InterviewMessages } from "./messages/InterviewMessages.js"
import { INTERVIEW_SEEK_EVENT } from "./interviewEvents.js"
import { InterviewFile } from "../engine/persistence/interviewJson.js"
import type { InterviewAttachment, InterviewSegment, InterviewJson, InterviewShown, InterviewSightingRef } from "../engine/persistence/interviewJson.js"
import { InterviewAttachments } from "../engine/persistence/InterviewAttachments.js"
import { SourceCitation } from "./SourceCitation.js"
import { PlayerIcons } from "./PlayerIcons.js"
import { InterviewPlayer } from "./InterviewPlayer.js"

export const INTERVIEW_ELEMENT_NAME = "rr0-interview"

/**
 * Asks for a player over the dialogue: its recording played, or, without one, the transcript read aloud by a voice of the device's (see
 * InterviewPlayer, InterviewVoice), the turn said marked as it goes. An editor has its own player, and does not ask for this one.
 */
export const PLAYABLE_ATTRIBUTE = "playable"

/** Sent by a reader with a player when it starts or stops playing, and when what it can play is known: `detail.playing`. */
export const INTERVIEW_PLAYING_EVENT = "interviewplaying"

export { INTERVIEW_SEEK_EVENT }

/** The style of the dialogue, put once in each root that holds one: the element draws in its own children, where the page's styles reach. */
const STYLE = `
/* A reader's player (see PLAYABLE_ATTRIBUTE): the editor's, in the colours of the page around it. */
${InterviewPlayer.CSS.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\})\s*([^{}@]+?)\s*\{/g, (_, end: string, selectors: string) =>
  `${end}\n${selectors.split(",").map(selector => `rr0-interview ${selector.trim()}`).join(", ")} {`)}
/* At the top of a dialogue that scrolls in its own box: Pause is always at hand there. */
rr0-interview .rr0-interview-player { position: sticky; top: 0; z-index: 3; background: var(--rr0-interview-sticky-background, Canvas); margin-bottom: .8em; --line: var(--rr0-interview-line); --line-strong: var(--rr0-interview-line);
  --ground-sunken: color-mix(in srgb, currentColor 5%, transparent); --ground-raised: Canvas; --ink: currentColor;
  --ink-dim: color-mix(in srgb, currentColor 80%, transparent); --ink-faint: color-mix(in srgb, currentColor 60%, transparent); --mono: ui-monospace, monospace; }
rr0-interview .rr0-interview-player .icon-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 2em; height: 2em; padding: 0;
  border: 1px solid var(--rr0-interview-line); border-radius: 999px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
rr0-interview .rr0-interview-player .icon-btn:disabled { opacity: .5; cursor: default; }
rr0-interview .rr0-interview-player .icon { width: 1em; height: 1em; }
rr0-interview { display: block; --rr0-interview-line: color-mix(in srgb, currentColor 35%, transparent); }
rr0-interview [hidden] { display: none !important; }
rr0-interview .rr0-interview-status { font-size: .85em; opacity: .85; margin: 0 0 .5em; }
/* Where the interview can be checked: at hand at the right of what it says, without taking its place (dicté 2026-12-31). */
rr0-interview .rr0-interview-sources-bar { display: flex; justify-content: flex-end; margin: 0 0 .4em; }
.rr0-interview-sources-button { flex: none; font: 600 12px/1.4 system-ui, sans-serif; letter-spacing: normal; text-transform: none; cursor: pointer; padding: 4px 10px;
  border: 1px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 999px; background: transparent; color: inherit; }
.rr0-interview-sources-button:hover, .rr0-interview-sources-button:focus-visible { background: color-mix(in srgb, currentColor 10%, transparent); }
.rr0-interview-sources-button[hidden] { display: none; }
rr0-interview .rr0-interview-sources { box-sizing: border-box; width: max-content; max-width: min(28em, calc(100vw - 24px)); max-height: 60vh; overflow: auto; padding: .7em 1em;
  border: 1px solid var(--rr0-interview-line); border-radius: 8px; background: Canvas; color: CanvasText; font-size: 14px; line-height: 1.5; overflow-wrap: anywhere;
  box-shadow: 0 6px 24px rgb(0 0 0 / .25); }
rr0-interview .rr0-interview-sources:popover-open { inset: auto; position-area: bottom span-left; margin: .35em 0 0; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; }
@supports not (position-area: bottom) { rr0-interview .rr0-interview-sources:popover-open { inset: 0; margin: auto; height: fit-content; } }
/* The colour of the text around, light or dark, unless the page gives its links one. */
:where(rr0-interview .rr0-interview-sources a) { color: inherit; }
rr0-interview .rr0-interview-sources ul { margin: 0; padding: 0 0 0 1.2em; }
/* Scrolling only where a height is asked for: a box that scrolls keeps clear of the page's floated figures for all its height. */
rr0-interview .rr0-interview-turns { max-height: var(--rr0-interview-max-height, none); overflow-y: var(--rr0-interview-overflow, visible); }
/* An intervention: what one speaker says before another speaks, one turn or several; pointed at as a whole. */
rr0-interview .intervention { margin: 0 0 .4em; border-left: 3px solid var(--speaker); --speaker: hsl(var(--speaker-hue, 0) 55% 38%); transition: background-color .15s; }
@media (prefers-color-scheme: dark) { rr0-interview .intervention { --speaker: hsl(var(--speaker-hue, 0) 65% 70%); } }
rr0-interview .intervention:hover { background: color-mix(in srgb, var(--speaker) 7%, transparent); }
rr0-interview .turn { position: relative; padding: .2em .5em; }
rr0-interview .turn.flash { background: color-mix(in srgb, #fc3 28%, transparent); }
/* The passage the replay is inside stays lit while it is there, instead of a flash that is over before anyone looks. Nothing marks the
   passages that are merely tied to a moment: each already carries its timecode, which says it (dicté). */
rr0-interview .turn.synced { background: color-mix(in srgb, #fc3 12%, transparent); }
rr0-interview .turn .who { font-size: .85em; font-weight: 600; color: var(--speaker); overflow-wrap: anywhere; }
rr0-interview .turn.is-redacted .who, rr0-interview .turn.goes-on .who { display: none; }
rr0-interview .turn .said, rr0-interview .turn .redacted { margin: 0; padding: 0; text-indent: 0; white-space: pre-wrap; }
rr0-interview .turn .said::before, rr0-interview .turn .said::after { content: none; }
/* Tooltips drawn here rather than left to the browser's own, which some hosts (an embedded pane) never show. */
rr0-interview .turn[data-time]:hover:not(:has(.bar:hover, .bar:focus, .said a:hover))::after { content: attr(data-time); position: absolute; right: .3em; top: .2em; z-index: 2;
  padding: 0 .4em; border-radius: 3px; font-size: .8em; font-variant-numeric: tabular-nums; background: #222; color: #fff; pointer-events: none; }
rr0-interview .bar { position: relative; display: inline-block; width: 3em; height: .9em; vertical-align: -.1em; border-radius: 2px; background: currentColor; margin: 0 .2em; cursor: help; }
rr0-interview .bar::after { content: attr(data-tip); display: none; position: absolute; left: 0; top: 1.4em; z-index: 3; width: max-content; max-width: 22em; padding: .3em .5em;
  border-radius: 4px; background: #222; color: #fff; font-size: .85em; line-height: 1.3; white-space: normal; }
rr0-interview .bar:hover::after, rr0-interview .bar:focus::after { display: block; }
/* The files a turn gives: a picture shown as one, at most a third of a screen high, opening whole. */
rr0-interview .turn .files { display: flex; flex-wrap: wrap; gap: .5em; margin: .3em 0; }
rr0-interview .turn .file { display: inline-flex; flex-direction: column; gap: .2em; max-width: min(100%, 24em); font-size: .85em; overflow-wrap: anywhere; color: inherit; }
rr0-interview .turn .file img { display: block; max-width: 100%; max-height: 33vh; object-fit: contain; border-radius: 4px; background: #fff; }
/* What a turn shows the witness, framed apart from what is said: a reconstruction (its part played, which goes there), a picture, a video. */
rr0-interview .turn .shown { display: flex; flex-wrap: wrap; align-items: center; gap: .35em .5em; margin: .3em 0; padding: .3em .5em; font-size: .9em;
  border: 1px dashed var(--rr0-interview-line); border-radius: 6px; }
rr0-interview .turn .shown .shown-label { font-weight: 600; }
rr0-interview .turn .shown video { display: block; max-width: 100%; max-height: 33vh; border-radius: 4px; }
/* The part of a reconstruction shown, replayed in its turn while the interview plays there. */
rr0-interview .turn .shown .shown-replay { display: block; flex-basis: 100%; width: 100%; height: min(40vh, 320px); }
rr0-interview .turn .refs { display: flex; flex-wrap: wrap; gap: .25em; }
rr0-interview .turn .ref { font: inherit; font-size: .8em; cursor: pointer; border: 1px solid var(--rr0-interview-line); border-radius: 999px; background: transparent; color: inherit;
  padding: 0 .35em; font-variant-numeric: tabular-nums; white-space: nowrap; display: inline-flex; align-items: center; gap: .15em; }
rr0-interview .turn .ref svg { width: 1.1em; height: 1.1em; }
`

/** A replay of a reconstruction shown in a turn, played along with the interview (see InterviewElement.playAlong, SightingElement). */
export interface ShownReplay extends HTMLElement {
  seekTo(seconds: number, sighting?: string): void
  play(): void
  pause(): void
  readonly playedSeconds: number
  readonly playbackRate: number
}

/** What a player of the observation offers to be followed to a moment of it (see SightingElement.seekTo). */
interface Seekable {
  seekTo(seconds: number, sighting?: string): void
}

/**
 * An interview, read as a dialogue: who said what, the passages taken out of the published transcript as bars that say why, the stretches that
 * link to a page as links, titles and foreign words in italics (what was said is plain text or HTML, shown as such), the time of each turn
 * when it is pointed at, and the passages that tell of a moment of the observation as buttons that go there.
 *
 * `src` is the interview's file (see InterviewJson), relative to the page; `interview` sets one directly, and `documentUrl` is then what its
 * links are relative to. Following a passage to the observation sends an `interviewseek` event; with `player="<id>"`, the `<rr0-sighting>` of
 * that id in the page is moreover shown at that moment. Who has not proofread the transcript is said above it, when the file says who has.
 *
 * It draws in its own children, not in a shadow root, so that the styles of the page it is put in reach the text and its links, as they do the
 * rest of the page. `--rr0-interview-max-height` with `--rr0-interview-overflow: auto` makes the dialogue scroll past that height.
 *
 * `<rr0-interview-editor>` (see InterviewEditorElement) shows one in its Exchanges group.
 */
export class InterviewElement extends HTMLElement {
  /** Its words, in the page's language (see loadLocale): nothing is drawn before, in no language. */
  private messages!: InterviewMessages
  private said = new SaidTexts(["en"])
  private localeToken = 0
  private loadToken = 0
  private json?: InterviewJson
  /** The `src` being fetched or fetched last. */
  private loading?: string
  private base?: string
  private readonly status = document.createElement("p")
  /** Where the interview can be read or listened to as it was given (see InterviewJson.sources). */
  private readonly sources = document.createElement("div")
  private readonly sourcesBar = document.createElement("div")
  /** Opens them: at the right over the dialogue, or wherever a host with a title of its own puts it (see CaseElement); hidden when the file gives none. */
  readonly sourcesButton = document.createElement("button")
  private static sourcesCount = 0
  private readonly turns = document.createElement("div")
  /** The block that shows each segment (several segments taken out in a row share one), by the segment's index. */
  private readonly blocks = new Map<number, HTMLElement>()
  /** The passage last shown by revealAt, so that following a replay does not scroll on every frame. */
  private lastRevealed?: number
  /** The passage the replay is at, marked for as long as it is there. */
  private syncedIndex?: number

  constructor() {
    super()
    this.status.className = "rr0-interview-status"
    this.status.setAttribute("role", "status")
    this.sources.className = "rr0-interview-sources"
    this.sources.id = `rr0-interview-sources-${++InterviewElement.sourcesCount}`
    this.sources.setAttribute("popover", "")
    this.sourcesButton.type = "button"
    this.sourcesButton.className = "rr0-interview-sources-button"
    this.sourcesButton.hidden = true
    this.sourcesButton.setAttribute("popovertarget", this.sources.id)
    this.sourcesBar.className = "rr0-interview-sources-bar"
    this.sourcesBar.append(this.sourcesButton)
    this.turns.className = "rr0-interview-turns"
  }

  static get observedAttributes(): string[] {
    return ["src", PLAYABLE_ATTRIBUTE]
  }

  attributeChangedCallback(name: string, oldValue: string | null, value: string | null): void {
    if (name === "src" && value !== oldValue && this.isConnected) void this.load()
    if (name === PLAYABLE_ATTRIBUTE) this.draw()
  }

  /** Whether the page is scrolled to the turn being said: not once the reader scrolls it themselves, the page is theirs then. */
  private following = true
  private wasPlaying = false
  private readonly scrolledByReader = (event: Event): void => {
    if (event instanceof KeyboardEvent && !["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) return
    if (this.wasPlaying) this.following = false
  }

  /** The player of a reader's (see PLAYABLE_ATTRIBUTE), made with the first words, over the turns. */
  private player?: InterviewPlayer
  private readonly playerBox = document.createElement("div")

  /** Shows the reader's player over the turns, when it is asked for, on the transcript drawn. */
  private drawPlayer(): void {
    const wanted = this.hasAttribute(PLAYABLE_ATTRIBUTE) && this.messages !== undefined
    if (!wanted) {
      this.player?.pause()
      this.playerBox.remove()
      return
    }
    if (!this.player) {
      this.playerBox.className = "rr0-interview-player"
      this.player = new InterviewPlayer(this.playerBox, {
        timeChanged: (t, playing) => {
          // Played again: the dialogue follows it again, until the reader scrolls it themselves.
          if (playing && !this.wasPlaying) this.following = true
          if (playing !== this.wasPlaying) this.dispatchEvent(new CustomEvent(INTERVIEW_PLAYING_EVENT, { detail: { playing } }))
          this.wasPlaying = playing
          this.markPlaying(t)
          this.playAlong(t, playing)
        },
        recordingsChanged: () => undefined
      }, this.messages, true)
    } else this.player.setMessages(this.messages)
    if (this.playerBox.parentElement !== this) this.insertBefore(this.playerBox, this.turns)
    this.player.nameOf = (json, id) => this.speakerName(json, id)
    this.player.show(this.json, this.base)
    // Whether there is anything to play, for a page that shows its own Play (see togglePlay).
    this.dispatchEvent(new CustomEvent(INTERVIEW_PLAYING_EVENT, { detail: { playing: this.player.playing } }))
  }

  /** Whether the reader's player has something to play: a recording, or a voice to read the transcript aloud. */
  get canPlay(): boolean {
    return this.player !== undefined && this.playerBox.isConnected && !this.playerBox.hidden
  }

  /** Whether the reader's player plays. */
  get playing(): boolean {
    return this.player?.playing ?? false
  }

  /** Plays, or pauses, as the reader's own Play does: for a Play the page keeps in view while the dialogue scrolls (see CaseElement). */
  togglePlay(): void {
    this.playerBox.querySelector<HTMLButtonElement>(".player-play")?.click()
  }

  /** The turn said at `t` seconds of the transcript, marked while the reader's player plays it, and kept in view. */
  private markPlaying(t: number): void {
    let current: number | undefined
    this.json?.segments?.forEach((segment, index) => { if (segment.start !== undefined && segment.start <= t) current = index })
    if (current === undefined || current === this.syncedIndex) return
    this.markSynced(current)
    if (!this.following) return
    const block = this.blocks.get(current)
    if (!block) return
    // Within the dialogue's own box when it scrolls, never the page around it: the page is the reader's, who may be anywhere in it.
    const scroller = [this, this.turns].find(candidate => candidate.scrollHeight > candidate.clientHeight + 1)
    if (!scroller) return
    const box = block.getBoundingClientRect()
    const frame = scroller.getBoundingClientRect()
    const player = scroller === this && this.playerBox.isConnected && !this.playerBox.hidden ? this.playerBox.offsetHeight : 0
    if (box.top < frame.top + player || box.bottom > frame.bottom) scroller.scrollBy({ top: box.top - frame.top - player - 8, behavior: "smooth" })
  }

  disconnectedCallback(): void {
    // Taken out of the page, it is not heard any more.
    this.player?.pause()
    for (const type of ["wheel", "touchmove", "keydown"]) window.removeEventListener(type, this.scrolledByReader)
  }

  connectedCallback(): void {
    for (const type of ["wheel", "touchmove", "keydown"]) window.addEventListener(type, this.scrolledByReader, { passive: true })
    InterviewElement.styleRoot(this.getRootNode())
    if (!this.contains(this.turns)) this.replaceChildren(this.status, this.sourcesBar, this.sources, this.turns)
    void this.loadLocale()
    if (this.hasAttribute("src") && this.json === undefined && this.loading !== this.getAttribute("src")) void this.load()
  }

  /** The interview shown. */
  get interview(): InterviewJson | undefined {
    return this.json
  }

  set interview(json: InterviewJson | undefined) {
    this.loadToken++
    this.json = json
    this.draw()
  }

  /** What the links of an interview set directly are relative to: its file's address. */
  set documentUrl(url: string | undefined) {
    this.base = url
  }

  /** Puts the dialogue's style in `root`, once. */
  private static styleRoot(root: Node): void {
    const holder = root instanceof ShadowRoot ? root : document.head
    if (holder.querySelector("style[data-rr0-interview]")) return
    const style = document.createElement("style")
    style.dataset.rr0Interview = ""
    style.textContent = STYLE
    holder.append(style)
  }

  private async load(): Promise<void> {
    const src = this.getAttribute("src")
    const token = ++this.loadToken
    // An element already in the page when it is defined hears of its `src` and of its connection: one fetch for both.
    this.loading = src ?? undefined
    if (!src) return
    const url = new URL(src, location.href).href
    let json: InterviewJson | undefined
    try {
      json = InterviewFile.read(await SightingFetch.json(url))
    } catch {
      json = undefined
    }
    if (token !== this.loadToken) return
    this.base = url
    this.json = json
    this.draw()
  }

  private async loadLocale(): Promise<void> {
    const token = ++this.localeToken
    const preferences = HostLocale.preferencesFor(this)
    const language = selectLocale(preferences, UFO_SUPPORTED_LANGUAGES) as UfoLanguage
    const messages = await INTERVIEW_MESSAGES.load(language)
    if (token !== this.localeToken) return
    this.said = new SaidTexts(preferences)
    this.messages = messages
    this.draw()
  }

  /** How a speaker is named: as the transcript names them, else by their role in the reader's language. */
  private speakerName(json: InterviewJson, id: string): string {
    const name = this.said.read(json.speakers?.[id]?.title) || InterviewFile.speakerName(json, id)
    const role = json.speakers?.[id]?.role
    return name === role && role in this.messages.roles ? this.messages.roles[role as keyof InterviewMessages["roles"]] : name
  }

  /** Follows a passage to the moment of the observation it tells of: told to the page, and shown by the player the page names. */
  private seek(ref: InterviewSightingRef, segment?: InterviewSegment): void {
    const json = this.json!
    // What was said there, for whoever shows the moment to say where it was quoted from.
    const said = segment ? InterviewFile.said(segment) : undefined
    const detail = { sighting: ref.sighting ?? InterviewFile.sightingsOf(json)[0], at: ref.at, ...(said ? { quote: said } : {}) }
    this.dispatchEvent(new CustomEvent(INTERVIEW_SEEK_EVENT, { bubbles: true, composed: true, detail }))
    const id = this.getAttribute("player")
    if (!id) return
    const root = this.getRootNode() as Document | ShadowRoot
    const player = root.getElementById?.(id) as (HTMLElement & Partial<Seekable>) | null
    if (typeof player?.seekTo !== "function") return
    player.scrollIntoView?.({ block: "center", behavior: "smooth" })
    player.seekTo(detail.at, detail.sighting)
  }

  /** What stands in the place of a stretch taken out: a bar, which says why when it is pointed at or focused. */
  private gap(reason: SaidText, tag: "p" | "span"): HTMLElement {
    const node = document.createElement(tag)
    const bar = document.createElement("span")
    bar.className = "bar"
    const why = `${this.messages.redacted}${this.messages.colon}${this.said.read(reason) ?? ""}`
    bar.dataset.tip = why
    bar.tabIndex = 0
    bar.setAttribute("role", "img")
    bar.setAttribute("aria-label", why)
    node.append(bar)
    return node
  }

  /**
   * What was said, plain text or HTML, as nodes: HTML is HTML's to say (a link, a title in italics, a foreign word), the addresses in it relative
   * to the interview's file. Scripts and handlers are no part of what was said, and are left out.
   */
  private saidNodes(text: string): Node[] {
    if (!/[<&]/.test(text)) return [document.createTextNode(text)]
    const template = document.createElement("template")
    template.innerHTML = text
    for (const element of template.content.querySelectorAll("*")) {
      if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(element.tagName)) {
        element.remove()
        continue
      }
      for (const attribute of [...element.attributes]) {
        if (/^on/i.test(attribute.name) || /^\s*javascript:/i.test(attribute.value)) element.removeAttribute(attribute.name)
        else if (["href", "src"].includes(attribute.name)) {
          try {
            attribute.value = new URL(attribute.value, this.base ?? location.href).href
          } catch {
            // left as written
          }
        }
      }
    }
    return [...template.content.childNodes]
  }

  private drawSources(): void {
    const cited = Array.isArray(this.json?.sources) ? this.json!.sources : []
    this.sourcesButton.hidden = cited.length === 0
    this.sourcesBar.hidden = cited.length === 0 || !this.sourcesBar.contains(this.sourcesButton)
    this.sourcesButton.textContent = cited.length === 0 ? "" : cited.length > 1 ? this.messages.sources : this.messages.source
    const list = document.createElement("ul")
    for (const source of cited) {
      const item = document.createElement("li")
      item.append(...SourceCitation.nodes(source, this.said))
      list.append(item)
    }
    this.sources.replaceChildren(...cited.length === 0 ? [] : [list])
  }

  private draw(): void {
    if (!this.messages) return
    this.drawPlayer()
    const m = this.messages
    const json = this.json
    this.drawSources()
    this.blocks.clear()
    // The turns are drawn again: the replays in the old ones go with them.
    for (const replay of this.replays.values()) replay.pause()
    this.replays.clear()
    this.alongIndex = undefined
    const segments = Array.isArray(json?.segments) ? json!.segments : []
    if (!json || segments.length === 0) {
      this.status.hidden = true
      const empty = document.createElement("p")
      empty.textContent = m.exchangesEmpty
      this.turns.replaceChildren(empty)
      return
    }
    const speakers = json.speakers ?? {}
    const ids = Object.keys(speakers)
    // Who has not proofread it, when the file says who has: a transcript published before anybody was asked says nothing of it.
    if (json.proofreading) {
      const waiting = ids.filter(id => !["approved", "covered"].includes(json.proofreading?.[id]?.status ?? ""))
      this.status.textContent = waiting.length === 0 ? m.proofreadAll : m.proofreadPending.replace("{names}", waiting.map(id => this.speakerName(json, id)).join(", "))
      this.status.hidden = false
    } else this.status.hidden = true
    // What each speaker says before another speaks, the turns of each.
    const interventions: HTMLElement[] = []
    let intervention: HTMLElement | undefined
    let named = false
    let previous: { block: HTMLElement, reason: string } | undefined
    let speakerBefore: string | undefined
    let shownBefore = false
    segments.forEach((segment, index) => {
      const reason = segment.redacted ? JSON.stringify(segment.redacted.reason) : undefined
      // Passages taken out one after the other read as one gap.
      if (reason !== undefined && previous?.reason === reason) {
        this.blocks.set(index, previous.block)
        // Another speaker in that gap has taken the floor, unseen: whoever speaks next starts again.
        if (segment.speaker !== speakerBefore) speakerBefore = undefined
        return
      }
      const turn = document.createElement("div")
      turn.className = "turn"
      turn.dataset.segment = String(index)
      const who = document.createElement("div")
      who.className = "who"
      const name = document.createElement("span")
      name.textContent = segment.redacted ? "" : this.speakerName(json, segment.speaker)
      // The time is a tooltip over the whole turn, not in the layout.
      if (segment.start !== undefined) turn.dataset.time = InterviewFile.clock(segment.start, true)
      // An intervention lasts until another speaker takes the floor, a passage of the same speaker taken out included. Its speaker is named once.
      if (speakerBefore !== segment.speaker) {
        intervention = document.createElement("div")
        intervention.className = "intervention"
        intervention.style.setProperty("--speaker-hue", String((Math.max(0, ids.indexOf(segment.speaker)) * 67 + 210) % 360))
        interventions.push(intervention)
        named = false
      }
      // Showing breaks the flow of speech: a turn that shows, and the one after it, name their speaker again.
      if (!segment.redacted) {
        if (named && !segment.shows && !shownBefore) turn.classList.add("goes-on")
        named = true
      }
      shownBefore = segment.shows !== undefined
      intervention!.append(turn)
      speakerBefore = segment.speaker
      who.append(name)
      if (segment.redacted) {
        turn.classList.add("is-redacted")
        const gone = this.gap(segment.redacted.reason, "p")
        gone.className = "redacted"
        previous = { block: turn, reason: reason! }
        turn.append(who, gone)
      } else {
        const said = document.createElement("p")
        said.className = "said"
        if (segment.parts) {
          // Stretches follow each other as they were said, with their own spaces; two words they leave touching get one between them.
          let before = ""
          for (const part of segment.parts) {
            const text = "redacted" in part ? "▮" : InterviewFile.plain(part.text)
            if (/[\p{L}\p{N}.,;:!?)»”…▮]$/u.test(before) && /^[\p{L}\p{N}(«“▮]/u.test(text)) said.append(" ")
            if ("redacted" in part) said.append(this.gap(part.redacted.reason, "span"))
            else said.append(...this.saidNodes(part.text))
            before = text
          }
        } else said.append(...this.saidNodes(segment.text ?? ""))
        previous = undefined
        // A turn that only shows says nothing: what it shows stands in the place of words.
        if (segment.shows && !segment.parts && !segment.text) turn.append(who)
        else turn.append(who, said)
      }
      if (segment.files?.length && !segment.redacted) turn.append(this.given(segment.files))
      if (segment.shows && !segment.redacted) {
        turn.classList.add("shows")
        turn.append(this.shownBlock(segment.shows, segment))
      }
      if (segment.refs?.length) {
        const refs = document.createElement("div")
        refs.className = "refs"
        for (const ref of segment.refs) {
          const button = document.createElement("button")
          button.type = "button"
          button.className = "ref"
          // Played from that moment: the player's own play icon, then the moment.
          button.innerHTML = PlayerIcons.PLAY
          button.append(InterviewFile.clock(ref.at, true))
          button.addEventListener("click", () => this.seek(ref, segment))
          refs.append(button)
        }
        turn.append(refs)
      }
      this.blocks.set(index, turn)
    })
    this.turns.replaceChildren(...interventions)
  }

  /**
   * What the host calls a case event a turn shows (an observation, a reading), for the reader to name it rather than give its id: the case
   * knows its titles, the interview does not.
   */
  shownName?: (id: string) => string | undefined

  /**
   * Makes a replay of the case event a turn shows, for the turn to play it along with the interview: the case's to give, since the interview
   * does not hold its reconstructions. With none, what a turn shows is named but not replayed.
   */
  shownPlayer?: (id: string) => ShownReplay | undefined

  /** The replays made for the turns that show, by the turn's index: made the first time the interview plays there. */
  private readonly replays = new Map<number, ShownReplay>()

  /** The turn that shows which is playing along, if any. */
  private alongIndex?: number

  /**
   * Plays what the interview showed where it showed it: at `t` seconds of the interview, inside a turn that shows, the part shown is at its
   * own `from` plus the time spent in the turn, stopped at its `to`; it plays when the interview plays, and stops when it stops or leaves the
   * turn. A video shown plays in its turn; a reconstruction, in a replay the host makes (see shownPlayer), there too.
   */
  playAlong(t: number, playing: boolean): void {
    const segments = this.json?.segments ?? []
    const index = segments.findIndex(segment => segment.shows !== undefined && segment.start !== undefined && segment.end !== undefined
      && segment.end > segment.start && t >= segment.start && t < segment.end)
    if (this.alongIndex !== undefined && this.alongIndex !== index) this.stopAlong(this.alongIndex)
    this.alongIndex = index < 0 ? undefined : index
    if (index < 0) return
    const segment = segments[index]
    const shown = segment.shows!
    const block = this.blocks.get(index)?.querySelector<HTMLElement>(".shown")
    if (!block) return
    // The part shown at the time spent in the turn, in its own time: a replay runs at its own rate (the observation lasting longer or less
    // than its recording), a video at its own; stopped at its `to`.
    const placed = (rate: number): { at: number, go: boolean } => {
      const into = (shown.from ?? 0) + (t - segment.start!) * rate
      const over = shown.to !== undefined && into >= shown.to
      return { at: over ? shown.to! : into, go: playing && !over }
    }
    const video = block.querySelector("video")
    if (video) {
      const { at, go } = placed(1)
      if (Math.abs(video.currentTime - at) > 0.5) video.currentTime = at
      if (go && video.paused) void video.play().catch(() => undefined)
      else if (!go && !video.paused) video.pause()
      return
    }
    if (shown.event === undefined) return
    let replay = this.replays.get(index)
    if (!replay) {
      replay = this.shownPlayer?.(shown.event)
      if (!replay) return
      replay.classList.add("shown-replay")
      block.append(replay)
      this.replays.set(index, replay)
    }
    const { at, go } = placed(replay.playbackRate || 1)
    // Set again where it has drifted, or whenever it is not playing.
    if (!go || Math.abs(replay.playedSeconds - at) > 0.75) replay.seekTo(at)
    if (go) replay.play()
    else replay.pause()
  }

  /** Stops what the turn `index` shows, the interview having left it. */
  private stopAlong(index: number): void {
    const block = this.blocks.get(index)
    block?.querySelector("video")?.pause()
    this.replays.get(index)?.pause()
  }

  /**
   * What a turn shows the witness (see InterviewSegment.shows): said to be shown, then what. A reconstruction is named, and the part of it played
   * goes there, as a passage that tells of a moment does; a picture is shown, a video is played from where it was.
   */
  private shownBlock(shown: InterviewShown, segment: InterviewSegment): HTMLElement {
    const m = this.messages
    const block = document.createElement("div")
    block.className = "shown"
    const label = document.createElement("span")
    label.className = "shown-label"
    label.textContent = m.shownLabel
    block.append(label)
    const part = shown.from === undefined && shown.to === undefined ? m.shownWhole
      : shown.to === undefined ? m.shownFrom.replace("{from}", InterviewFile.clock(shown.from ?? 0))
        : m.shownPart.replace("{from}", InterviewFile.clock(shown.from ?? 0)).replace("{to}", InterviewFile.clock(shown.to))
    if (shown.event !== undefined) {
      const name = document.createElement("span")
      name.textContent = this.shownName?.(shown.event) ?? shown.event
      const go = document.createElement("button")
      go.type = "button"
      go.className = "ref"
      go.innerHTML = PlayerIcons.PLAY
      go.append(part)
      go.title = m.shownGo
      go.addEventListener("click", () => this.seek({ sighting: shown.event, at: shown.from ?? 0 }, segment))
      block.append(name, go)
    } else if (shown.src !== undefined) {
      const file: InterviewAttachment = { src: shown.src, ...(shown.type ? { type: shown.type } : {}) }
      const video = shown.type?.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(shown.src)
      if (video) {
        const player = document.createElement("video")
        player.controls = true
        player.preload = "metadata"
        // The part shown, as a media fragment: the player starts there, and stops where the witness was stopped.
        const fragment = shown.from === undefined && shown.to === undefined ? "" : `#t=${shown.from ?? 0}${shown.to === undefined ? "" : `,${shown.to}`}`
        player.src = InterviewAttachments.shown(file, this.base) + fragment
        const when = document.createElement("span")
        when.textContent = part
        block.append(when, player)
      } else block.append(this.given([file]))
    }
    return block
  }

  /**
   * The files a turn gives (a map, a sketch, a photo drawn over: see InterviewSegment.files), a picture shown as one, each opening whole; a file given
   * in this page and not saved yet is shown from memory (see InterviewAttachments).
   */
  private given(files: InterviewAttachment[]): HTMLElement {
    const list = document.createElement("div")
    list.className = "files"
    for (const file of files) {
      const name = InterviewAttachments.fileName(file)
      const where = InterviewAttachments.shown(file, this.base)
      const link = document.createElement("a")
      link.className = "file"
      link.href = where
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      if (InterviewAttachments.isImage(file)) {
        const img = document.createElement("img")
        img.src = where
        img.alt = name
        img.loading = "lazy"
        link.title = name
        link.append(img)
      }
      // A picture is named by its turn already; another file by its name.
      else {
        const caption = document.createElement("span")
        caption.textContent = name
        link.append(caption)
      }
      list.append(link)
    }
    return list
  }

  /**
   * Shows the passage that tells of the moment `seconds` into the observation `sighting` names: the one whose reference is closest at or
   * before it, so that a dialogue follows the replay the way the replay follows the dialogue. Says which passage, so that a caller can
   * leave it alone while it has not changed, and nothing happens when no passage tells of that moment.
   */
  revealAt(seconds: number, sighting?: string): number | undefined {
    const json = this.json
    if (!json) return undefined
    const own = InterviewFile.sightingsOf(json)[0]
    let best: { index: number, at: number } | undefined
    json.segments?.forEach((segment, index) => {
      for (const ref of segment.refs ?? []) {
        const about = ref.sighting ?? own
        if (sighting !== undefined && about !== undefined && about !== sighting) continue
        if (ref.at > seconds + 0.001) continue
        if (!best || ref.at > best.at) best = { index, at: ref.at }
      }
    })
    if (!best) return undefined
    // Shown once per passage: a replay running inside one passage would otherwise scroll the dialogue at every frame.
    if (best.index !== this.lastRevealed) {
      this.lastRevealed = best.index
      this.revealSegment(best.index)
    }
    this.markSynced(best.index)
    return best.index
  }

  /**
   * The moments of an observation this dialogue cites: where each passage points, and what was said there. What a replay's own bar marks,
   * so that a reader sees from the bar alone where the witness said something about (see CaseElement).
   */
  momentsCited(sighting?: string): { at: number, quote: string }[] {
    const json = this.json
    if (!json) return []
    const own = InterviewFile.sightingsOf(json)[0]
    const moments: { at: number, quote: string }[] = []
    for (const segment of json.segments ?? []) {
      for (const ref of segment.refs ?? []) {
        const about = ref.sighting ?? own
        if (sighting !== undefined && about !== undefined && about !== sighting) continue
        moments.push({ at: ref.at, quote: InterviewFile.said(segment) ?? "" })
      }
    }
    return moments.sort((a, b) => a.at - b.at)
  }

  /** Marks the passage the replay is at, and unmarks the one it has left. */
  private markSynced(index: number): void {
    if (index === this.syncedIndex) return
    if (this.syncedIndex !== undefined) this.blocks.get(this.syncedIndex)?.classList.remove("synced")
    this.syncedIndex = index
    this.blocks.get(index)?.classList.add("synced")
  }

  /** Shows the segment that tells of an observation's moment, and where it is. */
  revealSegment(index: number): void {
    const block = this.blocks.get(index)
    if (!block) return
    block.scrollIntoView?.({ block: "center" })
    block.classList.add("flash")
    window.setTimeout(() => block.classList.remove("flash"), 1600)
  }
}

export function register(): void {
  if (!customElements.get(INTERVIEW_ELEMENT_NAME)) customElements.define(INTERVIEW_ELEMENT_NAME, InterviewElement)
}
