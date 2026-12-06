import { describe, expect, it } from "vitest"
import { RecordingRules } from "../../../src/engine/narrative/RecordingRules.js"
import { tagNames_fr } from "../../../src/component/messages/TagNames_fr.js"
import schema from "../../../src/generated/sightingSchema.json"
import { Instruments } from "../../../src/engine/instrument/Instrument.js"

describe("RecordingRules", () => {
  it("offers exactly the tags a translation is known for", () => {
    expect([...RecordingRules.KNOWN_TAGS].sort()).toEqual(Object.keys(tagNames_fr).sort())
  })

  it("keeps 'aerial observation' for an observer who was in the air", () => {
    expect(RecordingRules.text()).toMatch(/`aerial observation` is for an observer who was in the air[^]*never for\s+something seen in the sky from the ground/)
  })

  it("numbers the rules from one, with no placeholder left", () => {
    const text = RecordingRules.text()
    expect(text.startsWith("1. ")).toBe(true)
    expect(text).not.toContain("{tags}")
    expect(text).toContain("landing")
  })

  it("tells a file to write the offset and the account", () => {
    const file = RecordingRules.text()
    expect(file).toContain("AND `utcOffsetHours`")
    expect(file).toContain("`description` is the account itself")
  })

  it("puts elevation above the ground, where the renderer puts it", () => {
    expect(RecordingRules.text()).toContain("above the local ground")
    expect(RecordingRules.text()).not.toContain("above sea level")
  })

  it("names only account fields the format has", () => {
    const fields = Object.keys((schema as Record<string, { fields?: Record<string, unknown> }>).account.fields ?? {})
    // `observerSide` is a decor object's, not the account's: only the account's own are checked.
    const named = [...RecordingRules.text().matchAll(/`(observer(?:Count|Age|Occupation)\w*)`/g)].map(match => match[1])
    expect(named.length).toBeGreaterThan(0)
    for (const name of named) expect(fields).toContain(name)
  })

  it("asks for the observer always, by initials or the case's own label, with only fields the format has", () => {
    const file = RecordingRules.text()
    expect(file).toContain("`observer` says who saw it, and is always written")
    expect(file).toMatch(/a\s+private person is never named/)
    // "The witness" names no one: the observation is shown by its own title rather than as "the witness's".
    expect(file).toMatch(/a lone witness the case calls only "the witness" gets no\s+`title`/)
    const fields = Object.keys((schema as Record<string, { fields?: Record<string, unknown> }>).observer.fields ?? {})
    for (const field of ["title", "firstNames", "lastName", "gender"]) {
      expect(fields).toContain(field)
      expect(file).toContain(`\`${field}\``)
    }
  })

  it("states what the format page used to get wrong", () => {
    const file = RecordingRules.text()
    expect(file).toContain("FRACTIONS of the box")
    expect(file).toContain("metres above the GROUND")
    expect(file).toContain("WITHOUT declaring it")
    expect(file).not.toContain("pixels from the top-left of its")
  })

  it("names the thermal instrument, display and temperatures the format has", () => {
    const file = RecordingRules.text()
    expect(Instruments.byId("airborne-thermal-turret").id).toBe("airborne-thermal-turret")
    expect(Instruments.byId("airborne-thermal-turret").medium?.kind).toBe("thermal")
    expect(file).toContain('"airborne-thermal-turret"')
    const fields = schema as Record<string, { fields?: Record<string, unknown> }>
    expect(file).toContain("`thermalDisplay`")
    for (const field of ["gain", "levelC", "spanK", "polarity"]) {
      expect(Object.keys(fields.thermalDisplay.fields ?? {})).toContain(field)
      expect(file).toContain(`\`${field}\``)
    }
    expect(file).toContain("`temperatureC`")
    expect(file).toContain("`seaSurfaceTemperatureC`")
    expect(file).toContain("excessK")
  })

  it("tells a file that what is read off a video is measured, and a size under the resolution a bound only", () => {
    const file = RecordingRules.text()
    expect(file).toContain("is \"measured\"")
    expect(file).toContain("a bound only")
  })
})
