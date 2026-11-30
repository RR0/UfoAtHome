import { describe, expect, it } from "vitest"
import { CompactTabs } from "../../src/component/CompactTabs.js"

describe("CompactTabs", () => {
  /** A strip whose width needed is `needed(classes)`, in a room of `room`: jsdom lays nothing out. */
  const strip = (room: number, needed: (classes: DOMTokenList) => number) => {
    const element = document.createElement("div")
    Object.defineProperty(element, "clientWidth", { get: () => room })
    Object.defineProperty(element, "scrollWidth", { get: () => needed(element.classList) })
    return element
  }
  const widths = (classes: DOMTokenList) => classes.contains("bare") ? 80 : classes.contains("compact") ? 200 : 320

  it("shows the names where they fit, the pictograms but the open tab's where they do not, and the pictograms alone where even that does not", () => {
    const wide = strip(400, widths)
    CompactTabs.watch(wide)
    expect([...wide.classList]).toEqual(["compact-tabs"])
    const narrow = strip(260, widths)
    CompactTabs.fit(narrow)
    expect(narrow.classList.contains("compact")).toBe(true)
    expect(narrow.classList.contains("bare")).toBe(false)
    const narrowest = strip(150, widths)
    CompactTabs.fit(narrowest)
    expect(narrowest.classList.contains("bare")).toBe(true)
    // Grown again, it gets its names back: measured with them shown.
    const growing = { room: 150 }
    const resized = document.createElement("div")
    Object.defineProperty(resized, "clientWidth", { get: () => growing.room })
    Object.defineProperty(resized, "scrollWidth", { get: () => widths(resized.classList) })
    CompactTabs.fit(resized)
    growing.room = 400
    CompactTabs.fit(resized)
    expect(resized.classList.contains("compact")).toBe(false)
    expect(resized.classList.contains("bare")).toBe(false)
    expect(resized.classList.contains("measuring")).toBe(false)
  })
})
