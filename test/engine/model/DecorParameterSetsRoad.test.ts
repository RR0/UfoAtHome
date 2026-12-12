import { describe, expect, test } from "vitest"
import { DecorParameterSets } from "../../../src/engine/model/DecorParameterSets.js"
import type { ChoiceParameter, ParameterHolder } from "../../../src/engine/interpretation/Parameters.js"

describe("a road's fields", () => {
  const surveyed = () => [{ value: "osm-1", label: "Rue Haute (12 m)" }]
  const choice = () => DecorParameterSets.of({ kind: "road" }, undefined, { surveyedRoads: surveyed })!.parameters[0] as ChoiceParameter

  test("first, the surveyed road it was taken from, nearest first; then its surface and its traffic", () => {
    const set = DecorParameterSets.of({ kind: "road" }, undefined, { surveyedRoads: surveyed })!
    expect(set.parameters.map(spec => spec.key)).toEqual(["wayId", "surface", "emits.sound.traffic.vehiclesPerMinute", "emits.sound.traffic.trucksPerMinute", "emits.sound.traffic.speedKmh"])
    expect(choice().optionsOf!({} as ParameterHolder)).toEqual(surveyed())
  })

  test("keeps the way it was adopted from as a choice when the survey does not report it any more", () => {
    expect(choice().optionsOf!({ wayId: "osm-9" } as unknown as ParameterHolder).map(option => option.value)).toEqual(["osm-9", "osm-1"])
  })
})
