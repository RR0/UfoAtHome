import { beforeEach, describe, expect, test, vi, type Mock } from "vitest"
import { AroundPanel } from "../../src/component/AroundPanel.js"
import { aroundMessages_en } from "../../src/component/messages/AroundMessages_en.js"
import { fromSightingJson } from "../../src/engine/persistence/sightingJson.js"
import type { Sighting } from "../../src/engine/model/Sighting.js"

const BASIS = { title: "Basis", basis: { stated: "stated", measured: "measured", derived: "derived", assumed: "assumed", established: "established", fitted: "fitted" }, basisField: "b", howField: "h", rationaleField: "r" } as never

describe("AroundPanel", () => {
  let sighting: Sighting
  let root: HTMLElement
  let changed: Mock<() => void>
  let panel: AroundPanel

  beforeEach(() => {
    sighting = fromSightingJson({ version: 5, timeline: { keyframes: [] } })
    document.body.innerHTML = `<div id="around"><h3 class="section-title"></h3><div class="around-body"></div></div>`
    root = document.getElementById("around")!
    changed = vi.fn()
    panel = new AroundPanel(root, { sighting: () => sighting, editing: () => {}, changed })
    panel.localize(aroundMessages_en, BASIS)
  })

  const field = (path: string) => root.querySelector<HTMLInputElement>(`input[data-path="${path}"]`)!
  const type = (path: string, value: string) => {
    const input = field(path)
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  test("says a quiet place when nothing is said, and shows a field for every count, blank", () => {
    expect(root.querySelector(".around-heard")!.textContent).toBe(aroundMessages_en.quiet)
    for (const key of ["cars", "trucks", "people", "talking", "withinM"]) expect(field(`around.${key}`).value).toBe("")
    expect(field("around.withinM").placeholder).toBe("200")
  })

  test("a count typed is the recording's, and what it sounds like is said at once", () => {
    type("around.cars", "6")
    expect(sighting.around).toEqual({ cars: 6 })
    expect(changed).toHaveBeenCalled()
    expect(root.querySelector(".around-heard")!.textContent).toBe("61 dB(A) where the observer stands")
    // Blanked, it says nothing again, and the recording with it.
    type("around.cars", "")
    expect(sighting.around).toBeUndefined()
  })

  test("has no roads of its own: a road is a road of the decor (see DecorNoise)", () => {
    expect(root.querySelector(".around-add-road")).toBeNull()
    expect(root.querySelector(".around-roads")).toBeNull()
  })
})
