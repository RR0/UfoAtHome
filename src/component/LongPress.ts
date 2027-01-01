/**
 * A finger held still on something, for what a right click asks there: Safari on a phone sends no `contextmenu` for it.
 *
 * It is armed only where there is something to ask about, so that a touch anywhere else scrolls, turns the view or plays as before. Once it has
 * been answered, the rest of that touch belongs to it: neither the finger's last moves nor its lifting do anything to what is under it.
 */
export class LongPress<T> {
  /** As long as a phone's own long press. */
  static readonly HOLD_MS = 500
  /** How far a finger held still wanders, in CSS pixels. */
  static readonly STILL_PX = 10

  private press?: { pointerId: number, x: number, y: number, timer: number }
  /** Whether the touch in progress, or the one just lifted, was answered. */
  private answered = false

  /**
   * @param element What is touched.
   * @param targetAt What there is to ask about under the finger, if anything.
   * @param open Answers the press, where the finger came down; false when nobody did, and the touch goes on as any other.
   */
  constructor(
    private readonly element: HTMLElement,
    private readonly targetAt: (event: PointerEvent) => T | undefined,
    private readonly open: (event: PointerEvent, target: T) => boolean
  ) {
    element.addEventListener("pointerdown", this.onDown, true)
    element.addEventListener("pointermove", this.onMove, true)
    element.addEventListener("pointerup", this.disarm, true)
    element.addEventListener("pointercancel", this.disarm, true)
    element.addEventListener("click", this.onClick, true)
    element.addEventListener("contextmenu", this.onContextMenu, true)
  }

  private readonly onDown = (event: PointerEvent): void => {
    const alone = !this.press
    this.disarm()
    if (event.pointerType !== "touch") {
      this.answered = false
      return
    }
    // A second finger is a pinch, not a press.
    if (!alone || !event.isPrimary) return
    this.answered = false
    const target = this.targetAt(event)
    if (target === undefined) return
    const timer = window.setTimeout(() => {
      this.press = undefined
      this.answered = this.open(event, target)
    }, LongPress.HOLD_MS)
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, timer }
    this.element.addEventListener("touchmove", this.refuse, { passive: false })
    this.element.addEventListener("touchend", this.onTouchEnd, { passive: false })
    this.element.addEventListener("touchcancel", this.onTouchEnd)
  }

  private readonly onMove = (event: PointerEvent): void => {
    if (this.answered && event.pointerType === "touch") {
      event.stopImmediatePropagation()
      return
    }
    const press = this.press
    if (press && press.pointerId === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > LongPress.STILL_PX) this.disarm()
  }

  private readonly disarm = (): void => {
    if (this.press) window.clearTimeout(this.press.timer)
    this.press = undefined
  }

  /** The page would scroll under the menu, which closes it. */
  private readonly refuse = (event: TouchEvent): void => {
    if (this.answered && event.cancelable) event.preventDefault()
  }

  /** A touch whose end is refused is not a click either. */
  private readonly onTouchEnd = (event: TouchEvent): void => {
    this.refuse(event)
    this.element.removeEventListener("touchmove", this.refuse)
    this.element.removeEventListener("touchend", this.onTouchEnd)
    this.element.removeEventListener("touchcancel", this.onTouchEnd)
  }

  /** For a browser that clicks all the same. */
  private readonly onClick = (event: MouseEvent): void => {
    if (!this.answered) return
    this.answered = false
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  /** Android does send one for a long press: whichever of the two comes first answers it, alone. */
  private readonly onContextMenu = (event: MouseEvent): void => {
    this.disarm()
    if (!this.answered) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
}
