import { afterEach, describe, expect, it } from "vitest"
import { QuantityElement } from "../../src/component/QuantityElement.js"
import { QuantityInputElement } from "../../src/component/QuantityInputElement.js"
import { TrafficTooltip } from "../../src/component/TrafficTooltip.js"
import { UnitPreferences } from "../../src/component/Units.js"
import { html } from "../../src/component/sightingEditorTemplate.js"
import { sceneNames_en } from "../../src/component/messages/SceneNames_en.js"
import type { TrafficInfo } from "../../src/engine/traffic/TrafficInfo.js"

afterEach(() => {
  document.body.replaceChildren()
  UnitPreferences.reset()
})

describe("what holds a quantity", () => {
  it("puts a field whose unit converts in a quantity element, and one whose unit does not before its unit as text", () => {
    const field = document.createElement("input")
    const [quantity] = QuantityInputElement.withUnit(field, "m/s")
    expect((quantity as Element).tagName).toBe("RR0-INPUT-QUANTITY")
    expect((quantity as Element).getAttribute("unit")).toBe("m/s")
    expect(field.parentElement).toBe(quantity)
    const other = document.createElement("input")
    const nodes = QuantityInputElement.withUnit(other, "°")
    expect(nodes.map(node => node.textContent)).toEqual(["", " °"])
    expect(QuantityInputElement.withUnit(other, undefined)).toEqual([other])
  })

  it("says a chip's value in a quantity element when its unit converts, as text otherwise", () => {
    const cell = document.createElement("span")
    document.body.append(cell)
    QuantityElement.fill(cell, "12.5", "m")
    expect(cell.querySelector("rr0-quantity")?.textContent).toBe("12.5 m")
    UnitPreferences.choose("ft")
    expect(cell.textContent).toBe("41 ft")
    QuantityElement.fill(cell, "45", "°")
    expect(cell.textContent).toBe("45 °")
    QuantityElement.fill(cell, "dense", "")
    expect(cell.textContent).toBe("dense")
  })

  it("says a distance in the system chosen for lengths", () => {
    expect(QuantityElement.distance(540, "en")).toBe("540 m")
    expect(QuantityElement.distance(1700, "en")).toBe("1.7 km")
    UnitPreferences.choose("ft")
    expect(QuantityElement.distance(540, "en")).toBe("1,772 ft")
    expect(QuantityElement.distance(1700, "en")).toBe("1.1 mi")
  })

  it("says an aircraft's altitude, speed and distance in the units chosen", () => {
    const info: TrafficInfo = {
      hex: "3944ed", registration: "F-GKXA", typeCode: "A320", name: "Airbus A320", kind: "airliner-narrow", basis: "type",
      military: false, restricted: false, altitudeFt: 35023, groundSpeedKt: 447.8, trackDeg: 218.4,
      sky: { altitudeDeg: 41.6, azimuthDeg: 212, distanceKm: 14.2 }
    }
    const lines = () => TrafficTooltip.text(info, sceneNames_en.trafficTooltip, azimuth => `towards ${azimuth}`, "en").split("\n")
    expect(lines()[1]).toBe("35,000 ft · 448 kt · heading 218°")
    UnitPreferences.choose("m")
    UnitPreferences.choose("km/h")
    expect(lines()[1]).toBe("10,680 m · 830 km/h · heading 218°")
    expect(lines()[2]).toBe("14 km away, 42° above the horizon, towards 212")
  })

  it("has the editor's lengths, speeds and temperatures in quantity fields, their values in the format's units", () => {
    const template = document.createElement("template")
    template.innerHTML = html
    const unitOf = (id: string) => template.content.getElementById(id)?.closest("rr0-input-quantity")?.getAttribute("unit")
    expect(unitOf("elevation")).toBe("m")
    expect(unitOf("focusDistance")).toBe("m")
    expect(unitOf("scenery-radius")).toBe("m")
    expect(unitOf("cloudBase")).toBe("m")
    expect(unitOf("windSpeed")).toBe("m/s")
    expect(unitOf("thermalSpan")).toBe("K")
    expect(unitOf("realWidth")).toBe("m")
    expect(unitOf("objectDistance")).toBe("m")
  })
})
