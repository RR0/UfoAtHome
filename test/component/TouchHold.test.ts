import { describe, expect, it } from "vitest"
import { TouchHold } from "../../src/component/TouchHold.js"

describe("TouchHold", () => {
  const drag = (element: HTMLElement, cancelable = true): Event => {
    const event = new Event("touchmove", { bubbles: true, cancelable })
    element.dispatchEvent(event)
    return event
  }

  it("keeps a finger's drag from scrolling the page, until released", () => {
    const element = document.createElement("canvas")
    element.style.touchAction = "pan-y"
    const hold = new TouchHold(element)
    expect(drag(element).defaultPrevented).toBe(false)
    hold.hold()
    hold.hold()
    expect(element.style.touchAction).toBe("none")
    expect(drag(element).defaultPrevented).toBe(true)
    hold.release()
    expect(element.style.touchAction).toBe("pan-y")
    expect(drag(element).defaultPrevented).toBe(false)
  })

  it("leaves a tap alone, so that it is still a click", () => {
    const element = document.createElement("canvas")
    new TouchHold(element).hold()
    const start = new Event("touchstart", { cancelable: true })
    element.dispatchEvent(start)
    expect(start.defaultPrevented).toBe(false)
  })
})
