import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LongPress } from "../../src/component/LongPress.js"

/** jsdom has no PointerEvent. */
class Pointer extends MouseEvent {
  readonly pointerId: number
  readonly pointerType: string
  readonly isPrimary: boolean

  constructor(type: string, init: PointerEventInit) {
    super(type, init)
    this.pointerId = init.pointerId!
    this.pointerType = init.pointerType!
    this.isPrimary = init.isPrimary!
  }
}

describe("LongPress", () => {
  let element: HTMLElement
  let open: ReturnType<typeof vi.fn>
  let clicked: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    element = document.createElement("canvas")
    open = vi.fn(() => true)
    clicked = vi.fn()
    // Jane stands in the left half.
    new LongPress(element, event => event.clientX < 50 ? "jane" : undefined, open as (event: PointerEvent, target: string) => boolean)
    element.addEventListener("click", clicked as () => void)
  })
  afterEach(() => { vi.useRealTimers() })

  const pointer = (type: string, clientX: number, init: PointerEventInit = {}) =>
    element.dispatchEvent(new Pointer(type, { pointerId: 1, pointerType: "touch", isPrimary: true, clientX, clientY: 10, cancelable: true, ...init }))
  const send = (type: string) => {
    const event = new Event(type, { cancelable: true })
    element.dispatchEvent(event)
    return event
  }

  it("answers a finger held still on someone, and keeps the rest of that touch from what is under it", () => {
    pointer("pointerdown", 20)
    pointer("pointermove", 24)
    vi.advanceTimersByTime(LongPress.HOLD_MS - 1)
    expect(open).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(open).toHaveBeenCalledTimes(1)
    expect(open.mock.calls[0][1]).toBe("jane")
    expect(send("touchmove").defaultPrevented).toBe(true)
    pointer("pointerup", 24)
    expect(send("touchend").defaultPrevented).toBe(true)
    send("click")
    expect(clicked).not.toHaveBeenCalled()
    // The next tap is a tap again.
    pointer("pointerdown", 20)
    pointer("pointerup", 20)
    expect(send("touchend").defaultPrevented).toBe(false)
    send("click")
    expect(clicked).toHaveBeenCalledTimes(1)
  })

  it.each([
    ["a tap", () => pointer("pointerup", 20)],
    ["a drag", () => pointer("pointermove", 20 + LongPress.STILL_PX + 1)],
    ["a scroll the browser took", () => pointer("pointercancel", 20)],
    ["a pinch", () => pointer("pointerdown", 30, { pointerId: 2, isPrimary: false })]
  ])("leaves %s alone", (_, then) => {
    pointer("pointerdown", 20)
    then()
    vi.advanceTimersByTime(LongPress.HOLD_MS * 2)
    expect(open).not.toHaveBeenCalled()
    expect(send("touchmove").defaultPrevented).toBe(false)
  })

  it("leaves a mouse, and a finger on nobody, alone", () => {
    pointer("pointerdown", 20, { pointerType: "mouse" })
    vi.advanceTimersByTime(LongPress.HOLD_MS)
    pointer("pointerdown", 80)
    vi.advanceTimersByTime(LongPress.HOLD_MS)
    expect(open).not.toHaveBeenCalled()
  })

  it("is answered once where the browser sends its own contextmenu too, whichever comes first", () => {
    const menu = vi.fn()
    element.addEventListener("contextmenu", menu)
    pointer("pointerdown", 20)
    send("contextmenu")
    vi.advanceTimersByTime(LongPress.HOLD_MS)
    expect(menu).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
    pointer("pointerup", 20)
    pointer("pointerdown", 20)
    vi.advanceTimersByTime(LongPress.HOLD_MS)
    expect(send("contextmenu").defaultPrevented).toBe(true)
    expect(open).toHaveBeenCalledTimes(1)
    expect(menu).toHaveBeenCalledTimes(1)
  })
})
