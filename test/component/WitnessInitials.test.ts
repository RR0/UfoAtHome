import { expect, it } from "vitest"
import { WitnessInitials } from "../../src/component/WitnessInitials.js"

it.each([
  ["Jim Penniston, security police", "JP"], ["Le sergent Nevels, au compteur Geiger", "N"], ["BJN, à 3,1 m", "BJN"], ["Témoin 2", "T2"],
  ["Anne-Marie Delpeuch (9 ans)", "AMD"], ["el copiloto", "E"], ["Charles Halt: the red light", "CH"], ["", "?"]
])("marks %s as %s", (name, initials) => expect(WitnessInitials.of(name)).toBe(initials))
