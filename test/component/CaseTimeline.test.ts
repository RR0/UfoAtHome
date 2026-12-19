import { describe, expect, it, vi } from "vitest"
import { CaseTimeline, type CaseEventKind } from "../../src/component/CaseTimeline.js"

interface Item {
  id: string
  kind: CaseEventKind
  when: string
  reads?: string
}

const words = { kindObservation: "Observation", kindReading: "Reading", kindInterview: "Interview", openEvent: "Open", linkAnd: "and", byAuthor: "by", readingBy: "by", onDate: "on", inYear: "in", readingUndated: "date not provided" }

describe("CaseTimeline", () => {
  it("puts an undated reading after the account it reads, and an account before its readings at the same time", () => {
    const items: Item[] = [
      { id: "undated reading of b", kind: "reading", when: "", reads: "b" },
      { id: "b", kind: "observation", when: "1990-02" },
      { id: "a", kind: "observation", when: "1990-01" },
      { id: "dated reading of a", kind: "reading", when: "1990-01" },
      { id: "interview", kind: "interview", when: "1990-03" }
    ]
    const byId = new Map(items.map(item => [item.id, item]))
    const sorted = CaseTimeline.inTime(items, {
      when: item => item.when, kind: item => item.kind, read: item => item.reads ? [byId.get(item.reads)!] : []
    })
    expect(sorted.map(({ item }) => item.id)).toEqual(["a", "dated reading of a", "b", "undated reading of b", "interview"])
    expect(sorted.map(({ index }) => index)).toEqual([2, 3, 1, 0, 4])
  })

  it("sets each reading under the observation it replays, the first it reads, after that observation's earlier readings", () => {
    const items: Item[] = [
      { id: "a", kind: "observation", when: "1990-01" },
      { id: "b", kind: "observation", when: "1990-02" },
      { id: "reading of a", kind: "reading", when: "1990-03", reads: "a" },
      { id: "interview", kind: "interview", when: "1990-04" },
      { id: "later reading of a", kind: "reading", when: "2000", reads: "a" },
      { id: "reading of b", kind: "reading", when: "2001", reads: "b" },
      { id: "reading of nothing", kind: "reading", when: "2002" },
      { id: "reading of both", kind: "reading", when: "2003", reads: "a b" }
    ]
    const byId = new Map(items.map(item => [item.id, item]))
    const grouped = CaseTimeline.grouped(items.map((item, index) => ({ item, index })), {
      kind: item => item.kind, read: item => item.reads ? item.reads.split(" ").map(id => byId.get(id)!) : []
    })
    expect(grouped.map(({ item }) => item.id)).toEqual(["a", "reading of a", "later reading of a", "reading of both", "b", "reading of b",
      "interview", "reading of nothing"])
    expect(grouped.map(({ under }) => under?.id)).toEqual([undefined, "a", "a", "a", undefined, "b", undefined, undefined])
  })

  it("sets an interview under the observation of the first witness it was held with, once, and one with nobody of the case in its time", () => {
    const items: Item[] = [
      { id: "a", kind: "observation", when: "1990-01" },
      { id: "b", kind: "observation", when: "1990-02" },
      { id: "reading of a", kind: "reading", when: "1990-03", reads: "a" },
      { id: "interview of a", kind: "interview", when: "1990-04", reads: "a" },
      { id: "interview of b and a", kind: "interview", when: "1990-05", reads: "b a" },
      { id: "interview of nobody", kind: "interview", when: "1990-06" }
    ]
    const byId = new Map(items.map(item => [item.id, item]))
    const grouped = CaseTimeline.grouped(items.map((item, index) => ({ item, index })), {
      kind: item => item.kind, read: item => item.reads ? item.reads.split(" ").map(id => byId.get(id)!) : []
    })
    expect(grouped.map(({ item }) => item.id)).toEqual(["a", "reading of a", "interview of a", "b", "interview of b and a", "interview of nobody"])
    expect(grouped.map(({ under }) => under?.id)).toEqual([undefined, "a", "a", undefined, "b", undefined])
  })

  it("passes selection modifiers through the card and keeps the mark decorative", () => {
    const list = document.createElement("ol")

    const chosen: number[] = []
    new CaseTimeline(list, (at, event) => { if (event?.ctrlKey) chosen.push(at) }).render([
      { at: 0, kind: "observation", title: "A", meta: "", open: true },
      { at: 1, kind: "reading", title: "R", meta: "", nested: true }
    ], { ...words, selectionHint: "Ctrl-click" })
    const titles = [...list.querySelectorAll<HTMLButtonElement>(".event-open")]
    expect(titles.map(title => title.getAttribute("aria-pressed"))).toEqual(["true", "false"])
    expect(list.querySelectorAll(".event-card")[1].hasAttribute("data-nested")).toBe(true)
    titles[1].dispatchEvent(new MouseEvent("click", { ctrlKey: true }))
    expect(chosen).toEqual([1])
    expect(titles[0].dispatchEvent(new MouseEvent("contextmenu", { cancelable: true }))).toBe(true)
    expect(titles[0].dispatchEvent(new MouseEvent("contextmenu", { ctrlKey: true, cancelable: true }))).toBe(false)
    expect(chosen).toEqual([1, 0])
    expect(list.querySelector("button.event-mark")).toBeNull()
    expect(list.querySelector("span.event-mark")!.getAttribute("aria-hidden")).toBe("true")
  })

  it("distinguishes a reading year from a missing date, even under the observation", () => {
    const list = document.createElement("ol")
    new CaseTimeline(list, () => {}, () => {}).render([
      { at: 0, kind: "reading", title: "A", by: "Z", meta: "2004", nested: true },
      { at: 1, kind: "reading", title: "B", by: "Y", meta: "" }
    ], words)
    expect([...list.querySelectorAll(".event-heading")].map(node => node.textContent))
      .toEqual(["Reading by Z in 2004", "Reading by Y · date not provided"])
  })

  it("previews a clipped reference without moving the card and cleans up on leave", () => {
    let visibility!: (ratio: number) => void
    const disconnect = vi.fn()
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) {
        visibility = ratio => callback([{ intersectionRatio: ratio, boundingClientRect: { height: 80 } } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
      }
      observe() {}
      disconnect = disconnect
    })
    const list = document.createElement("ol")
    document.body.append(list)
    try {
      new CaseTimeline(list, () => {}).render([
        { at: 0, kind: "observation", title: "Stars", meta: "1990" },
        { at: 1, kind: "reading", title: "Model", meta: "", links: { heading: "of", to: [{ at: 0, title: "Stars" }] } }
      ], words)
      const ref = list.querySelector(".event-ref")!
      const original = list.firstElementChild
      ref.dispatchEvent(new Event("mouseenter"))
      visibility(0)
      expect(list.querySelector(".event-preview .event-aimed")?.textContent).toContain("Stars")
      expect(list.firstElementChild).toBe(original)
      visibility(1)
      expect(list.querySelector(".event-preview")).toBeNull()
      visibility(0)
      ref.dispatchEvent(new Event("mouseleave"))
      expect(list.querySelector(".event-preview, .event-aimed")).toBeNull()
      expect(disconnect).toHaveBeenCalledOnce()
    } finally {
      list.remove()
      vi.unstubAllGlobals()
    }
  })

  it("draws a card per event on the rail, its renvois listed as a sentence and lighting the card they lead to", () => {
    const list = document.createElement("ol")
    document.body.append(list)
    const followed: number[] = []
    const chosen: number[] = []
    new CaseTimeline(list, at => chosen.push(at), at => followed.push(at)).render([
      { at: 0, kind: "observation", title: "A", meta: "1990" },
      { at: 1, kind: "observation", title: "B", meta: "1990" },
      { at: 2, kind: "observation", title: "C", meta: "1990" },
      { at: 3, kind: "reading", title: "R", meta: "2026-12-19", by: "Z", open: true,
        links: { heading: "of", to: [{ at: 0, title: "A" }, { at: 1, title: "B" }, { at: 2, title: "C" }] } }
    ], words)
    const cards = [...list.querySelectorAll<HTMLElement>(".event-card")]
    expect(cards.map(card => card.dataset.kind)).toEqual(["observation", "observation", "observation", "reading"])
    expect(cards[3].dataset.open).toBe("")
    expect(cards[3].querySelector(".event-heading")!.textContent).toBe("Reading of A, B and C by Z on 2026-12-19")
    expect(cards[3].querySelector(".event-main .event-meta")).toBeNull()
    const ref = cards[3].querySelectorAll<HTMLElement>(".event-ref")[1]
    ref.dispatchEvent(new Event("mouseenter"))
    expect([...list.querySelectorAll<HTMLElement>(".event-aimed")].map(card => card.dataset.at)).toEqual(["1"])
    ref.click()
    cards[2].querySelector<HTMLButtonElement>(".event-open")!.click()
    expect(followed).toEqual([1])
    expect(chosen).toEqual([2])
    list.remove()
  })
})
