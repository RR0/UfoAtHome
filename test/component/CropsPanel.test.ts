import { beforeEach, describe, expect, test, vi, type Mock } from "vitest"
import { CropsPanel } from "../../src/component/CropsPanel.js"
import { cropsMessages_en } from "../../src/component/messages/CropsMessages_en.js"
import { fromSightingJson, toSightingJson } from "../../src/engine/persistence/sightingJson.js"
import type { Sighting } from "../../src/engine/model/Sighting.js"

const BASIS = { title: "Basis", basis: { stated: "stated", measured: "measured", derived: "derived", assumed: "assumed", established: "established", fitted: "fitted" }, basisField: "b", howField: "h", rationaleField: "r" } as never

describe("CropsPanel", () => {
  let sighting: Sighting
  let root: HTMLElement
  let changed: Mock<() => void>

  const open = (json: Parameters<typeof fromSightingJson>[0]) => {
    sighting = fromSightingJson(json)
    document.body.innerHTML = `<div id="crops"><h3 class="section-title"></h3><div class="crops-body"></div></div>`
    root = document.getElementById("crops")!
    changed = vi.fn()
    new CropsPanel(root, { sighting: () => sighting, editing: () => {}, changed }).localize(cropsMessages_en, BASIS)
  }
  const pick = (value: string) => {
    const select = root.querySelector("select")!
    select.value = value
    select.dispatchEvent(new Event("change"))
  }
  const basis = () => root.querySelector<HTMLElement>("rr0-input-basis")!

  beforeEach(() => open({ version: 5, timeline: { keyframes: [] } }))

  test("says the state is supposed until somebody says it, and nothing of what that would rest on", () => {
    expect(root.querySelector("select")!.selectedOptions[0].textContent).toBe(cropsMessages_en.supposed)
    expect(basis().hidden).toBe(true)
    expect(toSightingJson(sighting).crops).toBeUndefined()
  })

  test("a state picked is the recording's, written and read again with what it rests on", () => {
    pick("ripe")
    expect(changed).toHaveBeenCalled()
    expect(basis().hidden).toBe(false)
    sighting.provenance.set("crops.stage", { basis: "stated", source: { document: "Letter of the farmer" } })
    const again = fromSightingJson(JSON.parse(JSON.stringify(toSightingJson(sighting))))
    expect(again.crops).toEqual({ stage: "ripe" })
    expect(again.provenance.at("crops.stage")?.source).toEqual({ document: "Letter of the farmer" })
  })

  test("given back to the date, it leaves nothing behind", () => {
    pick("ripe")
    sighting.provenance.set("crops.stage", { basis: "assumed" })
    pick("")
    expect(sighting.crops).toBeUndefined()
    expect(sighting.provenance.at("crops.stage")).toBeUndefined()
  })

  test("a state nobody knows in a file is not taken", () => {
    open({ version: 5, timeline: { keyframes: [] }, crops: { stage: "burnt" } } as never)
    expect(sighting.crops).toBeUndefined()
  })
})
