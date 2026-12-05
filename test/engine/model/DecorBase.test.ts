import { describe, expect, test } from "vitest"
import { DecorBase } from "../../../src/engine/model/DecorBase.js"
import { DecorBaseParameterSets } from "../../../src/engine/model/DecorBaseParameterSets.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"
import { resolveDecorHeadlightsAt } from "../../../src/engine/model/Decor.js"
import type { DecorBaseContext } from "../../../src/engine/model/DecorBase.js"
import type { NumberParameter } from "../../../src/engine/interpretation/Parameters.js"
import { UFO_LANGUAGES } from "../../../src/i18n/MessageCatalog.js"
import { ParameterTexts } from "../../../src/engine/interpretation/Parameters.js"
import { DECOR_PARAMETER_TEXTS } from "../../../src/engine/model/messages/DecorParameterTexts.js"

const still = (extra: Partial<DecorObject> = {}): DecorObject => ({ id: "d", kind: "building", eastM: 10, northM: 20, headingDeg: 30, ...extra })
const aircraft = (): DecorObject => ({
  id: "a", kind: "aircraft", eastM: 0, northM: 0,
  track: [{ t: 0, eastM: 0, northM: 0, altitudeM: 100, headingDeg: 90 }, { t: 10000, eastM: 1000, northM: 0, altitudeM: 200, headingDeg: 90 }]
})

describe("DecorBase", () => {
  test("a car's wheel is on the left unless it says otherwise, and the panel says so", () => {
    const car: DecorObject = { id: "c", kind: "vehicle", eastM: 0, northM: 0 }
    expect(DecorBase.viewOf(car, 0).steering).toBe("left")
    const right = DecorBase.apply(car, { ...DecorBase.viewOf(car, 0), steering: "right" }, "steering", 0)
    expect(right.steering).toBe("right")
    expect(DecorBase.viewOf(right, 0).steering).toBe("right")
  })

  test("a vehicle is drawn unless it says otherwise, and the panel takes it out of the picture and puts it back", () => {
    const car = { id: "car", kind: "vehicle", eastM: 0, northM: 0 } as DecorObject
    expect(DecorBase.viewOf(car, 0).drawn).toBe(true)
    const hidden = DecorBase.apply(car, { ...DecorBase.viewOf(car, 0), drawn: false }, "drawn", 0)
    expect(hidden.drawn).toBe(false)
    expect(DecorBase.apply(hidden, { ...DecorBase.viewOf(hidden, 0), drawn: true }, "drawn", 0)).toEqual(car)
    const drawn = DecorBaseParameterSets.BASE.parameters.find(candidate => candidate.key === "drawn") as unknown as { visibleWhen: (view: unknown, context: unknown) => boolean }
    expect(drawn.visibleWhen({}, { kind: "vehicle" })).toBe(true)
    expect(drawn.visibleWhen({}, { kind: "aircraft" })).toBe(true)
    expect(drawn.visibleWhen({}, { kind: "tree" })).toBe(false)
  })

  test("headlights on auto go by the Sun: on from the dusk, off by day, and the panel shows auto", () => {
    const car = { id: "car", kind: "vehicle", eastM: 0, northM: 0, headlights: "auto" } as DecorObject
    expect(DecorBase.viewOf(car, 0, -10).headlights).toBe("auto")
    expect(resolveDecorHeadlightsAt(car, 0, -10)).toBe("dipped")
    expect(resolveDecorHeadlightsAt(car, 0, 30)).toBe("off")
  })

  test("setting a car's indicators at the playhead writes a keyframe there, as its headlights", () => {
    const car: DecorObject = { id: "c", kind: "vehicle", eastM: 0, northM: 0 }
    const view = { ...DecorBase.viewOf(car, 3000), indicators: "left" as const }
    expect(DecorBase.apply(car, view, "indicators", 3000).indicatorKeyframes).toEqual([{ t: 3000, mode: "left" }])
  })

  test("starting or stopping a car at the playhead keyframes the engine it has, and states none it has not", () => {
    const silent: DecorObject = { id: "c", kind: "vehicle", eastM: 0, northM: 0 }
    expect(DecorBase.viewOf(silent, 0).engine).toBe("")
    expect(DecorBase.apply(silent, { ...DecorBase.viewOf(silent, 0), engine: "running" }, "engine", 0)).toBe(silent)
    const heard: DecorObject = { ...silent, engine: { kind: "car" } }
    expect(DecorBase.viewOf(heard, 0).engine).toBe("running")
    const stopped = DecorBase.apply(heard, { ...DecorBase.viewOf(heard, 4000), engine: "stopped" }, "engine", 4000)
    expect(stopped.engine).toEqual({ kind: "car", keyframes: [{ t: 4000, running: false }] })
    expect(DecorBase.viewOf(stopped, 5000).engine).toBe("stopped")
    expect(DecorBase.viewOf(stopped, 1000).engine).toBe("running")
  })

  test("the view of a still object is where it stands, a hundredth of a metre at most", () => {
    const view = DecorBase.viewOf(still({ eastM: 10.123456 }), 5000)
    expect([view.eastM, view.northM, view.altitudeM, view.headingDeg]).toEqual([10.12, 20, 0, 30])
  })

  test("the view of an object that moves is where it is at the playhead", () => {
    const view = DecorBase.viewOf(aircraft(), 5000)
    expect([view.eastM, view.altitudeM]).toEqual([500, 150])
  })

  test("editing the east of a still object writes its own field and leaves the rest of what it states alone", () => {
    const decor = still({ color: "#ff0000", sizeM: { widthM: 6 } })
    const view = DecorBase.viewOf(decor, 0)
    view.eastM = 12
    expect(DecorBase.apply(decor, view, "eastM", 0)).toEqual({ ...decor, eastM: 12, northM: 20, headingDeg: 30 })
  })

  test("giving a still object an altitude starts a trajectory of a single keyframe, which is what 'it sits up there' means", () => {
    const decor = still()
    const view = DecorBase.viewOf(decor, 2000)
    view.altitudeM = 50
    const edited = DecorBase.apply(decor, view, "altitudeM", 2000)
    expect(edited.track).toEqual([{ t: 2000, eastM: 10, northM: 20, altitudeM: 50, headingDeg: 30 }])
    expect(edited.eastM).toBe(10)
  })

  test("an edit of an object that moves is a keyframe at the playhead, replacing one there", () => {
    const decor = aircraft()
    const view = DecorBase.viewOf(decor, 10000)
    view.eastM = 1500
    const edited = DecorBase.apply(decor, view, "eastM", 10000)
    expect(edited.track!.map(keyframe => [keyframe.t, keyframe.eastM])).toEqual([[0, 0], [10000, 1500]])
  })

  test("the heading is kept within a turn", () => {
    const decor = still()
    const view = DecorBase.viewOf(decor, 0)
    view.headingDeg = -90
    expect(DecorBase.apply(decor, view, "headingDeg", 0).headingDeg).toBe(270)
  })

  test("a width states one axis and the others stay unmeasured; clearing the last states no size", () => {
    const decor = still()
    const view = DecorBase.viewOf(decor, 0)
    view.sizeM = { widthM: 8 }
    const sized = DecorBase.apply(decor, view, "sizeM.widthM", 0)
    expect(sized.sizeM).toEqual({ widthM: 8, lengthM: undefined, heightM: undefined })
    const cleared = DecorBase.viewOf(sized, 0)
    cleared.sizeM = undefined
    expect(DecorBase.apply(sized, cleared, "sizeM.widthM", 0).sizeM).toBeUndefined()
  })

  test("renaming an object restates nothing else", () => {
    const decor = still({ color: "#00ff00" })
    const view = DecorBase.viewOf(decor, 0)
    view.title = { fr: "Grange" }
    view.color = "#123456"
    expect(DecorBase.apply(decor, view, "title", 0)).toEqual({ ...decor, title: { fr: "Grange" } })
  })

  test("the lamp switch is a keyframe at this instant, replacing one there and keeping the others sorted", () => {
    const decor = still({ kind: "streetlight", litKeyframes: [{ t: 5000, lit: true }, { t: 0, lit: false }] })
    const view = DecorBase.viewOf(decor, 5000)
    view.lit = false
    expect(DecorBase.apply(decor, view, "lit", 5000).litKeyframes).toEqual([{ t: 0, lit: false }, { t: 5000, lit: false }])
  })

  test("a rig of lamps is recognised by the lamps it made, and the rig 'none' takes them away", () => {
    const decor = aircraft()
    const view = DecorBase.viewOf(decor, 0)
    expect(view.lightRig).toBe("")
    view.lightRig = "airliner"
    const lit = DecorBase.apply(decor, view, "lightRig", 0)
    expect(lit.lights!.length).toBeGreaterThan(0)
    expect(DecorBase.rigOf(lit)).toBe("airliner")
    const stripped = DecorBase.viewOf(lit, 0)
    stripped.lightRig = ""
    expect(DecorBase.apply(lit, stripped, "lightRig", 0).lights).toBeUndefined()
  })

  test("only a kind that can hold an observer states a seat", () => {
    const tree = still({ kind: "tree" })
    const view = DecorBase.viewOf(tree, 0)
    view.observerSide = "front"
    expect(DecorBase.apply(tree, view, "observerSide", 0).observerSide).toBeUndefined()
    const house = still()
    const inside = DecorBase.viewOf(house, 0)
    inside.observerSide = "front"
    expect(DecorBase.apply(house, inside, "observerSide", 0).observerSide).toBe("front")
  })
})

describe("DecorBase model", () => {
  const house = (): DecorObject => ({ id: "h", kind: "building", eastM: 0, northM: 10 })

  test("choosing a catalogue model states its id and no more", () => {
    const view = DecorBase.viewOf(house(), 0)
    view.model = { id: "some-house" }
    expect(DecorBase.apply(house(), view, "model.id", 0).model).toEqual({ id: "some-house" })
  })

  test("choosing a catalogue model replaces a model at an address, and emptying the choice leaves none", () => {
    const addressed = { ...house(), model: { url: "https://example.test/shed.glb", credit: { title: "Shed", license: "CC0 1.0" } } }
    const view = DecorBase.viewOf(addressed, 0)
    view.model = { ...view.model, id: "some-house" }
    expect(DecorBase.apply(addressed, view, "model.id", 0).model).toEqual({ id: "some-house" })
    view.model = undefined
    expect(DecorBase.apply(addressed, view, "model.id", 0).model).toBeUndefined()
  })

  test("an address is stated whole, with its credit", () => {
    const view = DecorBase.viewOf(house(), 0)
    view.model = { url: "https://example.test/shed.glb", credit: { title: "Shed", license: "CC0 1.0" } }
    expect(DecorBase.apply(house(), view, "model", 0).model).toEqual(view.model)
  })
})

describe("DecorBaseParameterSets", () => {
  const context = (traits: Partial<DecorBaseContext["traits"]> = {}): DecorBaseContext => ({
    kind: "building", natural: { widthM: 6, lengthM: 7, heightM: 9 }, traits: { color: true, lit: false, headlights: false, lights: false, observerSide: true, ...traits },
    lightRigs: [], seats: DecorBaseParameterSets.seatsFor("building"), models: []
  })
  const spec = (key: string) => [...DecorBaseParameterSets.BASE.parameters, ...DecorBaseParameterSets.STATE.parameters].find(candidate => candidate.key === key)!

  test("a size is left empty with the shape's own measure to show, greyed", () => {
    const width = spec("sizeM.widthM") as NumberParameter
    expect(width.effective!({}, context())).toBe(6)
    expect(width.required).toBe(false)
  })

  test("a colour is for the built-in shape, a lamp switch for what has one, a seat for what has a room", () => {
    expect(spec("color").visibleWhen!({}, context({ color: true }))).toBe(true)
    expect(spec("color").visibleWhen!({}, context({ color: false }))).toBe(false)
    expect(spec("lit").visibleWhen!({}, context({ lit: false }))).toBe(false)
    expect(spec("observerSide").visibleWhen!({}, context({ observerSide: false }))).toBe(false)
  })

  test("the seats are those of the kind: a vehicle's are its four doors, never the windscreen", () => {
    expect(DecorBaseParameterSets.seatsFor("vehicle").map(seat => seat.value)).toEqual(["front-left", "front-right", "behind-left", "behind-right"])
  })

  test("every label is said in the four languages", async () => {
    for (const language of UFO_LANGUAGES) {
      const texts = await DECOR_PARAMETER_TEXTS.load(language)
      for (const set of [DecorBaseParameterSets.BASE, DecorBaseParameterSets.STATE]) expect(ParameterTexts.missing(set, texts), language).toEqual([])
    }
  })
})

describe("the headlights of a vehicle in the editor", () => {
  const car = (overrides: Partial<DecorObject> = {}): DecorObject => ({ id: "car", kind: "vehicle", eastM: 0, northM: 0, ...overrides })
  const context = (traits: Partial<DecorBaseContext["traits"]> = {}): DecorBaseContext => ({
    kind: "vehicle", traits: { color: true, lit: true, headlights: true, lights: false, observerSide: true, ...traits }, lightRigs: [], seats: [], models: []
  })
  const spec = (key: string) => DecorBaseParameterSets.STATE.parameters.find(candidate => candidate.key === key)!

  test("shows the setting at the playhead, whatever the object was written with", () => {
    expect(DecorBase.viewOf(car(), 0).headlights).toBe("off")
    expect(DecorBase.viewOf(car({ lit: true }), 0).headlights).toBe("dipped")
    expect(DecorBase.viewOf(car({ headlights: "main" }), 0).headlights).toBe("main")
    const keyed = car({ headlightKeyframes: [{ t: 0, mode: "dipped" }, { t: 5000, mode: "position" }] })
    expect(DecorBase.viewOf(keyed, 2000).headlights).toBe("dipped")
    expect(DecorBase.viewOf(keyed, 6000).headlights).toBe("position")
  })

  test("writes a change as a keyframe of its own at the playhead, and no other field", () => {
    const decor = car({ lit: true })
    const view = DecorBase.viewOf(decor, 3000)
    view.headlights = "main"
    const edited = DecorBase.apply(decor, view, "headlights", 3000)
    expect(edited.headlightKeyframes).toEqual([{ t: 3000, mode: "main" }])
    expect(edited.lit).toBe(true)
    expect(edited.litKeyframes).toBeUndefined()
    // Another change at the same instant replaces it, and a later one is added in order.
    const again = DecorBase.viewOf(edited, 3000)
    again.headlights = "fog"
    const replaced = DecorBase.apply(edited, again, "headlights", 3000)
    expect(replaced.headlightKeyframes).toEqual([{ t: 3000, mode: "fog" }])
    const later = DecorBase.viewOf(replaced, 9000)
    later.headlights = "off"
    expect(DecorBase.apply(replaced, later, "headlights", 9000).headlightKeyframes).toEqual([{ t: 3000, mode: "fog" }, { t: 9000, mode: "off" }])
  })

  test("offers the five settings and auto, to a vehicle and to no other kind, in place of the lit switch", () => {
    const headlights = spec("headlights") as unknown as { visibleWhen: (view: unknown, context: unknown) => boolean, choices: { value: string }[] }
    expect(headlights.choices.map(choice => choice.value)).toEqual(["auto", "off", "position", "dipped", "main", "fog"])
    expect(headlights.visibleWhen({}, context())).toBe(true)
    expect(headlights.visibleWhen({}, context({ headlights: false }))).toBe(false)
    const lit = spec("lit") as unknown as { visibleWhen: (view: unknown, context: unknown) => boolean }
    expect(lit.visibleWhen({}, context())).toBe(false)
    expect(lit.visibleWhen({}, { ...context({ headlights: false }), kind: "streetlight" })).toBe(true)
  })

  test("says what each setting is called in the four languages", async () => {
    for (const language of UFO_LANGUAGES) {
      const texts = await DECOR_PARAMETER_TEXTS.load(language) as unknown as Record<string, string>
      for (const mode of ["off", "position", "dipped", "main", "fog"] as const) expect(texts[DecorBaseParameterSets.HEADLIGHT_LABELS[mode] as string], mode).toBeTruthy()
    }
    const french = await DECOR_PARAMETER_TEXTS.load("fr") as unknown as Record<string, string>
    expect(french[DecorBaseParameterSets.HEADLIGHT_LABELS.dipped as string]).toBe("Feux de croisement")
    expect(french[DecorBaseParameterSets.HEADLIGHT_LABELS.main as string]).toBe("Feux de route")
  })
})

describe("a public lamp a survey brought, in the editor", () => {
  const surveyed: DecorObject = { id: "ign-1", kind: "streetlight", eastM: 0, northM: 0, origin: "ign-lidar-topo" }

  test("is shown lit when its photocell has switched it on, and out by day", () => {
    expect(DecorBase.viewOf(surveyed, 0, -12).lit).toBe(true)
    expect(DecorBase.viewOf(surveyed, 0, 30).lit).toBe(false)
  })

  test("is the author's once switched: the Sun no longer decides", () => {
    const off = DecorBase.apply(surveyed, { ...DecorBase.viewOf(surveyed, 0, -12), lit: false }, "lit", 0)
    expect(DecorBase.viewOf(off, 0, -12).lit).toBe(false)
  })

  test("has its own lamp as the street lamp's rig, which choosing again does not double", () => {
    expect(DecorBase.viewOf(surveyed, 0).lightRig).toBe(DecorBase.STREETLIGHT_RIG)
    const kept = DecorBase.apply(surveyed, { ...DecorBase.viewOf(surveyed, 0), lightRig: DecorBase.STREETLIGHT_RIG }, "lightRig", 0)
    expect(kept.lights).toBeUndefined()
  })

  test("is a column whose lamp is out when no lights are chosen", () => {
    const none = DecorBase.apply(surveyed, { ...DecorBase.viewOf(surveyed, 0), lightRig: "" }, "lightRig", 0)
    expect(DecorBase.viewOf(none, 0, -12).lit).toBe(false)
  })
})
