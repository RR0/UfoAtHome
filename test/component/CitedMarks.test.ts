// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { CitedMarks } from "../../src/component/CitedMarks.js"
import { InterviewFile } from "../../src/engine/persistence/interviewJson.js"
import type { InterviewJson } from "../../src/engine/persistence/interviewJson.js"
import type { CitedMoment } from "../../src/component/CitedMarks.js"

describe("CitedMarks", () => {
  let layer: HTMLElement
  let press: ReturnType<typeof vi.fn<(moment: CitedMoment) => void>>
  let marks: CitedMarks
  const moment: CitedMoment = { at: 5, quote: "It was <b>red</b>.", source: "Q. B.: Video interview, 2:16" }
  const preview = () => layer.parentElement!.querySelector<HTMLElement>(".cited-preview")!
  const button = () => layer.querySelector("button")!

  beforeEach(() => {
    document.body.innerHTML = `<div><div id="layer"></div></div>`
    layer = document.getElementById("layer")!
    press = vi.fn()
    marks = new CitedMarks(layer, press)
    marks.show([moment], 10_000, at => at === 5 ? "B" : undefined)
  })

  it("shows the quotation, who said it and where while a mark is pointed at, and no browser tooltip over it", () => {
    expect(button().style.left).toBe("50%")
    expect(button().title).toBe("")
    expect(button().getAttribute("aria-label")).toBe("B · Q. B.: Video interview, 2:16 · It was <b>red</b>.")
    expect(preview().hidden).toBe(true)
    button().dispatchEvent(new Event("pointerenter"))
    expect(preview().hidden).toBe(false)
    expect(preview().querySelector(".cited-quote")!.textContent).toBe("It was <b>red</b>.")
    expect(preview().querySelector(".cited-source")!.textContent).toBe("Q. B.: Video interview, 2:16")
    button().dispatchEvent(new Event("pointerleave"))
    expect(preview().hidden).toBe(true)
  })

  it("says in which language it was said, and puts no quotation marks round what is only told in substance", () => {
    marks.show([{ ...moment, language: "fr", reported: true }, { at: 6, quote: "No." }], 10_000, () => undefined)
    const quote = preview().querySelector<HTMLElement>(".cited-quote")!
    button().dispatchEvent(new Event("pointerenter"))
    expect(quote.lang).toBe("fr")
    expect(quote.classList.contains("reported")).toBe(true)
    layer.querySelectorAll("button")[1].dispatchEvent(new Event("pointerenter"))
    expect(quote.hasAttribute("lang")).toBe(false)
    expect(quote.classList.contains("reported")).toBe(false)
  })

  it("aims the balloon's tail at the mark, in the middle of the bar and at its ends", () => {
    const rect = (left: number, width: number) => () => ({ left, width, right: left + width, top: 0, bottom: 10, height: 10, x: left, y: 0, toJSON: () => ({}) })
    layer.getBoundingClientRect = rect(100, 400)
    Object.defineProperty(preview(), "offsetWidth", { value: 200 })
    const aimed = (centre: number) => {
      button().getBoundingClientRect = rect(100 + centre - 9, 18)
      button().dispatchEvent(new Event("pointerenter"))
      return { left: parseFloat(preview().style.left), tail: parseFloat(preview().style.getPropertyValue("--tail")) }
    }
    expect(aimed(200)).toEqual({ left: 100, tail: 100 })
    expect(aimed(40)).toEqual({ left: 0, tail: 40 })
    expect(aimed(0)).toEqual({ left: -16, tail: 16 })
    expect(aimed(400)).toEqual({ left: 216, tail: 184 })
  })

  it("shows it to the keyboard too", () => {
    button().dispatchEvent(new Event("focus"))
    expect(preview().hidden).toBe(false)
    button().dispatchEvent(new Event("blur"))
    expect(preview().hidden).toBe(true)
  })

  it("keeps the quotation being read when refreshed with the same moments, and presses the latest given", () => {
    button().dispatchEvent(new Event("pointerenter"))
    const again = { ...moment, open: () => {} }
    marks.show([again], 10_000, () => "B")
    expect(preview().hidden).toBe(false)
    button().click()
    expect(press).toHaveBeenCalledWith(again)
    expect(preview().hidden).toBe(true)
  })

  it("marks nothing until the recording's length is known", () => {
    marks.show([moment], 0, () => undefined)
    expect(layer.childElementCount).toBe(0)
  })

  it("attributes a passage to its speaker, its interview and its time there, when its turns are timed", () => {
    const json = { version: 1, speakers: { w: { role: "witness", title: "Q. B." }, n: { role: "note", title: "In substance" } },
      segments: [{ speaker: "w", start: 136.8, text: "It was red." }, { speaker: "n", text: "Red." }] } as unknown as InterviewJson
    const read = (title: unknown) => title as string | undefined
    expect(InterviewFile.cited(json, { index: 0, speaker: "w", at: 5, text: "It was red.", range: [7, 10] }, read, "Entretien", "\u00a0: "))
      .toEqual({ quote: "red", source: "Q. B.\u00a0: Entretien, 2:16" })
    expect(InterviewFile.cited(json, { index: 1, speaker: "n", at: 5, text: "Red." }, read, "Interview", ": "))
      .toEqual({ quote: "Red.", source: "In substance: Interview", reported: true })
  })
})
