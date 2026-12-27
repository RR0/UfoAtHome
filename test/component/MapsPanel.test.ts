import { beforeEach, describe, expect, test, vi } from "vitest"
import { MapsPanel, type MapsHost } from "../../src/component/MapsPanel.js"
import type { InputFileElement } from "../../src/component/InputFileElement.js"
import { mapsMessages_en as messages } from "../../src/component/messages/MapsMessages_en.js"
import { sightingEditorMessages_en } from "../../src/component/messages/SightingEditorMessages_en.js"
import { Sighting } from "../../src/engine/model/Sighting.js"

const TILES = "https://x.example/{z}/{x}/{y}.png"

describe("MapsPanel", () => {
  let sighting: Sighting
  let host: { [K in keyof MapsHost]: ReturnType<typeof vi.fn> }
  let panel: MapsPanel

  const field = (path: string) => document.querySelector<HTMLInputElement>(`[data-path="${path}"]`)!
  const type = (path: string, value: string) => {
    field(path).value = value
    field(path).dispatchEvent(new Event("change"))
  }
  const click = (id: string) => document.getElementById(id)!.click()
  const status = (name: string) => document.getElementById(`${name}-status`)!

  beforeEach(() => {
    sighting = Sighting.create(undefined, [{ lat: 43.8, lng: 5.9 }])
    document.body.innerHTML = ["sources", "images"].map(id => `<div id="${id}"><h3 class="section-title"></h3><div class="maps-body"></div></div>`).join("")
    host = {
      sighting: vi.fn(() => sighting), editing: vi.fn(), changed: vi.fn(), valueSources: vi.fn(() => []),
      read: vi.fn(text => text ?? ""), write: vi.fn((_previous, text) => text || undefined), ground: vi.fn(() => ({ lat: 43.8, lng: 5.9, widthM: 400 })),
      moving: vi.fn(), reveal: vi.fn(), place: vi.fn(), choose: vi.fn(async () => true), problem: vi.fn(), embedded: vi.fn()
    }
    panel = new MapsPanel(document.getElementById("sources")!, document.getElementById("images")!, host as unknown as MapsHost)
    panel.localize(messages, sightingEditorMessages_en)
  })

  test("a map added is described field by field, and shown only once its address is one of a tile", () => {
    click("add-map-source")
    expect(sighting.maps?.sources).toEqual([{ id: "map-1", name: "Map 1", tiles: "", credit: "" }])
    expect(field("maps.shown").disabled).toBe(true)
    type("maps.sources.0.tiles", "https://x.example/tiles")
    expect(status("map-source").textContent).toBe(messages.badTiles)
    type("maps.sources.0.tiles", TILES)
    expect(status("map-source").hidden).toBe(true)
    type("maps.sources.0.maxZoom", "40")
    expect(sighting.maps?.sources?.[0]).toEqual({ id: "map-1", name: "Map 1", tiles: TILES, credit: "", maxZoom: 19 })
    type("maps.sources.0.maxZoom", "")
    expect(sighting.maps?.sources?.[0]).not.toHaveProperty("maxZoom")
    field("maps.shown").click()
    expect(host.choose).toHaveBeenCalledWith(sighting.maps?.sources?.[0])
  })

  test("the map shown is kept again once changed, and given up once removed", () => {
    sighting.maps = { sources: [{ id: "plan", name: "Plan", tiles: TILES, credit: "" }], shown: "plan" }
    panel.render()
    type("maps.sources.0.credit", "© X")
    expect(host.choose).toHaveBeenLastCalledWith({ id: "plan", name: "Plan", tiles: TILES, credit: "© X" })
    panel.renderSource(false)
    expect(status("map-source").textContent).toBe(messages.unreachable)
    click("delete-map-source")
    expect(sighting.maps).toBeUndefined()
    expect(host.choose).toHaveBeenLastCalledWith(undefined)
  })

  test("a map is given as every file is, and an image given as one joins those to place, with what was said of it", async () => {
    sighting.maps = { sources: [{ id: "plan", name: "Plan", period: "1968", tiles: "", credit: "© X" }] }
    panel.render()
    const file = document.querySelector<InputFileElement>("#sources rr0-input-file")!
    expect(file.mode).toBe("url")
    file.dispatchEvent(new CustomEvent("filepick", { detail: { file: new File(["x"], "scan.png", { type: "image/png" }) } }))
    await vi.waitFor(() => expect(sighting.maps?.images).toHaveLength(1))
    expect(sighting.maps).toEqual({ images: [{ id: "image-1", src: "data:image/png;base64,eA==", title: "Plan, 1968", credit: "© X", lat: 43.8, lng: 5.9, widthM: 200, opacity: 0.7 }] })
    expect(host.changed).toHaveBeenCalledOnce()
    expect(host.place).toHaveBeenLastCalledWith("image-1")
    expect(host.reveal).toHaveBeenCalledOnce()
  })

  test("the address of an image is no map's, and without a place it cannot be laid", async () => {
    click("add-map-source")
    host.ground.mockReturnValue(undefined)
    type("maps.sources.0.tiles", "https://x.example/plan.jpg?v=2")
    await vi.waitFor(() => expect(status("map-source").textContent).toBe(messages.noPlace))
    expect(sighting.maps?.images).toBeUndefined()
    host.ground.mockReturnValue({ lat: 1, lng: 2, widthM: 10 })
    type("maps.sources.0.tiles", "https://x.example/plan.jpg?v=2")
    await vi.waitFor(() => expect(sighting.maps?.sources).toBeUndefined())
    expect(sighting.maps?.images?.[0]).toEqual({ id: "image-1", src: "https://x.example/plan.jpg?v=2", lat: 1, lng: 2, widthM: 5, opacity: 0.7 })
  })

  test("an image goes in the middle of the map, and follows the hand that places it", () => {
    click("add-map-image")
    expect(sighting.maps?.images).toEqual([{ id: "image-1", src: "", lat: 43.8, lng: 5.9, widthM: 200, opacity: 0.7 }])
    expect(document.querySelector<HTMLButtonElement>("#map-image-place")!.disabled).toBe(true)
    sighting.maps = { images: [{ ...sighting.maps!.images![0], src: "plan.jpg" }] }
    panel.render()
    click("map-image-place")
    expect(host.place).toHaveBeenLastCalledWith("image-1")
    host.changed.mockClear()
    panel.placed({ ...sighting.maps!.images![0], lat: 43.9, widthM: 150, headingDeg: 20 })
    // No step to undo of its own: the hand has not let go.
    expect(host.moving).toHaveBeenCalledOnce()
    expect(host.changed).not.toHaveBeenCalled()
    expect(sighting.maps!.images![0]).toMatchObject({ lat: 43.9, widthM: 150, headingDeg: 20 })
    expect(field("maps.images.0.widthM").value).toBe("150")
    click("map-image-place")
    expect(host.place).toHaveBeenLastCalledWith(undefined)
  })

  test("what places an image cannot be left blank, but for its direction", () => {
    sighting.maps = { images: [{ id: "a", src: "plan.jpg", lat: 1, lng: 2, widthM: 3, headingDeg: 4 }] }
    panel.render()
    type("maps.images.0.widthM", "")
    expect(field("maps.images.0.widthM").value).toBe("3")
    type("maps.images.0.headingDeg", "")
    expect(sighting.maps.images![0]).toEqual({ id: "a", src: "plan.jpg", lat: 1, lng: 2, widthM: 3 })
  })

  test("without a place, no image can be added", () => {
    host.ground.mockReturnValue(undefined)
    panel.render()
    click("add-map-image")
    expect(sighting.maps).toBeUndefined()
  })
})
