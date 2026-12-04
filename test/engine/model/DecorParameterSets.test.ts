import { describe, expect, test } from "vitest"
import { FacadeLayout } from "../../../src/engine/model/FacadeLayout.js"
import { DecorParameterSets } from "../../../src/engine/model/DecorParameterSets.js"
import { FIXED_WINDOW_MIN_OPACITY_PERCENT } from "../../../src/engine/model/Decor.js"
import type { DecorKind } from "../../../src/engine/model/Decor.js"
import { Parameters } from "../../../src/engine/interpretation/Parameters.js"
import type { NumberParameter } from "../../../src/engine/interpretation/Parameters.js"

const keys = (kind: DecorKind, extra: object = {}) => DecorParameterSets.of({ kind, ...extra })?.parameters.map(spec => spec.key)

describe("DecorParameterSets", () => {
  test("a building has floors, its walls, its roof, and its interior: which way the witness looks from their window, and the windows one at a time", () => {
    // The window the witness observes from is not a field: it is a window picked in the scene, through its menu (see SightingEditorElement.observeFromWindow).
    expect(keys("building")).toEqual(["floors", "facade.color", "facade.openings", "roof.shape", "roof.riseM", "roof.ridge", "roof.color",
      "observerFacing",
      "window.face", "window.floor", "window.bay", "window.open", "window.shutters", "window.curtains", "window.lamp", "window.light.level", "window.light.tint"])
  })

  test("the interior asks where the witness stands only once they are in, a window's state only of a facade whose windows can be stated, and the lamp's light only of a lamp not off", () => {
    const set = DecorParameterSets.of({ kind: "building" })!
    const shown = (key: string, element: object, context?: object): boolean => set.parameters.find(spec => spec.key === key)!.visibleWhen?.(element as never, context) ?? true
    expect(shown("observerFacing", {})).toBe(false)
    expect(shown("observerFacing", { observerSide: "front" })).toBe(true)
    expect(shown("window.open", {}, { windows: false, windowPicked: true })).toBe(false)
    expect(shown("window.open", {}, { windows: true, windowPicked: true })).toBe(true)
    expect(shown("window.light.level", { window: { lamp: "off" } }, { windows: true, windowPicked: true })).toBe(false)
    expect(shown("window.light.level", { window: {} }, { windows: true, windowPicked: true })).toBe(true)
  })

  test("a building's window is set only once one is picked, and its Window part says so until then", () => {
    const set = DecorParameterSets.of({ kind: "building" })!
    const shown = (key: string, context: object): boolean => set.parameters.find(spec => spec.key === key)!.visibleWhen!({} as never, context)
    const note = set.notes!.find(candidate => candidate.text === "noWindowPicked")!
    expect(shown("window.face", { windows: true })).toBe(false)
    expect(note.visibleWhen!({} as never, { windows: true })).toBe(true)
    expect(shown("window.face", { windows: true, windowPicked: true })).toBe(true)
    expect(note.visibleWhen!({} as never, { windows: true, windowPicked: true })).toBe(false)
    expect(note.visibleWhen!({} as never, { windows: false })).toBe(false)
  })

  test("bounds the floors and the bays of a window by the facade the building is drawn with", () => {
    const set = DecorParameterSets.of({ kind: "building" })!
    const bounds = (key: string, element: object) => (set.parameters.find(spec => spec.key === key) as NumberParameter).bounds!(element as never, { facade: new FacadeLayout(15, 9, 12) })
    expect(bounds("window.floor", {}).max).toBe(3)
    expect(bounds("window.bay", { window: { face: "front" } }).max).toBe(5)
    expect(bounds("window.bay", { window: { face: "left" } }).max).toBe(3)
  })

  test("the rise of a roof is asked of a pitched one only, the side of its ridge of a gable only, and the kind of facade of any building", () => {
    const set = DecorParameterSets.of({ kind: "building" })!
    const shown = (key: string, element: object): boolean => set.parameters.find(spec => spec.key === key)!.visibleWhen?.(element as never) ?? true
    expect(shown("roof.riseM", {})).toBe(false)
    expect(shown("roof.riseM", { roof: { shape: "hip" } })).toBe(true)
    expect(shown("roof.ridge", { roof: { shape: "hip" } })).toBe(false)
    expect(shown("roof.ridge", { roof: { shape: "gable" } })).toBe(true)
    // A building that states no facade has a house's walls from a storey high (see DecorSystem.facadeOf): its kind is asked of every building,
    // a bare wall or none among them, which is how a warehouse written by hand says it has no windows.
    expect(shown("facade.openings", {})).toBe(true)
    const kinds = (set.parameters.find(spec => spec.key === "facade.openings") as unknown as { choices: { value: string }[] }).choices.map(choice => choice.value)
    expect(kinds).toEqual(["tall", "lancet", "plain", "none"])
  })

  test("a building drawn as a model has neither the walls nor the roof of the built-in shape", () => {
    expect(DecorParameterSets.of({ kind: "building", model: { id: "house" } })).toBeUndefined()
  })

  test("a vehicle has windows on its six openings, and the windscreen and rear window never open", () => {
    const set = DecorParameterSets.of({ kind: "vehicle" })!
    const bound = (key: string) => (set.parameters.find(spec => spec.key === key) as NumberParameter).min
    expect(set.parameters.map(spec => spec.key).filter(key => key.startsWith("windows."))).toEqual(["windows.front", "windows.behind", "windows.front-left", "windows.front-right", "windows.behind-left", "windows.behind-right"])
    expect(bound("windows.front")).toBe(FIXED_WINDOW_MIN_OPACITY_PERCENT)
    expect(bound("windows.behind")).toBe(FIXED_WINDOW_MIN_OPACITY_PERCENT)
    expect(bound("windows.front-left")).toBe(0)
  })

  test("a vehicle is heard running or not, and how loud, whatever it is drawn as", () => {
    expect(keys("vehicle", { model: { id: "kenney-car-kit-sedan" } })).toEqual(["engine.kind", "engine.noise"])
    const noise = DecorParameterSets.of({ kind: "vehicle", model: { id: "kenney-car-kit-sedan" } })!.parameters.find(spec => spec.key === "engine.noise")!
    // Its loudness means nothing for a parked car: it is not drawn until there is an engine.
    expect(noise.visibleWhen!({})).toBe(false)
    expect(noise.visibleWhen!({ engine: { kind: "van" } })).toBe(true)
    expect(noise.visibleWhen!({ engine: {} })).toBe(true)
  })

  test("another observer says where their own recording is", () => {
    expect(keys("observer")).toEqual(["sightingUrl"])
  })

  test("an aircraft says what it sounds like in flight, and silent is one of the answers", () => {
    const set = DecorParameterSets.of({ kind: "aircraft" })!
    expect(set.parameters.map(spec => spec.key)).toEqual(["aircraftSound"])
    const sound = set.parameters[0] as unknown as { choices: { value: string }[] }
    expect(sound.choices.map(choice => choice.value)).toContain("silent")
    expect(sound.choices.map(choice => choice.value)).toContain("helicopter-light")
  })

  test("a bridge and an overhead line have the settings their structure takes", () => {
    expect(keys("bridge")).toEqual(["bridge.spanM", "bridge.deckThicknessM", "bridge.railing.heightM", "bridge.railing.postSpacingM", "bridge.railing.rails"])
    expect(keys("wire")).toEqual(["wire.poles", "wire.diameterM", "wire.poleHeightM"])
  })

  test("kinds that have none say none, and a model drops what belonged to the shape", () => {
    expect(DecorParameterSets.of({ kind: "tree" })).toBeUndefined()
    expect(DecorParameterSets.of({ kind: "building", model: { id: "catalogue-house" } })).toBeUndefined()
    // A bridge's structure is its own, whatever the shape of a model that stands in for it.
    expect(keys("bridge", { model: { id: "catalogue-bridge" } })).toContain("bridge.spanM")
  })

  test("what a model publishes is added to what its kind has", () => {
    const published = { parameters: [{ type: "number" as const, key: "mastM", label: "Mast", min: 1, max: 30, step: 1 }] }
    expect(DecorParameterSets.of({ kind: "tree", model: { id: "catalogue-mast" } }, published)?.parameters.map(spec => spec.key)).toEqual(["modelParameters.mastM"])
    expect(keys("building", { model: { id: "catalogue-house" } })).toBeUndefined()
  })

  test("a window's floor goes no higher than the floors there are, whatever they are now", () => {
    const set = DecorParameterSets.of({ kind: "building" })!
    const floor = set.parameters.find(spec => spec.key === "window.floor") as NumberParameter
    expect(floor.bounds!({}).max).toBe(2)
    expect(floor.bounds!({ floors: 7 }).max).toBe(7)
    expect(Parameters.read({ floors: { value: 7, basis: "stated" } }, "floors")).toBe(7)
  })

  test("every label is said in the four languages, so none has to fall back", () => {
    for (const kind of ["building", "vehicle", "bridge", "wire"] as DecorKind[]) {
      for (const spec of DecorParameterSets.of({ kind })!.parameters) {
        for (const text of [spec.label, spec.group, spec.hint].filter((value): value is Record<string, string> => typeof value === "object")) {
          expect(Object.keys(text).sort(), `${spec.key}`).toEqual(["en", "es", "fr", "it"])
        }
      }
    }
  })
})
