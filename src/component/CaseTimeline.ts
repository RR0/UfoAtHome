import { Icons } from "./Icons.js"

/** What kind an event of a case is, for its pill, its mark and its colour. */
export type CaseEventKind = "observation" | "reading" | "interview"

/** The words a chronology says, which the reader's catalog (CaseMessages) and the editor's (CaseEditorMessages) both hold. */
export interface CaseTimelineWords {
  kindObservation: string
  kindReading: string
  kindInterview: string
  /** What opens the event a card is about. */
  openEvent: string
  /** Modifier keys for selecting multiple items in the reader. */
  selectionHint?: string
  /** On an observation whose readings are grouped under it: what folds them away, and what unfolds them. */
  foldReadings?: string
  unfoldReadings?: string
  /** Between the last two things a card names. */
  linkAnd: string
  /** Before the authors a card names: "… by Z". */
  byAuthor: string
  onDate: string
  inYear: string
  readingUndated: string
  readingBy: string
}

/** One card of the chronology, as its host says it: nothing here knows a case file. */
export interface CaseTimelineCard {
  /** The event's place among the case's, which a renvoi aims at and every callback receives. */
  at: number
  kind: CaseEventKind
  title: string
  id?: string
  meta: string
  /** Whether it is open below the chronology, lit then. */
  open?: boolean
  /** The other events it names: what a reading reads, the interviews an observation was told in. */
  links?: { heading: string, to: { at: number, title: string }[] }
  /** The authors of this item, or the witness for an observation. */
  by?: string
  /** Drawn under the card above as one of its own: a reading grouped under the observation it reads (see CaseTimeline.grouped). */
  nested?: boolean
  /** The readings grouped under it, for an observation: how many, and whether they are folded away (see the host's fold callback). */
  readings?: { count: number, folded: boolean }
}

/** The parts of a card drawn, for a host that adds its own to them (the editor's findings, tools, padlock). */
export interface CaseTimelineParts {
  card: HTMLLIElement
  body: HTMLElement
  links: HTMLElement
}

/** What a host's events are, to put them in the order of time. */
export interface CaseTimelineOrder<T> {
  /** Its own time as the case writes it, or "" when nobody dated it. */
  when(item: T): string
  kind(item: T): CaseEventKind
  /** The accounts a reading reads, among the case's events. */
  read(item: T): T[]
}

/**
 * A case's chronology: every event on one rail, in the order of time, the kind of each said by an icon on the rail and by a word on its
 * pill, the events it names as renvois that open them.
 *
 * Common to the case's reader (CaseElement) and its editor (CaseEditorElement), which each mount it in their shadow root, with its CSS,
 * and dress its cards with what is their own: the reader lights what is open, the editor adds a reading's findings and what can be done
 * to an event. What a reader cannot do is absent from it, not greyed out: it is the editor that adds it.
 */
export class CaseTimeline {
  /**
   * The rail and its cards. Their colours are tokens of their own (`--tl-*`), set from the page's `--rr0-*` ones by default and from its
   * theme by a host that has one (see EDITOR_TOKENS): named as the editor's are, they would have reached the player a reader wraps too.
   */
  static readonly CSS = `
:host {
  --tl-ink: currentColor;
  --tl-ink-dim: color-mix(in srgb, currentColor 80%, transparent);
  --tl-ink-faint: color-mix(in srgb, currentColor 65%, transparent);
  --tl-line: color-mix(in srgb, currentColor 18%, transparent);
  --tl-ground: transparent;
  /* The disc takes the page's own background, not a dark one: on a light page every mark was a dark coin, where a reading's dimmed
     grey icon simply did not show. The Canvas system colour is the page's own, so this follows light and dark by itself. */
  --tl-disc: var(--rr0-ground, Canvas);
  --tl-hover: color-mix(in srgb, currentColor 5%, transparent);
  --tl-sky: var(--rr0-sky, #7fd4ff);
  --tl-glow: var(--rr0-glow, #e8b84b);
  --tl-sans: var(--rr0-sans, system-ui, sans-serif);
}
  .event-filter-row { --filter-height: 28px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .event-filter-row:has(> :not([hidden])) { margin-bottom: 10px; }
  .event-filter { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
  #group-readings, .filter-chip { box-sizing: border-box; height: var(--filter-height); min-height: 0; }
  #group-readings { flex: none; width: var(--filter-height); min-width: 0; }
  .event-filter[hidden] { display: none; }
  .filter-chip { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border: 1px solid var(--tl-line); border-radius: 999px;
    background: none; color: var(--tl-ink-dim); font: 600 12px/1.6 var(--tl-sans); cursor: pointer; }
  .filter-chip[aria-pressed="true"] { border-color: var(--kind, var(--tl-glow)); color: var(--tl-ink); }
  .filter-chip[data-kind="interview"] { --kind: var(--tl-sky); }
  .filter-chip[data-kind="reading"] { --kind: var(--tl-ink-faint); }
  .filter-chip[aria-pressed="false"] { opacity: .55; }
  .filter-count { color: var(--tl-ink-faint); font-weight: 400; }
.event-card, .kind-pill { --kind: var(--tl-glow); --kind-bg: color-mix(in srgb, var(--kind) 16%, transparent); }
:is(.event-card, .kind-pill)[data-kind="interview"] { --kind: var(--tl-sky); }
:is(.event-card, .kind-pill)[data-kind="reading"] { --kind: var(--tl-ink-faint); }
/* The line runs through the centre of every mark: each event draws its own stretch of it, from the one above to the one below, the
   first from its mark down and the last down to its mark, and none when it is the only one. Both are placed from the card's outer edge,
   past its 1px border. The mark stands level with the kind's pill: the card's middle while the card is one row, the pill's line once it
   wraps. */
/* Its own container: the cards are laid out for the width the list is given, which a column beside an open event narrows (see the
   editor's and the reader's two columns), not for the whole component's. */
/* Keep the controls above the scrollport and the sticky preview inside the full list. */
.event-scroll { min-height: 0; overflow: auto; overscroll-behavior-x: contain; }
.event-list { position: relative; --rail: 7px; --gap: 10px; display: grid; gap: var(--gap); margin: 0; padding: 0 0 0 24px; list-style: none; container-type: inline-size; }
.event-card[hidden] { display: none; }
.event-card { --dot-y: 50%; position: relative; border: 1px solid var(--tl-line); border-radius: 10px; background: var(--tl-ground); color: var(--tl-ink); }
.event-card::after { content: ""; position: absolute; left: calc(var(--rail) - 24px - 1px); top: calc(-1px - var(--gap) / 2);
  bottom: calc(-1px - var(--gap) / 2); width: 1px; transform: translateX(-50%); background: var(--tl-line); pointer-events: none; }
.event-card:first-child::after { top: calc(var(--dot-y) - 1px); }
.event-card:last-child::after { bottom: calc(100% - var(--dot-y) - 1px); }
.event-card:only-child::after { display: none; }
/* On the rail, in the colour of its kind: what kind of event it is, rather than a dot that says only that there is one. */
.event-mark { position: absolute; z-index: 1; left: calc(var(--rail) - 24px - 1px); top: calc(var(--dot-y) - 1px); display: grid; place-items: center;
  width: 22px; height: 22px; transform: translate(-50%, -50%); border-radius: 50%; background: var(--tl-disc); color: var(--kind);
  pointer-events: none; }
.event-mark svg { width: 14px; height: 14px; }
.event-card[data-open] > .event-mark { color: var(--tl-ink); }
/* A reading grouped under its observation: set in from the rail, on a branch that comes out of the observation's card, its mark on that
   branch. The rail goes on past it, to the next event in time. The branch runs from the card above (the observation, or the reading before)
   down to this mark, and on to the next reading's when there is one. */
.event-card[data-nested] { --nest: 28px; --branch: calc(-1px - var(--nest) / 2 - 3px); margin-left: var(--nest); }
.event-card[data-nested]::after { left: calc(var(--rail) - 24px - 1px - var(--nest)); }
.event-card[data-nested] > .event-mark { left: var(--branch); }
.event-card[data-nested]::before { content: ""; position: absolute; left: var(--branch); top: calc(-1px - var(--gap));
  bottom: calc(100% - var(--dot-y) - 1px); width: 1px; transform: translateX(-50%); background: var(--tl-line); pointer-events: none; }
.event-card[data-nested]:has(+ .event-card[data-nested])::before { bottom: -1px; }
.event-card[data-nested] .event-open::after { left: calc(-24px - 1px - var(--nest)); }
/* The rail ends at the last event in time that is not set under another: past it, beside what is grouped under that one, it led nowhere
   (Saint-Lô's interview under its only observation). Not where the column shows the marks alone: there those grouped stand on the rail, which goes on to
   them. */
@container not (max-width: 3rem) {
  .event-card:not([data-nested]):not(:has(~ .event-card:not([data-nested], [hidden])))::after { bottom: calc(100% - var(--dot-y) - 1px); }
  .event-card[data-nested]:not(:has(~ .event-card:not([data-nested], [hidden])))::after { display: none; }
}
/* A column made narrower than its cards (dicté 2026-11-21 : « afficher les icônes seulement »): the marks alone on the rail, one under
   the other, each opening its event by the title's hit area, which still covers it; the title said by its tooltip (see card). */
@container (max-width: 3rem) {
  .event-list { gap: 6px; }
  .event-card { min-height: 26px; border-color: transparent; background: none; overflow: visible; }
  .event-card[data-nested] { margin-left: 0; }
  .event-card[data-nested]::before { display: none; }
  .event-card[data-nested]::after { left: calc(var(--rail) - 24px - 1px); }
  .event-card[data-nested] > .event-mark { left: calc(var(--rail) - 24px - 1px); }
  .event-card > :not(.event-body, .event-mark), .event-body > :not(.event-main):not(:has(.event-open)), .event-heading > :not(.event-links), .event-links > :not(.event-open), .event-main > :not(.event-open) { display: none !important; }
  .event-heading, .event-links { font-size: 0 !important; }
  .event-body, .event-main { display: block !important; padding: 0 !important; margin: 0 !important; }
  .event-open { display: block; height: 26px; font-size: 0 !important; color: transparent; }
  .event-card[data-nested] .event-open::after { left: calc(-24px - 1px); }
}
/* What folds an observation's readings away or unfolds them: above the title's hit area, at the card's end. */
.event-fold { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 4px; justify-self: end; grid-column: -2 / -1;
  grid-row: 1; padding: 2px 8px; border: 1px solid var(--tl-line); border-radius: 999px; background: none; color: var(--tl-ink-dim);
  font: 600 12px/1.5 var(--tl-sans); cursor: pointer; }
.event-fold:hover { color: var(--tl-ink); border-color: var(--tl-ink-faint); }
.event-fold:focus-visible { outline: 2px solid var(--tl-sky); outline-offset: 2px; }
.event-fold svg { width: 12px; height: 12px; transition: transform .15s; }
.event-fold[aria-expanded="false"] svg { transform: rotate(-90deg); }
.event-body { display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; gap: 5px; min-width: 0; padding: 12px 14px; }
.event-heading { min-width: 0; display: flow-root; line-height: 1.65; }
.event-heading .kind-pill { display: inline-block; vertical-align: middle; }
.event-heading .event-fold { float: right; }
.kind-pill { grid-area: pill; justify-self: start; padding: 2px 10px; border-radius: 999px; background: var(--kind-bg); color: var(--tl-ink);
  font: 700 12px/1.5 var(--tl-sans); white-space: nowrap; }
.event-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
/* The title opens the event, and the whole card with it: its hit area is stretched over the card, and left over the rail beside it, the
   whole height of the card: the mark there is the card's too (see .event-list's padding, which the rail stands in). */
.event-open { min-height: 0; padding: 0; border: 0; background: none; color: var(--tl-ink); font: 600 15px/1.35 var(--tl-sans); text-align: left; cursor: pointer; }
.event-open::after { content: ""; position: absolute; inset: 0 0 0 calc(-24px - 1px); border-radius: 0 10px 10px 0; }
.event-open:hover:not(:disabled) { background: none; }
.event-open:focus-visible { outline: none; }
.event-card:has(.event-open:hover) { background: var(--tl-hover); }
.event-card:has(.event-open:focus-visible) { outline: 2px solid var(--tl-sky); outline-offset: 2px; }
.event-meta { font-size: 13px; color: var(--tl-ink-faint); overflow-wrap: anywhere; }
.event-links { display: inline-block; vertical-align: middle; max-width: 100%; overflow-wrap: anywhere; font-size: 13px; color: var(--tl-ink-dim); }
.event-links:empty { display: none; }
/* Open, it is lit: the card and what it opened below are the same thing seen twice. */
.event-card[data-open] { border-color: var(--kind); background: color-mix(in srgb, var(--kind) 8%, transparent); }
/* A renvoi to another event of the case: it opens it, so it looks like what it is. Above the hit area the title stretches over the whole
   card: otherwise the card swallows the click and opens itself, which is exactly not where the renvoi leads. */
.event-ref { position: relative; z-index: 1; padding: 0; border: 0; background: none; font: inherit; color: var(--tl-sky);
  text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
.event-ref:hover { color: var(--tl-ink); }
.event-ref:focus-visible { outline: 2px solid var(--tl-sky); outline-offset: 2px; border-radius: 3px; }
/* The card a renvoi is pointing at, while it is pointed at. */
.event-card.event-aimed { outline: 2px solid var(--tl-sky); outline-offset: -2px; background: var(--tl-hover); }
.event-preview { position: absolute; inset: 0 0 0 24px; z-index: 3; pointer-events: none; }
.event-preview > .event-card { position: sticky; top: 0; background: var(--tl-disc); box-shadow: 0 5px 16px #0003; }
.event-preview > .event-card::after { display: none; }
@container (max-width: 640px) {
  .event-card { --dot-y: 24px; }
}
`

  /** The `--tl-*` tokens from the editors' theme (see EditorTheme.TOKENS), for a `:host` rule placed after CSS. */
  static readonly EDITOR_TOKENS = `
  --tl-ink: var(--ink);
  --tl-ink-dim: var(--ink-dim);
  --tl-ink-faint: var(--ink-faint);
  --tl-line: var(--line-strong);
  --tl-ground: var(--ground);
  --tl-disc: var(--ground-raised);
  --tl-hover: var(--ground-sunken);
  --tl-sky: var(--sky);
  --tl-glow: var(--glow-solid);
  --tl-sans: var(--sans);
`

  private static readonly MARKS: Record<CaseEventKind, string> = { observation: Icons.WITNESS, reading: Icons.SUMMARY, interview: Icons.INTERVIEW }

  /**
   * The events in the order of time, with where each stood. A reading nobody dated came after the account it reads at least: it takes that
   * account's time, where undated it stood before every observation of the case (Braine-le-Comte's six readings, McMinnville's, Socorro's,
   * the Concorde's). At the same time an account comes before the readings of it; otherwise the order is the case's own.
   */
  static inTime<T>(items: readonly T[], order: CaseTimelineOrder<T>): { item: T, index: number }[] {
    const timeOf = (item: T): string => {
      const own = order.when(item)
      if (own !== "" || order.kind(item) !== "reading") return own
      return order.read(item).map(account => order.when(account)).find(when => when !== "") ?? ""
    }
    const reads = (item: T) => order.kind(item) === "reading" ? 1 : 0
    return items.map((item, index) => ({ item, index, when: timeOf(item) }))
      .sort((a, b) => a.when.localeCompare(b.when) || reads(a.item) - reads(b.item) || a.index - b.index)
      .map(({ item, index }) => ({ item, index }))
  }

  /**
   * The events of `ordered` (in the order of time, see inTime) with every reading moved under the observation whose data it replays — the
   * first it reads — after that observation's earlier readings: what each witness's account has been read as, together. A reading is made
   * from one observation's data, so it stands under that one only: McMinnville's readings, which compare the two photographs, are copies of
   * the first one's recording, and put under both they looked like two readings of different data. An interview goes under the observation
   * of the first witness it was held with (`read` gives them), once: put under each of several, it would look like several interviews.
   * Observations, and readings or interviews of nothing in the case, keep their place in time. `under` is the observation a moved event
   * stands under.
   */
  static grouped<T>(ordered: readonly { item: T, index: number }[], order: Pick<CaseTimelineOrder<T>, "kind" | "read">): { item: T, index: number, under?: T }[] {
    const accounts = new Set(ordered.filter(({ item }) => order.kind(item) === "observation").map(({ item }) => item))
    const underOf = new Map<T, T>()
    for (const { item } of ordered) {
      if (order.kind(item) !== "reading" && order.kind(item) !== "interview") continue
      const account = order.read(item).find(read => accounts.has(read))
      if (account !== undefined) underOf.set(item, account)
    }
    const result: { item: T, index: number, under?: T }[] = []
    for (const entry of ordered) {
      if (underOf.has(entry.item)) continue
      result.push(entry)
      if (!accounts.has(entry.item)) continue
      for (const reading of ordered) if (underOf.get(reading.item) === entry.item) result.push({ ...reading, under: entry.item })
    }
    return result
  }

  /** Where the choice of grouping readings is kept, in the browser alone: the same for the reader and the editor, a convenience which a page
   * without storage simply forgets. */
  private static readonly GROUPING_KEY = "rr0-case-group-readings"

  /** Whether readings were last asked to be grouped under their observations. */
  static groupingRemembered(): boolean {
    try {
      return localStorage.getItem(CaseTimeline.GROUPING_KEY) === "1"
    } catch {
      return false
    }
  }

  static rememberGrouping(grouping: boolean): void {
    try {
      localStorage.setItem(CaseTimeline.GROUPING_KEY, grouping ? "1" : "0")
    } catch {
      // Not kept: the next case opens in the order of time, which is no harm.
    }
  }

  /** The word a kind of event goes by, on its pill. */
  static kindLabel(kind: CaseEventKind, words: CaseTimelineWords): string {
    return { observation: words.kindObservation, reading: words.kindReading, interview: words.kindInterview }[kind]
  }

  /**
   * @param list The `<ol class="event-list">` the cards are drawn in.
   * @param choose Selects the card, passing modifier keys to the reader.
   * @param follow What a renvoi to another event does: opens it.
   * @param fold What an observation's fold does to the readings grouped under it (see CaseTimelineCard.readings).
   */
  constructor(private readonly list: HTMLElement, private readonly choose: (at: number, event?: MouseEvent) => void,
              private readonly follow: (at: number) => void = choose,
              private readonly fold?: (at: number) => void) {
  }

  /** A redraw can replace the timeline instance while retaining the same list. */
  private static readonly clearAim = new WeakMap<HTMLElement, () => void>()

  private highlight(link: HTMLAnchorElement, at: number): void {
    CaseTimeline.clearAim.get(this.list)?.()
    const card = this.list.querySelector<HTMLElement>(':scope > .event-card[data-at="' + at + '"]')
    if (!card || card.hidden) return
    card.classList.add("event-aimed")
    let preview: HTMLElement | undefined
    let observer: IntersectionObserver | undefined
    const clear = () => {
      observer?.disconnect()
      preview?.remove()
      card.classList.remove("event-aimed")
      CaseTimeline.clearAim.delete(this.list)
      link.removeEventListener("mouseleave", clear)
      link.removeEventListener("blur", clear)
      link.removeEventListener("click", clear)
    }
    CaseTimeline.clearAim.set(this.list, clear)
    link.addEventListener("mouseleave", clear)
    link.addEventListener("blur", clear)
    link.addEventListener("click", clear)
    if (typeof IntersectionObserver === "undefined") return
    // Observe only while pointing at a reference. The viewport includes clipping by the scrolling column.
    observer = new IntersectionObserver(([entry]) => {
      if (CaseTimeline.clearAim.get(this.list) !== clear) return
      if (!link.isConnected || !card.isConnected || card.hidden) return clear()
      if (entry.intersectionRatio >= 0.99) {
        preview?.remove()
        preview = undefined
      } else if (!preview && entry.boundingClientRect.height > 0) {
        preview = document.createElement("li")
        preview.className = "event-preview"
        preview.inert = true
        preview.setAttribute("aria-hidden", "true")
        const copy = document.createElement("div")
        copy.className = "event-card event-aimed"
        copy.dataset.kind = card.dataset.kind
        const body = card.querySelector(".event-body")!.cloneNode(true) as HTMLElement
        body.querySelectorAll(".event-tools, .event-fold, .findings").forEach(tool => tool.remove())
        copy.append(body)
        preview.append(copy)
        this.list.append(preview)
      }
    }, { threshold: 0.99 })
    observer.observe(card)
  }

  /** What the host's search field holds (see search). */
  private query = ""

  /** Draws `cards` in the list, each dressed by `dress` once drawn, when the host has something of its own to add to it. */
  render(cards: readonly CaseTimelineCard[], words: CaseTimelineWords, dress?: (card: CaseTimelineCard, parts: CaseTimelineParts) => void): void {
    CaseTimeline.clearAim.get(this.list)?.()
    this.list.replaceChildren(...cards.map(card => {
      const parts = this.card(card, words)
      dress?.(card, parts)
      return parts.card
    }))
    this.applySearch()
  }

  /**
   * Keeps in view only the cards that hold every word of `query`, wherever on the card: its kind, its title, its date, what it names, who
   * made it. Neither case nor accents count: "lanterne" finds "Lanternes célestes", "temoin 3" finds "Témoin 3". Kept for the cards drawn
   * next. Returns how many are left in view.
   */
  search(query: string): number {
    CaseTimeline.clearAim.get(this.list)?.()
    this.query = query
    return this.applySearch()
  }

  private applySearch(): number {
    const words = CaseTimeline.plain(this.query).split(/\s+/).filter(word => word !== "")
    let shown = 0
    for (const card of this.list.querySelectorAll<HTMLElement>(":scope > .event-card")) {
      const said = CaseTimeline.plain(`${card.textContent ?? ""} ${card.querySelector<HTMLElement>(".event-open")?.title ?? ""}`)
      const kept = words.every(word => said.includes(word))
      card.hidden = !kept
      if (kept) shown++
    }
    return shown
  }

  /** Lower case and without accents, for a search that does not ask the reader to type them. */
  private static plain(text: string): string {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  }

  private card(card: CaseTimelineCard, words: CaseTimelineWords): CaseTimelineParts {
    const item = document.createElement("li")
    item.className = "event-card"
    item.dataset.kind = card.kind
    item.dataset.at = String(card.at)
    if (card.open) item.dataset.open = ""
    if (card.nested) item.dataset.nested = ""
    const pill = document.createElement("span")
    pill.className = "kind-pill"
    pill.dataset.kind = card.kind
    pill.textContent = CaseTimeline.kindLabel(card.kind, words)
    const main = document.createElement("div")
    main.className = "event-main"
    // The title is what opens it: a button, so that the keyboard opens it as the pointer does (see .event-open).
    const title = document.createElement("button")
    title.type = "button"
    title.className = "event-open"
    title.textContent = card.title
    // What the event is, said again by its tooltip: all there is of it where the column is its marks alone (see the compact @container).
    title.title = [card.title || words.openEvent, card.id].filter(Boolean).join(" · ")
    if (words.selectionHint) {
      title.title += "\n" + words.selectionHint
      title.setAttribute("aria-description", words.selectionHint)
      title.setAttribute("aria-pressed", String(!!card.open))
      title.addEventListener("mousedown", event => {
        if (event.shiftKey) event.preventDefault()
      })
      // macOS can send a context menu instead of a click for Control + primary click.
      title.addEventListener("contextmenu", event => {
        if (!event.ctrlKey) return
        event.preventDefault()
        this.choose(card.at, event)
      })
    }
    title.addEventListener("click", event => this.choose(card.at, event))
    main.append(title)
    const links = document.createElement("span")
    links.className = "event-links"
    // When the witness's name is also the title, use the title button in the byline itself.
    const inline = card.kind === "observation" && !!card.by && card.by === card.title
    if (inline) {
      links.append(words.byAuthor + " ", title)
      if (card.links) links.append(" · ", ...this.said({ ...card, by: undefined }, words))
    } else links.append(...this.said(card, words))
    if (card.meta || card.kind === "reading") {
      const date = document.createElement("span")
      date.className = "event-meta"
      const prefix = /^\d{4}-\d{2}-\d{2}/.test(card.meta) ? words.onDate + " "
        : card.kind === "reading" && /^\d{4}(-\d{2})?$/.test(card.meta) ? words.inYear + " "
        : links.hasChildNodes() ? "· " : ""
      date.textContent = prefix + (card.meta || words.readingUndated)
      if (links.hasChildNodes()) links.append(" ")
      links.append(date)
    }
    const heading = document.createElement("div")
    heading.className = "event-heading"
    heading.append(pill, " ", links)
    const body = document.createElement("div")
    body.className = "event-body"
    body.append(heading)
    if (!inline) body.append(main)
    if (card.readings && card.readings.count > 0 && this.fold) {
      const fold = document.createElement("button")
      fold.type = "button"
      fold.className = "event-fold"
      fold.setAttribute("aria-expanded", String(!card.readings.folded))
      fold.title = (card.readings.folded ? words.unfoldReadings : words.foldReadings) ?? ""
      fold.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>`
      fold.append(String(card.readings.count))
      fold.addEventListener("click", () => this.fold!(card.at))
      heading.prepend(fold)
    }
    // On the rail, in the card's own colour: what kind of event it is. Said twice, here and on the pill, as a word and as a picture.
    const mark = document.createElement("span")
    mark.className = "event-mark"
    mark.innerHTML = CaseTimeline.MARKS[card.kind]
    mark.setAttribute("aria-hidden", "true")
    item.append(body, mark)
    return { card: item, body, links }
  }

  /** What a card says of the others and of its authors, as a sentence: "Interpretation of X, Y and Z by W". */
  private said(card: CaseTimelineCard, words: CaseTimelineWords): (string | Node)[] {
    const said: (string | Node)[] = []
    const to = card.links?.to ?? []
    if (card.links && to.length > 0) {
      const refs = to.map(other => this.renvoi(other.at, other.title, words))
      said.push(`${card.links.heading} `, ...refs.flatMap((ref, rank) =>
        rank === 0 ? [ref] : [document.createTextNode(rank === refs.length - 1 ? ` ${words.linkAnd} ` : ", "), ref]))
    }
    if (card.by) said.push(`${said.length > 0 ? " " : ""}${card.kind === "reading" ? words.readingBy : words.byAuthor} ${card.by}`)
    return said
  }

  /**
   * A renvoi to the event at `at`: a reference the reader can only read is one they have to go and find. A link, not a button: a button is a
   * box, which a long title wraps inside of, centred under "Reading of" instead of running on after it.
   */
  private renvoi(at: number, label: string, words: CaseTimelineWords): HTMLAnchorElement {
    const link = document.createElement("a")
    link.href = "#"
    link.className = "event-ref"
    link.textContent = label
    link.title = words.openEvent
    link.addEventListener("click", event => {
      event.preventDefault()
      this.follow(at)
    })
    link.addEventListener("mouseenter", () => this.highlight(link, at))
    link.addEventListener("focus", () => this.highlight(link, at))
    return link
  }
}

/** The kind chips belong to the list, independently of the recordings currently open. */
export class CaseKindFilter {
  private readonly kindsShown = new Set<CaseEventKind>()

  constructor() {
    this.reset()
  }

  reset(): void {
    this.kindsShown.add("observation").add("reading").add("interview")
  }

  has(kind: CaseEventKind): boolean {
    return this.kindsShown.has(kind)
  }

  render(row: HTMLElement, kinds: CaseEventKind[], m: { kindObservations: string, kindReadings: string, kindInterviews: string }, redraw: () => void): void {
    const counted = (["observation", "reading", "interview"] as const)
      .map(kind => ({ kind, count: kinds.filter(value => value === kind).length }))
      .filter(({ count }) => count > 0)
    // Nothing to filter when the case holds one kind only.
    row.hidden = counted.length < 2
    if (!counted.some(({ kind }) => this.kindsShown.has(kind))) this.reset()
    if (row.hidden) {
      row.replaceChildren()
      return
    }
    row.replaceChildren(...counted.map(({ kind, count }) => {
      const shown = this.kindsShown.has(kind)
      const chip = document.createElement("button")
      chip.type = "button"
      chip.className = "filter-chip"
      chip.dataset.kind = kind
      chip.setAttribute("aria-pressed", String(shown))
      const label = document.createElement("span")
      label.textContent = { observation: m.kindObservations, reading: m.kindReadings, interview: m.kindInterviews }[kind]
      const many = document.createElement("span")
      many.className = "filter-count"
      many.textContent = String(count)
      chip.append(label, many)
      chip.addEventListener("click", () => {
        // Read from the set and not from what this chip was drawn with: the list is drawn again whenever the case or its words change,
        // and a chip left over from an earlier drawing would toggle the wrong way.
        const on = this.kindsShown.has(kind)
        // The last kind the case HOLDS cannot be turned off: an empty list says nothing about the case. Counting the set itself would be
        // wrong, since it carries kinds this case has none of.
        if (on && !counted.some(other => other.kind !== kind && this.kindsShown.has(other.kind))) return
        if (on) this.kindsShown.delete(kind)
        else this.kindsShown.add(kind)
        redraw()
        row.querySelector<HTMLButtonElement>(`[data-kind="${kind}"]`)?.focus({ preventScroll: true })
      })
      return chip
    }))
  }
}
