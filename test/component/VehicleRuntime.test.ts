import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

describe("vehicleRuntime", () => {
  it("is brought in by a scene only when it has a vehicle to hear, never by its static imports", () => {
    const scene = readFileSync(new URL("../../src/component/SceneElement.ts", import.meta.url), "utf8")
    const statics = scene.split("\n").filter(line => /^import (?!type)/.test(line))

    expect(statics.filter(line => /VehicleAudio|VehicleHearing|VehicleDrive|vehicleRuntime/.test(line))).toEqual([])
    expect(scene).toContain("import(\"./vehicleRuntime.js\")")
  })
})
