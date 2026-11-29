import { afterEach, describe, expect, it } from "vitest"
import { QuantityInputElement } from "../../src/component/QuantityInputElement.js"
import { QuantityElement } from "../../src/component/QuantityElement.js"
import { NumberFields } from "../../src/component/NumberFields.js"
import { UnitPreferences, Units } from "../../src/component/Units.js"

QuantityInputElement.register()
QuantityElement.register()

const make = (unit: string, bounds = 'min="-500" max="9000" step="1"', extra = "") => {
  const holder = document.createElement("label")
  holder.innerHTML = `<span>Elevation</span> <rr0-input-quantity unit="${unit}" ${extra}><input id="field" type="number" ${bounds}/></rr0-input-quantity>`
  document.body.append(holder)
  const element = holder.querySelector("rr0-input-quantity") as QuantityInputElement
  const input = holder.querySelector("input")!
  const unitButton = () => holder.querySelector<HTMLElement>(".quantity-unit")!
  const shown = () => (Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.get!.call(input) as string)
  return { holder, element, input, unitButton, shown }
}

afterEach(() => {
  document.body.replaceChildren()
  UnitPreferences.reset()
})

describe("Units", () => {
  it("converts lengths, speeds and temperatures", () => {
    expect(Units.clean(Units.convert(10, "ft", "m"))).toBe(3.048)
    expect(Units.clean(Units.convert(10, "m/s", "km/h"))).toBe(36)
    expect(Units.convert(10, "m/s", "kn")).toBeCloseTo(19.438, 3)
    expect(Units.clean(Units.convert(0, "°C", "°F"))).toBe(32)
    expect(Units.clean(Units.convert(273.15, "K", "°C"))).toBe(0)
  })

  it("converts a difference of temperatures without shifting its zero", () => {
    expect(Units.clean(Units.convert(10, "K", "°F", true))).toBe(18)
  })

  it("steps by the converted step's power of ten", () => {
    expect(Units.stepIn(1, "m", "ft")).toBe(1)
    expect(Units.stepIn(0.5, "m/s", "km/h")).toBe(1)
    expect(Units.stepIn(50, "m", "ft")).toBe(100)
  })

  it("takes a field's own units, its stored unit first", () => {
    expect(Units.cycleOf("m", "km ft mi")).toEqual(["m", "km", "ft", "mi"])
    expect(Units.cycleOf("m", "kn")).toEqual(["m", "ft"])
  })
})

describe("rr0-input-quantity", () => {
  it("shows its unit after the field, in the stored unit until one is chosen", () => {
    const { input, unitButton, shown } = make("m")
    input.value = "100"
    expect(shown()).toBe("100")
    expect(unitButton().textContent).toBe("m")
    expect(unitButton().tagName).toBe("BUTTON")
    expect(input.nextSibling?.textContent).toBe(" ")
  })

  it("shows the value in the next unit once its unit is clicked, its value staying in the stored one", () => {
    const { input, unitButton, shown } = make("m")
    input.value = "100"
    unitButton().click()
    expect(unitButton().textContent).toBe("ft")
    // A field of whole metres shows whole feet.
    expect(shown()).toBe("328")
    expect(input.value).toBe("100")
    expect(input.valueAsNumber).toBe(100)
    expect(input.getAttribute("max")).toBe("29528")
    expect(input.getAttribute("min")).toBe("-1641")
    expect(input.max).toBe("9000")
    unitButton().click()
    expect(unitButton().textContent).toBe("m")
    expect(shown()).toBe("100")
  })

  it("reads what is typed in the unit shown as the stored unit", () => {
    const { input, unitButton, shown } = make("m", 'min="0" max="30000" step="0.1"')
    unitButton().click()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "10")
    expect(input.value).toBe("3.048")
    input.value = "3.05"
    expect(shown()).toBe("10.01")
  })

  it("leaves what is typed as typed when the value set back only rounds it", () => {
    const { input, unitButton, shown } = make("m", 'min="0" max="30000" step="0.1"')
    unitButton().click()
    input.focus()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "10")
    input.value = "3.05"
    expect(shown()).toBe("10")
    input.value = "4"
    expect(shown()).toBe("13.12")
  })

  it("keeps what it held before it was built, in the stored unit", () => {
    UnitPreferences.choose("ft")
    const holder = document.createElement("div")
    holder.innerHTML = `<rr0-input-quantity unit="m"><input type="number" value="10" max="100" step="0.1"/></rr0-input-quantity>`
    document.body.append(holder)
    const input = holder.querySelector("input")!
    expect(input.value).toBe("10")
    expect(holder.querySelector(".quantity-unit")!.textContent).toBe("ft")
  })

  it("shows every quantity of the same dimension in the unit chosen, and the same system's where it has not that one", () => {
    const first = make("m")
    const second = make("m", 'min="0" max="30000" step="1"', 'units="km ft mi"')
    const speed = make("m/s", 'min="0" max="30" step="0.5"')
    second.element.nextUnit()
    expect(second.unitButton().textContent).toBe("km")
    expect(first.holder.querySelector(".quantity-unit")!.textContent).toBe("m")
    second.element.nextUnit()
    expect(second.holder.querySelector(".quantity-unit")!.textContent).toBe("ft")
    expect(first.holder.querySelector(".quantity-unit")!.textContent).toBe("ft")
    second.element.nextUnit()
    expect(second.holder.querySelector(".quantity-unit")!.textContent).toBe("mi")
    expect(first.holder.querySelector(".quantity-unit")!.textContent).toBe("ft")
    expect(speed.holder.querySelector(".quantity-unit")!.textContent).toBe("m/s")
  })

  it("is held by NumberFields to its bounds as shown", () => {
    const { holder, input, unitButton, shown } = make("m", 'min="-500" max="9000" step="0.1"')
    unitButton().click()
    NumberFields.fit(holder)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "99999")
    input.dispatchEvent(new Event("input"))
    expect(shown()).toBe("29528")
    expect(Number(input.value)).toBeCloseTo(9000, 0)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "10.25")
    input.dispatchEvent(new Event("input"))
    expect(shown()).toBe("10.25")
  })

  it("converts a span of temperatures as a difference", () => {
    const { input, element, shown } = make("K", 'min="0.5" max="300" step="0.5"', "difference")
    input.value = "10"
    element.nextUnit()
    expect(element.shownUnit).toBe("°F")
    expect(shown()).toBe("18")
  })
})

describe("rr0-quantity", () => {
  it("shows a value with its unit, and in the next unit once clicked", () => {
    const element = QuantityElement.of(document, 3.2, "m/s", 1)
    document.body.append(element)
    expect(element.text).toBe("3.2 m/s")
    element.querySelector<HTMLButtonElement>(".quantity-unit")!.click()
    expect(element.text).toBe("11.5 km/h")
    element.nextUnit()
    expect(element.text).toBe("7.2 mph")
    element.nextUnit()
    expect(element.text).toBe("6.2 kn")
  })

  it("follows a unit chosen in a field", () => {
    const field = make("m")
    const text = QuantityElement.of(document, 1000, "ft")
    document.body.append(text)
    field.unitButton().click()
    expect(text.text).toBe("1,000 ft")
    field.unitButton().click()
    expect(text.text).toBe("305 m")
  })

  it("shows a unit it cannot convert as it is, with nothing to click", () => {
    const element = QuantityElement.of(document, 45, "°")
    document.body.append(element)
    expect(element.text).toBe("45 °")
    expect(element.querySelector("button")).toBeNull()
  })
})
