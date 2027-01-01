import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { registerUfo, UFO_ELEMENT_NAME, type UfoElement } from "../../src/component/UfoElement.js"
import type { ObserverMapImage, ObserverMaps } from "../../src/engine/model/ObserverMaps.js"
import { ObserverMapPictures } from "../../src/render/ObserverMapPictures.js"
import { XyzImageryProvider } from "../../src/modules/providers/terrain/XyzImageryProvider.js"

registerUfo()

const CENTER = { lat: 34.0475, lng: -106.8956 }
const MAPS: ObserverMaps = { sources: [{ id: "plan", name: "Plan", period: "1920", tiles: "https://x.example/{z}/{x}/{y}", credit: "© X" }], shown: "plan" }

/** What a recording says of the maps its witness's map is drawn on, as the player shows it (see ObserverMaps). */
describe("the maps a recording brings", () => {
  const asked = vi.fn()

  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
      const noop = (): void => {}
      return new Proxy({ canvas: this } as Record<string, unknown>, {
        get: (target, name: string) => name in target ? target[name] : name === "measureText" ? (text: string) => ({ width: text.length * 5 })
          : name === "createRadialGradient" ? () => ({ addColorStop: noop }) : noop,
        set: (target, name: string, value) => { target[name] = value; return true }
      })
    } as unknown as typeof HTMLCanvasElement.prototype.getContext
  })

  beforeEach(() => {
    asked.mockClear()
    vi.spyOn(XyzImageryProvider.prototype, "getImageryTexture").mockImplementation(async function (this: XyzImageryProvider, bounds) {
      asked(this.attribution)
      return { source: document.createElement("canvas"), width: 1, height: 1, bounds }
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ""
  })

  const mount = async (maps: ObserverMaps): Promise<UfoElement> => {
    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    document.body.append(element)
    await element.ready
    element.creditShownExternally = true
    element.setAttribute("show-observer-map", "")
    element.sightingData = {
      version: 5, maps, timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 1000, shapes: [] }] },
      observerTrack: { keyframes: [{ t: 0, pose: { ...CENTER, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 } }] }
    } as never
    return element
  }
  const footer = (element: UfoElement) => (element as unknown as { observerMapFooterLine?: string }).observerMapFooterLine
  const select = (element: UfoElement) => element.shadowRoot!.getElementById("map-backdrop") as HTMLSelectElement

  it("opens on the one it says, its name and period written on it, without a choice for who only watches", async () => {
    const element = await mount(MAPS)
    await vi.waitFor(() => expect(asked).toHaveBeenCalledWith("© X"))
    expect(footer(element)).toBe("Plan, 1920")
    await vi.waitFor(() => expect(element.observerMapCredit).toBe("© X"))
    expect(select(element).hidden).toBe(true)
  })

  it("offers them to an author beside those known here, and leaves today's photograph shown when it says none", async () => {
    const element = await mount({ sources: MAPS.sources })
    element.observerMapBackdrops = [{ at: async () => [] }]
    await vi.waitFor(() => expect([...select(element).options].map(option => option.value)).toEqual(["", "Plan, 1920"]))
    expect(select(element).value).toBe("")
    const told = vi.fn()
    element.addEventListener("mapbackdropchange", event => told((event as CustomEvent).detail.id))
    select(element).value = "Plan, 1920"
    select(element).dispatchEvent(new Event("input"))
    expect(told).toHaveBeenCalledWith("recording:plan")
  })

  it("says nothing of a picture that comes once the player has left the page, and shows it if it is put back", async () => {
    let refuse = (): void => {}
    const read = vi.spyOn(ObserverMapPictures as unknown as { read: () => Promise<never> }, "read").mockImplementation(() => new Promise((_, reject) => { refuse = () => reject(new TypeError("offline")) }))
    const element = await mount({ images: [{ id: "sketch", src: "https://x.example/sketch.png", ...CENTER, widthM: 40 }] })
    await vi.waitFor(() => expect(read).toHaveBeenCalled())
    const settled = vi.fn()
    element.addEventListener("mappicturesettled", settled)
    element.remove()
    refuse()
    await vi.waitFor(() => expect(element.mapPictureFailure("https://x.example/sketch.png")).toBeDefined())
    await new Promise(resolve => setTimeout(resolve))
    expect(settled).not.toHaveBeenCalled()
    document.body.append(element)
    expect(settled).toHaveBeenCalledOnce()
  })

  describe("a picture placed by hand", () => {
    const image: ObserverMapImage = { id: "sketch", src: "sketch.png", ...CENTER, widthM: 40 }

    const placing = async () => {
      vi.spyOn(ObserverMapPictures.prototype, "drawn").mockImplementation(images => images.map(each => ({ image: each, source: document.createElement("canvas"), aspect: 1 })))
      const element = await mount({ images: [image] })
      const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
      canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200, right: 200, bottom: 200, x: 0, y: 0, toJSON: () => ({}) })
      element.observerPlacing = true
      element.placedMapPicture = image.id
      const steps: ObserverMapImage[] = []
      element.addEventListener("mappictureplace", event => steps.push((event as CustomEvent<ObserverMapImage>).detail))
      const at = (type: string, clientX: number, clientY: number) => canvas.dispatchEvent(new MouseEvent(type, { clientX, clientY, button: 0, bubbles: true }))
      return { element, steps, at }
    }

    it("moves with the hand, keeping its size", async () => {
      const { steps, at } = await placing()
      at("pointerdown", 100, 100)
      at("pointermove", 120, 90)
      at("pointerup", 120, 90)
      expect(steps).toHaveLength(1)
      expect(steps[0].lat).toBeGreaterThan(image.lat)
      expect(steps[0].lng).toBeGreaterThan(image.lng)
      expect(steps[0].widthM).toBe(40)
    })

    it("does not send the witness where a press did not move, as a click on the map does otherwise", async () => {
      const { element, at } = await placing()
      const placed = vi.fn()
      element.addEventListener("observerplace", placed)
      const answered = () => new Promise(resolve => setTimeout(resolve, 320))
      at("click", 20, 20)
      await answered()
      expect(placed).not.toHaveBeenCalled()
      element.placedMapPicture = undefined
      at("click", 20, 20)
      await answered()
      expect(placed).toHaveBeenCalledOnce()
    })
  })
})
