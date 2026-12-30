import { describe, expect, test } from "vitest"
import { DecorParameterSets } from "../../../src/engine/model/DecorParameterSets.js"
import { FIXED_WINDOW_MIN_OPACITY_PERCENT } from "../../../src/engine/model/Decor.js"
import type { DecorKind } from "../../../src/engine/model/Decor.js"
import type { NumberParameter } from "../../../src/engine/interpretation/Parameters.js"

const keys = (kind: DecorKind, extra: object = {}) => DecorParameterSets.of({ kind, ...extra })?.parameters.map(spec => spec.key)

describe("DecorParameterSets", () => {
  test("a building has floors, its walls, its roof, and its interior: which way the witness looks from their window", () => {
    // Neither the window the witness observes from nor the state of a window is a field: each is set through the menu of a window picked in the
    // scene (see SightingEditorElement.observeFromWindow and refreshContextWindowItems).
    expect(keys("building")).toEqual(["floors", "facade.color", "facade.openings", "roof.shape", "roof.riseM", "roof.ridge", "roof.color", "observerFacing", "surfaces.wall", "surfaces.floor"])
  })

  test("the interior asks which way the witness looks only once they are in", () => {
    const set = DecorParameterSets.of({ kind: "building" })!
    const shown = (key: string, element: object): boolean => set.parameters.find(spec => spec.key === key)!.visibleWhen?.(element as never) ?? true
    expect(shown("observerFacing", {})).toBe(false)
    expect(shown("observerFacing", { observerSide: "front" })).toBe(true)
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
    expect(keys("vehicle", { model: { id: "ddiaz-pontiac-gto-1965" } })).toEqual(["engine.kind", "engine.noise"])
    const noise = DecorParameterSets.of({ kind: "vehicle", model: { id: "ddiaz-pontiac-gto-1965" } })!.parameters.find(spec => spec.key === "engine.noise")!
    // Its loudness means nothing for a parked car: it is not drawn until there is an engine.
    expect(noise.visibleWhen!({})).toBe(false)
    expect(noise.visibleWhen!({ engine: { kind: "van" } })).toBe(true)
    expect(noise.visibleWhen!({ engine: {} })).toBe(true)
  })

  test("another observer is linked to their own observation in the case, an old file's address kept but offered only where it was given", () => {
    expect(keys("observer")).toEqual(["sighting", "sightingUrl"])
    const set = DecorParameterSets.of({ kind: "observer" }, undefined, { caseObservations: () => [{ value: "anne-marie", label: "Anne-Marie Delpeuch" }] })!
    const [link, url] = set.parameters as unknown as { optionsOf: (element: unknown) => { value: string }[], visibleWhen: (element: unknown) => boolean }[]
    expect(link.optionsOf({}).map(option => option.value)).toEqual(["anne-marie"])
    // Linked to one the case at hand does not list, it keeps it.
    expect(link.optionsOf({ sighting: "francois" }).map(option => option.value)).toEqual(["francois", "anne-marie"])
    expect(url.visibleWhen({})).toBe(false)
    expect(url.visibleWhen({ sightingUrl: "observer-cussac.json" })).toBe(true)
  })

  test("an aircraft says what it sounds like in flight, and silent is one of the answers", () => {
    const set = DecorParameterSets.of({ kind: "aircraft" })!
    expect(set.parameters.map(spec => spec.key)).toEqual(["aircraftSound"])
    const sound = set.parameters[0] as unknown as { choices: { value: string }[] }
    expect(sound.choices.map(choice => choice.value)).toContain("silent")
    expect(sound.choices.map(choice => choice.value)).toContain("helicopter-light")
  })

  test("a bridge and an overhead line have the settings their structure takes", () => {
    expect(keys("bridge")).toEqual(["bridge.spanM", "bridge.deckThicknessM", "bridge.railing.heightM", "bridge.railing.postSpacingM", "bridge.railing.rails", "surfaces.wall", "surfaces.deck"])
    expect(keys("wire")).toEqual(["wire.poles", "wire.diameterM", "wire.poleHeightM"])
  })

  test("a lamp says how much light its bulb gives, how warm, and whether a lampshade hides it", () => {
    expect(keys("lamp")).toEqual(["lamp.lumens", "lamp.colorTemperatureK", "lamp.shade"])
    const lumens = DecorParameterSets.of({ kind: "lamp" })!.parameters[0] as NumberParameter
    // A sixty-watt bulb, the one DecorSystem.ROOM_LAMP_LUMENS supposes.
    expect(lumens.effective?.({})).toBe(800)
  })

  test("kinds that have none say none, and a model drops what belonged to the shape", () => {
    expect(DecorParameterSets.of({ kind: "tree" })).toBeUndefined()
    expect(DecorParameterSets.of({ kind: "building", model: { id: "catalogue-house" } })).toBeUndefined()
    // A bridge's structure is its own, whatever the shape of a model that stands in for it.
    expect(keys("bridge", { model: { id: "catalogue-bridge" } })).toContain("bridge.spanM")
  })

  test("only the finishes of the built-in shape are editable", () => {
    expect(keys("wall")).toEqual(["surfaces.wall"])
    expect(keys("terrace")).toEqual(["surfaces.wall", "surfaces.ground"])
    expect(keys("mound")).toEqual(["surfaces.ground"])
    expect(keys("bridge", { model: { id: "catalogue-bridge" } })).not.toContain("surfaces.deck")
    expect(keys("road")).toContain("surface")
  })

  test("what a model publishes is added to what its kind has", () => {
    const published = { parameters: [{ type: "number" as const, key: "mastM", label: "Mast", min: 1, max: 30, step: 1 }] }
    expect(DecorParameterSets.of({ kind: "tree", model: { id: "catalogue-mast" } }, published)?.parameters.map(spec => spec.key)).toEqual(["modelParameters.mastM"])
    expect(keys("building", { model: { id: "catalogue-house" } })).toBeUndefined()
  })

  test("every label is said in the four languages, so none has to fall back", () => {
    for (const kind of ["building", "vehicle", "bridge", "wire", "lamp"] as DecorKind[]) {
      for (const spec of DecorParameterSets.of({ kind })!.parameters) {
        for (const text of [spec.label, spec.group, spec.hint].filter((value): value is Record<string, string> => typeof value === "object")) {
          expect(Object.keys(text).sort(), `${spec.key}`).toEqual(["en", "es", "fr", "it"])
        }
      }
    }
  })
})
