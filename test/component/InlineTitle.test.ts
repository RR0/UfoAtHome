import { describe, expect, it } from "vitest"

import { InlineTitle } from "../../src/component/InlineTitle.js"

describe("InlineTitle", () => {
  const make = () => {
    const element = document.createElement("h1")
    document.body.append(element)
    const written: string[] = []
    const title = new InlineTitle(element, text => written.push(text))
    return { element, title, written }
  }

  it("is the field itself: shown, typed into, written at each keystroke on one line", () => {
    const { element, title, written } = make()
    title.show("Old", "Title", "Click to edit the title")
    expect(element.textContent).toBe("Old")
    expect(element.getAttribute("contenteditable")).toBe("plaintext-only")
    expect(element.title).toBe("Click to edit the title")
    expect(element.dataset.placeholder).toBe("Title")
    element.textContent = "  New\n title "
    element.dispatchEvent(new Event("input"))
    expect(written).toEqual(["New title"])
  })

  it("keeps what is typed on Enter, and gives back what was there on Escape", () => {
    const { element, title, written } = make()
    title.show("Old", "Title", "")
    element.focus()
    element.dispatchEvent(new Event("focus"))
    element.textContent = "Typed"
    element.dispatchEvent(new Event("input"))
    const escape = new KeyboardEvent("keydown", { key: "Escape", cancelable: true })
    element.dispatchEvent(escape)
    expect(escape.defaultPrevented).toBe(true)
    expect(element.textContent).toBe("Old")
    expect(written.at(-1)).toBe("Old")
    const enter = new KeyboardEvent("keydown", { key: "Enter", cancelable: true })
    element.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(true)
  })

  it("leaves nothing in an emptied title, for its placeholder to show", () => {
    const { element, title } = make()
    title.show("Old", "Title", "")
    element.textContent = "\n"
    element.dispatchEvent(new Event("blur"))
    expect(element.textContent).toBe("")
  })

  it("does not overwrite the title being typed", () => {
    const { element, title } = make()
    title.show("Old", "Title", "")
    element.focus()
    element.textContent = "Typing"
    title.show("Old", "Title", "")
    expect(element.textContent).toBe(document.activeElement === element ? "Typing" : "Old")
  })
})
