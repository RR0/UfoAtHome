import { afterEach, describe, expect, test } from "vitest"
import type { InterpretationJson } from "../../src/engine/interpretation/Interpretation.js"
import { SaidTexts } from "../../src/engine/model/SaidText.js"
import type { Sighting } from "../../src/engine/model/Sighting.js"
import { KiteEditor } from "../../src/modules/interpretations/kites/KiteEditor.js"
import { KiteFlight } from "../../src/modules/interpretations/kites/KiteFlight.js"
import type { KiteFlightJson } from "../../src/modules/interpretations/kites/KiteFlight.js"
import { KiteParameters } from "../../src/modules/interpretations/kites/KiteParameters.js"

describe("KiteEditor", () => {
  const container = document.createElement("div")
  document.body.append(container)
  afterEach(() => container.replaceChildren())

  const build = async (interpretation?: InterpretationJson, place = true, language = "en") => {
    const sighting = {
      interpretation,
      event: { place: place ? [{ lat: 48, lng: 2 }] : [] },
      observerTrack: { getInterpolatedPoseAt: () => ({ headingDeg: 90, lat: 48, lng: 2 }) },
      weatherTrack: undefined
    } as unknown as Sighting
    let changes = 0
    const editor = new KiteEditor(container, {
      sighting: () => sighting, said: () => new SaidTexts([language]), writingLanguage: () => language, shapes: () => [{ id: "light-1", label: "Light 1" }],
      currentTime: () => 5000, duration: () => 60000, seekTo: () => undefined, changed: () => changes++
    }, language)
    await editor.ready
    editor.sync()
    return { sighting, editor, changes: () => changes }
  }
  const typed = (target: Element, value: string) => {
    ;(target as HTMLInputElement).value = value
    target.dispatchEvent(new Event("input", { bubbles: true }))
  }
  const chosen = (target: Element, value: string) => {
    ;(target as HTMLSelectElement).value = value
    target.dispatchEvent(new Event("input", { bubbles: true }))
  }
  const ticked = (target: Element, checked: boolean) => {
    ;(target as HTMLInputElement).checked = checked
    target.dispatchEvent(new Event("input", { bubbles: true }))
  }
  const field = (key: string) => container.querySelector(`[data-key="${key}"]`)
  const hidden = (key: string) => field(key)?.closest("[hidden]") !== null
  const delta = (): KiteFlightJson => ({ id: "k", kite: "delta", site: { eastM: 0, northM: 30 }, wind: { towardDeg: 0, speedMS: 5 } })
  const kitesOf = (sighting: Sighting) => sighting.interpretation!.kites!

  test("adds a diamond kite held 30 m in front of the observer, in a breeze blowing the way they face where the recording states no wind", async () => {
    const body = { id: "b", model: { id: "sphere" }, track: [] }
    const { sighting, changes } = await build({ bodies: [body] })
    container.querySelector<HTMLButtonElement>("#kite-add")!.click()
    const [added] = kitesOf(sighting)
    expect(added).toMatchObject({ kite: "diamond", wind: { towardDeg: 90, speedMS: 5 } })
    // The observer faces east.
    expect(added.site.eastM).toBeCloseTo(30, 0)
    expect(sighting.interpretation!.bodies).toEqual([body])
    expect(changes()).toBe(1)
    // It flies, east of its flier, in front of the observer.
    const [kite] = KiteFlight.bodiesOf(added)
    expect(kite.track.at(-1)!.eastM).toBeGreaterThan(40)
  })

  test("cannot add a kite to a recording that has no place", async () => {
    await build({ bodies: [] }, false)
    expect(container.querySelector<HTMLButtonElement>("#kite-add")!.disabled).toBe(true)
  })

  test("writes an edit as a new flight, its type by name, and changes a figure of the type as the recording states figures", async () => {
    const stated = delta()
    const { sighting } = await build({ bodies: [], kites: [stated] })
    const before = sighting.interpretation
    chosen(field("kite")!, "box")
    expect(sighting.interpretation).not.toBe(before)
    expect(kitesOf(sighting)[0].kite).toBe("box")
    expect(stated.kite).toBe("delta")
    expect((field("figures.massKg") as HTMLInputElement).placeholder).toBe("0.35")
    typed(field("figures.massKg")!, "0.5")
    expect(kitesOf(sighting)[0].kite).toEqual({ id: "box", massKg: 0.5 })
    typed(field("figures.massKg")!, "")
    expect(kitesOf(sighting)[0].kite).toBe("box")
  })

  test("offers a tail's colour only to a kite that has a tail", async () => {
    const { sighting } = await build({ bodies: [], kites: [delta()] })
    expect(hidden("tailColor")).toBe(true)
    chosen(field("kite")!, "diamond")
    expect(hidden("tailColor")).toBe(false)
    expect(kitesOf(sighting)[0].kite).toBe("diamond")
  })

  test("lights its LEDs, as bright and as coloured as they were when lit again", async () => {
    const { sighting } = await build({ bodies: [], kites: [delta()] })
    expect(hidden("leds.candela")).toBe(true)
    ticked(field("lit")!, true)
    expect(kitesOf(sighting)[0].leds).toEqual({ candela: KiteParameters.LED_CANDELA, color: KiteParameters.LED_COLOR })
    typed(field("leds.candela")!, "40")
    expect(kitesOf(sighting)[0].leds).toEqual({ candela: 40, color: KiteParameters.LED_COLOR })
    ticked(field("lit")!, false)
    expect(kitesOf(sighting)[0].leds).toBeUndefined()
  })

  test("hangs lanterns on its line, none being no lanterns, and keeps their colours", async () => {
    const { sighting } = await build({ bodies: [], kites: [{ ...delta(), lanterns: { count: 2, colors: ["#ff0000", "#00ff00"] } }] })
    expect(container.querySelector("#kite-kept")!.textContent).toContain("2 colours")
    typed(field("lanterns.count")!, "3")
    expect(kitesOf(sighting)[0].lanterns).toEqual({ count: 3, colors: ["#ff0000", "#00ff00"] })
    typed(field("lanterns.count")!, "0")
    expect(kitesOf(sighting)[0].lanterns).toBeUndefined()
    expect(hidden("lanterns.spacingM")).toBe(true)
  })

  test("edits the first wind aloft and keeps the others, and fills the gusts it does not state", async () => {
    const stated: KiteFlightJson = { ...delta(), windsAloft: [{ atM: 50, towardDeg: 10, speedMS: 7 }, { atM: 200, towardDeg: 20, speedMS: 9 }] }
    const { sighting } = await build({ bodies: [], kites: [stated] })
    typed(field("windAloft.speedMS")!, "8")
    expect(kitesOf(sighting)[0].windsAloft).toEqual([{ atM: 50, towardDeg: 10, speedMS: 8 }, { atM: 200, towardDeg: 20, speedMS: 9 }])
    expect(container.querySelector("#kite-kept")!.textContent).toContain("1 more winds aloft")
    typed(field("turbulence.acrossMS")!, "2")
    expect(kitesOf(sighting)[0].turbulence).toEqual({ alongMS: 1, acrossMS: 2, timescaleS: KiteParameters.GUST_S })
  })

  test("lets it out and reels it in at instants of the recording, typed in seconds", async () => {
    const { sighting } = await build({ bodies: [], kites: [delta()] })
    typed(field("flown.fromT")!, "12")
    expect(kitesOf(sighting)[0].flown).toEqual({ fromT: 12000 })
    typed(field("flown.fromT")!, "")
    expect(kitesOf(sighting)[0].flown).toBeUndefined()
  })

  test("its view, turned back, is the flight it was made from", () => {
    const flight: KiteFlightJson = {
      id: "x", kite: { id: "circoflex", massKg: 0.6 }, site: { eastM: 1, northM: 2 }, lineM: 80, flown: { fromT: 0, untilT: 9000 },
      wind: { towardDeg: 3, speedMS: 6 }, windsAloft: [{ atM: 1, towardDeg: 2, speedMS: 3 }], turbulence: { alongMS: 1, acrossMS: 2, timescaleS: 5 },
      leds: { candela: 30, color: "#ffffff" }, lanterns: { count: 2, colors: ["#ff0000"] }
    }
    expect(KiteParameters.fromView(KiteParameters.viewOf(flight), flight)).toEqual(flight)
  })

  test("deletes the kite, and with it an interpretation that then says nothing", async () => {
    const { sighting } = await build({ bodies: [], kites: [delta()] })
    container.querySelector<HTMLButtonElement>("#kite-delete")!.click()
    expect(sighting.interpretation).toBeUndefined()
  })

  test("speaks French", async () => {
    await build({ bodies: [], kites: [delta()] }, true, "fr")
    expect(container.textContent).toContain("Couleur de la voile")
    expect(container.textContent).toContain("Tenu depuis")
  })
})
