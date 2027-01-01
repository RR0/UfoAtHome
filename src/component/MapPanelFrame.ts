/** An edge or a corner of the map, by the sides it moves. */
export type MapPanelEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"

/** Where the map stands over the picture, in fractions of it, so that it keeps its place and its share of it in fullscreen. */
interface MapPanelPlace {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Where the map of the witness stands over the picture and how big it is there, once a reader has said so: resized by its edges, moved, and
 * laid over the whole picture and back. Until then the style sheet places it, and the player keeps it clear of the phenomenon
 * (see UfoElement.keepObserverMapClear).
 */
export class MapPanelFrame {
  static readonly EDGES: readonly MapPanelEdge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"]

  /** Smaller, its marks cover it. CSS pixels. */
  static readonly MIN_PX = 110

  static readonly CSS = `
.observer-map-panel.placed { box-sizing: border-box; right: auto; aspect-ratio: auto; }
.observer-map-panel.maximized { border-width: 0; border-radius: 0; }
.map-edge { position: absolute; touch-action: none; --grip: 6px; --corner: 12px; }
.map-edge:is([data-edge="n"], [data-edge="s"]) { left: 0; right: 0; height: var(--grip); cursor: ns-resize; }
.map-edge:is([data-edge="e"], [data-edge="w"]) { top: 0; bottom: 0; width: var(--grip); cursor: ew-resize; }
.map-edge:is([data-edge="ne"], [data-edge="nw"], [data-edge="se"], [data-edge="sw"]) { width: var(--corner); height: var(--corner); }
.map-edge:is([data-edge="ne"], [data-edge="sw"]) { cursor: nesw-resize; }
.map-edge:is([data-edge="nw"], [data-edge="se"]) { cursor: nwse-resize; }
.map-edge[data-edge*="n"] { top: 0; }
.map-edge[data-edge*="s"] { bottom: 0; }
.map-edge[data-edge*="e"] { right: 0; }
.map-edge[data-edge*="w"] { left: 0; }
/* A finger needs more, but the north mark is pressed in the corner it stands in. */
@media (pointer: coarse) {
  .map-edge { --grip: 12px; --corner: 20px; }
  .map-edge[data-edge="ne"] { --corner: 10px; }
}
.maximized .map-edge { display: none; }
/* Under the recording's title, which is laid over the whole picture. */
.maximized :is(.map-zoom, .map-backdrop) { top: 48px; }
`

  private place?: MapPanelPlace
  private maximizedNow = false

  /**
   * @param panel The map, laid in the picture's own frame.
   * @param changed Told at every step of a change of place or size.
   * @param settled Told once the hand has let go, or at once when there was none to wait for.
   */
  constructor(private readonly panel: HTMLElement, private readonly changed: () => void, private readonly settled: () => void) {
    // Under the map's own buttons, which are pressed in its corners too.
    const first = panel.querySelector(".map-zoom")
    for (const edge of MapPanelFrame.EDGES) {
      const grip = document.createElement("div")
      grip.className = "map-edge"
      grip.dataset.edge = edge
      grip.addEventListener("pointerdown", event => this.startResizing(event, grip, edge))
      panel.insertBefore(grip, first)
    }
  }

  /** Whether the reader has said where it stands: it is theirs then, and no longer steps aside. */
  get placed(): boolean {
    return this.place !== undefined || this.maximizedNow
  }

  get maximized(): boolean {
    return this.maximizedNow
  }

  /** Lays it over the whole picture, or puts it back where and as big as it was. */
  toggleMaximized(): void {
    this.maximizedNow = !this.maximizedNow
    this.apply()
    this.settled()
  }

  /** Moves it by CSS pixels, never out of the picture. */
  moveBy(dx: number, dy: number): void {
    const frame = this.frameRect
    if (this.maximizedNow || !frame) return
    const { left, top, width, height } = this.current(frame)
    this.place = {
      left: MapPanelFrame.within(left + dx / frame.width, 0, 1 - width),
      top: MapPanelFrame.within(top + dy / frame.height, 0, 1 - height),
      width, height
    }
    this.apply()
  }

  private startResizing(event: PointerEvent, grip: HTMLElement, edge: MapPanelEdge): void {
    const frame = this.frameRect
    if (event.button !== 0 || this.maximizedNow || !frame) return
    event.preventDefault()
    event.stopPropagation()
    const from = this.current(frame)
    grip.setPointerCapture?.(event.pointerId)
    const move = (moved: PointerEvent) => {
      if (moved.pointerId !== event.pointerId) return
      this.place = MapPanelFrame.resized(from, edge, (moved.clientX - event.clientX) / frame.width, (moved.clientY - event.clientY) / frame.height,
        MapPanelFrame.MIN_PX / frame.width, MapPanelFrame.MIN_PX / frame.height)
      this.apply()
    }
    const end = (ended: PointerEvent) => {
      if (ended.pointerId !== event.pointerId) return
      grip.removeEventListener("pointermove", move)
      grip.removeEventListener("pointerup", end)
      grip.removeEventListener("pointercancel", end)
      this.settled()
    }
    grip.addEventListener("pointermove", move)
    grip.addEventListener("pointerup", end)
    grip.addEventListener("pointercancel", end)
  }

  /** `from` with the sides `edge` names moved, the others staying where they are, within the picture and no smaller than the least. */
  private static resized(from: MapPanelPlace, edge: MapPanelEdge, dx: number, dy: number, minWidth: number, minHeight: number): MapPanelPlace {
    let [left, top, right, bottom] = [from.left, from.top, from.left + from.width, from.top + from.height]
    if (edge.includes("w")) left = MapPanelFrame.within(left + dx, 0, right - minWidth)
    if (edge.includes("e")) right = MapPanelFrame.within(right + dx, left + minWidth, 1)
    if (edge.includes("n")) top = MapPanelFrame.within(top + dy, 0, bottom - minHeight)
    if (edge.includes("s")) bottom = MapPanelFrame.within(bottom + dy, top + minHeight, 1)
    return { left, top, width: right - left, height: bottom - top }
  }

  private static within(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
  }

  private get frameRect(): DOMRect | undefined {
    const rect = this.panel.parentElement?.getBoundingClientRect()
    return rect && rect.width > 0 && rect.height > 0 ? rect : undefined
  }

  /** Where it stands now, whoever placed it. */
  private current(frame: DOMRect): MapPanelPlace {
    if (this.place) return this.place
    const rect = this.panel.getBoundingClientRect()
    return { left: (rect.left - frame.left) / frame.width, top: (rect.top - frame.top) / frame.height, width: rect.width / frame.width, height: rect.height / frame.height }
  }

  private apply(): void {
    const place = this.maximizedNow ? { left: 0, top: 0, width: 1, height: 1 } : this.place
    this.panel.classList.toggle("placed", place !== undefined)
    this.panel.classList.toggle("maximized", this.maximizedNow)
    for (const side of ["left", "top", "width", "height"] as const) this.panel.style[side] = place ? `${place[side] * 100}%` : ""
    this.changed()
  }
}
