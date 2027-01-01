import { beforeEach, describe, expect, it, vi } from "vitest"
import { MapPanelFrame } from "../../src/component/MapPanelFrame.js"

describe("MapPanelFrame", () => {
  let panel: HTMLElement
  let frame: MapPanelFrame
  const settled = vi.fn()

  const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect
  const place = () => ["left", "top", "width", "height"].map(side => Number.parseFloat(panel.style.getPropertyValue(side)))
  const drag = (edge: string, dx: number, dy: number) => {
    const grip = panel.querySelector(`[data-edge="${edge}"]`)!
    for (const [type, x, y] of [["pointerdown", 0, 0], ["pointermove", dx, dy], ["pointerup", dx, dy]] as const) {
      grip.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, button: 0 }))
    }
  }

  beforeEach(() => {
    settled.mockClear()
    const picture = document.createElement("div")
    picture.getBoundingClientRect = () => rect(100, 50, 1000, 500)
    panel = document.createElement("div")
    // In the picture's top right corner, 200 pixels across.
    panel.getBoundingClientRect = () => rect(890, 60, 200, 200)
    picture.append(panel)
    frame = new MapPanelFrame(panel, () => {}, settled)
  })

  it("is the style sheet's until a reader takes hold of it, then moves with the hand without leaving the picture", () => {
    expect(frame.placed).toBe(false)
    frame.moveBy(-190, 90)
    expect(frame.placed).toBe(true)
    expect(place()).toEqual([60, 20, 20, 40].map(value => expect.closeTo(value, 6)))
    frame.moveBy(-5000, 5000)
    expect(place()).toEqual([0, 60, 20, 40].map(value => expect.closeTo(value, 6)))
  })

  it("is resized by the side dragged alone, or by both of a corner, neither past the picture nor too small to read", () => {
    drag("w", -100, 30)
    expect(place()).toEqual([69, 2, 30, 40].map(value => expect.closeTo(value, 6)))
    expect(settled).toHaveBeenCalledOnce()
    drag("se", 500, 50)
    expect(place()).toEqual([69, 2, 31, 50].map(value => expect.closeTo(value, 6)))
    drag("nw", 5000, 5000)
    expect(place()[2]).toBeCloseTo(MapPanelFrame.MIN_PX / 10, 6)
    expect(place()[3]).toBeCloseTo(MapPanelFrame.MIN_PX / 5, 6)
  })

  it("covers the whole picture, and comes back where and as it was", () => {
    frame.toggleMaximized()
    expect(place()).toEqual([0, 0, 100, 100])
    // Nowhere to move it to.
    frame.moveBy(20, 20)
    expect(place()).toEqual([0, 0, 100, 100])
    frame.toggleMaximized()
    expect(frame.placed).toBe(false)
    expect(panel.style.width).toBe("")
    frame.moveBy(-190, 90)
    frame.toggleMaximized()
    frame.toggleMaximized()
    expect(place()).toEqual([60, 20, 20, 40].map(value => expect.closeTo(value, 6)))
  })
})
