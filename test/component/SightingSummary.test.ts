import { describe, expect, it } from "vitest"
import { SightingSummary } from "../../src/component/SightingSummary.js"
import { sightingLabels_en } from "../../src/component/messages/SightingLabels_en.js"
import { Sighting } from "../../src/engine/model/Sighting.js"
import type { Weather } from "../../src/engine/model/Weather.js"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import { SaidTexts } from "../../src/engine/model/SaidText.js"
import { SceneNaming } from "../../src/component/messages/SceneNames.js"
import { sceneNames_fr } from "../../src/component/messages/SceneNames_fr.js"
import { decorParameterTexts_en } from "../../src/engine/model/messages/DecorParameterTexts_en.js"
import { decorParameterTexts_fr } from "../../src/engine/model/messages/DecorParameterTexts_fr.js"

/**
 * What the strip of chips under both components is allowed to say.
 *
 * Guards a rule that is easy to lose one `push` at a time: a chip states what was APPARENT, not
 * what the file happens to hold. Every weather field of a recording that says nothing about the
 * weather is a zero (see DEFAULT_WEATHER), so without the rule the summary opens with four chips
 * — cover, darkness, wind bearing, wind speed — all of them announcing nothing, ahead of the
 * handful that name the case, the observer and the instrument.
 */
describe("SightingSummary", () => {
  const summary = new SightingSummary(sightingLabels_en, new SceneNaming(), new SaidTexts(["en"]))

  const withWeather = (weather: Partial<Weather>): Sighting => {
    const sighting = Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }])
    sighting.weatherTrack.addKeyframe(0, { ...DEFAULT_WEATHER, ...weather })
    return sighting
  }

  const fields = (sighting: Sighting): string[] => summary.entriesFor(sighting, 0).map(entry => entry.field)
  const valueOf = (sighting: Sighting, field: string): string | undefined =>
    summary.entriesFor(sighting, 0).find(entry => entry.field === field)?.value

  describe("a time, said in words rather than as EDTF", () => {
    const worded = new SightingSummary(sightingLabels_en, new SceneNaming(), new SaidTexts(["en"]), undefined,
      { messages: sightingLabels_en, locale: "en" })

    it("shows the date and hour the field would say, not the ISO text", () => {
      const sighting = Sighting.create(undefined, [{ lat: 48.5, lng: 2.4 }])
      sighting.event.time = { year: 2015, month: 5, day: 31, hour: 0, minute: 50, second: 34 }
      const value = worded.entriesFor(sighting, 0).find(e => e.field === "obs-time")!.value
      expect(value).toBe("Sunday, May 31, 2015, 00:50:34")
    })
  })

  describe("the description", () => {
    it("is a chip of the summary showing only its first words, and keeps the whole text", () => {
      const sighting = Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }])
      sighting.event.description = "A silent disc hovered above the field for ten minutes."
      const entry = summary.entriesFor(sighting, 0).find(e => e.field === "description")!
      expect(entry.group).toBe("summary")
      expect(entry.value).toBe("A silent disc…")
      expect(entry.full).toBe("A silent disc hovered above the field for ten minutes.")
    })

    it("is not abbreviated when it is already short, and absent when there is none", () => {
      const sighting = Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }])
      sighting.event.description = "A light"
      expect(valueOf(sighting, "description")).toBe("A light")
      sighting.event.description = undefined
      expect(valueOf(sighting, "description")).toBeUndefined()
    })
  })

  describe("a quantity whose zero means absence", () => {
    it("says nothing about a sky nobody described", () => {
      // The whole point, in the shape the user saw it: an untouched recording used to open with
      // four weather chips stating zeroes.
      const entries = fields(Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }]))
      expect(entries.filter(field => field.startsWith("cloud") || field.startsWith("wind") || field.startsWith("precipitation"))).toEqual([])
    })

    it("states a cover the reader could see", () => {
      expect(valueOf(withWeather({ cloudCover: 0.35 }), "cloudCover")).toBe("35 %")
    })

    it("drops a cover too thin to round to a whole per cent", () => {
      // Rounded, not raw: the chip would have printed "0 %", which reads as a stated fact.
      expect(fields(withWeather({ cloudCover: 0.004 }))).not.toContain("cloudCover")
    })

    it("drops a calm", () => {
      expect(fields(withWeather({ windSpeed: 0 }))).not.toContain("windSpeed")
    })
  })

  describe("a quantity that only qualifies another", () => {
    it("keeps due north as a bearing while the wind blows", () => {
      // 0 is a real direction here — rule 1 must NOT be applied to it.
      expect(valueOf(withWeather({ windSpeed: 4, windDirectionDeg: 0 }), "windDirection")).toBe("0")
    })

    it("drops the bearing once the air is still", () => {
      expect(fields(withWeather({ windDirectionDeg: 270 }))).not.toContain("windDirection")
    })

    it("keeps white clouds' darkness while there are clouds", () => {
      expect(valueOf(withWeather({ cloudCover: 0.8, cloudDarkness: 0 }), "cloudDarkness")).toBe("0 %")
    })

    it("drops the deck's character and height when there is no deck", () => {
      const entries = fields(withWeather({ cloudDarkness: 0.6, cloudBaseM: 1200 }))
      expect(entries).not.toContain("cloudDarkness")
      expect(entries).not.toContain("cloudBase")
    })

    it("keeps the base once any one of the three decks shows", () => {
      // The decks overlap, so no total is computed from them — any one is enough.
      expect(valueOf(withWeather({ highCloudCover: 0.4, cloudBaseM: 1200 }), "cloudBase")).toBe("1200")
    })

    it("ties the crystals' alignment to the high deck alone, at 0 % as at any other value", () => {
      expect(valueOf(withWeather({ highCloudCover: 0.4, iceCrystalAlignment: 0 }), "iceCrystalAlignment")).toBe("0 %")
      expect(fields(withWeather({ cloudCover: 0.9, iceCrystalAlignment: 0.5 }))).not.toContain("iceCrystalAlignment")
    })

    it("names a rain that falls", () => {
      const raining = withWeather({ precipitationType: "rain", precipitationIntensity: 0.4 })
      expect(valueOf(raining, "precipitationType")).toBe("Rain")
      expect(valueOf(raining, "precipitationIntensity")).toBe("40 %")
    })

    it("names no rain that isn't falling", () => {
      // The renderer draws nothing at zero intensity, so a "Rain" chip would contradict the very
      // picture it sits under.
      expect(fields(withWeather({ precipitationType: "rain", precipitationIntensity: 0 }))).not.toContain("precipitationType")
    })
  })

  describe("what is held in front of the instrument", () => {
    const pose = { lat: 49.26, lng: 4.03, elevationM: 0, headingDeg: 145, pitchDeg: 52, fovDeg: 5 }

    it("is a chip while a filter is held up, and gone once it is taken off", () => {
      const sighting = Sighting.create(undefined, [{ lat: 49.26, lng: 4.03 }])
      sighting.observerTrack.addKeyframe(0, { ...pose, filter: "solar-visual" })
      sighting.observerTrack.addKeyframe(1000, { ...pose, filter: "none" })
      const at = (timeMs: number) => summary.entriesFor(sighting, timeMs).find(entry => entry.field === "filter")
      expect(at(0)?.label).toBe(sightingLabels_en.filter)
      expect(at(0)?.value).toBe(sightingLabels_en.filterSolarVisual)
      expect(at(1000)).toBeUndefined()
    })

    it("is absent for a pose that names none", () => {
      const sighting = Sighting.create(undefined, [{ lat: 49.26, lng: 4.03 }])
      sighting.observerTrack.addKeyframe(0, pose)
      expect(fields(sighting)).not.toContain("filter")
    })
  })

  describe("the observer's speed", () => {
    /** An observer going north `metres` in ten seconds, steadily (two keyframes on one straight line). */
    const going = (metres: number): Sighting => {
      const sighting = Sighting.create(undefined, [{ lat: 49.1, lng: 2.75 }])
      const pose = { lng: 2.75, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 }
      sighting.observerTrack.addKeyframe(0, { ...pose, lat: 49.1 })
      sighting.observerTrack.addKeyframe(10000, { ...pose, lat: 49.1 + metres / 111320 })
      return sighting
    }
    const speedAt = (sighting: Sighting, timeMs: number) => summary.entriesFor(sighting, timeMs).find(entry => entry.field === "speed")

    it("is a chip in km/h once the observer goes faster than a walk", () => {
      const entry = speedAt(going(294), 5000)
      expect(entry?.group).toBe("location")
      expect(entry?.unit).toBe("km/h")
      // 294 m in 10 s is 106 km/h on average; the track's own curve is not straight in time, but near the middle it is close.
      expect(Number(entry?.value)).toBeGreaterThan(95)
      expect(Number(entry?.value)).toBeLessThan(170)
    })

    it("says nothing of a walk, nor of standing still", () => {
      expect(speedAt(going(14), 5000)).toBeUndefined()
      expect(speedAt(going(0), 5000)).toBeUndefined()
    })
  })

  describe("a coordinate, where zero is a value and not a gap", () => {
    it("keeps a heading of due north", () => {
      const sighting = Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }])
      sighting.observerTrack.addKeyframe(0, { lat: 32.4, lng: -86.3, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 })
      expect(valueOf(sighting, "heading")).toBe("0")
      expect(valueOf(sighting, "pitch")).toBe("0")
    })

    it("says which way a heading faces, to the sixteenth of a turn, in the reader's own letters", () => {
      const sighting = Sighting.create(undefined, [{ lat: 48.85, lng: 2.35 }])
      sighting.observerTrack.addKeyframe(0, { lat: 48.85, lng: 2.35, elevationM: 0, headingDeg: 157, pitchDeg: 0, fovDeg: 60 })
      const unitOf = (reader: SightingSummary) => reader.entriesFor(sighting, 0).find(entry => entry.field === "heading")?.unit
      expect(unitOf(summary)).toBe("° (SSE)")
      expect(unitOf(new SightingSummary(sightingLabels_en, new SceneNaming(sceneNames_fr), new SaidTexts(["fr"])))).toBe("° (SSE)")
      sighting.observerTrack.addKeyframe(0, { lat: 48.85, lng: 2.35, elevationM: 0, headingDeg: 250, pitchDeg: 0, fovDeg: 60 })
      expect(unitOf(summary)).toBe("° (WSW)")
      expect(unitOf(new SightingSummary(sightingLabels_en, new SceneNaming(sceneNames_fr), new SaidTexts(["fr"])))).toBe("° (OSO)")
    })

    it("keeps Greenwich's own offset", () => {
      const sighting = Sighting.create(undefined, [{ lat: 51.5, lng: 0 }])
      sighting.event.utcOffsetHours = 0
      expect(valueOf(sighting, "utcOffsetHours")).toBe("0")
    })

    it("writes a coordinate in degrees, minutes and seconds with its hemisphere", () => {
      const sighting = Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }])
      sighting.observerTrack.addKeyframe(0, { lat: 32.4, lng: -86.3, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 })
      expect(valueOf(sighting, "lat")).toBe("32°24′00″ N")
      expect(valueOf(sighting, "lng")).toBe("86°18′00″ W")
    })

    it("keeps a longitude on the prime meridian", () => {
      const sighting = Sighting.create(undefined, [{ lat: 51.5, lng: 0 }])
      sighting.observerTrack.addKeyframe(0, { lat: 51.5, lng: 0, elevationM: 0, headingDeg: 12, pitchDeg: 3, fovDeg: 60 })
      expect(valueOf(sighting, "lng")).toBe("0°00′00″ E")
    })
  })

  describe("the decor listing", () => {
    /** A field of lavender, as Valensole's own recording holds it: eighty rows and a tractor. */
    const inAField = (): Sighting => {
      const sighting = Sighting.create(undefined, [{ lat: 43.83, lng: 5.98 }])
      for (let row = 0; row < 80; row++) {
        sighting.decor.push({ id: `row${row}`, kind: "crop", title: { en: "Lavender field" }, eastM: row * 2, northM: 12 })
      }
      sighting.decor.push({ id: "tractor", kind: "vehicle", title: { en: "The tractor" }, eastM: -3, northM: 1 })
      return sighting
    }

    it("says nothing to a reader who cannot pick", () => {
      // What the user saw in production: ninety-one chips under the render, eighty of them
      // reading the same thing. The field is in the render, where it can be looked at.
      expect(summary.entriesFor(inAField(), 0).filter(entry => entry.group === "decor")).toEqual([])
    })

    it("lists every object for a caller that can open one", () => {
      const listed = summary.entriesFor(inAField(), 0, { decorPicker: true }).filter(entry => entry.group === "decor")
      expect(listed).toHaveLength(81)
      expect(listed.at(-1)!.field).toBe("decor:tractor")
    })

    it("describes the one object a caller points at, whether or not it can pick", () => {
      // The selection is not the picker: the editor's chips detail what it has open, and that
      // stays true of any caller that names one.
      const fields = summary.entriesFor(inAField(), 0, { decorId: "tractor" }).filter(entry => entry.group === "decor")
      expect(fields.map(entry => entry.field)).toContain("decorBase.eastM")
    })
  })

  describe("the phenomenon", () => {
    const reading = (): Sighting => {
      const sighting = Sighting.create(undefined, [{ lat: 45.1, lng: -123.3 }])
      sighting.interpretation = {
        title: { en: "A model" },
        bodies: [{ id: "model", title: { en: "The model" }, model: { id: "ufoathome-mcminnville-object" }, track: [{ t: 0, eastM: 1, northM: 2, sizeM: { widthM: 0.12, lengthM: 0.12, heightM: 0.04 } }] }]
      }
      return sighting
    }

    it("lists the bodies of the interpretation with their model and size, when the caller asks", () => {
      const entries = summary.entriesFor(reading(), 0, { phenomena: true }).filter(entry => entry.group === "phenomenon")
      expect(entries).toEqual([expect.objectContaining({ field: "body:model", label: "The model", value: "ufoathome-mcminnville-object, 0.12 m" })])
    })

    it("says nothing of them to a caller that does not ask: a player draws them", () => {
      expect(summary.entriesFor(reading(), 0).some(entry => entry.group === "phenomenon")).toBe(false)
    })
  })

  describe("the properties a decor object's kind publishes", () => {
    const withDecor = (decor: object): Sighting => {
      const sighting = Sighting.create(undefined, [{ lat: 32.4, lng: -86.3 }])
      sighting.decor = [{ id: "d1", kind: "building", eastM: 0, northM: 0, ...decor } as Sighting["decor"][number]]
      return sighting
    }
    // Given the words of the decor's parameters, as the editor gives them once loaded (see DecorParameterSets).
    const english = new SightingSummary(sightingLabels_en, new SceneNaming(), new SaidTexts(["en"]), undefined, undefined, decorParameterTexts_en)
    const entries = (sighting: Sighting) => english.entriesFor(sighting, 0, { decorId: "d1" })

    it("states what the object states, each as a chip that leads to its own field, with its unit", () => {
      const sighting = withDecor({ floors: 3 })
      expect(entries(sighting).find(entry => entry.field === "decorParam.floors")).toMatchObject({ label: "Floors", value: "3" })
      const car = withDecor({ kind: "vehicle", windows: { "front-left": 40 } })
      expect(entries(car).find(entry => entry.field === "decorParam.windows.front-left")).toMatchObject({ label: "Windows Front-left", value: "40", unit: "%" })
    })

    it("says nothing of what is not stated, as before", () => {
      expect(entries(withDecor({})).map(entry => entry.field).filter(field => field.startsWith("decorParam."))).toEqual([])
    })

    it("says what a bridge states, which the summary could not before, and names a choice by its label", () => {
      const bridge = withDecor({ kind: "bridge", bridge: { railing: { heightM: 1.4 } } })
      expect(entries(bridge).find(entry => entry.field === "decorParam.bridge.railing.heightM")).toMatchObject({ value: "1.4", unit: "m" })
      const wire = withDecor({ kind: "wire", wire: { poles: "none" } })
      expect(entries(wire).find(entry => entry.field === "decorParam.wire.poles")).toMatchObject({ label: "Poles", value: "None" })
    })

    it("reads a label in the language asked for", () => {
      const french = new SightingSummary(sightingLabels_en, new SceneNaming(), new SaidTexts(["fr", "en"]), undefined, undefined, decorParameterTexts_fr)
      const found = french.entriesFor(withDecor({ floors: 3 }), 0, { decorId: "d1" }).find(entry => entry.field === "decorParam.floors")
      expect(found?.label).toBe("Étages")
    })
  })
})
